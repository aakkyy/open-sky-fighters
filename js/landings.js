// Landing scenarios: where the jet starts, the wind and weather, what is broken, and how the landing is scored.
import * as T from 'three';
import {vRef} from './flight.js';
const D2=Math.PI/180,R2=180/Math.PI,KT=1.943844,clamp=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},nf=x=>Math.round(x).toLocaleString('en-US');
// Places to ditch. X, Z are map metres, hdg is the way to land there
export const WATER={
  hudson:{id:'hudson',name:'Hudson River, New York',X:1942200,Z:-371900,hdg:209},
  sfbay:{id:'sfbay',name:'San Francisco Bay',X:-2322678,Z:-22294,hdg:150},
  pacific:{id:'pacific',name:'Pacific, off San Diego',X:-1882871,Z:520534,hdg:300},
  michigan:{id:'michigan',name:'Lake Michigan, Chicago',X:746260,Z:-505345,hdg:180},
  miamisea:{id:'miamisea',name:'Atlantic, off Miami Beach',X:1403322,Z:1218528,hdg:10}};
// wind: [angle from the runway heading, 0 ahead, 90 from the right, -90 from the left], knots, gusts to
// d: metres to the touchdown point. gs: slope the start sits on. fail: what is broken
const DEF={rwy:0,d:6500,gs:3,dh:0,off:0,vk:1.16,hour:11,cover:.24,fog:0,wind:[0,0,0],turb:0,load:35,arm:0,gear:1,flap:1,hook:0,fail:{}};
export const SCEN=[
 {id:'first',t:'First landing',lv:'Easy',jet:'f35',site:'edwards',rwy:1,wind:[0,5,5],
  text:'A clear day, a light wind on the nose and one of the longest runways in the country. Everything works, and the wheels and flaps are already down.',
  tip:k=>`Follow the boxes down to the runway. ${k('thrD')} for less power, ${k('up')} to raise the nose just before the wheels touch, then hold ${k('wheel')} to brake.`},
 {id:'short',t:'Short runway',lv:'Medium',jet:'mig29',site:'midway',d:6000,wind:[-20,9,12],turb:.15,cover:.34,hour:16.4,
  text:'Chicago Midway sits in the middle of the city with half the runway you are used to. Touch down early, because every metre you float is gone.',
  tip:k=>`Aim for the start of the runway. Open the drag chute with ${k('chute')} once the wheels are down, then hold ${k('wheel')}.`},
 {id:'thin',t:'Thin air',lv:'Medium',jet:'su57',site:'canyon',rwy:1,d:6500,wind:[35,11,17],turb:.3,hour:16.4,cover:.24,load:45,
  text:'Grand Canyon Airport is 6,600 feet up. The air is thin there, so the same reading on the dial means you are really moving a lot faster.',
  tip:k=>`Trust the speed on the HUD, not how fast the ground goes by. Drag chute is ${k('chute')}.`},
 {id:'trap',t:'Carrier landing',lv:'Medium',jet:'f18',site:'cvn72',d:4200,hook:1,flap:1,wind:[0,14,14],
  text:'USS Abraham Lincoln off San Diego. The hook is down and there are four wires on the deck. The third one is the one you want.',
  tip:k=>`Do not flare. Hold the slope all the way into the deck. If the hook misses, go to full power with ${k('thrU')} and come round again.`},
 {id:'hover',t:'Straight down',lv:'Medium',jet:'f35',site:'cvn72',kind:'hover',d:2600,vk:1.0,gs:1.6,wind:[0,8,8],load:16,flap:1,
  text:'The F-35B does not need wires. Slow down behind the ship, stop above the deck and set it down inside the box on the landing area.',
  tip:k=>`Press ${k('stovl')} for hover mode now. ${k('thrU')} and ${k('thrD')} set your forward speed, ${k('left')} and ${k('right')} slide sideways, ${k('up')} and ${k('down')} climb and sink.`},
 {id:'county',t:'Orange County',lv:'Medium',jet:'b738',site:'johnwayne',d:7000,wind:[-15,8,12],turb:.12,hour:16.4,load:22,
  text:'John Wayne Airport has 1,700 metres of runway and a full 737 behind you. Touch down on the marks and use everything you have to stop.',
  tip:k=>`Aim at the big white blocks. Once the wheels are down pull the power off with ${k('thrD')} and hold ${k('wheel')}: the reversers open by themselves.`},
 {id:'cliff',t:'Cliff edge',lv:'Hard',jet:'tejas',site:'telluride',d:6500,wind:[25,10,17],turb:.35,cover:.34,hour:11,load:40,
  text:'Telluride sits on a ledge 9,000 feet up, with a drop at both ends and peaks all round. The air is thin and it bounces.',
  tip:k=>`Do not come in low, the ground falls away before the runway starts. Drag chute is ${k('chute')}.`},
 {id:'cross',t:'Crosswind',lv:'Hard',jet:'typhoon',site:'jfk',d:6500,wind:[90,26,33],turb:.4,cover:.5,hour:16.4,
  text:'JFK with 26 knots straight from the right. The nose has to point into the wind on the way down, then come straight just before the wheels touch.',
  tip:k=>`Let the nose point into the wind. A few feet above the runway straighten it with ${k('yawL')} and keep the right wing a little low.`},
 {id:'cable',t:'No brakes',lv:'Hard',jet:'f15',site:'fallon',d:6500,wind:[10,8,10],hour:16.4,load:50,fail:{brake:1},
  text:'The wheel brakes on this F-15 are dead. NAS Fallon has a steel cable across each end of the runway, and the jet has a hook.',
  tip:k=>`Land short of the first cable, put the hook down with ${k('hook')} and roll straight into it. There is another cable at the far end.`},
 {id:'sr71',t:'Blackbird',lv:'Hard',jet:'sr71',site:'ksc',d:11000,vk:1.2,wind:[-25,7,9],load:18,hour:7,cover:.24,
  text:'The Blackbird lands fast, sits nose high and is hard to see out of. It ends its run on the runway built for the Space Shuttle.',
  tip:k=>`Hold about 190 knots down the slope. Drag chute is ${k('chute')} below 210 knots, then hold ${k('wheel')}.`},
 {id:'conc',t:'Concorde',lv:'Hard',jet:'conc',site:'dulles',d:11000,vk:1.14,wind:[15,9,12],load:14,hour:16.4,
  text:'No flaps, only a big delta wing that needs a high nose to fly slowly. The first Concorde flights to the United States landed right here at Washington Dulles in 1976.',
  tip:k=>`Keep the nose about 10 degrees up and set your descent with power. A small pull just before the wheels touch, then ${k('wheel')}.`},
 {id:'heavy',t:'Superjumbo',lv:'Hard',jet:'a388',site:'sfo',d:11000,wind:[70,22,30],turb:.3,cover:.5,hour:7,load:18,
  text:'An A380 weighs more than ten loaded F-22s and answers slowly. San Francisco adds a gusty wind from the right.',
  tip:k=>`Move the stick early and gently, then wait. Straighten the nose with ${k('yawL')} just above the runway.`},
 {id:'fog',t:'Fog',lv:'Hard',jet:'f22',site:'andrews',d:9000,fog:750,cover:.5,hour:7,wind:[0,3,3],
  text:'Joint Base Andrews with half a mile of visibility. You will not see the runway until the last few seconds, so fly the two needles.',
  tip:k=>`Keep both needles centred and trust them. The runway lights come out of the fog at about 200 feet.`},
 {id:'nose',t:'Stuck nose wheel',lv:'Hard',jet:'su30',site:'seattle',d:6500,cover:.68,wind:[20,9,12],turb:.15,fail:{leg:[2]},
  text:'The nose wheel will not come down. The main wheels are fine, so land on those and hold the nose off for as long as the wings will carry it.',
  tip:k=>`Touch down gently and keep ${k('up')} held after landing. Stay off the brakes until the nose is on the ground.`},
 {id:'belly',t:'Belly landing',lv:'Hard',jet:'a10',site:'nellis',rwy:0,d:6000,gear:0,wind:[15,7,9],hour:16.4,load:12,fail:{leg:[0,1,2]},
  text:'No hydraulics to the gear and none of the wheels will come down. The A-10 was built to survive this: slow, flat and wings level.',
  tip:k=>`Come in slow with full flaps. Hold it just above the runway and let it settle, then switch the engines off with ${k('engines')}.`},
 {id:'side',t:'One side out',lv:'Hard',jet:'b1',site:'oceana',d:9000,vk:1.15,wind:[-30,9,12],turb:.2,load:16,fail:{eng:[0]},
  text:'Both engines on the left wing of this B-1 are gone. The two on the right push the nose round, more so when you add power.',
  tip:k=>`Hold ${k('yawR')} against the pull when you add power. Small power changes, and stay on speed because there is no second try.`},
 {id:'dead',t:'Dead engine',lv:'Very hard',jet:'f16',site:'edwards',d:9000,gs:8.3,vk:1.38,gear:0,flap:0,load:22,wind:[0,6,8],fail:{eng:[0,1]},
  text:'The F-16 has one engine and it just quit. You are high and close to Edwards, with exactly one chance to glide it in.',
  tip:k=>`Keep about 200 knots by pointing the nose down. Leave the gear up until you are sure of the runway, then ${k('gear')}. The gear falls slowly without the engine.`},
 {id:'night',t:'Night carrier',lv:'Very hard',jet:'f14',site:'cvn73',d:4600,hook:1,hour:23,cover:.5,wind:[8,20,27],turb:.45,
  text:'A black sea, gusts over the deck and a few rows of lights to aim at. Nobody gets used to this one.',
  tip:k=>`Fly the ball and the needles, not the dark. Small corrections. Full power with ${k('thrU')} if you miss the wires.`},
 {id:'x15',t:'Rocket glider',lv:'Very hard',jet:'x15',site:'edwards',d:15000,gs:15,fl:3000,vk:1.42,gear:0,flap:0,load:0,wind:[0,4,5],hour:11,
  text:'The rocket is empty, so the X-15 is now a 7 tonne glider that drops like a brick. No second try, no wheels at the back, only skids.',
  tip:k=>`Hold about 350 knots with the nose well down. Start raising it 1,000 feet up, then flaps ${k('flaps')} and skids ${k('gear')} late.`},
 {id:'hudson',t:'Hudson River',lv:'Very hard',jet:'a20n',water:'hudson',d:7000,gs:6.4,vk:1.2,gear:0,load:8,cover:.24,hour:16.4,wind:[0,8,9],fail:{eng:[0,1]},
  text:'Both engines are out over New York and there is no runway in reach. The river is long, flat and right in front of you.',
  tip:k=>`Wheels up, flaps down with ${k('flaps')}. Keep the wings dead level and touch the water slowly with the nose about ten degrees up.`}];
