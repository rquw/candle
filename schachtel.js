import * as THREE from './lib/three.js'
import { klemm, mix, weich } from './szene.js'

export const B = 5.4, H = 1.5, T = 3.6      // schachtel in cm
export const LANG = 4.6                     // streichholz

const leinen = (b, h) => { const c = document.createElement('canvas'); c.width = b; c.height = h; return [c, c.getContext('2d')] }
const zufall = s => () => (s = (s * 16807) % 2147483647) / 2147483647

// ---- etikett ----

export function motte(x) {
  const fluegel = () => {
    x.beginPath()                                   // vorne
    x.moveTo(10, -34); x.bezierCurveTo(60, -96, 150, -140, 218, -138)
    x.bezierCurveTo(226, -104, 206, -62, 196, -26); x.bezierCurveTo(190, 2, 178, 14, 160, 16)
    x.bezierCurveTo(110, 20, 60, 14, 12, 6); x.closePath(); x.fill()
    x.beginPath()                                   // hinten
    x.moveTo(12, 2); x.bezierCurveTo(70, 22, 128, 22, 164, 30)
    x.bezierCurveTo(180, 62, 156, 112, 112, 124); x.bezierCurveTo(70, 132, 30, 92, 12, 44); x.closePath(); x.fill()
  }
  const muster = () => {
    x.lineWidth = 7
    x.beginPath(); x.moveTo(196, -118); x.bezierCurveTo(178, -78, 172, -40, 160, 0); x.stroke()
    x.lineWidth = 4
    x.beginPath(); x.moveTo(180, -114); x.bezierCurveTo(164, -76, 158, -40, 146, 2); x.stroke()
    x.beginPath(); x.moveTo(70, -72); x.bezierCurveTo(66, -44, 60, -20, 50, 4); x.stroke()
    x.beginPath(); x.moveTo(148, 40); x.bezierCurveTo(146, 74, 128, 100, 96, 110); x.stroke()
    for (const [a, b, r] of [[112, -52, 24], [88, 66, 17]]) {
      x.beginPath(); x.arc(a, b, r, 0, 7); x.fill()
      x.save(); x.fillStyle = '#a3261a'; x.beginPath(); x.arc(a, b, r * 0.62, 0, 7); x.fill()
      x.fillStyle = '#17100c'; x.beginPath(); x.arc(a, b, r * 0.28, 0, 7); x.fill(); x.restore()
    }
  }
  const DUNKEL = '#17100c', HELL = '#ecdcb4'
  for (const s of [1, -1]) {
    x.save(); x.scale(s, 1)
    x.fillStyle = DUNKEL; fluegel()
    x.fillStyle = x.strokeStyle = HELL; muster()
    x.strokeStyle = DUNKEL; x.lineWidth = 4
    x.beginPath(); x.moveTo(5, -58); x.bezierCurveTo(14, -96, 40, -118, 62, -124); x.stroke()
    x.lineWidth = 2.5
    for (let i = 1; i < 8; i++) { const t = i / 8, a = 5 + 57 * t ** 1.2, b = -58 - 66 * t ** 0.75; x.beginPath(); x.moveTo(a - 7, b - 10); x.lineTo(a, b); x.lineTo(a + 11, b + 3); x.stroke() }
    x.restore()
  }
  x.fillStyle = DUNKEL
  x.beginPath(); x.ellipse(0, -28, 21, 40, 0, 0, 7); x.fill()
  x.beginPath(); x.moveTo(-17, 0); x.bezierCurveTo(-20, 60, -8, 104, 0, 122); x.bezierCurveTo(8, 104, 20, 60, 17, 0); x.fill()
  x.strokeStyle = HELL; x.lineWidth = 4
  for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(-15 + i * 2, 18 + i * 18); x.quadraticCurveTo(0, 26 + i * 18, 15 - i * 2, 18 + i * 18); x.stroke() }
}

