// Moving parts that the source models left out. The skin is cut along the real hinge lines, the cut edges are closed,
// and each new piece gets its own hinge. Also corrects a few hinges that were wrong on one side.
import * as T from 'three';
import {HOOK} from './hook.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,n=x=>+x||0,lef=s=>clamp(n(s.aoa)*3+n(s.flap)*.6,0,1),sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
// hinge from point a to point b; the axis always runs towards +x, so a positive angle puts a trailing edge down and a leading edge up
const hinge=(a,b)=>{let d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];if(d[0]<0)d=d.map(x=>-x);return[nrm(d),a.map((x,i)=>(x+b[i])/2)]};
const L3=([x,y,z])=>[-x,y,z],both=f=>[f(1),f(-1)],mx=(p,s)=>s>0?p:L3(p),mp=(l,s)=>s>0?l:l.map(([x,z])=>[-x,z]);
const lp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
// elevon mix: nose up lifts the trailing edge, roll right lifts the right one
const elev=(s,sd,ke,ka)=>-n(s.e)*ke-n(s.a)*sd*ka+n(s.droop)*8;
const drag=(s,sd)=>clamp(Math.max(n(s.brake)*.92,(s.legs?Math.min(s.legs[0],s.legs[1]):n(s.gear))*.70,.07)*(1-n(s.droop))+n(s.r)*sd*.42,0,1);
export const RIG={
 f117:{cut:[
  ...both(sd=>({poly:mp([[2.80,8.36],[4.52,10.5],[4.14,10.88],[2.60,9.30]],sd),h:hinge(mx([2.84,.30,8.42],sd),mx([4.52,.31,10.5],sd)),f:s=>elev(s,sd,22,12)+n(s.flap)*7})),
  ...both(sd=>({poly:mp([[4.53,10.51],[5.88,12.14],[5.50,12.45],[4.15,10.89]],sd),h:hinge(mx([4.52,.31,10.5],sd),mx([5.83,.33,12.1],sd)),f:s=>elev(s,sd,20,20)+n(s.flap)*7})),
  // the outer part of each fin turns as one piece
  ...both(sd=>({pl:[[.627*sd,.779,0,-1.34],[0,0,1,-9.6],[-sd,0,0,2.0],[sd,0,0,-.05],[0,1,0,-.75]],h:[nrm([.627*sd,.779,.10]),mx([.66,1.17,12.05],sd)],f:s=>(n(s.r)*18+n(s.brake)*0)*1+n(s.e)*sd*-4}))]},
 b1:{key:{7:'left-spoiler-pos-norm',8:'left-spoiler-pos-norm'},cut:[
  // slotted flaps in three pieces a side and the leading edge slats. They only work with the wings forward
  ...both(sd=>[0,1,2].map(i=>{const A=[2.72,-.72,28.1],B=[9.1,-.80,38.2],g=0,a=lp(A,B,i/3+g),b=lp(A,B,(i+1)/3-g),o=[-1.10,0,.70];return{ch:sd>0?[0,1]:[0,6],poly:mp([[a[0],a[2]],[b[0],b[2]],[b[0]+o[0],b[2]+o[2]],[a[0]+o[0],a[2]+o[2]]],sd),h:hinge(mx(a,sd),mx(b,sd)),f:s=>n(s.flap)*(1-sm(0,.12,n(s.sweep)))*38,sl:[mx([-.26,-.10,.17],sd),s=>n(s.flap)*(1-sm(0,.12,n(s.sweep)))]}})).flat(),
  ...both(sd=>[0,1,2,3].map(i=>{const A=[5.36,-.76,25.6],B=[11.0,-.84,38.65],g=0,a=lp(A,B,i/4+g),b=lp(A,B,(i+1)/4-g),o=[.92,0,-.40];return{ch:sd>0?[0,1]:[0,6],poly:mp([[a[0],a[2]],[b[0],b[2]],[b[0]+o[0],b[2]+o[2]],[a[0]+o[0],a[2]+o[2]]],sd),h:hinge(mx(a,sd),mx(b,sd)),f:s=>-(n(s.flap)*.85+lef(s)*.15)*(1-sm(0,.12,n(s.sweep)))*24,sl:[mx([.10,-.06,-.04],sd),s=>n(s.flap)*(1-sm(0,.12,n(s.sweep)))]}})).flat()],
  door:[{x:[-2.12,2.12],z:[22.62,24.16],n:2,open:82,by:[[0,0],[.12,1],[1,1]],taper:.32}]},
 b2:{fn:{20:s=>60*drag(s,-1),21:s=>-60*drag(s,-1),22:s=>-60*drag(s,1),23:s=>60*drag(s,1)},tb:{14:[[0,0],[.22,-90],[1,-90]],19:[[0,0],[.22,90],[1,90]]},cut:[
  // the two elevons on the inner W of the trailing edge
  ...both(sd=>[0,1].map(i=>{const A=[7.45,-.05,19.75],B=[13.35,-.08,15.74],g=.002,a=lp(A,B,i/2+g),b=lp(A,B,(i+1)/2-g),o=[-1.05,0,-1.54],q=p=>[p[0]+o[0],p[1],p[2]+o[2]],w=[.35,.51];return{ch:[],poly:mp([[a[0]+w[0],a[2]+w[1]],[b[0]+w[0],b[2]+w[1]],[q(b)[0],q(b)[2]],[q(a)[0],q(a)[2]]],sd),h:hinge(mx(q(a),sd),mx(q(b),sd)),f:s=>elev(s,sd,i?20:22,i?16:8)}})).flat()]},
 su37:{half:1},
 mig29:{tb:{12:[[0,0],[.17,155],[1,155]],13:[[0,0],[.15,-80],[1,-80]],15:[[0,0],[.17,-155],[1,-155]],16:[[0,0],[.15,80],[1,80]]}},
 f35:{tb:{12:[[0,0],[.2,-90],[1,-90]],13:[[0,0],[.2,90],[1,90]],41:[[0,100],[.18,100],[1,0]],42:[[0,110],[.18,110],[1,0]]}},
 b52:{tb:{29:[[0,0],[.28,-130],[1,-130]],32:[[0,0],[.28,-130],[1,-130]],35:[[0,0],[.28,-130],[1,-130]],38:[[0,0],[.28,-130],[1,-130]]}},
 f15:{cut:[{ch:[],y:[.70,3],poly:[[-.57,-.30],[.57,-.30],[.57,2.52],[-.57,2.52]],h:hinge([-.5,1.19,-.30],[.5,1.19,-.30]),f:s=>-n(s.brake)*44}]},
 typhoon:{skin:[15,16,18,19],fn:{6:s=>clamp(n(s.e)*22-n(s.aoa)*57.3*.45-(s.wow?n(s.brake)*42:0),-55,24)}},
 f18:{hubs:[[30,-1.375,2.305,.235],[31,-1.375,2.315,.235],[32,-1.475,-3.135,.165]],fn:{0:s=>n(s.flap)*42,1:s=>n(s.flap)*27,2:s=>n(s.flap)*42,3:s=>n(s.flap)*27,6:s=>n(s.flap)*42,7:s=>n(s.flap)*27,8:s=>n(s.flap)*42,9:s=>n(s.flap)*27}},
 f16:{late:[[.17,0,[14,15,16,19,20,21,22,27,28,29,32]]],fn:{6:s=>-lef(s)*25,7:s=>lef(s)*25}},
 f22:{tb:{21:[[.26,-90],[1,0]],22:[[.26,1.1],[.75,.5],[1,0]],23:[[.26,90],[1,0]],24:[[.26,1.1],[.75,.5],[1,0]],25:[[0,138],[.24,0]],26:[[0,-138],[.24,0]],27:[[0,-63],[.24,0]],28:[[0,63],[.24,0]]},fn:{12:s=>-lef(s)*28,14:s=>-lef(s)*28},hg:{12:[[.723,-.043,.689],[4.32,-.80,1.93]],14:[[.723,.043,-.689],[-4.32,-.80,1.93]]}},
 su30:{tb:{18:[[0,0],[.5,-84],[1,-84]],26:[[0,0],[.5,-80],[1,-80]],27:[[0,0],[.5,-80],[1,-80]]},half:1,hs:[[[0,0,.3],[12,13,15,16,17]],[[-.3,0,.4],[19,20,21,23,24,25]],[[.3,0,.4],[28,29,30,31,33,34,35]]],fn:{30:(s,g)=>-g}},
 su57:{half:1,tb:{6:[[0,0],[.5,-90],[1,-90]],7:[[0,0],[.5,-90],[1,-90]]},fn:{2:s=>-lef(s)*26},
  // only the left side came with moving parts: take the matching pieces on the right and mirror the hinges
  twin:[{of:2,f:s=>-lef(s)*26},{of:0,f:s=>-n(s.a)*20+n(s.droop)*14},{of:1,f:s=>n(s.flap)*36},{of:4},{of:7,y:-.30,hull:1}]}};
