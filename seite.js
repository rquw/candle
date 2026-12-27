import { bauSzene, SOCKEL, HOCH, WAND, klemm, mix, weich } from './szene.js'
import { Schild, porenBild, HAND } from './schild.js'
import { Funken, Rauch, Ferne, bauFaden } from './teilchen.js'
import { bauStreichen } from './streichen.js'
import { bauZeitung } from './zeitung.js'
import { motte } from './schachtel.js'
import { bauTon } from './ton.js'
import { verbinden } from './netz.js'
import { bauChronik } from './chronik.js'
import { bauZeiger } from './zeiger.js'
import { bauChat } from './chat.js'
import { T } from './oede/texte.js'

const $ = q => document.querySelector(q)
const lade = window.LADE || (x => x)

// ---- zeit ----

const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches

let s = null, du = { klick: 0 }, sperre = 0.1, bann = null, versatz = -1e15
let bereit = false, meinKlick = 0, eigeneStriche = 0, verbunden = false, meinDocht = false, feuerLand = ''
const jetzt = () => Date.now() + versatz
// wer gebannt wird dem rennt die zeit davon, aber nur ihm
let bannAb = 0, bannVon = 0, oede = null
const sturz = () => bannVon * klemm(1 - (t - bannAb) / 1.5) ** 2
const wachs = () => bann ? sturz() : s ? klemm(s.w - (jetzt() - s.t) / 1000 / s.d) : 0
const frei = () => du.klick && s ? Math.max(0, du.klick + sperre * s.d * 1000 - jetzt()) / 1000 : 0

const zwei = n => String(Math.floor(n)).padStart(2, '0')
function uhr(sek, zehntel) {
  if (zehntel && sek < 60) return (Math.floor(sek * 10) / 10).toFixed(1)
  sek = Math.floor(sek)
  const d = Math.floor(sek / 86400), h = Math.floor(sek / 3600) % 24, m = Math.floor(sek / 60) % 60
  if (d) return `${d}d ${h}:${zwei(m)}:${zwei(sek % 60)}`
  return h ? `${h}:${zwei(m)}:${zwei(sek % 60)}` : `${m}:${zwei(sek % 60)}`
}
function wann(t) {
  const d = new Date(t), z = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  return Date.now() - t < 18 * 3600e3 ? z : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase() + ', ' + z
}

// ---- aufbauen ----

if (!document.createElement('canvas').getContext('webgl2')) document.body.innerHTML = '<p id="nix">no webgl, no candle</p>'

const leinwand = $('#c')
const ton = bauTon(lade)
const [S, poren] = await Promise.all([
  bauSzene(leinwand, lade), porenBild(lade('bild/poren.webp')),
  ...['Franklin', 'Gothic', 'Kopf', 'Text'].map(f => document.fonts.load('40px ' + f, 'aA1:'))
])
const { THREE, r, szene, kamera, kerze, flamme, licht } = S
const funken = new Funken(szene), rauch = new Rauch(szene), ferne = new Ferne(szene), faden = bauFaden(szene)

const kopfzeile = new Schild(szene, S.putzN, poren, 21, 2, 0.45)
const zahl = new Schild(szene, S.putzN, poren, 21, 6.2)
const unterzeile = new Schild(szene, S.putzN, poren, 21, 1.8, 0.4)
const hand = new Schild(szene, S.putzN, null, 6.6, 4.4)
const schilder = [kopfzeile, zahl, unterzeile, hand]

let schick = () => {}
const streichen = bauStreichen({
  szene, kamera, funken, rauch, ton,
  melde: {
    strich: p => { eigeneStriche++; schick('strich', p) },
    hand: (x, y, z) => schick('hand', x, y, z),
    docht: () => { meinDocht = true; schick('docht'); Object.assign(s, { an: true, w: 1, t: jetzt(), k: jetzt(), g: jetzt(), l: '' }); wiederAn(); ichWars = performance.now() },
    weg: () => schick('weg')
  }
})
const zeitung = bauZeitung({ szene, kamera, ton, motte })
const chronik = bauChronik({ lade, ton, jetzt, schick: (...a) => schick(...a), foto: t => zeitung.vom === t ? foto : null })

const chat = bauChat({ lade, ton, schick: (...a) => schick(...a) })

// ---- was grad passiert ----

let t = 0, sicht = 0, sichtZiel = 0, sichtAb = 0, sichtTempo = 1
let kraft = 0, an = false, tod = -99, geburt = -99, blitz = 0, zuck = 0, nacht = 0, iris = 1, glimmen = 0, wackel = 0, eigeneKlicks = 0
let wSicht = 0, wTempo = 0, ichWars = -1e9, knips = -1, foto = null, neueZeitung = null, extraAb = 0, nein = 0

function sterben(sofort) {
  an = false
  tod = sofort ? -99 : t
  glimmen = 1
  sichtZiel = 1
  if (sofort) { sicht = 1; kraft = 0; nacht = 1; return }
  sichtAb = t + 2.4
  sichtTempo = 0.42
  if (zeitung.offen) zeitung.weglegen(t)
  ton.spiel('tod', { laut: 0.9 })
}

function wiederAn() {
  if (an) return
  an = true
  geburt = t
  blitz = 1.5
  sichtZiel = 0
  sichtAb = t + 1.0
  sichtTempo = 0.45
  knips = 0.46
  faden.weg()
  ton.spiel('wumm', { laut: 1 })
  const y = kerze.dochtY()
  for (let i = 0; i < 90; i++) funken.los(0, y + 0.4, 0, 0, 40 + Math.random() * 50, 6, 60, 0.9, 0.03)
  wackel = 0.5
}

