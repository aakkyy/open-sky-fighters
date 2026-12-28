// Weapons in flight: real thrust, drag, lift and guidance for every type, the gun, the smoke, the blasts, the drones and the practice targets.
import * as T from 'three';
import {G,ORG,mapHeight} from './geo.js';
import {buildJet,merge,crease,prim} from './models.js';
import {W as WT,weaponGeo,ordMat} from './ordnance.js';
import {veil} from './wreck.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),a=V(),b=V(),c=V(),e=V(),n1=V(),n2=V(),UP=V(0,1,0),q=new T.Quaternion(),clamp=(x,l,h)=>x<l?l:x>h?h:x,R0=(x,y)=>y+(x-y)*Math.random(),sm=(l,h,x)=>{x=clamp((x-l)/(h-l),0,1);return x*x*(3-2*x)};
export const RANGE={X:-1736500,Z:42500,x:0,z:0};
const GRAV=9.81,sig=y=>Math.exp(-Math.max(0,y)/9200),snd=y=>Math.max(295,340-.0041*y);
const AIR={ir:1,rad:1},GUIDE={ir:1,rad:1,agm:1,lgb:1,gps:1};
// One step of flight for any munition. s: {w,p,v,t,ig (moment the motor lights),tp,tv (where the target is and how fast it moves),nose}
// Returns the sideways acceleration it is pulling, which the nose follows
const lat=V();
export function flyStep(s,dt){const w=s.w,p=s.p,v=s.v,sp=Math.max(1,v.length()),sg=sig(p.y),M=sp/snd(p.y);lat.set(0,0,0);n1.copy(v).multiplyScalar(1/sp);
  const burn=w.a&&s.t>=s.ig&&s.t<s.ig+w.b,open=w.k==='hd'?sm(.35,.8,s.t):1;
  const cd=w.a?(M<.8?.62:M<1.15?.62+(M-.8)/.35*.68:1.3-Math.min(.5,(M-1.15)*.28)):M<.85?1:1+Math.min(1.7,(M-.85)*5);
  let drag=(w.k==='hd'?2.8e-5+(w.kd-2.8e-5)*open:w.kd)*cd*sg*sp*sp;
  if(s.tp&&GUIDE[w.k]&&s.t>(w.a?s.ig+.12:.7)){const hd=w.a?0:1;a.copy(s.tp).sub(p);const rh=Math.hypot(a.x,a.z);
    if(w.k==='agm'&&s.top!==0)a.y+=clamp((rh-900)*.13,0,650);else if(w.k==='rad'&&rh>9000)a.y+=(rh-9000)*.16;
    const r=a.length(),cl=s.tv?(a.dot(v)-a.dot(s.tv))/r:a.dot(v)/r;let lim=w.g*GRAV*Math.min(1,sg*sp*sp/(w.a?1.3e5:4.2e4));if(burn&&w.tv)lim+=70;
    if(cl<sp*.25){lat.copy(a).multiplyScalar(1/r).addScaledVector(n1,-a.dot(n1)/r).normalize().multiplyScalar(lim)}
    else{const tg=Math.max(.05,r/cl);lat.copy(a).addScaledVector(v,-tg);if(s.tv)lat.addScaledVector(s.tv,tg);if(hd)lat.y+=.5*GRAV*tg*tg;lat.multiplyScalar((w.a?4:3.2)/(tg*tg));if(!hd)lat.y+=GRAV}
    lat.addScaledVector(n1,-lat.dot(n1));lat.clampLength(0,lim);drag+=(w.a?400:w.wing?200:w.k==='lgb'?1500:900)*lat.lengthSq()/Math.max(2e3,sg*sp*sp)}
  v.addScaledVector(n1,-Math.min(drag,sp/dt*.5)*dt);if(burn)v.addScaledVector(s.nose&&w.k!=='rkt'?c.copy(s.nose).lerp(n1,.6).normalize():n1,w.a*(w.b>15&&w.a<50?clamp(1-(M-3.6)*1.2,0,1):1)*dt);v.addScaledVector(lat,dt);v.y-=GRAV*dt;p.addScaledVector(v,dt);s.t+=dt;return lat}
// Fly the weapon in its head before it is released: does it get there, and how long does it take
export function preview(w,p,v,fwd,t,o={}){const s={w,p:p.clone(),v:v.clone(),t:0,ig:.5,tp:t.pos.clone(),tv:t.vel&&t.vel.lengthSq()>1?t.vel:null,nose:null};if(w.k==='cruise'){const d=Math.hypot(t.pos.x-p.x,t.pos.z-p.z);return{ok:d<w.R*1000&&d>4500,t:d/255,near:d<=4500,miss:0}}
  if(w.a)s.v.addScaledVector(fwd,8);else s.v.y-=4;const dt=w.a?.05:.1,N=w.a?1500:1600;let best=1e9;for(let i=0;i<N;i++){flyStep(s,dt);if(s.tv)s.tp.addScaledVector(s.tv,dt);const d=s.p.distanceTo(s.tp);if(d<best)best=d;else if(d>best+400&&s.t>4)break;if(d<s.v.length()*dt*1.2+4){best=Math.min(best,6);break}if(!w.a||w.k==='agm'){if(s.p.y<s.tp.y-2&&!s.tv){best=Math.min(best,Math.hypot(s.p.x-s.tp.x,s.p.z-s.tp.z));break}}if(w.a&&s.t>s.ig+w.b&&s.v.length()<230)break;if(s.p.y<0)break}
  return{ok:best<(w.a?16:14),t:s.t,miss:best}}
