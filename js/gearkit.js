// Working landing gear for the aircraft that have no scanned model: bays with depth, doors that follow the skin, legs with a sliding
// oleo, scissor links, folding brace, retraction jack, brakes, hoses. Every link is solved each frame, so nothing stretches or floats.
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t,UP=V(0,1,0);
// main: p pivot, x z wheel position, r w wheel, fold direction the leg points to when it is up, n wheels, bay [x0,x1,z0,z1]
export const KIT={
 rafale:{nose:{p:[0,-.43,-4.4],r:.27,w:.15,n:2,fold:[0,.12,-1],bay:[-.30,.30,-6.36,-4.16]},main:{p:[1.0,-.36,.42],x:1.45,r:.38,w:.22,n:1,fold:[-.26,.03,-1],bay:[.20,1.07,-1.62,.64]}},
 tejas:{nose:{p:[0,-.41,-3.3],r:.24,w:.13,n:2,fold:[0,.12,-1],bay:[-.27,.27,-4.98,-3.08]},main:{p:[.86,-.30,.82],x:1.05,r:.32,w:.19,n:1,fold:[-.42,.03,-1],bay:[.06,.88,-.92,1.02]}},
 j20:{nose:{p:[0,-.50,-6.1],r:.34,w:.19,n:2,fold:[0,.10,-1],bay:[-.38,.38,-7.78,-5.82]},main:{p:[1.50,-.40,.82],x:1.75,r:.48,w:.27,n:1,fold:[-.12,.02,-1],bay:[.80,1.80,-1.06,1.06]}}};
const G={},geo=(k,f)=>G[k]||(G[k]=f());
const cyl=(r,l,s=16)=>geo('c'+r.toFixed(3)+'_'+l.toFixed(3)+s,()=>new T.CylinderGeometry(r,r,l,s).translate(0,l/2,0)),box=(w,h,d)=>geo('b'+[w,h,d].map(x=>x.toFixed(3)),()=>new T.BoxGeometry(w,h,d));
let M=null;const mats=()=>M||(M={paint:new T.MeshStandardMaterial({color:'#d5d8d6',roughness:.42,metalness:.25}),steel:new T.MeshStandardMaterial({color:'#8d9194',roughness:.35,metalness:.85}),chrome:new T.MeshStandardMaterial({color:'#e9edf0',roughness:.10,metalness:1}),tyre:new T.MeshStandardMaterial({color:'#1a1b1c',roughness:.92}),dark:new T.MeshStandardMaterial({color:'#26292b',roughness:.7,metalness:.2}),hose:new T.MeshStandardMaterial({color:'#101112',roughness:.6}),in:new T.MeshStandardMaterial({color:'#dfe2dd',roughness:.6,side:T.DoubleSide}),mark:new T.MeshStandardMaterial({color:'#dcdcd4',roughness:.7}),red:new T.MeshStandardMaterial({color:'#a01512',roughness:.6}),brass:new T.MeshStandardMaterial({color:'#9a7b3c',roughness:.4,metalness:.8})});
const mk=(g,m,par,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);par.add(o);return o};
// a rod from a to b: the mesh is one unit long along y
const span=(o,a,b,r)=>{const d=SP.copy(b).sub(a),l=d.length()||1e-3;o.position.copy(a);o.quaternion.setFromUnitVectors(UP,d.multiplyScalar(1/l));o.scale.set(r,l,r)},SP=V();
const rod=(m,par)=>{const o=new T.Mesh(geo('rod',()=>new T.CylinderGeometry(1,1,1,14).translate(0,.5,0)),m);par.add(o);return o};
function wheel(r,w){const g=new T.Group(),m=mats();const pr=[[r*.56,-w*.5],[r*.78,-w*.52],[r*.93,-w*.42],[r*.99,-w*.24],[r,0],[r*.99,w*.24],[r*.93,w*.42],[r*.78,w*.52],[r*.56,w*.5]].map(p=>new T.Vector2(...p));
  const rot=x=>{x.rotateZ(-Math.PI/2);return x};mk(geo('t'+r+w,()=>rot(new T.LatheGeometry(pr,40))),m.tyre,g);for(const k of[-.22,0,.22])mk(geo('gr'+r+w+k,()=>new T.TorusGeometry(r*(.996-Math.abs(k)*.04),.006,6,44).rotateY(Math.PI/2).translate(k*w,0,0)),m.hose,g);
  const rm=[[r*.10,-w*.30],[r*.18,-w*.34],[r*.22,-w*.22],[r*.44,-w*.18],[r*.50,-w*.40],[r*.585,-w*.44],[r*.585,w*.44],[r*.50,w*.40],[r*.44,w*.18],[r*.22,w*.22],[r*.18,w*.34],[r*.10,w*.30]].map(p=>new T.Vector2(...p));mk(geo('h'+r+w,()=>rot(new T.LatheGeometry(rm,32))),m.paint,g);
  for(let i=0;i<9;i++){const a=i/9*6.2832;for(const s of[-1,1]){mk(geo('ho'+r,()=>new T.CylinderGeometry(r*.055,r*.055,.012,10).rotateZ(Math.PI/2)),m.dark,g,s*w*.205,Math.cos(a)*r*.34,Math.sin(a)*r*.34);mk(geo('bo',()=>new T.CylinderGeometry(.009,.009,.012,6).rotateZ(Math.PI/2)),m.steel,g,s*w*.36,Math.cos(a+.35)*r*.15,Math.sin(a+.35)*r*.15)}}
  // slip marks across tyre and rim show at once if a tyre has crept on its wheel
  for(const q of[-1,1]){mk(geo('sm'+r+w,()=>new T.BoxGeometry(.004,r*.17,r*.07)),m.mark,g,q*w*.515,r*.75,0);mk(geo('sr'+r+w,()=>new T.BoxGeometry(.004,r*.10,r*.06)),m.red,g,q*w*.425,r*.53,0)}
  return g}
