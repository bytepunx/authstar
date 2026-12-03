// TLS front for the integration harness (S-0017): terminates https for the
// tenant's JWKS host inside chronicle's, keep's, and web's pods and proxies to
// portcullis over plain HTTP, keeping method, path, headers (Host included),
// and body. The kluster deploy makes ConfigMap chronicle-tls-front, key
// front.mjs, from this file, its one source (S-0071); the chart runs it as the
// tls-front sidecar the kluster values set. integration/manifests/14-chronicle.yaml
// still embeds a copy for the static harness until S-0072 retires it.
import { readFileSync } from 'node:fs'
import http from 'node:http'
import https from 'node:https'

const listenHost = process.env.TLS_FRONT_HOST ?? '127.0.0.1'
const listenPort = Number(process.env.TLS_FRONT_PORT ?? '443')
const certDir = process.env.TLS_FRONT_CERT_DIR ?? '/etc/authstar-tls'
const upstream = new URL(process.env.TLS_FRONT_UPSTREAM ?? 'http://portcullis:3710')

function log(level, msg, fields = {}) {
  process.stderr.write(`${JSON.stringify({ ts: new Date().toISOString(), level, component: 'tls-front', msg, ...fields })}\n`)
}

const server = https.createServer({
  cert: readFileSync(`${certDir}/tls.crt`),
  key: readFileSync(`${certDir}/tls.key`),
}, (req, res) => {
  const proxied = http.request({
    host: upstream.hostname,
    port: upstream.port || 80,
    method: req.method,
    path: req.url,
    headers: req.headers,
  }, (upstreamRes) => {
    res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers)
    upstreamRes.pipe(res)
  })
  proxied.on('error', (err) => {
    log('error', 'upstream request failed', { upstream: upstream.origin, err: String(err) })
    if (res.headersSent) {
      res.destroy()
      return
    }
    res.writeHead(502, { 'content-type': 'application/json' })
    res.end('{"error":"upstream unavailable"}')
  })
  req.pipe(proxied)
})
server.on('error', (err) => {
  log('fatal', 'tls front cannot listen', { host: listenHost, port: listenPort, err: String(err) })
  process.exit(1)
})
server.listen(listenPort, listenHost, () => {
  log('info', 'tls front listening', { host: listenHost, port: listenPort, upstream: upstream.origin })
})
// As PID 1 node gets no default signal handlers: exit on the kubelet's SIGTERM.
process.on('SIGTERM', () => process.exit(0))
