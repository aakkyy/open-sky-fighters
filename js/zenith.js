// Everything that only the X-00 Zenith has: the skin that changes colour and heats up, the plasma around the nose,
// the two drones that fly with it, the beam weapons and the cockpit made of screens. The aircraft was drawn for this game.
import * as T from 'three';
import {Plume} from './plume.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),D=Math.PI/180,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},R=(a,b)=>a+Math.random()*(b-a);
const C=c=>new T.Color(c);
// a, b the two skin colours, c the markings, g the light in the seams, p = roughness, metal, colour shift, invisibility
export const SKINS=[
 {name:'Obsidian',a:'#4d5560',b:'#191c21',c:'#9adfff',g:[.10,.62,1.0],p:[.50,.45,0,0]},
 {name:'Ghost white',a:'#e2e6ea',b:'#a4adb8',c:'#ff6418',g:[1,.34,.05],p:[.40,.15,0,0]},
 {name:'Crimson',a:'#7c0f17',b:'#1c1012',c:'#f2bd55',g:[1,.60,.16],p:[.34,.40,0,0]},
 {name:'Chameleon',a:'#1b6a68',b:'#2b1b52',c:'#e8fff4',g:[.25,1,.62],p:[.26,.75,1,0]},
 {name:'Liquid metal',a:'#d5dae1',b:'#8b94a1',c:'#5a2bd8',g:[.56,.26,1],p:[.13,1,0,0]},
 {name:'Invisible',a:'#2a2e34',b:'#14161a',c:'#9adfff',g:[.10,.62,1.0],p:[.4,.3,0,1]}];
// ---------- shared uniforms ----------
const u=v=>({value:v});
export const SU={time:u(0),heat:u(0),wv:u(99),wOn:u(0),glow:u(C('#1a9eff')),oA:u(C('#fff')),oB:u(C('#fff')),oC:u(C('#fff')),nA:u(C('#fff')),nB:u(C('#fff')),nC:u(C('#fff')),oP:u(new T.Vector4()),nP:u(new T.Vector4()),tW:u(null),res:u(new T.Vector2(1,1)),thr:u(0),ab:u(0),stv:u(0),chg:u(0),lsr:u(0),pw:u(1),ck:u(0),plas:u(0)};
export const SER={skin:0,from:0,t:9,jet:null,heat:0};
const gA=C('#000'),gB=C('#000');
function put(i,k){const s=SKINS[i];SU[k+'A'].value.set(s.a);SU[k+'B'].value.set(s.b);SU[k+'C'].value.set(s.c);SU[k+'P'].value.set(...s.p)}
export function setSkin(i,now){i=((i%SKINS.length)+SKINS.length)%SKINS.length;if(now){SER.skin=SER.from=i;SER.t=9;put(i,'o');put(i,'n');SU.wOn.value=0;SU.wv.value=99;return}if(i===SER.skin)return;SER.from=SER.skin;SER.skin=i;SER.t=0;put(SER.from,'o');put(i,'n')}
setSkin(0,true);
// the change runs from the nose to the tail, tile by tile
export function tickSkin(dt,o={}){SU.time.value=(SU.time.value+dt)%600;SER.t+=dt;const k=SER.t/2.1;SU.wv.value=k<1.25?lerp(-14.5,15,k):99;SU.wOn.value=k<1.25?1:0;const a=SKINS[SER.from],b=SKINS[SER.skin],q=sm(.1,1,k);SU.glow.value.copy(gA.setRGB(...a.g)).lerp(gB.setRGB(...b.g),q);SU.ck.value=lerp(a.p[3],b.p[3],q);
  const m=o.mach||0,to=o.cold?0:sm(3.2,14.5,m)*1.12+.10*sm(2.2,3.6,m);SER.heat+=(to-SER.heat)*(1-Math.exp(-dt*(to>SER.heat?.55:.28)));if(o.cold)SER.heat=0;SU.heat.value=SER.heat;SU.plas.value=o.cold?0:sm(9.4,13.5,m)}
// the hottest point of the skin in degrees Celsius, for the screens
export const skinTemp=()=>Math.round((20+SER.heat*2150)/10)*10;
// ---------- shaders ----------
const NZ=`float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const VH='attribute float aoV;varying float vAoV;varying vec3 vOb,vNo;uniform float flex,halfW;\n',VF='attribute vec3 mk;varying vec3 vMk;varying vec2 vPu;\n',VB='#include <begin_vertex>\nvAoV=aoV;vOb=position;vNo=normal;{float fk=clamp((abs(position.x)-halfW*.22)/(halfW*.78),0.,1.2);transformed.y+=flex*fk*fk;}';
// kind 0 body, 1 wing blade (u runs from the leading edge back), 2 bare metal and structure, 3 skin of the craft drawn by code: panel lines come from the shader
const PAN=`varying vec3 vMk;varying vec2 vPu;uniform vec4 pz;
vec4 pan(vec2 q){vec2 c=pz.xy;float row=floor(q.y/c.y),o=h3(vec3(row,3.,1.))*c.x,col=floor((q.x+o)/c.x);vec2 f=vec2(q.x+o-col*c.x,q.y-row*c.y);float id=h3(vec3(col,row,7.));
  if(id>.62){float h=c.x*.5;if(f.x>h){f.x-=h;id=fract(id*7.7);}c.x=h;}else if(id<.28){float h=c.y*.42;if(f.y>h){f.y-=h;c.y-=h;id=fract(id*9.1);}else c.y=h;}
  vec2 e=min(f,c-f);float d=min(e.x,e.y),ch=(e.x+e.y-pz.z*3.2)*.707;float cut=step(.45,fract(id*13.));d=min(d,mix(9.,abs(ch),cut));float aa=max(length(vec2(length(dFdx(q)),length(dFdy(q)))),1e-5),w=pz.z*.075;float l=(1.-smoothstep(w,w+aa,d))*clamp(w*2.2/aa,0.,1.);float b=length(e-vec2(pz.z*.42));float bo=(1.-smoothstep(pz.z*.07,pz.z*.07+aa,b))*clamp(pz.z*.10/aa,0.,1.);float tri=cut*step(ch,0.);return vec4(l,id,bo,tri);}