// jeder klick von wem anderen ist ein tick und ein ring an der wand. bei hundert in der sekunde wirds ein feines rieseln
const ringe = [], ringForm = new THREE.PlaneGeometry(1, 1)
function ring(stark) {
  let q = ringe.find(q => t > q.bis)
  if (!q) {
    if (ringe.length > 11) return
    const m = new THREE.Mesh(ringForm, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { u: { value: 0 }, a: { value: 0 } },
      vertexShader: 'varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 v; uniform float u, a; void main(){ float d = length(v), r = .12 + .8 * u, b = mix(.05, .16, u); gl_FragColor = vec4(1., .5, .16, 1.) * exp(-pow((d - r) / b, 2.)) * a * smoothstep(1., .85, d); }'
    }))
    m.renderOrder = 1
    m.scale.setScalar(30)
    szene.add(m)
    ringe.push(q = { m })
  }
  Object.assign(q, { ab: t, bis: t + 0.75, stark })
}
function ringeZeigen() {
  for (const q of ringe) {
    q.m.visible = t < q.bis
    if (!q.m.visible) continue
    const k = (t - q.ab) / 0.75
    q.m.position.set(0.12, kerze.dochtY() + 1.6, WAND + 0.4)
    q.m.material.uniforms.u.value = 1 - (1 - k) ** 2
    q.m.material.uniforms.a.value = q.stark * (1 - k) ** 1.5
  }
}
let tickRate = 0, tickZeit = 0
function pulse(n) {
  if (n < 1) return
  const jetzt = performance.now()
  tickRate = tickRate * Math.exp(-(jetzt - tickZeit) / 1000) + n
  tickZeit = jetzt
  const leise = 1 / Math.sqrt(1 + tickRate / 3), wieviele = Math.min(n, 4)
  for (let i = 0; i < wieviele; i++) setTimeout(() => {
    ton.spiel('tick' + (1 + Math.floor(Math.random() * 2)), { laut: 0.5 * leise, tempo: 0.92 + Math.random() * 0.16, pan: (Math.random() - 0.5) * 0.7 })
    ring(0.34 * leise)
    zuck = Math.max(zuck, 0.22 * leise)
  }, i * 45 + Math.random() * 40)
}

function fremdeStriche(n) {
  for (let i = 0; i < Math.min(7, n); i++) setTimeout(() => {
    const z = mix(-10, 2, Math.random()), b = (kamera.position.z - z) * Math.tan(0.297) * Math.min(1.5, kamera.aspect)
    const x = (Math.random() * 2 - 1) * b * 0.92, y = 2 + Math.random() * 15
    ferne.los(x, y, z)
    const v = (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 26)
    for (let k = 0; k < 7; k++) { const f = funken.los(x, y, z, v, 6, 0, 16, 0.28, 0.02); f.boden = -9 }
    ton.spiel('fern' + (1 + Math.floor(Math.random() * 3)), { laut: 0.1 + Math.random() * 0.22, tempo: 0.82 + Math.random() * 0.4, pan: x / b })
  }, Math.random() * 260)
}

function neuerStand(m) {
  const vor = s
  versatz = Math.max(m.t - Date.now(), versatz - 1)
  s = m
  if (!vor) return
  if (m.an) meinDocht = false
  if (!m.an && an && !meinDocht && performance.now() - ichWars > 1500) sterben()
  if (m.an && !an) { streichen.geistWeg(true); wiederAn() }
  if (m.an && vor.an && m.i > vor.i) {
    const meine = Math.min(eigeneKlicks, m.i - vor.i)
    eigeneKlicks -= meine
    pulse(m.i - vor.i - meine)
  }
  if (!m.an && !vor.an && m.x > vor.x) {
    const andere = m.x - vor.x - eigeneStriche
    eigeneStriche = Math.max(0, eigeneStriche - (m.x - vor.x))
    if (andere > 0) fremdeStriche(andere)
  }
  if (!m.an && m.c) streichen.kasten.chance(m.c)
  chat.leute(m.n, m.ca)
}

schick = verbinden(m => {
  if (m.a === 'hallo') {
    if (bann) return location.reload()      // der bann ist vorbei
    verbunden = true
    sperre = m.sperre ?? sperre
    if (m.brennt) streichen.brennt = m.brennt
    chat.ab(m.chatAb)
    chat.nochmal()
    const erst = !s
    neuerStand(m)
    if (erst) {
      if (m.an) { an = true; kraft = 1; wSicht = wachs() } else sterben(true)
      if (m.c) streichen.kasten.chance(m.c)
      document.body.classList.add('da')
      zurueck()
    }
    if (m.feuer != null && !m.an) { feuerLand = m.feuer; streichen.geist() }
  }
  if (m.a === 's') neuerStand(m)
  if (m.a === 'du') {
    du = m
    bereit = true
    streichen.stand(m)
    antwortAufKlick(m)
    if (meinDocht) schick('docht')      // war grad offline wie der docht gebrannt hat
    if (m.name) nameFragen()
  }
  if (m.a === 'strich') { streichen.stand(m); streichen.ergebnis(m) }
  if (m.a === 'feuer') { feuerLand = m.l; chronik.zu(); streichen.geist() }
  if (m.a === 'hand') streichen.geist(m.p)
  if (m.a === 'feuerweg') { meinDocht = false; streichen.geistWeg(false); streichen.feuerWeg() }
  if (m.a === 'zeitung') {
    if (m.neu) { neueZeitung = { z: m.z }; extraAb = t + 3.4; chronik.zu() }
    else if (neueZeitung) neueZeitung.z = m.z
    else zeitung.setz(m.z)
  }
  if (m.a === 'klopf' && !document.hidden) klopf(m.x, m.y, 0.55, m.l, m.innen)
  if (m.a === 'heim') { absage = m.neu ? T.alleAn : T.alleNur; absageLand = m.l; absageBis = t + 8 }
  if (m.a.startsWith('chat')) chat.nimm(m)
  if (m.a === 'chronik') chronik.nimm(m)
  if (m.a === 'name') nameAntwort(m.ok)
  if (m.a === 'bann' && !bann) gebannt(m)
  if (bann) oede ? oede.nimm(m) : spaeter.push(m)
  if (m.a === 'weg') { verbunden = false; bereit = false }
})

// ---- gebannt ----

