// The merge rule of ADR-0120: the hook merges each service's values into the
// config signet holds, rather than replacing it, so a helm upgrade keeps what
// tower patched into portcullis's config (I-0071). Pure: no I/O, and neither
// input is mutated.

/** The per-tenant arrays tower owns once signet holds them: rotation appends, pruning removes by index. */
export const TOWER_OWNED_TENANT_KEYS = [
  "sessionKeyGenerations",
  "internalKeyGenerations",
  "identityHashKeyGenerations",
] as const;

type PlainObject = Record<string, unknown>;

function isPlainObject(value: unknown): value is PlainObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function mergeObjects(held: PlainObject, values: PlainObject, keep: (key: string) => boolean): PlainObject {
  const merged: PlainObject = clone(held);
  for (const [key, value] of Object.entries(values)) {
    if (Object.hasOwn(held, key) && keep(key)) continue;
    const current = held[key];
    merged[key] =
      isPlainObject(current) && isPlainObject(value) ? mergeObjects(current, value, () => false) : clone(value);
  }
  return merged;
}

function mergeTenant(held: PlainObject, values: PlainObject): PlainObject {
  const owned: readonly string[] = TOWER_OWNED_TENANT_KEYS;
  return mergeObjects(held, values, (key) => owned.includes(key));
}

function mergeTenants(held: PlainObject, values: PlainObject): PlainObject {
  const merged: PlainObject = clone(held);
  for (const [slug, value] of Object.entries(values)) {
    const current = held[slug];
    merged[slug] = isPlainObject(current) && isPlainObject(value) ? mergeTenant(current, value) : clone(value);
  }
  return merged;
}

/**
 * Returns the values' config merged into the config signet holds, by ADR-0120's rule: objects merge key by key, a
 * key only signet holds is kept, the values win where they set a key (arrays and scalars whole), each tenant's key
 * generations stay as signet holds them, and no key is deleted. A missing document (null or undefined) yields the
 * values; missing values (undefined) yield the document as signet holds it.
 */
export function mergeServiceConfig(held: unknown, values: unknown): unknown {
  if (held === null || held === undefined) return clone(values);
  if (values === undefined) return clone(held);
  if (!isPlainObject(held) || !isPlainObject(values)) return clone(values);

  const merged = mergeObjects(held, values, () => false);
  const heldTenants = held.tenants;
  const valueTenants = values.tenants;
  if (isPlainObject(heldTenants) && isPlainObject(valueTenants)) {
    merged.tenants = mergeTenants(heldTenants, valueTenants);
  }
  return merged;
}
