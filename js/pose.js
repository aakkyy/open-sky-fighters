// Everything that moves on the jet goes through here first, so that nothing jumps: actuators, hinges and heads all have some weight.
export class Springs{
  constructor(){this.q={}}
  clear(){this.q={}}
  // critically damped follow, exact for any frame time. w: how quick, in radians per second
  to(k,x,w,dt){const q=this.q[k]||(this.q[k]={x,v:0}),e=Math.exp(-w*dt),d=q.x-x,t=(q.v+w*d)*dt;q.v=(q.v-w*t)*e;q.x=x+(d+t)*e;return q.x}
  // the same with some bounce. z: 1 = none, .3 = springy
  soft(k,x,w,z,dt){const q=this.q[k]||(this.q[k]={x,v:0});for(let n=Math.max(1,Math.ceil(dt*w/.25)),h=dt/n,i=0;i<n;i++){q.v+=((x-q.x)*w*w-2*z*w*q.v)*h;q.x+=q.v*h}return q.x}
  kick(k,v){const q=this.q[k]||(this.q[k]={x:0,v:0});q.v+=v}
}
export const ease=x=>x<=0?0:x>=1?1:x*x*x*(x*(x*6-15)+10);
