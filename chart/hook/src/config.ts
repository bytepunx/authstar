import { readFileSync } from "node:fs";

// Fixed provisioning order (Story 001, Provisioning hook section) -- the
// hook enforces this itself rather than trusting the ConfigMap/Secret's own
// JSON key order (object key order isn't a JSON guarantee worth relying on
// for something this load-bearing).
export const SERVICE_ORDER = [
  "chronicle",
  "herald",
  "keep",
  "lookout",
  "portcullis",
  "steward",
  "tower",
  "web",
] as const;

export type ServiceName = (typeof SERVICE_ORDER)[number];

export interface ServiceInput {
  name: ServiceName;
  signetNamespace: string;
  signetService: string;
  config: unknown;
  secrets: Record<string, unknown>;
}

interface ConfigDocEntry {
  signetNamespace: string;
  signetService: string;
  config: unknown;
}

interface ConfigDoc {
  services: Record<string, ConfigDocEntry>;
  checks?: Record<string, unknown>;
  policies?: Record<string, unknown>;
}

/**
 * The hook's signet policy step (ADR-0103's grants): whether it runs, and the
 * values the grants' SPIFFE IDs and target pattern are built from.
 */
export interface HookPolicies {
  /** hook.policies.create: list signet's policies and create each missing grant before any bundle is written. */
  create: boolean;
  /** global.trustDomain: the trust domain of the writers' SPIFFE IDs. */
  trustDomain: string;
  /** The release namespace: the namespace of the writers' SPIFFE IDs. */
  releaseNamespace: string;
  /** global.signet.namespace: the signet namespace of the grants' target pattern. */
  signetNamespace: string;
}

// Each field of config.json's policies object, with the value the chart takes it from.
const POLICY_FIELDS = [
  ["trustDomain", "global.trustDomain"],
  ["releaseNamespace", "the release namespace (helm --namespace)"],
  ["signetNamespace", "global.signet.namespace"],
] as const;

/** The hook's pre-provisioning checks, each on unless the chart's values turn it off. */
export interface HookChecks {
  /** hook.checks.rabbitmq: connect with each RabbitMQ-using service's rabbitmqUrl before any bundle is written. */
  rabbitmq: boolean;
}

interface SecretsDocEntry {
  signetNamespace: string;
  signetService: string;
  secrets: Record<string, unknown>;
}

interface SecretsDoc {
  services: Record<string, SecretsDocEntry>;
}

/**
 * Reads hook.checks from templates/hook-configmap.yaml's config.json: a check
 * whose key is absent is on; an explicit boolean is taken as given.
 */
export function loadHookChecks(configPath: string): HookChecks {
  const configDoc = JSON.parse(readFileSync(configPath, "utf8")) as ConfigDoc;
  const checks = configDoc.checks ?? {};
  const rabbitmq = checks.rabbitmq;
  if (rabbitmq === undefined) {
    return { rabbitmq: true };
  }
  if (typeof rabbitmq !== "boolean") {
    throw new Error(
      `config.ts: checks.rabbitmq in ${configPath} is ${JSON.stringify(rabbitmq)}, not a boolean; set hook.checks.rabbitmq to true or false in the chart's values`,
    );
  }
  return { rabbitmq };
}

/**
 * Reads hook.policies from templates/hook-configmap.yaml's config.json: an
 * absent policies object or create key is on. With create on, the trust domain
 * and both namespaces must be set; with it off they may be empty.
 */
export function loadHookPolicies(configPath: string): HookPolicies {
  const configDoc = JSON.parse(readFileSync(configPath, "utf8")) as ConfigDoc;
  const policies = configDoc.policies ?? {};
  const create = policies.create ?? true;
  if (typeof create !== "boolean") {
    throw new Error(
      `config.ts: policies.create in ${configPath} is ${JSON.stringify(create)}, not a boolean; set hook.policies.create to true or false in the chart's values`,
    );
  }
  const read = (key: string): string => {
    const value = policies[key];
    return typeof value === "string" ? value : "";
  };
  const result: HookPolicies = {
    create,
    trustDomain: read("trustDomain"),
    releaseNamespace: read("releaseNamespace"),
    signetNamespace: read("signetNamespace"),
  };
  if (create) {
    for (const [key, source] of POLICY_FIELDS) {
      if (!result[key]) {
        throw new Error(
          `config.ts: policies.${key} in ${configPath} is empty; the hook needs it to build ADR-0103's policy grants: set ${source}, or set hook.policies.create to false`,
        );
      }
    }
  }
  return result;
}

/**
 * Loads and merges templates/hook-configmap.yaml's config.json and
 * templates/hook-secret.yaml's secrets.json into one ordered list of
 * per-service inputs, in SERVICE_ORDER.
 */
export function loadServiceInputs(configPath: string, secretsPath: string): ServiceInput[] {
  const configDoc = JSON.parse(readFileSync(configPath, "utf8")) as ConfigDoc;
  const secretsDoc = JSON.parse(readFileSync(secretsPath, "utf8")) as SecretsDoc;

  return SERVICE_ORDER.map((name) => {
    const configEntry = configDoc.services?.[name];
    const secretsEntry = secretsDoc.services?.[name];
    if (!configEntry) {
      throw new Error(`config.ts: missing config entry for service "${name}" in ${configPath}`);
    }
    if (!secretsEntry) {
      throw new Error(`config.ts: missing secrets entry for service "${name}" in ${secretsPath}`);
    }
    return {
      name,
      signetNamespace: configEntry.signetNamespace,
      signetService: configEntry.signetService,
      config: configEntry.config,
      secrets: secretsEntry.secrets ?? {},
    };
  });
}
