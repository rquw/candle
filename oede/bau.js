// alles was in den banlands herumsteht. hier ist alles in metern
import * as THREE from '../lib/three.js'
import { klemm, mix, weich, scheinBild } from '../szene.js'

export const wuerfel = s => () => (s = (s * 16807) % 2147483647) / 2147483647
const V = (x, y, z) => new THREE.Vector3(x, y, z)
export const leinen = (b, h) => { const c = document.createElement('canvas'); c.width = Math.round(b); c.height = Math.round(h); return [c, c.getContext('2d')] }

// ---- stoffe ----

export async function ladeStoffe(lade, S) {
  const lader = new THREE.TextureLoader()
  const tx = async (n, farbe) => {
    const t = await lader.loadAsync(lade('oede/bild/' + n + '.webp'))
    if (farbe) t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 4
    return t
  }
  const eins = t => { t = t.clone(); t.repeat.set(1, 1); t.needsUpdate = true; return t }
  const [dc, dn, dr, bc, bn, ec, en, fc, fr] = await Promise.all([tx('diele_c', 1), tx('diele_n'), tx('diele_r'), tx('brett_c', 1), tx('brett_n'), tx('erde_c', 1), tx('erde_n'), tx('eisen_c', 1), tx('eisen_r')])
  const w = S.wand.material, h = S.tisch.material, n2 = x => new THREE.Vector2(x, x)
  const st = o => new THREE.MeshStandardMaterial({ dithering: true, roughness: 0.93, ...o })
  return {
    putz: Object.assign(st({ map: eins(w.map), normalMap: eins(w.normalMap), normalScale: n2(1.6), color: 0x57645a }), { kachel: 1.25 }),
    diele: Object.assign(st({ map: dc, normalMap: dn, roughnessMap: dr, normalScale: n2(1.2), color: 0xb09a86, roughness: 0.9 }), { kachel: 1.7 }),
    brett: Object.assign(st({ map: bc, normalMap: bn, normalScale: n2(1.4), color: 0x9c958c }), { kachel: 1.6 }),
    holz: Object.assign(st({ map: eins(h.map), normalMap: eins(h.normalMap), roughness: 0.72, color: 0xc9aa90 }), { kachel: 0.5 }),
    erde: Object.assign(st({ map: ec, normalMap: en, normalScale: n2(1.7), color: 0xa8978a }), { kachel: 2.6 }),
    eisen: Object.assign(st({ map: fc, roughnessMap: fr, metalness: 0.62, roughness: 0.85, color: 0xb8aca2 }), { kachel: 0.8 }),
    tuch: st({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, color: 0xe4dccd }),
    wachs: st({ color: 0xcfc3a6, roughness: 0.55 }),
    kohle: st({ color: 0x15100c, roughness: 1 }),
    nix: new THREE.MeshBasicMaterial({ color: 0 }),
    schatten: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  }
}

// ---- kästen: alles eckige kommt in einen topf, am schluss ein netz pro stoff ----

export class Haufen {
  constructor(stoffe) { this.stoffe = stoffe; this.l = new Map(); this.sperren = [] }

  // dreh = maserung andersrum, fest = da kommt man nicht durch, seiten = welche flächen es braucht
  kasten(stoff, x0, y0, z0, x1, y1, z1, { fest = false, dreh = false, seiten = 'lruohv' } = {}) {
    const t = this.l.get(stoff) || this.l.set(stoff, { p: [], n: [], u: [], i: [] }).get(stoff), k = 1 / (this.stoffe[stoff].kachel || 1)
    const F = {
      l: [[-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], p => [p[2], p[1]]],
      r: [[1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], p => [-p[2], p[1]]],
      u: [[0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], p => [p[0], p[2]]],
      o: [[0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], p => [p[0], -p[2]]],
      h: [[0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], p => [-p[0], p[1]]],
      v: [[0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], p => [p[0], p[1]]]
    }
    for (const s of seiten) {
      const [n, e, uv] = F[s], b = t.p.length / 3
      for (const p of e) { t.p.push(...p); t.n.push(...n); const [a, c] = uv(p); t.u.push(...(dreh ? [c * k, a * k] : [a * k, c * k])) }
      t.i.push(b, b + 1, b + 2, b, b + 2, b + 3)
    }
    if (fest) this.sperre(x0, z0, x1, z1)
    return this
  }

