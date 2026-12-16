// Dev-only: render a character preview in headless Chrome and save a PNG.
// Usage: node dev/shoot.mjs out.png --species wolf [--preset walk] [--state '{"speed":2}'] [--t 1.2] [--view quarters] [--w 1100 --h 660]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const args = process.argv.slice(2)
const out = args[0] && !args[0].startsWith('--') ? args.shift() : 'dev-out.png'
const opt = {}
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { opt[args[i].slice(2)] = args[i + 1]?.startsWith('--') || args[i + 1] === undefined ? true : args[++i] }
const W = +(opt.w || 1100), H = +(opt.h || 660)

async function loadPlaywright() {
  const candidates = [process.env.PLAYWRIGHT_CORE, 'playwright-core', 'file:///X:/Whiteout/node_modules/playwright-core/index.mjs'].filter(Boolean)
  let last
  for (const c of candidates) { try { return await import(c.startsWith('file:') || c.startsWith('playwright') ? c : pathToFileURL(c).href) } catch (e) { last = e } }
  throw last
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' }
function serve() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'
      const file = path.join(ROOT, p)
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nf'); return }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res)
    })
    server.listen(0, '127.0.0.1', () => resolve(server))
  })
}

const server = await serve()
const port = server.address().port
const { chromium } = await loadPlaywright()
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-sandbox', '--mute-audio'] })
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
const page = await ctx.newPage()
const logs = []
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push('[' + m.type() + '] ' + m.text().slice(0, 400)) })
page.on('pageerror', e => logs.push('[pageerror] ' + (e.stack || e.message).slice(0, 800)))
await page.goto(`http://127.0.0.1:${port}/dev/preview.html?manual=1`, { waitUntil: 'load' })
await page.waitForFunction(() => window.__preview?.ready, null, { timeout: 30000 })
// Any --flag not in this list is merged into the actor state (number / true / string).
const RESERVED = new Set(['species', 'preset', 'state', 't', 'view', 'w', 'h', 'scale', 'y'])
function extraState() {
  const st = {}
  for (const k of Object.keys(opt)) {
    if (RESERVED.has(k)) continue
    const v = opt[k]
    st[k] = v === true ? 1 : (typeof v === 'string' && v !== '' && !isNaN(+v) && k !== 'mode') ? +v : v
  }
  return st
}
let info = null
if (opt.species) {
  const species = opt.species, state = { ...(opt.state ? JSON.parse(opt.state) : {}), ...extraState() }
  info = await page.evaluate(async ([s, st]) => await window.__preview.select(s, { state: st }), [species, state])
  if (opt.preset) await page.evaluate(n => window.__preview.preset(n), opt.preset)
  if (opt.state) await page.evaluate(o => window.__preview.setState(o), JSON.parse(opt.state))
  const extra = extraState()
  if (Object.keys(extra).length) await page.evaluate(o => window.__preview.patchState(o), extra)
  if (opt.view) await page.evaluate(v => window.__preview.view(v), opt.view)
  if (opt.view) await page.evaluate(v => window.__preview.view(v), opt.view)
  if (opt.t !== undefined) await page.evaluate(t => window.__preview.stepTo(+t), opt.t)
  await page.evaluate(() => { window.__preview.frame() })
  info = await page.evaluate(() => window.__preview.info())
}
const errs = await page.evaluate(() => window.__preview.errors)
await page.screenshot({ path: out })
console.log(JSON.stringify({ out, info: info && { species: info.species, clock: +info.clock.toFixed(2), size: info.size?.map(v => +v.toFixed(2)), current: info.current }, errors: [...errs, ...logs] }))
await browser.close(); server.close()
