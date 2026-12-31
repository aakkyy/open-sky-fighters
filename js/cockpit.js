// The 3D cockpit. Every control here has a name, a shape and a real effect.
import * as T from 'three';
import {merge,crease,prim} from './models.js';
import {drawPage,PAGES} from './hud.js';
import {buildRoom,tickRoom,SU} from './zenith.js';
import {buildHelmet,tickHelmet} from './concept.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);
// style per jet: d = display layout, hud = helmet or glass, stick, frame, colours
const ST={def:{d:'mfd3',hud:'glass',stick:'center',bow:1,panel:'#2b2f32',side:'#23272a',th:'col'},f35:{d:'pano',hud:'helmet',stick:'side',bow:1,panel:'#24282b',side:'#1f2325'},f22:{stick:'side',bow:0,gold:1},f16:{stick:'side',bow:0,gold:1},f18:{},f15:{},f14:{th:'grn'},a10:{th:'grn'},f117:{bow:2},
  su37:{panel:'#3f6f73',side:'#376367',th:'rus'},su30:{panel:'#47575f',side:'#3d4c54',th:'col'},mig29:{panel:'#3f7476',side:'#37686b',th:'grn'},su57:{panel:'#26292c',side:'#212427'},typhoon:{panel:'#292d30'},rafale:{stick:'side'},tejas:{panel:'#2a2e33'},j20:{gold:1,bow:0},
  b2:{d:'wide',stick:'center',bow:3,panel:'#33383b',hud:'none'},b1:{d:'wide',stick:'center',bow:3,hud:'none'},b52:{d:'wide',stick:'yoke',bow:3,hud:'none',th:'grn',panel:'#34393a'},sr71:{d:'mfd3',bow:2,th:'grn',panel:'#1c1f21',side:'#191b1d',hud:'none'},
  mig31:{panel:'#4b7f80',side:'#3f6c6d',th:'grn'},conc:{d:'wide',stick:'yoke',bow:3,hud:'none',th:'grn',panel:'#4a5148',side:'#3f463e'},x15:{d:'mfd3',bow:2,th:'grn',panel:'#26292b',side:'#1d2022',hud:'none'},srp:{d:'holo',bow:9,hud:'helmet',th:'holo',stick:'side',panel:'#101317',side:'#0c0e11'},umb:{d:'holo',bow:9,hud:'helmet',th:'holo',stick:'side',panel:'#101317',side:'#0c0e11'},apg:{d:'holo',bow:9,hud:'helmet',th:'holo',stick:'side',panel:'#101317',side:'#0c0e11'},psc:{d:'holo',bow:9,hud:'helmet',th:'holo',stick:'side',panel:'#101317',side:'#0c0e11'},cos:{d:'helm',bow:9,hud:'helmet',th:'holo'},coh:{d:'helm',bow:9,hud:'helmet',th:'holo'},cog:{d:'helm',bow:9,hud:'helmet',th:'holo'},eqx:{d:'holo',bow:9,hud:'helmet',th:'holo',stick:'side',panel:'#101317',side:'#0c0e11'},x43:{d:'mfd3',bow:0,hud:'helmet',panel:'#1a1c1e'},
  a388:{d:'wide',stick:'side',bow:3,hud:'glass',panel:'#4d5a68',side:'#434f5b'},a359:{d:'wide',stick:'side',bow:3,hud:'glass',panel:'#4a5662',side:'#414b56'},a20n:{d:'wide',stick:'side',bow:3,hud:'glass',panel:'#5a6a78',side:'#4d5a66'},
  b748:{d:'wide',stick:'yoke',bow:3,hud:'glass',panel:'#6b5f50',side:'#5c5246'},b77w:{d:'wide',stick:'yoke',bow:3,hud:'glass',panel:'#6c6254',side:'#5e5549'},b788:{d:'wide',stick:'yoke',bow:3,hud:'glass',panel:'#3b3f45',side:'#33373c'},b738:{d:'wide',stick:'yoke',bow:3,hud:'glass',panel:'#6e6757',side:'#5f594b'}};
