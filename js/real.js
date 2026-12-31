// Real aircraft models. Geometry, hinges and liveries come from the FlightGear community (see licences/CREDITS.txt).
// Each .bin file holds quantised meshes plus the animation tables of the original model.
import * as T from 'three';
import {SHAPES} from './shapes.js';
import {glow,HAS_CHUTE} from './models.js';
import {Plume} from './plume.js';
import {rig,RIG} from './rig.js';
import {rollers} from './wheels.js';
import {HOOK,buildHook} from './hook.js';
import {zenithMat,ghostMat,SER,SU} from './zenith.js';
import {buildFleet,FLEET} from './fleet.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),D=Math.PI/180,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// per aircraft: eye = pilot's eye in the model's own metres, main = main wheel [half track, bottom y, z], nose = nose wheel z,
// noz = flame points [x, y, z, radius, squash], half = half span, m = distance from centre of gravity back to the main wheels
export const REAL={
 f35:{alb:0.55,eye:[0,1.15,-4.95],main:[2.07,-2.0,1.75],nose:-3.76,noz:[[0,.22,6.08,.46]],core:1.3,m:1.35,tilt:1,rough:.62},
 f22:{alb:0.75,eye:[0,.33,-5.25],main:[1.55,-2.65,2.40],nose:-3.67,noz:[[.65,-.84,7.1,.54,.42],[-.65,-.84,7.1,.54,.42]],cr:.98,m:1.2,rough:.5,metal:.35,tint:'#9a7a3a'},
 f18:{alb:0.62,eye:[0,1.2,-3.75],main:[1.55,-1.78,2.25],nose:-3.1,noz:[[.52,.06,7.32,.42],[-.52,.06,7.32,.42]],m:.95},
 f16:{cut:/aim-9l|catm-9l|an-t-17/,alb:0.78,eye:[0,.90,-4.05],main:[1.2,-1.85,.56],nose:-3.02,noz:[[0,0,4.62,.46]],m:.62,tint:'#8f7a42'},
 f15:{alb:0.72,eye:[0,1.42,-5.12],main:[1.54,-2.15,1.99],nose:-3.29,noz:[[.705,.065,8.25,.50],[-.705,.065,8.25,.50]],can:[[.705,.065,6.2,7.34,.66,.625],[-.705,.065,6.2,7.34,.66,.625]],m:.95},
 f14:{eye:[0,.43,-5.28],main:[2.47,-3.4,2.34],nose:-4.58,noz:[[1.48,-1.24,8.40,.47],[-1.48,-1.24,8.40,.47]],can:[[1.48,-1.24,6.9,7.86,.68,.60],[-1.48,-1.24,6.9,7.86,.68,.60]],m:1.0},
 a10:{alb:0.75,eye:[0,1.50,3.0],main:[2.68,-2.41,8.18],nose:2.86,noz:[[1.47,1.16,12.72,.47],[-1.47,1.16,12.72,.47]],m:.75,dry:1,core:1.5,cr:.96,whl:{ground:-.7,mainZ:6.2,noseZ:1.3}},
 f117:{eye:[0,2.0,0],main:[2.2,-1.75,6.95],nose:.33,noz:[],hz:[[1.75,.36,10.3],[-1.75,.36,10.3]],m:1.0,rough:.8,metal:.1},
 b2:{eye:[-.4,.57,3.5],main:[5.85,-2.55,11.92],nose:1.24,noz:[],hz:[[4.0,.2,15.8],[-4.0,.2,15.8]],m:1.3,rough:.75,flex:.30},
 b1:{eye:[-.53,1.15,7.12],main:[1.9,-4.36,26.26],nose:9.01,noz:[[4.16,-1.68,33.80,.53],[2.53,-1.68,33.80,.53],[-4.11,-1.68,33.80,.53],[-2.49,-1.68,33.80,.53]],m:2.0,rough:.7,flex:.25},
 b52:{eye:[-.62,1.53,3.1],main:[1.2,-3.01,28.3],nose:13.4,noz:[],hz:[[10.35,0,20],[-10.35,0,20],[18.15,-.25,26],[-18.15,-.25,26]],m:7.8,flex:.62,wg:4.4,whl:{rim:[.42,.43,.44]}},
 sr71:{eye:[0,1.44,-13.4],main:[2.54,-1.55,1.6],nose:-9.0,noz:[[4.13,.71,9.34,.66],[-4.13,.71,9.34,.66]],m:1.35,rough:.66,metal:.35,whl:{rim:[.34,.34,.35],tyre:[.16,.16,.17]}},
 su37:{alb:0.9,eye:[0,1.45,5.02],main:[1.89,-2.52,13.22],nose:7.58,noz:[[1.15,-.2,19.9,.36],[-1.15,-.2,19.9,.36]],fl:1.35,m:1.05,tv:['diag',15]},
 su30:{hide:/27gears|^none$/,eye:[0,1.42,5.3],main:[2.18,-2.52,13.63],nose:7.82,noz:[[1.22,-.19,19.12,.47],[-1.22,-.19,19.12,.47]],m:1.05},
 su57:{eye:[0,.60,5.0],main:[2.74,-2.4,13.26],nose:7.09,noz:[[1.61,.13,18.85,.42],[-1.61,.13,18.85,.42]],fl:1.1,m:1.1,tv:['diag',16],rough:.6},
 mig29:{alb:0.7,eye:[0,1.2,4.75],main:[1.61,-1.74,9.83],nose:6.28,noz:[[.97,-.18,14.63,.42],[-.97,-.18,14.63,.42]],m:.8},
 b738:{eye:[-.5,1.25,-17.1],main:[2.88,-3.07,.28],nose:-15.5,noz:[],hz:[[4.85,-1.3,-.1],[-4.85,-1.3,-.1]],m:1.1,flex:.32,air:1},
 b748:{eye:[-.53,3.65,-28.5],main:[4.6,-5.66,3.71],nose:-26.1,noz:[],hz:[[21.15,-1.35,6.5],[-21.15,-1.35,6.5],[12,-2.45,-2.1],[-12,-2.45,-2.1]],m:2.1,flex:.85,air:1},
 b788:{eye:[-.55,2.25,-23.3],main:[4.7,-4.41,2.2],nose:-20.77,noz:[],hz:[[9.7,-.8,-.6],[-9.7,-.8,-.6]],m:1.6,flex:1.05,air:1},
 a388:{eye:[-.55,-1.72,-19.7],main:[4.6,-8.7,12.7],nose:-17.89,noz:[],hz:[[26,-5,14],[-26,-5,14],[15.3,-5.5,6.6],[-15.3,-5.5,6.6]],m:2.1,flex:.95,air:1},
 b77w:{eye:[-.55,.86,-27.9],main:[5.63,-5.75,6.38],nose:-24.29,noz:[],hz:[[9.9,-3,2.7],[-9.9,-3,2.7]],m:2.2,flex:.9,air:1},
 a20n:{eye:[-.52,2.55,-14.1],main:[3.79,-2.82,1.45],nose:-11.36,noz:[],hz:[[5.8,-.45,.3],[-5.8,-.45,.3]],m:.95,flex:.30,air:1},
 a359:{eye:[-.55,3.05,-29.6],main:[5.4,-4.47,.75],nose:-28.14,noz:[],hz:[[10.4,-.7,-2.8],[-10.4,-.7,-2.8]],m:1.9,flex:1.05,air:1},
 conc:{eye:[-.36,1.5,8.3],main:[3.74,-4.08,36.78],nose:19.18,noz:[[6.12,-.95,47.2,.46],[4.76,-.85,47.2,.46],[-6.12,-.95,47.2,.46],[-4.76,-.85,47.2,.46]],core:1.4,m:1.25,flex:.05,air:1},
 mig31:{alb:.95,eye:[0,3.05,-1.72],main:[1.6,-1.07,4.95],nose:-2.3,noz:[[.78,1.5,13.5,.55],[-.78,1.5,13.5,.55]],m:.75},
 x43:{eye:[0,.42,1.2],main:[.25,-.40,2.9],nose:.6,noz:[[0,-.06,14.2,.46],[0,-.16,3.05,.16]],core:3,m:.75,rough:.6,metal:.25},
 x15:{eye:[0,.68,-6.42],main:[1.43,-1.93,4.4],nose:-7.89,noz:[[0,-.03,5.85,.42]],core:3.2,m:3.6,rough:.62,metal:.3},
 srp:{eye:[0,.60,-4.05],main:[1.36,-2.30,4.45],nose:-4.86,noz:[[1.16,.68,12.0,.57],[-1.16,.68,12.0,.57]],core:0,fl:1.0,m:1.05,flex:.05,ports:[[.66,-.44,-4.02,.25],[-.66,-.44,-4.02,.25],[2.02,-.58,6.75,.33],[-2.02,-.58,6.75,.33]]},
 eqx:{eye:[0,.40,-3.05],main:[.98,-1.62,1.25],nose:-3.4,noz:[[0,0,4.90,.43]],core:0,fl:.95,m:.72,flex:0,pz:[1.05,.80,.05,1.6]},
 cos:{eye:[0,.84,-.13],main:[.14,-1.06,.10],nose:-.14,noz:[],hz:[[0,.2,.2,.05]],core:0,m:.10,flex:0,pz:[.17,.13,.012,14],size:[3.1,.9]},
 coh:{eye:[0,.84,-.13],main:[.16,-1.06,.10],nose:-.14,noz:[],hz:[[0,.2,.2,.06]],core:0,m:.10,flex:0,pz:[.19,.15,.013,14],size:[3.2,.95]},
 cog:{eye:[0,.84,-.13],main:[.13,-1.06,.10],nose:-.14,noz:[],hz:[[0,.2,.2,.05]],core:0,m:.10,flex:0,pz:[.15,.12,.010,14],size:[3.1,.9]},
 umb:{eye:[0,.75,-8.6],main:[5.6,-4.05,1.35],nose:-8.1,noz:[[3.3,.98,5.2,1.0,.22],[-3.3,.98,5.2,1.0,.22]],core:0,fl:.75,m:2.2,flex:.10,pz:[3.1,2.3,.13,.55],ports:[[1.9,-1.5,-6.6,.62],[-1.9,-1.5,-6.6,.62],[7.2,-.8,2.2,.85],[-7.2,-.8,2.2,.85]]},
 apg:{eye:[0,1.05,-10.6],main:[3.0,-2.85,4.6],nose:-10.4,noz:[[0,.98,14.05,.64],[-1.22,.02,14.05,.64],[1.22,.02,14.05,.64]],core:0,fl:1.25,m:1.6,flex:.02,pz:[1.0,.8,.05,.9],ports:[[1.05,-1.1,-7.4,.42],[-1.05,-1.1,-7.4,.42],[3.1,-1.0,7.2,.55],[-3.1,-1.0,7.2,.55]]},
 psc:{eye:[0,.75,-17.6],main:[6.0,-5.2,9.0],nose:-14.6,noz:[[3.35,0,31.6,1.42],[-3.35,0,31.6,1.42]],core:0,fl:1.1,m:4.6,flex:0,pz:[4.2,3.2,.17,.45],ports:[[5.3,-1.1,-14,.78],[-5.3,-1.1,-14,.78],[5.6,-1.4,15,.78],[-5.6,-1.4,15,.78]]},
 typhoon:{alb:0.55,eye:[0,1.33,4.26],main:[1.86,-2.0,9.25],nose:5.97,noz:[[.47,-.08,15.32,.36],[-.47,-.08,15.32,.36]],m:.7}};
