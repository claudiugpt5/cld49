// Shared low-poly sculpting + animation helpers for the hand-built animals
// (bear, hare, owl). Geometry is authored as flat-shaded, vertex-coloured
// triangle soup that is merged per joint into a single mesh (one draw call per
// joint, one shared MeshLambertMaterial for every animal).
import * as T from './node_modules/three/build/three.module.js'

export const SKIN = new T.MeshLambertMaterial({ vertexColors: true })

const _colCache = new Map()
// sRGB hex -> linear rgb triplet (Vertex colours live in linear working space).
export function col(hex) {
  let c = _colCache.get(hex)
  if (!c) { const k = new T.Color(hex); c = [k.r, k.g, k.b]; _colCache.set(hex, c) }
  return c
}
const toCol = c => (Array.isArray(c) ? c : col(c))
export function mixCol(a, b, t) {
  const A = toCol(a), B = toCol(b)
  return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]
}
export function scaleCol(a, k) { const A = toCol(a); return [A[0] * k, A[1] * k, A[2] * k] }

function hash1(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }

// ---------------------------------------------------------------------------
// Sculpt: triangle accumulator with a transform stack.
// ---------------------------------------------------------------------------
export class Sculpt {
  constructor(seed = 0, jitter = 0.07) {
    this.p = []; this.c = []
    this.m = new T.Matrix4(); this.stack = []
    this.seed = seed; this.jitter = jitter; this.n = 0
  }
  get tris() { return this.n }
  // Push a local frame (position, euler XYZ, scale). Negative scale mirrors.
  push(pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
    this.stack.push(this.m)
    const q = new T.Quaternion().setFromEuler(new T.Euler(rot[0], rot[1], rot[2], 'XYZ'))
    const lm = new T.Matrix4().compose(new T.Vector3(pos[0], pos[1], pos[2]), q, new T.Vector3(scl[0], scl[1], scl[2]))
    this.m = this.m.clone().multiply(lm)
    return this
  }
  pop() { this.m = this.stack.pop(); return this }
  at(pos, rot, scl, fn) { this.push(pos, rot, scl); fn(this); this.pop(); return this }
  // Build a part twice, once as authored (+X) and once mirrored across X (-X).
  mirrorX(fn) { fn(this); this.push([0, 0, 0], [0, 0, 0], [-1, 1, 1]); fn(this); this.pop(); return this }
  // Build only the mirrored (-X) copy of a part.
  mirrorOnlyX(fn) { this.push([0, 0, 0], [0, 0, 0], [-1, 1, 1]); fn(this); this.pop(); return this }

