// Hydraulics. Two separate systems, as on the real aircraft: one for the flight controls, one for everything heavy
// (gear, flaps, air brakes, wing sweep). Pumps on the engines fill them, gas accumulators smooth them, and every
// actuator moves at the speed the pressure left over allows: speed goes with the square root of (pressure - load).
const clamp=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;
// p working pressure in psi. gu, gd seconds to raise and lower the gear with full pressure. fl seconds for full flap travel. sr surface travel per second.
// a: which way air pushes each leg [main, nose]: 1 = folds forward, so the airflow helps it down and fights it on the way up. dr = how the tail hangs with no pressure.
// F-35 moves its control surfaces with self contained electric pumps, so they do not sag when the engines stop.
export const HYD={
 f35:{p:4000,gu:6.5,gd:6,fl:3.6,sr:3.4,a:[.5,1],dr:0},f22:{p:4000,gu:6,gd:5.6,fl:3.2,sr:3.6,a:[0,1],dr:-.45},f16:{p:3000,gu:6,gd:5.6,fl:3.2,sr:3.6,a:[1,-1],dr:-.35},
 f18:{p:3000,gu:6.6,gd:6.2,fl:4,sr:3.2,a:[-1,1],dr:-.55},f15:{p:3000,gu:6,gd:5.6,fl:4,sr:3.2,a:[1,1],dr:-.4},f14:{p:3000,gu:9,gd:8,fl:5.5,sr:2.6,a:[1,1],dr:-.55},
 a10:{p:3000,gu:8,gd:7,fl:5,sr:2.4,a:[1,1],dr:-.35},f117:{p:3000,gu:7.5,gd:7,fl:4,sr:2.6,a:[1,1],dr:-.5},b2:{p:4000,gu:11,gd:10,fl:5,sr:1.9,a:[0,-1],dr:-.35},
 b1:{p:4000,gu:12,gd:10.5,fl:11,sr:1.7,a:[-.2,1],dr:-.4},b52:{p:3000,gu:10,gd:11,fl:20,sr:1.4,a:[0,0],dr:-.25},sr71:{p:3350,gu:13,gd:11,fl:4,sr:2,a:[0,1],dr:-.4},
 su37:{p:4000,gu:6,gd:5.6,fl:3.6,sr:3.2,a:[1,1],dr:-.55},su30:{p:4000,gu:6,gd:5.6,fl:3.6,sr:3,a:[1,1],dr:-.55},su57:{p:4000,gu:6,gd:5.6,fl:3.4,sr:3.4,a:[1,1],dr:-.45},
 mig29:{p:3000,gu:5.4,gd:5.2,fl:3.4,sr:3.2,a:[1,-1],dr:-.5},typhoon:{p:4000,gu:6,gd:5.6,fl:3,sr:3.6,a:[0,-1],dr:-.45},rafale:{p:5000,gu:6,gd:5.4,fl:3,sr:3.6,a:[1,1],dr:-.45},
 tejas:{p:4000,gu:6,gd:5.6,fl:3,sr:3.4,a:[0,1],dr:-.5},j20:{p:4000,gu:7,gd:6.4,fl:3.6,sr:3.2,a:[1,1],dr:-.45},
 umb:{p:8000,gu:5,gd:4.6,fl:3,sr:3,a:[0,-1],dr:-.2},apg:{p:8000,gu:4.6,gd:4.2,fl:2.6,sr:4,a:[0,1],dr:-.3},psc:{p:8000,gu:5.4,gd:5,fl:3,sr:3,a:[0,1],dr:-.2},
 cos:{p:8000,gu:.7,gd:.6,fl:1,sr:9,a:[0,0],dr:0},coh:{p:8000,gu:.8,gd:.7,fl:1,sr:7,a:[0,0],dr:0},cog:{p:8000,gu:.7,gd:.6,fl:1,sr:9,a:[0,0],dr:0},
 eqx:{p:8000,gu:3.0,gd:2.8,fl:2,sr:7,a:[0,1],dr:-.1},
 srp:{p:8000,gu:4.4,gd:4.0,fl:2.6,sr:4.6,a:[1,1],dr:-.35},
 mig31:{p:3000,gu:7.5,gd:7,fl:4.5,sr:2.6,a:[1,1],dr:-.5},conc:{p:4000,gu:12,gd:10,fl:4,sr:2.2,a:[.2,1],dr:-.4},x15:{p:3000,gu:3,gd:2.2,fl:5,sr:3.2,a:[-.4,1],dr:-.4},x43:{p:3000,gu:3,gd:3,fl:3,sr:4,a:[0,0],dr:0},
 a388:{p:5000,gu:15,gd:15,fl:28,sr:1.5,a:[-.1,1],dr:-.25},b748:{p:3000,gu:14,gd:14,fl:26,sr:1.5,a:[-.1,1],dr:-.25},b77w:{p:3000,gu:14,gd:15,fl:24,sr:1.6,a:[0,1],dr:-.25},b788:{p:5000,gu:13,gd:14,fl:22,sr:1.7,a:[0,1],dr:-.25},
 a359:{p:5000,gu:13,gd:14,fl:22,sr:1.7,a:[0,1],dr:-.25},a20n:{p:3000,gu:10,gd:11,fl:18,sr:2,a:[0,1],dr:-.3},b738:{p:3000,gu:10,gd:11,fl:20,sr:2,a:[0,1],dr:-.3}};
