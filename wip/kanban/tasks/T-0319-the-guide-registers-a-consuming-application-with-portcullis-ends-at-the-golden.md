---
id: T-0319
type: task
nature: feature
title: The guide registers a consuming application with portcullis, ends at the golden-path login, and names the consumers' moves as out of scope
status: backlog
parent: S-0073
owner: bytepunx
created: 2026-11-29T13:49:10Z
updated: 2026-11-29T13:49:10Z
transitions: []
stream: S-0073
tags: [docs]
touches: [docs/operators/install.md]
after: [T-0318]
---
# T-0319 The guide registers a consuming application with portcullis, ends at the golden-path login, and names the consumers' moves as out of scope

## Work

Add to `docs/operators/install.md`: the operator bootstrap (ADR-0021) and tenant and application provisioning (ADR-0067) as tower and steward offer them today, from creating the first admin to an application portcullis fronts on its domain; the login that ends the guide, the step the golden path checks; known problems a consumer meets on day one (I-0046, I-0057, I-0061, I-0062), linked; and a section naming as out of scope the move of kluster's `authstar` profile and `bytepunx/deploy`'s `apps/authstar-platform` onto the published chart, with the consumers that wait on it (spotter, broadkeep, marketeer, loci, xeno-emporia). Run the registration and the login against the install from the previous task. It waits for the install section, in the same file.

## Done when

- The sections cover story criteria 4, 5, and 7, every command marked run or not run
- The markdown lint passes on the file

## Notes