// ---------- geometry ----------
const AT=['position','normal','uv','aoV','color'],SZ=[3,3,2,1,3],W=12;
const read=g=>{const A=AT.map(k=>g.attributes[k].array),n=g.attributes.position.count;return{A,n,I:g.index.array,v(i){const o=[];for(let k=0;k<5;k++)for(let j=0;j<SZ[k];j++)o.push(A[k][i*SZ[k]+j]);return o}}};
const make=l=>{const n=l.length,g=new T.BufferGeometry();let o=0;for(let k=0;k<5;k++){const a=new Float32Array(n*SZ[k]);for(let i=0;i<n;i++)for(let j=0;j<SZ[k];j++)a[i*SZ[k]+j]=l[i][o+j];o+=SZ[k];g.setAttribute(AT[k],new T.BufferAttribute(a,SZ[k]))}const I=n>65535?new Uint32Array(n):new Uint16Array(n);for(let i=0;i<n;i++)I[i]=i;g.setIndex(new T.BufferAttribute(I,1));return g};
const mix=(a,b,t)=>{const o=new Array(W);for(let i=0;i<W;i++)o[i]=a[i]+(b[i]-a[i])*t;return o};
// the part of the mesh inside every plane becomes a new mesh, and the open edges on both sides are closed with a wall
function carve(g,PL,wall){const R=read(g),P=R.A[0],m=PL.length,keep=[],out=[],inn=[],cuts=PL.map(()=>[]),D=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2]+q[3];
  for(let t=0;t<R.I.length;t+=3){const id=[R.I[t],R.I[t+1],R.I[t+2]];let all=true,none=false;for(const q of PL){let c=0;for(const i of id)if(P[i*3]*q[0]+P[i*3+1]*q[1]+P[i*3+2]*q[2]+q[3]>=0)c++;if(c<3)all=false;if(!c){none=true;break}}
    if(none){keep.push(...id);continue}const V=id.map(i=>R.v(i));if(all){inn.push(...V);continue}
    let poly=V;for(let k=0;k<m&&poly.length;k++){const q=PL[k],a=[],b=[],d=poly.map(p=>D(p,q)),cr=[];for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length;(d[i]>=0?a:b).push(poly[i]);if(d[i]>=0!==d[j]>=0){const x=mix(poly[i],poly[j],d[i]/(d[i]-d[j]));a.push(x);b.push(x);cr.push(x)}}
      for(let i=1;i+1<b.length;i++)out.push(b[0],b[i],b[i+1]);if(cr.length===2)cuts[k].push([cr[0],cr[1],a]);poly=a}
    for(let i=1;i+1<poly.length;i++)inn.push(poly[0],poly[i],poly[i+1])}
  if(!inn.length)return null;
  const A=[],B=[];for(let k=0;k<m;k++){if(!wall[k])continue;const q=PL[k],t=[-q[2],0,q[0]],
    // the wall may not reach past the other cuts
    S=cuts[k].map(([a,b])=>{let u=0,w=1;for(let j=0;j<m;j++){if(j===k)continue;const x=D(a,PL[j]),y=D(b,PL[j]);if(x<0&&y<0)return null;if(x<0)u=Math.max(u,x/(x-y));else if(y<0)w=Math.min(w,x/(x-y))}return u>=w?null:[u?mix(a,b,u):a,w<1?mix(a,b,w):b]}).filter(Boolean).map(([a,b])=>[a,b,a[0]*t[0]+a[2]*t[2],b[0]*t[0]+b[2]*t[2]]);if(!S.length)continue;let lo=1e9,hi=-1e9;for(const s of S){lo=Math.min(lo,s[2],s[3]);hi=Math.max(hi,s[2],s[3])}
    const N=clamp(Math.ceil((hi-lo)/.35),2,24),col=[];for(let i=0;i<=N;i++){const x=lo+(hi-lo)*(i+(i?i<N?0:-.002*N:.002*N))/N;let a=null,b=null;for(const s of S){const mn=Math.min(s[2],s[3]),mx=Math.max(s[2],s[3]);if(x<mn||x>mx||mx-mn<1e-6)continue;const v=mix(s[0],s[1],(x-s[2])/(s[3]-s[2]));if(!a||v[1]>a[1])a=v;if(!b||v[1]<b[1])b=v}col.push(a&&b&&a[1]-b[1]>.002?[a,b]:null)}
    const put=(l,sg)=>{for(let i=0;i<N;i++){const c=col[i],d=col[i+1];if(!c||!d)continue;const f=v=>{const o=v.slice();o[3]=-q[0]*sg;o[4]=0;o[5]=-q[2]*sg;o[8]=.62;return o},a=[f(c[0]),f(c[1]),f(d[1]),f(d[0])];const e1=[a[1][0]-a[0][0],a[1][1]-a[0][1],a[1][2]-a[0][2]],e2=[a[3][0]-a[0][0],a[3][1]-a[0][1],a[3][2]-a[0][2]],nx=e1[1]*e2[2]-e1[2]*e2[1],nz=e1[0]*e2[1]-e1[1]*e2[0];const ok=nx*a[0][3]+nz*a[0][5]>0;l.push(...(ok?[a[0],a[1],a[2],a[0],a[2],a[3]]:[a[0],a[2],a[1],a[0],a[3],a[2]]))}};
    put(A,1);put(B,-1)}
  const base=keep.map(i=>i),ex=out.concat(B),n0=R.n,G=new T.BufferGeometry();let o=0;for(let k=0;k<5;k++){const a=new Float32Array((n0+ex.length)*SZ[k]);a.set(R.A[k]);for(let i=0;i<ex.length;i++)for(let j=0;j<SZ[k];j++)a[(n0+i)*SZ[k]+j]=ex[i][o+j];o+=SZ[k];G.setAttribute(AT[k],new T.BufferAttribute(a,SZ[k]))}
  const I=n0+ex.length>65535?new Uint32Array(base.length+ex.length):new Uint16Array(base.length+ex.length);I.set(base);for(let i=0;i<ex.length;i++)I[base.length+i]=n0+i;G.setIndex(new T.BufferAttribute(I,1));
  return{rest:G,part:make(inn.concat(A))}}
