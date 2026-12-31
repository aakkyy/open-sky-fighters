// Engine exhaust. The burner flame is a real volume: every ray is marched through a hot jet that glows and also blocks what is
// behind it, so it reads as fire in full sunlight and from every angle. Behind it sits the engine itself: a turbine face, flame
// holder rings and a liner that heat up with the throttle, so no nozzle is an empty tube.
import * as T from 'three';
// a flame body, b blue mantle by the nozzle, d shock discs, mix how much of the body burns blue, n discs, s disc spacing and L length in nozzle radii
const KIND={
 def:{a:[1.0,.36,.07],b:[.24,.36,1.0],d:[1.0,.74,.42],mix:.18,n:7,s:2.3,L:15},
 f135:{a:[1.0,.38,.08],b:[.26,.36,1.0],d:[1.0,.76,.44],mix:.16,n:8,s:2.5,L:17},
 f119:{a:[1.0,.42,.12],b:[.24,.40,1.0],d:[1.0,.80,.52],mix:.22,n:8,s:2.2,L:15},
 f110:{a:[1.0,.37,.06],b:[.30,.32,1.0],d:[1.0,.76,.40],mix:.12,n:8,s:2.4,L:17},
 f100:{a:[1.0,.35,.06],b:[.28,.34,1.0],d:[1.0,.72,.38],mix:.16,n:8,s:2.3,L:16},
 f414:{a:[1.0,.40,.13],b:[.27,.38,1.0],d:[1.0,.78,.54],mix:.42,n:7,s:2.2,L:14},
 al31:{a:[1.0,.34,.08],b:[.36,.33,1.0],d:[1.0,.70,.42],mix:.46,n:9,s:2.4,L:19},
 rd33:{a:[1.0,.35,.05],b:[.26,.36,1.0],d:[1.0,.72,.36],mix:.14,n:7,s:2.1,L:14},
 j58:{a:[1.0,.46,.13],b:[.30,.40,1.0],d:[1.0,.84,.58],mix:.24,n:13,s:2.5,L:28},
 m88:{a:[1.0,.42,.20],b:[.40,.34,1.0],d:[1.0,.78,.60],mix:.44,n:7,s:2.2,L:14},
 d30:{a:[1.0,.46,.12],b:[.34,.38,1.0],d:[1.0,.80,.50],mix:.26,n:9,s:2.4,L:21},
 oly:{a:[1.0,.44,.13],b:[.30,.38,1.0],d:[1.0,.80,.52],mix:.30,n:6,s:2.2,L:11},
 xlr:{a:[1.0,.62,.34],b:[.62,.60,1.0],d:[1.0,.90,.74],mix:.55,n:8,s:3.0,L:30},
 srb:{a:[1.0,.74,.42],b:[1.0,.86,.62],d:[1.0,.95,.80],mix:.75,n:5,s:3.4,L:34},
 sera:{a:[.42,.36,1.0],b:[.20,.46,1.0],d:[.92,.90,1.0],m:[.80,.66,1.0],mix:.5,n:11,s:2.7,L:22},
 ej:{a:[1.0,.42,.17],b:[.32,.36,1.0],d:[1.0,.80,.56],mix:.38,n:8,s:2.2,L:15}};