export function etikettMalen(c, eins) {
  const x = c.getContext('2d'), w = 1080, h = 720
  const ROT = '#a3261a', HELL = '#ecdcb4', DUNKEL = '#17100c'
  x.setTransform(1, 0, 0, 1, 0, 0)
  x.fillStyle = HELL; x.fillRect(0, 0, w, h)
  x.fillStyle = ROT; x.fillRect(24, 24, w - 48, h - 48)
  x.strokeStyle = HELL; x.lineWidth = 5; x.strokeRect(42, 42, w - 84, h - 84)

  // sonne hinter der motte
  x.save()
  x.translate(w / 2, 372)
  x.beginPath(); x.ellipse(0, 0, 292, 172, 0, 0, 7); x.fillStyle = HELL; x.fill(); x.clip()
  x.fillStyle = '#d9a441'
  for (let i = 0; i < 36; i++) { x.save(); x.rotate(i / 36 * Math.PI * 2); x.beginPath(); x.moveTo(0, 0); x.lineTo(320, -14); x.lineTo(320, 14); x.fill(); x.restore() }
  x.fillStyle = HELL; x.beginPath(); x.ellipse(0, 0, 120, 96, 0, 0, 7); x.fill()
  x.restore()
  x.save(); x.translate(w / 2, 378); x.scale(1.12, 1.12); motte(x); x.restore()
  x.strokeStyle = DUNKEL; x.lineWidth = 7; x.beginPath(); x.ellipse(w / 2, 372, 292, 172, 0, 0, 7); x.stroke()

  x.fillStyle = HELL
  x.textAlign = 'center'
  const breit = (t, y, g, max) => { x.font = `${g}px Gothic`; const k = Math.min(1.5, max / x.measureText(t).width); x.save(); x.translate(w / 2, y); x.scale(k, 1); x.fillText(t, 0, 0); x.restore() }
  breit('EXTRA SAFE', 176, 142, 860)
  breit('MATCHES', 664, 124, 640)
  x.font = '66px Gothic'
  x.fillText('ONLY', 144, 330); x.fillText('1 IN', 144, 396)
  const zahl = eins.toLocaleString('en-US')
  x.font = `${Math.min(92, 330 / zahl.length)}px Gothic`; x.fillText(zahl, 144, 478)
  x.font = '66px Gothic'
  x.fillText('EVER', 936, 330); x.fillText('LIGHTS', 936, 396)
  x.font = '92px Gothic'; x.fillText('UP', 936, 478)

  // schlecht gedruckt und lang in der hosentasche gewesen
  const z = zufall(11)
  for (let i = 0; i < 2600; i++) { x.fillStyle = z() < 0.5 ? 'rgba(236,220,180,.2)' : 'rgba(20,10,5,.13)'; x.fillRect(z() * w, z() * h, 1 + z() * 4, 1 + z() * 3) }
  x.fillStyle = 'rgba(230,214,178,.75)'
  for (let i = 0; i < 240; i++) { const rand = i % 4, l = z(), r = z() ** 3 * 16; x.beginPath(); x.arc(rand < 2 ? l * w : (rand - 2) * w, rand < 2 ? rand * h : l * h, r, 0, 7); x.fill() }
}

function reibflaeche() {
  const [c, x] = leinen(1080, 300)
  x.fillStyle = '#dccba2'; x.fillRect(0, 0, 1080, 300)
  x.fillStyle = '#8d6353'; x.fillRect(0, 26, 1080, 248)
  for (let j = 0; j < 21; j++) for (let i = 0; i < 92; i++) {
    x.fillStyle = (i * 7 + j * 13) % 5 ? '#59382d' : '#ab7d6c'
    x.beginPath(); x.arc(i * 12 + (j % 2) * 6, 34 + j * 11.6, 3.6, 0, 7); x.fill()
  }
  return [c, x]
}

