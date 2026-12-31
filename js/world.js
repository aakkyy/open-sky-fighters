// The free roam world drawn from the real map: terrain streaming, ocean, sky, clouds, trees. Airports, cities and ships live in scenery.js.
import {Suburbs} from './suburbs.js';
import * as T from 'three';
import {merge,crease,prim} from './models.js';
import {G,ORG,CN,bedY,T1,T2,openMap,pack,bmp,tex,stream,wanted,mapHeight,mapClass,mapWater,tile1,tile2,setNoise,airNear,url} from './geo.js';
import {NSITES,neoH,neoHit} from './neosite.js';
import {ATM,skyRad,sunLight,ambient} from './atmos.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// ---------- simplex noise ----------
const PERM=new Uint8Array(512),GX=new Float32Array(512),GY=new Float32Array(512);
{let s=20260713;const r=()=>(s=Math.imul(s^s>>>15,2246822519)+0x9E3779B9|0,((s^s>>>13)>>>0)/4294967296),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=r()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++){PERM[i]=p[i&255];const a=PERM[i]/256*6.28318;GX[i]=Math.cos(a);GY[i]=Math.sin(a)}}
const F2=.3660254037844386,G2=.21132486540518713;
export function noise(x,y){const s=(x+y)*F2,i=Math.floor(x+s),j=Math.floor(y+s),t=(i+j)*G2,x0=x-i+t,y0=y-j+t,a=x0>y0?1:0,b=1-a,x1=x0-a+G2,y1=y0-b+G2,x2=x0-1+2*G2,y2=y0-1+2*G2,ii=i&255,jj=j&255;let n=0,q,g;
  q=.5-x0*x0-y0*y0;if(q>0){g=PERM[ii+PERM[jj]];q*=q;n+=q*q*(GX[g]*x0+GY[g]*y0)}
  q=.5-x1*x1-y1*y1;if(q>0){g=PERM[ii+a+PERM[jj+b]];q*=q;n+=q*q*(GX[g]*x1+GY[g]*y1)}
  q=.5-x2*x2-y2*y2;if(q>0){g=PERM[ii+1+PERM[jj+1]];q*=q;n+=q*q*(GX[g]*x2+GY[g]*y2)}return n*98}
const fbm=(x,y,o)=>{let a=.5,s=0;for(let i=0;i<o;i++){s+=a*noise(x,y);x=x*2.03+17.1;y=y*2.03-9.7;a*=.5}return s};
const ridge=(x,y,o)=>{let a=.55,s=0,p=1;for(let i=0;i<o;i++){let n=1-Math.abs(noise(x,y));n*=n;s+=a*n*p;p=clamp(n*1.6,0,1);x=x*2.07+31.7;y=y*2.07+11.3;a*=.48}return s};
// ---------- shared light and sky ----------
export const U={fog:{value:new T.Vector4(0,1,0,0)},sun:{value:new T.Vector3(.4,.7,.3)},cSun:{value:new T.Color()},cAmb:{value:new T.Color()},cZen:{value:new T.Color()},cHor:{value:new T.Color()},cGlow:{value:new T.Color()},night:{value:0},time:{value:0},haze:{value:.85},alt:{value:0},tN:{value:null},tS:{value:null},cover:{value:.42},wind:{value:new T.Vector2()},cShade:{value:1},tDet:{value:null},shM:{value:null},shX:{value:new T.Matrix4()},shOn:{value:0},tR:{value:null},mR:{value:new T.Matrix4()},rOn:{value:0},tP:{value:null},tZ:{value:null},pT:{value:[]},pO:{value:[]},tH:{value:null},bed:{value:new T.Vector3()},trop:{value:0},cny:{value:new T.Vector4()},rH:{value:new T.Vector4(0,0,1,0)},gz:{value:0},gm:{value:0},jf:{value:0},lb:{value:0},jsM:{value:null},jsX:{value:new T.Matrix4()},jsK:{value:new T.Vector4()},jsP:{value:new T.Vector4(0,-9e4,0,8)},jsD:{value:new T.Vector2(0,1)},frP:{value:new T.Vector4(0,0,0,0)}};
export const SKY=ATM+`uniform sampler2D tS;uniform float jf,lb;uniform vec3 sun,cSun,cAmb,cZen,cHor,cGlow;uniform float night,time,haze,alt;
vec3 sky(vec3 d){float e=asin(clamp(d.y,-1.,1.));float v=.5+.5*sign(e)*sqrt(abs(e)*.63662);vec2 a=normalize(d.xz+vec2(1e-6,0.)),b=normalize(sun.xz+vec2(1e-6,0.));vec3 c=texture2D(tS,vec2(acos(clamp(dot(a,b),-1.,1.))*.31831,clamp(v,.004,.996))).rgb;return c+mix(vec3(.020,.028,.050),vec3(.0035,.0065,.016),clamp(d.y*2.5,0.,1.))*night;}
float avgD(float a,float b,float H){float d=b-a;return abs(d)<4.?exp(-a/H):H*(exp(-a/H)-exp(-b/H))/d;}
vec3 fogIt(vec3 c,vec3 dir,float dist,float y){float a=max(alt,0.),b=max(y,0.);vec3 tau=(BR*avgD(a,b,8000.)+BME*haze*avgD(a,b,1250.))*dist;vec3 T=exp(-tau);vec3 f=sky(normalize(vec3(dir.x,max(dir.y,.006),dir.z)));f=c*T+f*(1.-T);
// from very high up the horizon lies below eye level, so the light of the air on the way down is read from the real direction
float hi=smoothstep(1.4e4,4.2e4,a)*smoothstep(0.,-.05,dir.y);if(hi>0.)f=mix(f,c*T+sky(dir)*.84,hi);return f;}
`;
// jsK: 1/map size, metres of depth, metres across, strength
export const JS=`uniform sampler2D jsM;uniform mat4 jsX;uniform vec4 jsK,jsP;uniform vec2 jsD;
float jetSh(vec3 w){if(jsK.w<.01)return 1.;vec3 q=(jsX*vec4(w,1.)).xyz;vec2 e=abs(q.xy-.5);if(max(e.x,e.y)>.49||q.z<.3)return 1.;float far=max(q.z-.5,0.)*jsK.y,pen=max(jsK.x*1.3,.0052*far/jsK.z);float r=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy+jf*5.588238,vec2(.06711056,.00583715))));mat2 R=mat2(cos(r),-sin(r),sin(r),cos(r));float s=0.,z=min(q.z,.9999)-.0012;
 for(int i=0;i<10;i++){float a=float(i)*2.39996+.7;vec2 o=R*vec2(cos(a),sin(a))*sqrt((float(i)+.5)/10.)*pen;s+=step(z,unpackRGBAToDepth(texture2D(jsM,q.xy+o)));}return mix(1.,s*.1,jsK.w*(1.-smoothstep(.40,.49,max(e.x,e.y))));}
float jetAo(vec3 w){vec3 d=w-jsP.xyz;if(abs(d.y)>9.||dot(d.xz,d.xz)>900.)return 1.;vec2 q=vec2(d.x*jsD.y-d.z*jsD.x,d.x*jsD.x+d.z*jsD.y);float h=max(-d.y,0.);q/=vec2(jsP.w*.42+h*.5,jsP.w*.95+h*.5);return 1.-.62*exp(-dot(q,q)*1.6)*exp(-max(h-1.2,0.)*.35);}`;
// soft sun shadows with contact hardening: find the blocker, then widen the blur with distance from it
export const SHD=`
#include <packing>
uniform sampler2D shM;uniform mat4 shX;uniform float shOn;
float sunS0(vec3 w){if(shOn<.5)return 1.;vec3 q=(shX*vec4(w,1.)).xyz;vec2 e=abs(q.xy-.5);float edge=max(e.x,e.y);if(edge>.495||q.z>1.)return 1.;float r=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy+jf*5.588238,vec2(.06711056,.00583715))));mat2 R=mat2(cos(r),-sin(r),sin(r),cos(r));float z=q.z-.0009,b=0.,n=0.;
 for(int i=0;i<5;i++){float a=float(i)*2.39996;vec2 o=R*vec2(cos(a),sin(a))*sqrt((float(i)+.5)/5.)*.0042;float d=unpackRGBAToDepth(texture2D(shM,q.xy+o));if(d<z){b+=d;n++;}}if(n<.5)return 1.;float pen=clamp((z-b/n)*.55,.00055,.0046),s=0.;
 for(int i=0;i<9;i++){float a=float(i)*2.39996+.7;vec2 o=R*vec2(cos(a),sin(a))*sqrt((float(i)+.5)/9.)*pen;s+=step(z,unpackRGBAToDepth(texture2D(shM,q.xy+o)));}return mix(s/9.,1.,smoothstep(.42,.495,edge));}
${JS}
float sunSh(vec3 w){return min(sunS0(w),jetSh(w));}
uniform vec4 frP;vec3 fireL(vec3 w,vec3 N){if(frP.w<.01)return vec3(0.);vec3 d=frP.xyz-w;float l2=dot(d,d);return vec3(1.,.44,.13)*frP.w*max(dot(N,d)/sqrt(l2),0.)/(l2+25.);}
float ggx(vec3 N,vec3 V,vec3 L,float a){a*=a;vec3 H=normalize(V+L);float nh=max(dot(N,H),0.),nl=max(dot(N,L),0.),nv=max(dot(N,V),.05),d=nh*nh*(a*a-1.)+1.,D=a*a/(3.14159*d*d),k=a*.5,F=.04+.96*pow(1.-max(dot(H,V),0.),5.);return D*F*nl/(4.*(nl*(1.-k)+k)*(nv*(1.-k)+k))*3.14159;}
`;
export const SHU=()=>pick('shM','shX','shOn','tDet');
export const TAIL=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
function noiseTex(){const N=512,d=new Uint8Array(N*N*4),wrap=(x,y,f,o,sd)=>{let a=.5,s=0;for(let i=0;i<o;i++){const u=x/N*f,v=y/N*f,k=6.28318/ f;s+=a*tile(u,v,f,sd+i*13);f*=2;a*=.5}return s};
  const lat=(i,j,f,s)=>PERM[(PERM[((i%f+f)%f+s)&255]+((j%f+f)%f)*7+s)&255]/255*2-1;
  const tile=(u,v,f,s)=>{const i=Math.floor(u),j=Math.floor(v),x=u-i,y=v-j,a=x*x*(3-2*x),b=y*y*(3-2*y);return lerp(lerp(lat(i,j,f,s),lat(i+1,j,f,s),a),lerp(lat(i,j+1,f,s),lat(i+1,j+1,f,s),a),b)};
  const pts=[];for(let i=0;i<28*28;i++)pts.push([(i%28+PERM[i&255]/255)/28,((i/28|0)+PERM[(i*7+3)&255]/255)/28]);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=(y*N+x)*4;d[o]=clamp(128+128*wrap(x,y,4,6,1),0,255);d[o+1]=clamp(128+128*wrap(x,y,16,4,50),0,255);
    let m=9;const cx=x/N*28|0,cy=y/N*28|0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const q=pts[((cy+j+28)%28)*28+(cx+i+28)%28];let dx=Math.abs(q[0]-x/N),dy=Math.abs(q[1]-y/N);dx=Math.min(dx,1-dx);dy=Math.min(dy,1-dy);m=Math.min(m,dx*dx+dy*dy)}d[o+2]=clamp(Math.sqrt(m)*28*230,0,255);d[o+3]=clamp(128+128*wrap(x,y,64,2,90),0,255)}
  tNd=d;const t=new T.DataTexture(d,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
// tiling 3D noise for the raymarched clouds: r = billowy base, g = fine worley
let N3=null,N3d=null;export const N3S=64;export function noise3(){if(N3)return N3;const N=N3S,d=N3d=new Uint8Array(N*N*N*4);let s=9;const r=()=>(s=(s*48271)%2147483647)/2147483647;const W=[5,10,20].map(f=>{const p=new Float32Array(f*f*f*3);for(let i=0;i<p.length;i++)p[i]=r();return[f,p]});
  const wor=([f,P],x,y,z)=>{x*=f;y*=f;z*=f;const i=x|0,j=y|0,k=z|0;let m=9;for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const o=(((k+c+f)%f)*f*f+((j+b+f)%f)*f+(i+a+f)%f)*3,dx=i+a+P[o]-x,dy=j+b+P[o+1]-y,dz=k+c+P[o+2]-z,q=dx*dx+dy*dy+dz*dz;if(q<m)m=q}return 1-Math.min(1,Math.sqrt(m))};
  const L=[4,8,16].map(f=>{const p=new Float32Array(f*f*f);for(let i=0;i<p.length;i++)p[i]=r();return[f,p]}),val=([f,P],x,y,z)=>{x*=f;y*=f;z*=f;const i=x|0,j=y|0,k=z|0;let u=x-i,v=y-j,w=z-k;u*=u*(3-2*u);v*=v*(3-2*v);w*=w*(3-2*w);const g=(a,b,c)=>P[((k+c)%f)*f*f+((j+b)%f)*f+(i+a)%f];return lerp(lerp(lerp(g(0,0,0),g(1,0,0),u),lerp(g(0,1,0),g(1,1,0),u),v),lerp(lerp(g(0,0,1),g(1,0,1),u),lerp(g(0,1,1),g(1,1,1),u),v),w)};
  let o=0;for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i/N,y=j/N,z=k/N,a=wor(W[0],x,y,z),b=wor(W[1],x,y,z),c=wor(W[2],x,y,z),p=val(L[0],x,y,z)*.55+val(L[1],x,y,z)*.3+val(L[2],x,y,z)*.15,w=a*.62+b*.26+c*.12;d[o++]=clamp((p*.42+w*.66-.12)*1.18,0,1)*255;d[o++]=clamp((b*.55+c*.45)*1.25-.1,0,1)*255;d[o++]=0;d[o++]=255}
  const t=new T.Data3DTexture(d,N,N,N);t.format=T.RGBAFormat;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return N3=t}
