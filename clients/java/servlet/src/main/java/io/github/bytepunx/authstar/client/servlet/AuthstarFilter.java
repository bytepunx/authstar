package io.github.bytepunx.authstar.client.servlet;

import io.github.bytepunx.authstar.client.AuthstarJwtException;
import io.github.bytepunx.authstar.client.ErrorReason;
import io.github.bytepunx.authstar.client.InternalClaims;
import io.github.bytepunx.authstar.client.InternalJwtVerifier;
import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Objects;
import java.util.Optional;

/**
 * A Jakarta Servlet filter that verifies each request's {@code Authorization: Bearer} token with an
 * {@link InternalJwtVerifier}, sets its {@link InternalClaims} as the request attribute {@link
 * #CLAIMS_ATTRIBUTE}, and passes the request on.
 *
 * <p>It answers as {@code clients/conformance/README.md} says: 401 with {@code WWW-Authenticate:
 * Bearer} for a request with no token or a refused token, 503 when the keys cannot be read ({@code
 * key-resolution-failed}). A degraded token reaches the chain with its claims. A WebSocket upgrade
 * request is verified as any other, since portcullis sends the token on the upgrade. The answer's
 * JSON body names the reason code, never the token or the refusal's detail.
 */
public final class AuthstarFilter implements Filter {
  /** The request attribute that holds the verified {@link InternalClaims}. */
  public static final String CLAIMS_ATTRIBUTE = InternalClaims.class.getName();

  private final InternalJwtVerifier verifier;

  /** A filter that verifies tokens with {@code verifier}, which is shared by every request. */
  public AuthstarFilter(InternalJwtVerifier verifier) {
    this.verifier = Objects.requireNonNull(verifier, "verifier");
  }

  /** The verified claims the filter set on {@code request}, empty when it set none. */
  public static Optional<InternalClaims> claims(ServletRequest request) {
    Object claims = request.getAttribute(CLAIMS_ATTRIBUTE);
    return claims instanceof InternalClaims ? Optional.of((InternalClaims) claims) : Optional.empty();
  }

  @Override
  public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain)
      throws IOException, ServletException {
    if (!(req instanceof HttpServletRequest) || !(res instanceof HttpServletResponse)) {
      throw new ServletException("AuthstarFilter serves HTTP requests only");
    }
    HttpServletRequest request = (HttpServletRequest) req;
    HttpServletResponse response = (HttpServletResponse) res;

    Optional<String> token = bearerToken(request.getHeader("Authorization"));
    if (token.isEmpty()) {
      writeError(response, null);
      return;
    }
    InternalClaims claims;
    try {
      claims = verifier.verify(token.get());
    } catch (AuthstarJwtException e) {
      writeError(response, e.reason());
      return;
    }
    request.setAttribute(CLAIMS_ATTRIBUTE, claims);
    chain.doFilter(request, response);
  }

  /**
   * The token of an {@code Authorization} header value of the form {@code Bearer <token>}, the
   * scheme matched in any case; empty when the value is absent, of another scheme, or has no token.
   */
  public static Optional<String> bearerToken(String authorization) {
    if (authorization == null) {
      return Optional.empty();
    }
    String value = authorization.strip();
    int space = value.indexOf(' ');
    if (space < 0 || !value.substring(0, space).equalsIgnoreCase("Bearer")) {
      return Optional.empty();
    }
    String token = value.substring(space + 1).strip();
    return token.isEmpty() ? Optional.empty() : Optional.of(token);
  }

  /**
   * Answers a refused request: {@code reason} is null for a request with no token. 503 for {@code
   * key-resolution-failed}, otherwise 401 with a {@code WWW-Authenticate} challenge (RFC 6750),
   * and a JSON body {@code {"error": ..., "reason": ...}}.
   */
  public static void writeError(HttpServletResponse response, ErrorReason reason) throws IOException {
    int status = reason == null ? HttpServletResponse.SC_UNAUTHORIZED : reason.httpStatus();
    StringBuilder body = new StringBuilder("{\"error\":\"");
    if (status == HttpServletResponse.SC_UNAUTHORIZED) {
      response.setHeader(
          "WWW-Authenticate", reason == null ? "Bearer" : "Bearer error=\"invalid_token\"");
      body.append("unauthorized\"");
    } else {
      body.append("unavailable\"");
    }
    if (reason != null) {
      body.append(",\"reason\":\"").append(reason.code()).append('"');
    }
    body.append('}');
    byte[] bytes = body.toString().getBytes(StandardCharsets.UTF_8);
    response.setStatus(status);
    response.setContentType("application/json");
    response.setContentLength(bytes.length);
    response.getOutputStream().write(bytes);
  }
}
