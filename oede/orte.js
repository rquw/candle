// die vier orte: der saal, der gang, das labyrinth und das feld bis zur rückwand
import { THREE, klemm, mix, weich, Haufen, wuerfel, mondfleck, schein, briefkasten } from './bau.js'
import { zeitungMalen, dauerWort } from '../zeitung.js'
import { motte } from '../schachtel.js'
import { HAND } from '../schild.js'
import { bauFlamme, bauKerze } from '../szene.js'
import { T as TX, zeilen } from './texte.js'

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), SK = new THREE.Vector3()
function stellen(im, i, x, y, z, w = 0, nick = 0, s = 1) {
  im.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(nick, w, 0, 'YXZ')), SK.setScalar(s)))
  im.instanceMatrix.needsUpdate = true
}
const viele = (geo, stoff, n, G) => { const m = new THREE.InstancedMesh(geo, stoff, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); return m }
// lauter leute unterm tuch. wer nah ist kriegt das feine
function menge(W, art, n, G) {
  const g = viele(W.form[art], W.stoffe.tuch, n, G), f = viele(W.form[art + 'F'], W.stoffe.tuch, 6, G)
  g.count = f.count = 0
  return l => {
    let a = 0, b = 0
    for (const [d, s] of l.map(s => [W.abstand(s.x, s.z), s]).sort((p, q) => p[0] - q[0])) if (d < 3.2 && b < 6) stellen(f, b++, s.x, 0, s.z, s.w); else if (a < n) stellen(g, a++, s.x, 0, s.z, s.w)
    g.count = a; f.count = b
  }
}
const netz = (geo, stoff, G, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, stoff); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; G.add(m); return m }
const nullen = n => n.toLocaleString('en-US')
const dreh = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))

function mond(G, wer, b, h, x, y, z, rot = [0, 0, 0], k = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: mondfleck(wer), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: new THREE.Color(0.016 * k, 0.029 * k, 0.062 * k) }))
  m.position.set(x, y, z)
  m.rotation.set(...rot)
  m.weg = () => { m.material.map.dispose(); m.material.dispose(); m.geometry.dispose() }
  G.add(m)
  return m
}

// tür mit angel bei x,z. w = wohin sie zugeht
function tuer(W, G, sperren, { x, z, w = 0, breit = 0.92, hoch = 2.12, auf = 1.9 }) {
  const g = new THREE.Group(), h = new Haufen(W.stoffe), t = 0.022
  h.kasten('holz', 0, 0, -t, breit, hoch, t)
  for (const [a, b] of [[0.1, 0.92], [1.06, hoch - 0.14]]) for (const s of [-1, 1]) h.kasten('holz', 0.13, a, s > 0 ? t : -t - 0.012, breit - 0.13, b, s > 0 ? t + 0.012 : -t)
  h.bauen(g)
  for (const s of [-1, 1]) netz(new THREE.SphereGeometry(0.032, 14, 10), W.stoffe.eisen, g, breit - 0.075, 0.99, s * 0.062)
  g.position.set(x, 0.005, z)
  g.rotation.y = w
  G.add(g)
  const ex = x + Math.cos(w) * breit, ez = z - Math.sin(w) * breit
  const sperre = { x0: Math.min(x, ex) - 0.03, z0: Math.min(z, ez) - 0.03, x1: Math.max(x, ex) + 0.03, z1: Math.max(z, ez) + 0.03 }
  sperren.push(sperre)
  return {
    g, sperre, offen: 0, ziel: 0, tempo: 0.55,
    auf(tempo = 0.55, laut = 0.9) { if (this.ziel) return; this.ziel = 1; this.tempo = tempo; W.klang.spiel('tuer', { ort: [(x + ex) / 2, 1.2, (z + ez) / 2], laut, tempo: 0.9 + Math.random() * 0.15, hallig: 0.7 }) },
    zu(laut = 1) { this.ziel = 0; this.tempo = 9; W.klang.spiel('knall', { ort: [(x + ex) / 2, 1.2, (z + ez) / 2], laut, hallig: 0.8, ref: 2 }) },
    tick(dt) {
      this.offen = klemm(this.offen + klemm(this.ziel - this.offen, -dt * this.tempo, dt * this.tempo))
      g.rotation.y = w + weich(0, 1, this.offen) * auf
      sperre.offen = this.offen > 0.35
    }
  }
}

