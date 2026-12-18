#!/usr/bin/env sh
# Behavior test for merge-json.mjs, the authstar-json merge driver, called directly on files in a
# temporary directory. Case 1 is I-0113: from one base, S-0131 added a `rust` package to
# clients/release-please-config.json and clients/.release-please-manifest.json, and S-0132 a
# `go` package at the same place. Needs node and git only; touches nothing outside its directory.
# shellcheck disable=SC2016 # the fixtures' "$schema" is the config's literal key, not an expansion.
set -eu
cd "$(dirname "$0")/.."
driver="$(pwd)/scripts/merge-json.mjs"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT INT TERM
failed=0

fail() {
  echo "merge-json.test: FAIL: $1" >&2
  failed=1
}

# Runs the driver on base $1, ours $2, theirs $3 in case folder $4, leaving the result in $4/ours
# and printing the driver's exit code.
run() {
  mkdir -p "$4"
  printf '%s' "$1" > "$4/base"
  printf '%s' "$2" > "$4/ours"
  printf '%s' "$3" > "$4/theirs"
  set +e
  node "$driver" "$4/base" "$4/ours" "$4/theirs" "case.json" 2> "$4/stderr"
  code=$?
  set -e
  echo "$code"
}

# Prints the file $1 parsed as JSON and written compactly, or nothing when it does not parse.
parsed() {
  node -e 'process.stdout.write(JSON.stringify(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))))' "$1" 2> /dev/null || true
}

# Case 1, I-0113: the release-please config, ours adds rust, theirs adds go.
config_base='{
  "$schema": "https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json",
  "separate-pull-requests": true,
  "packages": {
    "typescript/core": {
      "release-type": "node",
      "component": "core"
    },
    "typescript/nestjs": {
      "release-type": "node",
      "component": "nestjs"
    }
  }
}
'
config_ours='{
  "$schema": "https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json",
  "separate-pull-requests": true,
  "packages": {
    "typescript/core": {
      "release-type": "node",
      "component": "core"
    },
    "typescript/nestjs": {
      "release-type": "node",
      "component": "nestjs"
    },
    "rust": {
      "release-type": "rust",
      "component": "rust"
    }
  }
}
'
config_theirs='{
  "$schema": "https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json",
  "separate-pull-requests": true,
  "packages": {
    "typescript/core": {
      "release-type": "node",
      "component": "core"
    },
    "typescript/nestjs": {
      "release-type": "node",
      "component": "nestjs"
    },
    "go": {
      "release-type": "go",
      "component": "clients/go",
      "tag-separator": "/"
    }
  }
}
'
config_want='{
  "$schema": "https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json",
  "separate-pull-requests": true,
  "packages": {
    "typescript/core": {
      "release-type": "node",
      "component": "core"
    },
    "typescript/nestjs": {
      "release-type": "node",
      "component": "nestjs"
    },
    "rust": {
      "release-type": "rust",
      "component": "rust"
    },
    "go": {
      "release-type": "go",
      "component": "clients/go",
      "tag-separator": "/"
    }
  }
}'
code="$(run "$config_base" "$config_ours" "$config_theirs" "$tmp/config")"
[ "$code" = 0 ] || fail "config: driver exited $code, want 0: $(cat "$tmp/config/stderr")"
printf '%s\n' "$config_want" > "$tmp/config/want"
cmp -s "$tmp/config/ours" "$tmp/config/want" || fail "config: result is not both packages, rust then go, in the file's format: $(cat "$tmp/config/ours")"
[ -n "$(parsed "$tmp/config/ours")" ] || fail "config: result is not valid JSON"

# Case 2, I-0113: the release-please manifest, ours adds rust, theirs adds go.
manifest_base='{
  "typescript/core": "2.1.0",
  "typescript/nestjs": "0.0.0"
}
'
manifest_ours='{
  "typescript/core": "2.1.0",
  "typescript/nestjs": "0.0.0",
  "rust": "0.0.0"
}
'
manifest_theirs='{
  "typescript/core": "2.1.0",
  "typescript/nestjs": "0.0.0",
  "go": "0.0.0"
}
'
code="$(run "$manifest_base" "$manifest_ours" "$manifest_theirs" "$tmp/manifest")"
[ "$code" = 0 ] || fail "manifest: driver exited $code, want 0: $(cat "$tmp/manifest/stderr")"
got="$(parsed "$tmp/manifest/ours")"
[ "$got" = '{"typescript/core":"2.1.0","typescript/nestjs":"0.0.0","rust":"0.0.0","go":"0.0.0"}' ] ||
  fail "manifest: got $got, want both versions, rust then go"

# Case 3: one side bumps a version, the other adds a package; and one side removes a key the
# other left alone. Both settle.
code="$(run '{"a": "1.0.0", "b": "1.0.0"}' '{"a": "1.1.0", "b": "1.0.0"}' '{"a": "1.0.0", "c": "0.0.0"}' "$tmp/disjoint")"
[ "$code" = 0 ] || fail "disjoint: driver exited $code, want 0: $(cat "$tmp/disjoint/stderr")"
got="$(parsed "$tmp/disjoint/ours")"
[ "$got" = '{"a":"1.1.0","c":"0.0.0"}' ] || fail "disjoint: got $got, want {\"a\":\"1.1.0\",\"c\":\"0.0.0\"}"

# Case 4: both sides change one key to different values: a conflict, with markers in ours.
code="$(run '{
  "rust": "0.0.0"
}
' '{
  "rust": "0.1.0"
}
' '{
  "rust": "0.2.0"
}
' "$tmp/conflict")"
[ "$code" = 1 ] || fail "conflict: driver exited $code, want 1"
if ! grep -q '^<<<<<<< ours' "$tmp/conflict/ours" || ! grep -q '^>>>>>>> theirs' "$tmp/conflict/ours"; then
  fail "conflict: result holds no conflict markers: $(cat "$tmp/conflict/ours")"
fi

# Case 5: one side removes a key the other changes: a conflict.
code="$(run '{"a": 1, "b": 1}' '{"a": 1}' '{"a": 1, "b": 2}' "$tmp/remove-change")"
[ "$code" = 1 ] || fail "remove-change: driver exited $code, want 1"

# Case 6: a side that does not parse: a conflict, with markers in ours.
code="$(run '{
  "a": 1
}
' '{
  "a": 2,
}
' '{
  "a": 3
}
' "$tmp/unparsable")"
[ "$code" = 1 ] || fail "unparsable: driver exited $code, want 1"
grep -q '^<<<<<<< ours' "$tmp/unparsable/ours" || fail "unparsable: result holds no conflict markers: $(cat "$tmp/unparsable/ours")"
grep -q 'does not parse' "$tmp/unparsable/stderr" || fail "unparsable: stderr does not say which file did not parse"

if [ "$failed" -ne 0 ]; then
  exit 1
fi
echo "merge-json.test: ok"
