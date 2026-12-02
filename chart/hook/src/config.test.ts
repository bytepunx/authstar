import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadHookChecks, loadServiceInputs, SERVICE_ORDER } from "./config.js";

function writeJson(dir: string, name: string, content: unknown): string {
  const path = join(dir, name);
  writeFileSync(path, JSON.stringify(content));
  return path;
}

function fullDoc(key: "config" | "secrets", value: unknown) {
  const services: Record<string, unknown> = {};
  for (const name of SERVICE_ORDER) {
    services[name] = { signetNamespace: "authstar-platform", signetService: name, [key]: value };
  }
  return { services };
}

describe("loadServiceInputs", () => {
  let dir: string;

  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it("returns all 8 services in SERVICE_ORDER, merging config and secrets docs", () => {
    dir = mkdtempSync(join(tmpdir(), "authstar-hook-test-"));
    const configPath = writeJson(dir, "config.json", fullDoc("config", { a: 1 }));
    const secretsPath = writeJson(dir, "secrets.json", fullDoc("secrets", { A: "b" }));

    const inputs = loadServiceInputs(configPath, secretsPath);

    expect(inputs.map((i) => i.name)).toEqual([...SERVICE_ORDER]);
    for (const i of inputs) {
      expect(i.signetNamespace).toBe("authstar-platform");
      expect(i.config).toEqual({ a: 1 });
      expect(i.secrets).toEqual({ A: "b" });
    }
  });

  it("defaults a missing secrets map to {} rather than throwing", () => {
    dir = mkdtempSync(join(tmpdir(), "authstar-hook-test-"));
    const configPath = writeJson(dir, "config.json", fullDoc("config", {}));
    const services: Record<string, unknown> = {};
    for (const name of SERVICE_ORDER) {
      services[name] = { signetNamespace: "authstar-platform", signetService: name };
    }
    const secretsPath = writeJson(dir, "secrets.json", { services });

    const inputs = loadServiceInputs(configPath, secretsPath);

    expect(inputs.every((i) => Object.keys(i.secrets).length === 0)).toBe(true);
  });

  it("throws a clear error when a service is missing from the config document", () => {
    dir = mkdtempSync(join(tmpdir(), "authstar-hook-test-"));
    const doc = fullDoc("config", {});
    delete (doc.services as Record<string, unknown>).web;
    const configPath = writeJson(dir, "config.json", doc);
    const secretsPath = writeJson(dir, "secrets.json", fullDoc("secrets", {}));

    expect(() => loadServiceInputs(configPath, secretsPath)).toThrow(/web/);
  });
});

describe("loadHookChecks", () => {
  let dir: string;

  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  function configWith(checks: unknown): string {
    dir = mkdtempSync(join(tmpdir(), "authstar-hook-test-"));
    const doc: Record<string, unknown> = fullDoc("config", {});
    if (checks !== undefined) doc.checks = checks;
    return writeJson(dir, "config.json", doc);
  }

  it("turns the rabbitmq check on when hook.checks.rabbitmq is true", () => {
    expect(loadHookChecks(configWith({ rabbitmq: true }))).toEqual({ rabbitmq: true });
  });

  it("turns the rabbitmq check off when hook.checks.rabbitmq is false", () => {
    expect(loadHookChecks(configWith({ rabbitmq: false }))).toEqual({ rabbitmq: false });
  });

  it("turns the rabbitmq check on when the checks object is absent", () => {
    expect(loadHookChecks(configWith(undefined))).toEqual({ rabbitmq: true });
  });

  it("turns the rabbitmq check on when checks.rabbitmq is absent", () => {
    expect(loadHookChecks(configWith({}))).toEqual({ rabbitmq: true });
  });

  it("throws naming the key and what to set when checks.rabbitmq is not a boolean", () => {
    const path = configWith({ rabbitmq: "no" });
    expect(() => loadHookChecks(path)).toThrow(/checks\.rabbitmq.*hook\.checks\.rabbitmq to true or false/);
  });
});
