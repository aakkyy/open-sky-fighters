// Turns SHAPES into 3D aircraft with moving surfaces, gear, burner flames and paint.
import {Plume} from './plume.js';
import * as T from 'three';
import {makeGear,KIT} from './gearkit.js';
import {HOOK,buildHook} from './hook.js';
import {SHAPES} from './shapes.js';
import {PAINTS} from './specs.js';
const D=Math.PI/180, lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>x<a?a:x>b?b:x;
const V=(x,y,z)=>new T.Vector3(x,y,z);

// ---------- geometry helpers ----------
function soup(tris){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tris,3));return g}
// non indexed normals with a crease angle: smooth skin, sharp edges
export function crease(g,deg=38){
  if(g.index)g=g.toNonIndexed();
  const p=g.attributes.position.array,n=p.length/9,fn=new Float32Array(n*3),map=new Map(),c=Math.cos(deg*D),out=new Float32Array(p.length);
  const key=i=>Math.round(p[i]*400)+'_'+Math.round(p[i+1]*400)+'_'+Math.round(p[i+2]*400);
  for(let f=0;f<n;f++){const o=f*9,ax=p[o+3]-p[o],ay=p[o+4]-p[o+1],az=p[o+5]-p[o+2],bx=p[o+6]-p[o],by=p[o+7]-p[o+1],bz=p[o+8]-p[o+2];
    fn[f*3]=ay*bz-az*by;fn[f*3+1]=az*bx-ax*bz;fn[f*3+2]=ax*by-ay*bx;
    for(let v=0;v<3;v++){const k=key(o+v*3);let l=map.get(k);if(!l)map.set(k,l=[]);l.push(f)}}
  const len=f=>Math.hypot(fn[f*3],fn[f*3+1],fn[f*3+2])||1e-9;
  for(let f=0;f<n;f++){const lf=len(f);for(let v=0;v<3;v++){const o=f*9+v*3;let x=0,y=0,z=0;
    for(const h of map.get(key(o))){const lh=len(h),d=(fn[f*3]*fn[h*3]+fn[f*3+1]*fn[h*3+1]+fn[f*3+2]*fn[h*3+2])/(lf*lh);if(d>c||h===f){x+=fn[h*3];y+=fn[h*3+1];z+=fn[h*3+2]}}
    const l=Math.hypot(x,y,z)||1;out[o]=x/l;out[o+1]=y/l;out[o+2]=z/l}}
  g.setAttribute('normal',new T.BufferAttribute(out,3));return g;
}
export function merge(list){
  let n=0;for(const g of list)n+=g.attributes.position.count;
  const p=new Float32Array(n*3),q=new Float32Array(n*3),u=new Float32Array(n*2);let o=0;
  for(const g of list){p.set(g.attributes.position.array,o*3);q.set(g.attributes.normal.array,o*3);if(g.attributes.uv)u.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(q,3));g.setAttribute('uv',new T.BufferAttribute(u,2));return g;
}
export const HAS_CHUTE=['mig31','su37','su30','su57','mig29','typhoon','j20','tejas','sr71','b52','f117'];
export const prim=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{g=g.index?g.toNonIndexed():g;g.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz)));return g};
const cat=(a,b,c,d,t)=>{const v=.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);return clamp(v,Math.min(b,c)-Math.abs(b-c)*.12,Math.max(b,c)+Math.abs(b-c)*.12)};

export const tint=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++){a[i*3]=k.r;a[i*3+1]=k.g;a[i*3+2]=k.b}g.setAttribute('color',new T.BufferAttribute(a,3));return g};
export function mergeC(l){const g=merge(l),a=new Float32Array(g.attributes.position.count*3);let o=0;for(const x of l){a.set(x.attributes.color.array,o);o+=x.attributes.color.array.length}g.setAttribute('color',new T.BufferAttribute(a,3));return g}
// baked ambient occlusion: the airframe is rasterised into small depth maps from many directions, each vertex counts the open sky it sees
const aoCache=new Map();
function bakeAO(root,id,skip,on){const list=[];root.updateMatrixWorld(true);root.traverse(o=>{if(o.isMesh&&o.geometry.attributes.normal&&!skip.has(o)&&o.material.isMeshStandardMaterial)list.push(o)});
  if(!on||aoCache.has(id)&&aoCache.get(id).length===list.length){const c=on?aoCache.get(id):null;list.forEach((o,i)=>{const n=o.geometry.attributes.position.count,a=c&&c[i].length===n?c[i]:new Uint8Array(n).fill(255);o.geometry.setAttribute('aoV',new T.BufferAttribute(a,1,true))});return}
  const N=176,D_=34,P=list.map(o=>{const g=o.geometry.clone().applyMatrix4(o.matrixWorld);return[g.attributes.position.array,g.attributes.normal.array]});let R=0;for(const[p]of P)for(let i=0;i<p.length;i+=3)R=Math.max(R,Math.abs(p[i]),Math.abs(p[i+1]),Math.abs(p[i+2]));R*=1.42;
  const V_=P.map(([p])=>new Float32Array(p.length/3)),C_=P.map(([p])=>new Float32Array(p.length/3)),B=new Float32Array(N*N),k=N/(2*R),bias=2.2*R/N+.02;
  for(let q=0;q<D_;q++){const y=1-2*(q+.5)/D_,a=q*2.399963,h=Math.sqrt(1-y*y),dx=Math.cos(a)*h,dy=y,dz=Math.sin(a)*h;let ux=-dz,uz=dx,l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;const vx=dy*uz,vy=dz*ux-dx*uz,vz=-dy*ux;B.fill(-1e9);
    for(const[p]of P)for(let i=0;i<p.length;i+=9){const X=j=>(p[i+j]*ux+p[i+j+2]*uz)*k+N/2,Y=j=>(p[i+j]*vx+p[i+j+1]*vy+p[i+j+2]*vz)*k+N/2,Z=j=>p[i+j]*dx+p[i+j+1]*dy+p[i+j+2]*dz;const x0=X(0),y0=Y(0),x1=X(3),y1=Y(3),x2=X(6),y2=Y(6),A=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(A)<1e-6)continue;const z0=Z(0),z1=Z(3),z2=Z(6),a0=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),a1=Math.min(N-1,Math.floor(Math.max(x0,x1,x2)-.5)),b0=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),b1=Math.min(N-1,Math.floor(Math.max(y0,y1,y2)-.5));
      for(let r=b0;r<=b1;r++)for(let c=a0;c<=a1;c++){const px=c+.5,py=r+.5,w1=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/A,w2=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/A;if(w1<-.001||w2<-.001||w1+w2>1.001)continue;const z=z0+(z1-z0)*w1+(z2-z0)*w2,o=r*N+c;if(z>B[o])B[o]=z}}
    P.forEach(([p,n],m)=>{const VV=V_[m],CC=C_[m];for(let i=0,j=0;i<p.length;i+=3,j++){const c=n[i]*dx+n[i+1]*dy+n[i+2]*dz;if(c<.06)continue;const ox=p[i]+n[i]*.09,oy=p[i+1]+n[i+1]*.09,oz=p[i+2]+n[i+2]*.09,x=((ox*ux+oz*uz)*k+N/2)|0,y2=((ox*vx+oy*vy+oz*vz)*k+N/2)|0;CC[j]+=c;if(x<0||y2<0||x>=N||y2>=N||ox*dx+oy*dy+oz*dz>B[y2*N+x]-bias)VV[j]+=c}})}
  const out=V_.map((v,m)=>{const a=new Uint8Array(v.length);for(let i=0;i<a.length;i++)a[i]=C_[m][i]?Math.round(255*Math.pow(v[i]/C_[m][i],.9)):255;return a});aoCache.set(id,out);list.forEach((o,i)=>o.geometry.setAttribute('aoV',new T.BufferAttribute(out[i],1,true)))}
const aoShader=q=>{q.vertexShader='attribute float aoV;varying float vAoV;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAoV=aoV;');q.fragmentShader='varying float vAoV;\n'+q.fragmentShader.replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vAoV;reflectedLight.indirectSpecular*=mix(vAoV*vAoV,1.,.12);reflectedLight.directDiffuse*=mix(.70,1.,vAoV);reflectedLight.directSpecular*=mix(.45,1.,vAoV);')};
function sections(keys,div){
  const k=keys.map(r=>[r[0],r[1],r[2],r[3],r[4]||0,r[5]||2,r[6]||r[5]||2]),out=[];
  for(let i=0;i<k.length-1;i++){const a=k[Math.max(0,i-1)],b=k[i],c=k[i+1],d=k[Math.min(k.length-1,i+2)];
    for(let j=0;j<div;j++){const t=j/div;out.push(b.map((_,x)=>x===0||x>4?lerp(b[x],c[x],t):cat(a[x],b[x],c[x],d[x],t)))}}
  out.push(k[k.length-1]);return out;
}
const ring=(r,seg,cg,ox)=>{const o=[];for(let i=0;i<seg;i++){const a=i/seg*2*Math.PI,c=Math.cos(a),s=Math.sin(a),e=2/(s>=0?r[5]:r[6]);
  o.push([ox+r[1]*Math.sign(c)*Math.pow(Math.abs(c),e),r[4]+(s>=0?r[2]:r[3])*Math.sign(s)*Math.pow(Math.abs(s),e),r[0]-cg])}return o};
