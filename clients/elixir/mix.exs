defmodule AuthstarClient.MixProject do
  use Mix.Project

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
      source_url: @source_url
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
      {:phoenix, "~> 1.7", optional: true}
    ]
  end
end
