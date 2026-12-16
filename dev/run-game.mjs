// Dev-only: boot the real game in headless Chrome, optionally drive keys, screenshot.
// Usage: node dev/run-game.mjs out.png [--wait 3000] [--keys "KeyW:1500,KeyD:500"] [--click "#roam"] [--w 1280 --h 720]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const args = process.argv.slice(2)
const out = args[0] && !args[0].startsWith('--') ? args.shift() : 'dev/game-out.png'
const opt = {}
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[i + 1]?.startsWith('--') || args[i + 1] === undefined ? true : args[++i]
async function loadPlaywright() {
  const candidates = [process.env.PLAYWRIGHT_CORE, 'playwright-core', 'file:///X:/Whiteout/node_modules/playwright-core/index.mjs'].filter(Boolean)
  let last
  for (const c of candidates) { try { return await import(c.startsWith('file:') || c.startsWith('playwright') ? c : pathToFileURL(c).href) } catch (e) { last = e } }
  throw last
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' }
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
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: !!opt.touch })
const page = await ctx.newPage()
// Headless quirk only: rAF timestamps can predate module-eval time on the first frame,
// which makes the game's first dt negative. Feed it monotonic wall time instead.
await page.addInitScript(() => {
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = cb => raf(() => cb(performance.now()))
})
const logs = []
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push('[' + m.type() + '] ' + m.text().slice(0, 500)) })
page.on('pageerror', e => logs.push('[pageerror] ' + (e.stack || e.message).slice(0, 900)))
// QA-only: append a debug handle to the served game.js response (the file on disk is untouched).
await page.route('**/game.js*', async route => {
  const res = await route.fetch()
  let body = await res.text()
  body += `\nimport {herds as __herds} from './herd.js';\n;window.__wb={get s(){return s},get p(){return p},cam,renderer,restore,snapshot,scene,ground,herds:__herds,objects:()=>scene.children.length};\n`
  await route.fulfill({ response: res, body })
})
await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' })
await page.waitForFunction(() => !document.getElementById('welcome').hidden, null, { timeout: 60000 }).catch(() => logs.push('welcome timeout'))
await page.waitForTimeout(600)
if (opt.click) { await page.click(opt.click); await page.waitForTimeout(400) }
else { await page.click('#roam').catch(() => {}); await page.waitForTimeout(400) }
await page.waitForTimeout(+(opt.wait || 2500))
if (opt.at || opt.animal || opt.herd !== undefined) {
  let x, z, yaw, pitch
  let ok = true
  if (opt.animal || opt.herd !== undefined) {
    const dist = +(opt.dist || 4.6)
    const target = await page.evaluate(([id, herd]) => {
      const w = window.__wb; if (!w) return null
      if (id === 'dog') return { x: w.s.dog.x, z: w.s.dog.z }
      if (id === 'wolf') return { x: w.s.wolf[0], z: w.s.wolf[1] }
      if (id === 'deer') { const h = w.herds?.[herd]; return h ? { x: h.root.position.x, z: h.root.position.z, y: h.root.position.y } : null }
      const a = w.s.winter.animals[id]; return a ? { x: a.x, z: a.z, mode: a.mode } : null
    }, [opt.animal || (opt.herd !== undefined ? 'deer' : ''), +(opt.herd || 0)])
    if (!target) { console.log('animal not found:', opt.animal || opt.herd); ok = false }
    else {
      const a = +(opt.angle ?? 0.6)
      x = target.x + Math.sin(a) * dist; z = target.z + Math.cos(a) * dist; yaw = a; pitch = +(opt.pitch ?? -0.22)
      console.log('target:', JSON.stringify(target))
    }
  } else { [x, z, yaw, pitch] = String(opt.at).split(',').map(Number) }
  if (ok) {
    const info = await page.evaluate(([x, z, yaw, pitch]) => {
      const w = window.__wb; if (!w) return 'no debug hook'
      const y = w.ground(x, z) + 1.68
      w.s.pos = [x, y, z, yaw || 0, pitch ?? -0.08]; w.restore()
      return { y: +y.toFixed(2), pos: w.s.pos }
    }, [x, z, yaw, pitch])
    console.log('teleport:', JSON.stringify(info))
    await page.waitForTimeout(+(opt.settle || 1600))
  }
}
if (opt.keys) {
  for (const seg of String(opt.keys).split(',')) {
    const [key, ms] = seg.split(':')
    await page.keyboard.down(key); await page.waitForTimeout(+ms || 500); await page.keyboard.up(key)
    await page.waitForTimeout(120)
  }
}
if (opt.eval) { try { console.log('eval:', JSON.stringify(await page.evaluate(opt.eval))) } catch (e) { console.log('eval error', String(e).slice(0, 300)) } }
if (opt.tap) { await page.click(opt.tap).catch(e => console.log('tap failed', String(e).slice(0, 120))); await page.waitForTimeout(+(opt.post || 420)) }
if (opt.eval2) { try { console.log('eval2:', JSON.stringify(await page.evaluate(opt.eval2))) } catch (e) { console.log('eval2 error', String(e).slice(0, 300)) } }
await page.screenshot({ path: out })
console.log(JSON.stringify({ out, logs: logs.slice(0, 12) }))
await browser.close(); server.close()