function loft(keys,{cg,x=0,seg=36,div=5,capF=false,capB=true,half=null}){
  const rs=sections(keys,div).map(r=>ring(r,seg,cg,x)),t=[];
  const tri=(a,b,c)=>t.push(...a,...b,...c);
  for(let i=0;i<rs.length-1;i++)for(let j=0;j<seg;j++){const k=(j+1)%seg,a=rs[i][j],b=rs[i][k],c=rs[i+1][k],d=rs[i+1][j];
    if(half&&a[1]<half&&d[1]<half&&b[1]<half&&c[1]<half)continue;tri(a,b,c);tri(a,c,d)}
  const cap=(r,f)=>{const m=[0,0,0];r.forEach(p=>{m[0]+=p[0]/seg;m[1]+=p[1]/seg;m[2]+=p[2]/seg});for(let j=0;j<seg;j++){const k=(j+1)%seg;f?tri(r[k],r[j],m):tri(r[j],r[k],m)}};
  if(capF)cap(rs[0],1);if(capB)cap(rs[rs.length-1],0);
  return soup(t);
}
// lifting surface. returns fixed skin + list of moving pieces. side = 1 right, -1 left, 0 = centre fin
const PROF=[[0,0],[.025,.3],[.1,.62],[.28,.95],[.5,1],[.74,.62],[1,.03]];
function surface(pts,cg,side,cuts=[],lead=null){
  const sx=side||1,xs=[...new Set([...pts.map(p=>p[0]),...cuts.flatMap(c=>[c[0],c[1]]),...(lead?[lead[0],lead[1]]:[])])].sort((a,b)=>a-b);
  const fin=pts.fin;const at=x=>{let i=0;while(i<pts.length-2&&x>pts[i+1][0])i++;const a=pts[i],b=pts[i+1],t=clamp((x-a[0])/((b[0]-a[0])||1e-6),0,1);return a.map((v,k)=>lerp(v,b[k],t))};
  const prof=(x,f0,f1,shut)=>{const p=at(x),i=pts.findIndex((q,k)=>k>0&&q[0]>=x-1e-6),a=pts[Math.max(0,(i<0?pts.length-1:i)-1)],b=pts[i<0?pts.length-1:i];
    let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,c=p[3]-p[2],T0=f=>{for(let i=0;i<PROF.length-1;i++)if(f<=PROF[i+1][0]){const u=(f-PROF[i][0])/(PROF[i+1][0]-PROF[i][0]);return lerp(PROF[i][1],PROF[i+1][1],u)}return .03};
    const fs=[f0,...PROF.map(q=>q[0]).filter(f=>f>f0+.01&&f<f1-.01),f1],up=[],dn=[];
    for(const f of fs){const h=p[4]*.5*T0(f);up.push([(p[0]+nx*h)*sx,p[1]+ny*h,p[2]+c*f-cg]);dn.push([(p[0]-nx*h)*sx,p[1]-ny*h,p[2]+c*f-cg])}
    return up.concat(dn.reverse())};
  const strip=(x0,x1,f0,f1)=>{const a=prof(x0+1e-5,f0,f1),b=prof(x1-1e-5,f0,f1),n=a.length,t=[],tri=(p,q,r)=>sx>0?t.push(...p,...r,...q):t.push(...p,...q,...r);
    for(let i=0;i<n;i++){const j=(i+1)%n;tri(a[i],b[i],b[j]);tri(a[i],b[j],a[j])}
    const h=n/2;for(let i=0;i<h-1;i++){const k=n-1-i;tri(a[i],a[i+1],a[k-1]);tri(a[i],a[k-1],a[k]);tri(b[i],b[k-1],b[i+1]);tri(b[i],b[k],b[k-1])}
    return t};
  const fixed=[],moving=[];
  for(let i=0;i<xs.length-1;i++){const x0=xs[i],x1=xs[i+1],mid=(x0+x1)/2,c=cuts.find(c=>mid>c[0]&&mid<c[1]);const ld=lead&&mid>lead[0]&&mid<lead[1];fixed.push(...strip(x0,x1,ld?lead[2]:0,c?c[2]:1))}
  if(lead){const t=[];for(let i=0;i<xs.length-1;i++){const mid=(xs[i]+xs[i+1])/2;if(mid>lead[0]&&mid<lead[1])t.push(...strip(xs[i],xs[i+1],0,lead[2]+.012))}const a=at(lead[0]),b=at(lead[1]),h0=V(a[0]*sx,a[1]-a[4]*.3,a[2]+(a[3]-a[2])*lead[2]-cg),h1=V(b[0]*sx,b[1]-b[4]*.3,b[2]+(b[3]-b[2])*lead[2]-cg),ax=h1.clone().sub(h0).normalize();if(ax.x<0)ax.negate();const g=soup(t);g.translate(-h0.x,-h0.y,-h0.z);moving.push({g,pos:h0,axis:ax,kind:'slat',side:sx})}
  for(const c of cuts){const t=[];for(let i=0;i<xs.length-1;i++){const mid=(xs[i]+xs[i+1])/2;if(mid>c[0]&&mid<c[1])t.push(...strip(xs[i]+.006,xs[i+1]-.006,c[2]-.012,1))}
    const a=at(c[0]),b=at(c[1]),h0=V(a[0]*sx,a[1],a[2]+(a[3]-a[2])*c[2]-cg),h1=V(b[0]*sx,b[1],b[2]+(b[3]-b[2])*c[2]-cg);
    const ax=h1.clone().sub(h0).normalize();if(Math.abs(ax.x)>=Math.abs(ax.y)?ax.x<0:ax.y<0)ax.negate();
    const g=soup(t);g.translate(-h0.x,-h0.y,-h0.z);moving.push({g,pos:h0,axis:ax,kind:c[3],side:sx})}
  return{fixed:soup(fixed),moving};
}
// ---------- paint ----------
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const texCache=new Map();
export function paintTexture(id,paintId,call){
  const key=id+paintId+call;if(texCache.has(key))return texCache.get(key);
  const sh=SHAPES[id],P=PAINTS.find(p=>p.id===paintId)||PAINTS[0],col=P.c||sh.col,N=2048,cv=document.createElement('canvas');cv.width=cv.height=N;
  const hv=document.createElement('canvas');hv.width=hv.height=1024;const hc=hv.getContext('2d',{willReadFrequently:true});hc.fillStyle='rgb(128,128,128)';hc.fillRect(0,0,1024,1024);hc.scale(.5,.5);const rv=document.createElement('canvas');rv.width=rv.height=512;const rc=rv.getContext('2d');rc.fillStyle='rgb(0,128,58)';rc.fillRect(0,0,512,512);rc.scale(.25,.25);
  const c=cv.getContext('2d'),r=rng(id.charCodeAt(0)*977+id.length*31+id.charCodeAt(id.length-1));
  const Lb=Math.max(...sh.body.map(b=>b[0])),Wd=Math.max(...sh.surf.flatMap(s=>s.pts.map(p=>p[0]))),S=Math.max(Lb,Wd*2)*1.06,px=N/S;
  c.fillStyle=col[0];c.fillRect(0,0,N,N);
  const blob=(x,y,R,k,color)=>{c.fillStyle=color;c.beginPath();const n=P.hard?6:14,pt=[];for(let i=0;i<n;i++){const a=i/n*6.283+r()*.35,q=R*(P.hard?.5+r()*.9:.7+r()*.55);pt.push([x+Math.cos(a)*q*k,y+Math.sin(a)*q])}
    if(P.hard){pt.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p))}else for(let i=0;i<=n;i++){const a=pt[i%n],b=pt[(i+1)%n];i?c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2):c.moveTo((a[0]+b[0])/2,(a[1]+b[1])/2)}c.closePath();c.fill()};
  const flatJets=['f117','sr71','b2','b1','b52','f15','a10','tejas','rafale','typhoon','j20'].includes(id)&&!P.c;
  if(P.show){c.fillStyle=col[1];c.fillRect(N/2-1.0*px*Wd*.16,0,px*Wd*.32,N);c.fillStyle=col[2];for(const s of[-1,1]){c.beginPath();c.moveTo(N/2+s*px*Wd*.4,N*.2);c.lineTo(N/2+s*px*Wd*1.1,N*.6);c.lineTo(N/2+s*px*Wd*1.1,N);c.lineTo(N/2+s*px*Wd*.62,N);c.closePath();c.fill()}}
  else if(!flatJets){const n=P.hard?46:30;for(let i=0;i<n;i++){const q=i/n<.62?col[1]:col[2];blob(r()*N,r()*N,(P.hard?1.3:1.25+r()*1.1)*px*S*.05,.7+r()*.9,q)}}
  else{c.globalAlpha=.35;for(let i=0;i<14;i++)blob(r()*N,r()*N,px*S*.08,1,col[1+(i&1)]);c.globalAlpha=1}
  // weathering
  for(let i=0;i<2600;i++){c.fillStyle=r()<.5?'rgba(0,0,0,.025)':'rgba(255,255,255,.022)';const w=r()*70+6,wx=r()*N,wy=r()*N,wh=w*(1+r()*2.4);c.fillRect(wx,wy,w*.35,wh);if(i%3===0){rc.fillStyle=r()<.5?'rgba(0,82,58,.22)':'rgba(0,185,40,.20)';rc.fillRect(wx,wy,w*.6,wh*1.3)}}
  // panel lines, symmetric about the centreline
  c.lineWidth=1.3;const line=(x,y,x2,y2,a=.27)=>{for(const s of[-1,1]){c.strokeStyle=`rgba(12,16,20,${a})`;c.beginPath();c.moveTo(N/2+s*x,y);c.lineTo(N/2+s*x2,y2);c.stroke();c.strokeStyle=`rgba(255,255,255,${a*.22})`;c.beginPath();c.moveTo(N/2+s*x+1.4,y+1.4);c.lineTo(N/2+s*x2+1.4,y2+1.4);c.stroke();hc.strokeStyle='rgba(20,20,20,.9)';hc.lineWidth=2.2;hc.beginPath();hc.moveTo(N/2+s*x,y);hc.lineTo(N/2+s*x2,y2);hc.stroke()}};
  if(id!=='b2'&&id!=='f117'){for(let y=.6;y<S;y+=.75+r()*.8)line(0,y*px,N/2,y*px,.15+r()*.13);for(let x=.35;x<S/2;x+=.7+r()*.75){let y=0;while(y<S){const l=1+r()*3;if(r()<.72)line(x*px,y*px,x*px,(y+l)*px,.2);y+=l}}
    for(let i=0;i<90;i++){const x=r()*N/2,y=r()*N,w=(.18+r()*.4)*px,h=(.18+r()*.5)*px;for(const s of[-1,1]){c.strokeStyle='rgba(12,16,20,.2)';c.strokeRect(N/2+s*x-w/2,y,w,h);const up=(i&1)?150:112;hc.fillStyle=`rgb(${up},${up},${up})`;hc.fillRect(N/2+s*x-w/2,y,w,h);hc.strokeStyle='rgba(20,20,20,.8)';hc.lineWidth=2.4;hc.strokeRect(N/2+s*x-w/2,y,w,h);rc.fillStyle=`rgba(0,${95+r()*70|0},${40+r()*60|0},.45)`;rc.fillRect(N/2+s*x-w/2,y,w,h)}}}
  else for(let i=0;i<26;i++){const x=r()*N/2,y=r()*N;line(x,y,x+N*.09,y+N*.058,.12)}
  c.fillStyle='rgba(10,12,14,.16)';for(let y=0;y<S;y+=.75)for(let x=0;x<S;x+=.16)if(r()<.45){c.fillRect(x*px,y*px,1.6,1.6);hc.fillStyle='rgb(170,170,170)';hc.fillRect(x*px-1,y*px-1,3,3)}
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;{const M=1024,A=hc.getImageData(0,0,M,M).data,o=new ImageData(M,M),h=(x,y)=>A[((y&1023)*M+(x&1023))*4];for(let y=0;y<M;y++)for(let x=0;x<M;x++){const dx=(h(x-1,y)-h(x+1,y))*.02,dy=(h(x,y-1)-h(x,y+1))*.02,l=1/Math.sqrt(dx*dx+dy*dy+1),i=(y*M+x)*4;o.data[i]=(dx*l*.5+.5)*255;o.data[i+1]=(-dy*l*.5+.5)*255;o.data[i+2]=(l*.5+.5)*255;o.data[i+3]=255}hc.setTransform(1,0,0,1,0,0);hc.putImageData(o,0,0)}
  const nt=new T.CanvasTexture(hv),rt=new T.CanvasTexture(rv);nt.anisotropy=rt.anisotropy=8;t.userData={S,n:nt,r:rt};texCache.set(key,t);if(texCache.size>8){const k=texCache.keys().next().value;{const q=texCache.get(k);q.userData.n.dispose();q.userData.r.dispose();q.dispose()}texCache.delete(k)}
  return t;
}
function uvs(g,cg,S,mir=0){const p=g.attributes.position.array,n=g.attributes.normal.array,u=new Float32Array(p.length/3*2);for(let i=0,j=0;i<p.length;i+=3,j+=2){const side=Math.min(1,Math.abs(n[i])),x=p[i]+Math.sign(p[i]||1)*Math.abs(p[i+1])*.75*(side>.05?1:.0);u[j]=.5+x/S;u[j+1]=1-(p[i+2]+cg)/S}g.setAttribute('uv',new T.BufferAttribute(u,2));return g}