// what each animation channel of the source models means in this game. s is the live pose, positive e = nose up, a = roll right, r = nose right
const n=x=>+x||0,noz=s=>s.ab>0?.45+.55*s.ab:clamp(.85-n(s.thr)*1.5,0,.85),spd=s=>n(s.brake),lef=s=>clamp(n(s.aoa)*3+s.flap*.6,0,1);
// a leg starts gently, travels at a steady rate and slows into its lock
const leg=(s,off,i)=>{if(s.legs)return clamp(s.legs[i],0,1)*(1-.82*n(s.leg?.[i]));const x=clamp(s.gear*1.14-off,0,1);return(x+(x*x*(3-2*x)-x)*.65)*(1-.82*n(s.leg?.[i]))};
const rev=s=>n(s.rev),AIL=/^(b738|b748|b788|a388|b77w|a20n|a359|conc|x15)$/;
const fold=(s,i)=>{const x=clamp(n(s.sweep)*1.24-.12*i,0,1);return x*x*(3-2*x)},late=s=>sm(.30,1,n(s.sweep)),door=x=>sm(.0,.16,x);
const PM=[
 // the Zenith: three pairs of wings, ring, turrets, bays, rails
 [/srp-fold-0/,s=>fold(s,0)],[/srp-fold-1/,s=>fold(s,1)],[/srp-fold-2/,s=>fold(s,2)],[/srp-cfold|srp-cant/,late],[/srp-halo/,s=>2.05*sm(.25,1,n(s.sweep))],[/srp-ail-L/,s=>(s.a*22+n(s.flap)*24)*(1-n(s.sweep))+n(s.droop)*8],[/srp-ail-R/,s=>(-s.a*22+n(s.flap)*24)*(1-n(s.sweep))+n(s.droop)*8],
 [/srp-canard-L/,s=>(s.e*16+s.a*7+n(s.brake)*0)*(1-.7*late(s))-n(s.droop)*10],[/srp-canard-R/,s=>(s.e*16-s.a*7)*(1-.7*late(s))-n(s.droop)*10],[/srp-rud-L/,s=>s.r*15+n(s.brake)*10*(1-late(s))],[/srp-rud-R/,s=>s.r*15-n(s.brake)*10*(1-late(s))],[/srp-bodyflap/,s=>-s.e*15+n(s.flap)*10+n(s.droop)*8],[/srp-brake/,s=>n(s.brake)],[/srp-noz/,s=>lerp(n(s.thr)>.02?-9+4*n(s.thr):-3,10,n(s.ab))],
 [/srp-jaw-L/,s=>1.9*n(s.jaw)],[/srp-jaw-R/,s=>-1.9*n(s.jaw)],[/srp-tur-U/,s=>.37*n(s.tu)],[/srp-tur-D/,s=>.37*n(s.td)],[/srp-taz-U/,s=>n(s.tuz)],[/srp-taz-D/,s=>n(s.tdz)],[/srp-tel-U/,s=>n(s.tue)],[/srp-tel-D/,s=>n(s.tde)],[/srp-dwing/,s=>n(s.dw)],
 [/srp-bay/,s=>n(s.bay)],[/srp-sbay/,s=>n(s.sbay)],[/srp-dbay/,s=>n(s.dbay)],[/srp-nd/,s=>door(leg(s,0,2))],[/srp-md/,s=>door(Math.max(leg(s,.06,0),leg(s,.13,1)))],[/srp-leg-0/,s=>1-leg(s,0,2)],[/srp-leg-1/,s=>1-leg(s,.06,0)],[/srp-leg-2/,s=>1-leg(s,.13,1)],[/srp-bog-1/,s=>1-leg(s,.06,0)],[/srp-bog-2/,s=>1-leg(s,.13,1)],[/srp-comp-0/,s=>s.comp?clamp(n(s.comp[2]),0,.4):0],[/srp-comp-1/,s=>s.comp?clamp(n(s.comp[0]),0,.5):0],[/srp-comp-2/,s=>s.comp?clamp(n(s.comp[1]),0,.5):0],[/srp-steer/,s=>n(s.steer)*57*s.gear],
 // the newer aircraft: struts squeeze by the metres the physics gives them, and their own channel names
 [/comp-m\[/,(s,i)=>s.comp?clamp(n(s.comp[i===0?2:i-1]),0,.6):0],[/nose-steer-deg/,s=>n(s.steer)*57*s.gear],[/reverser-pos|(b748|b77w):.*float\[6\]/,rev],[/bucket-deg/,s=>rev(s)*73],
 [/compression-ft/,(s,i)=>s.comp?n(s.comp[i===0?2:i-1])*3.28:0],
 [/(b748|conc):.*gear\[[34]\]\/position-norm/,s=>leg(s,.13,1)],[/b748:.*gear\[2\]\/position-norm/,s=>leg(s,.06,0)],[/conc:.*gear\[5\]\/position/,s=>leg(s,.1,2)],
 [/b738:.*float\[7\]|b738:.*float\[8\]|b788:.*aileron-fbw|a388:.*flight\/aileron/,s=>s.a],[/b738:.*float\[(9|10)\]|elevator-fbw-output$/,s=>-s.e],[/b738:.*float\[11\]/,s=>s.r],[/mig-brake\[1/,s=>Math.max(leg(s,.06,0),n(s.brake))],[/mig-brake\[2/,s=>Math.max(leg(s,.13,1),n(s.brake))],[/mig31:.*right-aileron/,s=>s.a],[/conc-elv-L/,s=>(-s.e*.85+s.a*.5)*16+n(s.droop)*8],[/conc-elv-R/,s=>(-s.e*.85-s.a*.5)*16+n(s.droop)*8],[/rudder-fbw/,s=>-s.r],
 [/spoiler-([1-6])$/,s=>Math.max(spd(s),clamp(-s.a,0,1)*.6)],[/spoiler-\d+$/,s=>Math.max(spd(s),clamp(s.a,0,1)*.6)],[/a359:.*float\[3\]|speedbrake-(norm|cmd-norm)/,spd],
 [/spoilers\/left/,s=>Math.max(spd(s)*50,clamp(-s.a,0,1)*28)],[/spoilers\/right/,s=>Math.max(spd(s)*50,clamp(s.a,0,1)*28)],
 [/left-out-aileron|left-in-aileron/,s=>s.a*22+(/x/.test('')?0:n(s.flap)*6)],[/right-out-aileron|right-in-aileron/,s=>-s.a*22+n(s.flap)*6],[/(left|right)-elevator\/final/,s=>-s.e*24],[/stabilizer\/final/,s=>-n(s.e)*1.5],[/b77w:.*rudder\/final/,s=>s.r*26],
 [/x43-tail-L/,s=>-s.e*14+s.a*9],[/x43-tail-R/,s=>-s.e*14-s.a*9],[/x43-rudder/,s=>s.r*14],[/x43-bfin-0/,s=>s.r*9],[/x43-bfin-1/,s=>-s.e*9-s.a*6],[/x43-bfin-2/,s=>s.e*9-s.a*6],
 [/trim|z-m$|CLalpha|wiper|\/doors\/|door-positions|maingear-steering|gravity/,s=>0],
 [/a388:.*flap-pos-deg/,s=>s.flap*30],[/slat-pos-deg/,s=>clamp(s.flap*1.6,0,1)*20],[/leading-edge-flap/,s=>clamp(s.flap*1.6,0,1)*30],[/positions\/slats/,s=>clamp(s.flap*1.6,0,1)],
 [/a359:.*float\[0\]|b77w:.*float\[0\]/,s=>s.comp?clamp(n(s.comp[2])*2.4,0,1):0],[/a359:.*float\[8\]/,s=>s.comp?clamp(n(s.comp[2])*3,0,2):0],[/a359:.*float\[1\]/,s=>s.comp?clamp(n(s.comp[0])*3,0,2):0],[/a359:.*float\[2\]/,s=>s.comp?clamp(n(s.comp[1])*3,0,2):0],
 [/x15:.*aileron-pos-rad/,s=>s.a*.22],[/x15:.*elevator-pos-rad/,s=>-s.e*.5],[/x15:.*rudder-pos-rad/,s=>-s.r*.13],
 // the legs never move as one: nose first, then left, then right
 [/gear\/gear\[1\]\/position-norm/,s=>leg(s,.06,0)],[/gear\/gear\[2\]\/position-norm/,s=>leg(s,.13,1)],[/gear\/gear(\[\d\])?\/position-norm|sr71:.*float\[0\]/,s=>leg(s,0,2)],
 [/gear\[0\]\/compression-norm|gear\/gear\/compression/,s=>s.comp?clamp(n(s.comp[2])*2.4,0,1):0],[/gear\[(1|3|4)\]\/compression-norm/,s=>s.comp?clamp(n(s.comp[0])*2.4,0,1):0],[/gear\[(2|5)\]\/compression-norm/,s=>s.comp?clamp(n(s.comp[1])*2.4,0,1):0],
 [/compression-m$/,(s,i)=>s.comp?n(s.comp[i===0?2:i===1?0:1]):0],[/compression-adjusted-ft/,s=>s.comp?n(s.comp[2]):0],
 [/caster-angle|typhoon:.*float\[14\]/,s=>n(s.steer)*57*s.gear],[/steering-norm|NWS|f16:.*float\[7\]/,s=>n(s.steer)*s.gear],
 [/tailhook/,s=>n(s.hook)],[/launchbar/,s=>0],[/canopy\/position|canopy-pos|sr71:.*float\[2\]/,s=>n(s.canopy)],
 [/baydoors|bombbay|b1:.*float\[[234]\]/,s=>n(s.bay)],[/mixture/,s=>1-n(s.stovl)],[/nozzle-yaw/,s=>n(s.stovl)>.3?-n(s.r):0],
 [/nozzle-animation/,s=>1],[/engine\[\d\]\/throttle/,s=>n(s.thr)],[/b1:.*n2$/,s=>75+25*noz(s)],[/n2$/,s=>0],
 [/nozzle-pos-norm|f15:.*float\[1[01]\]|typhoon:.*float\[[67]\]|sr71:.*float\[[78]\]/,noz],
 [/f16:.*float\[0\]/,noz],[/AICS\/ramp/,s=>sm(.6,2,n(s.mach))],[/ramp4-position|f15:.*float\[1[23]\]/,s=>clamp((n(s.mach)>1?-4:3)+n(s.aoa)/D*.35,-4,11)],
 [/f14:.*float\[0\]/,s=>.2941+.7059*n(s.sweep)],[/f14:.*float\[1\]/,s=>s.flap],[/f14:.*float\[2\]/,s=>s.sweep>.1?0:s.flap],[/f14:.*float\[3\]/,s=>Math.max(s.flap,s.sweep>.4?0:lef(s)*.7)],
 [/f14:.*float\[4\]/,s=>-s.e+s.a*.4],[/f14:.*float\[5\]/,s=>-s.e-s.a*.4],[/f14:.*float\[6\]|f15:.*float\[(8|9)\]/,s=>0],
 [/f15:.*float\[1\]/,s=>s.r],[/f15:.*float\[2\]/,s=>s.a],[/f15:.*float\[3\]/,s=>-s.a],[/f15:.*float\[4\]/,s=>-s.e+s.a*.3],[/f15:.*float\[5\]/,s=>-s.e-s.a*.3],
 [/f16:.*elevator-pos-norm/,s=>(-s.e+s.a*.25)*.38],[/f16:.*float\[4\]/,s=>(-s.e-s.a*.25)*.38],[/f16:.*float\[5\]/,s=>s.a+s.flap*.9],[/f16:.*float\[6\]/,s=>-s.a+s.flap*.9],
 [/rotors\/main\/blade/,s=>n(s.sweep)],[/controls\/flight\/rudder|rudder-pos-norm/,s=>s.r],[/controls\/flight\/aileron/,s=>s.a],[/controls\/flight\/elevator/,s=>-s.e],
 [/left-rudder-pos-deg/,s=>s.r*24+spd(s)*14],[/right-rudder-pos-deg/,s=>s.r*24-spd(s)*14],[/left-stabilator-pos-deg/,s=>-s.e*22+s.a*6],[/right-stabilator-pos-deg/,s=>-s.e*22-s.a*6],
 [/left-aileron-pos-deg/,s=>s.a*20-spd(s)*20],[/right-aileron-pos-deg/,s=>-s.a*20-spd(s)*20],[/left-flaperon-pos-deg/,s=>s.flap*30+s.a*10+spd(s)*22],[/right-flaperon-pos-deg/,s=>s.flap*30-s.a*10+spd(s)*22],
 [/lef-pos-deg/,s=>lef(s)*25],[/tvc-pos-norm/,s=>n(s.thr)>.02?-s.e*n(s.tvc??1):0],
 [/left-elevon/,s=>-s.e+s.a*.4],[/right-elevon/,s=>-s.e-s.a*.4],[/left-elevator|left-taileron/,s=>-s.e+s.a*.3],[/right-elevator|right-taileron/,s=>-s.e-s.a*.3],[/elevator-pos-norm/,s=>-s.e],
 [/left-aileron-pos-norm/,(s,i,m)=>(m.id==='typhoon'?-s.e*.6:0)+s.a+(m.id==='b1'?0:n(s.droop)*.6)],[/right-aileron-pos-norm/,(s,i,m)=>(m.id==='typhoon'?-s.e*.6:0)-s.a+(m.id==='b1'?0:n(s.droop)*.6)],[/aileron-pos-norm/,s=>s.a],
 [/flap-pos-norm/,s=>s.flap*(1-sm(.04,.16,n(s.sweep)))],[/slat-pos-norm/,lef],[/speedbrake-pos-norm/,spd],[/left.*spoiler/,s=>Math.max(spd(s),clamp(-s.a,0,1)*.7)],[/right.*spoiler/,s=>Math.max(spd(s),clamp(s.a,0,1)*.7)],
 [/mig29:.*gear\[1\]\/wow/,(s,i,m)=>n(m.louv)],[/gear-down/,s=>s.gear>.5?1:0],
 [/wingflexer/,(s,i,m,k)=>(n(s.g??1)-1)*.03*(/tip/.test(k)?1:/outer/.test(k)?.6:/middle/.test(k)?.3:.12)],[/wing-fold/,s=>clamp((n(s.g??1)-1)*-.05,-.4,.15)],[/chute-pos/,s=>n(s.chute)],[/tvL$/,(s,i,m)=>m.tvL],[/tvR$/,(s,i,m)=>m.tvR]];
import LIV from './liveries.js';
export {LIV};
const cache={};
export const hasReal=id=>!!REAL[id];
export function loadReal(id){return cache[id]||(cache[id]=(async()=>{
  if(FLEET[id]){await new Promise(r=>setTimeout(r,0));return buildFleet(id,{leg,door,late,fold})}
const K=await pak(id),b=K.buf(id+'.bin'),dv=new DataView(b),hl=dv.getUint32(4,true),js=JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,hl))),o=8+hl,geo=[];
  for(const p of js.prims){const c=p.n,a=new Uint16Array(b,o+p.o[0],c*4),nn=new Int8Array(b,o+p.o[1],c*4),u=new Uint16Array(b,o+p.o[2],c*2),ix=p.w===4?new Uint32Array(b,o+p.o[3],p.i):new Uint16Array(b,o+p.o[3],p.i),P=new Float32Array(c*3),N=new Float32Array(c*3),U=new Float32Array(c*2),A=new Float32Array(c);
    for(let i=0;i<c;i++){for(let k=0;k<3;k++){P[i*3+k]=a[i*4+k]*p.sc[k]+p.lo[k];N[i*3+k]=nn[i*4+k]/127}A[i]=nn[i*4+3]/127;U[i*2]=u[i*2]*p.us[0]+p.ul[0];U[i*2+1]=u[i*2+1]*p.us[1]+p.ul[1]}
    geo.push({P,N,U,A,ix,p,c})}
  // one mesh per moving part and texture: plain coloured pieces share a mesh through vertex colours
  const bins=new Map(),col=new T.Color();for(const q of geo){const p=q.p,k=[p.c,p.k,p.gl?'g'+p.tr:p.t||''].join('|');(bins.get(k)||bins.set(k,[]).get(k)).push(q)}
  const out=[],pr=[];for(const l of bins.values()){let n=0,m=0;for(const q of l){n+=q.c;m+=q.ix.length}const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),A=new Float32Array(n),C=new Float32Array(n*3),I=n>65535?new Uint32Array(m):new Uint16Array(m);let o=0,j=0;
    for(const q of l){P.set(q.P,o*3);N.set(q.N,o*3);U.set(q.U,o*2);A.set(q.A,o);col.setRGB(...q.p.rgb,T.SRGBColorSpace);for(let i=o;i<o+q.c;i++){C[i*3]=col.r;C[i*3+1]=col.g;C[i*3+2]=col.b}for(let i=0;i<q.ix.length;i++)I[j++]=q.ix[i]+o;o+=q.c}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setAttribute('aoV',new T.BufferAttribute(A,1));g.setAttribute('color',new T.BufferAttribute(C,3));g.setIndex(new T.BufferAttribute(I,1));out.push(g);pr.push({...l[0].p,i:m,rgb:l[0].p.rgb,dark:l.every(q=>Math.max(...q.p.rgb)<.25)})}
  js.prims=pr;geo.length=0;geo.push(...out);rig(id,js,geo);{const q=REAL[id];if(q)rollers(js,geo,{ground:q.main[1],mainZ:q.main[2],noseZ:q.nose,...q.whl})}
  const tx={};await Promise.all(Object.keys(js.tex).flatMap(k=>[[k,1],js.tex[k].n&&Math.max(...js.tex[k].sz)>=512&&[k+'_n',0]].filter(Boolean)).map(async([k,c])=>{tx[k]=await img(K,k,c)}));
  return{id,js,geo,tx}})().catch(e=>{delete cache[id];throw e}))}
