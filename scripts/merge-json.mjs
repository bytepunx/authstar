#!/usr/bin/env node
// Git merge driver for JSON files: merges base, ours, and theirs three ways, object by object,
// so two branches that each add a sibling key to one object merge clean (I-0113).
//
// Usage, as git calls it: node scripts/merge-json.mjs %O %A %B %P
//   %O base, %A ours (written with the result), %B theirs, %P the path, for messages.
//
// A key only one side added, removed, or changed takes that side's value; a key both sides
// set to the same value takes it; nested objects present on all three sides merge key by key.
// Anything else both sides changed is a conflict. With no conflict it writes the merged
// document to %A, two-space indented with a final newline, ours' key order first and theirs'
// new keys after, and exits 0. With a conflict, or a file that does not parse as JSON, it
// leaves %A as `git merge-file` writes it, with conflict markers, and exits 1.
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const ABSENT = Symbol("absent");

class Conflict extends Error {}

function isObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function equal(a, b) {
  if (a === b) return true;
  if (a === ABSENT || b === ABSENT) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((v, i) => equal(v, b[i]));
  }
  if (!isObject(a) || !isObject(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.hasOwn(b, k) && equal(a[k], b[k]));
}

function get(obj, key) {
  return Object.hasOwn(obj, key) ? obj[key] : ABSENT;
}

// Sets an own property, so a key such as __proto__ stays data rather than a prototype.
function put(obj, key, value) {
  Object.defineProperty(obj, key, { value, enumerable: true, writable: true, configurable: true });
}

function merge(base, ours, theirs, at) {
  if (equal(ours, theirs)) return ours;
  if (equal(base, ours)) return theirs;
  if (equal(base, theirs)) return ours;
  if (!isObject(base) || !isObject(ours) || !isObject(theirs)) {
    throw new Conflict(`both sides changed ${at || "the document"}`);
  }
  const out = {};
  const keys = [...Object.keys(ours), ...Object.keys(theirs).filter((k) => !Object.hasOwn(ours, k))];
  for (const k of keys) {
    const v = merge(get(base, k), get(ours, k), get(theirs, k), `${at}/${k}`);
    if (v !== ABSENT) put(out, k, v);
  }
  return out;
}

function parse(path, text) {
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Conflict(`${path} does not parse as JSON: ${err.message}`);
  }
}

const [basePath, oursPath, theirsPath, name = oursPath] = process.argv.slice(2);
if (!basePath || !oursPath || !theirsPath) {
  process.stderr.write("usage: node scripts/merge-json.mjs <base> <ours> <theirs> [path]\n");
  process.exit(2);
}

try {
  const baseText = readFileSync(basePath, "utf8");
  // An empty base is an add/add: both sides created the file.
  const base = baseText.trim() === "" ? ABSENT : parse("the base", baseText);
  const merged = merge(base, parse("ours", readFileSync(oursPath, "utf8")), parse("theirs", readFileSync(theirsPath, "utf8")), "");
  writeFileSync(oursPath, `${JSON.stringify(merged, null, 2)}\n`);
  process.exit(0);
} catch (err) {
  if (!(err instanceof Conflict)) throw err;
  process.stderr.write(`merge-json: ${name}: ${err.message}; falling back to a text merge\n`);
  const r = spawnSync("git", ["merge-file", "-L", "ours", "-L", "base", "-L", "theirs", oursPath, basePath, theirsPath], {
    stdio: ["ignore", "inherit", "inherit"],
  });
  if (r.error || r.status === null || r.status < 0) {
    process.stderr.write(`merge-json: ${name}: git merge-file did not run; resolve the conflict by hand\n`);
  }
  process.exit(1);
}