const OF={f35:'f135',f22:'f119',f16:'f110',f15:'f100',f14:'f110',f18:'f414',b1:'f110',su37:'al31',su30:'al31',su57:'al31',j20:'al31',mig29:'rd33',sr71:'j58',typhoon:'ej',rafale:'m88',tejas:'f414',mig31:'d30',conc:'oly',x15:'xlr',x43:'srb',srp:'sera',eqx:'sera',cos:'sera',coh:'sera',cog:'sera',umb:'sera',apg:'sera',psc:'sera'};
const NOISE=`float h3(vec3 q){q=fract(q*.3183099+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const VS=`varying vec3 p;varying vec3 o;uniform float len;void main(){float z=position.z*(len+.9)-.9;p=vec3(position.xy*mix(1.06,1.9,smoothstep(.5,len,z)),z);o=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
// local space: x and y in nozzle radii, z in nozzle radii behind the exit
const FS=`precision highp float;varying vec3 p,o;uniform float t,k,len,sp,nd,steps,seed,amp,bm,flash;uniform vec3 cA,cB,cD,cM;
${NOISE}float ign(vec2 q){return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));}
// colour of the burning gas from its edge (0) to the hottest part (1)
vec3 fire(float h){return mix(cA*vec3(.85,.52,.40),mix(cA,cM,smoothstep(.45,1.1,h)),smoothstep(0.,.45,h));}
vec4 em(vec3 q){float z=q.z,r=length(q.xy),x=clamp(z/len,0.,1.),u=z/sp;u*=1.+u*.022;
  float dec=exp(-u/(nd*.62));
  // turbulence is drawn out along the stream and races away from the nozzle
  float n1=ns(vec3(q.xy*1.5,z*.42-t*23.)+seed),n2=ns(vec3(q.xy*3.6,z*.95-t*41.)+seed*1.7),tb=n1*.62+n2*.38;
  // the jet swells and pinches from shock to shock, then frays
  float R=(.90-.13*cos(u*6.28318)*dec*step(0.,z))*(1.-.30*x)+.10*x;
  if(z<0.)R=.78+.12*smoothstep(-.6,0.,z);
  r+=(tb-.5)*(.05+1.15*x*x+.22*x)*smoothstep(0.,1.2,z);
  float e=r/R,body=1.-smoothstep(.62,1.10,e),core=1.-smoothstep(.0,.78,e);
  // the tail breaks into licks instead of fading like a gradient
  float lick=smoothstep(.0,.42,(1.-x)*1.18-(tb*.95-.12)*x);
  float on=smoothstep(-.9,-.1,z)*lick;
  float heat=core*(1.-.62*x)*(.72+.56*tb);
  float blue=exp(-u*1.15),mant=exp(-pow((e-.93)/.17,2.))*smoothstep(-.15,.55,z);
  vec3 c=fire(heat)*body*(.22+1.30*heat*heat+.25*heat)*mix(1.,.30,bm*blue);
  // hydrogen and carbon burn blue at the rim by the nozzle, before the soot starts to glow
  c+=cB*(mant*(.30+.55*bm)+body*bm*.34*(.6+.8*tb))*blue+cB*mant*bm*.10*(1.-x);
  float a=body*(.30+.72*core)*(1.-.40*bm*blue)*(1.-.42*x);
  // shock discs: flat and brilliant on the axis, with a hot wake behind and the oblique shocks crossing in front
  float n=floor(u),f=(fract(u)-.42)*sp;
  if(z>0.&&n<nd){float w=exp(-n*2.1/nd)*(.82+.36*n2),rr=length(q.xy)*(1.+n*.055);
    float wake=f>0.?exp(-f/(sp*.20)):exp(f/(sp*.035));float disc=wake*exp(-rr*rr/(.085+.05*exp(-abs(f)*6.)));
    float cone=exp(-pow((rr-abs(f)*.62)/.075,2.))*(1.-smoothstep(.05,max(.06,sp*.56),abs(f)))*.34;
    c+=cD*w*(disc*8.5+cone*.9);a+=disc*w*.8;}
  return vec4(c*on,a*on);}
void main(){vec3 d=normalize(p-o);vec3 a=(vec3(-2.,-2.,-.9)-o)/d,b=(vec3(2.,2.,len)-o)/d;vec3 mi=min(a,b),ma=max(a,b);float t0=length(p-o),t1=min(ma.x,min(ma.y,ma.z));if(t1<=t0)discard;
  // leave out the empty corners of the box, so every step lands in the flame
  float A=dot(d.xy,d.xy),B=dot(o.xy,d.xy),C=dot(o.xy,o.xy)-2.1,D=B*B-A*C;if(A>1e-7){if(D<=0.)discard;D=sqrt(D);t0=max(t0,(-B-D)/A);t1=min(t1,(-B+D)/A);if(t1<=t0)discard;}
  float s=(t1-t0)/steps,j=ign(gl_FragCoord.xy),Tr=1.;vec3 c=vec3(0.);
  for(float i=0.;i<steps;i+=1.){vec4 e=em(o+d*(t0+(i+j)*s));float al=1.-exp(-e.a*s*k);c+=Tr*e.rgb*s*k;Tr*=1.-al;if(Tr<.03)break;}
  c*=amp*(1.+flash);gl_FragColor=vec4(c,(1.-Tr)*.92);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// the inside of the engine, seen through the nozzle
const HV=`varying vec3 q;varying vec3 nn;void main(){q=position;nn=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const HF=`precision highp float;varying vec3 q,nn;uniform float t,k,dry,dk,amb,seed,z0;${NOISE}
void main(){float r=length(q.xy),a=atan(q.y,q.x);vec3 c;
  if(q.z<z0+.02){float ring=0.;for(int i=0;i<3;i++){float R=i==0?.30:i==1?.54:.76;ring=max(ring,1.-smoothstep(.030,.048,abs(r-R)));}
    float sp=1.-smoothstep(.018,.034,abs(sin(a*6.))*r*.166+step(r,.20));float blade=.5+.5*sin(a*54.+r*7.),hub=1.-smoothstep(.17,.20,r);
    vec3 met=vec3(.20,.18,.17)*(.35+.4*blade)*(1.-.5*hub);met=mix(met,vec3(.30,.27,.25),max(ring,sp));c=met*amb;
    // dry: the last turbine stage glows dull red. Lit: the gutters hold a white hot fire
    float fl=.72+.56*ns(vec3(q.xy*5.,t*17.+seed));float an=smoothstep(.16,.30,r)*(1.-smoothstep(.84,.97,r));
    c+=vec3(1.,.17,.025)*an*dry*dry*dk*(.34+.40*blade)*(1.-.55*max(ring,sp));
    c+=vec3(1.,.66,.30)*k*(3.4+3.8*max(ring,sp)+1.8*an)*fl;}
  else{float z=(q.z-z0)/max(-z0,.01);float rib=.80+.20*smoothstep(.25,.5,abs(fract(z*7.)-.5));c=vec3(.17,.155,.145)*rib*amb*(.35+.65*z);c+=vec3(1.,.20,.03)*dry*dry*dk*.13*(1.-z)*(1.-z);c+=vec3(1.,.50,.17)*k*mix(3.0,.55,z)*rib*(.8+.4*ns(vec3(a*3.,z*4.-t*14.,seed)));}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
let GEO,DISC;const cl=(x,a,b)=>x<a?a:x>b?b:x;
export class Plume{
  // r nozzle radius in metres, sq squash for flat nozzles, core: how deep the engine face sits in radii (0 leaves it out), cr its radius
  constructor(id,r,sq=1,seed=0,{core=2.1,cr=.84,fl=1}={}){const K=KIND[OF[id]||'def'];this.K=K;this.r=r;this.L=K.L*fl;this.seed=Math.abs(seed)*1.618%1;GEO=GEO||new T.CylinderGeometry(1,1,1,20,6).rotateX(Math.PI/2).translate(0,0,.5);
    this.mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,side:T.FrontSide,vertexShader:VS,fragmentShader:FS,uniforms:{t:{value:0},k:{value:0},len:{value:K.L},sp:{value:K.s},nd:{value:K.n},steps:{value:28},seed:{value:seed*7.3},amp:{value:1},flash:{value:0},bm:{value:K.mix},cA:{value:new T.Vector3(...K.a)},cB:{value:new T.Vector3(...K.b)},cD:{value:new T.Vector3(...K.d)},cM:{value:new T.Vector3(...(K.m||[1,.62,.24]))}}});
    this.g=new T.Group();this.m=new T.Mesh(GEO,this.mat);this.m.frustumCulled=false;this.m.renderOrder=6;this.g.add(this.m);this.g.scale.set(r,r*sq,r);this.m.visible=false;
    if(core){const z0=-core;this.hot=new T.ShaderMaterial({vertexShader:HV,fragmentShader:HF,side:T.DoubleSide,uniforms:{t:{value:0},k:{value:0},dry:{value:0},dk:{value:1},amb:{value:1},seed:{value:seed*3.1},z0:{value:z0}}});
      this.disc=new T.Mesh(DISC||(DISC=new T.CircleGeometry(1,48)),this.hot);const dg=new T.CircleGeometry(cr,48).translate(0,0,z0),lm=this.hot.clone();lm.side=T.BackSide;lm.uniforms=this.hot.uniforms;this.disc=new T.Mesh(dg,this.hot);this.liner=new T.Mesh(new T.CylinderGeometry(cr*.97,cr,core*.86,40,1,true).rotateX(Math.PI/2).translate(0,0,z0+core*.43),lm);this.g.add(this.disc,this.liner)}
    this.v=0;this.on=0;this.t0=0;this.lt=-1;this.fl=0}
  // k 0..1 burner, t time. thr throttle, night 0..1, alt metres. The burner lights with a bang: a short bright puff, then the flame stretches out
  set(k,t,{thr=0,night=0,alt=0}={}){const dt=this.lt<0?1:cl(t-this.lt,0,.1),jump=this.lt<0;this.lt=t;if(k>.01&&!this.on){this.on=1;this.t0=t+(jump?-9:.02+this.seed*.16)}if(k<=.01)this.on=0;const lit=this.on&&t>=this.t0,age=t-this.t0,to=lit?k:0;
    this.v+=(to-this.v)*(jump?1:Math.min(1,dt*(to>this.v?9:13)));if(this.v<.004&&!lit)this.v=0;const v=this.v,flash=lit?Math.exp(-age*6.5)*1.7:0,fk=v*(1+.07*Math.sin(t*61+this.seed*9)*Math.sin(t*37));this.fk=v;this.flash=flash;
    this.m.visible=v>.01;if(v>.01){const u=this.mat.uniforms,h=cl(alt/15000,0,1);u.k.value=fk;u.t.value=t%300;u.len.value=this.L*(.34+.66*v)*(1+.22*night)*(1+.25*h);u.sp.value=this.K.s*(.82+.18*v)*(1+.45*h);u.amp.value=1.42-.6*night;u.flash.value=flash}
    if(this.hot){const u=this.hot.uniforms;u.t.value=t%300;u.k.value=v*(1.15-.35*night);u.dk.value=.30+.62*night;u.dry.value+=(cl(thr,0,1)-u.dry.value)*(jump?1:Math.min(1,dt*1.4));u.amb.value=.34-.30*night}}
  quality(n){this.mat.uniforms.steps.value=n}
  dispose(){this.mat.dispose();this.hot?.dispose();this.disc?.geometry.dispose();this.liner?.geometry.dispose();this.liner?.material.dispose()}
}
// The cloud that wraps a jet near the speed of sound. Air drops in pressure behind the widest part of the aircraft, cools below
// the dew point and turns to fog, then clears at the tail shock. Marched as a thin bell of fog lit by the sun and the sky.
export class Vapour{
  constructor(U){this.mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,uniforms:{k:{value:0},t:{value:0},o:{value:new T.Vector3()},dim:{value:new T.Vector3(1,1,1)},fus:{value:.16},sunL:{value:new T.Vector3(0,1,0)},cSun:U.cSun,cAmb:U.cAmb,steps:{value:30}},
    vertexShader:`uniform vec3 dim;varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*dim,1.);}`,
    fragmentShader:`uniform float k,t,fus,steps;uniform vec3 o,sunL,cSun,cAmb,dim;varying vec3 p;
    float h(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}
    float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    // unit space: x and y run -1..1 across, z runs 0 at the front edge to 1 at the tail shock
    float den(vec3 q){float z=q.z;if(z<0.||z>1.)return 0.;float r=length(q.xy),a=atan(q.y,q.x);float n=ns(vec3(cos(a)*3.2,sin(a)*3.2,z*2.6-t*3.1))*.6+ns(vec3(cos(a)*9.,sin(a)*9.,z*7.-t*8.))*.4;
      float R=mix(.17,.97,pow(z,.58))*(1.+(n-.5)*.10*z);float d=R-r;if(d<0.)return 0.;
      float shell=smoothstep(0.,.022,d)*exp(-d*mix(9.,4.2,z)),in_=.10*smoothstep(0.,.3,d);
      float len=smoothstep(0.,.03,z)*pow(1.-smoothstep(.10,1.,z+(n-.5)*.42*z),1.25);
      // the wings make their own sheet
      float w=exp(-abs(q.y+.02)*17.)*(1.-smoothstep(.35,.95,abs(q.x)))*smoothstep(.12,.30,z)*(1.-smoothstep(.36,.72,z))*.75;
      return (shell*1.25+in_+w)*len*(.10+1.75*n*n);}
    void main(){vec3 d=normalize((p-o)*dim)/dim;vec3 a=(vec3(-1.,-1.,0.)-o)/d,b=(vec3(1.,1.,1.)-o)/d,mi=min(a,b),ma=max(a,b);float t0=max(max(mi.x,max(mi.y,mi.z)),0.),t1=min(ma.x,min(ma.y,ma.z));if(t1<=t0)discard;
      // stop at the fuselage
      vec2 q=o.xy*dim.xy,v=d.xy*dim.xy;float A=dot(v,v),B=dot(q,v),C=dot(q,q)-fus*fus,D=B*B-A*C;if(D>0.&&A>1e-9){float th=(-B-sqrt(D))/A;if(th>t0)t1=min(t1,th);}
      float s=(t1-t0)/steps,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float T=1.,L=0.;float g=.55+.45*pow(clamp(dot(normalize(d*dim),sunL)*.5+.5,0.,1.),3.);
      for(float i=0.;i<steps;i+=1.){vec3 x=o+d*(t0+(i+j)*s);float e=den(x);if(e>.002){float sh=clamp(den(x+sunL/dim*1.3)*.9,0.,1.);float al=1.-exp(-e*s*k*2.5);L+=T*al*(1.-.42*sh);T*=1.-al;}}
      float al=1.-T;vec3 c=(cSun*.30*g*max(sunL.y+.35,.12)+cAmb*.95)*L;gl_FragColor=vec4(c,al);
      #include <tonemapping_fragment>
      gl_FragColor.rgb*=1.;
      #include <colorspace_fragment>
    }`});
    this.m=new T.Mesh(new T.BoxGeometry(2,2,1).translate(0,0,.5),this.mat);this.m.frustumCulled=false;this.m.renderOrder=7;this.m.visible=false;this.g=new T.Group();this.g.add(this.m);this.v=new T.Vector3();this.k=0}
  // k strength, ud the aircraft, cam in world space
  set(k,t,ud,cam,sun,dt){this.k+=(k-this.k)*Math.min(1,dt*(k>this.k?7:3.2));const on=this.k>.015;this.m.visible=on;if(!on)return;const L=ud.len,W=ud.wing.x,u=this.mat.uniforms;u.dim.value.set(W*1.02,Math.max(W*.80,L*.20),L*.47);this.m.position.set(0,.1,Math.min(-L*.10,ud.wing.z-L*.33));u.fus.value=L*.052;this.g.updateMatrixWorld(true);u.o.value.copy(this.m.worldToLocal(this.v.copy(cam))).divide(u.dim.value);u.sunL.value.copy(sun).transformDirection(this.g.matrixWorld.clone().invert());u.k.value=this.k*(.82+.18*Math.sin(t*23)+.10*Math.sin(t*51));u.t.value=t%500}
}
