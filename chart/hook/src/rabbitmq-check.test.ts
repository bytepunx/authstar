import { describe, it, expect } from "vitest";

import { checkRabbitmq, RabbitmqCheckError, RABBITMQ_SERVICES, type AmqpConnect, type CheckLogger } from "./rabbitmq-check.js";
import { SERVICE_ORDER, type ServiceInput, type ServiceName } from "./config.js";

const PASSWORD = "s3cr3t-p4ss";

function urlFor(name: string): string {
  return `amqp://${name}:${PASSWORD}@rabbitmq.rabbitmq.svc.cluster.local:5672/authstar`;
}

function inputs(overrides: Partial<Record<ServiceName, Record<string, unknown>>> = {}): ServiceInput[] {
  return SERVICE_ORDER.map((name) => ({
    name,
    signetNamespace: "authstar",
    signetService: name,
    config: {},
    secrets: overrides[name] ?? (RABBITMQ_SERVICES.includes(name) ? { rabbitmqUrl: urlFor(name) } : {}),
  }));
}

function recordingLogger(): CheckLogger & { logs: string[]; errors: string[] } {
  const logs: string[] = [];
  const errors: string[] = [];
  return { logs, errors, log: (m) => logs.push(m), error: (m) => errors.push(m) };
}

function fakeConnect(fail: Record<string, Error> = {}): AmqpConnect & { urls: string[]; closed: number } {
  const urls: string[] = [];
  const fn = Object.assign(
    async (url: string) => {
      urls.push(url);
      const user = new URL(url).username;
      if (fail[user]) {
        throw fail[user];
      }
      return {
        close: async () => {
          fn.closed += 1;
        },
      };
    },
    { urls, closed: 0 },
  );
  return fn;
}

async function failure(promise: Promise<void>): Promise<RabbitmqCheckError> {
  try {
    await promise;
  } catch (err) {
    expect(err).toBeInstanceOf(RabbitmqCheckError);
    return err as RabbitmqCheckError;
  }
  throw new Error("expected the check to fail");
}

function expectNoPassword(err: RabbitmqCheckError, logger: { logs: string[]; errors: string[] }): void {
  for (const text of [err.message, err.reason, ...logger.logs, ...logger.errors]) {
    expect(text).not.toContain(PASSWORD);
  }
}

describe("checkRabbitmq", () => {
  it("connects with every RabbitMQ service's URL, closes each, and never connects for the others", async () => {
    const connect = fakeConnect();
    const logger = recordingLogger();

    await checkRabbitmq(inputs(), connect, logger);

    expect(connect.urls).toEqual(RABBITMQ_SERVICES.map(urlFor));
    expect(connect.closed).toBe(5);
    expect(logger.errors).toEqual([]);
    expect(logger.logs).toHaveLength(5);
    expect(logger.logs[0]).toContain('chronicle connects to rabbitmq.rabbitmq.svc.cluster.local:5672 vhost "authstar"');
    for (const line of logger.logs) {
      expect(line).not.toContain(PASSWORD);
    }
  });

  it("names the service, host, vhost, and the broker's reason for a refused login, and stops there", async () => {
    const refused = new Error(
      "Handshake terminated by server: 403 (ACCESS-REFUSED) with message \"ACCESS_REFUSED - Login was refused using authentication mechanism PLAIN.\"",
    );
    const connect = fakeConnect({ keep: refused });
    const logger = recordingLogger();

    const err = await failure(checkRabbitmq(inputs(), connect, logger));

    expect(err).toMatchObject({ service: "keep", host: "rabbitmq.rabbitmq.svc.cluster.local:5672", vhost: "authstar" });
    expect(err.reason).toContain("ACCESS_REFUSED");
    expect(err.message).toContain('service "keep"');
    expect(connect.urls).toEqual([urlFor("chronicle"), urlFor("herald"), urlFor("keep")]);
    expect(logger.errors).toEqual([err.message]);
    expectNoPassword(err, logger);
  });

  it("names an unknown vhost", async () => {
    const vhost = new Error(
      "Connection closed: 530 (NOT-ALLOWED) with message \"NOT_ALLOWED - vhost authstar not found\"",
    );
    const connect = fakeConnect({ chronicle: vhost });
    const logger = recordingLogger();

    const err = await failure(checkRabbitmq(inputs(), connect, logger));

    expect(err).toMatchObject({ service: "chronicle", vhost: "authstar" });
    expect(err.reason).toContain("vhost authstar not found");
    expect(connect.urls).toHaveLength(1);
    expectNoPassword(err, logger);
  });

  it("names an unreachable host", async () => {
    const unreachable = Object.assign(new Error("connect ECONNREFUSED 10.43.0.9:5672"), { code: "ECONNREFUSED" });
    const connect = fakeConnect({ tower: unreachable });
    const logger = recordingLogger();

    const err = await failure(checkRabbitmq(inputs(), connect, logger));

    expect(err).toMatchObject({ service: "tower", host: "rabbitmq.rabbitmq.svc.cluster.local:5672" });
    expect(err.reason).toContain("ECONNREFUSED");
    expectNoPassword(err, logger);
  });

  it("reports a service whose secrets hold no rabbitmqUrl as missing, not skipped", async () => {
    const connect = fakeConnect();
    const logger = recordingLogger();

    const err = await failure(checkRabbitmq(inputs({ herald: { otherSecret: "x" } }), connect, logger));

    expect(err).toMatchObject({ service: "herald", reason: "no rabbitmqUrl in its secrets" });
    expect(connect.urls).toEqual([urlFor("chronicle")]);
    expect(logger.errors).toEqual([err.message]);
  });

  it("scrubs the URL and the password from a broker reason that embeds them", async () => {
    const leaky = new Error(`Socket closed abruptly during opening handshake for ${urlFor("lookout")} (password ${PASSWORD})`);
    const connect = fakeConnect({ lookout: leaky });
    const logger = recordingLogger();

    const err = await failure(checkRabbitmq(inputs(), connect, logger));

    expect(err.service).toBe("lookout");
    expect(err.reason).toContain("Socket closed abruptly");
    expectNoPassword(err, logger);
  });

  it("takes the default vhost from a URL with no path", async () => {
    const url = `amqp://lookout:${PASSWORD}@rabbitmq:5672`;
    const connect = fakeConnect({ lookout: new Error("refused") });
    const logger = recordingLogger();

    const err = await failure(checkRabbitmq(inputs({ lookout: { rabbitmqUrl: url } }), connect, logger));

    expect(err).toMatchObject({ service: "lookout", host: "rabbitmq:5672", vhost: "/" });
  });
});
