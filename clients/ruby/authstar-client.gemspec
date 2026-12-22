# frozen_string_literal: true

require_relative "lib/authstar/client/version"

Gem::Specification.new do |spec|
  spec.name = "authstar-client"
  spec.version = Authstar::Client::VERSION
  spec.authors = ["bytepunx"]
  spec.summary = "Verifies the internal JWT authstar's portcullis forwards to its upstreams"
  spec.description = <<~DESC
    Verifies portcullis's internal JWT (ES256, the key chosen by kid, exp with 5 seconds of
    leeway, the token's tenant checked) against a JWKS URL, each tenant's JWKS, or static keys,
    with Rack middleware and a Rails integration. Needs only Ruby's standard library at run time.
  DESC
  spec.homepage = "https://github.com/bytepunx/authstar"
  spec.license = "Apache-2.0"
  spec.required_ruby_version = ">= 3.3"

  spec.metadata = {
    "homepage_uri" => spec.homepage,
    "source_code_uri" => "https://github.com/bytepunx/authstar/tree/main/clients/ruby",
    "documentation_uri" => "https://github.com/bytepunx/authstar/blob/main/clients/README.md#ruby",
    "changelog_uri" => "https://github.com/bytepunx/authstar/blob/main/clients/ruby/CHANGELOG.md",
    "rubygems_mfa_required" => "true"
  }

  spec.files = Dir["lib/**/*.rb", "README.md", "LICENSE", "CHANGELOG.md"]
  spec.require_paths = ["lib"]
end
