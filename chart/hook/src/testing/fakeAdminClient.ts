// Hand-written fake of the callback-style AdminServiceClient surface the
// policy reconcile depends on (see policies.ts's AdminClientLike). Tests set
// the policies signet lists and the errors it answers, and assert on the
// calls it recorded; no real signet is used.
import type { ServiceError } from "@grpc/grpc-js";
import type { adminv1 } from "@bytepunx/signet-client";
import type { AdminClientLike } from "../policies.js";

/** What the fake signet holds and how it answers. */
export interface FakeAdminClientOptions {
  /** The policies ListPolicies answers; created ones are added to it. */
  policies?: adminv1.PolicyInfo[];
  /** Answers a CreatePolicy request with an error, or null to accept it. */
  createError?: (request: adminv1.CreatePolicyRequest) => ServiceError | null;
  /** When set, ListPolicies fails with it. */
  listError?: ServiceError;
}

/** A fake admin client with the requests it received. */
export interface FakeAdminClient extends AdminClientLike {
  calls: {
    listPolicies: adminv1.ListPoliciesRequest[];
    createPolicy: adminv1.CreatePolicyRequest[];
  };
}

/** Builds a FakeAdminClient over the given options. */
export function createFakeAdminClient(options: FakeAdminClientOptions = {}): FakeAdminClient {
  const policies = [...(options.policies ?? [])];
  const calls: FakeAdminClient["calls"] = { listPolicies: [], createPolicy: [] };

  return {
    calls,
    listPolicies(request, callback) {
      calls.listPolicies.push(request);
      const snapshot = [...policies];
      queueMicrotask(() =>
        options.listError
          ? callback(options.listError, undefined as never)
          : callback(null, { policies: snapshot }),
      );
    },
    createPolicy(request, callback) {
      calls.createPolicy.push(request);
      const error = options.createError?.(request) ?? null;
      if (error) {
        queueMicrotask(() => callback(error, undefined as never));
        return;
      }
      const id = `policy-${policies.length + 1}`;
      policies.push({
        id,
        spiffeId: request.spiffeId,
        namespace: request.namespace,
        pattern: `${request.namespace}/${request.service}/${request.secretName || "*"}`,
        permissions: request.permissions,
        createdAt: "",
      });
      queueMicrotask(() => callback(null, { id }));
    },
  };
}
