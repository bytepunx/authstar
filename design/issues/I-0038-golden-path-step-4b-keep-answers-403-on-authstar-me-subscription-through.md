---
id: I-0038
title: "Golden path step 4b: keep answers 403 on /_authstar/me/subscription through portcullis, intermittently, on a namespace's first checks run"
class: defect
status: closed
count: 1
cost: 5m
first_reported: 2026-11-15T06:23:18Z
last_reported: 2026-11-15T06:23:18Z
updated: 2026-11-28T04:27:18Z
---

# I-0038 Golden path step 4b: keep answers 403 on /_authstar/me/subscription through portcullis, intermittently, on a namespace's first checks run

## Description
Golden path step 4b: keep answers 403 on /_authstar/me/subscription through portcullis, intermittently, on a namespace's first checks run

## Instances

### 2026-11-15T06:23:18Z
Story: S-0018.
flai serve's first checks run on namespace s-0018 at 3babcf4 (/home/alex/.flai/serve/checks/S-0018-20261115T062143Z.log) failed at golden-path step 4b with `FAIL: me/subscription through portcullis (HTTP 403): {"error":"forbidden"}`. Steps 1-4 had passed, including login with a real session cookie. Keep's log shows `GET /me/subscription` completing with 403 and no line saying why. When I looked, the pods were about 77s old, tower had restarted 18s earlier, and herald was 0/1. A second checks run at the same commit (S-0018-20261115T062254Z) passed every step, 4b included. S-0018 changes only test scripts, the manifest's test tiers, and steward's Playwright config, none of which is built into keep, portcullis, or tower. This looks like a startup race in the internal-JWT path (portcullis → keep) on a fresh deploy. Keep's 403 logs no reason, which makes it hard to tell which check refused.

## Remediation

Story S-0033 remediates this issue, created from it at 2026-11-15T07:19:35Z.
Closed 2026-11-28T04:27:18Z: S-0033. Two earlier stories removed the window itself: S-0038 bounded tower's restart, and S-0039 made the golden path wait for that restart after step 1. S-0033 fixed how a degraded token is answered and reported. T-0194: keep's /me/subscription answers a degraded token (tower unreachable, portcullis failed open) with 503 and Retry-After instead of the generic 403, as ADR-0003 requires, and logs each refusal's case. T-0195: portcullis logs the fail-open at warn and relays keep's Retry-After, with a proxy test that reproduces I-0038's degraded token reaching keep. T-0196: golden path step 4b names a 503 as tower unreachable in its FAIL line.
