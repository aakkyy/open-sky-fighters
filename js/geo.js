// The map of the United States. Real satellite colour, elevation and land cover, streamed in tiles.
// Positions on the map are metres on a Mercator grid that is true to scale at 37.5 north. The game itself runs near a floating
// origin (ORG) so distances stay precise: game position = map position - ORG.
import * as T from 'three';
import {NAIR} from './neosite.js';
export const R0=5060063.0,D2=Math.PI/180;const mer=a=>Math.log(Math.tan(Math.PI/4+a*D2/2)),M0=mer(37.5);
export const ll2w=(la,lo)=>[R0*(lo+96)*D2,-R0*(mer(la)-M0)],w2ll=(x,z)=>[(2*Math.atan(Math.exp(M0-z/R0))-Math.PI/2)/D2,x/R0/D2-96];
export const ORG={x:0,z:0},T2=65536,T1=T2*8;
const clamp=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const url=n=>new URL('../geo/'+n,import.meta.url);
export const openPack=(b,q=0)=>{const l=new DataView(b).getUint32(q+4,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,q+8,l))),o=q+8+l;return{meta:j.meta,has:k=>!!j.ix[k],keys:Object.keys(j.ix),raw:k=>new Uint8Array(b,o+j.ix[k][0],j.ix[k][1]),sub:k=>openPack(b,o+j.ix[k][0])}};
export async function pack(n){const r=await fetch(url(n+'.bin'));if(!r.ok)throw Error(n+' '+r.status);return openPack(await r.arrayBuffer())}
// the coarse tiles travel one row of the map per file
const ROWS=new Map();const rowTile=async(i,j)=>{let p=ROWS.get(j);if(!p){p=pack('r_'+j);ROWS.set(j,p);p.catch(()=>ROWS.delete(j));if(ROWS.size>4)ROWS.delete(ROWS.keys().next().value)}return(await p).sub(String(i))};
export const gun=async u=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
// airport meshes travel as 2 cm steps in byte planes. This puts the real numbers back in place
export function unfield(m,b){if(!m.pl)return b;const go=(o,c,d,f)=>{const n=c/d,s=b.slice(o,o+c*4),q=f?new Float32Array(b.buffer,b.byteOffset+o,c):new Uint32Array(b.buffer,b.byteOffset+o,c);for(let j=0;j<d;j++){let v=0,i=j*n;for(let r=0;r<n;r++,i++){const z=(s[i]|s[i+c]<<8|s[i+2*c]<<16|s[i+3*c]<<24)>>>0;v+=z&1?-((z+1)/2):z/2;q[r*d+j]=f?v/50:v}}};for(const k of m.m){go(k.o[0],k.n*3,3,1);go(k.o[1],k.i,1,0)}for(const q of Object.values(m.lt))if(q[1])go(q[0],q[1]*2,2,1);return b}
export const bmp=(u,w,h)=>createImageBitmap(new Blob([u],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none',...(w?{resizeWidth:w,resizeHeight:h||w,resizeQuality:'high'}:{})});
export function tex(im,srgb=true,rep=false,an=8){const t=new T.Texture(im);t.flipY=false;t.premultiplyAlpha=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=rep?T.RepeatWrapping:T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=an;t.needsUpdate=true;return t}
async function dem(u,w,h,st=.25){const b=await gun(u),n=w*h,v=new Uint16Array(n),o=new Float32Array(n);for(let i=0;i<n;i++){const z=b[i]|b[n+i]<<8;v[i]=(z>>>1)^-(z&1)}for(let j=1;j<h;j++)for(let i=0,k=j*w;i<w;i++,k++)v[k]+=v[k-w];for(let j=0;j<h;j++){let a=0;for(let i=0,k=j*w;i<w;i++,k++){a=(a+v[k])&65535;o[k]=(a-8000)*st}}return o}
async function mask(u,n){const b=await gun(u),m=n*n,c=b.slice(0,m),s=new Uint8Array(m);for(let j=0;j<n;j++){let a=0;for(let i=0,k=j*n;i<n;i++,k++){a=(a+b[m+k])&255;s[k]=a}}return[c,s]}
const r8=(d,n,near)=>{const t=new T.DataTexture(d,n,n,T.RedFormat);t.unpackAlignment=1;t.magFilter=near?T.NearestFilter:T.LinearFilter;t.minFilter=near?T.NearestFilter:T.LinearMipmapLinearFilter;t.generateMipmaps=!near;t.needsUpdate=true;return t};
// ---------- tiles ----------
export const G={ix:null,base:null,l1:new Map(),l2:new Map(),hi:null,ver:0,q:4096,onTile:null,R:null};
const key=(i,j)=>i+','+j;let has1=new Set(),has2=new Set();
export async function openMap(){G.ix=await(await fetch(url('index.json'))).json();has1=new Set(G.ix.l1.map(t=>key(...t)));has2=new Set(G.ix.l2.map(t=>key(...t)));
  const p=await pack('base'),m=p.meta,w=m.nx*64+1,h=m.nz*64+1;G.base={x0:m.x0,z0:m.z0,W:m.nx*m.s,H:m.nz*m.s,d:m.s/64,w,h,dem:await dem(p.raw('dem'),w,h),im:await bmp(p.raw('col')),wim:await bmp(p.raw('wat'))};G.base.tex=tex(G.base.im);G.base.wat=tex(G.base.wim,false);
  G.ix.air.push(...NAIR);for(const a of G.ix.air){const k=key(Math.floor(a.x/T2),Math.floor(a.z/T2));for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const q=key(Math.floor(a.x/T2)+i,Math.floor(a.z/T2)+j);(AIR.get(q)||AIR.set(q,[]).get(q)).push(a)}}}
const AIR=new Map(),busy=new Set();
async function load(l,i,j){const k=key(i,j),M=l===2?G.l2:G.l1,id=l+k;if(M.has(k)||busy.has(id))return M.get(k);busy.add(id);
  try{const p=l===2?await pack('t_'+i+'_'+j):await rowTile(i,j),S=l===2?T2:T1,n=l===2?1025:513,cn=l===2?2048:1024,q=l===2?G.q:1024;
    const[d,[c,s],im]=await Promise.all([dem(p.raw('dem'),n,n,p.meta.dq),mask(p.raw('msk'),cn),bmp(p.raw('col'),q===4096||l===1?0:q)]);
    const t={l,i,j,x0:i*S,z0:j*S,S,n,d:S/(n-1),dem:d,cls:c,sdf:s,cn,sk:l===2?4:64,col:tex(im,true,false,l===2?16:8),tc:r8(c,cn,true),ts:r8(s,cn,false),edge:[0,0,0,0],im};
    if(l===2)t.px=im.width;if(l===2)t.edge=[[-1,0],[1,0],[0,-1],[0,1]].map(([a,b])=>has2.has(key(i+a,j+b))?0:1);
    if(G.R)for(const x of[t.col,t.tc,t.ts])G.R.initTexture(x);{const th=document.createElement('canvas');th.width=th.height=l===2?512:1024;{const q=th.getContext('2d');q.imageSmoothingQuality='high';q.filter=l===2?'brightness(.74) saturate(1.1)':'none';q.drawImage(im,0,0,th.width,th.width);{const n=th.width,e=q.getImageData(0,0,n,n),d=e.data,st=cn/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=s[((y+.5)*st|0)*cn+((x+.5)*st|0)];if(v>126){const k=(y*n+x)*4,m=v>129?1:.5;d[k]+=(24-d[k])*m;d[k+1]+=(61-d[k+1])*m;d[k+2]+=(98-d[k+2])*m}}q.putImageData(e,0,0)}}t.im=th}im.close?.();M.set(k,t);G.ver++;G.onTile?.(t);return t}catch(e){console.warn('map tile',id,e.message)}finally{busy.delete(id)}}
