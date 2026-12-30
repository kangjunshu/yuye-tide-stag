import * as T from "three";
import { hills, paper, layout } from "./atelier";
export function lake(renderer: T.WebGLRenderer) {
  const c = paper(2048, 1024),
    rand = layout();
  c.fillStyle = "#fbf5e6";
  c.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 6; i++) {
    const y = 744 + i * 56,
      h = 366 - i * 27;
    c.save();
    hills(
      c,
      y,
      h,
      [
        "#849b9825",
        "#87a1a43b",
        "#69929642",
        "#436e775c",
        "#1a515d71",
        "#0b3a4288",
      ][i],
      48 + i,
    );
    const g = c.createLinearGradient(0, y - h * 0.5, 0, y);
    g.addColorStop(0, "#f6f2e500");
    g.addColorStop(1, "#f6f2e5b0");
    c.fillStyle = g;
    c.fillRect(0, y - h * 0.5, 2048, 1024);
    c.restore();
  }
  for (let i = 0; i < 84000; i++) {
    c.fillStyle = i % 2 ? "#25414d10" : "#fffdfc55";
    c.fillRect(rand() * 2048, rand() * 1024, 1 + rand(), 1 + rand());
  }
  const tex = new T.CanvasTexture(c.canvas);
  let rt = new T.WebGLRenderTarget(1, 1, {
    samples: renderer.capabilities.isWebGL2 ? 2 : 0,
  });
  let before = rt.clone();
  const scene = new T.Scene(),
    cam = new T.Camera();
  const u = {
    page: { value: 1 },
    fire: { value: 0 },
    prior: { value: before.texture },
    art: { value: rt.texture },
    bg: { value: tex },
    time: { value: 0 },
    night: { value: 0 },
    rain: { value: 0 },
    dusk: { value: 0 },
    ar: { value: 1 },
    touch: { value: new T.Vector3(0, 0, -20) },
    focus: { value: 0.6 },
    mist: { value: 0 },
    wipe: { value: 0 },
    moon: { value: 0.73 },
  };
  const mat = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 varying vec2 v; uniform sampler2D prior,art,bg;
 uniform float time,night,rain,dusk,ar,focus,mist,wipe,moon,page,fire;
 uniform vec3 touch;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.13,72.01)))*4421.123);}
 void main(){
 float x=v.x,y=v.y,t=time;
 float h=.245-y;
 vec2 a=v;
 float r=0.;
 if(h>0.){
 float z=1./(.17+h);
 float f=sin(z*19.+sin(x*41.+t)*.8+t)+sin(z*56.+x*7.-t*1.3+sin(x*65.-t)*1.4)*.5;
 float d=length((v-touch.xy)*vec2(ar,3.));
 float wave=sin(100.*d-8.*t)*exp(-12.*abs(d-(t-touch.z)*.36))*exp(-1.2*(t-touch.z));
 r=(f+wave*5.)*(.002+h*.055);
 a=vec2(x+r*.5,.245+h*1.17+r);
 }
 vec3 base=texture2D(bg,vec2(.5+(a.x-.5)*min(.99,ar*.78)+.006*sin(.17*t),(a.y-.245)/.755)).rgb;
 base=mix(vec3(.97,.943,.88),base,1.-smoothstep(.41,.74,a.y));
 base=mix(base,base*vec3(1.,.82,.68),dusk);
 float m=length((a-vec2(.82,moon))*vec2(ar,1.));
 base=mix(base,base*vec3(.26,.42,.49)*(.44+.7*(1.-a.y))+.15*exp(-m*5.),night);
 base=mix(base,vec3(1.,.93,.77),(1.-smoothstep(.053,.054,m))*max(night,dusk));
 base=mix(base,vec3(.07,.235,.266),.3*(1.-smoothstep(.25,.43,a.y)));
 if(h>0.){
 base=mix(base,vec3(.05,.19,.215),.18+.53*smoothstep(0.,.14,h));
 base+=.035*sin(3700.*r)*smoothstep(.004,.015,abs(r));
 base+=vec3(.9,.68,.32)*smoothstep(.77,1.,sin(a.y*2000.))*exp(-abs(x+r*4.-.82)*24.)*.5*max(night,dusk);
 }
 base*=1.-.46*exp(-pow(abs(x-focus)*ar*4.8,2.)-pow(abs(h)*85.,2.));
 vec4 ob=texture2D(art,a);
 if(page<1.){
 float paperEdge=.1*sin(y*6.+sin(x*16.))+.027*sin(y*44.+x*19.)+.007*sin(260.*x+83.*y);
 float wet=smoothstep(-.11,.11,1.6*page-.3-x+paperEdge);
 ob=mix(texture2D(prior,a),ob,wet);
 }
 if(fire>.001){
 float flicker=sin(x*25.+sin(y*9.-t*3.))*.12+.09*sin(46.*x-y*16.+t*4.);
 base+=vec3(1.,.39,.075)*fire*exp(-abs(y-.25)*3.)*(1.+flicker);
 }
 vec3 col=mix(base, sqrt(max(vec3(0.),ob.rgb/max(.001,ob.a))),ob.a*(h>0.?.55-h*1.6:1.));
 if(rain>.001){
 vec2 q=vec2(x*ar-y*.14,y+t*.72)*vec2(168.,11.); q.y+=hash(vec2(floor(q.x),1.));
 col+=rain*.19*step(.77,hash(floor(q)))*step(.86,fract(q.x))*step(.69,fract(q.y));
 }
 float fog=smoothstep(wipe-.07,wipe+.07,x+.05*sin(12.*y+t)+.02*sin(y*43.-t));
 col=mix(col,vec3(.88,.89,.825),fog*mist*exp(-10.*pow(abs(y-.4),2.)));
 col+=.024*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(col,1.);
 }`,
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
  return {
    u,
    turn() {
      const saved = rt;
      rt = before;
      before = saved;
      u.art.value = rt.texture;
      u.prior.value = before.texture;
    },
    resize() {
      for (const target of [rt, before])
        target.setSize(renderer.domElement.width, renderer.domElement.height);
    },
    render(s: T.Scene, camera: T.Camera) {
      renderer.setRenderTarget(rt);
      renderer.render(s, camera);
      renderer.setRenderTarget(null);
      renderer.render(scene, cam);
    },
  };
}
