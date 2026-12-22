package io.github.bytepunx.authstar.client;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.interfaces.ECPublicKey;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.locks.ReentrantLock;

/**
 * The key set at one JWKS URL, such as {@code https://<tenant-host>/.well-known/jwks.json},
 * fetched over HTTPS and cached, as the contract's JWKS key source says.
 *
 * <p>A fetched key set answers for {@link #CACHE_TTL}. A {@code kid} the cache lacks is fetched
 * for once more before it is refused as {@link ErrorReason#UNKNOWN_KID}, so a key rotation needs
 * no restart, unless the last fetch was within {@link #REFETCH_COOLDOWN}, so forged {@code kid}s
 * cannot make the source fetch on every request. A fetch that fails, or a document that does not
 * parse, is {@link ErrorReason#KEY_RESOLUTION_FAILED}.
 *
 * <p>While the cache is empty or expired, every request that misses it fetches, one at a time:
 * an outage of the JWKS endpoint costs each request up to the request timeout ({@link
 * #DEFAULT_TIMEOUT} by default) before it is answered {@code key-resolution-failed}.
 *
 * <p>Safe for concurrent use: concurrent misses wait for one fetch rather than each fetching.
 */
public final class JwksKeySource implements KeySource {
  /** How long a fetched key set answers before it is fetched again. */
  public static final Duration CACHE_TTL = Duration.ofMinutes(10);

  /**
   * How long after a fetch an unknown {@code kid} is answered from the cache rather than fetched
   * for.
   */
  public static final Duration REFETCH_COOLDOWN = Duration.ofSeconds(30);

  /** How long a fetch may take, connecting included, unless {@link Builder#timeout} says. */
  public static final Duration DEFAULT_TIMEOUT = Duration.ofSeconds(10);

  /** The largest JWKS document a source reads. */
  static final int MAX_BYTES = 1 << 20;

  private final URI uri;
  private final HttpClient client;
  private final Duration timeout;
  private final Clock clock;

  /** Held across a fetch, so concurrent misses fetch once. */
  private final ReentrantLock fetchLock = new ReentrantLock();

  /** Guards the three fields below. */
  private final Object state = new Object();

  private Map<String, ECPublicKey> keys;
  private Instant fetchedAt;
  private Instant attemptedAt;

  private JwksKeySource(Builder b) {
    this.uri = b.uri;
    this.timeout = b.timeout;
    this.clock = b.clock;
    this.client =
        b.client != null ? b.client : HttpClient.newBuilder().connectTimeout(b.timeout).build();
  }

  /**
   * A source for the JWKS at {@code url}, with the default HTTP client, timeout, and clock.
   *
   * @throws IllegalArgumentException when {@code url} does not parse or is not {@code https://}
   */
  public static JwksKeySource of(String url) {
    return builder(url).build();
  }

  /**
   * A builder for a source for the JWKS at {@code url}.
   *
   * @throws IllegalArgumentException when {@code url} does not parse or is not {@code https://}
   */
  public static Builder builder(String url) {
    return new Builder(url);
  }

  /** The JWKS URL this source fetches. */
  public String url() {
    return uri.toString();
  }

  /**
   * The key {@code kid} names, fetching the key set when the cache is empty, has expired, or lacks
   * {@code kid} outside the cooldown; {@code tenant} is ignored.
   */
  @Override
  public ECPublicKey key(String tenant, String kid) throws AuthstarJwtException {
    ECPublicKey hit = cached(kid);
    if (hit != null) {
      return hit;
    }
    fetchLock.lock();
    try {
      // Another caller may have fetched while this one waited.
      hit = cached(kid);
      if (hit != null) {
        return hit;
      }
      Map<String, ECPublicKey> fetched;
      try {
        fetched = fetch();
      } finally {
        synchronized (state) {
          attemptedAt = clock.instant();
        }
      }
      synchronized (state) {
        keys = fetched;
        fetchedAt = attemptedAt;
      }
      ECPublicKey key = fetched.get(kid);
      if (key == null) {
        throw unknown(kid, "");
      }
      return key;
    } finally {
      fetchLock.unlock();
    }
  }

