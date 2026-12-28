// What happens when a jet hits something. The real model is cut into its main parts, each with its own mass. Parts are joined by links that
// only hold so much load: the links tear, the metal crushes, the fuel that was in a torn tank burns, and everything keeps the speed it had.
import * as T from 'three';
const G0=9.81,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},R0=(a=1,b=0)=>b+(a-b)*Math.random();
const a=V(),b=V(),c=V(),d=V(),e=V(),n0=V(),Q=new T.Quaternion(),M=new T.Matrix4(),UP=V(0,1,0);
// m share of the mass, p what it is bolted to, s sudden change of speed the joint survives (m/s inside a twentieth of a second),
// x speed into the ground that shatters it, k how hard it resists being crushed (m/s2), f share of the fuel
const KIND={mid:{m:.29,s:0,x:78,k:420,f:.46},fwd:{m:.17,p:'mid',s:27,x:66,k:380,f:.10},nose:{m:.06,p:'fwd',s:27,x:50,k:330,f:0},rear:{m:.25,p:'mid',s:31,x:92,k:520,f:.14},
  wl:{m:.066,p:'mid',s:44,x:66,k:620,f:.13},wr:{m:.066,p:'mid',s:44,x:66,k:620,f:.13},wlo:{m:.022,p:'wl',s:38,x:56,k:1300,f:.02},wro:{m:.022,p:'wr',s:38,x:56,k:1300,f:.02},
  tl:{m:.012,p:'rear',s:40,x:74,k:1100,f:0},tr:{m:.012,p:'rear',s:40,x:74,k:1100,f:0},fl:{m:.012,p:'rear',s:36,x:80,k:1000,f:0},fr:{m:.012,p:'rear',s:36,x:80,k:1000,f:0},
  gl:{m:.018,p:'mid',s:185,x:130,k:2800,f:0},gr:{m:.018,p:'mid',s:185,x:130,k:2800,f:0},gn:{m:.010,p:'fwd',s:230,x:130,k:2600,f:0},can:{m:.007,p:'fwd',s:15,x:42,k:400,f:0}};
const DIRS=[];for(const x of[-1,0,1])for(const y of[-1,0,1])for(const z of[-1,0,1])if(x||y||z)DIRS.push(V(x,y*.8,z).normalize());

// ---------- cutting the model ----------
export function cut(root,{gear=[],glass=[],skip=[]}={}){
  root.updateMatrixWorld(true);const inv=M.copy(root.matrixWorld).invert().clone(),src=[],B=new T.Box3(),W=new T.Matrix4(),N3=new T.Matrix3(),sk=new Set(skip),gs=new Set(gear),cs=new Set(glass);
  root.traverseVisible(o=>{if(!o.isMesh||o.userData.nowreck||!o.geometry?.index&&!o.geometry?.attributes.position||sk.has(o)||!o.material.isMeshStandardMaterial||o.material.blending===T.AdditiveBlending)return;W.multiplyMatrices(inv,o.matrixWorld);const g=o.geometry,P=g.attributes.position,n=P.count,p=new Float32Array(n*3),N=g.attributes.normal,q=new Float32Array(n*3);N3.getNormalMatrix(W);for(let i=0;i<n;i++){a.fromBufferAttribute(P,i).applyMatrix4(W);p[i*3]=a.x;p[i*3+1]=a.y;p[i*3+2]=a.z;if(!gs.has(o))B.expandByPoint(a);if(N){b.fromBufferAttribute(N,i).applyMatrix3(N3).normalize();q[i*3]=b.x;q[i*3+1]=b.y;q[i*3+2]=b.z}}src.push({o,g,p,q,n,flip:W.determinant()<0})});
  const z0=B.min.z,L=B.max.z-z0,H=Math.max(B.max.x,-B.min.x),fw=clamp(H*.26,.8,2.5),top=B.max.y,fin=top>1.7?top*.42+.1:1e9,big=H>16;
  const kind=(x,y,z,o,h)=>{const j=(h-.5)*.7;if(gs.has(o))return z<z0+L*.36?'gn':x<0?'gl':'gr';if(cs.has(o))return'can';const t=(z+j-z0)/L,s=x<0?'l':'r',ax=Math.abs(x);
    if(y>fin+j*.3&&t>.55)return'f'+(B.max.x>3&&ax>.35?s:'l');if(ax>fw+j*.5){if(!big&&t>.86&&ax<H*.7||big&&t>.88&&L>30)return't'+s;return ax>fw+(H-fw)*.52+j?'w'+s+'o':'w'+s}return t<.17?'nose':t<.40?'fwd':t<.70?'mid':'rear'};
  // triangles go to the part their middle is in; small steps of random make the torn edges ragged
  const parts={},ids=new Map();
  for(const S of src){const ix=S.g.index?S.g.index.array:null,m=ix?ix.length:S.n,at=S.g.attributes,by={};const names=Object.keys(at).filter(k=>k!=='position'&&k!=='normal'&&!at[k].isInterleavedBufferAttribute);
    for(let i=0;i<m;i+=3){const A=ix?ix[i]:i,C=ix?ix[i+1]:i+1,D=ix?ix[i+2]:i+2,p=S.p,x=(p[A*3]+p[C*3]+p[D*3])/3,y=(p[A*3+1]+p[C*3+1]+p[D*3+1])/3,z=(p[A*3+2]+p[C*3+2]+p[D*3+2])/3,h=Math.abs(Math.sin(Math.floor(x*1.6)*12.9+Math.floor(z*1.6)*78.2+Math.floor(y*1.6)*37.7)*43758.5)%1,k=kind(x,y,z,S.o,h);(by[k]||(by[k]=[])).push(A,S.flip?D:C,S.flip?C:D)}
    for(const k in by){const T3=by[k],map=new Map(),I=new Uint32Array(T3.length);let c=0;for(let i=0;i<T3.length;i++){let v=map.get(T3[i]);if(v===undefined){v=c++;map.set(T3[i],v)}I[i]=v}const g=new T.BufferGeometry(),P=new Float32Array(c*3),N=new Float32Array(c*3);for(const[f,t]of map)for(let q=0;q<3;q++){P[t*3+q]=S.p[f*3+q];N[t*3+q]=S.q[f*3+q]}g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));
      for(const nm of names){const s=at[nm],z=s.itemSize,A2=new s.array.constructor(c*z);for(const[f,t]of map)for(let q=0;q<z;q++)A2[t*z+q]=s.array[f*z+q];g.setAttribute(nm,new T.BufferAttribute(A2,z,s.normalized))}g.setIndex(new T.BufferAttribute(I,1));(parts[k]||(parts[k]=[])).push([g,S.o.material])}}
  return{parts,z0,L,H,fw,box:B}}

