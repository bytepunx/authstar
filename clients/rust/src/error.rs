use std::fmt;

/// Why a token did not verify, or why its keys could not be resolved.
///
/// One error type with a reason, as `@bytepunx/authstar-core`'s `AuthstarJwtError` has, so that
/// middleware maps a failure to a response with one `match`: `KeyResolutionFailed` is the
/// service's own failure (503), every other reason the token's (401).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ErrorReason {
    /// Not three base64url segments, or a header or payload that is not JSON.
    Malformed,
    /// `exp` is past, beyond the clock leeway.
    Expired,
    /// The signature does not verify under the key its `kid` names.
    SignatureInvalid,
    /// No key in the tenant's key set has the token's `kid`.
    UnknownKid,
    /// The header's `alg` is not `ES256`.
    WrongAlgorithm,
    /// The header's `tenant` is not the tenant the caller expects.
    WrongTenant,
    /// A required claim, or the header's `tenant`, is missing or of the wrong type.
    MissingClaim,
    /// The key set could not be read: a JWKS that could not be fetched or parsed.
    KeyResolutionFailed,
}

impl ErrorReason {
    /// The reason as the TypeScript core spells it, such as `unknown-kid`.
    pub fn as_str(self) -> &'static str {
        match self {
            ErrorReason::Malformed => "malformed",
            ErrorReason::Expired => "expired",
            ErrorReason::SignatureInvalid => "signature-invalid",
            ErrorReason::UnknownKid => "unknown-kid",
            ErrorReason::WrongAlgorithm => "wrong-algorithm",
            ErrorReason::WrongTenant => "wrong-tenant",
            ErrorReason::MissingClaim => "missing-claim",
            ErrorReason::KeyResolutionFailed => "key-resolution-failed",
        }
    }
}

impl fmt::Display for ErrorReason {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.as_str())
    }
}

/// A verification or key-resolution failure: its [`ErrorReason`], a message saying what was
/// attempted, and the underlying error where there is one.
#[derive(Debug)]
pub struct Error {
    reason: ErrorReason,
    message: String,
    source: Option<Box<dyn std::error::Error + Send + Sync + 'static>>,
}

impl Error {
    /// An error with `reason` and `message`.
    pub fn new(reason: ErrorReason, message: impl Into<String>) -> Self {
        Self {
            reason,
            message: message.into(),
            source: None,
        }
    }

    /// An error with `reason` and `message`, caused by `source`.
    pub fn with_source(
        reason: ErrorReason,
        message: impl Into<String>,
        source: impl Into<Box<dyn std::error::Error + Send + Sync + 'static>>,
    ) -> Self {
        Self {
            reason,
            message: message.into(),
            source: Some(source.into()),
        }
    }

    /// Why verification failed.
    pub fn reason(&self) -> ErrorReason {
        self.reason
    }

    /// What was attempted and what failed.
    pub fn message(&self) -> &str {
        &self.message
    }
}

impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "internal JWT {}: {}", self.reason, self.message)
    }
}

impl std::error::Error for Error {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        self.source
            .as_deref()
            .map(|e| e as &(dyn std::error::Error + 'static))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn display_names_the_reason_and_the_message() {
        let err = Error::new(ErrorReason::UnknownKid, "no key has kid k2");
        assert_eq!(
            err.to_string(),
            "internal JWT unknown-kid: no key has kid k2"
        );
        assert_eq!(err.reason(), ErrorReason::UnknownKid);
    }

    #[test]
    fn with_source_keeps_the_cause() {
        let cause = std::io::Error::other("connection refused");
        let err = Error::with_source(ErrorReason::KeyResolutionFailed, "fetch failed", cause);
        let source = std::error::Error::source(&err).expect("source");
        assert_eq!(source.to_string(), "connection refused");
    }
}
