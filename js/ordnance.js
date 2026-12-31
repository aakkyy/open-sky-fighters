// Weapons: real shapes, rounded public figures, and which rack of which aircraft can carry what.
import * as T from 'three';
import {prim,crease,merge,mergeC,tint} from './models.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),D=Math.PI/180;
// k kind: ir heat seeker, rad radar missile, agm powered ground missile, lgb laser bomb, gps satellite bomb, dumb bomb, hd high drag bomb, rkt rocket pod, cruise
// m kg, L and d metres, a push m/s2 for b seconds, g turning limit, kd drag, R best range in km from 20,000 ft, y size of the blast, bl blast radius m
export const W={
 aim9m:{n:'AIM-9M Sidewinder',s:'AIM-9M',k:'ir',m:86,L:2.85,d:.127,a:170,b:5,g:32,kd:1.0e-4,R:16,y:.55,off:30},
 aim9x:{n:'AIM-9X Sidewinder',s:'AIM-9X',k:'ir',m:85,L:3.02,d:.127,a:170,b:5,g:55,kd:.8e-4,R:20,y:.55,off:85,tv:1},
 aim120:{n:'AIM-120C AMRAAM',s:'AIM-120',k:'rad',m:157,L:3.66,d:.178,a:140,b:7,g:35,kd:7e-5,R:60,y:.75},
 aim7:{n:'AIM-7M Sparrow',s:'AIM-7',k:'rad',m:231,L:3.66,d:.203,a:150,b:6,g:25,kd:9e-5,R:40,y:.9},
 aim54:{n:'AIM-54C Phoenix',s:'AIM-54',k:'rad',m:463,L:4.0,d:.38,a:55,b:20,g:20,kd:5e-5,R:120,y:1.3},
 r73:{n:'R-73 Archer',s:'R-73',k:'ir',m:105,L:2.93,d:.17,a:165,b:5.5,g:45,kd:.95e-4,R:18,y:.6,off:60,tv:1},
 r74:{n:'R-74M2',s:'R-74',k:'ir',m:106,L:2.93,d:.17,a:165,b:6,g:50,kd:.9e-4,R:22,y:.6,off:75,tv:1},
 r77:{n:'R-77 Adder',s:'R-77',k:'rad',m:175,L:3.6,d:.2,a:140,b:7,g:35,kd:8e-5,R:55,y:.8},
 r27:{n:'R-27R Alamo',s:'R-27',k:'rad',m:253,L:4.08,d:.23,a:135,b:7,g:25,kd:9e-5,R:45,y:1},
 r33:{n:'R-33 Amos',s:'R-33',k:'rad',m:490,L:4.15,d:.38,a:70,b:14,g:20,kd:5e-5,R:120,y:1.3},
 r37:{n:'R-37M Axehead',s:'R-37M',k:'rad',m:510,L:4.06,d:.38,a:80,b:20,g:22,kd:3.6e-5,R:200,y:1.4},
 iris:{n:'IRIS-T',s:'IRIS-T',k:'ir',m:87,L:2.94,d:.127,a:170,b:5,g:55,kd:.9e-4,R:20,y:.55,off:85,tv:1},
 asraam:{n:'ASRAAM',s:'ASRAAM',k:'ir',m:88,L:2.9,d:.166,a:185,b:5,g:50,kd:.85e-4,R:24,y:.55,off:85},
 meteor:{n:'Meteor',s:'METEOR',k:'rad',m:190,L:3.65,d:.178,a:42,b:40,g:35,kd:4e-5,R:110,y:.85},
 mica:{n:'MICA IR',s:'MICA IR',k:'ir',m:112,L:3.1,d:.16,a:160,b:6,g:48,kd:.8e-4,R:35,y:.65,off:80,tv:1},
 micaem:{n:'MICA EM',s:'MICA EM',k:'rad',m:112,L:3.1,d:.16,a:160,b:6,g:48,kd:.75e-4,R:45,y:.65},
 derby:{n:'Derby',s:'DERBY',k:'rad',m:118,L:3.62,d:.16,a:150,b:6,g:40,kd:.75e-4,R:42,y:.65},
 pl10:{n:'PL-10',s:'PL-10',k:'ir',m:100,L:3.0,d:.16,a:165,b:5.5,g:52,kd:.9e-4,R:20,y:.6,off:85,tv:1},
 pl15:{n:'PL-15',s:'PL-15',k:'rad',m:210,L:4.0,d:.203,a:110,b:10,g:35,kd:5e-5,R:110,y:.95},
 agm65:{n:'AGM-65 Maverick',s:'AGM-65',k:'agm',m:210,L:2.49,d:.305,a:95,b:3.6,g:16,kd:1.6e-4,R:18,y:1.35,bl:22},
 kh29:{n:'Kh-29 Kedge',s:'KH-29',k:'agm',m:660,L:3.9,d:.38,a:70,b:5,g:12,kd:1.2e-4,R:14,y:2.2,bl:45},
 kh38:{n:'Kh-38',s:'KH-38',k:'agm',m:520,L:4.2,d:.31,a:80,b:7,g:14,kd:8e-5,R:35,y:2.0,bl:42},
 brim:{n:'Brimstone',s:'BRIMSTONE',k:'agm',m:50,L:1.8,d:.18,a:110,b:3.2,g:20,kd:1.4e-4,R:20,y:.7,bl:12},
 aasm:{n:'AASM Hammer 250',s:'HAMMER',k:'agm',m:340,L:3.1,d:.273,a:38,b:7,g:14,kd:6e-5,R:40,y:1.7,bl:36},
 mite:{n:'Mite micro missile, air',s:'MITE AIR',k:'ir',m:4,L:.52,d:.05,a:260,b:3.2,g:80,kd:2.4e-4,R:14,y:.42,off:120,tv:1},
 sting:{n:'Mite micro missile, ground',s:'MITE GROUND',k:'agm',m:4,L:.52,d:.05,a:240,b:3.4,g:45,kd:2.4e-4,R:16,y:.6,bl:9},
 ember:{n:'Ember hypersonic missile',s:'EMBER',k:'rad',m:190,L:3.3,d:.24,a:430,b:8.5,g:75,kd:1.5e-5,R:320,y:1.3,off:150,tv:1,life:130,hy:1},
 shard:{n:'Shard glider, picks its own target',s:'SHARD',k:'hgv',m:210,L:1.95,d:.27,a:240,b:13,g:60,kd:0,R:700,mn:4500,y:1.7,bl:34,hy:1,mt:1},
 star:{n:'Starfall glide weapon',s:'STARFALL',k:'hgv',m:980,L:4.5,d:.62,a:260,b:22,g:60,kd:0,R:1500,y:3.8,bl:120,hy:1},
 jassm:{n:'AGM-158 JASSM',s:'JASSM',k:'cruise',m:1020,L:4.27,d:.5,a:0,b:0,g:9,kd:0,R:250,y:2.9,bl:60},
 mk82:{n:'Mk 82, 500 lb',s:'MK-82',k:'dumb',m:230,L:2.21,d:.273,kd:2.4e-5,y:1.6,bl:36},
 mk82h:{n:'Mk 82 Snakeye, high drag',s:'MK-82HD',k:'hd',m:250,L:2.27,d:.273,kd:1.7e-3,y:1.6,bl:36},
 mk84:{n:'Mk 84, 2,000 lb',s:'MK-84',k:'dumb',m:925,L:3.28,d:.457,kd:1.7e-5,y:2.7,bl:70},
 m117:{n:'M117, 750 lb',s:'M117',k:'dumb',m:370,L:2.16,d:.408,kd:3.0e-5,y:1.9,bl:44},
 fab250:{n:'FAB-250',s:'FAB-250',k:'dumb',m:250,L:1.95,d:.3,kd:3.0e-5,y:1.65,bl:38},
 fab500:{n:'FAB-500',s:'FAB-500',k:'dumb',m:500,L:2.43,d:.4,kd:2.2e-5,y:2.2,bl:52},
 gbu12:{n:'GBU-12 Paveway II',s:'GBU-12',k:'lgb',m:230,L:3.27,d:.273,g:5,kd:4.0e-5,R:12,y:1.6,bl:34},
 gbu10:{n:'GBU-10 Paveway II',s:'GBU-10',k:'lgb',m:945,L:4.3,d:.457,g:4.5,kd:2.4e-5,R:14,y:2.7,bl:68},
 gbu27:{n:'GBU-27 Paveway III',s:'GBU-27',k:'lgb',m:984,L:4.2,d:.37,g:5,kd:2.0e-5,R:16,y:2.7,bl:62},
 pave4:{n:'Paveway IV',s:'PAVEWAY 4',k:'gps',m:230,L:3.1,d:.273,g:5.5,kd:3.0e-5,R:22,y:1.6,bl:34},
 gbu38:{n:'GBU-38 JDAM, 500 lb',s:'GBU-38',k:'gps',m:253,L:2.35,d:.273,g:5,kd:2.8e-5,R:22,y:1.6,bl:35},
 gbu32:{n:'GBU-32 JDAM, 1,000 lb',s:'GBU-32',k:'gps',m:460,L:3.04,d:.35,g:5,kd:2.3e-5,R:22,y:2.1,bl:50},
 gbu31:{n:'GBU-31 JDAM, 2,000 lb',s:'GBU-31',k:'gps',m:925,L:3.88,d:.457,g:4.5,kd:1.9e-5,R:22,y:2.7,bl:70},
 gbu39:{n:'GBU-39 Small Diameter Bomb',s:'GBU-39',k:'gps',m:129,L:1.8,d:.19,g:6,kd:1.6e-5,R:60,y:.9,bl:14,wing:1},
 kab500:{n:'KAB-500S',s:'KAB-500',k:'gps',m:500,L:2.9,d:.4,g:4.5,kd:2.3e-5,R:18,y:2.2,bl:52},
 kab250:{n:'KAB-250',s:'KAB-250',k:'gps',m:250,L:3.2,d:.255,g:5,kd:2.4e-5,R:20,y:1.6,bl:35},
 hydra:{n:'Hydra 70 rockets, 19 in a pod',s:'HYDRA 70',k:'rkt',m:250,L:1.55,d:.40,n1:19,rL:1.4,rd:.07,a:720,b:1.05,kd:4.2e-4,y:.5,bl:9},
 s8:{n:'S-8 rockets, 20 in a pod',s:'S-8',k:'rkt',m:360,L:2.76,d:.52,n1:20,rL:1.57,rd:.08,a:640,b:.9,kd:4.0e-4,y:.6,bl:10},
};
export const KIND={gun:'Cannon',ir:'Heat seeking missile',rad:'Radar missile',agm:'Guided missile, ground',lgb:'Laser guided bomb',gps:'Satellite guided bomb',dumb:'Free fall bomb',hd:'High drag bomb',rkt:'Rockets',cruise:'Cruise missile',hgv:'Hypersonic glide weapon',rail:'Railgun',las:'Laser turrets'};
export const HOWTO={gun:'Put the target inside the circle. With a drone locked, a second circle shows where to aim.',ir:'Sees heat. Look or click at a drone, wait for the solid tone, fire.',rad:'Needs the radar and a locked drone. Works far beyond sight.',agm:'Mark a target or a point on the ground, then fire. It flies itself there.',lgb:'Follows your laser. Mark a point, drop, and move the mark while it falls.',gps:'Flies to the marked point through cloud and at night.',dumb:'The bomb line on the screen shows where it lands. Or mark a point and hold fire, it drops at the right moment.',hd:'Opens a brake behind it, so you can drop very low and get away.',rkt:'Aim with the circle and hold fire.',cruise:'Mark a point far away. It drops to low level and finds its own way.',hgv:'Mark a point, or leave it to your waypoint, up to 1,500 km away. It climbs to the edge of space and comes down at Mach 15.',rail:'Hold fire to charge. It shoots by itself when it is full, at 7,600 metres a second, and leads a locked target for you.',las:'Two turrets that turn by themselves and hit at the speed of light. Lock a target anywhere around you and hold fire. It recharges in a few seconds.'};
// guns: rounds a minute, muzzle speed, rounds on board, calibre
const GUN=(n,s,rpm,v,cal,kd,dm)=>({k:'gun',n,s,rpm,v,cal,kd,dm});
const G={m61:GUN('M61 Vulcan, 20 mm','M61 20 MM',6000,1030,20,4.6e-4,.10),gau22:GUN('GAU-22/A, 25 mm','GAU-22 25 MM',3300,1040,25,3.6e-4,.16),gau8:GUN('GAU-8/A Avenger, 30 mm','GAU-8 30 MM',3900,1010,30,2.5e-4,.26),gsh30:GUN('GSh-30-1, 30 mm','GSH 30 MM',1500,890,30,3.0e-4,.26),gsh6:GUN('GSh-6-23, 23 mm','GSH-6 23 MM',8000,715,23,4.6e-4,.14),gsh23:GUN('GSh-23, 23 mm','GSH 23 MM',3400,715,23,4.8e-4,.13),bk27:GUN('BK-27, 27 mm','BK27 27 MM',1700,1100,27,3.2e-4,.2),nx:GUN('GIAT 30, 30 mm','GIAT 30 MM',2500,1025,30,3.0e-4,.26)};
G.halcyon={k:'rail',n:'Halcyon railgun, 9 kg slug',s:'RAILGUN',rpm:50,v:7600,cal:60,kd:7e-6,dm:6,rail:1,R:45};G.pulse=GUN('Pulse cannons','PULSE CANNON',1500,3600,40,1.2e-5,.42);G.pulse.pul=1;G.wrist=GUN('Wrist cannons','WRIST CANNON',1100,3000,25,1.5e-5,.22);G.wrist.pul=1;G.maul=GUN('Heavy wrist cannons','WRIST CANNON',1500,2800,40,1.4e-5,.5);G.maul.pul=1;const LAS={las:{id:'las',k:'las',n:'Twin laser turrets',s:'LASER TURRETS',R:26,m:0}};
for(const i in W)W[i].id=i;for(const i in G)G[i].id=i;
export const WEP={...W,...G,...LAS};
// Stations, wingtip to centre. [name, x, z, options, choices]. A star is a multiple rack. x and z are metres in the aircraft model's own frame.
// tip: on a rail at the wingtip. rail: launches forward off a rail. bay: inside behind doors. pyl: height of a pylon the model does not have
const A=(name,x,z,o,ch)=>({name,x,z,...o,ch:['none',...ch.split(' ')]});
export const LOAD={
 umb:{las:1,st:[A('Long bays',1.5,-.8,{bay:1,y:-1.02,rows:4},'shard*12 star*2 gbu31*6 gbu38*20 jassm*4 mk82*20')],pre:{swarm:['shard*12'],strike:['star*2'],jdam:['gbu31*6'],cruise:['jassm*4'],free:['mk82*20']},def:'swarm'},
 cos:{gun:['wrist',2400,[.23,.52,-.80],[-.23,.52,-.80]],las:1,st:[A('Back pack',.07,.2,{bay:1,y:.1,hid:1,rows:2},'mite*4 sting*4')],pre:{air:['mite*4'],ground:['sting*4']},def:'air'},
 cog:{gun:['wrist',1800,[.23,.52,-.80],[-.23,.52,-.80]],las:1,st:[A('Back pack',.07,.2,{bay:1,y:.1,hid:1,rows:2},'mite*2 sting*2')],pre:{air:['mite*2'],ground:['sting*2']},def:'ground'},
 coh:{gun:['maul',3600,[.27,.55,-.90],[-.27,.55,-.90]],las:1,st:[A('Shoulder pods',.24,-.6,{bay:1,y:.1,hid:1,rows:4},'mite*12 sting*12'),A('Back pack',.07,.2,{bay:1,y:.1,hid:1,rows:4},'sting*8 mite*8')],pre:{mix:['mite*12','sting*8'],air:['mite*12','mite*8'],ground:['sting*12','sting*8']},def:'mix'},
 eqx:{gun:['pulse',1800,[5.0,-2.4,-3.2],[-5.0,-2.4,-3.2]],las:1,st:[A('Belly bay, outer',.24,1.75,{bay:1,y:-.70},'ember aim9x iris micaem brim*2 gbu39'),A('Belly bay, inner',.09,1.95,{bay:1,y:-.60},'ember aim9x iris micaem brim gbu39')],
  pre:{air:['ember','ember'],small:['aim9x','ember'],tank:['brim*2','ember'],jdam:['gbu39','gbu39']},def:'air'},
 srp:{gun:['halcyon',60,[0,-.04,-13.3]],las:1,st:[A('Side bays',1.33,-1.95,{bay:1,y:-.13,side:1,dn:1},'ember*2 aim9x*2 iris*2 r74*2 mica*2 micaem*2 pl10*2 brim*2'),A('Main bay',.34,-.9,{bay:1,y:-.10},'star ember*2 meteor*2 aim120*2 pl15 r37 aim54 jassm kh38 agm65 brim*4 gbu31 gbu39*4 gbu10 mk84')],
  pre:{strike:['ember*2','star'],air:['ember*2','ember*2'],heavy:['micaem*2','r37'],cruise:['aim9x*2','jassm'],tank:['iris*2','brim*4'],small:['ember*2','gbu39*4'],jdam:['aim9x*2','gbu31']},def:'strike'},
 f35:{gun:['gau22',220,[0,-.95,-.9]],pod:1,st:[A('Outer wing',4.45,2.15,{rail:1,pyl:.16},'aim9x'),A('Middle wing',3.55,1.75,{pyl:.24},'gbu12 aim120'),A('Inner wing',2.65,1.45,{pyl:.28},'gbu32 gbu12 aim120*2'),A('Bay doors',.52,.2,{bay:1,y:-.42},'aim120'),A('Weapon bays',1.02,.1,{bay:1,y:-.40},'gbu32 gbu12 aim120')],
  pre:{air:['aim9x','aim120','aim120*2','aim120','aim120'],ground:['aim9x','gbu12','gbu32','aim120','gbu32'],stealth:['none','none','none','aim120','gbu32']},def:'stealth'},
 f22:{gun:['m61',480,[1.02,.32,-1.7]],st:[A('Side bays',1.72,-1.5,{bay:1,y:-1.0,side:1},'aim9m aim9x'),A('Main bay, outer',.95,-.45,{bay:1,y:-1.38},'aim120 gbu32 gbu39*4'),A('Main bay, middle',.62,-.15,{bay:1,y:-1.42},'aim120'),A('Main bay, inner',.33,-.45,{bay:1,y:-1.38},'aim120')],
  pre:{air:['aim9x','aim120','aim120','aim120'],ground:['aim9x','gbu32','aim120','none'],small:['aim9x','gbu39*4','aim120','none']},def:'air'},
 f18:{gun:['m61',578,[0,.40,-7.2]],st:[A('Wingtips',5.93,2.35,{tip:1},'aim9m aim9x'),A('Outer wing',3.63,1.75,{},'aim120*2 aim9x*2 mk82*2 mk82h*2 gbu12 gbu38 agm65 hydra'),A('Inner wing',2.29,1.55,{},'mk82*2 mk82h*2 mk84 gbu12 gbu31 agm65 hydra*2 aim120*2'),A('Intake corners',1.12,1.1,{semi:1},'aim7 aim120')],
  pre:{air:['aim9x','aim9x*2','aim120*2','aim120'],ground:['aim9x','gbu12','mk82*2','aim120'],strike:['aim9x','agm65','gbu31','aim120']},def:'ground'},
 f16:{gun:['m61',511,[-.66,.30,-3.3]],st:[A('Wingtips',4.86,1.0,{tip:1},'aim9m aim9x aim120'),A('Outer wing',3.96,1.25,{pyl:.18,rail:1},'aim9x aim9m aim120'),A('Middle wing',3.0,.95,{pyl:.26},'mk82*3 mk82h*3 gbu12*2 gbu38*2 gbu31 agm65 hydra aim120'),A('Inner wing',1.79,.55,{},'mk82*3 gbu12 gbu31 agm65')],
  pre:{air:['aim120','aim9x','aim120','none'],ground:['aim120','aim9x','gbu12*2','mk82*3'],strike:['aim9x','aim120','agm65','gbu31']},def:'ground'},
 f15:{gun:['m61',940,[1.62,.42,-1.5]],st:[A('Outer rails',3.28,1.35,{rail:1,pyl:.42},'aim9m aim9x aim120'),A('Inner rails',2.62,1.35,{rail:1,pyl:.42},'aim9m aim9x aim120'),A('Front body',1.62,-1.0,{semi:1},'aim120 aim7'),A('Rear body',1.62,2.9,{semi:1},'aim120 aim7')],
  pre:{air:['aim9x','aim120','aim120','aim120'],classic:['aim9m','aim9m','aim7','aim7']},def:'air'},
 f14:{gun:['m61',675,[-.42,-.42,-6.9]],st:[A('Glove rails',3.62,.55,{rail:1},'aim9m'),A('Glove pylons',3.22,.75,{pyl:.05},'aim54 aim7 aim9m gbu12 mk82*2'),A('Front belly',.42,-1.9,{pyl:.10},'aim54 aim7 gbu12 gbu31 mk82*2 mk84'),A('Rear belly',.42,2.35,{pyl:.10},'aim54 aim7 gbu12 gbu31 mk82*2 mk84')],
  pre:{air:['aim9m','aim7','aim54','aim54'],ground:['aim9m','aim7','gbu12','gbu31'],heavy:['aim9m','aim54','aim54','aim54']},def:'air'},
 a10:{gun:['gau8',1150,[-.06,-.38,-.12]],st:[A('Outer wing',5.9,7.75,{},'aim9m*2 mk82 gbu38'),A('Outer middle',4.84,7.7,{},'hydra mk82 mk82h gbu12 gbu38'),A('Middle wing',3.61,7.65,{},'agm65*2 mk82*3 gbu12 gbu38 hydra'),A('Inner wing',1.64,7.6,{},'mk82*3 mk82h*3 gbu12 gbu31 gbu38 mk84'),A('Belly',.56,7.6,{},'mk82 gbu12 gbu38 mk84')],
  pre:{ground:['aim9m*2','hydra','agm65*2','gbu12','mk82'],tank:['aim9m*2','gbu38','agm65*2','gbu38','gbu12'],bombs:['mk82','mk82','mk82*3','mk82*3','mk84']},def:'ground'},
 f117:{st:[A('Weapon bays',.48,4.9,{bay:1,y:.02},'gbu27 gbu10 gbu31')],pre:{laser:['gbu27'],gps:['gbu31']},def:'laser'},
 b2:{st:[A('Rotary launchers',1.2,9.8,{bay:1,y:-.75,rows:4},'gbu31*8 gbu38*40 mk82*40 jassm*8')],pre:{jdam:['gbu31*8'],small:['gbu38*40'],free:['mk82*40'],cruise:['jassm*8']},def:'jdam'},
 b1:{st:[A('Front bay',.42,15.4,{bay:1,y:-.75,rows:2},'gbu31*4 mk82*14 jassm*4 gbu38*8'),A('Middle bay',.42,20.3,{bay:1,y:-.75,rows:2},'gbu31*4 mk82*14 jassm*4 gbu38*8'),A('Rear bay',.42,30.4,{bay:1,y:-.75,rows:2},'gbu31*4 mk82*14 jassm*4 gbu38*8')],
  pre:{jdam:['gbu31*4','gbu31*4','gbu31*4'],free:['mk82*14','mk82*14','mk82*14'],cruise:['jassm*4','jassm*4','jassm*4']},def:'jdam'},
 b52:{st:[A('Wing racks',6.3,15.4,{pyl:.9,rows:4},'m117*12 mk82*12'),A('Bomb bay',.45,20.6,{bay:1,y:-.45,rows:4},'m117*13 mk82*13')],pre:{free:['m117*12','m117*13'],light:['mk82*12','mk82*13']},def:'free'},
 su37:{gun:['gsh30',150,[1.22,.42,7.0]],st:[A('Wingtips',7.08,15.3,{tip:1},'r73'),A('Outer wing',6.0,15.0,{rail:1,pyl:.24},'r73 r77'),A('Middle wing',4.85,14.2,{pyl:.28},'r77 fab250*2 kab500 s8 kh29'),A('Under engines',1.2,12.8,{pyl:.16},'r77 r27 kab500 fab500'),A('Between engines',0,11.0,{pyl:.16,two:4.2},'r77 r27 kab500 fab500')],
  pre:{air:['r73','r73','r77','r77','r77'],ground:['r73','r77','kab500','kab500','r77'],rockets:['r73','r73','s8','fab500','r77']},def:'air'},
 su30:{gun:['gsh30',150,[1.22,.42,7.0]],st:[A('Wingtips',7.34,15.7,{tip:1},'r73'),A('Outer wing',6.45,15.3,{},'r73'),A('Middle wing',4.84,14.3,{},'r27 r73 fab250*2 s8'),A('Under engines',1.22,13.5,{},'r27 fab500'),A('Between engines',0,10.6,{two:4.0},'r27 fab500')],
  pre:{air:['r73','r73','r27','r27','r27'],ground:['r73','r73','s8','fab500','fab500']},def:'air'},
 su57:{gun:['gsh30',150,[1.0,.55,7.2]],st:[A('Side bays',2.22,10.4,{bay:1,y:-.55,side:1},'r74'),A('Front bay',.30,10.6,{bay:1,y:-.30},'r77 kab250 kh38'),A('Rear bay',.30,16.0,{bay:1,y:-.25},'r77 kab250 kh38')],pre:{air:['r74','r77','r77'],ground:['r74','r77','kh38'],bombs:['r74','kab250','kab250']},def:'air'},
 mig29:{gun:['gsh30',150,[-1.05,.32,6.1]],st:[A('Outer wing',4.32,11.3,{rail:1,pyl:.22},'r73'),A('Middle wing',3.42,10.7,{rail:1,pyl:.24},'r73 fab250'),A('Inner wing',2.52,10.0,{pyl:.26},'r27 r77 fab500 s8')],pre:{air:['r73','r73','r27'],ground:['r73','fab250','s8'],bombs:['r73','fab250','fab500']},def:'air'},
 typhoon:{gun:['bk27',150,[1.12,-.12,6.4]],st:[A('Outer wing',4.95,11.6,{rail:1},'iris asraam'),A('Middle wing',4.05,11.0,{},'meteor pave4 brim*3 iris'),A('Inner wing',2.24,9.2,{},'pave4*2 brim*3 meteor'),A('Front body',.86,6.9,{semi:1},'meteor aim120'),A('Rear body',.98,11.3,{semi:1},'meteor aim120')],
  pre:{air:['iris','meteor','meteor','aim120','aim120'],ground:['asraam','brim*3','pave4*2','meteor','meteor']},def:'air'},
 mig31:{gun:['gsh6',260,[1.55,.80,1.4]],st:[A('Outer wing',4.55,6.1,{rail:1,pyl:.22},'r73 r77'),A('Inner wing',3.05,5.2,{pyl:.30},'r37 r77 r73*2'),A('Front belly',.45,.6,{semi:1},'r33 r37'),A('Rear belly',.45,5.9,{semi:1},'r33 r37')],
  pre:{air:['r73','r77','r33','r33'],heavy:['r77','r37','r37','r37']},def:'air'},
 rafale:{gun:['nx',125,[.98,-.18,5.9]],st:[A('Wingtips',5.16,10.75,{tip:1},'mica'),A('Outer wing',3.5,10.0,{pyl:.24},'mica micaem aasm'),A('Middle wing',2.4,9.2,{pyl:.28},'meteor aasm*3 gbu12 micaem'),A('Rear body',.80,11.9,{semi:1},'micaem')],
  pre:{air:['mica','mica','meteor','micaem'],ground:['mica','micaem','aasm*3','micaem']},def:'air'},
 tejas:{gun:['gsh23',220,[.42,-.52,4.7]],st:[A('Outer wing',3.45,9.9,{rail:1,pyl:.18},'asraam'),A('Middle wing',2.7,9.3,{pyl:.24},'derby gbu12 mk82'),A('Inner wing',1.8,8.5,{pyl:.26},'gbu12 mk82*2 derby gbu38')],pre:{air:['asraam','derby','derby'],ground:['asraam','derby','gbu12'],bombs:['asraam','mk82','mk82*2']},def:'air'},
 j20:{st:[A('Side bays',1.78,8.4,{bay:1,y:-.42,side:1},'pl10'),A('Main bay, outer',.86,9.9,{bay:1,y:-.52},'pl15'),A('Main bay, inner',.40,9.9,{bay:1,y:-.52},'pl15')],pre:{air:['pl10','pl15','pl15']},def:'air'},
};
export const PRE={swarm:'24 gliders',mix:'Mixed',air:'Air to air',ground:'Ground attack',stealth:'Stealth, bays only',strike:'Heavy strike',small:'Small bombs',classic:'1980s fit',heavy:'Longest reach',tank:'Precision',bombs:'Bomb truck',laser:'Laser bombs',gps:'Satellite bombs',jdam:'Guided 2,000 lb',free:'Free fall',cruise:'Cruise missiles',light:'500 lb bombs',rockets:'Rockets'};
export const parse=c=>{if(!c||c==='none')return null;const[i,n]=c.split('*');return W[i]?{w:W[i],n:+n||1}:null};
export const loadOf=(id,o)=>{const L=LOAD[id];if(!L)return[];const s=o?.load;return L.st.map((t,i)=>{const c=s?.[i]??L.pre[L.def][i];return t.ch.includes(c)?c:L.pre[L.def][i]})};
export const sides=t=>(t.x?2:1)*(t.two?2:1);
// ---------- shapes ----------
const C={wh:'#d9dcda',gr:'#a9b0b4',dk:'#2a2d30',od:'#4d5440',ol:'#5a614a',ye:'#d8a81c',br:'#6b4426',gl:'#0f1418',st:'#7d8286',tan:'#8c8a74',lg:'#c3c9cc',bl:'#5d7f96',re:'#b0251c'};
const lathe=(p,c,seg=22)=>tint(crease(new T.LatheGeometry(p.map(q=>new T.Vector2(Math.max(q[0],.0001),q[1])),seg).rotateX(Math.PI/2).toNonIndexed(),38),c);
const og=(r,l,n=7,z0=0)=>[...Array(n+1)].map((_,i)=>{const u=i/n;return[r*Math.sqrt(Math.max(0,1-(1-u)*(1-u))),z0+l*u]});
// four fins, or more. z root front, s half span, r root, t tip, w sweep of the leading edge
function fins(z,R,s,r,t,w,c,{n=4,rot=45,th=.012}={}){const o=[];for(let i=0;i<n;i++){const a=(rot+i*360/n)*D,P=[[R*.92,z],[s,z+w],[s,z+w+t],[R*.92,z+r]],h=th/2,e=th*.18,v=[],q=(x,k)=>[x[0],k,x[1]],T4=(A,B,Cc,D4)=>v.push(...A,...B,...Cc,...A,...Cc,...D4),U=[q(P[0],h),q(P[1],e),q(P[2],e),q(P[3],h)],L=U.map(p=>[p[0],-p[1],p[2]]);T4(U[0],U[3],U[2],U[1]);T4(L[0],L[1],L[2],L[3]);for(let k=0;k<4;k++){const m=(k+1)%4;T4(U[k],U[m],L[m],L[k])}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(v.length/3*2),2));g.computeVertexNormals();g.rotateZ(a);o.push(tint(g,c))}return o}
const grid=(z,R,c)=>{const o=[];for(let i=0;i<4;i++){const a=(45+i*90)*D,g=[];for(let k=-3;k<=3;k++)g.push(prim(new T.BoxGeometry(.30,.004,.05),R+.17,k*.034,z));for(let k=0;k<=5;k++)g.push(prim(new T.BoxGeometry(.004,.21,.05),R+.03+k*.058,0,z));const m=merge(g);m.rotateZ(a);o.push(tint(m,c))}return o};
const band=(R,z,w,c)=>lathe([[R*1.006,z],[R*1.006,z+w]],c);
const body=(R,L,nose,nl,c,o={})=>{const n=nose==='og'?og(R,nl):nose==='con'?[[0,0],[R,nl]]:nose==='dome'?og(R,nl,6).map(q=>q):[[0,0],[R,0]],t=o.boat?[[R,L-o.boat],[o.br||R*.72,L]]:[[R,L]];return[lathe([...n,...t,[(o.br||R)*.72,L],[(o.br||R)*.62,L-.06],[0,L-.06]],c)]};
// a missile from a line of numbers
function missile(d,L,{c=C.lg,nose='og',nl=.45,seek,cn,tl,mid,strake,bands=[],pipe}){const R=d/2,o=body(R,L,nose,nl,c);if(seek)o.push(lathe([...og(R*.80,.06,5,-.012),[R*.82,.07],[R*1.003,.075],[R*1.003,.10]],C.gl));for(const f of[cn,mid,tl])if(f)o.push(...fins(f[0]*L,R,R+f[1],f[2],f[3],f[4],f[5]||c));if(strake)o.push(...fins(strake[0]*L,R,R+strake[1],strake[2],strake[2]*.96,.10,c));for(const[z,w,k]of bands)o.push(band(R,z*L,w,k));if(pipe)for(const a of[-1,1])o.push(tint(prim(new T.BoxGeometry(.05,.05,L*.5),a*(R+.02),0,L*.62),c));o.push(lathe([[R*.62,L-.05],[R*.5,L-.02],[0,L-.02]],C.dk));return o}
const HE=[.22,.05,C.ye],RM=[.5,.05,C.br];
const S={
 aim9m:w=>missile(w.d,w.L,{c:C.lg,nl:.16,nose:'dome',seek:1,cn:[.13,.215,.30,.06,.20,C.st],tl:[.78,.25,.56,.40,.20],bands:[[.30,.04,C.ye],[.50,.04,C.br]]}),
 aim9x:w=>missile(w.d,w.L,{c:C.gr,nl:.16,nose:'dome',seek:1,cn:[.15,.09,.20,.08,.10,C.st],tl:[.86,.16,.30,.18,.10],bands:[[.30,.04,C.ye],[.50,.04,C.br]]}),
 aim120:w=>missile(w.d,w.L,{c:C.lg,nl:.62,mid:[.50,.155,.42,.04,.36],tl:[.86,.155,.34,.15,.16],bands:[[.32,.05,C.ye],[.58,.05,C.br]]}),
 aim7:w=>missile(w.d,w.L,{c:C.wh,nl:.60,mid:[.40,.41,.44,.02,.40],tl:[.86,.31,.38,.02,.34],bands:[[.31,.05,C.ye],[.62,.05,C.br]]}),
 r33:w=>missile(w.d,w.L,{c:C.wh,nl:1.0,mid:[.50,.30,1.10,.42,.60],tl:[.88,.26,.42,.26,.12],bands:[[.32,.05,C.dk],[.70,.05,C.dk]]}),
 r37:w=>missile(w.d,w.L,{c:C.lg,nl:1.1,mid:[.48,.20,1.35,.34,.95],tl:[.88,.30,.44,.26,.16],bands:[[.34,.05,C.dk]]}),
 ember:w=>[...missile(w.d,w.L,{c:'#23262b',nose:'con',nl:1.25,mid:[.36,.075,1.55,1.30,.30,'#33373d'],tl:[.84,.20,.46,.20,.26,'#33373d'],bands:[[.40,.03,'#ff6a1f'],[.80,.025,'#ff6a1f']]}),lathe([[0,0],[.018,.09]],'#c9b38a',10)],
 shard:w=>S.star({...w}).map(g=>{g.scale(.43,.43,.43);return g}),
 star:w=>{const Z=[[0,.012,.010,.008],[.5,.085,.055,.03],[1.6,.24,.135,.07],[2.9,.40,.20,.11],[3.45,.45,.22,.13]],o=[],R=Z.map(([z,a,t,b])=>[[-a,0],[-a*.42,t],[a*.42,t],[a,0],[a*.42,-b],[-a*.42,-b]].map(p=>[p[0],p[1],z])),v=[];for(let i=0;i<Z.length-1;i++)for(let k=0;k<6;k++){const n=(k+1)%6,A=R[i][k],B=R[i+1][k],Q=R[i][n],E=R[i+1][n];v.push(...A,...Q,...B,...Q,...E,...B)}const l=R[Z.length-1];for(let k=1;k<5;k++)v.push(...l[0],...l[k],...l[k+1]);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(v.length/3*2),2));g.computeVertexNormals();o.push(tint(g,'#1f2227'),lathe([[.20,3.42],[.245,3.5],[.245,4.30],[.20,4.42],[.14,4.5],[0,4.42]],'#3a3f46',18),lathe([[.248,3.62],[.248,3.68]],'#ff6a1f',18),...fins(3.0,.10,.36,.50,.22,.32,'#33373d',{n:3,rot:90}));return o},
 aim54:w=>missile(w.d,w.L,{c:C.wh,nl:.95,mid:[.46,.28,1.35,.30,1.02],tl:[.88,.28,.40,.22,.16],bands:[[.34,.06,C.ye],[.60,.06,C.br]]}),
 r73:w=>missile(w.d,w.L,{c:C.wh,nl:.24,nose:'dome',seek:1,cn:[.06,.10,.10,.05,.05],mid:[.14,.17,.24,.08,.16],tl:[.80,.17,.48,.32,.16],bands:[[.34,.04,C.dk]]}),
 r77:w=>[...missile(w.d,w.L,{c:C.wh,nl:.52,mid:[.40,.11,1.10,1.0,.10],bands:[[.32,.05,C.dk]]}),...grid(w.L-.28,w.d/2,C.st)],
 r27:w=>missile(w.d,w.L,{c:C.wh,nl:.58,cn:[.20,.10,.12,.10,.04],mid:[.38,.38,.30,.62,-.10],tl:[.84,.28,.46,.20,.26],bands:[[.30,.05,C.dk]]}),
 iris:w=>missile(w.d,w.L,{c:C.gr,nl:.16,nose:'dome',seek:1,mid:[.44,.10,.95,.85,.10],tl:[.86,.16,.26,.14,.12],bands:[[.28,.04,C.ye]]}),
 asraam:w=>missile(w.d,w.L,{c:C.gr,nl:.24,nose:'dome',seek:1,tl:[.86,.15,.28,.16,.12],bands:[[.30,.04,C.ye],[.52,.04,C.br]]}),
 meteor:w=>missile(w.d,w.L,{c:C.gr,nl:.62,tl:[.86,.20,.34,.18,.14],pipe:1,bands:[[.32,.05,C.ye]]}),
 mica:w=>missile(w.d,w.L,{c:C.wh,nl:.24,nose:'dome',seek:1,strake:[.42,.09,1.15],cn:[.20,.07,.12,.05,.06],tl:[.86,.16,.30,.16,.14]}),
 micaem:w=>missile(w.d,w.L,{c:C.wh,nl:.46,strake:[.42,.09,1.15],cn:[.20,.07,.12,.05,.06],tl:[.86,.16,.30,.16,.14]}),
 derby:w=>missile(w.d,w.L,{c:C.wh,nl:.50,cn:[.22,.14,.18,.06,.10],mid:[.46,.18,.36,.10,.24],tl:[.86,.20,.32,.16,.14]}),
 agm65:w=>[...missile(w.d,w.L,{c:C.ol,nl:.24,nose:'dome',tl:[.90,.20,.18,.14,.04],mid:[.36,.21,1.32,.52,.78],bands:[[.30,.05,C.ye]]}),lathe([...og(w.d*.40,.10,6,-.005),[w.d*.42,.12]],C.gl)],
 kh29:w=>missile(w.d,w.L,{c:C.wh,nl:.55,cn:[.12,.16,.24,.12,.10],mid:[.46,.36,1.25,.40,.80],tl:[.88,.24,.30,.22,.06],bands:[[.30,.06,C.dk]]}),
 kh38:w=>missile(w.d,w.L,{c:C.wh,nl:.62,mid:[.40,.18,1.4,1.1,.24],tl:[.88,.24,.34,.18,.14]}),
 mite:w=>missile(w.d,w.L,{c:'#23262b',nl:.12,nose:'dome',tl:[.40,.07,.06,.05,.03],bands:[[.10,.02,'#ff6a1f']]}),
 sting:w=>missile(w.d,w.L,{c:'#23262b',nl:.12,nose:'dome',tl:[.40,.07,.06,.05,.03],bands:[[.10,.02,'#5dd6ff']]}),
 brim:w=>missile(w.d,w.L,{c:C.ol,nl:.18,nose:'dome',cn:[.18,.08,.10,.08,.02],tl:[.82,.09,.24,.20,.04],bands:[[.32,.04,C.ye]]}),
 jassm:w=>{const o=[lathe([[0,0],[.10,.10],[.20,.45],[.245,1.0],[.245,3.4],[.17,4.2],[0,4.24]],C.gr,8)];for(const g of o)g.scale(1.12,.86,1);o.push(...fins(3.72,.17,.62,.34,.20,.16,C.gr,{n:1,rot:90}));for(const s of[0,180])o.push(tint((()=>{const g=new T.BoxGeometry(1.15,.02,.30).toNonIndexed();g.translate(.64,.10,0);g.rotateY(s?-.34:.34);g.rotateY(s*D);g.translate(0,0,2.0);return g})(),C.gr));o.push(tint(prim(new T.BoxGeometry(.26,.12,.5),0,-.20,3.2),C.dk));return o},
 bomb:(w,c=C.od,{hd,lug=1,tailS=1}={})=>{const R=w.d/2,L=w.L,o=[lathe([[0,0],[R*.22,L*.03],[R*.66,L*.16],[R*.94,L*.30],[R,L*.40],[R*.96,L*.56],[R*.72,L*.70],[R*.46,L*.80],[R*.40,L*(hd?.98:.96)],[0,L*(hd?.98:.96)]],c),band(R*.80,L*.215,.045,C.ye)];o.push(...fins(L*.74,R*.42,R*1.40*tailS,L*.24,L*.17,L*.07,c));if(hd)for(let i=0;i<4;i++)o.push(tint((()=>{const g=new T.BoxGeometry(R*1.1,.018,L*(hd>1?.38:.30)).toNonIndexed();if(hd>1){g.translate(0,0,L*.19);g.rotateX(-1.18);g.translate(0,R*.62,L*.70)}else g.translate(0,R*.62,L*.84);g.rotateZ(i*90*D);return g})(),C.tan));if(lug)for(const z of[.40,.52])o.push(tint(prim(new T.BoxGeometry(.03,.06,.06),0,R+.015,L*z),C.st));return o},
 lgb:(w,c=C.od)=>{const R=w.d/2,L=w.L;const o=[lathe([[0,.02],[.055,.03],[.075,.10],[.075,.34],[.10,.42],[R*.80,.74],[R*.97,L*.34],[R,L*.42],[R*.95,L*.56],[R*.72,L*.68],[R*.5,L*.76],[R*.46,L-.02],[0,L-.02]],c),lathe([...og(.07,.05,5,-.01),[.076,.06]],C.gl),lathe([[.135,.0],[.145,.09],[.135,.09],[.128,.0]],C.st),band(R*.84,.80,.05,C.ye)];o.push(...fins(.42,.10,.10+R*.95,.26,.16,.16,C.ol));o.push(...fins(L*.72,R*.48,R*2.35,L*.26,L*.17,L*.10,C.ol));return o},
 gps:(w,c=C.gr)=>{const R=w.d/2,L=w.L,o=[lathe([[0,0],[R*.24,L*.02],[R*.68,L*.14],[R*.95,L*.28],[R,L*.38],[R*.97,L*.56],[R*.86,L*.66],[R*.70,L*.76],[R*.60,L-.02],[0,L-.02]],c),band(R*.84,L*.21,.05,C.ye)];o.push(...fins(L*.34,R,R*1.30,L*.26,L*.24,.03,c));o.push(...fins(L*.80,R*.62,R*1.75,L*.19,L*.13,L*.05,c));return o},
 pod:(w,c=C.wh)=>{const R=w.d/2,L=w.L,o=[lathe([[R*.86,0],[R,.05],[R,L*.86],[R*.80,L],[R*.55,L],[0,L]],c),lathe([[0,.03],[R*.88,.03]],C.st)];const n=w.n1,ring=n>19?[[1,0],[6,.36],[13,.74]]:[[1,0],[6,.38],[12,.74]];for(const[k,q]of ring)for(let i=0;i<k;i++){const a=i/k*6.2832;o.push(tint(prim(new T.CircleGeometry(R*.115,12).rotateY(Math.PI),Math.cos(a)*R*q,Math.sin(a)*R*q,.024),C.dk),tint(prim(new T.ConeGeometry(R*.075,.10,10).rotateX(-Math.PI/2),Math.cos(a)*R*q,Math.sin(a)*R*q,.02),C.st))}for(const z of[.25,.7])o.push(band(R*1.004,L*z,.03,C.st));return o},
 rocket:w=>[lathe([[0,0],[w.rd*.28,.05],[w.rd*.5,.26],[w.rd*.5,w.rL],[0,w.rL]],C.ol,10),...fins(w.rL-.20,w.rd*.5,w.rd*1.7,.18,.12,.05,C.st)],
};
const ALIAS={r74:'r73',pl10:'aim9x',pl15:'aim120'};
const cache={};
// weapon geometry with its nose at -z and its middle at the origin
export function weaponGeo(id,part){const k=id+(part||'');if(cache[k])return cache[k];const w=W[id];let l;if(part==='rocket')l=S.rocket(w);else if(w.k==='rkt')l=S.pod(w,id==='s8'?C.bl:C.wh);else if(w.k==='lgb')l=S.lgb(w);else if(id==='aasm'){l=missile(w.d,w.L,{c:C.gr,nl:.34,nose:'dome',cn:[.16,.17,.16,.10,.06],tl:[.72,.30,.46,.30,.16],bands:[[.34,.05,C.ye]]})}else if(w.k==='gps')l=S.gps(w,id==='gbu39'?C.gr:/^kab/.test(id)?C.wh:C.ol);else if(w.k==='dumb'||w.k==='hd')l=S.bomb(w,/^fab/.test(id)?C.gr:C.od,{hd:w.k==='hd'?part==='open'?2:1:0});else l=S[ALIAS[id]||id](w);
  const g=mergeC(l.map(x=>x.index?x.toNonIndexed():x));g.translate(0,0,-(part==='rocket'?w.rL:w.L)/2);g.computeBoundingSphere();return cache[k]=g}
