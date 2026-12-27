import * as THREE from './lib/three.js'

// alles in zentimetern
export const SOCKEL = 2.55, HOCH = 12.6, WAND = -13
const DICK = 1.12

const PI2 = Math.PI * 2
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = (a, b, t) => a + (b - a) * t
const weich = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x) }
export { klemm, mix, weich }

export const RAUSCHEN = /* glsl */`
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rausch(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`

export async function bauSzene(leinwand, lade) {
  const r = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' })
  r.toneMapping = THREE.ACESFilmicToneMapping
  r.shadowMap.enabled = true
  r.shadowMap.type = THREE.PCFShadowMap
  r.setClearColor(0x000000)

  const szene = new THREE.Scene()
  const kamera = new THREE.PerspectiveCamera(34, 1, 1, 300)

  const lader = new THREE.TextureLoader()
  const textur = async (name, { farbe, mal = [1, 1] } = {}) => {
    const t = await lader.loadAsync(lade('bild/' + name + '.webp'))
    if (farbe) t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(...mal)
    t.anisotropy = 8
    return t
  }
  const [putzC, putzN, holzC, holzN, holzR] = await Promise.all([
    textur('putz_c', { farbe: 1, mal: [4.2, 3] }), textur('putz_n', { mal: [4.2, 3] }),
    textur('holz_c', { farbe: 1, mal: [3.2, 2.4] }), textur('holz_n', { mal: [3.2, 2.4] }), textur('holz_r', { mal: [3.2, 2.4] })
  ])

  // ---- raum ----
  const wand = new THREE.Mesh(new THREE.PlaneGeometry(168, 120), new THREE.MeshStandardMaterial({
    map: putzC, normalMap: putzN, normalScale: new THREE.Vector2(1.5, 1.5), color: 0x46564c, roughness: 0.92, dithering: true
  }))
  wand.position.set(0, 60, WAND)
  wand.receiveShadow = true
  szene.add(wand)

  const tisch = new THREE.Mesh(new THREE.PlaneGeometry(150, 110), new THREE.MeshStandardMaterial({
    map: holzC, normalMap: holzN, roughnessMap: holzR, roughness: 0.75, color: 0xb59a86, dithering: true
  }))
  tisch.rotation.x = -Math.PI / 2
  tisch.position.set(0, 0, WAND + 55)
  tisch.receiveShadow = true
  szene.add(tisch)

  // winziger raum nur für spiegelungen im email
  {
    const mini = new THREE.Scene()
    const flaeche = (x, y, z, b, h, farbe, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(farbe).multiplyScalar(k), side: THREE.DoubleSide }))
      m.position.set(x, y, z); m.lookAt(0, 0, 0); mini.add(m)
    }
    flaeche(0, 5, 0, 1.2, 1.2, 0xffa64d, 14)
    flaeche(0, 2, -5, 9, 8, 0x5a3a1c, 1)
    flaeche(0, -4, 0, 12, 12, 0x2a1508, 1)
    flaeche(-5, 3, 3, 2, 3, 0x8fb0ff, 1.2)
    const p = new THREE.PMREMGenerator(r)
    szene.environment = p.fromScene(mini, 0.03).texture
    p.dispose()
  }

  // ---- leuchter: weißes email, blauer rand, wie bei der oma ----
  const leuchter = new THREE.Group()
  const email = new THREE.MeshPhysicalMaterial({ color: 0xe6dfcf, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide })
  const blau = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 })
  const profil = p => p.map(([x, y]) => new THREE.Vector2(x, y))
  const drehen = (p, mat, n = 96) => {
    const m = new THREE.Mesh(new THREE.LatheGeometry(p, n), mat)
    m.castShadow = m.receiveShadow = true
    leuchter.add(m)
    return m
  }
  const kurve = (p, n = 60) => new THREE.SplineCurve(profil(p)).getPoints(n)
  drehen(kurve([[0.01, 0.12], [3.6, 0.1], [4.9, 0.3], [5.7, 0.95], [6.05, 1.5]]), email)
  drehen(kurve([[2.3, 0.14], [1.75, 0.34], [1.5, 0.8], [1.46, 1.5], [1.5, 2.2], [1.8, 2.42], [2.12, 2.46]], 40), email)
  drehen(profil([[2.12, 2.46], [2.12, 2.56], [1.2, 2.56], [1.2, 1.4]]), email)

  const abgeplatzt = (g, wo) => {     // paar stellen wo das email ab ist
    const pos = g.attributes.position, c = new Float32Array(pos.count * 3)
    const a = new THREE.Color(0x16264a), b = new THREE.Color(0x0d0a08)
    for (let i = 0; i < pos.count; i++) {
      const w = Math.atan2(pos.getZ(i), pos.getX(i))
      const f = wo.some(([m, br]) => Math.abs(Math.atan2(Math.sin(w - m), Math.cos(w - m))) < br * (0.7 + 0.3 * Math.sin(i * 7.7))) ? b : a
      c.set([f.r, f.g, f.b], i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  }
  const ring = (rad, dick, y, wo) => {
    const g = new THREE.TorusGeometry(rad, dick, 10, 160)
    g.rotateX(Math.PI / 2)
    abgeplatzt(g, wo)
    const m = new THREE.Mesh(g, blau)
    m.position.y = y
    m.castShadow = true
    leuchter.add(m)
  }
  ring(6.07, 0.13, 1.53, [[1.1, 0.06], [2.35, 0.035], [-1.9, 0.08]])
  ring(2.13, 0.1, 2.51, [[1.5, 0.12]])
  {
    const bogen = new THREE.CatmullRomCurve3([[5.7, 1.1, 0], [6.5, 2.1, 0], [7.9, 2.35, 0], [8.7, 1.4, 0], [8.1, 0.45, 0], [6.7, 0.35, 0], [5.4, 0.55, 0]].map(p => new THREE.Vector3(...p)))
    const g = new THREE.TubeGeometry(bogen, 60, 0.2, 10)
    g.scale(1, 1, 2.6)
    abgeplatzt(g, [])
    const henkel = new THREE.Mesh(g, blau)
    henkel.castShadow = true
    henkel.rotation.y = -0.45
    leuchter.add(henkel)
  }
  szene.add(leuchter)

  // ---- kerze ----
  const kerze = bauKerze()
  kerze.gruppe.position.y = SOCKEL
  szene.add(kerze.gruppe)

  const flamme = bauFlamme()
  szene.add(flamme.gruppe)

  // ein einziges licht für alles: kerze, funken, streichholz. es ist immer nur eins davon hell
  const licht = new THREE.PointLight(0xff9a45, 0, 0, 2)
  licht.castShadow = true
  licht.shadow.mapSize.set(1024, 1024)
  licht.shadow.camera.near = 0.9
  licht.shadow.camera.far = 90
  licht.shadow.bias = -0.00012
  licht.shadow.normalBias = 0.07
  licht.shadow.radius = 5
  licht.shadow.autoUpdate = false
  szene.add(licht)
  const rest = new THREE.HemisphereLight(0xffb070, 0x4a1c08, 0)    // was von wand und tisch zurückkommt
  szene.add(rest)

  // mond durchs fenster, sieht man erst wenns finster ist
  const mond = new THREE.DirectionalLight(0x8db4ff, 0)
  mond.position.set(-30, 45, 40)
  szene.add(mond)
  const fenster = new THREE.Mesh(new THREE.PlaneGeometry(38, 44), new THREE.MeshBasicMaterial({
    map: fensterBild(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: 0x000000
  }))
  fenster.position.set(5, 15, WAND + 0.06)
  szene.add(fenster)
  const fleck = new THREE.Mesh(new THREE.PlaneGeometry(40, 34), fenster.material)      // und am tisch
  fleck.rotation.set(-Math.PI / 2, 0, 0.1)
  fleck.position.set(-4, 0.02, 9)
  szene.add(fleck)

  return { THREE, r, szene, kamera, wand, tisch, leuchter, kerze, flamme, licht, rest, mond, fenster, textur, putzN }
}

function fensterBild() {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 300
  const x = c.getContext('2d')
  x.fillStyle = '#000'
  x.fillRect(0, 0, 256, 300)
  x.filter = 'blur(7px)'
  x.setTransform(1, 0.16, -0.22, 1, 62, 12)
  x.fillStyle = '#fff'
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) x.fillRect(12 + i * 72, 14 + j * 74, 62, 64)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// ---------------------------------------------------------------- wachs

export function bauKerze() {
  const gruppe = new THREE.Group()
  const RU = 80, SE = 60, OB = 9
  const n = (RU + 1) * (SE + 1 + OB)
  const pos = new Float32Array(n * 3), tief = new Float32Array(n)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('tief', new THREE.BufferAttribute(tief, 1))
  const idx = []
  for (let j = 0; j < SE + OB; j++) for (let i = 0; i < RU; i++) {
    const a = j * (RU + 1) + i, b = a + RU + 1
    idx.push(a, b, a + 1, b, b + 1, a + 1)
  }
  g.setIndex(idx)

  // rinnsale: winkel, breite, länge, dicke
  const rinnen = [[1.22, 0.17, 4.6, 0.34], [1.78, 0.13, 1.9, 0.26], [0.5, 0.16, 2.7, 0.3], [2.55, 0.18, 3.8, 0.3], [-0.3, 0.17, 6.2, 0.32], [3.6, 0.2, 3, 0.26], [4.4, 0.16, 5, 0.28], [2.12, 0.1, 6.9, 0.22], [0.86, 0.08, 1.2, 0.18]]
  const wellig = (a, y) => 0.03 * Math.sin(a * 3 + y * 0.7) + 0.022 * Math.sin(a * 7 - y * 1.3 + 2) + 0.018 * Math.sin(y * 2.1 + a)

  function form(h, unten) {
    const co = [], si = []
    for (let i = 0; i <= RU; i++) { co.push(Math.cos(i / RU * PI2)); si.push(Math.sin(i / RU * PI2)) }
    let k = 0
    const rand = [], randR = []
    for (let i = 0; i <= RU; i++) {
      const a = (i % RU) / RU * PI2
      let y = 0.07 * Math.sin(a * 2 + 0.6) + 0.025 * Math.sin(a * 5)
      for (const [w, b] of rinnen) { const d = Math.atan2(Math.sin(a - w), Math.cos(a - w)); y -= 0.07 * Math.exp(-((d / (b * 2)) ** 2)) }
      rand.push(h + y * Math.min(1, h))
    }
    for (let j = 0; j <= SE; j++) {
      const v = j / SE
      for (let i = 0; i <= RU; i++) {
        const a = (i % RU) / RU * PI2, y = rand[i] * v, d = rand[i] - y
        let rr = DICK + wellig(a, y - h)
        for (const [w, b, l0, dk] of rinnen) {
          const da = Math.atan2(Math.sin(a - w), Math.cos(a - w))
          if (Math.abs(da) > b * 2.6) continue
          const l = Math.min(l0, h * 0.9 + 0.3), breit = b * (d > l - 0.6 ? 1.15 : 0.85)
          const lang = d < l ? 0.42 + 0.58 * Math.max(0, 1 - (l - d) / 0.9) ** 1.6 : Math.sqrt(Math.max(0, 1 - ((d - l) / 0.3) ** 2))
          rr += dk * lang * Math.exp(-((da / breit) ** 2)) * weich(-0.2, 0.5, d + 0.1)
        }
        rr += unten * Math.exp(-y / 0.34) * (0.55 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5))
        rr -= 0.13 * Math.exp(-d / 0.09)     // oben abgerundet
        if (j === SE) randR[i] = rr
        pos[k * 3] = co[i] * rr; pos[k * 3 + 1] = y; pos[k * 3 + 2] = si[i] * rr
        tief[k++] = d
      }
    }
    const see = h - 0.42 * Math.min(1, h)
    for (let j = 1; j <= OB; j++) {
      const f = j / OB, innen = weich(0, 0.42, f)
      for (let i = 0; i <= RU; i++) {
        const rr = randR[i] * (1 - f)
        pos[k * 3] = co[i] * rr; pos[k * 3 + 1] = mix(rand[i], see, innen); pos[k * 3 + 2] = si[i] * rr
        tief[k++] = -0.4 * innen
      }
    }
    g.attributes.position.needsUpdate = g.attributes.tief.needsUpdate = true
    g.computeVertexNormals()
    // naht zumachen
    const nm = g.attributes.normal
    for (let j = 0; j < SE + 1 + OB; j++) { const a = j * (RU + 1), b = a + RU; nm.setXYZ(b, nm.getX(a), nm.getY(a), nm.getZ(a)) }
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h / 2, 0), h / 2 + 2)
  }

  const uGlut = { value: 0 }
  const wachs = new THREE.MeshPhysicalMaterial({ color: 0xe9d9b6, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35, dithering: true })
  wachs.onBeforeCompile = s => {
    s.uniforms.glut = uGlut
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tief; varying float vTief;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTief = tief;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTief; uniform float glut;')
      .replace('#include <emissivemap_fragment>', /* glsl */`
        // licht das durchs wachs sickert
        float t0 = max(vTief, 0.);
        float kante = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.4);
        vec3 sicker = vec3(1., .47, .13) * exp(-t0 * .95) * 1.25 + vec3(1., .27, .05) * exp(-t0 * .3) * .34;
        // kommt von oben, also sind die unterseiten von den tropfen dunkler
        float oben = (vec4(normalize(vNormal), 0.) * viewMatrix).y;
        totalEmissiveRadiance += sicker * glut * (.72 + .5 * kante) * (.86 + .8 * oben);
        if (vTief < 0.) totalEmissiveRadiance += vec3(1., .55, .2) * glut * .35;`)
  }
  const koerper = new THREE.Mesh(g, wachs)
  koerper.castShadow = koerper.receiveShadow = true
  gruppe.add(koerper)

  // pfütze am teller, wird mehr je weiter sie unten ist
  const pf = new THREE.SphereGeometry(1, 48, 16)
  {
    const p = pf.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5 + 4)
      p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f)
    }
    pf.computeVertexNormals()
  }
  const pfuetzen = [[0.9, 0.35, 2.6], [-1.2, 1.2, 1.7], [0.2, -1, 2]].map(([x, z, s], i) => {
    const m = new THREE.Mesh(pf, new THREE.MeshPhysicalMaterial({ color: 0xdfcfac, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 }))
    m.position.set(x * 1.6, 0.16 - SOCKEL, z * 1.6)
    m.rotation.y = i * 2
    m.userData.s = s
    m.receiveShadow = true
    gruppe.add(m)
    return m
  })

  // docht
  const dg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.5, 0], [0, 0.25, 0], [0.03, 0.55, 0.02], [0.14, 0.86, 0.04]].map(p => new THREE.Vector3(...p))), 20, 0.075, 7)
  const uEmber = { value: 0 }
  const dm = new THREE.MeshStandardMaterial({ color: 0x17100b, roughness: 1 })
  dm.onBeforeCompile = s => {
    s.uniforms.ember = uEmber
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH; uniform float ember;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1., .22, .03) * ember * smoothstep(.45, .85, vH) * 5.;')
  }
  const docht = new THREE.Mesh(dg, dm)
  gruppe.add(docht)

  let letzt = -1
  return {
    gruppe, koerper,
    hoehe: 0,
    setz(w) {
      const h = 0.55 + (HOCH - 0.55) * klemm(w, 0, 1.06)
      if (Math.abs(h - letzt) > 0.004) {
        letzt = h
        const unten = weich(0.55, 0, w)
        form(h, unten * 1.5)
        for (const m of pfuetzen) { const s = m.userData.s * mix(0.25, 1, weich(1, 0.1, w)); m.scale.set(s, 0.16 + 0.1 * unten, s) }
        docht.position.y = h - 0.42 * Math.min(1, h)
      }
      this.hoehe = h
    },
    glut(x) { uGlut.value = x },
    ember(x) { uEmber.value = x },
    dochtY() { return SOCKEL + this.hoehe - 0.42 * Math.min(1, this.hoehe) + 0.8 }
  }
}

