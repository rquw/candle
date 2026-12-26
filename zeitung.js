import * as THREE from './lib/three.js'
import { weich, mix, klemm } from './szene.js'

const W = 1000, HH = 1400
const TINTE = '#1b1713'

export const land = l => { try { return l ? new Intl.DisplayNames(['en'], { type: 'region' }).of(l) : 'nowhere' } catch { return l } }
const the = n => /^(United|Netherlands|Philippines|Bahamas|Maldives|Czech Rep|Dominican Rep|Gambia|Vatican|Isle)/.test(n) ? 'the ' + n : n

export function dauerWort(ms) {
  const m = Math.floor(ms / 6e4), h = Math.floor(m / 60), d = Math.floor(h / 24)
  const w = (n, x) => `${n.toLocaleString('en-US')} ${x}${n === 1 ? '' : 's'}`
  if (d > 1) return h % 24 ? `${w(d, 'day')} ${w(h % 24, 'hour')}` : w(d, 'day')
  if (h > 0) return m % 60 ? `${w(h, 'hour')} ${w(m % 60, 'minute')}` : w(h, 'hour')
  if (m > 0) return w(m, 'minute')
  return w(Math.max(1, Math.floor(ms / 1000)), 'second')
}

// aus dem bild wird ein zeitungsfoto mit rasterpunkten
function foto(x, quelle, X, Y, B, H) {
  x.fillStyle = '#cfc5ab'; x.fillRect(X, Y, B, H)
  x.fillStyle = TINTE
  if (!quelle) return
  const f = 6.2, nx = Math.ceil(B / f), ny = Math.ceil(H / f)
  const c = document.createElement('canvas')
  c.width = nx; c.height = ny
  const y = c.getContext('2d', { willReadFrequently: true })
  y.drawImage(quelle, 0, 0, nx, ny)
  const d = y.getImageData(0, 0, nx, ny).data
  x.save()
  x.beginPath(); x.rect(X, Y, B, H); x.clip()
  x.fillStyle = TINTE
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = (j * nx + i) * 4, h = klemm((d[k] * 0.5 + d[k + 1] * 0.42 + d[k + 2] * 0.08) / 255 * 1.6) ** 0.72
    const r = Math.sqrt(1 - h) * f * 0.74
    if (r > 0.5) { x.beginPath(); x.arc(X + (i + 0.5 + (j % 2) / 2) * f, Y + (j + 0.5) * f, r, 0, 7); x.fill() }
  }
  x.restore()
  x.fillStyle = x.strokeStyle = TINTE; x.lineWidth = 2; x.strokeRect(X, Y, B, H)
}