const spaeter = []
async function gebannt(m) {
  versatz = m.t - Date.now()
  bannVon = an ? wachs() : 0
  bannAb = t
  bann = m
  if (!bannVon) sterben(true)
  chronik.zu()
  zettel.hidden = true
  streichen.geistWeg(false)
  document.body.className = 'da bann'
  document.title = T.tab + ' (0:00)'
  const { bauBanlands } = await import('./oede/spiel.js')
  const o = await bauBanlands({ S, r, leinwand, ton, schick: (...a) => schick(...a), lade, poren, jetzt, uhr, bann })
  for (const q of spaeter.splice(0)) o.nimm(q)
  oede = o
  if (location.hostname === 'localhost') window.OEDE = Object.assign(o, { r, ton })      // zum probieren daheim
}
const nehmen = () => { if (oede && !oede.laeuft && !oede.post.offen && t - bannAb > 2.4) oede.los() }

// wer grad von dort zurückkommt
function zurueck() {
  let w = ''
  try { w = sessionStorage.zurueck || ''; delete sessionStorage.zurueck } catch {}
  if (w === 'heim') {
    const d = document.createElement('div')
    d.style.cssText = 'position:fixed;inset:0;z-index:20;background:#ffc477;pointer-events:none;transition:opacity 2.4s'
    document.body.append(d)
    setTimeout(() => d.style.opacity = 0, 80)
    setTimeout(() => d.remove(), 2600)
  }
  if (w === 'heim' || w === 'brief') { absage = w === 'heim' ? T.heim : T.frei; absageBis = t + 9 }
}

// ---- finger ----

const proj = new THREE.Vector3()
function px(x, y, z) { proj.set(x, y, z).project(kamera); return [(proj.x + 1) / 2 * innerWidth, (1 - proj.y) / 2 * innerHeight] }

function wo(x, y) {
  if (zeitung.offen) return 'zeitung'
  if (!an) return 'holz'
  const [mx, oben] = px(0, kerze.dochtY() + 5, 0), [, unten] = px(0, 0, 6), [rx] = px(5.2, 0, 0)
  const [hx] = px(hand.m.position.x - 3.4, 0, WAND)
  if (y > oben - 12 && y < unten && x > Math.min(hx, mx * 2 - rx) && x < rx) return 'kerze'
  if (y < px(0, 0, WAND)[1]) return 'wand'
}

// was der server sehen will bevor er einen klick gelten lässt: wie die maus hergekommen ist und wie lang gedrückt war
const spur = []
let luft = 0, bewegt = 0, gedrueckt = null, plus = 0, absage = '', absageBis = 0, absageLand = ''
addEventListener('pointermove', e => {
  // wer an der flamme vorbeiwischt macht wind
  if (an && s) {
    const y = kerze.dochtY(), [fx, fy] = px(0.12, y + 2, 0), cm = Math.abs(px(1.12, y + 2, 0)[0] - fx)
    const nah = Math.exp(-(((e.clientX - fx) / cm / 5) ** 2) - (((e.clientY - fy) / cm / 4) ** 2))
    luft = klemm(luft + e.movementX / cm * 0.11 * nah, -1.6, 1.6)
  }
  if (e.pointerType === 'touch') return
  for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { spur.push([q.timeStamp, q.clientX, q.clientY]); bewegt++ }
  if (spur.length > 400) spur.splice(0, spur.length - 200)
}, { passive: true })
const rund = x => Math.round(x * 10) / 10

function klickEnde(dauer) {
  const g = gedrueckt
  if (!g) return
  gedrueckt = null
  clearTimeout(g.uhr)
  const p = spur.filter(q => q[0] <= g.t && g.t - q[0] < 1500), jeder = Math.max(1, Math.ceil(p.length / 48))
  const weg = p.filter((_, i) => (p.length - 1 - i) % jeder === 0).map(q => [rund(q[0] - g.t), rund(q[1]), rund(q[2])])
  schick('k', rund(g.t), { art: g.art, echt: g.echt, auto: !!navigator.webdriver, x: rund(g.x), y: rund(g.y), d: rund(dauer), n: bewegt, p: weg })
  bewegt = 0
}

function klick(e) {
  const jetztFrei = s?.an && an && frei() <= 0 && !du.farm
  if (!bereit || !jetztFrei) { if (bereit) schick('k', rund(e.timeStamp)) }
  else {
    klickEnde(e.timeStamp - (gedrueckt?.t ?? 0))
    gedrueckt = { t: e.timeStamp, art: e.pointerType || 'taste', echt: e.isTrusted, x: e.clientX || 0, y: e.clientY || 0, uhr: setTimeout(klickEnde, 700, 700) }
  }
  if (!s?.an || !an || !bereit) return
  if (!jetztFrei) { nein = 1; zuck = Math.max(zuck, 0.18); return }
  plus = (1 - wachs()) * s.d
  Object.assign(s, { w: 1, t: jetzt(), k: jetzt(), l: '' })
  du.klick = jetzt()
  meinKlick = performance.now()
  eigeneKlicks++
  blitz = Math.max(blitz, 0.75)
  zuck = 1
  ton.spiel('fauch', { laut: 0.75, tempo: 0.95 + Math.random() * 0.1 })
  const y = kerze.dochtY()
  for (let i = 0; i < 18; i++) funken.los(0, y + 0.6, 0, 0, 34 + Math.random() * 26, 4, 34, 0.6, 0.022)
}

const ABSAGEN = { mensch: 'humans only', pause: 'let someone else save it', vpn: 'no vpn please' }
function antwortAufKlick(m) {
  if (m.nein || (plus && !m.zu)) absageLand = ''
  if (m.nein) { absage = ABSAGEN[m.nein] || ''; absageBis = t + 3; nein = 1; plus = 0; eigeneKlicks = 0; return }
  if (plus && !m.zu) {
    if (!kannKlicken) { kannKlicken = true; try { localStorage.kannKlicken = '1' } catch {} }
    absage = 'you saved it for everyone'; absageBis = t + 3.5
  }
  if (plus > 0.5 && !m.zu) {
    const p = $('#plus'), [x, yy] = px(4.4, SOCKEL + HOCH + 1, 0)
    p.textContent = '+' + uhr(plus, plus < 60)
    p.style.left = x + 'px'; p.style.top = yy + 'px'
    p.classList.remove('hoch'); void p.offsetWidth; p.classList.add('hoch')
  }
  plus = 0
}

