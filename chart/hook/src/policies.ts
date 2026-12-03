import type { ServiceError } from "@grpc/grpc-js";
import type { adminv1 } from "@bytepunx/signet-client";

/** Where the grants' SPIFFE IDs and target patterns come from, as the chart's values give them. */
export interface PolicyScope {
  /** global.trustDomain: the trust domain the services' SVIDs are issued in. */
  trustDomain: string;
  /** .Release.Namespace: the Kubernetes namespace the writers' pods run in. */
  releaseNamespace: string;
  /** global.signet.namespace: the signet namespace holding the targets' bundles. */
  signetNamespace: string;
}

/**
 * The four cross-service write grants of ADR-0103
 * (design/adrs/0103-spiffe-scoped-signet-writes-retire-admin-tokens.md):
 * herald pushes its payload public key into tower's, keep's, and
 * portcullis's bundles, and tower authors portcullis's bundle. Each is `put`
 * on the target's whole bundle. The list matches POLICY_GRANTS in
 * integration/scripts/provision.sh.
 */
export const POLICY_GRANTS: readonly { writer: "herald" | "tower"; target: "tower" | "keep" | "portcullis" }[] = [
  { writer: "herald", target: "tower" },
  { writer: "herald", target: "keep" },
  { writer: "herald", target: "portcullis" },
  { writer: "tower", target: "portcullis" },
];

/** One of POLICY_GRANTS resolved against a PolicyScope: the policy signet must hold. */
export interface Grant {
  writer: (typeof POLICY_GRANTS)[number]["writer"];
  target: (typeof POLICY_GRANTS)[number]["target"];
  spiffeId: string;
  namespace: string;
  service: string;
  pattern: string;
}

/** Resolves POLICY_GRANTS against the scope, in POLICY_GRANTS' order. */
export function grantsFor(scope: PolicyScope): Grant[] {
  return POLICY_GRANTS.map(({ writer, target }) => ({
    writer,
    target,
    spiffeId: `spiffe://${scope.trustDomain}/ns/${scope.releaseNamespace}/sa/${writer}`,
    namespace: scope.signetNamespace,
    service: target,
    pattern: `${scope.signetNamespace}/${target}/*`,
  }));
}

/**
 * The narrow slice of AdminServiceClient's callback-style API the policy
 * reconcile calls. A real `@bytepunx/signet-client` `dialAdmin(...)`
 * satisfies it structurally; tests substitute testing/fakeAdminClient.ts.
 */
export interface AdminClientLike {
  listPolicies(
    request: adminv1.ListPoliciesRequest,
    callback: (error: ServiceError | null, response: adminv1.ListPoliciesResponse) => void,
  ): unknown;
  createPolicy(
    request: adminv1.CreatePolicyRequest,
    callback: (error: ServiceError | null, response: adminv1.CreatePolicyResponse) => void,
  ): unknown;
}

/** A failed ListPolicies (grant null) or CreatePolicy (the grant it was creating), with signet's error. */
export class PolicyGrantError extends Error {
  readonly grant: Grant | null;
  readonly cause: unknown;

  constructor(grant: Grant | null, cause: unknown) {
    const causeMessage = cause instanceof Error ? cause.message : String(cause);
    super(
      grant
        ? `policy grant ${grant.spiffeId} -> put on ${grant.pattern}: CreatePolicy failed: ${causeMessage}; check that the hook's signet token may create policies`
        : `policy grants: ListPolicies failed: ${causeMessage}; check that the hook's signet token may list policies`,
    );
    this.name = "PolicyGrantError";
    this.grant = grant;
    this.cause = cause;
  }
}

/** What reconcilePolicies found already in signet and what it created. */
export interface PolicyReconcileResult {
  created: Grant[];
  present: Grant[];
}

function callUnary<Req, Res>(
  method: (request: Req, callback: (error: ServiceError | null, response: Res) => void) => unknown,
  request: Req,
): Promise<Res> {
  return new Promise((resolve, reject) => {
    method(request, (error, response) => (error ? reject(error) : resolve(response)));
  });
}

function holds(policy: adminv1.PolicyInfo, grant: Grant): boolean {
  return (
    policy.spiffeId === grant.spiffeId &&
    policy.pattern === grant.pattern &&
    (policy.permissions.includes("put") || policy.permissions.includes("*"))
  );
}

/**
 * Lists signet's policies once and creates each grant of grantsFor(scope)
 * that no listed policy holds, leaving present ones alone, since signet does
 * not dedupe CreatePolicy. Throws PolicyGrantError on a failed list or on
 * the first refused create, creating nothing after it.
 */
export async function reconcilePolicies(
  client: AdminClientLike,
  scope: PolicyScope,
  logger: { log(message: string): void; error(message: string): void },
): Promise<PolicyReconcileResult> {
  let policies: adminv1.PolicyInfo[];
  try {
    const response = await callUnary(client.listPolicies.bind(client), {});
    policies = response.policies ?? [];
  } catch (err) {
    throw new PolicyGrantError(null, err);
  }

  const result: PolicyReconcileResult = { created: [], present: [] };
  for (const grant of grantsFor(scope)) {
    if (policies.some((policy) => holds(policy, grant))) {
      logger.log(`policy present: ${grant.spiffeId} -> put on ${grant.pattern}`);
      result.present.push(grant);
      continue;
    }
    try {
      await callUnary(client.createPolicy.bind(client), {
        spiffeId: grant.spiffeId,
        namespace: grant.namespace,
        service: grant.service,
        secretName: "*",
        permissions: ["put"],
      });
    } catch (err) {
      throw new PolicyGrantError(grant, err);
    }
    logger.log(`policy created: ${grant.spiffeId} -> put on ${grant.pattern}`);
    result.created.push(grant);
  }
  return result;
}