export function bauSchachtel(szene) {
  const g = new THREE.Group()
  szene.add(g)
  const tx = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
  const [ec] = leinen(1080, 720), et = tx(ec)
  const [rc, rx] = reibflaeche(), rt = tx(rc)
  const pappe = new THREE.MeshStandardMaterial({ color: 0xcdb98f, roughness: 0.95 })
  const mat = m => new THREE.MeshStandardMaterial({ map: m, roughness: 0.82 })
  const D = 0.06
  const platte = (b, h, t, y, z, aussen, seite) => {
    const m = Array(6).fill(pappe)
    m[seite] = aussen
    const p = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), m)
    p.position.set(0, y, z)
    p.castShadow = p.receiveShadow = true
    g.add(p)
    return p
  }
  platte(B, D, T, H / 2 - D / 2, 0, mat(et), 2)
  platte(B, D, T, -H / 2 + D / 2, 0, pappe, 3)
  platte(B, H, D, 0, T / 2 - D / 2, mat(rt), 4)
  platte(B, H, D, 0, -T / 2 + D / 2, mat(rt), 5)

  // lade
  const lade = new THREE.Group()
  const blau = new THREE.MeshStandardMaterial({ color: 0x5b7391, roughness: 0.95 })
  for (const [b, h, t, x, y, z] of [[B - 0.1, D, T - 0.2, 0, -H / 2 + 0.1, 0], [D, H - 0.2, T - 0.2, B / 2 - 0.08, 0, 0], [D, H - 0.2, T - 0.2, -B / 2 + 0.08, 0, 0], [B - 0.1, H - 0.2, D, 0, 0, T / 2 - 0.13], [B - 0.1, H - 0.2, D, 0, 0, -T / 2 + 0.13]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), blau)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    lade.add(m)
  }
  const stiel = new THREE.InstancedMesh(new THREE.BoxGeometry(LANG, 0.19, 0.19), new THREE.MeshStandardMaterial({ color: 0xd9b77c, roughness: 0.8 }), 40)
  const kopf = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshStandardMaterial({ color: 0x7c1f14, roughness: 0.9 }), 40)
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), z = zufall(5)
  for (let i = 0; i < 40; i++) {
    const reihe = Math.floor(i / 13), px = z() * 0.16 - 0.18, py = -0.52 + reihe * 0.22 + z() * 0.03, pz = -1.38 + (i % 13) * 0.225 + z() * 0.04
    Q.setFromEuler(new THREE.Euler(z() * 0.3, (z() - 0.5) * 0.05, 0))
    stiel.setMatrixAt(i, M.compose(new THREE.Vector3(px, py, pz), Q, new THREE.Vector3(1, 1, 1)))
    kopf.setMatrixAt(i, M.compose(new THREE.Vector3(px + LANG / 2, py, pz), Q, new THREE.Vector3(1.5, 1, 1)))
  }
  lade.add(stiel, kopf)
  g.add(lade)

  let eins = 0
  return {
    g, lade,
    offen(x) { lade.position.x = x },
    menge(n) { stiel.count = kopf.count = Math.min(40, Math.max(0, n * 2 - 2)); stiel.visible = kopf.visible = n > 1 },
    chance(n) {
      const r = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1)
      n = Math.round(n / r) * r
      if (n === eins) return
      eins = n
      etikettMalen(ec, n)
      et.needsUpdate = true
    },
    kratzer(x1, x2, p) {
      const X = x => (x / B + 0.5) * 1080
      for (let i = 0; i < 7; i++) {
        const y = 150 + (Math.random() - 0.5) * 34
        rx.strokeStyle = `rgba(${150 + Math.random() * 50},${105 + Math.random() * 30},${85},${0.1 + 0.25 * p * Math.random()})`
        rx.lineWidth = 1 + Math.random() * 3
        rx.beginPath(); rx.moveTo(X(x1), y); rx.lineTo(X(x2), y + (Math.random() - 0.5) * 10); rx.stroke()
      }
      rt.needsUpdate = true
    }
  }
}

// ---- hölzl ----

export function bauHolz(szene) {
  const g = new THREE.Group()
  szene.add(g)
  const u = { kohle: { value: -1 }, glut: { value: 0 }, ab: { value: -1 }, bis: { value: 99 }, biege: { value: 0 } }
  const einbau = (m, extra = '') => {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vL; uniform float kohle, biege;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vL = ${extra ? '0.' : 'position.z'};
          float k = max(0., kohle - vL);
          transformed.y += k * k * .035;
          transformed.xy *= 1. - .35 * smoothstep(0., .8, kohle - vL);
          transformed.x += biege * vL * (4.6 - vL) * .05;`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL; uniform float kohle, glut, ab, bis;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vL < ab || vL > bis) discard;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(1., .035, smoothstep(-.12, .3, kohle - vL));')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1., .2, .02) * glut * exp(-pow((kohle - vL) * 2.4, 2.)) * 2.5;')
    }
    return m
  }
  const sg = new THREE.BoxGeometry(0.2, 0.2, LANG, 1, 1, 40)
  sg.translate(0, 0, LANG / 2)
  const stiel = new THREE.Mesh(sg, einbau(new THREE.MeshStandardMaterial({ color: 0xe0bd80, roughness: 0.75 })))
  stiel.castShadow = true
  g.add(stiel)

  const kg = new THREE.SphereGeometry(0.19, 20, 16)
  {
    const p = kg.attributes.position, z = zufall(3)
    for (let i = 0; i < p.count; i++) { const f = 0.94 + z() * 0.11; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * 1.55 * f + 0.14) }
    kg.computeVertexNormals()
  }
  const km = einbau(new THREE.MeshStandardMaterial({ color: 0x8a2315, roughness: 0.85 }), 'kopf')
  const kopf = new THREE.Mesh(kg, km)
  kopf.castShadow = true
  g.add(kopf)

  const Z = new THREE.Vector3(0, 0, 1), neu = new THREE.Color(0x8a2315), alt = new THREE.Color(0x4a3a34)
  return {
    g, u, kopf, stiel,
    richt(kopfPos, dir) { g.position.copy(kopfPos); g.quaternion.setFromUnitVectors(Z, dir) },
    abnutzung(a) { kopf.scale.setScalar(1 - 0.3 * a); km.color.copy(neu).lerp(alt, a) },
    frisch() { u.kohle.value = -1; u.glut.value = 0; u.ab.value = -1; u.bis.value = 99; u.biege.value = 0; kopf.visible = true; this.abnutzung(0) }
  }
}