  _emit(a, b, c, color, jit) {
    const e = this.m.elements
    const ax = e[0] * a[0] + e[4] * a[1] + e[8] * a[2] + e[12], ay = e[1] * a[0] + e[5] * a[1] + e[9] * a[2] + e[13], az = e[2] * a[0] + e[6] * a[1] + e[10] * a[2] + e[14]
    const bx = e[0] * b[0] + e[4] * b[1] + e[8] * b[2] + e[12], by = e[1] * b[0] + e[5] * b[1] + e[9] * b[2] + e[13], bz = e[2] * b[0] + e[6] * b[1] + e[10] * b[2] + e[14]
    const cx = e[0] * c[0] + e[4] * c[1] + e[8] * c[2] + e[12], cy = e[1] * c[0] + e[5] * c[1] + e[9] * c[2] + e[13], cz = e[2] * c[0] + e[6] * c[1] + e[10] * c[2] + e[14]
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    if (nx * nx + ny * ny + nz * nz < 1e-16) return
    const k = ++this.n, s = this.seed
    const C = toCol(color)
    const j = jit ?? this.jitter
    let f = 1, w = 0
    if (j) { f = 1 + j * (2 * hash1(k * 1.37 + s * 7.13) - 1); w = j * 0.35 * (2 * hash1(k * 2.11 + s * 3.71) - 1) }
    const r = Math.min(1.5, C[0] * f * (1 + w)), g = Math.min(1.5, C[1] * f), bl = Math.min(1.5, C[2] * f * (1 - w))
    this.p.push(ax, ay, az, bx, by, bz, cx, cy, cz)
    this.c.push(r, g, bl, r, g, bl, r, g, bl)
  }
  // Emit triangle + orient it away from `ref` (a point inside the solid).
  _triOut(a, b, c, color, jit, ref) {
    const e = this.m.elements
    const tx = p => e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], ty = p => e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], tz = p => e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]
    const ax = tx(a), ay = ty(a), az = tz(a), bx = tx(b), by = ty(b), bz = tz(b), cx = tx(c), cy = ty(c), cz = tz(c)
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    if (nx * nx + ny * ny + nz * nz < 1e-16) return
    const mx = (ax + bx + cx) / 3 - ref[0], my = (ay + by + cy) / 3 - ref[1], mz = (az + bz + cz) / 3 - ref[2]
    if (nx * mx + ny * my + nz * mz < 0) this._emit(a, c, b, color, jit); else this._emit(a, b, c, color, jit)
  }
  // Orient every triangle in [start, end) away from the centroid of that range.
  _orient(start, end = this.n) {
    if (end <= start) return
    let cx = 0, cy = 0, cz = 0, cnt = 0
    for (let t = start * 9; t < end * 9; t += 3) { cx += this.p[t]; cy += this.p[t + 1]; cz += this.p[t + 2]; cnt++ }
    const ref = [cx / cnt, cy / cnt, cz / cnt], P = this.p, C = this.c, T3 = 1 / 3
    for (let t = start; t < end; t++) {
      const i = t * 9
      const ax = P[i], ay = P[i + 1], az = P[i + 2], bx = P[i + 3], by = P[i + 4], bz = P[i + 5], dx = P[i + 6], dy = P[i + 7], dz = P[i + 8]
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = dx - ax, vy = dy - ay, vz = dz - az
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
      const mx = (ax + bx + dx) * T3 - ref[0], my = (ay + by + dy) * T3 - ref[1], mz = (az + bz + dz) * T3 - ref[2]
      if (nx * mx + ny * my + nz * mz < 0) {
        // swap b and c (colours are per-face, identical on all three vertices)
        P[i + 3] = dx; P[i + 4] = dy; P[i + 5] = dz; P[i + 6] = bx; P[i + 7] = by; P[i + 8] = bz
      }
    }
  }

  // Lofted tube through elliptical (or superelliptic) rings.
  // station: { c:[x,y,z], u:[..], v:[..], col?, pow?, prof?(a) }
  // color: hex, or fn(s01, angle) -> hex/rgb.  s01 runs 0..1 along stations.
  tube(stations, seg, color, opts = {}) {
    const start = this.n, n = stations.length, phase = opts.phase || 0
    const cfun = typeof color === 'function' ? color : null
    const cconst = color
    const rings = [], TWO = Math.PI * 2
    for (let i = 0; i < n; i++) {
      const st = stations[i], ring = new Array(seg), pw = st.pow ?? 1
      for (let k = 0; k < seg; k++) {
        const a = phase + k * TWO / seg
        let ca = Math.cos(a), sa = Math.sin(a)
        if (pw !== 1) { ca = Math.sign(ca) * Math.pow(Math.abs(ca), pw); sa = Math.sign(sa) * Math.pow(Math.abs(sa), pw) }
        const f = st.prof ? st.prof(a) : 1
        ring[k] = [st.c[0] + (st.u[0] * ca + st.v[0] * sa) * f, st.c[1] + (st.u[1] * ca + st.v[1] * sa) * f, st.c[2] + (st.u[2] * ca + st.v[2] * sa) * f]
      }
      rings.push(ring)
    }
    for (let i = 0; i < n - 1; i++) {
      const s = (i + 0.5) / (n - 1)
      for (let k = 0; k < seg; k++) {
        const k1 = (k + 1) % seg
        const cc = stations[i].col ?? stations[i + 1].col ?? (cfun ? cfun(s, phase + (k + 0.5) * TWO / seg) : cconst)
        this._emit(rings[i][k], rings[i][k1], rings[i + 1][k1], cc, opts.jitter)
        this._emit(rings[i][k], rings[i + 1][k1], rings[i + 1][k], cc, opts.jitter)
      }
    }
    const cap = (ri, end) => {
      const ring = rings[ri]; let cx = 0, cy = 0, cz = 0
      for (const q of ring) { cx += q[0]; cy += q[1]; cz += q[2] }
      const c = [cx / seg, cy / seg, cz / seg]
      const st = stations[ri]
      const cc = st.col ?? (cfun ? cfun(end ? 1 : 0, 0) : cconst)
      for (let k = 0; k < seg; k++) this._emit(c, ring[k], ring[(k + 1) % seg], cc, opts.jitter)
    }
    if (opts.capStart !== false) cap(0, false)
    if (opts.capEnd !== false) cap(n - 1, true)
    this._orient(start, this.n)
  }

  // Superellipsoid / pebble. r = radius or [rx,ry,rz]; axis picks the pole axis.
  ball(c, r, color, opts = {}) {
    const rx = Array.isArray(r) ? r[0] : r, ry = Array.isArray(r) ? r[1] : r, rz = Array.isArray(r) ? r[2] : r
    const seg = opts.seg ?? 8, rings = opts.rings ?? 4, axis = opts.axis ?? 'y', pw = opts.pow ?? 1
    const sts = []
    for (let j = 0; j <= rings; j++) {
      const lat = -Math.PI / 2 + Math.PI * j / rings
      let sl = Math.sin(lat), cl = Math.cos(lat)
      if (pw !== 1) { sl = Math.sign(sl) * Math.pow(Math.abs(sl), pw); cl = Math.pow(Math.abs(cl), pw) }
      const st = { pow: pw }
      if (axis === 'y') { st.c = [c[0], c[1] + ry * sl, c[2]]; st.u = [rx * cl, 0, 0]; st.v = [0, 0, rz * cl] }
      else if (axis === 'z') { st.c = [c[0], c[1], c[2] + rz * sl]; st.u = [rx * cl, 0, 0]; st.v = [0, ry * cl, 0] }
      else { st.c = [c[0] + rx * sl, c[1], c[2]]; st.u = [0, ry * cl, 0]; st.v = [0, 0, rz * cl] }
      sts.push(st)
    }
    this.tube(sts, seg, color, { capStart: false, capEnd: false, jitter: opts.jitter })
  }

  // Faceted feather / leaf / ear blade: base at origin, grows along +Y,
  // outline in XY, ridge along +/-Z. Closed solid.
  leaf(o) {
    const start = this.n
    const segs = o.segs ?? [0, 0.5, 1]
    const cols = o.cols ?? [o.col ?? 0xffffff]
    const back = o.back ?? cols
    const L = o.len, W = o.w, Tk = o.thick ?? Math.max(0.004, W * 0.16)
    const baseW = o.baseW ?? 0.35, tipW = o.tipW ?? 0, sweep = o.sweep ?? 0, bend = o.bend ?? 0
    const n = segs.length, Lf = [], Rf = [], RF = [], RB = []
    for (let j = 0; j < n; j++) {
      const s = segs[j], y = L * s, xc = sweep * s * s, zc = bend * s * s
      let hw
      if (o.widths) hw = W * 0.5 * o.widths[j]
      else if (s <= 0.5) hw = W * 0.5 * (baseW + (1 - baseW) * (s / 0.5))
      else hw = W * 0.5 * (1 + (tipW - 1) * Math.pow((s - 0.5) / 0.5, o.tipPow ?? 1.4))
      const th = Tk * 0.5 * (o.ridge ?? 1) * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, s))))
      Lf.push([xc - hw, y, zc]); Rf.push([xc + hw, y, zc]); RF.push([xc, y, zc + th]); RB.push([xc, y, zc - th])
    }
    for (let j = 0; j < n - 1; j++) {
      const cf = cols[Math.min(cols.length - 1, j)]
      const cb = Array.isArray(back) ? back[Math.min(back.length - 1, j)] : back
      this._emit(Lf[j], RF[j], RF[j + 1], cf, o.jitter); this._emit(Lf[j], RF[j + 1], Lf[j + 1], cf, o.jitter)
      this._emit(Rf[j], Rf[j + 1], RF[j + 1], cf, o.jitter); this._emit(Rf[j], RF[j + 1], RF[j], cf, o.jitter)
      this._emit(Lf[j], RB[j], RB[j + 1], cb, o.jitter); this._emit(Lf[j], RB[j + 1], Lf[j + 1], cb, o.jitter)
      this._emit(Rf[j], Rf[j + 1], RB[j + 1], cb, o.jitter); this._emit(Rf[j], RB[j + 1], RB[j], cb, o.jitter)
    }
    const fc = cols[0], bc = Array.isArray(back) ? back[0] : back
    const lc = cols[cols.length - 1], lbc = Array.isArray(back) ? back[back.length - 1] : back
    this._emit(Lf[0], RF[0], Rf[0], fc, o.jitter); this._emit(Lf[0], Rf[0], RB[0], bc, o.jitter)
    this._emit(Lf[n - 1], RF[n - 1], Rf[n - 1], lc, o.jitter); this._emit(Lf[n - 1], Rf[n - 1], RB[n - 1], lbc, o.jitter)
    this._orient(start, this.n)
  }

  // Tapered spike (claw, beak, talon) from base `a` to tip `b`.
  spike(a, b, r, color, opts = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const len = Math.hypot(dx, dy, dz) || 1, d = [dx / len, dy / len, dz / len]
    const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
    let e1 = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]]
    const l1 = Math.hypot(e1[0], e1[1], e1[2]) || 1; e1 = [e1[0] / l1, e1[1] / l1, e1[2] / l1]
    const e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]]
    const rx = r, ry = r * (opts.flat ?? 1), k = opts.mid ?? 0.45
    const mid = [a[0] + dx * k, a[1] + dy * k, a[2] + dz * k], kr = opts.midR ?? 0.72
    const st = [
      { c: a, u: [e1[0] * rx, e1[1] * rx, e1[2] * rx], v: [e2[0] * ry, e2[1] * ry, e2[2] * ry], col: opts.colBase },
      { c: mid, u: [e1[0] * rx * kr, e1[1] * rx * kr, e1[2] * rx * kr], v: [e2[0] * ry * kr, e2[1] * ry * kr, e2[2] * ry * kr], col: opts.colMid },
      { c: b, u: [0, 0, 0], v: [0, 0, 0], col: opts.colTip }
    ]
    this.tube(st, opts.seg ?? 5, color, { capEnd: false, jitter: opts.jitter })
  }
}

