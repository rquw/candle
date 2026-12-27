// alles was über dem bild liegt: wie lang noch, der brief, die tasten
import { T } from './texte.js'

const NS = 'http://www.w3.org/2000/svg'
const el = (art, klasse, ...drin) => { const e = document.createElement(art); if (klasse) e.className = klasse; e.append(...drin.filter(x => x != null)); return e }
const bild = (d, k) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); if (k) s.setAttribute('class', k); for (const q of [].concat(d)) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', q); s.append(p) } return s }
const UHR = 'M6 2v6h.010L6 8.010 10 12l-4 4 .010.010H6V22h12v-5.990h-.010L18 16l-4-4 4-3.990-.010-.010H18V2H6zm10 14.500V20H8v-3.500l4-4 4 4zm-4-5-4-4V4h8v3.500l-4 4z'
const POST = 'M20 4H4c-1.100 0-1.990.900-1.990 2L2 18c0 1.100.900 2 2 2h16c1.100 0 2-.900 2-2V6c0-1.100-.900-2-2-2zm0 14H4V8l8 5 8-5v10zm-8-7L4 6h16l-8 5z'
const ZU = 'M19 6.410 17.590 5 12 10.590 6.410 5 5 6.410 10.590 12 5 17.590 6.410 19 12 13.410 17.590 19 19 17.590 13.410 12z'
const AB = 'M2.010 21 23 12 2.010 3 2 10l15 2-15 2z'
const OHREN = 'M12 1a9 9 0 0 0-9 9v7a3 3 0 0 0 3 3h3v-8H5v-2a7 7 0 0 1 14 0v2h-4v8h3a3 3 0 0 0 3-3v-7a9 9 0 0 0-9-9z'

