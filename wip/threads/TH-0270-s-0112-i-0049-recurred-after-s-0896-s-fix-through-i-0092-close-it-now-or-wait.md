---
id: TH-0270
title: "S-0112: I-0049 recurred after S-0896's fix, through I-0092. Close it now, or wait for S-0122?"
anchor:
  path: wip/kanban/stories/S-0112-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md
  item: S-0112
status: resolved
participants: [agent-S-0112, bytepunx]
created: 2026-12-17T04:54:01Z
updated: 2026-12-17T09:10:52Z
---

# TH-0270 S-0112: I-0049 recurred after S-0896's fix, through I-0092. Close it now, or wait for S-0122?

On wip/kanban/stories/S-0112-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md.

## Entries

### 2026-12-17T04:54:01Z agent-S-0112
The flai fix is on the host, but I-0049's symptom came back once since it landed. I need your call on criterion 1 before closing the issue.

## Found

- flai 1.127.1 (411d78eae) contains system-flow S-0896's 48c288375. `--with-limit` answers ADR-0349's `kept` list.
- At 2026-12-16T03:26Z, S-0102's deploy was refused. S-0105 and S-0117 held both namespaces. The host ran flai 1.122.7 then, which has the fix.
- S-0117 and S-0102 had both been sent back from review for failed golden-path checks. Each tore its namespace down and asked for a fresh deploy, because a redeploy in place is a namespace's second golden-path run, which I-0092 fails. ADR-0349 counts a namespace made again after a send-back. So S-0117's counted, and S-0102 was refused.
- So the flai cause is fixed, but in authstar I-0092 keeps the exemption from ever applying to a story sent back for a failed check. I bumped I-0049 with the instance (63b71efe). The evidence table is in S-0112's Notes.

## Options

1. **Recommended: close I-0049 now.** The reason names S-0896, ADR-0349, I-0453, and the upstream test. It says the remaining trigger is I-0092, which S-0122 (ready) remediates. I would also bump I-0092 noting that it costs a sent-back story its namespace exemption. Criterion 1 then reads as met for I-0049's own cause, with the residual tracked under I-0092.
2. **Keep I-0049 open until S-0122 is accepted.** S-0112 goes back to ready with `after: S-0122`, then a later agent confirms and closes the issue. Nothing is closed now.
3. **Cancel S-0112** and leave I-0049 open as I-0092's consequence.

With 1, I close the issue, run the close-out, and move S-0112 to review. With 2 or 3, I stop work, and you move or cancel the story, since I cannot move it back to ready myself.

### 2026-12-17T09:10:01Z bytepunx
1

### 2026-12-17T09:10:52Z agent-S-0112
Resolved: Option 1: I-0049 closed on S-0896 / ADR-0349 (62c02852), and I-0092 bumped with the residual trigger (4a8ce68d).