// ---------------------------------------------------------------- flamme

const flammenShader = {
  vertexShader: /* glsl */`
    varying vec2 v; uniform vec2 mass;
    void main(){
      v = position.xy;
      vec4 m = modelMatrix * vec4(0., 0., 0., 1.);
      vec3 zu = normalize(vec3(cameraPosition.x - m.x, 0., cameraPosition.z - m.z));
      vec3 seite = vec3(zu.z, 0., -zu.x);
      vec3 w = m.xyz + seite * position.x * length(modelMatrix[0].xyz) + vec3(0., 1., 0.) * position.y * length(modelMatrix[1].xyz);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
    }`,
  fragmentShader: /* glsl */`
    varying vec2 v; uniform float t, kraft, wind, saat, blitz;
    ${RAUSCHEN}
    void main(){
      vec2 p = v;
      float lang = 4.3 * kraft;
      float y = p.y / lang;
      float yy = clamp(y, 0., 1.2);
      float zapp = (rausch(vec2(p.y * .42 - t * 2.1, saat)) - .5) * .95 * yy * yy
                 + (rausch(vec2(p.y * 1.3 - t * 5.2, saat + 7.)) - .5) * .3 * yy;
      p.x -= zapp * lang * .23 + wind * yy * yy * lang * .5;
      // tropfenform
      float o = clamp(y + .035, 0., 1.);
      float breit = .62 * (0.55 + .45 * kraft) * pow(o, .5) * pow(max(1. - y, 0.), .85) * 1.72;
      float d = abs(p.x) / max(breit, .0001);
      float koerper = smoothstep(1., .2, d) * step(-.035, y);
      float kern = smoothstep(.95, .0, d) * smoothstep(.1, .42, y) * smoothstep(1.02, .55, y);
      vec3 c = vec3(1., .3, .03) * koerper * .95;
      c += vec3(1., .56, .13) * koerper * koerper * smoothstep(.02, .4, y) * 1.15;
      c += vec3(1., .8, .42) * kern * kern * 2.1;
      // um den docht ists dunkler, unten blau
      c *= 1. - .62 * smoothstep(.24, .02, y) * smoothstep(1., .2, d);
      c += vec3(.10, .22, 1.) * smoothstep(1.15, .62, d) * smoothstep(.3, .0, y) * smoothstep(-.06, .02, y) * .3;
      c += vec3(1., .8, .5) * koerper * blitz * 2.;
      float a = max(max(c.r, c.g), c.b);
      gl_FragColor = vec4(c, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
}

export function bauFlamme(saat = 3.7) {
  const gruppe = new THREE.Group()
  const u = { t: { value: 0 }, kraft: { value: 1 }, wind: { value: 0 }, saat: { value: saat }, blitz: { value: 0 } }
  const g = new THREE.PlaneGeometry(5, 8.4)
  g.translate(0, 3.6, 0)
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...flammenShader, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  m.frustumCulled = false
  m.renderOrder = 5
  gruppe.add(m)
  const schein = new THREE.Sprite(new THREE.SpriteMaterial({ map: scheinBild(), color: 0xff8a35, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))
  schein.renderOrder = 4
  schein.position.y = 2
  gruppe.add(schein)
  return {
    gruppe, u, schein,
    setz(kraft, t, wind = 0, blitz = 0) {
      gruppe.visible = kraft > 0.01
      u.kraft.value = kraft; u.t.value = t; u.wind.value = wind; u.blitz.value = blitz
      schein.position.y = 2 * kraft
      schein.scale.setScalar(22 * (0.6 + 0.4 * kraft) * (1 + blitz * 0.8))
      schein.material.opacity = klemm(0.34 * kraft + blitz * 0.4)
    }
  }
}

let scheinTextur
export function scheinBild() {
  if (scheinTextur) return scheinTextur
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d'), b = x.createImageData(256, 256)
  for (let i = 0; i < 65536; i++) {
    const d = Math.hypot((i % 256) - 127.5, (i >> 8) - 127.5) / 127.5
    const a = Math.max(0, 1 / (1 + d * d * 26) - 1 / 27) * (1 - d) + (Math.random() - 0.5) / 255
    const v = klemm(a) * 255
    b.data.set([v, v, v, 255], i * 4)
  }
  x.putImageData(b, 0, 0)
  scheinTextur = new THREE.CanvasTexture(c)
  return scheinTextur
}
