// Dev-only: render a prop preview (snowmobile / dash / fishing / campfire / planter) in headless Chrome.
// Usage: node dev/shoot-prop.mjs out.png --scene sled|dash|fish|trout|fire|planter [--views "az,el,dist|..."]
//        [--yaw 0.6] [--steer 0.5] [--speed 6] [--t 1.2] [--phase fly|land|bite|caught] [--mitts 0|1]
//        [--crop berry|herbs] [--growth 1080] [--pitch -0.6] [--w 1100 --h 660]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const args = process.argv.slice(2)
const out = args[0] && !args[0].startsWith('--') ? args.shift() : 'dev/shots/props/out.png'
const opt = {}
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[i + 1]?.startsWith('--') || args[i + 1] === undefined ? true : args[++i]
const W = +(opt.w || 1100), H = +(opt.h || 660)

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

const sceneName = String(opt.scene || 'sled')
const spec = {}
for (const k of Object.keys(opt)) {
  if (['scene', 'w', 'h', 'views'].includes(k)) continue
  const v = opt[k]
  spec[k] = v === true ? 1 : (typeof v === 'string' && v !== '' && !isNaN(+v)) ? +v : v
}
if (opt.views && typeof opt.views === 'string') spec.views = opt.views.split('|').map(s => s.split(',').map(Number))

const server = await serve()
const port = server.address().port
const { chromium } = await loadPlaywright()
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-sandbox', '--mute-audio'] })
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
const page = await ctx.newPage()
const logs = []
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push('[' + m.type() + '] ' + m.text().slice(0, 400)) })
page.on('pageerror', e => logs.push('[pageerror] ' + (e.stack || e.message).slice(0, 900)))
await page.goto(`http://127.0.0.1:${port}/dev/prop-preview.html`, { waitUntil: 'load' })
try { await page.waitForFunction(() => window.__props?.ready, null, { timeout: 90000 }) } catch (e) { console.log('READY TIMEOUT', JSON.stringify(logs), await page.evaluate(() => document.getElementById('err')?.textContent || '')); await browser.close(); server.close(); process.exit(1) }
fs.mkdirSync(path.dirname(out), { recursive: true })
const info = await page.evaluate(([name, spec]) => window.__props[name](spec), [sceneName, spec])
const errs = await page.evaluate(() => window.__props.errors)
await page.screenshot({ path: out })
console.log(JSON.stringify({ out, scene: sceneName, info, errors: [...errs, ...logs] }))
await browser.close(); server.close()
