#!/usr/bin/env sh
# Lint every markdown file with .markdownlint.yaml (markdownlint-cli2 through npx).
# The paths left out are in scripts/lint-md.markdownlint-cli2.yaml, which CI's lint step reads too.
# The version is the one DavidAnson/markdownlint-cli2-action@v20 bundles, so a local run finds what CI finds.
set -eu
cd "$(dirname "$0")/.."
command -v npx >/dev/null 2>&1 || { echo "lint-md: npx not found; install Node" >&2; exit 1; }
npx --yes markdownlint-cli2@0.18.1 --config scripts/lint-md.markdownlint-cli2.yaml "**/*.md"
