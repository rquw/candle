const $ = q => document.querySelector(q)
const FARBEN = ['#ff8f5e', '#ffc24d', '#f3e07a', '#b9dc7c', '#7fd6b4', '#86c5ff', '#b6a8ff', '#ff9ec4']
const farbe = n => FARBEN[[...n].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7) % FARBEN.length]

// geht ab 20 leuten von selber auf. mit 5x K oder 5x aufs auge tippen auch so
export function bauChat({ lade, ton, schick }) {
  const kasten = $('#chat'), liste = kasten.querySelector('ol'), form = kasten.querySelector('form'), feld = form.querySelector('input')
  let ab = 20, viele = false, wunsch = null, offen = false, name = '', wartet = '', kn = []
  try { name = localStorage.chatname || '' } catch {}

  const frage = () => { feld.placeholder = name ? 'say something' : 'your name'; feld.maxLength = name ? 90 : 8; feld.setAttribute('aria-label', feld.placeholder) }
  frage()

  function zeigen() {
    const soll = wunsch ?? viele
    if (soll === offen) return
    offen = soll
    kasten.hidden = !offen
    document.body.classList.toggle('redet', offen)
    schick('mit', offen ? 1 : 0)
  }
  function umschalten() { wunsch = !offen; ton.auf(); ton.spiel('taste', { laut: 0.6, tempo: 0.8 }); zeigen() }

  addEventListener('keydown', e => {
    if (e.target.closest?.('input') || e.repeat) return
    const t = performance.now()
    kn = e.key.toLowerCase() === 'k' ? [...kn.filter(x => t - x < 2000), t] : []
    if (kn.length > 4) { kn = []; umschalten() }
  })
  let tipps = []
  $('#rechts').addEventListener('click', () => {
    const t = performance.now()
    tipps = [...tipps.filter(x => t - x < 2000), t]
    if (viele || offen || tipps.length > 4) { tipps = []; umschalten() }
  })

  function zeile(c) {
    const li = document.createElement('li'), b = document.createElement('b')
    li.dataset.i = c.i
    if (c.l) { const f = document.createElement('img'); f.src = lade('flaggen/' + c.l.toLowerCase() + '.webp'); f.alt = ''; f.onerror = () => f.remove(); li.append(f) }
    b.textContent = c.n
    b.style.color = farbe(c.n)
    li.append(b, ' ' + c.t)
    li.onclick = () => { const w = li.classList.contains('meldbar'); liste.querySelectorAll('.meldbar').forEach(x => x.classList.remove('meldbar')); if (!w) li.classList.add('meldbar') }
    const m = document.createElement('button')
    m.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14.4 6 14 4H5v17h2v-7h5.600l.4 2h7V6z"/></svg>'
    m.setAttribute('aria-label', 'report')
    m.onclick = e => { e.stopPropagation(); schick('meld', c.i); li.remove() }
    li.append(m)
    return li
  }

  function nein(was) {
    if (was === 'name') { name = ''; frage() }
    feld.value = was === 'name' ? '' : wartet
    form.classList.remove('nein'); void form.offsetWidth; form.classList.add('nein')
    if (was === 'langsam') { feld.disabled = true; setTimeout(() => { feld.disabled = false; feld.focus() }, 1500) }
  }

  form.addEventListener('submit', e => {
    e.preventDefault()
    const t = feld.value.trim()
    if (!t) return
    wartet = t
    if (name) schick('chat', name, t); else schick('chat', t)
    feld.value = ''
  })

  return {
    get offen() { return offen },
    ab(n) { if (n) ab = n },
    leute(n, aus) {
      if (aus) { viele = false; wunsch = null } else viele = viele ? n > ab * 0.75 : n >= ab
      zeigen()
    },
    nochmal() { if (offen) schick('mit', 1) },
    nimm(m) {
      if (m.a === 'chatname') { name = m.n; try { localStorage.chatname = name } catch {}; frage(); feld.focus() }
      if (m.a === 'chatnein') nein(m.w)
      if (m.a === 'chatweg') for (const i of m.i) liste.querySelector(`[data-i="${+i}"]`)?.remove()
      if (m.a !== 'chat') return
      const unten = liste.scrollHeight - liste.scrollTop - liste.clientHeight < 40
      if (m.alles) liste.replaceChildren()
      liste.append(...m.l.map(zeile))
      while (liste.children.length > 80) liste.firstChild.remove()
      if (unten || m.alles) liste.scrollTop = liste.scrollHeight
    }
  }
}
