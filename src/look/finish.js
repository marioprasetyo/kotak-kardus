// The finish of the whole picture: soft corner shadows, tone and colour.
import * as T from 'three'
// The finish on every frame: soft corner shadow, one gentle tone curve and a creamy grade.
// Three passes: the room, corner shadow at half size, then everything combined.
export const LOOK = {
  exposure: 1.1,
  shoulder: 0.78, // brightness where highlights start to roll off toward cream
  corner: 1, // strength of the soft corner shadow
  reach: 0.34, // how far that shadow spreads, in metres
  saturation: 0.95,
  outline: 0.42, // used only when the player turns outlines on
}

// Runs inside each surface's own shader, so the frame fits an ordinary 8-bit picture. That keeps
// edge smoothing cheap on laptops. Highlights roll off by their brightest channel, which turns
// strong sunlight to cream instead of flat yellow.
export const softLight = `
  vec3 softLight(vec3 c){
    c=max(c,0.)*${LOOK.exposure.toFixed(3)};
    float shoulder=${LOOK.shoulder.toFixed(3)},room=1.-shoulder;
    float peak=max(c.r,max(c.g,c.b));
    if(peak<=shoulder)return c;
    float top=shoulder+room*(1.-exp(-(peak-shoulder)/room));
    return mix(c*top/peak,vec3(top),.42*(1.-exp(-.9*(peak-top))));
  }`
const vertexShader = 'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}'
// Camera range is 0.04 to 25 m, so near * far = 1.
const depth = `
  uniform sampler2D depthTex;
  float dist(vec2 p){ return 1./(25.-texture2D(depthTex,p).x*24.96); }`

export function look(r, scene, cam) {
  const room = new T.WebGLRenderTarget(1, 1, {
    samples: 4,
    colorSpace: T.SRGBColorSpace,
    depthTexture: new T.DepthTexture(1, 1),
  })
  const corner = new T.WebGLRenderTarget(1, 1, { format: T.RedFormat, depthBuffer: false })
  const size = new T.Vector2(),
    half = new T.Vector2(),
    lens = new T.Vector2()
  const pass = (uniforms, fragmentShader) =>
    new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false })

  const cornerPass = pass(
    { depthTex: { value: room.depthTexture }, lens: { value: lens }, size: { value: size }, reach: { value: LOOK.reach } },
    `
    varying vec2 u;
    uniform vec2 lens,size;
    uniform float reach;
    ${depth}
    // Half-size pixels fall exactly between full-size ones. Aim at a pixel's centre, or rounding
    // picks a side at random and plain walls come out striped.
    vec3 at(vec2 p){ p=(floor(p*size+.25)+.5)/size; float z=dist(p); return vec3((p*2.-1.)*lens*z,-z); }
    void main(){
      vec3 p=at(u);
      if(p.z<-9.){ gl_FragColor=vec4(1.); return; }
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      // A 4 by 4 turning pattern, removed exactly by the 4 by 4 blur in the next pass.
      vec2 cell=mod(floor(gl_FragCoord.xy),4.);
      float turn=(cell.x*4.+cell.y)*.3927+cell.y*1.7;
      float shade=0.;
      for(int i=0;i<12;i++){
        float k=(float(i)+.5)/12.;
        float a=float(i)*2.39996+turn;
        vec2 q=u+vec2(cos(a),sin(a))*k*reach/(2.*lens*-p.z);
        vec3 v=at(q)-p;
        float d=dot(v,v);
        shade+=max(0.,dot(v,n)-.012)/(d+.004)*sqrt(d)*max(0.,1.-d/(reach*reach));
      }
      gl_FragColor=vec4(clamp(1.-shade/5.,0.,1.));
    }`,
  )
  const finish = pass(
    {
      colorTex: { value: room.texture },
      cornerTex: { value: corner.texture },
      depthTex: { value: room.depthTexture },
      size: { value: size },
      half2: { value: half },
      lines: { value: 0 },
      strength: { value: LOOK.corner },
      saturation: { value: LOOK.saturation },
    },
    `
    varying vec2 u;
    uniform sampler2D colorTex,cornerTex;
    uniform vec2 size,half2;
    uniform float lines,strength,saturation;
    ${depth}
    void main(){
      float here=dist(u),sum=0.,weight=0.;
      for(int i=0;i<4;i++){
        vec2 q=u+vec2(i%2==0?-1.:1.,i<2?-1.:1.)/half2;
        float w=1./(1.+60.*abs(dist(q)-here)/here)+.0001;
        sum+=texture2D(cornerTex,q).x*w;
        weight+=w;
      }
      float open=mix(1.,sum/weight,strength);
      vec3 c=texture2D(colorTex,u).rgb;
      c*=mix(vec3(.34,.22,.22),vec3(1.),open);
      vec3 g=pow(max(c,0.),vec3(1./2.2));
      float grey=dot(g,vec3(.299,.587,.114));
      g=mix(vec3(grey),g,saturation);
      // Lifted, slightly rosy shadows and warm paper whites.
      g=mix(vec3(.105,.072,.084),vec3(1.012,1.002,.98),g);
      g*=1.-.06*dot(u-.5,u-.5);
      if(lines>0.){
        vec2 s=vec2(clamp(size.y/850.,1.,1.5),0.)/size;
        vec2 t=vec2(0.,s.x*size.x/size.y);
        float e=max(abs(dist(u+s)+dist(u-s)-2.*here),abs(dist(u+t)+dist(u-t)-2.*here));
        g=mix(g,vec3(.24,.15,.16),smoothstep(.006,.048,e)*lines);
      }
      // Less than one step of noise, so plain walls fade smoothly instead of in bands.
      g+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
      gl_FragColor=vec4(g,1.);
    }`,
  )
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), finish)
  quad.frustumCulled = false
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const run = (material, to) => {
    quad.material = material
    r.setRenderTarget(to)
    r.render(quad, flat)
  }
  return (outlines, corners = true) => {
    r.getDrawingBufferSize(size)
    if (room.width !== size.x || room.height !== size.y) {
      room.setSize(size.x, size.y)
      half.set(Math.ceil(size.x / 2), Math.ceil(size.y / 2))
      corner.setSize(half.x, half.y)
    }
    lens.y = Math.tan((cam.fov * Math.PI) / 360)
    lens.x = lens.y * cam.aspect
    finish.uniforms.lines.value = outlines ? LOOK.outline : 0
    r.setRenderTarget(room)
    r.render(scene, cam)
    finish.uniforms.strength.value = corners ? LOOK.corner : 0
    if (corners) run(cornerPass, corner)
    run(finish, null)
  }
}