export class Hydraulics{
  constructor(s){this.s=s;this.d=HYD[s.id]||HYD.f16;this.reset()}
  // hot: engines were already running, so both systems are charged
  reset(hot=true,gear=1){const p=hot?1:0;Object.assign(this,{stuck:[0,0,0],P:[p,p],leg:[gear,gear,gear],lv:[0,0,0],wait:[0,0,0],cmd:gear,act:{e:hot?0:this.d.dr,a:0,r:0},sag:hot?0:1,ev:[],flow:0,fv:0,bv:0,leak:0,em:0,fresh:hot?1:0})}
  set(gear){this.leg=[0,1,2].map(i=>this.stuck[i]?0:gear);this.lv=[0,0,0];this.cmd=gear}
  get gear(){const l=this.leg;return(l[0]+l[1]+l[2])/3}
  get psi(){return[this.P[0]*this.d.p,this.P[1]*this.d.p]}
  get moving(){return this.lv.some(v=>Math.abs(v)>.004)}
  // f flight state, c controls
  step(dt,f,c){
    const d=this.d,P=this.P,V=f.tas,q=f.qb,rpm=f.rpm,n=f.s.n;
    // --- control surfaces: how fast they may follow the computer, and what they do with no pressure at all
    const A=this.act,T=f.surf,pf=P[0],eha=f.s.id==='f35',pw=eha?1:Math.sqrt(clamp(pf,0,1)),dead=eha?0:1-sm(.03,.16,pf),float=sm(18,60,V);let qs=0;
    for(const k of['e','a','r']){const to=dead>.5?(k==='e'?lerp(d.dr,0,float):0):T[k],rate=dead>.5?.10+.9*float:d.sr*(k==='r'?.8:1)*pw*(1-.28*clamp(q/60000,0,1)*Math.abs(A[k])),dx=clamp(to-A[k],-rate*dt,rate*dt);A[k]+=dx;if(dead<.5)qs+=Math.abs(dx)/dt/d.sr}
    this.sag+=((dead>.5?1-float:0)-this.sag)*Math.min(1,dt*(dead>.5?.35:5));this.auth=eha?1:sm(.03,.30,pf);
    // --- gear: every leg has its own jack, its own load and its own locks
    const want=c.gear?1:0,pu=P[1],ps=Math.sqrt(clamp(pu,0,1));let qg=0;
    if(want!==this.cmd){this.cmd=want;this.wait=want?[.30+.10*(n&1),.42,.12]:[.34,.46,.16]}
    const air=clamp(q/15000,0,2.2),nz=clamp(f.nG??1,-1,4);
    for(let i=0;i<3;i++){const x=this.leg[i];if(this.stuck[i]&&want)continue;if(this.wait[i]>0){this.wait[i]-=dt;continue}if(x===want&&!this.lv[i])continue;const dir=want?1:-1,ar=(i===2?d.a[1]:d.a[0])*air*.42,down=.22*nz+ar;
      // pushes: jack one way, weight and airflow the other. With no pressure the leg can still fall and blow into its lock
      const net=want?Math.max(pu*.95,.12)+down*.55:pu*1.12-Math.max(down,-.3)*.62,v0=1/((want?d.gd:d.gu)*.86),end=want?1-x:x,start=want?x:1-x,snub=(.22+.78*sm(0,.13,end))*(.35+.65*sm(0,.07,start+.012));
      const vt=net>.02?dir*v0*Math.min(1.35,Math.sqrt(net))*snub:0;this.lv[i]+=clamp(vt-this.lv[i],-dt*1.6*v0*4,dt*1.6*v0*4);let y=x+this.lv[i]*dt;
      if(want&&y>=1||!want&&y<=0){y=want;this.ev.push({k:'lock',i,v:Math.abs(this.lv[i])/v0,up:!want});this.lv[i]=0}this.leg[i]=clamp(y,0,1);if(pu>.05)qg+=.24*Math.abs(this.lv[i])/v0}
    // --- flaps, air brake, wing sweep: the airflow pushes them back when it is too fast for them
    const mv=(pos,to,v,rate,lim,ac)=>{to=Math.min(to,lim);const dx=to-pos,r=rate*(dx<0&&pos>lim?1.6:ps*Math.sqrt(clamp(1.25-.5*pos*q/12000*Math.sign(dx),.2,1.3))),a=r/ac,vt=Math.sign(dx)*Math.min(r,Math.sqrt(2*a*Math.abs(dx)*.9));v+=clamp(vt-v,-a*dt*1.6,a*dt*1.6);if(Math.abs(dx)<=Math.abs(v)*dt+2e-5&&dx*v>=0)return[to,0];return[pos+v*dt,v]};
    [f.flapPos,this.fv]=mv(f.flapPos,f.s.swing&&f.sweep>.06?0:c.flap||0,this.fv,1/d.fl,clamp(12500/Math.max(q,1),.12,1),.5);
    [f.brkPos,this.bv]=mv(f.brkPos,c.brake?1:0,this.bv,.85,clamp(26000/Math.max(q,1),.28,1),.28);
    let qw=0;if(f.s.swing){const fo=f.s.arc;let to=c.sweep==null?fo?Math.min(sm(.62,2.6,f.mach),this.gear>.02?0:1):sm(.55,1.02,f.mach):c.sweep,o=f.sweep;if(f.flapPos>.04)to=Math.min(to,f.sweep);[f.sweep,this.wv]=mv(f.sweep,to,this.wv||0,fo?.24:.15,1,.8);qw=Math.abs(f.sweep-o)/dt/.15*(fo?.05:.4)}
    // --- pressure. Pumps push harder the further it falls; with the engines out a small emergency pump keeps the controls alive
    const pump=sm(.10,.52,rpm),em=this.em=rpm<.42&&c.batt!==false&&(V>28||c.engine)?1:0,Q=[1.0*pump+.34*em,.86*pump+.07*em],use=[.42*Math.min(qs,3),qg+.30*Math.abs(this.fv)*d.fl+.30*Math.abs(this.bv)/.85+qw];
    if(f.dmg.leg.some(x=>x))this.leak=Math.min(1,this.leak+dt*.15);else this.leak=0;
    for(let i=0;i<2;i++){const over=clamp((1.015-P[i])/.07,0,1);P[i]=clamp(P[i]+(Q[i]*over-use[i]-P[i]*(.018+(i?this.leak*1.2:0)))*dt*(i?1.5:2.2),0,1.03)}this.flow=use[1]}
}
