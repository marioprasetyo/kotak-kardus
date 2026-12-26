// A little dust where something lands. One drawing for all of it.
import * as T from 'three'
import { soft } from './art.js'

const MANY = 44

export function dust(scene) {
  const g = new T.BufferGeometry(),
    at = new Float32Array(MANY * 3),
    size = new Float32Array(MANY),
    fade = new Float32Array(MANY)
  g.setAttribute('position', new T.BufferAttribute(at, 3))
  g.setAttribute('size', new T.BufferAttribute(size, 1))
  g.setAttribute('fade', new T.BufferAttribute(fade, 1))
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { map: { value: soft }, tall: { value: 1 } },
      vertexShader: `attribute float size,fade; varying float f; uniform float tall;
        void main(){ vec4 p=modelViewMatrix*vec4(position,1.); f=fade; gl_Position=projectionMatrix*p; gl_PointSize=size*tall*projectionMatrix[1][1]/-p.z; }`,
      fragmentShader: `uniform sampler2D map; varying float f;
        void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(1.,.95,.84,f*smoothstep(1.,.15,d)); }`,
      transparent: true,
      depthWrite: false,
    }),
  )
  m.frustumCulled = false
  m.visible = false
  scene.add(m)
  const bits = Array.from({ length: MANY }, () => ({ age: 1, life: 1 }))
  let next = 0
  return {
    puff(x, y, z, w, d, strength) {
      const n = Math.round(7 + 5 * strength)
      for (let i = 0; i < n; i++) {
        const a = ((i + Math.random() * 0.7) / n) * Math.PI * 2,
          b = bits[(next = (next + 1) % MANY)]
        const go = (0.16 + Math.random() * 0.16) * (0.6 + strength * 0.6)
        Object.assign(b, { x: x + Math.cos(a) * w * 0.85, y: y + 0.012, z: z + Math.sin(a) * d * 0.85, u: Math.cos(a) * go, v: 0.05 + Math.random() * 0.07, k: Math.sin(a) * go, age: 0, life: 0.34 + Math.random() * 0.2, big: 0.03 + Math.random() * 0.03 })
      }
      m.visible = true
    },
    tick(dt, tall) {
      if (!m.visible) return false
      let alive = false
      m.material.uniforms.tall.value = tall / 2
      bits.forEach((b, i) => {
        b.age += dt
        const u = b.age / b.life
        fade[i] = u < 1 ? 0.5 * (1 - u) ** 1.5 : 0
        if (u >= 1) return
        alive = true
        const slow = Math.exp(-dt * 5)
        b.u *= slow
        b.k *= slow
        at.set([(b.x += b.u * dt), (b.y += b.v * dt), (b.z += b.k * dt)], i * 3)
        size[i] = b.big * (0.7 + 1.5 * u) * 2
      })
      for (const k of ['position', 'size', 'fade']) g.attributes[k].needsUpdate = true
      m.visible = alive
      return alive
    },
  }
}