// walls of the bay sit in full darkness: they stay with the airframe when a door is cut out of the skin
const split=g=>{const A=g.attributes.aoV.array,a=[],b=[],R=read(g);for(let i=0;i<g.index.count;i+=3){const t=[0,1,2].map(k=>g.index.array[i+k]);((A[t[0]]+A[t[1]]+A[t[2]])/3<.2?b:a).push(...t.map(j=>R.v(j)))}return[a.length?make(a):null,b.length?make(b):null]};
const hull=pts=>{const p=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=q=>{const r=[];for(const x of q){while(r.length>1&&c(r[r.length-2],r[r.length-1],x)<=0)r.pop();r.push(x)}r.pop();return r};return h(p).concat(h(p.reverse()))};
const planes=poly=>{let cx=0,cz=0;for(const[x,z]of poly){cx+=x/poly.length;cz+=z/poly.length}return poly.map(([x,z],i)=>{const[u,w]=poly[(i+1)%poly.length],l=Math.hypot(u-x,w-z)||1;let a=-(w-z)/l,b=(u-x)/l,d=-(a*x+b*z);if(a*cx+b*cz+d<0){a=-a;b=-b;d=-d}return[a,0,b,d]})};
// thin doors made of two sheets in the same place (paint outside, primer inside) flicker: move the sheets a finger apart
function sheets(js,geo){const by=new Map();js.prims.forEach((p,i)=>{if(p.gl||!js.ch[p.c].length)return;(by.get(p.c)||by.set(p.c,[]).get(p.c)).push(i)});let n=0;
  for(const l of by.values())for(let a=0;a<l.length;a++)for(let b=a+1;b<l.length;b++){const A=geo[l[a]].attributes,B=geo[l[b]].attributes,cell=new Map(),k=(P,i)=>[P.getX(i),P.getY(i),P.getZ(i)].map(x=>Math.round(x*250)).join();for(let i=0;i<A.position.count;i++)cell.set(k(A.position,i),i);let m=0,op=0;for(let i=0;i<B.position.count;i++){const j=cell.get(k(B.position,i));if(j==null)continue;m++;if(A.normal.getX(j)*B.normal.getX(i)+A.normal.getY(j)*B.normal.getY(i)+A.normal.getZ(j)*B.normal.getZ(i)<-.5)op++}
      if(m<4||m<B.position.count*.5&&m<A.position.count*.5||op<m*.4)continue;const s=js.prims[l[b]].t?A:B;for(let i=0;i<s.position.count;i++)s.position.setXYZ(i,s.position.getX(i)+s.normal.getX(i)*.014,s.position.getY(i)+s.normal.getY(i)*.014,s.position.getZ(i)+s.normal.getZ(i)*.014);n++}
  if(n)js.log.push('sheets '+n)}