const TL=new T.TextureLoader(),img=async(K,k,c)=>{const u=K.url(k+'.webp');if(!u)return null;try{const t=await TL.loadAsync(u);if(c)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}catch{return null}finally{URL.revokeObjectURL(u)}};
// every aircraft is one container file: a small index, then the mesh and its textures
const unz=async u=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
// shape data is stored as zigzag steps in byte planes, which packs far smaller. Put the numbers back
function unplane(u){const dv=new DataView(u.buffer,u.byteOffset),hl=dv.getUint32(4,true),b=8+hl,js=JSON.parse(new TextDecoder().decode(u.subarray(8,b)));
  const pl=(o,c,k,d)=>{const n=c/d,s=u.slice(b+o,b+o+c*k),T=k===1?Uint8Array:k===2?Uint16Array:Uint32Array,q=new T(u.buffer,u.byteOffset+b+o,c);for(let j=0;j<d;j++){let v=0,i=j*n;for(let r=0;r<n;r++,i++){let z=s[i];if(k>1)z|=s[i+c]<<8;if(k>2)z|=s[i+2*c]<<16|s[i+3*c]<<24;v+=z&1?~(z>>>1):z>>>1;q[r*d+j]=v}}};
  for(const p of js.prims){const o=p.o;pl(o[0],p.n*4,2,4);pl(o[1],p.n*4,1,4);pl(o[2],p.n*2,2,2);pl(o[3],p.i,p.w,1)}return u}
