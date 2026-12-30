import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const pi=Math.PI, {sin,cos}=Math, v=(...p:number[])=>new T.Vector3(...p);
type Point=[number,number,number];
const paint=(color:number,m=0)=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.53,metalness:m});
const add=(g:T.Group,geo:T.BufferGeometry,m:T.Material,x=0,y=0,z=0)=>{
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o
};
function rod(g:T.Group,m:T.Material,a:Point,b:Point,r:number,ratio=1){
 const d=v(...b).sub(v(...a)),o=add(g,new T.CylinderGeometry(r*ratio,r,d.length(),10),m);
 o.position.lerpVectors(v(...a),v(...b),.5);o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o
}
function patch(g:T.Group,m:T.Material,u:number,w:number,f:(a:number,b:number)=>Point){
 const geo=new T.PlaneGeometry(1,1,u,w),p=geo.attributes.position;
 for(let i=0;i<p.count;i++)p.setXYZ(i,...f((i%(u+1))/u,Math.floor(i/(u+1))/w));
 geo.computeVertexNormals();return add(g,geo,m)
}
function join(g:T.Group){
 const batches=new Map<T.Material,T.BufferGeometry[]>();
 for(const o of [...g.children]){
  if(!(o instanceof T.Mesh))continue;
  o.updateMatrix();const a=batches.get(o.material)??[];
  const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
  geo.applyMatrix4(o.matrix);a.push(geo);batches.set(o.material,a);o.removeFromParent();o.geometry.dispose();
 }
 batches.forEach((arr,m)=>{add(g,mergeGeometries(arr),m);arr.forEach(a=>a.dispose())})
}
function parasol(tint:number){
 const g=new T.Group(),silk=paint(tint),bone=paint(0x713d2c),seam=paint(0xf9cd86,.39),rim=paint(0x892e20);
 function pos(a:number,r:number):Point{
  const t=a*pi*2;return [cos(t)*r,.42-.32*r-.1*r*r+.016*sin(t*24)*r,sin(t)*r]
 }
 patch(g,silk,144,10,pos);patch(g,rim,144,1,(a,b)=>{const p=pos(a,.89+b*.076);p[1]+=.006;return p});
 for(let j=0;j<24;j++){
  const a=j/24;rod(g,bone,[0,-.06,0],pos(a,.6),.006);
  add(g,new T.TubeGeometry(new T.CatmullRomCurve3([pos(a,0),pos(a,.5),pos(a,1)].map(q=>v(...q))),9,.005,5),seam)
  if(j%4===0){
   const [x,,z]=pos(a,1);rod(g,seam,[x,0,z],[x,-.156,z],.005);
   add(g,new T.SphereGeometry(.032,10,8),seam,x,-.16,z);rod(g,rim,[x,-.18,z],[x,-.33,z],.014,1.7)
  }
 }
 rod(g,bone,[0,-1.5,0],[0,.49,0],.021);rod(g,seam,[0,.405,0],[0,.54,0],.046,.7)
 for(const f of [.79,.84,.98])add(g,new T.TorusGeometry(f,.006,5,96),seam,0,.427-.32*f-.1*f*f,0).rotation.x=pi/2
 join(g);return g
}
function stoneBridge(){
 const g=new T.Group(),jade=paint(0x597078),edge=paint(0xb5c5be),rock=paint(0x314452),brass=paint(0xd4aa68,.52),lacquer=paint(0x672920);
 const at=(x:number)=>2.2-.068*x*x;
 for(let j=0;j<64;j++){
  const x=-5.6+(j+.5)*.175,y=at(x);
  add(g,new T.BoxGeometry(.19,.24,1.24),j%4?jade:rock,x,y,0).rotation.z=Math.atan(-.136*x);
  for(const s of [-1,1]){
   const z=s*.57;
   if(j%4===0){
    rod(g,edge,[x,y,z],[x,y+.53,z],.054);
    add(g,new T.SphereGeometry(.078,10,8),brass,x,y+.56,z)
   }
   for(const h of [.23,.46])rod(g,edge,[x-.09,at(x-.09)+h,z],[x+.09,at(x+.09)+h,z],.022)
  }
 }
 for(let i=0;i<45;i++){
  const a=(i+.5)*pi/45;
  add(g,new T.BoxGeometry(.224,.27,1.29),i%3?jade:edge,3.08*cos(a),1.96*sin(a),0).rotation.z=Math.atan2(1.96*cos(a),-3.08*sin(a));
 }
 for(const s of [-1,1])for(let j=0;j<14;j++){
  const x=3.1+j*.19;add(g,new T.BoxGeometry(.197,at(x)+.19,1.15),j%2?jade:rock,s*x,at(x)*.5-.095,0)
 }
 const lamps:T.MeshStandardMaterial[]=[];
 for(let i=0;i<6;i++){
  const x=(i-2.5)*1.92,y=at(x),z=.54;
  rod(g,lacquer,[x,y,z],[x,y+1.47,z],.04);rod(g,brass,[x-.34,y+1.43,z],[x+.34,y+1.43,z],.027)
  const m=paint(0xcb5734);m.emissive.setHex(0xff9a32);lamps.push(m);
  for(const a of [x-.245,x+.245]){
   add(g,new T.SphereGeometry(.113,20,16),m,a,y+1.16,z).scale.y=1.36
   rod(g,brass,[a,y+.92,z],[a,y+1.43,z],.009);
   for(const h of [1.03,1.29])rod(g,brass,[a,y+h,z],[a,y+h+.022,z],.068)
  }
 }
 join(g);return {g,lamps}
}
function junk(){
 const g=new T.Group(),wood=paint(0x4a2825),edge=paint(0xce884b,.36),sail=paint(0xe6955c),sun=paint(0xfdd196);
 for(const s of [-1,1]){
  const hull=(a:number,b:number):Point=>[(a-.5)*(4.28+.65*b),.02+.47*b+.24*Math.pow(2*a-1,4),s*(.36+.18*b)*sin(a*pi)];
  patch(g,wood,48,6,hull)
  for(const h of [.64,1])add(g,new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>v(...hull(i/12,h)))),40,.022,6),edge)
 }
 add(g,new T.BoxGeometry(2.72,.08,.72),wood,0,.465,0)
 for(const x of [-1.05,.46,1.58]){
  const size=x<0?.84:x<1?1.13:.53,y=.72;
  rod(g,wood,[x,.3,0],[x,y+size*2.83,0],.038,.49)
  const pos=(u:number,t:number):Point=>[x+size*((u-.28)*(1.24-.28*t)-.17*t*t),y+size*(t*2.38+u*(.14+.21*t)),size*(.21*sin(u*pi)+.04*sin(pi*(t*8%1)))];
  patch(g,x<0?sail:sun,16,48,pos)
  for(let j=0;j<=8;j++)add(g,new T.TubeGeometry(new T.CatmullRomCurve3([pos(0,j/8),pos(.5,j/8),pos(1,j/8)].map(q=>v(...q))),14,.012,6),wood)
  for(const u of [0,1])add(g,new T.TubeGeometry(new T.CatmullRomCurve3([pos(u,0),pos(u,.5),pos(u,1)].map(q=>v(...q))),16,.011,6),wood);
  rod(g,edge,[x,y+size*2.72,0],[x-1,.52,.1],.007)
 }
 join(g);return g
}
function crane(){
 const g=new T.Group(),snow=paint(0xfff7e2),ink=paint(0x172537),red=paint(0xd84322);
 add(g,new T.SphereGeometry(.157,18,12),snow).scale.set(2.46,.83,.92)
 add(g,new T.TubeGeometry(new T.CatmullRomCurve3([[.24,0,0],[.47,.08,0],[.74,.135,0]].map(p=>v(...p))),14,.045,8),ink)
 add(g,new T.SphereGeometry(.08,14,10),snow,.77,.14,0);
 add(g,new T.SphereGeometry(.047,12,8),red,.773,.197,0).scale.y=.55
 rod(g,ink,[.8,.134,0],[1.12,.105,0],.034,.03)
 const wings:T.Group[]=[];
 for(const side of [-1,1]){
  rod(g,ink,[-.22,0,.04*side],[-.88,-.065,.064*side],.012)
  const w=new T.Group();g.add(w);wings.push(w)
  patch(w,snow,12,12,(a,b)=>[(a-.5)*(.59-.32*b)-.27*b*b,.164*sin(b*pi),side*b*.97])
  for(let i=0;i<12;i++){
   const f=i/12,o=add(w,new T.SphereGeometry(.052,10,8),i<5?ink:snow,-.245-.236*f,.143*sin(pi*f),side*(f+.043))
   o.scale.set(4.35,.19,1.21);o.rotation.y=side*f*.39
  }
  join(w)
 }
 join(g);return {g,wings}
}
export function passage(){
 const root=new T.Group(),stages=Array.from({length:4},()=>new T.Group());root.add(...stages)
 const parasols=[0xc94f39,0xecd6a4,0x478c86,0xac4328,0xeab874].map(parasol);
 stages[0].add(...parasols)
 const line=new T.BufferGeometry(),pts=[];
 for(let i=0;i<690;i++){const x=sin(i*23.33)*9,y=(i*.01831%1)*9,z=cos(i*14.45)*5;pts.push(x,y,z,x-.044,y-.204,z)}
 line.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const rain=new T.LineSegments(line,new T.LineBasicMaterial({color:0xc1ecfc,transparent:true,opacity:.21,depthWrite:false}))
 stages[0].add(rain)
 const bridge=stoneBridge();stages[1].add(bridge.g);bridge.g.position.set(0,0,-3.46);bridge.g.rotation.y=.26
 const boats=[junk(),junk(),junk()];stages[2].add(...boats)
 const birds=Array.from({length:9},crane);birds.forEach(b=>stages[3].add(b.g))
 const pulse=[0,0,0,0],age=[9,9,9,9];
 const signal=(i:number)=>{age[i]=0}
 function update(t:number,dt:number,weights:number[],mobile:boolean){
  stages.forEach((g,i)=>{
   const w=weights[5+i];g.visible=w>.008;age[i]+=dt;
   pulse[i]+=(+(age[i]<4.2)-pulse[i])*(1-Math.exp(-2.4*dt))
   if(!g.visible)return;
   const p=pulse[i],f=T.MathUtils.smoothstep(w,0,1)
   g.position.y=-2.72-(1-f)*(i===3?-3.6:4.75)
   g.scale.setScalar(.52+.48*f)
   if(i===0){
    const drops=line.getAttribute('position');
    for(let k=0;k<690;k++){
      const f=k*.01831-t*.38,y=(f-Math.floor(f))*9;
      drops.setY(k*2,y);drops.setY(k*2+1,y-.204)
    }
    drops.needsUpdate=true;rain.material.opacity=.23*(1-p);
    parasols.forEach((o,j)=>{
     o.position.set((j-2)*(mobile?1.29:2.49)+.23*sin(t*.36+j),2.21+sin(2*j+.51)*1.04+.17*sin(t+j)-p*.59,-1.2+cos(j*4)*2)
     o.rotation.set(.48+.19*cos(j*5)+.4*p,.24*t+j,.41*sin(j+2+t*.5))
     o.scale.setScalar((j===1?1.34:.87)*(mobile?.7:1))
    })
   }else if(i===1){
    bridge.lamps.forEach((m,j)=>m.emissiveIntensity=.31+.13*sin(t*1.6+j)+3.3*T.MathUtils.smoothstep(age[i]-j*.29,0,.46)*p)
   }else if(i===2){
    boats.forEach((o,j)=>{
     o.position.set((j-1)*(mobile?2.45:4.92)-1.2+1.4*sin(.19*t+j)+p*1.62,-.046+.016*sin(t+j),-1.74-j*2.41)
     o.rotation.set(.038*cos(t+j),-.41+j*.28+p*.26,.021*sin(t+j));o.scale.setScalar([.54,1,.65][j])
    })
   }else birds.forEach(({g,wings},j)=>{
    const a=j*.93+t*.16;g.position.set((mobile?2.3:6.25)*sin(a),3.73+1.28*cos(a*2.0)+p*(.86+j*.08),-2.4+2.9*cos(a))
    g.rotation.y=a;g.rotation.z=.11*cos(a*2)+p*.23;g.scale.setScalar(.42+.18*cos(a))
    wings.forEach((wing,k)=>wing.rotation.x=(k===0?1:-1)*(.24+.62*sin(t*2.56+j*1.56+2*p)))
   })
  })
 }
 return {root,update,signal}
}
export {stoneBridge,junk,crane,parasol}