let MAT=null;export const ordMat=()=>MAT||(MAT=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.18,side:T.DoubleSide}));
let PM=null;const pylMat=()=>PM||(PM=new T.MeshStandardMaterial({color:'#9aa1a6',roughness:.5,metalness:.25}));
const pylon=(h,l=1.9)=>{const s=new T.Shape();s.moveTo(-l*.5,h+.10);s.lineTo(-l*.34,0);s.lineTo(l*.42,0);s.lineTo(l*.5,h+.10);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.09,bevelEnabled:true,bevelSize:.012,bevelThickness:.02,bevelSegments:2}).toNonIndexed();g.translate(0,0,-.045);g.rotateY(-Math.PI/2);return g};
const rack=l=>merge([prim(new T.BoxGeometry(.10,.10,l)),prim(new T.ConeGeometry(.06,.3,10).rotateX(-Math.PI/2),0,0,-l/2-.13)]);
// where each weapon of a multiple rack hangs, seen from the front: x, y in weapon radii, z along the rack
const place=(n,r,rows)=>{if(rows){const o=[];for(let i=0;i<Math.min(n,8);i++)o.push([(i%2?1:-1)*r*1.12,-Math.floor(i%4/2)*r*2.3,(Math.floor(i/4)-.5)*3.2]);return o}if(n===1)return[[0,0,0]];if(n===2)return[[-r*1.18,-.02,0],[r*1.18,-.02,0]];if(n===3)return[[0,-r*1.25,0],[-r*1.35,r*.15,0],[r*1.35,r*.15,0]];return[[-r*1.15,-r*1.2,-.95],[r*1.15,-r*1.2,-.95],[-r*1.15,-r*1.2,.95],[r*1.15,-r*1.2,.95]].slice(0,n)};
const YC={};
// how low the airframe reaches at a point: a ray from below, with the gear up so no door or wheel is in the way
export function hanger(root){let L=null;const u=root.userData,ray=new T.Raycaster();return(x,z)=>{if(!L){u.update({e:0,a:0,r:0,flap:0,gear:0,legs:[0,0,0],brake:0,sweep:0,ab:0,thr:0,t:0,g:1,aoa:0});root.updateMatrixWorld(true);const no=new Set([...(u.gearM||[]),...(u.glassM||[])]);L=[];root.traverseVisible(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial&&!no.has(o)&&!o.userData.nowreck)L.push(o)})}
  const o=root.position;let y=-.6,b=9e9;for(const dx of[0,.02]){ray.set(V(o.x+x+dx,o.y-12,o.z+z),V(0,1,0));const h=ray.intersectObjects(L,false)[0];if(h&&h.distance<b){b=h.distance;y=h.point.y-o.y}}return y}}