export async function pak(n){const r=await fetch(new URL('../jets/'+n+'.bin',import.meta.url));if(!r.ok)throw Error(n+' '+r.status);const b=await r.arrayBuffer(),l=new DataView(b).getUint32(4,true),ix=JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,l))),o=8+l,D={};
  await Promise.all(Object.keys(ix).filter(k=>k.endsWith('.bin')).map(async k=>{const u=new Uint8Array(b,o+ix[k][0],ix[k][1]);if(u[0]===31&&u[1]===139){const q=await unz(u);D[k]=(new DataView(q.buffer).getUint32(0,true)===0x5A455432?unplane(q):q).buffer}}));
  return{has:k=>!!ix[k],buf:k=>D[k]||b.slice(o+ix[k][0],o+ix[k][0]+ix[k][1]),url:k=>ix[k]?URL.createObjectURL(new Blob([new Uint8Array(b,o+ix[k][0],ix[k][1])],{type:'image/webp'})):null}}
// skin: baked contact shading, wing flex, paint schemes that keep every panel line and stencil
const skinShader=(u)=>q=>{Object.assign(q.uniforms,u);
  q.vertexShader='attribute float aoV;varying float vAoV;varying vec3 vOb;uniform float flex,halfW;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAoV=aoV;vOb=position;float fk=clamp((abs(position.x)-halfW*.16)/(halfW*.84),0.,1.2);transformed.y+=flex*fk*fk;');
  q.fragmentShader=`varying float vAoV;varying vec3 vOb;uniform vec3 pA,pB,pC;uniform float pOn,pHard,pShow,pAvg,grime;uniform vec4 cut;
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+q.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  if(cut.w>0.&&distance(vOb,cut.xyz)<cut.w)discard;
  float wear=n3(vOb*vec3(1.7,2.3,.55))*.6+n3(vOb*vec3(7.,9.,1.6))*.4;
  if(pOn>.5){float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));float a=n3(vOb*vec3(.55,.9,.42)+3.),b=n3(vOb*vec3(.5,.8,.36)+11.);if(pHard>.5){vec3 q=vOb*vec3(.9,1.,.55);a=fract(floor(q.x+q.z*.7)*.37+floor(q.z-q.x*.5)*.61);b=fract(a*7.3);}vec3 pc=mix(pA,pB,pHard>.5?step(.52,a):smoothstep(.47,.53,a));pc=mix(pc,pC,pHard>.5?step(.72,b):smoothstep(.60,.66,b));if(pShow>.5){float s=vOb.z*.35-abs(vOb.x);pc=mix(pA,pB,step(.0,sin(s*1.4)-.55));pc=mix(pc,pC,step(.86,sin(s*1.4)));}diffuseColor.rgb=pc*clamp(l/pAvg,.25,1.5);}
  diffuseColor.rgb*=mix(1.,.80+.34*wear,grime);`).replace('#include <normal_fragment_maps>',`#ifdef USE_NORMALMAP_TANGENTSPACE
  {vec3 mN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;if(mN.z>.35){mN.xy*=normalScale;vec3 nn=tbn*mN;if(dot(nn,nn)>1e-4)normal=normalize(nn);}}
#endif`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.82+.42*wear),.05,1.);').replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vAoV;reflectedLight.indirectSpecular*=mix(vAoV*vAoV,1.,.12);reflectedLight.directDiffuse*=mix(.72,1.,vAoV);reflectedLight.directSpecular*=mix(.45,1.,vAoV);')};
// turn the stored animation tables into fast functions
export const comp=(x,id,m)=>{if(typeof x==='number')return()=>x;if(typeof x==='function')return x;if(x.wrap){const w=comp(x.wrap,id,m);return s=>x.f(s,w(s))}if(typeof x==='string'){if(x[0]==='@')return m.key(x);const k=id+':'+x,e=PM.find(p=>p[0].test(k)),i=+(x.match(/\[(\d)\]/)?.[1]??0);return e?s=>e[1](s,i,m,x):()=>0}
  const o=x[0];if(o==='lin'){const f=comp(x[1],id,m),a=x[2],b=x[3];return s=>f(s)*a+b}if(o==='clip'){const f=comp(x[1],id,m);return s=>clamp(f(s),x[2],x[3])}
  if(o==='tab'){const f=comp(x[1],id,m),t=x[2],l=t.length;return s=>{const v=f(s);if(v<=t[0][0])return t[0][1];for(let i=1;i<l;i++)if(v<=t[i][0]){const a=t[i-1],b=t[i];return a[1]+(b[1]-a[1])*(v-a[0])/((b[0]-a[0])||1)}return t[l-1][1]}}
  const f=x.slice(1).map(y=>comp(y,id,m));if(o==='abs')return s=>Math.abs(f[0](s));if(o==='neg')return s=>-f[0](s);if(o==='div')return s=>{const b=f[1]?f[1](s):1;return b?f[0](s)/b:0};return o==='product'?s=>f.reduce((a,g)=>a*g(s),1):o==='sum'?s=>f.reduce((a,g)=>a+g(s),0):o==='difference'?s=>f.slice(1).reduce((a,g)=>a-g(s),f[0](s)):s=>f[0]?f[0](s):0};
