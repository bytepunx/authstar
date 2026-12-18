#!/usr/bin/env sh
# Install every component's dependencies from its lockfile (`make install`),
# Playwright's chromium for the projects whose `npm test` runs Playwright, and the
# cargo crates of portcullis and clients/rust. First it configures the merge drivers
# .gitattributes names (install-merge-drivers.sh, I-0113).
# Each npm project installs through lib-projects.sh's install_project, the step the test
# tiers run for a project with no node_modules: after its npm ci, check-install-scripts.sh
# fails on a blocked install script with no allowScripts decision, or a farmhash that does
# not load, and it records the lockfile it installed from.
set -eu
cd "$(dirname "$0")/.."
. scripts/lib-projects.sh
scripts/install-merge-drivers.sh
for p in $NODE_PROJECTS; do
  install_project "$p"
done
run_in portcullis cargo fetch
# MSRV-aware resolution for clients/rust, as scripts/test.sh says.
run_in clients/rust env CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback cargo fetch
