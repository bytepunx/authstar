import { describe, it, expect, vi } from "vitest";
import { runProvisioning, type Logger } from "./runner.js";
import type { ServiceInput } from "./config.js";
import { createFakeGitOpsClient, notFoundError, fakeServiceError } from "./testing/fakeGitOpsClient.js";
import { RABBITMQ_SERVICES, RabbitmqCheckError, type AmqpConnect } from "./rabbitmq-check.js";
import { createFakeAdminClient } from "./testing/fakeAdminClient.js";
import { grantsFor, PolicyGrantError, type PolicyScope } from "./policies.js";

function input(name: ServiceInput["name"]): ServiceInput {
  return { name, signetNamespace: "authstar-platform", signetService: name, config: {}, secrets: {} };
}

function silentLogger(): Logger & { logs: string[]; errors: string[] } {
  const logs: string[] = [];
  const errors: string[] = [];
  return {
    logs,
    errors,
    log: (m) => logs.push(m),
    error: (m) => errors.push(m),
  };
}

const fakeEncrypt = vi.fn(async (_k: string, v: string) => new TextEncoder().encode(v));

describe("runProvisioning", () => {
  it("provisions every service in the fixed order and logs a success summary", async () => {
    const order: ServiceInput["name"][] = [
      "chronicle",
      "herald",
      "keep",
      "lookout",
      "portcullis",
      "steward",
      "tower",
      "web",
    ];
    const client = createFakeGitOpsClient({ getServiceConfigResult: { error: notFoundError() } });
    const logger = silentLogger();

    const results = await runProvisioning(order.map(input), client, fakeEncrypt, logger);

    expect(results.map((r) => r.service)).toEqual(order);
    expect(client.calls.putServiceConfig.length).toBe(8);
    expect(logger.logs.some((l) => l.includes("success"))).toBe(true);
    expect(logger.errors).toHaveLength(0);
  });

  it("stops at the first failure and does not attempt remaining services", async () => {
    let call = 0;
    const client = createFakeGitOpsClient({ getServiceConfigResult: { error: notFoundError() } });
    // Force the second service's PutServiceConfig to fail by swapping the
    // fake's method after the first successful call.
    const originalPut = client.putServiceConfig.bind(client);
    client.putServiceConfig = (request, callback) => {
      call += 1;
      if (call === 2) {
        callback(fakeServiceError(13, "boom"), undefined as never);
        return;
      }
      return originalPut(request, callback);
    };

    const logger = silentLogger();
    const inputs = [input("chronicle"), input("herald"), input("keep")];

    await expect(runProvisioning(inputs, client, fakeEncrypt, logger)).rejects.toMatchObject({
      service: "herald",
      call: "PutServiceConfig",
    });

    // chronicle succeeded, herald failed, keep must never have been attempted.
    expect(client.calls.getServiceConfig.map((r) => r.service)).toEqual(["chronicle", "herald"]);
    expect(logger.errors).toHaveLength(1);
    expect(logger.errors[0]).toContain("herald");
    expect(logger.errors[0]).toContain("PutServiceConfig");
    expect(logger.logs.some((l) => l.includes("success"))).toBe(false);
  });
});

const ALL_SERVICES: ServiceInput["name"][] = [
  "chronicle",
  "herald",
  "keep",
  "lookout",
  "portcullis",
  "steward",
  "tower",
  "web",
];

function inputWithUrl(name: ServiceInput["name"]): ServiceInput {
  const secrets: Record<string, unknown> = RABBITMQ_SERVICES.includes(name)
    ? { rabbitmqUrl: `amqp://${name}:pw-${name}@rabbitmq.test:5672/authstar` }
    : {};
  return { name, signetNamespace: "authstar-platform", signetService: name, config: {}, secrets };
}

