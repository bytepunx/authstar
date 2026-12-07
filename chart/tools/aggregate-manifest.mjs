#!/usr/bin/env node
// ADR 0105: aggregates every service's signet-manifest.json (embedded in its published image)
// into one manifest.json at this chart's root. Deliberately dependency-free (no npm install
// needed to run it) -- shells out to `yq` (values.yaml -> JSON) and `crane`+`tar` (extract one
// file from a remote image without a local Docker daemon or full image pull).
//
// Usage:
//   node tools/aggregate-manifest.mjs           # regenerate manifest.json
//   node tools/aggregate-manifest.mjs --check   # fail (exit 1) if manifest.json is stale
//   node tools/aggregate-manifest.mjs --require-images [--wait <seconds>]
//       # before anything else, read every default image the chart renders, the eight
//       # services' and the hook's, anonymously, and fail (exit 1) naming each one that
//       # cannot be read; scripts/chart-package.sh passes it, so a packaged chart never names
//       # an image an operator with no registry login cannot pull (I-0070). --wait retries an
//       # unreadable image until that many seconds have passed, for images still building;
//       # the default is no wait. Which services manifest.json lists is decided as without
//       # it: an image that is readable but carries no signet-manifest.json, or a service
//       # with no signet namespace, is still only skipped.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const CHART_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const VALUES_PATH = join(CHART_ROOT, "values.yaml");
const MANIFEST_PATH = join(CHART_ROOT, "manifest.json");

// Every top-level values.yaml key that is a per-service subtree, in a fixed order for
// deterministic output (matches the hook's own SERVICE_ORDER in hook/src/config.ts).
const SERVICE_ORDER = ["chronicle", "herald", "keep", "lookout", "portcullis", "steward", "tower", "web"];

function readValues() {
  const json = execFileSync("yq", ["-o=json", VALUES_PATH], { encoding: "utf8" });
  return JSON.parse(json);
}

// The seconds between two reads of an image that could not be read, while --wait lasts.
const POLL_SECONDS = 15;

function sleepSeconds(seconds) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, seconds * 1000);
}

/** The repository:tag of each image the chart renders by default, the eight services' and the
 * hook's, in SERVICE_ORDER then the hook; exits 1 naming a component that names none. */
function defaultImages(values) {
  const images = [];
  for (const name of [...SERVICE_ORDER, "hook"]) {
    const svc = values[name];
    // The tag the chart renders: the component's own image.tag, else its released default in
    // imageTags (the helper authstar.image in templates/_helpers.tpl does the same).
    const tag = svc?.image?.tag || values.imageTags?.[name];
    if (!svc?.image?.repository || !tag) {
      console.error(`aggregate-manifest: values.${name} names no image repository and tag; set ${name}.image or imageTags.${name}`);
      process.exit(1);
    }
    images.push(`${svc.image.repository}:${tag}`);
  }
  return images;
}

/** Reads each image's digest with no registry credentials, as an operator with no login pulls
 * it, retrying the unreadable ones every POLL_SECONDS until waitSeconds have passed; exits 1
 * naming every image still unreadable then. */
function requireImages(images, waitSeconds) {
  const anonymous = mkdtempSync(join(tmpdir(), "aggregate-manifest-"));
  const env = { ...process.env, DOCKER_CONFIG: anonymous };
  const deadline = Date.now() + waitSeconds * 1000;
  let pending = images;
  const errors = new Map();
  try {
    for (;;) {
      pending = pending.filter((ref) => {
        try {
          execFileSync("crane", ["digest", ref], { env, stdio: ["ignore", "pipe", "pipe"], timeout: 30_000 });
          return false;
        } catch (err) {
          // crane's last line is its error; earlier ones are retries it logs on the way.
          errors.set(ref, (err.stderr?.toString().trim() || err.message).split("\n").pop());
          return true;
        }
      });
      const left = (deadline - Date.now()) / 1000;
      if (pending.length === 0 || left <= 0) break;
      console.warn(`aggregate-manifest: waiting for ${pending.join(", ")} (${Math.ceil(left)}s left)`);
      sleepSeconds(Math.min(POLL_SECONDS, left));
    }
  } finally {
    rmSync(anonymous, { recursive: true, force: true });
  }
  for (const ref of pending) {
    console.error(
      `aggregate-manifest: image ${ref} cannot be read anonymously (${errors.get(ref)}); publish it to a public repository, or set its tag in values.yaml to one that is published`,
    );
  }
  if (pending.length > 0) process.exit(1);
}

/** Extracts /signet-manifest.json from `repository:tag` without a local Docker daemon or full
 * image pull. Returns the parsed manifest, or null if the image has none yet (expected for
 * services not onboarded to ADR 0105 yet -- not an error). */
function extractManifest(repository, tag) {
  const ref = `${repository}:${tag}`;
  try {
    const out = execFileSync("sh", ["-c", `crane export '${ref}' - | tar -xO signet-manifest.json`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      // A slow/rate-limited registry can hang rather than fail fast (observed against
      // anonymous Docker Hub pulls) -- without a timeout that hangs the whole aggregation run
      // indefinitely instead of skipping this one service.
      timeout: 30_000,
    });
    return JSON.parse(out);
  } catch (err) {
    console.warn(`aggregate-manifest: no signet-manifest.json in ${ref} yet, skipping (${err.message.split("\n")[0]})`);
    return null;
  }
}

function build(checkImages, waitSeconds) {
  const values = readValues();
  const services = {};

  // Before any skip below: a service with no signet namespace is left out of manifest.json,
  // but its image is still what the chart deploys (I-0070).
  if (checkImages) requireImages(defaultImages(values), waitSeconds);

  for (const name of SERVICE_ORDER) {
    const svc = values[name];
    const tag = svc?.image?.tag || values.imageTags?.[name];
    if (!svc?.image?.repository || !tag || !svc?.signet?.namespace) {
      console.warn(`aggregate-manifest: values.${name} missing image/signet coordinates, skipping`);
      continue;
    }

    const manifest = extractManifest(svc.image.repository, tag);
    if (!manifest) continue;

    services[name] = {
      signetNamespace: svc.signet.namespace,
      signetService: manifest.service ?? name,
      fields: manifest.fields ?? [],
    };
  }

  return { services };
}

function main() {
  const check = process.argv.includes("--check");
  const checkImages = process.argv.includes("--require-images");
  const waitAt = process.argv.indexOf("--wait");
  const waitSeconds = waitAt === -1 ? 0 : Number(process.argv[waitAt + 1]);
  if (!Number.isInteger(waitSeconds) || waitSeconds < 0) {
    console.error(`aggregate-manifest: --wait takes a whole number of seconds, not "${process.argv[waitAt + 1] ?? ""}"`);
    process.exit(2);
  }
  const aggregated = JSON.stringify(build(checkImages, waitSeconds), null, 2) + "\n";

  if (check) {
    const existing = (() => {
      try {
        return readFileSync(MANIFEST_PATH, "utf8");
      } catch {
        return null;
      }
    })();
    if (existing !== aggregated) {
      console.error("aggregate-manifest: manifest.json is stale -- run `node tools/aggregate-manifest.mjs` and commit the result.");
      process.exit(1);
    }
    console.log("aggregate-manifest: manifest.json is up to date.");
    return;
  }

  writeFileSync(MANIFEST_PATH, aggregated);
  console.log(`aggregate-manifest: wrote ${MANIFEST_PATH}`);
}

main();
