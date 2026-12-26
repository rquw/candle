// mauszeiger aus eisen. dreht sich in die richtung wo er hinfährt, wird in der flamme heiß und fängt an zu rinnen
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const weich = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x) }

const GLUT = [[0, 43, 41, 42], [0.22, 78, 20, 12], [0.42, 205, 52, 12], [0.6, 255, 122, 20], [0.8, 255, 212, 84], [1, 255, 250, 236]]
function farbe(h, a = 1) {
  h = klemm(h)
  const i = Math.max(1, GLUT.findIndex(g => g[0] >= h)), [p, ...u] = GLUT[i - 1], [q, ...o] = GLUT[i], k = (h - p) / (q - p)
  return `rgba(${u.map((x, j) => Math.round(x + (o[j] - x) * k))},${a})`
}

// spitze bei 0,0 und schaut nach rechts
const FORM = [[0, 0], [-29, 13.5], [-22, 0], [-29, -13.5]], TEILE = 16
const PUNKTE = FORM.flatMap((a, i) => { const b = FORM[(i + 1) % 4]; return Array.from({ length: TEILE }, (_, k) => [a[0] + (b[0] - a[0]) * k / TEILE, a[1] + (b[1] - a[1]) * k / TEILE]) })
const B = 150, H = 170, X0 = 75, Y0 = 70

