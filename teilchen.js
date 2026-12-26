import * as THREE from './lib/three.js'
import { RAUSCHEN, scheinBild } from './szene.js'

// funken: kurze striche in flugrichtung, prallen vom tisch ab
export class Funken {
  constructor(szene, n = 320) {
    this.n = n
    this.p = Array.from({ length: n }, () => ({ rest: 0 }))
    this.i = 0
    const g = this.g = new THREE.BufferGeometry()
    const ecke = new Float32Array(n * 8), idx = []
    for (let i = 0; i < n; i++) {
      ecke.set([-1, 0, 1, 0, -1, 1, 1, 1], i * 8)
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3)
    }
    g.setIndex(idx)
    g.setAttribute('ecke', new THREE.BufferAttribute(ecke, 2))
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('flug', new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('hell', new THREE.BufferAttribute(new Float32Array(n * 8), 2).setUsage(THREE.DynamicDrawUsage))
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec2 ecke, hell; attribute vec3 flug; varying vec2 v; varying float h;
        void main(){ h = hell.x; v = ecke;
          vec3 zu = normalize(cameraPosition - position), quer = normalize(cross(flug + vec3(1e-4), zu));
          vec3 w = position - flug * ecke.y * .016 + quer * ecke.x * hell.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `varying vec2 v; varying float h;
        void main(){ float a = (1. - v.x * v.x) * (1. - v.y) * h; gl_FragColor = vec4(mix(vec3(1., .28, .03), vec3(1., .85, .5), clamp(h * .8, 0., 1.)) * a * 1.6, a); }`
    }))
    this.m.frustumCulled = false
    this.m.renderOrder = 6
    szene.add(this.m)
  }

  los(x, y, z, vx, vy, vz, streu, leben = 0.5, dick = 0.03) {
    const f = this.p[this.i = (this.i + 1) % this.n]
    const zf = () => (Math.random() + Math.random() - 1) * streu
    Object.assign(f, { x, y, z, vx: vx + zf(), vy: vy + zf(), vz: vz + zf(), leben: leben * (0.4 + Math.random()), dick: dick * (0.6 + Math.random() * 0.8), hell: 0.7 + Math.random() * 0.8, boden: 0.03 })
    f.rest = f.leben
    return f
  }

  tick(dt) {
    const { position: P, flug: F, hell: H } = this.g.attributes
    let da = 0
    for (let i = 0; i < this.n; i++) {
      const f = this.p[i]
      let h = 0
      if (f.rest > 0) {
        da++
        f.rest -= dt
        f.vy -= 320 * dt
        const brems = Math.exp(-1.6 * dt)
        f.vx *= brems; f.vy *= brems; f.vz *= brems
        f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt
        if (f.y < f.boden && f.vy < 0) { f.y = f.boden; f.vy *= -0.35; f.vx *= 0.6; f.vz *= 0.6 }
        h = f.hell * Math.max(0, f.rest / f.leben) ** 0.7
      }
      for (let k = i * 4; k < i * 4 + 4; k++) {
        P.setXYZ(k, f.x || 0, f.y || -99, f.z || 0)
        F.setXYZ(k, f.vx || 0, f.vy || 0, f.vz || 0)
        H.setXY(k, h, h > 0 ? f.dick : 0)
      }
    }
    this.m.visible = da > 0
    if (da) P.needsUpdate = F.needsUpdate = H.needsUpdate = true
  }
}