// ---------- burner flame ----------
export const glowTex=(()=>{let t;return()=>{if(t)return t;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);for(let i=0;i<=16;i++){const q=i/16;r.addColorStop(q,`rgba(255,255,255,${(Math.exp(-q*q*16)*.85+Math.exp(-q*5.5)*.15)*(1-q)})`)}g.fillStyle=r;g.fillRect(0,0,64,64);t=new T.CanvasTexture(c);return t}})();
export function glow(color,size){const s=new T.Sprite(new T.SpriteMaterial({map:glowTex(),color,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));s.scale.setScalar(size);return s}

// ---------- weapons ----------
export function missileGeo(L=3.1,r=.09){const g=[prim(new T.CylinderGeometry(r,r,L*.86,10),0,0,L*.07,Math.PI/2),prim(new T.ConeGeometry(r,L*.14,10),0,0,-L*.43,-Math.PI/2)];
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;g.push(prim(new T.BoxGeometry(r*5.2,.012,.24),Math.cos(a)*r*1.8,Math.sin(a)*r*1.8,L*.42,0,0,a),prim(new T.BoxGeometry(r*4,.012,.2),Math.cos(a)*r*1.5,Math.sin(a)*r*1.5,-L*.2,0,0,a))}
  const cl=(x,i)=>tint(crease(x,40),i===0?'#d8dbdb':i===1?'#3a3f44':'#b9bec1'),o=g.map(cl);o.push(tint(crease(prim(new T.SphereGeometry(r*.62,14,10),0,0,-L*.475),70),'#15181b'));for(const[q,c]of[[-.18,'#d2a21a'],[.10,'#7a4a22'],[.30,'#2b3034']])o.push(tint(crease(prim(new T.CylinderGeometry(r*1.012,r*1.012,.05,16,1,true),0,0,L*q,Math.PI/2),60),c));o.push(tint(crease(prim(new T.CylinderGeometry(r*.72,r*.6,.05,14),0,0,L*.505,Math.PI/2)),'#1b1c1d'));return mergeC(o)}
export function bombGeo(L=2.6,r=.2){return merge([crease(loft([[0,.02,.02,.02],[L*.18,r*.8,r*.8,r*.8],[L*.4,r,r,r],[L*.7,r*.85,r*.85,r*.85],[L*.9,r*.4,r*.4,r*.4]],{cg:L/2,seg:12,div:3}),40),...[0,1].map(i=>crease(prim(new T.BoxGeometry(r*3.4,.02,.4),0,0,L*.4,0,0,i*Math.PI/2+.78)))])}