// ---------- rigid bodies ----------
class Body{
  constructor(){this.parts=[];this.pos=V();this.q=new T.Quaternion();this.v=V();this.w=V();this.com=V();this.I=V(1,1,1);this.m=1;this.still=0;this.rest=false;this.g=new T.Group();this.g.matrixAutoUpdate=false;this.gn=V(0,1,0);this.slip=0;this.touch=0}
  // mass, balance point and inertia from the parts that are still attached
  weigh(){let m=0;this.com.set(0,0,0);for(const p of this.parts){m+=p.m;this.com.addScaledVector(p.com,p.m)}this.com.multiplyScalar(1/m);this.m=m;this.I.set(0,0,0);for(const p of this.parts){const h=p.half,x=p.com.x-this.com.x,y=p.com.y-this.com.y,z=p.com.z-this.com.z,k=.42;this.I.x+=p.m*(y*y+z*z+k*(h.y*h.y+h.z*h.z));this.I.y+=p.m*(x*x+z*z+k*(h.x*h.x+h.z*h.z));this.I.z+=p.m*(x*x+y*y+k*(h.x*h.x+h.y*h.y))}const f=m*.03;this.I.x+=f;this.I.y+=f;this.I.z+=f;this.r=0;for(const p of this.parts)this.r=Math.max(this.r,p.com.distanceTo(this.com)+p.half.length());this.cda=0;for(const p of this.parts)this.cda+=(p.half.x*p.half.y+p.half.x*p.half.z+p.half.y*p.half.z)*.9}
  at(l,o){return o.copy(l).sub(this.com).applyQuaternion(this.q)}                // model point, relative to the balance point, world axes
  iw(t,o){Q.copy(this.q).invert();o.copy(t).applyQuaternion(Q);o.x/=this.I.x;o.y/=this.I.y;o.z/=this.I.z;return o.applyQuaternion(this.q)}
  vel(r,o){return o.copy(this.w).cross(r).add(this.v)}
  hit(r,j){this.v.addScaledVector(j,1/this.m);this.w.add(this.iw(b.copy(r).cross(j),c))}
  show(){this.g.matrix.compose(this.pos,this.q,UP.set(1,1,1)).multiply(M.makeTranslation(-this.com.x,-this.com.y,-this.com.z));UP.set(0,1,0);this.g.matrixWorldNeedsUpdate=true}
}
const SH=360;
// pieces are drawn sharp on top of the finished world picture, so each pixel checks the world's depth to see if ground or a wall hides it
export const veil=(k,U)=>{if(!U)return k;const f=k.onBeforeCompile,ck=k.customProgramCacheKey;k.onBeforeCompile=(q,r)=>{f?.call(k,q,r);q.uniforms.tZw=U.tZ;q.uniforms.zpw=U.zp;q.fragmentShader='uniform highp sampler2D tZw;uniform vec4 zpw;\n'+q.fragmentShader.replace(/void main\(\)\s*\{/,'void main() {\nif(zpw.w>.5){float zq=texture2D(tZw,gl_FragCoord.xy*zpw.xy).r,vq=1./gl_FragCoord.w;if(vq>1./max(1e-6,(1.-zq)*zpw.z+3e-6)+.12+vq*.008)discard;}\n')};k.customProgramCacheKey=()=>(ck?ck.call(k):'')+'veil';return k};
export class Wrecks{
  // o: {scene, fx, world, wet, snd, shake(k,pos), env, marks, light, low}
  constructor(o){Object.assign(this,o);this.root=new T.Group();this.scene.add(this.root);this.cast=new T.Group();this.ground?.add(this.cast);this.cm=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide});this.sets=[];this.fire=[];this.pool=[];this.t=0;this.jet=null;
    // loose scraps of skin and structure
    const g=new T.BufferGeometry(),P=[],q=(...p)=>P.push(...p);q(-.5,.02,-.30, -.08,.10,-.46, .02,0,.02, -.5,.02,-.30, .02,0,.02, -.34,.14,.36, -.08,.10,-.46, .46,-.03,-.34, .02,0,.02, .46,-.03,-.34, .50,.10,.16, .02,0,.02, .02,0,.02, .50,.10,.16, .18,.03,.48, -.34,.14,.36, .02,0,.02, .05,.22,.40);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();
    this.sm=new T.InstancedMesh(g,veil(new T.MeshStandardMaterial({color:'#fff',roughness:.62,metalness:.45,side:T.DoubleSide}),this.fx.U),SH);this.sm.instanceMatrix.setUsage(T.DynamicDrawUsage);this.sm.instanceColor=new T.InstancedBufferAttribute(new Float32Array(SH*3).fill(.3),3);this.sm.frustumCulled=false;this.sm.castShadow=true;this.sm.count=0;this.root.add(this.sm);this.sh=[];this.si=0}
  get active(){return this.sets.length>0||this.fire.length>0||this.sh.length>0}
  shift(dx,dz){for(const s of this.sets)if(s.site){s.site.x-=dx;s.site.z-=dz}for(const s of this.sets)for(const k of s.bodies){k.pos.x-=dx;k.pos.z-=dz;k.shown=false}for(const s of this.sh){s.p.x-=dx;s.p.z-=dz}for(const f of[...this.fire,...this.pool]){f.p.x-=dx;f.p.z-=dz}this.marks?.shift(dx,dz)}
  drop(s){for(const k of s.bodies){this.root.remove(k.g);for(const p of k.parts)this.free(p)}for(const m of s.mats.values())m.dispose()}
  free(p){for(const m of p.mesh)m.geometry.dispose()}
  clear(){for(const s of this.sets)this.drop(s);this.sets.length=this.fire.length=this.pool.length=this.sh.length=0;this.sm.count=0;this.jet=null;this.marks?.clear();if(this.light)this.light.intensity=0;if(this.lamp)this.lamp.intensity=0}

  warm(R,cam,rt,root){for(const m of this.wm||[])m.dispose();const g=new T.Group(),seen=new Map();root.traverse(o=>{if(!o.isMesh||!o.material.isMeshStandardMaterial||seen.has(o.material))return;const m=o.material,k=m.clone();k.onBeforeCompile=m.onBeforeCompile;k.customProgramCacheKey=m.customProgramCacheKey;veil(k,this.fx.U);k.side=T.DoubleSide;seen.set(m,k);const h=new T.Mesh(o.geometry,k);h.castShadow=h.receiveShadow=true;h.frustumCulled=false;g.add(h)});g.add(this.sm.clone());this.wm=[...seen.values()];const g2=new T.Group();if(this.marks)for(const m of this.marks.pre)g2.add(new T.Mesh(this.marks.geo,m));const t=R.getRenderTarget();try{R.setRenderTarget(rt);R.compile(g2,cam,this.ground);R.compile(g,cam,this.scene)}catch(e){console.warn('warm',e.message)}R.setRenderTarget(t)}

  // o: {root, pos, quat, vel, spin (body rates x pitch, y -yaw, z -roll), mass, fuel, gear, glass, skip, wall (normal of whatever was hit), air (shot down in flight), paint}
  start(o){const C=cut(o.root,o),S={bodies:[],mats:new Map(),t:0,C,fuel0:o.fuel,fuel:o.fuel,wall:o.wall||null,L:C.L,burnt:0,quiet:0,paint:new T.Color(o.paint||'#8a9095'),burst:0,main:null,air:!!o.air,wet:false,peak:0};
    const mat=m=>{let k=S.mats.get(m);if(!k){k=m.clone();k.onBeforeCompile=m.onBeforeCompile;k.customProgramCacheKey=m.customProgramCacheKey;veil(k,this.fx.U);k.side=T.DoubleSide;S.mats.set(m,k)}return k};
    let tot=0;for(const k in C.parts)tot+=KIND[k].m;const B=new Body();
    for(const k in C.parts){const K=KIND[k],p={k,K,m:K.m/tot*o.mass,com:V(),half:V(),pts:[],load:V(),fuel:o.fuel*K.f,mesh:[],soft:0,deep:0,dn:V(),hot:0,dead:false,torn:false},box=new T.Box3();let A=0;
      for(const[g,m]of C.parts[k]){const P=g.attributes.position.array,I=g.index.array;for(let i=0;i<I.length;i+=3){a.fromArray(P,I[i]*3);b.fromArray(P,I[i+1]*3);c.fromArray(P,I[i+2]*3);const ar=d.copy(b).sub(a).cross(e.copy(c).sub(a)).length()/2;A+=ar;p.com.addScaledVector(a.add(b).add(c),ar/3)}for(let i=0;i<P.length;i+=3)box.expandByPoint(a.fromArray(P,i));const h=new T.Mesh(g,mat(m));h.castShadow=!m.transparent;h.receiveShadow=true;if(m.transparent)h.renderOrder=3;h.frustumCulled=false;p.mesh.push(h);B.g.add(h)}
      p.area=A;p.com.multiplyScalar(1/(A||1));box.getSize(p.half).multiplyScalar(.5);p.box=box;const ex=DIRS.map(()=>[-1e9,null]);for(const h of p.mesh){const P=h.geometry.attributes.position.array;for(let i=0;i<P.length;i+=3)for(let j=0;j<DIRS.length;j++){const t=P[i]*DIRS[j].x+P[i+1]*DIRS[j].y+P[i+2]*DIRS[j].z;if(t>ex[j][0])ex[j]=[t,[P[i],P[i+1],P[i+2]]]}}const seen=new Set();for(const[,v]of ex)if(v){const s=v.map(x=>x.toFixed(1)).join();if(!seen.has(s)){seen.add(s);p.pts.push(V(...v))}}B.parts.push(p)}
    B.weigh();B.q.copy(o.quat);B.at(V(),a);B.pos.copy(o.pos).sub(a);B.v.copy(o.vel);B.w.copy(o.spin||V()).applyQuaternion(B.q);b.copy(B.w).cross(a);B.v.sub(b);
    // the physics may already be a step below the surface: go back along the path to the moment of contact
    let dp=0;for(const p of B.parts)for(const l of p.pts){B.at(l,a).add(B.pos);dp=Math.max(dp,this.world.h(a.x,a.z,a.y)-a.y)}if(dp>.05&&B.v.y<-1)B.pos.addScaledVector(B.v,-Math.min(dp/-B.v.y,.12));
    this.root.add(B.g);B.show();S.bodies.push(B);S.main=B;if(o.air){for(const p of B.parts)if(p.K.p&&!/g|can/.test(p.k)&&Math.random()<.34)p.torn=true;const v=B.v.clone();this.regroup(S,B);for(const k of S.bodies){k.w.add(V(R0(5,-5),R0(5,-5),R0(7,-7)));k.v.copy(v).add(V(R0(14,-14),R0(12,-6),R0(14,-14)))}this.release(S,o.fuel*.22,B.pos.clone(),v,.6);for(const k of S.bodies)if(Math.random()<.7)for(const p of k.parts)if(p.fuel>0)p.hot=1}
    this.sets.push(S);if(this.sets.length>3)this.drop(this.sets.shift());if(!o.air)this.jet=S;return S}

  // ---------- breaking ----------
  regroup(S,B){const live=B.parts.filter(p=>!p.dead),by=Object.fromEntries(live.map(p=>[p.k,p])),seen=new Set(),out=[];
    const top=p=>{let q=p;while(!q.torn&&q.K.p&&by[q.K.p])q=by[q.K.p];return q};const G=new Map();for(const p of live){const r=top(p);(G.get(r)||G.set(r,[]).get(r)).push(p)}
    if(G.size===1&&live.length===B.parts.length)return;
    const i=S.bodies.indexOf(B);if(!G.size){this.root.remove(B.g);S.bodies.splice(i,1);if(S.main===B)S.main=S.bodies.reduce((x,y)=>!x||y.m>x.m?y:x,null);return}
    const L=[...G.values()].sort((x,y)=>y.reduce((s,p)=>s+p.m,0)-x.reduce((s,p)=>s+p.m,0)),com0=B.com.clone(),pos0=B.pos.clone(),v0=B.v.clone(),w0=B.w.clone(),q0=B.q.clone();
    L.forEach((ps,j)=>{const N=j?new Body():B;N.parts=ps;N.q.copy(q0);N.weigh();a.copy(N.com).sub(com0).applyQuaternion(q0);N.pos.copy(pos0).add(a);N.v.copy(w0).cross(a).add(v0);N.w.copy(w0);N.rest=false;N.still=0;N.gn.copy(B.gn);
      if(j){for(const p of ps)for(const m of p.mesh)N.g.add(m);this.root.add(N.g);S.bodies.push(N);const l=N.m<S.bodies[0].m*.2?1:.35;N.w.add(d.set(R0(2.4,-2.4),R0(2.4,-2.4),R0(3,-3)).multiplyScalar(l*(1+v0.length()*.012)));N.v.addScaledVector(a.normalize(),R0(2.5,.4));N.v.y+=R0(1.6,0)}N.show()});
    if(S.main===B||!S.bodies.includes(S.main))S.main=L.length?S.bodies.reduce((x,y)=>!x||y.m>x.m?y:x,null):null}
  tear(S,B,p){p.torn=true;const at=this.wp(B,p);if(p.fuel>0||/^w|mid|rear/.test(p.k)){const par=B.parts.find(q=>q.k===p.K.p),f=p.fuel*.55+(par?par.fuel*.18:0);p.fuel*=.45;if(par)par.fuel*=.82;this.vel0(B,p,e);this.release(S,f,at,e.clone(),1)}
    this.scraps(S,Math.round(6+p.area*.25),at,this.vel0(B,p,e),.6,p.half.length()*.5);if(!this.quiet){this.snd?.('tear',at,clamp(p.m/900,.25,1));this.shake?.(.35,at)}}
  shatter(S,B,p,vn,n){p.dead=true;for(const m of p.mesh){B.g.remove(m);m.geometry.dispose()}const at=this.wp(B,p),v=this.vel0(B,p,e).clone();S.peak=Math.max(S.peak,vn);
    // metal turns to scrap that leaves along the ground, the way the jet was going
    const t=v.clone().addScaledVector(n,-v.dot(n));this.scraps(S,Math.round(clamp(8+p.area*1.1,10,46)),at,t.multiplyScalar(.72).addScaledVector(n,clamp(vn*.22,4,34)),1+vn*.02,p.half.length()*.45);this.release(S,p.fuel,at,v,1.15);p.fuel=0;
    this.snd?.('tear',at,1);
    if(/mid|fwd|rear|nose/.test(p.k)&&n===B.gn||/mid|fwd|rear|nose/.test(p.k)&&n.y>.7){const flat=this.world.paved(at.x,at.z),sea=this.wet(at.x,at.z)&&this.world.h(at.x,at.z)<.4&&!flat,E=Math.sqrt(B.m/12000)*vn,g=at.clone();g.y=this.world.h(at.x,at.z);
      if(sea){if(!S.foam){S.foam=1;this.marks?.disc('foam',g,clamp(E*.28,8,34))}this.burst(g,v,E,'sea')}else{if(!S.hole){S.hole=1;this.marks?.disc('dirt',a.copy(g).addScaledVector(v,.02),clamp(E*(flat?.10:.17),5,30));if(!flat&&vn>62)this.marks?.crater(g,clamp(E*.036,2.6,8.5))}this.burst(g,v,E,flat?'flat':'soil')}}
    // whatever is still attached rams into the wreckage in front of it and loses speed
    const j=p.m*Math.abs(vn)*1.4;B.v.addScaledVector(n,j/B.m);const k=1-clamp(p.m/B.m*1.1,.04,.42);B.v.multiplyScalar(k);B.w.multiplyScalar(.9);B.w.add(d.set(R0(.8,-.8),R0(.6,-.6),R0(1.2,-1.2)))}
  // what the ground throws back up
  burst(p,v,E,kind){if(this.mute)return;const fx=this.fx,lo=this.low?.5:1,vh=Math.hypot(v.x,v.z)||1,fw=Math.min(vh,160);
    if(kind==='sea'){for(let i=0;i<110*lo;i++){const u=Math.random();fx.add(d.copy(p).add(b.set(R0(4,-4),.4,R0(4,-4))),e.set(R0(1,-1),0,R0(1,-1)).multiplyScalar(4+E*.05).add(b.set(v.x*R0(.32,.02),E*(.10+.36*u*u)+6,v.z*R0(.32,.02))),{life:R0(6,2.8),s0:2.4,s1:R0(16,7)*(1-u*.45),c:[.86,.91,.95],a:.62,drag:.55,g:8})}for(let i=0;i<34*lo;i++){const an=R0(6.283);fx.add(d.copy(p).setY(.6),e.set(Math.cos(an)*R0(34,18),R0(9,3),Math.sin(an)*R0(34,18)),{life:R0(3,1.5),s0:1.5,s1:R0(9,5),c:[.88,.92,.95],a:.5,drag:1.6,g:4})}return}
    const c1=kind==='soil'?[.30,.235,.165]:[.40,.40,.40];for(let i=0;i<40*lo;i++){const an=R0(6.283),u=Math.random(),r=R0(1,.2)*(5+E*.12);fx.add(d.copy(p).setY(p.y+.6),e.set(Math.cos(an)*r+v.x/vh*fw*R0(.42,.05),E*(.05+.20*u)+3,Math.sin(an)*r+v.z/vh*fw*R0(.42,.05)),{life:R0(8,3.4),s0:1.8,s1:R0(17,8),c:c1,a:.58,drag:R0(1.5,.8),g:1.6})}
    for(let i=0;i<80*lo;i++){const an=R0(6.283),r=R0(1,.1)*(6+E*.16);fx.add(d.copy(p).setY(p.y+.4),e.set(Math.cos(an)*r+v.x/vh*fw*R0(.5,.08),R0(1,.2)*(8+E*.22),Math.sin(an)*r+v.z/vh*fw*R0(.5,.08)),kind==='soil'?{life:R0(3.6,1.5),s0:R0(.7,.25),s1:.2,c:[.11,.08,.05],a:1,drag:.25,g:9.8}:{life:R0(1.6,.5),s0:.2,s1:.05,c:[8,4,1.4],add:1,drag:.4,g:9.8})}}
  wp(B,p){return B.at(p.com,V()).add(B.pos)}
  vel0(B,p,o){B.at(p.com,a);return B.vel(a,o)}
  // the skin folds where it was pushed in: everything below the crush plane is pressed flat and the metal around it buckles
  crumple(B,p){if(p.deep<.10)return;Q.copy(B.q).invert();const n=d.copy(p.dn).applyQuaternion(Q).normalize();let lo=1e9;for(const l of p.pts)lo=Math.min(lo,l.dot(n));const cutAt=lo+p.deep,amp=Math.min(.45,p.deep*.5),F=(x,y,z)=>Math.sin(x*3.1+y*1.7+p.m)*Math.cos(z*2.3-y*2.9)+.5*Math.sin(x*7.3+z*5.1);
    for(const m of p.mesh){const A=m.geometry.attributes.position,P=A.array;for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2],t=x*n.x+y*n.y+z*n.z,r=(t-cutAt)/(p.deep*2.2+.25);if(r>1)continue;const w=F(x,y,z),u=t<cutAt?(cutAt-t)*.88+w*.05:0,k=(1-Math.max(r,0))*amp*w*.55;P[i]=x+n.x*(u+k)+w*amp*.10*(1-Math.max(0,r));P[i+1]=y+n.y*(u+k);P[i+2]=z+n.z*(u+k)+w*amp*.08*(1-Math.max(0,r))}A.needsUpdate=true;m.geometry.computeVertexNormals()}
    for(const l of p.pts){const t=l.dot(n);if(t<cutAt)l.addScaledVector(n,(cutAt-t)*.88)}p.soft=Math.max(p.soft,p.deep);p.deep=0}
  scraps(S,n,at,v,k,r,pal){if(this.low)n=Math.ceil(n*.5);const C=this.sm.instanceColor.array;for(let i=0;i<n;i++){const o=this.sh[this.si]||(this.sh[this.si]={p:V(),v:V(),q:new T.Quaternion(),w:V()}),big=Math.random();o.p.set(at.x+R0(r,-r),at.y+R0(r*.4,-r*.1),at.z+R0(r,-r));const g=this.world.h(o.p.x,o.p.z);if(o.p.y<g+.1)o.p.y=g+.1;const sp=v.length(),far=Math.random();o.v.copy(v).multiplyScalar(.10+far*far*1.05).add(d.set(R0(1,-1),R0(1,.05),R0(1,-1)).multiplyScalar((4+sp*.20)*k));o.w.set(R0(16,-16),R0(16,-16),R0(16,-16));o.q.set(R0(1,-1),R0(1,-1),R0(1,-1),R0(1,-1)).normalize();o.s=big>.95?R0(1.5,.9):big>.6?R0(.75,.35):R0(.34,.12);o.y=R0(1.1,.4);o.t=0;o.rest=0;o.hot=!pal&&Math.random()<.22&&S.fuel0>50?R0(5,1.5):0;const j=this.si*3,l=Math.random();if(pal){o.s*=1.5;const u=R0(1,.6),q=l<.4?[.42,.31,.20]:l<.7?[.46,.43,.38]:[.30,.14,.08];for(let z=0;z<3;z++)C[j+z]=q[z]*u}else if(l<.5){const u=R0(1,.55);C[j]=S.paint.r*u;C[j+1]=S.paint.g*u;C[j+2]=S.paint.b*u}else if(l<.8)C[j]=C[j+1]=C[j+2]=R0(.10,.02);else{C[j]=.34;C[j+1]=.36;C[j+2]=.30}this.si=(this.si+1)%SH}this.sm.count=Math.min(SH,Math.max(this.sm.count,this.sh.length));this.sm.instanceColor.needsUpdate=true}

  // ---------- fuel ----------
  // a cloud of burning fuel. Size and time follow the usual fireball rule: both grow with the cube root of the fuel in it
  release(S,m,at,v,k=1){if(m<8)return;S.fuel-=m;const wet=S.wet||this.wet(at.x,at.z)&&at.y<7,mist=clamp(.10+v.length()*.0035,.12,.5)*(wet?.10:1),mf=m*mist*k,D=5.8*Math.cbrt(mf),tc=.9+.62*Math.cbrt(mf);
    this.fire.push({p:at.clone(),v:v.clone(),D,tc,t:0,n:Math.round(clamp(16+D*1.5,18,96)*(this.low?.55:1)),i:0,y:0,wet});S.ball=Math.max(S.ball||0,D);if(!S.site){S.site=at.clone();S.siteM=0}S.site.lerp(at,mf/(S.siteM+mf));S.siteM+=mf;if(!wet){this.pour(at,m*(1-mist),v);const g=this.world.h(at.x,at.z);if(at.y-g<D*.3)this.marks?.disc('burn',a.copy(at).addScaledVector(v,.12),clamp(D*.30,2.5,17),{slow:1.6})}
    // a building keeps burning where it was hit
    if(S.wall&&!S.wf&&!wet){S.wf=1;const w=S.wall,q=w.p.clone().addScaledVector(w.n,.8);q.y=Math.max(at.y-1.5,this.world.h(q.x,q.z)+.3);this.pool.push({p:q,r:clamp(Math.sqrt(m/160),1.6,4.2),t:-.3,T:R0(110,80),e:0,n:w.n});this.marks?.scar(q,w.n,clamp(D*.32,4,13))}
    this.snd?.('fire',at,clamp(D/40,.25,1.3));this.shake?.(clamp(D/26,.2,1.8),at)}
  // fuel that did not burn in the air pours out and burns on the ground
  pour(at,m,v){const n=clamp(Math.round(m/260),1,5);for(let i=0;i<n;i++){const k=i/n,p=at.clone().addScaledVector(v,k*.32);p.x+=R0(3,-3);p.z+=R0(3,-3);p.y=this.world.h(p.x,p.z);if(this.pool.length>16)this.pool.shift();const r=clamp(Math.sqrt(m/n/14),.8,5);this.pool.push({p,r,t:0,T:R0(30,15),e:0});this.marks?.disc('burn',p,r*1.5+1,{slow:5})}}

  // ---------- one physics step ----------
  step(S,h){const W=this.world;
    for(let bi=S.bodies.length;bi--;){const B=S.bodies[bi];if(!B||B.rest)continue;const sp=B.v.length();
      B.v.y-=G0*h;const dr=.5*1.2*B.cda*.55*sp/B.m;B.v.multiplyScalar(1/(1+dr*h));B.w.multiplyScalar(1/(1+(.10+dr*1.4)*h));if(B.m<900&&sp>18&&!B.touch){const k=Math.min(sp,90)*.05*h*8;B.w.x+=R0(k,-k);B.w.y+=R0(k,-k);B.w.z+=R0(k,-k)}
      const wl=B.w.length();if(wl>14)B.w.multiplyScalar(14/wl);
      B.pos.addScaledVector(B.v,h);if(wl>1e-6){Q.setFromAxisAngle(a.copy(B.w).multiplyScalar(1/wl),Math.min(wl,14)*h);B.q.premultiply(Q).normalize()}
      if(W.house&&this.houses(S,B)){this.regroup(S,B);continue}B.touch=0;const g0=W.h(B.pos.x,B.pos.z,B.pos.y);if(sp>4&&W.wallAt&&(S.wall||W.fields?.ship)&&(B.wt=(B.wt||0)+h)>.04){B.wt=0;for(const p of B.parts){if(p.m<B.m*.04)continue;const at=this.wp(B,p);if(W.solid(at)){const w=W.wallAt(at,B.v);if(w)B.wall=w;break}}}const WL=B.wall||S.wall,wall=WL&&S.t<14;if(B.pos.y-B.r>g0+3&&!wall)continue;
      const flat=W.paved(B.pos.x,B.pos.z)&&(g0>0||W.h(B.pos.x,B.pos.z)<1);if(flat)B.gn.set(0,1,0);else B.gn.set(W.h(B.pos.x-2.5,B.pos.z)-W.h(B.pos.x+2.5,B.pos.z),5,W.h(B.pos.x,B.pos.z-2.5)-W.h(B.pos.x,B.pos.z+2.5)).normalize();
      const sea=g0<.4&&!flat&&this.wet(B.pos.x,B.pos.z),v0=B.v.clone(),w0=B.w.clone(),K=[];let slip=0;
      for(const p of B.parts){p.J=p.J||V();p.J.set(0,0,0);p.vn=0;p.sum=0;let deep=0;
        for(const l of p.pts){const r=B.at(l,V()),x=r.x+B.pos.x,y=r.y+B.pos.y,z=r.z+B.pos.z,dep=W.h(x,z,y)-y;let n=B.gn,dd=dep;
          if(wall){const wd=(x-WL.p.x)*-WL.n.x+(z-WL.p.z)*-WL.n.z;if(wd>0&&wd<9&&y<WL.top&&W.solid({x,y,z})){n=WL.n;dd=wd}}
          if(dd<=0)continue;B.vel(r,c);const vn=c.dot(n);if(-vn>p.vn){p.vn=-vn;p.dn.copy(n)}deep=Math.max(deep,dd);if(sea&&n===B.gn)continue;K.push({p,r,n,dd,j:0,jx:0,jz:0})}
        if(sea&&deep>0){                                                       // water: it gives way slowly, holds things up a little and drags hard
          S.wet=true;const u=clamp(deep/(p.half.y*2+.4),0,1),A=p.half.x*p.half.z*4*.55+.4,r=B.at(p.com,V());B.vel(r,c);const s=c.length(),ds=Math.min(.55,.5*1000*A*.16*s*u/p.m*h),jn=Math.max(0,-c.y)*Math.min(.6,.5*1000*A*.7*Math.max(0,-c.y)*u/p.m*h);const J=c.clone().multiplyScalar(-p.m*ds);J.y+=p.m*(jn+G0*(p.k==='wlo'||p.k==='wro'?1.02:.86)*Math.min(1,u*1.3)*h);B.hit(r,J);p.J.add(J);if(s>4){slip=Math.max(slip,s);this.spray(p,x_(r,B),c,s,u)}}
        p.now=deep}
      // contacts push back until the metal gives: each part can only take so much force, then it sinks in and crushes
      if(K.length){B.touch=K.length;for(let it=0;it<4;it++)for(const k of K){const p=k.p,sub=p.m+(p.k==='mid'?B.m*.5:0),cap=p.K.k*sub*h*(p.now>p.half.y*.7+.25?5:1)*(it<3?1:1);B.vel(k.r,c);const vn=c.dot(k.n);a.copy(k.r).cross(k.n);const im=1/B.m+B.iw(a,d).dot(a);let j=(-vn*(1+(sp>25?.10:.22)*(it?0:1))+Math.min(1.4,Math.max(0,k.dd-p.soft*.2-.02)*5))/im;const room=cap-p.sum;j=clamp(k.j+j,0,k.j+Math.max(0,room))-k.j;k.j+=j;p.sum+=Math.max(0,j);e.copy(k.n).multiplyScalar(j);B.hit(k.r,e);p.J.add(e);
          // sliding metal
          B.vel(k.r,c);c.addScaledVector(k.n,-c.dot(k.n));const vt=c.length();if(vt>.02){slip=Math.max(slip,vt);const mu=k.n!==B.gn?.35:flat?.34:.55+Math.min(.35,k.dd*.5);c.multiplyScalar(-1/vt);a.copy(k.r).cross(c);const it2=1/B.m+B.iw(a,d).dot(a),jf=Math.min(vt/it2,mu*Math.max(j,0)+mu*k.j*.25);e.copy(c).multiplyScalar(jf);B.hit(k.r,e);p.J.add(e)}}}
      if(K.length&&slip>18){const n=slip*h*(flat?.022:.060);if(Math.random()<n*1.4){const k=K[Math.random()*K.length|0],p=k.p,f=slip*R0(flat?.16:.46,.05)*(p.m+(p.k==='mid'?B.m*.1:0));B.vel(k.r,c);c.y=0;c.normalize().multiplyScalar(-f).addScaledVector(k.n,f*R0(.55,.15));e.copy(c);p.J.add(e);B.hit(k.r,e)}}
      B.slip=slip;if(!B.touch&&!sea)continue;
      // load on every joint: what the ground did to the part against what the rest of the jet did
      const dv=B.v.clone().sub(v0),dw=B.w.clone().sub(w0),dec=Math.exp(-h/.065);let broke=false;const sub={};for(const p of B.parts)sub[p.k]={m:p.m,J:p.J.clone()};const ord=['nose','can','gn','wlo','wro','gl','gr','tl','tr','fl','fr','fwd','wl','wr','rear'];for(const k of ord){const s=sub[k],q=s&&sub[KIND[k].p],pp=B.parts.find(p=>p.k===k);if(s&&q&&!pp.torn){q.m+=s.m;q.J.add(s.J)}}
      for(const p of B.parts){if(p.now>.1&&p.vn>2)p.deep=Math.max(p.deep,Math.min(p.now,p.half.y*1.1+.3));
        if(p.vn>p.K.x*(sea?1.15:1)){this.shatter(S,B,p,p.vn,p.dn);broke=true;continue}
        if(!S.tank&&p.vn>15&&/^(mid|wl|wr|rear)$/.test(p.k)&&p.fuel>20&&!sea){S.tank=1;const m=p.fuel*clamp((p.vn-8)/40,.12,.8);p.fuel-=m;p.hot=1;this.release(S,m,this.wp(B,p),B.v.clone(),.9)}
        if(!p.K.p||p.torn)continue;const s=sub[p.k];B.at(p.com,a);b.copy(dw).cross(a).add(dv).addScaledVector(s.J,-1/s.m);b.y+=0;p.load.multiplyScalar(dec).add(b);if(p.load.length()>p.K.s){this.tear(S,B,p);broke=true}}
      for(const p of B.parts)if(!p.dead&&p.deep>.1&&p.vn<1.5&&p.now<p.deep+.02&&S.t>.02){this.crumple(B,p)}
      if(broke){this.regroup(S,B);continue}
      // sparks and soil from the points that are dragging
      if(!this.mute)this.drag(S,B,K,flat,sp);
      if(B.v.lengthSq()<.5&&B.w.lengthSq()<.10&&!sea){B.still+=h;B.w.multiplyScalar(.9);B.v.multiplyScalar(.9);if(B.still>.35&&(B.kick|0)<9&&!B.wall){let tp=B.parts[0];for(const p of B.parts)if(p.m>tp.m)tp=p;const thin=Math.min(tp.half.x,tp.half.y,tp.half.z);if(B.pos.y-g0>thin*2+.5+(B.parts.some(p=>/^g/.test(p.k))?2:0)){B.kick=(B.kick|0)+1;B.still=0;B.w.add(a.set(R0(1,-1),0,R0(1,-1)).normalize().multiplyScalar(.45+.12*B.kick));continue}}if(B.still>.35){B.rest=true;for(const p of B.parts)this.crumple(B,p)}}else B.still=0;
      if(sea&&B.pos.y<-B.r-2){B.rest=true;B.g.visible=false}}
    S.t+=h}
  // houses give way: they come down, and take speed out of whatever went through them
  houses(S,B){const sp=B.v.length();if(sp<9||S.nh>14)return false;let hit=null,at=null,part=null;for(const p of B.parts){if(p.m<B.m*.03&&B.parts.length>3)continue;const w=this.wp(B,p);hit=this.world.house(w.x,w.y,w.z);if(hit){at=w;part=p;break}}if(!hit)return false;S.nh=(S.nh||0)+1;this.world.raze(hit);
    const mh=clamp(hit.w*hit.d*hit.h*5,1500,9000),f=B.m/(B.m+mh),dv=sp*(1-f),n=d.copy(B.v).multiplyScalar(-1/sp).clone();const v0=B.v.clone();B.v.multiplyScalar(f);B.w.multiplyScalar(.7);B.w.add(e.set(R0(1,-1),R0(1.4,-1.4),R0(1,-1)).multiplyScalar(dv*.05));
    if(!this.mute){const fx=this.fx,lo=this.low?.5:1,vh=e.copy(v0).multiplyScalar(.3),k=clamp(hit.w*hit.d/110,.7,2.4);for(let i=0;i<44*lo*k;i++){a.set(hit.x+R0(hit.w*.45,-hit.w*.45),hit.g+R0(hit.h,.5),hit.z+R0(hit.d*.45,-hit.d*.45));const q=Math.random();fx.add(a,b.set(R0(9,-9)+vh.x*q,R0(6,.5),R0(9,-9)+vh.z*q),{life:R0(7,3),s0:2.2,s1:R0(13,7),c:q<.5?[.46,.42,.36]:[.36,.32,.27],a:.55,drag:1.5,g:R0(.5,-.2)})}
      this.scraps(S,Math.round(26*k),a.set(hit.x,hit.g+hit.h*.6,hit.z).clone(),v0.clone().multiplyScalar(.45),1.1,Math.min(hit.w,hit.d)*.42,'house')}
    this.snd?.('tear',at,1);this.marks?.disc('dirt',a.set(hit.x,hit.g,hit.z),Math.max(hit.w,hit.d)*.95,{slow:1});
    if(S.fuel0>60&&(S.tank||S.ball||part.hot>0)&&this.pool.length<14)this.pool.push({p:V(hit.x,hit.g+1.2,hit.z),r:clamp(Math.min(hit.w,hit.d)*.35,2,5),t:-.4,T:R0(80,50),e:0});
    if(part.fuel>20&&dv>14){const m=part.fuel*.5;part.fuel-=m;part.hot=1;S.tank=1;this.release(S,m,at,v0,.9)}
    if(dv*.75>part.K.x&&B.parts.length>1){this.shatter(S,B,part,dv*.75,n);return true}if(part.K.p&&!part.torn&&dv*.8>part.K.s){this.tear(S,B,part);return true}return false}
  drag(S,B,K,flat,sp){if(!K.length||B.slip<4)return;const fx=this.fx;B.em=(B.em||0)+B.slip*.0016*Math.min(6,K.length);let i=0;while(B.em>1&&i++<5){B.em--;const k=K[Math.random()*K.length|0];a.copy(k.r).add(B.pos);B.vel(k.r,c);if(k.n!==B.gn)a.y+=0;
      if(flat){for(let q=0;q<2;q++)fx.add(a,d.copy(c).multiplyScalar(R0(.95,.4)).add(e.set(R0(5,-5),R0(6,.5),R0(5,-5))),{life:R0(.9,.25),s0:.16,s1:.04,c:[9,4.6,1.5],add:1,drag:.7,g:9.8});if(Math.random()<.4)fx.add(a,d.copy(c).multiplyScalar(.12),{life:R0(3,1.4),s0:.8,s1:R0(7,3),c:[.42,.42,.42],a:.28,drag:1.2,g:-.3})}
      else{fx.add(a,d.copy(c).multiplyScalar(R0(.35,.1)).add(e.set(R0(3,-3),R0(4+sp*.10,1),R0(3,-3))),{life:R0(4.2,2),s0:1.4,s1:R0(13,6),c:[.34,.27,.19],a:.5,drag:1.1,g:1.2});if(Math.random()<.6)fx.add(a,d.copy(c).multiplyScalar(R0(.7,.3)).add(e.set(R0(5,-5),R0(9,3),R0(5,-5))),{life:R0(1.8,.8),s0:.35,s1:.22,c:[.16,.12,.08],a:1,drag:.4,g:9.8})}}
    this.marks?.gouge(B,K,flat,this.world)}
  spray(p,at,v,s,u){if(this.mute||Math.random()>.5)return;const k=clamp(s/60,.15,1.4);this.fx.add(d.copy(at).setY(.4),e.copy(v).multiplyScalar(R0(.4,.1)).add(b.set(R0(9,-9)*k,R0(34,9)*k,R0(9,-9)*k)),{life:R0(2.6,1.2),s0:1.2,s1:R0(9,4)*(.6+k*.5),c:[.86,.91,.95],a:.42,drag:.9,g:8})}

  // ---------- one frame ----------
  update(dt,cam){this.t+=dt;this.marks?.update(dt);if(!this.active&&!this.pool.length){if(this.light)this.light.intensity=0;if(this.lamp)this.lamp.intensity=0;return}const fx=this.fx,lo=this.low?.6:1;let L=0,lp=null;
    for(let i=this.sets.length;i--;){const S=this.sets[i],n=Math.max(1,Math.ceil(dt*120));if(S.bodies.some(k=>!k.rest))for(let q=0;q<n;q++)this.step(S,dt/n);else{S.t+=dt;S.quiet+=dt}
      for(const B of S.bodies){if(B.rest&&B.shown)continue;B.show();B.shown=B.rest;if(!this.low){B.g.updateMatrixWorld(true);for(const p of B.parts)for(const m of p.mesh){if(!m.px){if(m.material.transparent)continue;const x=m.px=new T.Mesh(m.geometry,this.cm);x.castShadow=true;x.frustumCulled=false;x.matrixAutoUpdate=x.matrixWorldAutoUpdate=false;this.cast.add(x);m.geometry.addEventListener('dispose',()=>this.cast.remove(x))}m.px.visible=B.g.visible;m.px.matrixWorld.copy(m.matrixWorld)}}}
      // pieces that carry fuel burn, in the air and on the ground
      for(const B of S.bodies)for(const p of B.parts){if(p.fuel>4&&!p.hot&&(B.slip>25&&p.now>0&&Math.random()<dt*.5))p.hot=1;if(p.hot>0&&S.wet&&this.wp(B,p).y<.9)p.hot-=dt*2.2;if(p.hot>0){p.hot-=dt*(B.rest?.045:.02);p.age=(p.age||0)+dt;const vv=B.v.length(),w=this.wp(B,p),r=clamp(p.half.length()*.45,.95,2.6)*clamp(.55+p.age*.15,.55,1)*(vv>30?.8:1);
          // enough puffs that the trail stays one flame at any speed; the faster the air, the sooner the flame is torn off
          p.em=(p.em||0)+dt*(9+Math.min(95,vv*1.5/r))*lo;const fst=clamp(vv/70,0,1);while(p.em>1){p.em--;d.copy(w);d.x+=R0(r,-r);d.z+=R0(r,-r);d.addScaledVector(B.v,-Math.random()*dt);if(d.y>-1)fx.fire(d,e.copy(B.v).multiplyScalar(.18).add(b.set(R0(1.2,-1.2),R0(4,1.5),R0(1.2,-1.2))),{life:R0(4.6,2.2)*(1-fst*.35),s0:r*(.9+fst*.35),s1:r*R0(5,2.8)*(1-fst*.2),burn:R0(.34,.18)*(1-fst*.25),bright:1,soot:.035,drag:.9+fst*.8,g:-1.6,a:.62-fst*.16});if(B.v.lengthSq()<400){d.copy(w);d.x+=R0(r,-r)*.8;d.z+=R0(r,-r)*.8;d.y=Math.max(d.y-p.half.y*.3,this.world.h(d.x,d.z)+.05);fx.lick(d,e.copy(B.v).multiplyScalar(.5).add(b.set(0,R0(3,1.2),0)),{life:R0(1,.45),s0:r*.8,s1:r*1.5,bright:R0(1.2,.85),drag:.8,g:-2,a:.8})}}}}
      if(S.t>75&&i<this.sets.length-1){this.drop(S);this.sets.splice(i,1)}}
    // rolling fireballs: burning at the edge of the cloud, soot inside, climbing on their own heat
    for(let i=this.fire.length;i--;){const f=this.fire[i];f.t+=dt;const want=Math.min(f.n,Math.ceil(f.n*Math.min(1,f.t/(.16+f.D*.004))));while(f.i<want){f.i++;const u=Math.cbrt(Math.random())*f.D*.20,s=d.set(R0(1,-1),R0(1,-.25),R0(1,-1)).normalize(),v=f.v.length(),big=Math.random();c.copy(f.p).addScaledVector(s,u*.6).addScaledVector(f.v,Math.min(f.t,.25)*.4);const g=this.world.h(c.x,c.z);if(c.y<g+f.D*.05)c.y=g+f.D*.05;e.copy(f.v).multiplyScalar(R0(.62,.16)).addScaledVector(s,f.D*R0(.95,.25));e.y=Math.abs(e.y)*.8+f.D*.12;
          fx.fire(c,e,{life:f.tc*R0(1.7,.75),s0:f.D*R0(.20,.09),s1:f.D*R0(.62,.30),burn:R0(.62,.28),bright:R0(1.5,.8),soot:R0(.05,.02),drag:R0(2.6,1.5),g:-R0(4.2,1.4),a:.86})}
      const k=f.t/f.tc;if(k<1.1&&(1-k)*f.D>L){L=Math.max(0,1-k)*f.D;lp=f.p}if(f.t>f.tc+.5)this.fire.splice(i,1)}
    // burning puddles and the smoke column that leans with the wind
    for(let i=this.pool.length;i--;){const f=this.pool[i];f.t+=dt;const k=clamp(f.t/.8,0,1)*clamp((f.T-f.t)/6,0,1);if(f.t>f.T){this.pool.splice(i,1);continue}const G=clamp(f.t/3,.35,1);
      // black smoke is dragged up by the heat: thin and quick over the flames, wide and slow higher up
      f.e+=dt*(3.2+f.r*1.1)*(f.d||1)*k*lo;while(f.e>1){f.e--;d.set(f.p.x+R0(f.r,-f.r)*.6,f.p.y+f.r*R0(1.5,.7),f.p.z+R0(f.r,-f.r)*.6);fx.fire(d,e.set(R0(2.6,.8),R0(7,4),R0(1.4,-.4)),{life:R0(11,6)*G+1,s0:f.r*(f.d?1.1:.8),s1:f.r*R0(5.4,3)*(f.d?Math.max(.8,G)*1.25:G),burn:R0(.09,.02),bright:.9,soot:R0(.05,.022),drag:.42,g:-R0(2.6,1.6)*(f.d?.55:1),a:(.5*k+.1)*(f.d?.72:1)})}
      f.l=(f.l||0)+dt*(9+f.r*5)*k*lo;while(f.l>1){f.l--;const w=Math.random()*6.283,q=Math.sqrt(Math.random()),h=1-q*.55;d.set(f.p.x+Math.cos(w)*q*f.r,f.p.y+.1,f.p.z+Math.sin(w)*q*f.r);fx.lick(d,e.set(R0(.5,.1),R0(3.2,1.2)*h,R0(.3,-.1)),{life:R0(1.05,.45),s0:f.r*R0(.85,.5)*h+.4,s1:f.r*R0(1.25,.8)*h+.5,bright:R0(1.25,.85),drag:.8,g:-2.2*h,a:.85*k})}
      if(k*f.r*2.2>L){L=k*f.r*2.2;lp=f.p}}
    if(this.light){this.light.intensity=lp?L*L*(1.2+.26*Math.sin(this.t*23)+.18*Math.sin(this.t*37.7)):0;if(lp)this.light.position.set(lp.x,lp.y+4+L*.3,lp.z);if(this.lamp){this.lamp.intensity=this.light.intensity*.8;this.lamp.position.copy(this.light.position)}}this.glow=lp?{p:lp,k:L}:null;
    // loose scraps: thrown, bounce, tumble, lie down
    if(this.sh.length){let mv=false;this.sh.forEach((o,i)=>{if(o.rest>1)return;mv=true;o.t+=dt;const s=o.v.length();o.v.y-=G0*dt;o.v.multiplyScalar(1/(1+(.02+.012*s/Math.max(.25,o.s))*dt*1.2));o.p.addScaledVector(o.v,dt);const wl=o.w.length();if(wl>.01){Q.setFromAxisAngle(a.copy(o.w).multiplyScalar(1/wl),wl*dt);o.q.premultiply(Q).normalize()}const g=this.world.h(o.p.x,o.p.z),y=g+.05*o.s;
        if(o.p.y<y){const sea=g<.4&&this.wet(o.p.x,o.p.z)&&!this.world.fields?.onDeck?.(o.p.x,o.p.z);if(sea){o.rest=2;o.p.y=Math.random()<.3?.05:-50;if(s>12)fx.add(d.copy(o.p).setY(.3),e.set(0,R0(11,4),0),{life:1.2,s0:.5,s1:3,c:[.9,.94,.97],a:.5,g:9})}else{o.p.y=y;const vy=Math.abs(o.v.y);o.v.y=vy>1.4?vy*R0(.36,.12):0;const k=vy>1.4?.72:Math.exp(-dt*5.5);o.v.x*=k;o.v.z*=k;o.w.multiplyScalar(vy>1.4?.7:Math.exp(-dt*7));if(o.v.lengthSq()<.25){o.rest=2;a.set(0,1,0).applyQuaternion(o.q);if(Math.abs(a.y)<.8){Q.setFromUnitVectors(a,b.set(R0(.3,-.3),a.y<0?-1:1,R0(.3,-.3)).normalize());o.q.premultiply(Q)}}}}
        if(o.hot>0){o.hot-=dt;if(Math.random()<dt*20)fx.add(o.p,d.copy(o.v).multiplyScalar(.1).setY(1.4),{life:.35,s0:o.s*1.6,s1:.3,c:[4.5,1.7,.35],add:1,a:.7});if(Math.random()<dt*9)fx.add(o.p,d.set(0,1.5,0),{life:1.9,s0:.35,s1:2.2,c:[.09,.085,.08],a:.42,g:-.5})}
        M.compose(o.p,o.q,b.set(o.s,o.s*o.y,o.s));this.sm.setMatrixAt(i,M)});if(mv)this.sm.instanceMatrix.needsUpdate=true}}
}
const x_=(r,B)=>V(r.x+B.pos.x,r.y+B.pos.y,r.z+B.pos.z);
