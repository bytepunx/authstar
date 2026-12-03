import { describe, it, expect } from "vitest";
import type { adminv1 } from "@bytepunx/signet-client";
import { POLICY_GRANTS, PolicyGrantError, grantsFor, reconcilePolicies, type PolicyScope } from "./policies.js";
import { createFakeAdminClient } from "./testing/fakeAdminClient.js";
import { fakeServiceError } from "./testing/fakeGitOpsClient.js";

const scope: PolicyScope = {
  trustDomain: "example.org",
  releaseNamespace: "authstar",
  signetNamespace: "authstar-platform",
};

const HERALD = "spiffe://example.org/ns/authstar/sa/herald";
const TOWER = "spiffe://example.org/ns/authstar/sa/tower";

function silentLogger(): { logs: string[]; errors: string[]; log(m: string): void; error(m: string): void } {
  const logs: string[] = [];
  const errors: string[] = [];
  return { logs, errors, log: (m) => logs.push(m), error: (m) => errors.push(m) };
}

function policy(spiffeId: string, target: string, permissions: string[] = ["put"]): adminv1.PolicyInfo {
  return {
    id: `${spiffeId}-${target}`,
    spiffeId,
    namespace: "authstar-platform",
    pattern: `authstar-platform/${target}/*`,
    permissions,
    createdAt: "",
  };
}

describe("grantsFor", () => {
  it("resolves ADR-0103's four grants from the trust domain, release namespace, and signet namespace", () => {
    expect(POLICY_GRANTS).toHaveLength(4);
    expect(grantsFor(scope).map((g) => [g.spiffeId, g.namespace, g.service, g.pattern])).toEqual([
      [HERALD, "authstar-platform", "tower", "authstar-platform/tower/*"],
      [HERALD, "authstar-platform", "keep", "authstar-platform/keep/*"],
      [HERALD, "authstar-platform", "portcullis", "authstar-platform/portcullis/*"],
      [TOWER, "authstar-platform", "portcullis", "authstar-platform/portcullis/*"],
    ]);
  });
});

describe("reconcilePolicies", () => {
  it("creates all four grants on a fresh signet", async () => {
    const client = createFakeAdminClient();
    const logger = silentLogger();

    const result = await reconcilePolicies(client, scope, logger);

    expect(client.calls.listPolicies).toHaveLength(1);
    expect(client.calls.createPolicy).toEqual([
      { spiffeId: HERALD, namespace: "authstar-platform", service: "tower", secretName: "*", permissions: ["put"] },
      { spiffeId: HERALD, namespace: "authstar-platform", service: "keep", secretName: "*", permissions: ["put"] },
      { spiffeId: HERALD, namespace: "authstar-platform", service: "portcullis", secretName: "*", permissions: ["put"] },
      { spiffeId: TOWER, namespace: "authstar-platform", service: "portcullis", secretName: "*", permissions: ["put"] },
    ]);
    expect(result.created).toHaveLength(4);
    expect(result.present).toHaveLength(0);
    expect(logger.logs).toContain(`policy created: ${HERALD} -> put on authstar-platform/tower/*`);
  });

  it("creates only the grants that are missing", async () => {
    const client = createFakeAdminClient({
      policies: [policy(HERALD, "tower"), policy(TOWER, "portcullis", ["*"])],
    });
    const logger = silentLogger();

    const result = await reconcilePolicies(client, scope, logger);

    expect(client.calls.createPolicy.map((r) => [r.spiffeId, r.service])).toEqual([
      [HERALD, "keep"],
      [HERALD, "portcullis"],
    ]);
    expect(result.present.map((g) => [g.writer, g.target])).toEqual([
      ["herald", "tower"],
      ["tower", "portcullis"],
    ]);
    expect(logger.logs).toContain(`policy present: ${HERALD} -> put on authstar-platform/tower/*`);
  });

  it("creates nothing when every grant is present", async () => {
    const client = createFakeAdminClient({
      policies: [
        policy(HERALD, "tower"),
        policy(HERALD, "keep"),
        policy(HERALD, "portcullis"),
        policy(TOWER, "portcullis"),
      ],
    });

    const result = await reconcilePolicies(client, scope, silentLogger());

    expect(client.calls.listPolicies).toHaveLength(1);
    expect(client.calls.createPolicy).toHaveLength(0);
    expect(result.created).toHaveLength(0);
    expect(result.present).toHaveLength(4);
  });

  it("counts a policy with the grant's ID and pattern but without put as missing", async () => {
    const client = createFakeAdminClient({ policies: [policy(HERALD, "tower", ["read"])] });

    const result = await reconcilePolicies(client, scope, silentLogger());

    expect(client.calls.createPolicy[0]).toMatchObject({ spiffeId: HERALD, service: "tower" });
    expect(result.created).toHaveLength(4);
  });

  it("throws on a refused create, naming the grant and signet's error, and creates nothing after it", async () => {
    const client = createFakeAdminClient({
      createError: (req) => (req.service === "keep" ? fakeServiceError(7, "permission denied: admin token required") : null),
    });

    const run = reconcilePolicies(client, scope, silentLogger());

    await expect(run).rejects.toBeInstanceOf(PolicyGrantError);
    await expect(run).rejects.toThrow(`${HERALD} -> put on authstar-platform/keep/*`);
    await expect(run).rejects.toThrow("permission denied: admin token required");
    expect(client.calls.createPolicy.map((r) => r.service)).toEqual(["tower", "keep"]);
  });

  it("throws on a failed list, creating nothing", async () => {
    const client = createFakeAdminClient({ listError: fakeServiceError(14, "unavailable") });

    const run = reconcilePolicies(client, scope, silentLogger());

    await expect(run).rejects.toThrow("ListPolicies failed: unavailable");
    await expect(run).rejects.toMatchObject({ grant: null });
    expect(client.calls.createPolicy).toHaveLength(0);
  });
});
