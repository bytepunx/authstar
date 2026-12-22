---
id: I-0126
title: "Two steps of the Ruby gem's release path could not be checked: whether release-please's ruby strategy bumps the gem in Gemfile.lock, and whether configure-rubygems-credentials needs no inputs"
class: impression
status: open
count: 1
cost: 10m
first_reported: 2026-12-22T10:32:37Z
last_reported: 2026-12-22T10:32:37Z
updated: 2026-12-22T10:32:37Z
---

# I-0126 Two steps of the Ruby gem's release path could not be checked: whether release-please's ruby strategy bumps the gem in Gemfile.lock, and whether configure-rubygems-credentials needs no inputs

## Description
Two steps of the Ruby gem's release path could not be checked: whether release-please's ruby strategy bumps the gem in Gemfile.lock, and whether configure-rubygems-credentials needs no inputs

## Instances

### 2026-12-22T10:32:37Z
Story: S-0136.
S-0136 wrote clients/release-please-config.json's ruby component and .github/workflows/publish-ruby.yml. WebFetch was refused in the session, so neither upstream source could be read. (1) The tier, CI, and publish-ruby.yml run Bundler with BUNDLE_FROZEN=true. If release-please's ruby strategy does not also bump authstar-client's own version in clients/ruby/Gemfile.lock, the first release PR fails CI with a frozen-lockfile error. The fix then is to run bundle lock on the release PR, or to add an extra-files entry. (2) publish-ruby.yml calls rubygems/configure-rubygems-credentials@v1.0.0 with no inputs, as rubygems/release-gem is believed to do for Trusted Publishing. If it needs an input, the first publish fails before gem push. Neither can be proven until the first ruby-v* tag.

## Remediation