// rauchwolken vom streichholz
export class Rauch {
  constructor(szene, n = 26) {
    this.p = Array.from({ length: n }, () => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { a: { value: 0 }, s: { value: Math.random() * 90 }, t: { value: 0 }, f: { value: new THREE.Color() } },
        vertexShader: 'varying vec2 v; void main(){ v = uv - .5; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * p; }',
        fragmentShader: `varying vec2 v; uniform float a, s, t; uniform vec3 f; ${RAUSCHEN}
          void main(){ float d = length(v) * 2.; float n = rausch(v * 3.2 + s + vec2(0., -t * .5)) * .65 + rausch(v * 7. - s) * .35;
          gl_FragColor = vec4(f, smoothstep(1., .1, d + (n - .5) * .9) * a * (.35 + n)); }`
      }))
      m.visible = false
      m.renderOrder = 3
      szene.add(m)
      return { m, rest: 0 }
    })
    this.i = 0
  }

  los(x, y, z, gross = 1, a = 0.3, leben = 2.2) {
    const f = this.p[this.i = (this.i + 1) % this.p.length]
    Object.assign(f, { rest: leben, leben, gross, a, vx: (Math.random() - 0.5) * 2.5, vy: 5 + Math.random() * 3 })
    f.m.position.set(x, y, z)
    f.m.visible = true
  }

  tick(dt, hell) {
    for (const f of this.p) {
      if (f.rest <= 0) continue
      f.rest -= dt
      const k = 1 - f.rest / f.leben
      f.m.position.x += (f.vx + Math.sin(k * 7 + f.gross * 9) * 1.4) * dt
      f.m.position.y += f.vy * dt * (1 - k * 0.5)
      f.m.scale.setScalar(f.gross * (0.7 + k * 4.2))
      const u = f.m.material.uniforms
      u.a.value = f.a * Math.min(1, k * 9) * (1 - k) ** 1.4
      u.t.value = k * 3
      u.f.value.setRGB(0.10 + 0.55 * hell, 0.12 + 0.42 * hell, 0.16 + 0.3 * hell)
      if (f.rest <= 0) f.m.visible = false
    }
  }
}

// der dünne faden der von einer ausgegangenen kerze aufsteigt
export function bauFaden(szene) {
  const u = { t: { value: 0 }, a: { value: 0 }, hoch: { value: 0 } }
  const g = new THREE.PlaneGeometry(12, 30)
  g.translate(0, 15, 0)
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform float t, a, hoch; ${RAUSCHEN}
      float linie(vec2 p, float s){
        float y = p.y, k = smoothstep(0., 16., y);
        float x = (rausch(vec2(y * .16 - t * .95, s)) - .5) * 5.2 * k + (rausch(vec2(y * .55 - t * 1.9, s + 5.)) - .5) * 1.3 * k + sin(y * .5 - t * 2.4 + s) * .35 * k;
        float b = mix(.06, .85, smoothstep(0., 24., y)) * (.6 + .8 * rausch(vec2(y * .3 - t, s + 3.)));
        float d = abs(p.x - x) / b;
        return (exp(-d * d * 1.2) * .7 + exp(-abs(d - 1.) * 5.) * .45) * mix(1., .28, k);
      }
      void main(){
        float r = linie(v, 1.) + linie(v, 4.6) * .55;
        r *= smoothstep(0., .5, v.y) * smoothstep(hoch, hoch - 7., v.y);
        gl_FragColor = vec4(vec3(.62, .7, .82), r * a);
      }`
  }))
  m.renderOrder = 3
  m.visible = false
  szene.add(m)
  let zeit = 99
  return {
    m, u,
    los(x, y, z) { m.position.set(x, y, z); zeit = 0 },
    weg() { zeit = Math.max(zeit, 14) },
    tick(dt, t) {
      zeit += dt
      m.visible = zeit < 18
      if (!m.visible) return
      u.t.value = t
      u.hoch.value = 4 + zeit * 11
      u.a.value = 0.5 * Math.min(1, zeit * 3) * Math.max(0, 1 - Math.max(0, zeit - 6) / 12)
    }
  }
}

// lichtpunkte wenn irgendwo auf der welt wer anderer streicht
export class Ferne {
  constructor(szene, n = 14) {
    this.p = Array.from({ length: n }, () => {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: scheinBild(), color: 0xffa050, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }))
      m.visible = false
      szene.add(m)
      return { m, rest: 0 }
    })
    this.i = 0
  }
  los(x, y, z) {
    const f = this.p[this.i = (this.i + 1) % this.p.length]
    f.rest = f.leben = 0.16 + Math.random() * 0.22
    f.m.position.set(x, y, z)
    f.m.visible = true
  }
  tick(dt) {
    for (const f of this.p) {
      if (f.rest <= 0) continue
      f.rest -= dt
      const k = Math.max(0, f.rest / f.leben)
      f.m.material.opacity = k * (0.45 + Math.random() * 0.4)
      f.m.scale.setScalar(4 + Math.random() * 2.5)
      if (f.rest <= 0) f.m.visible = false
    }
  }
}