// tiling ground detail: cracked and pitted height turned into normal, roughness and cavity
function detailTex(){const N=512,h=new Float32Array(N*N),F=16,pt=[];let s=77;const r=()=>(s=(s*48271)%2147483647)/2147483647;for(let i=0;i<F*F;i++)pt.push(r(),r());const L=[8,16,32,64,128].map(f=>{const a=new Float32Array(f*f);for(let i=0;i<a.length;i++)a[i]=r();return[f,a]});
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0,am=.5;for(const[f,a]of L){const u=x/N*f,w=y/N*f,i=u|0,j=w|0;let p=u-i,q=w-j;p*=p*(3-2*p);q*=q*(3-2*q);const g=(b,c)=>a[((j+c)%f)*f+(i+b)%f];v+=am*lerp(lerp(g(0,0),g(1,0),p),lerp(g(0,1),g(1,1),p),q);am*=.56}const u=x/N*F,w=y/N*F,i=u|0,j=w|0;let a=9,b=9;for(let c=-1;c<2;c++)for(let d=-1;d<2;d++){const o=(((j+c+F)%F)*F+(i+d+F)%F)*2,dx=i+d+pt[o]-u,dy=j+c+pt[o+1]-w,q=dx*dx+dy*dy;if(q<a){b=a;a=q}else if(q<b)b=q}const e=Math.sqrt(b)-Math.sqrt(a);h[y*N+x]=v*.75+Math.min(.22,e*.55)}
  const d=new Uint8Array(N*N*4),H=(x,y)=>h[((y+N)%N)*N+(x+N)%N];for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=(y*N+x)*4,c=H(x,y),dx=(H(x-1,y)-H(x+1,y))*5,dy=(H(x,y-1)-H(x,y+1))*5,l=1/Math.sqrt(1+dx*dx+dy*dy),m=(H(x-3,y)+H(x+3,y)+H(x,y-3)+H(x,y+3))/4;d[o]=clamp(dx*l*.5+.5,0,1)*255;d[o+1]=clamp(dy*l*.5+.5,0,1)*255;d[o+2]=clamp(.55+(c-.7)*1.2,0,1)*255;d[o+3]=clamp(1-(m-c)*7,.15,1)*255}
  const t=new T.DataTexture(d,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
// same cloud shape on the CPU, used to fog the aircraft when it flies inside one
let tNd=null;export function cloudAt(x,y,z){const B=1500,Tt=4300,h=(y-B)/(Tt-B),cv=U.cover.value;if(h<0||h>1||cv<.01||!N3d||!tNd)return 0;x+=U.wind.value.x;z+=U.wind.value.y;const s2=(u,v,c)=>tNd[((Math.floor(((v%1)+1)%1*512)*512+Math.floor(((u%1)+1)%1*512))*4)+c]/255,rm=(v,a,b)=>clamp((v-a)/(b-a),0,1),w=s2(x/65536,z/65536,0)*.62+s2(x/16384+.37,z/16384+.37,1)*.38,c=rm(w,.665-cv*.42,.80-cv*.26);if(c<=.01)return 0;const tp=.28+.72*c,hg=sm(0,.1,h)*(1-sm(tp*.45,tp,h)),N=N3S,g=q=>Math.floor((((q%1)+1)%1)*N),n=N3d[(g(z/8192)*N*N+g(y/5200)*N+g(x/8192))*4]/255;return rm(n*hg,1-c*.92,1)}
const pick=(...k)=>Object.fromEntries(k.map(n=>[n,U[n]]));
export const JSH=()=>pick('frP','jsM','jsX','jsK','jsP','jsD','jf');
export const LIT=()=>pick('jsM','jsX','jsK','jsP','jsD','sun','cSun','cAmb','cZen','cHor','cGlow','night','time','haze','alt','tN','tS','jf','lb');

export const LITV=`varying vec3 vW,vN,vD;varying float vL;`;
function digitTex(){const c=document.createElement('canvas');c.width=1024;c.height=64;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,64);g.fillStyle='#fff';g.font='bold 62px Arial, sans-serif';g.textAlign='center';'0123456789LCR'.split('').forEach((q,i)=>g.fillText(q,32+i*64,55));const t=new T.CanvasTexture(c);t.anisotropy=8;return t}
let dTex=null;

export const paveMat=(kind,s={})=>new T.ShaderMaterial({uniforms:{...LIT(),...SHU(),gz:U.gz,tD:{value:dTex||=digitTex()},L:{value:s.len||1},W:{value:s.w||48},num:{value:s.num||new T.Vector4()},let2:{value:s.let||new T.Vector2(-1,-1)},dis:{value:s.dis||new T.Vector2()},cc:{value:s.con?1:0},col:{value:new T.Color(s.color||'#fff')},dash:{value:s.dash||0}},
  vertexShader:`${kind===3?'attribute float run;varying float vR;':''}varying vec2 q;uniform float gz;${LITV}void main(){q=uv;${kind===3?'vR=run;':''}vec3 p=position;vec4 m=modelViewMatrix*vec4(p,1.);float d=length(m.xyz);${BEND}vD=(vec4(m.xyz,0.)*viewMatrix).xyz;vL=d;vW=(modelMatrix*vec4(p,1.)).xyz;vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*m;gl_Position.z+=projectionMatrix[3][2]*${kind===0?'.0026':kind===3?(s.po===-5?'.0021':'.0031'):kind===2?'.0012':'.0016'};${LIFT}}`,
  fragmentShader:SKY+SHD+`uniform sampler2D tN,tD,tDet;uniform float L,W,cc,dash;uniform vec4 num;uniform vec2 let2,dis;uniform vec3 col;varying vec2 q;${kind===3?'varying float vR;':''}${LITV}
  float bx(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;vec2 w=fwidth(p)*.7+.001;vec2 s=1.-smoothstep(-w,w,d);return s.x*s.y;}
  void main(){vec2 p=vW.xz;vec4 n=texture2D(tN,p/16.),n2=texture2D(tN,p/128.),n5=texture2D(tN,p/1024.);vec3 c;float nr=1.-smoothstep(80.,500.,vL);
  vec3 asp=vec3(.070,.070,.071)*(.80+.30*n.r+.35*n2.g+.25*n5.r),con=vec3(.190,.185,.172)*(.80+.20*n.r+.22*n2.g+.2*n5.r);{vec2 f=abs(fract(p/7.62)-.5);con*=1.-.20*smoothstep(.484,.496,max(f.x,f.y))*nr;float cr=(1.-smoothstep(.0,.035,abs(texture2D(tN,p/32.).r-.5)))*nr;asp*=1.-.28*cr;asp=mix(asp,asp*.6,smoothstep(.62,.72,texture2D(tN,p/64.+.3).g)*.5);}
  ${kind===0?`vec2 m=vec2((q.x-.5)*W,(q.y-.5)*L);float e0=L*.5-abs(m.y),sd=sign(m.y);float ds=sd>0.?dis.x:dis.y;float e=e0-ds;vec2 u=vec2(m.x*sd*-1.,e);
   c=mix(asp,con,cc);c*=1.-.62*exp(-pow((e-430.)/300.,2.))*exp(-pow(u.x/(W*.16),2.))*(.55+.65*n.g);c*=1.-.16*exp(-pow(u.x/(W*.10),2.))*(.6+.6*n2.r);{vec2 s=vec2(p.x+p.y*.0,0.);c*=1.-.10*step(.6,fract(m.y/7.62+n2.r*.1))*.3;}
   float w=0.;w+=bx(vec2(abs(u.x),e0),vec2(W*.5-1.4,L*.25),vec2(.45,L*.25-6.));w+=bx(vec2(u.x,mod(e,60.96)),vec2(0.,30.),vec2(.45,18.))*step(125.,e);
   float sn=floor(W/7.6);for(int i=0;i<8;i++){if(float(i)>=sn)break;w+=bx(vec2(abs(u.x),e),vec2(2.6+float(i)*3.5,24.),vec2(.88,22.))*step(2.6+float(i)*3.5,W*.5-2.6);}
   w+=bx(vec2(abs(u.x),e),vec2(9.8,320.),vec2(3.3,22.5));for(int i=0;i<3;i++){w+=bx(vec2(abs(u.x),e),vec2(9.+float(i)*2.6,152.),vec2(.9,11.4));if(i<2){w+=bx(vec2(abs(u.x),e),vec2(9.+float(i)*2.6,457.),vec2(.9,11.4));}if(i<1){w+=bx(vec2(abs(u.x),e),vec2(9.,610.),vec2(.9,11.4));w+=bx(vec2(abs(u.x),e),vec2(9.,762.),vec2(.9,11.4));}}
   vec2 lt=sd>0.?vec2(num.x,num.y):vec2(num.z,num.w);float le=sd>0.?let2.x:let2.y;float yo=le>=0.?82.:58.;
   vec2 g=vec2((u.x+8.)/16.,(e-yo)/18.);if(g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.){float k=floor(g.x*2.);float d=k<.5?lt.x:lt.y;vec2 f=vec2(fract(g.x*2.),g.y);if(lt.x<.5){d=lt.y;f.x=g.x*2.-.5;}if(f.x>0.&&f.x<1.)w+=texture2D(tD,vec2((d+f.x*.8+.1)/16.,f.y)).r;}
   if(le>=0.){vec2 g2=vec2((u.x+4.)/8.,(e-56.)/18.);if(g2.x>0.&&g2.x<1.&&g2.y>0.&&g2.y<1.)w+=texture2D(tD,vec2((le+g2.x*.8+.1)/16.,g2.y)).r;}
   if(ds>30.&&e<0.){w+=bx(vec2(u.x,mod(-e,61.)),vec2(0.,24.),vec2(.45,12.));float a=mod(-e,61.);w+=step(abs(abs(u.x)-(a-8.)*.32),.55)*step(6.,a)*step(a,20.);w+=bx(vec2(u.x,e),vec2(0.,-1.),vec2(W*.5-2.,1.));}
   c=mix(c,vec3(.70),clamp(w,0.,1.)*(.62+.42*n.r));`:kind===3?`if(dash>.5&&fract(vR/1.8)>.55)discard;c=col*(.62+.5*n.r)*(.85+.3*n2.g);`:kind===2?`c=mix(asp,con,cc)*vec3(1.05,1.0,.92)*1.25;`:`c=mix(asp,con,cc);`}
  vec4 dt=mix(texture2D(tDet,p/4.),texture2D(tDet,p/32.),.4);vec3 V=-normalize(vD);float k5=1.-smoothstep(40.,500.,vL);vec3 Nn=normalize(vec3((dt.r-.5)*.5*k5,1.,(dt.g-.5)*.5*k5));float ss=sunSh(vW+vec3(0.,.2,0.));float ro=mix(.52,.8,dt.b)-.12*n2.g;c*=mix(1.,dt.a,.4*(1.-smoothstep(60.,700.,vL)));vec3 rfl=sky(reflect(-V,Nn)*vec3(1.,1.,1.))*(.02+.30*pow(1.-max(V.y,0.),5.))*(1.-ro*.6);{float ja=jetAo(vW);rfl*=ja;c=c*(cSun*max(dot(Nn,sun),0.)*.95*ss+(cAmb*1.62+cSun*.055)*ja+fireL(vW,Nn))+cSun*ss*ggx(Nn,V,sun,ro)*.6+rfl;}c+=vec3(1.,.8,.55)*night*.014;c=fogIt(c,normalize(vD),vL,vW.y);gl_FragColor=vec4(c,1.);${TAIL}}`});
