import { SERVER } from './server.js'

const daheim = /^(localhost|127\.)/.test(location.hostname)

// verbindung zum server. in der vorschau steckt hinter KerzenSocket ein nachgemachter server
export function verbinden(bei) {
  let ws, pause = 700, key = ''
  let pass = null
  try { pass = localStorage.pass || null } catch {}
  // nur für die besucherzahl: von welcher seite kommst du. mit #ich zählt das gerät nicht mit
  let von = new URLSearchParams(location.search).get('von') || '', ich = 0
  try { if (!von && document.referrer) von = new URL(document.referrer).host.replace(location.host, '') } catch {}
  try { if (location.hash === '#ich') localStorage.ich = 1; ich = +localStorage.ich || 0 } catch {}
  let erstes = true
  const schick = (...a) => { if (ws?.readyState === 1) ws.send(JSON.stringify(a)) }

  function auf() {
    ws = new (window.KerzenSocket || WebSocket)(daheim ? 'ws://localhost:8787/ws' : `wss://${SERVER}/ws`)
    ws.onopen = () => { pause = 700; if (erstes) schick('von', von, ich); erstes = false; schick('pass', pass, ich); schick('sicht', document.hidden ? 0 : 1) }
    ws.onmessage = e => {
      const m = JSON.parse(e.data)
      if (m.a === 'hallo') key = m.key
      if (m.a === 'check') return mensch()
      if (m.a === 'du' && m.pass) { pass = m.pass; try { localStorage.pass = pass } catch {} }
      bei(m)
    }
    ws.onclose = e => {
      bei({ a: 'weg', code: e.code })
      if (e.code === 4403) return
      setTimeout(auf, pause * (0.7 + Math.random() * 0.6))
      pause = Math.min(pause * 1.7, 20000)
    }
  }

  // cloudflare turnstile, meistens sieht man davon gar nix
  let kasterl
  function mensch() {
    const los = () => {
      if (kasterl != null) return window.turnstile.reset(kasterl)
      kasterl = window.turnstile.render('#check', { sitekey: key, theme: 'dark', appearance: 'interaction-only', callback: t => schick('token', t) })
    }
    if (window.turnstile) return los()
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.onload = los
    document.head.append(s)
  }

  auf()
  setInterval(() => schick('p'), 25000)
  document.addEventListener('visibilitychange', () => schick('sicht', document.hidden ? 0 : 1))
  return schick
}