export const ORTE = {

  // ---------------------------------------------------------------- 1. dein zimmer war nie ein zimmer

  saal(W) {
    const { stoffe, form, tafel, sp, K, klang, bann, lampen } = W
    const G = new THREE.Group(), h = new Haufen(stoffe), B = 5.2, L = 20.4, H = 5
    h.kasten('diele', -B, -0.05, 0, B, 0, L + 1.2, { seiten: 'o', dreh: true })
    h.kasten('putz', -B, 0, -0.1, B, H, 0, { seiten: 'v', fest: true })
    h.kasten('putz', -B - 0.1, 0, 0, -B, H, L, { seiten: 'r', fest: true }).kasten('putz', B, 0, 0, B + 0.1, H, L, { seiten: 'l', fest: true })
    h.kasten('putz', -B, 0, L, -0.7, H, L + 0.1, { seiten: 'hr', fest: true }).kasten('putz', 0.7, 0, L, B, H, L + 0.1, { seiten: 'hl', fest: true }).kasten('putz', -0.7, 2.2, L, 0.7, H, L + 0.1, { seiten: 'hu' })
    h.kasten('brett', -B, H, 0, B, H + 0.1, L, { seiten: 'u' })
    h.kasten('holz', -0.79, 0, L - 0.03, -0.7, 2.29, L + 0.13).kasten('holz', 0.7, 0, L - 0.03, 0.79, 2.29, L + 0.13).kasten('holz', -0.7, 2.2, L - 0.03, 0.7, 2.29, L + 0.13)
    h.kasten('nix', -1.6, -0.1, L + 1.1, 1.6, 3, L + 1.2, { seiten: 'h' }).kasten('putz', -0.8, 0, L + 0.1, -0.7, 2.2, L + 1.1, { seiten: 'r', fest: true }).kasten('putz', 0.7, 0, L + 0.1, 0.8, 2.2, L + 1.1, { seiten: 'l', fest: true })
    // der tisch
    h.kasten('holz', -0.75, 0.7, 0.02, 0.75, 0.74, 1.1).sperre(-0.75, 0.02, 0.75, 1.1, true)
    for (const x of [-0.7, 0.64]) for (const z of [0.07, 0.98]) h.kasten('holz', x, 0, z, x + 0.06, 0.7, z + 0.06)
    for (const y of [0.02]) for (const x of [-B, B - 0.02]) h.kasten('holz', x, y, 0, x + 0.02, 0.16, L)

    const satz = tafel(1.9, 0.3, zeilen(bann.mal > 1 ? TX.bann2 : TX.bann1, [0.15]), { leucht: 0.03 }), null0 = tafel(1.2, 0.5, [['0:00', 0.4]], { leucht: 0.03 })
    satz.position.set(0, 1.92, 0.004); null0.position.set(0, 1.52, 0.004)
    const leute = tafel(2.9, 0.9, [], { leucht: 0.02 })
    leute.position.set(-2.65, 1.75, L - 0.004); leute.rotation.y = Math.PI
    satz.scale.setScalar(W.eng); null0.scale.setScalar(W.eng); null0.position.y = 1.92 - 0.4 * W.eng
    G.add(satz, null0, leute)
    mond(G, false, 1.5, 1.95, -2.3, 2.1, 0.012)
    Object.assign(lampen[0], { intensity: 3.6, distance: 9, decay: 1.2 })
    lampen[0].color.set(0x6f97e0); lampen[0].position.set(-2.6, 3, 2.4)

    // hinter dir waren immer sessel
    const sitze = [], w = wuerfel(77)
    for (let r = 0; r < 9; r++) for (const s of [-1, 1]) {
      const z = 4.5 + r * 1.42
      for (let i = 0; i < 5; i++) sitze.push({ x: s * (1.04 + i * 0.71), z, w: Math.PI + (w() - 0.5) * 0.08 })
      h.sperre(s * 0.79, z - 0.25, s * 4.15, z + 0.27, true)
    }
    const deiner = { x: 0.62, z: 1.95, w: Math.PI - 0.7, besetzt: false, deiner: true }
    sitze.push(deiner)
    h.sperre(0.42, 1.75, 0.82, 2.15, true)
    // wer sich entschuldigen will. hängt genau dort wo man als erstes hinschaut
    const KX = 1.75, KZ = 3.6, KW = Math.atan2(-1.55, -2), kasten = briefkasten(stoffe, tafel)
    kasten.g.position.set(KX, 0, KZ)
    kasten.g.rotation.y = KW
    h.sperre(KX - 0.2, KZ - 0.2, KX + 0.2, KZ + 0.2, true)
    // an der wand dahinter, lesen kann man es nur solang die birne brennt
    const sorry = tafel(3, 0.8, zeilen(TX.kasten, [0.6]), { leucht: 0 })
    sorry.rotation.y = -Math.PI / 2
    sorry.position.set(B - 0.004, 2.05, 3.5)
    G.add(kasten.g, sorry)
    Object.assign(lampen[1], { distance: 9, decay: 1.3 })
    lampen[1].color.set(0xffb768)
    lampen[1].position.set(KX + Math.sin(KW) * 0.34, 2.05, KZ + Math.cos(KW) * 0.34)
    h.bauen(G)

    // beim zweiten mal geht es da hinten nimmer weiter
    const ewig = bann.bis < 0, latte = stoffe.brett.clone()
    if (ewig) {
      latte.color.multiplyScalar(2.1)
      h.sperre(-1, L - 0.2, 1, L)
      ;[[0.52, 0.13, 1.8], [1.02, -0.1, 1.95], [1.42, 0.05, 1.7], [1.86, -0.17, 1.86]].forEach(([y, w, l], i) => {
        const g = new THREE.Group()
        netz(new THREE.BoxGeometry(l, 0.17, 0.03), latte, g)
        for (const s of [-1, 1]) for (const o of [-0.04, 0.045]) netz(new THREE.SphereGeometry(0.011, 8, 6), stoffe.eisen, g, s * (l / 2 - 0.09 - o * 0.4), o, -0.016)
        g.position.set(w * 0.4, y, L - 0.045 - i % 2 * 0.03); g.rotation.z = w
        G.add(g)
      })
      const zu = tafel(1.8, 0.5, zeilen(TX.zu, [0.4]))
      zu.position.set(0, 2.72, L - 0.004); zu.rotation.y = Math.PI
      G.add(zu)
    }
    const stuehle = viele(form.sessel, stoffe.holz, sitze.length, G), figuren = menge(W, 'sitz', 42, G)
    // für jeden der grad auf der echten seite ist sitzt da einer
    const reihe = sitze.slice(0, -1).map((s, i) => [i === 25 ? -1 : w(), s]).sort((a, b) => a[0] - b[0]).map(q => q[1])
    const zahl = klemm(Math.max(1, W.welt.n), 1, 40)
    reihe.slice(0, zahl).forEach(s => s.besetzt = true)
    const malen = () => {
      sitze.forEach((s, i) => stellen(stuehle, i, s.x, 0, s.z, s.w))
      figuren(sitze.filter(s => s.besetzt))
    }
    let gemalt = -9
    malen()

    const sperren = h.sperren, T = [tuer(W, G, sperren, { x: -0.7, z: L + 0.05, w: 0, breit: 0.7, hoch: 2.2, auf: -1.5 }), tuer(W, G, sperren, { x: 0.7, z: L + 0.05, w: Math.PI, breit: 0.7, hoch: 2.2, auf: 1.5 })]
    const atmen = klang.schleife('viele', { ort: [0, 1.2, 9], ref: 3, roll: 0.8 })
    const ab = W.t
    let birneUhr = W.t + 4, birneAus = 0, stuhlUhr = 0, gedreht = 0, erschrocken = false, leuteAlt = -1, atemUhr = 0
    K.hell(1.5)

    // man darf sich auch hinsetzen. dann ist man halt einer von ihnen
    const bleib = tafel(0.95, 0.24, zeilen(TX.bleib, [0.15]), { leucht: 0.02, alt: 0.7 }), rundum = menge(W, 'steht', 12, G), stoffL = klang.schleife('stoff', { ort: [0.6, 1.6, 3], ref: 1, roll: 1.4 })
    bleib.rotation.set(-Math.PI / 2, 0, Math.PI)
    bleib.position.set(0.6, 0.006, 2.62)
    G.add(bleib)
    let sitz = null, sass = false
    function sitzen(t, dt) {
      const u = t - sitz.ab, dann = (n, sek, f) => { if (sitz.s === n && u > sek) { sitz.s++; f() } }
      if (!sitz.auf) {
        const q = weich(0, 1.5, u)
        sp.x = mix(sitz.x, 0.6, q); sp.z = mix(sitz.z, 1.86, q); sp.hoch = mix(1.62, 1.16, q)
        if (u < 1.7) { sp.gier = sitz.g + dreh(0.31, sitz.g) * weich(0, 1.6, u); sp.nick = mix(sitz.n, 0.07, q) }
        dann(0, 0.5, () => klang.spiel('knacks', { ort: [0.6, 0.4, 1.95], laut: 1.4, tempo: 0.7 }))
        dann(1, 2.2, () => { atmen.ort(0.7, 1.4, 3.6); atmen.laut(1, 2.5) })
        dann(2, 3.7, () => { atmen.ort(0.6, 1.5, 2.6); stoffL.laut(1.5, 0.2); klang.spiel('japs', { ort: W.hinter(0.4, 0.25), laut: 0.6, hallig: 0.1 }) })
        dann(3, 4.1, () => W.decke.ziel = 1)
        dann(4, 5.6, () => stoffL.laut(0, 0.5))
        dann(5, 9.5, () => { K.fest = 0; K.kraft = 0; K.aus(600); klang.spiel('aus', { laut: 1.3, hallig: 0.1 }); atmen.jetzt(0) })
        dann(6, 11.2, () => W.decke.mond = 1)
        dann(7, 15.2, () => W.decke.wer = 1)
        dann(8, 16, () => klang.spiel('knacks', { ort: [0.35, 0.1, 1.3], laut: 1.6, tempo: 0.55 }))
        dann(9, 18, () => klang.spiel('sehen', { ort: [0.35, 1.5, 1.35], laut: 1.8, hallig: 0.2 }))
        dann(10, 23, () => { atmen.ort(0.4, 1.5, 1.35); atmen.laut(1.2, 3) })
        if (u > 5.6 && (W.will || sitz.klick)) {
          // aufstehen. sie stehen schon
          sitz.auf = t; sitz.s = 0
          rundum([[-0.8, 2.25], [-0.4, 3.05], [0.42, 3.4], [1.12, 2.9], [1.95, 2.5], [2.2, 1.7], [-1.35, 3], [-0.25, 4.1], [0.9, 4.1], [2.75, 3.1], [2.6, 2.3], [-1.5, 1.9]].map(([x, z]) => ({ x, z, w: Math.atan2(0.6 - x, 1.9 - z) })))
          satz.mal(zeilen(TX.dreh, [0.15])); null0.mal([['', 0.4]])
          Object.assign(W.decke, { ziel: 0, mond: 0, wer: 0 })
          klang.stille(12, 3)
          atmen.jetzt(0); stoffL.jetzt(0)
          klang.spiel('steh', { ort: [0.6, 0.2, 2], laut: 1.2, hallig: 0.8 })
          K.fest = 1
          O.angst = 0.75
        }
        return
      }
      const v = t - sitz.auf, danach = (n, sek, f) => { if (sitz.s === n && v > sek) { sitz.s++; f() } }
      sp.hoch = mix(1.16, 1.62, weich(0, 0.9, v))
      if (v > 2 && !sitz.rief) { sitz.rief = true; klang.spiel('dreh', { ort: [0.6, 1.55, 3], laut: 1.7, hallig: 0.15 }) }
      if (Math.abs(dreh(sp.gier, 0.31)) > 1.5) sitz.sah = (sitz.sah || 0) + dt
      if (sitz.s === 0 && !(sitz.sah > 1.3 || v > 16)) return
      if (!sitz.bis) sitz.bis = v
      danach(0, sitz.bis, () => { K.fest = 0; K.kraft = 0; K.aus(2.6); klang.spiel('aus', { laut: 1.4, hallig: 0.2 }) })
      danach(1, sitz.bis + 0.8, () => { sp.x = 0.1; rundum([]); klang.stille(0.5, 3); for (const s of sitze) if (s.besetzt) s.w = Math.atan2(sp.x - s.x, sp.z - s.z); malen(); klang.spiel('stuehle', { ort: [0, 0.4, 5], laut: 1.4, hallig: 1, ref: 2 }) })
      danach(2, sitz.bis + 1.9, () => { sitz = null; satz.mal([['', 0.15]]); O.schauen = false; O.angst = 0.25; sp.frei = true; atmen.ort(0, 1.2, 9) })
    }

    const beimKasten = () => W.abstand(KX, KZ) < 1.8 && W.winkel(KX, KZ) < 0.55
    const O = {
      ende() { kasten.weg(); latte.dispose(); W.zeig(false) },
      gruppe: G, sperren, start: { x: 0, z: 0.72, gier: 0 }, hall: [3.2, 0.55], selber: true, loops: [atmen, stoffL], boden: 'd', nacht: 0.05, drohn: 0.55, fluestern: 0, nachhall: 0.35, hell: 3.4, nebel: 0.04,
      tick(dt, t) {
        // aufstehen
        const u = t - ab
        if (u < 3.4) {
          const q = weich(0.5, 2.5, u)
          sp.z = mix(0.72, 1.55, q); sp.hoch = mix(0.96, 1.62, q) + Math.sin(q * Math.PI) * 0.03
          sp.nick = mix(-0.27, 0.02, q)
          O.fov = mix(38, kameraFov(W), weich(0.3, 2.8, u))
          if (!O.steht && u > 0.45) { O.steht = true; klang.spiel('steh', { ort: [0.2, 0.2, 1.4], laut: 1.1, hallig: 0.8 }) }
          if (u > 1.7 && !O.aus) { O.aus = true; K.aus(1.6) }
        } else if (!sp.frei && !O.los) { O.los = sp.frei = true; O.fov = undefined }
        O.hell = sitz?.auf ? 4.5 : mix(3.4, 9, weich(1, 4.5, u))
        // die birne hat einen wackler. und wenn du dich hinsetzt geht sie ganz aus
        if (t > birneUhr) { birneAus = t + 0.08 + Math.random() * 0.14; birneUhr = t + 5 + Math.random() * 12; if (!sitz) klang.spiel('knacks', { ort: [KX, 2.1, KZ], laut: 0.5, tempo: 1.7, hallig: 0.8 }) }
        lampen[1].intensity = 2.5 * kasten.tick(dt, sitz ? 0 : t < birneAus ? 0.1 : 1, bann.brief === 2)
        W.zeig(!sitz && beimKasten())
        if (sitz) return sitzen(t, dt)
        if (Math.abs(sp.weg - gemalt) > 0.4) { gemalt = sp.weg; figuren(sitze.filter(s => s.besetzt)) }

        // wer hinten ist dreht sich um, aber nur wenn man grad nicht hinschaut
        let n = 0
        if (sp.z > 8) for (const s of sitze) {
          if (s.deiner ? sp.z < 12 : !(s.z < sp.z - 1.1 || sp.z > 17.4)) continue
          const hin = Math.atan2(sp.x - s.x, sp.z - s.z)
          if (Math.abs(dreh(hin, s.w)) < 0.4 || W.sieht(s.x, s.z, 10) || (s.z < 5 && W.imBild(s.x, s.z))) continue
          s.w = hin + (Math.random() - 0.5) * 0.12
          if (s.deiner && !s.besetzt) { s.besetzt = true; satz.mal(zeilen(TX.platz, [0.15])); null0.mal([['', 0.4]]) }
          n++
        }
        if (n) {
          malen()
          gedreht += n
          if (t > stuhlUhr && n > 3) { stuhlUhr = t + 8; klang.spiel('stuehle', { ort: [sp.x + (Math.random() - 0.5) * 2, 0.4, Math.max(3, sp.z - 5)], laut: 1.1, tempo: 0.85 + Math.random() * 0.2, hallig: 0.9, ref: 2 }) }
        }
        // und dann schaust du zurück
        if (!erschrocken && gedreht > 12 && Math.cos(sp.gier) > 0.35 && K.kraft > 0.3) { erschrocken = true; klang.spiel('stich', { laut: 0.75, hallig: 0.5 }); klang.stille(3.5, 4); W.spaeter(0.95, () => K.aus(2.6)); O.angst = 0.65; W.spaeter(6, () => O.angst = 0.25) }

        // sie atmen. bleibst du stehen halten sie die luft an
        const da = 0.16 + 0.5 * Math.min(1, zahl / 8)
        if (sp.steht > 0.35) { atmen.jetzt(0); atemUhr = t + 1.3 } else if (t > atemUhr) atmen.laut(da * (sp.z > 3 ? 1.5 : 0.7), 1.2)

        const p = Math.max(1, W.welt.n)
        if (p !== leuteAlt) { leuteAlt = p; leute.mal(zeilen(p === 1 ? TX.saalEiner : TX.saalViele, [0.3], { zahl: nullen(p) })) }

        if (ewig && !O.klopfte && sp.z > L - 2) { O.klopfte = true; for (const q of [0, 0.55, 1.1]) klang.spiel('poch', { ort: [0, 1.3, L + 0.3], laut: 2.4, tempo: 0.84, in: 0.6 + q, hallig: 0.9 }) }
        if (!ewig && sp.z > L - 2.7) for (const q of T) q.auf(0.42, q === T[0] ? 1 : 0)
        for (const q of T) q.tick(dt)
        if (sp.z > L + 0.55) { W.stufe(1); W.runde = 1; W.gehZu('gang', { gier: Math.PI }) }
      },
      // unter ein tuch schauen ist keine gute idee
      klick() {
        if (sitz) { sitz.klick = W.t > sitz.ab + 5.6; return true }
        if (beimKasten()) { W.brief(); return true }
        if (!sass && !deiner.besetzt && W.abstand(deiner.x, deiner.z) < 1.25 && W.winkel(deiner.x, deiner.z) < 0.6) {
          sass = true
          sitz = { ab: W.t, x: sp.x, z: sp.z, g: sp.gier, n: sp.nick, s: 0 }
          sp.frei = false
          O.schauen = true
          K.fest = 0.62
          return true
        }
        const s = sitze.find(s => s.besetzt && !s.weg && W.abstand(s.x, s.z) < 1.5 && W.winkel(s.x, s.z) < 0.55)
        if (!s) return
        s.weg = true
        K.aus(3.4); K.kraft = 0
        klang.stille(2, 3)
        klang.spiel('sehen', { ort: [s.x, 1.3, s.z], laut: 2, hallig: 0.25, in: 0.8 })
        W.spaeter(0.4, () => { s.besetzt = false; malen() })
        return true
      },
      halter(g, dt) {
        const q = weich(0.3, 1.9, W.t - ab)
        if (q >= 1) return
        g.position.lerpVectors(P.set(0, -0.215, -0.6), Q0.copy(g.position), q)
        g.rotation.y = mix(-0.45, g.rotation.y, q)
      }
    }
    return O
  },

  // ---------------------------------------------------------------- 2. der gang. und nochmal

  gang(W, wie) {
    const { stoffe, form, tafel, sp, K, klang, bann, lampen } = W, r = W.runde
    const G = new THREE.Group(), h = new Haufen(stoffe), b = 0.86, H = 2.6, E0 = -10.85, X1 = 7
    const zu = r === 5
    h.kasten('diele', -b, -0.05, E0 - 2.2, b, 0, 1, { seiten: 'o', dreh: true }).kasten('diele', b, -0.05, E0, X1 + 1.2, 0, E0 + 1.72, { seiten: 'o' })
    h.kasten('brett', -b, H, E0, b, H + 0.05, 1, { seiten: 'u', dreh: true }).kasten('brett', b, H, E0, X1, H + 0.05, E0 + 1.72, { seiten: 'u' })
    // links, mit einer tür in der mitte
    const T0 = -7.9, T1 = -6.98
    h.kasten('putz', -b - 0.1, 0, T1, -b, H, 1, { seiten: 'rh', fest: true }).kasten('putz', -b - 0.1, 0, E0, -b, H, T0, { seiten: 'rv', fest: true }).kasten('putz', -b - 0.1, 2.12, T0, -b, H, T1, { seiten: 'ru' })
    h.kasten('putz', b, 0, E0 + 1.72, b + 0.1, H, 1, { seiten: 'l', fest: true })
    h.kasten('putz', -b, 0, 1, b, H, 1.1, { seiten: 'h', fest: true })
    h.kasten('putz', b, 0, E0 + 1.72, X1, H, E0 + 1.82, { seiten: 'h', fest: true })
    h.kasten('putz', b, 0, E0 - 0.1, X1, H, E0, { seiten: 'v', fest: true })
    h.kasten('putz', X1, 0, E0, X1 + 0.1, H, E0 + 0.4, { seiten: 'lv', fest: true }).kasten('putz', X1, 0, E0 + 1.32, X1 + 0.1, H, E0 + 1.72, { seiten: 'lh', fest: true }).kasten('putz', X1, 2.12, E0 + 0.4, X1 + 0.1, H, E0 + 1.32, { seiten: 'lu' })
    h.kasten('nix', X1 + 1.1, -0.1, E0 - 1, X1 + 1.2, 3, E0 + 3, { seiten: 'l' })
    if (zu) h.kasten('putz', b, 0, E0, b + 0.08, H, E0 + 1.72, { seiten: 'l', fest: true })
    for (const [x0, z0, x1, z1] of [[-b, T1, -b + 0.014, 1], [-b, E0, -b + 0.014, T0], [b - 0.014, E0 + 1.72, b, 1], [b, E0, X1, E0 + 0.014], [b, E0 + 1.706, X1, E0 + 1.72]]) if (!(zu && x1 > b + 0.1)) h.kasten('holz', x0, 0, z0, x1, 0.13, z1)
    for (const [x0, z0, x1, z1] of [[-b, T1, -b + 0.03, T1 + 0.08], [-b, T0 - 0.08, -b + 0.03, T0], [-b, T0 - 0.08, -b + 0.03, T1 + 0.08]]) h.kasten('holz', x0, z1 - z0 > 0.5 ? 2.12 : 0, z0, x1, 2.2, z1)
    // das zimmer dahinter
    h.kasten('diele', -3.2, -0.05, -9, -b - 0.1, 0, -5.9, { seiten: 'o' }).kasten('putz', -3.3, 0, -9, -3.2, H, -5.9, { seiten: 'r', fest: true }).kasten('putz', -3.2, 0, -9.1, -b - 0.1, H, -9, { seiten: 'v', fest: true }).kasten('putz', -3.2, 0, -5.9, -b - 0.1, H, -5.8, { seiten: 'h', fest: true })
    // kleiner tisch mit telefon
    const tx = b - 0.17, tz = -4.6
    h.kasten('holz', tx - 0.17, 0.72, tz - 0.24, tx + 0.17, 0.75, tz + 0.24, { fest: true })
    for (const x of [tx - 0.16, tx + 0.125]) for (const z of [tz - 0.22, tz + 0.185]) h.kasten('holz', x, 0, z, x + 0.035, 0.72, z + 0.035)

    const endwand = new THREE.Group()
    G.add(endwand)
    const eh = new Haufen(stoffe)
    eh.kasten('putz', -b, 0, E0 - 0.1, b, H, E0, { seiten: 'v' }).kasten('holz', -b, 0, E0, b, 0.13, E0 + 0.014).bauen(endwand)
    const endsperre = h.sperre(-b, E0 - 0.1, b, E0)
    h.kasten('nix', -b - 0.3, -0.1, E0 - 2.3, b + 0.3, 3, E0 - 2.2, { seiten: 'v' }).kasten('nix', -b - 0.1, -0.1, E0 - 2.2, -b, 3, E0 - 0.1, { seiten: 'r', fest: true }).kasten('nix', b, -0.1, E0 - 2.2, b + 0.1, 3, E0 - 0.1, { seiten: 'l', fest: true })
    h.bauen(G)
    const sperren = h.sperren

    const text = tafel(1.6, 1.3, [], { leucht: r === 4 ? 0.05 : 0.022 })
    text.position.set(0, 1.62, E0 + 0.004)
    text.scale.setScalar(W.eng)
    endwand.add(text)
    const wand2 = (was, x, bb = 2, hh = 0.7) => { const t = tafel(bb, hh, was); t.position.set(x, 1.6, E0 + 0.004); G.add(t); return t }

    const endtuer = zu ? null : tuer(W, G, sperren, { x: X1 + 0.05, z: E0 + 1.32, w: Math.PI / 2, auf: -1.75 })
    const mitte = tuer(W, G, sperren, { x: -b - 0.05, z: T1, w: Math.PI / 2, auf: 1.35 })
    tuer(W, G, sperren, { x: -0.46, z: 1.02, w: 0 })

    // telefon
    const tel = new THREE.Group(), schwarz = new THREE.MeshStandardMaterial({ color: 0x14110f, roughness: 0.35 })
    netz(new THREE.BoxGeometry(0.15, 0.07, 0.19), schwarz, tel, 0, 0.035, 0); netz(new THREE.CylinderGeometry(0.052, 0.058, 0.024, 24), schwarz, tel, -0.02, 0.08, 0.02)
    const hoerer = new THREE.Group()
    netz(new THREE.CapsuleGeometry(0.014, 0.17, 4, 10).rotateX(Math.PI / 2), schwarz, hoerer); for (const s of [-1, 1]) netz(new THREE.CylinderGeometry(0.03, 0.026, 0.03, 18), schwarz, hoerer, 0, -0.012, s * 0.09)
    hoerer.position.set(0.035, 0.115, 0)
    tel.add(hoerer)
    tel.position.set(tx, 0.75, tz)
    G.add(tel)

    // fenster gegenüber, man sieht nur was es an die wand wirft
    if (r !== 5) mond(G, r === 3, 1.15, 1.6, b - 0.006, 1.42, -2.3, [0, -Math.PI / 2, 0], 1.1)
    if (r < 5) mond(G, r === 3, 1.2, 1.6, 4.6, 1.4, E0 + 1.714, [0, Math.PI, 0], 0.9)

    const ab = W.t, w = wuerfel(r * 91 + 5)
    let hinten = W.t, blicke = 0, warHinten = false, textUhr = 0, klopfer = 0, wartet = 0, weit = 0, klickUhr = W.t + 9, dort = null, blitze = 0
    const figur = new THREE.Mesh(form.stehtF, stoffe.tuch)
    figur.castShadow = figur.receiveShadow = true
    figur.visible = false
    G.add(figur)
    const steh = (x, z) => { figur.position.set(x, 0, z); figur.rotation.y = Math.atan2(sp.x - x, sp.z - z); figur.visible = true }

    const loops = []
    let murmel = null, summen = null
    if (r === 1) { loops.push(murmel = klang.schleife('murmel', { ort: [3, 1.4, -4.5], tief: 520, ref: 2.5 })); murmel.laut(1.5, 2) }
    if (r === 4) { loops.push(summen = klang.schleife('summen', { ort: [-2.3, 1.3, -7.6], ref: 1.3, roll: 1.4 })); summen.laut(1.15, 2) }

    // eisenhände in der wand. zuerst zeigen sie den weg
    const haende = []
    if (r === 3) {
      for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, z = -0.9 - i * 0.56; if (s < 0 && z < T1 + 0.3 && z > T0 - 0.3) continue; haende.push({ x: s * (b + 0.02), y: 0.95 + w() * 0.95, z, w: Math.PI + s * 0.42, n: 0, s: 0.42 + w() * 0.12 }) }
      for (let i = 0; i < 7; i++) haende.push({ x: 1.6 + i * 0.7, y: 1 + w() * 0.8, z: i % 2 ? E0 - 0.02 : E0 + 1.74, w: Math.PI / 2 + (i % 2 ? -0.42 : 0.42), n: 0, s: 0.42 + w() * 0.12 })
    }
    const eisen = haende.length ? viele(form.hand, stoffe.eisen, haende.length, G) : null
    const zeigen = () => haende.forEach((q, i) => stellen(eisen, i, q.x, q.y, q.z, q.w, q.n, q.s))
    if (eisen) zeigen()

    if (r === 1 && W.bann.z) {
      const c = document.createElement('canvas')
      try { zeitungMalen(c, W.bann.z, null, motte) } catch {}
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), new THREE.MeshStandardMaterial({ map: t, color: 0xb0a890, roughness: 0.95 }))
      m.position.set(2.2, 1.5, E0 + 0.008); m.rotation.z = -0.03
      m.weg = () => { t.dispose(); m.material.dispose(); m.geometry.dispose() }
      G.add(m)
    }
    // briefe von anderen die da waren
    ;(W.bann.briefe || []).slice((r - 1) * 3, r * 3).forEach((f, i) => {
      if (zu) return
      const t = tafel(0.62, 0.84, (x, bb, hh) => {
        x.fillRect(0, 0, bb, hh)
        x.globalCompositeOperation = 'destination-out'
        x.font = '4.4px Text'; x.save(); x.scale(0.01, 0.01)
        let y = 9, z = ''
        for (const q of f.x.replace(/\n/g, ' ').split(' ')) { if (x.measureText(z + q).width > 52) { x.fillText(z, 5, y); z = ''; y += 5.6; if (y > 78) break } z += q + ' ' }
        if (y <= 78) x.fillText(z, 5, y)
        x.restore(); x.globalCompositeOperation = 'source-over'
      }, { alt: 0.12, px: 760, farbe: 0xcabf9f })
      t.position.set(3.1 + i * 1.15, 1.5 + (w() - 0.5) * 0.14, r % 2 ? E0 + 0.01 : E0 + 1.708)
      if (!(r % 2)) t.rotation.y = Math.PI
      t.rotation.z = (w() - 0.5) * 0.12
      G.add(t)
    })

    if (r === 2) wand2(zeilen(TX.gang2ecke, [0.3]), 5.6)
    if (r === 4) { K.laune.tot = true; K.aus(2); Object.assign(lampen[1], { intensity: 0.5, distance: 5, decay: 1.4 }); lampen[1].color.set(0x6f97e0); lampen[1].position.set(0.3, 2.2, E0 + 1.2) }
    if (r === 5) text.mal(zeilen(TX.gang5, [0.52]))
    if (r === 3) W.zaehlt = true
    if (r > 1 && !wie.wieder) W.spaeter(0.5, () => klang.spiel('knall', { ort: [0, 1.2, 1.2], laut: 0.9, hallig: 0.8 }))

    let klingelt = false, klingelUhr = 0, abgehoben = false, pocher = 0, pochNr = 0, antworten = 0, amEingang = 0
    const TM = (T0 + T1) / 2
    const O = {
      gruppe: G, sperren, start: { x: 0, z: 0.45, gier: 0 }, hall: [0.95, 0.42], boden: 'd', loops,
      nacht: r === 4 ? 0.075 : 0.05, drohn: 0.4 + r * 0.12, fluestern: r > 2 ? 0.12 * (r - 2) : 0, nachhall: r > 1 ? 0.75 : 0.2, angst: 0.06 * r, hell: r === 4 ? 15 : 6, nebel: r === 4 ? 0.045 : 0.07,
      tick(dt, t) {
        weit = Math.min(weit, sp.z)
        // hat er sich umgedreht
        const zurueck = sp.x > b ? Math.abs(dreh(sp.gier, -Math.PI / 2)) > 2.1 : Math.cos(sp.gier) < -0.5
        if (zurueck && !warHinten) blicke++
        if (zurueck) hinten = t
        warHinten = zurueck

        if (t > textUhr) {
          textUhr = t + 0.25
          if (r === 1) {
            const e = W.echt()
            text.mal(zeilen(e > 0 ? TX.gang1an : TX.gang1aus, [0.13, 0.46, 0.13], { zeit: W.uhr(e > 0 ? e : Math.max(0, W.jetzt() - W.welt.aus) / 1000) }))
          }
          if (r === 2) text.mal(zeilen(TX.gang2, [0.13, 0.13, 0.5], { zeit: W.uhr(t - hinten) }))
          if (r === 3) text.mal(bann.klicks > 9 ? zeilen(TX.gang3, [0.15, 0.46, 0.15], { klicks: nullen(bann.klicks) }) : zeilen(TX.gang3ohne, [0.2]))
          if (r === 4) { const d = new Date(), st = d.getHours(); text.mal(zeilen(st > 22 || st < 6 ? TX.gang4nacht : TX.gang4tag, [0.27, 0.13], { uhrzeit: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase() })) }
        }

        if (r === 2) {
          // von hinten klopft wer, wenn man grad vorbei ist
          if (!klopfer && weit < -8.7) { klopfer = 1; for (const [i, q] of [0, 0.5, 1].entries()) klang.spiel('poch', { ort: [-0.95, 1.3, -7.4], laut: 2.2, tempo: 0.92 + i * 0.03, in: q, hallig: 0.6 }) }
          if (blicke > 1 && !dort && zurueck) { dort = tafel(1.3, 0.4, zeilen(TX.gang2hinten, [0.28])); dort.position.set(0, 1.7, 0.99); dort.rotation.y = Math.PI; G.add(dort) }
          if (blicke > 3 && !O.stand && !zurueck && K.kraft < 0.05) { O.stand = true; steh(0, Math.min(0.2, sp.z + 4)) }
          if (O.stand && figur.visible && W.sieht(figur.position.x, figur.position.z, 9)) { O.sah = (O.sah || 0) + dt; if (O.sah > 0.5) { O.sah = -99; klang.spiel('stich', { laut: 0.5 }); W.spaeter(0.93, () => { K.aus(1.8); K.kraft = 0; figur.visible = false }) } }
          // und das telefon
          if (!klingelt && t - ab > 15) { klingelt = true; klingelUhr = t }
          if (klingelt && !abgehoben && t > klingelUhr) { klingelUhr = t + 3.4; klang.spiel('telefon', { ort: [tx, 0.85, tz], laut: 1.3, hallig: 0.7, ref: 1.5 }) }
        }
        if (klingelt && !abgehoben) hoerer.position.x = 0.035 + (klingelUhr - t > 1.9 ? Math.sin(t * 90) * 0.0015 : 0)

        // wer zu lang beim eingang steht. da ist noch wer auf der anderen seite
        if (r > 1 && amEingang >= 0 && sp.z > -0.7) { amEingang += dt; if (amEingang > 5) { amEingang = -1; klang.spiel('naegel', { ort: [0, 1, 1.25], laut: 1.3, hallig: 0.5 }) } }

        // bleibt man stehen klickt es irgendwo hinter einem. genau im eigenen takt
        if (r > 1 && r < 5) {
          if (sp.steht > 1.4) { if (t > klickUhr) { klickUhr = t + W.takt; const q = W.hinter(7.5 - r); klang.spiel('maus', { ort: [klemm(q[0], -0.8, 6), 1.5, klemm(q[2], E0, 0.9)], laut: 1.5, tempo: 0.86, hallig: 1, ref: 1.6 }) } }
          else klickUhr = t + 0.9
        }

        if (eisen) {
          let n = 0
          for (const q of haende) {
            const vorbei = q.x > b + 0.1 ? sp.x > q.x + 0.3 : sp.z < q.z - 0.3 || sp.x > b
            if (!vorbei || q.da || W.sieht(q.x, q.z, 9)) continue
            q.da = true
            q.w = Math.atan2(sp.x - q.x, sp.z - q.z)
            q.n = -0.06
            n++
          }
          // die schon umgedreht sind folgen einem, solang man nicht hinschaut
          for (const q of haende) if (q.da && !W.sieht(q.x, q.z, 9)) q.w = Math.atan2(sp.x - q.x, sp.z - q.z)
          if (n) klang.spiel('tick', { ort: [sp.x, 1.3, sp.z + 2.4], laut: 0.5, tempo: 0.7, hallig: 0.8 })
          zeigen()
        }

        if (r === 4) {
          mitte.ziel = O.knall ? 0 : 1
          if (!O.knall) mitte.offen = Math.max(mitte.offen, 0.42)
          // wer in das zimmer schaut
          if (!O.knall && W.abstand(-0.9, -7.44) < 1.15 && W.winkel(-2, -7.5) < 0.6 && K.kraft > 0.3) {
            O.knall = true
            steh(-1.95, -7.5)
            summen.jetzt(0)
            klang.stille(2.4, 3)
            klang.spiel('japs', { ort: [-1.7, 1.6, -7.5], laut: 1.8, hallig: 0.2 })
            W.spaeter(0.42, () => { mitte.zu(1.5); K.kraft = 0; O.angst = 0.8 })
            W.spaeter(1, () => { figur.visible = false; O.angst = 0.3 })
          }
          if (K.kraft < 0.03 && figur.visible && !O.knall) { figur.visible = false }
        }

        if (r === 5 && wartet) {
          const u = t - wartet
          if (u > 2.7 && O.zurueck == null) {
            O.zurueck = 0
            for (const q of [0, 0.62, 1.24]) klang.spiel('poch', { ort: [0, 1.4, E0 - 0.1], laut: 3.4, tempo: 0.8, in: q, hallig: 0.8, ref: 1.6 })
            O.angst = 0.75
          }
          if (u > 4.4 && O.zurueck === 0) { O.zurueck = 1; K.aus(2.3); K.kraft = 0; klang.spiel('japs', { ort: W.hinter(0.5, -0.3), laut: 1.1, in: 0.5, hallig: 0.1 }) }
          if (u > 5.4 && O.zurueck === 1) { O.zurueck = 2; endwand.visible = false; endsperre.offen = true; O.angst = 0.35 }
          if (sp.z < E0 - 1.1) { W.stufe(2); W.gehZu('irr') }
        }

        mitte.tick(dt)
        if (endtuer) {
          if (sp.x > X1 - 2.5) endtuer.auf(0.5)
          endtuer.tick(dt)
          if (sp.x > X1 + 0.45) { W.runde = r + 1; W.gehZu('gang', { gier: Math.PI / 2 }) }
        }
      },
      klick() {
        if (klingelt && !abgehoben && W.abstand(tx, tz) < 1.5 && W.winkel(tx, tz) < 0.7) {
          abgehoben = true
          hoerer.visible = false
          klang.spiel('abheben', { laut: 0.9, hallig: 0.1 })
          klang.stille(5, 3)
          K.fest = 0.4
          W.spaeter(1.6, () => klang.spiel('hinter', { laut: 0.9, hallig: 0, pan: 0.5 }))
          W.spaeter(3.6, () => { K.fest = 0; K.aus(3); K.kraft = 0; klang.spiel('maus', { ort: W.hinter(0.6, 0.2), laut: 2.2, tempo: 0.86, hallig: 0.2 }) })
          return true
        }
        // wer an die tür klopft kriegt eine antwort. immer um eins mehr
        if (r < 4 && W.abstand(-b, TM) < 1.25 && W.winkel(-b - 0.5, TM) < 0.75) {
          klang.spiel('poch', { ort: [-b, 1.35, TM], laut: 1.4, tempo: 1.12, hallig: 0.4 })
          pocher++
          const nr = ++pochNr
          if (antworten < 3) W.spaeter(1.2, () => {
            if (nr !== pochNr) return
            antworten++
            for (let i = 0; i <= Math.min(pocher, 9); i++) klang.spiel('poch', { ort: [-1.15, 1.3, TM], laut: 1.5 + antworten * 0.5, tempo: 0.86, in: i * 0.36, hallig: 0.6 })
            if (antworten === 3) W.spaeter(0.36 * pocher + 1.4, () => { klang.spiel('naegel', { ort: [-1, 0.9, TM], laut: 1.5, hallig: 0.3 }); K.aus(2.4); O.angst = 0.5 })
            pocher = 0
          })
          return true
        }
        if (r === 4 && !O.knall) {
          // jeder blitz zeigt was anderes
          blitze++
          const wo = sp.x > b ? [null, [6.2, E0 + 0.86], [4.4, E0 + 0.86], null, null] : [[0, E0 + 0.7], [0, Math.min(-4.2, sp.z - 3.4)], null, null]
          const q = wo[Math.min(blitze - 1, wo.length - 1)]
          if (q && Math.hypot(q[0] - sp.x, q[1] - sp.z) > 1.7) steh(...q); else figur.visible = false
          if (blitze === 4) klang.spiel('dreh', { ort: W.hinter(0.8, 0.3), laut: 1.4, hallig: 0.2, in: 0.7 })
          return false
        }
        if (r === 5 && !wartet && sp.z < E0 + 2 && Math.abs(dreh(sp.gier, 0)) < 0.9) {
          klopfer++
          klang.spiel('poch', { ort: [sp.x * 0.5, 1.4, E0], laut: 1.7, tempo: 1.12, hallig: 0.5 })
          if (klopfer > 2) { wartet = W.t; klang.stille(6, 3); K.fest = 0; text.mal(zeilen(TX.gang5dann, [0.22])) }
          return true
        }
      },
      echterKlick() { if (r === 1) klang.spiel('maus', { ort: [3, 1.4, -4.5], laut: 1.6, tief: 900, hallig: 0.4 }) },
      echtesKlopfen() { klang.spiel('poch', { ort: [1.4, 1.5, sp.z - 1.5], laut: 1.8, tempo: 1.05, hallig: 0.6 }) }
    }
    return O
  },

  // ---------------------------------------------------------------- 3. das labyrinth. es hört jeden klick

  irr(W) {
    const { stoffe, form, tafel, sp, K, klang, bann, lampen, ding } = W
    const G = new THREE.Group(), h = new Haufen(stoffe), n = 7, Z = 2.1, H = 2.7, HX = n * Z / 2
    const w = wuerfel(Math.floor(W.jetzt() / 864e5) * 13 + n)        // jeden tag ein anderes, aber für alle dasselbe
    const X = i => (i + 0.5) * Z - HX, Zz = j => -(j + 0.5) * Z, id = (i, j) => j * n + i, start = [n >> 1, 0]
    const R = new Set(), O_ = new Set()          // wände rechts und oben von der zelle
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i < n - 1) R.add(id(i, j)); if (j < n - 1) O_.add(id(i, j)) }
    const nachbarn = (i, j) => [[i + 1, j, R, id(i, j)], [i - 1, j, R, id(i - 1, j)], [i, j + 1, O_, id(i, j)], [i, j - 1, O_, id(i, j - 1)]].filter(q => q[0] >= 0 && q[1] >= 0 && q[0] < n && q[1] < n)
    {
      const da = new Set([id(...start)]), stapel = [start]
      while (stapel.length) {
        const [i, j] = stapel.at(-1), l = nachbarn(i, j).filter(q => !da.has(id(q[0], q[1])))
        if (!l.length) { stapel.pop(); continue }
        const q = l[Math.floor(w() * l.length)]
        q[2].delete(q[3]); da.add(id(q[0], q[1])); stapel.push([q[0], q[1]])
      }
      // ein paar löcher, sonst sitzt man in der falle
      for (const s of [R, O_]) for (const q of [...s]) if (w() < 0.2) s.delete(q)
    }
    const offen = (i, j) => nachbarn(i, j).filter(q => !q[2].has(q[3]))
    const wege = (i, j) => { const d = new Map([[id(i, j), 0]]), s = [[i, j]]; for (const [a, b] of s) for (const q of offen(a, b)) if (!d.has(id(q[0], q[1]))) { d.set(id(q[0], q[1]), d.get(id(a, b)) + 1); s.push([q[0], q[1]]) } return d }
    const vomStart = wege(...start)
    const alle = Array.from({ length: n * n }, (_, k) => [k % n, Math.floor(k / n)])
    const ausgang = alle.filter(c => c[1] === n - 1).sort((a, b) => vomStart.get(id(...b)) - vomStart.get(id(...a)))[0]
    // vier tote kerzen, möglichst weit auseinander und am liebsten in sackgassen
    const altar = []
    while (altar.length < 4) {
      const gut = c => (offen(...c).length === 1 ? 2.5 : 0) + Math.min(vomStart.get(id(...c)), 7) * 0.4 + Math.min(...altar.map(a => Math.hypot(a[0] - c[0], a[1] - c[1])), 6) * 1.2
      altar.push(alle.filter(c => c[1] + c[0] * n !== start[1] + start[0] * n && id(...c) !== id(...ausgang) && id(...c) !== id(...start) && !altar.some(a => id(...a) === id(...c))).sort((a, b) => gut(b) - gut(a))[0])
    }

    // wo die kerze steht und an welcher wand der zettel hängt. da muss der putz nach innen schauen
    const muss = new Map(), putzt = (i, j, d) => muss.set(d[0] ? 'x' + (d[0] > 0 ? i + 1 : i) + ',' + j : 'z' + i + ',' + (d[1] > 0 ? j + 1 : j), d[0] < 0 || d[1] > 0)
    const hin = altar.map(([i, j]) => {
      const zu = nachbarn(i, j).filter(q => q[2].has(q[3])).map(q => [q[0] - i, q[1] - j])
      if (i === 0) zu.push([-1, 0]); if (i === n - 1) zu.push([1, 0]); if (j === n - 1) zu.push([0, 1]); if (j === 0) zu.push([0, -1])
      const o = offen(i, j)[0], d = zu.find(q => o && q[0] === i - o[0] && q[1] === j - o[1]) || zu[0] || [0, 1]
      putzt(i, j, d)
      return d
    })
    let vorne = 0
    while (vorne < n - 1 && !O_.has(id(start[0], vorne))) vorne++
    putzt(start[0], vorne, [0, 1])
    const neben = R.has(id(...start)) ? 1 : R.has(id(start[0] - 1, 0)) ? -1 : 0
    if (neben) putzt(start[0], 0, [neben, 0])

    h.kasten('diele', -HX - 1, -0.05, -n * Z - 3, HX + 1, 0, 1.4, { seiten: 'o' })
    // vorne verputzt, hinten rohe bretter. lauter kulissen
    const wand = (x0, z0, x1, z1, um) => {
      const was = x0 === x1 ? 'x' + Math.round((x0 + HX) / Z) + ',' + Math.round(-z1 / Z) : 'z' + Math.round((x0 + HX) / Z) + ',' + Math.round(-z0 / Z)
      if (muss.has(was)) um = muss.get(was)
      const t = 0.045, [a, b] = um ? ['brett', 'putz'] : ['putz', 'brett']
      if (x0 === x1) h.kasten(a, x0 - t, 0, z0 - t, x0, H, z1 + t, { seiten: 'lhvo' }).kasten(b, x0, 0, z0 - t, x0 + t, H, z1 + t, { seiten: 'rhvo' })
      else h.kasten(a, x0 - t, 0, z0 - t, x1 + t, H, z0, { seiten: 'hlro' }).kasten(b, x0 - t, 0, z0, x1 + t, H, z0 + t, { seiten: 'vlro' })
      h.sperre(x0 - t, z0 - t, x1 + t, z1 + t)
      // latten auf der bretterseite
      for (const q of [0.12, 0.5, 0.88]) {
        const s = (um ? -1 : 1)
        if (x0 === x1) { const z = mix(z0, z1, q); h.kasten('holz', x0 + s * t, 0, z - 0.035, x0 + s * (t + 0.03), H, z + 0.035) }
        else { const x = mix(x0, x1, q); h.kasten('holz', x - 0.035, 0, z0 + s * t, x + 0.035, H, z0 + s * (t + 0.03)) }
      }
    }
    for (const k of R) { const i = k % n, j = Math.floor(k / n), x = (i + 1) * Z - HX; wand(x, -(j + 1) * Z, x, -j * Z, w() < 0.5) }
    for (const k of O_) { const i = k % n, j = Math.floor(k / n), z = -(j + 1) * Z; wand(i * Z - HX, z, (i + 1) * Z - HX, z, w() < 0.5) }
    for (let j = 0; j < n; j++) { wand(-HX, -(j + 1) * Z, -HX, -j * Z, true); wand(HX, -(j + 1) * Z, HX, -j * Z, false) }
    for (let i = 0; i < n; i++) { wand(i * Z - HX, 0, (i + 1) * Z - HX, 0, true); if (i !== ausgang[0]) wand(i * Z - HX, -n * Z, (i + 1) * Z - HX, -n * Z, false) }

    const kerzen = altar.map(([i, j], k) => {
      const d = hin[k]
      const x = X(i) + d[0] * 0.68, z = Zz(j) - d[1] * 0.68
      h.kasten('brett', x - 0.21, 0, z - 0.21, x + 0.21, 0.74, z + 0.21, { fest: true, dreh: k % 2 > 0 }).kasten('holz', x - 0.235, 0.74, z - 0.235, x + 0.235, 0.775, z + 0.235)
      const g = bann.graeber?.[k], m = netz(form.stummel[k % 3], stoffe.wachs, G, x, 0.775, z), docht = form.stummel[k % 3].boundingBox ?? (form.stummel[k % 3].computeBoundingBox(), form.stummel[k % 3].boundingBox)
      m.scale.setScalar(1.35)
      const y = 0.775 + docht.max.y * 1.35
      netz(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 6), stoffe.kohle, G, x, y, z)
      const d0 = g && new Date(g.t), t = tafel(1.15, 0.62, g
        ? zeilen(g.k > 1 ? TX.grab : g.k ? TX.grabEiner : TX.grabKeiner, [0.15, 0.095], { datum: (d0.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + d0.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })).toLowerCase(), dauer: dauerWort(g.d), klicks: nullen(g.k) })
        : zeilen(TX.grabNie, [0.16]))
      t.position.set(X(i) + d[0] * (Z / 2 - 0.052), 1.62, Zz(j) - d[1] * (Z / 2 - 0.052))
      t.rotation.y = Math.atan2(-d[0], d[1])
      t.scale.setScalar(Math.min(1, W.eng * 1.2))
      G.add(t)
      const f = bauFlamme(k * 3.1 + 1), s = schein(0xff8a35, 1.7, 0)
      f.gruppe.scale.setScalar(0.011)
      f.gruppe.position.set(x, y + 0.006, z); s.position.set(x, y + 0.05, z)
      f.gruppe.visible = false
      G.add(f.gruppe, s)
      Object.assign(lampen[k], { distance: 7, decay: 1.6 })
      lampen[k].position.set(x - d[0] * 0.12, y + 0.16, z + d[1] * 0.12)
      return { x, z, i, j, f, s, k: 0, an: false, lampe: lampen[k] }
    })

    // die eiserne platte vorm ausgang
    const ax = X(ausgang[0]), az = -n * Z, platte = new THREE.Group(), ph = new Haufen(stoffe)
    ph.kasten('eisen', -Z / 2, 0, -0.04, Z / 2, H, 0.04)
    for (const y of [0.35, 1.35, 2.35]) ph.kasten('eisen', -Z / 2, y - 0.05, 0.04, Z / 2, y + 0.05, 0.065)
    ph.bauen(platte)
    platte.position.set(ax, 0, az)
    G.add(platte)
    const psperre = h.sperre(ax - Z / 2, az - 0.05, ax + Z / 2, az + 0.06)
    const zaehler = tafel(1.4, 0.9, [], { leucht: 0.04, farbe: 0xe8d9b8 })
    zaehler.position.set(0, 1.85, 0.07)
    platte.add(zaehler)
    h.kasten('nix', ax - 2, -0.1, az - 2.9, ax + 2, 4, az - 2.8, { seiten: 'v' })
    h.sperre(ax - Z / 2 - 0.1, az - 3, ax - Z / 2, az); h.sperre(ax + Z / 2, az - 3, ax + Z / 2 + 0.1, az)
    const kalt = schein(0x4d78c8, 5, 0)
    kalt.position.set(ax, 1.4, az - 1.2)
    G.add(kalt)
    h.bauen(G)

    const auftrag = tafel(1.9, 0.9, zeilen(TX.irr, [0.24])), warnung = tafel(1.7, 0.5, zeilen(TX.irrHoert, [0.2]))
    // an die erste wand die man sieht
    {
      const j = vorne
      auftrag.position.set(X(start[0]), 1.68, -(j + 1) * Z + 0.052)
      const s = neben
      if (s) { warnung.position.set(X(start[0]) + s * (Z / 2 - 0.052), 1.6, Zz(0) - 0.05); warnung.rotation.y = -s * Math.PI / 2 } else warnung.position.set(X(start[0]), 1.05, -(j + 1) * Z + 0.052)
      auftrag.scale.setScalar(W.eng); warnung.scale.setScalar(W.eng)
      G.add(auftrag, warnung)
    }

    const wind = klang.schleife('oedwind', { ort: [ax, 1.4, az - 0.6], ref: 2, roll: 0.9 }), stoffT = klang.schleife('stoff', { ort: [0, 0.2, 0], ref: 1, roll: 1.5 })
    const zelle = (x, z) => [klemm(Math.floor((x + HX) / Z), 0, n - 1), klemm(Math.floor(-z / Z), 0, n - 1)]
    const ferne = (x, z) => { const d = wege(...zelle(x, z)); return alle.filter(c => kerzen.every(k => !k.an || Math.hypot(k.x - X(c[0]), k.z - Zz(c[1])) > 2.4)).sort((a, b) => d.get(id(...b)) - d.get(id(...a)))[Math.floor(Math.random() * 3)] }
    const ab = W.t
    let wach = false, naechst = 0, ziel = null, gesehen = 0, an = 0, auf = 0, offenAb = 0, letzte = null, wandern = 0, zeiger = []

    const setzen = () => { const c = ferne(sp.x, sp.z); ding.setz(X(c[0]), Zz(c[1])); ding.schaut(sp.x, sp.z); ziel = null; naechst = W.t + 3 }
    function schritt(lang) {
      if (!ziel || (Math.hypot(ziel[0] - ding.x, ziel[1] - ding.z) < 0.5) || --wandern < 0) {
        // nix gehört, dann streunt es in der nähe herum
        const c = zelle(sp.x, sp.z), nah = alle.filter(q => Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) < 4), q = nah[Math.floor(Math.random() * nah.length)]
        ziel = [X(q[0]), Zz(q[1])]; wandern = 9
      }
      const hier = zelle(ding.x, ding.z), dort = zelle(...ziel)
      let nx = ziel[0], nz = ziel[1]
      if (hier[0] !== dort[0] || hier[1] !== dort[1]) {
        const d = wege(...dort), q = offen(...hier).sort((a, b) => d.get(id(a[0], a[1])) - d.get(id(b[0], b[1])))[0]
        // zuerst in die mitte, sonst geht es durchs eck
        const mx = X(hier[0]), mz = Zz(hier[1]), quer = q[0] !== hier[0] ? Math.abs(ding.z - mz) : Math.abs(ding.x - mx)
        if (quer > 0.35) { nx = q[0] !== hier[0] ? ding.x : mx; nz = q[0] !== hier[0] ? mz : ding.z } else { nx = X(q[0]); nz = Zz(q[1]) }
      }
      const l = Math.hypot(nx - ding.x, nz - ding.z) || 1, s = Math.min(1, lang / l), x = ding.x + (nx - ding.x) * s, z = ding.z + (nz - ding.z) * s
      ding.schaut(W.abstand(x, z) < 4 ? sp.x : nx, W.abstand(x, z) < 4 ? sp.z : nz)
      // ins licht von den kerzen traut es sich nicht, da bleibt es am rand stehen
      if (kerzen.some(k => k.an && Math.hypot(k.x - x, k.z - z) < 1.75)) return ding.klick(0.8)
      ding.schritt(x, z)
    }

    const O = {
      gruppe: G, sperren: h.sperren, start: { x: X(start[0]), z: -0.75, gier: 0 }, hall: [1.7, 0.5], boden: 'd', loops: [wind, stoffT],
      nacht: 0.05, drohn: 0.75, fluestern: 0.2, nachhall: 0.25, angst: 0.12, hell: 5.6, nebel: 0.08,
      tick(dt, t) {
        zaehler.mal(auf ? zeilen(TX.lauf, [0.5]) : zeilen(TX.zaehler, [0.46], { zahl: an }))
        for (const k of kerzen) {
          k.k += ((k.an ? 1 : 0) - k.k) * (1 - Math.exp(-dt * 6))
          const q = k.k * (1 + 0.09 * Math.sin(t * 9 + k.x * 7) * Math.sin(t * 5.3 + k.z))
          k.f.setz(q * 0.85, t, 0.06 * Math.sin(t * 1.7 + k.x))
          k.f.schein.visible = false
          k.s.material.opacity = q * 0.42
          k.lampe.intensity = q * 2.7
        }

        if (!wach && (an > 0 || t - ab > 16)) { wach = true; setzen(); klang.spiel('maus', { ort: [ding.x, 1.6, ding.z], laut: 2.4, tempo: 0.86, hallig: 1, ref: 2.5 }) }
        if (wach && ding.da) {
          const starr = W.sieht(ding.x, ding.z, 8.5)
          if (starr) {
            // so lang man es anschaut steht es. aber die flamme hält das nicht lang aus
            if (gesehen === 0) klang.spiel('knacks', { ort: [ding.x, 1.8, ding.z], laut: 1.2, tempo: 0.6 })
            gesehen += dt
            naechst = Math.max(naechst, t + 0.25)
            if (gesehen > 2.4 && K.modus !== 'aus') { K.aus(0.9 + Math.random()); klang.spiel('aus', { laut: 0.8 }) }
          } else {
            gesehen = Math.max(0, gesehen - dt * 0.7)
            if (t > naechst) { naechst = t + W.takt * (1 - 0.07 * an) * (auf ? 0.62 : 1); schritt(auf ? 0.95 : 0.8) }
          }
          stoffT.ort(ding.x, 0.2, ding.z)
          stoffT.laut(t - ding.ab < 0.4 ? 1.1 : 0, 0.12)
          if (W.abstand(ding.x, ding.z) < 0.95 && t - ding.ab > 0.1 && sp.frei) {
            const da = letzte
            W.gefangen(() => { sp.x = da ? da.sx : X(start[0]); sp.z = da ? da.sz : Zz(0); sp.vx = sp.vz = 0; setzen(); if (auf) offenAb = W.t })
          }
        }

        // alle vier brennen
        if (an === 4 && !auf) {
          auf = t
          offenAb = t
          ziel = null
          W.spaeter(0.9, () => klang.spiel('riegel', { ort: [ax, 1.2, az], laut: 2.6, hallig: 1, ref: 4 }))
          // und dann gehen sie wieder aus, eine nach der anderen
          kerzen.forEach((k, i) => W.spaeter(3.2 + i * 0.8, () => { k.an = false; klang.spiel('aus', { ort: [k.x, 1, k.z], laut: 2, hallig: 0.7, ref: 2 }) }))
          W.spaeter(6.6, () => { klang.spiel('hoch', { ort: [ax, 1, az], laut: 0.8, tempo: 1.3, hallig: 0.8, ref: 4 }); O.hebt = W.t; psperre.offen = true; O.angst = 0.5 })
          // eisenhände am boden zeigen wo es rausgeht
          const d = wege(...ausgang)
          let c = zelle(sp.x, sp.z)
          for (const c0 of alle) {
            if (c0[0] === ausgang[0] && c0[1] === ausgang[1]) continue
            const q = offen(...c0).sort((a, b) => d.get(id(a[0], a[1])) - d.get(id(b[0], b[1])))[0]
            zeiger.push([c0, Math.atan2(-(q[1] - c0[1]), q[0] - c0[0])])
          }
          const bild = tafel(0.95, 0.5, (x, b, hh) => { x.save(); x.translate(0.06, hh - 0.04); x.scale(0.00074, -0.00074); x.fill(HAND); x.restore() }, { leucht: 0.03 }), im = new THREE.InstancedMesh(bild.geometry, bild.material, zeiger.length)
          zeiger.forEach(([q, a], i) => { im.setMatrixAt(i, M.compose(P.set(X(q[0]), 0.004, Zz(q[1])), Q.setFromEuler(E.set(-Math.PI / 2, 0, -a, 'YXZ')), SK.setScalar(1))) })
          im.renderOrder = 1; im.receiveShadow = true; im.frustumCulled = false
          im.visible = false
          W.spaeter(6.6, () => im.visible = true)
          G.add(im)
        }
        if (O.hebt) { const u = weich(0, 2.6, t - O.hebt); platte.position.y = u * 2.62; kalt.material.opacity = u * 0.5; wind.laut(1.7 * u, 0.6) } else wind.laut(0.12)
        if (sp.z < az - 1.3) { W.stufe(3); W.gehZu('feld') }
      },
      klick() {
        const k = kerzen.find(k => !k.an && W.abstand(k.x, k.z) < 1.35 && W.winkel(k.x, k.z) < 0.8)
        if (!k || auf || K.kraft < 0.25) return
        k.an = true
        an++
        letzte = { sx: sp.x, sz: sp.z }
        klang.spiel('an', { ort: [k.x, 0.95, k.z], laut: 2.2, hallig: 0.3 })
        klang.spiel('tick', { ort: [k.x, 0.8, k.z], laut: 0.5, tempo: 0.5, hallig: 1 })
        K.hell(5)
        return true
      },
      stand: () => an, raus: [ax, az - 1.6],
      gehoert(x, z) { if (!wach) return; ziel = [x, z]; wandern = 12; if (naechst > W.t + 0.45) naechst = W.t + 0.45 }
    }
    Object.assign(K.laune, { aus: [2.2, 5], glimm: [2.4, 4.6], fang: 0.5, klick: 6 })
    return O
  },

  // ---------------------------------------------------------------- 4. draußen

  feld(W, wie) {
    const { stoffe, form, tafel, sp, K, klang, bann, lampen, ding, S, THREE: T3 } = W
    const G = new THREE.Group(), h = new Haufen(stoffe), WZ = -56, spaet = !!wie.start
    h.kasten('erde', -45, -0.1, -95, 45, 0, 12, { seiten: 'o' })
    h.sperre(-45, 2, 45, 3); h.sperre(-9.5, -95, -9, 3); h.sperre(9, -95, 9.5, 3)
    h.bauen(G)
    const himmel = new THREE.Mesh(new THREE.CylinderGeometry(62, 62, 50, 40, 1, true), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { hell: { value: 1 } },
      vertexShader: 'varying float y; void main(){ y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying float y; uniform float hell; void main(){ gl_FragColor = vec4(mix(vec3(.0095, .0155, .031), vec3(.0002, .0003, .0008), smoothstep(0., 15., y)) * step(-1., y) * hell, 1.); }'
    }))
    himmel.frustumCulled = false
    himmel.renderOrder = -5
    G.add(himmel)

    // hunderte hände, alle im selben takt, auf lauter kerzen die nie gebrannt haben
    const w = wuerfel(404), hd = []
    for (let r = 0; r < 20; r++) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) hd.push({ x: s * (1.95 + i * 2.15 + (w() - 0.5) * 0.3), z: -5.5 - r * 2.05 + (w() - 0.5) * 0.3, y: 1.62 + w() * 0.2, w: Math.PI, n: 0.4, v: 0.7 + w() * 0.6, ab: 0 })
    const deine = hd.reduce((a, q) => Math.hypot(q.x - 1.95, q.z + 13.7) < Math.hypot(a.x - 1.95, a.z + 13.7) ? q : a)
    // die am weg sind fein und werfen schatten, der rest steht eh im finstern
    const stange = new THREE.CylinderGeometry(0.045, 0.06, 1, 10).translate(0, 0.5, 0), reihen = [[form.hand, true], [form.handGrob, false]].map(([geo, nah]) => {
      const n = hd.filter(q => (Math.abs(q.x) < 3) === nah).length, l = { hand: viele(geo, stoffe.eisen, n, G), stange: viele(stange, stoffe.eisen, n, G), tot: [0, 1].map(k => viele(form.stummel[k], stoffe.wachs, n, G)), n: 0 }
      for (const m of [l.hand, l.stange, ...l.tot]) m.castShadow = nah
      l.tot.forEach(m => m.count = 0)
      // den schatten wirft die grobe hand, die feine wär sechsmal zu zeichnen
      if (nah) { l.hand.castShadow = false; l.wurf = viele(form.handGrob, stoffe.schatten, n, G) }
      return l
    })
    hd.forEach((q, i) => {
      const l = q.reihe = reihen[Math.abs(q.x) < 3 ? 0 : 1], k = i % 2
      q.i = l.n++
      l.stange.setMatrixAt(q.i, M.compose(P.set(q.x, 0, q.z), Q.identity(), SK.set(1, q.y, 1)))
      l.tot[k].setMatrixAt(l.tot[k].count++, M.compose(P.set(q.x, 0, q.z - 0.8), Q.setFromEuler(E.set(0, w() * 6, 0)), SK.set(4.6, k ? 8.5 : 5.8, 4.6)))
      if (Math.abs(q.x) < 3) h.sperre(q.x - 0.12, q.z - 1.02, q.x + 0.12, q.z + 0.1, true)
    })

    const boden = (was, z, b = 2.4, hh = 0.8, x = 0, o = {}) => { const t = tafel(b, hh, was, { leucht: 0.02, alt: 0.75, ...o }); t.rotation.x = -Math.PI / 2; t.position.set(x, 0.006, z); G.add(t); return t }
    boden(zeilen(TX.feld1, [0.27]), -7.5, 2.6, 0.9)
    boden(zeilen(TX.feldDeiner, [0.32, 0.17], { takt: nullen(bann.takt || 1000) }), deine.z + 1.05, 1.5, 0.8, 1.05)
    boden(zeilen(TX.feld2, [0.3]), -17.5)
    boden(zeilen(TX.feld3, [0.3]), -23.5, 2.6, 1)
    const kehr = boden(zeilen(TX.feldNicht, [0.32]), -39.5)
    kehr.visible = spaet
    // echt mitgezählt
    const gegangen = boden([], -46.5, 2.6, 0.7)
    boden(zeilen(TX.feldHand, [0.36]), -49.6)

    // die rückseite von der wand. man hat sie immer nur von vorne gesehen
    const wand = new THREE.Group(), wh = new Haufen(stoffe), BR = 9
    wh.kasten('brett', -BR, 0, -0.09, BR, 5.6, -0.05, { seiten: 'vo' }).kasten('putz', -BR, 0, -0.13, BR, 5.6, -0.09, { seiten: 'hlro' })
    for (let x = -BR; x <= BR; x += 1.5) if (Math.abs(x) > 0.2) wh.kasten('holz', x - 0.045, 0, -0.05, x + 0.045, 5.6, 0.05)
    for (const y of [0.04, 2.6, 5.4]) wh.kasten('holz', -BR, y, -0.05, BR, y + 0.09, 0.035)
    wh.bauen(wand)
    for (const x of [-4.5, 4.5]) { const m = netz(new THREE.BoxGeometry(0.08, 4.6, 0.08), stoffe.holz, wand, x, 1.95, 1.05); m.rotation.x = -0.47 }
    const ritzen = new THREE.MeshBasicMaterial({ color: 0xffa04a, fog: false })
    for (const [x, y, b, l] of [[-3.72, 1.7, 0.006, 2.4], [-1.13, 3.7, 0.005, 1.5], [2.31, 1.2, 0.007, 1.9], [5.2, 2.2, 0.005, 2.8], [0.86, 4.2, 0.004, 1.9]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, l), ritzen); m.position.set(x, y, -0.046); wand.add(m) }
    const loch = new THREE.Mesh(new THREE.CircleGeometry(0.017, 20), ritzen), lochschein = schein(0xff9a45, 0.6, 0.6)
    loch.position.set(0, 1.6, -0.045); lochschein.position.set(0, 1.6, 0.02)
    wand.add(loch, lochschein)
    const seite = tafel(1.34, 0.6, zeilen(TX.wand, [0.2])), druecken = tafel(1.2, 0.5, zeilen(TX.druecken, [0.4]))
    seite.position.set(-0.77 * W.eng, 1.72, -0.044); druecken.position.set(0.77 * W.eng, 1.5, -0.044)
    seite.scale.setScalar(W.eng); druecken.scale.setScalar(W.eng)
    wand.add(seite, druecken)
    wand.position.set(0, 0, WZ)
    G.add(wand)
    const wsperre = h.sperre(-BR, WZ - 0.2, BR, WZ + 0.05)

    // und dahinter steht sie
    const echt = new THREE.Group(), ew = bauKerze(), ef = bauFlamme(5), es = schein(0xff8a35, 2.6, 0), eh = new Haufen(stoffe)
    const el = S.leuchter.clone(true)
    ew.gruppe.position.y = 2.55
    echt.add(el, ew.gruppe, ef.gruppe)
    echt.scale.setScalar(0.01)
    echt.position.set(0, 0.74, WZ - 1.75)
    eh.kasten('holz', -0.75, 0.7, WZ - 2.7, 0.75, 0.74, WZ - 1.55).kasten('diele', -9, 0.001, WZ - 24, 9, 0.004, WZ - 0.2, { seiten: 'o', dreh: true })
    for (const x of [-0.7, 0.64]) for (const z of [WZ - 2.65, WZ - 1.66]) eh.kasten('holz', x, 0, z, x + 0.06, 0.7, z + 0.06)
    const drueben = new THREE.Group()
    eh.bauen(drueben)
    drueben.add(echt, es)
    es.position.set(0, 0.95, WZ - 1.75)
    const pub = viele(form.sitz, stoffe.tuch, 30, drueben), pst = viele(form.sessel, stoffe.holz, 60, drueben)
    { let q = 0, f = 0; const v = wuerfel(9), leute = klemm(W.welt.n + 6, 6, 30); for (let r = 0; r < 6; r++) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (1.04 + i * 0.71), z = WZ - 5.4 - r * 1.42; stellen(pst, q++, x, 0, z, 0); if (f < leute && v() < 0.62) stellen(pub, f++, x, 0, z, 0) } pst.count = q; pub.count = f }
    drueben.visible = false
    G.add(drueben)

    // wer durchs loch schaut sieht die echte, live
    const auge = new THREE.PerspectiveCamera(62, 1, 1, 1500), gucker = new THREE.Group()
    { const m = new THREE.InstancedMesh(form.sitz, stoffe.tuch, 14), v = wuerfel(31); m.frustumCulled = false; for (let i = 0; i < 14; i++) m.setMatrixAt(i, M.compose(P.set((v() - 0.5) * 420, -74, 210 + Math.floor(i / 5) * 95 + v() * 20), Q.setFromEuler(E.set(0, Math.PI + (v() - 0.5) * 0.15, 0)), SK.setScalar(100))); gucker.add(m); const l = new THREE.PointLight(0xff8a3a, 0, 0, 1.1); l.position.set(0, 25, 90); gucker.add(l); gucker.licht = l }

    const windL = klang.schleife('oedwind'), murmel = klang.schleife('murmel', { ort: [0, 1.6, WZ - 2], tief: 620, ref: 3, roll: 0.9 })
    let phase = spaet ? 4 : 0, ab = 0, schlag = W.t + 1, puls = 0, tw = 0, geschoben = 0, fall = 0, musik = null, blick = 0, ruhe = 0, flackerte = 0
    if (spaet) for (const q of hd) { q.w = Math.atan2(-q.x, -46 - q.z); q.n = 0.02 }

    const O = {
      gruppe: G, sperren: h.sperren, start: { x: 0, z: 0.5, gier: 0 }, hall: [2.2, 0.16], boden: 'e', loops: [windL, murmel],
      nacht: 0.05, drohn: 0.55, fluestern: 0, nachhall: 0.3, angst: 0.1, hell: 12, nebel: 0.032,
      fertig: () => fall ? W.t - fall > 14.6 : true,
      tick(dt, t) {
        himmel.position.set(sp.x, 0, sp.z)
        if (sp.z > -45.6 && sp.gesamt > 60) gegangen.mal(zeilen(TX.feldSchritte, [0.36], { schritte: nullen(sp.gesamt + Math.round((sp.z + 46.5) / 0.74)) }))
        const e = W.echt()

        // 0: sie klicken. 1: auf einmal nicht mehr. 2: sie zeigen auf dich. 3: sie zeigen hinter dich. 4: ruhe
        if (phase === 0 && sp.z < -26.5) { phase = 1; ab = t; klang.stille(7, 5) ; ruhe = 1 }
        if (phase === 1 && t - ab > 5.6) { phase = 2; ab = t; klang.spiel('hoch', { laut: 1.25, hallig: 0.6 }); hd.forEach(q => q.ab = t + Math.random() * 0.9 + W.abstand(q.x, q.z) * 0.05); O.angst = 0.5; K.aus(1.4) }
        if (phase === 2 && sp.z < -36 && t - ab > 4) {
          phase = 3; ab = t; kehr.visible = true
          klang.spiel('hoch', { laut: 0.9, tempo: 1.35, hallig: 0.6 })
          hd.forEach(q => q.ab = t + Math.random() * 0.3)
          K.aus(1.5)
          ding.setz(sp.x * 0.5, sp.z + 3.4)
          tw = t + 2
        }
        if (phase === 3 && sp.z < -49 && !W.sieht(ding.x, ding.z, 9)) { phase = 4; ab = t; ding.weg(); O.angst = 0; hd.forEach(q => q.ab = t + Math.random() * 1.5) }
        if (phase === 4 && !O.st4 && sp.z < -46) { O.st4 = true; W.stufe(4) }

        // der takt. deine hört als letzte auf
        if (t > schlag) {
          schlag += W.takt
          if (schlag < t) schlag = t + W.takt
          if (phase === 0) { puls = 1; const l = [...hd].sort((a, b) => W.abstand(a.x, a.z) - W.abstand(b.x, b.z)); for (const [i, q] of [l[0], l[2], l[7], l[16]].entries()) klang.spiel('tick', { ort: [q.x, 1, q.z - 0.8], laut: 1.1, tempo: 0.82 + i * 0.05, in: i * 0.006, hallig: 0.8, ref: 1.8 }) }
          else if (phase === 1 && t - ab < 4.2) { deine.p = 1; klang.spiel('tick', { ort: [deine.x, 1, deine.z - 0.9], laut: 2.6, tempo: 0.86, hallig: 0.8, ref: 2.5 }) }
        }
        puls *= Math.exp(-dt * 9)
        if (deine.p) deine.p *= Math.exp(-dt * 9)
        const hx = phase === 3 ? ding.x : sp.x, hz = phase === 3 ? ding.z : sp.z
        hd.forEach(q => {
          if (phase < 2) { q.w = Math.PI; q.n = 0.42 + 0.4 * (phase === 0 ? puls : q === deine ? q.p || 0 : 0) }
          else {
            const u = klemm((t - q.ab) * 0.42 * q.v), ruhig = phase === 4 && !spaet
            const zw = ruhig ? Math.PI : Math.atan2(hx - q.x, hz - q.z), zn = ruhig ? 0.9 : Math.atan2(q.y - (phase === 3 ? 1.7 : 1), Math.hypot(hx - q.x, hz - q.z))
            if (u > 0) { const f = 1 - Math.exp(-dt * mix(0.6, phase === 3 ? 7 : 3.2, u)); q.w += dreh(zw, q.w) * f; q.n += (zn - q.n) * f }
          }
          stellen(q.reihe.hand, q.i, q.x, q.y, q.z, q.w, q.n, 1.1)
          if (q.reihe.wurf) stellen(q.reihe.wurf, q.i, q.x, q.y, q.z, q.w, q.n, 1.1)
        })

        // es geht hinter dir. schaust du hin steht es
        if (phase === 3 && ding.da && t > tw) {
          if (W.sieht(ding.x, ding.z, 9)) { tw = t + 0.3; blick += dt; if (blick > 2) { blick = 0; K.aus(1.2) } }
          else {
            tw = t + W.takt * 0.8
            const d = W.abstand(ding.x, ding.z), soll = sp.steht > 5 ? Math.max(0.6, d - 0.55) : 2.7
            if (d > soll + 0.2) { const l = (d - soll) / d; ding.schaut(sp.x, sp.z); ding.schritt(ding.x + (sp.x - ding.x) * l, ding.z + (sp.z - ding.z) * l) } else ding.klick(0.7)
          }
          if (W.abstand(ding.x, ding.z) < 0.95 && sp.frei) W.gefangen(() => { sp.x = 0; sp.z = -34; sp.gier = 0; phase = 2; ab = W.t - 9 })
        }

        windL.laut(phase === 1 ? 0 : 0.75 + 0.25 * Math.sin(t * 0.3), 0.5)
        W.wind = (phase === 1 ? 0 : 0.25 + 0.3 * Math.sin(t * 0.37) * Math.sin(t * 0.91))
        const nah = weich(-38, WZ + 1, sp.z)
        murmel.laut(nah * 1.7, 1); murmel.tief(500 + 900 * nah * nah)
        const brennt = e > 0 ? 1 : 0.12
        ritzen.color.setRGB(1.5 * brennt, 0.72 * brennt, 0.26 * brennt)
        lochschein.material.opacity = 0.55 * brennt + flackerte
        flackerte *= Math.exp(-dt * 4)

        // hier wird sie ruhig, zum ersten mal
        if (phase === 4 && sp.z < -48 && !fall) K.fest = 0.72 + 0.05 * Math.sin(t * 3)

        // durchs astloch
        const beim = !fall && W.abstand(0, WZ) < 0.62 && W.winkel(0, WZ - 0.6) < 0.6
        O.gl = klemm((O.gl || 0) + (beim ? dt * 1.7 : -dt * 3))
        O.loch = O.gl > 0.5 ? 0.12 + 0.3 * weich(0.5, 1, O.gl) : 0
        O.guckloch = O.gl > 0.5 ? durchs : null

        if (fall) finale(t - fall, dt, e)
      },
      klick() {
        if (fall || sp.z > WZ + 2.6 || phase !== 4) return
        geschoben++
        klang.spiel('knacks', { ort: [sp.x, 1.3, WZ], laut: 2.6, tempo: 0.5 + geschoben * 0.08, hallig: 0.5 })
        klang.spiel('tuer', { ort: [sp.x, 1.3, WZ], laut: 1.1, tempo: 0.62, hallig: 0.4 })
        wand.rotation.x = -0.018 * geschoben
        if (geschoben > 2) { fall = W.t; sp.frei = false; O.x0 = sp.x; O.z0 = sp.z; O.g0 = sp.gier; O.n0 = sp.nick; wsperre.offen = true; drueben.visible = true; klang.spiel('faellt', { ort: [0, 1, WZ - 3], laut: 1.6, hallig: 0.6, ref: 4 }); musik = klang.musik('heim', 0.95) }
        return true
      },
      echterKlick() { flackerte = 0.6; if (sp.z < -30) klang.spiel('maus', { ort: [0, 1.5, WZ - 1.8], laut: 2.2, tief: 1400, hallig: 0.3, ref: 3 }) },
      echtesKlopfen() { if (sp.z < -44) klang.spiel('poch', { ort: [1, 1.8, WZ], laut: 2.5, hallig: 0.5 }) },
      ende() { S.szene.remove(gucker) }
    }

    function durchs() {
      const e = W.echt(), k = e > 0 ? 1 : 0, w0 = k ? Math.max(0.02, e / W.welt.d) : 0
      if (!gucker.parent) S.szene.add(gucker)
      S.kerze.setz(w0)
      const y = S.kerze.dochtY(), t = W.t
      S.flamme.gruppe.position.set(0.12, y - 0.32, 0.04)
      S.flamme.setz(k * (1 + 0.05 * Math.sin(t * 9) + flackerte * 0.5), t, 0.05 * Math.sin(t))
      S.kerze.glut(k); S.kerze.ember(k ? 0.6 : 0)
      S.licht.position.set(0.1, y + 1.7, 0.1); S.licht.intensity = k * 520 * (1 + flackerte); S.licht.shadow.needsUpdate = true
      S.licht.color.setRGB(1, 0.33, 0.075)
      S.rest.intensity = k * 0.4; S.mond.intensity = k ? 0 : 0.7
      S.szene.environmentIntensity = k ? 0.32 : 0.05
      gucker.licht.intensity = k ? 55 : 0
      auge.aspect = W.kamera.aspect
      auge.position.set(Math.sin(t * 0.6) * 0.25, 19, -12.2)
      auge.lookAt(0, mix(y + 2, 9, 0.35), 8)
      auge.updateProjectionMatrix()
      return [S.szene, auge]
    }

    // sie fällt um, und du gibst die flamme zurück. ist die echte grad aus bleibt sie aus, das hier ist nur für dich
    function finale(u, dt, e) {
      const q = klemm(u / 1.7)
      wand.rotation.x = -0.054 - (Math.PI / 2 - 0.054) * q * q * q
      if (u > 1.7) wand.visible = false
      himmel.material.uniforms.hell.value = 1 - weich(0.5, 3, u)
      const g = weich(2.2, 9.5, u)
      sp.x = mix(O.x0, 0, weich(1.5, 6, u)); sp.z = mix(O.z0, WZ - 1.02, g)
      sp.gier = O.g0 - dreh(O.g0, 0) * weich(0.6, 4, u); sp.nick = mix(O.n0, -0.42, weich(4, 9.5, u))
      sp.hoch = 1.62 - 0.12 * weich(8, 11, u)
      sp.geht = g > 0.01 && g < 0.99 ? 0.55 : 0
      if (sp.geht) { sp.weg += dt * 0.75; if (sp.weg > 0.74) { sp.weg -= 0.74; klang.spiel('d' + (1 + Math.floor(Math.random() * 6)), { ort: [sp.x, 0, sp.z], laut: 0.4 }) } }
      K.fest = 0.85
      const da = weich(11.8, 12.6, u), an = e > 0 ? 1 : 0, hoch = an ? e / W.welt.d : 0.02
      ew.setz(hoch)
      ef.gruppe.position.set(0.12, ew.dochtY() - 0.32, 0.04)
      ef.setz(an * (1 + da * 0.5), W.t, 0, da * weich(13.4, 12.2, u) * 1.6)
      ef.schein.visible = false
      ew.glut(an)
      es.material.opacity = an * 0.4 + da * 0.5
      es.position.y = 0.75 + ew.dochtY() * 0.01
      lampen[0].position.set(0, 0.95 + hoch * 0.1, WZ - 1.7)
      lampen[0].distance = 0; lampen[0].decay = 1.5
      lampen[0].intensity = (an * 3.4 + da * 9) * weich(0.6, 2.4, u)
      murmel.laut(2.2 * weich(13, 9, u)); murmel.tief(4000)
      if (u > 10.6 && !O.heim) { O.heim = true; W.heimgehen() }
      O.glut = weich(12.3, 14.6, u)
      if (u > 14.8) W.raus('heim')
      O.halter = g0 => {
        const k = weich(9.6, 12, u)
        g0.position.lerp(P.set(0.018, -0.09, -0.66), k)
        g0.rotation.z += k * 0.34
      }
    }
    return O
  }
}

const Q0 = new THREE.Vector3()
const kameraFov = W => W.kamera.aspect < 0.8 ? 78 : 68