let zieht = null
leinwand.addEventListener('pointerdown', e => {
  if (e.button || !e.isPrimary) return
  if (bann) return nehmen()
  ton.auf()
  const w = wo(e.clientX, e.clientY)
  if (w === 'zeitung') return zeitung.weglegen(t)
  if (w === 'kerze') return klick(e)
  if (w === 'wand') {
    hinsehen.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), kamera)
    const p = hinsehen.ray.intersectPlane(mauer, new THREE.Vector3())
    if (p) { klopf(p.x, p.y, 0.9); schick('klopf', rund(p.x), rund(p.y)) }
    return
  }
  if (w === 'holz') { zieht = e.pointerId; leinwand.setPointerCapture(e.pointerId); streichen.runter(e.clientX, e.clientY - halt(e), e.timeStamp) }
})
// am handy liegt der finger drauf, also holz ein stück drüber
const halt = e => e.pointerType === 'touch' ? 26 : 0
leinwand.addEventListener('pointermove', e => {
  if (e.pointerId === zieht) {
    const alle = e.getCoalescedEvents?.() ?? []     // schnelle striche haben mehr punkte als bilder
    for (const q of alle.length ? alle : [e]) streichen.zieh(q.clientX, q.clientY - halt(e), q.timeStamp)
  }
})
for (const n of ['pointerup', 'pointercancel']) leinwand.addEventListener(n, e => { ton.auf(); if (gedrueckt) klickEnde(e.timeStamp - gedrueckt.t); if (e.pointerId === zieht) { zieht = null; streichen.hoch() } })
addEventListener('keydown', e => {
  if (bann && !e.repeat && (e.key === ' ' || e.key === 'Enter') && e.target === document.body) { e.preventDefault(); return nehmen() }
  if (e.repeat || bann || chronik.voll || !zettel.hidden || (e.key !== ' ' && e.key !== 'Enter') || e.target !== document.body) return
  e.preventDefault(); ton.auf()
  if (zeitung.offen) zeitung.weglegen(t); else if (an) klick(e)
})
addEventListener('keyup', e => { if (gedrueckt?.art === 'taste') klickEnde(e.timeStamp - gedrueckt.t) })
for (const n of ['gesturestart', 'contextmenu']) document.addEventListener(n, e => e.preventDefault())

const laut = $('#laut')
const lautZeigen = () => laut.classList.toggle('stumm', ton.stumm)
laut.onclick = () => { ton.umschalten(); lautZeigen() }
lautZeigen()

// ---- wie heißt du ----

const MAX = 8
const formular = $('#name'), feld = formular.querySelector('input'), schild = formular.querySelector('label')
let formularUhr = 0, fragt = false

