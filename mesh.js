import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { soft, timber, strokes } from './art.js'
import { softLight } from './look.js'
import { part } from './models.js'
export const PI = Math.PI
export const v = (...a) => new T.Vector3(...a)
export function group(p, x = 0, y = 0, z = 0) {
  const t = new T.Group()
  p.add(t)
  t.position.set(x, y, z)
  return t
}
// Shared by every surface: 0 is a bright morning, 1 is evening with the lamp on.
export const mood = { dusk: { value: 0 } }
// Where the lamp's bulb is, and how brightly it burns. It is 0 while the lamp is still in its box.
export const bulb = { at: { value: new T.Vector3() }, on: { value: 0 } }
// How a surface takes light. Above zero is polish: wood and glaze mirror the window softly.
// Below zero is fibre: cloth and fur glow at the edges, and at -1 daylight shines through.
const FINISH = { card: 0.04, wood: 0.34, tile: 0.5, metal: 0.8, cloth: -0.5 }
const mats = new Map()
function mat(tex) {
  if (!mats.has(tex)) mats.set(tex, surface(tex, { value: new T.Vector2() }))
  return mats.get(tex)
}
// The item under your pointer or in your hand wears a twin of its surface, which can glow or turn red.
// The twin reuses the same program, so swapping never causes a pause.
const twins = new Map()
export function twin(material) {
  if (!twins.has(material)) {
    const touch = { value: new T.Vector2() },
      m = surface(material.map, touch)
    m.touch = touch.value
    twins.set(material, m)
  }
  return twins.get(material)
}
// touch.x is a warm glow, touch.y is the soft red of "it does not fit here".
function surface(tex, touch) {
  const material = new T.MeshLambertMaterial({ map: tex || null, vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { dusk: mood.dusk, bulbAt: bulb.at, bulbOn: bulb.on, strokes: { value: strokes }, touch })
    shader.vertexShader =
      `attribute float _finish;
      varying float vFinish;
      varying vec3 roomPos,ownPos,ownNormal;
      ` +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        roomPos=(modelMatrix*vec4(transformed,1.)).xyz;
        ownPos=position; ownNormal=normal; vFinish=_finish;`,
      )
    shader.fragmentShader =
      `uniform float dusk,bulbOn;
      uniform vec3 bulbAt;
      uniform vec2 touch;
      uniform sampler2D strokes;
      varying float vFinish;
      varying vec3 roomPos,ownPos,ownNormal;
      ` +
      softLight +
      '\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          #ifndef USE_MAP
          // Objects without their own painted picture still get brush strokes.
          {
            vec3 side=pow(abs(normalize(ownNormal)),vec3(4.));
            side/=side.x+side.y+side.z;
            vec3 q=ownPos*1.35;
            vec2 brush=texture2D(strokes,q.zy).rg*side.x+texture2D(strokes,q.xz).rg*side.y+texture2D(strokes,q.xy).rg*side.z;
            diffuseColor.rgb*=mix(vec3(.90,.855,.845),vec3(1.05,1.055,1.05),brush.x);
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.035,.985,.94),brush.y);
          }
          #endif`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
          vec3 N=inverseTransformDirection(normal,viewMatrix);
          vec3 V=normalize(cameraPosition-roomPos);
          float facing=max(dot(N,V),0.),rim=clamp(1.-facing,0.,1.),day=1.-dusk;
          float polish=max(vFinish,0.),fibre=max(-vFinish,0.),thin=smoothstep(.8,1.,fibre);
          vec3 paintColor=diffuseColor.rgb;
          vec3 delta=(roomPos-vec3(-.52,1.75,.2))*vec3(.65,.78,.58);
          float bounce=day/(1.+dot(delta,delta));
          float ao=.70+.30*smoothstep(.0,.55,roomPos.y+.15*roomPos.z);
          outgoingLight=outgoingLight*vec3(.98,1.04,1.13)*ao+paintColor*(mix(.1,.035,dusk)+.60*bounce)
            +vec3(1.,.83,.56)*(.045*bounce+.063*rim*rim*rim*day);
          // Cloth: soft fuzz at the edges, and daylight glowing through thin curtains.
          outgoingLight+=paintColor*fibre*rim*rim*mix(.34,.10,dusk);
          outgoingLight+=paintColor*vec3(1.,.80,.60)*thin*day*.42*max(dot(-N,vec3(-.285,.613,-.736)),0.);
          // Polish: a blurred reflection of the window, stronger at a low angle.
          float fresnel=pow(rim,5.);
          if(polish>.1){
            vec3 R=reflect(-V,N);
            float away=roomPos.z/max(-R.z,.02);
            vec2 spot=abs(roomPos.xy+R.xy*away-vec2(-.46,1.77))-vec2(1.02,.78);
            float blur=.10+.42*(1.-polish)*(1.+away);
            float glass=smoothstep(blur,-blur,spot.x)*smoothstep(blur,-blur,spot.y)*step(R.z,-.02);
            outgoingLight+=mix(vec3(1.,.97,.90),vec3(.30,.27,.46),dusk)*glass*polish*(.06+.24*polish*polish+.75*fresnel);
          }
          // The desk lamp: a warm pool that fades with distance.
          float glow=dusk*bulbOn;
          if(glow>0.){
            vec3 L=bulbAt-roomPos;
            float d2=dot(L,L),d=sqrt(d2);
            L/=max(d,.001);
            float pool=glow/(1.+1.55*d2);
            float wrap=max(0.,dot(N,L)*.66+.34);
            outgoingLight+=paintColor*vec3(1.,.60,.29)*pool*(1.95*wrap+.26);
            outgoingLight+=vec3(1.,.70,.40)*polish*pool*.55*pow(max(dot(N,normalize(L+V)),0.),mix(10.,70.,polish));
            outgoingLight+=vec3(1.45,.92,.42)*thin*glow*smoothstep(.24,.07,d);
          }
          outgoingLight+=(paintColor*.16+vec3(1.,.84,.58)*rim*rim*.62)*touch.x*mix(1.,.6,dusk);
          outgoingLight=softLight(outgoingLight);
          outgoingLight=mix(outgoingLight,vec3(.96,.31,.25)*(.40+.66*dot(outgoingLight,vec3(.333))),touch.y*.74);
          #include <opaque_fragment>`,
        )
  }
  return material
}
function mesh(p, geo, c, x, y, z, tex, finish = tex === timber ? FINISH.wood : FINISH.card) {
  let g = geo.index ? geo.toNonIndexed() : geo
  const rgb = new Float32Array(g.attributes.position.count * 3),
    cc = new T.Color(c)
  for (let i = 0; i < rgb.length; i += 3) cc.toArray(rgb, i)
  g.setAttribute('color', new T.BufferAttribute(rgb, 3))
  g.setAttribute('_finish', new T.BufferAttribute(new Float32Array(rgb.length / 3).fill(finish), 1))
  const m = new T.Mesh(g, mat(tex))
  p.add(m)
  m.position.set(x, y, z)
  return m
}
// Place a Blender object. It shares the room's light and shadow with everything drawn in code.
export function model(p, name, x = 0, y = 0, z = 0) {
  const { geometry, material } = part(name),
    g = geometry.clone()
  const white = new Uint8Array(g.attributes.position.count * 3).fill(255)
  g.setAttribute('color', new T.BufferAttribute(white, 3, true))
  material.map.anisotropy = 4
  const m = new T.Mesh(g, mat(material.map))
  p.add(m)
  m.position.set(x, y, z)
  return m
}
export function box(p, c, x, y, z, w, h, d, r = 0, tex, finish) {
  return mesh(p, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, tex, finish && FINISH[finish])
}
export const wood = (p, c, x, y, z, w, h, d, r = 0.008) => box(p, c, x, y, z, w, h, d, r, timber)
export function ball(p, c, x, y, z, w, h, d, n = 16) {
  const m = mesh(p, new T.SphereGeometry(1, n, Math.max(6, (n * 0.65) | 0)), c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function cyl(p, c, x, y, z, a, h, b = a, n = 24) {
  return mesh(p, new T.CylinderGeometry(a, b, h, n), c, x, y, z)
}
export function rod(p, c, r, a, b, n = 10) {
  const dir = v(...b).sub(v(...a)),
    m = cyl(
      p,
      c,
      ...dir
        .clone()
        .multiplyScalar(0.5)
        .add(v(...a))
        .toArray(),
      r,
      dir.length(),
      r,
      n,
    )
  m.quaternion.setFromUnitVectors(v(0, 1, 0), dir.normalize())
  return m
}
export function ring(p, c, x, y, z, a, r, n = 40) {
  return mesh(p, new T.TorusGeometry(a, r, 6, n), c, x, y, z)
}
export function cloth(p, c, cols, rows, point, tex) {
  const g = new T.PlaneGeometry(1, 1, cols, rows)
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++)
      g.attributes.position.setXYZ(j * (cols + 1) + i, ...point(i / cols, j / rows))
  g.computeVertexNormals()
  return mesh(p, g, c, 0, 0, 0, tex, FINISH.cloth)
}
export function label(p, tex, x, y, z, w, h, c = 0xffffff) {
  return mesh(p, new T.PlaneGeometry(w, h), c, x, y, z, tex)
}
// The soft dark patch under a thing. Each one is only a place, a size and a strength (`material.opacity`);
// layShades draws all of them together, because every separate drawing costs time.
const patches = []
export function shade(p, x, y, z, w, d, opacity = 0.4) {
  const m = new T.Object3D()
  m.material = { opacity }
  m.patch = v(w, d, 1)
  m.rotation.x = -PI / 2
  m.position.set(x, y, z)
  p.add(m)
  patches.push(m)
  return m
}
let laid
const place = new T.Matrix4()
function inSight(o) {
  for (; o; o = o.parent) if (!o.visible) return false
  return true
}
// Call this before every picture. All patches must exist before the first one.
export function layShades(scene) {
  if (!laid) {
    const material = new T.MeshBasicMaterial({ color: 0x572915, map: soft, transparent: true, depthWrite: false }),
      plane = new T.PlaneGeometry(1, 1)
    plane.setAttribute('strength', new T.InstancedBufferAttribute(new Float32Array(patches.length), 1))
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = 'attribute float strength;varying float vStrength;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvStrength=strength;')
      shader.fragmentShader = 'varying float vStrength;\n' + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a*=vStrength;')
    }
    laid = new T.InstancedMesh(plane, material, patches.length)
    // Before anything see-through, such as the plastic of a pack, so that lies over its shadow.
    laid.renderOrder = -1
    laid.frustumCulled = false
    scene.add(laid)
  }
  const strength = laid.geometry.attributes.strength
  let n = 0
  for (const m of patches) {
    if (!inSight(m)) continue
    m.updateWorldMatrix(true, false)
    laid.setMatrixAt(n, place.copy(m.matrixWorld).scale(m.patch))
    strength.array[n++] = m.material.opacity
  }
  laid.count = n
  laid.instanceMatrix.needsUpdate = strength.needsUpdate = true
}
// Batch each rigid assembly by texture while preserving door, fan and item pivots.
export function batch(root) {
  root.updateWorldMatrix(true, true)
  let inv = root.matrixWorld.clone().invert(),
    parts = new Map(),
    remove = []
  root.traverse((m) => {
    if (!m.isMesh || !m.material.vertexColors) return
    let key = m.material
    const g = m.geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    if (!parts.has(key)) parts.set(key, [])
    parts.get(key).push(g)
    remove.push(m)
  })
  remove.forEach((m) => m.removeFromParent())
  for (let [material, all] of parts) {
    const m = new T.Mesh(mergeGeometries(all), material)
    m.castShadow = m.receiveShadow = true
    root.add(m)
  }
}
