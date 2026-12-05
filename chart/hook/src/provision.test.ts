import { describe, it, expect, vi } from "vitest";
import { status as grpcStatus } from "@grpc/grpc-js";
import { provisionService, MAX_CONFIG_PUT_ATTEMPTS } from "./provision.js";
import { ProvisionError } from "./errors.js";
import type { ServiceInput } from "./config.js";
import { createFakeGitOpsClient, notFoundError, fakeServiceError } from "./testing/fakeGitOpsClient.js";

const baseInput: ServiceInput = {
  name: "chronicle",
  signetNamespace: "authstar-platform",
  signetService: "chronicle",
  config: { clickhouseUrl: "http://clickhouse:8123" },
  secrets: {},
};

const fakeEncrypt = vi.fn(async (_publicKey: string, plaintext: string) =>
  new TextEncoder().encode(`sops-encrypted:${plaintext}`),
);

describe("provisionService", () => {
  it("uses expectedVersion 0 when no config document exists yet (NotFound)", async () => {
    const client = createFakeGitOpsClient({ getServiceConfigResult: { error: notFoundError() } });

    const result = await provisionService(client, fakeEncrypt, baseInput);

    expect(client.calls.getServiceConfig).toHaveLength(1);
    expect(client.calls.putServiceConfig).toHaveLength(1);
    expect(client.calls.putServiceConfig[0].expectedVersion).toBe(0);
    expect(result.configVersion).toBe(1);
    expect(result.secretsChanged).toBe(false);
  });

  it("uses the document's current version as expectedVersion when it already exists", async () => {
    const client = createFakeGitOpsClient({
      getServiceConfigResult: { response: { content: {}, version: 7 } },
    });

    const result = await provisionService(client, fakeEncrypt, baseInput);

    expect(client.calls.putServiceConfig[0].expectedVersion).toBe(7);
    expect(result.configVersion).toBe(8);
  });

  it("does not call GetSOPSPublicKey or SyncBundle when a service has no secrets", async () => {
    const client = createFakeGitOpsClient({ getServiceConfigResult: { error: notFoundError() } });

    await provisionService(client, fakeEncrypt, { ...baseInput, secrets: {} });

    expect(client.calls.getSopsPublicKey).toHaveLength(0);
    expect(client.calls.syncBundleChunks).toHaveLength(0);
  });

  it("encrypts every secret and pushes a SyncBundle tar.gz under secrets/<namespace>/<service>/<name>.yaml", async () => {
    const client = createFakeGitOpsClient({ getServiceConfigResult: { error: notFoundError() } });
    const input: ServiceInput = {
      ...baseInput,
      secrets: { API_KEY: "s3cr3t", DB_PASSWORD: "hunter2" },
    };

    const result = await provisionService(client, fakeEncrypt, input);

    expect(fakeEncrypt).toHaveBeenCalledWith("age1fake", "s3cr3t");
    expect(fakeEncrypt).toHaveBeenCalledWith("age1fake", "hunter2");
    expect(client.calls.getSopsPublicKey).toHaveLength(1);
    expect(client.calls.syncBundleChunks).toHaveLength(1);

    const chunks = client.calls.syncBundleChunks[0];
    expect(chunks[0].header).toEqual({ secretsPath: "secrets/", headSha: "", configPath: "" });
    expect(chunks[1].data).toBeInstanceOf(Uint8Array);
    expect(result.secretsChanged).toBe(true);
  });

  it("reports secretsChanged=false when SyncBundle makes no changes", async () => {
    const client = createFakeGitOpsClient({
      getServiceConfigResult: { error: notFoundError() },
      syncBundleResult: {
        response: { secretsAdded: 0, secretsUpdated: 0, secretsDeleted: 0, syncSha: "", errors: [], configsSynced: 0 },
      },
    });

    const result = await provisionService(client, fakeEncrypt, { ...baseInput, secrets: { A: "b" } });

    expect(result.secretsChanged).toBe(false);
  });

  it("wraps a GetServiceConfig failure (not NotFound) in a ProvisionError naming that call", async () => {
    const client = createFakeGitOpsClient({
      getServiceConfigResult: { error: fakeServiceError(13 /* INTERNAL */, "boom") },
    });

    await expect(provisionService(client, fakeEncrypt, baseInput)).rejects.toMatchObject({
      service: "chronicle",
      call: "GetServiceConfig",
    } satisfies Partial<ProvisionError>);
    expect(client.calls.putServiceConfig).toHaveLength(0);
  });

  it("wraps a PutServiceConfig failure in a ProvisionError naming that call, without retrying it", async () => {
    const client = createFakeGitOpsClient({
      getServiceConfigResult: { error: notFoundError() },
      putServiceConfigResult: { error: fakeServiceError(grpcStatus.INTERNAL, "boom") },
    });

    await expect(provisionService(client, fakeEncrypt, baseInput)).rejects.toMatchObject({
      service: "chronicle",
      call: "PutServiceConfig",
    } satisfies Partial<ProvisionError>);
    expect(client.calls.getServiceConfig).toHaveLength(1);
    expect(client.calls.putServiceConfig).toHaveLength(1);
  });

  it("wraps a GetSOPSPublicKey failure in a ProvisionError naming that call, without calling SyncBundle", async () => {
    const client = createFakeGitOpsClient({
      getServiceConfigResult: { error: notFoundError() },
      getSopsPublicKeyResult: { error: fakeServiceError(13, "boom") },
    });

    await expect(
      provisionService(client, fakeEncrypt, { ...baseInput, secrets: { A: "b" } }),
    ).rejects.toMatchObject({ service: "chronicle", call: "GetSOPSPublicKey" } satisfies Partial<ProvisionError>);
    expect(client.calls.syncBundleChunks).toHaveLength(0);
  });

  it("wraps a SyncBundle failure in a ProvisionError naming that call", async () => {
    const client = createFakeGitOpsClient({
      getServiceConfigResult: { error: notFoundError() },
      syncBundleResult: { error: fakeServiceError(13, "sync boom") },
    });

    await expect(
      provisionService(client, fakeEncrypt, { ...baseInput, secrets: { A: "b" } }),
    ).rejects.toMatchObject({ service: "chronicle", call: "SyncBundle" } satisfies Partial<ProvisionError>);
  });

  it("wraps a SyncBundle response carrying `errors` in a ProvisionError naming SyncBundle", async () => {
    const client = createFakeGitOpsClient({
      getServiceConfigResult: { error: notFoundError() },
      syncBundleResult: {
        response: {
          secretsAdded: 0,
          secretsUpdated: 0,
          secretsDeleted: 0,
          syncSha: "",
          errors: ["decrypt failed for A"],
          configsSynced: 0,
        },
      },
    });

    await expect(
      provisionService(client, fakeEncrypt, { ...baseInput, secrets: { A: "b" } }),
    ).rejects.toMatchObject({ service: "chronicle", call: "SyncBundle" } satisfies Partial<ProvisionError>);
  });
});