// a squadron livery is a set of replacement textures, loaded when it is worn
export async function wearLivery(id,k){const t=await loadReal(id),l=LIV[id]?.[k];if(!l)return;t.livT=t.livT||{};if(!t.livT[k]){const K=t.livK||(t.livK=await pak(id+'-liv')),o={};for(const b in l[1])o[b]=await img(K,l[1][b],1);t.livT[k]=o}}
export function buildReal(tpl,{paint='std',PAINTS=[],stores=true}={}){
  const{id,js,geo,tx}=tpl,R=REAL[id],sh=SHAPES[id],root=new T.Group(),ox=0,oz=-(R.main[2]-R.m),oy=0,body=new T.Group();body.position.set(ox,oy,oz);root.add(body);
  const live={id,tvL:0,tvR:0,louv:0,wd:[0,0,0]},A=js.an.map(a=>({r:a[0]==='r',f:comp(a[1],id,live),ax:V(...a[2]),c:V(...a[3]),v:NaN,M:new T.Matrix4()}));
  // shared chain of hinges as nested groups
  const trie=new Map(),nodes=[],con=id==='srp'||!!tpl.fleet,dro=id==='srp'?new T.Group():null,pzU={matte:id==='umb',value:new T.Vector4(...(R.pz||[1.2,.9,.05,1]))},node=(ch,r=body)=>{let p=r,k=r===body?'':'d';for(const i of ch){k+='/'+i;let g=trie.get(k);if(!g){g=new T.Group();g.matrixAutoUpdate=false;g.userData.a=i;p.add(g);trie.set(k,g);nodes.push(g)}p=g}return p};
  let half=0;for(const g of geo){g.boundingBox||g.computeBoundingBox();half=Math.max(half,g.boundingBox.max.x)}
  const alb=R.alb||1,pt=PAINTS.find(p=>p.id===paint&&p.c),pc=pt?.c||['#fff','#fff','#fff'],skinTex=new Set();{const w={};js.prims.forEach((p,i)=>{if(p.t&&!p.k)w[p.t]=(w[p.t]||0)+p.i});for(const k in w)if(w[k]>Math.max(...Object.values(w))*.12&&!/glass|panel|gear|nozz|engine|wheel|canopy|cockpit/.test(k))skinTex.add(k)}
  const CUT={b738:4,b748:4.5,b788:4.5,a388:5,b77w:4.5,a20n:4,a359:4.5,conc:6,mig31:1.9,x15:1.7,x43:0}[id]||0,cut={value:new T.Vector4(R.eye[0],R.eye[1],R.eye[2],0)};
  const flex={value:0},U=on=>({flex,cut,halfW:{value:half},pA:{value:new T.Color(pc[0])},pB:{value:new T.Color(pc[1])},pC:{value:new T.Color(pc[2])},pOn:{value:on&&pt?.c?1:0},pHard:{value:pt?.hard?1:0},pShow:{value:pt?.show?1:0},pAvg:{value:{f117:.02,b2:.05,sr71:.05,b1:.09,x15:.03,x43:.03}[id]||(R.air?.62:.24*alb)},grime:{value:R.air?.16:on?.85:.35}});
  const mats={},mat=p=>{if(con){const k=[p.t,p.k].join();if(!mats[k]){mats[k]=zenithMat(p,js,tx,flex,{value:half},tpl.fleet?pzU:null);}return mats[k]}const k=[p.t,p.gl,p.tr,p.k,!p.t&&p.dark].join();if(mats[k])return mats[k];const info=js.tex[p.t],liv=tpl.livT?.[String(paint).slice(4)]?.[p.t]||null;let m;
    if(p.gl){m=new T.MeshStandardMaterial({color:R.tint||'#a9bcc4',transparent:true,opacity:R.tint?.34:clamp(1-p.tr,.12,.34),roughness:.03,metalness:.25,envMapIntensity:1.5,depthWrite:false,side:T.FrontSide});m.userData.glass=1}
    else{m=new T.MeshStandardMaterial({color:new T.Color().setScalar(p.k||/pilot|seat|panel|gear|tire|wheel/.test(p.t||'')?1:alb),vertexColors:true,map:liv||tx[p.t]||null,roughness:p.k?.75:R.rough||(R.air?.34:.55),metalness:p.k?.05:R.metal??(R.air?.06:.22),envMapIntensity:.85,side:T.DoubleSide});if(tx[p.t+'_n']&&!p.k){m.normalMap=tx[p.t+'_n'];m.normalScale=new T.Vector2(.55,.55)}
      if(info?.al===1)m.alphaTest=.45;if(info?.al===2){m.transparent=true;m.alphaTest=.02}if(p.k==='i'&&R.air){m.roughness=.12;m.metalness=.4;m.envMapIntensity=1.3}
      const on=skinTex.has(p.t)||(!p.t&&!p.k&&id==='sr71'&&p.dark),u=U(on);m.onBeforeCompile=skinShader(u);m.customProgramCacheKey=()=>'real'}
    return mats[k]=m};
  // the shadow has to bend with the wing, or a loaded wing shades itself
  const dep=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});dep.onBeforeCompile=q=>{q.uniforms.flex=flex;q.uniforms.halfW={value:half};q.vertexShader='uniform float flex,halfW;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fk=clamp((abs(position.x)-halfW*.16)/(halfW*.84),0.,1.2);transformed.y+=flex*fk*fk;')};dep.customProgramCacheKey=()=>'realdepth';mats.dep=dep;
  const whl=[],pil=[],can=[],inn=[],bst=[],canA=new Set(js.an.map((a,i)=>/canopy|"sr71|float\[2\]/.test(JSON.stringify(a[1]))&&(id==='sr71'||/canopy/.test(JSON.stringify(a[1])))?i:-1).filter(i=>i>=0));
  js.prims.forEach((p,i)=>{if(R.cut&&R.cut.test(p.t||''))return;const ch=js.ch[p.c],m=new T.Mesh(geo[i],mat(p));m.castShadow=!p.gl;if(con){const e=/e$/.test(p.k||'');m.receiveShadow=!e;m.castShadow=!e;m.userData.skin=p.t?1:0;m.userData.junk=p.tag?1:0;if(!e&&p.k!=='d')m.customDepthMaterial=dep;if(p.k==='d'||p.k==='de'){node(ch,dro).add(m);return}node(ch).add(m);if(p.k==='g'||p.k==='ge')whl.push(m);return}m.receiveShadow=true;if(p.gl)m.renderOrder=3;else if(js.tex[p.t]?.al!==1)m.customDepthMaterial=dep;node(ch).add(m);if(p.k==='g'||R.hide&&R.hide.test(p.t||'none')&&ch.some(a=>/gear.\[?\d?\]?.position/.test(JSON.stringify(js.an[a][1])||'')))whl.push(m);else if(p.k==='b')bst.push(m);else if(p.k==='p')pil.push(m);else if(p.k==='i')inn.push(m);else if(ch.some(a=>canA.has(a))||p.gl)can.push(m)});
  const vis=l=>({set visible(v){l.forEach(m=>m.visible=v)},get visible(){return l[0]?.visible??true},rotation:{}});
  // engine casing between the airframe and the nozzle where the source model has a gap
  for(const[x,y,z0,z1,r0,r1]of R.can||[]){const pr=[],N=22;for(let i=0;i<=N;i++){const u=i/N,k=i%5===2?.012:0;pr.push(new T.Vector2(r0+(r1-r0)*u-k,z0+(z1-z0)*u))}const m=new T.Mesh(new T.LatheGeometry(pr,48).rotateX(Math.PI/2).scale(1,1,-1).scale(1,1,-1),mats.can||(mats.can=new T.MeshStandardMaterial({color:'#6d655c',roughness:.42,metalness:.85,side:T.DoubleSide})));const nv=m.geometry.attributes.position.count;m.geometry.setAttribute('aoV',new T.BufferAttribute(new Float32Array(nv).fill(1),1));m.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(nv*3).fill(1),3));m.position.set(x,y,0);m.castShadow=m.receiveShadow=true;body.add(m)}
  // tailhook
  let hk=js.hook?{p:[js.hook.p[0],js.hook.p[1],js.hook.p[2]+oz],t:[js.hook.t[0],js.hook.t[1],js.hook.t[2]+oz],max:js.hook.max}:null,hkB=null;if(HOOK[id]?.p){const h=HOOK[id];hkB=buildHook(body,h.p,h.L,h.thin,h.inner);hk={p:[h.p[0],h.p[1],h.p[2]+oz],t:[h.p[0],h.p[1]-.12,h.p[2]+oz+h.L-.04],max:h.max};hkB.set(0)}
  // afterburners
  const flames=[];R.noz.forEach(([x,y,z,r,sq],i)=>{const g=new T.Group();g.position.set(x,y,z);body.add(g);const f=new Plume(id,r,sq||1,i+1,{core:R.core??2.1,cr:R.cr??.90,fl:R.fl}),gl=glow(con?'#8f9cff':'#ff8a44',1);gl.position.z=r*2;g.add(f.g,gl);flames.push({g,f,gl,r,x,m:f.m})});
  const lift=(R.ports||[]).map(([x,y,z,r],i)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.x=Math.PI/2;body.add(g);const f=new Plume(id,r,1,i+9,{core:0,fl:.55});g.add(f.g);return f});
  // small drives that ride on moving parts
  const aux=(js.jets||[]).map((j,i)=>{const g=new T.Group();g.position.set(...j.p);if(j.q)g.rotation.set(...j.q);node(js.ch[j.c]).add(g);const f=new Plume(id,j.r,1,i+21,{core:0,fl:j.fl||.6});g.add(f.g);return{f,w:j.w}});
  // lights
  const L={nav:[glow('#ff2b22',.5),glow('#25ff6a',.5),glow('#ffffff',.4)],strobe:[glow('#ffffff',1.4),glow('#ff3b30',1.2)],land:glow('#fff3d6',1.3)};const B=new T.Box3();for(const m of body.children)if(m.isMesh)B.expandByObject(m);root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root),tip=V(half,0,0);{let by=0,bz=0,c=0;geo.forEach((g,i)=>{const P=g.attributes.position;if(g.boundingBox.max.x>half-.12)for(let j=0;j<P.count;j++)if(P.getX(j)>half-.12){by+=P.getY(j);bz+=P.getZ(j);c++}});tip.set(half,by/(c||1),bz/(c||1)+oz)}
  L.nav[0].position.set(-tip.x,tip.y,tip.z);L.nav[1].position.set(tip.x,tip.y,tip.z);L.nav[2].position.set(0,.3,box.max.z-.1);L.strobe[0].position.set(0,1.6,0);L.strobe[1].position.set(0,-1.2,0);L.land.position.set(0,R.main[1]*.55,R.nose+oz-.3);root.add(...L.nav,...L.strobe,L.land);
  const h=-(R.main[1]+oy),phys={gear:{h,w:R.main[0]*(R.wg||1),m:R.m,n:R.nose+oz},tips:[[tip.x,tip.y,tip.z,'wing'],[-tip.x,tip.y,tip.z,'wing'],[0,(R.noz[0]?.[1]??0)-(R.noz[0]?.[3]??.4)*(R.noz[0]?.[4]??1)-.02,R.noz[0]?R.noz[0][2]+oz+.4:box.max.z-2.5,'tail'],[0,0,box.min.z+.6,'airframe'],[0,Math.max(-1.3,-h*.62),0,'belly'],[0,1.3,-2,'airframe']]};
  const ghost=c=>{const gm=ghostMat();gm.uniforms.flex.value=0;gm.uniforms.near.value=half>15||box.max.z-box.min.z>45?8:2.4;body.traverse(o=>{if(!o.isMesh||o.material.isShaderMaterial&&o.material!==gm&&!o.material.userData.em)return;if(c){if(!o.userData.mt){o.userData.mt=o.material;if(o.material.userData.em)o.visible=false;else o.material=gm}}else if(o.userData.mt){o.material=o.userData.mt;o.visible=true;o.userData.mt=null}})};
  const drone=dro?{g:dro,nodes:nodes.filter(g=>{let q=g;while(q.parent)q=q.parent;return q===dro}),z:7.65+oz,pose(k){for(const g of this.nodes){const a=A[g.userData.a];one(a,a.f({dw:k}));g.matrix.copy(a.M);g.matrixWorldNeedsUpdate=true}}}:null;
  Object.assign(root.userData,{body,nodes,drone,cut:c=>{if(con)ghost(c);else cut.value.w=c?CUT:0},id,phys,real:1,hook:hk,gearM:whl,boostM:bst,glassM:can,pilotM:pil,innerM:inn,eye:V(R.eye[0],R.eye[1],R.eye[2]+oz),canopy:vis(can),pilot:vis(pil),inner:vis(inn),flames,gears:[],L,stores:[],len:R.size?R.size[0]:box.max.z-box.min.z,wing:R.size?V(R.size[1],0,0):tip,nz:box.min.z,noz:(R.noz.length?R.noz:R.hz||[]).map(q=>V(q[0],q[1],q[2]+oz)),oz});
  // drag parachute
  let para=null;if(HAS_CHUTE.includes(id)){para=new T.Group();const n=16,v=[],c=[],ln=[];for(let i=0;i<n;i++)for(let j=0;j<5;j++){const a=i/n*6.2832,b=(i+1)/n*6.2832,t0=.12+j*.26,t1=t0+.26,P=(a,t)=>[Math.cos(a)*Math.sin(t),Math.sin(a)*Math.sin(t),-Math.cos(t)*.75],q=[P(a,t0),P(b,t0),P(b,t1),P(a,t1)];if(j!==3)for(const k of[0,1,2,0,2,3]){v.push(...q[k]);c.push(...(i%2?[.86,.84,.78]:[.80,.30,.14]))}if(j===4)ln.push(...q[3],0,0,-3.4)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();para.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.95})));const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(ln,3));para.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:'#cfcabd'})));para.visible=false;root.add(para)}
  const tm=new T.Matrix4(),q=new T.Quaternion(),ax=V();let lt=0;
  const one=(a,v)=>{q.setFromAxisAngle(a.ax,v*D);a.M.makeRotationFromQuaternion(q);ax.copy(a.c).applyQuaternion(q);a.M.setPosition(a.c.x-ax.x,a.c.y-ax.y,a.c.z-ax.z)};
  const upd=(s,force)=>{for(const a of A){const v=a.f(s);if(v===a.v&&!force){a.ch=false;continue}if(Math.abs(v-a.v)<1e-5){a.ch=false;continue}a.v=v;a.ch=true;if(a.r){q.setFromAxisAngle(a.ax,v*D);a.M.makeRotationFromQuaternion(q);ax.copy(a.c).applyQuaternion(q);a.M.setPosition(a.c.x-ax.x,a.c.y-ax.y,a.c.z-ax.z)}else a.M.makeTranslation(a.ax.x*v,a.ax.y*v,a.ax.z*v)}for(const g of nodes){const a=A[g.userData.a];if(a.ch||force){g.matrix.copy(a.M);g.matrixWorldNeedsUpdate=true}}};
  let bOn=true;root.userData.update=s=>{if(bst.length){const v=s.bst!==0;if(v!==bOn){bOn=v;for(const m of bst)m.visible=v}flames[0].g.visible=v;s={...s,nav:0,strobe:0,land:0}}const dt=clamp(s.t-lt,0,.1);lt=s.t;const gl=s.g??1;flex.value=clamp((gl-(s.sag??(s.gear>.9&&gl<1.2&&s.wow?1.9:0)))*(R.flex||.02),-1.6,2.6);
    if(R.tv){const run=n(s.thr)>.02,k=Math.min(1,dt*9+(dt?0:1)),lim=R.tv[1],w=sd=>run?clamp(-s.e-s.r*sd-s.a*sd*.35,-1,1)*lim*(s.tvc??1):10;live.tvL+=(w(-1)-live.tvL)*k;live.tvR+=(w(1)-live.tvR)*k}
    for(let i=0;i<3;i++)live.wd[i]=(live.wd[i]+(s.whl?s.whl[i]:n(s.roll))*dt)%3e4;s.wd=live.wd;
    if(hkB)hkB.set(n(s.hka));
    live.louv+=((s.wow&&n(s.ias)<52?1:0)-live.louv)*(dt?Math.min(1,dt*2.4):1);upd(s);{const w=s.gear>.004||id==='a10';for(const m of whl)m.visible=w}const fk=s.ab>0&&!R.dry?.55+.45*s.ab:0;
    flames.forEach((f,fi)=>{f.f.set(bst.length?((fi===0)===(s.bst!==0)?fk*(fi?.35:1):0):fk,s.t,{thr:n(s.thr),night:n(s.night),alt:n(s.alt)});const v=f.f.fk*(1+f.f.flash);f.gl.visible=v>.01;f.gl.scale.setScalar(f.r*(6+v*5));f.gl.material.opacity=Math.min(.6,v*lerp(.08,.26,n(s.night)));
      if(R.tilt)f.g.rotation.x=n(s.stovl)*1.6;else if(id==='f22')f.g.rotation.x=n(s.thr)>.02?s.e*.35:0;else if(R.tv){const d=32*D,sd=Math.sign(f.x);ax.set(Math.cos(d),-sd*Math.sin(d),0);f.g.quaternion.setFromAxisAngle(ax,(sd>0?live.tvR:live.tvL)*D)}});
    if(para){const v=n(s.chute),k=v*(id==='b52'?4.2:id==='sr71'?3.6:2.3);para.visible=v>.02;para.scale.setScalar(Math.max(k,.01));para.position.set(Math.sin(s.t*7)*.12,.3+Math.sin(s.t*9)*.1,box.max.z+3.4*k)}
    if(con){const h=n(s.stovl);for(const a of aux)a.f.set(clamp(a.w(s),0,1),s.t,{thr:1,night:n(s.night),alt:n(s.alt)});lift.forEach(f=>f.set(h>.25?.30+.55*h*Math.max(.3,n(s.thr)):0,s.t,{thr:1,night:n(s.night)}));SU.thr.value=n(s.thr);SU.ab.value=n(s.ab);SU.stv.value=h;SU.chg.value=n(s.chg);SU.lsr.value=n(s.lsr);SU.pw.value=s.dead?.06:1;for(const f of flames)f.gl.material.color.set('#8f9cff');
      if(dro){const w=fold(s,0)*52*D;for(const i of[0,1]){const d=i?1:-1,x=tip.x-2.02,z=tip.z-(1.75+oz);L.nav[i].position.set(d*(2.02+x*Math.cos(w)-z*Math.sin(w)),tip.y+flex.value*(1-w),1.75+oz+x*Math.sin(w)+z*Math.cos(w))}}}
    if(R.size){L.nav.forEach(g=>g.visible=false);L.strobe.forEach(g=>g.visible=false);L.land.visible=false;return}const bl=s.t%1.3;L.nav.forEach(g=>g.visible=!!s.nav);L.strobe[0].visible=!!s.strobe&&(bl<.06||(bl>.16&&bl<.22));L.strobe[1].visible=!!s.strobe&&bl>.6&&bl<.72;L.land.visible=!!s.land&&s.gear>.5};
  root.userData.dispose=()=>{Object.values(mats).forEach(m=>m.dispose());flames.forEach(f=>f.f.dispose());lift.forEach(f=>f.dispose());aux.forEach(a=>a.f.dispose());if(SER.jet===root)SER.jet=null};if(con)SER.jet=root;
  const rest={e:0,a:0,r:0,flap:0,gear:1,brake:0,sweep:0,ab:0,thr:0,t:0,g:1,aoa:0};upd(rest,true);root.userData.update(rest);return root}

// a still copy for parked aircraft and targets: every part baked into place and joined by material
export function freeze(root){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),by=new Map(),M=new T.Matrix4(),out=new T.Group();root.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.aoV||!o.visible)return;const g=o.geometry.clone();g.applyMatrix4(M.multiplyMatrices(inv,o.matrixWorld));(by.get(o.material)||by.set(o.material,[]).get(o.material)).push(g)});
  for(const[m,l]of by){let n=0,k=0;for(const g of l){n+=g.attributes.position.count;k+=g.index.count}const G=new T.BufferGeometry();for(const a of['position','normal','uv','aoV','color']){const z=l[0].attributes[a].itemSize,A=new Float32Array(n*z);let o=0;for(const g of l){A.set(g.attributes[a].array,o);o+=g.attributes[a].array.length}G.setAttribute(a,new T.BufferAttribute(A,z))}const I=new Uint32Array(k);let o=0,j=0;for(const g of l){const x=g.index.array;for(let i=0;i<x.length;i++)I[j++]=x[i]+o;o+=g.attributes.position.count;g.dispose()}G.setIndex(new T.BufferAttribute(I,1));const q=new T.Mesh(G,m);q.castShadow=!m.userData.glass;q.receiveShadow=true;out.add(q)}return out}
