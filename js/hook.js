// Tailhooks. The shank swings on a real hinge, a snubber slows the drop, the shoe rides on the deck, skips on seams and throws sparks,
// and the wire lifts it when it bites. Navy jets carry a hook for the ship. Several land based fighters carry a lighter emergency hook
// for the cables that lie across military runways, so those cables exist here too.
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},D=Math.PI/180,UP=V(0,1,0);
// an: hinge in the scanned model. p, L: hinge and length of a hook that is built here, in model metres. max: lowest angle
export const HOOK={f18:{navy:1,an:26,max:72},f14:{navy:1,an:2,max:68},rafale:{navy:1,p:[0,-.47,12.35],L:2.12,max:70},
 f15:{an:19,max:78,stretch:1.3},f16:{an:3,max:62},f22:{an:29,max:66},typhoon:{p:[0,-.62,12.7],L:1.95,max:62,thin:1},f117:{p:[0,.10,8.3],L:2.35,max:66,thin:1,inner:1}};
export const HOOKED=()=>Object.keys(HOOK);
let M=null;const mats=()=>M||(M={w:new T.MeshStandardMaterial({color:'#dcdedb',roughness:.5,metalness:.2}),k:new T.MeshStandardMaterial({color:'#17181a',roughness:.55,metalness:.3}),s:new T.MeshStandardMaterial({color:'#7d8184',roughness:.38,metalness:.85}),c:new T.MeshStandardMaterial({color:'#e4e8eb',roughness:.12,metalness:1}),g:new T.MeshStandardMaterial({color:'#8c9398',roughness:.5,metalness:.4})});
// the built hook: striped tapered shank, cast shoe with an open throat, fork at the hinge, snubber cylinder
export function buildHook(par,p,L,thin,inner){const m=mats(),g=new T.Group(),k=thin?.72:1;g.position.set(...p);par.add(g);const mk=(q,mt,par2=g)=>{const o=new T.Mesh(q,mt);o.castShadow=true;par2.add(o);return o};
  const n=8;for(let i=0;i<n;i++){const z0=.10+(L-.34)*i/n,z1=.10+(L-.34)*(i+1)/n,r=t=>(.058-.018*t/L)*k;mk(new T.CylinderGeometry(r(z1),r(z0),z1-z0,14).rotateX(Math.PI/2).translate(0,0,(z0+z1)/2),thin?m.g:i%2?m.k:m.w)}
  mk(new T.CylinderGeometry(.075*k,.075*k,.24*k,16).rotateZ(Math.PI/2),m.s);for(const x of[-1,1])mk(new T.BoxGeometry(.03,.14*k,.22).translate(x*.10*k,.02,.02),m.s);
  // the shoe, drawn from the side and pushed out: heel, throat for the wire, point
  {const s=new T.Shape();s.moveTo(0,.06);s.lineTo(.20,.07);s.quadraticCurveTo(.30,.07,.31,-.01);s.lineTo(.36,-.10);s.quadraticCurveTo(.30,-.17,.20,-.13);s.lineTo(.13,-.10);s.quadraticCurveTo(.20,-.085,.205,-.05);s.quadraticCurveTo(.18,-.02,.10,-.035);s.lineTo(0,-.05);s.closePath();const e=new T.ExtrudeGeometry(s,{depth:.13*k,bevelEnabled:true,bevelSize:.010,bevelThickness:.012,bevelSegments:2,curveSegments:10});e.translate(0,0,-.065*k);e.rotateY(-Math.PI/2);e.scale(1,k,k);e.translate(0,0,L-.30*k);mk(e,m.s)}
  const cyl=mk(new T.CylinderGeometry(.034*k,.034*k,1,12).translate(0,.5,0),m.g,par),rod=mk(new T.CylinderGeometry(.017*k,.017*k,1,10).translate(0,.5,0),m.c,par),A=V(p[0],p[1]+.12,p[2]+L*.34),B0=V(0,.05,L*.30),B=V(),C=V(),span=(o,a,b)=>{const l=C.copy(b).sub(a).length()||.01;o.position.copy(a);o.quaternion.setFromUnitVectors(UP,C.multiplyScalar(1/l));o.scale.set(1,l,1)};
  return{g,set(deg){g.visible=!inner||deg>.3;g.rotation.x=deg*D;B.copy(B0).applyAxisAngle(V(1,0,0),deg*D).add(g.position);const on=deg>1.5;cyl.visible=rod.visible=on;if(on){span(rod,A,B);C.copy(B).sub(A);const l=C.length();span(cyl,A,B.copy(A).addScaledVector(C.normalize(),Math.min(l*.6,L*.20)))}}}}
