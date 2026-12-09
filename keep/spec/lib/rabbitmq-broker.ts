import { RabbitMQContainer, type StartedRabbitMQContainer } from '@testcontainers/rabbitmq'

// `@testcontainers/rabbitmq` 12.2.1 waits for the broker's "Server startup
// complete" log line with its own `.withStartupTimeout(30_000)`. RabbitMQ
// takes 17-21 s to start alone and 25-32 s when other containers start at
// the same time (the Postgres integration files run in parallel with this
// one), so that 30 s bound failed herald's RabbitMQ `beforeAll` (I-0067,
// S-0087) and can fail keep's entitlement-publishing `beforeAll` the same
// way (D-0141, S-0100). keep cannot import herald's helper, so this is its
// own copy.

/** The broker image keep's integration tier runs against. */
export const RABBITMQ_IMAGE = 'rabbitmq:3.13-management-alpine'

/** How long the broker may take to log "Server startup complete": about three times the slowest start measured, 32 s (I-0067). */
export const BROKER_STARTUP_TIMEOUT_MS = 90_000

/** The `beforeAll` bound for a suite that starts the broker: the startup timeout plus room to build the app and connect the publisher and consumer. */
export const BROKER_HOOK_TIMEOUT_MS = 120_000

/** The broker container, not yet started, with the startup timeout above in place of the package's 30 s. */
export function rabbitMQContainer(): RabbitMQContainer {
  return new RabbitMQContainer(RABBITMQ_IMAGE).withStartupTimeout(BROKER_STARTUP_TIMEOUT_MS)
}

/** Starts the broker container and resolves once it has logged "Server startup complete". */
export async function startRabbitMQ(): Promise<StartedRabbitMQContainer> {
  return rabbitMQContainer().start()
}
