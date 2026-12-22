package io.github.bytepunx.authstar.client;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.nimbusds.jose.util.JSONObjectUtils;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.DynamicTest;
import org.junit.jupiter.api.TestFactory;

/** Every vector in clients/conformance, verified at the vector's time against its jwks.json. */
class ConformanceTest {
  /** clients/conformance, from clients/java/core, where Maven runs this module's tests. */
  private static final Path CONFORMANCE = Path.of("..", "..", "conformance");

  @TestFactory
  Stream<DynamicTest> everyVector() throws Exception {
    StaticKeySource keys =
        StaticKeySource.fromJwks(Files.readString(CONFORMANCE.resolve("jwks.json")));
    Map<String, Object> doc =
        JSONObjectUtils.parse(Files.readString(CONFORMANCE.resolve("vectors.json")));
    List<Object> vectors = JSONObjectUtils.getJSONArray(doc, "vectors");
    assertFalse(vectors.isEmpty(), "vectors.json holds no vectors");

    return vectors.stream()
        .map(
            o -> {
              @SuppressWarnings("unchecked")
              Map<String, Object> v = (Map<String, Object>) o;
              return DynamicTest.dynamicTest((String) v.get("name"), () -> check(keys, v));
            });
  }

  private static void check(StaticKeySource keys, Map<String, Object> v) {
    long at = ((Number) v.get("at")).longValue();
    InternalJwtVerifier verifier =
        InternalJwtVerifier.builder(keys)
            .expectedTenant((String) v.get("tenant"))
            .clock(Clock.fixed(Instant.ofEpochSecond(at), ZoneOffset.UTC))
            .build();
    String token = (String) v.get("token");
    assertTrue(
        v.containsKey("claims") ^ v.containsKey("reason"),
        "a vector holds exactly one of claims and reason");
    if (v.containsKey("claims")) {
      InternalClaims claims =
          assertDoesNotThrow(() -> verifier.verify(token));
      assertEquals(v.get("claims"), claims.toMap());
    } else {
      AuthstarJwtException e = assertThrows(AuthstarJwtException.class, () -> verifier.verify(token));
      assertEquals(v.get("reason"), e.reason().code(), e.getMessage());
    }
  }
}