export function bauPost({ schick, bann, jetzt, uhr, ton, raus, zu, auf, klang }) {
  const grob = !matchMedia('(any-pointer: fine)').matches
  const zeit = el('b'), frist = el('div', '', bild(UHR), zeit)
  frist.id = 'frist'
  frist.hidden = !(bann.bis > 0)       // für immer hat keine uhr
  const knopf = el('button', '', bild(POST))
  knopf.id = 'post'
  knopf.ariaLabel = 'write to the keeper'
  const warnung = el('p', '', bild(OHREN), T.warnung)
  warnung.id = 'warnung'

  // wasd und maus, am handy zwei daumen. verschwindet sobald mans verstanden hat
  const taste = t => el('i', '', t)
  const gehen = grob ? el('div', 'daumen', el('i'), bild('M12 2 8.500 5.500h7zM12 22l3.500-3.500h-7zM2 12l3.500 3.500v-7zM22 12l-3.500-3.500v7z')) : el('div', 'wasd', taste('W'), taste('A'), taste('S'), taste('D'))
  const klicken = () => grob ? el('i', 'finger') : bild(['M12 1.500C8.100 1.500 5 4.600 5 8.500v7c0 3.900 3.100 7 7 7s7-3.100 7-7v-7c0-3.900-3.100-7-7-7zm0 2c2.800 0 5 2.200 5 5v7a5 5 0 0 1-10 0v-7c0-2.800 2.200-5 5-5z', 'M11.200 3.700v6.600H7V8.500c0-2.500 1.800-4.500 4.200-4.800z'])
  const druck = el('div', 'druck', klicken(), bild('M12.6 1.5c.9 4.3 5.9 7.2 5.9 12.6a6.5 6.5 0 0 1-13 0c0-3 1.6-4.6 2.700-6.500.5 1.500 1.100 2.300 2 2.800-.3-3.500.4-6.500 2.400-8.900z', 'flamme'))
  const tipps = el('div', '', gehen, druck)
  tipps.id = 'tipps'
  const nah = el('div', 'druck', klicken(), bild(POST))       // steht vor dem briefkasten
  nah.id = 'nah'
  const knubbel = el('div', '', el('i'))
  knubbel.id = 'stick'

  const feld = el('textarea'), weg = el('button', 'weg', bild(ZU)), ab = el('button', 'ab', bild(AB)), was = el('p'), kopf = el('b', '', T.brief)
  weg.ariaLabel = 'close'; ab.ariaLabel = 'send'; weg.type = 'button'
  feld.maxLength = 400; feld.rows = 6; feld.spellcheck = false; feld.ariaLabel = 'letter'
  const blatt = el('form', '', weg, kopf, feld, was, ab), brief = el('div', '', blatt)
  brief.id = 'brief'
  brief.hidden = true
  document.body.append(frist, knopf, warnung, tipps, nah, knubbel, brief)

  let offen = false, frei = null
  function malen() {
    const st = bann.brief ?? -1, x = bann.antwort || ''
    blatt.className = frei ? 'antwort' : st < 0 ? '' : 'antwort'
    kopf.textContent = frei ? T.briefJa : st < 0 ? T.brief : st === 0 ? T.briefWeg : T.briefNein
    was.textContent = frei ? frei.x || T.briefJa2 : st < 0 ? T.briefWas : st === 0 ? T.briefWeg2 : (x || T.briefNein2) + (bann.bis < 0 ? '\n\n' + T.briefMorgen : '')
  }
  function zeigen(an) {
    if (offen === an) return
    offen = an
    brief.hidden = !an
    malen()
    // am handy kommt nach dem antippen noch ein klick hinterher, der soll nicht gleich wieder zumachen
    if (an) { brief.style.pointerEvents = 'none'; setTimeout(() => brief.style.pointerEvents = '', 350) }
    if (an) { auf(); klang()?.spiel('knacks', { laut: 0.5 }); if ((bann.brief ?? -1) < 0 && !grob) feld.focus() }
    else if (frei) raus('brief')
    else zu()
  }
  knopf.onclick = () => { ton.auf(); zeigen(!offen) }
  weg.onclick = () => zeigen(false)
  brief.onclick = e => { if (e.target === brief) zeigen(false) }
  addEventListener('keydown', e => { if (e.key === 'Escape' && offen) zeigen(false) })
  const nein = () => { blatt.classList.remove('nein'); void blatt.offsetWidth; blatt.classList.add('nein') }
  // eine entschuldigung tippt man selber
  for (const n of ['paste', 'drop']) feld.addEventListener(n, e => { e.preventDefault(); nein() })
  feld.addEventListener('beforeinput', e => { if (e.inputType === 'insertFromPaste' || (e.data && e.data.length > 24)) { e.preventDefault(); nein() } })
  blatt.onsubmit = e => { e.preventDefault(); if ([...feld.value.trim()].length < 8) return nein(); schick('brief', feld.value) }

  const gelernt = new Set()
  return {
    get offen() { return offen },
    los() { warnung.remove(); tipps.classList.add('da'); setTimeout(() => tipps.classList.remove('da'), 26000) },
    gelernt(n) { if (gelernt.has(n)) return; gelernt.add(n); (n === 'klick' ? druck : gehen).classList.add('weg') },
    neu() { if (offen) malen() },
    nah(an) { nah.classList.toggle('da', an && !offen) },
    schreiben() { zeigen(true) },
    stick(x, y, a, b) {
      knubbel.classList.toggle('da', x != null)
      if (x == null) return
      knubbel.style.transform = `translate(${x}px, ${y}px)`
      knubbel.firstChild.style.transform = `translate(${a * 38}px, ${-b * 38}px)`
    },
    nimm(m) {
      if (m.nein) return nein()
      bann.brief = m.st
      if (m.x != null) bann.antwort = m.x
      malen()
      knopf.classList.toggle('neu', m.st === 2 && !offen)
    },
    frei(m) { frei = m; if (offen) malen(); else zeigen(true) },
    tick() {
      const t = bann.bis > 0 ? uhr(Math.max(0, bann.bis - jetzt()) / 1000) : ''
      if (zeit.textContent !== t) { zeit.textContent = t; frist.hidden = !t }
    }
  }
}
