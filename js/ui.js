// Cursors, list navigation and the corner minimap.
import {mapLayers} from './geo.js';
const D2=Math.PI/180;
// ---------- cursors, drawn once at the size of the screen ----------
export const CUR={};
export function cursors(){const mk=(draw,hx,hy,fb)=>{const one=k=>{const c=document.createElement('canvas');c.width=c.height=32*k;const g=c.getContext('2d');g.scale(k,k);g.lineJoin='round';g.lineCap='round';draw(g);return`url(${c.toDataURL('image/png')})`};const a=one(1),b=one(2);return CSS.supports?.('cursor',`image-set(${a} 1x, ${b} 2x) ${hx} ${hy}, ${fb}`)?`image-set(${a} 1x, ${b} 2x) ${hx} ${hy}, ${fb}`:`${a} ${hx} ${hy}, ${fb}`};
  // a swept delta seen from above, nose up and to the left
  const dart=(fill)=>g=>{g.beginPath();g.moveTo(2.5,2.5);g.lineTo(9.4,24.5);g.lineTo(13.1,15.6);g.lineTo(22.6,11.6);g.closePath();g.strokeStyle='#040a18';g.lineWidth=3.6;g.stroke();g.fillStyle=fill;g.fill();g.beginPath();g.moveTo(2.8,2.8);g.lineTo(13.1,15.6);g.strokeStyle='#040a1890';g.lineWidth=1;g.stroke()};
  const ln=(g,p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(const[a,b,x,y]of p){g.moveTo(a,b);g.lineTo(x,y)}g.stroke()},ring=(g,r,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(16,16,r,0,7);g.stroke()};
  const sight=(r,len,col,dot)=>g=>{const T=[[16,16-r-len,16,16-r],[16,16+r,16,16+r+len],[16-r-len,16,16-r,16],[16+r,16,16+r+len,16]];for(const[c,w]of[['#040a18b0',3.4],[col,1.4]]){ln(g,T,c,w);ring(g,r,c,w)}if(dot){g.fillStyle=col;g.beginPath();g.arc(16,16,1.8,0,7);g.fill()}};
  CUR.menu=mk(dart('#d9e6f6'),2,2,'default');CUR.pick=mk(dart('#d9824a'),2,2,'pointer');CUR.look=mk(sight(6,3,'#e6eef8',0),16,16,'grab');CUR.drag=mk(sight(4,5,'#e6eef8',1),16,16,'grabbing');CUR.sw=mk(sight(7.5,0,'#f0a56b',1),16,16,'pointer');CUR.map=mk(sight(5,4,'#ffffff',1),16,16,'crosshair');
  const r=document.documentElement.style;r.setProperty('--c0',CUR.menu);r.setProperty('--c1',CUR.pick)}
// ---------- one lit row at a time, by mouse, keys or gamepad ----------
export function lists(tickSnd,back){const vis=e=>e.offsetParent!==null&&!e.disabled;const scope=()=>[...document.querySelectorAll('.dlg:not([hidden])')].pop()||document.querySelector('#ui:not([hidden]) .page:not([hidden])');const rows=()=>{const s=scope();return s?[...s.querySelectorAll('.row')].filter(vis):[]};
  const light=(b,sound)=>{const s=b.closest('.dlg,.page');if(b.classList.contains('on'))return;s.querySelectorAll('.row.on').forEach(x=>x.classList.remove('on'));b.classList.add('on');b.dispatchEvent(new CustomEvent('lit',{bubbles:true}));if(sound)tickSnd()};
  document.addEventListener('pointerover',e=>{const b=e.target.closest?.('.row');if(b&&!b.disabled&&e.pointerType!=='touch')light(b,true)});document.addEventListener('focusin',e=>{const b=e.target.closest?.('.row');if(b)light(b)});
  const step=d=>{const L=rows();if(!L.length)return;let i=L.findIndex(x=>x.classList.contains('on'));i=i<0?(d>0?0:L.length-1):(i+d+L.length)%L.length;L[i].focus({preventScroll:true});L[i].scrollIntoView({block:'nearest'});light(L[i],true);tickSnd()};
  addEventListener('keydown',e=>{if(!scope()||e.target.matches?.('input,select'))return;if(e.code==='ArrowDown'||e.code==='ArrowUp'){e.preventDefault();step(e.code==='ArrowDown'?1:-1)}else if(e.code==='Enter'&&!(e.target.closest?.('button'))){const b=rows().find(x=>x.classList.contains('on'));if(b){e.preventDefault();b.click()}}else if(e.code==='Escape'){back()}});
  return{step,go(){rows().find(x=>x.classList.contains('on'))?.click()}}}
