// Airline traffic. Around every real airport airliners fly the approach, land, roll out and take off, and others cross high above with contrails.
import * as T from 'three';
import {G,ORG} from './geo.js';
import {BEND,SITES} from './world.js';
import {fleetSet} from './scenery.js';
const D=Math.PI/180,clamp=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},R=(a,b)=>a+Math.random()*(b-a);
const NEAR=['738','a320','a321','757','77w','789'],FAR=['77w','789','757','738'],TAN=Math.tan(3*D),e=new T.Euler(0,0,0,'YXZ'),v=new T.Vector3();
export class Traffic{
  constructor(scene,rawHeight){this.h=rawHeight;this.live=[];this.free={};this.on=true;this.g=new T.Group();scene.add(this.g);this.t=0;this.pick=0;this.ap=null;this.gapA={};this.gapC=6;
    const n=96;this.lp=new Float32Array(n*3);this.lc=new Float32Array(n*4);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(this.lp,3).setUsage(T.DynamicDrawUsage));g.setAttribute('c4',new T.BufferAttribute(this.lc,4).setUsage(T.DynamicDrawUsage));
    this.pt=new T.Points(g,new T.ShaderMaterial({uniforms:{px:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute vec4 c4;varying vec3 c;uniform float px;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float l=length(m.xyz);${BEND}c=c4.rgb*min(1.,9000./max(l,1.));gl_PointSize=c4.a*px*clamp(900./l,1.6,9.);gl_Position=projectionMatrix*m;}`,fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.)*step(d,1.);gl_FragColor=vec4(c*a,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));this.pt.frustumCulled=false;this.pt.renderOrder=6;this.g.add(this.pt);
    // contrail: two crossed strips that fade towards the old end
    const P=[],C=[],I=[];let k=0;for(const a of[0,1])for(const s of[-1,1]){const N=16;for(let i=0;i<=N;i++){const z=Math.pow(i/N,1.6)*9000,w=1.4+Math.sqrt(z)*.23,x=s*(7+Math.min(3,z*.002)),f=sm(0,70,z)*Math.pow(1-i/N,1.4)*.55;for(const q of[-1,1]){P.push(x+(a?0:q*w),a?q*w:0,z);C.push(f,q)}if(i<N){const b=k+i*2;I.push(b,b+1,b+2,b+1,b+3,b+2)}}k+=(N+1)*2}
    const c=new T.BufferGeometry();c.setAttribute('position',new T.Float32BufferAttribute(P,3));c.setAttribute('f',new T.Float32BufferAttribute(C,2));c.setIndex(I);c.computeBoundingSphere();this.cg=c;this.cm=new T.ShaderMaterial({uniforms:{day:{value:1}},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`attribute vec2 f;varying vec2 a;void main(){a=f;vec4 m=modelViewMatrix*vec4(position,1.);${BEND}gl_Position=projectionMatrix*m;}`,fragmentShader:'varying vec2 a;uniform float day;void main(){float k=1.-a.y*a.y;gl_FragColor=vec4(vec3(.05+.95*day),a.x*k*k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})}
  // one aircraft from the pool, or a new one that shares its shape with the parked fleet
  body(id){const L=this.free[id]||(this.free[id]=[]);let o=L.pop();if(!o){const F=fleetSet();if(!F?.[id])return null;const g=new T.Group(),w=new T.Group();for(const[k,to]of[[id,g],[id+'g',w]])for(const[geo,m]of F[k]?.p||[]){const x=new T.Mesh(geo,m);x.castShadow=!m.transparent;x.receiveShadow=true;to.add(x)}g.add(w);const c=new T.Mesh(this.cg,this.cm);c.position.set(0,F[id].sz[1]*.28,F[id].sz[2]*.42);c.renderOrder=3;g.add(c);o={id,g,w,c,sz:F[id].sz}}this.g.add(o.g);o.g.visible=false;return o}
  drop(p){this.g.remove(p.o.g);this.free[p.o.id].push(p.o);p.dead=1}
  clear(){for(const p of this.live)this.drop(p);this.live=[];this.ap=null;this.pick=0;this.gapA={}}
  spawn(p,id){const o=this.body(id);if(!o)return null;Object.assign(p,{o,gear:p.k==='far'?0:1,pit:0,bank:0,age:0});o.w.position.y=0;o.w.visible=!!p.gear;o.c.visible=p.k==='far';this.live.push(p);return p}
  // the airport nearest the player, with its runways turned the way traffic is flowing
  field(X,Z){let b=null,bd=70000;for(const s of SITES){if(s.kind!=='civil')continue;const d=Math.hypot(s.X-X,s.Z-Z);if(d<bd){bd=d;b=s}}if(!b)return null;if(this.ap?.id===b.id)return this.ap;const a=G.ix.air.find(q=>q.id===b.ic);if(!a)return null;
    const rw=a.rw.filter(r=>r.L>1900).map(r=>{let A=r.a,B=r.b;if(Math.cos(Math.atan2(B[0]-A[0],-(B[1]-A[1]))-b.hdg*D)<0)[A,B]=[B,A];const l=Math.hypot(B[0]-A[0],B[1]-A[1]),x=(B[0]-A[0])/l,z=(B[1]-A[1])/l;return{X:a.x+A[0],Z:a.z+A[1],x,z,l,h:Math.atan2(x,-z)}}).filter((r,i,L)=>Math.abs(Math.sin(r.h-L[0].h))<.2).sort((p,q)=>q.l-p.l).slice(0,3);return rw.length?{id:b.id,elev:a.elev,rw}:null}
  busy(r,f){if(!f)return false;const x=f.X-r.X,z=f.Z-r.Z,s=x*r.x+z*r.z,c=Math.abs(z*r.x-x*r.z);return c<700&&s>-14000&&s<r.l+9000&&f.y<this.ap.elev+1100}
  arrive(i,d){const r=this.ap.rw[i];return this.spawn({k:'arr',r,i,s:-d,v:d>12000?88:74,st:0},NEAR[Math.random()*NEAR.length|0])}
  leave(i){const r=this.ap.rw[i];return this.spawn({k:'dep',r,i,s:60,v:0,y:this.ap.elev,vs:0,h:r.h,wait:R(9,16),turn:R(-1.1,1.1),st:0,X:r.X+r.x*60,Z:r.Z+r.z*60},NEAR[Math.random()*NEAR.length|0])}
  update(dt,cam,f,lit,px){if(!this.on||!fleetSet()){this.g.visible=false;return}this.g.visible=true;this.t+=dt;const X=cam.x+ORG.x,Z=cam.z+ORG.z,me=f?{X:f.pos.x+ORG.x,Z:f.pos.z+ORG.z,y:f.pos.y}:null;this.cm.uniforms.day.value=1-lit*.93;this.pt.material.uniforms.px.value=px;
    if((this.pick-=dt)<0){this.pick=1.5;const a=this.field(me?me.X:X,me?me.Z:Z);if(a!==this.ap){for(const p of this.live)if(p.k!=='far')this.drop(p);this.live=this.live.filter(p=>!p.dead);this.ap=a;this.gapA={};if(a)a.rw.forEach((r,i)=>{if(this.busy(r,me))return;if(a.rw.length<2||i!==a.rw.length-1){this.arrive(i,R(3500,6000));this.arrive(i,R(12500,15000));this.gapA[i]=R(40,80)}else{this.leave(i);this.gapA[i]=R(50,90)}})}
      if(a)a.rw.forEach((r,i)=>{this.gapA[i]=(this.gapA[i]??R(10,60))-1.5;if(this.gapA[i]>0||this.busy(r,me)||this.live.length>11)return;const dep=a.rw.length>1&&i===a.rw.length-1;if(dep){if(this.live.some(p=>p.k==='dep'&&p.r===r&&p.s<r.l))return;this.leave(i)}else this.arrive(i,20000);this.gapA[i]=dep?R(75,120):R(105,150)})}
    if((this.gapC-=dt)<0){this.gapC=R(45,100);if(me&&this.live.filter(p=>p.k==='far').length<3){const b=R(0,6.283),q=b+Math.PI+R(-.45,.45);this.spawn({k:'far',X:me.X+Math.sin(b)*R(16000,34000),Z:me.Z-Math.cos(b)*R(16000,34000),y:R(9800,11800),h:q,v:R(228,248)},FAR[Math.random()*FAR.length|0])}}
    let n=0;const lp=this.lp,lc=this.lc,add=(o,x,y,z,r,g,b,s)=>{if(n>=96)return;v.set(x,y,z).applyEuler(o.g.rotation).add(o.g.position);lp[n*3]=v.x;lp[n*3+1]=v.y;lp[n*3+2]=v.z;lc[n*4]=r;lc[n*4+1]=g;lc[n*4+2]=b;lc[n*4+3]=s;n++};
    for(const p of this.live){p.age+=dt;const o=p.o,el=this.ap?.elev??0;
      if(p.k==='arr'){const r=p.r,td=420,d=td-p.s;
        if(p.st===0){p.v+=((d>9000?88:70)-p.v)*dt*.05;p.s+=p.v*dt;p.y=el+Math.max(0,d)*TAN;if(d<620){const q=clamp(d/620,0,1);p.y=el+620*TAN*q*q*(1.6-.6*q)}if(d>3500)p.y=Math.max(p.y,this.h(p.x||0,p.z||0)+130);p.pit=d<620?2.6+3*sm(620,120,d):2.6;p.bank=Math.sin(this.t*.6+p.i*3)*.9*sm(200,1500,d);if(d<=0){p.st=1;p.y=el;p.tt=0}}
        else if(p.st===1){p.tt+=dt;p.v=Math.max(9,p.v-(p.tt>1.5?1.75:.3)*dt);p.s+=p.v*dt;p.pit=5.6*(1-sm(.8,5,p.tt));p.bank=0;p.y=el;if(p.v<=9.01&&p.s>1500||p.s>r.l-130){p.st=2;p.a=0;p.off=0;p.side=p.i%2?1:-1}}
        else{p.a=Math.min(.8,p.a+dt*.16);p.v+=((p.off>150?0:9)-p.v)*dt*.5;p.s+=Math.cos(p.a)*p.v*dt;p.off+=Math.sin(p.a)*p.v*dt;p.pit=0}
        const of=(p.off||0)*(p.side||1);p.X=r.X+r.x*p.s-r.z*of;p.Z=r.Z+r.z*p.s+r.x*of;p.h=r.h+(p.a||0)*(p.side||1);if(p.st===2&&p.v<.6&&(Math.hypot(p.X-X,p.Z-Z)>2600||p.age>520))this.drop(p)}
      else if(p.k==='dep'){if(p.wait>0)p.wait-=dt;else{const up=p.st===1;p.v=Math.min(up?(p.y-el>900?128:92):90,p.v+(up?.7:2.05)*dt);if(!up&&p.v>74)p.pit=Math.min(11.5,p.pit+2.6*dt);if(!up&&p.v>77&&p.pit>7)p.st=1;
          if(up){p.pit+=((p.y-el>900?6.5:11.5)-p.pit)*dt*.3;p.vs+=((p.y>7000?0:p.y-el>900?9:12)-p.vs)*dt*.45;p.y+=p.vs*dt;p.y=Math.max(p.y,this.h(p.x||0,p.z||0)+(p.y-el>400?120:0));if(p.y-el>28)p.gear=Math.max(0,p.gear-dt/8);const w=p.y-el>450?clamp((p.r.h+p.turn-p.h)*2,-.35,.35):0;p.bank+=(w*62-p.bank)*dt*.5;p.h+=Math.tan(p.bank*D)*9.81/p.v*dt}
          p.X+=Math.sin(p.h)*p.v*dt;p.Z-=Math.cos(p.h)*p.v*dt;p.s+=p.v*dt}
        if(p.s>42000)this.drop(p)}
      else{p.X+=Math.sin(p.h)*p.v*dt;p.Z-=Math.cos(p.h)*p.v*dt;p.pit=1.8;if(Math.hypot(p.X-X,p.Z-Z)>60000)this.drop(p)}
      if(p.dead)continue;
      const x=p.X-ORG.x,z=p.Z-ORG.z;p.x=x;p.z=z;const ds=p.ds=Math.hypot(x-cam.x,z-cam.z,p.y-cam.y),big=o.sz[2];o.g.visible=ds<(p.k==='far'?45000:22000);o.g.position.set(x,p.y+.05,z);e.set(p.pit*D,-p.h,-p.bank*D);o.g.rotation.copy(e);
      if(p.k!=='far'){o.w.visible=p.gear>.02;o.w.position.y=(1-p.gear)*big*.07}
      // wingtips, tail, beacon, and landing lights that shine at you from ahead
      const hw=o.sz[0]*.49,wy=o.sz[1]*.3,nt=.25+.75*lit,fl=(this.t*1.0+p.i*.37)%1.1;if(o.g.visible||ds<30000){add(o,-hw,wy,big*.12,1*nt,.04,.02,1);add(o,hw,wy,big*.12,.03,1*nt,.25*nt,1);add(o,0,o.sz[1]*.42,big*.48,nt*.8,nt*.8,nt*.8,.9);if(fl<.07)for(const k of[-1,1])add(o,k*hw,wy,big*.14,3,3,3,1.9);if(fl>.5&&fl<.6)add(o,0,o.sz[1]*.52,-big*.05,2.4,.1,.05,1.4);
        if(p.k!=='far'&&p.y-el<3200&&!(p.st===2)){const c=(Math.sin(p.h)*(cam.x-x)-Math.cos(p.h)*(cam.z-z))/Math.max(ds,1),k=sm(.55,.98,c)*(1.2+3*lit);if(k>.01)for(const q of[-.09,.09])add(o,q*o.sz[0],wy*.8,-big*.12,3.2*k,3*k,2.5*k,2.6)}}}
    this.live=this.live.filter(p=>!p.dead);const g=this.pt.geometry;g.setDrawRange(0,n);g.attributes.position.needsUpdate=g.attributes.c4.needsUpdate=true}
  // true when a point is inside one of them
  hit(q,r=4){for(const p of this.live){if(p.ds===undefined||!p.o.g.visible)continue;v.copy(q).sub(p.o.g.position);if(v.lengthSq()>3600)continue;v.applyQuaternion(p.o.g.quaternion.clone().invert());const s=p.o.sz;if(v.y>-r&&v.y<s[1]*.55+r&&(Math.abs(v.x)<s[1]*.18+r&&Math.abs(v.z)<s[2]/2+r||Math.abs(v.x)<s[0]/2+r*.5&&v.z>-s[2]*.16&&v.z<s[2]*.2&&v.y<s[1]*.36+r))return true}return false}
}
