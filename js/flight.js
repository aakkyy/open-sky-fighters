// Flight model: rigid body, real atmosphere, lift, drag, thrust, stall, ground contact, fly by wire.
// World: x east, y up, z south. Body: nose is -z, right wing +x, up +y. p,q,r = roll right, pitch up, yaw right.
import * as T from 'three';
import {Hydraulics} from './hyd.js';
import {water,HULL} from './water.js';
export const G=9.80665, KT=1.943844, FT=3.28084, R2D=180/Math.PI, D2R=Math.PI/180;
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// standard atmosphere in layers, good from the sea to the edge of space
const LAY=[[0,288.15,-.0065,101325],[11000,216.65,0,22632.1],[20000,216.65,.001,5474.9],[32000,228.65,.0028,868.02],[47000,270.65,0,110.91],[51000,270.65,-.0028,66.939],[71000,214.65,-.002,3.9564],[86000,184.65,0,.3734]];
export function air(h){
  h=Math.max(-100,h);let i=0;while(i<7&&h>=LAY[i+1][0])i++;const[h0,t0,k,p0]=LAY[i],t=t0+k*(h-h0),p=k?p0*Math.pow(t/t0,-.0341632/k):p0*Math.exp(-.0341632*(h-h0)/t0);
  return{t,p,rho:p/(287.05*t),a:Math.sqrt(401.87*t)};
}
export function machCL(M){return M<.9?1+.22*Math.pow(M/.9,4):M<1.15?1.22-.22*((M-.9)/.25):Math.max(.42,1/Math.pow(M/1.15,.75))}
// lift coefficient with a real stall
export function liftCoef(s,a,flap){
  const as=s.aS*D2R, k=1.5*(s.clm-.0)/as, sg=Math.sign(a), x=Math.abs(a);
  const att=x<as?k*x*(1-x*x/(3*as*as)):s.clm;
  const plate=1.05*Math.sin(2*x), f=smooth(as,as*1.45,x);
  return sg*lerp(att,plate,f)+flap*(1-f)*(s.df||.38);
}
// what the engine gives at this height and Mach, before any limits. lever 0..1, burner lives above .8
function push(s,lever,h,M,q){
  const A=air(h);
  if(s.rocket)return{t:lever>.05?s.T[0]*1e3*(1-.12*A.p/101325)*lerp(.45,1,clamp((lever-.05)/.95,0,1)):0,ab:lever>.05?lerp(.55,1,lever):0};      // carries its own oxygen, so height does not matter
  if(s.scram)return{t:s.T[0]*1e3*lever*smooth(4.5,6.2,M)*clamp(q/40000,0,1.3),ab:lever*smooth(4.8,6,M)};                                  // needs Mach 5 of ram air to light
  const sig=A.rho/1.225,lap=Math.pow(sig,h>11000?.82:.72)*(h>11000?1.13:1),fan=s.fan?1-s.fan*Math.min(M,.92):1;
  const ab=s.T[1]&&lever>.8, dry=s.T[0]*1e3, wet=(s.T[1]||s.T[0])*1e3;
  const dryK=lap*fan*(1-.18*Math.min(M,1)+.22*M*M/(1+.35*M*M)), wetK=lap*(1+.28*Math.pow(M,1.5)/(1+.06*M*M));
  let t=s.T[1]?(ab?lerp(dry*dryK,wet*wetK,.25+.75*(lever-.8)/.2):dry*dryK*Math.pow(lever/.8,1.4)):dry*dryK*Math.pow(lever,1.4);
  if(s.M>3)t*=1+1.5*smooth(1.6,3,M);            // J58 bleed bypass, half ramjet at speed
  if(s.kx)t*=1+s.kx*(s.M>1?clamp((M-.85)/(s.M*.72-.85),0,1):smooth(.6,s.M*.95,M));       // intake recovery at speed, matched to the published top speed
  return{t:Math.max(t,dry*.035*lap*(1-Math.min(M,.9))),ab:ab?(lever-.8)/.2:0};
}
// The concept fleet are arcade machines: the lever asks for a speed and the drive finds the push, at any height. ask = Mach at .8, Mach at full burner
const ASK=[3,15];export const askM=(l,s)=>{const[a,b]=s?.ask||ASK;return l<.8?l/.8*a:a+(b-a)*(l-.8)/.2},askL=(M,s)=>{const[a,b]=s?.ask||ASK;return M<a?M/a*.8:Math.min(1,.8+.2*(M-a)/(b-a))};
export function thrustOf(s,lever,h,M,q){
  if(s.arc){const ab=lever>.8;return{t:1e3*(ab?lerp(s.T[0],s.T[1],.25+.75*(lever-.8)/.2):s.T[0]*Math.pow(lever/.8,1.4)),ab:ab?(lever-.8)/.2:0}}
  const o=push(s,lever,h,M,q);let t=o.t;
  t*=1-.95*smooth(.94,1.1,q/(.6125*Math.pow(s.vne/KT,2)));   // intake and structure limit down low
  t*=1-.98*smooth(s.M*.998,s.M*1.022,M);       // the intake or the skin temperature sets the top speed, and the engine control holds it there
  if(!s.rocket&&!s.scram)t*=1-smooth(s.ceil*1.05,s.ceil*1.35,h*FT)*.9;
  return{t,ab:o.ab};
}
function wave(s,M){const c=s.mc;return smooth(c,c+.2,M)*(M>c+.2?Math.pow((c+.2)/M,.45):1)}
const span=(s,M)=>s.swing?s.b*lerp(1,.6,smooth(.7,1.1,M)):s.b;
// drag in steady level flight
export function dragAt(s,h,M,m){const A=air(h),V=M*A.a,q=.5*A.rho*V*V,cl=m*G/(q*s.S),ar=Math.pow(span(s,M),2)/s.S;return q*s.S*(s.cd0+(s.cdw||0)*wave(s,M)+cl*cl/(Math.PI*ar*s.e)*(M>1?1+.5*(M-1):1))}
export const heavy=s=>s.rocket?s.m+s.fuel*.2:s.m+s.fuel*.9+(s.noweapons?0:s.bomber?12000:2500);
// approach speed: 1.3 times the stall with everything out
export const vRef=(s,W)=>Math.sqrt(2*W/(1.225*s.S*(s.df>.5?(s.clm+s.df)/1.69:Math.min(s.clm*(s.liner?.75:.62),1.15))));
export const topH=s=>s.hT||(s.M<.7?1500:s.M<1?9500:11500);
// Solve the wave drag so that a full load of fuel and weapons still leaves thrust in hand at the published top speed
export function calibrate(s){
  if(s.arc){s.cdw=.012;s.kx=0;return s}
  const h=topH(s),A=air(h),V=s.M*A.a,q=.5*A.rho*V*V,m=heavy(s),K=s.M>1?1.55:1.38;s.cdw=0;s.kx=0;
  const w=Math.max(.05,wave(s,s.M)),D0=dragAt(s,h,s.M,m),lo=s.M>1?.009:.004,t=push(s,1,h,s.M,q).t;
  let c=(t/K-D0)/(q*s.S*w);
  if(c<lo&&!s.rocket&&!s.scram){s.kx=(D0+lo*q*s.S*w)*K/t-1;c=lo}
  s.cdw=clamp(c,lo,s.rocket||s.scram?.02:.2);return s;
}
// top speed at every height, for the hangar and for the tips in flight
const EN={};
export function envelope(sp){if(EN[sp.id])return EN[sp.id];if(sp.arc)return EN[sp.id]={h:topH(sp),from:0,to:sp.ceil/FT,low:sp.M,top:sp.M,at:()=>sp.M};const s=calibrate({...sp}),m=s.m+s.fuel*.6,at=h=>{const A=air(h);let b=0;for(let M=.3;M<=s.M*1.02;M+=.01){const q=.5*A.rho*Math.pow(M*A.a,2);if(m*G/(q*s.S*machCL(M))>s.clm*.8)continue;if(thrustOf(s,1,h,M,q).t>=dragAt(s,h,M,m))b=M}return Math.min(b,s.M)};
  if(s.rocket||s.scram)return EN[sp.id]={h:topH(s),from:topH(s),at:()=>s.M,low:0};const L=[];for(let h=0;h<=s.ceil/FT;h+=500)L.push([h,at(h)]);const top=Math.max(...L.map(x=>x[1]));const ok=L.filter(x=>x[1]>=top-.015);
  return EN[sp.id]={h:s.M<1&&s.vne/KT/340<s.M*.95?Math.min(topH(s),ok[0][0]+400):clamp(topH(s),ok[0][0]+300,ok[ok.length-1][0]),from:ok[0][0],to:ok[ok.length-1][0],low:L[0][1],top,at:h=>{const i=clamp(h/500,0,L.length-1.001),j=i|0;return lerp(L[j][1],L[j+1][1],i-j)}}}
