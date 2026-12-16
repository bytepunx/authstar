import { defineConfig } from 'tsup'

// The publish build: bundles @bytepunx/authstar-core's compiled source in (noExternal), so
// the published package has no runtime dependency on a separately published core, as
// clients/README.md says. jose stays a real dependency and the Nest packages peers.
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: { resolve: true },
  sourcemap: true,
  clean: true,
  noExternal: ['@bytepunx/authstar-core'],
})