// hang a loadout on an aircraft. zo turns model z into the aircraft's own z. Returns every weapon in release order
export function arm(root,id,load,zo,hang){const L=LOAD[id],u=root.userData;if(u.ord){u.ord.g.parent?.remove(u.ord.g);u.ord=null}if(!L)return null;const g=new T.Group();g.name='ord';root.add(g);const slots=[],mt=ordMat();L.st.forEach((t,i)=>{if(t.y==null&&YC[id+i]==null)YC[id+i]=hang(t.x,t.z+zo)});
  L.st.forEach((t,i)=>{const p=parse(load[i]);if(!p)return;const w=p.w,r=w.d/2,z=t.z+zo;const y0=t.y!=null?t.y:(YC[id+i]??(YC[id+i]=hang(t.x,z))),pos=place(p.n,r,t.rows);
    for(const zz of t.two?[0,t.two]:[0])for(const sd of t.x?[-1,1]:[1]){const x=t.x*sd,base=new T.Group();base.position.set(x,y0,z+zz);g.add(base);let y=0;const q=t.bay?null:t.tip?'tip':t.semi?'semi':'wing';
      if(q==='wing'){if(t.pyl){const m=new T.Mesh(pylon(t.pyl,Math.min(2.4,w.L*.72)),pylMat());m.position.y=-t.pyl;m.castShadow=true;base.add(m);y-=t.pyl}if(p.n>1&&!t.rows){const m=new T.Mesh(rack(Math.min(1.8,w.L*.7)),pylMat());m.position.y=y-.05;m.castShadow=true;base.add(m);y-=p.n===3?.10+r*.5:.10}else if(t.rail||w.k==='ir'){const m=new T.Mesh(new T.BoxGeometry(.07,.09,Math.min(2.3,w.L*.8)),pylMat());m.position.y=y-.045;base.add(m);y-=.09}}
      let yy=q==='tip'?y0:0;const n=t.rows?Math.min(p.n,8):p.n;for(let k=0;k<p.n;k++){const o=pos[k%n],m=new T.Mesh(weaponGeo(w.id),mt);m.castShadow=!t.bay;m.receiveShadow=true;m.position.set(q==='tip'?sd*(r+.04):o[0],q==='tip'?0:q==='semi'?-r*.62:y-r-.015+o[1],o[2]);m.visible=!t.bay&&k<n;base.add(m);slots.push({w,m,st:i,side:t.x?sd:0,bay:!!t.bay,tip:q==='tip',rail:q==='tip'||!!t.rail||w.k==='ir'&&!t.bay,k,show:k<n&&!t.hid,sb:!!t.side,dn:!!t.dn,arm:Math.abs(x),wing:Math.abs(x)>half(u)*.55,b:base,by:base.position.y,on:true})}}});
  // left, right, left, right, one station at a time
  const ord=[];const by=new Map();for(const s of slots){const k=s.st+'|'+s.side;(by.get(k)||by.set(k,[]).get(k)).push(s)}const A=[...by.values()].sort((a,b)=>a[0].st-b[0].st||a[0].side-b[0].side);for(let st=0;st<L.st.length;st++){const P=A.filter(a=>a[0].st===st);let more=true;for(let k=0;more;k++){more=false;for(const a of P)if(a[k]){ord.push(a[k]);more=true}}}
  if(L.gun&&L.pod){const m=new T.Mesh(mergeC([lathe([[0,0],[.12,.12],[.22,.6],[.25,1.2],[.24,2.6],[.10,3.5],[0,3.5]],'#8f969a'),tint(prim(new T.CylinderGeometry(.045,.045,.5,12).rotateX(Math.PI/2),0,-.08,-.12),C.dk)]),mt);m.position.set(0,YC[id+'pod']??(YC[id+'pod']=hang(0,1.0+zo)),-.55+zo);m.position.y-=.20;m.castShadow=true;g.add(m)}
  return u.ord={g,slots:ord,bays:ord.filter(s=>s.bay)}}
const half=u=>u.wing?.x||6;
export function massOf(load,id){const L=LOAD[id];if(!L)return 0;let m=0;L.st.forEach((t,i)=>{const p=parse(load[i]);if(p)m+=p.w.m*p.n*sides(t)});return m}
export function countOf(load,id){const o=new Map();LOAD[id]?.st.forEach((t,i)=>{const p=parse(load[i]);if(p)o.set(p.w.id,(o.get(p.w.id)||0)+p.n*sides(t))});return o}
