---
id: T-0606
type: task
nature: remediation
title: Each tier in system-flow.yaml names its own tier script in paths, not scripts/test.sh
status: backlog
parent: S-0146
owner: bytepunx
created: 2026-12-23T03:32:12Z
updated: 2026-12-23T03:32:12Z
transitions: []
stream: S-0146
tags: [scripts, testing]
touches: [system-flow.yaml]
after: [T-0604]
---
# T-0606 Each tier in system-flow.yaml names its own tier script in paths, not scripts/test.sh

## Work

Waits for T-0604, which settles the tier scripts' names and which shared helpers each uses.

- In `system-flow.yaml`'s `tests`, replace `scripts/test.sh` in the `paths` of each tier that runs a tier script with that script: `scripts` with `scripts/tiers/scripts.sh`, `harness` with `scripts/tiers/harness.sh`, `portcullis` with `scripts/tiers/portcullis.sh`, `authstar-client` with `scripts/tiers/clients-rust.sh`, and the `go-client`, `elixir-client`, `python-client`, `java-client`, and `dotnet-client` tiers with theirs. Keep `scripts/lib-projects.sh` and `scripts/run-in-image.sh` where the tier uses them, and every other path as it is. Leave each tier's `command` as it is: it still runs `scripts/test.sh <project>`.
- The npm tiers (`hook`, `typescript`, `chronicle`, `lookout`, `herald`, `keep`, `tower`, `steward`, `web`) have no tier script, since `scripts/test.sh` runs them all the same way. Keep `scripts/test.sh` in their `paths` and say so in the story's `## Decisions`, unless T-0604 moved their step into `scripts/lib-projects.sh`, in which case drop it.
- Add `scripts/tier-scripts.test.sh` to the `scripts` tier's `paths` unless they already select it, as S-0128's `scripts/*.sh` does once it lands. Add `scripts/test.sh` there too if it is not selected already, so a change to the lookup runs the `scripts` tier and with it T-0605's test.
- Update a tier whose `paths` another story has since changed, such as a `clients/ruby` tier from S-0136, the same way.

## Done when

- `flai test scripts/tiers/clients-go.sh` selects only `go-client`, and likewise for each other tier script and its own tier.
- `flai test scripts/test.sh` selects the `scripts` tier and the npm tiers, and no non-npm project's tier.
- `flai check --strict` passes, and `scripts/check-integration-tiers.sh` passes on the manifest.

## Notes

Drafted by planner-S-0146.
