// Shared between playwright.config.ts (webServer wiring) and the e2e specs
// themselves, so the two never drift apart.
//
// The ports are picked per run, never fixed: a fixed port lets one
// worktree's run reach another worktree's server and test the other
// branch's build. WEB_E2E_BACKEND_PORT and WEB_E2E_ADMIN_PORT choose them;
// when either is unset, this module picks two free loopback ports and sets
// both variables in process.env. The runner evaluates this module first,
// through playwright.config.ts, and its workers and webServer processes
// inherit its environment, so every process of one run reads the same
// ports.
import { execFileSync } from 'node:child_process'

// Listens on two ephemeral 127.0.0.1 ports at once, so they differ, prints
// them, and closes both. Run in a child process because Node has no
// synchronous listen, and the config must have its ports before it builds
// its URLs.
const PICK_TWO_FREE_PORTS = `
const net = require('node:net')
const listen = () => new Promise((resolve, reject) => {
	const server = net.createServer()
	server.once('error', reject)
	server.listen(0, '127.0.0.1', () => resolve(server))
})
Promise.all([listen(), listen()]).then((servers) => {
	process.stdout.write(servers.map((s) => s.address().port).join(' '))
	for (const s of servers) s.close()
})
`

function pickTwoFreePorts(): [string, string] {
	const out = execFileSync(process.execPath, ['-e', PICK_TWO_FREE_PORTS], { encoding: 'utf8' })
	const [backend, admin] = out.trim().split(' ')
	if (!backend || !admin) {
		throw new Error(`e2e: could not pick two free loopback ports (got "${out}"); set WEB_E2E_BACKEND_PORT and WEB_E2E_ADMIN_PORT`)
	}
	return [backend, admin]
}

if (!process.env.WEB_E2E_BACKEND_PORT || !process.env.WEB_E2E_ADMIN_PORT) {
	const [backend, admin] = pickTwoFreePorts()
	process.env.WEB_E2E_BACKEND_PORT ||= backend
	process.env.WEB_E2E_ADMIN_PORT ||= admin
}

export const FAKE_BACKEND_PORT = Number(process.env.WEB_E2E_BACKEND_PORT)
export const ADMIN_PORT = Number(process.env.WEB_E2E_ADMIN_PORT)
export const FAKE_BACKEND_URL = `http://127.0.0.1:${FAKE_BACKEND_PORT}`
export const ADMIN_URL = `http://127.0.0.1:${ADMIN_PORT}`