`;
const skinShader=(kind,flex,halfW,pz)=>q=>{Object.assign(q.uniforms,SU,{flex,halfW});if(pz)q.uniforms.pz=pz;q.vertexShader=VH+(kind===3?VF:'')+q.vertexShader.replace('#include <begin_vertex>',kind===3?VB+'vMk=mk;vPu=uv;':VB);
  let f=`varying float vAoV;varying vec3 vOb,vNo;uniform float time,heat,wv,wOn,ck;uniform vec3 oA,oB,oC,nA,nB,nC,glow;uniform vec4 oP,nP;uniform sampler2D tW;uniform vec2 res;\n${NZ}${kind===3?PAN:''}
vec3 fireOf(float t){vec3 c=mix(vec3(1.,.040,.006),vec3(1.,.26,.032),smoothstep(.25,.58,t));c=mix(c,vec3(1.,.66,.30),smoothstep(.52,.84,t));c=mix(c,vec3(1.,.93,.88),smoothstep(.82,1.12,t));float k=max(t-.10,0.);return c*k*k*9.;}
`+q.fragmentShader;
  f=f.replace('#include <map_fragment>',`float cell=h3(floor(vOb*vec3(3.1,3.1,2.4)+.37));float fr=vOb.z${kind===3?'*pz.w':''}-wv+(cell-.5)*2.6;float nw=wv>90.?1.:step(fr,0.);vec4 PP=mix(oP,nP,nw);float lum=1.;
  ${kind!==2?`{vec4 tx=${kind===3?'vec4(.318,smoothstep(.46,.54,vMk.x),smoothstep(.46,.54,vMk.y),1.);vec4 pn=pan(vPu);tx.r*=(.93+.13*pn.y-.05*pn.w)*(1.-.62*pn.x)*(1.-.4*pn.z);tx.g=clamp(tx.g+(pn.y>.90?.32:0.),0.,1.)':'texture2D(map,vMapUv)'};lum=tx.r/.318;vec3 a=mix(oA,nA,nw),b=mix(oB,nB,nw),c=mix(oC,nC,nw);vec3 vv=normalize(vViewPosition),nn=normalize(vNormal);float cs=clamp(abs(dot(vv,nn)),0.,1.);
    if(PP.z>.5){float w=cs*1.35+n3(vOb*.35)*.55;vec3 ir=.5+.5*cos(6.28318*(w+vec3(0.,.33,.67)));a=mix(a,ir*vec3(.50,.62,.72),.80);b=mix(b,ir.gbr*vec3(.34,.24,.52),.70);}
    float wear=n3(vOb*vec3(1.7,2.3,.55))*.6+n3(vOb*vec3(7.,9.,1.6))*.4;diffuseColor.rgb=mix(mix(a,b,smoothstep(.2,.8,tx.g))*lum,c*(.35+.65*lum),tx.b)*(.90+.20*wear);}`:''}`);
  f=f.replace('#include <normal_fragment_maps>',`#ifdef USE_NORMALMAP_TANGENTSPACE
  {vec3 mN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;if(mN.z>.35){mN.xy*=normalScale;vec3 nn=tbn*mN;if(dot(nn,nn)>1e-4)normal=normalize(nn);}}
#endif`);
  if(kind!==2)f=f.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(PP.x*(1.12-.22*lum),.06,1.);'+(pz?.matte?'if(PP.w<.5&&PP.z<.5&&PP.x>.3){roughnessFactor=max(roughnessFactor,.78);diffuseColor.rgb*=.62;}':'')).replace('#include <metalnessmap_fragment>',pz?.matte?'float metalnessFactor=PP.x>.3?PP.y*.2:PP.y;':'float metalnessFactor=PP.y;');
  f=f.replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vAoV;reflectedLight.indirectSpecular*=mix(vAoV*vAoV,1.,.12);reflectedLight.directDiffuse*=mix(.72,1.,vAoV);reflectedLight.directSpecular*=mix(.45,1.,vAoV);');
  // where the air is squeezed the skin glows: the nose first, then every leading edge, then the belly
  f=f.replace('#include <emissivemap_fragment>',`vec3 hotE=vec3(0.);if(heat>.01){float zz=vOb.z+13.;${kind===3?'float hh=1.05*vMk.z+.16*exp(-zz*.05)*step(vNo.y,-.2);':kind===1?'float hh=.98*exp(-vMapUv.x*vMapUv.x*90.)+.34*exp(-vMapUv.x*5.5);':`float s=clamp((vOb.z+13.)/21.,0.,1.05),w=.235+2.55*s*(1.62-.62*s);float hh=1.12*exp(-zz/(.8+6.2*heat))+${kind===2?'.0':'.55*smoothstep(.84,1.,abs(vOb.x)/w)*exp(-zz*.045)'}+.50*smoothstep(.10,.45,-vNo.z)*exp(-zz*.05)+.13*step(vNo.y,-.2)*exp(-zz*.05);`}
    float fl=n3(vec3(vOb.xy*2.2,vOb.z*.8-time*7.));hotE=fireOf(heat*hh*(.90+.20*fl)*(.86+.14*min(lum,1.2)));totalEmissiveRadiance+=hotE;}
  if(wOn>.5){float e=exp(-abs(fr)*3.2);totalEmissiveRadiance+=glow*e*(2.5+4.*cell);}`);
  // invisible: the world behind, bent a little at the edges
  f=f.replace('#include <opaque_fragment>',`#include <opaque_fragment>
  if(PP.w>.5){vec3 vv=normalize(vViewPosition);float d=abs(dot(normal,vv)),fz=pow(1.-d,3.);vec2 uv=gl_FragCoord.xy/res+normal.xy*.055/(1.+length(vViewPosition)*.030)*(1.-d*.6);vec3 bg=texture2D(tW,clamp(uv,vec2(.002),vec2(.998))).rgb;bg=bg/max(1.-max(bg.r,max(bg.g,bg.b)),1.2e-3);gl_FragColor.rgb=bg*(.985-.10*fz)+glow*(fz*.055+.010*step(.985,cell)*(.5+.5*sin(time*3.+cell*400.)))+reflectedLight.directSpecular*.05+hotE;}`);
  q.fragmentShader=f};
