import * as THREE from './lib/three.js'
import { WAND } from './szene.js'

// schrift die wirklich auf der wand klebt: wird von der flamme beleuchtet und hat den putz drunter
const PX = 60          // pixel pro cm
const FLIESE = 40      // eine putz-kachel ist 40cm

export class Schild {
  constructor(szene, putzN, poren, b, h, alt = 1) {     // alt = wie abgeblättert
    this.b = b
    this.h = h
    this.c = document.createElement('canvas')
    this.c.width = Math.round(b * PX)
    this.c.height = Math.round(h * PX)
    this.x = this.c.getContext('2d')
    this.poren = poren
    this.ab = alt
    this.t = new THREE.CanvasTexture(this.c)
    this.t.colorSpace = THREE.SRGBColorSpace
    this.t.anisotropy = 8
    const g = new THREE.PlaneGeometry(b, h)
    g.setAttribute('uv1', g.attributes.uv.clone())
    const n = putzN.clone()
    n.channel = 1
    n.repeat.set(b / FLIESE, h / FLIESE)
    this.n = n
    this.m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
      map: this.t, emissiveMap: this.t, emissive: 0xffffff, emissiveIntensity: 0, color: 0xf3e3c1, normalMap: n, normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
    }))
    this.m.receiveShadow = true
    this.m.renderOrder = 1
    szene.add(this.m)
  }

  ort(x, y, s = 1) {
    this.m.position.set(x, y, WAND + 0.02)
    this.m.scale.setScalar(s)
    this.n.offset.set((x + 84 - this.b / 2) / FLIESE, (y - this.h / 2) / FLIESE)
  }

  // malt nur neu wenn sich was geändert hat
  mal(schluessel, wie) {
    if (schluessel === this.alt) return
    this.alt = schluessel
    const { x, c } = this
    x.setTransform(1, 0, 0, 1, 0, 0)
    x.clearRect(0, 0, c.width, c.height)
    x.save()
    x.scale(PX, PX)
    x.fillStyle = x.strokeStyle = '#fff'
    x.textBaseline = 'alphabetic'
    wie(x, this.b, this.h)
    x.restore()
    if (this.poren) {
      x.globalCompositeOperation = 'destination-out'
      x.globalAlpha = this.ab
      x.fillStyle = this.muster ??= x.createPattern(this.poren, 'repeat')
      const k = FLIESE * PX / this.poren.width
      x.setTransform(k, 0, 0, k, -(this.n.offset.x % 1) * FLIESE * PX, -(1 - (this.n.offset.y + this.h / FLIESE) % 1) * FLIESE * PX)
      x.fillRect(0, 0, 2048, 2048)
      x.setTransform(1, 0, 0, 1, 0, 0)
      x.globalCompositeOperation = 'source-over'
      x.globalAlpha = 1
    }
    this.t.needsUpdate = true
  }
}

// graustufen -> durchsichtig. weiß = da hält am putz keine farbe
export async function porenBild(url) {
  const i = new Image()
  i.src = url
  await i.decode()
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const x = c.getContext('2d')
  x.drawImage(i, 0, 0, 1024, 1024)
  const d = x.getImageData(0, 0, 1024, 1024)
  for (let k = 0; k < d.data.length; k += 4) d.data[k + 3] = d.data[k]
  x.putImageData(d, 0, 0)
  return c
}

export const HAND = new Path2D('M632 -6Q577 -6 516 4Q456 15 400 37Q343 59 299 94H228Q184 147 184 283Q184 335 196 383Q209 431 228 457Q238 456 252 456Q266 455 275 455Q295 455 310 458Q326 461 344 472Q362 483 391 506Q434 540 466 554Q499 567 542 567Q587 567 628 562Q670 556 702 542Q737 527 762 519Q788 511 802 508Q809 506 818 502Q826 498 831 494Q854 492 878 490Q902 489 922 486Q960 481 998 477Q1037 473 1067 469Q1110 464 1140 452Q1169 440 1169 406Q1169 381 1151 368Q1133 355 1089 355Q1072 355 1040 356Q1009 358 977 358Q942 358 908 356Q875 353 846 353Q868 331 876 316Q883 302 883 278Q883 261 876 249Q869 237 850 229Q840 225 832 218Q825 210 826 201Q828 187 832 178Q836 168 836 154Q836 114 799 102Q788 98 782 90Q777 83 777 65Q777 38 757 22Q737 7 704 0Q672 -6 632 -6ZM134 43Q110 43 94 66Q77 89 68 125Q59 161 55 202Q51 242 51 276Q51 310 55 350Q59 391 68 427Q78 463 94 486Q110 510 134 510H209Q229 510 229 486V484Q223 491 214 491Q193 491 179 470Q165 450 158 418Q150 385 146 348Q143 310 143 276Q143 242 146 204Q150 166 158 134Q167 101 180 80Q194 60 214 60Q223 60 229 70V63Q229 55 224 49Q220 43 209 43Z')
