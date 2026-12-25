import * as T from 'three'
// Screen-space contours and a small contact shadow share a single depth pass.
export function ink(r, scene, cam) {
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    colorSpace: T.SRGBColorSpace,
  })
  const size = new T.Vector2()
  const mat = new T.ShaderMaterial({
    uniforms: {
      colorTex: { value: target.texture },
      depthTex: { value: target.depthTexture },
      size: { value: size },
    },
    vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
   varying vec2 u;
   uniform sampler2D depthTex,colorTex;
   uniform vec2 size;
   float z(vec2 dx){
    float d=texture2D(depthTex,u+dx/size).x;
    return 1./(25.-d*24.96);
   }
   void main(){
    float center=z(vec2(0.));
    vec2 stepUV=vec2(clamp(size.y/850.,1.,1.5),0.);
    float a=z(stepUV),b=z(-stepUV),c=z(stepUV.yx),d=z(-stepUV.yx);
    float edge=max(abs(a+b-2.*center),abs(c+d-2.*center));
    float outline=smoothstep(.006,.048,edge);
    float occlusion=0.;
    vec2 q=vec2(2.,1.);
    for(int i=0;i<10;i++){
     float diff=center-z(q);
     occlusion+=smoothstep(.0,.058,diff)*(1.-smoothstep(.09,.47,diff));
     q=mat2(-.737,.676,-.676,-.737)*q*1.23;
    }
    vec3 color=texture2D(colorTex,u).rgb;
    color*=1.-.055*occlusion;
    color=mix(color,vec3(.058,.034,.052),outline*.48);
    color*=1.07-.28*dot(u-.5,u-.5);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  quad.frustumCulled = false
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  return (lines) => {
    if (!lines) {
      r.render(scene, cam)
      return
    }
    r.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    r.setRenderTarget(target)
    r.render(scene, cam)
    r.setRenderTarget(null)
    r.render(quad, ortho)
  }
}
