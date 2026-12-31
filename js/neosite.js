// The two bases of the year 3000: where they stand and the shape of what a wheel can touch. Numbers only, the look is in neo.js.
// Local frame: x to the right of the runway, z back along it, y up from the runway. The site itself is the middle of the runway.
const D=Math.PI/180;
export const LX=-400,HEX=46,RING=48,RY=14;           // lift and launch track, half width of the lift hole, ring gates and the height of their centre
const P=(a,r)=>[LX+Math.cos(a*D)*r,Math.sin(a*D)*r];
export const NSITES=[
 {id:'lumen',ic:'LUMN',kind:'neo',name:'Lumen Station',at:'Pacific Ocean, 400 km west of California',note:'An armoured city standing in the open ocean. You wait on a lift inside the deck, the doors open, and a rail throws you through seven rings.',X:-2561128,Z:327566,hdg:75,len:2200,w:80,elev:60,rn:['EAST','WEST'],sea:1,
  neo:{R:360,Rb:0,deck:0,rail:1100,exit:9*D,g:60,c1:'#2aa8ff',c2:'#ffa42a',fort:[LX-200,10],pads:[P(-152,424),P(180,424),P(120,424)],padR:50,prow:[[-122,150,70,34],[150,170,74,36],[95,130,60,34]]}},
 {id:'vesper',ic:'VSPR',kind:'neo',name:'Vesper Base',at:'Black Rock Desert, Nevada',note:'A stepped fortress on a dry lake bed with a river of light running down its face. The rail leaves it thirty metres above the desert.',X:-2037400,Z:-390100,hdg:42,len:3000,w:80,elev:1190,rn:['EAST','WEST'],
  neo:{R:150,Rb:198,deck:30,rail:1100,exit:9*D,g:0,c1:'#2f9dff',c2:'#ffa02a',fort:[LX-470,40],pads:[[LX-250,-330],[LX-760,-190],[LX-230,370],[LX-790,190]],padR:50,prow:[]}}];
for(const s of NSITES){const a=s.hdg*D;s.C=Math.cos(a);s.S=Math.sin(a);s.neo.lift=0}
// the desert floor is levelled like any other airfield. geo.js reads this list
export const NAIR=NSITES.filter(s=>!s.sea).map(s=>({id:s.id,neo:1,x:s.X,z:s.Z,elev:s.elev,sc:1,bb:[-1750,-1750,1750,1750],name:s.name,rw:[],la:0,lo:0}));
export const local=(s,x,z)=>{const a=x-s.x,b=z-s.z;return[a*s.C+b*s.S,-a*s.S+b*s.C]},toW=(s,x,z)=>[s.x+x*s.C-z*s.S,s.z+x*s.S+z*s.C];
export const near=(x,z,r=3200)=>{for(const s of NSITES)if(s.x!=null&&Math.abs(x-s.x)<r&&Math.abs(z-s.z)<r)return s;return null};
const hex=(x,z)=>{x=Math.abs(x);z=Math.abs(z);return Math.max(z,x*.8660254+z*.5)};        // flat sides face the track
// height of the deck above the runway under a local point, or null where there is none
export function deckAt(s,x,z){const n=s.neo,dx=x-LX,r=Math.hypot(dx,z);
  if(r<n.R){if(hex(dx,z)<HEX)return n.deck+n.lift;return n.deck}
  if(z<0&&z>-n.rail&&Math.abs(dx)<19)return n.deck;
  if(n.Rb&&r<n.Rb){const k=(r-n.R)/(n.Rb-n.R),st=Math.floor(k*3+1e-6);return n.deck*(1-(st+1)/3)}
  if(Math.abs(x)<s.w/2+3&&Math.abs(z)<s.len/2+40)return 0;
  for(const[px,pz]of n.pads)if(Math.hypot(x-px,z-pz)<n.padR+8)return s.sea?0:.8;
  for(const[a,l,w0,w1]of n.prow){const c=Math.cos(a*D),q=Math.sin(a*D),e=dx*c+z*q-n.R*.9,b=Math.abs(-dx*q+z*c),L=l+n.R*.1;if(e>0&&e<L&&b<w0+(w1-w0)*Math.max(0,(e/L-.35)/.65))return n.deck}
  return null}
export function neoH(x,z){const s=near(x,z);if(!s)return null;const[a,b]=local(s,x,z),h=deckAt(s,a,b);return h==null?null:s.elev+h}
export const neoOn=(x,z)=>neoH(x,z)!=null;
// things to fly into: [x, z, radius, height, bottom], filled in by neo.js
export const BLK={lumen:[],vesper:[]};
export function neoHit(p){const s=near(p.x,p.z);if(!s)return null;const y=p.y-s.elev;if(y>620||y<-70)return null;const[x,z]=local(s,p.x,p.z);
  if(y<-1.5&&s.sea&&deckAt(s,x,z)!=null&&y>-s.neo.g+1)return'You flew into the underside of the station.';
  for(const q of BLK[s.id])if(y<q[3]&&y>(q[4]??-99)&&(x-q[0])**2+(z-q[1])**2<q[2]*q[2])return'You flew into a tower of the base.';return null}
