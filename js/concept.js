// The concept fleet in play: what only these craft can do, how their moving parts follow the flight, and the words that go with them.
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),D=Math.PI/180,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},wrap=a=>((a+540)%360+360)%360-180;
const v1=V(),v2=V(),q1=new T.Quaternion(),q2=new T.Quaternion(),Z=V(0,0,1),X=V(1,0,0);
export const NAME={srp:'Zenith',umb:'Umbra',apg:'Apogee',psc:'Parsec',eqx:'Equinox',cos:'Swift',coh:'Titan',cog:'Shade'};
// where the beams leave the aircraft, in the model's own metres [first turret, second turret]
export const TUR={srp:[[0,1.24,-2.75],[0,-.86,-4.15]],eqx:[[5.0,-2.4,-2.8],[-5.0,-2.4,-2.8]]};
export const SHORT2={eqx:'Equinox',umb:'Umbra',apg:'Apogee',psc:'Parsec',cos:'Corona Swift',coh:'Corona Titan',cog:'Corona Shade'};
const SUITF='Moving parts: hips, knees, ankles, waist, shoulders, elbows, wrists, neck, two back fins that open, and drives in the soles, calves and pack.';
export const FEAT2={
 umb:'One press, 24 targets: the Shard gliders leave the bays one after another, climb to the edge of space and come down on 24 different things. No radar sees the wing while its bays are closed. Moving parts: two long bays, eight elevons, wingtip elevons that split open as brakes and rudders, hover rings in the belly, wings that bend with the load.',
 apg:'The only one of the fleet you can take into orbit and back. Past 100 km the wings stop working and the small steering jets take over. Moving parts: cargo doors that open in space to cool it, elevons, body flap, rudders that split as brakes, landing gear, hover rings.',
 psc:'Real physics once you are out there: the time it tells you is the real travel time at 99% of the speed of light, both on Earth and on board, and the sky changes the way it really would, with the stars bunched up in front of you. Moving parts: nine petals that open as a dust shield, two rings that spin round the core, four radiator fins, landing gear, hover rings.',
 cos:'You are the aircraft. Walk, run and jump on two feet, hover upright, lean forward to fly, and land standing up. The view from inside is the view through the helmet. '+SUITF,
 coh:'Walks, jumps, hovers and flies like the Swift, with thicker plates, heavy wrist cannons and 40 micro missiles that each find their own target. '+SUITF+' The rocket pods turn with the flight.',
 cog:'Walks, jumps, hovers and flies like the Swift, and turns invisible with one key. '+SUITF+' Two long tail blades.',
 eqx:'Fly one way and shoot another. In a drift the three ring drives hold the path while the nose points anywhere, even backwards. Turns at 30 G, and the pilot does not feel it, because the cockpit hangs in a field inside the wing ring and stays level while the wings turn around it. Moving parts: the cockpit pod, three blades that lift for the runway, three ring drives that swing on two axes, two twin cannons that swing with them, ten petals on the main drive.'};
const ST=(n,x)=>K=>`<b>${n}.</b> Hold ${K('thrU')} to walk, longer to run. ${K('drift')} jumps, ${K('up')} lifts off, ${K('down')} comes down. In the air keep holding ${K('thrU')} and you lean forward and fly. ${K('stovl')} stops you upright from any speed. ${x(K)}`;
export const TIP2={
 umb:K=>`<b>Umbra.</b> Press ${K('arm')} to arm, click New targets in the panel or click the ground, then press ${K('fire')} once: 24 gliders go out and each takes its own target. ${K('stovl')} hover, ${K('skin')} skin.`,
 apg:K=>`<b>Apogee.</b> Press ${K('dash')} and it takes off and climbs to space by itself. Or fly it: ${K('thrU')} for full burner, pull up with ${K('up')}. At 100 km you leave the air. ${K('skin')} skin, ${K('stovl')} hover.`,
 psc:K=>`<b>Parsec.</b> Press ${K('dash')} and it takes off and climbs to space by itself, or hold ${K('thrU')} and climb. At 100 km you leave the air, then pick where to go and press ${K('cat')}.`,
 cos:ST('Corona Swift',K=>`${K('view')} looks through the helmet.`),coh:ST('Corona Titan',K=>`${K('arm')} arms the rocket pods.`),cog:ST('Corona Shade',K=>`${K('skin')} makes you invisible.`),
 srp:K=>`<b>Zenith.</b> Hold ${K('thrU')}: full burner is Mach 15, at any height. ${K('skin')} skin, ${K('drones')} Nadirs, ${K('stovl')} hover, ${K('arm')} weapons.`,
 eqx:K=>`<b>Equinox.</b> Hold ${K('thrU')} for speed. In the air press ${K('drift')} to drift: you keep going the same way while ${K('up')} ${K('down')} ${K('left')} ${K('right')} ${K('yawL')} ${K('yawR')} point the nose anywhere. Press it again and the path swings round to the nose. ${K('stovl')} hover, ${K('skin')} skin.`};