export const CUST0={id:'custom',t:'Your own landing',jet:'f35',place:'miramar',rwy:0,nm:4,gsk:'on',off:0,hour:11,cover:.24,fog:0,wd:90,kt:10,gust:0,turb:0,load:40,arm:0,cfg:'ready',f_eng:'none',f_leg:'none',f_flap:0,f_brake:0,f_hud:0,f_tyre:0};
export function fromCustom(c,water){const w=WATER[c.place],n=w?1:0,leg={none:null,nose:[2],left:[0],right:[1],all:[0,1,2]}[c.f_leg],eng={none:null,left:[0],right:[1],all:[0,1]}[c.f_eng],up=n||c.cfg==='clean'||c.f_leg==='all';const fail={};if(leg)fail.leg=leg;if(eng)fail.eng=eng;if(+c.f_flap)fail.flap=1;if(+c.f_brake)fail.brake=1;if(+c.f_hud)fail.hud=1;if(+c.f_tyre)fail.tyre=[1];
  return{id:'custom',t:'Your own landing',lv:'Custom',jet:c.jet,...(w?{water:c.place}:{site:c.place}),rwy:+c.rwy,d:c.nm*1852,gs:{low:2,on:3,high:5.5}[c.gsk]*(c.f_eng==='all'?1.9:1),off:+c.off,hour:+c.hour,cover:+c.cover,fog:+c.fog,wind:[+c.wd,+c.kt,+c.kt+ +c.gust],turb:+c.turb,load:+c.load,arm:+c.arm,gear:up?0:1,flap:c.cfg==='clean'||+c.f_flap?0:1,hook:-1,vk:c.f_eng==='all'?1.45:1.16,fail,
   text:'Set it up any way you like, then fly it as often as you want.',tip:k=>`Gear ${k('gear')}, flaps ${k('flaps')}, speed brake ${k('brake')}, wheel brakes ${k('wheel')}, hook ${k('hook')}.`}}