  sperre(x0, z0, x1, z1, niedrig = false) { this.sperren.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), niedrig }); return this.sperren.at(-1) }

  geometrie(stoff) {
    const t = this.l.get(stoff), g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(t.n, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(t.u, 2))
    g.setIndex(t.i)
    return g
  }

  bauen(wohin) {
    for (const [s] of this.l) {
      const m = new THREE.Mesh(this.geometrie(s), this.stoffe[s])
      m.castShadow = m.receiveShadow = true
      wohin.add(m)
    }
    return this
  }
}

export function sessel(stoffe) {
  const h = new Haufen(stoffe), b = 0.21
  h.kasten('holz', -b, 0.425, -b, b, 0.455, b)
  for (const x of [-b, b - 0.034]) { h.kasten('holz', x, 0, b - 0.034, x + 0.034, 0.425, b); h.kasten('holz', x, 0, -b, x + 0.034, 0.94, -b + 0.03) }
  for (const y of [0.6, 0.73, 0.86]) h.kasten('holz', -b + 0.03, y, -b + 0.004, b - 0.03, y + 0.07, -b + 0.022)
  h.kasten('holz', -b + 0.03, 0.2, b - 0.026, b - 0.03, 0.225, b - 0.008).kasten('holz', -b + 0.008, 0.16, -b, -b + 0.026, 0.185, b).kasten('holz', b - 0.026, 0.16, -b, b - 0.008, 0.185, b)
  return h.geometrie('holz')      // lehne bei -z, man sitzt richtung +z
}

// ---- figuren unterm leintuch, einmal am rechner drüberfallen lassen und abgespeichert ----

export async function ladeTuch(lade, n) {
  const d = new Int16Array(await (await fetch(lade('oede/' + n + '.bin'))).arrayBuffer()), N = Math.round(Math.sqrt(d.length / 3))
  const g = new THREE.BufferGeometry(), p = new Float32Array(d.length), f = new Float32Array(d.length), idx = [], w = wuerfel(1519)
  for (let i = 0; i < d.length; i++) p[i] = d[i] / 8192
  const flecken = Array.from({ length: 7 }, () => [w() * N, w() * N, 2 + w() * N * 0.13, 0.25 + w() * 0.4])
  for (let i = 0; i < N * N; i++) {
    let h = 0.42 + 0.58 * weich(0, 0.55, p[i * 3 + 1])           // unten dreckig
    for (const [a, b, r, s] of flecken) h *= 1 - s * Math.exp(-(((i % N - a) ** 2 + (Math.floor(i / N) - b) ** 2) / r / r))
    f.set([h, h * (0.94 + 0.06 * h), h * (0.84 + 0.14 * h)], i * 3)
  }
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; idx.push(a, a + N, a + 1, a + 1, a + N, a + N + 1) }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3))
  g.setAttribute('color', new THREE.BufferAttribute(f, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

// ---- die eiserne zeigehand von der wand, nur in echt. finger nach +z, drehpunkt ist die manschette ----

export async function ladeHand(lade, n) {
  const d = await (await fetch(lade('oede/' + n + '.bin'))).arrayBuffer(), [ecken, zahl] = new Uint32Array(d, 0, 2)
  const g = new THREE.BufferGeometry(), p = Float32Array.from(new Int16Array(d, 8, ecken * 3), x => x / 16384), u = new Float32Array(ecken * 2)
  for (let k = 0; k < ecken; k++) { const [a, b, c] = p.subarray(k * 3); u[k * 2] = (c + a) * 0.9; u[k * 2 + 1] = (b + a * 0.7) * 0.9 }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2))
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(d, Math.ceil((8 + ecken * 6) / 4) * 4, zahl), 1))
  g.computeVertexNormals()
  return g
}

