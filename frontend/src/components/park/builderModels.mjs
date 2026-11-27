// Authored spatial concepts, never manufacturer BIM or certified track plans.
export function builderModels({T,M,box,cyl,mesh,beam,glazing,chair,deck,caravan}) {
  const mat=(name,color,glow=false)=>{const m=new T.MeshStandardMaterial({name,color,roughness:.55});if(glow){m.emissive.set(color);m.emissiveIntensity=.65;}return m;};
  const teal=mat('Challenge_teal','#29c7c0',true),red=mat('Challenge_red','#e45866',true),blue=mat('Challenge_blue','#477beb',true),yellow=mat('Challenge_gold','#ead458',true),floor=mat('Indoor_floor','#414a50'),grass=mat('Pitch_grass','#90a776');
  const asphalt=mat('Track_asphalt','#2d3137'),apron=mat('Track_apron','#3a4047');asphalt.side=T.DoubleSide;
  const platform=(w,d)=>box(w,.06,d,floor,0,.03,0);
  const screen=(w,h,x,y,z)=>{box(w+.1,h+.1,.12,M.frame,x,y,z);box(w,h,.03,blue,x,y,z+.08);for(let i=0;i<5;i++)box(w*.65,.018,.014,i%2?teal:M.white,x,y-h*.3+i*h*.14,z+.105);};
  const room=(w,d)=>{platform(w,d);box(w,2.8,.12,M.frame,0,1.4,-d/2+.06);box(.12,2.8,d,M.frame,-w/2+.06,1.4,0);for(let x=-w/2+.2;x<w/2;x+=.5)box(.025,2.6,.03,teal,x,1.4,-d/2+.13);};
  function sanitary(count){
    const w=count===1?3:count===2?4:6,d=count===4?5:3;deck(w,d);
    const cols=count===1?1:2,rows=count===4?2:1,cw=w/cols,cd=d/rows;
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const x=-w/2+cw*(c+.5),z=-d/2+cd*(r+.5),side=rows===2&&r===0?-1:1,front=distance=>z+side*(cd/2+distance);
      box(cw-.08,2.5,cd-.08,M.ivory,x,1.5,z);
      for(let a=-cw/2+.06;a<cw/2;a+=.14)box(.09,2.5,.06,M.wood,x+a,1.5,front(0));
      box(.87,2.15,.09,M.frame,x,1.32,front(.06));box(.74,1.96,.055,M.oak,x,1.31,front(.12));
      box(.47,.36,.02,M.glass,x,2.07,front(.155));cyl(.045,.035,M.steel,x+.26,1.3,front(.2),Math.PI/2);
      box(.12,.19,.08,M.warm,x+cw*.36,2.2,front(.07));
      for(let n=0;n<r*cols+c+1;n++)box(.045,.1,.02,M.white,x-.1+n*.09,2.56,front(.08));
      box(cw+.06,.14,cd+.08,M.roof,x,2.84,z);box(cw*.6,.04,cd*.6,M.blue,x,2.94,z);
    }
  }
  function motorhome(){box(10,.06,10,grass);box(3.5,.025,8,M.concrete,1,.045,0);box(2.55,2.22,5.8,M.white,.4,1.56,-.6);box(2.5,1.8,1.5,M.white,.4,1.25,2.8);box(2.3,.85,.05,M.glass,.4,1.72,3.57);box(2.1,.12,.08,M.frame,.4,.58,3.6);for(const x of [-.88,1.68])for(const z of [-2.2,2.35]){cyl(.43,.17,M.rubber,x,.44,z,0,Math.PI/2);cyl(.23,.19,M.steel,x,.44,z,0,Math.PI/2);}for(const z of [-1.8,.2])glazing(1.1,.7,1.72,1.93,z,Math.PI/2);box(2.5,.1,5.8,M.concrete,.4,2.74,-.6);box(2.1,.04,1.3,M.blue,.4,2.84,-.8);chair(-2.7,.9);chair(-2.7,2.1,Math.PI);box(.3,.8,.3,M.frame,-4,.42,-4);}
  function pitch(){box(10,.06,10,grass);caravan();box(.3,.8,.3,M.frame,4,.42,-4);}
  function pod(family=false){const w=family?4.5:3.4,d=family?8:5.8;deck(w,d);const s=new T.Shape();s.moveTo(-w/2,.3);s.lineTo(-w/2,1.6);s.bezierCurveTo(-w/2,3.8,w/2,3.8,w/2,1.6);s.lineTo(w/2,.3);s.closePath();mesh(new T.ExtrudeGeometry(s,{depth:d-1,bevelEnabled:false}),M.wood,0,0,-d/2);for(let z=-d/2;z<d/2-1;z+=.23){const curve=new T.CubicBezierCurve3(new T.Vector3(-w/2,1.6,z),new T.Vector3(-w/2,4.35,z),new T.Vector3(w/2,4.35,z),new T.Vector3(w/2,1.6,z));mesh(new T.TubeGeometry(curve,18,.018,5,false),M.oak,0,0,0);}glazing(w*.72,2,0,1.38,d/2-.96);chair(-w*.26,d/2-.36);}
  function battle(){platform(4,5);box(3.8,.025,4.8,grass,0,.075,0);box(4,2.8,.12,M.frame,0,1.4,-2.44);screen(3.55,2.1,0,1.45,-2.34);for(const x of [-1.15,0,1.15]){mesh(new T.TorusGeometry(.3,.035,8,24),yellow,x,1.25,-2.20);cyl(.13,.018,red,x,1.25,-2.17,Math.PI/2);}for(const x of [-1.94,1.94]){box(.1,1,4.8,M.frame,x,.52,0);for(let z=-2.4;z<=2.4;z+=.48)cyl(.023,2.7,M.frame,x,1.35,z);for(let y=1.1;y<2.8;y+=.22)beam([x,y,-2.4],[x,y,2.4],.009,M.steel);beam([x,2.75,-2.4],[x,2.75,2.4],.045,teal);}for(const x of [-1.65,1.65])box(.035,.01,3.9,M.white,x,.095,0);for(const z of [-1.96,1.96])box(3.3,.01,.035,M.white,0,.095,z);mesh(new T.TorusGeometry(.55,.017,6,40),M.white,0,.095,0,Math.PI/2);mesh(new T.SphereGeometry(.11,16,12),M.white,.35,.19,.7);box(.45,1.05,.4,M.frame,1.4,.55,2.2);screen(.34,.32,1.4,1.23,2.29);}
  function shuffle(){platform(4.74,1.8);box(2.74,.25,.8,M.oak,0,.83,0);box(2.57,.035,.59,M.deck,0,.98,0);for(const z of [-.37,.37])box(2.74,.13,.065,M.frame,0,1,z);for(const x of [-.95,.95]){box(.18,.74,.58,M.frame,x,.42,0);for(let a=0;a<3;a++)box(.025,.008,.55,M.frame,x+(a-1)*.13,1.004,0);}for(let i=0;i<6;i++)cyl(.044,.018,i%2?red:blue,-1+i*.21,1.02,i%2?.12:-.1);box(.09,1.35,.09,M.frame,1.7,.71,-.5);screen(.68,.4,1.7,1.44,-.5);}
  function formula(){platform(4,3);box(2.4,.25,.92,red,-.25,.4,.3);box(.85,.28,.43,red,1.18,.31,.3);box(.14,.08,1.45,M.frame,1.66,.26,.3);box(.4,.56,.54,M.rubber,-.6,.65,.3);box(.38,.6,.15,M.rubber,-.92,.9,.3);beam([-.3,.65,.3],[.1,1.02,.3],.04,M.steel);mesh(new T.TorusGeometry(.18,.027,8,20),M.frame,.12,1.06,.3,0,Math.PI/2);for(const x of [-1.2,1.14])for(const z of [-.33,.93])cyl(.29,.2,M.rubber,x,.31,z,Math.PI/2);for(let i=0;i<3;i++){screen(.8,.5,-1.05+i*.86,1.46,-1);box(.05,1.15,.05,M.frame,-1.05+i*.86,.6,-1);} }
  function mission(laser=false){room(5,laser?6:5);screen(1,.6,-.9,2.15,laser?-2.84:-2.34);if(laser){for(let i=0;i<8;i++){const z=-2.4+i*.64,y=.35+(i%3)*.75;beam([-2.35,y,z],[2.35,2.4-y,-z],.018,i%2?red:teal);cyl(.09,.1,M.frame,-2.32,y,z,0,Math.PI/2);}box(1,.45,1,M.frame,0,.25,1);}else{for(let x=0;x<7;x++)for(let z=0;z<7;z++)box(.62,.05,.62,(x+z)%4===0?yellow:(x*z)%3===0?red:teal,-2+x*.67,.12,-2+z*.67);for(const x of [-2,2])box(.45,1.3,.45,M.frame,x,.7,1.7);}}
  function kart(w,d,layout){
    // dark industrial hall floor
    const hall=mat('Hall_floor','#17191e'),resin=mat('Race_resin','#202228'),barrier=mat('Impact_barrier','#e6e9ec'),bdark=mat('Barrier_base','#343841'),skin=mat('Skin','#c79a72');
    const neonC=mat('LED_cyan','#24cfe0',true),neonM=mat('LED_magenta','#e23fb0',true),neonW=mat('LED_white','#fff1d8',true);neonC.emissiveIntensity=1.4;neonM.emissiveIntensity=1.4;neonW.emissiveIntensity=1.2;
    const liv=[mat('Livery_red','#c22a3a'),mat('Livery_blue','#1f55c8'),mat('Livery_lime','#9bbf25'),mat('Livery_orange','#df7a1e'),mat('Livery_cyan','#14b4c8')];
    const helm=[mat('Helmet_a','#e8eaec'),mat('Helmet_b','#20252e'),mat('Helmet_c','#e0b020')];
    resin.side=T.DoubleSide;
    box(w,.08,d,hall,0,.04,0);
    const TWO=Math.PI*2, PI=Math.PI, e=.004, H=Math.min(3.1,Math.max(2.4,d*.075)), minD=Math.min(w,d);
    const gap=(t,c)=>{const dd=Math.abs(t-c);return Math.min(dd,TWO-dd);};
    const plate=(g,f,r)=>{if(g<f)return 1;if(g<f+r){const u=(g-f)/r;return 1-u*u*(3-2*u);}return 0;};
    const base={ax:.34,bz:.62,bank:18,road:.16,k1:.05,k2:.03,k3:.018,f1:3,f2:5,f3:8,p1:.6,p2:1.8,p3:.3,prof:t=>plate(gap(t,PI/2),.5,.6)};
    const O=Object.assign({},base,{
      acht:{},
      lagune:{ax:.37,bz:.58,bank:15,road:.17,k1:.06,k2:.02,k3:.015,f1:2,f2:6,f3:9,p1:1.1,p2:.3,p3:1.4,prof:t=>plate(gap(t,PI/2),.95,.5)},
      spiraal:{ax:.33,bz:.64,bank:24,road:.15,k1:.04,k2:.04,k3:.022,f1:4,f2:7,f3:11,p1:.2,p2:2.1,p3:.9,prof:t=>Math.max(plate(gap(t,PI/2),.42,.5),.55*plate(gap(t,3*PI/2),.42,.5))}}[layout]||{});
    const A=w*O.ax, B=d*O.bz, prof=O.prof;
    const Traw=t=>{const v=new T.Vector3(-A*Math.sin(t),0,B*Math.cos(2*t));return v.lengthSq()<1e-6?new T.Vector3(1,0,0):v.normalize();};
    const wob=t=>{const protect=Math.min(1,Math.min(gap(t,PI/2),gap(t,3*PI/2))/.45);return protect*minD*(O.k1*Math.sin(O.f1*t+O.p1)+O.k2*Math.sin(O.f2*t+O.p2)+O.k3*Math.sin(O.f3*t+O.p3));};
    const Ph=t=>{const p=new T.Vector3(A*Math.cos(t),0,(B/2)*Math.sin(2*t)),v=Traw(t),n=new T.Vector3(-v.z,0,v.x);return p.addScaledVector(n,wob(t));};  // organic circuit centreline (corners, esses, straights)
    const P=t=>{const p=Ph(t);p.y=H*prof(t);return p;};
    const Tn=t=>{const a=Ph(t-e),b=Ph(t+e),d2=b.sub(a);d2.y=0;return d2.lengthSq()<1e-9?new T.Vector3(1,0,0):d2.normalize();};
    const bankAt=t=>{const a=Tn(t-e),b=Tn(t+e);return a.z*b.x-a.x*b.z;};   // signed curvature
    const roadW=6.5, half=roadW/2, count=320;   // FIXED track width (m) for every size; only circuit length scales
    // dark race-resin ribbon with banked corners
    const pos=[];let pL=null,pR=null;
    for(let i=0;i<=count;i++){const t=i/count*TWO,p=P(t),v=Tn(t),n=new T.Vector3(-v.z,0,v.x);
      const turn=bankAt(t),bank=Math.min(.9,Math.abs(turn)*O.bank);
      const yL=p.y+.14+(turn<0?bank:0),yR=p.y+.14+(turn>0?bank:0);
      const L=p.clone().addScaledVector(n,half),R=p.clone().addScaledVector(n,-half);
      if(pL){pos.push(pL.x,pL.yy,pL.z, pR.x,pR.yy,pR.z, R.x,yR,R.z);
             pos.push(pL.x,pL.yy,pL.z, R.x,yR,R.z, L.x,yL,L.z);}
      pL=L;pL.yy=yL;pR=R;pR.yy=yR;}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();mesh(geo,resin,0,0,0);
    // continuous impact barriers with programmable LED strip (signature perimeter lighting)
    for(let i=0;i<count;i+=2){const t=i/count*TWO,p=P(t),v=Tn(t),n=new T.Vector3(-v.z,0,v.x),ry=Math.atan2(-v.z,v.x);
      const led=(Math.floor(t/(TWO/8))%2)?neonC:neonM;
      for(const s of [1,-1]){const q=p.clone().addScaledVector(n,s*(half+.14));
        box(.44,.52,.12,(i%10<5)?barrier:bdark,q.x,p.y+.4,q.z,ry);
        box(.44,.07,.15,led,q.x,p.y+.68,q.z,ry);}
      if(p.y>.6&&i%6===0)box(.42,p.y+.14,.42,M.steel,p.x,(p.y+.14)/2,p.z);}   // steel columns under flyover
    // illuminated track arches spanning the circuit at key points
    const arch=(t,col)=>{const p=P(t),v=Tn(t),n=new T.Vector3(-v.z,0,v.x),R=half+.7,segs=18;let pr=null;
      for(let a=0;a<=segs;a++){const ang=Math.PI*a/segs,pt=p.clone().addScaledVector(n,R*Math.cos(ang));pt.y=p.y+.1+R*Math.sin(ang);
        if(pr){beam([pr.x,pr.y,pr.z],[pt.x,pt.y,pt.z],.16,M.frame);beam([pr.x,pr.y+.001,pr.z],[pt.x,pt.y+.001,pt.z],.09,col);}pr=pt;}};
    [[0,neonC],[Math.PI*.5,neonM],[Math.PI,neonC],[Math.PI*1.3,neonM],[Math.PI*1.72,neonW]].forEach(([t,c])=>arch(t,c));
    // sleek electric karts with drivers, oriented to the racing line
    const kart1=(p,v,col,hc)=>{const n=new T.Vector3(-v.z,0,v.x),ry=Math.atan2(-v.z,v.x),
      put=(lf,ls,ly,a,h,b,m)=>{const c=p.clone().addScaledVector(v,lf).addScaledVector(n,ls);box(a,h,b,m,c.x,p.y+ly,c.z,ry);};
      put(0,0,.14,1.9,.1,1.0,M.frame);put(.95,0,.18,.5,.14,.86,col);put(1.18,0,.16,.22,.1,.5,col);
      put(0,.5,.2,1.0,.2,.26,col);put(0,-.5,.2,1.0,.2,.26,col);put(-.78,0,.28,.52,.3,.72,M.frame);put(-1.02,0,.2,.2,.16,1.0,col);
      put(.36,0,.45,.3,.05,.26,M.steel);put(-.12,0,.5,.44,.42,.5,M.rubber);
      const dc=p.clone().addScaledVector(v,-.08);box(.4,.44,.46,col,dc.x,p.y+.58,dc.z,ry);mesh(new T.IcosahedronGeometry(.17,1),hc,dc.x,p.y+.92,dc.z);
      put(.72,.6,.18,.42,.36,.26,M.rubber);put(.72,-.6,.18,.42,.36,.26,M.rubber);put(-.72,.64,.2,.5,.42,.32,M.rubber);put(-.72,-.64,.2,.5,.42,.32,M.rubber);};
    const nK=Math.max(6,Math.round((w+d)/12));for(let k=0;k<nK;k++){const t=k/nK*TWO+.2;kart1(P(t),Tn(t),liv[k%5],helm[k%3]);}
    // start/finish grid on the ground-level straight
    const gp=P(0),gv=Tn(0),gn=new T.Vector3(-gv.z,0,gv.x),gRy=Math.atan2(-gv.z,gv.x);
    for(let a=0;a<8;a++)for(let b=0;b<6;b++){const c=gp.clone().addScaledVector(gv,(a-4)*.8).addScaledVector(gn,(b-2.5)*(roadW/6));box(.66,.016,roadW/6*.84,(a+b)%2?barrier:M.frame,c.x,.17,c.z,gRy);}
    // sleek spectator deck with glass balustrade on the near long side
    const sz=d*.46;box(w*.5,.8,2.2,bdark,0,.4,sz);box(w*.5,.06,2.1,M.steel,0,.83,sz);glazing(w*.5,1,0,1.35,sz-1.05);
    box(w*.52,.1,.1,neonC,0,1.88,sz-1.05);
    for(let s=0;s<9;s++){const x=-w*.2+s*(w*.4/8);box(.32,.6,.32,liv[s%5],x,1.15,sz-.2);mesh(new T.IcosahedronGeometry(.13,1),skin,x,1.56,sz-.2);}
    // pit lane: dark building with neon sign and a row of charging karts
    const px=-A*.54;box(3,3,9,bdark,px,1.5,0);box(3.3,.16,9.4,M.frame,px,3.06,0);box(.12,.5,8,neonM,px+1.52,2.3,0);
    for(let z=-3;z<=3;z+=3)kart1(new T.Vector3(px+2.4,0,z),new T.Vector3(0,0,1),liv[(z+3)/3%5],helm[(z+3)/3%3]);
  }
  function arcade(){platform(3,2);for(let i=0;i<3;i++){box(.75,1.65,.75,M.frame,-1+i,.9,-.35);screen(.57,.54,-1+i,1.42,.04);box(.73,.16,.9,i%2?teal:red,-1+i,.89,-.18);cyl(.025,.12,M.frame,-1.16+i,1.02,.2);cyl(.04,.025,yellow,-.8+i,.99,.2);}}
  function hockey(){platform(2.5,1.6);box(2.3,.18,1.3,M.frame,0,.86,0);box(2.15,.025,1.15,M.white,0,.97,0);box(.02,.01,1.13,red,0,.991,0);for(const x of [-.9,.9])for(const z of [-.46,.46])box(.12,.73,.12,M.frame,x,.4,z);for(const x of [-.8,.8])cyl(.09,.035,red,x,1.01,0);}
  function vr(){platform(5,4);for(const x of [-2.4,2.4])for(const z of [-1.9,1.9])box(.16,2.5,.16,M.frame,x,1.25,z);for(const z of [-1.9,1.9])box(5,.15,.15,teal,0,2.48,z);for(const x of [-1.1,1.1])for(const z of [-.8,.8]){cyl(.7,.02,blue,x,.08,z);beam([x,2.5,z],[x,1.6,z],.012,M.frame);box(.24,.13,.15,M.frame,x,1.5,z);}}
  function play(kind){room(6,5);if(kind==='wall'){screen(5,2.4,0,1.5,-2.36);return;}if(kind==='trampoline'){for(let x=-2;x<=2;x+=2)for(let z=-1.5;z<=1.5;z+=1.5){box(1.85,.32,1.35,blue,x,.23,z);box(1.62,.04,1.12,M.frame,x,.42,z);}return;}for(const x of [-2.8,2.8])box(.15,1.1,5,red,x,.6,0);box(5.6,1.1,.15,red,0,.6,2.4);if(kind==='ballpit'){for(let i=0;i<160;i++)mesh(new T.SphereGeometry(.13,6,5),[red,teal,yellow,blue][i%4],-2.5+(i%16)*.33,.3+((i*7)%3)*.12,-2.1+Math.floor(i/16)*.45);}else{for(let i=0;i<3;i++){box(1.4,1.5,.8,[red,blue,teal][i],-1.8+i*1.8,.83,-1);cyl(.2,2.6,yellow,-2.5+i*2.5,1.3,1.5);}box(4.8,.2,1.2,teal,0,2.2,-1);}}
  function cafe(){platform(6,4);for(const x of [-1.5,1.5]){cyl(.65,.08,M.deck,x,.82,0);cyl(.06,.7,M.frame,x,.43,0);chair(x,-.9);chair(x,.9,Math.PI);}box(5,1.15,.65,M.oak,0,.6,-1.65);screen(.45,.3,1,1.38,-1.6);}
  function shower(){deck(1.5,1.5);cyl(.055,2.35,M.steel,0,1.2,-.4);beam([0,2.36,-.4],[0,2.36,.25],.045,M.steel);cyl(.17,.045,M.steel,0,2.34,.25);box(.2,.3,.12,M.steel,0,1.15,-.32);}
  function kioskUnit(pw,ph,standH,led,body){
    const scr=mat('Kiosk_screen','#0d1f33'),ledM=mat('Kiosk_led','#37cfe0',true);ledM.emissiveIntensity=1.1;
    if(standH>.05){box(Math.max(pw,.5)*.95,.08,.5,M.steel,0,.04,0);box(Math.max(pw*.55,.22),standH,.26,body,0,standH/2+.04,0);}
    const cy=(standH>.05?standH:.95)+ph/2+.04;
    if(led)box(pw+.16,ph+.16,.1,ledM,0,cy,0);
    box(pw+.08,ph+.08,.14,body,0,cy,.04);
    box(pw,ph,.04,scr,0,cy,.12);
    cyl(.02,.03,M.steel,0,cy+ph/2+.06,.1,Math.PI/2);
  }
  function chargerUnit(kind){
    const white=mat('ERS_white','#eef0ee'),bio=mat('ERS_bio','#c7b485'),body=mat('Charger_body','#23272e'),green=mat('ERS_green','#39c58f',true);green.emissiveIntensity=.7;
    const conn=(x,z)=>box(.1,.14,.08,M.rubber,x,.95,z);
    if(kind==='biobased'){box(.4,1.5,.32,bio,0,.75,0);box(.34,.08,.3,green,0,1.46,0);for(const x of [-.13,.13])conn(x,.17);box(.5,.5,.18,bio,0,.9,-.4);return;}
    if(kind==='floor-double'){box(.26,1.01,.18,body,0,.505,0);box(.2,.14,.02,green,0,.86,.1);for(const x of [-.08,.08])cyl(.04,.4,M.rubber,x,.5,.12);return;}
    if(kind==='parking-ac'){box(.3,1.4,.3,white,0,.7,0);cyl(.12,.04,green,0,1.2,.16,Math.PI/2);for(const x of [-.1,.1])conn(x,.16);return;}
    if(kind==='parking-dc'){box(.7,1.7,.5,body,0,.85,0);box(.5,.4,.04,mat('DC_screen','#10233a'),0,1.3,.26);for(const x of [-.22,.22])cyl(.05,.7,M.rubber,x,.6,.28);box(.74,.06,.54,green,0,1.72,0);return;}
    if(kind==='mobile'){box(1.0,.25,.8,M.concrete,0,.125,0);box(.6,1.0,.5,mat('ERS_blueframe','#2a5bd0'),0,.75,0);box(.5,.7,.44,white,0,.7,.03);for(const x of [-.16,.16])cyl(.04,.5,M.rubber,x,.55,.26);return;}
    if(kind==='home'){box(.35,.42,.16,white,0,.9,0);cyl(.07,.03,green,0,1.05,.09,Math.PI/2);conn(0,.1);box(.1,.3,.08,M.rubber,0,.55,.08);return;}
    if(kind==='bike'){for(const x of [-.55,.55])box(.1,1.3,.1,body,x,.65,0);box(1.2,.12,.12,body,0,1.3,0);for(const x of [-.55,.55])box(.16,.2,.26,body,x,1.05,0);box(.5,.06,.3,green,0,1.37,0);return;}
    if(kind==='master'){box(.5,1.6,.35,body,0,.8,0);box(.42,.5,.03,mat('DC_screen','#10233a'),0,1.12,.18);box(.54,.08,.39,green,0,1.6,0);for(const y of [.4,.55,.7])box(.32,.04,.02,green,0,y,.18);return;}
  }
  function sensorUnit(kind){
    const casing=mat('Sensor_casing','#eceef0'),dark=mat('Sensor_dark','#2a2f36'),led=mat('Sensor_led','#4fd38a',true);led.emissiveIntensity=.9;
    if(kind==='dome'){cyl(.11,.04,casing,0,1.42,0);mesh(new T.SphereGeometry(.1,18,10,0,Math.PI*2,0,Math.PI/2),casing,0,1.44,0);box(.03,.01,.03,led,.05,1.45,.05);return;}  // ceiling sensor
    if(kind==='post'){cyl(.03,1.0,dark,0,.5,0);box(.12,.14,.08,casing,0,1.0,0);cyl(.012,.3,dark,0,1.25,0);box(.02,.02,.02,led,0,1.08,.045);return;}  // ground/soil sensor on stake
    if(kind==='gateway'){cyl(.06,1.5,dark,0,.75,0);box(.2,.28,.1,casing,0,1.6,0);cyl(.012,.4,dark,-.05,1.9,0);cyl(.012,.4,dark,.05,1.9,0);box(.03,.02,.02,led,0,1.68,.055);return;}  // LoRaWAN gateway pole
    box(.09,.13,.05,casing,0,1.2,0);box(.05,.04,.02,dark,0,1.2,.03);box(.015,.015,.01,led,.025,1.26,.03);cyl(.006,.12,dark,0,1.33,0);return;  // wall/box sensor (default)
  }
  function inliteLight(kind){
    const metal=mat('IL_metal','#3a3f45'),dark=mat('IL_dark','#23262b'),warm=mat('IL_warm','#ffd9a0',true);warm.emissiveIntensity=1.15;
    if(kind==='grondspot'){cyl(.055,.045,metal,0,.022,0);cyl(.04,.014,warm,0,.05,0);return;}
    if(kind==='padlamp'){cyl(.028,.5,metal,0,.25,0);cyl(.05,.06,dark,0,.52,0);cyl(.036,.018,warm,0,.5,0);return;}
    if(kind==='wandlamp'){box(.1,.16,.06,metal,0,1.4,0);box(.07,.02,.045,warm,0,1.33,.02);box(.07,.02,.045,warm,0,1.47,.02);return;}
    if(kind==='hub'){box(.2,.26,.14,dark,0,.6,0);box(.14,.05,.02,warm,0,.72,.075);cyl(.01,.1,metal,.075,.8,0);return;}
    box(.08,.08,.05,metal,0,1.28,0);cyl(.028,.02,warm,0,1.28,.03);return;
  }
  return {'pitch-motorhome':motorhome,'pitch-camping':pitch,'sanitary-single':()=>sanitary(1),'sanitary-duo':()=>sanitary(2),'sanitary-quad':()=>sanitary(4),'pod-compact':()=>pod(),'pod-family':()=>pod(true),'outdoor-shower':shower,'fec-battle-square':battle,'fec-shuffle':shuffle,'fec-formula':formula,'fec-mission-floor':()=>mission(),'fec-mission-laser':()=>mission(true),'_kartTrack':(w,d,layout)=>kart(w,d,layout),'fec-kart-s':()=>kart(30,20,'acht'),'fec-kart-m':()=>kart(50,30,'acht'),'fec-kart-xl':()=>kart(70,45,'acht'),'fec-kart-s-lagune':()=>kart(30,20,'lagune'),'fec-kart-m-lagune':()=>kart(50,30,'lagune'),'fec-kart-xl-lagune':()=>kart(70,45,'lagune'),'fec-kart-s-spiraal':()=>kart(30,20,'spiraal'),'fec-kart-m-spiraal':()=>kart(50,30,'spiraal'),'fec-kart-xl-spiraal':()=>kart(70,45,'spiraal'),'fec-arcade':arcade,'fec-hockey':hockey,'fec-vr':vr,'fec-wall':()=>play('wall'),'fec-ballpit':()=>play('ballpit'),'fec-softplay':()=>play('softplay'),'fec-trampoline':()=>play('trampoline'),'fec-cafe':cafe,
    'ers-biobased':()=>chargerUnit('biobased'),'ers-master':()=>chargerUnit('master'),'ers-floor-double':()=>chargerUnit('floor-double'),'ers-parking-ac':()=>chargerUnit('parking-ac'),'ers-parking-dc':()=>chargerUnit('parking-dc'),'ers-mobile':()=>chargerUnit('mobile'),'ers-home':()=>chargerUnit('home'),'ers-bike':()=>chargerUnit('bike'),
    'qiox-amigo':()=>kioskUnit(.42,.6,.9,false,mat('QIOX_body','#1f242b')),'qiox-friend':()=>kioskUnit(.44,.62,.95,true,mat('QIOX_body','#1f242b')),'qiox-buddy':()=>kioskUnit(.5,.7,1.0,true,mat('QIOX_body','#1f242b')),'qiox-ally':()=>kioskUnit(.58,.82,1.05,true,mat('QIOX_body','#1f242b')),'qiox-mate':()=>kioskUnit(.66,.98,1.1,true,mat('QIOX_body','#161a1f')),
    'ik-portrait-sm':()=>kioskUnit(.44,.78,1.1,false,mat('IK_body','#2c333b')),'ik-portrait-lg':()=>kioskUnit(.72,1.28,1.0,false,mat('IK_body','#2c333b')),'ik-landscape-lg':()=>kioskUnit(1.28,.72,1.1,false,mat('IK_body','#2c333b')),'ik-display-lg':()=>kioskUnit(.72,1.28,1.1,false,mat('IK_body','#1b2026')),'ik-tilt-sm':()=>kioskUnit(.44,.6,.9,false,mat('IK_body','#2c333b')),'ik-tilt-lg':()=>kioskUnit(.82,.5,.9,false,mat('IK_body','#2c333b')),'ik-wall':()=>kioskUnit(.56,.86,0,false,mat('IK_body','#2c333b')),
    'sensor-dome':()=>sensorUnit('dome'),'sensor-box':()=>sensorUnit('box'),'sensor-post':()=>sensorUnit('post'),'sensor-gateway':()=>sensorUnit('gateway'),
    'il-grondspot':()=>inliteLight('grondspot'),'il-padlamp':()=>inliteLight('padlamp'),'il-wandlamp':()=>inliteLight('wandlamp'),'il-hub':()=>inliteLight('hub'),'il-sensor':()=>inliteLight('sensor')};
}