// the bay is one flat patch that shows a box behind it: each pixel follows the view ray to the wall it would hit
const bayMat=(b)=>{const m=new T.MeshStandardMaterial({color:'#ffffff',roughness:.85,side:T.DoubleSide});m.onBeforeCompile=q=>{q.uniforms.bA={value:V(b[0],b[4],b[2])};q.uniforms.bB={value:V(b[1],b[5],b[3])};q.vertexShader='varying vec3 vBp,vBo;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBp=position;vBo=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;');
  q.fragmentShader='varying vec3 vBp,vBo;uniform vec3 bA,bB;\nfloat bh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}\n'+q.fragmentShader.replace('#include <map_fragment>',`vec3 rd=normalize(vBp-vBo);vec3 tt=(mix(bA,bB,step(0.,rd))-vBp)/(rd+sign(rd)*1e-5);if(rd.y<=0.)tt.y=1e3;float tm=min(tt.x,min(tt.y,tt.z));vec3 h=vBp+rd*tm,u=(h-bA)/(bB-bA);
   vec2 c=tm==tt.y?h.xz:tm==tt.x?h.zy:h.xy;vec3 col=vec3(.62,.65,.60);float px=fwidth(c.x)+.003,py=fwidth(c.y)+.003;
   float rib=abs(fract(c.x/.24)-.5)*.24;col*=mix(.58,1.,smoothstep(.010,.010+px,rib));float rb2=abs(fract(c.y/.31+.2)-.5)*.31;col*=mix(.72,1.,smoothstep(.008,.008+py,rb2));
   float p1=abs(c.y-(tm==tt.y?mix(bA.z,bB.z,.18):mix(bA.y,bB.y,.55)));vec3 pipe=vec3(.10,.10,.11);col=mix(pipe,col,smoothstep(.014,.014+py,p1));float p2=abs(c.x-(tm==tt.y?mix(bA.x,bB.x,.76):mix(bA.z,bB.z,.4)));col=mix(vec3(.42,.33,.14),col,smoothstep(.011,.011+px,p2));float p3=abs(c.x-(tm==tt.y?mix(bA.x,bB.x,.69):mix(bA.z,bB.z,.47)));col=mix(vec3(.30,.31,.33),col,smoothstep(.013,.013+px,p3));
   vec2 bx=floor(c/vec2(.42,.36));float k=bh(bx);vec2 bf=abs(fract(c/vec2(.42,.36))-.5);if(k>.72){float in_=step(max(bf.x,bf.y),.24+.1*k);col=mix(col,vec3(.24,.26,.27)*(.7+.6*k),in_);}
   vec3 e=min(u,1.-u)*(bB-bA);float ao=smoothstep(0.,.22,min(min(e.x+step(abs(tm-tt.x),1e-6),e.y+step(abs(tm-tt.y),1e-6)),e.z+step(abs(tm-tt.z),1e-6)))*.5+.5;diffuseColor.rgb=col*ao*(.16+.60*exp(-tm*1.15));`)};m.customProgramCacheKey=()=>'gearbay';return m};