// little lamps that keep a minimum size on screen
export function lampMat(){return new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...LIT(),fog:U.fog,px:{value:1}},vertexShader:`attribute vec3 color;attribute float sz;uniform float px,night,haze;uniform vec4 fog;varying vec3 c;void main(){vec4 m=modelViewMatrix*vec4(position,1.);${BEND}float d=-m.z;c=color*(fog.x>0.?mix(9.,4.,night):mix(sz>2.?3.2:.13,2.6,night))*exp(-d*haze*3.5e-5)*min(1.,pow(4500./max(d,1.),3.));m.z+=min(d*.02,30.);gl_Position=projectionMatrix*m;gl_PointSize=px*clamp(sz*520./max(d,1.),mix(1.5+sz*.35,2.2+sz*.9,night),22.);}`,fragmentShader:`varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.0,1.,r));gl_FragColor=vec4(c*(a*a*.9+(1.-smoothstep(.1,.45,r))),a);}`})}
export function lamps(list,mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(list.flatMap(l=>l.slice(0,3)),3));g.setAttribute('color',new T.Float32BufferAttribute(list.flatMap(l=>l[3]),3));g.setAttribute('sz',new T.Float32BufferAttribute(list.map(l=>l[4]||1),1));return new T.Points(g,mat)}
export const colored=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++){a[i*3]=k.r;a[i*3+1]=k.g;a[i*3+2]=k.b}g.setAttribute('color',new T.BufferAttribute(a,3));return g};
export function mergeC(l){const g=merge(l);const a=new Float32Array(g.attributes.position.count*3);let o=0;for(const x of l){a.set(x.attributes.color.array,o);o+=x.attributes.color.array.length}g.setAttribute('color',new T.BufferAttribute(a,3));return g}
export const solidMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:.08,side:T.DoubleSide});
export const box=(w,h,d,x,y,z,c,ry=0)=>colored(crease(prim(new T.BoxGeometry(w,h,d),x,y+h/2,z,0,ry)),c);