const drop=(M,t)=>{M.delete(key(t.i,t.j));G.onDrop?.(t);t.col.dispose();t.tc.dispose();t.ts.dispose()};
// what should be in memory around a map position
export function stream(X,Z,alt){const w=[],r2=clamp(26000+alt*3,26000,60000),r1=clamp(170000+alt*12,170000,420000);
  const near=(S,r,H,l)=>{for(let j=Math.floor((Z-r)/S);j<=Math.floor((Z+r)/S);j++)for(let i=Math.floor((X-r)/S);i<=Math.floor((X+r)/S);i++){if(!H.has(key(i,j)))continue;const dx=Math.max(i*S-X,X-(i+1)*S,0),dz=Math.max(j*S-Z,Z-(j+1)*S,0),d=Math.hypot(dx,dz);if(d<r)w.push([d+(l===2?0:d>0?30000:-1),l,i,j])}};near(T1,r1,has1,1);near(T2,r2,has2,2);w.sort((a,b)=>a[0]-b[0]);
  const P=[];for(const[,l,i,j]of w)if(!(l===2?G.l2:G.l1).has(key(i,j))&&!busy.has(l+key(i,j))&&busy.size<3)P.push(load(l,i,j));
  const far=(M,S,r,max)=>{const L=[...M.values()].map(t=>[Math.hypot(t.x0+S/2-X,t.z0+S/2-Z),t]).sort((a,b)=>b[0]-a[0]);while(L.length>max){const[d,t]=L.shift();if(d>r)drop(M,t);else break}};far(G.l2,T2,120000,5);far(G.l1,T1,700000,5);
  hiPatch(X,Z,alt);return P}
