const NAMEN = 'kratz zuend zisch fauch aus tod schachtel holz blatt klatsch presse wumm taste flamme wind fern1 fern2 fern3 klopf1 klopf2 klopf3 innen tick1 tick2'.split(' ')
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

export function bauTon(lade) {
  let c = null, haupt, kratz, kerze, holz, wind
  let stumm = false
  try { stumm = localStorage.stumm === '1' } catch {}
  const fertig = {}, wartend = []
  // schon vor dem ersten tippen auspacken, sonst ist genau der erste klick stumm
  const vorab = window.OfflineAudioContext && new OfflineAudioContext(1, 1, 44100)
  if (vorab) setTimeout(() => {
    for (const n of NAMEN) fetch(lade('ton/' + n + '.mp3')).then(r => r.arrayBuffer()).then(b => vorab.decodeAudioData(b)).then(b => { fertig[n] = b; if (c) schleifen(n) }).catch(() => {})
  }, 600)

  // darf erst nach dem ersten antippen loslegen, sonst blockt der browser
  function auf() {
    if (c) { if (c.state !== 'running') c.resume(); return }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    c = new AC()
    haupt = c.createGain()
    haupt.gain.value = stumm ? 0 : 0.85
    const grenze = c.createDynamicsCompressor()
    grenze.threshold.value = -8
    grenze.ratio.value = 6
    haupt.connect(grenze).connect(c.destination)
    for (const n in fertig) schleifen(n)
    c.onstatechange = () => {
      if (c.state === 'running') for (const [n, o, t] of wartend.splice(0)) if (performance.now() - t < 400) spiel(n, o)
    }
    c.resume()
  }

  function spiel(n, o = {}) {
    if (!c || !fertig[n]) return
    if (c.state !== 'running') return void wartend.push([n, o, performance.now()])
    const { laut = 1, tempo = 1, pan = 0, in: spaeter = 0 } = o
    const q = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.()
    q.buffer = fertig[n]; q.playbackRate.value = tempo
    g.gain.value = laut
    if (p) { p.pan.value = klemm(pan, -1, 1); q.connect(g).connect(p).connect(haupt) } else q.connect(g).connect(haupt)
    q.start(c.currentTime + spaeter, 0.02)
  }

  // mp3 hat vorne und hinten ein bissl stille, die würd man bei jeder runde hören
  function schleife(n, filter) {
    const b = fertig[n], d = b.getChannelData(0)
    let a = 0, e = d.length - 1
    while (a < 6000 && Math.abs(d[a]) < 0.002) a++
    while (e > d.length - 6000 && Math.abs(d[e]) < 0.002) e--
    const q = c.createBufferSource(), g = c.createGain()
    q.buffer = b; q.loop = true
    q.loopStart = a / b.sampleRate; q.loopEnd = e / b.sampleRate
    g.gain.value = 0
    if (filter) q.connect(filter).connect(g); else q.connect(g)
    g.connect(haupt)
    q.start(0, q.loopStart)
    return { q, g, filter }
  }

  function schleifen(n) {
    if (n === 'kratz') {
      const f = c.createBiquadFilter()
      f.type = 'peaking'; f.gain.value = 7; f.Q.value = 0.8; f.frequency.value = 2500
      kratz = schleife(n, f)
    }
    if (n === 'flamme') { kerze = schleife(n); holz = schleife(n); holz.q.playbackRate.value = 1.35 }
    if (n === 'wind') wind = schleife(n)
  }

  const hin = (p, x, zeit) => p.setTargetAtTime(x, c.currentTime, zeit)

  return {
    auf,
    get kontext() { return c },
    get ausgang() { return haupt },
    get stumm() { return stumm },
    umschalten() {
      stumm = !stumm
      try { localStorage.stumm = stumm ? '1' : '0' } catch {}
      auf()
      if (c) hin(haupt.gain, stumm ? 0 : 0.85, 0.05)
      return stumm
    },
    spiel,
    kratzen(v, druck) {
      if (!kratz) return
      hin(kratz.g.gain, v > 2.5 ? klemm((v - 2) / 46) ** 0.65 * (0.3 + 0.7 * druck) * 1.8 : 0, 0.014)
      if (v > 2.5) { hin(kratz.q.playbackRate, 0.55 + klemm(v / 60, 0, 1.5) * 0.8, 0.02); hin(kratz.filter.frequency, 1500 + v * 75, 0.02) }
    },
    brennen(x) { if (holz) hin(holz.g.gain, x * 0.75, 0.08) },
    stimmung(k, w) {
      if (kerze) hin(kerze.g.gain, k * 0.8, 0.25)
      if (wind) hin(wind.g.gain, w * 0.075, 1.6)
    }
  }
}