// ---------- the aircraft ----------
const sm01=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export function buildJet(id,{paint='std',call='',detail=1,stores=true}={}){
  const sh=SHAPES[id],cg=sh.cg,root=new T.Group(),mv=[],skin=[],dark=[],metal=[];
  const seg=sh.seg||(detail?40:20),div=sh.div||(detail?6:3),cr=sh.flat?8:id==='b2'?30:34;
  const tex=paintTexture(id,paint,call),S=tex.userData.S;
  const st5=['f35','f22','su57','j20','b2','f117'].includes(id),mat=new T.MeshStandardMaterial({map:tex,normalMap:tex.userData.n,normalScale:new T.Vector2(.26,.26),roughnessMap:tex.userData.r,metalnessMap:tex.userData.r,roughness:id==='sr71'||id==='f117'?1.25:st5?.92:1.02,metalness:st5?1.5:.95,envMapIntensity:.8});
  // wings bend with load
  const flexU={value:0},half=Math.max(...sh.surf.flatMap(w=>w.pts.map(q=>q[0])));const bend=q=>{q.uniforms.flex=flexU;q.uniforms.halfW={value:half};q.vertexShader='uniform float flex,halfW;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fk=clamp(abs(position.x)/halfW,0.,1.2);transformed.y+=flex*fk*fk;')};const bendAO=q=>{aoShader(q);bend(q)};mat.onBeforeCompile=bendAO;mat.customProgramCacheKey=()=>'bendAO';
  const mDark=new T.MeshStandardMaterial({color:'#0b0c0d',roughness:.9,metalness:.1}),mMetal=new T.MeshStandardMaterial({color:'#5b5a58',roughness:.38,metalness:.85,side:T.DoubleSide}),
    mGear=new T.MeshStandardMaterial({color:'#d9dcdc',roughness:.45,metalness:.3}),mTyre=new T.MeshStandardMaterial({color:'#17181a',roughness:.9}),
    mInner=new T.MeshStandardMaterial({color:'#1a1715',roughness:.7,metalness:.5,side:T.DoubleSide,emissive:'#ff7a2a',emissiveIntensity:0});
  const matM=mat.clone();matM.onBeforeCompile=aoShader;matM.customProgramCacheKey=()=>'rigidAO';for(const q of[mMetal,mGear,mTyre]){q.onBeforeCompile=aoShader;q.customProgramCacheKey=()=>'rigidAO'}const mCol=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.05});mCol.onBeforeCompile=aoShader;mCol.customProgramCacheKey=()=>'rigidAO';
  const add=(g,a=cr)=>skin.push(crease(g,a));
  // bodies
  add(loft(sh.body,{cg,seg,div}));
  const spikes=[],nods=[];
  for(let p of sh.pods)for(const s of p.x?[1,-1]:[1]){
    if(id==='sr71'&&!p.front){const m=new T.Mesh(uvs(crease(loft(p.body,{cg,x:p.x*s,seg:28,div:4}),cr),cg,S),matM);root.add(m);spikes.push(m);continue}
    if(id==='f15'&&p.front&&p.body.length===4){const hs=7.4,g=new T.Group();g.position.set(0,.55,hs-cg);root.add(g);const fb=[p.body[0],[7.55,...p.body[1].slice(1)]],bq=p.body[0],mm=new T.Mesh(uvs(crease(loft(fb,{cg,x:p.x*s,seg:28,div:2,capB:false}),cr),cg,S),matM),dk=new T.Mesh(crease(loft([[bq[0]+.08,bq[1]*.88,bq[2]*.88,bq[3]*.88,bq[4],7,7],[bq[0]+1.2,bq[1]*.7,bq[2]*.7,bq[3]*.7,bq[4],4,4]],{cg,x:p.x*s,seg:24,div:1,capF:true})),mDark);for(const q of[mm,dk]){q.position.set(0,-.55,-(hs-cg));g.add(q)}nods.push(g);p={...p,front:0,body:[[7.3,p.body[1][1]*.97,p.body[1][2]*.97,p.body[1][3]*.97,...p.body[1].slice(4)],...p.body.slice(2)]}}
    add(loft(p.body,{cg,x:p.x*s,seg:Math.max(20,seg-12),div:Math.max(2,div-2),capF:!p.front}));
    if(p.front){const b=p.body[0],q=[[b[0]+.06,b[1]*.86,b[2]*.86,b[3]*.86,b[4],b[5],b[6]],[b[0]+.9,b[1]*.7,b[2]*.7,b[3]*.7,b[4],3,3]];
      const g=loft([[b[0],...b.slice(1)],[b[0]+.05,b[1]*.88,b[2]*.88,b[3]*.88,b[4],b[5],b[6]]],{cg,x:p.x*s,seg:24,div:1,capB:false});add(g);
      dark.push(crease(loft(q,{cg,x:p.x*s,seg:24,div:1,capF:true})));}}
  if(sh.intake2){const[x,y,s0]=sh.intake2;for(const s of[1,-1])dark.push(crease(prim(new T.BoxGeometry(.9,.06,1.0),x*s,y-.30,s0-cg,.12,0,s*-.62)))}
  let gunM=null;if(sh.gun){const[x,y,z]=sh.gun,l=[];for(let i=0;i<7;i++){const a=i/7*6.283;l.push(crease(prim(new T.CylinderGeometry(.034,.034,1,8),Math.cos(a)*.1,Math.sin(a)*.1,0,Math.PI/2)))}l.push(crease(prim(new T.CylinderGeometry(.15,.15,.08,18),0,0,-.3,Math.PI/2)));gunM=new T.Mesh(merge(l),mMetal);gunM.position.set(x,y,z-cg+.45);root.add(gunM)}
  // surfaces
  const surfPart=(fix,mov,parent)=>{const g=uvs(crease(fix,cr),cg,S);if(parent){const m=new T.Mesh(g,matM);parent.add(m)}else skin.push(g);
    for(const q of mov){const gg=crease(q.g,cr);const pp=gg.attributes.position.array,sv=pp.slice();for(let i=0;i<pp.length;i+=3){pp[i]+=q.pos.x;pp[i+1]+=q.pos.y;pp[i+2]+=q.pos.z}uvs(gg,cg,S);pp.set(sv);
      const mk=kd=>{const m=new T.Mesh(gg,matM);m.position.copy(q.pos);(parent||root).add(m);mv.push({m,axis:q.axis,kind:kd,side:q.side,by:q.pos.y,bx:q.pos.x+(gg.boundingBox||(gg.computeBoundingBox(),gg.boundingBox)).getCenter(new T.Vector3()).x*0})};if(q.kind==='ail'&&(id==='a10'||id==='b2')){mk('splitU');mk('splitD')}else mk(q.kind)}};
  const LE=!['f15','a10','f117','b2','b52','sr71'].includes(id);
  for(const w of sh.surf)for(const side of[1,-1]){const wc=w.cut&&w.cut.some(c=>/flap|ail/.test(c[3])),lead=LE&&wc?[Math.min(...w.cut.map(c=>c[0]))*.98,Math.max(...w.cut.map(c=>c[1])),id==='b1'?.10:.13]:null;const r=surface(w.pts,cg,side,w.cut||[],lead);
    if(w.all){const g=new T.Group(),pz=w.pivot-cg,py=w.pts[0][1];g.position.set(0,py,pz);const m=new T.Mesh(uvs(crease(r.fixed,cr),cg,S),matM);m.position.set(0,-py,-pz);g.add(m);root.add(g);mv.push({m:g,axis:V(1,0,0),kind:w.all,side})}
    else if(w.swing){const[px,ps,deg]=w.swing,g=new T.Group();g.position.set(px*side,0,ps-cg);const h=new T.Group();h.position.set(-px*side,0,-(ps-cg));g.add(h);root.add(g);surfPart(r.fixed,r.moving,h);mv.push({m:g,axis:V(0,1,0),kind:'swing',side,deg})}
    else surfPart(r.fixed,r.moving)}
  // fins
  for(const f of sh.fins)for(const side of f.x?[1,-1]:[1]){const c=f.cant*D,pts=[[0,0,f.b[0],f.b[1],f.th],[f.h*.93,0,lerp(f.b[0],f.t[0],.93),lerp(f.b[1],f.t[1],.93),f.th*.5],[f.h,0,f.t[0]+.12,f.t[1]-.05,f.th*.25]];
    const r=surface(pts,cg,1,f.all?[]:[[f.h*.1,f.h*.78,.72,'rud']]);
    const M=new T.Matrix4().makeTranslation(f.x*side,f.y,0).multiply(new T.Matrix4().makeRotationZ(Math.PI/2-c*side));
    r.fixed.applyMatrix4(M);
    if(f.all){const g=new T.Group(),pv=lerp(f.b[0],f.b[1],.55)-cg;g.position.set(f.x*side,f.y,pv);const gg=uvs(crease(r.fixed,cr),cg,S),m=new T.Mesh(gg,matM);m.position.set(-f.x*side,-f.y,-pv);g.add(m);root.add(g);mv.push({m:g,axis:V(Math.sin(c)*side,Math.cos(c),0),kind:'rud',side})}
    else{for(const q of r.moving){q.pos.applyMatrix4(M);const R=new T.Matrix4().extractRotation(M);q.g.applyMatrix4(R);q.axis.applyMatrix4(R).normalize();if(q.axis.y<0)q.axis.negate();q.side=side}surfPart(r.fixed,r.moving)}}
  // canopy
  const glass=new T.MeshStandardMaterial({color:sh.can.dark?'#0c1013':sh.glass||'#22303a',roughness:.06,metalness:.75,transparent:!sh.can.dark,opacity:sh.can.dark?1:sh.glass?.72:.5,envMapIntensity:1.5});
  {const c=sh.can,[a,b]=c.s,L=b-a,pk=c.peak,key=sh.flat&&c.flat?1.25:2.1,k=[[a,.06,.03,.1,c.y-.05,key,2],[a+L*.12,c.w*.62,c.h*.42,.15,c.y-.03,key,2],[a+L*.26,c.w*.9,c.h*.78,.2,c.y,key,2],[a+L*pk,c.w,c.h,.25,c.y,key,2],[a+L*.66,c.w*.92,c.h*.86,.25,c.y,key,2],[a+L*.86,c.w*.6,c.h*.5,.2,c.y,key,2],[b,.05,.04,.1,c.y,key,2]];
    const fwdH=id==='f35',hz=(fwdH?a+.1:b-.25)-cg,hy=c.y+.05,can=new T.Group();can.position.set(0,hy,hz);const cm=new T.Mesh(crease(loft(k,{cg,seg:c.flat?8:32,div:c.flat?1:6}),c.flat?6:40),glass);cm.position.set(0,-hy,-hz);can.add(cm);can.name='canopy';root.add(can);root.userData.canopy=can;root.userData.canDir=fwdH?1:-1;const barG=[];
    if(c.bar!=null){const at=L*c.bar,i=clamp(c.bar,.12,.9),f=(q)=>{const xs=k.map(z=>(z[0]-a)/L);let j=0;while(j<xs.length-2&&q>xs[j+1])j++;const t=(q-xs[j])/(xs[j+1]-xs[j]);return k[j].map((v,z)=>lerp(v,k[j+1][z],t))};
      const r0=f(i),r1=f(i+.035),gr=q=>[q[0],q[1]*1.02+.012,q[2]*1.02+.014,q[3],q[4],q[5],q[6]];barG.push(crease(loft([gr(r0),gr(r1)],{cg,seg:32,div:1,capB:false}),40));if(L>4.6){const r2=f(.6),r3=f(.6+.03);barG.push(crease(loft([gr(r2),gr(r3)],{cg,seg:32,div:1,capB:false}),40))}}
    if(barG.length){for(const g of barG)uvs(g,cg,S);const bm=new T.Mesh(merge(barG),matM);bm.position.set(0,-hy,-hz);can.add(bm)}
    if(!c.dark&&!c.flat){const[e,ey]=sh.eye,n=L>4.8?2:1;const pil=[];for(let i=0;i<n;i++){const z=e-cg+i*1.45,xs=clamp((z+cg-a)/L,0,1),y=Math.min(ey+i*.1,c.y+c.h*(xs<pk?lerp(.8,1,sm01((xs-.2)/(pk-.2))):lerp(1,.8,sm01((xs-pk)/(.72-pk))))-.235);{const A=(g,c,a=40)=>pil.push(tint(crease(g,a),c)),b=(w,h,d,X,Yy,Zz,c,rx=0,rz=0)=>A(prim(new T.BoxGeometry(w,h,d),X,y+Yy,z+Zz,rx,0,rz),c,20);
      b(.44,.78,.10,0,-.42,.27,'#1c1f21',-.26);b(.30,.22,.13,0,.03,.24,'#26292b',-.2);b(.05,.98,.06,.19,-.34,.33,'#6d7276',-.26);b(.05,.98,.06,-.19,-.34,.33,'#6d7276',-.26);b(.40,.10,.44,0,-.72,.05,'#3b4034');for(const q of[-.07,.07])b(.05,.03,.03,q,.15,.20,'#d9a916');
      A(prim(new T.SphereGeometry(.142,24,18),0,y+.005,z,0,0,0,1,1.04,1.12),'#c9ccca',70);A(prim(new T.SphereGeometry(.146,24,12,Math.PI*1.08,Math.PI*.84,Math.PI*.30,Math.PI*.27),0,y+.005,z-.012,0,0,0,1,1.04,1.12),'#0a0c10',70);b(.10,.10,.08,0,-.085,-.13,'#20251f',.25);A(prim(new T.TorusGeometry(.10,.016,6,14,2.2),.06,y-.20,z-.13,0,.5,-1.2),'#2b2f2b',70);
      A(prim(new T.CapsuleGeometry(.15,.26,4,14),0,y-.40,z+.06,0,0,0,1.25,1,.8),'#4c5540',60);for(const q of[-1,1]){A(prim(new T.CapsuleGeometry(.052,.24,3,8),q*.215,y-.36,z-.03,.5,0,q*.12),'#4c5540',60);A(prim(new T.CapsuleGeometry(.045,.22,3,8),q*.19,y-.53,z-.20,1.25,0,-q*.15),'#4c5540',60);A(prim(new T.SphereGeometry(.05,10,8),q*.17,y-.57,z-.33),'#2c3029',60);b(.05,.42,.02,q*.075,-.36,-.075,'#a9a18a',.05)}
      if(!i){b(.62,.05,.34,0,-.20,-.62,'#0e1011',.12);b(.50,.24,.03,0,-.36,-.50,'#15181a',-.2);b(.16,.12,.01,-.12,-.33,-.478,'#2c6f8f',-.2);b(.16,.12,.01,.12,-.33,-.478,'#2f8f55',-.2)}}}const pm=new T.Mesh(mergeC(pil),mCol);root.add(pm);root.userData.pilot=pm}}
  // nozzles and flames
  const flames=[];const nz=[];
  for(const n of sh.noz)for(const side of n.x?[1,-1]:[1]){const x=n.x*side,z=n.s-cg;
    if(n.plain){metal.push(crease(prim(new T.CylinderGeometry(n.r*.86,n.r,n.l,28,1,true),x,n.y,z+n.l/2,Math.PI/2)));dark.push(crease(prim(new T.CylinderGeometry(n.r*.8,n.r*.8,.05,24),x,n.y,z+.1,Math.PI/2)))}
    else if(n.slot){dark.push(crease(prim(new T.BoxGeometry(n.r*2,.16,n.l),x,n.y-.04,z+n.l/2,.1)))}
    else{const g=new T.Group(),r0=n.r,L=n.l;g.position.set(x,n.y,z);root.add(g);const fixd=[],N=n.saw?15:18;let petal=null,plates=null;
      if(n.rect){for(const s2 of[1,-1])fixd.push(crease(prim(new T.BoxGeometry(.05,r0*1.16,L*.58),s2*r0*1.03,0,L*.29)));plates=[];for(const u of[1,-1]){const h=new T.Group();h.position.set(0,u*r0*.62,0);const sh2=[[0,0],[L*.55,-.02],[L*.92,-.10],[L*1.0,-.15]],t=[],W=r0*.99,q=(a,b,c,d)=>t.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<3;i++){const[z0,y0]=sh2[i],[z1,y1]=sh2[i+1],o=u,A=[-W,y0*o,z0],B=[W,y0*o,z0],C=[W,y1*o,z1],D1=[-W,y1*o,z1],th=-.07*o,In=v=>[v[0],v[1]+th,v[2]];if(o>0){q(A,D1,C,B);q(In(A),In(B),In(C),In(D1))}else{q(A,B,C,D1);q(In(A),In(D1),In(C),In(B))}if(i===2){q(D1,In(D1),In(C),C);q(D1,C,In(C),In(D1))}}for(let k=1;k<5;k++)t.push(...Array.from(prim(new T.BoxGeometry(.012,.02,L*.8),-W+k*W*.4,u*.012,L*.42).attributes.position.array));h.add(new T.Mesh(crease(soup(t),25),mMetal));g.add(h);plates.push({h,u})}}
      else{ // overlapping petals that open and close
        const geo=o=>{const t=[],rm=r0*(.985),re=r0*(n.saw?.80+.12*o:.62+.33*o),q=(a,b,c,d)=>t.push(...a,...b,...c,...a,...c,...d),P=(a,r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z];for(let i=0;i<N;i++){const a0=(i+.03)/N*6.28318,a1=(i+.97)/N*6.28318,am=(a0+a1)/2,z0=L*.34,zm=L*.68,z1=L,mr=lerp(rm,re,.45)+r0*.03,tip=n.saw?.16*L:.03*L;
          for(const[a,b]of[[a0,am],[am,a1]]){const bump=v=>v===am?.018:0;const A=P(a,rm+bump(a),z0),B=P(b,rm+bump(b),z0),C=P(b,mr+bump(b),zm),E=P(a,mr+bump(a),zm),F1=P(b,re+bump(b),z1+(b===am?tip:0)),G1=P(a,re+bump(a),z1+(a===am?tip:0));q(A,E,C,B);q(E,G1,F1,C);const i2=.045,Ai=P(a,rm-i2,z0),Bi=P(b,rm-i2,z0),Ci=P(b,mr-i2,zm),Ei=P(a,mr-i2,zm),Fi=P(b,re-i2*.6,z1),Gi=P(a,re-i2*.6,z1);q(Ai,Bi,Ci,Ei);q(Ei,Ci,Fi,Gi);q(G1,Gi,Fi,F1)}
          const as=a1+.06/N*3.14;for(const w of[.012]){const S0=P(as-w,rm-.012,z0),S1=P(as+w,rm-.012,z0),S2=P(as+w,mr-.012,zm),S3=P(as-w,mr-.012,zm),S4=P(as+w,re-.01,z1),S5=P(as-w,re-.01,z1);q(S0,S3,S2,S1);q(S3,S5,S4,S2)}}return soup(t)};
        const pg=crease(geo(0),45),po=geo(1);pg.morphAttributes.position=[po.attributes.position];petal=new T.Mesh(pg,mMetal);petal.morphTargetInfluences=[1];petal.updateMorphTargets();petal.morphTargetInfluences[0]=1;
        fixd.push(crease(prim(new T.CylinderGeometry(r0*.985,r0*1.0,L*.36,40,2,true),0,0,L*.18,Math.PI/2),50));for(let i=0;i<N;i++){const a=(i+.5)/N*6.283;fixd.push(crease(prim(new T.BoxGeometry(.03,.02,L*.2),Math.cos(a)*r0*1.0,Math.sin(a)*r0*1.0,L*.24,0,0,a+Math.PI/2)))}}
      const vg=new T.Group();g.add(vg);if(fixd.length)(n.rect?g:vg).add(new T.Mesh(merge(fixd),mMetal));if(petal)vg.add(petal);
      // turbine face, flame holder rings and liner
      const inn=[],ry=n.rect?.62:1;inn.push(crease(prim(new T.CircleGeometry(r0*.93,32),0,0,.06),20),crease(prim(new T.ConeGeometry(r0*.3,.5,20,1,true),0,0,.32,Math.PI/2)));for(const q of[.36,.62])inn.push(crease(prim(new T.TorusGeometry(r0*q,.022,8,36),0,0,.42),60));for(let i=0;i<12;i++){const a=i/12*6.283;inn.push(crease(prim(new T.BoxGeometry(r0*.6,.018,.05),Math.cos(a)*r0*.5,Math.sin(a)*r0*.5,.40,0,0,a)))}for(let i=0;i<24;i++){const a=i/24*6.283;inn.push(crease(prim(new T.BoxGeometry(r0*.62,.05,.012),Math.cos(a)*r0*.58,Math.sin(a)*r0*.58,.09,0,.5,a)))}inn.push(crease(prim(new T.CylinderGeometry(r0*.9,r0*.94,L*.4,36,1,true),0,0,L*.22,Math.PI/2),50));const im=new T.Mesh(merge(inn),mInner);im.scale.y=ry;(n.rect?g:vg).add(im);
      const fg=n.rect?g:vg,piv=new T.Group();fg.add(piv);const f=new Plume(sh.id||id,r0*.92,n.rect?.55:1,x+2,{core:0});f.g.position.z=L*.9;const gl=glow('#ff8a44',1);gl.position.z=L+r0;piv.add(f.g,gl);
      flames.push({f,gl,r:r0,rect:n.rect,m:f.m});nz.push({g,vg,piv,petal,plates,side:Math.sign(x),o:1,L})}}
  // tips, pylons, tanks
  const st=[];
  if(stores){const mg=missileGeo(3,.075),mMis=mCol;
    const hang=(x,y,s,L=1)=>{for(const side of[1,-1]){const m=new T.Mesh(mg,mMis);m.scale.setScalar(L);m.position.set(x*side,y,s-cg);root.add(m);st.push(m)}};
    if(sh.tip&&!sh.tip[3])hang(sh.tip[0]+.12,sh.tip[1],sh.tip[2]);
    for(const a of sh.arms||[]){hang(a[0],a[1]-.38,a[2],1.05);for(const side of[1,-1])skin.push(crease(prim(new T.BoxGeometry(.09,.36,1.7),a[0]*side,a[1]-.16,a[2]-cg)))}}
  if(sh.tip&&sh.tip[3])for(const side of[1,-1])add(loft([[sh.tip[2]-1.7,.02,.02,.02,sh.tip[1]],[sh.tip[2]-1,.13,.13,.13,sh.tip[1]],[sh.tip[2]+1.4,.12,.12,.12,sh.tip[1]],[sh.tip[2]+1.9,.03,.03,.03,sh.tip[1]]],{cg,x:sh.tip[0]*side,seg:14,div:2}));
  if(sh.probe){const[x,y,s]=sh.probe;skin.push(crease(prim(new T.CylinderGeometry(.035,.05,1.5,10),x,y+.12,s-cg-.2,-Math.PI/2+.12)))}
  if(!['f35','f22','b2','b1','b52','j20','a10','f14'].includes(id))metal.push(crease(prim(new T.CylinderGeometry(.012,.022,.9,8),0,sh.body[0][4],-cg-.38,Math.PI/2)));
  // gear
  const gears=[],gy=sh.gy,G=sh.gear;
  const leg=(x,s,r,o={})=>{const g=new T.Group(),top=o.top??-.55,z=s-cg;g.position.set(x,top,z);const len=top-(gy+r),parts=[crease(prim(new T.CylinderGeometry(.07+r*.05,.08+r*.05,len,12),0,-len/2,0)),crease(prim(new T.CylinderGeometry(.03,.03,len*.8,8),0,-len*.42,-len*.16,.36))];
    parts.push(crease(prim(new T.CylinderGeometry(.045+r*.05,.045+r*.05,len*.5,12),0,-len*.72,0)));for(const q of[-.55,-.78])parts.push(crease(prim(new T.BoxGeometry(.05,len*.2,.035),0,-len*(q===-.55?.6:.78),.13,q===-.55?.7:-.7)));parts.push(crease(prim(new T.CylinderGeometry(.012,.012,len*.9,6),.07,-len*.48,.05)));
    const w=o.w||.16+r*.25,ty=[],hub=[],n=o.n||1,off=n>=2?w*.85:x?Math.sign(x)*w*.55:0,ax=n===4?[-r*1.12,r*1.12]:n===3?[0]:[0];
    for(const az of ax)for(const ox of n>=2?[-off,off]:[off]){ty.push(crease(prim(new T.CylinderGeometry(r,r,w,26),ox,-len,az,0,0,Math.PI/2),50),crease(prim(new T.TorusGeometry(r*.88,r*.13,8,26),ox-w*.42,-len,az,0,Math.PI/2)),crease(prim(new T.TorusGeometry(r*.88,r*.13,8,26),ox+w*.42,-len,az,0,Math.PI/2)));hub.push(crease(prim(new T.CylinderGeometry(r*.5,r*.5,w*1.06,16),ox,-len,az,0,0,Math.PI/2)))}
    const wx=[];for(const h of hub)wx.push(h);for(const ox of n>=2?[-off,off]:[off])if(n<4)for(let i=0;i<8;i++){const a=i/8*6.283;wx.push(crease(prim(new T.BoxGeometry(w*1.12,.035,.05),ox,-len+Math.sin(a)*r*.36,Math.cos(a)*r*.36,-a)))}if(n===4)parts.push(crease(prim(new T.BoxGeometry(.14,.14,r*2.4),0,-len,0)));
    const a=new T.Mesh(merge(parts),mGear),b=new T.Mesh(merge(ty),mTyre),hb=new T.Mesh(merge(wx),mGear),wg=new T.Group();b.geometry.translate(0,len,0);hb.geometry.translate(0,len,0);wg.position.y=-len;wg.add(b,hb);g.add(a,wg);g.userData.y=top;
    const door=new T.Mesh(uvs(crease(prim(new T.BoxGeometry(.03,len*.46,Math.max(.5,r*2.2)),x?Math.sign(x)*.2:.24,-len*.2,.05)),cg,S),mat);g.add(door);root.add(g);gears.push({g,nose:!x,len,wg,r,y:top,spin:n<4,side:Math.sign(x)})};
  const secB=sections(sh.body,8),podB=sh.pods.filter(p=>p.x).map(p=>[p.x,sections(p.body,8)]),und=(L,x,q)=>{if(q<L[0][0]||q>L[L.length-1][0])return null;let i=0;while(i<L.length-2&&q>L[i+1][0])i++;const a=L[i],b=L[i+1],t=clamp((q-a[0])/((b[0]-a[0])||1),0,1),r=a.map((v,k)=>lerp(v,b[k],t)),u=Math.abs(x)/r[1];return u>=1?null:r[4]-r[3]*Math.pow(1-Math.pow(u,r[6]),1/r[6])};
  const low=(x,z)=>{const q=z+cg;let y=und(secB,x,q);if(y==null)y=9;for(const[px,L]of podB){const v=und(L,Math.abs(x)-px,q);if(v!=null)y=Math.min(y,v)}if(y>8){let e=secB[0];for(const r of secB)if(r[0]<=q)e=r;y=e[4]-.02}return y};
  if(KIT[id]&&detail)gears.push(...makeGear(root,id,gy,low,matM,g=>uvs(g,cg,S)));
  else if(G.out){for(const s of[1,-1]){leg(G.m[0]*.95*s,13.4,G.m[2],{n:2,top:-1.2});leg(G.m[0]*.95*s,28.4,G.m[2],{n:2,top:-1.2});leg(G.out[0]*s,G.out[1],.4,{n:1,top:.2})}}
  else{for(const s of[1,-1])leg(G.m[0]*s,G.m[1],G.m[2],{n:G.m[3]||1});leg(G.n[2]||0,G.n[0],G.n[1],{n:G.n[3]||(sh.hook?2:1),top:-.45})}
  let hook=null,hkB=null,hk=null;if(HOOK[id]?.p&&detail){const h=HOOK[id],z=h.p[2]-cg;hkB=buildHook(root,[h.p[0],h.p[1],z],h.L,h.thin,h.inner);hk={p:[h.p[0],h.p[1],z],t:[h.p[0],h.p[1]-.12,z+h.L-.04],max:h.max}}else if(sh.hook){hook=new T.Group();hook.position.set(0,-.45,sh.hook-cg-1.2);hook.add(new T.Mesh(crease(prim(new T.CylinderGeometry(.04,.05,2.2,8),0,0,1.1,Math.PI/2)),mGear));root.add(hook)}
  // speed brakes and spoilers, each jet its own way
  const secs=sections(sh.body,6),topAt=q=>{for(const e of secs)if(e[0]>=q)return e[4]+e[2];return .5},botAt=q=>{for(const e of secs)if(e[0]>=q)return e[4]-e[3];return-.5};
  const panels=[];const flat=(w,h,l,x,y,z,rz=0)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.z=rz;const i=new T.Group();g.add(i);const gm=uvs(crease(prim(new T.BoxGeometry(w,h,l),0,0,l/2)),0,S);const pp=gm.attributes.uv.array;for(let k=0;k<pp.length;k+=2){pp[k]+=x/S;pp[k+1]-=(z+cg)/S}i.add(new T.Mesh(gm,matM));root.add(g);return i};
  const BT={f16:'split',b52:'spoil',b1:'spoil',f14:'both',f22:'surf',f35:'surf',j20:'surf',b2:'surf',a10:'surf',f117:'none',sr71:'none',rafale:'surf',tejas:'pair'}[id]||'dorsal';
  if(BT==='dorsal'||BT==='both'){const DS={f18:[11.6,.5,1.5],mig29:[13.2,.42,1.2],f15:[8.7,.62,2.2],f14:[14.6,.55,1.3],su37:[9.2,.6,2.1],su30:[9.6,.6,2.0],su57:[8.2,.5,1.4],typhoon:[6.3,.42,1.3]}[id]||[sh.can.s[1]+.25,.42,1.4];panels.push({i:flat(DS[1]*2,.035,DS[2],0,topAt(DS[0]+DS[2]*.3)+.012,DS[0]-cg),k:'brake',a:-.95})}
  if(BT==='pair')for(const sd of[1,-1]){const q0=9.0,L=1.15,wd=.40,e=secs.find(z=>z[0]>=q0+.1),e1=secs.find(z=>z[0]>=q0+L),x0=.40,yy=(k,x)=>k[4]+k[2]*Math.pow(Math.max(1-Math.pow(Math.min(Math.abs(x)/k[1],1),k[5]),0),1/k[5]),y=yy(e,x0),rz=-Math.atan2(yy(e,x0-.15)-yy(e,x0+.15),.3)*sd,i=flat(wd,.03,L,x0*sd,y+.012,q0-cg,rz);i.parent.rotation.x=Math.atan2(y-yy(e1,x0),L)*.95;i.children[0].geometry.translate(0,0,0);
    const well=new T.Mesh(crease(prim(new T.BoxGeometry(wd*.9,.012,L*.92),0,-.004,L/2)),mDark);i.parent.add(well);well.visible=false;const jk=new T.Mesh(new T.CylinderGeometry(.022,.022,1,10).translate(0,.5,0),mMetal);i.parent.add(jk);jk.visible=false;panels.push({i,k:'brake',a:-.90,well,jk,L})}
  if(BT==='split')for(const sd of[1,-1])for(const u of[1,-1])panels.push({i:flat(.5,.04,1.0,sd*.92,u*.05,13.7-cg),k:'brake',a:-u*.85});
  if(BT==='spoil'||BT==='both')for(const w of sh.surf.filter(w=>w.cut&&w.cut.some(c=>c[3]==='flap'||c[3]==='flaperon')))for(const cut of w.cut.filter(c=>c[3]!=='ail'))for(const sd of[1,-1]){const n=4,at2=q=>{let i=0;while(i<w.pts.length-2&&q>w.pts[i+1][0])i++;const a=w.pts[i],b=w.pts[i+1],t=clamp((q-a[0])/(b[0]-a[0]),0,1);return a.map((v,k)=>lerp(v,b[k],t))};const c0=cut[0]+(cut[1]-cut[0])*.04,cw=(cut[1]-cut[0])*.92/n;for(let i=0;i<n;i++){const xm=c0+cw*(i+.5),p=at2(xm),ch=p[3]-p[2],z=p[2]+ch*.58-cg,i2=flat(cw*.94,.03,ch*.13,xm*sd,p[1]+p[4]*.44+.015,z);const h=i2.parent;if(w.swing){const sg=mv.find(q=>q.kind==='swing'&&q.side===sd);if(sg)sg.m.children[0].add(h)}panels.push({i:i2,k:'spoil',side:sd,a:-.95,x:w.swing?0:xm*sd,y0:h.position.y,h})}}
  // weapon bay doors
  const bay=[];if(sh.bay){const B={f35:[6.6,4.0,.52,.62],f22:[7.4,4.2,.62,.75],su57:[6.8,4.6,.5,0],j20:[7.6,4.4,.6,.75],f117:[7.4,4.4,.75,.8],b2:[7.6,6.2,1.25,1.9]}[id];if(B){const[bs,bl,bw,bx]=B,y=Math.min(botAt(bs+.3),botAt(bs+bl*.5))-.015;for(const cx of bx?[bx,-bx]:[0]){const hole=new T.Mesh(crease(prim(new T.BoxGeometry(bw*1.9*(bx?.5:1),.02,bl*.96),cx,y+.02,bs-cg+bl/2)),mDark);hole.visible=false;root.add(hole);bay.push({hole});for(const u of[1,-1]){const w2=bw*(bx?.5:1),i=flat(w2*.97,.03,bl,0,0,0);const h=i.parent;h.position.set(cx+u*w2,y,bs-cg);i.children[0].position.x=-u*w2/2;bay.push({i,u})}
      if(stores)for(const u of bx?[0]:[.24,-.24]){const m=new T.Mesh(id==='b2'||id==='f117'?bombGeo():missileGeo(3.2,.085),id==='b2'||id==='f117'?new T.MeshStandardMaterial({color:'#4b5340',roughness:.7}):mCol);m.position.set(cx+u,y+.14,bs-cg+bl/2);m.visible=false;root.add(m);bay.push({m})}}}}
  // landing parachute
  let para=null;if(HAS_CHUTE.includes(id)){para=new T.Group();const c=new T.Mesh(new T.SphereGeometry(1,20,8,0,6.2832,.16,1.2).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:id==='mig29'||id.startsWith('su')?'#d9ded8':'#c96a2c',side:T.DoubleSide,roughness:.95}));const ln=[];for(let i=0;i<14;i++){const a=i/14*6.283;ln.push(0,0,-3.4,Math.cos(a)*.93,Math.sin(a)*.93,.36)}const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(ln,3));const li=new T.LineSegments(lg,new T.LineBasicMaterial({color:'#cfd2cf'}));para.add(c,li);para.visible=false;root.add(para)}
  // small fittings: antennas, sensors, static wicks
  {const sp=sh.can.s[1]+1;if(id!=='b2'&&id!=='f117'&&!st5){for(const[q,u]of[[sp,1],[sp-2.6,-1],[sp+2.2,-1]]){const y=u>0?topAt(q):botAt(q);const g=new T.CylinderGeometry(.12,.24,.26,4,1);dark.push(crease(prim(g,0,y+u*.12,q-cg,u>0?0:Math.PI,0,0,.12,1,1)))}}
    if(['su37','su30','su57','mig29'].includes(id)){const q=sh.can.s[0]-.18,y=topAt(q);dark.push(crease(prim(new T.SphereGeometry(.13,16,12),id==='su57'?.2:.0,y+.03,q-cg),70))}
    if(id==='typhoon'||id==='rafale'){const q=sh.can.s[0]-.15;for(const x of id==='rafale'?[-.12,.12]:[-.24])dark.push(crease(prim(new T.SphereGeometry(.10,14,10),x,topAt(q)+.02,q-cg),70))}
    if(id==='f35'||id==='j20'){const q=id==='f35'?1.55:2.3,y=botAt(q);dark.push(crease(prim(new T.CylinderGeometry(.10,.24,.2,6,1),0,y-.06,q-cg,Math.PI)))}
  }
  // F-35B lift fan door
  let fan=null;if(id==='f35'){fan=new T.Group();fan.position.set(0,.92,5.35-cg);const d=new T.Mesh(uvs(crease(prim(new T.BoxGeometry(1.25,.05,1.4),0,0,-.7)),cg,S),mat);fan.add(d);root.add(fan);const h=new T.Mesh(new T.CircleGeometry(.6,28),mDark);h.rotation.x=-Math.PI/2;h.position.set(0,.93,4.65-cg);h.visible=false;root.add(h);fan.userData.hole=h;fan.visible=false}
  // merged static meshes
  for(const g of skin)if(!g.attributes.uv)uvs(g,cg,S);
  const body=new T.Mesh(merge(skin),mat);body.name='skin';root.add(body);
  for(const[l,m]of[[dark,mDark],[metal,mMetal]])if(l.length){const k=m.clone();k.onBeforeCompile=bendAO;k.customProgramCacheKey=()=>'bendAO';root.add(new T.Mesh(merge(l),k))}
  // lights
  const wing=sh.surf.flatMap(w=>w.pts).reduce((a,b)=>b[0]>a[0]?b:a),lp=V(wing[0],wing[1],(wing[2]+wing[3])/2-cg),big=wing[0]>15?2:1;
  const L={nav:[glow('#ff2b22',.55*big),glow('#25ff6a',.55*big),glow('#ffffff',.42*big)],strobe:[glow('#ffffff',1.5*big),glow('#ff3b30',1.3*big)],land:glow('#fff3d6',1.3)};
  const tail=sh.body[sh.body.length-1];L.nav[0].position.set(-lp.x,lp.y,lp.z);L.nav[1].position.set(lp.x,lp.y,lp.z);L.nav[2].position.set(0,tail[4]+tail[2],tail[0]-cg+.1);
  const f0=sh.fins[0];L.strobe[0].position.set(f0?f0.x+Math.sin(f0.cant*D)*f0.h:0,f0?f0.y+f0.h:.8,f0?f0.t[1]-cg:3);L.strobe[1].position.set(0,-1.1,0);
  const ng=gears[gears.length-1];L.land.position.set(0,-ng.len*.45,-.2);gears.find(g=>g.nose)?.g.add(L.land);root.add(...L.nav,...L.strobe);
  const form=[];if(['f35','f22','f18','f16','f15','f14','rafale','typhoon','tejas','j20'].includes(id)){const fm=new T.MeshBasicMaterial({color:'#b9ff7a'});for(const f of sh.fins)for(const sd of f.x?[1,-1]:[1])for(const o of f.x?[1]:[1,-1]){const a=f.cant*D,h=f.h*.42,m=new T.Mesh(new T.PlaneGeometry(.95,.07),fm);m.position.set((f.x+Math.sin(a)*h)*sd+Math.cos(a)*sd*(f.x?.1:0)+(f.x?0:o*.095),f.y+Math.cos(a)*h,lerp(f.b[0],f.b[1],.52)-cg+.5);m.rotation.y=(f.x?sd:o)*Math.PI/2;root.add(m);form.push(m)}for(const sd of[1,-1]){const q=sh.can.s[0]*.72;const e=secs.find(z=>z[0]>=q);const m=new T.Mesh(new T.PlaneGeometry(.7,.06),fm);m.position.set(sd*(e[1]+.02),e[4]+.02,q-cg);m.rotation.y=sd*Math.PI/2;root.add(m);form.push(m)}}
  root.traverse(o=>{if(o.isMesh&&o.material!==glass&&o.material.type!=='ShaderMaterial'){o.castShadow=true;o.receiveShadow=true}});
  // stencils: tail number, rescue arrow, intake warning
  {const cv=document.createElement('canvas');cv.width=512;cv.height=256;const c=cv.getContext('2d'),dk=['f117','sr71','b2','b1','b52','f15'].includes(id)?'#8d9296':'#23282c';c.textAlign='center';c.textBaseline='middle';c.fillStyle=dk;const num=String(100+(id.charCodeAt(0)*7+id.charCodeAt(1)*13+id.length*31)%800);c.font='italic 700 104px "Barlow Condensed",Arial Narrow,sans-serif';c.fillText(num,128,66);
    c.fillStyle='#d8321c';c.beginPath();c.moveTo(300,20);c.lineTo(372,108);c.lineTo(228+0,108);c.closePath();c.fill();c.fillStyle='#fff';c.font='700 19px Arial,sans-serif';c.fillText('DANGER',300,76);c.fillText('JET INTAKE',300,96);
    c.fillStyle='#e0a818';c.beginPath();c.moveTo(396,64);c.lineTo(440,28);c.lineTo(440,48);c.lineTo(504,48);c.lineTo(504,80);c.lineTo(440,80);c.lineTo(440,100);c.closePath();c.fill();c.fillStyle='#111';c.font='700 20px Arial,sans-serif';c.fillText('RESCUE',462,65);c.fillStyle=dk;c.font='700 26px Arial,sans-serif';c.fillText('NO STEP',90,170);c.strokeStyle=dk;c.lineWidth=5;c.strokeRect(190,140,150,60);c.font='700 20px Arial,sans-serif';c.fillText('GROUND',265,160);c.fillText('HERE',265,183);
    const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const dm=new T.MeshStandardMaterial({map:t,transparent:true,roughness:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,opacity:.88});root.userData.decalMat=dm;
    const dec=(x,y,w,h,uv,sd,px,py,pz,cant=0)=>{const g=new T.PlaneGeometry(w,h),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,(uv[0]+u.getX(i)*uv[2])/512,1-(uv[1]+(1-u.getY(i))*uv[3])/256);const m=new T.Mesh(g,dm);m.rotation.order='ZYX';m.rotation.set(0,sd*Math.PI/2,-cant*sd);m.position.set(px,py,pz);root.add(m)};
    for(const f of sh.fins)for(const sd of f.x?[1,-1]:[1,-1]){if(id==='b2')break;const a=f.cant*D,h=f.h*.68,o=f.th*.5+.012,cs=Math.cos(a),sn=Math.sin(a);dec(0,0,Math.min(1.3,f.h*.5),Math.min(.65,f.h*.25),[0,0,256,128],sd,((f.x?f.x:0)+sn*h*(f.x?1:0)+cs*o)*sd,f.y+cs*h-(f.x?sn*o:0),lerp((f.b[0]+f.b[1])/2,(f.t[0]+f.t[1])/2,.68)-cg-.1,a)}
    for(const sd of[1,-1]){const q=sh.can.s[0]+.55,e=secs.find(z=>z[0]>=q);dec(0,0,.52,.26,[384,0,128,128],sd,sd*(e[1]+.012),e[4]+.02,q-cg);for(const p of sh.pods)if(p.front&&p.x&&p.x<4){const b=p.body[1];if((b[5]||2)>=4&&id!=='b2')dec(0,0,.44,.44,[220,8,160,112],sd,sd*(p.x+b[1]+.014),b[4]+.05,b[0]-cg+.25)}}}
  bakeAO(root,id,new Set([glass]),detail>0);
  // physics contact data
  const swingMax=sh.surf.find(s=>s.swing);
  const phys={gear:G.out?{h:-gy,w:G.m[0]*4,m:7.8,n:13.4-cg}:{h:-gy,w:G.m[0],m:G.m[1]-cg,n:G.n[0]-cg},
    tips:[[lp.x,lp.y,lp.z,'wing'],[-lp.x,lp.y,lp.z,'wing'],[0,tail[4]-.1,(sh.noz[0]?Math.max(tail[0]-.6,sh.noz[0].s+sh.noz[0].l):tail[0])-cg-.3,'tail'],[0,sh.body[0][4],-cg,'airframe'],[0,-Math.max(...sh.body.map(b=>b[3])),0,'belly'],[0,1.4,-cg*.4,'airframe']]};
  Object.assign(root.userData,{id,phys,hook:hk,eye:V(0,sh.eye[1],sh.eye[0]-cg),mat,flames,gears,L,stores:st,len:Math.max(...sh.body.map(b=>b[0]),...sh.noz.map(n=>n.s+n.l)),wing:lp,noz:sh.noz.flatMap(n=>(n.x?[1,-1]:[1]).map(s=>V(n.x*s,n.y,n.s+n.l-cg)))});
  const Q=new T.Quaternion();
  // live pose. e pitch up, a roll right, r yaw right (all -1..1), flap, gear, brake, sweep, ab, thr, stovl, aoa, g, mach, bay, chute, spin
  const TV={su37:['diag',15],su30:['diag',15],su57:['diag',16],f22:['vert',20]}[id],deltas=['typhoon','rafale','tejas','j20'].includes(id),hasTail=sh.surf.some(w=>w.all==='elev');let lt=0,rollA=0;const ax=new T.Vector3();
  root.userData.update=s=>{const dt=clamp(s.t-lt,0,.1);lt=s.t;const gl=(s.g??1),fx=clamp((gl-(s.sag??(s.gear>.9&&gl<1.2&&s.wow?1.9:0)))*({b52:.62,b2:.30,b1:.32,a10:.06}[id]||.022),-1.6,2.6);flexU.value=fx;const aoa=s.aoa||0;
    for(const q of mv){let a=0;const k=q.kind;
      if(k==='elev')a=-s.e*20*D-(hasTail?s.a*q.side*7*D:0);
      else if(k==='can')a=s.e*18*D-aoa*.45-(s.brake>.02&&id==='rafale'?s.brake*28*D:0);
      else if(k==='lev')a=aoa*.9+s.flap*12*D;
      else if(k==='slat')a=-(clamp(aoa*1.05,-.03,.42)*(1-s.gear*.0)+s.flap*16*D);
      else if(k==='ail')a=-s.a*q.side*20*D+s.flap*10*D+(deltas?-s.e*12*D:0)-(BT==='surf'&&id!=='rafale'?s.brake*18*D:0);
      else if(k==='splitU')a=-s.a*q.side*18*D-(id==='b2'?.09+s.brake*.75+Math.max(0,s.r*q.side)*.5:s.brake*1.1);
      else if(k==='splitD')a=-s.a*q.side*18*D+(id==='b2'?.09+s.brake*.75+Math.max(0,s.r*q.side)*.5:s.brake*1.1);
      else if(k==='flap')a=s.flap*34*D+(BT==='surf'&&id==='f22'?s.brake*22*D:0);else if(k==='flaperon')a=s.flap*22*D-s.a*q.side*16*D+(deltas?-s.e*14*D:0)+(BT==='surf'&&id==='f35'?s.brake*20*D:0);
      else if(k==='rud')a=s.r*24*D+(sh.fins.length&&sh.fins[0].x&&s.brake?q.side*s.brake*(BT==='surf'?22:9)*D:0);
      if(k==='swing')a=-q.side*q.deg*D*s.sweep;
      q.m.quaternion.setFromAxisAngle(q.axis,a);if(q.by!=null&&q.m.parent===root){const u=Math.abs(q.bx)/half;q.m.position.y=q.by+fx*u*u;if(fx&&k!=='rud'){ax.set(0,0,1);q.m.rotateOnWorldAxis?.(ax,Math.atan(2*fx*u/half)*Math.sign(q.bx))}}}
    for(const g of gears){if(g.set){const i=g.nose?2:g.side<0?0:1,x=(s.legs?s.legs[i]:clamp(s.gear*1.14-(g.nose?0:g.side<0?.06:.13),0,1))*(1-.55*(s.leg?.[i]||0));g.set(x,s.comp?.[i]||0,(s.steer||0)*.9,(s.whl?s.whl[i]:s.roll||0)*dt);continue}const k0=1-clamp(s.gear*1.14-(g.nose?0:g.side<0?.06:.13),0,1)*(1-.82*(s.leg?.[g.nose?2:g.side<0?0:1]||0)),k=k0+(k0*k0*(3-2*k0)-k0)*.65;g.g.rotation.x=(g.nose?1:-1)*k*1.62;g.g.visible=s.gear>.03;g.g.scale.setScalar(1-.55*Math.max(0,k-.5)*2);const cp=s.comp?(g.nose?s.comp[2]:g.side<0?s.comp[0]:s.comp[1])||0:0;g.g.position.y=g.y+cp*s.gear;if(g.nose)g.g.rotation.y=-(s.steer||0)*s.gear;if(g.spin)g.wg.rotation.x-=(s.roll||0)*dt/g.r}
    if(hkB)hkB.set(+s.hka||0);if(hook){const h=s.hook===true?1:+s.hook||0;hook.rotation.x=.02+h*.60}
    for(const p of panels){let v=p.k==='brake'?s.brake:Math.max(s.brake,clamp(s.a*p.side,0,1)*.7);p.i.rotation.x=p.a*v;if(p.well){p.well.visible=p.jk.visible=v>.01;const t=-p.a*v,zz=p.L*.55*Math.cos(t),yy=p.L*.55*Math.sin(t);p.jk.position.set(0,-.02,p.L*.22);p.jk.rotation.x=Math.atan2(zz-p.L*.22,yy+.02);p.jk.scale.y=Math.hypot(zz-p.L*.22,yy+.02)}if(p.h&&p.x){const u=Math.abs(p.x)/half;p.h.position.y=p.y0+fx*u*u}}
    for(const q of bay){const v=s.bay||0;if(q.i)q.i.rotation.z=q.u*v*1.45;else if(q.hole)q.hole.visible=v>.02;else q.m.visible=v>.05}
    for(const q of spikes)q.position.z=.66*clamp(((s.mach||0)-1.6)/1.6,0,1);for(const q of nods)q.rotation.x=clamp((s.mach>1?4:-4)-aoa/D*.45,-11,4)*D*-1;if(gunM&&s.gun)gunM.rotation.z+=dt*40;
    {const c=root.userData.canopy,v=s.canopy||0;if(c)c.rotation.x=(root.userData.canDir>0?-1:1)*v*.62}
    if(para){const v=s.chute||0;para.visible=v>.02;const L0=sh.body[sh.body.length-1][0]-cg,k=v*(id==='b52'?4.2:id==='sr71'?3.6:2.3);para.scale.set(k,k,k);para.position.set(Math.sin(s.t*7)*.12,.3+Math.sin(s.t*9)*.1,L0+3.4*k)}
    if(fan){const v=s.stovl||0;fan.visible=v>.02;fan.rotation.x=v*1.25;fan.userData.hole.visible=v>.05}
    const fk=s.ab>0?.55+.45*s.ab:0,want=s.ab>0?.62+.38*s.ab:lerp(.95,.02,clamp((s.thr||0)*1.5,0,1));
    for(const n of nz){n.o+=(want-n.o)*Math.min(1,dt*3.2+(dt?0:1));if(n.petal)n.petal.morphTargetInfluences[0]=n.o;let th=0;const run=(s.thr||0)>.02;
      if(TV){const lim=TV[1]*D;if(TV[0]==='diag'){const d=32*D,sd=n.side||1;th=run?clamp(-s.e-s.r*sd-s.a*sd*.35,-1,1)*lim*(s.tvc??1):13*D;ax.set(Math.cos(d),-sd*Math.sin(d),0)}else{th=run?clamp(-s.e-s.a*(n.side||1)*.35,-1,1)*lim*(s.tvc??1):0;ax.set(1,0,0)}n.th=(n.th||0)+(th-(n.th||0))*Math.min(1,dt*9+(dt?0:1));if(!n.plates)n.vg.quaternion.setFromAxisAngle(ax,n.th)}
      else if(id==='f35')n.g.rotation.x=(s.stovl||0)*1.52;
      if(n.plates){const cl=lerp(.30,.04,n.o);for(const p of n.plates)p.h.rotation.x=(n.th||0)+p.u*cl;n.piv.rotation.x=n.th||0}}
    let hk=0;for(const f of flames){f.f.set(fk,s.t,{thr:s.thr||0,night:s.night||0,alt:s.alt||0});const v=f.f.fk*(1+f.f.flash);hk=Math.max(hk,v);f.gl.visible=v>.01;f.gl.scale.setScalar(f.r*(6+v*5));f.gl.material.opacity=Math.min(.6,v*(.08+.18*(s.night||0)))}mInner.emissiveIntensity=.30*(s.thr||0)**2+hk*5;
    const bl=s.t%1.3;L.nav.forEach(g=>g.visible=!!s.nav);form.forEach(m=>m.visible=!!s.nav&&s.night>.35);L.strobe[0].visible=!!s.strobe&&(bl<.06||(bl>.16&&bl<.22));L.strobe[1].visible=!!s.strobe&&bl>.6&&bl<.72;L.land.visible=!!s.land&&s.gear>.5;
  };
  root.userData.dispose=()=>{root.traverse(o=>{if(o.geometry)o.geometry.dispose()})};
  root.userData.update({e:0,a:0,r:0,flap:0,gear:1,brake:0,sweep:0,ab:0,thr:0,t:0});root.userData.brakeType=BT;
  return root;
}