export const wanted=async(X,Z,r=22000)=>{for(let k=0;k<12;k++){stream(X,Z,0);const need=[];for(const[S,H,M]of[[T1,has1,G.l1],[T2,has2,G.l2]])for(let j=Math.floor((Z-r)/S);j<=Math.floor((Z+r)/S);j++)for(let i=Math.floor((X-r)/S);i<=Math.floor((X+r)/S);i++)if(H.has(key(i,j))&&!M.has(key(i,j)))need.push(1);if(!need.length)return true;await new Promise(r=>setTimeout(r,k?350:60));while(busy.size)await new Promise(r=>setTimeout(r,60))}return false};
let hiB=null;async function hiPatch(X,Z,alt){if(alt>6500){return}let b=null,bd=1e9;for(const h of G.ix.hi){const d=Math.max(Math.abs(h.x+h.s/2-X),Math.abs(h.z+h.s/2-Z));if(d<h.s/2+7000&&d<bd){bd=d;b=h}}if(!b||hiB===b.id||G.hi?.id===b.id&&!hiB)return;if(G.hi&&G.hi.id!==b.id){const d=Math.max(Math.abs(G.hi.x+G.hi.s/2-X),Math.abs(G.hi.z+G.hi.s/2-Z));if(bd>d-500)return}if(hiB)return;hiB=b.id;try{const p=await pack('h_'+b.id),t=tex(await bmp(p.raw('col')),true,false,16);if(G.R)G.R.initTexture(t);G.hi?.tex.dispose();G.hi={...b,tex:t};G.onHi?.(G.hi)}catch(e){console.warn('patch',b.id,e.message)}finally{hiB=null}}
// ---------- height ----------
const cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
function cub(D,w,h,u,v){let i=Math.floor(u),j=Math.floor(v);const fu=u-i,fv=v-j,X=k=>k<0?0:k>=w?w-1:k,Y=k=>(k<0?0:k>=h?h-1:k)*w,a=X(i-1),b=X(i),c=X(i+1),d=X(i+2),p=Y(j-1),q=Y(j),r=Y(j+1),s=Y(j+2);return cr(cr(D[p+a],D[p+b],D[p+c],D[p+d],fu),cr(D[q+a],D[q+b],D[q+c],D[q+d],fu),cr(D[r+a],D[r+b],D[r+c],D[r+d],fu),cr(D[s+a],D[s+b],D[s+c],D[s+d],fu),fv)}
let noise=null;export const setNoise=f=>noise=f;
// Gullies and spurs. The data stops at about a hundred metres, so running water is imitated below that: stripes that follow the
// fall line of the real slope, drawn per cell and blended, with every finer set bending to the coarser one before it.
const EH=new Float32Array(131072);{let s=4242;for(let i=0;i<EH.length;i++){s=Math.imul(s^s>>>15,2246822519)+0x9E3779B9|0;EH[i]=((s^s>>>13)>>>0)/4294967296-.5}}
let eA=0,eX=0,eY=0;function ero(x,y,dx,dy){const i0=Math.floor(x),j0=Math.floor(y);let v=0,gx=0,wt=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const k=(((i0+i)&255)*256+((j0+j)&255))*2,px=x-i0-i-.5-EH[k]*.9,py=y-j0-j-.5-EH[k+1]*.9,d=px*px+py*py;if(d>2.2)continue;const w=Math.exp(-d*2.4),m=(px*dx+py*dy)*5.6;wt+=w;v+=Math.cos(m)*w;gx-=Math.sin(m)*w}wt=wt||1;eA=v/wt;eX=gx/wt*dx;eY=gx/wt*dy}
function erode(X,Z,gx,gz,st,k=1){const s=Math.hypot(gx,gz);if(s<.05)return 0;let dx=gx/s,dz=gz/s,h=0,L=560,A=Math.min(s,.9)*(s-.05)/s*L*.105*k;for(let o=0;o<4;o++){if(L<st*3.2)break;ero(X/L,Z/L,-dz,dx);h+=(eA-.35)*A;dx=dx+eX*.55;dz=dz+eY*.55;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;L*=.48;A*=.50;X+=4000.7;Z-=7000.3}return h}
let l2c=null,l1c=null;const find=(M,S,X,Z,c)=>{if(c&&X>=c.x0&&X<c.x0+S&&Z>=c.z0&&Z<c.z0+S&&M.get(key(c.i,c.j))===c)return c;return M.get(key(Math.floor(X/S),Math.floor(Z/S)))||null};
export const tile2=(X,Z)=>l2c=find(G.l2,T2,X,Z,l2c),tile1=(X,Z)=>l1c=find(G.l1,T1,X,Z,l1c);
const edgeW=(t,X,Z)=>{let w=1;const a=X-t.x0,b=Z-t.z0;if(t.edge[0])w=Math.min(w,sm(0,4500,a));if(t.edge[1])w=Math.min(w,sm(0,4500,T2-a));if(t.edge[2])w=Math.min(w,sm(0,4500,b));if(t.edge[3])w=Math.min(w,sm(0,4500,T2-b));return w};
function coarse(X,Z,st=0){const t=tile1(X,Z);let h,s;if(t){const u=(X-t.x0)/t.d,v=(Z-t.z0)/t.d;h=cub(t.dem,t.n,t.n,u,v);if(h>1){const e=1,D=t.dem,gx=(cub(D,t.n,t.n,u+.5,v)-cub(D,t.n,t.n,u-.5,v))/t.d,gz=(cub(D,t.n,t.n,u,v+.5)-cub(D,t.n,t.n,u,v-.5))/t.d,s=Math.min(1,Math.hypot(gx,gz)*3.2);if(s>.03&&noise)h=Math.max(.8,h+s*(150*noise(X/3100,Z/3100)+90*(.5-Math.abs(noise(X/1500+7,Z/1500))))+erode(X,Z,gx*1.7,gz*1.7,st,1.25))}return h}
  const B=G.base;if(!B)return-50;const u=(X-B.x0)/B.d,v=(Z-B.z0)/B.d;if(u<0||v<0||u>B.w-1||v>B.h-1)return-60;return cub(B.dem,B.w,B.h,u,v)}
