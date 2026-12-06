import { spawn } from 'node:child_process'
import { constants } from 'node:os'
import { fileURLToPath } from 'node:url'
import pino from 'pino'
import { superviseServer } from './lib/restart-supervisor.js'

// The image's entrypoint and the container's PID 1 (I-0062, ADR-0121): runs
// `dist/server.js` as a child and starts it again when it exits for a signet
// restart, so the container keeps running across restarts. Any other exit of
// the server ends the container with the server's code, so a crash still
// reaches the kubelet and its back-off. SIGTERM and SIGINT go on to the
// server, which closes as before.

const serverPath = fileURLToPath(new URL('./server.js', import.meta.url))
const log = pino({ level: process.env.LOG_LEVEL ?? 'info' }).child({ component: 'restart-supervisor' })

const supervisor = superviseServer({
  start: (onExit) => {
    const child = spawn(process.execPath, [...process.execArgv, serverPath], { stdio: 'inherit' })
    child.once('exit', (code, signal) => onExit({ code, signal }))
    child.once('error', (err) => {
      log.fatal({ err, server: serverPath }, 'could not start the server -- exiting')
      process.exit(1)
    })
    return { kill: (signal) => { child.kill(signal) } }
  },
  exit: (code) => process.exit(code),
  log,
  signalNumber: (signal) => constants.signals[signal],
})

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => supervisor.forward(signal))
}