  /**
   * Answers {@code kid} from the cache when no fetch is due: null when one is, the key when the
   * cache has it, and a refusal when it lacks it within the cooldown.
   */
  private ECPublicKey cached(String kid) throws AuthstarJwtException {
    synchronized (state) {
      Instant now = clock.instant();
      if (keys == null || !now.isBefore(fetchedAt.plus(CACHE_TTL))) {
        return null;
      }
      ECPublicKey key = keys.get(kid);
      if (key != null) {
        return key;
      }
      if (now.isBefore(attemptedAt.plus(REFETCH_COOLDOWN))) {
        throw unknown(kid, " (fetched within the cooldown)");
      }
      return null;
    }
  }

  private AuthstarJwtException unknown(String kid, String why) {
    return new AuthstarJwtException(
        ErrorReason.UNKNOWN_KID, "no key at " + uri + " has kid \"" + kid + "\"" + why);
  }

  private Map<String, ECPublicKey> fetch() throws AuthstarJwtException {
    HttpRequest request =
        HttpRequest.newBuilder(uri).timeout(timeout).header("Accept", "application/json").GET().build();
    HttpResponse<InputStream> response;
    try {
      response = client.send(request, HttpResponse.BodyHandlers.ofInputStream());
    } catch (IOException e) {
      throw failed("fetch JWKS " + uri + ": " + e, e);
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw failed("fetch JWKS " + uri + ": interrupted", e);
    }
    byte[] body;
    try (InputStream in = response.body()) {
      if (response.statusCode() != 200) {
        throw failed("fetch JWKS " + uri + ": status " + response.statusCode(), null);
      }
      body = in.readNBytes(MAX_BYTES + 1);
    } catch (IOException e) {
      throw failed("read JWKS " + uri + ": " + e, e);
    }
    if (body.length > MAX_BYTES) {
      throw failed("read JWKS " + uri + ": document is larger than 1 MiB", null);
    }
    try {
      return StaticKeySource.parseJwks(new String(body, StandardCharsets.UTF_8));
    } catch (AuthstarJwtException e) {
      throw failed("JWKS " + uri + ": " + e.getMessage(), e);
    }
  }

  private static AuthstarJwtException failed(String message, Throwable cause) {
    return new AuthstarJwtException(ErrorReason.KEY_RESOLUTION_FAILED, message, cause);
  }

  /** Builds a {@link JwksKeySource}; not thread-safe, unlike what it builds. */
  public static final class Builder {
    private final URI uri;
    private HttpClient client;
    private Duration timeout = DEFAULT_TIMEOUT;
    private Clock clock = Clock.systemUTC();

    private Builder(String url) {
      this.uri = httpsUri(url);
    }

    /**
     * Fetches with {@code client}, such as one whose SSL context trusts a private CA, instead of
     * a client made with the timeout as its connect timeout.
     */
    public Builder httpClient(HttpClient client) {
      this.client = Objects.requireNonNull(client, "client");
      return this;
    }

    /** How long a fetch may take; {@link #DEFAULT_TIMEOUT} by default. */
    public Builder timeout(Duration timeout) {
      Objects.requireNonNull(timeout, "timeout");
      if (timeout.isZero() || timeout.isNegative()) {
        throw new IllegalArgumentException("JWKS timeout must be longer than zero, got " + timeout);
      }
      this.timeout = timeout;
      return this;
    }

    /** The clock the cache and the cooldown read; the system's UTC clock by default. */
    public Builder clock(Clock clock) {
      this.clock = Objects.requireNonNull(clock, "clock");
      return this;
    }

    /** The source. */
    public JwksKeySource build() {
      return new JwksKeySource(this);
    }
  }

  static URI httpsUri(String url) {
    Objects.requireNonNull(url, "url");
    URI uri;
    try {
      uri = new URI(url);
    } catch (URISyntaxException e) {
      throw new IllegalArgumentException("authstar: JWKS URL \"" + url + "\" does not parse", e);
    }
    if (!"https".equals(uri.getScheme()) || uri.getHost() == null) {
      throw new IllegalArgumentException(
          "authstar: JWKS URL \""
              + url
              + "\" is not https://; give the tenant host's https://<host>/.well-known/jwks.json");
    }
    return uri;
  }
}