// the ground bends away with the curve of the Earth
// with streamed city ground underneath, the game's own runways, markings and water are pulled a little towards the eye in depth only
export const LIFT='if(gz>0.){float l9=length(m.xyz),f9=min(.5,(gz+l9*l9*6e-8)/max(l9,.01));gl_Position.z+=projectionMatrix[3][2]*f9/(1.-f9);}';
export const BEND='m.xyz-=(viewMatrix*vec4(0.,dot(m.xyz,m.xyz)*7.848e-8,0.,0.)).xyz;';
export function bend(mat){const f=mat.onBeforeCompile;mat.onBeforeCompile=(q,r)=>{f?.call(mat,q,r);q.vertexShader=q.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nmvPosition.xyz-=(viewMatrix*vec4(0.,dot(mvPosition.xyz,mvPosition.xyz)*7.848e-8,0.,0.)).xyz;gl_Position=projectionMatrix*mvPosition;\n{vec4 q8=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq8=instanceMatrix*q8;\n#endif\nvJw=(modelMatrix*q8).xyz;}');if(q.fragmentShader.includes('#include <packing>')&&q.fragmentShader.includes('#include <aomap_fragment>')){Object.assign(q.uniforms,JSH());q.vertexShader='varying vec3 vJw;\n'+q.vertexShader;q.fragmentShader='varying vec3 vJw;uniform float jf;\n'+q.fragmentShader.replace('#include <packing>','#include <packing>\n'+JS).replace('#include <aomap_fragment>','#include <aomap_fragment>\n{float j1=jetSh(vJw),j2=jetAo(vJw);reflectedLight.directDiffuse*=j1;reflectedLight.directSpecular*=j1;reflectedLight.indirectDiffuse*=j2;reflectedLight.indirectSpecular*=j2;}')}else q.vertexShader='varying vec3 vJw;\n'+q.vertexShader};return mat}
const TV=`attribute float aH;uniform float gz;varying vec3 vW,vN,vD;varying float vH,vL;
  void main(){vec4 m=modelViewMatrix*vec4(position,1.);${BEND}vD=(vec4(m.xyz,0.)*viewMatrix).xyz;vL=length(m.xyz);vW=(modelMatrix*vec4(position,1.)).xyz;vN=normal;vH=aH;gl_Position=projectionMatrix*m;${LIFT}}`;
const TF=SKY+SHD+`precision highp sampler2DArray;uniform sampler2D tN,tDet,tR,tC,tK,tW,tC1,tH,tZ;uniform sampler2DArray tP;uniform vec3 bed;uniform vec4 cny;uniform vec4 rect,rect1,edge,rH,pT[27],pO[27];uniform float lvl,cn,sk,cover,rOn,trop,gm;uniform mat4 mR;uniform vec2 wind;varying vec3 vW,vN,vD;varying float vH,vL;
  float shd(vec3 w){vec2 p=w.xz+sun.xz/max(sun.y,.12)*(2100.-w.y)+wind;float a=texture2D(tN,p/65536.).r*.62+texture2D(tN,p/16384.+.37).g*.38;float c=clamp((a-(.665-cover*.42))/(.135+cover*.16),0.,1.);c*=smoothstep(.30,.62,texture2D(tN,p/4096.).r*.6+texture2D(tN,p/2048.).g*.4+c*.25);return 1.-.62*c*step(.01,cover)*(1.-night);}
  vec4 flowTex(sampler2D t,vec2 uv,vec2 f,float k){float a=fract(time*.11),b=fract(a+.5);return mix(texture2D(t,uv-f*a*k),texture2D(t,uv+.37-f*b*k),abs(a-.5)*2.);}
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
  void main(){vec3 D=normalize(vD);vec2 p=vW.xz;vec2 dx=dFdx(p),dy=dFdy(p);float fw=max(length(dx),length(dy));vec2 uC=(p-rect.xy)*rect.z;
  vec4 n1=texture2D(tN,p/8192.),n2=texture2D(tN,p/1024.),n3=texture2D(tN,p/128.),n4=texture2D(tN,p/16.);
  float sd=shd(vW);float near=1.-smoothstep(500.,5000.,vL),vnear=1.-smoothstep(60.,700.,vL);vec3 c,em=vec3(0.);
  float wt=(texture2D(tW,uC).r*255.-128.)*sk;if(lvl<.5)wt=(texture2D(tW,uC).r-.5)*4000.;
  if(gm>.5&&wt<(lvl>1.5?26.+34.*fract(52.9829189*fract(dot(gl_FragCoord.xy+jf*5.588238,vec2(.06711056,.00583715)))):900.))discard;
  if(wt>0.){
    float sea=(1.-smoothstep(-.1,.9,vH));float dep=mix(min(wt*.03,22.),max(-vH,0.)*.4+min(wt*.022,30.),sea);float fl=1.-smoothstep(2000.,26000.,vL);
    vec2 fwd=vec2(.55,.28)*mix(.35,1.,sea);vec2 pr=vec2(p.y,-p.x),pq=vec2(p.x+p.y,p.y-p.x)*.5;float calm=(.45+.9*smoothstep(.30,.70,texture2D(tN,p/4096.+time*.0006).r))*mix(.42,1.,sea);
    vec2 pa=vec2(p.x*.825+p.y*.565,p.y*.825-p.x*.565),pb=vec2(p.x*.940-p.y*.342,p.y*.940+p.x*.342);float fz=smoothstep(4500.,13000.,vL),fq=1.-.75*smoothstep(500.,2600.,vL)-.25*smoothstep(3000.,8000.,vL);vec2 w=(mix(texture2D(tN,pa/1327.+time*.0017).rg,texture2D(tN,pa/7310.+time*.0004).rg,fz)+mix(texture2D(tN,pb/573.+vec2(time*.008,time*.0045)).gr,texture2D(tN,pb/3190.+time*.0009).gr,fz)*.9+flowTex(tN,pq/128.,fwd,.32).rg*fq+flowTex(tN,p/32.,fwd,1.0).gr*.7*(1.-smoothstep(150.,900.,vL))+flowTex(tN,pr/8.,fwd,3.2).ga*.6*vnear);w-=vec2(.95+.5*fq+.35*(1.-smoothstep(150.,900.,vL))+.3*vnear);w*=calm*(1.-.9*smoothstep(9000.,30000.,vL));
    vec3 N=normalize(vec3(w.x*.34*(fl*.85+.15),1.,w.y*.34*(fl*.85+.15)));
    float F=.03+.97*pow(1.-max(dot(-D,N),0.),5.);F=min(F,.82);
    vec3 R=reflect(D,N);R.y=abs(R.y)+.02;vec3 rf=sky(normalize(R));if(rOn>.5&&vL<4500.){vec4 q=mR*vec4(vW,1.);vec4 rc=texture2D(tR,q.xy/q.w+N.xz*vec2(.10,.16)*clamp(60./vL+.25,.0,1.));rf=mix(rf,min(rc.rgb,vec3(12.)),clamp(rc.a,0.,1.)*(1.-smoothstep(2500.,4500.,vL)));}
    vec3 deep=mix(mix(vec3(.010,.034,.046),vec3(.013,.046,.056),n1.r),mix(vec3(.010,.045,.070),vec3(.014,.066,.092),n1.r),trop);deep=mix(vec3(.022,.044,.040),deep,sea);
    vec3 sh=mix(mix(vec3(.075,.085,.055),mix(vec3(.045,.090,.080),vec3(.05,.26,.28),trop),sea),deep,1.-exp(-dep*mix(.16,.09,trop)));sh=mix(mix(vec3(.13,.115,.075),mix(vec3(.17,.16,.115),vec3(.36,.36,.26),trop),sea),sh,1.-exp(-dep*.8));
    float ca=0.;if(dep<9.&&vL<2000.){vec2 cp=p+D.xz/max(-D.y,.15)*dep*.6;float c1=flowTex(tN,cp/16.,fwd,.9).b,c2=texture2D(tN,cp/16.+vec2(-time*.035,time*.026)).b;ca=pow(clamp(min(c1,c2)*1.55,0.,1.4),4.)*exp(-dep*.25)*smoothstep(.1,1.2,dep)*(1.-smoothstep(1100.,2000.,vL))*sea;sh*=1.+ca*2.4*sd;}
    sd*=sunSh(vW);vec3 lit=cSun*max(sun.y,0.)*.55*sd+cAmb*1.1;c=mix(sh*lit,rf,F);float crest=clamp((w.x+w.y)*1.4+.35,0.,1.);c+=vec3(.02,.30,.27)*cSun*pow(clamp(dot(D,normalize(vec3(sun.x,.12,sun.z)))*.5+.5,0.,1.),5.)*crest*(1.-F)*.30*sd*step(0.,sun.y)*sea;
    float sp=pow(max(dot(normalize(R),sun),0.),mix(64.,420.,fl));c+=cSun*sp*sd*mix(.42,5.,fl*fl)*step(0.,sun.y);
    float foam=(1.-smoothstep(2.,26.,wt+n3.g*18.-9.))*smoothstep(.42,.62,n3.g+.18*sin(wt*.30-time*1.1))*step(1.5,lvl);foam+=smoothstep(.66,.80,texture2D(tN,p/256.+time*.004).g)*smoothstep(.48,.68,n2.r)*smoothstep(.50,.66,texture2D(tN,p/23.+time*.011).r*.55+texture2D(tN,p.yx/7.1-time*.02).g*.45)*.75*near;c=mix(c,vec3(.85)*lit,clamp(foam*sea,0.,.9));
  }else{
    vec3 b=texture2D(tC,uC).rgb;float mp=rect.w,hk=0.;
    if(lvl>1.5){float w=1.;vec2 e=uC*65536.;vec2 e2=65536.-e;w=min(w,mix(1.,smoothstep(0.,4500.,e.x),edge.x));w=min(w,mix(1.,smoothstep(0.,4500.,e2.x),edge.y));w=min(w,mix(1.,smoothstep(0.,4500.,e.y),edge.z));w=min(w,mix(1.,smoothstep(0.,4500.,e2.y),edge.w));if(w<1.)b=mix(texture2D(tC1,(p-rect1.xy)*rect1.z).rgb,b,w);}
    if(rH.w>.5){vec2 h=(p-rH.xy)*rH.z;vec2 q=min(h,1.-h);hk=smoothstep(0.,.05,min(q.x,q.y));if(hk>0.){b=mix(b,textureGrad(tH,h,dx*rH.z,dy*rH.z).rgb,hk);mp=mix(mp,4.,step(.5,hk));}}
    vec3 N=normalize(vN);float cav=1.,rg=.92;int cl=int(texture2D(tK,uC+(lvl>1.5?(n3.rg-.5)*46.:((n1.rg-.5)*900.+(n2.rg-.5)*900.+(n3.rg-.5)*240.)*step(.5,lvl))*rect.z).r*255.+.5);
    // aerial photo detail finer than the baked colour, aligned with it so nothing slides or doubles
    float fg=sqrt(length(dx)*length(dy));float nk=(1.-smoothstep(mp*.22,mp*.9,fg))*step(.5,lvl);if(nk>0.&&cl>2&&cl<27){vec4 a=pT[cl],o=pO[cl];if(a.y>1.){float mk=smoothstep(.42,.58,texture2D(tZ,(p/32.+.5)/512.).r);
      vec2 ua=p/a.y+o.xy,ub=vec2(p.y,-p.x)/a.w+o.zw;vec2 bx=vec2(dx.y,-dx.x),by=vec2(dy.y,-dy.x);
      vec3 f=mix(textureGrad(tP,vec3(ua,a.x),dx/a.y,dy/a.y).rgb,textureGrad(tP,vec3(ub,a.z),bx/a.w,by/a.w).rgb,mk);
      vec3 g=mix(textureLod(tP,vec3(ua,a.x),log2(mp*1024./a.y)).rgb,textureLod(tP,vec3(ub,a.z),log2(mp*1024./a.w)).rgb,mk);if(cl==11||cl==12){const vec3 L3=vec3(.3,.6,.1);f=vec3(dot(f,L3));g=vec3(dot(g,L3));}float ubn=step(float(cl),7.5);b*=mix(vec3(1.),clamp(f/max(g,.012),mix(.45,.55,ubn),mix(2.1,1.75,ubn)),nk*mix(1.,.72,ubn));}}
    if(cl==23){float g=dot(b,vec3(.3,.6,.1));vec3 gr=mix(vec3(.105,.125,.050),vec3(.185,.165,.095),smoothstep(.35,.70,n2.r*.6+n3.g*.4))*(.7+.6*n4.r)*(.92+.08*sin(p.x*.35+p.y*.12));b=mix(b*.8,gr,.72);}if(cl==13||cl==14||cl==26)b=mix(vec3(dot(b,vec3(.3,.6,.1))),b,.66);if((cl==11||cl==12)&&lvl>.5){float g=dot(b,vec3(.3,.6,.1));vec3 fo=(cl==12?vec3(.62,1.10,.62):vec3(.80,1.12,.42))*(.018+g*.62)*(.85+.3*n2.g);b=mix(b,fo,.72*(1.-smoothstep(.30,.50,min(b.r,b.b))));}
    if(lvl<1.5&&lvl>.5&&(cl==15||cl==16||cl==17||cl==14)){vec2 q0=p/804.672,i0=floor(q0),f0=fract(q0)-.5;float a0=min(1.,fw/804.672*1.4),hh0=hash(i0),h1=hash(i0+71.3),west=smoothstep(-900000.,-300000.,-(p.x-cny.x+${(-22*65536).toFixed(1)}));
      vec3 fc=mix(vec3(.75,.95,.55),vec3(1.32,1.16,.86),step(.45,hh0));fc=mix(fc,vec3(.72,.70,.66),step(.86,hh0));fc*=.86+.28*h1;float hf=step(.5,h1);vec2 g0=hf>.5?vec2(fract(q0.x*2.)-.5,f0.y):vec2(f0.x,fract(q0.y*2.)-.5);fc*=mix(1.,.90+.2*hash(floor(q0*(hf>.5?vec2(2.,1.):vec2(1.,2.)))+3.),1.-a0);
      float R0c=length(f0),piv=step(.52,h1)*step(cl==15?.35:.5,hash(i0+9.7))*west;float disk=1.-smoothstep(.475-a0*.05,.485+a0*.05,R0c);vec3 pc=mix(vec3(.46,.78,.34),vec3(.80,.92,.52),step(.5,hash(i0+5.1)));pc=mix(pc,vec3(1.25,1.08,.80),step(.72,hash(i0+15.1)));fc=mix(fc,mix(vec3(1.15,1.05,.86),pc,disk),piv);
      vec2 rd=abs(fract(p/1609.344+.5)-.5)*1609.344;float r1=1.-smoothstep(4.,9.+fw*1.2,min(rd.x,rd.y));float ew=1.-smoothstep(3.,10.+fw,min((.5-abs(g0.x))*(hf>.5?402.:804.),(.5-abs(g0.y))*(hf>.5?804.:402.)));float kk=cl==14?.35:.85;b*=mix(vec3(1.),fc,kk*(1.-smoothstep(.25,1.1,a0)));b*=1.-.25*ew*(1.-smoothstep(3.,14.,fw))*kk;b=mix(b,vec3(.36,.33,.27),r1*min(1.,9./max(fw,1.))*.75);}
    if(cl>2&&cl<8){float g=dot(b,vec3(.3,.6,.1));b=mix(vec3(g),b,.84)*(cl==4?vec3(.58,.65,.60):vec3(.62,.64,.67));
      // close up, the blurry photo decides what is lawn, asphalt or concrete, and each of those gets a clean edge
      float nu=1.-smoothstep(260.,1100.,vL);if(nu>0.){float l=dot(b,vec3(.3,.6,.1)),t=l+(n4.g-.5)*.035+(n3.b-.5)*.05,gr=b.g*2.-b.r-b.b+(n4.r-.5)*.012;float kc=smoothstep(.135,.15,t),kg=smoothstep(.004,.010,gr)*(1.-smoothstep(.20,.23,t));vec3 m=mix(vec3(.078,.079,.083),vec3(.235,.225,.205),kc);m=mix(m,vec3(.082,.108,.043)*(.75+.5*n4.b),kg);b=mix(b,m*(.86+.28*n4.r)*clamp(.6+l*2.2,.7,1.35),.62*nu);}}float sl=1.-N.y,veg=step(10.5,float(cl))*step(float(cl),12.5);
    float dn=smoothstep(.16,.42,sl);{float nf=1.-smoothstep(60.,500.,vL),mf=(1.-smoothstep(900.,7000.,vL));vec2 cu=vec2(dot(p,normalize(vec2(-N.z,N.x)+1e-4)),vW.y);vec4 d1=mix(texture2D(tDet,p/8.),texture2D(tDet,cu/12.),dn),d2=mix(texture2D(tDet,p/64.),texture2D(tDet,cu/95.),dn),d3=texture2D(tDet,cu/520.);vec2 d=(d1.rg-.5)*.9*nf+(d2.rg-.5)*(.35+1.3*dn)*mf+(d3.rg-.5)*1.4*dn;vec3 t1=normalize(vec3(N.y,-N.x,0.)+1e-5),t2=cross(t1,N);N=normalize(N+t1*d.x+t2*d.y);cav=mix(1.,d1.a,.45*nf)*mix(1.,d2.a,(.18+.45*dn)*mf)*mix(1.,d3.a,.5*dn);rg=mix(.92,.66+.34*d2.b,mf);
      b*=mix(1.,.82+.36*n4.r,vnear*.8)*mix(1.,.90+.20*n3.r,near);{float g9=1.-smoothstep(20.,240.,vL);if(g9>0.){float q1=texture2D(tDet,p/4.).b-.55,q2=texture2D(tDet,p.yx/1.).b-.55;b*=1.+(q1*1.3+q2*1.5*(1.-smoothstep(8.,70.,vL)))*g9;}}
      // bare rock shows on real cliffs
      vec3 rk=mix(vec3(.30,.27,.24),b*1.25+.03,.55)*(.72+.5*n3.g);
      if(p.x>cny.x&&p.x<cny.z&&p.y>cny.y&&p.y<cny.w){float q=vW.y-(bed.x+p.y*bed.y)+(n2.r-.5)*26.;vec3 r=mix(vec3(.115,.095,.088),vec3(.17,.115,.09),n3.r);r=mix(r,vec3(.20,.125,.075),smoothstep(325.,335.,q));r=mix(r,vec3(.205,.19,.125),smoothstep(388.,398.,q));r=mix(r,vec3(.24,.175,.11),smoothstep(505.,525.,q));r=mix(r,vec3(.30,.125,.070),smoothstep(604.,610.,q));r=mix(r,vec3(.335,.145,.080)*(.85+.3*step(.5,fract(q/31.))),smoothstep(757.,767.,q));r=mix(r,vec3(.32,.115,.060),smoothstep(1005.,1015.,q));r=mix(r,vec3(.46,.37,.245),smoothstep(1100.,1106.,q));r=mix(r,vec3(.40,.34,.235),smoothstep(1206.,1212.,q));r=mix(r,vec3(.45,.40,.30),smoothstep(1275.,1283.,q));
        r*=.82+.36*texture2D(tN,vec2((p.x+p.y)/512.,vW.y/32.)).r*mix(1.,1.25,n4.g);float bd=step(q,1385.)*smoothstep(.02,.12,sl);b=mix(b,mix(b,r*1.12,.82),bd);rk=mix(rk,r*1.1,step(q,1385.));}b=mix(b,rk,smoothstep(.24,.50,sl)*.75*step(.5,lvl));}
    float snw=smoothstep(.50,.72,min(b.r,b.b));rg=mix(rg,.42,snw);
    if(lvl>1.5&&vH<7.){float bk=smoothstep(-26.,-3.,wt+(n3.r-.5)*22.)*(1.-smoothstep(2.5,7.,vH))*(cl==4||cl==3||cl==6||cl==7||cl==20?.25:1.);b=mix(b,mix(vec3(.52,.44,.31),vec3(.30,.25,.17),smoothstep(-9.,-1.,wt)),bk*.8);}
    if(night>.02){float ur=cl==3?1.:cl==4?.6:cl==5?.65:(cl==6||cl==7)?.85:0.;if(ur>0.){vec2 g=p/44.,i=floor(g),f=fract(g)-.5;float h=hash(i),far=smoothstep(7.,55.,fw);float d=(1.-smoothstep(0.,.17,length(f+(vec2(h,fract(h*17.))-.5)*.5)))*step(.42,h);vec3 lc=mix(vec3(1.,.60,.24),vec3(.80,.90,1.),step(.84,fract(h*91.)));vec2 G2=abs(fract(p/512.)-.5);float av=smoothstep(.47,.495,max(G2.x,G2.y));em=(mix(lc*d*2.4,vec3(1.,.66,.33)*(.055+.10*smoothstep(.45,.7,n2.r+.2*n3.g)),far)+vec3(1.,.62,.28)*av*.22*(1.-smoothstep(60.,240.,fw)))*ur*night;}}
    float ss=sunSh(vW+normalize(vN)*.35);sd*=ss;float dl=max(dot(N,sun),0.);float ao=(.72+.28*N.y)*cav;
    vec3 dif=cSun*dl*sd;dif=mix(dif,cSun*sd*(vec3(.72,.84,1.)*smoothstep(-.35,1.,dot(N,sun))*.42+dl*.66),snw);vec3 sp=cSun*sd*ggx(N,-D,sun,rg)*mix(.4,1.5,snw);
    float back=pow(clamp(dot(D,sun),0.,1.),4.)*step(0.,sun.y);vec3 thr=b*vec3(1.5,1.7,.55)*cSun*back*veg*sd*.6;
    c=b*(dif+(cAmb*ao*1.25+cSun*.05*sd)*jetAo(vW)+fireL(vW,N))+sp*cav+thr+em;
  }
  c=fogIt(c,D,vL,vW.y);gl_FragColor=vec4(c,1.);${TAIL}}`;
const blank=()=>{const t=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);t.needsUpdate=true;return t};let B0=null;
function tileMat(t,l){const v=(a,b,c,d)=>({value:new T.Vector4(a,b,c,d)});B0=B0||blank();
  return new T.ShaderMaterial({uniforms:{...LIT(),...pick('shM','shX','shOn','tDet','tR','mR','rOn','cover','wind','tP','tZ','pT','pO','tH','rH','bed','cny','trop','gz','gm'),tC:{value:t.col},tK:{value:t.tc||B0},tW:{value:t.ts},tC1:{value:l?.col||t.col},rect:v(0,0,1,1),rect1:v(0,0,1,1),edge:v(...(t.edge||[0,0,0,0])),lvl:{value:t.l},cn:{value:t.cn||1},sk:{value:t.sk||1}},vertexShader:TV,fragmentShader:TF})}
const place=(m,t,l)=>{m.uniforms.rect.value.set(t.x0-ORG.x,t.z0-ORG.z,1/t.S,t.mpp);if(l)m.uniforms.rect1.value.set(l.x0-ORG.x,l.z0-ORG.z,1/l.S,l.mpp)};

// ---------- terrain streaming ----------
const N=32,V=N+1,SK=V*4,ROOT=262144;
const idx=(()=>{const o=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*V+i;o.push(a,a+V,a+1,a+1,a+V,a+V+1)}const B=V*V,e=[];for(let i=0;i<V;i++)e.push([i,(V-1)*V+i,i*V,i*V+V-1]);
  for(let s=0;s<4;s++)for(let i=0;i<N;i++){const a=e[i][s],b=e[i+1][s],c=B+s*V+i,d=c+1;(s===0||s===3)?o.push(a,b,c,b,d,c):o.push(a,c,b,b,c,d)}return new T.BufferAttribute(new Uint16Array(o),1)})();

export class Terrain{
  constructor(scene){this.g=new T.Group();scene.add(this.g);this.nodes=new Map();this.queue=[];this.frame=0;this.detail=1.7;this.min=512;this.H=new Float32Array((V+2)*(V+2));this.pending=0;this.mats=new Map();
    const b=G.base;this.b0={l:0,x0:b.x0,z0:b.z0,S:b.W,col:b.tex,ts:b.wat,mpp:4096};this.m0=tileMat(this.b0);this.m0.onBeforeCompile=q=>{};this.rebase(0,0);
    // the base map is not square, so its shader works on stretched coordinates
    this.m0.fragmentShader=TF.replace('vec2 uC=(p-rect.xy)*rect.z;',`vec2 uC=(p-rect.xy)*rect.z*vec2(1.,${(b.W/b.H).toFixed(6)});`);
    G.onTile=t=>this.mark(t);G.onDrop=t=>{for(const n of this.nodes.values())if(n.t===t){n.o.material=this.m0;n.t=null;n.stale=1}const k=t.l+':'+t.i+','+t.j,m=this.mats.get(k);m?.dispose();this.mats.delete(k);if(t.l===1)for(const[q,m]of this.mats)if(q[0]==='2'&&m.uniforms.tC1.value===t.col){m.uniforms.tC1.value=m.uniforms.tC.value}};G.onHi=h=>{U.tH.value=h.tex;this.hiAt()}}
  hiAt(){const h=G.hi;if(h)U.rH.value.set(h.x-ORG.x,h.z-ORG.z,1/h.s,1);else U.rH.value.w=0}
  mark(t){for(const n of this.nodes.values())if(n.o&&n.s<=t.S&&n.ix*n.s<t.x0+t.S&&(n.ix+1)*n.s>t.x0&&n.iz*n.s<t.z0+t.S&&(n.iz+1)*n.s>t.z0)n.stale=1;if(t.l===1)for(const m of this.mats.values())if(m.T.l===2){const l=tile1(m.T.x0+9,m.T.z0+9);if(l===t){m.uniforms.tC1.value=t.col;m.L=t;place(m,m.T,t)}}}
  rebase(dx,dz){place(this.m0,this.b0);for(const m of this.mats.values())place(m,m.T,m.L);for(const n of this.nodes.values())if(n.o){n.o.position.set(n.ix*n.s-ORG.x,0,n.iz*n.s-ORG.z);n.o.updateMatrix()}this.hiAt();U.cny.value.set(CN.x0-ORG.x,CN.z0-ORG.z,CN.x1-ORG.x,CN.z1-ORG.z);U.bed.value.set(bedY(0,ORG.z),-.0205,0);
    // photo tiles keep their place on the map
    const f=x=>x-Math.floor(x);U.pO.value=U.pT.value.map(a=>new T.Vector4(f(ORG.x/(a.y||1)),f(ORG.z/(a.y||1)),f(ORG.z/(a.w||1)),f((4096-ORG.x)/(a.w||1))))}
  matOf(s,X,Z){const t=(s<=T2&&tile2(X,Z))||(s<=T1&&tile1(X,Z));if(!t)return[this.m0,null];const k=t.l+':'+t.i+','+t.j;let m=this.mats.get(k);if(!m){t.mpp=t.S/(t.l===2?(t.col.image?.width||4096):1024);if(t.l===2)t.mpp=T2/(t.px||2048);const l=t.l===2?tile1(t.x0+9,t.z0+9):null;if(l)l.mpp=512;m=tileMat(t,l);m.T=t;m.L=l;place(m,t,l);this.mats.set(k,m)}return[m,t]}
  build(n){const s=n.s,st=s/N,x0=n.ix*s,z0=n.iz*s,W=V+2,H=this.H,nV=V*V+SK,p=new Float32Array(nV*3),nn=new Float32Array(nV*3),h=new Float32Array(nV);let mn=1e9,mx=-1e9;
    for(let j=0;j<W;j++)for(let i=0;i<W;i++){const v=mapHeight(x0+(i-1)*st,z0+(j-1)*st,st);H[j*W+i]=v;if(i&&j&&i<W-1&&j<W-1){const k=(j-1)*V+i-1;h[k]=v;const y=Math.max(v,0);p[k*3]=(i-1)*st;p[k*3+1]=y;p[k*3+2]=(j-1)*st;mn=Math.min(mn,y);mx=Math.max(mx,y)}}
    for(let j=0;j<V;j++)for(let i=0;i<V;i++){const q=(j+1)*W+i+1,k=(j*V+i)*3,a=Math.max(H[q-1],0)-Math.max(H[q+1],0),b=Math.max(H[q-W],0)-Math.max(H[q+W],0),l=Math.hypot(a,2*st,b);nn[k]=a/l;nn[k+1]=2*st/l;nn[k+2]=b/l}
    const drop=s*.05+4,cp=(a,b)=>{for(let q=0;q<3;q++){p[b*3+q]=p[a*3+q];nn[b*3+q]=nn[a*3+q]}p[b*3+1]-=drop;h[b]=h[a]};
    for(let i=0;i<V;i++){cp(i,V*V+i);cp((V-1)*V+i,V*V+V+i);cp(i*V,V*V+2*V+i);cp(i*V+V-1,V*V+3*V+i)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nn,3));g.setAttribute('aH',new T.BufferAttribute(h,1));g.setIndex(idx);
    const dip=s>16384?(s*s*2)*7.8e-8+4000:600;g.boundingSphere=new T.Sphere(new T.Vector3(s/2,(mn+mx-drop)/2-dip/2,s/2),Math.hypot(s*.71,(mx-mn+drop+dip)/2));
    const[m,t]=this.matOf(s,x0+1,z0+1);if(n.o){n.o.geometry.dispose();n.o.geometry=g;n.o.material=m}else{const o=n.o=new T.Mesh(g,m);o.position.set(x0-ORG.x,0,z0-ORG.z);o.matrixAutoUpdate=false;o.updateMatrix();o.visible=false;this.g.add(o)}n.t=t;n.stale=0}
  node(s,ix,iz){const k=s+','+ix+','+iz;let n=this.nodes.get(k);if(!n){n={k,s,ix,iz,o:null,used:0,stale:0,t:null};this.nodes.set(k,n)}n.used=this.frame;return n}
  sel(n,c,out){const s=n.s,X0=n.ix*s,dx=Math.max(Math.abs(c.x-(n.ix+.5)*s)-s/2,0),dz=Math.max(Math.abs(c.z-(n.iz+.5)*s)-s/2,0),dy=Math.max(c.y-1200,0),d=Math.hypot(dx,dz,dy);if(d>this.far+s*.2)return true;
    if(!n.o){this.queue.push([d-s*1.5,n]);return false}if(n.stale)this.queue.push([d*.6+(n.o.visible?0:s),n]);
    if(s>(X0>CN.x0&&X0<CN.x1&&n.iz*s>=CN.z0&&n.iz*s<CN.z1?this.min/2:this.min)&&d<s*this.detail){const ch=[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>this.node(s/2,n.ix*2+a,n.iz*2+b));if(ch.every(q=>q.o)){ch.forEach(q=>this.sel(q,c,out));return true}for(const q of ch)if(!q.o)this.queue.push([d-s*.5,q])}
    out.push(n);return true}
  update(cam,ms){this.frame++;this.queue.length=0;const c={x:cam.x+ORG.x,y:cam.y,z:cam.z+ORG.z};this.far=clamp(3570*Math.sqrt(Math.max(cam.y,4))+70000,90000,430000);const cx=Math.floor(c.x/ROOT),cz=Math.floor(c.z/ROOT),R=Math.ceil(this.far/ROOT),out=[];for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++)this.sel(this.node(ROOT,cx+i,cz+j),c,out);
    for(const n of this.vis||[])n.o&&(n.o.visible=false);for(const n of out)n.o.visible=true;this.vis=out;
    this.pending=this.queue.length;if(this.queue.length){this.queue.sort((a,b)=>a[0]-b[0]);const t=performance.now();for(const[,n]of this.queue){if(!n.o||n.stale)this.build(n);if(performance.now()-t>ms)break}}
    if(this.frame%120===0&&this.nodes.size>1100)for(const[k,n]of this.nodes)if(this.frame-n.used>400){if(n.o){this.g.remove(n.o);n.o.geometry.dispose()}this.nodes.delete(k)}}
}
// the shared photo set: ground from the air, a noise field that hides repeats, tree cut outs
export async function loadGround(R,size){const p=await pack('ground'),m=p.meta,n=m.names.length,gl=R.getContext(),t=new T.DataArrayTexture(null,size,size,n);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.generateMipmaps=true;t.needsUpdate=true;R.initTexture(t);
  const w=R.properties.get(t).__webglTexture;for(let i=0;i<n;i++){const im=await bmp(p.raw('p'+i),size===1024?0:size);R.state.bindTexture(gl.TEXTURE_2D_ARRAY,w);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,im);im.close?.()}
  R.state.bindTexture(gl.TEXTURE_2D_ARRAY,w);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);U.tP.value=t;const nz=tex(await createImageBitmap(new Blob([p.raw('nz')],{type:'image/png'}),{colorSpaceConversion:'none'}),false,true);nz.generateMipmaps=false;nz.minFilter=T.LinearFilter;U.tZ.value=nz;
  U.pT.value=Array.from({length:27},(_,i)=>{const c=m.cls[i];return c?new T.Vector4(...c):new T.Vector4()});return{tree:tex(await bmp(p.raw('tree'))),trees:m.tree}}
