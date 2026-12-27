// die banlands. wer hier ist hat geschummelt
import { THREE, V, klemm, mix, weich, ladeStoffe, ladeTuch, ladeHand, stummel, sessel, bauTafeln, mondfleck, gewebe, schein } from './bau.js'
import { ladeKlang, bauKlang } from './klang.js'
import { bauFlamme, bauKerze } from '../szene.js'
import { ORTE } from './orte.js'
import { bauPost } from './post.js'
import { T } from './texte.js'

const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, grob = matchMedia('(pointer: coarse)').matches
const AUGE = 1.62, DICK = 0.27
const wackel = (t, a) => Math.sin(t * 11.3 + a) * Math.sin(t * 7.1 + a * 2) * 0.6 + Math.sin(t * 3.1 + a * 5) * 0.4

export async function bauBanlands({ S, r, leinwand, ton, schick, lade, poren, jetzt, uhr, bann }) {
  const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: lade('oede/stil.css') })
  document.head.append(css)
  const [fein, mittel] = grob ? [61, 41] : [121, 61]
  const [stoffe, roh, sitzF, sitzG, stehtF, stehtG, dingForm, hand, handGrob] = await Promise.all([ladeStoffe(lade, S), ladeKlang(lade), ladeTuch(lade, 'sitz_' + fein), ladeTuch(lade, 'sitz_' + mittel), ladeTuch(lade, 'steht_' + fein), ladeTuch(lade, 'steht_' + mittel), ladeTuch(lade, 'ding'), ladeHand(lade, 'hand'), ladeHand(lade, 'handk')])

  const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(70, 1, 0.03, 90)
  szene.fog = new THREE.FogExp2(0x000000, 0.085)
  szene.environment = S.szene.environment
  const vorn = new THREE.Scene(), vornKamera = new THREE.PerspectiveCamera(50, 1, 0.01, 5)      // die kerze in der hand, steckt so nie in der wand
  vorn.environment = S.szene.environment

  // ---- licht. anzahl bleibt immer gleich, sonst ruckelt es beim umbauen ----

  const licht = new THREE.PointLight(0xff9a45, 0, 0, 1.32)
  licht.castShadow = true
  licht.shadow.mapSize.setScalar(grob ? 512 : 1024)
  licht.shadow.camera.near = 0.06
  licht.shadow.camera.far = 16
  licht.shadow.bias = -0.0016
  licht.shadow.normalBias = 0.018
  licht.shadow.radius = 4
  licht.shadow.autoUpdate = false
  szene.add(licht)
  const lampen = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xff9a45, 0, 9, 1.8); szene.add(l); return l })
  const fuell = new THREE.PointLight(0xff9a45, 0, 4.5, 1.4)       // damit man vom ding auch oben was sieht
  const rest = new THREE.HemisphereLight(0x7d9bd8, 0x1c1a22, 0)
  szene.add(fuell, rest)

  // ---- kerze in der hand ----

  const halter = new THREE.Group(), wachs = bauKerze(), flamme = bauFlamme(1.3), gluehen = schein(0xff8a35, 0.5, 0)
  const leuchter = S.leuchter.clone(true)
  wachs.gruppe.position.y = 2.55
  halter.add(leuchter, wachs.gruppe, flamme.gruppe)
  halter.scale.setScalar(0.01)
  vorn.add(halter)
  const nahlicht = new THREE.PointLight(0xff9a45, 0, 0, 1.6), nahrest = new THREE.HemisphereLight(0x7d9bd8, 0x0a0a10, 0.02)
  vorn.add(nahlicht, nahrest)
  wachs.setz(0.42)

  const form = { sitz: sitzG, sitzF, steht: stehtG, stehtF, ding: dingForm, sessel: sessel(stoffe), hand, handGrob, stummel: [stummel(0.045, 0.13, 3), stummel(0.05, 0.085, 11), stummel(0.04, 0.16, 23)] }
  const griff = new THREE.Mesh(form.hand, Object.assign(stoffe.eisen.clone(), { metalness: 0.35 }))       // die holt sich die flamme
  griff.scale.setScalar(0.27)
  griff.visible = false
  vorn.add(griff)

  // ---- das leintuch von innen, falls man sich hinsetzt ----

  const decke = new THREE.Group(), D = { ziel: 0, da: 0, mond: 0, wer: 0 }
  {
    const g = new THREE.PlaneGeometry(3.4, 2.4, 120, 60), p = g.attributes.position
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k)
      // falten laufen vom scheitel nach unten auseinander
      const a = x / (1.5 - y * 0.62), f = Math.sin(a * 23 + Math.sin(y * 2.3) * 0.7) * 0.5 + Math.sin(a * 41 + y * 1.6 + 1) * 0.32 + Math.sin(a * 71 - y * 2.6) * 0.14 + Math.sin(y * 7 + x * 5) * 0.12
      p.setZ(k, 0.42 * x * x + 0.6 * weich(0.2, 1.1, y) ** 2 + (Math.abs(f) ** 0.8) * Math.sign(f) * mix(0.036, 0.012, weich(-0.7, 0.75, y)))
    }
    g.computeVertexNormals()
    const web = gewebe()
    web.repeat.set(11, 7.8)
    decke.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xe6dcc8, map: web, bumpMap: web, bumpScale: 0.6, roughness: 1, side: THREE.DoubleSide, dithering: true })))
    for (const wer of [false, true]) {
      // das fenster legt sich auf die falten
      const mond = mondfleck(wer)
      mond.repeat.set(3.4 / 0.72, 2.4 / 0.94)
      mond.offset.set(0.5 - mond.repeat.x * 0.468, 0.5 - mond.repeat.y * 0.51)
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: mond, alphaMap: web, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, color: new THREE.Color(0.045, 0.08, 0.165), opacity: 0 }))
      m.renderOrder = 3
      decke.add(m)
    }
    decke.visible = false
    vorn.add(decke)
  }
  function deckeTick(dt, t) {
    D.da += klemm(D.ziel - D.da, -dt * 2.6, dt * 1.15)
    decke.visible = D.da > 0
    if (!decke.visible) return
    const u = D.da * D.da * (3 - 2 * D.da), [, leer, voll] = decke.children
    decke.position.set(0, (1 - u) * 2.1, -0.8 - (1 - u) * 0.25)
    decke.rotation.x = (1 - u) * -0.5
    decke.scale.z = 1 + 0.12 * Math.sin(t * 1.55)          // geht mit dem atem mit
    leer.material.opacity += (D.mond * (1 - D.wer) - leer.material.opacity) * (1 - Math.exp(-dt * 1.4))
    voll.material.opacity += (D.mond * D.wer - voll.material.opacity) * (1 - Math.exp(-dt * 5))
  }

  // ---- was alle orte brauchen ----

  const sp = { x: 0, z: 0, gier: 0, nick: 0, hoch: AUGE, vx: 0, vz: 0, weg: 0, schritte: 0, gesamt: 0, steht: 0, geht: 0, frei: false, geduckt: 0 }
  const K = {
    kraft: 0, modus: 'aus', bis: 2, ab: 0, zz: false, naechst: 0, blitz: 0,
    laune: { aus: [1.6, 4.2], glimm: [3, 6.5], fang: 0.55, klick: 7, tot: false },
    aus(sek = 2) { this.modus = 'aus'; this.bis = W.t + sek },
    hell(sek) { this.modus = 'hell'; this.ab = W.t; this.bis = W.t + (sek ?? this.laune.klick) },
    fest: 0        // > 0: brennt ruhig, egal was ist
  }
  const W = {
    THREE, szene, kamera, stoffe, form, tafel: bauTafeln(poren), lampen, sp, K, S, bann, uhr, jetzt, lade, ruhig,
    welt: { n: 0, an: false, w: 0, d: 600, aus: jetzt(), t: jetzt(), hier: 1 },
    t: 0, dt: 0, runde: 1, klicks: 0, zaehlt: false, angst: 0, wind: 0, klang: null, ort: null, ding: null,
    takt: klemm(bann.takt || 1000, 620, 1500) / 1000, decke: D, will: false,
    get eng() { return klemm(kamera.aspect / 1.15, 0.56, 1) },        // am handy hochkant muss die schrift kleiner sein
    // wie lang die echte kerze noch hat, in sekunden
    echt() { const w = this.welt; return w.an ? Math.max(0, w.w * w.d - (jetzt() - w.t) / 1000) : 0 },
    abstand: (x, z) => Math.hypot(x - sp.x, z - sp.z),
    // winkel zwischen blickrichtung und dem punkt
    winkel(x, z) { const a = Math.atan2(-(x - sp.x), -(z - sp.z)) - sp.gier; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) },
    imBild(x, z, rand = 0) { return this.winkel(x, z) < Math.atan(Math.tan(kamera.fov * Math.PI / 360) * Math.max(1, kamera.aspect)) + 0.12 + rand },
    // sieht man es grad wirklich: hell genug, im bild und nix dazwischen
    sieht(x, z, weit = 7) { return K.kraft > 0.14 && this.abstand(x, z) < weit * (0.5 + 0.5 * K.kraft) && this.imBild(x, z) && this.frei(sp.x, sp.z, x, z) },
    frei(ax, az, bx, bz) {
      const dx = bx - ax, dz = bz - az
      for (const s of this.ort.sperren) {
        if (s.niedrig || s.offen) continue
        let a = 0, b = 1
        for (const [o, d, lo, hi] of [[ax, dx, s.x0, s.x1], [az, dz, s.z0, s.z1]]) {
          if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { a = 2; break } continue }
          const p = (lo - o) / d, q = (hi - o) / d
          a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q))
        }
        if (a < b) return false
      }
      return true
    },
    hinter(weit = 1.2, seite = 0) { return [sp.x + Math.sin(sp.gier) * weit + Math.cos(sp.gier) * seite, 1.6, sp.z + Math.cos(sp.gier) * weit - Math.sin(sp.gier) * seite] },
    spaeter(sek, f) { plan.push({ t: this.t + sek, f, ort: this.ort }) },
    stufe(n) { soll = Math.max(soll, n); schick('stufe', n) },
    brief: () => post.schreiben(), zeig: an => post.nah(an),
    gehZu, gefangen, heimgehen, raus
  }
  let plan = [], soll = bann.stufe || 0, ist = bann.stufe || 0, stufeUhr = 0, laeuft = false, schwarz = 1, schwarzZiel = 1, glut = 0, loch = 0

  // ---- das ding. dein autoklicker ----

  {
    const g = new THREE.Group(), stoff = stoffe.tuch.clone()
    stoff.color.set(0xa79f90)
    const k = new THREE.Mesh(dingForm, stoff), h = new THREE.Mesh(form.hand, stoffe.eisen)
    k.castShadow = h.castShadow = true
    h.scale.setScalar(0.46)
    h.position.set(0.17, 1.74, 0.72)
    g.add(k, h)
    g.visible = false
    szene.add(g)
    W.ding = {
      g, x: 0, z: 0, winkel: 0, da: false, ax: 0, az: 0, ab: -9, tipp: 0,
      setz(x, z, w) { this.x = this.ax = x; this.z = this.az = z; if (w != null) this.winkel = w; this.da = true },
      weg() { this.da = false },
      // ein klick, ein schritt. dazwischen steht es völlig still
      schritt(x, z, laut = 1) {
        this.ax = this.x; this.az = this.z; this.x = x; this.z = z; this.ab = W.t
        this.klick(laut)
      },
      klick(laut = 1) {
        this.tipp = 1
        W.klang.spiel('maus', { ort: [this.x, 1.7, this.z], laut: 1.9 * laut, tempo: 0.86, hallig: 0.9, ref: 1.4 })
      },
      schaut(x, z) { this.winkel = Math.atan2(x - this.x, z - this.z) },
      tick(dt) {
        g.visible = this.da
        if (!this.da) return
        const u = klemm((W.t - this.ab) / 0.13), e = 1 - (1 - u) ** 3
        g.position.set(mix(this.ax, this.x, e), 0, mix(this.az, this.z, e))
        const d = Math.atan2(Math.sin(this.winkel - g.rotation.y), Math.cos(this.winkel - g.rotation.y))
        g.rotation.y += d * (1 - Math.exp(-dt * 26))
        g.rotation.z = Math.sin(e * Math.PI) * 0.045
        this.tipp *= Math.exp(-dt * 13)
        h.rotation.x = 0.3 + this.tipp * 0.55
      }
    }
  }

  // ---- andere gebannte. die sind echt ----

  const andere = new Map()
  function andereSetzen(l) {
    for (const a of andere.values()) a.alt = true
    for (const [nr, x, z, gier, an] of l) {
      let a = andere.get(nr)
      if (!a) {
        const g = new THREE.Group(), k = new THREE.Mesh(stehtF, stoffe.tuch), f = bauFlamme(nr % 9), s = schein(0xff8a35, 1.5, 0)
        k.castShadow = true
        f.gruppe.scale.setScalar(0.011)
        f.gruppe.position.set(0, 1.2, 0.42); s.position.set(0, 1.24, 0.42)
        g.add(k, f.gruppe, s)
        g.position.set(x, 0, z)
        szene.add(g)
        andere.set(nr, a = { g, f, s, k: 0 })
      }
      Object.assign(a, { x, z, w: gier + Math.PI, an, alt: false })
    }
    for (const [nr, a] of andere) if (a.alt) { szene.remove(a.g); andere.delete(nr) }
  }
  function andereTick(dt) {
    for (const a of andere.values()) {
      const f = 1 - Math.exp(-dt * 6)
      a.g.position.x += (a.x - a.g.position.x) * f; a.g.position.z += (a.z - a.g.position.z) * f
      a.g.rotation.y += Math.atan2(Math.sin(a.w - a.g.rotation.y), Math.cos(a.w - a.g.rotation.y)) * f
      a.k += ((a.an ? 0.8 : 0) - a.k) * f
      a.f.setz(a.k * (1 + wackel(W.t, 3) * 0.1), W.t, 0)
      a.f.schein.visible = false
      a.s.material.opacity = a.k * 0.5
    }
  }

  // ---- orte wechseln ----

  let naechster = null
  function gehZu(name, wie = {}) {
    if (naechster) return
    naechster = { name, ab: W.t + (wie.sofort ? 0 : 0.35), wie }
    schwarzZiel = 1
    sp.frei = false
  }
  function umziehen({ name, wie }) {
    if (W.ort) {
      W.ort.ende?.()
      for (const l of W.ort.loops ?? []) l.weg(0.8)
      szene.remove(W.ort.gruppe)
      W.ort.gruppe.traverse(m => { if (m.isInstancedMesh) m.dispose(); if (m.weg) m.weg(); else if (m.geometry && !Object.values(form).flat().includes(m.geometry)) m.geometry.dispose() })
    }
    plan = plan.filter(p => p.immer)
    for (const l of lampen) { l.intensity = 0; l.distance = 9; l.color.set(0xff9a45); l.decay = 1.8 }
    W.ding.weg()
    andereSetzen([])
    Object.assign(K.laune, { aus: [1.6, 4.2], glimm: [3, 6.5], fang: 0.55, klick: 7, tot: false })
    Object.assign(D, { ziel: 0, da: 0, mond: 0, wer: 0 })
    K.fest = 0
    W.wind = 0; W.angst = 0
    const o = W.ort = ORTE[name](W, wie)
    o.name = name
    szene.add(o.gruppe)
    const s = wie.start ?? o.start
    Object.assign(sp, { x: s.x, z: s.z, vx: 0, vz: 0, steht: 0 })
    if (wie.gier != null) sp.gier = sp.gier + wie.gier
    else if (s.gier != null) { sp.gier = s.gier; sp.nick = 0 }
    W.klang.hall(...o.hall)
    schwarzZiel = 0
    sp.frei = !o.selber
    r.compile(szene, kamera)
  }

  // ---- erwischt. es nimmt dir nur das licht weg ----

  let fang = null, erwischt = 0
  const HER = V(0.66, 0.5, 0.56), spitze = V(0, 0, 0)
  function gefangen(zurueck) {
    if (fang) return
    fang = { ab: W.t, zurueck, s: 0 }
    sp.frei = false
    W.klang.stille(4.4, 3)
    W.ding.weg()
  }
  function fangTick() {
    const u = W.t - fang.ab
    K.fest = u < 2.55 ? 1 : 0
    griff.visible = u > 0.5 && u < 2.75
    if (u > 0.35 && fang.s === 0) { fang.s = 1; W.klang.spiel('japs', { ort: W.hinter(0.5, 0.35), laut: 0.9, hallig: 0.1, in: 0.1 }) }
    // über die schulter, zeigefinger voran, ganz langsam
    const w = weich(0.5, 2.5, u), f = flammeOrt()
    griff.position.copy(f).add(HER)
    griff.lookAt(f)
    griff.position.copy(f).addScaledVector(HER, (1 - w) * 0.24).sub(spitze.set(-0.005, 0.12, 0.985).multiplyScalar(0.27).applyQuaternion(griff.quaternion))
    if (u > 2.55 && fang.s === 1) { fang.s = 2; K.aus(3.4); K.kraft = 0; W.klang.spiel('aus', { laut: 1.5, hallig: 0.15 }) }
    if (u > 3.2 && fang.s === 2) { fang.s = 3; schwarzZiel = 1; W.klang.spiel(erwischt++ % 2 ? 'nochmal' : 'gib', { ort: W.hinter(0.4, -0.3), laut: 1.5, hallig: 0.1 }) }
    if (u > 4.5) { const z = fang.zurueck; fang = null; griff.visible = false; z(); schwarzZiel = 0; sp.frei = true; K.fest = 0; K.aus(1.2) }
  }

  // ---- steuern ----

  const tasten = new Set(), stick = { id: null, x: 0, y: 0, vx: 0, vy: 0 }, dreh = { id: null, x: 0, y: 0, ab: 0, weg: 0 }
  let gefangenMaus = false, gezogen = 0
  const RICHTUNG = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
  addEventListener('keydown', e => {
    if (!laeuft || post.offen) return
    if (e.code in RICHTUNG || e.code.startsWith('Shift')) { tasten.add(e.code); if (e.code in RICHTUNG) e.preventDefault() }
    if ((e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); klick() }
  })
  addEventListener('keyup', e => tasten.delete(e.code))
  addEventListener('blur', () => tasten.clear())
  const sperren = () => { if (matchMedia('(any-pointer: fine)').matches) try { leinwand.requestPointerLock?.()?.catch?.(() => {}) } catch {} }
  document.addEventListener('pointerlockchange', () => { gefangenMaus = document.pointerLockElement === leinwand; document.documentElement.classList.toggle('gefangen', gefangenMaus) })
  const schauen = (dx, dy, k) => { if (!sp.frei && !W.ort?.schauen) return; sp.gier -= dx * k; sp.nick = klemm(sp.nick - dy * k, -1.3, 1.3) }
  addEventListener('mousemove', e => { if (laeuft && gefangenMaus) schauen(klemm(e.movementX, -160, 160), klemm(e.movementY, -160, 160), 0.0021) })
  leinwand.addEventListener('pointerdown', e => {
    if (!laeuft || post.offen) return
    ton.auf()
    if (e.pointerType === 'mouse') {
      if (e.button) return
      if (!gefangenMaus) { sperren(); dreh.id = e.pointerId; dreh.x = e.clientX; dreh.y = e.clientY; gezogen = 0 }
      klick()
      return
    }
    leinwand.setPointerCapture(e.pointerId)
    if (e.clientX < innerWidth * 0.46 && stick.id === null) { Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, vx: 0, vy: 0, ab: e.timeStamp, weg: 0 }); post.stick(e.clientX, e.clientY, 0, 0) }
    else if (dreh.id === null) Object.assign(dreh, { id: e.pointerId, x: e.clientX, y: e.clientY, ab: e.timeStamp, weg: 0 })
  })
  leinwand.addEventListener('pointermove', e => {
    if (!laeuft) return
    if (e.pointerId === stick.id) {
      const dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = Math.hypot(dx, dy) || 1, m = Math.min(1, l / 52)
      stick.vx = dx / l * m; stick.vy = -dy / l * m; stick.weg = Math.max(stick.weg, l)
      post.stick(stick.x, stick.y, stick.vx, stick.vy)
    } else if (e.pointerId === dreh.id && !gefangenMaus) {
      const dx = e.clientX - dreh.x, dy = e.clientY - dreh.y
      dreh.x = e.clientX; dreh.y = e.clientY; dreh.weg += Math.hypot(dx, dy)
      schauen(dx, dy, e.pointerType === 'mouse' ? 0.0035 : 0.0052)
    }
  })
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => {
    // kurz antippen ist ein klick, egal mit welchem daumen
    const kurz = d => laeuft && n === 'pointerup' && e.pointerType !== 'mouse' && e.timeStamp - d.ab < 260 && d.weg < 14
    if (e.pointerId === stick.id) { stick.id = null; stick.vx = stick.vy = 0; post.stick(); if (kurz(stick)) klick() }
    if (e.pointerId === dreh.id) { dreh.id = null; if (kurz(dreh)) klick() }
  })

  // jeder klick weckt die flamme. und jeder klick ist zu hören
  function klick() {
    if (!laeuft || (!sp.frei && !W.ort?.schauen)) return
    W.klicks++
    post.gelernt('klick')
    W.klang.spiel('maus', { laut: 0.55, hallig: 1, tempo: 1.04 })
    if (W.zaehlt) {
      const o = W.ding.da ? [W.ding.x, 1.7, W.ding.z] : W.hinter(1.5, Math.random() < 0.5 ? -0.8 : 0.8)
      W.klang.spiel('z' + ((W.klicks - 1) % 20 + 1), { ort: o, laut: 1.7, hallig: 0.5, in: 0.28, ref: 1.6 })
    }
    const fertig = W.ort.klick?.()
    if (!fertig) {
      if (!K.laune.tot) K.hell()
      else if (W.t - K.blitz > 0.36) { K.blitz = W.t; K.kraft = 1; K.modus = 'aus'; K.bis = Math.max(K.bis, W.t + 1) }      // nie mehr als drei blitze in der sekunde
    }
    W.ort.gehoert?.(sp.x, sp.z)
  }

  // wie weit man von a nach b kommt, 0 bis 1
  const LUFT = 0.26
  function bisWand(s, a, b) {
    if (a.x < s.x0 - 1.2 || a.x > s.x1 + 1.2 || a.z < s.z0 - 1.2 || a.z > s.z1 + 1.2) return 1
    const x = b.x - a.x || 1e-6, z = b.z - a.z || 1e-6
    const x0 = (s.x0 - LUFT - a.x) / x, x1 = (s.x1 + LUFT - a.x) / x, z0 = (s.z0 - LUFT - a.z) / z, z1 = (s.z1 + LUFT - a.z) / z
    const rein = Math.max(Math.min(x0, x1), Math.min(z0, z1)), raus = Math.min(Math.max(x0, x1), Math.max(z0, z1))
    return rein > raus || raus < 0 || rein > 1 ? 1 : Math.max(0, rein)
  }

  function bewegen(dt) {
    let x = stick.vx, y = stick.vy
    for (const k of tasten) if (RICHTUNG[k]) { x += RICHTUNG[k][0]; y += RICHTUNG[k][1] }
    const l = Math.hypot(x, y)
    if (l > 1) { x /= l; y /= l }
    W.will = l > 0.3
    if (!sp.frei) x = y = 0
    if (l > 0.3 && sp.frei) post.gelernt('gehen')
    const v = (tasten.has('ShiftLeft') || tasten.has('ShiftRight') || Math.hypot(stick.vx, stick.vy) > 0.97 ? 2.75 : 1.75) * (W.ort.tempo ?? 1)
    const co = Math.cos(sp.gier), si = Math.sin(sp.gier), zx = (x * co - y * si) * v, zz = (-x * si - y * co) * v, f = 1 - Math.exp(-dt * 9)
    sp.vx += (zx - sp.vx) * f; sp.vz += (zz - sp.vz) * f
    const vor = [sp.x, sp.z]
    sp.x += sp.vx * dt; sp.z += sp.vz * dt
    for (let i = 0; i < 2; i++) for (const s of W.ort.sperren) {
      if (s.offen) continue
      const nx = klemm(sp.x, s.x0, s.x1), nz = klemm(sp.z, s.z0, s.z1), dx = sp.x - nx, dz = sp.z - nz, d = Math.hypot(dx, dz)
      if (d >= DICK) continue
      if (d > 1e-5) { sp.x = nx + dx / d * DICK; sp.z = nz + dz / d * DICK }
      else {      // schon drin, beim nächsten rand raus
        const r = [[sp.x - s.x0, -1, 0], [s.x1 - sp.x, 1, 0], [sp.z - s.z0, 0, -1], [s.z1 - sp.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]
        sp.x += r[1] * (r[0] + DICK); sp.z += r[2] * (r[0] + DICK)
      }
    }
    const weg = Math.hypot(sp.x - vor[0], sp.z - vor[1]), tempo = weg / dt
    sp.geht += (klemm(tempo / 1.75, 0, 1.5) - sp.geht) * (1 - Math.exp(-dt * 8))
    sp.weg += weg
    if (tempo > 0.35) sp.steht = 0
    else {
      const vorher = sp.steht
      sp.steht += dt
      // du bleibst stehen, und irgendwer macht noch einen schritt
      if (W.ort.nachhall && vorher < 0.42 && sp.steht >= 0.42 && sp.schritte > 5 && Math.random() < W.ort.nachhall) { schritt(W.hinter(2.3, 0.3), 1.15, 0.86); sp.schritte = 0 }
    }
    const lang = 0.74 + 0.16 * klemm(sp.geht - 1)
    if (sp.weg > lang) { sp.weg -= lang; sp.schritte++; sp.gesamt++; schritt([sp.x, 0.05, sp.z], 0.5 * (0.7 + 0.5 * sp.geht)) }
  }
  function schritt(ort, laut, tempo = 1) {
    W.klang.spiel((W.ort.boden || 'd') + (1 + Math.floor(Math.random() * 6)), { ort, laut: laut * 1.5, tempo: tempo * (0.92 + Math.random() * 0.14), hallig: 0.45, ref: 1.5 })
  }

  // ---- die flamme. sie will nicht ----

  const von = ([a, b]) => a + Math.random() * (b - a)
  let warAn = false
  function kerzeTick(dt) {
    const L = K.laune, t = W.t
    if (t > K.bis) {
      if (K.modus === 'aus') { if (!L.tot) { K.modus = 'zuck'; K.bis = t + 0.7 + Math.random() * 1.2; K.naechst = 0 } }
      else if (K.modus === 'zuck') { const f = Math.random() < L.fang; K.modus = f ? 'glimm' : 'aus'; K.bis = t + von(f ? L.glimm : L.aus) }
      else if (K.modus === 'glimm') { K.modus = 'stirbt'; K.bis = t + 0.8 + Math.random() * 0.5; K.naechst = 0 }
      else if (K.modus === 'stirbt') { K.modus = 'aus'; K.bis = t + von(L.aus) }
      else if (K.modus === 'hell') { K.modus = 'glimm'; K.bis = t + von(L.glimm) * 0.6 }
    }
    let z = 0
    if (K.modus === 'zuck' || K.modus === 'stirbt') {
      // höchstens dreimal in der sekunde, schneller ist für manche leute gefährlich
      if (t > K.naechst) { K.zz = !K.zz; K.naechst = t + (K.zz ? 0.18 + Math.random() * 0.26 : 0.2 + Math.random() * 0.34); K.h = 0.3 + Math.random() * 0.5 }
      z = K.zz ? K.h : 0
      if (ruhig) z = 0.3
    }
    if (K.modus === 'glimm') z = 0.46 + 0.17 * wackel(t * 0.8, 2)
    if (K.modus === 'hell') z = mix(1, 0.6, weich(K.ab + 1, K.bis, t))
    if (K.fest > 0) z = K.fest
    K.kraft += (z - K.kraft) * (1 - Math.exp(-dt * (z > K.kraft ? 15 : K.laune.tot ? 7.5 : 9)))
    if (K.kraft < 0.004) K.kraft = 0
    const an = K.kraft > 0.2
    if (an && !warAn) W.klang.spiel('an', { laut: 0.4 + Math.random() * 0.2, tempo: 0.9 + Math.random() * 0.3, hallig: 0.15 })
    if (K.kraft < 0.06) warAn = false; else if (an) warAn = true
  }

  // wo die flamme im bild ist
  const fo = V(0, 0, 0)
  function flammeOrt() { return fo.set(0.12, wachs.dochtY() + 1.2, 0).multiplyScalar(0.01).applyQuaternion(halter.quaternion).add(halter.position) }

  // ---- zweiter durchgang: korn, rand, verziehen ----

  const u = { bild: { value: null }, t: { value: 0 }, angst: { value: 0 }, schwarz: { value: 1 }, glut: { value: 0 }, loch: { value: 0 }, seite: { value: 1 } }
  const filmSzene = new THREE.Scene(), filmKamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  filmSzene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */`
      varying vec2 v; uniform sampler2D bild; uniform float t, angst, schwarz, glut, loch, seite;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){
        vec2 p = v - .5; float r2 = dot(p, p);
        vec2 u = v - p * r2 * (.05 + .11 * angst);
        u.x += (h(vec2(floor(v.y * 170.), floor(t * 24.))) - .5) * angst * angst * .0045;
        vec2 ca = p * r2 * (.006 + .034 * angst);
        vec3 c = vec3(texture2D(bild, u + ca).r, texture2D(bild, u).g, texture2D(bild, u - ca).b);
        float l = dot(c, vec3(.3, .6, .1));
        // im finstern sieht man mehr rauschen als bild
        float k = h(gl_FragCoord.xy * .37 + fract(t * 7.13) * vec2(91.7, 31.1)) - .5, g = h(floor(gl_FragCoord.xy * .5) + fract(t * 5.7) * vec2(17.3, 71.9)) - .5;
        c += (k * .6 + g * .4) * mix(.0125, .004, smoothstep(0., .12, l)) * (1. + angst * 1.2) * vec3(.92, 1., 1.1);
        c = max(c, 0.);
        c *= 1. - smoothstep(.1, .62, r2 * (1.35 + angst * .5)) * .9;
        c *= 1. - schwarz;
        if (loch > 0.) { vec2 q = p * vec2(seite, 1.); c *= smoothstep(loch, loch * .82, length(q) + .012 * h(floor(vec2(atan(q.y, q.x) * 9.))) ); }
        c += vec3(1.5, .72, .24) * glut * glut * 1.6 + vec3(.6, .42, .25) * max(0., glut - .6) * 6.;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })))
  let rt = null, dpr = Math.min(devicePixelRatio || 1, grob ? 1.15 : 1.4), langsam = 0
  function groesse() {
    r.setPixelRatio(dpr)
    r.setSize(innerWidth, innerHeight, false)
    const b = leinwand.width, h = leinwand.height
    rt?.dispose()
    rt = new THREE.WebGLRenderTarget(b, h, { type: THREE.HalfFloatType, samples: dpr > 0.9 ? 4 : 0 })
    kamera.aspect = vornKamera.aspect = innerWidth / innerHeight
    u.seite.value = kamera.aspect
    vornKamera.updateProjectionMatrix()
  }

  // ---- jedes bild ----

  let alt = 0, nummer = 0, ortUhr = 0, ortAlt = null, herz = null, atem = null, drohn = null, fluestern = null, schnauf = null, anpassung = 0, neig = 0, giervor = 0
  function bild(ms) {
    const echt = ms / 1000 - alt
    if (echt < 1 / 75) return
    const dt = W.dt = Math.min(0.05, echt)
    if (alt && echt > 1 / 32 && echt < 1) langsam += echt > 0.08 ? 4 : 1; else langsam = Math.max(0, langsam - 0.5)
    alt = ms / 1000
    if (langsam > 80 && dpr > 0.5) { dpr = Math.max(0.5, dpr * 0.78); langsam = 0; groesse() }
    if (!rt || leinwand.width !== rt.width || leinwand.height !== rt.height || kamera.aspect !== innerWidth / innerHeight) groesse()
    if (post.offen) W.dt = 0
    W.t += W.dt
    const t = W.t

    if (naechster && t > naechster.ab && schwarz > 0.97) { const n = naechster; naechster = null; umziehen(n) }
    for (const p of plan.splice(0)) if (t >= p.t) { if (p.ort === W.ort) p.f() } else plan.push(p)
    if (fang) fangTick()
    if (W.dt) { bewegen(W.dt); kerzeTick(W.dt); W.ort.tick(W.dt, t); W.ding.tick(W.dt); andereTick(W.dt); deckeTick(W.dt, t) }

    // stand beim server, bis er es glaubt
    if (soll > ist && ms > stufeUhr) { stufeUhr = ms + 2500; schick('stufe', ist + 1) }
    // wo ich bin muss er nur oft wissen wenn mich wer sehen kann. die nachrichten am tag sind gezählt
    const wo = W.ort.name + (W.ort.name === 'gang' ? W.runde : '')
    if (ms > ortUhr || wo !== ortAlt?.[0]) {
      const neu = [wo, Math.round(sp.x * 20), Math.round(sp.z * 20), Math.round(sp.gier * 10), K.kraft > 0.15 ? 1 : 0]
      if (String(neu) !== String(ortAlt)) schick('wo', wo, sp.x, sp.z, sp.gier, neu[4])
      ortAlt = neu
      ortUhr = ms + (andere.size ? 400 * Math.max(1, W.welt.hier / 6) : 6000)
    }

    // angst: je näher das ding und je länger es finster ist
    let nah = 0
    if (W.ding.da) nah = weich(7.5, 1, W.abstand(W.ding.x, W.ding.z))
    const zielAngst = klemm(Math.max(nah, W.ort.angst ?? 0) + (K.kraft < 0.05 ? 0.08 : 0))
    W.angst += (zielAngst - W.angst) * (1 - Math.exp(-dt * (zielAngst > W.angst ? 1.6 : 0.5)))
    const A = W.angst
    herz.laut(0.1 * weich(0.12, 0.4, A) + 0.95 * weich(0.35, 1, A)); herz.tempo(0.92 + A * 0.75)
    atem.laut(0.18 + 0.75 * A); atem.tempo(0.94 + A * 0.4)
    drohn.laut((W.ort.drohn ?? 0.5) * (0.55 + 0.9 * A))
    fluestern.laut((W.ort.fluestern ?? 0) * (K.kraft < 0.1 ? 1 : 0.12), 1.2)
    schnauf.ort(W.ding.x, 1.9, W.ding.z); schnauf.laut(W.ding.da ? 1.1 : 0, 0.3)
    W.klang.dumpf(fang ? 0.75 : 0)

    // kamera
    const g = sp.geht * (ruhig ? 0.25 : 1), ph = sp.weg / 0.74 * Math.PI
    const drehT = klemm((sp.gier - giervor) / dt, -4, 4); giervor = sp.gier
    neig += (drehT * 0.012 - neig) * (1 - Math.exp(-dt * 5))
    kamera.position.set(sp.x + Math.cos(sp.gier) * Math.sin(ph) * 0.012 * g, sp.hoch - Math.abs(Math.sin(ph)) * 0.035 * g + Math.sin(t * 1.4) * 0.004, sp.z - Math.sin(sp.gier) * Math.sin(ph) * 0.012 * g)
    kamera.rotation.set(sp.nick + Math.sin(t * 0.7) * 0.003 + A * wackel(t * 0.9, 1) * 0.004, sp.gier, neig * 0.5, 'YXZ')
    W.ort.kamera?.(kamera, dt)
    const fov = W.ort.fov ?? (kamera.aspect < 0.8 ? 78 : 68)
    if (Math.abs(kamera.fov - fov) > 0.01) kamera.fov = fov
    kamera.updateProjectionMatrix()
    kamera.updateMatrixWorld()
    const bl = kamera.getWorldDirection(fo)
    W.klang.hoerer(kamera.position.x, kamera.position.y, kamera.position.z, bl.x, bl.y, bl.z)

    // kerze in der hand
    const schmal = weich(1.1, 0.5, kamera.aspect), f = 1 + wackel(t, 1) * 0.07 * (ruhig ? 0.3 : 1), kl = K.kraft * f
    // sie zieht es immer ein bisschen zu dem ding hin
    let zug = 0
    if (W.ding.da) { const a = Math.atan2(-(W.ding.x - sp.x), -(W.ding.z - sp.z)) - sp.gier; zug = -Math.sin(a) * weich(11, 1.5, W.abstand(W.ding.x, W.ding.z)) * 1.1 }
    const wind = klemm(wackel(t * 0.5, 4) * 0.14 + zug + W.wind - drehT * 0.16 - sp.geht * 0.05, -1.5, 1.5)
    {
      halter.position.set(mix(0.205, 0.085, schmal) + Math.sin(ph) * 0.006 * g - neig * 0.35, mix(-0.235, -0.25, schmal) - Math.abs(Math.sin(ph)) * 0.008 * g + Math.sin(t * 1.4) * 0.002 - sp.nick * 0.02, mix(-0.53, -0.66, schmal))
      halter.rotation.set(0.02, 0.5, neig * 0.7 + Math.sin(ph) * 0.012 * g)
      W.ort.halter?.(halter, dt)
    }
    flamme.gruppe.position.set(0.12, wachs.dochtY() - 0.32, 0.04)
    flamme.setz(kl * 0.82, t, wind, 0)
    flamme.schein.visible = false
    wachs.glut(kl * 0.75)
    wachs.ember(K.kraft > 0.05 ? 0.6 : 0.9)
    const w = flammeOrt()
    nahlicht.position.set(w.x, w.y + 0.012, w.z + 0.01)
    nahlicht.intensity = kl * (fang ? 0.3 : mix(0.05, 0.13, D.da))
    nahlicht.color.setRGB(1, 0.34, 0.085)
    nahrest.intensity = (fang ? 0.5 : 0.05) + 0.1 * kl
    vorn.environmentIntensity = 0.02 + kl * 0.24
    gluehen.material.opacity = 0

    // und dasselbe licht in der welt
    licht.position.copy(w).multiplyScalar(1.15).add(fo.set(0, 0.05, 0)).applyQuaternion(kamera.quaternion).add(kamera.position)
    licht.position.x += wackel(t * 1.3, 2) * 0.012; licht.position.y += wackel(t * 1.1, 7) * 0.012
    // knapp vor einer wand wär sie sonst schon dahinter und alles schwarz
    let platz = 1
    for (const s of W.ort.sperren) if (!s.niedrig && !s.offen) platz = Math.min(platz, bisWand(s, kamera.position, licht.position))
    licht.position.x = mix(kamera.position.x, licht.position.x, platz); licht.position.z = mix(kamera.position.z, licht.position.z, platz)
    // steht das ding direkt vor einem ist es sonst nur ein weißer fleck
    licht.intensity = kl * (W.ort.hell ?? 7) * mix(0.45, 1, platz) * (W.ding.da ? mix(0.3, 1, weich(0.8, 4, W.abstand(W.ding.x, W.ding.z))) : 1)
    if (W.ding.da) fuell.position.set(mix(sp.x, W.ding.x, 0.3), 1.8, mix(sp.z, W.ding.z, 0.3))
    fuell.intensity = W.ding.da ? kl * 0.55 : 0
    szene.fog.density += ((W.ort.nebel ?? 0.075) - szene.fog.density) * (1 - Math.exp(-dt * 3))
    licht.color.setRGB(1, 0.35, 0.095)
    licht.shadow.needsUpdate = kl > 0.012 && (!grob || nummer++ % 2 === 0)      // handys schaffen den schatten nur jedes zweite bild
    // augen gewöhnen sich ans finstere
    anpassung += ((kl > 0.12 ? 0 : 1) - anpassung) * (1 - Math.exp(-dt * (kl > 0.12 ? 5 : 0.55)))
    rest.intensity = (W.ort.nacht ?? 0.05) * (0.35 + 0.9 * anpassung) + kl * 0.09
    szene.environmentIntensity = kl * 0.2 + 0.012

    schwarz += klemm(schwarzZiel - schwarz, -dt * 1.6, dt * 4.5)
    glut += ((W.ort.glut ?? 0) - glut) * (1 - Math.exp(-dt * 3))
    loch = W.ort.loch ?? 0
    u.t.value = t % 100; u.angst.value = A * (ruhig ? 0.3 : 1); u.schwarz.value = schwarz; u.glut.value = glut; u.loch.value = loch
    u.bild.value = rt.texture

    r.toneMappingExposure = 1.16
    r.autoClear = false
    r.setRenderTarget(rt)
    r.clear()
    if (W.ort.guckloch) r.render(...W.ort.guckloch())
    else {
      if (D.da < 1) r.render(szene, kamera)
      if (!W.ort.ohneKerze) { r.clearDepth(); r.render(vorn, vornKamera) }
    }
    r.setRenderTarget(null)
    r.render(filmSzene, filmKamera)
    post.tick(ms)
    titel(ms)
  }

  // der tab weiß auch was los ist
  const TITEL = [T.tab, T.tab, T.tab, T.tabHinten, T.tab, T.tab, T.tabKlick, T.tab]
  let titelUhr = 0, ti = 0
  function titel(ms) {
    if (ms < titelUhr) return
    ti = (ti + 1) % TITEL.length
    titelUhr = ms + (TITEL[ti] === T.tab ? 9000 + Math.random() * 12000 : 900)
    document.title = TITEL[ti]
  }
  let warWeg = 0
  document.addEventListener('visibilitychange', () => {
    if (!laeuft || fertig) return
    if (document.hidden) { warWeg = Date.now(); document.title = T.tabWeg }
    else if (Date.now() - warWeg > 3000) {
      document.title = T.tab
      K.aus(2.5); K.kraft = 0
      W.klang.spiel('weg', { ort: W.hinter(0.7, 0.4), laut: 1.6, hallig: 0.2, in: 0.7 })
      W.klang.spiel('noch', { ort: W.hinter(0.5, -0.4), laut: 1.6, hallig: 0.2, in: 2.4 })
    }
  })

  // ---- heim ----

  let fertig = false, heimUhr = 0
  function heimgehen() {
    if (heimUhr) return
    schick('heim')
    heimUhr = setInterval(() => schick('heim'), 1200)
    setTimeout(() => raus('heim'), 15000)
  }
  function raus(warum) {
    if (fertig) return
    fertig = true
    clearInterval(heimUhr)
    try { sessionStorage.zurueck = warum } catch {}
    W.klang?.aus(0.8)
    try { document.exitPointerLock?.() } catch {}
    document.body.classList.add(warum === 'heim' ? 'daheim' : 'zu')
    setTimeout(() => location.reload(), warum === 'heim' ? 900 : 700)
  }

  const post = bauPost({ schick, bann, jetzt, uhr, ton, raus, zu: () => { if (laeuft) sperren() }, auf: () => { tasten.clear(); try { document.exitPointerLock?.() } catch {} }, klang: () => W.klang })

  function nimm(m) {
    if (m.a === 'welt' || m.a === 'bann') Object.assign(W.welt, { n: m.n, an: m.an, w: m.w, d: m.d, aus: m.aus, t: m.t, hier: m.hier })
    if (m.a === 'bann') { Object.assign(bann, m); ist = m.stufe || 0; ortAlt = null; post.neu() }
    if (m.a === 'ich') { bann.ich = m.ja; post.neu() }
    if (m.a === 'stufe') ist = Math.max(ist, m.n)
    if (m.a === 'andere' && W.ort) { andereSetzen(m.l); ortUhr = Math.min(ortUhr, performance.now() + 400) }
    if (m.a === 'echt') W.ort?.echterKlick?.()
    if (m.a === 'poch') W.ort?.echtesKlopfen?.()
    if (m.a === 'brief') post.nimm(m)
    if (m.a === 'frei') { if (m.warum === 'brief') post.frei(m); else if (m.warum === 'heim') { if (W.ort?.fertig?.() !== false) raus('heim') } else raus(m.warum) }
  }

  // aufstehen und los. braucht einen echten klick wegen ton und maus
  function los() {
    if (laeuft) return
    ton.auf()
    W.klang = bauKlang(ton, roh)
    const { schleife } = W.klang
    herz = schleife('herz'); atem = schleife('atem'); drohn = schleife('drohn'); fluestern = schleife('fluestern'); schnauf = schleife('schnauf', { ort: [0, 1.9, 0], ref: 0.8, roll: 1.7 })
    ton.stimmung(0, 0)
    sperren()
    schick('los')
    laeuft = true
    document.body.classList.add('oede')
    post.los()
    const s = bann.bis < 0 ? 0 : soll
    schwarz = 1
    naechster = { name: ['saal', 'gang', 'irr', 'feld', 'feld'][s], ab: 0, wie: s === 4 ? { start: { x: 0, z: -50, gier: 0 } } : {} }
  }

  return { W, bild, nimm, los, get laeuft() { return laeuft }, post }
}