// light in the seams, the ring, the eyes, the drive, the rails. phase = place along the strip, code = which light it is
const EMV='uniform float flex,halfW;varying float ph,cd,oz;varying vec3 vp;void main(){ph=uv.x;cd=uv.y;vec3 p=position;float fk=clamp((abs(p.x)-halfW*.22)/(halfW*.78),0.,1.2);p.y+=flex*fk*fk;oz=position.z;vec4 m=modelViewMatrix*vec4(p,1.);vp=m.xyz;gl_Position=projectionMatrix*m;}';
const EMF=`varying float ph,cd,oz;varying vec3 vp;uniform float time,thr,ab,stv,chg,lsr,pw,ck,heat,wv,wOn;uniform vec3 glow;
float pls(float x,float n){return pow(.5+.5*cos(6.28318*x),n);}
void main(){float c=floor(cd+.5),b=0.;vec3 k=glow;float t=time;
  if(c<.5){b=.85+1.9*pls(ph*2.2-t*(.28+1.1*thr),14.);}
  else if(c<1.5){float a=pls(ph*2.-t*(.10+.9*thr+1.1*ab),9.);b=.30+1.0*thr+a*(.8+2.4*ab)+1.2*ab;k=mix(glow,vec3(.66,.60,1.),ab*.5);}
  else if(c<2.5){k=mix(glow,vec3(1.),.45);b=2.4+.7*sin(t*1.7+ph*9.);}
  else if(c<3.5){float p=ph;vec3 hot=mix(vec3(1.,.23,.035),vec3(.52,.58,1.),smoothstep(.05,.7,ab));k=mix(hot,vec3(1.),.35*ab*fract(p));b=(.12+1.5*thr*thr+5.0*ab)*(.45+.55*min(p,1.))*(.92+.08*sin(t*51.+p*40.));}
  else if(c<4.5){k=mix(glow,vec3(.62,.80,1.),chg);b=.45+chg*7.*(.65+.35*sin(t*70.+ph*160.));}
  else if(c<5.5){k=mix(glow,vec3(.9,.95,1.),.6);b=.9+.5*ph;}
  else if(c<6.5){k=mix(vec3(.55,.62,1.),vec3(1.),.3);b=.02+stv*6.*(.9+.1*sin(t*43.));}
  else if(c<7.5){k=vec3(1.,.05,.16);b=mix(.25,1.4,ph)+lsr*9.*ph;}
  else if(c<8.5){b=.80+1.7*pls(ph*1.3-t*(.22+.9*thr),16.);}
  else if(c<9.5){float r=ph;k=mix(glow,vec3(.86,.93,1.),smoothstep(.55,1.,r)*.6+.25*ab);b=(.16+1.5*thr+2.6*ab+1.2*stv)*(.18+.95*r*r)*(.80+.20*sin(r*46.-t*22.));}
  else if(c<10.5){k=vec3(1.,.16,.06);b=ph;}
  else{vec3 q=normalize(vp);float w=.5+.5*sin(ph*37.+t*3.1+sin(ph*91.-t*2.3)*2.);k=mix(glow,vec3(1.,.97,.92),.18+.5*w*w+.25*ab);b=.55+1.1*thr+2.2*ab+.45*w;}
  b*=pw*(1.-ck*(c>2.5&&c<4.5||c>5.5&&c<7.5?.35:1.));if(ck>.5&&b<.10)discard;gl_FragColor=vec4(k*b*1.7+vec3(.004),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function zenithMat(p,js,tx,flex,halfW,o){
  if(/^(e|de|ge)$/.test(p.k||'')){const m=new T.ShaderMaterial({uniforms:{...SU,flex:p.k==='de'?u(0):flex,halfW},vertexShader:EMV,fragmentShader:EMF,side:T.DoubleSide});m.userData.em=1;return m}
  const kind=o&&p.t?3:/skin/.test(p.t||'')?0:/blade/.test(p.t||'')?1:2,m=new T.MeshStandardMaterial({color:'#fff',vertexColors:true,map:tx[p.t]||null,roughness:kind<2?.45:p.k==='g'?.42:.40,metalness:kind<2?.4:.62,envMapIntensity:1.0,side:T.DoubleSide});
  if(tx[p.t+'_n']){m.normalMap=tx[p.t+'_n'];m.normalScale=new T.Vector2(.65,.65)}m.onBeforeCompile=skinShader(kind,p.k==='d'?u(0):flex,halfW,o);m.customProgramCacheKey=()=>'zenith'+kind+(o?.matte?'m':'');return m}
// seen from the seat the whole aircraft is a drawing made of light
let GH=null;export const ghostMat=()=>GH||(GH=new T.ShaderMaterial({uniforms:{...SU,flex:u(0),halfW:u(9.3),k:u(1),near:u(2.4)},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,side:T.DoubleSide,
  vertexShader:'uniform float flex,halfW;varying vec3 n,p,o;void main(){vec3 q=position;float fk=clamp((abs(q.x)-halfW*.22)/(halfW*.78),0.,1.2);q.y+=flex*fk*fk;o=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(q,1.);p=m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader:`varying vec3 n,p,o;uniform vec3 glow;uniform float k,time,near,heat;float ln(float x,float w){float f=abs(fract(x)-.5);float d=fwidth(x);return smoothstep(d*1.2+w,w*.5,.5-f);}
