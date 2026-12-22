# authstar .NET client

Verifies the internal JWT that authstar's portcullis forwards to its upstreams: ES256, the
key chosen by `kid`, `exp` enforced, and the token's tenant checked, as
[`clients/conformance/README.md`](https://github.com/bytepunx/authstar/blob/main/clients/conformance/README.md) says.

One solution, two packages, released together at one version:

| Package | Project | Gives |
|---------|---------|-------|
| `Authstar.Client` | `src/Authstar.Client` | The framework-free core: `InternalJwtVerifier`, the typed claims, `AuthstarJwtException` with the contract's reason, and the key sources |
| `Authstar.Client.AspNetCore` | `src/Authstar.Client.AspNetCore` | An ASP.NET Core authentication scheme and authorization policies built on the core |

The core uses the base class library alone: `System.Security.Cryptography` for ES256 and
`System.Text.Json` for the token and the JWKS. The target frameworks, the version, and the
package metadata every project shares are in `Directory.Build.props`.

How an upstream uses it is in the
[clients README](https://github.com/bytepunx/authstar/blob/main/clients/README.md#net).
This README is also each package's readme on NuGet, so its links are absolute.

## Testing

```sh
scripts/test.sh clients/dotnet
```

Run from the repository root, it runs `dotnet format --verify-no-changes` and `dotnet test`
for every target framework in a pinned .NET SDK image through `scripts/run-in-image.sh`, so
it needs Docker and no .NET SDK on the host. The conformance tests read
`clients/conformance/jwks.json` and `vectors.json` and check every vector.

Licensed under Apache-2.0.
