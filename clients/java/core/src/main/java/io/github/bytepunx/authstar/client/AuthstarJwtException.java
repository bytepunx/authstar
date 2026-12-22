package io.github.bytepunx.authstar.client;

import java.util.Objects;

/** A refused token: the contract's reason, and what was refused or the error behind it. */
public class AuthstarJwtException extends Exception {
  private static final long serialVersionUID = 1L;

  /** The contract's reason. */
  private final ErrorReason reason;

  /** A refusal for {@code reason}, saying what was refused. */
  public AuthstarJwtException(ErrorReason reason, String message) {
    this(reason, message, null);
  }

  /** A refusal for {@code reason}, saying what was refused, caused by {@code cause}. */
  public AuthstarJwtException(ErrorReason reason, String message, Throwable cause) {
    super("authstar: " + Objects.requireNonNull(reason, "reason").code() + ": " + message, cause);
    this.reason = reason;
  }

  /** The contract's reason for the refusal. */
  public ErrorReason reason() {
    return reason;
  }

  /** The HTTP status a middleware answers this refusal with: 401, or 503. */
  public int httpStatus() {
    return reason.httpStatus();
  }
}
