import { describe, expect, it } from 'vitest'
import { constants } from 'node:os'
import { RESTART_EXIT_CODE } from '../../src/lib/restart-on-bundle-change.js'
import { RESTART_LIMIT, RESTART_WINDOW_MS, superviseServer, type ServerExit, type SupervisorLogger } from '../../src/lib/restart-supervisor.js'

// I-0041: each restart-lock exit ended the container, and the kubelet backed
// off a second one within minutes. These specs drive the supervisor over fake
// server children, each ended by hand.

interface FakeChild {
  end(exit: ServerExit): void
  signals: NodeJS.Signals[]
}

function harness(opts: { now?: () => number } = {}) {
  const children: FakeChild[] = []
  const exits: number[] = []
  const entries: { level: string, obj: Record<string, unknown>, msg: string }[] = []
  const log: SupervisorLogger = {
    info(obj, msg) { entries.push({ level: 'info', obj, msg }) },
    error(obj, msg) { entries.push({ level: 'error', obj, msg }) },
  }
  const supervisor = superviseServer({
    start: (onExit) => {
      const child: FakeChild = { end: onExit, signals: [] }
      children.push(child)
      return { kill: (signal) => { child.signals.push(signal) } }
    },
    exit: (code) => { exits.push(code) },
    log,
    signalNumber: (signal) => constants.signals[signal],
    now: opts.now,
  })
  const latest = (): FakeChild => children[children.length - 1] as FakeChild
  return { supervisor, children, exits, entries, latest }
}

describe('restart supervisor', () => {
  it('uses a restart exit code that is neither a clean exit nor a crash', () => {
    expect(RESTART_EXIT_CODE).toBe(75)
  })

  it('starts the server once', () => {
    const h = harness()
    expect(h.children).toHaveLength(1)
    expect(h.exits).toEqual([])
  })

  it('reproduces I-0041 fixed: two restart exits in a row start the server again each time and never end the container', () => {
    const h = harness()

    h.latest().end({ code: RESTART_EXIT_CODE, signal: null })
    h.latest().end({ code: RESTART_EXIT_CODE, signal: null })

    expect(h.children).toHaveLength(3)
    expect(h.exits).toEqual([])
    expect(h.entries.map((e) => e.obj.restarts_in_window)).toEqual([1, 2])
    expect(h.entries.every((e) => e.level === 'info')).toBe(true)
  })

  it('ends the container with the server code on a crash, without starting it again', () => {
    const h = harness()

    h.latest().end({ code: 1, signal: null })

    expect(h.children).toHaveLength(1)
    expect(h.exits).toEqual([1])
    expect(h.entries[0]).toMatchObject({ level: 'error', obj: { code: 1, exit_code: 1 } })
  })

  it('ends the container cleanly when the server exits 0', () => {
    const h = harness()

    h.latest().end({ code: 0, signal: null })

    expect(h.exits).toEqual([0])
    expect(h.entries[0]?.level).toBe('info')
  })

  it('ends the container with 128 plus the signal when the server is killed', () => {
    const h = harness()

    h.latest().end({ code: null, signal: 'SIGKILL' })

    expect(h.exits).toEqual([128 + constants.signals.SIGKILL])
  })

  it('forwards a shutdown signal and then exits with the server code instead of starting it again', () => {
    const h = harness()

    h.supervisor.forward('SIGTERM')
    expect(h.latest().signals).toEqual(['SIGTERM'])
    h.latest().end({ code: RESTART_EXIT_CODE, signal: null })

    expect(h.children).toHaveLength(1)
    expect(h.exits).toEqual([RESTART_EXIT_CODE])
  })

  it('forwards to the server it started last', () => {
    const h = harness()

    h.latest().end({ code: RESTART_EXIT_CODE, signal: null })
    h.supervisor.forward('SIGINT')

    expect(h.children[0]?.signals).toEqual([])
    expect(h.children[1]?.signals).toEqual(['SIGINT'])
  })

  it('ends the container once the server restarts more than the limit within the window, so the kubelet backs off a loop', () => {
    const h = harness({ now: () => 1_000 })

    for (let i = 0; i < RESTART_LIMIT; i++) h.latest().end({ code: RESTART_EXIT_CODE, signal: null })
    expect(h.exits).toEqual([])
    h.latest().end({ code: RESTART_EXIT_CODE, signal: null })

    expect(h.children).toHaveLength(RESTART_LIMIT + 1)
    expect(h.exits).toEqual([RESTART_EXIT_CODE])
    expect(h.entries[h.entries.length - 1]).toMatchObject({ level: 'error', obj: { restarts: RESTART_LIMIT, window_ms: RESTART_WINDOW_MS } })
  })

  it('counts only the restarts within the window', () => {
    let at = 0
    const h = harness({ now: () => at })

    for (let i = 0; i < RESTART_LIMIT * 3; i++) {
      at += RESTART_WINDOW_MS / RESTART_LIMIT
      h.latest().end({ code: RESTART_EXIT_CODE, signal: null })
    }

    expect(h.exits).toEqual([])
    expect(h.children).toHaveLength(RESTART_LIMIT * 3 + 1)
  })
})