// ---------- sky ----------
export class Sky{
  constructor(scene){const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{...LIT(),cirrus:{value:.5},grey:{value:0}},vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader:SKY+`uniform sampler2D tN;uniform float cirrus,grey;varying vec3 d;float hs(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5);}
    void main(){vec3 v=normalize(d);vec3 c=sky(v);float s=dot(v,sun);float disc=smoothstep(.99992,.99997,s);c+=cSun*(disc*34.+pow(max(s,0.),2600.)*1.6+pow(max(s,0.),260.)*.16)*step(-.012,v.y);
    float dark=max(night,clamp((alt-15000.)/12000.,0.,1.)*.8);if(dark>.05&&v.y>0.){vec3 q=v*135.;vec3 i=floor(q);float r=hs(i);vec3 f=fract(q)-.5;float st=step(.986,r)*(1.-smoothstep(.0,.30,length(f)))*(.35+.65*fract(r*991.));c+=vec3(.8,.88,1.)*st*dark*smoothstep(0.,.2,v.y)*.9;float mw=pow(max(0.,1.-abs(dot(v,normalize(vec3(.5,.35,-.79))))*2.6),2.);c+=vec3(.045,.05,.075)*mw*dark*texture2D(tN,v.xz*.7).r;
      vec3 md=normalize(vec3(-sun.x,abs(sun.y)*.8+.25,-sun.z));float mo=dot(v,md);c+=vec3(.9,.92,1.)*smoothstep(.99985,.9999,mo)*night*.9*(.7+.5*texture2D(tN,v.xy*9.).r)+vec3(.10,.12,.17)*pow(max(mo,0.),500.)*night;}
    if(v.y>.02&&alt<11000.){vec2 u=v.xz/(v.y+.12);vec2 wp=u+.55*(texture2D(tN,u*.05).rg-.5);float a=texture2D(tN,vec2(wp.x*.8+wp.y*.6,wp.y*.8-wp.x*.6)*vec2(.045,.12)+time*.00012).r*.62+texture2D(tN,wp*.03+.3).g*.55;a=smoothstep(.60,.92,a)*cirrus*smoothstep(.02,.22,v.y);c=mix(c,cAmb*.9+cSun*(.17+.5*pow(max(s,0.),8.)),a*.5);}
    gl_FragColor=vec4(c,1.);${TAIL}}`});
    this.m=new T.Mesh(new T.IcosahedronGeometry(10,3),m);this.m.frustumCulled=false;this.m.castShadow=this.m.receiveShadow=true;this.m.renderOrder=-10;scene.add(this.m);this.mat=m;
    this.light=new T.DirectionalLight('#fff',3);this.hemi=new T.HemisphereLight('#fff','#777',1);scene.add(this.light,this.light.target,this.hemi);this.setTime(10)}
  setTime(h){this.hour=(h%24+24)%24;const a=(this.hour-6)/12*Math.PI,el=Math.sin(a)*62,e=el*Math.PI/180,az=(90+(this.hour-6)*15)*Math.PI/180;U.sun.value.set(Math.sin(az)*Math.cos(e),Math.sin(e),-Math.cos(az)*Math.cos(e)).normalize();
    const sv=U.sun.value,sa=[sv.x,sv.y,sv.z],nt=1-sm(-9,1,el),sl=sunLight(sa,60),am0=ambient(sa),hz=skyRad([Math.cos(az+1.6)*.9994,.035,Math.sin(az+1.6)*.9994],sa,60),zn=skyRad([0,1,0],sa,60),dim=sm(-1.2,1.5,el);
    U.night.value=nt;const N=(c,a,b)=>c.value.setRGB(...a.map((x,i)=>x+b[i]*nt));N(U.cSun,sl.map(x=>x*dim),[.085,.11,.165]);{const l=am0[0]*.21+am0[1]*.72+am0[2]*.07;N(U.cAmb,am0.map(x=>(x*.58+l*.42)*1.06+.004),[.016,.023,.040])};N(U.cHor,hz,[.020,.028,.050]);N(U.cZen,zn,[.0035,.0065,.016]);U.cGlow.value.setRGB(0,0,0);this.el=el;
    // after dark the moon lights the ground
    if(el<-4){const s=U.sun.value;this.moon=true;this.ld=new T.Vector3(-s.x,Math.abs(s.y)*.8+.25,-s.z).normalize()}else{this.moon=false;this.ld=U.sun.value.clone();if(this.ld.y<.03)this.ld.y=.03,this.ld.normalize()}
    const cs=U.cSun.value,k=Math.max(cs.r,cs.g,cs.b,.001);this.light.color.setRGB(cs.r/k,cs.g/k,cs.b/k);this.light.intensity=k*3.0;const am=U.cAmb.value,q=Math.max(am.r,am.g,am.b);this.hemi.color.setRGB(am.r/q,am.g/q,am.b/q);this.hemi.intensity=q*2.6;{const e=Math.max(this.ld.y,0)*3,h=q*2.6;this.hemi.groundColor.setRGB((cs.r*e+am.r*2.6)*.20/h,(cs.g*e+am.g*2.6)*.19/h,(cs.b*e+am.b*2.6)*.16/h)}this.ver=(this.ver||0)+1}
}
// ---------- clouds ----------
function puffTex(){const N=256,cv=document.createElement('canvas');cv.width=cv.height=N*2;const c=cv.getContext('2d'),im=c.createImageData(N*2,N*2);
  for(let q=0;q<4;q++){const B=[];let s=q*7919+13;const r=()=>(s=Math.imul(s^s>>>13,1274126177)+91|0,((s^s>>>16)>>>0)/4294967296);r();r();for(let i=0;i<26;i++){const a=r()*6.283,d=Math.sqrt(r())*.56;B.push([Math.cos(a)*d,Math.sin(a)*d*.8+.06,.16+r()*.24])}
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){let u=(x/N-.5)*2,v=(y/N-.5)*2;const n=fbm(u*2.1+q*9.1,v*2.1+q*4.3,5),m=fbm(u*2.1+q*3.1+7,v*2.1+q*1.3,5);u+=n*.17;v+=m*.17;let den=0,ny=0,w=0,top=-9;
      for(const b of B){const dx=u-b[0],dy=v-b[1],d2=(dx*dx+dy*dy)/(b[2]*b[2]);if(d2<1){const k=1-d2;den+=k*k*1.5;const z=Math.sqrt(k);if(z*b[2]+b[2]*.3>top)top=z*b[2]+b[2]*.3,ny=-dy/b[2]*.75+z*.35;w+=k}}
      const rr=Math.hypot(u,v);let a=clamp(den*.95+n*.25,0,1)*sm(1,.72,rr);const o=((y+(q>>1)*N)*N*2+x+(q&1)*N)*4,l=clamp(.42+ny*.42-v*.18+n*.22,0,1);im.data[o]=l*255;im.data[o+1]=128+n*127;im.data[o+2]=0;im.data[o+3]=255*a*a*(3-2*a)}}
  // store alpha in blue too, so premultiply cannot hurt it
  for(let i=0;i<im.data.length;i+=4){im.data[i+2]=im.data[i+3];im.data[i+3]=255}c.putImageData(im,0,0);const t=new T.CanvasTexture(cv);t.colorSpace=T.NoColorSpace;t.anisotropy=2;return t}
