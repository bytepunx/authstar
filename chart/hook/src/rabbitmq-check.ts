import { connect as amqplibConnect } from "amqplib";

import type { ServiceInput, ServiceName } from "./config.js";

/** The services whose secrets carry a `rabbitmqUrl`, in SERVICE_ORDER; the check opens a connection for each. */
export const RABBITMQ_SERVICES: readonly ServiceName[] = ["chronicle", "herald", "keep", "lookout", "tower"];

/** Opens an AMQP connection with a URL; the check closes what it returns at once. */
export type AmqpConnect = (url: string) => Promise<{ close(): Promise<void> }>;

/** The lines the check writes: one per service that connects, and the one failure. */
export interface CheckLogger {
  log(message: string): void;
  error(message: string): void;
}

/** A service whose RabbitMQ URL is missing or whose connection the broker refused or could not take. */
export class RabbitmqCheckError extends Error {
  readonly service: string;
  readonly host: string;
  readonly vhost: string;
  readonly reason: string;

  constructor(service: string, host: string, vhost: string, reason: string) {
    super(
      `rabbitmq check: service "${service}" cannot connect to ${host} vhost "${vhost}": ${reason}; ` +
        `make the vhost and the service's user, or correct ${service}.secrets.rabbitmqUrl in the chart's values (see chart/README.md)`,
    );
    this.name = "RabbitmqCheckError";
    this.service = service;
    this.host = host;
    this.vhost = vhost;
    this.reason = reason;
  }
}

/** The real adapter: connects with amqplib, failing after timeoutMs when the host does not answer. */
export function amqpConnect(timeoutMs = 10000): AmqpConnect {
  return (url) => amqplibConnect(url, { timeout: timeoutMs });
}

interface Target {
  host: string;
  vhost: string;
  secrets: string[];
}

function describeUrl(service: string, raw: string): Target {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new RabbitmqCheckError(service, "(unparsed)", "(unparsed)", "its rabbitmqUrl is not a valid URL");
  }
  if (url.protocol !== "amqp:" && url.protocol !== "amqps:") {
    throw new RabbitmqCheckError(service, url.host || "(none)", "(none)", `its rabbitmqUrl has scheme ${url.protocol}, not amqp: or amqps:`);
  }
  const port = url.port || (url.protocol === "amqps:" ? "5671" : "5672");
  const path = url.pathname.replace(/^\//, "");
  const vhost = path === "" ? "/" : decodeURIComponent(path);
  const secrets = [raw];
  if (url.password !== "") {
    secrets.push(url.password, decodeURIComponent(url.password));
  }
  return { host: `${url.hostname}:${port}`, vhost, secrets };
}

function scrub(text: string, secrets: string[]): string {
  let out = text;
  for (const secret of [...secrets].sort((a, b) => b.length - a.length)) {
    if (secret !== "") {
      out = out.split(secret).join("***");
    }
  }
  return out;
}

/**
 * Opens and closes an AMQP connection with the rabbitmqUrl of each service in
 * RABBITMQ_SERVICES, in order, and throws a RabbitmqCheckError for the first
 * that is missing or refused, naming the service, host, vhost, and the
 * broker's reason, never the password.
 */
export async function checkRabbitmq(inputs: ServiceInput[], connect: AmqpConnect, logger: CheckLogger): Promise<void> {
  for (const input of inputs) {
    if (!RABBITMQ_SERVICES.includes(input.name)) {
      continue;
    }
    try {
      const raw = input.secrets.rabbitmqUrl;
      if (typeof raw !== "string" || raw === "") {
        throw new RabbitmqCheckError(input.name, "(none)", "(none)", "no rabbitmqUrl in its secrets");
      }
      const target = describeUrl(input.name, raw);
      let connection: { close(): Promise<void> };
      try {
        connection = await connect(raw);
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        throw new RabbitmqCheckError(input.name, target.host, target.vhost, scrub(reason || "connection failed", target.secrets));
      }
      logger.log(`rabbitmq check: ${input.name} connects to ${target.host} vhost "${target.vhost}"`);
      try {
        await connection.close();
      } catch (err) {
        // The connection opened, which is all the check asks; a failed close is noted, not fatal.
        const reason = err instanceof Error ? err.message : String(err);
        logger.log(`rabbitmq check: ${input.name}: closing the connection failed: ${scrub(reason, target.secrets)}`);
      }
    } catch (err) {
      logger.error(err instanceof Error ? err.message : String(err));
      throw err;
    }
  }
}
