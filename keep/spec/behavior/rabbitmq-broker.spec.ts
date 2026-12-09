import { describe, expect, it } from 'vitest'
import { RabbitMQContainer } from '@testcontainers/rabbitmq'
import {
  BROKER_HOOK_TIMEOUT_MS,
  BROKER_STARTUP_TIMEOUT_MS,
  RABBITMQ_IMAGE,
  rabbitMQContainer,
} from '../lib/rabbitmq-broker.js'

// I-0067, S-0100: a RabbitMQ integration file's `beforeAll` fails with
// `Log message "Server startup complete" not received after 30000ms` when
// the broker starts slower than the package's 30 s bound. RabbitMQ's start
// was measured at up to 32 s when other containers start alongside it.
// Constructing a container does not contact Docker, so these specs read the
// startup timeout each container would wait with.

const SLOWEST_START_MEASURED_MS = 32_000
const ROOM_FOR_APP_AND_CONNECTS_MS = 20_000

function startupTimeoutOf(container: RabbitMQContainer): number | undefined {
  // `startupTimeoutMs` is GenericContainer's protected field that
  // `withStartupTimeout` sets and `start()` hands to the wait strategy.
  return (container as unknown as { startupTimeoutMs?: number }).startupTimeoutMs
}

describe('keep RabbitMQ broker helper (I-0067, S-0100)', () => {
  it('the package\'s own container waits only 30 s for the broker, the bound that failed', () => {
    expect(startupTimeoutOf(new RabbitMQContainer(RABBITMQ_IMAGE))).toBe(30_000)
  })

  it('the helper\'s container waits at least twice the slowest start measured', () => {
    expect(startupTimeoutOf(rabbitMQContainer())).toBe(BROKER_STARTUP_TIMEOUT_MS)
    expect(BROKER_STARTUP_TIMEOUT_MS).toBeGreaterThanOrEqual(2 * SLOWEST_START_MEASURED_MS)
  })

  it('the hook bound leaves room to build the app and connect the publisher and consumer after the broker starts', () => {
    expect(BROKER_HOOK_TIMEOUT_MS - BROKER_STARTUP_TIMEOUT_MS).toBeGreaterThanOrEqual(ROOM_FOR_APP_AND_CONNECTS_MS)
  })
})