export class Clouds{
  constructor(scene,max=3600){this.max=max;this.cover=.42;const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
    this.A=new T.InstancedBufferAttribute(new Float32Array(max*4),4);this.B=new T.InstancedBufferAttribute(new Float32Array(max*4),4);this.A.setUsage(T.DynamicDrawUsage);this.B.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',this.A);g.setAttribute('iB',this.B);g.instanceCount=0;
    this.org={value:new T.Vector3()};
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...LIT(),tP:{value:puffTex()},org:this.org,far:{value:30000}},
      vertexShader:`attribute vec4 iA,iB;uniform vec3 org;varying vec2 vU,vR;varying vec3 vD;varying float vL,vT,vF,vY;
      void main(){vec3 rel=iA.xyz;vec3 to=normalize(rel);vec3 r=normalize(cross(to,vec3(0.,1.,0.)));if(abs(to.y)>.995)r=vec3(1.,0.,0.);vec3 u=cross(r,to);float a=iB.x,c=cos(a),s=sin(a);vec2 p=position.xy;vec2 q=vec2(p.x*c-p.y*s,p.x*s+p.y*c);
      vec3 w=rel+(r*q.x+u*q.y*.78)*iA.w;vR=p*vec2(1.,1.);vU=(uv*.96+.02+vec2(mod(iB.y,2.),floor(iB.y/2.)))*.5;vL=length(rel);vD=w;vT=iB.z+q.y*.35;vY=rel.y+org.y;
      vF=smoothstep(iA.w*.10,iA.w*.62,vL)*iB.w;vec4 m=vec4(mat3(viewMatrix)*w,1.);gl_Position=projectionMatrix*m;}`,
      fragmentShader:SKY+`uniform sampler2D tP;uniform float far;varying vec2 vU,vR;varying vec3 vD;varying float vL,vT,vF,vY;
      void main(){vec4 t=texture2D(tP,vU);float a=t.b*vF*.92;if(a<.012)discard;vec3 D=normalize(vD);float s=max(dot(D,sun),0.);float up=clamp(vT*.75+.32,0.,1.);float l=clamp(t.r*.55+up*.62,0.,1.15);float e=smoothstep(-.06,.10,sun.y);
      vec3 sh=cAmb*1.15+cHor*.20;vec3 li=cSun*.36*e+cAmb*1.0+cHor*.10;vec3 c=mix(sh*.92,li,smoothstep(.12,1.0,l));c+=cSun*pow(s,7.)*(1.-t.b*.6)*.35;c=fogIt(c,D,vL,vY);a*=1.-smoothstep(far*.78,far,vL);gl_FragColor=vec4(c,a);${TAIL}}`});
    this.mesh=new T.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.renderOrder=5;scene.add(this.mesh);this.cells=new Map();this.list=[];this.t=0;this.far=30000}
  cell(i,j){const k=i+','+j;let c=this.cells.get(k);if(c)return c;let s=(PERM[(PERM[i&255]+j)&255]*256+PERM[(PERM[(j+77)&255]+i)&255])|0;const r=()=>{s=Math.imul(s^s>>>7,1597334677)+12345|0;return((s^s>>>11)>>>0)/4294967296};r();r();
    const S=3000,x=(i+r())*S,z=(j+r())*S,big=.55+r()*1.1,n=clamp(.5+noise(x/26000,z/26000)*.75,0,1)*.62+r()*.38;c={x,z,n,p:[]};const base=1650+500*noise(x/40000,z/40000),k2=Math.round(11+big*13);
    for(let q=0;q<k2;q++){const a=r()*6.283,d=Math.sqrt(r())*big*820,h=Math.pow(r(),1.4)*(1-d/(big*1000))*big*980,w=(330+r()*380)*(.65+big*.35)*(1-h/3600);c.p.push([x+Math.cos(a)*d*1.25,base+h+w*.12,z+Math.sin(a)*d,w,r()*6.283*.0+(r()-.5)*1.2,r()*4|0,h/(big*980+1),.75+r()*.25])}this.cells.set(k,c);if(this.cells.size>3000)this.cells.clear();return c}
  update(cam,force){this.org.value.copy(cam);this.t++;if(this.t%10&&!force&&this.last&&this.last.distanceTo(cam)<140){const o=this.last,A=this.A.array,n=this.mesh.geometry.instanceCount;const dx=cam.x-this.at.x,dy=cam.y-this.at.y,dz=cam.z-this.at.z;for(let i=0;i<n;i++){A[i*4]-=dx;A[i*4+1]-=dy;A[i*4+2]-=dz}this.at.copy(cam);this.A.needsUpdate=true;return}
    this.last=cam.clone();this.at=cam.clone();const S=3000,R=Math.ceil(this.far/S),ci=Math.floor(cam.x/S),cj=Math.floor(cam.z/S),L=this.list;L.length=0;
    if(this.cover>0)for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const c=this.cell(ci+i,cj+j);if(c.n>this.cover)continue;const d=Math.hypot(c.x-cam.x,c.z-cam.z);if(d>this.far)continue;const st=d>19000?3:d>10000?2:1,f=clamp((this.cover-c.n)*9,0,1);for(let q=0;q<c.p.length;q+=st){const p=c.p[q],x=p[0]-cam.x,y=p[1]-cam.y,z=p[2]-cam.z;L.push([x*x+y*y+z*z,x,y,z,p[3]*(st===1?1:st===2?1.22:1.5),p[4],p[5],p[6],p[7]*f])}}
    L.sort((a,b)=>b[0]-a[0]);const n=Math.min(L.length,this.max),o=L.length-n,A=this.A.array,B=this.B.array;for(let i=0;i<n;i++){const p=L[i+o];A[i*4]=p[1];A[i*4+1]=p[2];A[i*4+2]=p[3];A[i*4+3]=p[4];B[i*4]=p[5];B[i*4+1]=p[6];B[i*4+2]=p[7];B[i*4+3]=p[8]}
    this.mesh.geometry.instanceCount=n;this.A.needsUpdate=this.B.needsUpdate=true}
}