export function build(s) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(s.p), 3))
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(s.c), 3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}
export function mesh(s, parent, name = '') {
  const m = new T.Mesh(build(s), SKIN)
  if (name) m.name = name
  if (parent) parent.add(m)
  return m
}
export function joint(parent, x = 0, y = 0, z = 0, name = '') {
  const g = new T.Group()
  g.position.set(x, y, z)
  if (name) g.name = name
  if (parent) parent.add(g)
  return g
}

// Eyeball authored at local origin facing +Z (merged into the head mesh).
export function eyeball(s, r, iris, pupil, opts = {}) {
  const thr = opts.pupilS ?? 0.82, rings = opts.rings ?? 6, seg = opts.seg ?? 7
  s.ball([0, 0, 0], r, (sv) => (sv > thr ? pupil : iris), { axis: 'z', seg, rings, jitter: 0 })
  if (opts.highlight !== false) s.ball([-r * (opts.hx ?? 0.30), r * (opts.hy ?? 0.32), r * 0.84], r * (opts.hs ?? 0.26), opts.hi ?? 0xffffff, { axis: 'z', seg: 4, rings: 2, jitter: 0 })
}
// Eyelid dome authored at local origin facing +Z; rotate the lid joint about X.
export function eyelid(s, r, color, opts = {}) {
  const R = r * (opts.grow ?? 1.12), seg = opts.seg ?? 7
  const back = opts.back ?? 1.5
  const angs = [back, back * 0.72, back * 0.45, back * 0.2, 0.0], st = []
  for (const th of angs) {
    const sn = Math.sin(th) * R, cs = Math.cos(th) * R * (opts.squash ?? 1)
    st.push({ c: [0, 0, cs], u: [sn, 0, 0], v: [0, sn * (opts.flatY ?? 1), 0], col: color })
  }
  s.tube(st, seg, color, { capEnd: false, jitter: 0.03, seed: 3 })
}