// flamme() gibt { x, oben, unten, cm, kraft } in pixel, weg() = grad nicht zeigen
export function bauZeiger({ flamme, weg }) {
  if (!matchMedia('(any-hover: hover) and (any-pointer: fine)').matches) return
  const c = document.createElement('canvas'), x = c.getContext('2d'), k = Math.min(3, Math.max(2, devicePixelRatio || 1))
  c.id = 'zeiger'
  c.width = B * k; c.height = H * k
  c.style.width = B + 'px'
  document.body.append(c)

  let mx = 0, my = 0, ax = 0, ay = 0, vx = 0, vy = 0, winkel = -2.25, da = false, druck = 0, gedrueckt = false
  let vorne = 0, hinten = 0, weichheit = 0, tropfen = 0, vor = 0, laeuft = false

  const los = () => { if (!laeuft) { laeuft = true; vor = performance.now(); requestAnimationFrame(tick) } }
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') { if (da) { da = false; document.documentElement.classList.remove('maus') } return }
    if (!da) { da = true; ax = e.clientX; ay = e.clientY; document.documentElement.classList.add('maus') }
    mx = e.clientX; my = e.clientY
    los()
  }, { passive: true })
  addEventListener('pointerdown', () => { gedrueckt = true; los() })
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { gedrueckt = false; los() })
  document.documentElement.addEventListener('pointerleave', () => { da = false; los() })

  function tropf(px, py, g) {
    const t = document.createElement('i')
    t.className = 'tropf'
    t.style.cssText = `left:${px}px;top:${py}px;width:${g}px;height:${g * 1.35}px`
    t.onanimationend = () => t.remove()
    document.body.append(t)
  }

  function tick(jetzt) {
    const dt = Math.min(0.05, (jetzt - vor) / 1000 || 0.016)
    vor = jetzt

    // richtung
    const f = 1 - Math.exp(-dt * 20)
    vx += ((mx - ax) / dt - vx) * f; vy += ((my - ay) / dt - vy) * f
    ax = mx; ay = my
    const v = Math.hypot(vx, vy)
    if (v > 45) {
      const d = Math.atan2(Math.sin(Math.atan2(vy, vx) - winkel), Math.cos(Math.atan2(vy, vx) - winkel))
      winkel += d * (1 - Math.exp(-dt * 13 * klemm(v / 260)))
    }
    druck += ((gedrueckt ? 1 : 0) - druck) * (1 - Math.exp(-dt * 26))

    // hitze: rein gehts schnell, raus langsam, und hinten kommt sie später an
    let z = 0
    const q = da && !weg() && flamme()
    if (q && q.kraft > 0.05) z = weich(3.4, 0.7, Math.hypot(mx - q.x, my - klemm(my, q.oben, q.unten)) / q.cm) * klemm(q.kraft * 1.3)
    vorne += (z - vorne) * (1 - Math.exp(-dt * (z > vorne ? 0.95 : 0.22)))
    hinten += (vorne * 0.94 - hinten) * (1 - Math.exp(-dt * (vorne > hinten ? 0.75 : 0.5)))
    const s = weich(0.5, 0.97, vorne)
    weichheit += (s - weichheit) * (1 - Math.exp(-dt * (s > weichheit ? 1.1 : 0.4)))

    malen(jetzt / 1000)
    const sichtbar = da && !weg()
    c.style.opacity = sichtbar ? 1 : 0
    c.style.transform = `translate(${mx - X0}px, ${my - Y0}px)`

    if (weichheit > 0.45 && sichtbar && (tropfen += dt * weichheit) > 0.9) {
      tropfen = Math.random() * 0.45
      tropf(mx + tief[0], my + tief[1], 3.5 + Math.random() * 2.5)
    }
    if (da || vorne > 0.004) requestAnimationFrame(tick); else laeuft = false
  }

  let tief = [0, 0]
  function malen(t) {
    const co = Math.cos(winkel), si = Math.sin(winkel), gr = 1 - druck * 0.13
    let p = PUNKTE.map(([a, b]) => [(a * co - b * si) * gr, (a * si + b * co) * gr])

    if (weichheit > 0.01) {
      // ecken verlaufen, dann hängt alles was unten ist ein bissl durch
      const n = p.length
      for (let r = 0; r < 14; r++) p = p.map((a, i) => { const u = p[(i + n - 1) % n], o = p[(i + 1) % n], w = weichheit * 0.5; return [a[0] + ((u[0] + o[0]) / 2 - a[0]) * w, a[1] + ((u[1] + o[1]) / 2 - a[1]) * w] })
      const mitte = p.reduce((q, a) => q + a[0], 0) / n
      p = p.map((a, i) => {
        const u = p[(i + n - 1) % n], o = p[(i + 1) % n], l = Math.hypot(o[0] - u[0], o[1] - u[1]) || 1
        const unten = klemm(-(o[0] - u[0]) / l * drehsinn)
        const nase = Math.exp(-(((a[0] - mitte - 5) / 4.2) ** 2)) * 9 + Math.exp(-(((a[0] - mitte + 7) / 3.2) ** 2)) * 6
        return [a[0], a[1] + weichheit * (1.5 + unten * (2 + nase * (0.85 + 0.15 * Math.sin(t * 2.3 + a[0] * 0.3))))]
      })
    }
    tief = p.reduce((q, a) => a[1] > q[1] ? a : q)

    x.setTransform(k, 0, 0, k, 0, 0)
    x.clearRect(0, 0, B, H)
    x.translate(X0, Y0)
    if (vorne > 0.2) {
      const m = [-13 * co, -13 * si], g = x.createRadialGradient(...m, 2, ...m, 58), s = weich(0.2, 1, vorne)
      g.addColorStop(0, `rgba(255,150,40,${0.55 * s})`); g.addColorStop(0.45, `rgba(255,95,15,${0.17 * s})`); g.addColorStop(1, 'rgba(255,80,0,0)')
      x.fillStyle = g
      x.fillRect(-X0, -Y0, B, H)
    }
    const pfad = new Path2D()
    p.forEach((a, i) => i ? pfad.lineTo(...a) : pfad.moveTo(...a))
    pfad.closePath()
    const g = x.createLinearGradient(0, 0, -29 * co, -29 * si)
    g.addColorStop(0, farbe(vorne)); g.addColorStop(0.5, farbe(vorne * 0.55 + hinten * 0.45)); g.addColorStop(1, farbe(hinten))
    x.lineJoin = 'round'
    // rand, damit man ihn auch im finstern sieht
    const kalt = 1 - weich(0.12, 0.5, vorne)
    x.strokeStyle = `rgba(243,227,193,${0.95 * kalt})`; x.lineWidth = 3.2
    if (kalt > 0.01) x.stroke(pfad)
    x.fillStyle = g
    x.fill(pfad)
    // eine hälfte vom grat glänzt
    if (kalt > 0.01) {
      const seite = co < 0 ? 13.5 : -13.5, e = (a, b) => [(a * co - b * si) * gr, (a * si + b * co) * gr]
      x.beginPath(); x.moveTo(0, 0); x.lineTo(...e(-29, seite)); x.lineTo(...e(-22, 0)); x.closePath()
      x.fillStyle = `rgba(255,240,214,${0.2 * kalt})`
      x.fill()
    }
  }
}

// andersrum gezeichnet wär unten oben
const drehsinn = Math.sign(PUNKTE.reduce((q, a, i) => { const b = PUNKTE[(i + 1) % PUNKTE.length]; return q + a[0] * b[1] - b[0] * a[1] }, 0))
