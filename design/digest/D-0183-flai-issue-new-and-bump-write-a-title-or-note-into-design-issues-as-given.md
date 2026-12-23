---
id: D-0183
title: "flai issue new and bump write a title or note into design/issues as given, unlinted, so a bare URL there fails the markdown tier of every story after it reaches main: write URLs in an issue's title and notes in backticks (I-0105)"
kind: cause
sources: [I-0105, S-0117, T-0485, T-0478]
topics: [documentation, testing, tooling, all]
paths: [design/issues, scripts/lint-md.sh]
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: [S-0123]
---

# D-0183 flai issue new and bump write a title or note into design/issues as given, unlinted, so a bare URL there fails the markdown tier of every story after it reaches main: write URLs in an issue's title and notes in backticks (I-0105)

S-0117 added the `markdown` tier (T-0481), which lints every markdown file. Its third close-out, at 93f21a2 on 2026-12-16, stopped there on 8 MD034 (bare URL) findings in I-0100, which S-0116 had recorded and which reached main with S-0116's acceptance. S-0117's agent recorded it as I-0105:

> flai issue new/bump write the title into the H1 and the description, and the note into an instance, as given. flai lints the markdown it writes in wip/, but not what it writes in design/issues, so a URL or an address in a title or note passes flai and fails the lint, in CI and in every later story's markdown tier.

T-0485 put I-0100's URLs in backticks, as T-0478 had done for the other issues. The fix belongs in flai (D-0107). Until it lands, a story that records or bumps an issue writes every URL or address in its title and notes in backticks, and a story stopped by such a finding in an issue it did not write fixes it the same way.

Source: I-0105, S-0117 (`wip/archive/agents/S-0117.md` § Decisions), T-0478, T-0485.
