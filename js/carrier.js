// Flying from the boat: catapult shots, arresting wires, the landing signal officer and the pass grade.
import * as T from 'three';
import {CATS,WIRES,DY,ANG,LINE,BALL} from './scenery.js';
const D2=Math.PI/180,clamp=(x,a,b)=>x<a?a:x>b?b:x,v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
export class Deck{
  constructor(o){this.o=o;this.reset()}   // o: {ship(), snd, toast, fx, shake(k), grade(text,coins)}
  reset(){this.hp=null;this.catQ=null;this.cat=-1;this.pass=null;this.after=0;this.call={};const s=this.o.ship();if(s){s.cat=-1;s.waveoff=false;for(const w of s.wires){w.h=null;w.k=0;s.span(w,w.mid)}}}
  // nearest catapult the aircraft is standing on
  spot(f){const s=this.o.ship();if(!s?.site)return-1;const x=f.pos.x-s.g.position.x,z=f.pos.z-s.g.position.z;let b=-1,bd=26;CATS.forEach((c,i)=>{const d=Math.hypot(x-c[0],z-(c[1]+this.back(f)));if(d<bd){bd=d;b=i}});return b}
  back(f){return Math.max(0,-f.gear.n-1.2)}   // nose wheel on the shuttle
  start(f,i){const s=this.o.ship(),c=CATS[i],h=c[2]*D2,b=this.back(f);return{x:s.g.position.x+c[0]-Math.sin(h)*b,z:s.g.position.z+c[1]+Math.cos(h)*b,h:c[2]}}
  launch(f){const i=this.spot(f);if(i<0)return'Taxi onto a catapult first. There are two at the bow and two on the angled deck.';this.catQ={i,t:0};this.o.snd.noise(1.1,900,.5);return null}
  // one step per frame, before the physics
  update(f,dt,hook){const s=this.o.ship();if(!s?.site||!f)return;const on=f.wow&&s.on(f.pos.x,f.pos.z),sp=on&&f.tas<6?this.spot(f):-1;
    s.cat=this.catQ?this.catQ.i:f.cat>0?s.cat:sp>=0&&f.throttle>.45?sp:f.tas>30||!on?-1:s.cat>=0&&f.throttle>.3?s.cat:-1;
    if(this.catQ){const c=this.catQ,p=this.start(f,c.i);c.t+=dt;q.setFromEuler(e.set(0,-p.h*D2,0));f.quat.slerp(q,Math.min(1,dt*4));f.pos.x+=(p.x-f.pos.x)*Math.min(1,dt*4);f.pos.z+=(p.z-f.pos.z)*Math.min(1,dt*4);f.vel.x=f.vel.z=0;f.p=f.q=f.r=0;
      if(f.throttle<.5){this.catQ=null;this.o.toast('Launch suspended. Hold full throttle.')}else if(c.t>2.1){this.catQ=null;f.cat=1;f.catS=0;f.catH=p.h*D2;f.catV=Math.max(74,(f.vr||70)*1.12);this.o.snd.shot('cat');this.o.shake(1.3)}}
    if(f.cat>0||this.steam>0){this.steam=f.cat>0?2.2:this.steam-dt;const c=CATS[s.cat>=0?s.cat:this.lc??0];if(s.cat>=0)this.lc=s.cat;for(let i=0;i<3;i++){const k=Math.random()*(f.cat>0?f.catS:92);const h=c[2]*D2;this.o.fx.add(v.set(s.g.position.x+c[0]+Math.sin(h)*k+(Math.random()-.5),DY+.2,s.g.position.z+c[1]-Math.cos(h)*k),new T.Vector3(3+Math.random()*3,1.5+Math.random()*2.5,3+Math.random()*4),{life:2+Math.random()*2.2,s0:.6,s1:6.5,c:[.93,.94,.94],a:.34,drag:.7})}}
    if(f.catEnd){f.catEnd=0;this.o.shake(.9)}
    this.trap(f,dt,hook,s);this.lso(f,dt,hook,s)}
  trap(f,dt,hook,s){const g=s.g.position;
    // the hook point hangs behind and below the tail
    const hl=f.hookL||(f.hookL=[0,-f.gear.h+.02,Math.max(3.2,f.gear.m+3.4)]);v.set(hl[0],hl[1],hl[2]).applyQuaternion(f.quat).add(f.pos);const h={x:v.x-g.x,y:v.y,z:v.z-g.z},p=this.hp;this.hp=h;
    if(f.trap&&f.trap.land)return;if(f.trap){const w=s.wires[f.trap.w];w.h=w.h||new T.Vector3();w.h.set(h.x,DY+.16,h.z);w.last=w.h.clone();w.k=1;if(f.trap.done&&f.throttle<.25&&f.trap.done>1.2){f.trap=null;w.h=null;this.o.toast('Hook up. Taxi clear of the landing area.')}return}
    if(!hook||!p||f.tas<22||Math.abs(h.x)>40)return;
    if(!(f.wow&&s.on(f.pos.x,f.pos.z))&&h.y>DY+.24)return;
    for(let i=0;i<4;i++){const[a,b]=WIRES[i],side=q=>(b[0]-a[0])*(q.z-a[1])-(b[1]-a[1])*(q.x-a[0]),d0=side(p),d1=side(h);if(d0*d1>0||d0===d1)continue;const k=d0/(d0-d1),x=p.x+(h.x-p.x)*k;if(x<a[0]+.6||x>b[0]-.6)continue;
      if(this.skip===i&&performance.now()-this.skT<900)continue;if(Math.random()<.04){this.skip=i;this.skT=performance.now();continue}   // now and then the hook skips
      f.trap={w:i,s:0,v0:0,done:0};this.o.snd.shot('trap');this.o.shake(1.2);for(let j=0;j<16;j++)this.o.fx.add(new T.Vector3(v.x,DY+.2,v.z),new T.Vector3((Math.random()-.5)*7,1+Math.random()*5,f.vel.z*.4+(Math.random()-.5)*8),{life:.35+Math.random()*.4,s0:.16,s1:.04,c:[6,3.4,1.2],add:1,drag:1,g:9});this.finish(f,i);return}}
  finish(f,w){const P=this.pass||{},dev=P.n?P.dev/P.n:.6,vs=P.vs||0;let g,c;if(w===2&&dev<.45){g='OK, 3 wire. Perfect pass';c=90000}else if(w===2){g='OK, 3 wire';c=75000}else if(w===1){g='Fair pass, 2 wire';c=60000}else if(w===3){g='Fair pass, 4 wire. A little long';c=52000}else{g='No grade, 1 wire. Too low at the ramp';c=40000}this.o.grade(g,c,w+1);this.pass=null;this.call={};this.landed=performance.now()}
  lso(f,dt,hook,s){const g=s.g.position,dx=f.pos.x-g.x-LINE[0],dz=f.pos.z-g.z-LINE[1],a=ANG*D2,al=-(dx*Math.sin(a)-dz*Math.cos(a)),cr=dx*Math.cos(a)+dz*Math.sin(a);   // al behind the wires, cr right of centreline
    const S=this.o.snd,say=(k,t,gap=3.2)=>{const n=performance.now();if(this.lastT&&n-this.lastT<1500&&this.lastK!==k&&k!=='wo')return;if(this.call[k]&&n-this.call[k]<gap*1000)return;this.call[k]=n;this.lastT=n;this.lastK=k;S.lso(t)};
    s.waveoff=false;this.info=null;if(!hook||f.trap||f.wow&&!this.pass)return;const D=Math.hypot(al,cr);if(al>3600||al<-190||Math.abs(cr)>Math.max(120,al*.28)||f.pos.y>420){if(this.pass&&al<-190){this.pass=null}return}
    const hy=f.pos.y-f.gear.h-DY,an=Math.atan2(hy,Math.max(al+31,1))/D2,lu=Math.atan2(cr,Math.max(al,30))/D2,err=an-3.5;this.info={err,lu,al};
    if(al>60&&!f.wow){const P=this.pass||(this.pass={n:0,dev:0,t:0});P.t+=dt;if(al<1300){P.n++;P.dev+=Math.min(3,Math.abs(err)*.9+Math.abs(lu)*.5);P.vs=f.vel.y}
      if(al>900&&al<1500&&!this.call.ball)say('ball','Three quarter mile, call the ball.',60);else if(al<1150&&al>110){const lim=al<400?1.3:1.9;if(al<520&&(err<-1.5||err>3.2||Math.abs(lu)>5.5||f.gearPos<.95)){s.waveoff=true;say('wo',f.gearPos<.95?'Wave off, wave off, gear up.':'Wave off, wave off, wave off.',4);P.wo=1}
        else if(err<-.85*lim*.6)say('low',err<-1.1?'Power, power, power.':'A little power, you are low.');else if(err>.95*lim*.6)say('high','You are high, work it down.');else if(lu>1.1)say('left','Come left.');else if(lu<-1.1)say('right','Right for line up.');else if(f.vel.y<-5.6&&al<500)say('sink','Easy with the nose, you are settling.')}}
    if(f.wow&&s.on(f.pos.x,f.pos.z)&&al<-22&&f.tas>38&&this.pass){this.pass=null;S.lso('Bolter, bolter, bolter.');this.o.toast('Bolter. The hook missed every wire, full power and go around.');this.o.bolt?.()}}
}