export const TH={holo:{bg:'#000000',a:'#7fdcff',b:'#8dffd0',d:'#3f7f98',r:'#ff5a6a',sky:'#0b3350',gnd:'#1d1712',sel:'#0c3c50'},col:{bg:'#05090c',a:'#8be9ff',b:'#5dff8f',d:'#6d8794',r:'#ff5a4a',sky:'#2f6fb5',gnd:'#6b4a2c',sel:'#174a5c'},grn:{bg:'#03100a',a:'#69ff9a',b:'#b6ffd0',d:'#3a8a5a',r:'#ffd75a',sky:'#0d4a2c',gnd:'#06180f',sel:'#0f4a2c'},rus:{bg:'#07100f',a:'#a5ffe0',b:'#7dff9b',d:'#6aa595',r:'#ff6a4a',sky:'#3b86c4',gnd:'#7a5230',sel:'#1c5a4e'}};
export const styleOf=id=>({...ST.def,...(ST[id]||{})});

export class Cockpit{
  constructor(){this.scene=new T.Scene();this.root=new T.Group();this.scene.add(this.root);this.sun=new T.DirectionalLight('#fff',2);this.hemi=new T.HemisphereLight('#fff','#222',.6);this.flood=new T.PointLight('#a8c8ff',0,2,1.6);this.flood.position.set(0,.1,-.2);this.scene.add(this.sun,this.sun.target,this.hemi,this.flood);this.ray=new T.Raycaster();this.ray.far=3;this.hover=null}
  build(spec,act){
    // act: {id:{name,key,get,click,lit}}  supplied by the game
    this.root.traverse(o=>{o.geometry?.dispose?.()});this.root.clear();this.spec=spec;this.thr0=null;this.cage=this.mini=this.miniN=null;for(const g of this.own2||[])g.dispose();this.own2=null;const st=this.st=styleOf(spec.id);this.th=TH[st.th]||TH.col;this.ctl=[];this.hits=[];this.disp=[];const wide=st.d==='wide';
    const std=(c,r=.82,m=.12)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMapIntensity:.6});
    const mP=std(st.panel,.78,.1),mS=std(st.side,.85,.05),mB=std('#101214',.92),mK=std('#17191b',.55,.3),mM=std('#8e959a',.35,.85),mF=std('#23272a',.6,.3),mR=std('#c3271b',.5),mY=std('#e8b820',.6),mW=std('#d7dad9',.6);this.mP=mP;
    // label atlas
    const cv=document.createElement('canvas');cv.width=cv.height=1024;const g=cv.getContext('2d');let ax=0,ay=0;const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;this.lab=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    const label=(par,s,x,y,z,w=.036,rx=0,col='#eef2f2')=>{const L=s.split('|'),cw=128,ch=64;if(ax+cw>1024){ax=0;ay+=ch}g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';const z0=L.length>1?25:30;g.font=`700 ${z0}px B612, Arial, sans-serif`;L.forEach((t,i)=>{let q=z0;while(g.measureText(t).width>122&&q>13){q--;g.font=`700 ${q}px B612, Arial, sans-serif`}g.fillText(t,ax+cw/2,ay+ch/2+(i-(L.length-1)/2)*z0*1.02)});
      const p=new T.PlaneGeometry(w,w/2),u=p.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,(ax+u.getX(i)*cw)/1024,1-(ay+(1-u.getY(i))*ch)/1024);const m=new T.Mesh(p,this.lab);m.position.set(x,y,z);m.rotation.x=rx;par.add(m);ax+=cw;return m};
    const mesh=(par,geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);par.add(m);return m};
    const bx=(w,h,d)=>{const r=Math.min(w,h,d)*.18,s=new T.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-h/2);s.lineTo(a,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-b);s.lineTo(w/2,b);s.quadraticCurveTo(w/2,h/2,a,h/2);s.lineTo(-a,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,b);s.lineTo(-w/2,-b);s.quadraticCurveTo(-w/2,-h/2,-a,-h/2);const e=new T.ExtrudeGeometry(s,{depth:d-r*.6,bevelEnabled:true,bevelThickness:r*.3,bevelSize:r*.3,bevelSegments:1,curveSegments:3});e.translate(0,0,-d/2);return e};
    // ---- controls ----
    const reg=(id,grp,anim,w,h,d)=>{const a=act[id];if(!a)return null;const hit=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}));grp.add(hit);const c={id,...a,grp,anim,hit,v:0};hit.userData.c=c;this.hits.push(hit);this.ctl.push(c);return c};
    const led=(par,x,y,z,w=.014,h=.0035)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:'#111'}));m.position.set(x,y,z);par.add(m);return m};
    const btn=(par,id,s,x,y,sz=.027)=>{if(!act[id])return;const gr=new T.Group();gr.position.set(x,y,0);par.add(gr);mesh(gr,bx(sz+.004,sz+.002,.006),mB,0,0,.003);const cap=mesh(gr,bx(sz,sz*.9,.009),mK,0,0,.009);label(cap,s,0,.0015,.0052,sz*.98);const l=led(cap,0,-sz*.34,.0052,sz*.62);reg(id,gr,(c,v)=>{cap.position.z=.009-.0035*v;l.material.color.set(c.lit?.()||(v>.5?'#3dff7a':'#12181a'))},sz+.004,sz+.004,.03).hit.position.z=.012};
    const tog=(par,id,s,x,y)=>{if(!act[id])return;const gr=new T.Group();gr.position.set(x,y,0);par.add(gr);mesh(gr,new T.CylinderGeometry(.0085,.0095,.005,16).rotateX(Math.PI/2),mM,0,0,.0025);const b=new T.Group();b.position.z=.004;gr.add(b);mesh(b,new T.CylinderGeometry(.0042,.0026,.026,10).rotateX(Math.PI/2),mM,0,0,.013);label(gr,s,0,-.0205,.001,.037);const l=led(gr,0,.0145,.0012,.011);reg(id,gr,(c,v)=>{b.rotation.x=(.5-v)*.95;l.material.color.set(c.lit?.()||(v>.5?'#3dff7a':'#12181a'))},.036,.048,.036).hit.position.z=.014};
    const lever=(par,id,s,x,y,kind,len=.06)=>{if(!act[id])return;const gr=new T.Group();gr.position.set(x,y,0);par.add(gr);mesh(gr,bx(.026,.07,.004),mB,0,0,.002);const a=new T.Group();a.position.set(0,0,-.012);gr.add(a);mesh(a,bx(.008,.008,len),mM,0,0,len/2);
      if(kind==='wheel')mesh(a,new T.CylinderGeometry(.0165,.0165,.013,22).rotateZ(Math.PI/2),mW,0,0,len+.006);else if(kind==='red')mesh(a,bx(.032,.016,.016),mR,0,0,len);else if(kind==='yel')mesh(a,bx(.03,.017,.016),mY,0,0,len);else mesh(a,bx(.034,.011,.02),mK,0,0,len);
      label(gr,s,0,-.047,.001,.042);const l=led(gr,0,.043,.0015,.018,.0045);reg(id,gr,(c,v)=>{a.rotation.x=(v-.5)*1.05;l.material.color.set(c.lit?.()||'#12181a')},.046,.115,.08).hit.position.z=.03};
    if(st.d==='helm'){buildHelmet({C:this,mesh});this.root.updateMatrixWorld(true);tex.needsUpdate=true;this.tick=0;return}
    if(st.d==='holo'){buildRoom({C:this,act,mesh,bx,std,btn,tog,lever,label,reg,mB,mK,mM,mR,mY,PAGES});this.root.updateMatrixWorld(true);tex.needsUpdate=true;this.tick=0;return}
    // ---- structure ----
    const W=wide?.62:.41,py=-.405,P=new T.Group();P.position.set(0,py,-.74);P.rotation.x=-.2;this.root.add(P);
    const pg=new T.Shape();const hh=.2;pg.moveTo(-W,-hh);pg.lineTo(W,-hh);pg.lineTo(W,hh*.55);pg.quadraticCurveTo(W*.95,hh,W*.6,hh);pg.lineTo(-W*.6,hh);pg.quadraticCurveTo(-W*.95,hh,-W,hh*.55);pg.closePath();const pm=mesh(P,new T.ExtrudeGeometry(pg,{depth:.02,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2}),mP,0,0,-.026);
    // glareshield
    {const t=[],n=24,prof=[[-.74,.985],[-.80,1.02],[-.98,.96],[-1.22,.80]];const ring=(z,k)=>{const o=[];for(let i=0;i<=n;i++){const u=i/n*2-1,x=u*(W+.035)*k,y=-.182-.115*Math.pow(Math.abs(u),2.6)-(.98-Math.min(.98,-z))*0-(Math.max(0,-z-.8))*.16;o.push([x,y,z])}return o};const R=prof.map(p=>ring(...p));const lip=R[0].map(p=>[p[0]*.99,p[1]-.022,p[2]+.004]);const all=[lip,...R];for(let a=0;a<all.length-1;a++)for(let i=0;i<n;i++){const A=all[a][i],B=all[a][i+1],C=all[a+1][i+1],D=all[a+1][i];t.push(...A,...B,...C,...A,...C,...D)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(t,3));const mm=std('#141618',.97,.02);mm.side=T.DoubleSide;mesh(this.root,crease(q,50),mm)}
    // consoles, walls, sills, floor
    const cw=wide?.26:.2,cxo=W+.02;const CL=new T.Group(),CR=new T.Group();
    for(const[s,G]of[[-1,CL],[1,CR]]){mesh(this.root,bx(cw,.3,.95),mS,s*(cxo),-.665,-.27);G.position.set(s*cxo,-.513,-.27);G.rotation.x=-Math.PI/2;this.root.add(G);const wall=mesh(this.root,bx(.03,.34,1.5),mS,s*(cxo+cw/2+.02),-.39,-.1);wall.rotation.z=-s*.12;mesh(this.root,bx(.075,.035,1.75),mF,s*(cxo+cw/2+.045),-.225,-.18);
      for(let i=0;i<3;i++)mesh(G,bx(cw-.018,.3-.02,.002),mP,0,.3-i*.305+.02,.0015)}
    mesh(this.root,new T.BoxGeometry(2,.02,2.4),mB,0,-1.02,-.2);for(const s of[-1,1]){const p=mesh(this.root,bx(.1,.13,.02),mM,s*.13,-.86,-.86);p.rotation.x=-.35}
    mesh(this.root,bx(wide?.3:.16,.36,.05),mP,0,-.76,-.7);
    // seat
    mesh(this.root,bx(.46,.12,.5),mB,0,-.86,.05);const sb=mesh(this.root,bx(.46,.95,.12),mB,0,-.42,.36);sb.rotation.x=.16;mesh(this.root,bx(.3,.22,.1),std('#2d3033',.9),0,.02,.3);for(const s of[-1,1])mesh(this.root,bx(.05,.7,.03),std('#4a5148',.95),s*.11,-.4,.275).rotation.x=.16;
    if(wide){const s2=mesh(this.root,bx(.46,1.0,.12),mB,.98,-.42,.36);s2.rotation.x=.16;mesh(this.root,bx(.46,.12,.5),mB,.98,-.86,.05)}
    // canopy frame
    const tube=(pts,r,m=mF)=>mesh(this.root,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),40,r,8),m);const sx=cxo+cw/2+.045;
    const arch=(z,h,r,lean=0)=>tube([[-sx,-.23,z],[-sx*.97,.02,z+lean*.3],[-sx*.72,h*.78,z+lean*.8],[0,h,z+lean],[sx*.72,h*.78,z+lean*.8],[sx*.97,.02,z+lean*.3],[sx,-.23,z]],r);
    if(st.bow===1)arch(-.62,.36,.016,.12);if(st.bow===2){arch(-.66,.3,.022,.12);tube([[0,-.2,-1.15],[0,.02,-.98],[0,.3,-.54]],.018);arch(.05,.36,.02)}if(st.bow===3){for(const x of[-.72,-.24,.24,.72])tube([[x*1.15,-.24,-1.0],[x*1.02,.05,-.86],[x*.95,.34,-.62]],.026);tube([[-1.0,.34,-.4],[-.6,.36,-.6],[0,.37,-.66],[.6,.36,-.6],[1.0,.34,-.4]],.03);const roof=mesh(this.root,new T.BoxGeometry(2.4,.04,1.6),mS,0,.42,.22);for(const s of[-1,1])tube([[s*1.02,-.24,-.35],[s*1.02,.36,-.35]],.03)}
    if(st.bow<3)arch(.42,.42,.024);
    if(st.bow<3){const cg=new T.SphereGeometry(1,40,20,0,Math.PI*2,0,Math.PI*.5),gm=new T.MeshStandardMaterial({color:st.gold?'#8a6a2a':'#9fb6c0',transparent:true,opacity:st.gold?.10:.05,roughness:.03,metalness:.4,side:T.BackSide,depthWrite:false,envMapIntensity:.7});const c=mesh(this.root,cg,gm,0,-.23,-.25);c.scale.set(sx,.63,1.25);this.glass=c}else this.glass=null;
    // ---- displays ----
    const mkD=(w,h,px,py2,x,y,cells,lbl)=>{const cv=document.createElement('canvas');cv.width=px;cv.height=py2;const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;const mat=new T.MeshBasicMaterial({map:t});mesh(P,bx(w+.028,h+.028,.014),mB,x,y,.004);const m=mesh(P,new T.PlaneGeometry(w,h),mat,x,y,.0135);const D={cv,t,mat,m,cells,c:cv.getContext('2d'),w,h};
      cells.forEach((c,i)=>{const hw=w/cells.length,hit=new T.Mesh(new T.PlaneGeometry(hw-.004,h),new T.MeshBasicMaterial({visible:false}));hit.position.set(x-w/2+hw*(i+.5),y,.016);P.add(hit);hit.userData.c={id:'disp',name:'Screen: click for the next page',click:()=>{D.cells[i]=PAGES[(PAGES.indexOf(D.cells[i])+1)%PAGES.length];act._click?.()},get:()=>0,anim(){},hit};this.hits.push(hit);
        if(lbl)PAGES.forEach((p,k)=>{const bxs=.0165,X=x-w/2+w*(k+.5)/PAGES.length,Y=y-h/2-.0065;const cap=mesh(P,bx(bxs,.0095,.008),mK,X,Y,.012);label(cap,p,0,0,.0045,.0165);const hh2=new T.Mesh(new T.BoxGeometry(.024,.018,.02),new T.MeshBasicMaterial({visible:false}));hh2.position.set(X,Y,.014);P.add(hh2);hh2.userData.c={id:'pg',name:'Screen page '+p,click:()=>{D.cells[0]=p;act._click?.()},get:()=>0,anim(){},hit:hh2};this.hits.push(hh2)})});this.disp.push(D)};
    const row=(par,list,x0,y0,dx,sz)=>list.forEach((q,i)=>btn(par,q[0],q[1],x0+i*dx,y0,sz));
    const U1=[['apAlt','ALT|HOLD'],['apHdg','HDG|HOLD'],['apNav','NAV|HOLD'],['apSpd','AUTO|THR']],U2=[['wpt','NEXT|WPT'],['arm','MASTER|ARM'],['wsel','WPN|SEL'],['flare','FLARE']];
    if(st.d==='pano'){mkD(.60,.205,1600,547,0,.045,['PFD','MAP','ENG','RDR'],false);row(P,[...U1,...U2,['hud','HUD']],-.176,-.098,.044,.032);btn(P,'caution','MASTER|CAUTION',-.245,-.098,.036);btn(P,'radar','RADAR',.245,-.098,.034)}
    else if(wide){mkD(.17,.17,420,420,-.42,.055,['PFD'],true);mkD(.17,.17,420,420,-.215,.055,['MAP'],true);mkD(.17,.17,420,420,.215,.055,['ENG'],true);mkD(.17,.17,420,420,.42,.055,['SYS'],true);row(P,U1,-.066,.115,.044,.034);row(P,U2,-.066,.066,.044,.034);btn(P,'hud','HUD',-.044,.017,.034);btn(P,'radar','RADAR',0,.017,.034);btn(P,'caution','MASTER|CAUTION',.044,.017,.038)}
    else{mkD(.152,.152,420,420,-.19,.062,['ENG'],true);mkD(.152,.152,420,420,.19,.062,['RDR'],true);mkD(.142,.142,420,420,0,-.108,['MAP'],true);row(P,U1,-.057,.135,.038,.031);row(P,U2,-.057,.095,.038,.031);btn(P,'hud','HUD',-.038,.055,.03);btn(P,'radar','RADAR',0,.055,.03);btn(P,'caution','MASTER|CAUTION',.038,.055,.034)}
    const ex=W-.055;lever(P,'gear','GEAR',-ex,-.085,'wheel');lever(P,'park','PARK|BRAKE',-ex+.058,-.085,'yel',.045);lever(P,'hook','HOOK',ex,-.085,'yel');btn(P,'cat','CAT|LAUNCH',ex-.058,-.07,.034);btn(P,'canopy','CANOPY',ex-.058,-.115,.034);
    if(st.d!=='pano'&&!wide){btn(P,'land','LAND|LIGHT',-.155,-.09,.031);btn(P,'nvg','NIGHT|VISION',-.115,-.09,.031);btn(P,'panel','PANEL|LIGHT',.115,-.09,.031);btn(P,'smoke','SMOKE',.155,-.09,.031)}
    // left console (x is across, y runs forward)
    lever(CL,'flaps','FLAPS',.045,.33,'pad');tog(CL,'brake',spec.spoil?'SPOILERS':'SPEED|BRAKE',-.045,.335);if(act.stovl)lever(CL,'stovl','STOVL',-.045,.23,'yel');if(act.sweep)lever(CL,'sweep','WING|SWEEP',-.045,.23,'pad');
    tog(CL,'engL',spec.n>1?'ENG|LEFT':'ENGINE',-.045,-.02);if(spec.n>1)tog(CL,'engR','ENG|RIGHT',.005,-.02);tog(CL,'limiter','AOA|LIMITER',.055,-.02);tog(CL,'dump','FUEL|DUMP',-.045,-.1);tog(CL,'burner','AFTER|BURNER',.005,-.1);tog(CL,'chute','DRAG|CHUTE',.055,-.1);
    // right console
    [['batt','BATTERY'],['nav','NAV|LIGHTS'],['strobe','STROBE'],['land','LANDING|LIGHT'],['panel','PANEL|LIGHTS'],['nvg','NIGHT|VISION'],['smoke','SMOKE'],['fuelCut','MAP|RANGE']].forEach((q,i)=>tog(CR,q[0],q[1],-.05+(i%3)*.05,.345-Math.floor(i/3)*.082-(st.stick==='side'&&i>5?.0:0)));
    // throttle
    {const t=new T.Group();t.position.set(-cxo+.03,-.50,-.24);this.root.add(t);mesh(this.root,bx(.022,.004,.26),mB,-cxo+.03,-.508,-.26);mesh(t,bx(.014,.09,.02),mM,0,.04,0);const n=spec.n>1?2:1;for(let i=0;i<n;i++)mesh(t,bx(n>1?.036:.06,.05,.085),mK,n>1?(i-.5)*.04:0,.1,0);this.thr=t}
    // stick
    {const s=new T.Group();if(st.stick==='side')s.position.set(cxo-.02,-.5,-.22);else s.position.set(0,-.88,-.42);this.root.add(s);const h=st.stick==='side'?.05:.30;mesh(s,new T.CylinderGeometry(.012,.017,h,12),mB,0,h/2,0);
      if(st.stick==='yoke'){const y=mesh(s,new T.TorusGeometry(.13,.013,8,30,Math.PI*1.25),mK,0,h+.12,0);y.rotation.z=Math.PI*.875;mesh(s,bx(.24,.03,.03),mK,0,h+.02,0)}else{const gp=new T.Group();gp.position.y=h;s.add(gp);const q=mesh(gp,new T.CapsuleGeometry(.021,.075,4,12),mK,0,.045,0);q.rotation.x=-.16;q.scale.z=1.25;mesh(gp,bx(.052,.03,.05),mK,0,.098,-.012);mesh(gp,new T.CylinderGeometry(.006,.006,.012,10),mR,.01,.118,-.012);mesh(gp,bx(.01,.022,.012),mR,0,.07,-.036)}this.stick=s;this.sk=st.stick==='side'?.18:.2}
    // eject handle
    {const gr=new T.Group();gr.position.set(0,-.735,-.2);this.root.add(gr);const h=new T.Group();gr.add(h);const rg=mesh(h,new T.TorusGeometry(.04,.009,8,26),mY);rg.scale.y=1.25;for(let i=0;i<8;i++){const a=i/8*6.283;const b=mesh(h,new T.TorusGeometry(.04,.0095,8,5,.36),mB);b.rotation.z=a;b.scale.y=1.25}label(gr,'EJECT',0,-.07,.012,.06,0,'#ffd23c');reg('eject',gr,(c,v)=>{h.position.y=v*.05},.12,.16,.06)}
    // glass HUD
    this.combiner=null;if(st.hud==='glass'){const w=.285,h=.185,c=V(0,-.058,-.6),gm=new T.MeshStandardMaterial({color:'#8fd8b0',transparent:true,opacity:.07,roughness:.02,metalness:.3,side:T.DoubleSide,depthWrite:false});const m=mesh(this.root,new T.PlaneGeometry(w,h),gm,c.x,c.y,c.z);m.rotation.x=-.32;for(const s of[-1,1]){const r=mesh(this.root,bx(.006,h+.02,.014),mF,s*(w/2+.003),c.y-.005,c.z);r.rotation.x=-.32}mesh(this.root,bx(.24,.055,.14),mB,0,-.195,-.66);m.updateMatrix();this.combiner=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>V(a*w/2,b*h/2,0).applyMatrix4(m.matrix))}
    // canopy mirrors on fighters
    this.root.updateMatrixWorld(true);tex.needsUpdate=true;this.tick=0;
  }
  // d: live data for the screens
  update(dt,s){
    for(const c of this.ctl){const g=+c.get();c.v+=(g-c.v)*Math.min(1,dt*(c.slow?4:16));c.anim(c,c.v)}
    const f=s.f,q9=1-Math.exp(-dt*20);this.stick.rotation.x+=(f.stick.p*this.sk-this.stick.rotation.x)*q9;this.stick.rotation.z+=(-f.stick.r*this.sk-this.stick.rotation.z)*q9;this.thr.position.z+=((this.thr0?this.thr0[0]-f.throttle*this.thr0[1]:-.15-f.throttle*.2)-this.thr.position.z)*q9;if(this.st.d==='holo')tickRoom(this,s);else if(this.st.d==='helm')tickHelmet(this,s,SU.glow.value,this.head);
    const on=s.power,n=this.disp.reduce((a,d)=>a+d.cells.length,0);this.tick++;let k=0;const pick=this.tick%Math.max(2,n);for(const D of this.disp){const day=.75+.25*(1-s.night);D.mat.color.setScalar(on?day:.0);D.cells.forEach((p,i)=>{if(k++===pick||this.tick<n+2){const w=D.cv.width/D.cells.length;if(on){drawPage(D.c,i*w,0,w,D.cv.height,p,s,this.th);if(D.cells.length>1){D.c.strokeStyle='#1b2a30';D.c.lineWidth=3;D.c.strokeRect(i*w,0,w,D.cv.height)}}else{D.c.fillStyle='#000';D.c.fillRect(i*w,0,w,D.cv.height)}D.t.needsUpdate=true}})}
    const lit=on&&s.panel?1:0;this.lab.color.setScalar(Math.max(Math.min(1,.14+s.lum*.9),lit*.85));this.flood.intensity=lit*.16*(s.night*.8+.05)
  }
  pick(x,y,cam){this.ray.setFromCamera({x,y},cam);const h=this.ray.intersectObjects(this.hits,false);return h.length?h[0].object.userData.c:null}
}
