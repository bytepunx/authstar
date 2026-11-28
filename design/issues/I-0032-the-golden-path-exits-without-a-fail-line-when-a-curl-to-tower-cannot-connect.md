---
id: I-0032
title: The golden path exits without a FAIL line when a curl to tower cannot connect, so its log stops mid-step
class: defect
status: closed
count: 1
cost: 15m
first_reported: 2026-11-14T11:48:43Z
last_reported: 2026-11-14T11:48:43Z
updated: 2026-11-28T04:42:40Z
---

# I-0032 The golden path exits without a FAIL line when a curl to tower cannot connect, so its log stops mid-step

## Description
The golden path exits without a FAIL line when a curl to tower cannot connect, so its log stops mid-step

## Instances

### 2026-11-14T11:48:43Z
Story: S-0022.
S-0022's second kluster checks run (log S-0022-20261114T114748Z.log, at 49c2822) stops at "step 1/6: tenant provisioning" with no PASS or FAIL. `integration/scripts/scenario-golden-path.sh` runs under `set -euo pipefail`, and step 1 runs `provision_response="$(curl -sk ... -w '\n%{http_code}')"`. When curl cannot connect, the command substitution fails and the script exits before it reaches its own `fail`. Tower logged no request in that window. Herald and chronicle had restarted on a signet bundle change at 11:47:52Z, two seconds earlier. The check then reports only "failed at golden-path", and the agent has to read pod logs to learn which call failed. Fix: let each curl's failure reach `fail` with the step's name and curl's exit code (for example `|| true` and a check of the status), or trap ERR to print the step that failed.

## Remediation

Story S-0043 remediates this issue, created from it at 2026-11-21T17:33:04Z.
Closed 2026-11-28T04:42:40Z: Fixed by S-0043: integration/scripts/lib.sh's trap_step_failure, an ERR trap under set -E that scenario-golden-path.sh installs, logs 'FAIL: <step>: <command> exited <code> (line <n>)' for any unguarded command that stops the golden path, such as a curl to tower that cannot connect, before the run exits with that code. scripts/harness-config.test.mjs reproduces it in the harness tier against a closed loopback port.
