---
id: D-0153
title: "When herald's boot-seed-pg-loss integration spec fails with 'event trigger drop_connection_on_template_store does not exist', boot took a third attempt under load and the spec's sleep dropped the trigger twice (I-0080), outside the story: record an instance and rerun"
kind: cause
sources: [I-0080, S-0087, S-0103]
topics: [testing, integration, herald, node]
paths: [herald/spec/integration/boot-seed-pg-loss.integration.spec.ts, herald/src/lib/boot-consequent.ts, design/issues/I-0080-herald-s-boot-seed-pg-loss-integration-spec-can-fail-when-boot-takes-a-third.md]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0153 When herald's boot-seed-pg-loss integration spec fails with 'event trigger drop_connection_on_template_store does not exist', boot took a third attempt under load and the spec's sleep dropped the trigger twice (I-0080), outside the story: record an instance and rerun

S-0087's T-0363 ran `scripts/integration.sh herald` 10 times at load average 18–25. Run 8 failed `spec/integration/boot-seed-pg-loss.integration.spec.ts` > "boots on a later attempt and seeds the built-in template once, where the drop crashed herald" with `error: event trigger "drop_connection_on_template_store" does not exist`, raised from the injected sleep at `bootConsequent` (`src/lib/boot-consequent.ts`).

I-0080 records the cause. The spec's sleep runs `DROP EVENT TRIGGER drop_connection_on_template_store` before every retry. When boot needs a third attempt under host load, the second sleep drops a trigger already gone. Its likely fix is `DROP EVENT TRIGGER IF EXISTS`, or dropping it once.

S-0087 recorded it as I-0080 rather than fix it, since the file lay outside its scope and touches. S-0103 remediates it. Until S-0103 lands, a story whose herald-integration tier fails this way records an instance on I-0080 and reruns the tier, without changing its branch.

Source: S-0087 (`wip/archive/agents/S-0087.md` § Decisions); I-0080; S-0103.
