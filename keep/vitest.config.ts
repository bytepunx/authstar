import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // Keeps Date.now() monotonic so specs that compare ids see them in wall-time order (I-0018, I-0033).
    setupFiles: ['spec/lib/monotonic-clock.ts'],
    // Integration tests spin up real containers (testcontainers) -- generous
    // timeout so a slow Postgres pull/start doesn't flake the run. Behavior
    // and e2e tests run entirely in-memory and finish in milliseconds, so
    // this ceiling never matters for them.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  }
})
