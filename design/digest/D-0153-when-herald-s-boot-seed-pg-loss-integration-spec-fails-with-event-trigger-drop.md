---
id: D-0153
title: "When herald's boot-seed-pg-loss integration spec fails with 'event trigger drop_connection_on_template_store does not exist', boot took a third attempt under load and the spec's sleep dropped the trigger twice (I-0080), outside the story: record an instance and rerun"
kind: cause
sources: [I-0080, S-0087, S-0103]
topics: [testing, integration, herald, node]
paths: [herald/spec/integration/boot-seed-pg-loss.integration.spec.ts, herald/src/lib/boot-consequent.ts, herald/TESTING.md, design/issues/I-0080-herald-s-boot-seed-pg-loss-integration-spec-can-fail-when-boot-takes-a-third.md]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0153 When herald's boot-seed-pg-loss integration spec fails with 'event trigger drop_connection_on_template_store does not exist', boot took a third attempt under load and the spec's sleep dropped the trigger twice (I-0080), outside the story: record an instance and rerun

Fixed by S-0103, accepted 2026-12-16: the record-and-rerun advice in the title no longer applies. If this error comes back, it has a new cause: record an issue rather than rerun.

S-0087's T-0363 ran `scripts/integration.sh herald` 10 times at load average 18–25. Run 8 failed `spec/integration/boot-seed-pg-loss.integration.spec.ts` > "boots on a later attempt and seeds the built-in template once, where the drop crashed herald" with `error: event trigger "drop_connection_on_template_store" does not exist`, raised from the injected sleep at `bootConsequent` (`src/lib/boot-consequent.ts`).

I-0080 records the cause. The spec's sleep ran `DROP EVENT TRIGGER drop_connection_on_template_store` before every retry. When boot needed a third attempt under host load, the second sleep dropped a trigger already gone. S-0087 recorded it as I-0080 rather than fix it, since the file lay outside its scope.

S-0103 fixed it in the spec alone. `herald/src/lib/boot-consequent.ts` is unchanged. Its narrative's Decisions:

- "Fixed I-0080 with `DROP EVENT TRIGGER IF EXISTS` rather than a sleep that drops once: one constant changes and every case that lets Postgres back stays idempotent."
- "The recovery case asserts that attempt 1 failed and boot then recovered with the built-in templates seeded once, not `attempts` equal to `[1]`; its message names each failed attempt's error from recordingBootLog."
- A new case forces a third attempt by making attempt 2 fail after Postgres came back. Against the old helper it failed with I-0080's error.

T-0433 ran the herald integration tier 10 times at load average 22–46, and every run passed. I-0080 is closed, and `herald/TESTING.md` describes the spec's cases as the fix leaves them.

The same approach fits keep's boot-warm-pg-loss flake (I-0095, D-0181): a recovery spec asserts that boot recovered and seeded once, not that it took a fixed number of attempts.

Source: S-0087 (`wip/archive/agents/S-0087.md` § Decisions); I-0080; S-0103 (`wip/archive/agents/S-0103.md` § Decisions).
