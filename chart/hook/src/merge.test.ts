import { describe, it, expect } from "vitest";
import { mergeServiceConfig, TOWER_OWNED_TENANT_KEYS } from "./merge.js";

const gen = (version: number) => ({ version, effectiveFrom: `2026-12-0${version}T00:00:00Z` });

describe("mergeServiceConfig", () => {
  it("returns the values unchanged when signet holds no document", () => {
    const values = { listen: ":8080", tenants: { acme: { status: "active" } } };

    expect(mergeServiceConfig(undefined, values)).toEqual(values);
    expect(mergeServiceConfig(null, values)).toEqual(values);
    expect(mergeServiceConfig({}, values)).toEqual(values);
  });

  it("keeps the document as signet holds it when the values are missing", () => {
    const held = { listen: ":8080" };

    expect(mergeServiceConfig(held, undefined)).toEqual(held);
  });

  it("keeps a key only signet holds", () => {
    expect(mergeServiceConfig({ a: 1, b: 2 }, { a: 1 })).toEqual({ a: 1, b: 2 });
  });

  it("adds a key only the values hold", () => {
    expect(mergeServiceConfig({ a: 1 }, { b: 2 })).toEqual({ a: 1, b: 2 });
  });

  it("lets a scalar the values set win", () => {
    expect(mergeServiceConfig({ logLevel: "info", port: 80 }, { logLevel: "debug" })).toEqual({
      logLevel: "debug",
      port: 80,
    });
  });

  it("replaces an array the values set whole, never element by element", () => {
    expect(mergeServiceConfig({ origins: ["a", "b", "c"] }, { origins: ["d"] })).toEqual({ origins: ["d"] });
  });

  it("merges nested objects key by key", () => {
    const held = { cookie: { name: "s", secure: true, domain: "held.example" } };
    const values = { cookie: { name: "session", sameSite: "lax" } };

    expect(mergeServiceConfig(held, values)).toEqual({
      cookie: { name: "session", secure: true, domain: "held.example", sameSite: "lax" },
    });
  });

  it("lets a value of another kind replace a held object whole", () => {
    expect(mergeServiceConfig({ upstream: { host: "a", port: 1 } }, { upstream: "http://b" })).toEqual({
      upstream: "http://b",
    });
  });

  it("keeps a tenant tower wrote whole that the values do not list", () => {
    const towerTenant = {
      status: "active",
      cookie: { name: "acme" },
      jwt: { issuer: "acme" },
      providers: {},
      identityHashKeyGenerations: [gen(1)],
      applications: { _admin: { upstream: "http://web" } },
    };
    const held = { listen: ":8080", tenants: { acme: towerTenant } };

    expect(mergeServiceConfig(held, { listen: ":8080", tenants: {} })).toEqual(held);
  });

  it("adds a tenant only the values list, beside a tenant tower wrote", () => {
    const held = { tenants: { acme: { status: "active" } } };
    const values = { tenants: { beta: { status: "active", sessionKeyGenerations: [gen(1)] } } };

    expect(mergeServiceConfig(held, values)).toEqual({
      tenants: { acme: { status: "active" }, beta: { status: "active", sessionKeyGenerations: [gen(1)] } },
    });
  });

  it("keeps the _admin application tower wrote when the values list the tenant without it", () => {
    const held = {
      tenants: {
        acme: {
          status: "active",
          applications: { _admin: { upstream: "http://web" }, shop: { upstream: "http://shop-old" } },
        },
      },
    };
    const values = { tenants: { acme: { status: "active", applications: { shop: { upstream: "http://shop" } } } } };

    expect(mergeServiceConfig(held, values)).toEqual({
      tenants: {
        acme: {
          status: "active",
          applications: { _admin: { upstream: "http://web" }, shop: { upstream: "http://shop" } },
        },
      },
    });
  });

  it("keeps each tenant's key generations as signet holds them, in its order, when the values set an older list", () => {
    const heldGenerations = [gen(3), gen(2)];
    const held = {
      tenants: {
        acme: {
          status: "active",
          sessionKeyGenerations: heldGenerations,
          internalKeyGenerations: heldGenerations,
          identityHashKeyGenerations: heldGenerations,
        },
      },
    };
    const values = {
      tenants: {
        acme: {
          status: "suspended",
          sessionKeyGenerations: [gen(1)],
          internalKeyGenerations: [gen(1)],
          identityHashKeyGenerations: [gen(1)],
        },
      },
    };

    const merged = mergeServiceConfig(held, values) as { tenants: { acme: Record<string, unknown> } };

    expect(merged.tenants.acme.status).toBe("suspended");
    for (const key of TOWER_OWNED_TENANT_KEYS) {
      expect(merged.tenants.acme[key]).toEqual([gen(3), gen(2)]);
    }
  });

  it("sets a tenant's key generations from the values when signet holds none for it", () => {
    const held = { tenants: { acme: { status: "active", sessionKeyGenerations: [gen(2)] } } };
    const values = { tenants: { acme: { sessionKeyGenerations: [gen(1)], internalKeyGenerations: [gen(1)] } } };

    expect(mergeServiceConfig(held, values)).toEqual({
      tenants: { acme: { status: "active", sessionKeyGenerations: [gen(2)], internalKeyGenerations: [gen(1)] } },
    });
  });

  it("treats a key-generation name outside a tenant as an ordinary key", () => {
    expect(mergeServiceConfig({ sessionKeyGenerations: [gen(2)] }, { sessionKeyGenerations: [gen(1)] })).toEqual({
      sessionKeyGenerations: [gen(1)],
    });
  });

  it("deletes no key, at any depth", () => {
    const held = { a: 1, nested: { b: 2, deeper: { c: 3 } }, tenants: { acme: { status: "active", x: 1 } } };
    const values = { nested: { deeper: {} }, tenants: { acme: {} } };

    expect(mergeServiceConfig(held, values)).toEqual(held);
  });

  it("mutates neither input, and shares no object with them", () => {
    const held = { tenants: { acme: { status: "active", sessionKeyGenerations: [gen(2)] } }, keep: { k: 1 } };
    const values = { tenants: { beta: { status: "active" } }, added: { v: [1] } };
    const heldBefore = structuredClone(held);
    const valuesBefore = structuredClone(values);

    const merged = mergeServiceConfig(held, values) as {
      tenants: Record<string, { sessionKeyGenerations?: unknown[] }>;
      keep: unknown;
      added: { v: number[] };
    };

    expect(held).toEqual(heldBefore);
    expect(values).toEqual(valuesBefore);
    expect(merged.keep).not.toBe(held.keep);
    expect(merged.tenants.acme.sessionKeyGenerations).not.toBe(held.tenants.acme.sessionKeyGenerations);
    expect(merged.added.v).not.toBe(values.added.v);
  });
});