// where an unguided bomb, rocket or shell comes down if it is let go now
export function impact(w,p,v,h,max=60){const s={w,p:p.clone(),v:v.clone(),t:0,ig:0,tp:null};const dt=w.k==='rkt'?.04:.06;b.copy(p);for(let i=0;i<max/dt;i++){flyStep(s,dt);const y=h(s.p.x,s.p.z);if(s.p.y<=y){const k=clamp((b.y-y)/Math.max(.01,b.y-s.p.y),0,1);s.p.lerpVectors(b.clone(),s.p.clone(),k);s.p.y=h(s.p.x,s.p.z);s.t-=dt*(1-k);return s}b.copy(s.p)}return null}
export function shell(g,p,v,h,far=3600){const P=p.clone(),U=v.clone(),dt=.025;let t=0,l=0;while(t<6&&l<far){const sp=U.length();U.multiplyScalar(1-g.kd*sig(P.y)*sp*dt);U.y-=GRAV*dt;b.copy(P);P.addScaledVector(U,dt);t+=dt;l+=sp*dt;const y=h(P.x,P.z);if(P.y<=y){const k=clamp((b.y-y)/Math.max(.01,b.y-P.y),0,1);P.lerpVectors(b.clone(),P,k);return{p:P,t}}}return null}
// ---------- glowing streaks: tracers, rocket flames, flashes ----------
class Streaks{
  constructor(scene,U,n=900){this.n=n;this.k=0;const g=this.g=new T.InstancedBufferGeometry(),pl=new T.PlaneGeometry(2,2);g.index=pl.index;g.setAttribute('position',pl.attributes.position);this.at={};for(const k of['iA','iB','iC']){this.at[k]=new T.InstancedBufferAttribute(new Float32Array(n*4),4);this.at[k].setUsage(T.DynamicDrawUsage);g.setAttribute(k,this.at[k])}g.instanceCount=0;this.org=V();
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,uniforms:{tZ:U.tZ,zp:U.zp,res:{value:new T.Vector2(1,1)}},
      vertexShader:`attribute vec4 iA,iB,iC;uniform vec2 res;varying vec4 col;varying vec3 q;varying float ww,dz;void main(){vec4 A=viewMatrix*modelMatrix*vec4(iA.xyz,1.),B=viewMatrix*modelMatrix*vec4(iB.xyz,1.);float nr=-.4;if(A.z>nr&&B.z>nr){gl_Position=vec4(0.,0.,-9.,1.);return;}if(A.z>nr)A=mix(B,A,(nr-B.z)/(A.z-B.z));if(B.z>nr)B=mix(A,B,(nr-A.z)/(B.z-A.z));
      vec4 a=projectionMatrix*A,b=projectionMatrix*B;vec2 pa=a.xy/a.w*res*.5,pb=b.xy/b.w*res*.5,d=pb-pa;float L=length(d);d=L>.01?d/L:vec2(1.,0.);vec2 n=vec2(-d.y,d.x);float side=position.x>0.?1.:0.;vec4 P=mix(a,b,side);float k=projectionMatrix[1][1]*res.y*.5,wa=iA.w*k/-A.z,wb=iB.w*k/-B.z,mn=iC.w>=0.?1.15:.0,w=mix(wa,wb,side);float fade=min(1.,max(.30,max(wa,wb)/1.15));wa=max(wa,mn);wb=max(wb,mn);w=max(wa,wb);vec2 o=(d*(side*2.-1.)+n*position.y)*w;P.xy+=o/(res*.5)*P.w;gl_Position=P;q=vec3((side>.5?L+w:-w),position.y*w,L);ww=1.;col=vec4(iC.rgb*fade,wa);dz=mix(-A.z,-B.z,side);ww=wb;}`,
      fragmentShader:`uniform highp sampler2D tZ;uniform vec4 zp;varying vec4 col;varying vec3 q;varying float ww,dz;void main(){if(zp.w>.5){float z=texture2D(tZ,gl_FragCoord.xy*zp.xy).r;if(dz>1./max(1e-6,(1.-z)*zp.z+3e-6)+.5+dz*.01)discard;}float t=clamp(q.x/max(q.z,.001),0.,1.),w=max(.6,mix(col.a,ww,t));float d=length(vec2(q.x-clamp(q.x,0.,q.z),q.y))/w;if(d>=1.)discard;float k=(1.-d*d);k*=k;float head=1.-t*.82*smoothstep(0.,w,q.z);gl_FragColor=vec4(col.rgb*k*head+vec3(1.,.96,.88)*dot(col.rgb,vec3(.33))*pow(k,6.)*head*.8,0.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});this.m=new T.Mesh(g,m);this.m.frustumCulled=false;this.m.renderOrder=9;scene.add(this.m);this.res=m.uniforms.res.value}
  begin(o,w,h){this.k=0;this.org.copy(o);this.m.position.copy(o);this.res.set(w,h)}
  // from a (width wa) to b (width wb). The colour can be brighter than white
  add(p,wa,r,wb,cr,cg,cb,far=1){const i=this.k;if(i>=this.n)return;this.k++;const o=this.org,A=this.at.iA.array,B=this.at.iB.array,C=this.at.iC.array,k=i*4;A[k]=p.x-o.x;A[k+1]=p.y-o.y;A[k+2]=p.z-o.z;A[k+3]=wa;B[k]=r.x-o.x;B[k+1]=r.y-o.y;B[k+2]=r.z-o.z;B[k+3]=wb;C[k]=cr;C[k+1]=cg;C[k+2]=cb;C[k+3]=far?1:-1}
  end(){this.g.instanceCount=this.k;this.m.visible=this.k>0;if(this.k)for(const x of Object.values(this.at)){x.clearUpdateRanges();x.addUpdateRange(0,this.k*4);x.needsUpdate=true}}
}
// ---------- everything that is in the air ----------
export class Arsenal{
  // scene: the world, js: the near scene, fx: smoke and fire, g: the game's answers {hit,blast,down,wet,solid,marks,pool,splash,snd}
  constructor(scene,js,fx,g){this.g=g;this.fx=fx;this.scene=scene;this.js=js;this.live=[];this.bul=[];this.boomQ=[];this.smk=[];this.fl=[];this.t=0;this.low=false;this.root=new T.Group();js.add(this.root);this.st=new Streaks(js,fx.U);this.mat=veil(ordMat().clone(),fx.U);this.gt=0;this.flash=null;this.heat=0;
    const box=(w,h,d,x,y,z,r=0)=>{const k=crease(prim(new T.BoxGeometry(w,h,d),0,0,0));if(r)k.rotateX(r);k.translate(x,y+h/2,z);return k},cyl=(r,l,x,y,z,ax=2,s=18,r2=r)=>{const k=crease(prim(new T.CylinderGeometry(r2,r,l,s)));if(ax===0)k.rotateZ(Math.PI/2);if(ax===2)k.rotateX(Math.PI/2);k.translate(x,y,z);return k};
    const wh=[];for(const z of[-3.9,1.6,3.0])for(const x of[-1.2,1.2])wh.push(cyl(.56,.42,x,.56,z,0));
    const truck=merge([...wh,box(2.5,.35,8.6,0,.75,0),box(2.4,1.5,1.9,0,1.05,-3.4),box(2.3,.8,1.4,0,2.5,-3.1,-.12),box(2.6,2.1,5.6,0,1.15,1.5),box(2.0,.6,.2,0,1.0,-4.5)]);
    const tw=[];for(let i=0;i<6;i++)for(const x of[-1.45,1.45])tw.push(cyl(.36,.5,x,.38,-2.4+i*.96,0,14));
    const tank=merge([...tw,box(.62,.9,6.6,-1.5,.35,0),box(.62,.9,6.6,1.5,.35,0),box(2.5,.95,6.4,0,.75,0),box(2.3,.75,3.2,0,1.7,.4),cyl(.11,5.2,0,2.12,-3.6),cyl(.17,.8,0,2.12,-5.9),cyl(.38,.3,-.5,2.55,.6,1)]);
    const stack=merge([box(6.1,2.6,2.44,-3.2,0,-1.3),box(6.1,2.6,2.44,3.2,0,-1.3),box(6.1,2.6,2.44,-3.2,0,1.3),box(6.1,2.6,2.44,2.9,0,1.4),box(6.1,2.6,2.44,-.4,2.62,-1.2),box(6.1,2.6,2.44,-2.2,2.62,1.3)]);
    const dish=merge([box(2.8,1.2,5.6,0,.6,0),...[-1.8,1.8].flatMap(z=>[-1.2,1.2].map(x=>cyl(.5,.4,x,.5,z,0))),box(.6,2.0,.6,0,1.8,0),box(5.2,2.6,.28,0,3.5,-.3,-.22),box(4.4,.12,.5,0,4.6,-.75,-.22)]);
    const fuel=merge([cyl(3.2,6.4,-4.2,3.2,0,1,30),cyl(3.2,6.4,4.2,3.2,0,1,30),crease(prim(new T.ConeGeometry(3.3,.8,30),-4.2,6.8,0)),crease(prim(new T.ConeGeometry(3.3,.8,30),4.2,6.8,0)),cyl(.16,8,0,.8,-3.1,0),box(.8,.12,7,0,3.4,0)]);
    const barge=merge([box(9,2.2,26,0,-.6,0),box(6,2.6,2.44,0,1.6,-7),box(6,2.6,2.44,0,1.6,-4.2),box(6,2.6,2.44,0,1.6,2),box(6,2.6,2.44,0,1.6,4.8),box(4,3.6,3,0,1.6,10),box(6,2.6,2.44,0,4.2,-5.6)]);
    this.K={truck:[truck,'#6a6749','TRUCK',4.6],tank:[tank,'#5b6044','TANK',4.4],stack:[stack,'#97431f','CONTAINERS',8],dish:[dish,'#7f8a7c','RADAR',5],fuel:[fuel,'#c4c7c4','FUEL TANKS',9],barge:[barge,'#7d4a36','TARGET BARGE',13]};
    this.tg=[];this.pt=[];let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647,kinds=['truck','stack','dish','tank','fuel','truck'];
    for(let i=0;i<18;i++)this.tg.push(this.make(kinds[(i*5+Math.floor(i/6))%6],RANGE.X+(i%6-2.5)*420+(r()-.5)*150,RANGE.Z+(Math.floor(i/6)-1)*700+(r()-.5)*200,r()*6,4000));
    this.dr=[];const base=buildJet('mig29',{paint:'aggr',stores:false,detail:0});base.userData.update({e:0,a:0,r:0,flap:0,gear:0,brake:0,sweep:0,ab:0,thr:.6,t:0});for(let i=0;i<4;i++){const m=i?base.clone():base;scene.add(m);this.dr.push({kind:'air',name:'DRONE',pos:V(),vel:V(),r:9,m,hp:1,ph:i*1.6,rad:3800+i*900,y:1900+i*650,sp:150+i*18,pay:7000})}}
  make(k,X,Z,h,pay){const K=this.K[k],m=new T.Mesh(K[0],new T.MeshStandardMaterial({color:K[1],roughness:.8,metalness:.08}));m.rotation.y=h;m.castShadow=m.receiveShadow=true;this.scene.add(m);return{kind:'ground',type:k,name:K[2],X,Z,h,pos:V(),vel:V(),r:K[3],m,hp:1,pay,col:new T.Color(K[1])}}
  put(t){const X=t.X,Z=t.Z,sea=t.type==='barge',y=sea?0:Math.max(0,mapHeight(X,Z));t.pos.set(X-ORG.x,y+(sea?2.6:1.6),Z-ORG.z);t.m.position.set(X-ORG.x,y-.12,Z-ORG.z)}
  // drones fly over the range, or near the aircraft when the range is far away
  seat(p){RANGE.x=RANGE.X-ORG.x;RANGE.z=RANGE.Z-ORG.z;const d=p?Math.hypot(p.x-RANGE.x,p.z-RANGE.z):0;this.near=d<90000;this.home=this.near||!p?[RANGE.X,RANGE.Z]:this.home&&Math.hypot(p.x+ORG.x-this.home[0],p.z+ORG.z-this.home[1])<60000?this.home:[p.x+ORG.x+9000,p.z+ORG.z-11000];for(const t of this.tg){this.put(t);t.m.visible=this.near}for(const t of this.pt)this.put(t)}
  // a set of practice targets around a point: trucks that drive, a tank, a radar, fuel tanks, or barges on the water
  practice(p){for(const t of this.pt)this.scene.remove(t.m);this.pt=[];const X=p.x+ORG.x,Z=p.z+ORG.z,L=[['tank',0,0],['truck',70,-60,1],['truck',-90,40,1],['dish',-60,-120],['stack',130,70],['fuel',-30,150],['tank',150,-90]];const sea=this.g.wet(p.x,p.z);if(sea)L.splice(0,9,['barge',0,0],['barge',260,120],['barge',-240,-160]);for(const[k,x,z,mv]of L){if(!sea&&this.g.wet(p.x+x,p.z+z))continue;const t=this.make(k,X+x,Z+z,(x*7+z*3)%6.28,3000);if(mv)t.mv={X:X+x,Z:Z+z,r:85,a:x};this.put(t);this.pt.push(t)}return this.pt.length}
  reset(){for(const l of this.live)this.root.remove(l.m);this.live.length=this.bul.length=this.smk.length=this.fl.length=this.boomQ.length=0;this.last=null;this.flash=null;for(const t of this.pt)this.scene.remove(t.m);this.pt=[];for(const t of[...this.tg,...this.dr])this.heal(t)}
  heal(t){t.hp=1;t.m.visible=t.kind==='air'||this.near||this.pt.includes(t);if(t.col){t.m.material.color.copy(t.col);t.m.scale.set(1,1,1);t.m.rotation.set(0,t.h,0)}}
  shift(dx,dz){for(const l of[...this.live,...this.bul,...this.smk,...this.fl]){l.p.x-=dx;l.p.z-=dz;if(l.tp&&l.own){l.tp.x-=dx;l.tp.z-=dz}if(l.sp){l.sp.x-=dx;l.sp.z-=dz}}if(this.last?.at){this.last.at.x-=dx;this.last.at.z-=dz}if(this.flash){this.flash.p.x-=dx;this.flash.p.z-=dz}}
  all(){return[...this.dr,...(this.near?this.tg:[]),...this.pt]}
  // ---------- letting go ----------
  // slot: where it hangs. root: the aircraft. tgt: what it should hit, or nothing
  release(slot,f,root,tgt,o={}){const w=slot.w,m=new T.Mesh(weaponGeo(w.id),this.mat);m.castShadow=true;m.frustumCulled=false;slot.m.updateWorldMatrix(true,false);const lp=root.worldToLocal(slot.m.getWorldPosition(V())),rail=(slot.rail||slot.sb)&&w.a;
    const l={w,m,p:slot.m.getWorldPosition(V()),v:f.vel.clone(),t:0,ig:rail?0:w.a?(slot.bay?.62:.48):0,q:f.quat.clone(),nose:f.fwd.clone(),nr:V(),roll:0,rr:0,tgt:tgt||null,tp:null,own:false,st:rail?'rail':'free',lp,s:0,hold:.16,sp:null,em:0,f};
    this.lock(l,tgt);if(!rail){const ej=slot.bay?-6.5:-4.2;l.v.addScaledVector(f.up,ej).addScaledVector(f.right,(slot.side||0)*.35);b.copy(l.p).sub(f.pos);l.v.addScaledVector(c.copy(f.right).multiplyScalar(-f.q||0).cross(b),0);l.nr.addScaledVector(f.up,-.22)}
    if(slot.arm&&w.m>80){const k=clamp(w.m*slot.arm*1.4e-5*(16000/Math.max(6000,f.mass)),0,.16);f.p-=(slot.side||0)*k}
    if(w.k==='cruise')l.cz=0;this.root.add(m);this.live.push(l);this.last=l;return l}
  lock(l,t){const w=l.w;l.tgt=t||null;l.tv=null;l.own=false;if(!t||w.k==='dumb'||w.k==='hd'||w.k==='rkt'){l.tp=null;return}if(t.point&&w.k!=='lgb'){l.tp=t.pos.clone();l.own=true}else l.tp=t.pos;if(t.vel&&(AIR[w.k]||w.k==='agm'||w.k==='lgb'))l.tv=t.vel}
  rocket(slot,f,i){const w=slot.w,m=new T.Mesh(weaponGeo(w.id,'rocket'),this.mat);m.frustumCulled=false;const r=w.d*.36,an=i*2.4,p=slot.m.localToWorld(V(Math.cos(an)*r,Math.sin(an)*r,-w.L*.4)),d=f.fwd.clone().addScaledVector(f.right,R0(.0045,-.0045)).addScaledVector(f.up,R0(.0045,-.0045)).normalize();const l={w,m,p,v:f.vel.clone().addScaledVector(d,42),t:0,ig:0,q:f.quat.clone(),nose:d.clone(),nr:V(),roll:0,rr:26,tgt:null,tp:null,st:'free',s:0,sp:null,em:0,rk:1,f};this.root.add(m);this.live.push(l);this.last=l;for(let k=0;k<4;k++)this.fx.add(b.copy(p).addScaledVector(f.fwd,-w.L*(.6+k*.3)),c.copy(f.vel).addScaledVector(f.fwd,-20-k*9),{life:.5,s0:.4,s1:1.8,c:[.8,.79,.77],a:.4,drag:3});return l}
  // ---------- the gun ----------
  // mz: muzzle in the world. Rounds leave at the real rate, each with its own path
  gun(g,f,mz,dt){this.gt+=dt*g.rpm/60;let n=0;while(this.gt>1){this.gt--;n++;const sp=.0021,x=R0(sp,-sp),y=R0(sp,-sp);a.copy(f.fwd).addScaledVector(f.right,x).addScaledVector(f.up,y).normalize();const v=f.vel.clone().addScaledVector(a,g.v),back=Math.random()*dt;this.bul.push({p:mz.clone().addScaledVector(a,g.v*back),v,t:back,g,tr:(this.bn=(this.bn||0)+1)%4===0})}while(this.bul.length>620)this.bul.shift();
    const big=g.cal/25,F=.017*g.rpm/60*(g.cal===30?.39*1010:g.cal>=25?.2*1000:.1*1030)*.06;f.vel.addScaledVector(f.fwd,-Math.min(1.2,g.rpm/60*g.dm*g.v*1.6/f.mass)*dt);this.heat=1;this.mz={p:mz.clone(),t:.035,big,v:f.vel};
    for(let i=0;i<(this.low||this.inside?1:2);i++){this.fx.add(b.copy(mz).addScaledVector(f.fwd,R0(1.2,.2)),c.copy(f.vel).addScaledVector(f.fwd,R0(34,10)).addScaledVector(f.up,R0(5,-2)).addScaledVector(f.right,R0(5,-5)),{life:R0(.34,.14),s0:.35*big,s1:2.4*big,c:[.72,.70,.66],a:this.inside?.10:.24,drag:4})}return n}
  // ---------- blasts ----------
  boom(p,w,o={}){const fx=this.fx,k=w.y||.6,lo=this.low?.55:1,busy=clamp(1.3-this.boomQ.length*.10,.35,1)*lo,N=n=>Math.max(3,Math.round(n*busy));this.boomQ.push(.8);const q3=Math.cbrt(k*k*k);
    this.fl.push({p:p.clone().addScaledVector(UP,k*.8),t:0,T:.09+.025*k,r:5.5*k});if(!this.flash||k>=this.flash.k)this.flash={p:p.clone().addScaledVector(UP,3),k,t:0,T:.55};
    const near=o.air?null:o.sea?'sea':'land';
    if(near==='sea'){for(let i=0;i<N(70);i++){const u=Math.random(),an=R0(6.283,0),rr=R0(3.4,.2)*k;fx.add(a.set(p.x+Math.cos(an)*rr,.3,p.z+Math.sin(an)*rr),c.set(Math.cos(an)*R0(7,1)*k,R0(62,16)*Math.sqrt(k)*(1-u*.35),Math.sin(an)*R0(7,1)*k),{life:R0(4.6,2.4),s0:2.0*k,s1:R0(9,5)*k,c:[.90,.94,.96],a:.62,drag:.75,g:12})}for(let i=0;i<N(30);i++){const an=i/30*6.283;fx.add(a.set(p.x+Math.cos(an)*3*k,.4,p.z+Math.sin(an)*3*k),c.set(Math.cos(an)*R0(34,20)*k,R0(5,1),Math.sin(an)*R0(34,20)*k),{life:R0(2.6,1.4),s0:1.6*k,s1:9*k,c:[.88,.93,.95],a:.4,drag:1.6,g:2})}this.g.marks()?.disc('foam',p,clamp(9*k,5,30));return}
    for(let i=0;i<N(7);i++){a.randomDirection().multiplyScalar(24*k);fx.add(p,a,{life:R0(.20,.09),s0:4.5*k,s1:15*k,c:[14,9,5],add:1,a:.7,drag:3})}
    for(let i=0;i<N(30);i++){a.randomDirection().multiplyScalar(R0(30,7)*k);a.y=near?Math.abs(a.y)*.95+4:a.y;fx.fire(b.copy(p).addScaledVector(a,.05),a,{life:R0(3.6,1.5),s0:R0(3.8,1.9)*k,s1:R0(13,7)*k,burn:R0(.26,.10),bright:R0(2,1),soot:R0(.10,.04),drag:R0(3,1.9),g:-R0(2.4,.6),a:.8})}
    for(let i=0;i<N(46);i++){a.randomDirection().multiplyScalar(R0(120,35)*k);if(near)a.y=Math.abs(a.y)*1.1;fx.add(p,a,{life:R0(1.9,.6),s0:.34*Math.sqrt(k),s1:.08,c:[9,4.6,1.5],add:1,drag:.8,g:9.8})}
    for(let i=0;i<N(26);i++){a.randomDirection();if(near)a.y=Math.abs(a.y)*.7;fx.add(b.copy(p).addScaledVector(a,2*k),a.multiplyScalar(230),{life:.17+.03*k,s0:3*k,s1:9*k,c:[.95,.97,1],a:.13,drag:1.5})}
    if(near){const dirt=o.dark?[.10,.095,.09]:o.hard?[.38,.37,.35]:[.30,.235,.165];
      for(let i=0;i<N(54);i++){const an=R0(6.283,0),u=Math.random(),r=R0(19,1),tn=R0(1.2,.72);a.set(Math.cos(an)*r,R0(86,26)*(1-u*.3)*(1-r*.012),Math.sin(an)*r).multiplyScalar(Math.sqrt(k)*(o.hard?.6:.95));fx.add(b.copy(p).addScaledVector(a,.02),a,{life:R0(6.4,3),s0:1.3*k,s1:R0(11,5.5)*k,c:dirt.map(x=>x*tn),a:1,drag:1.15,g:9})}
      // the dust and smoke that hangs in the air long after the bang
      for(let i=0;i<N(34);i++){const an=R0(6.283,0),h=Math.random(),r=R0(9,2)*(1.5-h);fx.add(b.set(p.x+Math.cos(an)*r*k,p.y+1+h*4*k,p.z+Math.sin(an)*r*k),a.set(Math.cos(an)*r*1.5,(6+h*52)*Math.sqrt(k),Math.sin(an)*r*1.5),{life:R0(19,10),s0:2.6*k,s1:R0(24,13)*k,c:i%3?dirt.map(x=>x*1.12+.03):[.20,.19,.175],a:.86,drag:1.25,g:-.10})}
      for(let i=0;i<N(40);i++){const an=(i+Math.random())/40*6.283,v=R0(62,30)*k;fx.add(b.copy(p).setY(p.y+1),a.set(Math.cos(an)*v,R0(5,1),Math.sin(an)*v),{life:R0(3.8,1.9),s0:1.8*k,s1:R0(11,6)*k,c:[.42,.36,.28],a:.36,drag:2.3,g:-.1})}
      for(let i=0;i<N(24);i++){a.randomDirection().multiplyScalar(R0(70,25)*Math.sqrt(k));a.y=Math.abs(a.y)*1.4+8;fx.add(p,a,{life:R0(3.6,1.6),s0:.55*Math.sqrt(k),s1:.4,c:[.13,.11,.09],a:.95,drag:.22,g:9.8})}
      this.smk.push({p:p.clone().addScaledVector(UP,1.5),t:0,T:clamp(8+k*7,8,30),k,e:0});if(o.dark);else if(k>=1.25)this.g.marks()?.crater(p,o.hard?1.4+k*.9:1.5+k*2.15);else this.g.marks()?.disc('burn',p,2+k*3.2)}
    else for(let i=0;i<N(16);i++){a.randomDirection().multiplyScalar(R0(20,6)*k);fx.add(b.copy(p).addScaledVector(a,.08),a,{life:R0(7,3.5),s0:3*k,s1:R0(16,9)*k,c:[.20,.19,.18],a:.5,drag:2,g:-.3})}}
  // a warhead goes off at p
  burst(l,p,hit){const w=l.w,wet=!hit?.kind&&this.g.wet(p.x,p.z)&&p.y<3,air=!!(hit&&hit.kind==='air')||p.y>this.h(p.x,p.z)+12;if(hit?.type==='barge'){this.boom(p,w,{sea:1});this.boom(p.clone().setY(p.y+2),{y:w.y*.9},{air:1})}else this.boom(p,w,{sea:wet,air,hard:this.g.hard(p.x,p.z)});this.g.blast(p,w.y);l.at=p.clone();l.hit=hit||null;
    const R=w.bl||(w.y*16);for(const t of this.all()){if(t.hp<=0||t.kind==='air'&&t!==hit)continue;const d=t===hit?0:t.pos.distanceTo(p)-t.r*.5;if(d<R){t.hp-=d<R*.62?1.2:.55;if(t.hp<=0)this.kill(t,w.s+(t===hit||d<8?', direct hit':', close hit'))}}}
  kill(t,why){if(t.dead)return;t.hp=0;t.dead=1;if(t.kind==='air'){t.back=70;this.fx.boom(t.pos,.7);this.g.down?.(t);t.m.visible=false}
    else{t.back=100;t.vel.set(0,0,0);t.m.material.color.setRGB(.035,.032,.03);t.m.scale.set(1.04,t.type==='fuel'?.55:.72,1.02);t.m.rotation.set(R0(.10,-.10),t.h+R0(.2,-.2),R0(.12,-.12));if(t.type==='barge'){t.m.rotation.z=.16;t.m.position.y-=.8}const y=t.pos.y-1.2;this.g.pool({p:V(t.pos.x,y,t.pos.z),r:t.type==='fuel'?5:2.6,t:-.2,T:t.type==='fuel'?85:55,e:0,d:2});if(t.type==='fuel'||t.type==='tank')setTimeout(()=>{if(t.dead)this.boom(t.pos,{y:t.type==='fuel'?2.2:1.0},{dark:1})},260)}
    this.g.hit(t,why)}
  // ---------- each frame ----------
  update(dt,h,cam,view){this.h=h;this.t+=dt;const fx=this.fx,S=this.st;S.begin(cam,view?.w||1600,view?.h||900);for(let i=this.boomQ.length;i--;)if((this.boomQ[i]-=dt)<0)this.boomQ.splice(i,1);
    for(const d of this.dr){const w=d.sp/d.rad,an=d.ph+this.t*w,hx=(this.home?.[0]??RANGE.X)-ORG.x,hz=(this.home?.[1]??RANGE.Z)-ORG.z;d.pos.set(hx+Math.cos(an)*d.rad,d.y+Math.sin(an*3)*120+(this.near?900:0),hz+Math.sin(an)*d.rad);d.vel.set(-Math.sin(an)*d.sp,0,Math.cos(an)*d.sp);d.m.position.copy(d.pos);d.m.rotation.set(0,Math.atan2(-d.vel.x,-d.vel.z),-Math.atan(d.sp*d.sp/d.rad/9.81),'YXZ')}
    for(const t of[...this.tg,...this.pt,...this.dr])if(t.hp<=0&&(t.back-=dt)<0){t.dead=0;this.heal(t);if(t.kind==='ground')this.put(t)}else if(t.mv&&t.hp>0){const m=t.mv,sp=9;m.a+=sp/m.r*dt;t.X=m.X+Math.cos(m.a)*m.r;t.Z=m.Z+Math.sin(m.a)*m.r;t.h=-m.a+Math.PI;t.m.rotation.y=t.h;t.vel.set(-Math.sin(m.a)*sp,0,Math.cos(m.a)*sp);this.put(t);if(Math.random()<dt*7)fx.add(b.copy(t.pos).setY(t.pos.y-1.2).addScaledVector(t.vel,-.5),c.set(0,.8,0),{life:3,s0:1,s1:6,c:[.45,.39,.30],a:.25})}
    const T0=this.all().filter(t=>t.hp>0);this.bullets(dt,h,T0,S);
    for(let i=this.live.length;i--;){const l=this.live[i];if(this.move(l,dt,h,T0)){this.root.remove(l.m);this.live.splice(i,1);l.dead=1;l.td=this.t}else this.look(l,dt,cam,S)}
    if(this.mz){const m=this.mz;if((m.t-=dt)<-.001)this.mz=null;else{const r=R0(1.2,.7)*m.big*(this.inside?.42:1),z=this.inside?.35:1;a.copy(m.p);b.copy(m.v).normalize();S.add(a,.34*r,c.copy(a).addScaledVector(this.gf||b,2.3*r),.06,9*z,5.4*z,2.2*z,0);if(!this.inside)S.add(a,1.0*r,a,1.0*r,2.4,1.2,.45,0)}}
    for(let i=this.fl.length;i--;){const x=this.fl[i];x.t+=dt;const k=1-x.t/x.T;if(k<=0){this.fl.splice(i,1);continue}S.add(x.p,x.r*(1.6-k*.6),x.p,x.r*(1.6-k*.6),30*k*k,19*k*k,10*k*k,0)}
    if(this.flash&&(this.flash.t+=dt)>this.flash.T)this.flash=null;
    for(let i=this.smk.length;i--;){const s=this.smk[i];s.t+=dt;if(s.t>s.T){this.smk.splice(i,1);continue}s.e+=dt*(this.low?7:15)*(1-s.t/s.T*.7);while(s.e>1){s.e--;fx.add(b.copy(s.p).add(c.set(R0(2,-2)*s.k,0,R0(2,-2)*s.k)),c.set(R0(1.5,-1.5),R0(7,3.5)*Math.sqrt(s.k),R0(1.5,-1.5)),{life:R0(12,7),s0:2.6*s.k,s1:R0(15,9)*s.k,c:[.27,.245,.21],a:.40*(1-s.t/s.T*.6),drag:.35,g:-.22})}}
    S.end()}
  bullets(dt,h,T0,S){const fx=this.fx;for(let i=this.bul.length;i--;){const s=this.bul[i],g=s.g;s.t+=dt;b.copy(s.p);const sp=s.v.length();s.v.multiplyScalar(1-Math.min(.5,g.kd*sig(s.p.y)*sp*dt));s.v.y-=GRAV*dt;s.p.addScaledVector(s.v,dt);let gone=s.t>4.2;const L=sp*dt;
      if(!gone)for(const t of T0){if(t.hp<=0)continue;a.copy(t.pos).sub(b);if(t.kind==='air')a.addScaledVector(t.vel,dt*.5);const k=clamp(a.dot(s.v)/sp,0,L);if(a.addScaledVector(s.v,-k/sp).length()<t.r*.8){t.hp-=g.dm*(t.type==='tank'&&g.cal<30?.25:t.type==='stack'?.35:.62);e.copy(b).addScaledVector(s.v,k/sp);for(let j=0;j<4;j++)fx.add(e,c.randomDirection().multiplyScalar(R0(34,9)).addScaledVector(t.vel,1),{life:R0(.5,.15),s0:.22,s1:.04,c:[9,5.5,2],add:1,g:9.8});fx.add(e,c.set(0,3,0).add(t.vel),{life:.7,s0:.8,s1:3.4,c:[.32,.31,.30],a:.5});gone=true;if(t.hp<=0)this.kill(t,g.s.split(' ')[0]+' gun');break}}
      if(!gone){const y=h(s.p.x,s.p.z);if(s.p.y<y){gone=true;const k=clamp((b.y-y)/Math.max(.01,b.y-s.p.y),0,1);e.lerpVectors(b,s.p,k);e.y=y+.1;const w=this.g.wet(e.x,e.z)&&y<1,hd=!w&&this.g.hard(e.x,e.z),q=g.cal/25;
          if(w){fx.add(e,c.set(R0(1,-1),R0(17,10)*q,R0(1,-1)),{life:1.1,s0:.4*q,s1:2.6*q,c:[.90,.94,.96],a:.7,g:12,drag:.8})}else{fx.add(e,c.set(R0(3,-3),R0(15,7)*q,R0(3,-3)),{life:R0(1.7,.8),s0:.5*q,s1:4.6*q,c:hd?[.52,.51,.49]:[.40,.33,.24],a:.62,drag:1.3,g:3});if(g.cal>=25||hd||Math.random()<.3)fx.add(e,c.set(0,1,0),{life:.09,s0:1.6*q,s1:2.4*q,c:[8,5,2.4],add:1});if(hd||Math.random()<.16){const z=s.v.clone().normalize();z.y=Math.abs(z.y)+R0(.3,.05);z.x+=R0(.2,-.2);z.z+=R0(.2,-.2);fx.add(e,z.multiplyScalar(R0(190,80)),{life:R0(1,.4),s0:.24,s1:.05,c:[8,4.4,1.5],add:1,g:9.8,drag:.5})}}
          if(!w&&(this.pk=(this.pk||0)+1)%7===0)this.g.marks()?.disc('burn',e,.5+q*.5)}}
      if(gone){this.bul.splice(i,1);continue}const len=Math.min(s.t*sp,sp*(s.tr?.020:.010));a.copy(s.p).addScaledVector(s.v,-len/sp);const q=Math.exp(-s.t*.45)*sm(0,.03,s.t);if(s.tr)S.add(s.p,.055*g.cal/20,a,.02,8*q,3.6*q,1.1*q);else if(!this.low)S.add(s.p,.028*g.cal/20,a,.01,1.5*q,.95*q,.5*q)}}
  move(l,dt,h,T0){const w=l.w,f=l.f;
    if(l.st==='rail'){l.t+=dt;if((l.hold-=dt)>0){l.p.copy(l.lp).applyQuaternion(f.quat).add(f.pos);l.q.copy(f.quat);l.nose.copy(f.fwd);l.v.copy(f.vel);l.lit=1;return false}
      l.rv=(l.rv||0)+w.a*dt;l.s+=l.rv*dt;l.p.copy(l.lp).setZ(l.lp.z-l.s).applyQuaternion(f.quat).add(f.pos);l.q.copy(f.quat);l.nose.copy(f.fwd);l.v.copy(f.vel).addScaledVector(f.fwd,l.rv);l.lit=1;if(l.s>w.L*.92){l.st='free';l.t=0;l.ig=0}return false}
    const n=Math.max(1,Math.ceil(dt/(w.a?.012:.02))),k=dt/n;e.copy(l.p);let L=null;
    if(w.k==='cruise'){for(let i=0;i<n;i++)this.cruise(l,k,h)}else{if(l.tgt&&l.tgt.hp<=0){if(l.tgt.kind==='ground')l.tp=l.tgt.pos.clone(),l.own=true;else{l.tp=null;l.lost=1}l.tgt=null;l.tv=null}for(let i=0;i<n;i++)L=flyStep(l,k)}
    // the nose swings toward the airflow like a weather vane, plus the angle it needs to turn
    const sp=l.v.length(),wn=w.a?(l.t<l.ig?3.2:15):w.k==='hd'?7:4.4,z=w.a&&l.t>l.ig?.85:.30;n1.copy(l.v).multiplyScalar(1/sp);if(L)n1.addScaledVector(L,clamp(.0016,0,.4/Math.max(1,L.length()))).normalize();n2.copy(n1).sub(l.nose).multiplyScalar(wn*wn).addScaledVector(l.nr,-2*z*wn);const m2=Math.min(4,Math.ceil(dt/.02));for(let i=0;i<m2;i++){const d=dt/m2;n2.copy(n1).sub(l.nose).multiplyScalar(wn*wn).addScaledVector(l.nr,-2*z*wn);l.nr.addScaledVector(n2,d);l.nose.addScaledVector(l.nr,d)}l.nose.normalize();
    q.setFromUnitVectors(a.set(0,0,-1).applyQuaternion(l.q),l.nose);l.q.premultiply(q).normalize();if(!w.a)l.rr+=((w.k==='dumb'||w.k==='hd'?2.2:0)-l.rr)*Math.min(1,dt*.5);l.roll+=l.rr*dt;l.lit=w.a&&l.t>=l.ig&&l.t<l.ig+w.b||w.k==='cruise'&&l.t>.9;
    if(w.k==='hd'&&!l.op&&l.t>.42){l.op=1;l.m.geometry=weaponGeo(w.id,'open')}
    if(w.a&&!l.rk&&l.t>=l.ig&&!l.igd){l.igd=1;this.g.lit?.(l)}
    // what did it pass or hit in this step
    const D=a.copy(l.p).sub(e).length()||.001,dir=n2.copy(l.p).sub(e).multiplyScalar(1/D).clone();
    for(const t of T0){if(t.hp<=0||AIR[w.k]&&t.kind!=='air')continue;a.copy(t.pos).sub(e);if(t.kind==='air')a.addScaledVector(t.vel,-dt);const s=clamp(a.dot(dir),0,D),m=a.addScaledVector(dir,-s).length(),near=t.kind==='air'?t.r*.5+5.5:t.r*.72;if(m<near){this.burst(l,t.kind==='air'?t.pos.clone():e.clone().addScaledVector(dir,s),t);return true}}
    const y=h(l.p.x,l.p.z);if(l.p.y<=y){const s=clamp((e.y-y)/Math.max(.01,e.y-l.p.y),0,1);a.lerpVectors(e,l.p,s);a.y=h(a.x,a.z);if(w.y<.6&&!l.rk&&l.t<1.2&&!l.lit){this.root.remove(l.m)}this.burst(l,a.clone(),l.tgt&&l.tgt.kind==='ground'&&l.tgt.pos&&l.tgt.r&&l.tgt.pos.distanceTo(a)<l.tgt.r*1.1?l.tgt:null);return true}
    if(l.p.y-y<460&&l.t>.6&&this.g.solid(l.p)){this.burst(l,l.p.clone(),null);return true}
    if(AIR[w.k]&&l.t>l.ig+w.b&&(sp<210||l.t>(w.b>15?95:58)||l.lost&&l.t>l.ig+w.b+2)){this.boom(l.p,{y:.35},{air:1});l.at=l.p.clone();return true}return l.t>900||l.p.y<-50}
  // a cruise missile: falls clear, opens its wings, then hugs the ground until it climbs and dives on the point
  cruise(l,dt,h){const p=l.p,v=l.v;l.t+=dt;if(l.t<1||!l.tp){v.y-=GRAV*dt;v.multiplyScalar(1-.02*dt);p.addScaledVector(v,dt);return}
    a.copy(l.tp).sub(p);const rh=Math.hypot(a.x,a.z),hs=Math.hypot(v.x,v.z);if(rh<1150&&l.dive==null&&l.up)l.dive=1;if(l.dive){const r=a.length();a.multiplyScalar(1/r);n1.copy(v).normalize();const tg=r/Math.max(60,v.length());lat.copy(l.tp).sub(p).addScaledVector(v,-tg).multiplyScalar(3.6/(tg*tg));lat.y+=GRAV;lat.addScaledVector(n1,-lat.dot(n1)).clampLength(0,85);v.addScaledVector(lat,dt);v.y-=GRAV*dt;p.addScaledVector(v,dt);return}
    let alt=0;for(const s of[0,.8,1.8,3,4.5,6.5])alt=Math.max(alt,h(p.x+v.x*s,p.z+v.z*s)-s*3);alt+=65;if(rh<3300){alt=Math.max(alt,l.tp.y+520);l.up=1}const s0=l.t<4?1:1,want=clamp((alt-p.y)*.55,-55,62);v.y+=clamp((want-v.y)*1.7,-14,26)*dt*s0;const hd=Math.atan2(v.x,v.z),to=Math.atan2(a.x,a.z);let dh=((to-hd+9.4248)%6.2832)-3.1416;const w=clamp(dh*1.1,-.11,.11),nh=hd+w*dt,sp=hs+(258-hs)*Math.min(1,dt*.22);v.x=Math.sin(nh)*sp;v.z=Math.cos(nh)*sp;p.addScaledVector(v,dt)}
  // smoke, flame and the mesh itself
  look(l,dt,cam,S){const w=l.w,m=l.m,fx=this.fx;m.position.copy(l.p);m.quaternion.copy(l.q);if(l.roll)m.rotateZ(l.roll);const Lh=(l.rk?w.rL:w.L)/2,big=l.rk?.45:clamp(w.d/.16,.8,1.9);if(!l.lit||w.k==='cruise'){l.sp=null;return}
    e.copy(l.p).addScaledVector(l.nose,-Lh);const fk=R0(1.12,.86),fl=(l.rk?1.1:2.3)*big*fk;S.add(e,.15*big,a.copy(e).addScaledVector(l.nose,-fl),.05*big,13,7.2,3.1,0);S.add(e,.075*big,a.copy(e).addScaledVector(l.nose,-fl*.42),.05*big,26,22,16,0);const gl=clamp(cam.distanceTo(e)*.0045,.42,3.2)*big*fk*(l.rk?.6:1);S.add(e,gl,e,gl,1.9,1.0,.40);
    if(l.st==='rail'){fx.add(e,c.copy(l.v).addScaledVector(l.nose,-46).add(b.randomDirection().multiplyScalar(5)),{life:.6,s0:.4,s1:2.6,c:[.86,.86,.87],a:.45,drag:3});l.sp=null;return}
    if(!l.sp){l.sp=e.clone();return}const D=e.distanceTo(l.sp),dc=Math.min(9e3,cam.distanceTo(e)),gap=(this.low?4.5:2.1)*Math.max(.6,big*.8)+dc*.0045,smoky=w.b>15&&w.a<50?.20:w.k==='agm'?.42:.52;let n=Math.floor((D+l.em)/gap);if(n>26)n=26;if(n>0){for(let i=0;i<n;i++){b.lerpVectors(l.sp,e,(i+Math.random()*.5)/n);fx.add(b,c.randomDirection().multiplyScalar(1.1),{life:(l.rk?R0(2.4,1.3):R0(7,4.2)),s0:(l.rk?.35:.75)*big,s1:(l.rk?2.6:R0(6.4,4.2))*Math.sqrt(big),c:[.88,.885,.90],a:smoky,drag:1.2,g:-.02})}l.em=0;l.sp.copy(e)}else{l.em+=D;l.sp.copy(e)}}
  // seconds until each weapon in the air arrives
  eta(l){if(l.at)return 0;const t=l.tp;if(t){a.copy(t).sub(l.p);const r=a.length(),v=Math.max(80,(a.dot(l.v)-(l.tv?a.dot(l.tv):0))/r);return r/(w9(l)?Math.max(v,240):v)}const y=this.h?this.h(l.p.x,l.p.z):0,k=l.p.y-y;return(l.v.y+Math.sqrt(l.v.y*l.v.y+19.62*Math.max(0,k)))/9.81}
}
const w9=l=>l.w.a&&l.t<l.ig+l.w.b||l.w.k==='cruise';