// ---- tote kerzenstummel ----

export function stummel(r, h, saat = 3) {
  const w = wuerfel(saat), RU = 22, SE = 9, p = [], idx = []
  const rinnen = Array.from({ length: 5 }, () => [w() * 6.283, 0.2 + w() * 0.25, (0.3 + w() * 0.7) * h, 0.14 + w() * 0.18])
  const punkt = (a, v) => {
    const y = h * v * (1 - 0.05 * Math.sin(a * 2 + saat) * v)
    let rr = r * (1 + 0.05 * Math.sin(a * 3 + v * 4 + saat)) + r * 0.7 * Math.exp(-y / (h * 0.09))
    for (const [b, br, l, d] of rinnen) { const q = Math.atan2(Math.sin(a - b), Math.cos(a - b)); if (h - y < l) rr += r * d * Math.exp(-((q / br) ** 2)) }
    p.push(Math.cos(a) * rr, y, Math.sin(a) * rr)
  }
  for (let j = 0; j <= SE; j++) for (let i = 0; i <= RU; i++) punkt(i / RU * 6.283185, j / SE)
  for (let i = 0; i <= RU; i++) { const a = i / RU * 6.283185; p.push(Math.cos(a) * r * 0.5, h * 0.93, Math.sin(a) * r * 0.5) }
  for (let i = 0; i <= RU; i++) p.push(0, h * 0.9, 0)
  for (let j = 0; j < SE + 2; j++) for (let i = 0; i < RU; i++) { const a = j * (RU + 1) + i, b = a + RU + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// ---- schrift die jemand hingemalt hat ----

export function bauTafeln(poren) {
  // b, h in metern. zeilen = [[text, größe, x?]] oder eine funktion die selber malt
  return function tafel(b, h, was, { alt = 0.55, px = 230, farbe = 0xf3e3c1, leucht = 0.012 } = {}) {
    px = Math.min(px, 2048 / b, 2048 / h)
    const [c, x] = leinen(b * px, h * px), t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshStandardMaterial({
      map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      roughness: 0.95, color: farbe, emissive: 0x9db4e6, emissiveMap: t, emissiveIntensity: leucht
    }))
    m.renderOrder = 1
    m.receiveShadow = true
    let vor
    m.mal = was => {
      const k = typeof was === 'function' ? null : JSON.stringify(was)
      if (k && k === vor) return
      vor = k
      x.setTransform(1, 0, 0, 1, 0, 0)
      x.clearRect(0, 0, c.width, c.height)
      x.setTransform(px, 0, 0, px, 0, 0)
      x.fillStyle = x.strokeStyle = '#fff'
      if (typeof was === 'function') was(x, b, h)
      else {
        // zu viele zeilen? dann alle kleiner
        const roh = was.reduce((s, [, g]) => s + g * 1.12, 0), k = Math.min(1, h * 0.98 / (roh || 1))
        let y = (h - roh * k) / 2
        x.textAlign = 'center'
        for (const [text, g0] of was) {
          const g = g0 * k
          x.font = `${g * 100}px Franklin`
          const w = x.measureText(text).width / 100, q = Math.min(1, b * 0.96 / w)
          y += g * 1.12
          x.save(); x.translate(b / 2, y - g * 0.26); x.scale(q / 100, q / 100); x.fillText(text, 0, 0); x.restore()
        }
      }
      if (alt) {
        x.globalCompositeOperation = 'destination-out'
        x.globalAlpha = alt
        const f = 1.25 * px / poren.width
        x.setTransform(f, 0, 0, f, 0, 0)
        x.fillStyle = x.createPattern(poren, 'repeat')
        x.fillRect(0, 0, c.width / f, c.height / f)
        x.globalCompositeOperation = 'source-over'
        x.globalAlpha = 1
      }
      t.needsUpdate = true
    }
    m.weg = () => { t.dispose(); m.material.dispose(); m.geometry.dispose() }
    m.mal(was)
    return m
  }
}

// ---- der briefkasten. gelb wie bei uns, und die einzige lampe weit und breit ----

export function briefkasten(stoffe, tafel) {
  const g = new THREE.Group(), w = wuerfel(61), weg = []
  const da = (geo, stoff, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, zu = g) => { const m = new THREE.Mesh(geo, stoff); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; zu.add(m); return m }
  const neu = o => { const m = new THREE.MeshStandardMaterial({ dithering: true, ...o }); weg.push(m); return m }
  const lack = neu({ map: stoffe.eisen.map, color: new THREE.Color(2.1, 1.28, 0.1), roughness: 0.5, metalness: 0.05 }), rot = neu({ color: 0xb01f12, roughness: 0.5 }), schwarz = neu({ color: 0x0b0908, roughness: 0.9 })

  const b = 0.19, tief = 0.24, form = new THREE.Shape()
  form.moveTo(-b, 0); form.lineTo(b, 0); form.lineTo(b, 0.34); form.absarc(0, 0.34, b, 0, Math.PI, false); form.lineTo(-b, 0)
  da(new THREE.ExtrudeGeometry(form, { depth: tief, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 22 }), lack, 0, 1.02, -tief / 2)
  da(new THREE.CylinderGeometry(0.034, 0.04, 1.02, 14), stoffe.eisen, 0, 0.51, 0)
  da(new THREE.CylinderGeometry(0.15, 0.17, 0.03, 22), stoffe.eisen, 0, 0.015, 0)
  // schlitz mit dacherl
  da(new THREE.BoxGeometry(0.25, 0.03, 0.012), schwarz, 0, 1.375, 0.133)
  da(new THREE.BoxGeometry(0.29, 0.01, 0.066), lack, 0, 1.41, 0.155, 0.42)
  da(new THREE.CylinderGeometry(0.011, 0.011, 0.02, 12), stoffe.eisen, 0.13, 1.1, 0.136, Math.PI / 2)

  // kuvert drauf und kuverts die nimmer reinpassen
  const kuvert = (x, bb, hh, d) => { x.lineWidth = d; x.lineJoin = 'round'; x.strokeRect(d, d, bb - 2 * d, hh - 2 * d); x.beginPath(); x.moveTo(d, d); x.lineTo(bb / 2, hh * 0.6); x.lineTo(bb - d, d); x.stroke() }
  const bild = tafel(0.22, 0.15, (x, bb, hh) => kuvert(x, bb, hh, 0.014), { alt: 0.3, px: 900, farbe: 0x1a1007, leucht: 0 })
  bild.position.set(0, 1.19, 0.1335)
  g.add(bild)
  const [c, x] = leinen(256, 148)
  x.fillStyle = '#d9cfb4'; x.fillRect(0, 0, 256, 148)
  x.strokeStyle = '#8f8468'
  kuvert(x, 256, 148, 3)
  const papier = new THREE.CanvasTexture(c)
  papier.colorSpace = THREE.SRGBColorSpace
  const brief = neu({ map: papier, roughness: 0.95, side: THREE.DoubleSide }), blatt = new THREE.PlaneGeometry(0.2, 0.116)
  da(blatt, brief, 0.03, 1.385, 0.19, -1.05, 0.05, 0.1)
  da(blatt, brief, -0.04, 1.395, 0.18, -0.9, -0.1, -0.13)
  for (let i = 0; i < 9; i++) { const a = w() * 6.28, r = 0.22 + w() * 0.42; da(blatt, brief, Math.cos(a) * r, 0.006 + i * 0.0015, Math.sin(a) * r, -Math.PI / 2 + (w() - 0.5) * 0.05, 0, w() * 6.28) }

  // das fahndl geht rauf wenn er geantwortet hat
  const fahne = new THREE.Group()
  fahne.position.set(b + 0.022, 1.2, -0.03)
  fahne.rotation.x = -Math.PI / 2
  da(new THREE.BoxGeometry(0.01, 0.2, 0.012), rot, 0, 0.09, 0, 0, 0, 0, fahne); da(new THREE.BoxGeometry(0.01, 0.07, 0.1), rot, 0, 0.165, 0.045, 0, 0, 0, fahne)
  g.add(fahne)

  // nackte glühbirne an einem langen kabel
  const draht = new THREE.MeshBasicMaterial({ fog: false }), licht = schein(0xffb964, 1.5, 0)
  weg.push(draht)
  da(new THREE.CylinderGeometry(0.004, 0.004, 2.8, 5), schwarz, 0, 3.62, 0.3)
  da(new THREE.CylinderGeometry(0.018, 0.02, 0.06, 12), schwarz, 0, 2.21, 0.3)
  const birne = da(new THREE.SphereGeometry(0.036, 16, 12).scale(1, 1.2, 1), draht, 0, 2.15, 0.3)
  birne.castShadow = false
  licht.position.copy(birne.position)
  g.add(licht)

  let k = 0
  return {
    g,
    tick(dt, hell, oben) {
      k += (hell - k) * (1 - Math.exp(-dt * 38))
      draht.color.setRGB(0.06 + 5 * k, 0.05 + 3.1 * k, 0.04 + 1.3 * k)
      licht.material.opacity = 0.55 * k
      fahne.rotation.x += ((oben ? 0 : -Math.PI / 2) - fahne.rotation.x) * (1 - Math.exp(-dt * 5))
      return k
    },
    weg() { weg.forEach(m => m.dispose()); papier.dispose() }
  }
}

// ---- mondlicht durch ein fenster. wer = da steht einer davor ----

export function mondfleck(wer) {
  const [c, x] = leinen(256, 330)
  x.fillStyle = '#000'
  x.fillRect(0, 0, 256, 330)
  x.filter = 'blur(6px)'
  x.setTransform(1, 0.1, -0.14, 1, 44, 8)
  x.fillStyle = '#fff'
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) x.fillRect(16 + i * 80, 14 + j * 86, 70, 76)
  if (wer) {
    x.filter = 'blur(5px)'
    x.fillStyle = '#000'
    x.beginPath(); x.ellipse(98, 96, 17, 22, 0, 0, 7); x.fill()
    x.beginPath(); x.moveTo(90, 112); x.bezierCurveTo(60, 128, 56, 160, 54, 300); x.lineTo(142, 300); x.bezierCurveTo(140, 160, 136, 128, 106, 112); x.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// grobes leinen, für das tuch wenn man selber drunter ist
export function gewebe() {
  const [c, x] = leinen(256, 256), d = x.createImageData(256, 256), w = wuerfel(88), F = 64
  const reihe = () => { let v = 0; const l = []; for (let i = 0; i < F; i++) { v = v * 0.55 + (w() - 0.5) * 0.45; l.push(0.78 + v) } return l }
  const a = reihe(), b = reihe()
  for (let i = 0; i < 65536; i++) {
    const px = i % 256, py = i >> 8, u = px >> 2, v = py >> 2, oben = (u + v) % 2, q = oben ? py % 4 : px % 4
    const h = (oben ? a[v] : b[u]) * (q === 0 ? 0.62 : q === 3 ? 0.78 : 1) * (0.93 + w() * 0.14)
    d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255 * Math.min(1, h)
    d.data[i * 4 + 3] = 255
  }
  x.putImageData(d, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}

export function schein(farbe, gross, hell = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: scheinBild(), color: farbe, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: hell, fog: false }))
  s.scale.setScalar(gross)
  return s
}

export { THREE, V, klemm, mix, weich }
