// alles was in den banlands irgendwo steht oder geflüstert wird, zum umschreiben
// " / " ist eine neue zeile, {…} füllt das spiel aus
export const T = {
  // du fliegst raus
  bann1: 'this is your candle now',
  bann2: 'you again...',
  warum: 'no autoclickers!',
  nimm: 'take it.',
  warnung: 'flickering light.',

  // der saal
  saalEiner: '{zahl} person is / watching',
  saalViele: '{zahl} people are / watching',
  bleib: 'you can stay',
  dreh: 'turn around',
  platz: 'someone took your seat',
  kasten: 'say sorry',
  zu: 'closed',

  // der gang, fünf runden
  gang1an: 'the real one goes out in / {zeit} / it’s doing fine without you',
  gang1aus: 'the real one is out / {zeit} / nobody came',
  gang2: 'time since you / looked behind you / {zeit}',
  gang2hinten: 'not yet',
  gang2ecke: 'don’t / stop',
  gang3: 'your little robot clicked / {klicks} / times.',
  gang3ohne: 'it counts / every click',
  gang4nacht: 'it’s {uhrzeit} / nobody else is awake',
  gang4tag: 'it’s {uhrzeit} / nobody knows where you are',
  gang5: 'knock',
  gang5dann: 'they heard you',

  // das labyrinth
  irr: 'light the ones / nobody clicked',
  irrHoert: 'it hears you click',
  grab: '{datum} / burned for {dauer} / {klicks} clicks were not enough',
  grabEiner: '{datum} / burned for {dauer} / 1 click was not enough',
  grabKeiner: '{datum} / burned for {dauer} / nobody clicked',
  grabNie: 'never lit',
  zaehler: '{zahl} of 4',
  lauf: 'run',

  // das feld
  feld1: 'every autoclicker / we ever caught',
  feldDeiner: 'yours / every {takt} ms',
  feld2: 'they never sleep',
  feld3: '240 candles / 0 lit',
  feldNicht: 'don’t look back',
  feldSchritte: '{schritte} steps',
  feldHand: 'by hand',
  wand: 'they’re all on / the other side',
  druecken: 'push',

  // der brief
  brief: 'dear keeper,',
  briefWas: 'say sorry. if he believes you, he lets you out. no real names, he hangs the good ones up in here.',
  briefWeg: 'he will read it.',
  briefWeg2: 'he sleeps sometimes.',
  briefNein: 'no.',
  briefNein2: 'he read it twice.',
  briefMorgen: 'you can write again tomorrow.',
  briefJa: 'you can go',
  briefJa2: 'don’t do it again',

  // im tab oben
  tab: 'your candle',
  tabHinten: 'behind you',
  tabKlick: 'don’t click',
  tabWeg: 'come back',

  // wieder daheim
  heim: 'you brought it back',
  frei: 'the keeper let you out'
}

export const fuell = (text, werte = {}) => text.replace(/\{(\w+)\}/g, (_, k) => werte[k] ?? '')
// für die tafeln: jede zeile mit ihrer größe
export const zeilen = (text, groessen, werte) => fuell(text, werte).split(' / ').map((z, i) => [z, groessen[i] ?? groessen.at(-1)])
