// ton für die banlands. was wo herkommt kommt auch wirklich von dort, mit kopfhörern hört man es hinter sich
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const SCHLEIFEN = ['drohn', 'oedwind', 'fluestern', 'atem', 'viele', 'herz', 'schnauf', 'summen', 'stoff', 'murmel']

// auspacken geht schon bevor wer geklickt hat
export async function ladeKlang(lade) {
  const roh = new OfflineAudioContext(2, 1, 44100), b = {}
  const hol = async n => { try { b[n] = await roh.decodeAudioData(await (await fetch(lade('oede/ton/' + n + '.mp3'))).arrayBuffer()) } catch {} }
  const [karte] = await Promise.all([fetch(lade('oede/ton/einzel.json')).then(r => r.json()), hol('einzel'), hol('drohn'), hol('atem')])
  // der rest darf nachkommen
  const rest = Promise.all([...SCHLEIFEN.filter(n => !b[n]), 'heim'].map(hol))
  return { b, karte, rest }
}

export function bauKlang(ton, { b, karte, rest }) {
  const c = ton.kontext
  if (!c) return stumm()
  const jetzt = () => c.currentTime
  const hin = (p, x, zeit = 0.05) => p.setTargetAtTime(x, jetzt(), Math.max(0.001, zeit / 3))
  const knoten = (x = 1) => { const g = c.createGain(); g.gain.value = x; return g }
  const tiefpass = f => { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = f; q.Q.value = 0.4; return q }

  // alles -> kopf (dumpf wenn die angst kommt) -> ausgang
  const kopf = tiefpass(20000), raum = knoten(), einzel = knoten(), nass = knoten()
  raum.connect(kopf); einzel.connect(kopf); nass.connect(kopf)
  kopf.connect(ton.ausgang)

  let halle = null
  function hall(sek, stark = 0.5) {
    const n = Math.floor(c.sampleRate * sek), ir = c.createBuffer(2, n, c.sampleRate)
    for (let k = 0; k < 2; k++) {
      const d = ir.getChannelData(k)
      let y = 0
      for (let i = 0; i < n; i++) { const t = i / n; y += (Math.random() * 2 - 1 - y) * (0.62 * (1 - t) ** 2 + 0.03); d[i] = y * (1 - t) ** 2.6 * (i < 500 ? i / 500 : 1) }
    }
    const f = c.createConvolver(), g = knoten(0)
    f.buffer = ir
    f.connect(g).connect(nass)
    if (halle) { const alt = halle; hin(alt.g.gain, 0, 0.6); setTimeout(() => { alt.f.disconnect(); alt.g.disconnect() }, 3000) }
    hin(g.gain, stark * 2.2, 0.4)
    halle = { f, g }
  }

  function richtung(ort, ref = 1, roll = 1.15) {
    const p = c.createPanner()
    p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = roll
    setzen(p, ...ort)
    return p
  }
  function setzen(p, x, y, z) {
    if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z } else p.setPosition(x, y, z)
  }

  let ohr = [0, 0, 0]
  const L = c.listener
  function hoerer(x, y, z, fx, fy, fz) {
    ohr = [x, y, z]
    if (L.positionX) { L.positionX.value = x; L.positionY.value = y; L.positionZ.value = z; L.forwardX.value = fx; L.forwardY.value = fy; L.forwardZ.value = fz; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0 }
    else { L.setPosition(x, y, z); L.setOrientation(fx, fy, fz, 0, 1, 0) }
  }

  // ort = [x, y, z] in metern, sonst mitten im kopf
  function spiel(n, { laut = 1, tempo = 1, ort, pan = 0, hallig = 0.35, tief = 0, in: spaeter = 0, ref } = {}) {
    if (!b.einzel || !karte[n] || c.state !== 'running') return
    const [ab, dauer] = karte[n], q = c.createBufferSource(), g = knoten(laut)
    q.buffer = b.einzel
    q.playbackRate.value = tempo
    let k = q
    if (tief) { const f = tiefpass(tief); k.connect(f); k = f }
    k.connect(g)
    if (ort) { const p = richtung(ort, ref); g.connect(p); p.connect(einzel) }
    else if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(einzel) }
    else g.connect(einzel)
    if (halle && hallig) { const h = knoten(hallig * (ort ? 1 / (1 + Math.hypot(ort[0] - ohr[0], ort[2] - ohr[2]) * 0.12) : 1)); g.connect(h).connect(halle.f) }
    q.start(jetzt() + spaeter, Math.max(0, ab - 0.006), dauer + 0.03)
  }

  const laeuft = []
  function schleife(n, { ort, tief = 20000, zu = raum, ref, roll } = {}) {
    const g = knoten(0), f = tiefpass(tief), p = ort ? richtung(ort, ref, roll) : null
    let q = null, soll = 0, tempo = 1, weg = false
    f.connect(g)
    if (p) g.connect(p).connect(zu); else g.connect(zu)
    const los = () => {
      if (weg || q || !b[n]) return
      const d = b[n].getChannelData(0), r = b[n].sampleRate
      let a = 0, e = d.length - 1
      while (a < 6000 && Math.abs(d[a]) < 0.002) a++
      while (e > d.length - 6000 && Math.abs(d[e]) < 0.002) e--
      q = c.createBufferSource()
      q.buffer = b[n]; q.loop = true; q.loopStart = a / r; q.loopEnd = e / r
      q.playbackRate.value = tempo
      q.connect(f)
      q.start(0, q.loopStart + Math.random() * (q.loopEnd - q.loopStart) * (n === 'herz' ? 0 : 1))
    }
    if (b[n]) los(); else rest.then(los)
    const s = {
      laut(x, zeit = 0.4) { if (Math.abs(x - soll) < 0.002) return; soll = x; hin(g.gain, x, zeit) },
      jetzt(x) { soll = x; g.gain.cancelScheduledValues(jetzt()); g.gain.setTargetAtTime(x, jetzt(), 0.012) },
      tief(x, zeit = 0.3) { hin(f.frequency, x, zeit) },
      tempo(x) { tempo = x; if (q) hin(q.playbackRate, x, 0.4) },
      ort(x, y, z) { if (p) setzen(p, x, y, z) },
      weg(zeit = 0.5) { weg = true; hin(g.gain, 0, zeit); setTimeout(() => { try { q?.stop() } catch {} g.disconnect() }, zeit * 1000 + 600); laeuft.splice(laeuft.indexOf(s), 1) }
    }
    laeuft.push(s)
    return s
  }

  function musik(n, laut = 0.8) {
    if (!b[n]) return
    const q = c.createBufferSource(), g = knoten(laut)
    q.buffer = b[n]
    q.connect(g).connect(ton.ausgang)
    q.start()
    return { weg(zeit = 1) { hin(g.gain, 0, zeit) } }
  }

  return {
    hall, hoerer, spiel, schleife, musik,
    // auf einmal ist es totenstill, danach kommt es langsam wieder
    stille(sek, zurueck = 2) {
      raum.gain.cancelScheduledValues(jetzt())
      raum.gain.setTargetAtTime(0, jetzt(), 0.012)
      raum.gain.setTargetAtTime(1, jetzt() + sek, zurueck / 3)
    },
    dumpf(x) { hin(kopf.frequency, 20000 * (0.045 ** klemm(x)), 0.25) },
    aus(zeit = 1) { hin(raum.gain, 0, zeit); hin(einzel.gain, 0, zeit); hin(nass.gain, 0, zeit) }
  }
}

// kein ton da, geht trotzdem
function stumm() {
  const nix = () => {}, s = { laut: nix, jetzt: nix, tief: nix, tempo: nix, ort: nix, weg: nix }
  return { hall: nix, hoerer: nix, spiel: nix, schleife: () => s, musik: () => ({ weg: nix }), stille: nix, dumpf: nix, aus: nix }
}