// everything the game needs to know about the place: the aim point, the way in, and the kind of landing
export function plan(d0,o){const d={...DEF,...d0,fail:{...d0.fail}},site=d.water?WATER[d.water]:o.SITE[d.site],s=o.JET[d.jet];let hdg,X,Z,elev=0,kind=d.kind,name=site.name;
  if(d.water){hdg=site.hdg;X=site.X;Z=site.Z;kind='water'}
  else if(site.kind==='ship'){hdg=350.95;X=site.X-(kind==='hover'||!o.navy(d.jet)?12.63:7.43);Z=site.Z+(kind==='hover'||!o.navy(d.jet)?100:132.6);elev=site.elev;kind=kind||(o.navy(d.jet)?'trap':'hover')}
  else{hdg=(site.hdg+(d.rwy?180:0))%360;const a=hdg*D2,k=site.len/2-320;X=site.X-Math.sin(a)*k;Z=site.Z+Math.cos(a)*k;elev=site.elev;kind=d.fail.leg?.length>1?'belly':d.fail.brake?'cable':'runway';name+=site.rn?', runway '+site.rn[d.rwy?1:0]:''}
  if(d.hook<0)d.hook=kind==='trap'?1:0;const a=hdg*D2,fx=Math.sin(a),fz=-Math.cos(a),end=kind==='trap'?3.5:3;
  // height of the path above the aim point, s metres before it. Steep starts ease into the normal slope near the runway
  const T3=Math.tan(end*D2),k=d.fl||Math.min(1300,d.d*.3),rb=k*.55,TG=Math.tan(d.gs*D2),path=kind==='hover'?s=>Math.max(0,26+s*Math.tan(d.gs*D2)):d.gs<=end+.2?s=>s*Math.tan(d.gs*D2)+(1-s/d.d)*0:s=>s<k-rb?s*T3:s<k+rb?s*T3+(TG-T3)*(s-k+rb)**2/(4*rb):s*T3+(TG-T3)*(s-k);
  return{d,s,site,kind,name,hdg,X,Z,elev,fx,fz,end,path,len:site.len||0,w:site.w||0,x0:X-fx*d.d-fz*d.off,z0:Z-fz*d.d+fx*d.off}}