// ---------- trees near the ground: photographed trees on crossed cards, planted where the land cover says woods ----------
export class Trees{
  constructor(scene,set,R=8,per=64){this.S=256;this.R=R;this.per=per;this.tiles=new Map();this.set=set;const cap=(2*R+1)**2+30;this.far={value:R*256};this.free=[...Array(cap).keys()];this.on=true;
    const v=[],u=[],n=[];for(let k=0;k<3;k++){const a=k*Math.PI/3,c=Math.cos(a)*.5,s=Math.sin(a)*.5;for(const[x,y]of[[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){v.push(x*c,y,x*s);u.push(x*.5+.5,y);n.push(x*c*.9,.75,x*s*.9)}}
    const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));this.A=new T.InstancedBufferAttribute(new Float32Array(cap*per*4),4);this.B=new T.InstancedBufferAttribute(new Float32Array(cap*per*3),3);this.A.setUsage(T.DynamicDrawUsage);this.B.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',this.A);g.setAttribute('iB',this.B);g.instanceCount=cap*per;
    const vs=c=>`uniform float far;attribute vec4 iA;attribute vec3 iB;varying vec2 q;varying float tn;${LITV}void main(){float h=iA.w;vec3 p=position*vec3(iB.x,h,iB.x)*(1.-smoothstep(far-240.,far,distance((modelMatrix*vec4(iA.xyz,1.)).xz,cameraPosition.xz)));float a=iB.z*6.28;p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;${c?'':`p.xz+=vec2(sin(time*1.1+iA.x),cos(time*.9+iA.z))*.02*h*position.y*position.y;`}q=vec2((floor(iB.y)+uv.x)/8.,1.-uv.y);tn=fract(iB.y);vec4 m=modelViewMatrix*vec4(p+iA.xyz,1.);`;
    const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...LIT(),...SHU(),far:this.far,tT:{value:set.tree}},vertexShader:'uniform float time;'+vs(0)+`${BEND}vD=(vec4(m.xyz,0.)*viewMatrix).xyz;vL=length(m.xyz);vW=(modelMatrix*vec4(p+iA.xyz,1.)).xyz;vN=normal;gl_Position=projectionMatrix*m;}`.replace('varying','varying'),
      fragmentShader:SKY+SHD+`uniform sampler2D tT;varying vec2 q;varying float tn;${LITV}void main(){vec4 t=texture2D(tT,q);float cut=mix(.45,.22,smoothstep(150.,1400.,vL));if(t.a<cut)discard;vec3 b=t.rgb*mix(vec3(.50,.54,.44),vec3(.70,.66,.56),tn);b=mix(vec3(dot(b,vec3(.35,.55,.1))),b,.72);vec3 N=normalize(vN),D=normalize(vD);float ss=sunSh(vW+vec3(0.,1.,0.));float k=.35+.65*(1.-q.y);vec3 c=b*(cSun*(max(dot(N,sun),0.)*.75+.18)*ss+cAmb*1.2*k);c+=b*vec3(1.3,1.5,.6)*cSun*pow(clamp(dot(D,sun),0.,1.),3.)*.38*ss;c=fogIt(c,D,vL,vW.y);gl_FragColor=vec4(c,1.);${TAIL}}`});
    this.m=new T.Mesh(g,m);this.m.frustumCulled=false;this.m.castShadow=true;this.m.customDepthMaterial=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{tT:{value:set.tree}},vertexShader:'attribute vec4 iA;attribute vec3 iB;varying vec2 q;void main(){vec3 p=position*vec3(iB.x,iA.w,iB.x);float a=iB.z*6.28;p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;q=vec2((floor(iB.y)+uv.x)/8.,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+iA.xyz,1.);}',fragmentShader:'uniform sampler2D tT;varying vec2 q;\n#include <packing>\nvoid main(){if(texture2D(tT,q).a<.4)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}'});scene.add(this.m)
  }
  clear(){this.A.array.fill(0);this.B.array.fill(0);for(const t of this.tiles.values())this.free.push(t.s);this.tiles.clear();this.A.clearUpdateRanges();this.B.clearUpdateRanges();this.A.needsUpdate=this.B.needsUpdate=true;this.all=1}
  update(cam,agl){const vis=this.on&&!this.off&&agl<2600;this.m.visible=vis;if(!vis)return;if(this.ver!==G.ver){this.ver=G.ver;this.clear()}const S=this.S,ci=Math.floor(cam.x/S),cj=Math.floor(cam.z/S),R=this.R;this.far.value=(R-.2)*S;
    for(const[k,t]of this.tiles)if(Math.abs(t.i-ci)>R+1||Math.abs(t.j-cj)>R+1){this.wipe(t.s);this.free.push(t.s);this.tiles.delete(k)}
    const t0=performance.now();outer:for(let r=0;r<=R;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const k=(ci+i)+','+(cj+j);if(this.tiles.has(k)||!this.free.length)continue;this.fill(ci+i,cj+j,k);if(performance.now()-t0>(this.boost||1.3))break outer}this.all=0}
  touch(s){if(!this.all){this.A.addUpdateRange(s*this.per*4,this.per*4);this.B.addUpdateRange(s*this.per*3,this.per*3)}this.A.needsUpdate=this.B.needsUpdate=true}
  wipe(s){this.A.array.fill(0,s*this.per*4,(s+1)*this.per*4);this.touch(s)}
  fill(i,j,k){const s=this.free.pop(),S=this.S;this.tiles.set(k,{i,j,s});this.wipe(s);const ai=i+ORG.x/S,aj=j+ORG.z/S;let q=Math.imul(ai,73856093)^Math.imul(aj,19349663)|1;const r=()=>{q=Math.imul(q^q>>>15,2246822519)+0x9E3779B9|0;return((q^q>>>13)>>>0)/4294967296};r();const A=this.A.array,B=this.B.array;let o=s*this.per;
    const AP=[-1,0,1].some(d=>airNear((ai+.5)*S+d*S*4,(aj+.5)*S,9000))?G.ix.air.filter(a=>Math.hypot(a.x-(ai+.5)*S,a.z-(aj+.5)*S)<9000):[];
    for(let a=0;a<this.per;a++){const X=(ai+r())*S,Z=(aj+r())*S,c=mapClass(X,Z),u=r();let kd=-1,pr=0;if(c===11){kd=Math.floor(r()*4);pr=1}else if(c===12){kd=4+(r()<.35?1:0);pr=1}else if(c===4||c===5){kd=G.palm?7:Math.floor(r()*4);pr=.42*64/this.per}else if(c===22||c===23){kd=Math.floor(r()*4);pr=.30*64/this.per}else if(c===21){kd=Math.floor(r()*4);pr=.10*64/this.per}else if(c===13||c===26){kd=G.dry?6:Math.floor(r()*6);pr=(G.dry?.5:.3)*64/this.per}else if(c===14||c===15||c===17){kd=Math.floor(r()*4);pr=(c===17?.6:.05)*64/this.per}else if(c===3){kd=G.palm&&r()<.5?7:Math.floor(r()*4);pr=.30*64/this.per}
      if(kd<0||u>pr||mapWater(X,Z)||AP.some(a=>X>a.x+a.bb[0]-30&&X<a.x+a.bb[2]+30&&Z>a.z+a.bb[1]-30&&Z<a.z+a.bb[3]+30))continue;const y=mapHeight(X,Z);if(y<1.2)continue;const big=kd<4?9+r()*8:kd<6?12+r()*13:kd===6?3+r()*4:9+r()*8,t=this.set.trees[kd],w=big*t[0]/t[1]*.5;A[o*4]=X-ORG.x;A[o*4+1]=y-.3;A[o*4+2]=Z-ORG.z;A[o*4+3]=big;B[o*3]=w/t[0]*(r()*.25+.9);B[o*3+1]=kd+.05+r()*.9;B[o*3+2]=r();A[o*4+3]=big/t[1];o++}
    this.touch(s)}
}

