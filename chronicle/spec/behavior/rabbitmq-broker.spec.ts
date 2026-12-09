import { describe, expect, it } from 'vitest'
import { RabbitMQContainer } from '@testcontainers/rabbitmq'
import {
  BROKER_HOOK_TIMEOUT_MS,
  BROKER_STARTUP_TIMEOUT_MS,
  RABBITMQ_IMAGE,
  rabbitMQContainer,
} from '../lib/rabbitmq-broker.js'

// I-0067 (herald, S-0087), applied to chronicle by S-0100: a RabbitMQ
// integration file's `beforeAll` failed with
// `Log message "Server startup complete" not received after 30000ms`.
// RabbitMQ's start was measured at up to 32 s when other containers start
// alongside it. Constructing a container does not contact Docker, so these
// specs read the startup timeout each container would wait with.

const SLOWEST_START_MEASURED_MS = 32_000
const ROOM_FOR_CONSUMER_MS = 20_000

function startupTimeoutOf(container: RabbitMQContainer): number | undefined {
  // `startupTimeoutMs` is GenericContainer's protected field that
  // `withStartupTimeout` sets and `start()` hands to the wait strategy.
  return (container as unknown as { startupTimeoutMs?: number }).startupTimeoutMs
}

describe('chronicle RabbitMQ broker helper (I-0067)', () => {
  it('the package\'s own container waits only 30 s for the broker, the bound that failed', () => {
    expect(startupTimeoutOf(new RabbitMQContainer(RABBITMQ_IMAGE))).toBe(30_000)
  })

  it('the helper\'s container waits at least twice the slowest start measured', () => {
    expect(startupTimeoutOf(rabbitMQContainer())).toBe(BROKER_STARTUP_TIMEOUT_MS)
    expect(BROKER_STARTUP_TIMEOUT_MS).toBeGreaterThanOrEqual(2 * SLOWEST_START_MEASURED_MS)
  })

  it('the hook bound leaves room to connect and build the consumer after the broker starts', () => {
    expect(BROKER_HOOK_TIMEOUT_MS - BROKER_STARTUP_TIMEOUT_MS).toBeGreaterThanOrEqual(ROOM_FOR_CONSUMER_MS)
  })
})
