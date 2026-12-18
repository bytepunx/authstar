defmodule AuthstarClient.MixProject do
  use Mix.Project

  # release-please's elixir updater rewrites this line on each release.
  @version "0.0.0"
  @source_url "https://github.com/bytepunx/authstar"

  def project do
    [
      app: :authstar_client,
      version: @version,
      elixir: "~> 1.15",
      start_permanent: Mix.env() == :prod,
      elixirc_paths: elixirc_paths(Mix.env()),
      deps: deps(),
      description:
        "Verifies authstar's internal JWT, the token portcullis forwards to an upstream.",
      source_url: @source_url,
      package: package(),
      docs: docs()
    ]
  end

  def application do
    [extra_applications: [:logger, :crypto, :public_key, :inets, :ssl]]
  end

  defp elixirc_paths(:test), do: ["lib", "test/support"]
  defp elixirc_paths(_), do: ["lib"]

  defp deps do
    [
      {:jason, "~> 1.4"},
      {:plug, "~> 1.14", optional: true},
      {:phoenix, "~> 1.7", optional: true},
      {:ex_doc, "~> 0.40", only: :dev, runtime: false}
    ]
  end

  defp package do
    [
      licenses: ["Apache-2.0"],
      links: %{
        "GitHub" => "#{@source_url}/tree/main/clients/elixir",
        "Contract" => "#{@source_url}/blob/main/clients/conformance/README.md"
      },
      files: ~w(lib mix.exs README.md)
    ]
  end

  defp docs do
    [
      main: "readme",
      extras: ["README.md"],
      source_url: @source_url,
      source_ref: "elixir-v#{@version}",
      source_url_pattern:
        "#{@source_url}/blob/elixir-v#{@version}/clients/elixir/%{path}#L%{line}"
    ]
  end
end