/** A fake connect that records each URL, with the bundle calls made before it, and refuses the URLs given. */
function recordingConnect(
  client: ReturnType<typeof createFakeGitOpsClient>,
  refuse: Record<string, string> = {},
): AmqpConnect & { urls: string[]; bundleCallsSeen: number[] } {
  const urls: string[] = [];
  const bundleCallsSeen: number[] = [];
  const connect = async (url: string) => {
    urls.push(url);
    bundleCallsSeen.push(client.calls.getServiceConfig.length + client.calls.putServiceConfig.length);
    const reason = Object.entries(refuse).find(([svc]) => url.includes(`//${svc}:`))?.[1];
    if (reason) {
      throw new Error(reason);
    }
    return { close: async () => {} };
  };
  return Object.assign(connect, { urls, bundleCallsSeen });
}

describe("runProvisioning's RabbitMQ preflight", () => {
  it("checks every RabbitMQ service before any bundle call, then provisions all services", async () => {
    const client = createFakeGitOpsClient({ getServiceConfigResult: { error: notFoundError() } });
    const connect = recordingConnect(client);
    const logger = silentLogger();

    const results = await runProvisioning(ALL_SERVICES.map(inputWithUrl), client, fakeEncrypt, logger, {
      rabbitmq: connect,
      policies: null,
    });

    expect(connect.urls).toHaveLength(RABBITMQ_SERVICES.length);
    expect(connect.bundleCallsSeen.every((n) => n === 0)).toBe(true);
    expect(results.map((r) => r.service)).toEqual(ALL_SERVICES);
    expect(client.calls.putServiceConfig.length).toBe(8);
    expect(logger.errors).toHaveLength(0);
  });

  it("stops on a refused connection, naming the service, and writes no bundle", async () => {
    const client = createFakeGitOpsClient({ getServiceConfigResult: { error: notFoundError() } });
    const connect = recordingConnect(client, { keep: "Handshake terminated by server: 403 (ACCESS-REFUSED)" });
    const logger = silentLogger();

    const run = runProvisioning(ALL_SERVICES.map(inputWithUrl), client, fakeEncrypt, logger, { rabbitmq: connect, policies: null });

    await expect(run).rejects.toBeInstanceOf(RabbitmqCheckError);
    await expect(run).rejects.toMatchObject({ service: "keep", host: "rabbitmq.test:5672", vhost: "authstar" });
    expect(client.calls.getServiceConfig).toHaveLength(0);
    expect(client.calls.putServiceConfig).toHaveLength(0);
    expect(client.calls.getSopsPublicKey).toHaveLength(0);
    expect(client.calls.syncBundleChunks).toHaveLength(0);
    expect(logger.errors.join("\n")).toContain("keep");
    expect(logger.errors.join("\n")).not.toContain("pw-keep");
    expect(logger.logs.some((l) => l.includes("success"))).toBe(false);
  });

  it("never connects with the check off and provisions as before", async () => {
    const client = createFakeGitOpsClient({ getServiceConfigResult: { error: notFoundError() } });
    const connect = recordingConnect(client);
    const logger = silentLogger();

    const results = await runProvisioning(ALL_SERVICES.map(inputWithUrl), client, fakeEncrypt, logger, {
      rabbitmq: null,
      policies: null,
    });

    expect(connect.urls).toHaveLength(0);
    expect(results.map((r) => r.service)).toEqual(ALL_SERVICES);
    expect(client.calls.putServiceConfig.length).toBe(8);
  });
});

const SCOPE: PolicyScope = {
  trustDomain: "example.test",
  releaseNamespace: "authstar-platform",
  signetNamespace: "authstar-platform",
};