export class Fleet{
  constructor(){this.t=0;this.su=null;this.cb=null;this.pod=0;this.ring=0;this.ta=[0,0,0];this.tb=[0,0,0];this.tp=[0,0,0];this.id=''}
  reset(id){this.id=id;this.su=null;this.pod=0;this.ring=0;this.ta=[0,0,0];this.tb=[0,0,0];this.tp=[0,0,0]}
  // the turn of the cockpit against the wings, as a quaternion
  view(q){return q.setFromAxisAngle(Z,this.pod*D)}
  step(dt,f,ctl,strike,sys){if(this.id==='eqx')this.eqx(dt,f,ctl);else if(f.s.suit)this.suit(dt,f,ctl,strike,sys)}
  eqx(dt,f,ctl){
    // which way is up, seen from the wings
    const k=1-f.gearPos,up=v1.set(0,1,0).applyQuaternion(q1.copy(f.quat).invert()),m=Math.hypot(up.x,up.y),to=Math.atan2(-up.x,up.y)/D;
    const d=wrap(to-this.pod)*(k>.98?1:0)+(k>.98?0:-wrap(this.pod));this.pod=wrap(this.pod+clamp(d*Math.min(1,dt*14),-520*dt,520*dt)*(k>.98?sm(.05,.35,m):1));
    const dr=f.drift||0,hv=f.stovl,e=f.hy.act;let th=[0,0,0],ph=[0,0,0];
    // straight back in normal flight with a little swing for control, straight down in the hover, against the path in a drift
    const vb=v2.copy(f.vel).applyQuaternion(q1),V=vb.length();let A=0,B=0;if(dr>.01&&V>5){vb.multiplyScalar(-1/V);A=Math.atan2(-vb.y,vb.z)/D;B=Math.asin(clamp(vb.x,-1,1))/D}
    for(let i=0;i<3;i++){const s=i===0?1:i===1?-1:0;let a=e.e*28-s*e.a*24,b=e.r*26;a=lerp(a,86,hv);b=lerp(b,0,hv);a+=wrap(A-a)*dr;b+=(B-b)*dr;if(i<2){this.ta[i]=this.turn(this.ta[i],a*s,dt);this.tb[i]=this.turn(this.tb[i],b,dt)}else{this.ta[2]=this.turn(this.ta[2],b,dt);this.tb[2]=this.turn(this.tb[2],-a,dt)}
      const p=clamp(f.throttle*f.rpm*.55+f.ab*.45,0,1);this.tp[i]+=(clamp(Math.max(p,hv*.62*f.rpm,dr*.8)+.25*Math.abs(e.a)*(p>.05?1:0),0,1)-this.tp[i])*Math.min(1,dt*7)}
    this.ring=this.turn(this.ring,0,dt)}
  turn(x,to,dt){return wrap(x+clamp(wrap(to-x)*Math.min(1,dt*11),-420*dt,420*dt))}
  // ---------- a powered suit: every joint follows what the body is doing ----------
  suit(dt,f,ctl,strike,sys){const o=this.su||(this.su={ph:0,sq:0,sv:0,aim:0,lean:0}),E=(k,to,w)=>{const x=o[k]??to;o[k]=x+(to-x)*(1-Math.exp(-w*dt))},S=Math.sin,C=Math.cos;
    const fx=f.fwd.x,fz=f.fwd.z,l=Math.hypot(fx,fz)||1,vf=(f.vel.x*fx+f.vel.z*fz)/l,vs=(-f.vel.x*fz+f.vel.z*fx)/l,g=f.wow,gs=Math.hypot(vf,vs),e=f.hy.act;
    const fly=g?0:clamp((1-f.stovl)*(f.carry?1-f.gearPos:1),0,1),lean=g?-clamp((vf-(o.v0??vf))/Math.max(dt,.004)*.004,-.05,.05)+.10*sm(2,9,vf):lerp(clamp(vf/64,-.30,1)*.60,1,fly);o.v0=vf;
    E('lean',lean,g?10:5.5);E('tilt',g?0:-clamp(vs/26,-.5,.5)*46*(1-fly),6);
    // steps: the leg that swings bends its knee, the other one carries
    const run=sm(2.4,7.5,gs),amp=g?sm(.05,1.5,gs):0,ln=.70+.17*gs,p0=o.ph;if(g)o.ph+=dt*Math.PI*(Math.abs(vf)>=Math.abs(vs)*.6?vf:Math.abs(vs))/Math.min(ln,2.5);if(g&&gs>.4&&Math.floor(o.ph/Math.PI+.5)!==Math.floor(p0/Math.PI+.5))this.cb?.('step',gs,f.water);
    const A=amp*lerp(23,44,run),Kn=amp*lerp(42,96,run);
    o.sv+=(-o.sq*150-o.sv*17)*dt;o.sq=clamp(o.sq+o.sv*dt,-.1,1);const q=Math.max(0,o.sq);
    const fire=sys?.arm&&(ctl.fire||strike?.sup>0||strike?.lz?.on);o.hold=fire?1.1:Math.max(0,(o.hold||0)-dt);E('aim',o.hold>0?1:0,14);
    const a=o.aim,L=o.lean,air=g?0:1-fly,br=S(this.t*1.7)*1.2,b2=S(this.t*1.1);this.t+=dt;
    for(const[i,s]of[['L',1],['R',-1]]){const p=o.ph+(s>0?0:Math.PI),sw=Math.max(0,C(p));
      const hip=g?A*S(p)+run*10+48*q:lerp(s>0?16:-7,-1,fly),kn=g?-(4+Kn*sw+100*q):lerp(s>0?-34:-15,-4,fly);
      E('hip'+i,hip,g?26:6);E('knee'+i,kn,g?26:6);E('ank'+i,g?-(hip+kn)*lerp(1,.45,sw*amp)+amp*-14*Math.max(0,-S(p)*C(p)*-1):lerp(-24,-58,fly),g?26:6);
      const ar=g?-A*.85*S(p)+br:lerp(-10+b2*2,-9+e.e*10,fly),el=g?lerp(14,84,run*amp)+8*q:lerp(24,5,fly);
      E('arm'+i,lerp(ar,lerp(90,173,clamp(L,0,1)),a),16);E('elb'+i,lerp(el,3,a),16);E('out'+i,lerp(g?8+3*run+8*q:lerp(24+br,11,fly),lerp(3,9,L),a),12);E('wri'+i,lerp(0,g?0:-6,1-a),10);
      E('fin'+i,fly*(e.e*20+s*e.a*26),16)}
    E('splay',g?3+4*q:lerp(9,2,fly),6);E('bob',g?-(.012+.030*run)*amp*(1+C(o.ph*2))*.5-.33*q-.004*(1-amp)*(1+S(this.t*1.7)):0,g?22:6);E('waist',-22*q-run*amp*5+lerp(0,-5,fly),14);
    E('head',clamp(L,0,1)*lerp(56,64,fly)+22*q*.6,8);E('look',clamp(-ctl.yaw*24-(g?0:ctl.roll*10),-40,40),7);E('fin',g?0:lerp(.62,1,fly),5);E('crown',lerp(0,-4,fly),4);E('pod',g?a*(-f.pitch*.0):90*clamp(L,0,1),8);E('tail',g?4*amp*S(o.ph)-6*run:lerp(-10,2+e.e*14,fly),7);
    const pw=clamp(f.throttle*f.rpm*.6+f.ab*.4,0,1),up=clamp(f.vel.y*.03+.5,.25,1),hop=f.hop&&f.airT<.35?1:0;E('boot',g?0:lerp(f.hop?hop:up*.85,.35+.65*pw,fly),9);E('pack',g?0:lerp(f.hop?0:.45+.4*clamp(vf/60,0,1),.45+.55*pw,fly),9);E('calf',g?0:fly*(.25+.75*f.ab),9)}
  land(v){const o=this.su;if(o){o.sv+=clamp(v*1.15,1.2,11);o.sq=Math.max(o.sq,.04)}}
  // where the eyes are, and where the wrists are when they shoot
  lay(v){const o=this.su,q=-90*D*(o?.lean||0),c=Math.cos(q),s=Math.sin(q);const y=v.y*c-v.z*s;v.z=v.y*s+v.z*c;v.y=y+(o?.bob||0);return v}
  eye(v){const h=(this.su?.head||0)*D;v.set(0,.17,-.125);const y=v.y*Math.cos(h)-v.z*Math.sin(h);v.z=v.y*Math.sin(h)+v.z*Math.cos(h)+.018;v.y=y+.625;return this.lay(v)}
  wrist(i,v){const o=this.su,A=(o?.armR??90)*D;v.set(i?.25:-.25,.52-Math.cos(A)*.80,.012-Math.sin(A)*.80);return this.lay(v)}
  pose(){return this.su?{su:this.su}:{pod:this.pod,ringA:this.ring,tipA:this.ta,tipB:this.tb,tipP:this.tp}}
}
// ---------- inside the helmet: nothing but a dark edge, a line of light and two small screens ----------
export function buildHelmet({C:me,mesh}){const root=me.root,hel=new T.Group();root.add(hel);me.hel=hel;me.own2=[];me.glass=null;me.combiner=null;me.stick=new T.Group();me.sk=0;me.thr=new T.Group();me.thr0=[0,0];
  const hole=(w,h,n,k=1)=>[...Array(97)].map((_,i)=>{const q=i/96*6.28319,p=2/n,pw=v=>Math.sign(v)*Math.pow(Math.abs(v),p);return[w*pw(Math.cos(q))*k,h*pw(Math.sin(q))*k+(Math.sin(q)>0?0:-.004*Math.cos(q)*Math.cos(q))]});
  const dark=new T.MeshStandardMaterial({color:'#0b0d11',roughness:.6,metalness:.3,side:T.DoubleSide}),P=[],I=[];const R=[[.232,.128,3.0,-.170],[.236,.132,3.0,-.160],[.262,.156,2.8,-.120],[.300,.200,2.4,-.040],[.330,.240,2.2,.080]];R.forEach(([w,h,n,z])=>hole(w,h,n).forEach(p=>P.push(p[0],p[1],z)));for(let r=0;r<R.length-1;r++)for(let i=0;i<96;i++){const a=r*97+i,b=a+97;I.push(a,b,a+1,a+1,b,b+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();mesh(hel,g,dark);me.own2.push(dark);
  const ln=(w,h,n,z,o)=>{const m=new T.LineBasicMaterial({color:'#7fdcff',transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}),l=new T.LineLoop(new T.BufferGeometry().setFromPoints(hole(w,h,n).slice(0,96).map(p=>V(p[0],p[1],z))),m);hel.add(l);me.own2.push(m);return m};me.hl=[ln(.2315,.1275,3.0,-.1702,.8),ln(.2295,.1255,3.0,-.1704,.35),ln(.214,.113,3.4,-.1706,.10)];}
export function tickHelmet(me,s,glow,cam){if(cam){me.hel.quaternion.copy(cam.quaternion);me.hel.position.copy(cam.position)}for(const m of me.hl)m.color.copy(glow)}