// I-0071: tower patches tenants, their _admin application, and rotated key
// generations into portcullis's config after the hook's first install. An
// upgrade whose values still say `tenants: {}` must keep all of it (ADR-0120).
describe("provisionService on upgrade (I-0071)", () => {
  const portcullisValues: ServiceInput = {
    name: "portcullis",
    signetNamespace: "authstar-platform",
    signetService: "portcullis",
    config: { listen: "0.0.0.0:8080", logLevel: "warn", tenants: {} },
    secrets: {},
  };

  const acmeTowerWrote = {
    status: "active",
    domain: "acme.example",
    applications: {
      _admin: { upstream: "http://web.authstar-platform.svc:3000", subdomain: "authstar" },
    },
    sessionKeyGenerations: [
      { version: 1, effectiveFrom: "2026-11-01T00:00:00Z" },
      { version: 2, effectiveFrom: "2026-12-01T00:00:00Z" },
    ],
    internalKeyGenerations: [{ version: 1, effectiveFrom: "2026-11-01T00:00:00Z" }],
    identityHashKeyGenerations: [
      { version: 1, effectiveFrom: "2026-11-01T00:00:00Z" },
      { version: 2, effectiveFrom: "2026-12-02T00:00:00Z" },
    ],
  };

  const heldAfterTower = () => ({
    content: { listen: "0.0.0.0:8080", logLevel: "info", tenants: { acme: structuredClone(acmeTowerWrote) } },
    version: 4,
  });

  it("keeps a tenant tower wrote, its _admin application, and its key generations when the values hold tenants: {}", async () => {
    const client = createFakeGitOpsClient({ stored: heldAfterTower() });

    const result = await provisionService(client, fakeEncrypt, portcullisValues);

    expect(client.calls.putServiceConfig).toHaveLength(1);
    expect(client.calls.putServiceConfig[0].expectedVersion).toBe(4);
    const put = client.calls.putServiceConfig[0].content as { tenants: Record<string, unknown> };
    expect(put.tenants.acme).toEqual(acmeTowerWrote);
    expect(client.stored).toEqual({ content: put, version: 5 });
    expect(result.configVersion).toBe(5);
  });

  it("applies a value the values change", async () => {
    const client = createFakeGitOpsClient({ stored: heldAfterTower() });

    await provisionService(client, fakeEncrypt, portcullisValues);

    expect(client.stored?.content).toMatchObject({ logLevel: "warn", listen: "0.0.0.0:8080" });
  });

  it("keeps the key generations signet holds when the values set a tenant's older ones", async () => {
    const client = createFakeGitOpsClient({ stored: heldAfterTower() });
    const values: ServiceInput = {
      ...portcullisValues,
      config: {
        ...portcullisValues.config,
        tenants: {
          acme: {
            status: "active",
            identityHashKeyGenerations: [{ version: 1, effectiveFrom: "2026-11-01T00:00:00Z" }],
          },
        },
      },
    };

    await provisionService(client, fakeEncrypt, values);

    const stored = client.stored?.content as { tenants: { acme: typeof acmeTowerWrote } };
    expect(stored.tenants.acme.identityHashKeyGenerations).toEqual(acmeTowerWrote.identityHashKeyGenerations);
    expect(stored.tenants.acme.applications._admin).toEqual(acmeTowerWrote.applications._admin);
  });

  it("creates the document from the values when signet holds none", async () => {
    const client = createFakeGitOpsClient({ stored: null });

    await provisionService(client, fakeEncrypt, portcullisValues);

    expect(client.calls.putServiceConfig[0].expectedVersion).toBe(0);
    expect(client.stored).toEqual({ content: portcullisValues.config, version: 1 });
  });

  it("reads and merges again when tower patches the document between the hook's read and its put", async () => {
    let raced = false;
    const client = createFakeGitOpsClient({
      stored: heldAfterTower(),
      beforePut(fake) {
        if (raced || fake.stored === null) return;
        raced = true;
        const content = structuredClone(fake.stored.content) as { tenants: Record<string, unknown> };
        content.tenants.globex = { status: "active", domain: "globex.example" };
        fake.stored = { content, version: fake.stored.version + 1 };
      },
    });

    const result = await provisionService(client, fakeEncrypt, portcullisValues);

    expect(client.calls.getServiceConfig).toHaveLength(2);
    expect(client.calls.putServiceConfig.map((p) => p.expectedVersion)).toEqual([4, 5]);
    const stored = client.stored?.content as { tenants: Record<string, unknown> };
    expect(Object.keys(stored.tenants).sort()).toEqual(["acme", "globex"]);
    expect(result.configVersion).toBe(6);
  });

  it("reads and merges again when a document is made between a read that found none and the put", async () => {
    let raced = false;
    const client = createFakeGitOpsClient({
      stored: null,
      beforePut(fake) {
        if (raced) return;
        raced = true;
        fake.stored = heldAfterTower();
      },
    });

    await provisionService(client, fakeEncrypt, portcullisValues);

    expect(client.calls.putServiceConfig.map((p) => p.expectedVersion)).toEqual([0, 4]);
    expect((client.stored?.content as { tenants: Record<string, unknown> }).tenants.acme).toEqual(acmeTowerWrote);
  });

  it(`fails with a ProvisionError naming PutServiceConfig after ${MAX_CONFIG_PUT_ATTEMPTS} conflicting puts`, async () => {
    const client = createFakeGitOpsClient({
      stored: heldAfterTower(),
      beforePut(fake) {
        if (fake.stored) fake.stored = { ...fake.stored, version: fake.stored.version + 1 };
      },
    });

    await expect(provisionService(client, fakeEncrypt, portcullisValues)).rejects.toMatchObject({
      service: "portcullis",
      call: "PutServiceConfig",
    } satisfies Partial<ProvisionError>);
    expect(client.calls.getServiceConfig).toHaveLength(MAX_CONFIG_PUT_ATTEMPTS);
    expect(client.calls.putServiceConfig).toHaveLength(MAX_CONFIG_PUT_ATTEMPTS);
  });
});
