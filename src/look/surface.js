// How every surface takes light: one shader for everything, with morning, evening and the lamp in it.
import * as T from 'three'
import { strokes } from './art.js'
import { softLight } from './finish.js'

// Shared by every surface: 0 is a bright morning, 1 is evening with the lamp on.
export const mood = { dusk: { value: 0 } }

// Where the lamp's bulb is, and how brightly it burns. It is 0 while the lamp is still in its box.
export const bulb = { at: { value: new T.Vector3() }, on: { value: 0 } }

// How a surface takes light. Above zero is polish: wood and glaze mirror the window softly.
// Below zero is fibre: cloth and fur glow at the edges, and at -1 daylight shines through.
export const FINISH = { card: 0.04, wood: 0.34, tile: 0.5, metal: 0.8, cloth: -0.5 }
const mats = new Map()

export function surfaceFor(tex) {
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