void main(){float d=length(p);float f=pow(1.-abs(dot(normalize(n),normalize(-p))),4.);float g=max(ln(o.z*1.6,.012),ln(o.x*1.6,.012))*.16;float s=.5+.5*cos(6.28318*(o.z*.04-time*.35));s=pow(s,30.)*.25;float a=(f*.42+g+s*g*3.)*smoothstep(near*.35,near,d)*k;gl_FragColor=vec4(mix(glow,vec3(1.,.35,.1),heat*.6)*a*.55,0.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`}));
// ---------- plasma: past Mach 10 the air itself burns ----------
export class Plasma{
  constructor(){const N=46,M=48,P=[],Q=[],I=[];for(let i=0;i<=N;i++){const t=i/N,z=t*t*36,r=.30+1.62*Math.pow(z/3.2,.52);for(let j=0;j<=M;j++){const a=j/M*Math.PI*2;P.push(Math.cos(a)*r*1.12,Math.sin(a)*r*.60,z);Q.push(j/M,t)}}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;I.push(a,b,a+1,a+1,b,b+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Q,2));g.setIndex(I);g.computeVertexNormals();
    this.mat=new T.ShaderMaterial({uniforms:{t:u(0),k:u(0),ins:u(0),sh:u(0)},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
      vertexShader:'varying vec3 n,p,o;varying vec2 q;void main(){q=uv;o=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;gl_Position=projectionMatrix*m;}',
      fragmentShader:`varying vec3 n,p,o;varying vec2 q;uniform float t,k,ins,sh;${NZ}
void main(){float z=o.z;float a=q.x*6.28318;vec3 c3=vec3(cos(a),sin(a),0.);
  float n1=n3(vec3(c3.xy*3.2,z*.32-t*17.+sh)),n2=n3(vec3(c3.xy*8.5,z*.9-t*34.+sh*2.)),w=n1*.62+n2*.38;
  float streak=smoothstep(.40,.84,w);float nv=abs(dot(normalize(n),normalize(-p)));float rim=ins>.5?1.-nv:pow(1.-nv,1.7)*smoothstep(.0,.42,nv+(w-.5)*.30)*2.1;
  float head=exp(-z*.34),fade=(1.-smoothstep(.30,1.,q.y))*(1.-.55*smoothstep(.2,.9,q.y)*(1.-w));
  vec3 c=mix(vec3(1.,.80,.62),vec3(1.,.34,.12),smoothstep(0.,2.2,z));c=mix(c,vec3(1.,.13,.34),smoothstep(3.,12.,z));c=mix(c,vec3(.42,.20,1.),smoothstep(10.,26.,z));
  float e=(rim*(.22+1.25*streak)+head*.80*(.45+.9*w)*smoothstep(.0,.5,nv))*fade;if(ins>.5)e=(streak*.55+head*.25)*fade*.55*smoothstep(.2,2.5,length(p));
  gl_FragColor=vec4(c*e*k*k*1.35,0.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`});
    this.g=new T.Group();this.a=new T.Mesh(g,this.mat);this.b=new T.Mesh(g,this.mat.clone());this.b.material.uniforms.sh.value=7.3;this.b.scale.set(1.28,1.34,1.12);this.g.add(this.a,this.b);for(const m of[this.a,this.b]){m.frustumCulled=false;m.renderOrder=7}
    this.lamp=new T.PointLight('#ff7a3c',0,40,1.6);this.g.add(this.lamp);this.lamp.position.set(0,3.5,5);this.g.visible=false}
  // k strength, inside: seen from the cockpit
  set(k,t,inside){const v=k>.004;this.g.visible=v;if(!v)return;const f=k*(.88+.12*Math.sin(t*39)*Math.sin(t*23));for(const m of[this.a,this.b]){const U=m.material.uniforms;U.t.value=t%200;U.k.value=f;U.ins.value=inside?1:0}this.b.visible=!inside;this.lamp.intensity=inside?0:f*55}
  dispose(){this.a.geometry.dispose();this.a.material.dispose();this.b.material.dispose()}
}
// ---------- the energy shield: takes one crash, then needs a while to charge ----------
export class Shield{
  constructor(){const g=new T.IcosahedronGeometry(1,5);this.m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{t:u(9),glow:SU.glow,hit:u(V(0,-1,0)),k:u(0)},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    vertexShader:'varying vec3 o,n,p;void main(){o=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader:`varying vec3 o,n,p;uniform float t,k;uniform vec3 glow,hit;
float hx(vec2 q){q=abs(q);return max(dot(q,vec2(.5,.8660254)),q.x);}
vec2 cell(vec2 q,out vec2 id){vec2 r=vec2(1.,1.7320508),h=r*.5,a=mod(q,r)-h,b=mod(q-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;id=q-g;return g;}
void main(){vec3 d=normalize(o),a=abs(d);vec2 q=a.x>a.y&&a.x>a.z?d.yz/a.x:a.y>a.z?d.xz/a.y:d.xy/a.z;vec2 id;vec2 g=cell(q*7.,id);float e=smoothstep(.40,.49,hx(g));
  float ds=acos(clamp(dot(d,normalize(hit)),-1.,1.)),w=ds-t*3.4,ring=exp(-w*w*16.)*exp(-t*1.1),near=exp(-ds*2.2)*exp(-t*3.2);float rim=pow(1.-abs(dot(normalize(n),normalize(-p))),2.5);
  float r=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);float b=(e*.9+.18*r+.08)*(ring*2.6+near*5.)+rim*.35*exp(-t*1.6);gl_FragColor=vec4(mix(glow,vec3(1.),clamp(near*.8+ring*.25,0.,.8))*b*k,0.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`}));this.m.frustumCulled=false;this.m.renderOrder=8;this.m.visible=false;this.t=9}
  hit(dir){this.t=0;this.m.material.uniforms.hit.value.copy(dir)}
  update(dt,jet,f){this.t+=dt;this.m.visible=this.t<2.2;if(!this.m.visible)return;this.m.position.copy(jet.position);this.m.quaternion.copy(jet.quaternion);const w=1-(f?.sweep||0);const u=jet.userData;if(u.id==='srp')this.m.scale.set(6.5+6*w,4.6,16.5);else if(f?.s.suit)this.m.scale.set(1.3,1.5,1.3);else this.m.scale.set(u.wing.x*1.22,Math.max(3.4,u.wing.x*.32),u.len*.62);this.m.material.uniforms.t.value=this.t;this.m.material.uniforms.k.value=1.1}
}
// ---------- the two drones ----------
const F0=[V(-15.5,1.8,8.5),V(15.5,1.8,8.5)],q1=new T.Quaternion(),q2=new T.Quaternion(),v1=V(),v2=V(),v3=V(),EU=new T.Euler(0,0,0,'YXZ');
export class Nadirs{
  constructor(c){this.c=c;this.g=new T.Group();c.scene.add(this.g);this.L=[];this.door=0;this.st='in';this.t=0;this.ql=new T.Quaternion();this.tg=null;this.has=false}
  fit(jet){this.reset();this.g.clear();for(const d of this.L)d.f.dispose();this.L=[];const t=jet?.userData.drone;this.has=!!t;this.tpl=t;if(!t)return;for(const s of[0,1]){const m=t.g.clone(true),n=[];m.traverse(o=>{if(o.userData.a!=null)n.push(o)});const f=new Plume('srp',.155,1,s+4,{core:0,fl:.62});f.g.position.set(0,.03,1.84);m.add(f.g);m.visible=false;this.g.add(m);this.L.push({m,n,f,o:V(),v:V(),s:s?1:-1,k:0,wing:0,fl:0,ph:s*2.1,beam:0,roll:0})}}
  reset(){this.st='in';this.t=0;this.door=0;this.tg=null;for(const d of this.L){d.m.visible=false;d.beam=0;d.wing=0;d.v.set(0,0,0)}}
  get out(){return this.st==='out'||this.st==='go'}
  toggle(){if(this.st==='in'){this.st='go';this.t=0;for(const d of this.L){d.o.set(d.s*.50,-.12,this.tpl.z);d.v.set(0,0,0);d.fl=0;d.wing=0;d.lit=0}return 1}if(this.st==='out'){this.st='back';this.t=0;return-1}return 0}
  // f flight, dt, tgt: what the pilot is shooting at right now
  update(dt,f,time,night,tgt,S){if(!this.has)return;this.t+=dt;const go=this.st==='go',back=this.st==='back',c=this.c;const want=(go&&this.t<2.2)||(back&&this.near)?1:0;this.door=clamp(this.door+(want?1.5:-.9)*dt,0,1);
    if(this.st==='in'){return}this.ql.slerp(f.quat,1-Math.exp(-dt*5.2));if(go&&this.t<1.4)this.ql.copy(f.quat);let home=0,near=0;const M=f.mach||0,tight=1-.34*sm(1,8,M);
    for(const d of this.L){const i=d.s>0?1:0;let to=v1.copy(F0[i]).multiplyScalar(tight);to.y+=Math.sin(time*.9+d.ph)*.35;to.x+=Math.sin(time*.63+d.ph*2.)*.4;let w=2.1,fr=0;
      if(go){const t=this.t-i*.35;if(t<.75){to.set(d.s*.50,-.12,this.tpl.z);w=30}else if(t<1.55){to.set(d.s*(.5+1.2*(t-.75)),-.12-4.4*sm(.75,1.55,t),this.tpl.z+.6);w=9}else{fr=1;w=lerp(1.0,2.1,sm(1.55,4,t));if(!d.lit){d.lit=1;c.snd.play('ignite',.35,1.7)}}if(t>5&&i)this.st='out'}
      if(back){const t=this.t;if(t<2.6){to.set(d.s*2.1,-4.6,this.tpl.z+.4);w=2.4}else if(t<4.4){to.set(d.s*.50,-3.2,this.tpl.z);w=3.2;near=1}else{to.set(d.s*.50,-.12,this.tpl.z);w=4;near=1;if(d.o.distanceTo(to)<.16)home++}}
      // a critically damped spring, so they swing out and settle like something with weight
      const e=Math.exp(-w*dt);v2.copy(d.o).sub(to);v3.copy(d.v).addScaledVector(v2,w).multiplyScalar(dt);d.v.addScaledVector(v3,-w).multiplyScalar(e);d.o.copy(to).add(v2.add(v3).multiplyScalar(e));
      const wg=go&&this.t-i*.35<1.0||back&&this.t>2.3?0:1;d.wing+=clamp(wg-d.wing,-1.1*dt,1.1*dt);d.fl+=clamp((go&&this.t-i*.35<1.5||back&&this.t>3?0:1)-d.fl,-1.5*dt,1.5*dt);
      q1.copy(this.ql).slerp(f.quat,clamp(1-Math.abs(d.o.x)/6,0,1));d.m.position.copy(d.o).applyQuaternion(q1).add(f.pos);d.roll+=(clamp(-d.v.x*.06,-.7,.7)-d.roll)*Math.min(1,dt*5);q2.setFromEuler(EU.set(clamp(d.v.y*.03,-.3,.3),0,d.roll));d.m.quaternion.copy(q1).multiply(q2);d.m.visible=true;
      const fold=1-d.wing*(1-.8*(f.sweep||0));this.tpl.pose(fold);d.n.forEach((n,k)=>{n.matrix.copy(this.tpl.nodes[k].matrix);n.matrixWorldNeedsUpdate=true});d.f.set(d.fl*(.42+.58*Math.max(f.ab||0,f.throttle*.4)),time,{thr:1,night,alt:f.pos.y});
      // they shoot what the pilot shoots
      const T0=tgt&&tgt.hp>0&&this.st==='out'?tgt:null,D0=T0?v1.copy(T0.pos).sub(d.m.position).length():1e9;d.cd=(d.cd||0)-dt;if(T0&&D0<16000&&d.beam<=0&&d.cd<0){d.beam=.42;d.cd=.75+i*.12;c.snd.tone(2300-i*300,.10,.03,'sawtooth',700)}
      if(d.beam>0){d.beam-=dt;if(T0&&D0<16000){v2.copy(d.m.position).addScaledVector(v3.set(0,0,-1).applyQuaternion(d.m.quaternion),1.4);beam(S,v2,T0.pos,.5,.6);c.burn(T0,dt*.45,D0,dt)}}}
    this.near=near;if(back&&home===2){this.st='in';for(const d of this.L)d.m.visible=false;c.done?.()}}
  shift(){}
}
// a beam: a white core inside a red one, with a flare at each end
export function beam(S,a,b,k=1,w=1){const j=R(.85,1.15);S.add(a,.055*w,b,.07*w,2.6*k*j,.10*k,.35*k,1);S.add(a,.018*w,b,.02*w,16*k*j,5*k,8*k,1);S.add(a,.42*w*j,a,.42*w*j,3*k,.25*k,.7*k,0);S.add(b,1.1*w*j,b,1.1*w*j,7*k,1.4*k,2.2*k,1)}
// ---------- the screens ----------
// the band under the head up display that only this aircraft has
export function drawBand(c,cx,y,u,o,txt,ln){const{mach,sweep,temp,las,chg,dr,skin}=o;c.save();
  // the shape of the aircraft right now, from above
  const s=2.15*u,x0=cx,ya=y,W=(p,k)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(x0+q[0]*s,ya+q[1]*s):c.moveTo(x0+q[0]*s,ya+q[1]*s));k&&c.closePath();c.stroke()};if(o.plan){const P=o.plan,k2=26/P.l,pq=(q)=>[q[0]*k2,(q[1]-P.z0)*k2-13];for(const p of P.p||[])W(p.map(pq),1)}else{W([[-.2,-13],[-1.2,-7.2],[-2.3,1.5],[-2.75,7],[-2.6,11.6],[2.6,11.6],[2.75,7],[2.3,1.5],[1.2,-7.2],[.2,-13],[0,-7.4]],1);
  for(const d of[-1,1])for(const[x,z,L,a,b]of[[2.0,1.75,8.45,28,80],[2.1,2.75,7.35,45,80.8],[2.2,3.75,6.05,62,81.6],[1.2,-6.1,2.95,34,81]]){const q=lerp(a,b,sweep)*D;W([[d*x,z],[d*(x+Math.cos(q)*L),z+Math.sin(q)*L]])}}
  const w=66*u,L=cx-160*u,Q=cx+94*u;if(!o.plan)txt(sweep<.03?'WINGS WIDE':sweep>.97?'DART':'FOLDING '+Math.round(sweep*100)+'%',cx,y+36*u,10);
  const bar=(x,yy,n,v)=>{txt(n,x,yy-8*u,10,'left');c.globalAlpha*=.4;c.strokeRect(x,yy,w,5*u);c.globalAlpha/=.4;c.fillRect(x,yy,w*clamp(v,0,1),5*u)};
  bar(L,y-14*u,'SKIN '+temp.toLocaleString('en-US')+' C',temp/2400);txt(dr,L,y+8*u,10,'left');txt(skin.toUpperCase(),L,y+23*u,10,'left');
  if(las!=null){bar(Q,y-14*u,'LASER '+Math.round(las*100)+'%',las);if(chg!=null)bar(Q,y+14*u,chg>0?'RAILGUN CHARGING':'RAILGUN',chg)}c.restore()}
// The room: no windows. A seat, two armrests, a bow of light in front, and the world on every wall.
export function buildRoom(k){const{C:me,act,mesh,bx,std,btn,tog,lever,label,mB,mK,mM,mR,mY,PAGES}=k,root=me.root,glow=SKINS[SER.skin].g,gc=new T.Color(...glow),line=(c,o)=>new T.LineBasicMaterial({color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false});
  const dark=std('#23272e',.46,.25),pad=std('#2a2d33',.92,.03),trim=std('#4a5058',.36,.6),lit=new T.MeshBasicMaterial({color:gc.clone().multiplyScalar(1.4)});dark.envMapIntensity=1.25;trim.envMapIntensity=1.3;pad.envMapIntensity=1;me.own2=[dark,pad,trim,lit];
  // the wall screens: a cage of six sided panels, only their edges can be seen
  {const pts=[],ico=new T.IcosahedronGeometry(1,3),P=ico.attributes.position,key=new Map(),cn=[],a=V(),b=V(),c=V(),id=p=>[p.x,p.y,p.z].map(x=>x.toFixed(3)).join();for(let i=0;i<P.count;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1);c.fromBufferAttribute(P,i+2);const m=a.clone().add(b).add(c).normalize(),j=cn.push(m)-1;for(const[p,q]of[[a,b],[b,c],[c,a]]){const e=[id(p),id(q)].sort().join('|');(key.get(e)||key.set(e,[]).get(e)).push(j)}}
    const put=p=>pts.push(p.x*1.22,p.y*1.02-.02,p.z*1.45+.12);for(const l of key.values())if(l.length===2){put(cn[l[0]]);put(cn[l[1]])}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));me.cage=new T.LineSegments(g,line(gc,.085));root.add(me.cage)}
  // seat: a shell that holds the pilot, open to the sides
  for(const[w,h,d,x,y,z,rx,m]of[[.44,.09,.52,0,-.80,.10,.06,pad],[.38,.52,.09,0,-.56,.37,.22,pad],[.22,.13,.08,0,-.245,.435,.22,pad],[.52,.05,.60,0,-.865,.10,.06,dark],[.46,.60,.04,0,-.55,.42,.22,dark]]){const q=mesh(root,bx(w,h,d),m,x,y,z);q.rotation.x=rx}for(const s of[-1,1]){const q=mesh(root,bx(.010,.52,.010),lit,s*.215,-.56,.392);q.rotation.x=.22}
  // armrests with real switches
  const CL=new T.Group(),CR=new T.Group();for(const[s,G]of[[-1,CL],[1,CR]]){const sh=new T.Shape();sh.moveTo(-.10,-.44);sh.lineTo(.10,-.44);sh.lineTo(.115,.10);sh.lineTo(.07,.40);sh.lineTo(-.07,.40);sh.lineTo(-.115,.10);sh.closePath();const e=new T.ExtrudeGeometry(sh,{depth:.035,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:3});G.position.set(s*.43,-.50,-.16);G.rotation.set(-Math.PI/2+.10,0,0);root.add(G);mesh(G,e,dark,0,0,-.044);const ed=mesh(G,new T.TubeGeometry(new T.CatmullRomCurve3([[-.123,-.44],[-.123,.10],[-.078,.405],[.078,.405],[.123,.10],[.123,-.44]].map(p=>V(p[0],p[1],-.012)),false,'catmullrom',.05),60,.0022,6),lit);ed.renderOrder=1;mesh(root,bx(.05,.32,.10),trim,s*.43,-.70,.05)}
  // the bow: a thin arm across the front that carries the buttons, screens of light float above it
  const bow=new T.Group();root.add(bow);const arc=(r,y,a0,a1,n=40)=>new T.CatmullRomCurve3([...Array(n+1)].map((_,i)=>{const a=lerp(a0,a1,i/n);return V(Math.sin(a)*r,y,-Math.cos(a)*r)}));mesh(bow,new T.TubeGeometry(arc(.70,-.462,-1.0,1.0),70,.013,10),trim);mesh(bow,new T.TubeGeometry(arc(.694,-.449,-.98,.98),70,.0022,6),lit);
  const slab=(a,w,h,y,tilt)=>{const g=new T.Group();g.position.set(Math.sin(a)*.70,y,-Math.cos(a)*.70);g.rotation.set(0,-a,0);const q=new T.Group();q.rotation.x=tilt;g.add(q);root.add(g);return q};
  const P=slab(0,0,0,-.490,-.62);mesh(P,bx(.40,.092,.012),dark,0,.0,-.006);const PL=slab(-.52,0,0,-.488,-.62),PR=slab(.52,0,0,-.488,-.62);for(const q of[PL,PR])mesh(q,bx(.215,.092,.012),dark,0,0,-.006);
  const row=(par,L,x0,y,dx,sz)=>L.forEach((q,i)=>btn(par,q[0],q[1],x0+i*dx,y,sz));
  row(P,[['apAlt','ALT|HOLD'],['apHdg','HDG|HOLD'],['apNav','NAV|HOLD'],['apSpd','AUTO|THR'],['dash','SPEED|RUN'],['hud','HUD'],['radar','RADAR'],['caution','MASTER|CAUTION']],-.168,.022,.048,.032);row(P,[['arm','MASTER|ARM'],['wsel','WPN|SEL'],['drones','NADIRS'],['skin','SKIN'],['flare','FLARE'],['wpt','NEXT|WPT'],['cat','CAT|LAUNCH'],['canopy','HATCH']],-.168,-.020,.048,.032);
  // screens of light
  const mk=(w,h,px,py,par,x,y,z,cells,bend)=>{const cv=document.createElement('canvas');cv.width=px;cv.height=py;const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;const mat=new T.MeshBasicMaterial({map:t,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,depthWrite:false,side:T.DoubleSide,opacity:1});mat.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\nfloat la=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));gl_FragColor=vec4(diffuseColor.rgb*1.25,clamp(.42+la*.5,0.,.92));')};
    const g=new T.PlaneGeometry(w,h,18,1),A=g.attributes.position;for(let i=0;i<A.count;i++){const X=A.getX(i);A.setZ(i,X*X*bend)}const m=mesh(par,g,mat,x,y,z);m.renderOrder=4;const pt=[[-w/2,h/2],[-w/2+.016,h/2+.006],[w/2-.016,h/2+.006],[w/2,h/2],[w/2,-h/2],[w/2-.016,-h/2-.006],[-w/2+.016,-h/2-.006],[-w/2,-h/2],[-w/2,h/2]],lg=new T.BufferGeometry().setFromPoints(pt.map(p=>V(p[0],p[1],p[0]*p[0]*bend+.001)));const l=new T.Line(lg,line(gc,.8));l.position.set(x,y,z);l.renderOrder=5;par.add(l);
    const S={cv,t,mat,m,cells,c:cv.getContext('2d'),w,h,holo:1};cells.forEach((c,i)=>{const hw=w/cells.length,hit=new T.Mesh(new T.PlaneGeometry(hw-.004,h),new T.MeshBasicMaterial({visible:false}));hit.position.set(x-w/2+hw*(i+.5),y,z+.004);par.add(hit);hit.userData.c={id:'disp',name:'Screen: click for the next page',click:()=>{S.cells[i]=PAGES[(PAGES.indexOf(S.cells[i])+1)%PAGES.length];act._click?.()},get:()=>0,anim(){},hit};me.hits.push(hit)});me.disp.push(S)};
  mk(.150,.150,460,460,slab(-.235,0,0,-.352,-.26),0,0,0,['PFD'],.35);mk(.150,.150,460,460,slab(.235,0,0,-.352,-.26),0,0,0,['MAP'],.35);mk(.150,.150,460,460,slab(-.60,0,0,-.345,-.22),0,0,0,['ENG'],.35);mk(.150,.150,460,460,slab(.60,0,0,-.345,-.22),0,0,0,['STR'],.35);
  // a small live model of the aircraft made of light
  {const G=new T.Group();G.position.set(0,-.375,-.66);G.rotation.x=.30;G.scale.setScalar(.0082);root.add(G);me.mini=G;const j=SER.jet?.userData;if(j?.body){const c=j.body.clone(true),n=[],L=[];c.traverse(o=>{if(o.userData.a!=null)n.push(o)});const gm=ghostMat().clone();gm.uniforms={...ghostMat().uniforms,k:u(2.1),near:u(.02)};c.traverse(o=>{if(o.isMesh){if(o.material.userData.em||!o.userData.skin)L.push(o);else{o.material=gm;o.castShadow=o.receiveShadow=false;o.customDepthMaterial=undefined;o.renderOrder=5}}else if(!o.isGroup)L.push(o)});for(const o of L)o.removeFromParent();c.position.set(0,0,0);G.add(c);me.miniN=n;me.own2.push(gm)}
    const rg=new T.BufferGeometry().setFromPoints([...Array(65)].map((_,i)=>V(Math.cos(i/32*Math.PI)*.082,0,Math.sin(i/32*Math.PI)*.12)));const l=new T.Line(rg,line(gc,.55));l.position.set(0,-.415,-.655);root.add(l)}
  // left arm: engines and the shape of the aircraft
  lever(CL,'gear','GEAR',-.055,.315,'wheel',.045);lever(CL,'stovl','HOVER',.0,.315,'yel',.045);lever(CL,'sweep','WINGS',.055,.315,'pad',.045);lever(CL,'park','PARK|BRAKE',-.06,.175,'yel',.04);tog(CL,'flaps','FLAPS',0,.19);tog(CL,'brake','AIR|BRAKE',.055,.19);tog(CL,'engL','ENG|LEFT',-.055,-.21);tog(CL,'engR','ENG|RIGHT',0,-.21);tog(CL,'burner','BURNER',.055,-.21);tog(CL,'limiter','AOA|LIMITER',-.055,-.30);tog(CL,'targets','NEW|TARGETS',0,-.30);tog(CL,'fuelCut','MAP|RANGE',.055,-.30);
  [['batt','POWER'],['nav','NAV|LIGHTS'],['strobe','STROBE'],['land','LANDING|LIGHT'],['panel','PANEL|LIGHTS'],['nvg','NIGHT|VISION'],['smoke','SMOKE']].forEach((q,i)=>tog(CR,q[0],q[1],-.055+(i%3)*.055,.33-Math.floor(i/3)*.082));
  // throttle: a slab that slides. stick: a short grip on the right
  {const t=new T.Group();t.position.set(-.43,-.47,-.12);root.add(t);mesh(t,bx(.085,.030,.060),mK,0,.030,0);mesh(t,bx(.070,.004,.006),lit,0,.047,-.018);mesh(t,bx(.012,.04,.03),mM,0,.005,0);me.thr=t;me.thr0=[-.02,.15]}
  {const s=new T.Group();s.position.set(.43,-.48,-.17);root.add(s);mesh(s,new T.CylinderGeometry(.014,.024,.03,20),mM,0,.012,0);const q=mesh(s,new T.CapsuleGeometry(.0205,.075,5,16),mK,0,.075,0);q.rotation.x=-.16;q.scale.z=1.25;mesh(s,bx(.048,.026,.05),mK,0,.128,-.012);mesh(s,bx(.03,.004,.004),lit,0,.142,-.030);mesh(s,new T.CylinderGeometry(.006,.006,.012,12),mR,.010,.146,-.010);me.stick=s;me.sk=.18}
  {const gr=new T.Group();gr.position.set(0,-.70,-.17);root.add(gr);const h=new T.Group();gr.add(h);const rg=mesh(h,new T.TorusGeometry(.036,.008,8,26),mY);rg.scale.y=1.25;label(gr,'EJECT',0,-.066,.012,.055,0,'#ffd23c');k.reg('eject',gr,(c,v)=>{h.position.y=v*.05},.12,.16,.06)}
  me.glass=null;me.combiner=null}
export function tickRoom(me,s){const g=SU.glow.value;if(me.cage){me.cage.material.color.copy(g);me.cage.material.opacity=lerp(.085,.05,s.night)}const j=SER.jet?.userData;if(me.miniN&&j?.nodes)me.miniN.forEach((n,i)=>{const q=j.nodes[i];if(q){n.matrix.copy(q.matrix);n.matrixWorldNeedsUpdate=true}});if(me.mini)me.mini.rotation.y=Math.sin(SU.time.value*.35)*.16}
