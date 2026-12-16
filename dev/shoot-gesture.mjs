// Dev-only: render first-person gesture poses / supply models in headless Chrome.
// Usage:
//   node dev/shoot-gesture.mjs out.png --gesture sip --item tea --u 0.15,0.45,0.8 [--walk 0] [--run 0] [--mitts]
//        [--cellw 480] [--aspect 16:9] [--cols 3] [--t 1.2] [--phase 0] [--source beans] [--sourcey -1.55]
//   node dev/shoot-gesture.mjs out.png --gallery log,water,tea,... [--cols 5] [--cellw 280] [--yaw -0.55]
//   --case "sip:tea:0.15,sip:tea:0.45,gather:@beans:0.5"   (explicit cells; item "@id" turns on the transfer/source pose)
//   --probe [--curl 0.9] [--pinch]   (prints glove bone positions in hand-local space)
//   --aspect 19.5:9 | 16:9 | 4:3     (cell aspect ratio; --cellw sets cell width in px, --cols the grid)
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const args = process.argv.slice(2)
const out = args[0] && !args[0].startsWith('--') ? args.shift() : 'dev/shots/gestures/out.png'
const opt = {}
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { opt[args[i].slice(2)] = args[i + 1]?.startsWith('--') || args[i + 1] === undefined ? true : args[++i] }

async function loadPlaywright() {
  const candidates = [process.env.PLAYWRIGHT_CORE, 'playwright-core', 'file:///X:/Whiteout/node_modules/playwright-core/index.mjs'].filter(Boolean)
  let last
  for (const c of candidates) { try { return await import(c.startsWith('file:') || c.startsWith('playwright') ? c : pathToFileURL(c).href) } catch (e) { last = e } }
  throw last
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' }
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

const aspect = (() => { const a = String(opt.aspect || '16:9').split(/[:/x]/).map(Number); return a.length === 2 && a[1] ? a[0] / a[1] : 16 / 9 })()
const cellW = +(opt.cellw || 480), cellH = Math.round(cellW / aspect)
const num = (v, d = 0) => v === undefined ? d : +v
let spec
if (opt.probe) {
  spec = { mode: 'probe', curl: num(opt.curl, .9), pinch: !!opt.pinch }
} else if (opt.gallery) {
  const ids = String(opt.gallery).split(',').map(s => s.trim()).filter(Boolean)
  spec = { mode: 'gallery', ids, cols: +(opt.cols || Math.min(5, ids.length)), cellW, cellH, yaw: num(opt.yaw, -.55), pitch: num(opt.pitch, 0), elev: num(opt.elev, .28), pad: num(opt.pad, 1.16) }
} else {
  const cells = []
  if (opt.case) {
    for (const part of String(opt.case).split(',')) {
      const [name, item = '', u = '.45'] = part.split(':')
      const src = item.startsWith('@') ? item.slice(1) : ''
      cells.push({ name, item: src ? (opt.item || '') : item, source: src || undefined, u: +u || 0, walk: num(opt.walk), run: num(opt.run), phase: num(opt.phase), t: num(opt.t, 1.2), mitts: !!opt.mitts, sourceY: num(opt.sourcey, -1.55) })
    }
  } else {
    const us = String(opt.u ?? '0.15,0.45,0.8').split(',').map(Number)
    for (const u of us) cells.push({ name: String(opt.gesture || ''), item: opt.item ? String(opt.item) : '', source: opt.source ? String(opt.source) : undefined, u, walk: num(opt.walk), run: num(opt.run), phase: num(opt.phase), t: num(opt.t, 1.2), mitts: !!opt.mitts, sourceY: num(opt.sourcey, -1.55) })
  }
  spec = { mode: 'show', cells, cols: +(opt.cols || Math.min(3, cells.length)), cellW, cellH }
}

const server = await serve()
const port = server.address().port
const { chromium } = await loadPlaywright()
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-sandbox', '--mute-audio'] })
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })).newPage()
const logs = []
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push('[' + m.type() + '] ' + m.text().slice(0, 400)) })
page.on('pageerror', e => logs.push('[pageerror] ' + (e.stack || e.message).slice(0, 800)))
await page.goto(`http://127.0.0.1:${port}/dev/gesture-preview.html`, { waitUntil: 'load' })
await page.waitForFunction(() => window.__gesture?.ready, null, { timeout: 30000 })
const info = await page.evaluate(s => s.mode === 'probe' ? { probe: window.__gesture.probe(s.curl, s.pinch) } : s.mode === 'gallery' ? window.__gesture.gallery(s) : window.__gesture.show(s), spec)
const errs = await page.evaluate(() => window.__gesture.errors)
if (spec.mode === 'probe') { console.log(JSON.stringify({ probe: info.probe, errors: [...errs, ...logs] })); await browser.close(); server.close(); process.exit(0) }
const file = path.resolve(ROOT, out)
fs.mkdirSync(path.dirname(file), { recursive: true })
// Resize the page viewport to the rendered sheet before grabbing it.
await page.setViewportSize({ width: info.w, height: info.h })
await page.screenshot({ path: file })
console.log(JSON.stringify({ out: file, w: info.w, h: info.h, cells: info.cells, errors: [...errs, ...logs] }))
await browser.close(); server.close()