// low(x,z): height of the underside there. skin: paint material, uv(geometry) maps it like the hull around it
export function makeGear(root,id,gy,low,skin,uvs){const K=KIT[id],m=mats(),L=[],out=[];
  const patch=(b,off,nx=10,nz=16)=>{const g=new T.PlaneGeometry(1,1,nx,nz),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=lerp(b[0],b[1],P.getX(i)+.5),z=lerp(b[2],b[3],P.getY(i)+.5);P.setXYZ(i,x,low(x,z)-off,z)}g.computeVertexNormals();return g};
  for(const c of[{k:K.nose,s:0,i:2},{k:K.main,s:-1,i:0},{k:K.main,s:1,i:1}]){const k=c.k,s=c.s,fx=s<0?-1:1,P=V(k.p[0]*fx,k.p[1],k.p[2]),ax=V((k.x??0)*fx,gy+k.r,k.p[2]),down=ax.clone().sub(P),len=down.length();down.normalize();
    // bay and doors
    const b=s?[Math.min(k.bay[0]*fx,k.bay[1]*fx),Math.max(k.bay[0]*fx,k.bay[1]*fx),k.bay[2],k.bay[3]]:k.bay,yb=Math.min(low((b[0]+b[1])/2,b[2]),low((b[0]+b[1])/2,b[3])),bay=mk(patch(b,.006),bayMat([...b,yb-.05,yb+(s?.62:.66)]),root);bay.castShadow=false;bay.userData.nowreck=1;
    const doors=[],leaf=(x0,x1,z0,z1,hx,sg,max)=>{const g=new T.Group(),hy=low(hx,(z0+z1)/2);g.position.set(hx,hy,0);const o=patch([x0,x1,z0,z1],.012,6,14),q=o.clone();uvs(o);o.translate(-hx,-hy,0);q.translate(-hx,-hy+.030,0);const A=mk(o,skin,g),B=mk(q,m.in,g);const inn=[B];for(let i=0;i<4;i++){const z=lerp(z0,z1,(i+.5)/4),w=Math.abs(x1-x0),c=patch([Math.min(x0,x1)+w*.07,Math.max(x0,x1)-w*.07,z-.016,z+.016],-.060,8,1);c.translate(-hx,-hy,0);inn.push(mk(c,m.in,g));const P=c.attributes.position,sd=[];for(const e of[0,1])for(let j=0;j<8;j++){const a=e*9+j,b=a+1,X=k=>[P.getX(k),P.getY(k),P.getZ(k)],A=X(a),C=X(b),lo=p=>[p[0],p[1]-.032,p[2]];sd.push(...A,...C,...lo(C),...A,...lo(C),...lo(A))}const w2=new T.BufferGeometry();w2.setAttribute('position',new T.Float32BufferAttribute(sd,3));w2.computeVertexNormals();inn.push(mk(w2,m.in,g))}root.add(g);doors.push({g,sg,max,inn});return g};
    if(!s){leaf(b[0],-.004,b[2],b[3]-.42,b[0],-1,1.62);leaf(.004,b[1],b[2],b[3]-.42,b[1],1,1.62)}else leaf(b[0],b[1],b[2],b[3]-.52,fx>0?b[0]:b[1],-fx,1.55);
    // the leg. Everything hangs in a frame whose -y runs down the leg
    const g=new T.Group();g.position.copy(P);root.add(g);const q0=new T.Quaternion().setFromUnitVectors(V(0,-1,0),down),f=V(k.fold[0]*fx,k.fold[1],k.fold[2]).normalize();
    // folded: the leg points along f. Main wheels turn flat on the way, the nose wheels stay upright
    const q1=new T.Quaternion();{const y=f.clone().negate(),x=s?V(0,fx,0):V(1,0,0);x.addScaledVector(y,-x.dot(y)).normalize();const z=x.clone().cross(y).normalize();q1.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))}
    const a=.052+k.r*.085,up=len*.60;mk(cyl(a,up),m.paint,g,0,-up,0);mk(cyl(a*1.28,.07),m.paint,g,0,-up,0);mk(cyl(a*1.22,.05),m.steel,g,0,-up*.42,0);{const t=mk(cyl(a*.92,s?.34:.40),m.paint,g);t.rotation.z=Math.PI/2;t.position.x=s?.17:.20}for(const y of[-.12,-.30,-.48])mk(box(a*2.5,.022,a*1.1),m.steel,g,0,up*y*1.6,0);
    const slide=new T.Group();g.add(slide);mk(cyl(a*.70,len*.52),m.chrome,slide,0,-len,0);mk(cyl(a*.98,.12),m.paint,slide,0,-len-.05,0);
    const W=[],sep=k.n===2?k.w*.5+a+.035:0,off=k.n===1?(k.w*.5+a+.03)*fx:0;{const t=mk(cyl(.032+k.r*.05,k.n===2?sep*2:Math.abs(off)),m.steel,slide,0,-len,0);t.rotation.z=k.n===2?Math.PI/2:-fx*Math.PI/2;if(k.n===2)t.position.x=sep}
    for(const x of k.n===2?[-sep,sep]:[off]){const w=wheel(k.r,k.w);w.position.set(x,-len,0);slide.add(w);W.push(w);if(s){const br=mk(geo('br'+k.r,()=>new T.CylinderGeometry(k.r*.50,k.r*.50,k.w*.34,26).rotateZ(Math.PI/2)),m.dark,slide,x-fx*k.w*.46,-len,0);br.castShadow=false}}
    if(!s){mk(geo('lamp',()=>new T.CylinderGeometry(.062,.045,.05,18).rotateX(-Math.PI/2)),m.steel,g,0,-up*.60,-a-.05);mk(geo('lens',()=>new T.CircleGeometry(.052,18).rotateY(Math.PI)),m.chrome,g,0,-up*.60,-a-.078);const t=mk(cyl(.018,.34),m.steel,slide,-.17,-len-.02,-.10);t.rotation.z=-Math.PI/2}
    // hoses along the leg
    for(const x of[-1,1]){const pts=[V(x*a*.7,-.05,a*.9),V(x*a*1.1,-up*.4,a*1.15),V(x*a*1.5,-up*.86,a*1.35),V(x*a*1.7,-len*.80,a*1.5),V(x*a*.8+off*.4,-len*.97,a*.7)];mk(new T.TubeGeometry(new T.CatmullRomCurve3(pts),22,.0085,6),x<0?m.hose:m.brass,g)}
    // scissor links behind the leg, solved from the slide
    const sc=[rod(m.steel,g),rod(m.steel,g),rod(m.steel,g),rod(m.steel,g)],sa=V(0,-up+.03,a*1.0),sL=(len*.40)*.62;
    // drag brace in two halves and the retraction jack, both fixed to the airframe
    const inb=s?-fx:0,An=V(P.x+inb*.30,P.y+.02,P.z+(s?.62:.86)*(f.z<0?1:-1)*.72),B0=V(0,-up*.62,a*.6),bl=(()=>{const w=B0.clone().applyQuaternion(q0).add(P);return An.distanceTo(w)*.515})();const br=[rod(m.paint,root),rod(m.paint,root)],kn=mk(geo('kn',()=>new T.SphereGeometry(.034,14,10)),m.steel,root);
    const Jn=V(P.x+inb*.16,P.y+.10,P.z+(f.z<0?-1:1)*-.34),J0=V(0,-up*.26,a*.5),jk=[rod(m.steel,root),rod(m.chrome,root)];
    // the small door that travels with the leg
    {const h=len*.44,w0=mk(box(s?.022:.42,h,s?.46:.022),skin,g,s?fx*(a+.05):0,-h*.55,s?0:a+.06);uvs(w0.geometry=w0.geometry.clone());mk(box(.02,h*.8,.02),m.steel,g,s?fx*(a+.025):0,-h*.5,s?0:a+.03)}
    const parts=[g,...br,kn,...jk],o={g,nose:!s,side:s,len,r:k.r,parts,doors,bay,W,fold:0};out.push(o);
    const A=V(),B=V(),C=V(),D=V(),q=new T.Quaternion(),qs=new T.Quaternion(),N=V();
    o.set=(x,comp,steer,spin)=>{const d=sm(0,.17,x),u=clamp((x-.10)/.90,0,1);bay.visible=x>.002;for(const e of doors){e.g.rotation.z=e.sg*e.max*d;for(const w of e.inn)w.visible=d>.004}const on=x>.015;for(const p of parts)p.visible=on;if(!on)return;
      q.slerpQuaternions(q1,q0,u);g.quaternion.copy(q);const cp=clamp(comp,-.05,len*.30);slide.position.y=cp*u;if(!s)slide.rotation.y=-steer*u;for(const w of W)w.rotation.x-=spin/k.r;
      // scissors: two links meet behind the leg
      const sb=A.set(0,-len+.05+slide.position.y,a*1.0),mid=B.copy(sa).add(sb).multiplyScalar(.5),hh=sa.distanceTo(sb)/2;mid.z+=Math.sqrt(Math.max(sL*sL-hh*hh,.0004));for(const j of[0,1]){const dx=(j?1:-1)*a*.55;span(sc[j],C.copy(sa).setX(dx),D.copy(mid).setX(dx*.6),.016);span(sc[j+2],C.copy(mid).setX(dx*.6),D.copy(sb).setX(dx),.016)}
      // brace: straight when the leg is down, folds at the knee as it comes up
      B.copy(B0).applyQuaternion(q).add(P);const dl=An.distanceTo(B),h2=Math.sqrt(Math.max(bl*bl-dl*dl/4,0));N.set(0,1,0).addScaledVector(C.copy(B).sub(An).normalize(),-C.y).normalize();D.copy(An).add(B).multiplyScalar(.5).addScaledVector(N,h2);const r1=.020+k.r*.035;span(br[0],An,D,r1);span(br[1],D,B,r1*.86);kn.position.copy(D);
      A.copy(J0).applyQuaternion(q).add(P);const jl=Jn.distanceTo(A);C.copy(A).sub(Jn).normalize();span(jk[0],Jn,D.copy(Jn).addScaledVector(C,Math.min(jl*.62,.42)),.030+k.r*.03);span(jk[1],Jn,A,.016+k.r*.016)}}
  // hull side of the brace and jack stays inside the bay, so hide everything when the doors are shut
  for(const o of out){o.set(1,0,0,0);for(const e of o.doors)e.g.rotation.z=0}return out}