function nameFragen() {
  if (fragt) return
  fragt = true
  formular.classList.add('da')
  extraAb = 1e9        // die zeitung wartet auf den namen
  feld.value = ''
  nochZeit()
}
const nochZeit = () => { clearTimeout(formularUhr); formularUhr = setTimeout(nameZu, 60e3) }
function nameZu() {
  if (!fragt) return
  fragt = false
  clearTimeout(formularUhr)
  formular.classList.remove('da', 'nein')
  feld.blur()
  extraAb = Math.max(t + 0.35, geburt + 2.6)
}
function nameAntwort(ok) {
  if (ok) return nameZu()
  schild.textContent = 'NOT THAT'
  formular.classList.remove('nein'); void formular.offsetWidth; formular.classList.add('nein')
  navigator.vibrate?.(60)
  for (const i of [0, 0.09]) ton.spiel('taste', { laut: 0.9, tempo: 0.55, in: i })
  feld.select()
  nochZeit()
}
feld.addEventListener('input', e => {
  if (e.isComposing) return
  const sauber = [...feld.value.normalize('NFC').replace(/[^\p{Script=Latin}\p{M}0-9 ._'’-]/gu, '').replace(/’/g, "'")].slice(0, MAX).join('')
  if (sauber !== feld.value) feld.value = sauber
  schild.textContent = 'LIT BY'
  formular.classList.remove('nein')
  ton.spiel('taste', { laut: 0.5, tempo: 0.95 + Math.random() * 0.1 })
  nochZeit()
})
formular.addEventListener('submit', e => { e.preventDefault(); if (feld.value.trim()) schick('name', feld.value); else nameZu() })

// ---- schilder an der wand ----

const flaggen = {}
function flagge(l) {
  if (!l) return null
  if (!(l in flaggen)) { flaggen[l] = null; const i = new Image(); i.onload = () => { flaggen[l] = i }; i.src = lade('flaggen/' + l.toLowerCase() + '.webp') }
  return flaggen[l]
}

function zeile(sch, text, em, l) {
  sch.mal(text + (l && flagge(l) ? l : ''), (x, b, h) => {
    sch.flagge = null
    const f = l && flagge(l), fb = f ? em * 1.05 : 0
    x.font = `${em}px Franklin`
    const w = x.measureText(text).width + (f ? fb + em * 0.42 : 0), k = Math.min(1, b * 0.98 / w)
    x.translate(b / 2 - w * k / 2, h / 2 + em * 0.34 * k)
    x.scale(k, k)
    x.fillText(text, 0, 0)
    if (f) sch.flagge = { bild: f, x: w * k / 2 - fb * k / 2, y: (0.72 * em - fb * 0.375 - em * 0.34) * k, b: fb * k }
  })
}

// hängt extra und kriegt kein kerzenlicht ab, sonst schaut österreich aus wie spanien
function flaggeHaengen(sch) {
  const f = sch.flagge, m = sch.stoff ??= new THREE.Mesh(new THREE.PlaneGeometry(1, 0.75), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false }))
  if (!m.parent) { m.renderOrder = 2; szene.add(m) }
  m.visible = !!f && sch.m.visible
  if (!m.visible) return
  if (m.bild !== f.bild) {
    m.bild = f.bild
    m.material.map?.dispose()
    const t = m.material.map = new THREE.Texture(f.bild)
    t.colorSpace = THREE.SRGBColorSpace
    t.needsUpdate = m.material.needsUpdate = true
  }
  const s = sch.m.scale.x
  m.position.copy(sch.m.position)
  m.position.x += f.x * s; m.position.y += f.y * s; m.position.z += 0.03
  m.scale.setScalar(f.b * s)
  m.material.color.setScalar(mix(0.8, 0.45, nacht))
}

// zählwerk: die alte ziffer rutscht raus, die neue kommt nach. runterzählen von oben, raufzählen von unten
const werk = { text: '', wert: 0, z: [] }
let rollt = false
const ROLL = 0.44
function grosseZahl(text, wert) {
  if (text !== werk.text) {
    const passt = text.length === werk.text.length && text.replace(/\d/g, '') === werk.text.replace(/\d/g, '') && !ruhig
    const zehntel = text.at(-2) === '.'
    werk.z = [...text].map((c, i) => {
      const q = werk.z[i], h = text.length - 1 - i
      if (!passt || !q) return { c, ab: -9 }
      if (c === q.c) return q
      return { c, alt: q.c, ab: zehntel && !h ? -9 : t + h * 0.035, r: wert <= werk.wert ? 1 : -1 }
    })
    werk.text = text
    werk.wert = wert
  }
  rollt = werk.z.some(q => t - q.ab < ROLL)
  zahl.mal(text + (rollt ? t : ''), (x, b, h) => {
    x.font = '10px Franklin'
    const breit = c => /\d/.test(c) ? 6.35 : c === ' ' ? 2.4 : c === 'd' ? 6 : 3.3
    const m = x.measureText('0'), hoch = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
    const w = [...text].reduce((q, c) => q + breit(c), 0), k = Math.min(b * 0.99 / w, h * 0.94 / hoch)
    x.translate(b / 2 - w * k / 2, h / 2 + (hoch / 2 - m.actualBoundingBoxDescent) * k)
    x.scale(k, k)
    x.textAlign = 'center'
    let X = 0
    for (const q of werk.z) {
      const u = klemm((t - q.ab) / ROLL), mitte = X + breit(q.c) / 2
      if (u < 1 && q.alt) {
        const e = 1 + 2.1 * (u - 1) ** 3 + 1.1 * (u - 1) ** 2, weg = hoch * 1.16       // rastet mit kleinem überschwung ein
        x.fillText(q.alt, mitte, e * weg * q.r)
        x.fillText(q.c, mitte, (e - 1) * weg * q.r)
      } else x.fillText(q.c, mitte, 0)
      X += breit(q.c)
    }
    if (!rollt) return
    // oben und unten weich weg, sonst schaut es abgeschnitten aus
    x.setTransform(1, 0, 0, 1, 0, 0)
    const g = x.createLinearGradient(0, 0, 0, zahl.c.height)
    for (const [o, a] of [[0, 0], [0.045, 1], [0.955, 1], [1, 0]]) g.addColorStop(o, `rgba(0,0,0,${a})`)
    x.globalCompositeOperation = 'destination-in'
    x.fillStyle = g
    x.fillRect(0, 0, zahl.c.width, zahl.c.height)
    x.globalCompositeOperation = 'source-over'
  })
}

// ---- klopfen ----

// auf die wand tippen klopft, und zwar bei allen
const mauer = new THREE.Plane(new THREE.Vector3(0, 0, 1), -WAND), hinsehen = new THREE.Raycaster(), klopfer = []
function klopf(x, y, laut, l, innen) {
  // wer einen schmäleren bildschirm hat sieht es am rand
  const rand = Math.tan(kamera.fov * Math.PI / 360) * (kamera.position.z - WAND) * kamera.aspect * 0.93
  x = klemm(x, -rand, rand)
  // das kommt von hinter der wand. da ist aber nix
  if (innen) ton.spiel('innen', { laut: 0.9, tempo: 0.8 + Math.random() * 0.1, pan: x / rand * 0.5 })
  else ton.spiel('klopf' + (1 + Math.floor(Math.random() * 3)), { laut, tempo: 0.84 + Math.random() * 0.12, pan: x / rand * 0.7 })
  for (let i = 0; i < 3; i++) rauch.los(x + (Math.random() - 0.5) * 1.6, y + (Math.random() - 0.5), WAND + 0.6, 0.6 + Math.random() * 0.5, 0.42, 1)
  zuck = Math.max(zuck, innen ? 0.6 : 0.1)
  if (!l) return
  flagge(l)          // schon mal laden
  let k = klopfer.find(k => t > k.bis)
  if (!k) { if (klopfer.length > 9) return; klopfer.push(k = { sch: { m: { visible: false, position: new THREE.Vector3(), scale: new THREE.Vector3() } } }) }
  Object.assign(k, { l, x, y, ab: t, bis: t + 1.9 })
}
function klopferZeigen() {
  for (const k of klopfer) {
    const u = t - k.ab, f = flagge(k.l), da = t < k.bis && f
    k.sch.flagge = da ? { bild: f, x: 0, y: 0, b: 1.7 } : null
    k.sch.m.visible = !!da
    k.sch.m.position.set(k.x, k.y + u * 0.7, WAND + 0.05)
    k.sch.m.scale.setScalar(weich(0, 0.12, u) * (1 + 0.35 * Math.exp(-u * 9)))
    flaggeHaengen(k.sch)
    if (k.sch.stoff) k.sch.stoff.material.opacity = weich(1.9, 1.3, u)
  }
}

// ---- about ----

const zettel = $('#zettel')
function erklaeren(an) {
  if (zettel.hidden === !an) return
  zettel.hidden = !an
  $('#about').ariaExpanded = String(an)
  if (an) zettel.querySelector('button').focus({ preventScroll: true })
  try { history.replaceState(history.state, '', an ? '#about' : location.pathname + location.search) } catch {}
}
$('#about').onclick = () => { ton.auf(); erklaeren(zettel.hidden); ton.spiel('blatt', { laut: 0.35, tempo: 1.4 }) }
zettel.onclick = e => { if (e.target === zettel || e.target.closest('button')) { erklaeren(false); ton.spiel('blatt', { laut: 0.3, tempo: 1.6 }) } }
addEventListener('keydown', e => { if (e.key === 'Escape') erklaeren(false) })
addEventListener('hashchange', () => erklaeren(location.hash === '#about'))
erklaeren(location.hash === '#about')

// wer zum ersten mal da ist kriegt den zettel von selber
let kannKlicken = false
try {
  kannKlicken = localStorage.kannKlicken === '1'
  if (!localStorage.warda) { localStorage.warda = '1'; zettel.hidden = false }
} catch {}

function handMalen(sek, nimm) {
  const zu = sek > 0
  const wort = nimm || (!zu && an && !kannKlicken ? 'click!' : '')      // wer noch nie geklickt hat kriegts dazugeschrieben
  hand.mal(zu ? 'z' + uhr(sek) : wort ? 'w' + wort : 'h', (x, b, h) => {
    x.save()
    const k = zu ? 0.0031 : wort ? 0.0040 : 0.0046
    x.globalAlpha = zu ? 0.3 : 1
    x.translate(b / 2 - 610 * k, zu ? 1.75 : wort ? 2.35 : h / 2 + 283 * k)
    x.scale(k, -k)
    x.fill(HAND)
    x.restore()
    if (wort) { x.font = '1.7px Franklin'; x.textAlign = 'center'; return x.fillText(wort, b / 2, 4.05) }
    if (!zu) return
    x.font = '1.75px Franklin'; x.textAlign = 'center'
    x.fillText(uhr(sek), b / 2, 3.55)
  })
}

const creme = new THREE.Color(0xf3e3c1), rot = new THREE.Color(0xff5a2a), kalt = new THREE.Color(0x9db4e6), warm = new THREE.Color(0xffb36b)

function beschriften(w) {
  const da = s || bann
  for (const x of schilder) x.m.visible = !!da
  if (!da) return

  const tan = Math.tan(kamera.fov * Math.PI / 360), dist = kamera.position.z - WAND
  const anWand = n => kamera.position.y + Math.tan(kamera.rotation.x + Math.atan(n * tan)) * dist
  const eng = dist / 77.6 * Math.min(1, kamera.aspect / 0.462), breit = weich(0.8, 1.3, kamera.aspect), gross = eng * mix(1, 1.32, breit)
  kopfzeile.ort(0, anWand(mix(an ? 0.765 : 0.78, 0.85, breit)), gross)
  zahl.ort(0, anWand(mix(0.575, 0.6, breit)), gross)
  unterzeile.ort(0, anWand(mix(0.4, 0.365, breit)), gross)
  const fy = kamera.position.y + (kerze.dochtY() + 1 - kamera.position.y) * dist / kamera.position.z
  const z = t % 2.6, stups = an && frei() > 0 ? -1.1 + Math.sin(t * 40) * nein * 0.25 : (z < 0.9 ? Math.sin(z / 0.9 * Math.PI * 2) ** 2 : 0) * 0.75
  hand.ort((-6.5 + stups) * eng, Math.max(fy, 5), eng)
  hand.m.rotation.z = 0

  if (bann) {
    const u = t - bannAb, w = sturz() * (s?.d ?? 600), faellt = bannVon && u < 1.5
    zeile(kopfzeile, faellt ? 'the internet’s candle goes out in' : bann.mal > 1 ? T.bann2 : T.bann1, faellt ? 1.06 : 1.45)
    grosseZahl(faellt ? uhr(w, true) : '0:00', w)
    handMalen(0, T.nimm)
    hand.m.visible = !!oede && u > 4
    // zuerst warum, dann die hand. die zwei haben nicht nebeneinander platz
    zeile(unterzeile, T.warum, 0.92)
    unterzeile.m.visible = !faellt && !hand.m.visible
    if (bann.bis > 0 && jetzt() > bann.bis + 1500) location.reload()
  } else if (an) {
    zeile(kopfzeile, 'the internet’s candle goes out in', 1.06)
    grosseZahl(uhr(w * s.d, true), w * s.d)
    if (t < absageBis) zeile(unterzeile, absage, 1.15, absageLand)
    else if (!kannKlicken) zeile(unterzeile, 'click the candle to keep it burning', 1.05)
    else zeile(unterzeile, 'time since last click  ' + uhr(Math.max(0, jetzt() - s.k) / 1000), 0.92, s.l)
    handMalen(Math.ceil(frei()))
    hand.m.visible = sicht < 0.12 && !du.farm
  } else if (streichen.modus === 'feuer') {
    zeile(kopfzeile, 'LIGHT THE CANDLE', 1.7)
    grosseZahl(uhr(streichen.feuerRest, true), streichen.feuerRest)
    unterzeile.m.visible = false
    // hand zeigt von oben auf den docht
    handMalen(0)
    hand.ort(0.12, 3.7 * eng + Math.sin(t * 6) * 0.35, eng * 0.9)
    hand.m.rotation.z = -Math.PI / 2
  } else {
    if (streichen.modus === 'geist') zeile(kopfzeile, 'SOMEONE HAS FIRE', 1.5, feuerLand)
    else zeile(kopfzeile, 'OUT SINCE ' + wann(s.aus - versatz), 1.5)
    grosseZahl(uhr(Math.max(0, jetzt() - s.aus) / 1000), jetzt() - s.aus)
    if (s.c) zeile(unterzeile, s.c > 1 ? `one of the last ${s.c.toLocaleString('en-US')} matches works` : 'the next strike lights it', 1.15)
    hand.m.visible = false
  }

  for (const x of [kopfzeile, unterzeile]) flaggeHaengen(x)
  klopferZeigen()
  ringeZeigen()

  const eilt = an ? weich(0.14, 0.03, w) : 0
  for (const x of schilder) {
    x.m.material.color.copy(creme)
    x.m.material.emissive.copy(warm).lerp(kalt, nacht)
    x.m.material.emissiveIntensity = mix(0.13, 0.2, nacht)
  }
  zahl.m.material.color.lerp(rot, eilt)
  zahl.m.material.emissive.lerp(rot, eilt)
  zahl.m.material.emissiveIntensity += eilt * (0.45 + 0.25 * Math.sin(t * 7))
}

// ---- ecken, titel, icon ----

const links = $('#links b'), rechts = $('#rechts b'), oben = $('#jetzt b')
let letzteEcke = 0, genau = false, genauUhr = 0

// 26. dez 19:32, und beim drüberfahren (am handy antippen) wie lang das her ist
function seit(ms) {
  const d = new Date(ms), jahr = d.getFullYear() !== new Date().getFullYear()
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(jahr && { year: 'numeric' }) }) + ', ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}
function lang(ms) {
  const x = Math.max(0, Math.floor(ms / 1000))
  const teile = [[Math.floor(x / 86400), 'd'], [Math.floor(x / 3600) % 24, 'h'], [Math.floor(x / 60) % 60, 'min'], [x % 60, 's']]
  return teile.filter(([n]) => n).map(([n, e]) => n + e).join(' ') || '0s'
}
function genauer(an, wieLang) {
  clearTimeout(genauUhr)
  ecke.style.minWidth = an ? ecke.offsetWidth + 'px' : ''     // sonst rutscht der kürzere text unter der maus weg
  genau = an
  letzteEcke = 0
  if (wieLang) genauUhr = setTimeout(genauer, wieLang, false)
}
const ecke = $('#links')
ecke.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') genauer(true) })
ecke.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') genauer(false) })
ecke.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') genauer(!genau, 5000) })