// ---------------------------------------------------------------------------
// Animation math (allocation-free).
// ---------------------------------------------------------------------------
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
export const lerp = (a, b, t) => a + (b - a) * t
export const frac = x => x - Math.floor(x)
export const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t) }
export const sstep = (a, b, x) => smooth(a, b, x)
// Periodic smooth keyframe curve. keys: [[phase0..1, value], ...] sorted by phase.
export function cycle(keys, p) {
  p = frac(p)
  const n = keys.length
  let i = n - 1
  for (let k = 0; k < n; k++) if (keys[k][0] <= p) i = k
  const a = keys[i], b = keys[(i + 1) % n]
  let span = b[0] - a[0], d = p - a[0]
  if (span <= 0) span += 1
  if (d < 0) d += 1
  let t = clamp(d / span); t = t * t * (3 - 2 * t)
  return a[1] + (b[1] - a[1]) * t
}
// 0..1 bump starting at `at` within each `period`.
export function pulse(period, t, at = 0, dur = 0.2) {
  const p = frac((t - at) / period) * period
  if (p >= dur) return 0
  return Math.sin(Math.PI * p / dur)
}
// Gait leg cycle: writes [swing(-1 forward .. +1 back), lift(0..1 during swing)] into a
// shared scratch array (no per-frame allocation) and returns it.
const _leg = [0, 0]
export function legSwing(p, stance = 0.6) {
  p = frac(p)
  if (p < stance) { _leg[0] = (p / stance) * 2 - 1; _leg[1] = 0; return _leg }
  const u = (p - stance) / (1 - stance)
  const e = 0.5 - 0.5 * Math.cos(Math.PI * u)       // eased return back -> front
  _leg[0] = 1 - 2 * e; _leg[1] = Math.sin(Math.PI * u)
  return _leg
}
// 2-link sagittal (Y-Z plane) IK. Rotations about X simply add to atan2(z, y).
// Link vectors (y1,z1) hip->knee, (y2,z2) knee->ankle at rest; target (ty,tz) relative to hip.
// Writes [rot1, rot2] into a shared scratch array (no allocation) and returns it.
const _ik = [0, 0], TAU2 = Math.PI * 2
export function ik2(y1, z1, y2, z2, ty, tz) {
  const L1 = Math.hypot(y1, z1), L2 = Math.hypot(y2, z2)
  const p1 = Math.atan2(z1, y1), p2 = Math.atan2(z2, y2)
  let r0 = p2 - p1
  while (r0 > Math.PI) r0 -= TAU2; while (r0 <= -Math.PI) r0 += TAU2
  let d = Math.hypot(ty, tz)
  const dmax = L1 + L2 - 1e-4, dmin = Math.abs(L1 - L2) + 1e-4
  if (d > dmax) d = dmax; else if (d < dmin) d = dmin
  let c = (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2)
  c = c < -1 ? -1 : c > 1 ? 1 : c
  const a2 = (r0 >= 0 ? 1 : -1) * Math.acos(c) - r0
  const g = p2 + a2
  const sy = L1 * Math.cos(p1) + L2 * Math.cos(g), sz = L1 * Math.sin(p1) + L2 * Math.sin(g)
  let a1 = Math.atan2(tz, ty) - Math.atan2(sz, sy)
  while (a1 > Math.PI) a1 -= TAU2; while (a1 <= -Math.PI) a1 += TAU2
  _ik[0] = a1; _ik[1] = a2
  return _ik
}