export class Hook{
  constructor(){this.a=0;this.w=0;this.v=V();this.tip=V()}
  // spec: {p hinge, t tip at rest, max} in the aircraft's own axes
  fit(h,o){this.h=h;this.o=o;this.a=this.w=0;this.touch=0;this.t=0;if(h){const y=h.t[1]-h.p[1],z=h.t[2]-h.p[2];this.L=Math.hypot(y,z);this.a0=Math.atan2(-y,z)}}
  at(a,f){const h=this.h,q=this.a0+a;return this.v.set(h.t[0],h.p[1]-this.L*Math.sin(q),h.p[2]+this.L*Math.cos(q)).applyQuaternion(f.quat).add(f.pos)}
  // o: {ground(x,z), paved(x,z), fx, hit(k), scrape(k)}
  step(dt,down,f){const h=this.h;if(!h)return 0;const o=this.o,max=h.max*D,P=f.hy?f.hy.P[1]:1,V0=Math.hypot(f.vel.x,f.vel.z);this.t+=dt;
    const to=down?max:0,lim=down?1.35:.85*sm(.05,.6,P),vt=clamp((to-this.a)*(down?5.5:3.2),-lim,lim);this.w+=(vt-this.w)*Math.min(1,dt*(down?7:6));if(!down&&P<.05&&this.a>.02)this.w*=.9;this.a=clamp(this.a+this.w*dt,0,max);
    if(this.a>=max&&this.w>0)this.w*=-.22;
    const was=this.touch;this.touch=0;if(this.a>.05&&f.agl<14){const p=this.at(this.a,f),g=o.ground(p.x,p.z)+(f.trap&&!f.trap.done?.22:.02);if(p.y<g){let lo=0,hi=this.a;for(let i=0;i<14;i++){const m=(lo+hi)/2;if(this.at(m,f).y<g)hi=m;else lo=m}const v=this.w;this.a=lo;this.touch=1;
        if(!was&&v>.15)o.hit(clamp(Math.abs(v)*.5+Math.max(0,-f.vel.y)*.14,.1,1));this.w=v>.12?-v*.24:Math.min(v,0);
        // seams and paint lines knock the shoe up for a moment
        if(V0>14&&!f.trap&&Math.random()<dt*(3+V0*.06))this.w=-(.25+Math.random()*.75)*Math.min(1,V0/60)}}
    if(down&&this.touch&&V0>7){const p=this.at(this.a,f),hd=o.paved(p.x,p.z),n=Math.min(8,Math.ceil(V0*dt*5));for(let i=0;i<n;i++)hd?o.fx.add(V(p.x,p.y+.03,p.z).addScaledVector(f.vel,-Math.random()*dt),V((Math.random()-.5)*6,.6+Math.random()*3.4,(Math.random()-.5)*6).addScaledVector(f.vel,.35+Math.random()*.45),{life:.18+Math.random()*.5,s0:.10,s1:.025,c:[8,4.2,1.3],add:1,drag:1,g:9.8}):i<2&&o.fx.add(V(p.x,p.y+.1,p.z),V((Math.random()-.5)*4,1.5+Math.random()*2,(Math.random()-.5)*4).addScaledVector(f.vel,.15),{life:1.4,s0:.4,s1:4,c:[.42,.35,.26],a:.35});o.scrape(clamp(V0/70,.15,1)*(hd?1:.4))}
    const q=this.a0+this.a;f.hookL=[h.t[0],h.p[1]-this.L*Math.sin(q),h.p[2]+this.L*Math.cos(q)];this.tc=this.touch?.6:Math.max(0,(this.tc||0)-dt);this.down=down&&(this.tc>0||this.a>max*.82);
    // it shivers a little in the slipstream
    return(this.a+(this.a>.1?Math.sin(this.t*37)*.004*Math.min(1,f.tas/90):0))/D}
}
// ---------- cables across the runways of military fields ----------
export class Cables{
  // o: {scene, sites, h(x,z), snd, toast, shake, grade}
  constructor(o){this.o=o;this.C=[];const g=this.g=new T.Group();g.visible=false;o.scene.add(g);const st=new T.MeshStandardMaterial({color:'#4a4d50',roughness:.6,metalness:.6}),rb=new T.MeshStandardMaterial({color:'#141516',roughness:.9}),ye=new T.MeshStandardMaterial({color:'#e2b714',roughness:.6}),bk=new T.MeshStandardMaterial({color:'#1b1d1f',roughness:.7}),cy=new T.CylinderGeometry(.035,.035,1,8).translate(0,.5,0);
    for(let i=0;i<2;i++){const c={g:new T.Group(),seg:[0,1].map(()=>new T.Mesh(cy,st)),dn:30,h:null,k:0};c.disc=new T.InstancedMesh(new T.CylinderGeometry(.085,.085,.05,14).rotateZ(Math.PI/2),rb,c.dn);c.disc.frustumCulled=false;c.g.add(...c.seg,c.disc);
      for(const s of[-1,1]){const b=new T.Mesh(new T.BoxGeometry(1.5,.55,1.1).translate(0,.27,0),bk),q=new T.Group();b.position.x=s*3;q.add(b);const bd=new T.Mesh(new T.BoxGeometry(1.5,1.5,.10),bk),r=new T.Mesh(new T.CylinderGeometry(.6,.6,.05,24).rotateX(Math.PI/2),ye),r2=r.clone();bd.position.set(s*9,1.15,0);r.position.set(s*9,1.15,.06);r2.position.set(s*9,1.15,-.06);q.add(bd,r,r2);c['e'+s]=q;c.g.add(q)}
      g.add(c.g);this.C.push(c)}}
  put(s){this.site=s;const o=this.o,w=s.w/2;this.C.forEach((c,i)=>{const d=(i?1:-1)*(s.len/2-460),X=s.x+s.fx*d,Z=s.z+s.fz*d,rx=-s.fz,rz=s.fx;c.x=X;c.z=Z;c.y=o.h(X,Z);c.rx=rx;c.rz=rz;c.w=w+1.5;c.a=V(X-rx*c.w,o.h(X-rx*c.w,Z-rz*c.w)+.10,Z-rz*c.w);c.b=V(X+rx*c.w,o.h(X+rx*c.w,Z+rz*c.w)+.10,Z+rz*c.w);c.mid=V(X,c.y+.10,Z);c.h=null;c.k=0;const an=Math.atan2(-rz,rx);for(const q of[-1,1]){const e=c['e'+q],p=q<0?c.a:c.b;e.position.set(p.x,p.y-.10,p.z);e.rotation.y=an}c.an=an;this.draw(c,c.mid)})}
  draw(c,p){const s=[c.a,c.b],t=V();s.forEach((e,i)=>{t.copy(p).sub(e);const l=t.length()||1;c.seg[i].position.copy(e);c.seg[i].quaternion.setFromUnitVectors(UP,t.multiplyScalar(1/l));c.seg[i].scale.set(1,l,1)});const m=new T.Matrix4(),q=new T.Quaternion(),one=V(1,1,1);for(let i=0;i<c.dn;i++){const u=(i+.5)/c.dn*2,e=u<1?c.a:c.b,k=u<1?u:2-u;t.copy(e).lerp(p,k);q.setFromUnitVectors(V(1,0,0),V().copy(p).sub(e).multiplyScalar(u<1?1:-1).normalize());c.disc.setMatrixAt(i,m.compose(t,q,one))}c.disc.instanceMatrix.needsUpdate=true}
  shift(){this.site=null}
  update(f,dt,hook,down){const o=this.o;if(!f){this.g.visible=false;return}if((this.t=(this.t||0)-dt)<0||!this.site&&this.g.visible){this.t=.5;let b=null,bd=49e6;for(const s of o.sites())if(s.kind==='base'){const d=(s.x-f.pos.x)**2+(s.z-f.pos.z)**2;if(d<bd){bd=d;b=s}}this.g.visible=!!b;if(b&&(this.site!==b||Math.abs(b.x-(this.sx??1e9))>.01)){this.put(b);this.sx=b.x}}
    if(!this.g.visible||!this.site)return;const T0=f.trap&&f.trap.land?f.trap:null;
    this.C.forEach((c,i)=>{if(T0&&T0.i===i){c.h=(c.h||V()).copy(hook.at(hook.a,f));c.h.y=Math.max(c.h.y,c.y+.12);c.k=1;this.draw(c,c.h)}else if(c.k>0){c.k=Math.max(0,c.k-dt*.45);this.draw(c,V().copy(c.mid).lerp(c.h,c.k*c.k))}});
    if(T0){if(T0.done>1.2&&f.throttle<.25||!hook.down&&T0.done>.3){f.trap=null;o.toast('Cable released. Raise the hook and taxi clear.')}this.pp=null;return}
    if(!hook.h||!down||f.trap||f.tas<14){this.pp=null;return}const p=hook.at(hook.a,f).clone(),q=this.pp;this.pp=p;if(!q||p.distanceToSquared(q)>900)return;
    this.C.forEach((c,i)=>{if(c.k>.02)return;const side=v=>(v.x-c.x)*this.site.fx+(v.z-c.z)*this.site.fz,d0=side(q),d1=side(p);if(d0*d1>0||d0===d1)return;const k=d0/(d0-d1),x=(q.x+(p.x-q.x)*k-c.x)*c.rx+(q.z+(p.z-q.z)*k-c.z)*c.rz,y=q.y+(p.y-q.y)*k;if(Math.abs(x)>c.w-1||y>c.y+.62)return;
      f.trap={w:-1,land:1,i,s:0,v0:0,done:0,run:290};o.snd.shot('trap');o.shake(.9);o.grade();for(let j=0;j<18;j++)o.fx.add(V(p.x,c.y+.15,p.z),V((Math.random()-.5)*7,1+Math.random()*4,(Math.random()-.5)*7).addScaledVector(f.vel,.3),{life:.3+Math.random()*.4,s0:.14,s1:.03,c:[6,3.4,1.2],add:1,drag:1,g:9})})}
}