function ecken(w) {
  if (performance.now() - letzteEcke < 200) return
  if (bann) { icon(0); oede?.post.tick() }
  if (bann || !s) return
  letzteEcke = performance.now()
  document.body.classList.toggle('aus', !an)
  document.body.classList.toggle('offline', !verbunden)
  links.textContent = an ? (genau ? 'Burning for ' + lang(jetzt() - s.g) : 'Burning since ' + seit(s.g)) : s.x.toLocaleString('en-US')
  rechts.textContent = s.n.toLocaleString('en-US')
  if (chronik.offen) { oben.textContent = an ? uhr(w * s.d, true) : `OUT ${uhr(Math.max(0, jetzt() - s.aus) / 1000)}`; chronik.tick() }
  const titel = an ? `the internet’s candle (${uhr(w * s.d)})` : `the internet’s candle is gone (${uhr(Math.max(0, jetzt() - s.aus) / 1000)})`
  if (document.title !== titel) { document.title = titel; $('#vorlesen').textContent = titel }
  icon(an ? Math.ceil(w * 9) : 0)
  const leer = !an && streichen.warten(jetzt())
  $('#warte').hidden = !leer
  if (leer) $('#warte b').textContent = uhr(Math.ceil(leer))
}

let iconAlt = -1
function icon(h) {
  if (h === iconAlt) return
  iconAlt = h
  const c = document.createElement('canvas')
  c.width = c.height = 16
  const x = c.getContext('2d'), p = (f, a, b, w, hh) => { x.fillStyle = f; x.fillRect(a, b, w, hh) }
  p('#e6dfcf', 1, 14, 14, 2)
  p('#ecd9ae', 6, 14 - h, 4, h)
  if (h) { p('#ff9a2e', 7, 9 - h, 2, 4); p('#ffd989', 7, 11 - h, 2, 2) } else { p('#5b5650', 7, 12, 2, 2); p('#ff5a2a', 7, 11, 1, 1) }
  $('link[rel=icon]').href = c.toDataURL()
}