export function zeitungMalen(c, z, bild, motte) {
  const x = c.getContext('2d')
  c.width = W; c.height = HH
  x.fillStyle = '#ddd3ba'; x.fillRect(0, 0, W, HH)
  for (let i = 0; i < 5200; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(120,95,60,.10)' : 'rgba(255,250,235,.14)'; x.fillRect(Math.random() * W, Math.random() * HH, 1 + Math.random() * 6, 1 + Math.random() * 1.6) }

  const ort = the(land(z.land)), wer = z.name || ''
  x.fillStyle = x.strokeStyle = TINTE
  x.textBaseline = 'alphabetic'
  const zeile = (t, X, Y, g, font, wo = 'center') => { x.font = `${g}px ${font}`; x.textAlign = wo; x.fillText(t, X, Y) }
  const passend = (t, Y, font, max, gross) => { x.font = `100px ${font}`; const g = Math.min(gross, max / x.measureText(t).width * 100); zeile(t, W / 2, Y, g, font); return g }
  const strich = (Y, d, a = 40, b = W - 40) => { x.fillRect(a, Y, b - a, d) }

  const tag = new Date(z.t).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  zeile(`No. ${z.nr}`, 42, 54, 23, 'Text', 'left')
  zeile(tag, W / 2, 54, 23, 'Text')
  zeile('Price: one match', W - 42, 54, 23, 'Text', 'right')
  strich(68, 2)
  passend('The Daily Wick', 196, 'Kopf', W - 90, 170)
  strich(226, 6); strich(236, 2)

  x.save(); x.translate(W / 2, 560); x.scale(1.52, 1); zeile('LIT!', 0, 0, 392, 'Gothic'); x.restore()
  const t1 = wer ? `${wer.toUpperCase()} FROM ${ort.toUpperCase()}` : `STRANGER IN ${ort.toUpperCase()}`
  passend(t1, 652, 'Gothic', W - 90, 84)
  passend('RELIGHTS THE INTERNET’S ONLY CANDLE', 734, 'Gothic', W - 90, 84)
  strich(756, 2)

  foto(x, bild, 42, 776, 560, 400)
  zeile('The moment. Everyone who was here saw it live.', 42, 1200, 20, 'Text', 'left')

  // drei zahlen reichen
  const R = 632, RB = W - 42
  const wert = (Y, a, b) => { zeile(a, R, Y, 27, 'Text', 'left'); x.font = '100px Gothic'; const g = Math.min(74, (RB - R) / x.measureText(b).width * 100); zeile(b, R, Y + 68, g, 'Gothic', 'left'); strich(Y + 88, 2, R, RB) }
  wert(802, 'Dark for', dauerWort(z.dunkel).toUpperCase())
  wert(922, 'Matches that failed', Math.max(0, z.striche - 1).toLocaleString('en-US'))
  wert(1042, 'Matches that worked', '1')
  zeile('Goes out again if nobody clicks.', R, 1172, 23, 'Text', 'left')

  strich(1216, 2)
  const satz = `It had been dark for ${dauerWort(z.dunkel)} when a match in ${ort} did what ${Math.max(0, z.striche - 1).toLocaleString('en-US')} before it had not. People describe a scratch, a hiss and, for once, a flame. ${wer.toUpperCase() || 'The stranger'} had half a minute to reach the wick and did not drop it, which is the hard part. The candle has not commented. How long it lasts depends on whoever reads this.`
  x.font = '21px Text'; x.textAlign = 'left'
  const spalten = [[42, 268], [332, 268]]
  let sp = 0, Y = 1246, reihe = ''
  for (const w of satz.split(' ')) {
    const [X, b] = spalten[sp]
    if (x.measureText(reihe + w).width > b) {
      const worte = reihe.trim().split(' '), rest = b - x.measureText(worte.join('')).width
      let q = X
      for (const v of worte) { x.fillText(v, q, Y); q += x.measureText(v).width + rest / Math.max(1, worte.length - 1) }
      reihe = ''; Y += 23
      if (Y > 1376) { Y = 1246; if (++sp > 1) break }
    }
    reihe += w + ' '
  }
  if (sp < 2) x.fillText(reihe, spalten[sp][0], Y)

  x.lineWidth = 5; x.strokeRect(R, 1234, RB - R, 142)
  x.save(); x.translate(R + 62, 1306); x.scale(0.225, 0.225); motte(x); x.restore()
  x.fillStyle = TINTE
  zeile('EXTRA SAFE MATCHES', R + 120, 1298, 30, 'Gothic', 'left')
  zeile('regrets the incident.', R + 120, 1330, 21.5, 'Text', 'left')

  // gefaltet und angegriffen
  const g = x.createLinearGradient(0, 640, 0, 760)
  g.addColorStop(0, 'rgba(60,40,20,0)'); g.addColorStop(0.49, 'rgba(60,40,20,.16)'); g.addColorStop(0.51, 'rgba(255,250,230,.22)'); g.addColorStop(1, 'rgba(255,250,230,0)')
  x.fillStyle = g; x.fillRect(0, 640, W, 120)
}

export function bauZeitung({ szene, kamera, ton, motte }) {
  const c = document.createElement('canvas')
  c.width = 8; c.height = 8
  let t = new THREE.CanvasTexture(c)
  const g = new THREE.PlaneGeometry(1, HH / W, 24, 24)
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0, transparent: true, depthTest: false })
  const m = new THREE.Mesh(g, mat)
  m.renderOrder = 20
  m.visible = false
  szene.add(m)
  const flach = g.attributes.position.array.slice()
  const biegen = k => {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const X = flach[i * 3], Y = flach[i * 3 + 1]; p.setZ(i, k * (0.05 * Math.sin(X * 3 + 0.6) + 0.035 * Math.sin(Y * 4 + X * 2))) }
    p.needsUpdate = true
    g.computeVertexNormals()
  }
  biegen(1)

  let z = null, bild = null, modus = 'weg', seit = 0
  const p0 = new THREE.Vector3(), dreh = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1)

  function malen() {
    zeitungMalen(c, z, bild, motte)
    t.dispose()
    t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    mat.map = mat.emissiveMap = t
    mat.needsUpdate = true
  }

  // weg = 0 liegt voll da, 1 ist oben im eck verschwunden
  function hin(abstand, winkel, weg = 0) {
    const h = 2 * Math.tan(kamera.fov * Math.PI / 360) * abstand, b = h * kamera.aspect
    const s = Math.min(b * 0.94, h * 0.9 / (HH / W)) * mix(1, 0.05, weg)
    m.position.copy(kamera.localToWorld(p0.set(mix(0, -b / 2 + b * 27 / innerWidth, weg), mix(0, h / 2 - h * 27 / innerHeight, weg), -abstand)))
    m.quaternion.copy(kamera.quaternion).multiply(dreh.setFromAxisAngle(Z, winkel))
    m.scale.setScalar(s)
  }

  return {
    m,
    get offen() { return modus === 'fliegt' || modus === 'lesen' },
    get vom() { return z?.t },
    setz(neu, b) {
      const gleich = z && neu && z.t === neu.t && z.name === neu.name
      z = neu
      if (b) bild = b
      if (z && (!gleich || b)) malen()
      // für ł, š und co lädt die schrift erst nach
      if (z?.name && !gleich && /[^\x20-\xff]/.test(z.name)) Promise.all([document.fonts.load('40px Gothic', z.name), document.fonts.load('40px Text', z.name)]).then(malen)
    },
    extrablatt(zeit) {
      modus = 'fliegt'; seit = zeit
      ton.spiel('presse', { laut: 0.5 })
      ton.spiel('blatt', { laut: 0.8, in: 0.2 })
    },
    weglegen(zeit) { if (modus !== 'lesen') return; modus = 'ablegen'; seit = zeit; ton.spiel('blatt', { laut: 0.35, tempo: 1.5 }) },
    // gibt zurück wie fest sie aufschlägt
    tick(dt, zeit) {
      m.visible = modus !== 'weg'
      if (!m.visible) return 0
      const d = zeit - seit
      mat.emissiveIntensity = 0.42
      if (modus === 'fliegt') {
        const k = klemm(d / 1.25), e = 1 - (1 - k) ** 2.4
        const nah = 2 * Math.tan(kamera.fov * Math.PI / 360) * 26 * Math.min(kamera.aspect * 0.94, 0.9 / (HH / W))
        m.position.copy(kamera.localToWorld(p0.set(0, 0, -mix(240, 26, e))))
        m.quaternion.copy(kamera.quaternion).multiply(dreh.setFromAxisAngle(Z, (1 - e) * 27 - 0.035))
        m.scale.setScalar(nah)
        if (k < 1) return 0
        modus = 'lesen'
        ton.spiel('klatsch', { laut: 1 })
        return 1
      }
      if (modus === 'lesen') hin(26, -0.035)
      if (modus === 'ablegen') { const k = klemm(d / 0.42); hin(26, -0.035 - k * 0.7, k ** 1.8); if (k >= 1) modus = 'weg' }
      return 0
    }
  }
}
