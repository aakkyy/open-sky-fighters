// Water contact. The underside of each aircraft was measured once: keel stations [z, y, width, slope] and wing panels [x, z, y, chord].
// Water pushes back with the square of speed, so a jet planes on it like a boat, skips, digs in, then settles and floats until it fills up.
import * as T from 'three';
export const HULL={
 srp:{L:3.71,s:[[-11.83,-0.26,1.8,0.04],[-8.13,-0.44,6.4,0.05],[-4.42,-0.57,3.6,0.02],[-0.71,-0.62,4.8,0],[2.99,-0.61,6.4,-0.02],[6.7,-0.45,6.4,-0.09]],w:[[5.09,1.96,-0.01,4.36],[8.2,2.1,0,2.6]]},
 f35:{L:2.43,s:[[-7.77,0.07,0.8,0.21],[-5.33,-0.4,1.2,0.09],[-2.9,-0.64,2.6,0.13],[-0.47,-0.8,2.6,-0.01],[1.96,-0.74,2.6,-0.03],[4.4,-0.55,2.6,-0.18]],w:[[3.04,3.72,0.44,6.58],[5.08,2.57,0.45,2]]},
 f22:{L:2.65,s:[[-8.48,-1.37,0.8,0.14],[-5.82,-1.63,0.8,0.08],[-3.17,-1.77,2.6,0.02],[-0.51,-1.77,2.6,-0.01],[2.14,-1.67,2.6,-0.08],[4.8,-1.38,3.6,-0.2]],w:[[3.52,3.74,-0.85,8.42],[5.89,2.81,-0.93,2.18]]},
 f18:{L:2.42,s:[[-7.73,-0.43,0.8,0.02],[-5.31,-0.41,0.8,0],[-2.89,-0.5,0.8,0.05],[-0.47,-0.6,1.8,0.07],[1.96,-0.72,1.8,-0.01],[4.38,-0.62,1.8,-0.09]],w:[[3.31,3.56,0.11,7.4],[5.54,1.71,0.07,1.99]]},
 f16:{L:2.19,s:[[-6.4,-0.3,0.8,0.05],[-4.21,-0.31,1.2,0.16],[-2.03,-0.86,1.2,0.08],[0.16,-0.84,1.2,-0.02],[2.34,-0.76,1.2,-0.06],[4.53,-0.08,3.6,-0.3]],w:[[2.8,2.27,-0.19,6.2],[4.69,1.43,-0.06,2.62]]},
 f15:{L:2.77,s:[[-8.83,-0.31,0.8,0.06],[-6.06,-0.31,1.2,0.01],[-3.3,-0.41,1.2,0.07],[-0.53,-0.59,2.6,0.03],[2.23,-0.62,2.6,-0.3],[5,-0.2,0.8,0.3]],w:[[3.46,4.39,0.38,8.45],[5.79,3.41,0.42,1.95]]},
 f14:{L:2.95,s:[[-8.63,-1.76,0.8,0.06],[-5.69,-1.44,1.2,-0.0],[-2.74,-1.37,1.8,-0.01],[0.21,-1.6,6.4,0.12],[3.16,-1.76,3.6,-0.03],[6.11,-1.47,6.4,-0.14]],w:[[5.27,1.45,-0.66,2.57],[8.81,2.25,-0.71,1.61]]},
 a10:{L:2.66,s:[[-6.12,-0.48,1.2,0.01],[-3.46,-0.4,1.2,-0.02],[-0.8,-0.36,1.2,0.04],[1.86,-0.23,6.4,-0.13],[4.52,-0.12,0.8,-0.01],[7.18,0.17,4.8,-0.17]],w:[[4.92,0.95,0.03,2.71],[8.24,0.95,0.45,2.17]]},
 f117:{L:2.97,s:[[-8.11,0.14,1.8,0.05],[-5.14,0.02,3.6,0.01],[-2.17,0.06,4.8,-0.01],[0.8,0.09,4.8,-0.01],[3.77,0.12,4.8,-0.02],[6.74,0.25,0.8,-0.3]],w:[[3.66,1.4,0.2,5.94],[6.12,5.41,0.26,2.79]]},
 b2:{L:3.24,s:[[-8.1,-1.25,2.6,0.3],[-4.86,-1.48,6.4,-0.0],[-1.62,-1.42,8.4,-0.03],[1.62,-1.28,11,-0.07],[4.86,-0.85,14,-0.17],[8.1,-0.39,4.8,-0.1]],w:[[14.35,2.3,-0.27,6.36],[24,7.6,-0.22,2.83]]},
 b1:{L:6.8,s:[[-19.91,-1.36,1.8,0.04],[-13.11,-1.34,2.6,-0.0],[-6.31,-1.36,4.8,0],[0.49,-1.36,8.4,-0.0],[7.29,-1.35,8.4,-0.01],[14.08,-1.23,1.2,-0.05]],w:[[6.26,10.76,-0.62,17.81],[10.46,14.84,-1.09,3.71]]},
 b52:{L:7.58,s:[[-15.69,-1.7,1.8,0.12],[-8.12,-1.76,2.6,0],[-0.54,-1.76,2.6,0],[7.03,-1.76,2.6,-0.01],[14.61,-1.32,1.8,-0.11],[22.18,-0.3,1.2,-0.12]],w:[[15.47,4.96,0.28,7.44],[25.88,11.57,-0.39,4.13]]},
 sr71:{L:4.98,s:[[-16.73,-0.02,1.8,0.1],[-11.74,-0.12,2.6,0],[-6.76,-0.12,2.6,0],[-1.78,-0.1,3.6,-0.0],[3.2,-0.13,2.6,0],[8.18,0,4.8,-0.09]],w:[[4.39,2.72,-0.13,12.5],[7.34,7.88,0.52,2.17]]},
 su37:{L:3.52,s:[[-10.91,-0.24,0.8,0.05],[-7.39,-0.18,1.2,-0.04],[-3.87,-0.08,3.6,0.12],[-0.35,-0.96,2.6,0.09],[3.17,-0.82,3.6,-0.02],[6.69,-0.69,2.6,-0.22]],w:[[3.96,3.76,0.06,7.89],[6.63,3.58,0.21,2.51]]},
 su30:{L:3.37,s:[[-9.87,-0.35,1.2,-0.02],[-6.5,-0.15,1.8,-0.04],[-3.13,-0.13,3.6,0.24],[0.24,-0.89,2.6,-0.03],[3.61,-0.78,3.6,-0.04],[6.98,-0.3,0.8,-0.14]],w:[[4.19,3.68,0.08,7.73],[7.02,3.13,0.32,2.21]]},
 su57:{L:3.34,s:[[-11.21,-0.83,0.8,0.07],[-7.87,-0.98,1.8,-0.04],[-4.53,-0.84,1.8,-0.04],[-1.19,-1.04,4.8,0.03],[2.15,-0.61,4.8,-0.13],[5.49,-0.35,1.2,-0.07]],w:[[3.96,3.46,-0.09,8.02],[6.62,3.46,-0.06,2.19]]},
 mig29:{L:2.44,s:[[-7.8,-0.26,0.8,0.07],[-5.36,-0.22,1.2,-0.02],[-2.91,-0.43,1.8,0.24],[-0.47,-0.86,1.8,0.01],[1.97,-0.82,2.6,-0.03],[4.42,-0.72,2.6,-0.12]],w:[[3.15,3.3,0.1,6.9],[5.27,2.73,0.08,1.72]]},
 typhoon:{L:2.51,s:[[-6.28,-0.03,0.8,0.05],[-3.77,-0.42,1.2,0.29],[-1.26,-0.78,3.6,-0.01],[1.26,-0.86,3.6,0.01],[3.77,-0.67,3.6,-0.05],[6.28,-0.46,1.8,-0.3]],w:[[3.01,2.33,-0.57,4.38],[5.04,3.7,-0.44,1.64]]},
 rafale:{L:2.48,s:[[-7.69,-0.45,0.8,0.14],[-5.21,-0.78,0.8,0.12],[-2.73,-0.82,1.8,-0.03],[-0.25,-0.81,1.8,-0.06],[2.23,-0.59,3.6,-0.02],[4.71,-0.52,1.2,-0.06]],w:[[2.75,1.89,-0.05,4.04],[4.6,2.78,-0.02,1.77]]},
 tejas:{L:2.15,s:[[-6.67,-0.37,0.8,0.15],[-4.52,-0.53,0.8,0.05],[-2.37,-0.6,1.8,0.02],[-0.22,-0.62,1.8,0.12],[1.94,-0.61,1.2,-0.13],[4.09,-0.54,0.8,-0.03]],w:[[2.25,1.64,0.2,4.38],[3.77,3.18,0.21,1.75]]},
 j20:{L:3.32,s:[[-10.3,-0.48,1.2,0.12],[-6.98,-0.7,1.8,0.05],[-3.65,-0.83,3.6,0.02],[-0.33,-0.79,3.6,-0.02],[2.99,-0.66,2.6,-0.06],[6.31,-0.5,1.8,-0.02]],w:[[3.58,0.85,0.05,7.44],[5.98,3.38,-0.05,2.37]]},
 mig31:{L:3.59,s:[[-10.5,1.04,0.6,0.19],[-6.92,0.66,1.2,0.05],[-3.33,0.5,2.6,0.03],[0.26,0.44,2.6,0.01],[3.84,0.4,2.6,0],[7.43,0.55,2.6,-0.12]],w:[[3.67,5.28,1.84,8.61],[6.14,4.31,1.76,2.74]]},
 x15:{L:2.48,s:[[-8.32,-0.58,0.6,0.15],[-5.84,-0.76,1.2,0.03],[-3.37,-0.78,1.8,0],[-0.89,-0.78,1.8,0],[1.59,-0.98,1.2,0.17],[4.07,-1.19,0.6,-0.33]],w:[[1.85,1.49,-0.13,5.95],[3.09,0.14,-0.05,1.08]]},
 x43:{L:2.14,s:[[-0.91,-0.15,0.6,0.09],[1.24,-0.22,1.2,0.13],[3.38,-0.66,1.2,0.1],[5.53,-0.7,1.2,0],[7.67,-0.7,1.2,-0.0],[9.81,-0.7,1.2,-0.0]],w:[[1.84,7.56,0.5,2.77],[3.08,8.19,0.52,1.51]]},
 conc:{L:9.43,s:[[-27.63,-0.71,1.8,0.05],[-18.19,-0.97,1.8,0.01],[-8.76,-1.03,2.6,0],[0.67,-1.04,8.4,-0.0],[10.11,-0.88,8.4,-0.05],[19.54,0.2,1.2,-0.2]],w:[[6.78,5.66,-0.49,12.35],[11.33,9.27,-0.91,5.15]]},
 b738:{L:6.02,s:[[-15.05,-1.28,1.8,0.13],[-9.03,-1.39,1.8,0],[-3.01,-1.5,11,0.03],[3.01,-1.46,2.6,-0.04],[9.03,-1.18,1.8,-0.09],[15.05,0,1.2,-0.28]],w:[[9.82,1.97,0.26,3.29],[16.43,4.93,0.98,1.31]]},
 a20n:{L:5.73,s:[[-11.88,-0.43,2.6,0.04],[-6.14,-0.47,2.6,0.03],[-0.41,-0.81,3.6,0.02],[5.32,-0.47,2.6,-0.07],[11.06,-0.05,2.6,-0.16],[16.79,1.22,1.8,-0.27]],w:[[9.68,1.25,1.24,3.13],[16.2,4.38,1.88,1.88]]},
 b788:{L:8.66,s:[[-21.64,-1.44,2.6,0.12],[-12.99,-1.58,2.6,0.01],[-4.33,-1.73,4.8,0.01],[4.33,-1.73,4.8,-0.02],[12.99,-1.5,2.6,-0.06],[21.64,-0.2,1.8,-0.22]],w:[[16.37,3.78,1.82,4.72],[27.39,9.92,3.33,1.89]]},
 a359:{L:10.97,s:[[-25.22,-0.8,2.6,0.07],[-14.26,-0.81,2.6,0.04],[-3.29,-1.56,4.8,0.03],[7.68,-1.15,4.8,-0.06],[18.64,-0.29,2.6,-0.15],[29.61,2.17,1.8,-0.86]],w:[[17.81,4.47,2.21,5.59],[29.78,11.73,3.73,2.23]]},
 b77w:{L:11.36,s:[[-28.4,-2.88,2.6,0.14],[-17.04,-3.1,2.6,-0.0],[-5.68,-3.38,4.8,0.03],[5.68,-3.37,4.8,-0.03],[17.04,-3.1,2.6,-0.04],[28.4,-1.55,2.6,-0.21]],w:[[17.82,4.96,0,6.2],[29.81,11.78,1.45,2.48]]},
 b748:{L:12.53,s:[[-28.81,-2.31,3.6,0.2],[-16.28,-2.92,3.6,0.01],[-3.76,-2.93,4.8,-0.0],[8.77,-2.74,3.6,-0.03],[21.3,-1.55,3.6,-0.19],[33.82,1.13,1.8,-0.81]],w:[[18.81,7.02,0.36,7.66],[31.47,15.95,1.6,2.55]]},
 a388:{L:11.15,s:[[-23.1,-6.35,3.6,0.03],[-11.95,-6.77,6.4,0.05],[-0.8,-7,6.4,-0.01],[10.36,-6.55,4.8,-0.08],[21.51,-5.04,3.6,-0.18],[32.66,-2.51,1.8,-0.97]],w:[[21.94,6.69,-3.18,12.17],[36.71,14,-1.6,4.87]]}};