// im hintergrund malt der browser nix, aber der tab-titel soll weiterlaufen
setInterval(() => { if (document.hidden && s) ecken(an ? wachs() : 0) }, 1000)

// ---- foto für die zeitung ----

function knipsen() {
  for (const x of schilder) { x.m.visible = false; if (x.stoff) x.stoff.visible = false }     // die uhr hat auf dem foto nix verloren
  r.render(szene, kamera)
  const [x, y] = px(0, kerze.dochtY() + 0.5, 0), c = document.createElement('canvas'), k = leinwand.width / innerWidth
  const b = Math.min(innerWidth, innerHeight * 0.62) * 0.96, h = b / 1.4
  c.width = 420; c.height = 300
  c.getContext('2d').drawImage(leinwand, (x - b / 2) * k, (y - h * 0.56) * k, b * k, h * k, 0, 0, 420, 300)
  beschriften(wachs())
  r.render(szene, kamera)
  return c
}

// ---- jedes bild ----

let dpr = Math.min(devicePixelRatio || 1, 2), langsam = 0, alt = 0, nummer = 0
function groesse() {
  r.setPixelRatio(dpr)
  r.setSize(innerWidth, innerHeight, false)
  kamera.aspect = innerWidth / innerHeight
}
addEventListener('resize', groesse)
groesse()

const wackelig = (t, a) => Math.sin(t * 11.3 + a) * Math.sin(t * 7.1 + a * 2) * 0.6 + Math.sin(t * 3.1 + a * 5) * 0.4