// ---------- minimap: satellite picture, nose up ----------
const NICE=[2,5,10,20,40];
export class Minimap{
  constructor(cv){this.cv=cv;this.c=cv.getContext('2d');this.R=9000;this.t=0}
  draw(dt,o){if((this.t-=dt)>0)return;this.t=.07;const c=this.c,f=o.f,W=392,C=W/2,rad=C-6,want=Math.max(3700,Math.min(37000,3200+f.tas*24+Math.max(0,f.agl)*1.5));this.R+=(want-this.R)*.08;const k=rad/this.R,h=f.hdg*D2,px=f.pos.x,pz=f.pos.z;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,W);c.save();c.beginPath();c.arc(C,C,rad,0,7);c.clip();c.fillStyle='#17304f';c.fillRect(0,0,W,W);c.translate(C,C);c.rotate(-h);c.globalAlpha=.86;for(const m of mapLayers()){const x=(m.x-px)*k,y=(m.z-pz)*k,w=m.w*k,q=m.h*k;if(x>C*1.5||y>C*1.5||x+w<-C*1.5||y+q<-C*1.5||m.s<this.R*.5)continue;c.drawImage(m.im,x,y,w+.5,q+.5)}c.globalAlpha=1;c.fillStyle='#04102638';c.fillRect(-W,-W,W*2,W*2);
    for(const s of o.sites){const x=(s.x-px)*k,y=(s.z-pz)*k;if(Math.hypot(x,y)>rad+20)continue;c.save();c.translate(x,y);if(s.kind==='ship'){const u=Math.max(1,330*k/26);c.scale(u,u);c.fillStyle='#fff';c.beginPath();c.moveTo(0,-13);c.lineTo(4.5,-6);c.lineTo(4.5,12);c.lineTo(-4.5,12);c.lineTo(-4.5,-6);c.closePath();c.fill()}else{c.rotate(s.hdg*D2);const l=Math.max(14,s.len*k);c.fillStyle='#040a18';c.fillRect(-4,-l/2-1.5,8,l+3);c.fillStyle='#fff';c.fillRect(-2.2,-l/2,4.4,l)}c.restore()}
    if(o.wp){let x=(o.wp.x-px)*k,y=(o.wp.z-pz)*k;const d=Math.hypot(x,y);c.strokeStyle='#f0a56b';c.lineWidth=2.4;c.setLineDash([7,6]);c.beginPath();c.moveTo(0,0);c.lineTo(x,y);c.stroke();c.setLineDash([]);if(d>rad-13){x*=(rad-13)/d;y*=(rad-13)/d}c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle='#f0a56b';c.strokeStyle='#040a18';c.lineWidth=2.5;c.fillRect(-6.5,-6.5,13,13);c.strokeRect(-6.5,-6.5,13,13);c.restore()}
    c.fillStyle='#ff6b57';for(const d of o.air){const x=(d.pos.x-px)*k,y=(d.pos.z-pz)*k;if(Math.hypot(x,y)<rad){c.beginPath();c.arc(x,y,4.5,0,7);c.fill()}}
    c.fillStyle='#bfe0ff';for(const d of o.liners||[]){if(d.x===undefined)continue;const x=(d.x-px)*k,y=(d.z-pz)*k;if(Math.hypot(x,y)<rad){c.save();c.translate(x,y);c.rotate(d.h);c.beginPath();c.moveTo(0,-7);c.lineTo(5,6);c.lineTo(-5,6);c.closePath();c.fill();c.restore()}}c.restore();
    // the aircraft
    c.save();c.translate(C,C);c.beginPath();c.moveTo(0,-15);c.lineTo(11,12);c.lineTo(0,6.5);c.lineTo(-11,12);c.closePath();c.fillStyle='#fff';c.strokeStyle='#040a18';c.lineWidth=3;c.stroke();c.fill();c.restore();
    c.strokeStyle='#cfe2fb70';c.lineWidth=2;c.beginPath();c.arc(C,C,rad,0,7);c.stroke();const nx=C+Math.sin(-h)*(rad-15),ny=C-Math.cos(-h)*(rad-15);c.font='600 25px "Sofia Sans Semi Condensed",sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=5;c.strokeStyle='#040a18c0';c.strokeText('N',nx,ny+1);c.fillStyle='#fff';c.fillText('N',nx,ny+1);
    // scale
    let n=NICE[0];for(const q of NICE)if(q*1852*k<rad*.62)n=q;const l=n*1852*k,y=W-34;c.lineWidth=5;c.strokeStyle='#040a18a0';c.beginPath();c.moveTo(C-l/2,y);c.lineTo(C+l/2,y);c.stroke();c.lineWidth=2;c.strokeStyle='#fff';c.beginPath();c.moveTo(C-l/2,y-5);c.lineTo(C-l/2,y);c.lineTo(C+l/2,y);c.lineTo(C+l/2,y-5);c.stroke();c.font='500 21px "Sofia Sans Semi Condensed",sans-serif';c.lineWidth=5;c.strokeStyle='#040a18c0';c.strokeText(n+' nm',C,y-15);c.fillText(n+' nm',C,y-15)}
}
