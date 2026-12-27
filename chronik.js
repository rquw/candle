import { T, fuell } from './oede/texte.js'
import { zeitungMalen, dauerWort, land } from './zeitung.js'
import { motte } from './schachtel.js'

const $ = q => document.querySelector(q)
const neu = (was, klasse, ...drin) => { const e = document.createElement(was); if (klasse) e.className = klasse; e.append(...drin.filter(x => x != null)); return e }
const zahl = n => n.toLocaleString('en-US')
const viele = (n, x) => `${zahl(n)} ${x}${n === 1 ? '' : 's'}`

// alles was je passiert ist, neueste oben. papier = sie hat gebrannt, schwarz = sie war aus
export function bauChronik({ lade, ton, schick, jetzt, foto }) {
  const rolle = $('#rolle'), knopf = $('#verlauf'), lesen = $('#lesen')
  const alle = new Map(), blaetter = new Map()        // id -> eintrag, id -> kleines titelblatt
  let offen = false, ende = false, laedt = false, live = []

  const stock = new Image()
  const gross = document.createElement('canvas')
  function titelblatt(e, wohin) {
    zeitungMalen(wohin, { nr: e.nr, t: e.t, land: e.l, dunkel: e.d, striche: e.x, name: e.name }, foto(e.t) || (stock.complete && stock.width ? stock : null), motte)
  }

  // erst malen wenn mans sieht, so eine seite braucht ein paar millisekunden
  const gucker = new IntersectionObserver(l => {
    for (const { isIntersecting, target } of l) if (isIntersecting && !target.fertig) {
      target.fertig = true
      gucker.unobserve(target)
      const e = target.eintrag
      Promise.all([stock.decode().catch(() => {}), document.fonts.load('40px Gothic', e.name || 'A')]).then(() => {
        titelblatt(e, gross)
        const halb = document.createElement('canvas')
        halb.width = 500; halb.height = 700
        halb.getContext('2d').drawImage(gross, 0, 0, 500, 700)
        target.width = 250; target.height = 350
        target.getContext('2d').drawImage(halb, 0, 0, 250, 350)
      })
    }
  }, { root: rolle, rootMargin: '300px' })

  function blatt(e) {
    const k = e.id + e.name
    if (blaetter.has(k)) return blaetter.get(k)
    const c = document.createElement('canvas'), b = neu('button', 'blatt', c)
    b.ariaLabel = 'front page no. ' + e.nr
    c.eintrag = e
    gucker.observe(c)
    b.onclick = () => {
      const g = lesen.querySelector('canvas')
      titelblatt(e, g)
      lesen.hidden = false
      ton.spiel('blatt', { laut: 0.35, tempo: 1.5 })
    }
    blaetter.set(k, b)
    return b
  }

  function flagge(l) {
    if (!l) return null
    const i = neu('img')
    i.src = lade('flaggen/' + l.toLowerCase() + '.webp')
    i.alt = ''
    i.onerror = () => i.remove()
    return neu('span', 'land', i, land(l))
  }

  const ART = {
    an: e => [neu('h2', '', e.name || 'someone'), neu('h3', '', 'lit it'), flagge(e.l), blatt(e)],
    haus: () => [neu('h3', '', 'lit by the house')],
    heim: e => [neu('h3', '', e.an ? T.verlaufAn : T.verlaufNur), neu('p', '', fuell(T.verlaufWie, { dauer: dauerWort(e.z).replace(/^./, c => c.toUpperCase()) })), flagge(e.l)],
    aus: e => [neu('h3', '', 'went out'), neu('p', '', `Burned for ${dauerWort(e.d)}. ` + (e.k ? `${viele(e.k, 'click')} ${e.k === 1 ? 'was' : 'were'} not enough.` : 'Nobody clicked.'))],
    knapp: e => [neu('h3', '', `saved with ${e.r < 1 ? e.r.toFixed(2) : e.r.toFixed(1)} seconds left`), flagge(e.l)],
    verloren: e => [neu('h3', '', 'someone had fire'), neu('p', '', 'The match burned down on the way to the wick.'), flagge(e.l)],
    leute: e => [neu('h3', '', `${zahl(e.n)} people here at once`)],
    tage: e => [neu('h3', '', e.n === 1 ? 'one whole day without going out' : `${zahl(e.n)} days without going out`)],
    start: () => [neu('h3', '', 'lit for the first time')]
  }

  let tagVor = ''
  function wann(ms) {
    const d = new Date(ms), jahr = d.getFullYear() !== new Date().getFullYear()
    const tag = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(jahr && { year: 'numeric' }) })
    const t = neu('time', '', tag === tagVor ? null : tag, neu('b', '', d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })))
    t.dateTime = d.toISOString()
    tagVor = tag
    return t
  }
  const zeile = e => neu('div', 'z ' + e.a, wann(e.t), neu('div', '', ...(ART[e.a]?.(e) ?? [])))

  // je länger, desto mehr platz
  const luft = ms => Math.min(130, Math.round(15 * Math.log2(1 + ms / 3600e3)))

  function malen() {
    const l = [...alle.values()].sort((a, b) => a.id < b.id ? 1 : -1)
    live = []
    tagVor = ''
    const zuendet = e => e.a === 'an' || e.a === 'haus' || (e.a === 'heim' && e.an)
    const an = l.find(e => zuendet(e) || e.a === 'aus' || e.a === 'start')
    if (!an) return
    const baender = []
    let band
    const papier = saat => {
      band = neu('div', 'papier' + (saat ? ' brand' : ''))
      if (saat) { band.style.setProperty('--x', Math.round(Math.sin(saat) * 5e4) % 900 + 'px'); band.style.setProperty('--d', saat % 2 ? 1 : -1) }
      baender.push(band)
    }
    const dunkel = (seit, bis, striche) => {
      band = neu('div', 'dunkel')
      const h = neu('h3', '', 'dark for ' + dauerWort((bis || jetzt()) - seit)), x = neu('p', '', striche ? `${zahl(striche)} match${striche === 1 ? '' : 'es'} struck` : '')
      if (!bis) live.push({ h, seit, was: 'dark for ' })
      band.append(neu('div', 'z', neu('time'), neu('div', '', h, x)))
      band.style.paddingBottom = 22 + luft((bis || jetzt()) - seit) + 'px'
      baender.push(band)
    }

    if (an.a === 'aus') dunkel(an.t, 0, 0)
    else {
      papier()
      const h = neu('h3', '', 'burning for ' + dauerWort(jetzt() - an.t))
      live.push({ h, seit: an.t, was: 'burning for ' })
      band.append(neu('div', 'z', neu('time', '', neu('b', '', 'now')), neu('div', '', h)))
    }
    for (const e of l) {
      if (e.a === 'aus') papier(Math.floor(e.t / 1000) % 1e6 + 1)
      band.append(zeile(e))
      if (e.a === 'aus') band.lastChild.style.paddingBottom = 10 + luft(e.d) + 'px'
      if (zuendet(e)) dunkel(e.t - e.d, e.t, e.x)
    }
    rolle.replaceChildren(...baender)
    mehr()
  }

  function mehr() {
    if (!offen || ende || laedt || rolle.scrollTop + rolle.clientHeight < rolle.scrollHeight - 1200) return
    laedt = true
    schick('chronik', [...alle.keys()].sort()[0])
  }
  rolle.addEventListener('scroll', mehr, { passive: true })

  function auf() {
    if (offen) return
    offen = true
    if (!stock.src) stock.src = lade('bild/moment.webp')
    document.body.classList.add('liest')
    knopf.ariaExpanded = 'true'
    rolle.scrollTop = 0
    laedt = true
    schick('chronik')
    ton.spiel('blatt', { laut: 0.5, tempo: 1.1 })
    // damit am handy die zurück-taste nur das papier zumacht
    try { history.pushState({ chronik: 1 }, '') } catch {}
  }
  function zu(schonZurueck) {
    if (!offen) return
    offen = false
    lesen.hidden = true
    document.body.classList.remove('liest')
    knopf.ariaExpanded = 'false'
    schick('zu')
    ton.spiel('blatt', { laut: 0.35, tempo: 1.6 })
    if (!schonZurueck && history.state?.chronik) history.back()
  }

  knopf.onclick = () => { ton.auf(); if (offen) zu(); else auf() }
  $('#jetzt').onclick = () => zu()
  lesen.onclick = () => { lesen.hidden = true; ton.spiel('blatt', { laut: 0.35, tempo: 1.6 }) }
  addEventListener('popstate', () => zu(true))
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (!lesen.hidden) lesen.hidden = true; else zu() } })

  return {
    get offen() { return offen },
    // am handy liegt es über der ganzen kerze
    get voll() { return offen && innerWidth < 760 },
    zu,
    nimm(m) {
      const vorher = rolle.scrollHeight - rolle.scrollTop, oben = rolle.scrollTop
      for (const e of m.l) alle.set(e.id, e)
      if (m.seite) { laedt = false; ende ||= m.ende }
      malen()
      if (!m.seite && oben > 4) rolle.scrollTop = rolle.scrollHeight - vorher
    },
    // nach einem verbindungsabbruch
    nochmal() { if (offen) { laedt = true; schick('chronik') } },
    tick() { for (const x of live) { const w = x.was + dauerWort(jetzt() - x.seit); if (x.h.textContent !== w) x.h.textContent = w } }
  }
}