const va=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),fT=new T.Vector3(),tq=new T.Vector3(),iq=new T.Quaternion(),dq=new T.Quaternion();
const X=new T.Vector3(1,0,0);

export class Flight{
  constructor(spec,up={}){
    const s=this.s=calibrate({...spec});
    this.k={thr:1+.04*(up.engine||0),drag:1-.03*(up.aero||0),g:.5*(up.frame||0)};
    this.fuelMax=s.fuel*(1+.1*(up.fuel||0));
    this.gMax=s.g+this.k.g;this.gMin=s.g>5?-3:-1;
    this.pos=new T.Vector3();this.vel=new T.Vector3();this.quat=new T.Quaternion();this.wind=new T.Vector3();this.shake=[0,0,0];
    this.p=this.q=this.r=0;
    const big=s.L*.5;
    this.I=[s.m*Math.pow(s.b*.17,2),s.m*Math.pow(big*.62,2),s.m*Math.pow(big*.66,2)]; // roll pitch yaw
    this.hull=HULL[s.id]||HULL.f16;this.spray=[];this.lagA=s.bomber?2.2:1;                       // big jets respond slower
    this.fwd=new T.Vector3();this.up=new T.Vector3();this.right=new T.Vector3();
    this.gear={h:2,w:1.6,m:.8,n:-4.5};this.tips=[];this.comp=[0,0,0];this.vk={};
    // Sink rate each kind of landing gear is built for, in m/s. Land based jets: 10 feet per second. Carrier jets: 24.
    const sea=!!s.hook,rough=!!s.red||s.L===16.3;this.vd=sea?7.3:s.bomber?3.05:rough?3.6:3.05;
    // oleo: xs = squat when parked, xt = tyre squash, P0 = gas preload, Lg = gas column, S = usable stroke
    const o=this.ol=sea?{xs:.14,xt:.035,P0:.757,Lg:.545,S:.53}:s.bomber?{xs:.17,xt:.05,P0:.56,Lg:.334,S:.33}:{xs:.14,xt:.035,P0:.5,Lg:.254,S:.25};
    this.nd=.5*this.vd*this.vd/(.8*o.S*G);
    this.reset();
  }
  // the gear is three separate legs; gearPos is how far they are out together
  get gearPos(){return this.hy.gear}
  // the main wheels are what the jet lands on, so the landing laws follow them and not a nose leg that is stuck
  get mains(){const l=this.hy.leg;return Math.max(l[0],l[1])}
  set gearPos(v){this.hy.set(v)}
  reset(){(this.hy||(this.hy=new Hydraulics(this.s))).reset();this.wind.set(0,0,0);this.shake=[0,0,0];Object.assign(this,{swim:0,swimT:0,flood:0,dryT:null,hitA:0,rev:0,bst:this.s.boost?1:0,bfuel:this.s.boost?this.s.boost.fuel:0,burn:0,hA:0,hX:0,hW:0,slap:null,drown:0,grip:1,gs:0,trk:0,throttle:0,rpm:.0,fuel:this.fuelMax,flapPos:0,brkPos:0,sweep:0,stovl:0,drift:0,hop:0,water:false,shd:1,shT:0,nG:1,qb:0,nx:0,str:[0,0,0],whl:[0,0,0],smk:[0,0,0],dmg:{tyre:[0,0,0],leg:[0,0,0]},scr:null,airT:9,two:0,ff:0,alpha:0,beta:0,mach:0,tas:0,ias:0,vs:0,agl:0,
      pitch:0,bank:0,hdg:0,ab:0,wow:true,crash:null,stick:{p:0,r:0,y:0},trap:null,cat:0,catS:0,thrust:0,buffet:0,touch:null,drag:0,hoverV:0,surf:{e:0,a:0,r:0}});this.p=this.q=this.r=0;this.vk={}}
  setGear(g){Object.assign(this.gear,g);const a=this.gear;this.shN=clamp(a.m/(a.m-a.n),.06,.3)}
  // load on one strut at compression x, in units of its parked load
  oleo(x){const o=this.ol;if(x<=0)return 0;if(x<o.xt)return o.P0*x/o.xt;const k=1-(x-o.xt)/o.Lg;return Math.min(k>.02?o.P0*Math.pow(k,-1.3):9,5)}
  setHeading(deg,pitch=0){this.quat.setFromEuler(new T.Euler(pitch*D2R,-deg*D2R,0,'YXZ'))}
  get mass(){return this.s.m+this.fuel+(this.load||0)+(this.bst?this.s.boost.m+this.bfuel:0)}
  derive(){
    this.fwd.set(0,0,-1).applyQuaternion(this.quat);this.up.set(0,1,0).applyQuaternion(this.quat);this.right.set(1,0,0).applyQuaternion(this.quat);
    this.pitch=Math.asin(clamp(this.fwd.y,-1,1))*R2D;
    this.hdg=(Math.atan2(this.fwd.x,-this.fwd.z)*R2D+360)%360;
    this.bank=Math.atan2(-this.right.y,this.up.y)*R2D;
  }
  // carried by something else: a lift, a rail or a beam. The systems run, the air does nothing. vel and acc in m/s and m/s2
  ride(dt,c,env,vel,acc,wow){const s=this.s,g=(k,to,r)=>{const d=to-this[k];this[k]+=clamp(d,-r*dt,r*dt)},run=c.engine?1:0;if(s.nuke)this.fuel=this.fuelMax;g('throttle',run?c.throttle:0,.6);if(!run||this.fuel<=0)g('rpm',0,.07);g('stovl',0,.6);g('rev',0,.6);
    this.vel.copy(vel);this.derive();const V=vel.length(),A=air(this.pos.y),qb=.5*A.rho*V*V,th=this.rpm>.55?thrustOf(s,this.throttle,this.pos.y,V/A.a,qb):{t:0,ab:0};Object.assign(this,{A,alpha:0,beta:0,mach:V/A.a,tas:V,ias:Math.sqrt(2*qb/1.225),vs:vel.y,qb,ab:th.ab,thrust:th.t*smooth(.55,1,this.rpm),ff:0,wow,contacts:0,buffet:0,swim:0,touch:null,ev:null,scr:null,hoverLim:false,carry:1});this.gs=Math.hypot(vel.x,vel.z);if(this.gs>3)this.trk=(Math.atan2(vel.x,-vel.z)*R2D+360)%360;
    if(dt>1e-5)this.hy.step(dt,this,c);this.agl=this.pos.y-env.h(this.pos.x,this.pos.z);this.p=this.q=this.r=0;this.airT=wow?0:9;this.wasWow=wow;this.lastTouch=0;for(let i=0;i<3;i++){this.str[i]=wow?.13:Math.max(0,this.str[i]-dt*.4);this.whl[i]=0;this.smk[i]=0}this.comp[0]=this.str[0];this.comp[1]=this.str[1];this.comp[2]=this.str[2];this.wheelV=0;for(const k of['p','r','y'])this.stick[k]*=Math.exp(-dt*6);
    v1.copy(acc);v1.y+=G;const n=clamp(v1.dot(this.up)/G,-2,8),x=clamp(v1.dot(this.fwd)/G,-4,14);this.nG+=(n-this.nG)*Math.min(1,dt*8);this.nx+=(x-this.nx)*Math.min(1,dt*8);this.hook=0;this.trap=null;this.cat=0}
  // c: {pitch,roll,yaw,-1..1, throttle, engine[bool], flap 0..1, gear, brake(air), wheel, hook, limiter, stovl, lift:{fwd,side}}
  // a powered suit stands on two feet: they hold it at the right height, bend on landing and never roll
  feet(dt,env,sea,Vg,F){const s=this.s,p=this.pos,g=this.gear,wet=sea(p.x,p.z),gy=wet?.05:env.h(p.x,p.z),d=p.y-g.h-gy,vy=this.vel.y,st=this.stovl>.3;this.swim=0;this.water=wet;
    if(d>.04||(vy>.5||this.upc)&&d>-.4){this.airT+=dt;return}
    const vh=Math.hypot(this.vel.x,this.vel.z);if(!wet&&d<-3||(st?vh>150||vy<-85:vh>110||vy<-45)){this.crash=wet?'You flew into the water.':'You flew into the ground.';return}
    if(this.airT>.25)this.ev={k:'feet',v:-vy,wet};if(!st)this.ev={k:'stand',v:Math.max(-vy,vh*.12),wet};
    p.y=gy+g.h;const gx=wet?0:(env.h(p.x+.6,p.z)-env.h(p.x-.6,p.z))/1.2,gz=wet?0:(env.h(p.x,p.z+.6)-env.h(p.x,p.z-.6))/1.2;this.vel.y=clamp(gx*this.vel.x+gz*this.vel.z,-12,12);F.y=Math.max(0,F.y);this.wow=true;this.contacts=2;this.airT=0;this.hop=0;
    if(!st){const k=Math.exp(-dt*2.2);this.vel.x*=k;this.vel.z*=k;this.p*=.9;this.q*=.9}}
  step(dt,c,env,ap){
    this.carry=0;if(c.hop&&this.s.suit){c.hop=false;if(this.wow){this.wow=false;this.vel.y=c.hopV||9;this.hop=1;this.airT=.1;this.pos.y+=.06}}
    const s=this.s,S=this.stick,big=this.lagA;
    this.derive();
    // the wings feel the wind, the wheels feel the ground. A parked jet is held by its tyres, so there the wind fades out
    const Vg=this.vel.length(),A=air(this.pos.y),kw=this.wow||this.swim>.1?smooth(4,24,Vg):1;this.A=A;va.copy(this.vel).addScaledVector(this.wind,-kw);const V=va.length();this.gs=Math.hypot(this.vel.x,this.vel.z);if(this.gs>3)this.trk=(Math.atan2(this.vel.x,-this.vel.z)*R2D+360)%360;
    iq.copy(this.quat).invert();v1.copy(va).applyQuaternion(iq);
    const u=-v1.z,vr=v1.x,w=v1.y;
    const alpha=V>2?Math.atan2(-w,u):0,beta=V>2?Math.asin(clamp(vr/V,-1,1)):0;
    const M=V/A.a;let qb=.5*A.rho*V*V;
    Object.assign(this,{alpha,beta,mach:M,tas:V,ias:Math.sqrt(2*qb/1.225),vs:this.vel.y,qb});
    // arcade: past the speed of sound the wings always find enough air, and never too much
    if(s.arc)this.qb=qb=Math.min(2.4e5,Math.max(qb,.5*lerp(0,.055,smooth(.95,1.9,M))*V*V));
    // moving parts
    const mv=(k,to,rate,soft=.45)=>{const d=to-this[k],a=rate/soft;let v=this.vk[k]||0;const t=Math.sign(d)*Math.min(rate,Math.sqrt(2*a*Math.abs(d)*.9));v+=clamp(t-v,-a*dt*1.6,a*dt*1.6);if(Math.abs(d)<=Math.abs(v)*dt+2e-5&&d*v>=0){this[k]=to;v=0}else this[k]+=v*dt;this.vk[k]=v};
    const go=(k,to,rate)=>{const d=to-this[k];this[k]+=clamp(d,-rate*dt,rate*dt)};
    this.hy.step(dt,this,c);if(s.arc)this.gMax=s.gfix?s.g:(s.g+this.k.g)*(1+2.6*smooth(2,12,M));
    // drift: the drives hold the path while the nose points anywhere. Letting go, they swing the path round to the nose
    if(s.omni){const off=V>40?Math.acos(clamp(va.dot(this.fwd)/V,-1,1)):0;go('drift',(c.drift||this.drift>.02&&off>.13)&&!this.wow&&this.stovl<.05&&this.agl>this.gear.h+1?1:0,4.5)}else this.drift=0;const dr=this.drift;
    // the Zenith hovers at any speed and any weight. Leaving the hover it holds itself up until the wings can
    const Vh=Math.hypot(this.vel.x,this.vel.z),leave=s.arc&&!c.stovl&&this.stovl>.02&&!this.wow&&this.agl>this.gear.h+1;
    mv('stovl',!s.stovl?0:c.stovl?1:leave?1-(s.suit?smooth(48,80,Vh):smooth(70,165,Vh)):0,s.suit?1.7:s.arc?.62:.22);if(s.arc&&this.shd<1)this.shd=Math.min(1,this.shd+dt/12);if(this.shT>0)this.shT-=dt;const hv=s.arc?Math.max(this.stovl,dr):0;
    // engines
    const run=c.engine?1:0,tgt=run?Math.max(.0,c.throttle):0;
    if(run){const up=tgt>this.throttle,rate=(up?(this.throttle>=.8?.30:lerp(.13,.50,smooth(.02,.4,this.throttle))):.46)/(s.bomber?1.5:1);go('throttle',tgt,rate);go('rpm',1,.16)}
    else{go('throttle',0,.5);go('rpm',0,.07)}
    if(s.nuke)this.fuel=this.fuelMax;else if(this.fuel<=0){this.throttle=0;go('rpm',V>120?.12:0,.1)}
    const lit=this.rpm>.55&&this.fuel>0,bo=this.bst?s.boost:null;
    const th=lit&&!bo?thrustOf(s,this.throttle,this.pos.y,M,qb):{t:0,ab:0};
    let Fth=th.t*(s.rocket?1+(this.k.thr-1)*.5:this.k.thr)*smooth(.55,1,this.rpm)*(c.frac??1);this.ab=th.ab*(this.stovl>.1?0:1);
    // first stage: a solid rocket. Once lit it burns to the end, then lets go
    if(bo){if(!this.burn&&this.throttle>.05&&run)this.burn=1;if(this.burn){const k=(1-.95*smooth(.94,1.1,qb/(.6125*Math.pow(s.vne/KT,2))))*(1-.9*smooth(s.M*.985,s.M*1.01,M))*smooth(0,.02,1-this.bfuel/bo.fuel+.004);Fth=bo.T*1e3*(1-.10*A.p/101325)*k;this.bfuel-=Fth/(bo.isp*G)*dt;this.ab=clamp(k*1.2,.15,1);if(this.bfuel<=0||M>s.M*.992){this.bst=0;this.bfuel=0;this.ev={k:'sep'}}}else Fth=0}
    // thrust reversers: on the ground, brakes on, power off
    if(s.rev)go('rev',this.wow&&V>28&&(c.wheel||c.brake)&&this.throttle<.25&&lit?1:0,.55);
    const dry=s.T[0]*1e3;
    const ff=lit?(s.nuke?0:s.rocket?Fth/(s.rocket*G):s.scram?(bo?0:this.throttle*.75):this.ab>0?dry*2.3e-5*Math.pow(A.rho/1.225,.7)+(Fth-dry*.4)*3.6e-5*(this.ab>.01):Fth*2.3e-5+dry*2.2e-6):0;
    this.ff=s.rocket||s.scram||s.nuke?ff:Math.max(ff,lit?dry*2.2e-6:0);
    if(!c.freeFuel&&!s.nuke)this.fuel=Math.max(0,this.fuel-this.ff*dt-(c.dump?18*dt:0));
    const m=this.mass,W=m*G;
    // aerodynamics
    let fTd=0,fTy=0;
    const sw=this.sweep,Sw=bo?bo.S:s.S,ar=Math.pow((bo?bo.b:s.b)*(s.swing?lerp(1,.6,sw):1),2)/Sw,mk=machCL(M)*(s.swing?lerp(1.06,.86,sw):1);
    this.agl=this.pos.y-env.h(this.pos.x,this.pos.z);
    const ge=1-.35*Math.exp(-Math.max(0,this.agl-2)/(s.b*.18));   // ground effect on induced drag
    const CL=liftCoef(s,alpha,this.flapPos)*mk*(1-.32*this.brkPos*(s.spoil?1:.12));
    const xa=Math.abs(alpha),fS=smooth(s.aS*D2R,s.aS*1.45*D2R,xa);
    let CD=((bo?bo.cd0:s.cd0)*(1+.35*this.stovl)+s.cdw*wave(s,M)*(s.swing?lerp(1.6,1,sw):1))*this.k.drag+CL*CL/(Math.PI*ar*s.e)*ge*(M>1?1+.5*(M-1):1)
      +.022*this.gearPos+.045*this.flapPos+.075*this.brkPos+1.7*Math.pow(Math.sin(xa),2)*fS+.25*beta*beta;
    if(c.chute>0)CD+=c.chute*(s.bomber?95:42)/Sw*.8;
    // speed brakes and gear are built for low q
    const L=(1-hv)*qb*Sw*CL*(1+.11*Math.exp(-Math.max(0,this.agl-this.gear.h)/(s.b*.24))),Dg=(1-hv)*qb*Sw*CD,Y=-(1-hv)*qb*Sw*.75*beta;this.drag=Dg;this.lift=L;
    if(s.arc&&!bo){const k=(s.suit?smooth(.04,.12,M):smooth(.55,.98,M))*(1-hv)*(lit?1:0);if(k>0){const Vt=A.a*askM(this.throttle,s),dec=lerp(22,55,smooth(1,6,M))+(this.brkPos>.05?55*this.brkPos:0),a=clamp((Vt-V)*(this.brkPos>.05?1.2:.55),-dec,(this.brkPos>.3?-8:lerp(s.suit?34:24,84,smooth(.6,3.4,M))*this.k.thr*(c.frac??1)*(1+.0*V))),F=m*a+Dg+W*va.y/Math.max(V,1);
      Fth=lerp(Fth,Math.max(0,F),k);if(F<0){const D=-F*k;this.drag=Dg+D;fTd=D}if(this.pos.y>8.4e4&&!s.space)fTy=-m*clamp((this.vel.y-(1.09e5-this.pos.y)*.045)*.6,0,320)}}
    const ca=Math.cos(alpha),sa=Math.sin(alpha);
    fT.set(Y,L*ca,-L*sa);                                          // lift, side force (body)
    fT.z-=Fth*(1-this.stovl)*(1-this.rev)*(1-dr);if(this.rev>0)fT.z+=this.rev*.30*dry*this.rpm*smooth(18,45,V);
    fT.applyQuaternion(this.quat);
    if(V>.1)fT.addScaledVector(va,-(Dg+fTd)/V);
    fT.y-=W-fTy;
    if(dr>0){const on=lit?smooth(.55,1,this.rpm)*(c.frac??1):0;v2.copy(c.drift&&V>25?va:this.fwd).normalize().multiplyScalar(Math.max(A.a*askM(this.throttle,s),90)).sub(this.vel).multiplyScalar(c.drift?.55:1.5).clampLength(0,c.drift?60:s.g*G);fT.addScaledVector(v2,m*dr*on);fT.y+=W*dr*on}
    this.thrust=Fth;
    // ---- fly by wire ----
    const kb=(k,to,up,dn)=>{const d=to-S[k],r=(Math.abs(to)>Math.abs(S[k])?up:dn)*dt;S[k]+=clamp(d,-r,r)};
    const kr=c.rate||[1,1,1];kb('p',clamp(c.pitch,-1,1),c.analog?20:2.6*kr[0],c.analog?20:5);kb('r',clamp(c.roll,-1,1),c.analog?20:4*kr[1],c.analog?20:7);kb('y',clamp(c.yaw,-1,1),c.analog?20:2.5*kr[2],5);
    let sp=S.p,sr=S.r,sy=S.y;
    const cosg=this.up.y,VV=Math.max(V,35),lim=c.limiter!==false;
    const aMax=(lim?Math.min(s.aL-(this.flapPos>.1?4*this.flapPos:0),this.mains>.5?Math.max(12,s.aL*.55):99):(s.tvc?85:s.aS*1.35))*D2R;
    // with the wheels down the computers swap to gentle landing laws, so a tug on the stick flares the jet instead of launching it
    const gd=smooth(.3,.9,this.mains),gHi=lerp(bo?bo.g:lim?this.gMax:this.gMax*1.25,Math.min(this.gMax,s.bomber?1.6:2.1),gd),gLo=lerp(this.gMin*(lim?1:1.2),.35,gd);
    let n=cosg+(sp>0?sp*(gHi-cosg):-sp*(gLo-cosg));
    if(ap&&ap.n!=null&&Math.abs(sp)<.05)n=clamp(ap.n,s.arc?-4:s.rcs?-2.4:-.5,Math.min(gHi,s.arc?9:s.bomber?1.8:3));
    if(ap&&ap.roll!=null&&Math.abs(sr)<.05)sr=ap.roll;
    // close to the runway with the wheels down and the power off, a relaxed stick lets the jet settle instead of holding it off
    if(!ap?.n&&Math.abs(sp)<.05&&this.mains>.9&&this.throttle<.35&&this.stovl<.1&&this.agl-this.gear.h<9)n=cosg+clamp((-1.0-(this.agl-this.gear.h)*.14-this.vel.y)*.16,-.16,.08);
    // rolling out with the stick back: hold the nose up as an air brake, just short of flying again
    if((this.wow||this.lastTouch&&this.airT<1.5)&&this.throttle<.35&&sp>.05&&sp<.9)n=Math.min(n,.84);
    // angle of attack that gives the commanded load
    const need=(n*W-Fth*sa*(1-this.stovl))/Math.max(qb*Sw*mk,1)-this.flapPos*(s.df||.38);
    const as=s.aS*D2R,ks=1.5*s.clm/as;let aC=clamp(need/ks,-.35,1.2);
    for(let i=0;i<3;i++){const x=Math.min(Math.abs(aC),as*.98),f=ks*x*(1-x*x/(3*as*as))*Math.sign(aC)-need,d=ks*(1-x*x/(as*as))+.25;aC=clamp(aC-f/d,-.35,1.2)}
    if(!lim&&sp>.6&&s.tvc&&V<190)aC=aMax*sp;                       // post stall, nozzles do the work
    aC=clamp(aC,-aMax*.6,aMax);
    const nAct=(L*ca+Fth*sa*(1-this.stovl))/W;let qC=G/VV*(nAct-cosg)*clamp(V/60,0,1)+(aC-alpha)*(2.6/big);
    const wowS=this.wow;
    const qref=9000*(s.bomber?.8:1),eff=clamp(qb/qref,0,1.6),thin=s.rcs||s.arc&&!wowS&&this.agl>60&&this.stovl<.05?1-smooth(900,4200,qb):0;
    const tv=s.tvc?Math.min(1.5,1.5*Fth/(s.T[1]*1e3)):0;
    const stov=this.stovl;
    let qA=(2.6/big)*eff+tv+2.2*stov,pA=(9/(big*big))*Math.min(1.2,eff*1.1)+tv*1.2+3*stov,rA=(1.3/big)*eff+tv*.6+1.6*stov;if(s.rcs){qA+=.5;pA+=.9;rA+=.4}if(s.arc){pA*=1.35;qA*=1.2}
    {const au=.06+.94*this.hy.auth;qA*=au;pA*=au;rA*=au}                      // no pressure, no controls
    const stabQ=-(1-hv)*(1.1/big)*eff*Math.sin(alpha)*(1+2.2*fS),stabR=(1-hv)*(3.2/big)*eff*Math.sin(beta)*(1-.7*fS);
    let pC=sr*s.roll*D2R*clamp(qb/qref*.9+.12,0,1)*(1-.75*smooth(12*D2R,40*D2R,xa))*(M>1.2?.7:1);
    let rC=pC*sa+G/VV*this.right.y*-1*clamp(V/60,0,1)+(beta-(-sy*9*D2R))*(1.6/big);
    let qD=qC;if(dr>0){qA+=7*dr;pA+=12*dr;rA+=6*dr;qD=qC=lerp(qC,sp*2.5,dr);pC=lerp(pC,sr*4.2,dr);rC=lerp(rC,sy*1.9,dr)}if(thin>0&&dr<=0){qD=lerp(qD,sp*.20-alpha*.05*smooth(200,900,qb),thin);pC=lerp(pC,sr*.9,thin);rC=lerp(rC,sy*.16,thin)}
    if(stov>.4){                                                    // hover: pilot commands attitude
      const t=clamp((stov-.4)/.4,0,1)*(s.arc?1:1-smooth(60,110,V)),lm=s.arc?.30:.13;
      const ax=c.lift||{fwd:0,side:0};
      const thT=s.suit?0:(wowS?1:4)*D2R-(wowS?0:clamp(ax.fwd*(s.arc?.10:.07),-lm,lm)),phT=s.suit?0:clamp(sr*.32,-.32,.32);
      qD=lerp(qC,(thT-this.pitch*D2R)*2.2,t);pC=lerp(pC,(phT-this.bank*D2R)*2.6,t);rC=lerp(rC,sy*(s.suit?2.4:s.arc?1.15:.6),t);
    }
    const roll=wowS&&!s.suit&&(stov<.4||sp<=.05);
    const app=(need,av,st)=>clamp(need-st,-av,av)+st;
    let qd,pd,rd;
    if(roll){
      // The tail has to lift the nose against the weight ahead of the main wheels, so nothing happens until there is enough air over it.
      // With the stick let go the nose comes down at a few degrees a second until the elevator runs out of air.
      const av=qA*.58,up=this.str[2]<=0,pull=sp>.05&&V>12;
      const want=stov>.4?0:pull?clamp((aC-alpha)*1.5,-.10,.17)*Math.min(1,sp*1.6):sp<-.05?-.22:up?-.055:0;
      qd=stov>.4?-this.q*.8:pull||up||sp<-.05?clamp((want-this.q)*11,-av,av)-this.q*.25:-this.q*.7;
      pd=-this.p*1.6+sr*pA*.22*eff-pA*.3*clamp(this.bank*D2R,-.3,.3)*eff;rd=-this.r*.55+sy*.55*eff+stabR*.35;if(stov>.4)rd=(sy*.3-this.r)*(5/big);
    }
    else{qd=app((qD-this.q)*(6/big),qA,stabQ);pd=app((pC*lerp(ca,1,dr)-this.p)*(7/big),pA,-this.p*.4);rd=app((rC-this.r)*(5/big),rA,stabR)}
    this.surf.e=clamp((qd-stabQ)/Math.max(qA,.1),-1,1)*.7+sp*.3;this.surf.a=clamp(sr*.7+pd/Math.max(pA,.1)*.3,-1,1);this.surf.r=clamp(sy*.6+rd/Math.max(rA,.1)*.4,-1,1);
    if(c.asym&&!wowS)rd+=c.asym*Fth/(m*s.L)*.55;           // one engine out pulls the nose round
    // stall buffet and wing drop
    this.buffet=smooth(s.aL*.72*D2R,s.aS*D2R,xa)*clamp(qb/2500,0,1)*(wowS?0:1)*(1-dr)+(M>.93&&M<1.03?.12:0);
    // rough air rocks the wings and the nose, more on a light jet
    if(!wowS){const w=clamp(qb/3000,.2,1.4)/big;pd+=this.shake[0]*w;qd+=this.shake[1]*w;rd+=this.shake[2]*w}
    if(fS>.15&&!s.tvc&&!wowS)pd+=Math.sin(this.pos.x*.013+this.pos.z*.011)*fS*1.6;
    // ---- hover thrust ----
    if(stov>0&&s.arc){
      // field drive: it pushes on the whole aircraft at once, so weight and speed do not matter and the pilot does not feel it
      const on=lit?smooth(.55,1,this.rpm)*(c.frac??1):0,t=stov*on,ax=c.lift||{spd:0},f0=v2.set(this.fwd.x,0,this.fwd.z).normalize(),r0=v3.set(-f0.z,0,f0.x),vf=this.vel.dot(f0),vs=this.vel.dot(r0),aM=30+.16*Vh+.1*Math.abs(this.vel.y);
      const go=leave?Math.max(s.suit?130:400,vf+60):ax.spd||0,vsC=ax.vs!=null?ax.vs:clamp(sp*(16+.22*Vh),-(10+.22*Vh),16+.22*Vh)-(wowS&&sp<=0?3:0);
      let ay=clamp((vsC-this.vel.y)*1.9,-aM,aM)*m+W-L*this.up.y,af=clamp((go-vf)*.9,-aM,aM)*m,as2=clamp(((ax.sl??sr*(16+.10*Vh))-vs)*1.2,-aM,aM)*m;
      if(wowS&&sp<=.02&&!(ax.vs>0)){as2=0;af=clamp((go-vf)*.7,-14,14)*m;ay=Math.min(ay,W*.55)}
      // a jump: the legs throw the suit up and the drive stays quiet until it lands or the pilot asks for more
      if(this.hop){if(Math.abs(sp)>.05||this.agl>60)this.hop=0;else{ay=-m*3;af*=.15;as2*=.15}}
      this.upc=sp>.05||ax.vs>0;fT.y+=ay*t;fT.addScaledVector(f0,af*t);fT.addScaledVector(r0,as2*t);this.hoverT=.5;this.hoverLim=false}
    else if(stov>0){
      const Tmax=(s.hov||180)*1e3*this.k.thr*(lit?smooth(.55,1,this.rpm)*(c.frac??1):0)*Math.pow(A.rho/1.225,.8);
      const t=stov*(1-smooth(100,140,V)),fl=clamp(L*this.up.y,0,W);
      const ax=c.lift||{fwd:0,side:0};
      const f0=v2.set(this.fwd.x,0,this.fwd.z).normalize(),r0=v3.set(-f0.z,0,f0.x);
      const vf=this.vel.dot(f0),vs=this.vel.dot(r0);
      const vsC=clamp(sp*9,-6,9)-(wowS&&sp<=0?3:0);
      let ay=W+(vsC-this.vel.y)*m*1.6-fl;
      let af=clamp((ax.spd-vf)*.45,-3.2,3.2)*m,as2=clamp((sr*9-vs)*.8,-3,3)*m;
      if(wowS&&sp<=.02){as2=0;af=clamp(((ax.spd||0)-vf)*.5,-3.5,5)*m;ay=Math.min(ay,W*.55)}
      ay=clamp(ay,W*.2,Tmax);
      fT.y+=ay*t+0;fT.addScaledVector(f0,af*t);fT.addScaledVector(r0,as2*t);
      this.hoverT=ay/Tmax;this.hoverLim=ay>=Tmax*.995;
      fT.addScaledVector(this.fwd,Fth*.55*stov*(1-t));
    }
    // ---- ground ----
    // Three oleo struts. Gas carries the weight and gets stiffer as it is squeezed, oil forced through a small hole takes the energy out
    // in proportion to speed squared, and a snubber lets the leg out again slowly. Tyres have to be spun up by the runway.
    tq.set(0,0,0);this.wow=false;this.contacts=0;let hard=0,nT=0;this.scr=null;
    const g=this.gear,o=this.ol,str=this.str,whl=this.whl,dm=this.dmg,vy0=this.vel.y;
    const near=this.agl<s.L*1.2+30,sea=near&&env.sea?env.sea:()=>false,ext=(i,x)=>Math.sqrt(Math.max(this.oleo(x),.25)/1.25);
    this.smk[0]=this.smk[1]=this.smk[2]=0;
    for(let i=0;i<3;i++)if(!near||this.hy.leg[i]<.85){str[i]=Math.max(0,str[i]-ext(i,str[i])*dt);whl[i]*=this.gearPos<.5?Math.exp(-dt*6):Math.exp(-dt*.04)}
    if(s.suit){this.feet(dt,env,sea,Vg,fT)}else if(near){
      const pv=env.paved(this.pos.x,this.pos.z);let gx=0,gz=0;if(!pv){gx=(env.h(this.pos.x+3,this.pos.z)-env.h(this.pos.x-3,this.pos.z))/6;gz=(env.h(this.pos.x,this.pos.z+3)-env.h(this.pos.x,this.pos.z-3))/6}const gl=1/Math.hypot(gx,1,gz);
      const ml=(s.m+this.fuelMax*.25)*G;
      for(let i=0;i<3;i++){
        if(this.hy.leg[i]<.85)continue;if(dm.leg[i]){str[i]=0;continue}
        const nose=i===2,rb=v1.set(nose?0:i?g.w:-g.w,-g.h,nose?g.n:g.m).applyQuaternion(this.quat);
        const wx=this.pos.x+rb.x,wy=this.pos.y+rb.y,wz=this.pos.z+rb.z,dep=sea(wx,wz)?-1:env.h(wx,wz)-wy;
        const om=v2.set(this.q,-this.r,-this.p).applyQuaternion(this.quat).cross(rb);
        const vx=this.vel.x+om.x,vz=this.vel.z+om.z,vy=this.vel.y+om.y-gx*vx-gz*vz;
        const out=Math.max(0,str[i]-ext(i,str[i])*dt);
        if(dep<=out){str[i]=out;whl[i]*=Math.exp(-dt*.04);continue}       // wheel in the air, the leg is still coming out
        const first=str[i]<=out+1e-6&&vy<-.05&&this.airT>.35;str[i]=Math.min(dep,o.S*1.35);
        this.contacts++;nT++;if(!nose)this.wow=true;else if(this.str[0]>0||this.str[1]>0)this.wow=true;
        if(vy<hard)hard=vy;
        const Fs=ml*(nose?this.shN:(1-this.shN)/2),f=this.oleo(dep);let N=vy<0?f+Math.min(this.nd*vy*vy/(this.vd*this.vd),this.nd*2.2)-.42*vy:Math.max(0,f-1.25*vy*vy-.42*vy);
        if(dep>o.S)N+=Math.max(0,(dep-o.S)*400-6*vy);                      // out of stroke, metal on metal
        N=Math.min(N,this.nd*4+8)*Fs;
        if(first&&-vy>this.vd*(s.hook?1.7:2))dm.tyre[i]=1;
        if(first&&-vy>this.vd*(s.hook?2.4:3.2)){dm.leg[i]=1;this.ev={k:'leg',i};this.vel.y*=nose?.8:.55;continue}
        // tyre axes
        const vgr=Math.hypot(this.vel.x,this.vel.z),st=nose?S.y*(vgr<12?.9:lerp(.35,.03,clamp((vgr-12)/45,0,1))):0;
        const fx0=this.fwd.x,fz0=this.fwd.z,l=Math.hypot(fx0,fz0)||1,ct=Math.cos(st),sn=Math.sin(st);
        const fx=(fx0*ct-fz0*sn)/l,fz=(fz0*ct+fx0*sn)/l,rx=-fz,rz=fx;
        const vlg=vx*fx+vz*fz,vlt=vx*rx+vz*rz,av=Math.abs(vlg),hardG=env.paved(wx,wz),grip=hardG?(.82-.0032*Math.min(av,120))*this.grip:.42*Math.sqrt(this.grip);
        // the runway drags the tyre up to speed; that scrub is the puff of smoke
        const slip=vlg-whl[i],lim=grip*.85*N;let Fl=0;
        if(Math.abs(slip)>.5+av*.02){const F=clamp(slip*Fs*.5,-lim,lim);whl[i]+=clamp(F/(this.mass*(nose?.0016:.0042))*dt,-Math.abs(slip),Math.abs(slip));Fl-=F;this.smk[i]=hardG?Math.min(1,Math.abs(slip)/40)*Math.min(2,N/Fs):0}
        else whl[i]=vlg;
        const mu=(hardG?.016:.075+.05*Math.min(1,N/Fs))+(dm.tyre[i]?.22:0)+(nose?0:s.skid?.22:(c.wheel?Math.min(.42,grip*.8):0)+(c.park?Math.min(.7,grip):0));
        Fl+=clamp(-vlg*Fs*6,-mu*N,mu*N);Fl=clamp(Fl,-grip*N,grip*N);
        const el=Math.sqrt(Math.max(.05,1-Math.pow(Fl/(grip*N+1),2))),Ft=clamp(-N*5.8*vlt/Math.max(av,4),-grip*.92*N*el,grip*.92*N*el);
        if(hardG&&av>12&&Math.abs(vlt)/av>.09)this.smk[i]=Math.max(this.smk[i],Math.min(1,(Math.abs(vlt)/av-.09)*5));
        const F=v3.set(fx*Fl+rx*Ft-gx*N*gl,N,fz*Fl+rz*Ft-gz*N*gl);fT.add(F);tq.add(rb.clone().cross(F));
      }
      // the airframe itself: it scrapes, throws sparks and slides, and only breaks up if it hits really hard
      for(const t of this.tips){
        const rb=v1.set(t[0],t[1],t[2]).applyQuaternion(this.quat),X=this.pos.x+rb.x,Z=this.pos.z+rb.z,dep=env.h(X,Z)-.03-(this.pos.y+rb.y);if(dep<=0||sea(X,Z))continue;
        const om=v2.set(this.q,-this.r,-this.p).applyQuaternion(this.quat).cross(rb),vx=this.vel.x+om.x,vz=this.vel.z+om.z,vy=this.vel.y+om.y,vn=(vy-gx*vx-gz*vz)*gl,wh=t[3]||'airframe',top=t[1]>.9,h=Math.hypot(vx,vz)||1,hd=env.paved(X,Z);
        const mx=top?2.5:wh==='tail'?11:wh==='wing'?8:wh==='belly'?9:8;
        if(-vn>mx||Vg>(hd?150:105)||dep>2.5){this.crash=top?'You rolled over onto the canopy.':wh==='wing'&&-vn>mx?'A wing dug into the ground.':this.gearPos<.85&&wh==='belly'?`You hit the ground with the wheels up at ${Math.round(Vg*KT)} knots.`:'You hit the ground too hard for any airframe.';break}
        const wg=wh==='wing',k=m*G*(wg?5:12),N=clamp(k*dep-m*(wg?2.4:8)*vn,0,m*G*5),mu=hd?.32:.5,Fh=Math.min(mu*N,m*h*(wg?3:20)),F=v3.set(-vx/h*Fh-gx*N*gl,N,-vz/h*Fh-gz*N*gl);
        fT.add(F);tq.add(rb.clone().cross(F));this.contacts++;if(wh==='belly'||this.gearPos<.85||dm.leg[0]&&dm.leg[1])this.wow=true;
        if(!this.scr||N>this.scr.n)this.scr={k:wh,n:N/(m*G),v:h,x:X,y:this.pos.y+rb.y,z:Z,hd};
      }
      const swam=this.agl<s.L*.8+4&&water(this,dt,env,fT,tq);if(!swam&&this.agl>=s.L*.8+4)this.swim=0;
      if(this.contacts||swam){tq.applyQuaternion(iq);pd+=-tq.z/(this.I[0]*m/s.m);qd+=tq.x/(this.I[1]*m/s.m);rd+=-tq.y/(this.I[2]*m/s.m)}
    }else this.swim=0;
    this.comp[0]=str[0];this.comp[1]=str[1];this.comp[2]=str[2];this.wheelV=whl[0];
    // first contact, and every bounce after it
    if(nT){if(this.airT>.35&&Vg>18){const vs=Math.min(vy0,hard*.6);this.touch={vs:vy0<0?vy0:vs,hard,v:Vg,ias:this.ias,hdg:this.hdg,bank:this.bank,pitch:this.pitch,x:this.pos.x,z:this.pos.z,bounce:this.airT<3.5&&this.lastTouch,n:nT};this.lastTouch=1;if(-vy0>(s.hook?22:15))this.crash=`You hit the runway at ${Math.round(-vy0*196.85)} feet per minute.`}this.airT=0}
    else{this.airT+=dt;if(this.airT>3.5)this.lastTouch=0}
    this.two=this.wow&&str[2]<=0;this.wasWow=this.wow;
    // arresting gear: the engine under the deck pays out cable and takes about 95 metres to stop anything
    if(this.trap){const t=this.trap,h=Math.hypot(this.vel.x,this.vel.z);t.v0=t.v0||h;if(!t.done&&h>1.4){t.s+=h*dt;const a=t.v0*t.v0/(2*(t.run||90))*clamp(.18+t.s/11*90/(t.run||90),0,1)*(1+.10*Math.sin(t.s*.9)*Math.exp(-t.s/18));v2.set(this.vel.x/h,0,this.vel.z/h);const push=Math.max(0,this.fwd.x*v2.x+this.fwd.z*v2.z)*this.thrust;fT.addScaledVector(v2,-(m*a+push));this.nx=-a/G;qd-=a*.42*s.m/this.I[1]}else{t.done=(t.done||0)+dt;this.vel.x*=.6;this.vel.z*=.6;fT.x=fT.z=0}}
    // catapult: a shuttle on 94 metres of track
    if(this.cat>0){const d=v2.set(Math.sin(this.catH),0,-Math.cos(this.catH)),al=this.vel.x*d.x+this.vel.z*d.z,a=this.catV*this.catV/(2*92);this.catS+=al*dt;const lx=this.vel.x-d.x*al,lz=this.vel.z-d.z*al;fT.addScaledVector(d,m*a*clamp(.55+this.catS/7,0,1));fT.x-=lx*m*8;fT.z-=lz*m*8;qd-=G*this.gear.m*.55*s.m/this.I[1];if(this.catS>92||al>this.catV*1.12){this.cat=0;this.catEnd=1}}
    // magnets in the runway of the new bases: they grip the wheels and stop anything
    if(this.mag&&this.wow){const h=Math.hypot(this.vel.x,this.vel.z);if(h>.5){const a=m*Math.min(12,2+h*.9)/h;fT.x-=this.vel.x*a;fT.z-=this.vel.z*a}}
    // integrate
    const nb=v2.copy(fT);nb.y+=W-fTy;{let g1=nb.dot(this.up)/W,g2=nb.dot(this.fwd)/W;if(hv>0){g1=lerp(g1,clamp(g1,.4,1.7),hv);g2=lerp(g2,clamp(g2,-1.6,1.2),hv)}this.nG+=(g1-this.nG)*Math.min(1,dt*14);this.nx=g2}
    this.vel.addScaledVector(fT,dt/m);
    this.p+=pd*dt;this.q+=qd*dt;this.r+=rd*dt;
    this.p=clamp(this.p,-7,7);this.q=clamp(this.q,-2.5,2.5);this.r=clamp(this.r,-2,2);
    this.pos.addScaledVector(this.vel,dt);
    v1.set(this.q,-this.r,-this.p);const wl=v1.length();
    if(wl>1e-7){dq.setFromAxisAngle(v1.multiplyScalar(1/wl),wl*dt);this.quat.multiply(dq).normalize()}
    if(this.wow&&Vg<.35&&(c.park||c.wheel||this.throttle<.12)&&!this.cat&&stov<.1){this.vel.x*=.8;this.vel.z*=.8;this.r*=.8}
  }
}

