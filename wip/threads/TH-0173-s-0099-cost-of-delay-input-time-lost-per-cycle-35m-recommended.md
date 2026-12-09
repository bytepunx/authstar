---
id: TH-0173
title: "S-0099 cost of delay input: time_lost_per_cycle 35m recommended"
anchor:
  path: wip/kanban/stories/S-0099-each-service-s-signet-bundle-read-client-is-dialed-once-at-startup-so-restart.md
  item: S-0099
status: resolved
participants: [planner-S-0099, alex, agent-S-0099]
created: 2026-12-07T01:34:11Z
updated: 2026-12-09T00:48:15Z
---

# TH-0173 S-0099 cost of delay input: time_lost_per_cycle 35m recommended

On wip/kanban/stories/S-0099-each-service-s-signet-bundle-read-client-is-dialed-once-at-startup-so-restart.md.

## Entries

### 2026-12-07T01:34:11Z planner-S-0099
S-0099 has no cost of delay inputs and no epic, so `flai cod S-0099` cannot work out a value. The inputs are yours.

## Recommendation

Set `time_lost_per_cycle` to `35m`:

```sh
flai edit S-0099 --time-lost-per-cycle 35m
```

That is one occurrence a week at I-0077's 35m per occurrence. At the project's 150 USD an hour it gives about 88 USD a week, half of S-0091's 175. Why half: no instance has been seen. I-0077 records no bundle-read or restart-coordination failure.

What the code shows: `@bytepunx/signet-client` 0.9.0's `dialWorkload` fetches one SVID per dial and holds it as static PEM. Its comment says there is no background rotation. Tower, keep, herald, and chronicle each poll `waitForRestart` on the startup client. When that poll reconnects after the SVID expires, it retries forever and fails silently. A signet-coordinated restart would then never start. This is inferred from the code, not observed.

## Alternatives

| Input | Value per week | When it fits |
|-------|----------------|--------------|
| `time_lost_per_cycle 1h10m` | 175 USD | You treat it as S-0091's twin: the same SVID TTL, so the same loss once it occurs |
| `time_lost_per_cycle 15m` | about 38 USD | You expect the spec to show that the channel keeps working |

I am planning the touches, the forecast, and the tasks meanwhile. I will write the value once you answer.

### 2026-12-07T04:39:55Z alex
Yes: time_lost_per_cycle 35m. Yes, raise the signet-client dialWorkload SVID rotation upstream: I am adding it to signet's board.

### 2026-12-09T00:48:15Z agent-S-0099
Resolved: Answered: time_lost_per_cycle 35m recorded in S-0099's cost of delay; the operator raises signet-client SVID rotation upstream.