export const SITES=[],SITE={},PLACES=[];
export const rawHeight=(x,z)=>mapHeight(x+ORG.x,z+ORG.z),wet=(x,z)=>mapWater(x+ORG.x,z+ORG.z),surf=(x,z)=>mapClass(x+ORG.x,z+ORG.z);
export async function openWorld(){await openMap();G.ix.sites.push(...NSITES);for(const s of G.ix.sites){const a=s.hdg*Math.PI/180;Object.assign(s,{x:s.X-ORG.x,z:s.Z-ORG.z,fx:Math.sin(a),fz:-Math.cos(a)});SITES.push(s);SITE[s.id]=s}for(const p of G.ix.places)PLACES.push({...p,x:p.X-ORG.x,z:p.Z-ORG.z})}
export class World{
  constructor(scene,set,Scen){setNoise(noise);U.tN.value=noiseTex();U.tDet.value=detailTex();this.scene=scene;this.sky=new Sky(scene);this.terrain=new Terrain(scene);this.trees=new Trees(scene,set,8,G.tp||96);this.sub=new Suburbs(scene);this.clouds=new Clouds(scene);this.fields=new Scen(scene,this);this.glow=new T.PointLight('#ff7a30',0,0,2);scene.add(this.glow);scene.fog=new T.FogExp2('#9bb',1/60000);this.shift=[];
    this.h=(x,z)=>{const nh=neoH(x,z);if(nh!=null)return nh;if(this.fields.onDeck(x,z))return SITE.ship.elev;const h=Math.max(0,rawHeight(x,z)),g=this.g3;return g&&g.ready&&g.off&&!g.inField(x,z)?Math.max(0,h+g.off):h};this.paved=(x,z)=>this.fields.paved(x,z);
    // open water: not a deck, not a pier, and not airfield ground that the coarse water map got wrong
    this.sea=(x,z)=>{if(!wet(x,z)){if(rawHeight(x,z)>.5||wet(x+45,z)+wet(x-45,z)+wet(x,z+45)+wet(x,z-45)<3)return false}if(this.fields.paved(x,z))return false;const X=x+ORG.x,Z=z+ORG.z;for(const a of G.ix.air){const p=X-a.x,q=Z-a.z,b=a.bb;if(p>b[0]-40&&p<b[2]+40&&q>b[1]-40&&q<b[3]+40)return rawHeight(x,z)<Math.min(.6,a.elev-1)}return true}}
  // put the origin near a point on the map. Everything that stores a position listens through this.shift
  origin(X,Z,force){const ox=Math.round(X/65536)*65536,oz=Math.round(Z/65536)*65536;if(ox===ORG.x&&oz===ORG.z&&!force)return null;const dx=ox-ORG.x,dz=oz-ORG.z;ORG.x=ox;ORG.z=oz;for(const s of SITES){s.x=s.X-ox;s.z=s.Z-oz}for(const p of PLACES){p.x=p.X-ox;p.z=p.Z-oz}
    this.terrain.rebase(dx,dz);this.trees.clear();this.sub.clear();this.fields.rebase(dx,dz);this.clouds.cells.clear();this.clouds.last=null;for(const f of this.shift)f(dx,dz);return[dx,dz]}
  // which trees grow here
  clime(X,Z){const p=Z>380000||(X<-1650000&&Z>120000),d=X<-900000&&Z>-650000&&!p;if(p!==G.palm||d!==G.dry){G.palm=p;G.dry=d;this.trees.clear();this.sub.clear()}}
  follow(p){if(Math.abs(p.x)>78000||Math.abs(p.z)>78000)return this.origin(p.x+ORG.x,p.z+ORG.z)}
  ready(x,z,r){this.clime(x+ORG.x,z+ORG.z);return wanted(x+ORG.x,z+ORG.z,r)}
  // one shadow map that follows the camera; shaders above read it directly
  shade(cam,agl,on){const l=this.sky.light,s=l.shadow;on=on&&agl<1900&&(this.sky.el>1||this.sky.moon);l.castShadow=on;if(!on){U.shOn.value=0;return}const R=agl<250?380:agl<800?760:1500;if(s.camera.right!==R){s.mapSize.set(2048,2048);s.camera.left=s.camera.bottom=-R;s.camera.right=s.camera.top=R;s.camera.near=10;s.camera.far=5200;s.camera.updateProjectionMatrix();s.bias=-.0004;s.normalBias=.4;s.radius=2}
    const q=R/256,x=Math.round(cam.x/q)*q,z=Math.round(cam.z/q)*q,y=Math.max(0,cam.y-agl);l.target.position.set(x,y,z);l.position.set(x,y,z).addScaledVector(this.sky.ld,2600);l.updateMatrixWorld();l.target.updateMatrixWorld();if(s.map){U.shM.value=s.map.texture;U.shX.value.copy(s.matrix);U.shOn.value=1}}
  update(cam,agl,dt,ms,px){U.time.value+=dt;U.alt.value=cam.y;const X=cam.x+ORG.x,Z=cam.z+ORG.z;if((this.tk=(this.tk||0)+1)%20===1){U.trop.value=.12+.88*sm(700000,1150000,Z);stream(X,Z,cam.y);this.clime(X,Z)}const F=this.focus,E=F||cam,ag=F?Math.min(agl,Math.max(0,F.y-Math.max(0,rawHeight(F.x,F.z)))):agl;this.terrain.update(E,ms);this.fields.update(E,px,ag,ms);this.trees.update(E,ag);if(F)this.trees.far.value=1e6;this.sub.update(E,ag,this.trees.off,this.trees.boost);if(F)this.sub.far.value=1e6;if(this.clouds.mesh.visible)this.clouds.update(cam);U.wind.value.x+=dt*9;U.wind.value.y+=dt*4;const f=this.scene.fog;f.color.copy(U.cHor.value).lerp(U.cZen.value,.12);f.density=1/70000*Math.exp(-cam.y/6000)}
  solid(p){return neoHit(p)||this.fields.solid(p)||(p.y<900&&!this.trees.off&&this.sub.hit(p.x+ORG.x,p.y,p.z+ORG.z)?'You flew into a building.':null)}
}
