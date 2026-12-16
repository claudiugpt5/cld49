// Dev-only: like run-game.mjs, with a --pre-eval hook before keys, to screenshot the real
// first-person snowmobile dash while riding.
// Usage: node dev/prop-ride.mjs out.png --at "x,z,yaw,pitch" --pre-eval "js" --keys "KeyE:120,KeyW:1500" [--w 1280 --h 720]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const args = process.argv.slice(2)
const out = args[0] && !args[0].startsWith('--') ? args.shift() : 'dev/shots/props/ride.png'
const opt = {}
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[i + 1]?.startsWith('--') || args[i + 1] === undefined ? true : args[++i]
async function loadPlaywright() {
  const candidates = [process.env.PLAYWRIGHT_CORE, 'playwright-core', 'file:///X:/Whiteout/node_modules/playwright-core/index.mjs'].filter(Boolean)
  let last
  for (const c of candidates) { try { return await import(c.startsWith('file:') || c.startsWith('playwright') ? c : pathToFileURL(c).href) } catch (e) { last = e } }
  throw last
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' }
const server = await new Promise(resolve => {
  const s = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'
    const file = path.join(ROOT, p)
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nf'); return }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res)
  })
  s.listen(0, '127.0.0.1', () => resolve(s))
})
const port = server.address().port
const { chromium } = await loadPlaywright()
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-sandbox', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] })
const W = +(opt.w || 1280), H = +(opt.h || 720)
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
const page = await ctx.newPage()
await page.addInitScript(() => {
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = cb => raf(() => cb(performance.now()))
})
const logs = []
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push('[' + m.type() + '] ' + m.text().slice(0, 500)) })
page.on('pageerror', e => logs.push('[pageerror] ' + (e.stack || e.message).slice(0, 900)))
await page.route('**/game.js*', async route => {
  const res = await route.fetch()
  let body = await res.text()
  body += `\n;window.__wb={get s(){return s},get p(){return p},cam,renderer,restore,snapshot,scene,ground,objects:()=>scene.children.length};\n`
  await route.fulfill({ response: res, body })
})
await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' })
await page.waitForFunction(() => !document.getElementById('welcome').hidden, null, { timeout: 60000 }).catch(() => logs.push('welcome timeout'))
await page.waitForTimeout(600)
await page.click('#roam').catch(() => {})
await page.waitForTimeout(400)
await page.waitForTimeout(+(opt.wait || 2200))
if (opt.at) {
  const [x, z, yaw, pitch] = String(opt.at).split(',').map(Number)
  const info = await page.evaluate(([x, z, yaw, pitch]) => {
    const w = window.__wb; if (!w) return 'no debug hook'
    const y = w.ground(x, z) + 1.68
    w.s.pos = [x, y, z, yaw || 0, pitch ?? -0.08]; w.restore()
    return { y: +y.toFixed(2), pos: w.s.pos }
  }, [x, z, yaw, pitch])
  console.log('teleport:', JSON.stringify(info))
  await page.waitForTimeout(+(opt.settle || 1400))
}
const preSrc = opt['pre-file'] ? fs.readFileSync(opt['pre-file'], 'utf8') : opt['pre-eval']
if (preSrc) { try { console.log('pre-eval:', JSON.stringify(await page.evaluate(preSrc))) } catch (e) { console.log('pre-eval error', String(e).slice(0, 300)) } }
if (opt.keys) {
  for (const seg of String(opt.keys).split(',')) {
    const [key, ms] = seg.split(':')
    await page.keyboard.down(key); await page.waitForTimeout(+ms || 500); await page.keyboard.up(key)
    await page.waitForTimeout(120)
  }
}
await page.waitForTimeout(+(opt.after || 0))
if (opt.eval) { try { console.log('eval:', JSON.stringify(await page.evaluate(opt.eval))) } catch (e) { console.log('eval error', String(e).slice(0, 300)) } }
await page.screenshot({ path: out })
console.log(JSON.stringify({ out, logs: logs.slice(0, 12) }))
await browser.close(); server.close()