// the tailhook: its hinge takes the angle straight from the hook physics, and the tip is measured so it can touch the deck
function tail(id,js,geo){const h=HOOK[id];if(!h||h.an==null)return;const a=js.an[h.an],c=a[3];js.an[h.an]=['r',s=>+s.hka||0,[1,0,0],c];let z=-9e9,y=0,x=0;const L=js.prims.map((p,i)=>js.ch[p.c].includes(h.an)?geo[i].attributes.position:null).filter(Boolean);
  if(h.stretch)for(const P of L)for(let i=0;i<P.count;i++){P.setZ(i,c[2]+(P.getZ(i)-c[2])*h.stretch);P.setY(i,c[1]+(P.getY(i)-c[1])*h.stretch)}
  for(const P of L)for(let i=0;i<P.count;i++)z=Math.max(z,P.getZ(i));let n=0;y=9e9;for(const P of L)for(let i=0;i<P.count;i++)if(P.getZ(i)>z-.16){y=Math.min(y,P.getY(i));x+=P.getX(i);n++}js.hook={p:c.slice(),t:[x/(n||1),y,z-.05],max:h.max}}
export function rig(id,js,geo){const R=RIG[id];js.log=[];sheets(js,geo);tail(id,js,geo);if(!R)return;const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
  for(const i in R.fn||{})js.an[i]=[js.an[i][0],R.fn[i].length>1?{wrap:js.an[i][1],f:R.fn[i]}:R.fn[i],js.an[i][2],js.an[i][3]];
  for(const i in R.key||{}){const w=x=>Array.isArray(x)?x.map(w):typeof x==='string'&&/spoiler/.test(x)?'surface-positions/'+R.key[i]:x;js.an[i]=[js.an[i][0],w(js.an[i][1]),js.an[i][2],js.an[i][3]]}
  // timing: doors first, then the legs. tb replaces a table, late makes a leg wait until the doors are clear, hs moves a hinge, up lifts a stowed leg clear of its door
  const keyed=(x,f)=>Array.isArray(x)?(x[0]==='tab'||x[0]==='lin'||x[0]==='clip')?[x[0],typeof x[1]==='string'?f(x[1]):keyed(x[1],f),...x.slice(2)]:x.map(y=>typeof y==='string'?y:keyed(y,f)):x;
  for(const i in R.tb||{}){const a=js.an[i];js.an[i]=[a[0],['tab',a[1][1],R.tb[i]],a[2],a[3]]}
  if(R.half)js.an.forEach((a,i)=>{if(typeof a[1]!=='function'&&/gear.gear.\d.*position/.test(JSON.stringify(a[1])))js.an[i]=[a[0],keyed(a[1],k=>/position/.test(k)?['tab',k,[[0,0],[.26,.5],[1,1]]]:k),a[2],a[3]]});
  for(const[from,to,l]of R.late||[])for(const i of l){const a=js.an[i];js.an[i]=[a[0],keyed(a[1],k=>['tab',k,[[from,to],[1,1]]]),a[2],a[3]]}
  for(const[d,l]of R.hs||[])for(const i of l){const a=js.an[i];js.an[i]=[a[0],a[1],a[2],a[3].map((x,k)=>x+d[k])]}
  for(const[d,l]of R.up||[])for(const i of l){const src=js.an[i][1],k=(function f(x){return typeof x==='string'&&/position/.test(x)?x:Array.isArray(x)?x.map(f).find(Boolean):null})(src),t=js.an.push(['t',['tab',k,[[0,1],[.55,1],[1,0]]],d,[0,0,0]])-1;js.ch.forEach((c,q)=>{if(c[0]===i)js.ch[q]=[t,...c]})}
  for(const i in R.hg||{}){js.an[i][2]=R.hg[i][0];js.an[i][3]=R.hg[i][1]}
  // wheels painted black all over: give the rim its white paint back
  for(const[a,y,z,r]of R.hubs||[])js.prims.forEach((p,i)=>{if(js.ch[p.c][0]!==a||p.gl)return;const P=geo[i].attributes.position,C=geo[i].attributes.color,A=geo[i].attributes.aoV;for(let k=0;k<P.count;k++)if(C.getX(k)<.02&&Math.hypot(P.getY(k)-y,P.getZ(k)-z)<r){C.setXYZ(k,.72,.73,.73);A.setX(k,Math.max(A.getX(k),.6))}});
  if(R.skin)js.prims.forEach((p,i)=>{const c=js.ch[p.c];if(!p.t||!R.skin.some(a=>c[0]===a))return;const g=geo[i],P=g.attributes.position;g.computeBoundingBox();const m=g.boundingBox.getCenter(new T.Vector3());let bd=1e9,u=0,v=0;js.prims.forEach((q,j)=>{if(q.t!==p.t||js.ch[q.c].length||q.gl||q.k)return;const Q=geo[j].attributes,A=Q.aoV;for(let k=0;k<Q.position.count;k++){if(A.getX(k)<.75)continue;const d=(Q.position.getX(k)-m.x)**2+(Q.position.getY(k)-m.y)**2*4+(Q.position.getZ(k)-m.z)**2;if(d<bd){bd=d;u=Q.uv.getX(k);v=Q.uv.getY(k)}}});
    if(bd<1e8)for(let k=0;k<P.count;k++){g.attributes.uv.setXY(k,u,v);g.attributes.aoV.setX(k,Math.max(g.attributes.aoV.getX(k),.86))}js.log.push('skin '+bd.toFixed(2))});
  const add=(p,part,ch,ans)=>{const ix=ans.map(a=>js.an.push(a)-1);js.ch.push([...ch,...ix]);geo.push(part);js.prims.push({...p,c:js.ch.length-1,i:part.index.count})};
  for(const o of R.cut||[]){const PL=o.pl?o.pl.slice():planes(o.poly),wall=PL.map(q=>Math.abs(q[1])<.01&&!o.pl);if(o.y){PL.push([0,1,0,-o.y[0]],[0,-1,0,o.y[1]]);wall.push(false,false)}
    const an=[];if(o.sl)an.push(['t',o.sl[1],o.sl[0],[0,0,0]]);an.push(['r',o.f,o.h[0],o.h[1]]);let made=null,hit=0;const N=geo.length;
    for(let i=0;i<N;i++){const p=js.prims[i],ch=js.ch[p.c];if(p.gl||p.k||!same(ch,o.ch||[]))continue;const g=geo[i];g.boundingBox||g.computeBoundingBox();const b=g.boundingBox;if(o.in){if(o.in.t!=null&&(p.t||'')!==o.in.t)continue;if(o.in.box&&(b.min.z<o.in.box[0]-.05||b.max.z>o.in.box[1]+.05))continue}
      const r=carve(g,PL,wall);if(!r)continue;hit++;geo[i]=r.rest;js.prims[i]={...p,i:r.rest.index.count};if(!made){made=an.map(a=>js.an.push(a)-1);js.ch.push([...ch,...made]);made=js.ch.length-1}geo.push(r.part);js.prims.push({...p,c:made,i:r.part.index.count})}
    js.log.push('cut '+hit)}
  for(const o of R.twin||[]){const si=js.prims.findIndex(p=>same(js.ch[p.c],[o.of])),s=js.prims[si],ch=js.ch[s.c],g=geo[si];g.computeBoundingBox();const b=g.boundingBox,box=[-b.max.x,b.min.y,b.min.z,-b.min.x,b.max.y,b.max.z],a=js.an[ch[ch.length-1]],an=[a[0],o.f||(a[0]==='r'?{wrap:a[1],f:(s,v)=>-v}:a[1]),o.f?hinge(L3(a[3].map((x,i)=>x-a[2][i])),L3(a[3].map((x,i)=>x+a[2][i])))[0]:L3(a[2]),L3(a[3])];let hit=0;const N=geo.length;
    for(let i=0;i<N;i++){const p=js.prims[i];if(p.gl||p.k||js.ch[p.c].length||p.t!==s.t)continue;const q=g.attributes.position,h=[];for(let k=0;k<q.count;k++)h.push([-q.getX(k),q.getZ(k)]);const PL=planes(hull(h)).map(p=>[p[0],p[1],p[2],p[3]+.012]);PL.push([0,-1,0,o.y??box[4]+.05],[0,1,0,.05-box[1]]);const r=carve(geo[i],PL,PL.map(()=>false));if(!r)continue;hit+=r.n||1;geo[i]=r.rest;js.prims[i]={...p,i:r.rest.index.count};let q2=r.part;if(o.hull){const[a,b]=split(q2);q2=a;if(b){geo.push(b);js.prims.push({...p,i:b.index.count})}if(!q2)continue}add(p,q2,[],[an])}
    js.log.push('twin '+o.of+' '+hit)}
  // bay doors: plates that take their shape from the belly around the opening
  for(const d of R.door||[]){let best=0,bi=0;js.prims.forEach((p,i)=>{if(!p.gl&&!p.k&&p.t&&!js.ch[p.c].length&&p.i>best){best=p.i;bi=i}});const st=js.prims.map((p,i)=>!p.gl&&!js.ch[p.c].length?geo[i]:null).filter(Boolean);
    const low=(x,z)=>{let y=1e9,uv=null;for(const g of st){const P=g.attributes.position,b=g.boundingBox||(g.computeBoundingBox(),g.boundingBox);if(b.max.z<z-.5||b.min.z>z+.5)continue;for(let i=0;i<P.count;i++){const dx=P.getX(i)-x,dz=P.getZ(i)-z;if(dx*dx+dz*dz<.12&&P.getY(i)<y)y=P.getY(i)}}return y>1e8?null:y};
    const g0=geo[bi].attributes,uv=[g0.uv.getX(0),g0.uv.getY(0)],sk=js.prims[bi],[x0,x1]=d.x,[z0,z1]=d.z,M=10;for(let k=0;k<d.n;k++){const a=x0+(x1-x0)*k/d.n+.015,b=x0+(x1-x0)*(k+1)/d.n-.015,F=[],B=[];for(let i=0;i<=M;i++){const x=a+(b-a)*i/M;F.push((low(x,z0-.12)??-1.36)-.045);B.push((low(x,z1+.12)??-1.3)-.045)}
      const V=[],pt=(i,j,o)=>{const u=i/M,x=a+(b-a)*u,t=j/4,z=z0+(z1-z0)*t,edge=Math.abs(x)>Math.max(Math.abs(x0),x1)-d.taper&&t<.5?1-(Math.abs(x)-(Math.max(Math.abs(x0),x1)-d.taper))/d.taper*(1-t*2):1;return[x*(edge<1?1-(1-edge)*.12:1),F[i]+(B[i]-F[i])*t+o,z,0,o?1:-1,0,uv[0],uv[1],o?.5:.95,1,1,1]};
      for(const o of[0,.05])for(let i=0;i<M;i++)for(let j=0;j<4;j++){const p=pt(i,j,o),q=pt(i+1,j,o),r=pt(i+1,j+1,o),s=pt(i,j+1,o);V.push(...(o?[p,r,q,p,s,r]:[p,q,r,p,r,s]))}
      const crv=v=>{const t=d.by;for(let i=1;i<t.length;i++)if(v<=t[i][0])return t[i-1][1]+(t[i][1]-t[i-1][1])*(v-t[i-1][0])/(t[i][0]-t[i-1][0]);return 1};
      add(sk,make(V),[],[['r',s=>crv(s.legs?Math.max(s.legs[0],s.legs[1]):n(s.gear))*d.open,[1,0,0],[0,(F[0]+F[M])/2,z0]]])}js.log.push('door '+d.n)}
}