const G=9.80665,RHO=1000,clamp=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const r=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3(),F=new T.Vector3(),om=new T.Vector3(),iq=new T.Quaternion();
// small swell, so a floating jet is never quite still
export const swell=(x,z,t)=>.09*Math.sin(x*.11+t*.9)+.07*Math.sin(z*.13-t*.74)+.04*Math.sin((x+z)*.29+t*1.6);
// f: the flight, env: {h, sea}. Adds to the force ft and the turning force tq, both in world axes. Returns true while anything is in the water
export function water(f,dt,env,ft,tq){
  const H=f.hull;if(!H)return false;const s=f.s,m=f.mass,m0=s.m+f.fuelMax*.3,W=m0*G,big=s.bomber||s.liner?1:0,aL=big?7:11,V0=f.vel.length();f.wt=(f.wt||0)+dt;
  let sub=0,Nz=0,Nx=0,wing=0;const pts=f.spray;pts.length=0;om.set(f.q,-f.r,-f.p).applyQuaternion(f.quat);
  const lvl=(x,z)=>env.h(x,z)+swell(x,z,f.wt)*(V0<25?1:.25);
  const add=(F)=>{ft.add(F);tq.add(new T.Vector3().crossVectors(r,F))};
  const cg=H.cg??(H.cg=(()=>{let a=0,b=0;for(const q of H.s){a+=q[2];b+=q[2]*q[0]}return b/a})());
  // --- keel
  const K=H.s.length,dr=big?1.5:.95;
  for(let i=0;i<K;i++){const[z,y,w,sl]=H.s[i];r.set(0,y,z).applyQuaternion(f.quat);const X=f.pos.x+r.x,Z=f.pos.z+r.z;if(!env.sea(X,Z))continue;const dep=lvl(X,Z)-f.pos.y-r.y;if(dep<=0)continue;
    v.crossVectors(om,r).add(f.vel);const sp=v.length()+.01,ww=Math.min(w,2*Math.sqrt(w*dep)),A=ww*H.L,c=Math.cos(sl),q=Math.sin(sl);n.copy(f.up).multiplyScalar(c).addScaledVector(f.fwd,-q);
    const into=-v.dot(n);let N=RHO*(into>0?(v.y>.3?.30:.55):.05)*A*into*sp;N=clamp(N,-W*.25,W*9);F.copy(n).multiplyScalar(N);
    // skin friction, the bow wave, and a nose that has dug under
    const dug=into<0&&z<0?.55:.11,hgt=Math.min(dep,w*.8),D=Math.min(.5*RHO*sp*sp*(.0045*A+dug*ww*hgt),m*sp/dt*.12);F.addScaledVector(v,-D/sp);
    // floating: the weight of the water pushed aside, less what has run into the hull. Lift shares are balanced around the centre of gravity
    const share=w/H.s.reduce((a,b)=>a+b[2],0)*(1-clamp((z-cg)*cg/(H.zz??(H.zz=H.s.reduce((a,b)=>a+b[2]*(b[0]-cg)**2,0)/H.s.reduce((a,b)=>a+b[2],0))),-.8,.8)),k=Math.min(dep/dr,2.1)*(1-.93*f.flood);
    F.y+=W*share*Math.max(0,k)-v.y*m0*share*(1.9+5*f.flood)*Math.min(1,dep*2);
    if(z<cg&&f.pitch<-3&&sp>6)F.y+=W*.22*Math.min(1,(-3-f.pitch)/9)*Math.min(1,dep/.8)*Math.min(1.6,sp/22)*(1-f.flood);
    const lat=v.dot(f.right);F.addScaledVector(f.right,-clamp(.5*RHO*.7*H.L*dep*Math.abs(lat)*lat+m0*share*.5*lat,-W*1.6,W*1.6));
    add(F);sub+=share*Math.min(1,dep/dr);Nz+=Math.max(0,N);Nx+=D+Math.max(0,N)*Math.max(0,-n.dot(f.vel)/(V0+.01));if(sp>4)pts.push({x:X,y:f.pos.y+r.y+dep,z:Z,w:ww,k:Math.min(1.6,(Math.abs(N)+D)/W),v:sp})}
  // --- wings
  for(const[x,z,y,ch]of H.w)for(const sd of[-1,1]){r.set(x*sd,y,z).applyQuaternion(f.quat);const X=f.pos.x+r.x,Z=f.pos.z+r.z;if(!env.sea(X,Z))continue;const dep=lvl(X,Z)-f.pos.y-r.y;if(dep<=0)continue;
    v.crossVectors(om,r).add(f.vel);const sp=v.length()+.01,span=x*.38,wet=sm(0,.35,dep),A=Math.min(ch,5)*span*wet;n.copy(f.up).multiplyScalar(.999).addScaledVector(f.fwd,-.035);const into=-v.dot(n);
    let N=clamp(RHO*(into>0?.42:.30)*A*into*sp,-W*3,W*4);F.copy(n).multiplyScalar(N);const D=Math.min(.5*RHO*sp*sp*(.004*A+.10*span*Math.min(dep,.35)),m*sp/dt*.06);F.addScaledVector(v,-D/sp);F.y+=W*.16*Math.min(1.3,dep/.45)*(1-f.flood*.9)-v.y*m0*.14*Math.min(1,dep*2);
    add(F);wing=Math.max(wing,Math.abs(N)+D*1.6);sub+=.05*wet;if(sp>4)pts.push({x:X,y:f.pos.y+r.y+dep,z:Z,w:1.2,k:Math.min(1.2,(Math.abs(N)+D)/W*1.5),v:sp})}
  // --- wheels and legs: a wheel skims at speed, a leg that goes deep is torn off
  const g=f.gear;for(let i=0;i<3;i++){if(f.hy.leg[i]<.35||f.dmg.leg[i])continue;const nose=i===2;r.set(nose?0:i?g.w:-g.w,-g.h*f.hy.leg[i],nose?g.n:g.m).applyQuaternion(f.quat);const X=f.pos.x+r.x,Z=f.pos.z+r.z;if(!env.sea(X,Z))continue;const dep=Math.min(lvl(X,Z)-f.pos.y-r.y,g.h);if(dep<=0)continue;
    v.crossVectors(om,r).add(f.vel);const sp=v.length()+.01,wd=Math.min(dep,.7),k=big?3.4:nose?.6:1,q=.5*RHO*sp*sp,D=q*k*(.26*.30*wd+.8*.14*Math.max(0,dep-.7)),up=q*k*.34*.30*wd*sm(18,45,sp);
    if(D>W*(nose?.26:.6)){f.dmg.leg[i]=1;f.ev={k:'leg',i};continue}F.copy(v).multiplyScalar(-Math.min(D,m*sp/dt*.1)/sp);F.y+=up-v.y*m0*.05;ft.add(F);r.y*=.5;tq.add(new T.Vector3().crossVectors(r,F));r.y*=2;Nx+=D;sub+=.02;if(sp>4)pts.push({x:X,y:f.pos.y+r.y+dep,z:Z,w:.6*k,k:Math.min(1,D/W*2.2),v:sp})}
  if(sub<=0){f.swim=0;f.dryT=(f.dryT||0)+dt;if(f.dryT>.5)f.hitA=0;return false}
  // turning in water is heavy
  {iq.copy(f.quat).invert();const k=Math.min(1,sub*1.6);v.copy(om).applyQuaternion(iq);v.set(v.x*f.I[1]*2.1,v.y*f.I[2]*1.2,v.z*f.I[0]*2.4).multiplyScalar(-k).applyQuaternion(f.quat);tq.add(v)}
  // how hard was that
  const an=Nz/m/G,ax=Nx/m/G;f.hitA=Math.max((f.hitA||0)*Math.exp(-dt*.7),Math.max(an,ax));f.hA=(f.hA||0)+(an-(f.hA||0))*Math.min(1,dt*32);f.hX=(f.hX||0)+(ax-(f.hX||0))*Math.min(1,dt*32);f.hW=(f.hW||0)+(wing/W-(f.hW||0))*Math.min(1,dt*32);
  if((f.dryT||0)>.45||!f.swim&&f.dryT==null){f.slap={vs:f.vel.y,v:V0,bank:f.bank,pitch:f.pitch,ias:f.ias,x:f.pos.x,z:f.pos.z,first:!f.swimT||f.dryT>4}}f.dryT=0;
  if(f.hA>aL)f.crash=`You hit the water too hard, ${Math.round(f.hA)} G on the belly.`;else if(f.hX>(big?7:10))f.crash='The nose dug into the water and the jet broke up.';else if(f.hW>(big?2.2:3.4)&&V0>32)f.crash='A wingtip caught the water and threw the jet round.';else if(f.up.y<-.15&&V0>28)f.crash='You hit the water upside down.';
  f.swim=sub;f.swimT=(f.swimT||0)+dt;f.flood=clamp(f.flood+dt*(V0<12?.0046:.0016)*(1+Math.min(.8,f.hitA*.1))*(1+f.dmg.leg.reduce((a,b)=>a+b,0)*.2),0,1);
  if(sub>.12&&f.swimT>.9&&(V0<55||f.swimT>2.2))f.drown=1;
  return true}
