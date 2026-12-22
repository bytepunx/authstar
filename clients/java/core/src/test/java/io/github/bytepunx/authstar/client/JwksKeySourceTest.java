package io.github.bytepunx.authstar.client;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.JWSObject;
import com.nimbusds.jose.Payload;
import com.nimbusds.jose.crypto.ECDSASigner;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.jwk.JWK;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.gen.ECKeyGenerator;
import com.sun.net.httpserver.HttpsConfigurator;
import com.sun.net.httpserver.HttpsServer;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.security.cert.Certificate;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManagerFactory;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class JwksKeySourceTest {
  private static ECKey k1;
  private static ECKey k2;
  private TestJwksServer server;
  private MutableClock clock;

  @BeforeAll
  static void keys() throws Exception {
    k1 = new ECKeyGenerator(Curve.P_256).keyID("k1").generate();
    k2 = new ECKeyGenerator(Curve.P_256).keyID("k2").generate();
  }

  @BeforeEach
  void start() throws Exception {
    server = TestJwksServer.start();
    server.serve("/jwks.json", jwks(k1));
    clock = new MutableClock(Instant.ofEpochSecond(1_767_225_600L));
  }

  @AfterEach
  void stop() {
    server.stop();
  }

  private JwksKeySource source() {
    return JwksKeySource.builder(server.url("/jwks.json"))
        .httpClient(server.client())
        .clock(clock)
        .timeout(Duration.ofSeconds(5))
        .build();
  }

  @Test
  void refusesAUrlThatIsNotHttps() {
    IllegalArgumentException e =
        assertThrows(IllegalArgumentException.class, () -> JwksKeySource.of("http://acme.test/.well-known/jwks.json"));
    assertTrue(e.getMessage().contains("is not https://"));
    assertThrows(IllegalArgumentException.class, () -> JwksKeySource.of("https:///no-host"));
    assertThrows(IllegalArgumentException.class, () -> JwksKeySource.of("not a url"));
  }

  @Test
  void answersFromTheCacheForTenMinutes() throws Exception {
    JwksKeySource src = source();
    assertEquals(k1.toECPublicKey(), src.key("acme", "k1"));
    clock.advance(Duration.ofMinutes(9));
    assertEquals(k1.toECPublicKey(), src.key("acme", "k1"));
    assertEquals(1, server.fetches("/jwks.json"));
    clock.advance(Duration.ofMinutes(1));
    assertEquals(k1.toECPublicKey(), src.key("acme", "k1"));
    assertEquals(2, server.fetches("/jwks.json"));
  }

  @Test
  void picksUpARotatedKeyOnAnUnknownKidOutsideTheCooldown() throws Exception {
    JwksKeySource src = source();
    src.key("acme", "k1");
    server.serve("/jwks.json", jwks(k1, k2));

    clock.advance(Duration.ofSeconds(29));
    AuthstarJwtException within = assertThrows(AuthstarJwtException.class, () -> src.key("acme", "k2"));
    assertEquals(ErrorReason.UNKNOWN_KID, within.reason());
    assertEquals(1, server.fetches("/jwks.json"));

    clock.advance(Duration.ofSeconds(1));
    assertEquals(k2.toECPublicKey(), src.key("acme", "k2"));
    assertEquals(2, server.fetches("/jwks.json"));
  }

  @Test
  void aKidStillUnknownAfterTheRefetchIsUnknownKidAndStartsTheCooldown() throws Exception {
    JwksKeySource src = source();
    src.key("acme", "k1");
    clock.advance(Duration.ofSeconds(31));
    assertEquals(ErrorReason.UNKNOWN_KID, assertThrows(AuthstarJwtException.class, () -> src.key("acme", "forged")).reason());
    assertEquals(2, server.fetches("/jwks.json"));
    for (int i = 0; i < 5; i++) {
      assertEquals(ErrorReason.UNKNOWN_KID, assertThrows(AuthstarJwtException.class, () -> src.key("acme", "forged-" + System.nanoTime())).reason());
    }
    assertEquals(2, server.fetches("/jwks.json"));
  }

  @Test
  void aFailedFetchIsKeyResolutionFailed() {
    server.serve("/jwks.json", 500, "oops");
    assertEquals(ErrorReason.KEY_RESOLUTION_FAILED, assertThrows(AuthstarJwtException.class, () -> source().key("acme", "k1")).reason());
  }

  @Test
  void aDocumentThatDoesNotParseIsKeyResolutionFailed() {
    server.serve("/jwks.json", 200, "{not json");
    assertEquals(ErrorReason.KEY_RESOLUTION_FAILED, assertThrows(AuthstarJwtException.class, () -> source().key("acme", "k1")).reason());
  }

  @Test
  void anUnreachableEndpointIsKeyResolutionFailed() {
    JwksKeySource src = source();
    server.stop();
    assertEquals(ErrorReason.KEY_RESOLUTION_FAILED, assertThrows(AuthstarJwtException.class, () -> src.key("acme", "k1")).reason());
  }

  @Test
  void anUntrustedCertificateIsKeyResolutionFailed() {
    JwksKeySource src =
        JwksKeySource.builder(server.url("/jwks.json")).clock(clock).timeout(Duration.ofSeconds(5)).build();
    assertEquals(ErrorReason.KEY_RESOLUTION_FAILED, assertThrows(AuthstarJwtException.class, () -> src.key("acme", "k1")).reason());
  }

  @Test
  void concurrentMissesFetchOnce() throws Exception {
    server.delay(Duration.ofMillis(300));
    JwksKeySource src = source();
    int threads = 16;
    ExecutorService pool = Executors.newFixedThreadPool(threads);
    try {
      CountDownLatch go = new CountDownLatch(1);
      List<Future<Object>> results = new ArrayList<>();
      for (int i = 0; i < threads; i++) {
        results.add(
            pool.submit(
                () -> {
                  go.await();
                  return src.key("acme", "k1");
                }));
      }
      go.countDown();
      for (Future<Object> f : results) {
        assertEquals(k1.toECPublicKey(), f.get(10, TimeUnit.SECONDS));
      }
    } finally {
      pool.shutdownNow();
    }
    assertEquals(1, server.fetches("/jwks.json"));
  }

  @Test
  void aVerifierVerifiesATokenWithTheFetchedKey() throws Exception {
    InternalJwtVerifier verifier =
        InternalJwtVerifier.builder(source()).expectedTenant("acme").clock(clock).build();
    InternalClaims claims = verifier.verify(token(k1, "acme", clock.instant()));
    assertEquals("acme", claims.tenant());
    assertEquals("admin@example.com", claims.email());
  }

  /** A JWKS document holding the public halves of {@code keys}. */
  static String jwks(ECKey... keys) {
    List<JWK> pub = new ArrayList<>();
    for (ECKey k : keys) {
      pub.add(k.toPublicJWK());
    }
    return new JWKSet(pub).toString();
  }

  /** A token for {@code tenant} signed with {@code key}, expiring an hour after {@code now}. */
  static String token(ECKey key, String tenant, Instant now) throws Exception {
    Map<String, Object> p = new LinkedHashMap<>();
    p.put("sub", "admin@example.com");
    p.put("idp", "dex");
    p.put("identityHash", "3f2b9c1e7a");
    p.put("enrichmentStatus", "ok");
    p.put("iat", now.getEpochSecond());
    p.put("exp", now.getEpochSecond() + 3600);
    JWSObject jws =
        new JWSObject(
            new JWSHeader.Builder(JWSAlgorithm.ES256).keyID(key.getKeyID()).customParam("tenant", tenant).build(),
            new Payload(p));
    jws.sign(new ECDSASigner(key));
    return jws.serialize();
  }

  /** A clock a test moves by hand. */
  static final class MutableClock extends Clock {
    private volatile Instant now;

    MutableClock(Instant now) {
      this.now = now;
    }

    void advance(Duration d) {
      now = now.plus(d);
    }

    @Override
    public Instant instant() {
      return now;
    }

    @Override
    public ZoneId getZone() {
      return ZoneOffset.UTC;
    }

    @Override
    public Clock withZone(ZoneId zone) {
      return this;
    }
  }

  /**
   * An HTTPS server on 127.0.0.1 with a self-signed certificate for {@code localhost}, made once
   * with the JDK's keytool, that serves a fixed answer per path and counts the requests.
   */
  static final class TestJwksServer {
    private static SSLContext serverContext;
    private static SSLContext clientContext;

    private final HttpsServer server;
    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final Map<String, Answer> answers = new ConcurrentHashMap<>();
    private final Map<String, AtomicInteger> counts = new ConcurrentHashMap<>();
    private volatile Duration delay = Duration.ZERO;
    private boolean stopped;

    private record Answer(int status, String body) {}

    private TestJwksServer(HttpsServer server) {
      this.server = server;
    }

    static synchronized TestJwksServer start() throws Exception {
      if (serverContext == null) {
        contexts();
      }
      HttpsServer s = HttpsServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
      s.setHttpsConfigurator(new HttpsConfigurator(serverContext));
      TestJwksServer t = new TestJwksServer(s);
      s.createContext("/", t::handle);
      s.setExecutor(t.executor);
      s.start();
      return t;
    }

    private static void contexts() throws Exception {
      Path dir = Files.createTempDirectory("authstar-jwks-tls");
      Path store = dir.resolve("localhost.p12");
      char[] pass = "changeit".toCharArray();
      Path keytool = Path.of(System.getProperty("java.home"), "bin", "keytool");
      Process p =
          new ProcessBuilder(
                  keytool.toString(), "-genkeypair", "-alias", "localhost", "-keyalg", "EC",
                  "-groupname", "secp256r1", "-dname", "CN=localhost",
                  "-ext", "SAN=dns:localhost,ip:127.0.0.1", "-validity", "2",
                  "-storetype", "PKCS12", "-keystore", store.toString(),
                  "-storepass", new String(pass), "-keypass", new String(pass))
              .redirectErrorStream(true)
              .start();
      String out = new String(p.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
      if (p.waitFor() != 0) {
        throw new IllegalStateException("keytool failed: " + out);
      }
      KeyStore ks = KeyStore.getInstance("PKCS12");
      try (InputStream in = Files.newInputStream(store)) {
        ks.load(in, pass);
      }
      KeyManagerFactory kmf = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
      kmf.init(ks, pass);
      serverContext = SSLContext.getInstance("TLS");
      serverContext.init(kmf.getKeyManagers(), null, null);

      Certificate cert = ks.getCertificate("localhost");
      KeyStore trust = KeyStore.getInstance(KeyStore.getDefaultType());
      trust.load(null, null);
      trust.setCertificateEntry("localhost", cert);
      TrustManagerFactory tmf = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
      tmf.init(trust);
      clientContext = SSLContext.getInstance("TLS");
      clientContext.init(null, tmf.getTrustManagers(), null);
    }

    private void handle(com.sun.net.httpserver.HttpExchange ex) throws IOException {
      String path = ex.getRequestURI().getPath();
      counts.computeIfAbsent(path, k -> new AtomicInteger()).incrementAndGet();
      try {
        Thread.sleep(delay.toMillis());
      } catch (InterruptedException e) {
        Thread.currentThread().interrupt();
      }
      Answer a = answers.getOrDefault(path, new Answer(404, "not found"));
      byte[] body = a.body().getBytes(StandardCharsets.UTF_8);
      ex.getResponseHeaders().set("Content-Type", "application/json");
      ex.sendResponseHeaders(a.status(), body.length);
      try (OutputStream os = ex.getResponseBody()) {
        os.write(body);
      }
    }

    void serve(String path, String body) {
      serve(path, 200, body);
    }

    void serve(String path, int status, String body) {
      answers.put(path, new Answer(status, body));
    }

    void delay(Duration d) {
      delay = d;
    }

    int fetches(String path) {
      AtomicInteger n = counts.get(path);
      return n == null ? 0 : n.get();
    }

    String url(String path) {
      return "https://localhost:" + server.getAddress().getPort() + path;
    }

    HttpClient client() {
      return HttpClient.newBuilder().sslContext(clientContext).connectTimeout(Duration.ofSeconds(5)).build();
    }

    synchronized void stop() {
      if (!stopped) {
        stopped = true;
        server.stop(0);
        executor.shutdownNow();
      }
    }
  }
}