// The Grand Canyon is cut through level beds of rock. The elevation data is too coarse to hold a cliff, so each bed gets the
// steepness it has in life: sheer limestone and sandstone, gentle shale. [thickness, steepness] from the river up
export const CN={x0:-22*65536,x1:-20*65536,z0:2*65536,z1:3*65536};
const BED=[[330,.95],[62,5],[120,.42],[95,1.3],[155,6],[95,.9],[45,3],[60,.7],[50,3.2],[60,.65],[95,.48],[105,6.5],[70,1],[95,4.5]],BT=(()=>{let o=0,i=0;const a=[],k=BED.reduce((s,b)=>s+b[0]/b[1],0),T=BED.reduce((s,b)=>s+b[0],0);for(const b of BED){a.push([i,o]);i+=b[0]/b[1]*T/k;o+=b[0]}a.push([i,o]);return a})();
export const bedY=(X,Z)=>695-(Z-150500)*.0205;
function beds(h,X,Z){const b=bedY(X,Z)+(noise?14*noise(X/900,Z/900):0),s=h-b,T=BT[BT.length-1][1];if(s<=0||s>=T)return h;for(let i=1;i<BT.length;i++)if(s<BT[i][0]){const p=BT[i-1],q=BT[i];return b+p[1]+(s-p[0])/(q[0]-p[0])*(q[1]-p[1])}return h}
export function landHeight(X,Z,st=0){const t=tile2(X,Z);let h;if(t){const u=(X-t.x0)/64,v=(Z-t.z0)/64;h=cub(t.dem,1025,1025,u,v);if(X>CN.x0&&X<CN.x1&&Z>CN.z0&&Z<CN.z1&&h>400){h+=noise?16*noise(X/140,Z/140)+30*(.4-Math.abs(noise(X/420,Z/420))):0;h=beds(h,X,Z)}else if(h>.7){const D=t.dem,i=clamp(Math.floor(u),0,1023),k=clamp(Math.floor(v),0,1023)*1025+i,s0=Math.hypot(D[k+1]-D[k],D[k+1025]-D[k])/64;if(s0>.035&&noise){const gx=(cub(D,1025,1025,u+1,v)-cub(D,1025,1025,u-1,v))/128,gz=(cub(D,1025,1025,u,v+1)-cub(D,1025,1025,u,v-1))/128;h=Math.max(.7,h+erode(X,Z,gx,gz,st)+Math.min(1,s0*1.25)*4*noise(X/61+3,Z/61))}}
    const w=edgeW(t,X,Z);if(w<1)h=h*w+coarse(X,Z,st)*(1-w)}else h=coarse(X,Z,st);
  return h}
