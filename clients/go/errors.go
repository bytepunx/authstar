package authstar

import "errors"

// Reason is the contract's code for why a token was refused, spelt the same in every client.
type Reason string

// The contract's reason codes.
const (
	// ReasonMalformed: not three base64url segments, or a header or payload that is not JSON.
	ReasonMalformed Reason = "malformed"
	// ReasonExpired: more than 5 seconds past exp.
	ReasonExpired Reason = "expired"
	// ReasonSignatureInvalid: the signature does not verify under the key its kid names.
	ReasonSignatureInvalid Reason = "signature-invalid"
	// ReasonUnknownKID: no key in the tenant's key set has the token's kid.
	ReasonUnknownKID Reason = "unknown-kid"
	// ReasonWrongAlgorithm: the header's alg is not ES256.
	ReasonWrongAlgorithm Reason = "wrong-algorithm"
	// ReasonWrongTenant: the header's tenant is not the tenant the caller expects.
	ReasonWrongTenant Reason = "wrong-tenant"
	// ReasonMissingClaim: a required claim, or the header's tenant, is missing or of the wrong type.
	ReasonMissingClaim Reason = "missing-claim"
	// ReasonKeyResolutionFailed: the key set could not be read.
	ReasonKeyResolutionFailed Reason = "key-resolution-failed"
)

// Error is a refusal: the contract's reason and the error behind it.
type Error struct {
	// Reason is the contract's reason code.
	Reason Reason
	// Err says what was refused, or the error that stopped the key set being read.
	Err error
}

// Error returns the reason code and what caused it.
func (e *Error) Error() string {
	if e.Err == nil {
		return "authstar: " + string(e.Reason)
	}
	return "authstar: " + string(e.Reason) + ": " + e.Err.Error()
}

// Unwrap returns the error behind the refusal.
func (e *Error) Unwrap() error { return e.Err }

// ReasonOf returns the reason code of the *Error in err's chain, if there is one.
func ReasonOf(err error) (Reason, bool) {
	var e *Error
	if errors.As(err, &e) {
		return e.Reason, true
	}
	return "", false
}

func refuse(reason Reason, err error) *Error {
	return &Error{Reason: reason, Err: err}
}
