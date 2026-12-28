// Afterburner exhaust as a real volume. A box around the plume is ray marched, so it has depth from every angle.
import * as T from 'three';
// colours and shock spacing per engine family
const KIND={
 def:{a:[1.0,.33,.07],b:[.22,.34,1.0],d:[1.0,.56,.22],n:7,s:1.55,L:13},
 f135:{a:[1.0,.36,.10],b:[.26,.34,1.0],d:[1.0,.62,.30],n:7,s:1.75,L:14},
 f119:{a:[1.0,.38,.11],b:[.20,.40,1.0],d:[1.0,.66,.32],n:6,s:1.5,L:12},
 f110:{a:[1.0,.31,.08],b:[.34,.28,1.0],d:[1.0,.54,.24],n:8,s:1.6,L:14},
 al31:{a:[1.0,.29,.07],b:[.30,.28,1.0],d:[1.0,.50,.20],n:8,s:1.5,L:15},
 rd33:{a:[1.0,.33,.06],b:[.24,.34,1.0],d:[1.0,.56,.20],n:6,s:1.45,L:12},
 j58:{a:[1.0,.40,.10],b:[.26,.40,1.0],d:[1.0,.70,.34],n:12,s:1.9,L:22},
 eu:{a:[1.0,.36,.14],b:[.28,.32,1.0],d:[1.0,.58,.34],n:7,s:1.5,L:12}};
const OF={f35:'f135',f22:'f119',f16:'f110',f15:'f110',f14:'f110',b1:'f110',su37:'al31',su30:'al31',su57:'al31',j20:'al31',mig29:'rd33',sr71:'j58',typhoon:'eu',rafale:'eu'};
const VS=`varying vec3 p;varying vec3 o;uniform float len;void main(){float z=position.z*(len+.9)-.9;p=vec3(position.xy*mix(1.03,1.75,smoothstep(.5,len,z)),z);o=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
// local space: x and y in nozzle radii, z in nozzle radii behind the exit
const FS=`precision highp float;varying vec3 p,o;uniform float t,k,len,sp,nd,steps,seed,day;uniform vec3 cA,cB,cD;
float h3(vec3 q){q=fract(q*.3183099+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ign(vec2 q){return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));}
vec3 em(vec3 q){float z=q.z,r=length(q.xy),x=clamp(z/len,0.,1.);
  // the jet narrows and swells between shocks, then spreads into a ragged tail
  float ph=z/sp*6.28318,dec=exp(-z/(sp*nd*.55));
  float R=(.86-.13*sin(ph)*dec)*mix(1.,.55,x*x)+x*.30;
  if(z<0.)R=.80;
  float tb=ns(vec3(q.xy*1.7,z*.55-t*11.)+seed)*.62+ns(vec3(q.xy*3.9,z*1.25-t*21.)+seed)*.38;
  r+=(tb-.5)*(.10+.95*x)*smoothstep(-.1,1.2,z);
  float e=r/R,body=exp(-e*e*e*e*1.9);
  float shell=exp(-pow((e-.86)/.20,2.));
  float fade=pow(1.-x,1.65)*smoothstep(-.95,.25,z);
  vec3 c=cB*(shell*.42+body*.16)*exp(-z/(sp*1.7))+mix(cB*.25+cA*.75,cA,smoothstep(0.,.18,x))*body*(.40+.34*tb);
  // shock diamonds: a bright disc with a cone on each side
  float n=floor(z/sp),dz=(fract(z/sp)-.52)*sp;
  if(z>0.&&n<nd){float w=exp(-n*2.4/nd),cn=abs(dz)*1.35+r*1.05*(1.+n*.05);c+=cD*w*(exp(-pow(cn/.52,2.))*3.4+exp(-pow(dz/.10,2.))*smoothstep(.62,.18,r)*1.6);}
  if(z<.35){float g=smoothstep(.95,.35,r)*smoothstep(-.95,-.35,z)*smoothstep(.35,-.25,z);c+=vec3(1.,.55,.22)*g*(1.6+1.2*tb);}
  return c*fade;}
void main(){vec3 d=normalize(p-o);vec3 a=(vec3(-1.9,-1.9,-.9)-o)/d,b=(vec3(1.9,1.9,len)-o)/d;vec3 mi=min(a,b),ma=max(a,b);float t0=length(p-o),t1=min(ma.x,min(ma.y,ma.z));if(t1<=t0)discard;
  // step length follows the thin side of the plume so the volume stays smooth when seen along its axis
  float L=t1-t0,s=L/steps,j=ign(gl_FragCoord.xy);vec3 c=vec3(0.);for(float i=0.;i<steps;i+=1.){vec3 q=o+d*(t0+(i+j)*s);if(dot(q.xy,q.xy)<3.4)c+=em(q)*s;}
  c*=k*.30;float l=dot(c,vec3(.45,.4,.15));c/=1.+l*.22;gl_FragColor=vec4(c*day,clamp(l*.55,0.,.72));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
let GEO;
export class Plume{
  // r nozzle radius in metres, sq squash for flat nozzles
  constructor(id,r,sq=1,seed=0){const K=KIND[OF[id]||'def'];this.K=K;this.r=r;GEO=GEO||new T.CylinderGeometry(1,1,1,20,6).rotateX(Math.PI/2).translate(0,0,.5);
    this.mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,side:T.FrontSide,vertexShader:VS,fragmentShader:FS,uniforms:{t:{value:0},k:{value:0},len:{value:K.L},sp:{value:K.s},nd:{value:K.n},steps:{value:26},seed:{value:seed*7.3},day:{value:1},cA:{value:new T.Vector3(...K.a)},cB:{value:new T.Vector3(...K.b)},cD:{value:new T.Vector3(...K.d)}}});
    this.g=new T.Group();this.m=new T.Mesh(GEO,this.mat);this.m.frustumCulled=false;this.m.renderOrder=6;this.g.add(this.m);this.g.scale.set(r,r*sq,r);this.m.visible=false}
  // k 0..1 burner, t time, day dims it a little against full sunlight
  set(k,t,day=1){this.m.visible=k>.01;if(k<=.01)return;const u=this.mat.uniforms,l=this.K.L*(.42+.58*k);u.k.value=k;u.t.value=t%600;u.len.value=l;u.day.value=day}
  quality(n){this.mat.uniforms.steps.value=n}
  dispose(){this.mat.dispose()}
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
      float w=exp(-abs(q.y+.02)*17.)*smoothstep(.95,.35,abs(q.x))*smoothstep(.12,.30,z)*smoothstep(.72,.36,z)*.75;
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