export class Autopilot{
  constructor(f){this.f=f;this.alt=this.hdg=this.spd=this.nav=this.dash=null;this.i=0}
  get on(){return this.alt!=null||this.hdg!=null||this.nav!=null||!!this.dash}
  off(){this.alt=this.hdg=this.nav=this.dash=null}
  // Speed run: full power, and the climb that real crews fly. Get high, push through the sound barrier level, then climb along
  // the speed limit of the airframe until the height where the top speed was set.
  run2(dt,c){
    const f=this.f,s=f.s,d=this.dash,V=Math.max(f.tas,50),y=f.pos.y,qm=.6125*Math.pow(s.vne/KT,2),A=air(y),hB=d.h,big=s.bomber;let sg;
    c.throttle=1;this.spd=null;d.t+=dt;
    if(s.arc){const e=hB-y,vs=clamp(e*.04,-260,Math.min(300,V*.30));sg=Math.asin(clamp(vs/V,-.35,.42));const g0=Math.asin(clamp(f.vs/V,-1,1)),r=Math.max(.35,70/V);this.sg=(this.sg??g0)+clamp(sg-(this.sg??g0),-r*.25*dt,r*.25*dt);if(!d.done&&f.mach>=s.M*.99)d.done=d.t;return clamp((Math.cos(g0)+V*clamp((this.sg-g0)*.8,-34/V,34/V)/G)/Math.max(.35,Math.cos(f.bank*D2R)),-3,8)}
    if(s.rocket||s.scram){
      const up=(s.rocket?33:26)*D2R,left=hB-y,vs=left>0?Math.min(Math.sqrt(2*(s.boost?4:6.2)*left),left*.05):left*.05;sg=Math.min(up+clamp((f.qb/qm-.8)*1.5,0,.25),Math.asin(clamp(vs/V,-.30,.75)));if(d.t<1.5)sg=0;
      if(s.rocket&&f.fuel<=0||f.bst===0&&s.boost&&f.fuel<=0)d.end=1}
    else{
      const hL=Math.min(hB,s.M>1?10700:hB),ex=(f.thrust-f.drag)/(f.mass*G);let Vt;
      if(y<hL-150&&f.mach<Math.min(.97,s.M*.97)&&!d.hi)Vt=Math.min(Math.sqrt(2*qm*(s.M>1?.42:.62)/A.rho),A.a*Math.min(.90,s.M*.955));
      else{d.hi=s.M>1?1:0;const M=f.mach;Vt=y>=hB-300||s.M<1?1e4:M<1.22||f.qb<.60*qm?1e4:Math.sqrt(2*.70*qm/A.rho)}
      if(Vt>9e3)sg=Math.asin(clamp((clamp(Math.max(hL,Math.min(y,hB)),0,hB)-y)*.07/V,-.12,.12));
      else sg=Math.asin(clamp(ex-clamp((Vt-V)*.10,-3,4)/G,-.10,big?.22:.80));
      sg=Math.min(sg,Math.asin(clamp((hB-y)*.09/V,-.1,1)))}
    const g0=Math.asin(clamp(f.vs/V,-1,1));this.sg=(this.sg??g0)+clamp(sg-(this.sg??g0),-.10*dt*(big?.5:1),.10*dt*(big?.5:1));
    const n=(Math.cos(g0)+V*clamp((this.sg-g0)*.55,-Math.min(.09,24/V),Math.min(.09,24/V))/G)/Math.max(.5,Math.cos(f.bank*D2R));
    if(!d.done&&f.mach>=s.M*.99){d.done=d.t}return clamp(n,s.rcs?-2.2:.1,big?1.7:3.2)}
  run(dt,c,wp,I){
    const f=this.f,out={n:null,roll:null},V=Math.max(f.tas,50),b=f.s.bomber;
    const app=this.app=!!(this.nav&&I&&(I.on||this.fl)&&f.gearPos>.5&&!f.wow),W=f.mass*G,vR=vRef(f.s,W)*(b?1.06:1.04),h0=f.agl-f.gear.h;this.fl=app&&h0<(b?22:11);
    if(app&&this.spd==null&&I.d<9000){this.spd=vR;this.auto=1}if(app&&this.auto)this.spd=vR;
    if(this.spd==null)this.on1=0;else{if(!this.on1){this.on1=1;this.i=c.throttle}const e=this.spd-f.ias,ac=(f.ias-(this.li??f.ias))/dt;this.li=f.ias;this.ac=(this.ac||0)+(ac-(this.ac||0))*Math.min(1,dt*3);this.i=clamp(this.i+clamp(e,-7,12)*dt*.02,b?.05:0,1);const max=f.s.T[1]?(e>25?1:.8):1;c.throttle=clamp(this.i+e*.05-this.ac*.05,0,max);if(app&&h0<(b?9:5)){this.i=0;c.throttle=0}}
    let h=this.dash?this.dash.hdg:this.hdg;if(this.nav&&wp)h=(Math.atan2(wp.x-f.pos.x,-(wp.z-f.pos.z))*R2D+360)%360;
    if(app)h=(I.hdg-(this.fl?clamp((I.cr||0)*.12,-4,4):clamp(I.loc*(I.d<2500?5:9),-35,35))+360)%360;
    let bankT=0;
    if(h!=null){let e=((h-(f.gs>30?f.trk:f.hdg)+540)%360)-180;const lm=b?25:f.s.arc&&V>500?72:42;bankT=clamp(e*1.6,-lm,lm)}
    if(h!=null||this.alt!=null)out.roll=clamp((bankT-f.bank)*(b?.05:.022)-f.p*.12,-1,1);
    if(this.alt!=null){const e=this.alt-f.pos.y,ar=f.s.arc&&V>400,vsT=ar?Math.sign(e)*Math.min(Math.abs(e)*.16,Math.sqrt(24*Math.abs(e)),V*.3):clamp(e*.16,-V*.16,V*.16),gd=ar?clamp((vsT-f.vs)*.7/V,-36/V,36/V):clamp((vsT-f.vs)*.5/ V,-.05,.05)*(b?1:1.8);
      out.n=(1+V*gd/G)/Math.max(.55,Math.cos(f.bank*D2R))}
    if(this.dash&&!app)out.n=this.run2(dt,c);else this.sg=null;
    if(app){const er=I.d*Math.tan(I.gs/57.3),fl=b?16:I.ship?0:6.5,dn=Math.max(20,f.gs)*Math.tan((I.ship?3.5:3)/57.3);let vsT=h0<fl?-(b?.9+h0*.24:1.0+h0*.36):-dn-clamp(er*.22,-6,8);if(er<-60)vsT=Math.max(vsT,0);out.n=(1+V*clamp((vsT-f.vs)*(h0<fl?1.1:.75)/V,-.05,.06)*(b?1.3:2)/G)/Math.max(.55,Math.cos(f.bank*D2R))}
    // straighten the nose just before the wheels touch
    if(app&&f.wind.lengthSq()>4&&h0<(b?7:4.5))c.yaw=clamp((((I.hdg-f.hdg+540)%360)-180)*.11,-1,1);
    return out;
  }
}
