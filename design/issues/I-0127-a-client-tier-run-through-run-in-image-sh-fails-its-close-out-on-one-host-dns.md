---
id: I-0127
title: A client tier run through run-in-image.sh fails its close-out on one host DNS blip while fetching packages, with no retry beyond the package manager's own
class: efficiency
status: open
count: 1
cost: 10m
first_reported: 2026-12-22T12:32:58Z
last_reported: 2026-12-22T12:32:58Z
updated: 2026-12-22T12:32:58Z
---

# I-0127 A client tier run through run-in-image.sh fails its close-out on one host DNS blip while fetching packages, with no retry beyond the package manager's own

## Description
A client tier run through run-in-image.sh fails its close-out on one host DNS blip while fetching packages, with no retry beyond the package manager's own

## Instances

### 2026-12-22T12:32:58Z
Story: S-0145.
S-0145's close-out (job S-0145-20261222T122453Z, at d0682770) stopped at the python-client tier: uv sync in ghcr.io/astral-sh/uv:0.14.0-python3.11-trixie-slim could not resolve pypi.org ("failed to lookup address information: Name does not resolve") after uv's 3 retries in 9.6s, fetching hatchling for build-system.requires. S-0145 changes nothing in clients/python. A minute later the same image resolved pypi.org. The close-out was asked for again. Related in kind to I-0052, which is about kluster-build.sh's base-image pulls.

## Remediation