function bild(ms) {
  if (oede?.laeuft) return oede.bild(ms)
  // wenn sie nur ruhig brennt reichen 30 bilder, spart akku
  const takt = an && sicht === 0 && blitz < 0.02 && zuck < 0.02 && !zeitung.m.visible && !rollt && Math.abs(luft) < 0.03 ? 1 / 30 : 1 / 60
  const echt = ms / 1000 - alt, dt = Math.min(0.05, Math.max(0.001, echt))
  if (echt < takt - 0.004) return
  // schwache geräte kriegen weniger pixel
  if (alt && echt > takt * 1.8 && echt < 1) langsam += echt > 0.08 ? 4 : 1
  else langsam = Math.max(0, langsam - 0.5)
  if (langsam > 90 && dpr > 0.5) { dpr = Math.max(0.5, dpr * 0.78); langsam = 0; groesse() }
  alt = ms / 1000
  t += dt

  // wachs mit feder, damit es nach einem klick raufschnalzt
  // und beim wieder anzünden wächst sie genau so schnell wie die kamera rauffährt
  const w = an ? wachs() : 0
  wTempo += ((w * (an ? weich(1, 0.04, sicht) : 1) - wSicht) * 90 - wTempo * 11) * dt
  wSicht += wTempo * dt
  if (Math.abs(w - wSicht) < 0.0005 && Math.abs(wTempo) < 0.002) wSicht = w
  kerze.setz(wSicht)

  if (bann && an && t - bannAb > 1.5) sterben()

  // flamme
  const p = (t - tod) / 0.98
  if (an) kraft += ((w < 0.12 ? mix(0.4, 1, w / 0.12) : 1) * weich(-0.1, 1.2, t - geburt) - kraft) * (1 - Math.exp(-dt * 7))
  else if (p < 1) { kraft = Math.min(kraft, (1 - p) * (0.35 + 0.65 * Math.abs(Math.sin(p * 27)))) }
  else if (kraft > 0) { kraft = 0; if (tod > 0) { const y = kerze.dochtY(); faden.los(0.12, y - 0.1, 0.05); rauch.los(0.1, y, 0, 0.5, 0.3, 2.5) } }
  blitz *= Math.exp(-dt * 2.4)
  zuck *= Math.exp(-dt * 3.2)
  luft *= Math.exp(-dt * 2.6)
  nein *= Math.exp(-dt * 5)
  glimmen *= Math.exp(-dt * 0.22)
  const matt = an ? weich(0.16, 0.02, w) : 0
  const f = 1 + wackelig(t, 1) * (0.035 + matt * 0.16) * (ruhig ? 0.3 : 1) + zuck * 0.22 * Math.sin(t * 23) + blitz * 0.35
  const y = kerze.dochtY(), wind = wackelig(t * 0.45, 4) * 0.12 + zuck * Math.sin(t * 17) * 0.35 + klemm(luft, -1.3, 1.3)
  flamme.gruppe.position.set(0.12, y - 0.32, 0.04)
  flamme.setz(kraft * f, t, wind, blitz)
  kerze.glut(kraft * f * (1 + blitz * 0.6))
  kerze.ember(kraft > 0.05 ? 0.6 : glimmen)

  // streichholz und alles was fliegt
  const h = streichen.tick(dt, t, { docht: proj.set(0.12, y, 0).clone(), an, zuschauen: !!bann || sicht < 0.72 || streichen.modus === 'geist' })
  funken.tick(dt); ferne.tick(dt); faden.tick(dt, t)
  rauch.tick(dt, klemm(kraft + h.hell * 0.6))

  // licht wandert dahin wo es grad brennt
  const kl = kraft * f, summe = kl + h.hell + 1e-6, k = kl / summe
  licht.position.set(mix(h.x, 0.1 + wind * 0.7 + wackelig(t, 2) * 0.05, k), mix(h.y + 1.4, y + 1.7 * Math.max(0.4, kraft), k), mix(h.z + 1.2, 0.1, k))
  licht.decay = mix(1.35, 1.9, k)
  licht.intensity = kl * mix(330, 560, weich(0, 0.5, wSicht)) * (1 + blitz * 0.9) + h.hell * 62
  licht.color.setRGB(1, mix(0.36, 0.33, k) - matt * 0.07, mix(0.115, 0.075, k) - matt * 0.03)
  if (summe > 0.01) licht.shadow.needsUpdate = nummer++ % 2 === 0
  const heller = klemm(kl + h.hell * 0.5, 0, 1.4)
  S.rest.intensity = heller * 0.5

  nacht += ((1 - klemm(heller * 1.6)) - nacht) * (1 - Math.exp(-dt * (heller > 0.3 ? 9 : 0.9)))
  S.mond.intensity = 0.8 * nacht
  S.fenster.material.color.setRGB(0.017, 0.031, 0.066).multiplyScalar(nacht)
  szene.environmentIntensity = 0.05 * nacht + heller * 0.32
  iris += ((an || heller > 0.5 ? 1 : 1.6) - iris) * (1 - Math.exp(-dt * (heller > 0.5 ? 5 : 0.7)))
  r.toneMappingExposure = iris
  ton.stimmung(kl, bann ? 1 : 1 - klemm(kl * 2))

  // kamera
  if (t > sichtAb) sicht += klemm(sichtZiel - sicht, -dt * sichtTempo, dt * sichtTempo)
  const q = weich(0, 1, sicht), eng = Math.max(1, 0.43 / kamera.aspect)
  wackel *= Math.exp(-dt * 6)
  const ww = ruhig ? 0 : wackel
  kamera.position.set(Math.sin(t * 61) * ww * 0.5, mix(20, 15, q) + Math.sin(t * 53) * ww * 0.6, mix(64.6, 50, q) * eng)
  kamera.rotation.x = mix(-0.0865, -0.264, q)
  kamera.updateProjectionMatrix()
  kamera.updateMatrixWorld()

  if (extraAb && t > extraAb && neueZeitung) { extraAb = 0; zeitung.setz(neueZeitung.z, foto); neueZeitung = null; zeitung.extrablatt(t) }
  wackel = Math.max(wackel, zeitung.tick(dt, t))

  const wJetzt = an ? wachs() : 0
  beschriften(wJetzt)
  ecken(wJetzt)
  if (!chronik.voll) r.render(szene, kamera)

  if (knips >= 0 && an && !chronik.voll && (knips -= dt) < 0) {
    foto = knipsen()
  }
}

bauZeiger({
  flamme() {
    const y = kerze.dochtY(), [x, unten] = px(0.12, y, 0), [, oben] = px(0.12, y + 4.4 * kraft, 0), [, cm] = px(0.12, y - 1, 0)
    return { x, unten, oben, cm: cm - unten, kraft: chronik.voll || zeitung.offen ? 0 : kraft }
  },
  weg: () => zieht !== null       // da hat man eh das holz in der hand
})
r.setAnimationLoop(bild)