const lab=q=>q>=.92?'Perfect':q>=.72?'Good':q>=.45?'Fair':q>.05?'Poor':'Missed';
export class LandRun{
  // o: {f(), sys, ctl, SITE, JET, ORG, navy, world, toast, FL}
  constructor(def,o){this.def=def;this.o=o;this.p=plan(def,o);this.jet=this.p.d.jet}
  get set(){const d=this.p.d;return{hour:d.hour,cover:d.cover,load:d.load}}
  // put the jet on the approach, already trimmed and flying down the slope
  place(f){const o=this.o,p=this.p,d=p.d,s=p.s,ORG=o.ORG,sys=o.sys,F=d.fail;Object.assign(this,{t:0,g:0,gT:0,gA:0,n1:0,n2:0,n3:0,ny:0,td:null,bn:0,hard:0,stop:0,off:0,dev:0,wire:0,cab:0,bolt:0,ap:0,lost:0,out:0,done:0,scr:0,told:{},near:0,air:0,ga:0});
    f.fuel=f.fuelMax*d.load/100;f.fuel=Math.max(f.fuel,250);const h=p.elev+p.path(d.d)+d.dh+f.gear.h;f.pos.set(p.x0-ORG.x,h,p.z0-ORG.z);
    sys.gear=!!d.gear||!!(F.leg&&F.leg.length<3&&d.gear);sys.flapI=F.flap?0:d.flap?2:0;f.flapPos=o.FL[sys.flapI];f.hy.stuck=[0,0,0];for(const i of F.leg||[])f.hy.stuck[i]=1;f.hy.set(sys.gear?1:0);sys.hook=!!d.hook;sys.brake=false;sys.park=false;f.dmg.tyre=[0,0,0];for(const i of F.tyre||[])f.dmg.tyre[i]=1;
    for(const i of F.eng||[]){sys.eng[i]=false;sys.rpm[i]=.18}if(F.eng&&(F.eng.length>1||s.n<2)){sys.eng[0]=sys.eng[1]=false;sys.rpm[0]=sys.rpm[1]=.18}
    const W=f.mass*9.80665,rho=1.225*Math.exp(-h/9300),vr=vRef(s,W)*(s.bomber?1.06:1.04);this.vr=vr;const V=vr*d.vk*Math.sqrt(1.225/rho)*(d.flap&&!F.flap?1:1.14);
    this.blow(f,0,1);const wx=f.wind.x,wz=f.wind.z,cr=wx*-p.fz+wz*p.fx,crab=Math.asin(clamp(-cr/V,-.6,.6)),gs=Math.atan2(p.path(d.d)-p.path(Math.max(0,d.d-400)),400),q=.5*rho*V*V,ks=1.5*s.clm/(s.aS*D2),al=clamp(W/(q*s.S)/ks-f.flapPos*(s.df||.38)/ks,-.05,.3);
    f.setHeading(p.hdg+crab*R2,(al-gs)*R2);f.derive();const hd=(p.hdg+crab*R2)*D2;f.vel.set(Math.sin(hd)*Math.cos(gs)*V+wx,-Math.sin(gs)*V,-Math.cos(hd)*Math.cos(gs)*V+wz);f.p=f.q=f.r=0;f.wow=f.wasWow=false;f.airT=9;f.stick={p:0,r:0,y:0};
    f.rpm=Math.max(...sys.rpm);const keep=[f.pos.clone(),f.vel.clone(),f.quat.clone()];f.step(1e-4,{pitch:0,roll:0,yaw:0,throttle:.2,engine:true,flap:f.flapPos,gear:sys.gear,limiter:true,batt:true,freeFuel:true},o.world,null);f.pos.copy(keep[0]);f.vel.copy(keep[1]);f.quat.copy(keep[2]);f.p=f.q=f.r=0;f.derive();
    const dry=s.T[0]*1e3*.95*Math.pow(rho/1.225,.72),need=f.drag-W*Math.sin(gs);const th=F.eng&&(F.eng.length>1||s.n<2)?0:clamp(Math.pow(Math.max(.02,need*(F.eng?2:1)/dry),1/1.4)*(s.T[1]?.8:1),.05,.8);f.throttle=o.ctl.throttle=th;
    // where to fly to
    return d.water?{id:'water',name:p.site.name,at:'the water',kind:'pin',x:p.X-ORG.x,z:p.Z-ORG.z,elev:0}:p.site}
  // wind that is stronger higher up, gusts that build and fade, and rough air
  blow(f,dt,first){const d=this.p.d,[a,kt,gu]=d.wind,h=Math.max(2,f.agl||200),pr=clamp(Math.pow(h/10,.15),.8,1.5);if(first)this.g=0;if((this.gT-=dt)<0){this.gT=.9+Math.random()*3.2;this.gA=Math.random()<.55?Math.random()*(gu-kt):-(gu-kt)*.35*Math.random()}this.g+=(this.gA-this.g)*Math.min(1,dt/.8);
    const sp=Math.max(0,kt+this.g)*pr/KT,dr=(this.p.hdg+a+Math.sin(this.t*.21)*4*(gu>kt?1:.3))*D2,t=d.turb,n=(k,tau,s)=>{const e=Math.exp(-dt/tau);this[k]=this[k]*e+(Math.random()*2-1)*s*Math.sqrt(1-e*e)*1.7;return this[k]};
    n('ny',1.1,2.1*t);n('n1',.35,1.15*t);n('n2',.4,.24*t);n('n3',.5,.20*t);const lo=sm(3,45,h-f.gear.h);f.wind.set(-Math.sin(dr)*sp,this.ny*lo,Math.cos(dr)*sp);f.shake=[this.n1*(.35+.65*lo),this.n2*(.3+.7*lo),this.n3];this.kt=sp*KT;this.from=((dr*R2)%360+360)%360}
  say(k,t){if(this.told[k])return;this.told[k]=1;this.o.toast(t)}
  // after the controls were read, before the physics: weather and everything that is broken
  tick(dt){const o=this.o,f=o.f(),sys=o.sys,ctl=o.ctl,F=this.p.d.fail,s=f.s;this.t+=dt;this.blow(f,dt);
    if(F.eng){const all=F.eng.length>1||s.n<2;for(const i of all?[0,1]:F.eng){if(sys.eng[i]){sys.eng[i]=false;if(this.t>1)o.toast(all?'The engine will not start again.':'Those engines will not start again.')}sys.rpm[i]=Math.min(sys.rpm[i],.24)}}
    if(F.flap&&sys.flapI){sys.flapI=0;ctl.flap=0;o.toast('The flaps are jammed.')}
    if(F.brake){if((ctl.wheel||ctl.park)&&f.wow)this.say('brk','No brakes. Use the hook and the cable.');ctl.wheel=false;ctl.park=false;sys.park=false}
    if(F.leg&&sys.gear&&this.t>7&&f.hy.leg.some((x,i)=>!f.hy.stuck[i]&&x>.98))this.say('leg',F.leg.length>2?'No wheels.':F.leg[0]===2?'Nose wheel is not down.':'One main wheel is not down.');else if(F.leg?.length>2&&sys.gear)this.say('leg','The gear does not move. You are landing on the belly.')}
  // where the jet is on the approach: s metres before the aim point, c metres right of the line
  at(f){const p=this.p,dx=f.pos.x+this.o.ORG.x-p.X,dz=f.pos.z+this.o.ORG.z-p.Z;return{s:-(dx*p.fx+dz*p.fz),c:dx*-p.fz+dz*p.fx}}
  // after the physics, before the game uses up the touchdown. Returns true when the landing is over
  look(dt,ap){const f=this.o.f(),p=this.p,k=p.kind,q=this.at(f),V=f.vel.length(),h=f.agl-f.gear.h,pv=this.o.world.paved(f.pos.x,f.pos.z);this.q=q;if(this.done)return false;
    if(ap&&h<70&&!f.wow&&!f.swim)this.ap=1;
    const t=f.touch;if(t||f.slap&&!this.td){const u=t||f.slap,vs=Math.max(0,-u.vs);if(!this.td||this.air>6){if(this.td)this.ga++;this.td={vs,v:f.ias,bank:Math.abs(f.bank),pitch:f.pitch,crab:Math.abs((((f.hdg-Math.atan2(f.vel.x,-f.vel.z)*R2)%360)+540)%360-180),s:q.s,c:q.c,pv,sea:!t||!!f.slap};this.bn=0}else if(t)this.bn++;this.hard=Math.max(this.hard,vs)}
    if(!this.td&&f.contacts&&V>6&&!f.wow&&f.scr)this.td={vs:Math.max(0,-f.vel.y),v:f.ias,bank:Math.abs(f.bank),pitch:f.pitch,crab:0,s:q.s,c:q.c,pv};
    if(this.td&&(k==='belly'||f.gearPos<.6)&&f.contacts&&!this.td.b){this.td.b=1}
    if(!this.td&&f.wow)this.td={vs:Math.max(0,-(this.lvs||0)),v:f.ias,vg:Math.hypot(f.vel.x,f.vel.z),bank:Math.abs(f.bank),pitch:f.pitch,crab:0,s:q.s,c:q.c,pv};this.lvs=f.vel.y;
    this.air=f.wow||f.contacts||f.swim?0:this.air+dt;const dn=f.wow||f.contacts>0;
    if(dn&&!f.trap){this.dev=Math.max(this.dev,Math.abs(q.c));if(!pv&&p.site.kind!=='ship')this.out+=dt}
    if(f.scr&&f.scr.v>6&&f.scr.k!=='belly')this.scr=f.scr.k;
    const slow=k==='hover'?V<1.6&&f.wow:f.swim>.3?V<3.2:f.trap&&!f.trap.land?f.trap.done>.7:dn&&V<1.4;this.stop=slow?this.stop+dt:0;if(this.stop>(f.swim>.3?1.4:k==='hover'?1.6:.9)){this.done=1;return true}
    // flown far past or away
    if(!this.td&&q.s<-1200&&h<900)this.say('past','You went past. Fly round and try again, or restart from the menu.');return false}
  result(crash){const f=this.o.f(),p=this.p,d=p.d,k=p.kind,R=[],t=this.td||{vs:9,bank:0,pitch:0,crab:0,s:9999,c:999},F=d.fail,q=this.q||{s:0,c:0};let title='',sub='';const add=(n,v,m,x)=>{x=clamp(x,0,1);R.push({n,v,m,p:Math.round(m*x),l:lab(x)})},ft=x=>nf(Math.abs(x)*3.28084)+' ft',fpm=nf(t.vs*196.85)+' ft/min',side=t.c>0?'right':'left';
    if(crash)return{title:/ejected/.test(crash)?'Ejected':'Crashed',sub:crash,score:0,stars:0,rows:[]};
    const wet=f.swim>.3,pv=this.o.world.paved(f.pos.x,f.pos.z),vs=(a,b)=>1-(t.vs-a)/(b-a),lost=(F.leg?.length||0),legs=f.dmg.leg.reduce((a,b)=>a+b,0),ty=f.dmg.tyre.reduce((a,b)=>a+b,0)-(F.tyre?.length||0);
    if(k==='water'){if(!wet){return{title:'On dry land',sub:'The jet is down, but this one was about the water.',score:20,stars:0,rows:[]}}
      add('Sink rate',fpm,30,vs(1.2,7));add('Nose angle',Math.round(t.pitch)+'\u00b0 up',20,1-Math.max(0,Math.abs(t.pitch-9)-3.5)/9);add('Wings level',Math.round(t.bank)+'\u00b0 of bank',20,1-(t.bank-1.5)/12);add('Touchdown speed',nf(t.v*KT)+' kt',15,1-(t.v/this.vr-1.05)/.35);add('In one piece',legs?'Wheels torn off':f.hitA>5?'Hard hit':'No damage',15,legs?.2:1-(f.hitA-3)/8);title='Down on the water';sub='It is floating, and everyone is out on the wings.'}
    else if(wet){return{title:'In the water',sub:'The jet floats, but the '+(p.site.kind==='ship'?'ship':'runway')+' was over there.',score:12,stars:0,rows:[]}}
    else if(k==='trap'){const w=this.wire;if(!w)return{title:'No wire',sub:'You are on the ship, but without the hook in a wire. That does not count as a trap.',score:25,stars:0,rows:[]};
      add('Wire','Number '+w,40,[0,.5,.85,1,.75][w]);add('Lined up',ft(t.c)+' '+side,25,1-(Math.abs(t.c)-1.2)/8);add('Sink rate',fpm,15,t.vs<2?.6:1-(t.vs-5)/3.5);add('Wings level',Math.round(t.bank)+'\u00b0 of bank',20,1-(t.bank-1.5)/9);title=w===3?'Three wire':'Trapped';sub=w===3?'That is the one every pilot wants.':w===1?'A little low at the ramp. Hold the slope a second longer.':w===2?'Safe, one wire early.':'Safe, one wire late.';if(this.bolt)R.push({n:'Missed the wires',v:this.bolt+(this.bolt>1?' times':' time'),m:0,p:-10*this.bolt})}
    else if(k==='hover'){const e=Math.hypot(q.s,q.c);if(!f.wow||p.site.kind==='ship'&&!this.o.world.fields.onDeck(f.pos.x,f.pos.z))return{title:'Off the ship',sub:'The jet is down, but not on the deck.',score:15,stars:0,rows:[]};
      add('On the spot',ft(e)+' away',40,1-(e-4)/45);add('Sink rate',fpm,35,vs(1.1,4.5));add('Wings level',Math.round(t.bank)+'\u00b0 of bank',10,1-(t.bank-1.5)/7);add('Drift',nf((t.vg||0)*KT)+' kt',15,1-((t.vg||0)-1)/5);title='On the deck';sub='Fan off, engine to idle. The deck crew takes it from here.'}
    else{const bel=k==='belly'||lost>0,soft=bel?[.8,4.5]:[1.1,p.s.hook?6:4.2];add('Sink rate',fpm,30,vs(...soft));add('Touchdown point',t.s>0?ft(t.s)+' early':ft(t.s)+' late',20,t.pv===false?0:1-(Math.abs(t.s+30)-90)/620);add('Centreline',ft(t.c)+' '+side,20,1-(Math.abs(t.c)-1.5)/14);add('Wings and nose',t.crab>3?Math.round(t.crab)+'\u00b0 sideways':Math.round(t.bank)+'\u00b0 of bank',10,1-Math.max((t.bank-2)/10,(t.crab-3)/11));
      const left=p.len/2-Math.abs(-q.s-(p.len/2-320));if(k==='cable'){add('Cable',this.cab?'Caught':'Not used',20,this.cab?1:pv?.35:0)}else add('Stopping',pv?ft(Math.max(0,left))+' to spare':'Off the runway',20,!pv?0:left<30?.5:1);
      title=!pv?'Off the runway':t.vs<1.2?'Greased it':t.vs<2.2?'Good landing':t.vs<3.4?'Firm landing':'Hard landing';sub=!pv?'It is down and in one piece, just not on the runway.':bel?'The jet can be fixed, and you walked away.':this.cab?'The cable did the braking.':t.vs<1.2?'Nobody on board felt that.':t.vs<3.4?'Down and stopped.':'The gear held, but the mechanics want a word.'}
    const minus=(n,v,p)=>R.push({n,v,m:0,p:-p});if(this.bn&&k!=='water'&&k!=='trap')minus('Bounced',this.bn+(this.bn>1?' times':' time'),Math.min(18,6*this.bn));if(this.ga&&!['trap'].includes(k))minus('Went around',this.ga+(this.ga>1?' times':' time'),5);if(ty>0)minus('Burst tyre',ty+'',8);if(k!=='water'&&legs>0)minus('Broken gear',legs+(legs>1?' legs':' leg'),25);if(this.scr&&!lost&&k!=='water')minus('Scraped',this.scr==='tail'?'the tail':this.scr==='wing'?'a wingtip':'the airframe',10);
    let sc=R.reduce((a,b)=>a+b.p,0);if(k==='runway'||k==='belly'||k==='cable')if(!pv)sc=Math.min(sc,38);if(this.ap){sc=Math.min(sc,55);sub+=' The autopilot flew the last part, so 55 is the most you can get.'}sc=clamp(Math.round(sc),1,100);return{title,sub,score:sc,stars:sc>=88?3:sc>=70?2:sc>=45?1:0,rows:R}}
  // boxes in the sky along the path, drawn on the HUD
  path(c,W,H,cam,col){const f=this.o.f(),p=this.p,q=this.at(f);if(f.wow||f.swim||this.td&&this.air<4)return;const O=this.o.ORG,v=new T.Vector3(),L=[],st=p.kind==='trap'?250:p.kind==='hover'?220:420,s0=p.kind==='trap'?120:p.kind==='hover'?10:180,hw=p.kind==='trap'?11:p.kind==='hover'?12:19,hh=hw*.55;
    for(let s=s0;s<p.d.d+st&&L.length<16;s+=st){if(s>q.s-40)break;const X=p.X-p.fx*s-O.x,Z=p.Z-p.fz*s-O.z,Y=p.elev+f.gear.h+p.path(s),P=[];for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(X-p.fz*hw*a,Y+hh*b,Z+p.fx*hw*a);const e=cam.matrixWorldInverse.elements,z=e[2]*v.x+e[6]*v.y+e[10]*v.z+e[14];if(z>-4){P.length=0;break}v.project(cam);P.push([(v.x+1)/2*W,(1-v.y)/2*H])}if(P.length)L.push([P,q.s-s])}
    c.save();c.lineJoin='round';for(const[P,D]of L){const n=1-sm(300,5200,D);c.globalAlpha=(.22+.68*n)*sm(30,130,D);c.strokeStyle='#0008';c.lineWidth=2.6+1.6*n;c.beginPath();P.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.closePath();c.stroke();c.strokeStyle=col;c.lineWidth=1.1+1.2*n;c.stroke()}c.restore()}
  // one line of wind for the strip: where it blows from, seen from the seat
  wind(f){const rel=((this.from-f.hdg+540)%360)-180,a=Math.abs(rel),w=a<25?'on the nose':a>155?'from behind':a<65?(rel>0?'from ahead right':'from ahead left'):a>115?(rel>0?'from behind right':'from behind left'):rel>0?'from the right':'from the left';return{rel,kt:Math.round(this.kt),txt:this.kt<1.5?'No wind':`${Math.round(this.kt)} kt ${w}`}}
}
export const compass=(p)=>{const[a,kt,gu]=p.d.wind;if(kt<1)return'No wind';const w=Math.abs(a)<20?'on the nose':Math.abs(a)>160?'from behind':a>0?'from the right':'from the left';return`${kt} kt ${w}${gu>kt+1?', gusts to '+gu:''}`};
