import type { ServiceError, ClientWritableStream } from "@grpc/grpc-js";
import { status as grpcStatus } from "@grpc/grpc-js";
import type { adminv1 } from "@bytepunx/signet-client";

import { buildTarGz } from "./tar.js";
import { ProvisionError } from "./errors.js";
import { mergeServiceConfig } from "./merge.js";
import type { ServiceInput } from "./config.js";

/**
 * The narrow slice of GitOpsServiceClient's callback-style API this hook
 * actually calls. A real `@bytepunx/signet-client` `gitOpsClient(...)`
 * satisfies this structurally; tests substitute a hand-written fake -- no
 * real network or signet instance is used anywhere in this package's test
 * suite.
 */
export interface GitOpsClientLike {
  getServiceConfig(
    request: adminv1.GetServiceConfigRequest,
    callback: (error: ServiceError | null, response: adminv1.GetServiceConfigResponse) => void,
  ): unknown;
  putServiceConfig(
    request: adminv1.PutServiceConfigRequest,
    callback: (error: ServiceError | null, response: adminv1.PutServiceConfigResponse) => void,
  ): unknown;
  getSopsPublicKey(
    request: adminv1.GetSOPSPublicKeyRequest,
    callback: (error: ServiceError | null, response: adminv1.GetSOPSPublicKeyResponse) => void,
  ): unknown;
  syncBundle(
    callback: (error: ServiceError | null, response: adminv1.SyncBundleResponse) => void,
  ): ClientWritableStream<adminv1.SyncBundleChunk>;
}

export type EncryptForSecret = (publicKeyBech32: string, plaintext: string) => Promise<Uint8Array>;

export interface ProvisionResult {
  service: string;
  configVersion: number;
  secretsChanged: boolean;
}

function callUnary<Req, Res>(
  method: (request: Req, callback: (error: ServiceError | null, response: Res) => void) => unknown,
  request: Req,
): Promise<Res> {
  return new Promise((resolve, reject) => {
    method(request, (error, response) => (error ? reject(error) : resolve(response)));
  });
}

/** The most times the hook reads, merges, and puts one service's config before it fails the release (ADR-0120). */
export const MAX_CONFIG_PUT_ATTEMPTS = 5;

interface HeldConfig {
  content: unknown;
  version: number;
}

function grpcCode(err: unknown): number | undefined {
  return (err as Partial<ServiceError> | undefined)?.code;
}

async function readConfig(client: GitOpsClientLike, namespace: string, service: string): Promise<HeldConfig> {
  try {
    const resp = await callUnary(client.getServiceConfig.bind(client), { namespace, service });
    return { content: resp.content, version: resp.version };
  } catch (err) {
    if (grpcCode(err) === grpcStatus.NOT_FOUND) {
      // No document exists yet: an empty one at version 0, which
      // PutServiceConfig's create-only path (expectedVersion: 0) makes.
      return { content: undefined, version: 0 };
    }
    throw err;
  }
}

/** ABORTED: the document changed since the read. ALREADY_EXISTS: one was made since a read that found none. */
function isVersionConflict(err: unknown): boolean {
  const code = grpcCode(err);
  return code === grpcStatus.ABORTED || code === grpcStatus.ALREADY_EXISTS;
}

async function putMergedConfig(client: GitOpsClientLike, input: ServiceInput): Promise<number> {
  for (let attempt = 1; ; attempt++) {
    let held: HeldConfig;
    try {
      held = await readConfig(client, input.signetNamespace, input.signetService);
    } catch (err) {
      throw new ProvisionError(input.name, "GetServiceConfig", err);
    }

    try {
      const putResp = await callUnary(client.putServiceConfig.bind(client), {
        namespace: input.signetNamespace,
        service: input.signetService,
        content: mergeServiceConfig(held.content, input.config),
        expectedVersion: held.version,
      });
      return putResp.version;
    } catch (err) {
      if (isVersionConflict(err) && attempt < MAX_CONFIG_PUT_ATTEMPTS) continue;
      throw new ProvisionError(input.name, "PutServiceConfig", err);
    }
  }
}

function writeSyncBundle(
  client: GitOpsClientLike,
  header: adminv1.SyncBundleHeader,
  tarball: Buffer,
): Promise<adminv1.SyncBundleResponse> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const call = client.syncBundle((error, response) => {
      if (settled) return;
      settled = true;
      if (error) reject(error);
      else resolve(response);
    });
    call.write({ header });
    call.write({ data: tarball });
    call.end();
  });
}

/**
 * Provisions one service, per Story 001's Provisioning hook section:
 *
 *  1. GetServiceConfig to read the config signet holds and its version
 *     (NotFound -> an empty document at version 0), merge the values'
 *     config into it (merge.ts, ADR-0120), then PutServiceConfig at the
 *     version read -- create-or-merge, so an upgrade keeps what tower
 *     wrote. A put that fails ABORTED or ALREADY_EXISTS reads and merges
 *     again, at most MAX_CONFIG_PUT_ATTEMPTS times in all.
 *  2. If this service has any secrets, GetSOPSPublicKey, SOPS-encrypt each
 *     secret value client-side, and SyncBundle a tar.gz of
 *     `secrets/<namespace>/<service>/<name>.yaml` entries.
 *
 * On the first failing call, throws ProvisionError naming the service and
 * call that failed -- callers must not attempt remaining services (see
 * runner.ts).
 */
export async function provisionService(
  client: GitOpsClientLike,
  encrypt: EncryptForSecret,
  input: ServiceInput,
): Promise<ProvisionResult> {
  const configVersion = await putMergedConfig(client, input);

  const secretEntries = Object.entries(input.secrets ?? {});
  let secretsChanged = false;

  if (secretEntries.length > 0) {
    let publicKey: string;
    try {
      const keyResp = await callUnary(client.getSopsPublicKey.bind(client), {});
      publicKey = keyResp.publicKey;
    } catch (err) {
      throw new ProvisionError(input.name, "GetSOPSPublicKey", err);
    }

    try {
      const files = [];
      for (const [name, value] of secretEntries) {
        const plaintext = typeof value === "string" ? value : JSON.stringify(value);
        const encrypted = await encrypt(publicKey, plaintext);
        files.push({
          path: `secrets/${input.signetNamespace}/${input.signetService}/${name}.yaml`,
          content: Buffer.from(encrypted),
        });
      }
      const tarball = buildTarGz(files);

      const syncResp = await writeSyncBundle(client, { secretsPath: "secrets/", headSha: "", configPath: "" }, tarball);
      if (syncResp.errors && syncResp.errors.length > 0) {
        throw new Error(syncResp.errors.join("; "));
      }
      secretsChanged = syncResp.secretsAdded > 0 || syncResp.secretsUpdated > 0 || syncResp.secretsDeleted > 0;
    } catch (err) {
      throw new ProvisionError(input.name, "SyncBundle", err);
    }
  }

  return { service: input.name, configVersion, secretsChanged };
}
