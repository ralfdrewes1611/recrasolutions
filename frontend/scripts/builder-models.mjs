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
  function kart(w,d){
    platform(w,d);
    box(w,.03,d,apron,0,.1,0);                                   // facility tarmac apron
    const TWO=Math.PI*2, H=Math.min(2.9,Math.max(2.2,d*.07)), A=w*.4, B=d*.82;
    const angGap=t=>{const dd=Math.abs(t-Math.PI/2);return Math.min(dd,TWO-dd);};
    const P=t=>new T.Vector3(A*Math.cos(t), H*Math.exp(-(((angGap(t))/.95)**2)), (B/2)*Math.sin(2*t));
    const Tn=t=>{const v=new T.Vector3(-A*Math.sin(t),0,B*Math.cos(2*t));return v.lengthSq()<1e-6?new T.Vector3(1,0,0):v.normalize();};
    const roadW=Math.min(3.4,Math.max(2.2,Math.min(w,d)*.095)), half=roadW/2, count=300;
    // asphalt ribbon following the 3D flyover curve
    const pos=[];let pL=null,pR=null;
    for(let i=0;i<=count;i++){const t=i/count*TWO,p=P(t),v=Tn(t),n=new T.Vector3(-v.z,0,v.x);
      const L=p.clone().addScaledVector(n,half),R=p.clone().addScaledVector(n,-half);
      if(pL){pos.push(pL.x,pL.y+.14,pL.z, pR.x,pR.y+.14,pR.z, R.x,R.y+.14,R.z);
             pos.push(pL.x,pL.y+.14,pL.z, R.x,R.y+.14,R.z, L.x,L.y+.14,L.z);}
      pL=L;pR=R;}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();mesh(geo,asphalt,0,0,0);
    // kerbs, armco barriers, tyre stacks, support pillars
    for(let i=0;i<count;i+=3){const t=i/count*TWO,p=P(t),v=Tn(t),n=new T.Vector3(-v.z,0,v.x),ry=Math.atan2(-v.z,v.x);
      for(const s of [1,-1]){const q=p.clone().addScaledVector(n,s*(half+.1));box(.62,.07,.3,(i/3)%2?red:M.white,q.x,p.y+.18,q.z,ry);}
      if(p.y>.55)for(const s of [1,-1]){const q=p.clone().addScaledVector(n,s*(half+.08));box(.5,.5,.12,blue,q.x,p.y+.45,q.z,ry);}  // glowing parapet marks the raised deck
      else if(i%12===0)for(const s of [1,-1]){const q=p.clone().addScaledVector(n,s*(half+.45));box(1.3,.44,.1,M.steel,q.x,p.y+.45,q.z,ry);box(.1,.6,.1,M.frame,q.x,p.y+.3,q.z,ry);}
      if(i%30===0&&p.y<.55)for(const s of [1,-1]){const q=p.clone().addScaledVector(n,s*(half+.75));for(let k=0;k<3;k++)cyl(.26,.2,M.rubber,q.x,p.y+.1+k*.22,q.z,Math.PI/2);}
      if(p.y>.45&&i%8===0)box(.5,p.y+.14,.5,M.concrete,p.x,(p.y+.14)/2,p.z);}        // support pillars under the flyover
    // a field of karts on both levels, oriented to the racing line
    const kart1=(p,v,col)=>{const n=new T.Vector3(-v.z,0,v.x),ry=Math.atan2(-v.z,v.x),
      put=(lf,ls,ly,a,h,b,m)=>{const c=p.clone().addScaledVector(v,lf).addScaledVector(n,ls);box(a,h,b,m,c.x,p.y+ly,c.z,ry);};
      put(0,0,.26,1.55,.1,.8,col);put(.82,0,.28,.52,.12,.52,col);put(-.64,0,.36,.55,.26,.62,M.rubber);
      put(-.08,0,.46,.44,.34,.46,M.frame);put(0,.44,.28,.95,.16,.3,col);put(0,-.44,.28,.95,.16,.3,col);
      put(-.22,0,.72,.1,.52,.1,M.steel);put(.22,0,.5,.26,.06,.22,M.frame);
      for(const lf of [.56,-.56])for(const ls of [.52,-.52])put(lf,ls,.25,.52,.36,.3,M.rubber);};
    const cols=[red,teal,yellow,blue,M.white];
    for(let k=0;k<9;k++){const t=k/9*TWO+.18;kart1(P(t),Tn(t),cols[k%5]);}
    // start/finish gantry + grid over the ground-level straight
    const gp=P(0),gv=Tn(0),gn=new T.Vector3(-gv.z,0,gv.x),gry=Math.atan2(-gn.z,gn.x);
    for(const s of [1,-1]){const q=gp.clone().addScaledVector(gn,s*(half+.8));box(.3,4.6,.3,M.frame,q.x,2.3,q.z);}
    box((half+.95)*2,.5,.4,M.frame,gp.x,4.55,gp.z,gry);box((half+.9)*2,.78,.14,red,gp.x,3.95,gp.z,gry);box((half+.5)*2,.4,.16,M.white,gp.x,3.95,gp.z+.02,gry);
    for(let a=0;a<8;a++)for(let b=0;b<4;b++){const c=gp.clone().addScaledVector(gv,(a-4)*.72).addScaledVector(gn,(b-1.5)*(roadW/4));box(.6,.015,roadW/4*.86,(a+b)%2?M.white:M.frame,c.x,.16,c.z,Math.atan2(-gv.z,gv.x));}
    // grandstand on the near long side, tiers rising outward
    const gz=d*.46;
    for(let r=0;r<4;r++){const z=gz-r*.9,lift=(4-r)*.46;box(w*.52,lift,.9,M.concrete,0,lift/2,z);for(let s=0;s<9;s++)box(.5,.3,.56,[red,blue,M.white][(r+s)%3],-w*.23+s*(w*.46/8),lift+.16,z-.08);}
    const canz=gz+.6;for(const sx of [-1,1])cyl(.13,4,M.frame,sx*w*.26,2,canz);box(w*.6,.12,2.4,M.roof,0,4.1,canz,0,.12);
    // infield pit lane building with parked karts under a canopy
    const bx=-A*.52;box(3.2,2.6,8,M.ivory,bx,1.4,0);box(3.7,.16,8.5,M.roof,bx,2.78,0);box(2.4,.05,2.2,M.blue,bx,2.86,-1.8);
    for(let z=-3;z<=3;z+=3)cyl(.1,3,M.frame,bx+2.4,1.5,z);box(1.8,.1,8.2,M.roof,bx+2.4,3.05,0);
    for(const z of [-2,0,2])kart1(new T.Vector3(bx+2.4,0,z),new T.Vector3(0,0,1),[red,teal,yellow][(z+2)/2]);
    // floodlight masts at the four corners
    for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*w*.46,z=sz*d*.45;cyl(.1,5,M.frame,x,2.5,z);box(1.8,.32,.5,M.frame,x,5.1,z);box(1.5,.2,.3,M.warm,x,4.98,z-sz*.28);}
  }
  function arcade(){platform(3,2);for(let i=0;i<3;i++){box(.75,1.65,.75,M.frame,-1+i,.9,-.35);screen(.57,.54,-1+i,1.42,.04);box(.73,.16,.9,i%2?teal:red,-1+i,.89,-.18);cyl(.025,.12,M.frame,-1.16+i,1.02,.2);cyl(.04,.025,yellow,-.8+i,.99,.2);}}
  function hockey(){platform(2.5,1.6);box(2.3,.18,1.3,M.frame,0,.86,0);box(2.15,.025,1.15,M.white,0,.97,0);box(.02,.01,1.13,red,0,.991,0);for(const x of [-.9,.9])for(const z of [-.46,.46])box(.12,.73,.12,M.frame,x,.4,z);for(const x of [-.8,.8])cyl(.09,.035,red,x,1.01,0);}
  function vr(){platform(5,4);for(const x of [-2.4,2.4])for(const z of [-1.9,1.9])box(.16,2.5,.16,M.frame,x,1.25,z);for(const z of [-1.9,1.9])box(5,.15,.15,teal,0,2.48,z);for(const x of [-1.1,1.1])for(const z of [-.8,.8]){cyl(.7,.02,blue,x,.08,z);beam([x,2.5,z],[x,1.6,z],.012,M.frame);box(.24,.13,.15,M.frame,x,1.5,z);}}
  function play(kind){room(6,5);if(kind==='wall'){screen(5,2.4,0,1.5,-2.36);return;}if(kind==='trampoline'){for(let x=-2;x<=2;x+=2)for(let z=-1.5;z<=1.5;z+=1.5){box(1.85,.32,1.35,blue,x,.23,z);box(1.62,.04,1.12,M.frame,x,.42,z);}return;}for(const x of [-2.8,2.8])box(.15,1.1,5,red,x,.6,0);box(5.6,1.1,.15,red,0,.6,2.4);if(kind==='ballpit'){for(let i=0;i<160;i++)mesh(new T.SphereGeometry(.13,6,5),[red,teal,yellow,blue][i%4],-2.5+(i%16)*.33,.3+((i*7)%3)*.12,-2.1+Math.floor(i/16)*.45);}else{for(let i=0;i<3;i++){box(1.4,1.5,.8,[red,blue,teal][i],-1.8+i*1.8,.83,-1);cyl(.2,2.6,yellow,-2.5+i*2.5,1.3,1.5);}box(4.8,.2,1.2,teal,0,2.2,-1);}}
  function cafe(){platform(6,4);for(const x of [-1.5,1.5]){cyl(.65,.08,M.deck,x,.82,0);cyl(.06,.7,M.frame,x,.43,0);chair(x,-.9);chair(x,.9,Math.PI);}box(5,1.15,.65,M.oak,0,.6,-1.65);screen(.45,.3,1,1.38,-1.6);}
  function shower(){deck(1.5,1.5);cyl(.055,2.35,M.steel,0,1.2,-.4);beam([0,2.36,-.4],[0,2.36,.25],.045,M.steel);cyl(.17,.045,M.steel,0,2.34,.25);box(.2,.3,.12,M.steel,0,1.15,-.32);}
  return {'pitch-motorhome':motorhome,'pitch-camping':pitch,'sanitary-single':()=>sanitary(1),'sanitary-duo':()=>sanitary(2),'sanitary-quad':()=>sanitary(4),'pod-compact':()=>pod(),'pod-family':()=>pod(true),'outdoor-shower':shower,'fec-battle-square':battle,'fec-shuffle':shuffle,'fec-formula':formula,'fec-mission-floor':()=>mission(),'fec-mission-laser':()=>mission(true),'fec-kart-s':()=>kart(30,20),'fec-kart-m':()=>kart(50,30),'fec-kart-xl':()=>kart(70,45),'fec-arcade':arcade,'fec-hockey':hockey,'fec-vr':vr,'fec-wall':()=>play('wall'),'fec-ballpit':()=>play('ballpit'),'fec-softplay':()=>play('softplay'),'fec-trampoline':()=>play('trampoline'),'fec-cafe':cafe};
}