// airfields are level, and runway ends built out over water stay solid
export function flatHeight(X,Z,h){const L=AIR.get(key(Math.floor(X/T2),Math.floor(Z/T2)));if(L)for(const a of L){const x=X-a.x,z=Z-a.z,b=a.bb,dx=Math.max(b[0]-x,x-b[2],0),dz=Math.max(b[1]-z,z-b[3],0),d=Math.hypot(dx,dz);if(d>2200)continue;if(h>-.2)h=h+(a.elev-h)*(1-sm(80,2200,d));if(d<60)for(const r of a.rw){const ux=r.b[0]-r.a[0],uz=r.b[1]-r.a[1],l=Math.hypot(ux,uz),px=x-r.a[0],pz=z-r.a[1],s=(px*ux+pz*uz)/l,c=(pz*ux-px*uz)/l;if(s>-70&&s<l+70&&Math.abs(c)<r.w/2+32){h=a.elev;break}}break}
  return h}
export const mapHeight=(X,Z,st=0)=>flatHeight(X,Z,landHeight(X,Z,st));
// land cover class under a point, 0 when unknown. Ocean 1, inland water 2
export function mapClass(X,Z){const t=tile2(X,Z);if(t){const i=Math.min(2047,(X-t.x0)>>5),j=Math.min(2047,(Z-t.z0)>>5);return t.cls[j*2048+i]}const c=tile1(X,Z);if(c){return c.cls[Math.min(1023,(Z-c.z0)>>9)*1024+Math.min(1023,(X-c.x0)>>9)]}return 0}
export function mapWater(X,Z){const t=tile2(X,Z)||tile1(X,Z);if(!t)return false;const k=t.S/t.cn,i=Math.min(t.cn-1,Math.floor((X-t.x0)/k)),j=Math.min(t.cn-1,Math.floor((Z-t.z0)/k));return t.sdf[j*t.cn+i]>128}
export const airNear=(X,Z,r=3500)=>{const L=AIR.get(key(Math.floor(X/T2),Math.floor(Z/T2)));if(!L)return null;let b=null,bd=r;for(const a of L){const d=Math.hypot(X-a.x,Z-a.z);if(d<bd){bd=d;b=a}}return b};

// pictures for the moving map, in game coordinates, coarse first
export function mapLayers(){const o=[],B=G.base;if(!B)return o;o.push({im:B.im,x:B.x0-ORG.x,z:B.z0-ORG.z,w:B.W,h:B.H,s:1e9});for(const M of[G.l1,G.l2])for(const t of M.values())o.push({im:t.im,x:t.x0-ORG.x,z:t.z0-ORG.z,w:t.S,h:t.S,s:t.S});return o}
