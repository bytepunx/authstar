import { ProvisionError } from "./errors.js";
import { provisionService, type EncryptForSecret, type GitOpsClientLike, type ProvisionResult } from "./provision.js";
import type { ServiceInput } from "./config.js";
import { checkRabbitmq, type AmqpConnect } from "./rabbitmq-check.js";
import { PolicyGrantError, reconcilePolicies, type AdminClientLike, type PolicyScope } from "./policies.js";

export interface Logger {
  log(message: string): void;
  error(message: string): void;
}

export const consoleLogger: Logger = {
  log: (message) => console.log(`authstar-provision: ${message}`),
  error: (message) => console.error(`authstar-provision: ${message}`),
};

/**
 * What runProvisioning does before it writes any bundle. rabbitmq is the
 * connect function the RabbitMQ check uses, or null when hook.checks.rabbitmq
 * turns the check off. policies is the admin client and scope ADR-0103's
 * grants are reconciled with, or null when hook.policies.create turns the
 * step off. index.ts builds both, so this module does no I/O of its own.
 */
export interface Preflight {
  rabbitmq: AmqpConnect | null;
  policies: { client: AdminClientLike; scope: PolicyScope } | null;
}

/**
 * Runs the RabbitMQ check, then reconciles ADR-0103's signet policy grants,
 * then provisionService for every input in order, stopping immediately on
 * the first failure (Story 001: "does not attempt remaining services").
 * Already-succeeded services' pushes are left in place -- both signet RPCs
 * are independently idempotent per service, and the grant reconcile creates
 * only missing grants, so re-running the whole hook (e.g. via a retried
 * `helm upgrade`) is safe. A failed check or a refused grant throws before
 * any service is provisioned, so no bundle is written.
 */
export async function runProvisioning(
  inputs: ServiceInput[],
  client: GitOpsClientLike,
  encrypt: EncryptForSecret,
  logger: Logger = consoleLogger,
  preflight: Preflight = { rabbitmq: null, policies: null },
): Promise<ProvisionResult[]> {
  // Preflight: the RabbitMQ prerequisite (ADR-0119), before any bundle.
  if (preflight.rabbitmq) {
    await checkRabbitmq(inputs, preflight.rabbitmq, logger);
  } else {
    logger.log("rabbitmq check: off (hook.checks.rabbitmq is false)");
  }

  // ADR-0103's cross-service write grants, before any bundle: a check that
  // writes nothing runs first, so a missing prerequisite leaves signet as it was.
  if (preflight.policies) {
    try {
      const { created, present } = await reconcilePolicies(preflight.policies.client, preflight.policies.scope, logger);
      logger.log(`policy grants: ${created.length} created, ${present.length} present`);
    } catch (err) {
      if (err instanceof PolicyGrantError) {
        logger.error(err.message);
      }
      throw err;
    }
  } else {
    logger.log("policy grants: off (hook.policies.create is false)");
  }

  const results: ProvisionResult[] = [];

  for (const input of inputs) {
    logger.log(`provisioning ${input.name} (signet namespace=${input.signetNamespace})...`);
    let result: ProvisionResult;
    try {
      result = await provisionService(client, encrypt, input);
    } catch (err) {
      if (err instanceof ProvisionError) {
        logger.error(`service "${err.service}" failed at ${err.call}: ${err.message}`);
      } else {
        logger.error(`service "${input.name}" failed: ${err instanceof Error ? err.message : String(err)}`);
      }
      throw err;
    }
    logger.log(`${input.name}: config version=${result.configVersion}, secrets changed=${result.secretsChanged}`);
    results.push(result);
  }

  logger.log(`success -- provisioned ${results.length} service(s):`);
  for (const result of results) {
    logger.log(`  - ${result.service}: config version=${result.configVersion}, secrets changed=${result.secretsChanged}`);
  }

  return results;
}