describe("runProvisioning's signet policy grants", () => {
  it("reconciles the grants before the first bundle call, after the RabbitMQ check", async () => {
    const client = createFakeGitOpsClient({ getServiceConfigResult: { error: notFoundError() } });
    const [present] = grantsFor(SCOPE);
    const admin = createFakeAdminClient({
      policies: [
        {
          id: "p-1",
          spiffeId: present.spiffeId,
          namespace: present.namespace,
          pattern: present.pattern,
          permissions: ["put"],
          createdAt: "",
        },
      ],
    });
    const sequence: string[] = [];
    const originalList = admin.listPolicies.bind(admin);
    admin.listPolicies = (request, callback) => {
      sequence.push("listPolicies");
      return originalList(request, callback);
    };
    const originalCreate = admin.createPolicy.bind(admin);
    admin.createPolicy = (request, callback) => {
      sequence.push("createPolicy");
      return originalCreate(request, callback);
    };
    const originalPut = client.putServiceConfig.bind(client);
    client.putServiceConfig = (request, callback) => {
      sequence.push("putServiceConfig");
      return originalPut(request, callback);
    };
    const connect: AmqpConnect = async () => {
      sequence.push("rabbitmq");
      return { close: async () => {} };
    };
    const logger = silentLogger();

    const results = await runProvisioning(ALL_SERVICES.map(inputWithUrl), client, fakeEncrypt, logger, {
      rabbitmq: connect,
      policies: { client: admin, scope: SCOPE },
    });

    expect(results.map((r) => r.service)).toEqual(ALL_SERVICES);
    const firstPut = sequence.indexOf("putServiceConfig");
    expect(sequence.lastIndexOf("rabbitmq")).toBeLessThan(sequence.indexOf("listPolicies"));
    expect(sequence.lastIndexOf("createPolicy")).toBeLessThan(firstPut);
    expect(admin.calls.createPolicy).toHaveLength(3);
    for (const grant of grantsFor(SCOPE)) {
      const line = `${grant.spiffeId} -> put on ${grant.pattern}`;
      const isPresent = grant.spiffeId === present.spiffeId && grant.pattern === present.pattern;
      const expected = isPresent ? `policy present: ${line}` : `policy created: ${line}`;
      expect(logger.logs).toContain(expected);
    }
    expect(logger.errors).toHaveLength(0);
  });

  it("stops on a refused grant, naming it, and writes no bundle", async () => {
    const client = createFakeGitOpsClient({ getServiceConfigResult: { error: notFoundError() } });
    const admin = createFakeAdminClient({
      createError: (request) =>
        request.service === "keep" ? fakeServiceError(7, "permission denied: token may not create policies") : null,
    });
    const logger = silentLogger();

    const run = runProvisioning(ALL_SERVICES.map(inputWithUrl), client, fakeEncrypt, logger, {
      rabbitmq: null,
      policies: { client: admin, scope: SCOPE },
    });

    await expect(run).rejects.toBeInstanceOf(PolicyGrantError);
    await expect(run).rejects.toThrow("spiffe://example.test/ns/authstar-platform/sa/herald -> put on authstar-platform/keep/*");
    expect(admin.calls.createPolicy.map((r) => r.service)).toEqual(["tower", "keep"]);
    expect(client.calls.getServiceConfig).toHaveLength(0);
    expect(client.calls.putServiceConfig).toHaveLength(0);
    expect(client.calls.getSopsPublicKey).toHaveLength(0);
    expect(client.calls.syncBundleChunks).toHaveLength(0);
    expect(logger.errors.join("\n")).toContain("permission denied");
    expect(logger.logs.some((l) => l.includes("success"))).toBe(false);
  });

  it("makes no admin call with hook.policies.create off and provisions as before", async () => {
    const client = createFakeGitOpsClient({ getServiceConfigResult: { error: notFoundError() } });
    const admin = createFakeAdminClient();
    const logger = silentLogger();

    const results = await runProvisioning(ALL_SERVICES.map(inputWithUrl), client, fakeEncrypt, logger, {
      rabbitmq: null,
      policies: null,
    });

    expect(admin.calls.listPolicies).toHaveLength(0);
    expect(admin.calls.createPolicy).toHaveLength(0);
    expect(logger.logs).toContain("policy grants: off (hook.policies.create is false)");
    expect(results.map((r) => r.service)).toEqual(ALL_SERVICES);
    expect(client.calls.putServiceConfig.length).toBe(8);
  });
});
