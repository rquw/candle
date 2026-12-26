import * as THREE from './lib/three.js'
import { klemm, mix, weich, bauFlamme } from './szene.js'
import { bauSchachtel, bauHolz, B, T, LANG } from './schachtel.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const GRIFF = 2.6                                     // da hält man das holz
const RICHT = V(0.16, 0.06, 0.985).normalize()        // vom kopf weg, im system der schachtel
const TRAGEN = V(0.36, -0.72, 0.6).normalize()        // brennend, vom kopf weg, im raum
const AMDOCHT = V(0.66, 0.3, 0.68).normalize()        // beim docht von oben, sonst steckt es im wachs
const VORNE = T / 2 + 0.17                            // hier berührt der kopf die reibfläche
const glocke = (x, m, b) => Math.exp(-(((x - m) / b) ** 2))

export function bauStreichen({ szene, kamera, funken, rauch, ton, melde }) {
  const kasten = bauSchachtel(szene)
  const holz = bauHolz(szene)
  const flamme = bauFlamme(9.1)
  szene.add(flamme.gruppe)

  let modus = 'weg', da = 0, zeit = 0, seit = 0
  let hoelzer = 20, rest = 5, nach = 0, takt = 30e3   // nach = wann das nächste hölzl kommt
  let finger = null                                   // { x, y, t } in pixel
  let schonmal = false, hektisch = 0
  const kopf = V(0, -20, 40), dir = RICHT.clone(), tempo = V(0, 0, 0)
  const ruhe = V(-0.9, 0.16, VORNE + 0.6 + GRIFF)
  let strich = null, letzt = null, druckJetzt = 0, vJetzt = 0
  let blitz = 0, glimm = 0
  let feuer = null, geist = null
  const fallend = []

  const strahl = new THREE.Raycaster(), ndc = new THREE.Vector2(), ebene = new THREE.Plane(), tmp = V(0, 0, 0)
  const blick = (px, py) => { ndc.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2); strahl.setFromCamera(ndc, kamera); return strahl.ray }

  // finger -> griffpunkt im system der schachtel
  function griffLokal(px, py) {
    const n = V(0, 1, 0).applyQuaternion(kasten.g.quaternion)
    ebene.setFromNormalAndCoplanarPoint(n, kasten.g.localToWorld(V(0, RICHT.y * GRIFF, 0)))
    const p = blick(px, py).intersectPlane(ebene, V(0, 0, 0))
    return p ? kasten.g.worldToLocal(p) : null
  }

  function beruehrt(px, py) {
    const g = griffLokal(px, py)
    if (!g) return null
    const x = g.x - RICHT.x * GRIFF, z = g.z - RICHT.z * GRIFF
    const tief = VORNE + 0.22 - z
    return { x, z, an: tief > 0 && tief < 3.4 && Math.abs(x) < B / 2 - 0.05, druck: klemm(tief / 1.9) }
  }

  // ---- strich mitschreiben ----

  function punkt(px, py, t) {
    if (modus !== 'bereit') return
    const b = beruehrt(px, py)
    if (!b) return strichEnde()
    if (letzt && t > letzt.t) {
      const v = Math.abs(b.x - letzt.x) / (t - letzt.t) * 1000
      vJetzt += (v - vJetzt) * klemm((t - letzt.t) / 28)
    }
    letzt = { x: b.x, t }
    if (!b.an) { strichEnde(); druckJetzt = 0; return }
    druckJetzt = b.druck
    if (!strich) strich = { p: [], r: 0, rand: b.x }
    const p = strich.p
    if (p.length) {
      const dx = b.x - p[p.length - 1][1]
      if (!strich.r && Math.abs(b.x - p[0][1]) > 0.15) strich.r = Math.sign(b.x - p[0][1])
      // umgedreht = neuer strich
      if (strich.r && dx * strich.r < 0 && (strich.rand - b.x) * strich.r > 0.3) { strichEnde(); strich = { p: [], r: 0, rand: b.x } }
    }
    if (strich.r === 0 || (b.x - strich.rand) * strich.r > 0) strich.rand = b.x
    if (strich.p.length < 88) strich.p.push([Math.round(t * 10) / 10, Math.round(b.x * 1000) / 1000, Math.round(b.druck * 100) / 100])
  }

  function strichEnde() {
    const s = strich
    strich = null
    if (!s || s.p.length < 4) return
    // stehen bleiben am anfang und ende zählt nicht
    let a = 0, e = s.p.length - 1
    while (a < e - 3 && Math.abs(s.p[a + 1][1] - s.p[a][1]) < 0.004) a++
    while (e > a + 3 && Math.abs(s.p[e][1] - s.p[e - 1][1]) < 0.004) e--
    const p = s.p.slice(a, e + 1), t0 = p[0][0]
    if (Math.abs(p.at(-1)[1] - p[0][1]) < 0.8) return
    kasten.kratzer(p[0][1], p.at(-1)[1], p.reduce((q, x) => q + x[2], 0) / p.length)
    schonmal = true
    melde.strich(p.map(q => [Math.round((q[0] - t0) * 10) / 10, q[1], q[2]]))
  }

  // ---- was der server dazu sagt ----

  function ergebnis(e) {
    if (e.art === 'feuer') return zuenden(e.brennt, e.schon)
    // immer nur zack zack? dann nochmal vorzeigen
    hektisch = e.art === 'rutscht' ? hektisch + 1 : 0
    if (hektisch > 3) { schonmal = false; hektisch = 0 }
    if (modus !== 'bereit') return
    if (e.art === 'zischt') {     // guter strich, war halt nix. der kopf glost kurz, aber keine flamme
      glimm = 0.4 + e.guete * 0.6
      ton.spiel('zisch', { laut: 0.2 + e.guete * 0.3, tempo: 0.95 + Math.random() * 0.2 })
      for (let i = 0; i < 4; i++) rauch.los(kopf.x, kopf.y + 0.2, kopf.z, 0.5 + Math.random() * 0.5, 0.3)
      sprueh(24, 46)
    }
    if (e.art === 'funkt') { rauch.los(kopf.x, kopf.y + 0.2, kopf.z, 0.35, 0.22); sprueh(6, 26) }
    holz.abnutzung(1 - (e.leer ? 0 : rest) / 5)
    if (e.leer) { modus = 'leergerieben'; seit = zeit }
  }

  function sprueh(n, v) { for (let i = 0; i < n; i++) funken.los(kopf.x, kopf.y, kopf.z, 0, v * 0.5, v * 0.3, v * 1.6, 0.55, 0.022) }

  // ---- feuer! ----

  function zuenden(dauer, schon = 0) {
    if (modus === 'feuer') return
    if (modus !== 'bereit') { fallend.length = 0; holz.frisch(); holz.g.visible = true }
    modus = 'feuer'; seit = zeit - schon
    geist = null
    glimm = 0
    feuer = { dauer, docht: 0, y0: finger ? finger.y : null, start: griffWelt(), gesendet: 0, versatz: [0, 0], nah: 0 }
    blitz = 1
    ton.spiel('zuend', { laut: 1.1 })
    ton.brennen(1)
    sprueh(70, 60)
    for (let i = 0; i < 7; i++) rauch.los(kopf.x, kopf.y + 0.4, kopf.z, 0.8 + Math.random() * 0.8, 0.4, 3)
    navigator.vibrate?.([30, 40, 120])
  }
  const griffWelt = () => kopf.clone().addScaledVector(dir, GRIFF)

  function ausgegangen(warum) {
    if (!feuer) return
    feuer = null
    modus = 'verkohlt'; seit = zeit
    ton.spiel('aus', { laut: 0.8 })
    ton.brennen(0)
    for (let i = 0; i < 8; i++) rauch.los(kopf.x + (Math.random() - 0.5) * 0.4, kopf.y + 0.3, kopf.z, 0.5 + Math.random() * 0.6, 0.34, 3)
    if (warum !== 'server') melde.weg()
  }

  function neuesHolz() {
    if (hoelzer < 1) { modus = 'leer'; holz.g.visible = false; return }
    holz.frisch()
    glimm = 0
    holz.abnutzung(1 - rest / 5)
    holz.g.visible = true
    modus = 'kommt'; seit = zeit
    strich = null
    ton.spiel('holz', { laut: 0.4, tempo: 0.95 + Math.random() * 0.15 })
  }

  // ---- jedes bild ----

  const ziel = V(0, 0, 0), zielDir = V(0, 0, 0), alt = V(0, 0, 0), griff = V(0, 0, 0)

  function tick(dt, t, { docht, an, zuschauen }) {
    zeit = t
    const sichtbar = !an && !zuschauen && modus !== 'feuer'     // wenns brennt braucht man die schachtel nimmer
    da += ((sichtbar ? 1 : 0) - da) * (1 - Math.exp(-dt * (sichtbar ? 3.2 : 5)))
    if (sichtbar && modus === 'weg' && da > 0.05) { ton.spiel('schachtel', { laut: 0.8 }); neuesHolz() }
    if (an && modus !== 'weg' && modus !== 'fertig' && !feuer) modus = 'weg'

    // schachtel, wie wenn man sie in der hand hält
    const L = layout(), k = kasten.g
    k.visible = da > 0.01
    k.position.set(L.x + Math.sin(t * 0.7) * 0.05, L.y + Math.sin(t * 0.9 + 1) * 0.06 - (1 - weich(0, 1, da)) * 13, L.z)
    k.rotation.set(L.neig + Math.sin(t * 0.8) * 0.012, Math.sin(t * 0.5) * 0.02 - (1 - da) * 0.6, Math.sin(t * 0.6 + 2) * 0.012)
    k.updateMatrixWorld()
    kasten.offen(1.05 * weich(0.5, 1, da))

    alt.copy(kopf)
    let folge = 38
    if (modus === 'bereit' || modus === 'kommt' || modus === 'leergerieben') {
      let g = ruhe, druck = 0
      if (finger) { const q = griffLokal(finger.x, finger.y); if (q) g = q }
      else if (!schonmal && modus === 'bereit' && t - seit > 1.4) g = vorzeigen(t - seit - 1.4)
      ziel.copy(g).addScaledVector(RICHT, -GRIFF)
      ziel.y = 0
      const tief = VORNE - ziel.z
      if (tief > 0 && tief < 3.4 && Math.abs(ziel.x) < B / 2 + 0.1) {
        druck = klemm(tief / 1.9)
        ziel.z = VORNE
        ziel.x -= klemm(tempo.x * 0.011, -0.75, 0.75)         // reibung, der kopf hinkt nach
        folge = 70
      }
      if (modus === 'kommt') {
        const f = weich(0, 0.32, t - seit)
        ziel.lerpVectors(V(B / 2 + 1.6, 0.4, 0.5), ziel, f)
        if (t - seit > 0.32) modus = 'bereit', seit = t
        folge = 60
      }
      zielDir.copy(g).sub(ziel)
      if (zielDir.lengthSq() < 0.5) zielDir.copy(RICHT)
      zielDir.normalize().lerp(RICHT, 0.25).normalize()
      k.localToWorld(ziel)
      zielDir.applyQuaternion(k.quaternion)
      holz.u.biege.value += ((druck > 0 ? klemm(tempo.x * 0.02, -1, 1) * druck : 0) - holz.u.biege.value) * klemm(dt * 30)
      if (modus === 'leergerieben' && t - seit > 0.16) { fallend.push({ o: holz, v: V(9, 6, 10), w: V(2, 1, 3), rest: 0.34 }); modus = 'wechsel'; seit = t }
    }

    if (modus === 'feuer') tragen(dt, t, docht)
    if (modus === 'geist' && geist) { ziel.copy(geist.p); zielDir.lerpVectors(TRAGEN, AMDOCHT, weich(12, 2, geist.p.distanceTo(docht))).normalize(); folge = 9 }

    if (['bereit', 'kommt', 'leergerieben', 'feuer', 'geist'].includes(modus)) {
      const f = 1 - Math.exp(-dt * folge)
      if (da < 0.06 && modus !== 'geist' && modus !== 'feuer') kopf.copy(ziel)
      kopf.lerp(ziel, f)
      dir.lerp(zielDir, modus === 'feuer' ? 1 - Math.exp(-dt * 7) : f).normalize()
      holz.richt(kopf, dir)
      if (dt > 0) tempo.lerp(tmp.copy(kopf).sub(alt).divideScalar(dt), klemm(dt * 24))
    }

    // reiben
    const jetzt = performance.now(), ruckel = jetzt - (tick.vor ?? jetzt)     // auf lahmen geräten länger warten
    tick.vor = jetzt
    const still = letzt ? jetzt - letzt.t : 1e9
    const reibt = modus === 'bereit' && strich && strich.p.length > 1 && still < 70 + ruckel
    if (!reibt) vJetzt *= Math.exp(-dt * 14)
    if (strich && still > 110 + ruckel * 2) strichEnde()
    const v = reibt ? vJetzt : 0
    ton.kratzen(v, druckJetzt)
    const gut = glocke(v, 28, 17) * glocke(druckJetzt, 0.45, 0.6)
    if (v > 8) {
      let n = dt * (30 + 420 * gut)
      while (n > Math.random()) {
        n--
        const s = Math.sign(tempo.x) || 1
        funken.los(kopf.x, kopf.y - 0.05, kopf.z, s * v * (0.5 + Math.random()), 14 + Math.random() * 30, 10 + Math.random() * 22, 20, 0.3 + 0.35 * gut, 0.014 + 0.016 * gut)
      }
      if (Math.random() < dt * 9 * gut) rauch.los(kopf.x, kopf.y + 0.1, kopf.z, 0.3, 0.13, 1.4)
    }

    // was davonfliegt
    for (let i = fallend.length - 1; i >= 0; i--) {
      const f = fallend[i]
      f.rest -= dt
      f.v.y -= 260 * dt
      f.o.g.position.addScaledVector(f.v, dt)
      f.o.g.rotateX(f.w.x * dt); f.o.g.rotateY(f.w.y * dt); f.o.g.rotateZ(f.w.z * dt)
      if (f.rest <= 0) { f.o.g.visible = false; fallend.splice(i, 1) }
    }
    if ((modus === 'wechsel' && t - seit > 0.36) || (modus === 'verkohlt' && t - seit > 2.2)) {
      if (sichtbar) neuesHolz(); else modus = 'weg'
    }
    if (modus === 'verkohlt' && t - seit > 1.2 && !fallend.length && holz.g.visible) fallend.push({ o: holz, v: V(4, 3, 6), w: V(2, 1, 4), rest: 0.8 })
    if (modus === 'leer' && hoelzer > 0 && sichtbar) neuesHolz()
    if (modus === 'fertig') { fertigTick(dt, t) }
    if (modus === 'weg') holz.g.visible = false

    // licht und flamme am holz
    blitz *= Math.exp(-dt * 2.6)
    glimm *= Math.exp(-dt * 6)
    let kraft = 0, brand = -1
    if (feuer) {
      const b = (t - seit) / feuer.dauer
      brand = b * LANG * 0.8
      kraft = (0.35 + 0.65 * weich(0, 0.18, t - seit)) * (1 - 0.3 * weich(0.9, 1, b))
    } else if (modus === 'geist') { brand = klemm((t - seit) / brennt) * LANG * 0.8; kraft = 1 }
    else if (modus === 'fertig') { brand = holz.u.kohle.value; kraft = fertig.kraft }
    if (modus === 'feuer' || modus === 'geist') holz.u.kohle.value = brand
    if (modus === 'verkohlt') holz.u.glut.value *= Math.exp(-dt * 1.3)
    else if (kraft > 0) holz.u.glut.value = 1
    else { holz.u.kohle.value = glimm > 0.02 ? -0.12 : -1; holz.u.glut.value = glimm }
    const f = holz.g.localToWorld(tmp.set(0, 0, Math.max(0.1, brand)))
    flamme.gruppe.position.copy(f)
    const wind = klemm(-tempo.x * 0.035, -0.9, 0.9)
    flamme.setz(kraft * (feuer || modus === 'geist' ? 0.62 : 0.4), t * 1.25 + 40, wind, blitz * 1.4)
    flamme.gruppe.scale.setScalar(1 + blitz * 0.7)

    const hell = Math.max(v > 8 ? gut * (0.35 + Math.random() * 0.5) : 0, glimm * 0.12, kraft * (feuer || modus === 'geist' || modus === 'fertig' ? 0.8 : 0) + blitz * 1.4)
    return { hell, x: f.x, y: f.y + 0.9 * kraft + 0.15, z: f.z + 0.2 }
  }

  // zeigt einmal vor wies geht, bis man selber hingreift
  function vorzeigen(z) {
    z %= 3.4
    const p = ruhe.clone(), a = V(-2.1, 0.16, VORNE + GRIFF - 0.35), b = V(2.0, 0.16, VORNE + GRIFF - 0.35), h = V(2.4, 0.16, VORNE + GRIFF + 1.4)
    if (z < 0.6) return p.lerp(a, weich(0, 0.6, z))
    if (z < 0.84) { if (z > 0.66) funken.los(kopf.x, kopf.y, kopf.z, 16, 18, 14, 16, 0.3, 0.016); return a.lerp(b, (z - 0.6) / 0.24) }
    if (z < 1.2) return b.lerp(h, weich(0.84, 1.2, z))
    return h.lerp(p, weich(1.2, 2, z))
  }

  let fertig = { kraft: 0 }, brennt = 30

  function tragen(dt, t, docht) {
    const b = (t - seit) / feuer.dauer
    if (b >= 1) return ausgegangen()
    // je weiter der finger rauf geht, desto weiter weg vom gesicht ist das holz
    const dy = projY(griff.copy(docht).addScaledVector(AMDOCHT, GRIFF)), start = feuer.y0 ?? innerHeight * 0.88
    const g = feuer.start.clone()
    if (finger) {
      if (!feuer.vor) {     // frisch hingegriffen, holz soll nicht zum finger springen
        const q = tmp.copy(feuer.griff ?? feuer.start).project(kamera)
        feuer.versatz = [(q.x + 1) / 2 * innerWidth - finger.x, (1 - q.y) / 2 * innerHeight - finger.y]
        feuer.vor = [finger.x, finger.y]
      }
      const u = Math.hypot(finger.x - feuer.vor[0], finger.y - feuer.vor[1]) / innerHeight / dt
      feuer.vor = [finger.x, finger.y]
      const weg = Math.exp(-dt * Math.min(5, u * 6))
      feuer.versatz[0] *= weg; feuer.versatz[1] *= weg
      const fx = finger.x + feuer.versatz[0], fy = finger.y + feuer.versatz[1]
      feuer.y0 ??= fy
      const s = weich(0, 1, klemm((start - fy) / Math.max(60, start - dy)))
      const z = mix(feuer.start.z, docht.z + AMDOCHT.z * GRIFF, s)
      feuer.nah = weich(0.3, 1, s)
      ebene.set(V(0, 0, 1), -z)
      blick(fx, fy).intersectPlane(ebene, g)
      feuer.griff = g.clone()
    } else {
      feuer.vor = null
      if (feuer.griff) g.copy(feuer.griff)
    }
    zielDir.lerpVectors(TRAGEN, AMDOCHT, feuer.nah).normalize()
    ziel.copy(g).addScaledVector(zielDir, -GRIFF)

    // die flamme sitzt nicht am kopf sondern da wo es grad brennt. in der nähe vom docht zieht es sie hin
    const vorn = Math.max(0.1, b * LANG * 0.8), hin = griff.copy(ziel).addScaledVector(zielDir, vorn)
    hin.y += 0.3
    const zug = weich(2.9, 1.1, Math.hypot(hin.x - docht.x, hin.y - docht.y)) * weich(7, 3, Math.abs(hin.z - docht.z)) * 0.92
    ziel.addScaledVector(hin.sub(docht), -zug)

    const spitze = holz.g.localToWorld(V(0, 0, vorn))
    const ab = Math.hypot(spitze.x - docht.x, spitze.y + 0.3 - docht.y), abz = Math.abs(spitze.z - docht.z)
    feuer.docht = ab < 0.9 && abz < 1.6 ? feuer.docht + dt : Math.max(0, feuer.docht - dt)
    if (feuer.docht > 0.25) {
      melde.docht()
      fertig = { kraft: 1 }
      feuer = null
      modus = 'fertig'; seit = t
      return
    }
    if (t - feuer.gesendet > 0.075) { feuer.gesendet = t; melde.hand(spitze.x, spitze.y, spitze.z) }
  }

  // kerze brennt, holz ausschütteln und weg damit
  function fertigTick(dt, t) {
    const z = t - seit
    if (z < 0.5) return
    kopf.x += 14 * dt * weich(0.5, 1.2, z); kopf.y -= 7 * dt * weich(0.5, 1.2, z)
    if (z > 0.9 && z < 1.35) kopf.x += Math.sin(z * 60) * 0.3
    holz.richt(kopf, dir)
    fertig.kraft *= z > 1 ? Math.exp(-dt * 9) : 1
    if (z > 1 && !fertig.aus) { fertig.aus = 1; ton.brennen(0); for (let i = 0; i < 5; i++) rauch.los(kopf.x, kopf.y + 0.3, kopf.z, 0.5, 0.3, 2.4) }
    if (z > 1.5) kopf.y -= 40 * dt * (z - 1.5)
    if (z > 2.6) { modus = 'weg'; holz.g.visible = false }
  }

  const projY = p => (1 - tmp.copy(p).project(kamera).y) / 2 * innerHeight

  // schachtel so hinstellen dass sie auf jedem bildschirm passt
  function layout() {
    const tan = Math.tan(kamera.fov * Math.PI / 360), a = innerWidth / innerHeight
    const d = Math.max(25, B * 1.52 / (2 * tan * a))        // hochformat: über die ganze breite
    const w = kamera.rotation.x - Math.atan(tan * 0.42)
    return { x: -0.25, y: kamera.position.y + Math.sin(w) * d, z: kamera.position.z - Math.cos(w) * d, neig: 0.3 }
  }

  return {
    kasten, tick, ergebnis,
    get modus() { return modus },
    set brennt(x) { brennt = x },
    // sekunden bis das eigene holz abgebrannt ist
    get feuerRest() { return feuer ? Math.max(0, feuer.dauer - (zeit - seit)) : 0 },
    runter(x, y, t) { finger = { x, y, t }; letzt = null; vJetzt = 0; punkt(x, y, t) },
    zieh(x, y, t) { if (!finger) return; finger.x = x; finger.y = y; finger.t = t; punkt(x, y, t) },
    hoch() { strichEnde(); finger = null; druckJetzt = 0 },
    stand(m) {
      if (m.hoelzer == null) return
      hoelzer = m.hoelzer; rest = m.rest; nach = m.nach ?? 0; takt = m.takt ?? takt
      kasten.menge(hoelzer)
    },
    // sekunden bis zum nächsten hölzl, wenn die schachtel leer ist
    warten(jetzt) {
      while (nach && jetzt > nach + 300 && hoelzer < 20) { hoelzer++; nach += takt; kasten.menge(hoelzer) }
      return modus === 'leer' && nach ? Math.max(1, (nach - jetzt) / 1000) : 0
    },
    // jemand anderer hat feuer
    geist(p) {
      if (modus === 'feuer' || modus === 'fertig') return
      if (modus !== 'geist') { modus = 'geist'; seit = zeit; holz.frisch(); holz.g.visible = true; blitz = 0.8; geist = { p: V(9, 6, 26) }; kopf.copy(geist.p); dir.copy(TRAGEN); ton.brennen(0.6) }
      if (p) geist.p.set(...p)
    },
    geistWeg(gutGegangen) {
      if (modus !== 'geist') return
      if (gutGegangen) { fertig = { kraft: 1 }; modus = 'fertig'; seit = zeit } else { modus = 'verkohlt'; seit = zeit; ton.spiel('aus', { laut: 0.6 }); ton.brennen(0); for (let i = 0; i < 7; i++) rauch.los(kopf.x, kopf.y + 0.3, kopf.z, 0.6, 0.3, 3) }
    },
    feuerWeg() { ausgegangen('server') }
  }
}
