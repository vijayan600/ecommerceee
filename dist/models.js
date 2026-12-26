'use strict';
// Procedural product models. Local Y points up, Z points towards the customer.
// The store uses lighter geometry. The inspection view rebuilds the same parts at full detail.
const Studio=(()=>{
 const T=THREE,pi=Math.PI,tau=2*pi;
 const steel='#e5e6e6',alloy='#979ca2',black='#20242a',ink='#101217',ruby='#911338',cream='#fffaf0',gold='#e4ab40',copper='#d47b4e',red='#d72821',teal='#13a999',blue='#1747b1';
 const mats=new Map(),tiles=new Map();
 // Photo UV atlas from the shop scans. The same maps are used at both levels of detail.
 const prints={"preethi":[9,9,238,110],"suguna":[265,9,238,110],"curry":[521,9,238,110],"usha":[777,9,238,110],"crompton":[1033,9,238,110],"prestige":[1289,9,238,110],"milton":[1545,9,238,110],"cello":[1801,9,238,110],"lakshmi":[9,137,238,110],"smart":[265,137,238,110],"floral":[521,137,238,110],"deluxe":[777,137,238,110],"maruthi":[1033,137,238,110],"laana":[1289,137,238,110],"tag":[1545,137,238,110],"brandFan":[1801,137,238,110],"mixer":[9,265,494,366],"grinder":[521,265,494,366],"cooker":[1033,265,494,366],"smartbox":[1545,265,494,366],"iron":[9,649,494,366],"steam":[521,649,494,366],"thermos":[1033,649,494,366],"cup":[1545,649,494,366],"induction":[9,1033,494,366],"hotbox":[521,1033,494,366],"vivo":[1033,1033,494,366],"fan":[1545,1033,494,366],"fanSide":[9,1417,494,366],"topCooker":[521,1417,494,366],"topMixer":[1033,1417,494,366],"topGrinder":[1545,1417,494,366]};
 let atlas,refresh,lighting;
 function decal(parent,key,w,h,x,y,z,r=0,angle=0,dr=0){
   if(!atlas){
     const file='assets/r24.webp';
     atlas=new T.TextureLoader().load(typeof images==='undefined'?file:images[file],()=>refresh?.());
     atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
   }
   const [u,v,a,b]=prints[key],type=v<256?'label':'paper';
   if(!mats.has(type))mats.set(type,new T.MeshStandardMaterial({map:atlas,roughness:type==='label'?.31:.56,metalness:.035,alphaTest:.44,emissiveMap:atlas,emissive:0xffffff,emissiveIntensity:.09,side:T.FrontSide}));
   const geo=r?new T.CylinderGeometry(r+dr,r-dr,h,16,1,true,angle-w/(2*r),w/r):new T.PlaneGeometry(w,h);
   const uv=geo.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,(u+a*uv.getX(i))/2048,1-(v+b*(1-uv.getY(i)))/2048);
   return mesh(parent,geo,mats.get(type),x,y,z)
 }
 // Reconstruct the fine lettering of the die-cut stickers that is very small in the scans.
 function transfer(parent,name,r,y,w,h,a=0,dr=0){
   const key='ink:'+name;
   if(!mats.has(key)){
     const c=document.createElement('canvas');c.width=512;c.height=256;
     const p=c.getContext('2d');
     const print=(word,font,color,x,y,width,outline=0)=>{
       p.font=font;p.textAlign='center';p.textBaseline='middle';p.lineJoin='round';
       if(outline){p.strokeStyle='#fffcf3';p.lineWidth=outline;p.strokeText(word,x,y,width)}
       p.fillStyle=color;p.fillText(word,x,y,width);
     };
     const oval=(color,x,y,w,h)=>{p.fillStyle=color;p.beginPath();p.ellipse(x,y,w,h,0,0,tau);p.fill()};
     if(name==='maruthi'){
       oval('#b62322',256,90,198,89);oval('#fffbeb',256,90,192,84);oval('#ceb16d',256,90,182,77);
       oval('#fff9dc',256,90,176,71);p.fillStyle='#aa2024';p.fillRect(84,57,344,61);
       print('MARUTHI','bold 60px Georgia','#fffceb',256,91,326);
       print('STAINLESS STEEL','bold 19px Arial','#95652b',256,138,222);
       p.fillStyle='#bc3028';p.fillRect(14,170,484,84);
       print('PLAZMA WELD','bold 55px Arial','white',256,199,451);
       print('','bold 23px Arial','#fff6db',256,237,423);
     }else if(name==='deluxe'){
       print('Delu','bold 168px Georgia','#9a1721',155,138,285,30);
       print('e','bold 165px Georgia','#97171f',445,142,92,30);
       print('X','italic bold 220px Arial','#10214a',349,135,126,22);
     }else if(name==='laana'){
       p.fillStyle='#f0d898';p.fillRect(0,0,512,256);p.fillStyle='#46141a';p.fillRect(3,4,506,158);
       print('L A A N A','bold 104px Georgia','#ffe3a3',256,92,468);
       print('STAINLESS STEEL','bold 37px Arial','#411d15',256,210,427);
     }else if(name==='size'){
       oval('#b51d19',256,126,240,124);print('3','bold 211px Arial','white',256,134,216);
     }else if(name==='milton'){
       p.translate(256,128);p.scale(1,1.75);print('MILTON','96px Arial','#212126',0,0,482);
     }
     const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
     mats.set(key,new T.MeshStandardMaterial({map,roughness:.38,alphaTest:.39,side:T.FrontSide}))
   }
   return mesh(parent,new T.CylinderGeometry(r+dr,r-dr,h,16,1,true,a-w/(2*r),w/r),mats.get(key),0,y,0);
 }
 function shopEnvironment(values,w,h){lighting={values,w,h}}
 function polished(color){
   const key='abs:'+color;
   if(!mats.has(key))mats.set(key,new T.MeshPhysicalMaterial({color,roughness:.205,metalness:.056,clearcoat:.68,clearcoatRoughness:.108,side:T.DoubleSide}));
   return mats.get(key)
 }

 function material(color){
   if(color.isMaterial)return color;
   if(!mats.has(color)){
     const metal=[steel,alloy,copper,gold].includes(color);
     mats.set(color,new T.MeshStandardMaterial({color,metalness:metal?.96:.12,roughness:metal?(color===alloy?.36:color===steel?.116:.18):.33,side:T.DoubleSide}));
   }
   return mats.get(color);
 }
 function stamp(text,bg,fg=cream,font='bold 68px Georgia',w=512,h=128){
   const key=[text,bg,fg,font,w,h].join('|');
   if(!tiles.has(key)){
     const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
     ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=font;
     ctx.fillText(text,w/2,h*.52,w*.94);
     const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
     tiles.set(key,new T.MeshBasicMaterial({map}));
   }
   return tiles.get(key);
 }
 function place(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
 function mesh(g,geo,m,...pos){return place(g,new T.Mesh(geo,material(m)),...pos)}
 function box(g,m,w,h,d,x,y,z){return mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)}
 function face(g,m,w,h,x,y,z){return mesh(g,new T.PlaneGeometry(w,h),m,x,y,z)}
 function env(renderer,shop=false){
   if(shop&&lighting){
     const {w,h,values}=lighting;
     const src=new T.DataTexture(values,w,h,T.RGBAFormat,T.FloatType);
     src.mapping=T.EquirectangularReflectionMapping;src.flipY=true;src.needsUpdate=true;
     const gen=new T.PMREMGenerator(renderer),map=gen.fromEquirectangular(src).texture;
     gen.dispose();src.dispose();return map
   }
   // Broad softboxes, dark flags and a warm floor reflected in the metal.
   const w=512,h=256,data=new Float32Array(w*h*4);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const x=i/w,y=j/h;
     let l=.08+.5*Math.max(0,y-.45)+.28*Math.max(0,Math.cos((y-.34)*13));
     for(let [u,v,r,k] of [[.02,.22,.05,2],[.22,.28,.045,4],[.34,.38,.014,2],[.56,.245,.071,3.5],[.8,.25,.035,4],[.905,.35,.009,2]]){
       l+=k*Math.exp(-Math.pow((x-u)/r,8)-Math.pow((y-.61)/v,8));
     }
     if(y>.78)l+=1.25;if(y<.3)l+=.36;
     const offset=(j*w+i)*4;
     data.set([l*(y<.4?1.08:1),l,l*(y<.4?.9:1.04),1],offset);
   }
   const t=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true;
   const gen=new T.PMREMGenerator(renderer),map=gen.fromEquirectangular(t).texture;gen.dispose();t.dispose();return map;
 }
 // Surface finish maps in object space UVs, shared across all copies.
 function finish(key,color,metalness,roughness,kind='brushed'){
   if(mats.has(key))return mats.get(key);
   const mat=new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
   const n=256,data=new Uint8Array(n*n*4);
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const a=(j*n+i)*4,u=(i%32)/16-1,v=(j%32)/16-1;
     let x=.005*(Math.random()-.5),y=.022*Math.sin(j*18.48)+.016*(Math.random()-.5);
     if(kind==='hammer'){
       const dx=((i+16*(Math.floor(j/32)%2))%32)/16-1;
       const f=Math.max(0,1-dx*dx-v*v);
       x+=dx*f*.69;y+=v*f*.69;
     }
     if(kind==='speckle'){x+=.23*(Math.random()-.5);y+=.23*(Math.random()-.5)}
     data[a]=128+124*x;data[a+1]=128+124*y;data[a+2]=254;data[a+3]=255;
   }
   const map=new T.DataTexture(data,n,n);
   map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
   map.repeat.set(kind==='hammer'?4:2,kind==='hammer'?1.5:2);map.needsUpdate=true;mat.normalMap=map;
   mats.set(key,mat);return mat;
 }
 const satin=finish('satin','#d4d4ce',.93,.245),dimple=finish('dimple','#d8dcdd',.96,.15,'hammer'),
 beaten=finish('beaten','#d88952',.94,.19,'hammer'),cast=finish('iron','#29282b',.62,.39,'speckle'),
 enamel=finish('enamel','#113591',.78,.19),porcelain=finish('stone','#f1efe9',.16,.255),panGold=finish('brass','#dba752',.87,.24);
 function woven(){
   if(mats.has('weave'))return mats.get('weave');
   const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,64,17);ctx.fillRect(0,0,16,64);
   const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(94,38);
   const m=new T.MeshStandardMaterial({map:tex,roughness:.47,metalness:.68,transparent:true,side:T.DoubleSide,depthWrite:false});
   mats.set('weave',m);return m
 }
 function gradientBottle(){
   if(mats.has('sunrise'))return mats.get('sunrise');
   const c=document.createElement('canvas');c.width=16;c.height=256;const ctx=c.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,256);
   ['#f397aa','#f7bb94','#fbdc9c','#75ced3','#188acb'].forEach((v,i)=>grad.addColorStop(i/4,v));ctx.fillStyle=grad;ctx.fillRect(0,0,16,256);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   const m=new T.MeshStandardMaterial({map,metalness:.26,roughness:.318});mats.set('sunrise',m);return m;
 }
 function model(id,detail=false){
   const root=new T.Group(),lid=new T.Group(),motor=new T.Group();
   root.add(lid,motor);
   let g=root;
   const N=detail?96:32,Q=detail?12:5;
   const round=(m,w,h,d,r,x,y,z)=>mesh(g,new T.RoundedBoxGeometry(w,h,d,detail?3:1,r),m,x,y,z);
   const block=(m,...args)=>box(g,m,...args);
   const cyl=(m,r,h,x,y,z,r2=r)=>mesh(g,new T.CylinderGeometry(r,r2,h,N),m,x,y,z);
   const lathe=(m,points,x=0,y=0,z=0)=>mesh(g,new T.LatheGeometry(points.map(([r,v])=>new T.Vector2(r,v)),N),m,x,y,z);
   const loop=(m,r,t,x,y,z,angle=pi/2)=>{const o=mesh(g,new T.TorusGeometry(r,t,Q,N),m,x,y,z);o.rotation.x=angle;return o};
   const ball=(m,a,b,c,x,y,z)=>{const o=mesh(g,new T.SphereGeometry(1,detail?42:16,detail?24:9),m,x,y,z);o.scale.set(a,b,c);return o};
   const tube=(m,r,...pts)=>mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),detail?32:10,r,Q),m);
   const front=(m,r,h,x,y,z)=>{const o=cyl(m,r,h,x,y,z);o.rotation.x=pi/2;return o};
   function label(text,x,y,z,w,h,bg=black){face(g,stamp(text,bg,cream,'bold 63px Georgia'),w,h,x,y,z)}
   const sides=fn=>[-1,1].forEach(fn);
   function grip(x,y,z=0){
     tube(black,.069,[x,y,z],[x+.35,y+.04,z],[x+.43,y-.3,z],[x+.36,y-.64,z],[x,y-.6,z]);
   }
   function lugs(r,y){
     sides(s=>{
       tube(steel,.036,[s*r,y,-.19],[s*(r+.22),y+.14,-.18],[s*(r+.28),y+.19,0],[s*(r+.22),y+.14,.18],[s*r,y,.19]);
       for(const k of [-1,1])ball(alloy,.057,.062,.05,s*(r-.02),y,.185*k)
     });
   }
   function dome(r,h,shade=steel){
     g=lid;
     lathe(shade,[[0,0],[r,0],[r+.017,.022],[r,.06],[r*.84,.1],[r*.73,.16],[r*.42,.21],[0,.22]],0,h);
     loop(steel,r,.025,0,h+.01,0);cyl(black,.095,.13,0,h+.25,0);ball(black,.158,.073,.158,0,h+.325,0);g=root;
   }
   function bin(x,z,y,r,h,m=steel,cap=true){
     lathe(m,[[0,0],[r*.9,0],[r,.045],[r,h-.025],[r*1.025,h],[r*.96,h],[r*.95,.06],[0,.06]],x,y,z);
     if(cap){
       g=lid;cyl(m,r*1.035,.074,x,y+h,z);loop(m,r*1.024,.018,x,y+h+.037,z);cyl(m,r*.8,.024,x,y+h+.045,z);g=root;
     }
   }
   function millBowl(x,h,r,dispenser=false){
     cyl(ink,r*.92,.067,x,h+.028,0);
     lathe(steel,[[0,0],[r*.89,0],[r*.976,.022],[r,.049],[r,.116],[r-.009,.128],[r,.144],[r+.005,.711],[r,.796],[r+.009,.824],[r+.027,.835],[r+.021,.857],[r-.018,.859],[r-.024,.802],[r-.026,.101],[0,.101]],x,h+.038);
     for(const y of [.067,.158,.186,.851,.898])loop(steel,r+.004,.009,x,h+y,0);
     for(const y of [.24,.298,.72,.76])loop(satin,r+.004,.0035,x,h+y,0);
     if(detail){
       cyl(cast,r*.935,.113,x,h+.183,0);
       sides(s=>{
         cyl(cast,.197,.304,x+s*.229,h+.452,0).rotation.z=pi/2;
         cyl(steel,.044,.162,x+s*.399,h+.458,0).rotation.z=pi/2
       });
       cyl(porcelain,.053,.555,x,h+.503,0);
       round(porcelain,r*1.62,.095,.108,.037,x,h+.747,0)
     }
     g=lid;
     const frost=clearShell('#d9e0e3',dispenser?.56:.8);
     lathe(frost,[[r+.026,0],[r+.04,.018],[r+.028,.039],[r*.86,.084],[r*.59,.119],[r*.32,.136],[0,.14],[0,.113],[r*.66,.082],[r*.976,.023],[r+.026,0]],x,h+.89);
     loop(porcelain,r+.024,.015,x,h+.905,0);
     if(dispenser){cyl(frost,.106,.078,x,h+1.056,0);loop(satin,.104,.006,x,h+1.094,0)}
     g=root
   }

   const grinders={'4-0':ruby,'4-2':'#ef2883','4-3':'#262287','19-1':'#781436'};
   const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i,i*tau/n)};
   const gripBlue='#247ead',lime='#86be2a',lemon='#f3bc18',peach='#f08866';
   const clearShell=(tint,opacity)=>new T.MeshStandardMaterial({color:tint,metalness:.18,roughness:.128,side:T.DoubleSide,transparent:true,opacity,depthWrite:false});
   function rim(r,y,m=steel,t=.018){loop(m,r,t,0,y,0)}
   function bowlBody(m,r,b,h,y=0){
     lathe(m,[[0,0],[b*.91,0],[b,.034],[b*1.05,.12*h],[r*.955,h*.841],[r,h*.96],[r,h],[r-.036,h],[r*.92,h*.854],[b-.018,.086],[0,.052]],0,y);
     rim(r,y+h);rim(b*.934,y+.021,m,.012)
   }
   function kettleHandle(m,x,h){
     tube(m,.062,[x,h,0],[x+.395,h+.079,0],[x+.49,h-.14,0],[x+.369,h-.626,0],[x+.079,h-.683,0]);
   }
   function panHandle(y,r){
     round(alloy,.34,.092,.164,.02,r+.123,y,0).rotation.z=.108;
     round(black,1.13,.137,.201,.065,r+.815,y+.083,0).rotation.z=.088;
     loop(satin,.056,.014,r+1.254,y+.156,0);
     for(let z of [-.076,.076])ball(satin,.042,.042,.036,r-.036,y,z)
   }
   function clips(r,h){
     sides(s=>{
       round(satin,.115,.305,.234,.024,r*s,h-.062,0);
       block(steel,.048,.123,.174,s*(r+.055),h-.079,0);
       tube(steel,.014,[r*s,h-.11,.131],[(r+.099)*s,h+.115,.126],[(r+.099)*s,h+.115,-.126],[r*s,h-.11,-.131]);
     })
   }
   function wireHandle(m,y,r){
     sides(s=>front(m,.077,.112,r*s,y,0));
     tube(m,.024,[-r,y,0],[-r*.98,y+.51*r,0],[-r*.64,y+.947*r,0],[0,y+1.13*r,0],[r*.64,y+.947*r,0],[r*.98,y+.51*r,0],[r,y,0])
   }
   function paddle(m,points,d){
     const path=new T.Shape(points.map(v=>new T.Vector2(...v)));
     return mesh(g,new T.ExtrudeGeometry(path,{depth:d,bevelSegments:detail?3:1,bevelThickness:.009,bevelSize:.008}),m,0,0,-d/2);
   }
   if(id==='4-7'||id==='19-4'){
     const triple=id==='19-4',W=3.16,D=triple?1.98:1.53;
     sides(a=>sides(b=>cyl(black,.082,.129,a*1.32,.068,b*(D/2-.21))));
     round(triple?black:satin,W-.11,.32,D-.07,.064,0,.234,0);
     round(triple?ink:steel,W,.068,D,.032,0,.417,0);
     for(const [x,z,r] of triple?[[-.981,.152,.44],[0,-.396,.37],[.965,.126,.48]]:[[-.806,0,.528],[.783,0,.441]]){
       cyl(ink,r,.046,x,.463,z);loop(satin,r*.893,.028,x,.486,z);
       cyl(alloy,r*.475,.085,x,.501,z);cyl(panGold,r*.398,.052,x,.56,z);cyl(cast,r*.28,.019,x,.589,z);
       loop(black,r*.92,.034,x,.558,z);
       each(4,(i,a)=>round(cast,r*.58,.126,.052,.018,x+Math.cos(a)*r*.835,.578,z-Math.sin(a)*r*.835).rotation.y=a);
       front(steel,.119,.055,x,.246,D/2-.016);front(black,.103,.104,x,.246,D/2+.045);
       round(ink,.067,.188,.102,.032,x,.252,D/2+.091);block(cream,.019,.04,.008,x,.302,D/2+.145);
       if(detail)each(28,(i,a)=>cyl(ink,.011,.009,x+.339*r*Math.cos(a),.589,z+.339*r*Math.sin(a)))
     }
     
   }else if(['4-8','4-9','4-13'].includes(id)){
     const high=id==='4-13',flat=id==='4-8',r=high?.615:1,d=high?1.14:flat?.102:.387;
     bowlBody(high?satin:cast,r,high?.56:flat?.917:.663,d);
     if(high){rim(.605,.161);rim(.602,.202);rim(.612,1.04)}
     panHandle(d*.79,r);cyl(satin,r*(high?.86:.65),.033,0,.004,0);
     if(detail)each(7,i=>rim(r*(.25+.057*i),-.012,alloy,.004))
   }else if(id==='4-10'){
     bin(0,0,0,.725,1.279,dimple,false);rim(.731,.088);rim(.731,1.207);
     tube(black,.078,[.57,1.047,.384],[.818,1.059,.346],[.948,.87,.211],[.846,.673,.061],[.731,.534,.014]);
     g=lid;lathe(steel,[[0,1.243],[.746,1.243],[.769,1.282],[.764,1.359],[.707,1.411],[.57,1.442],[0,1.457]]);
     rim(.761,1.308);rim(.756,1.37);g=root
   }else if(id==='4-11'||id==='4-12'){
     if(id==='4-11')bowlBody(satin,1,.492,.721);
     else{bowlBody(steel,1,.85,.122);rim(.806,.058,satin,.01);rim(.748,.056,steel,.009)}
   }else if(['7-3','7-4','7-5','7-7','7-10','12-7','12-8'].includes(id)){
     const grater=id==='12-8',yellow=id==='12-7',long=id==='7-4'||id==='7-5'||id==='7-10',h=long?2.15:1.68;
     const m=yellow?lemon:grater?gripBlue:steel;
     if(grater){
       round(m,.886,1.264,.093,.046,0,.64,0);round(satin,.758,1.095,.048,.022,0,.632,.046);
       for(let i=0;i<6;i++)for(let j=0;j<8;j++){
         const x=(i-2.5)*.116,y=.182+j*.131;
         front(ink,.038,.012,x,y,.073);if(detail)ball(steel,.046,.024,.025,x,y-.023,.081);
       }
       tube(m,.047,[-.336,1.214,0],[-.31,1.557,0],[.31,1.557,0],[.336,1.214,0])
     }else{
       const a=id==='7-3'?.824:.702;
       round(m,yellow?.16:.101,h-a,.058,.027,0,(h+a)/2,0);
       loop(m,.067,.021,0,h+.037,0,0);
       if(id==='7-3'){
         sides(s=>round(steel,.084,.768,.059,.024,.292*s,.409,0));
         for(let i=-1;i<=1;i++)block(satin,.048,.574,.048,i*.142,.403,0);
         round(steel,.665,.15,.061,.029,0,.089,0);round(steel,.654,.142,.059,.029,0,.748,0);
         round(black,.166,.564,.091,.043,0,h-.288,0)
       }else{
         const r=yellow?.418:id==='7-7'?.375:.43;
         const meshHead=['7-7','12-7','7-10'].includes(id),deep=id==='7-4';
         const head=mesh(g,new T.SphereGeometry(r,detail?48:20,detail?22:9,0,tau,pi/2,pi/2),meshHead?woven():steel,0,r,0);
         head.scale.y=deep?.768:meshHead?.542:.124;head.rotation.x=pi/2;
         loop(m,r,.024,0,r,0,0);
         if(id==='7-5')for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
           const k=i*i+j*j;if(k<11)front('#454447',.034,.015,i*.119,r+j*.119,-.049*Math.sqrt(1-k*.075))
         }
         if(meshHead)tube(m,.02,[-.098,.022,0],[0,-.076,0],[.098,.022,0]);
         if(id==='7-10')each(4,i=>loop(steel,.093*(i+1),.012,0,r,-.218+.039*i,0));
       }
     }
   }else if(id==='7-6'){
     sides(s=>{round(satin,.077,1.679,.211,.032,s*.156,1.084,0).rotation.z=s*.112;
       ball(steel,.067,.228,.184,s*.231,.214,0).rotation.z=-s*.19;
       for(let i=0;i<5;i++)front(steel,.032,.314,s*.205,.116+i*.041,0)
     });loop(steel,.077,.028,0,1.92,0,0)
   }else if(id==='7-8'){
     each(2,i=>rim(.885,i*.146+.055,black,.046));
     each(4,(i,a)=>round(cast,.552,.25,.097,.038,.738*Math.cos(a),.143,-.738*Math.sin(a)).rotation.y=a)
   }else if(id==='7-9'){
     for(let i=0;i<3;i++){
       const y=i*.164,r=.696-i*.07;bowlBody(steel,r,r*.766,.646,y);
       tube(steel,.03,[r,y+.589,0],[r+.364,y+.615,0],[r+.379,y+.286,0],[r-.052,y+.246,0])
     }
   }else if(id==='3-4'){
     const pad=finish('pads','#306644',.03,.84,'speckle');
     [lemon,gripBlue,red,lime].forEach((m,i)=>{
       round(m,1.642,.223,.984,.06,0,.112+i*.261,0).rotation.y=.08*Math.sin(i*2);
       round(pad,1.636,.045,.974,.02,0,.24+i*.261,0).rotation.y=.08*Math.sin(i*2)
     })
   }else if(id==='3-5'||id==='3-9'||id==='146-9'){
     const lunch=id==='3-5',m=lunch?'#56738a':satin,h=lunch?.618:.147;
     round(m,2,.065,1.36,.031,0,.034,0);
     sides(s=>{round(m,1.93,h,.064,.031,0,h*.5+.022,s*.651);round(m,.062,h,1.311,.031,s*.968,h*.5+.022,0)});
     if(lunch){
       for(let i=0;i<7;i++)block('#7990a5',1.88,.012,.008,0,.079+i*.066,.686);
       g=lid;round('#344969',2.044,.123,1.412,.059,0,.683,0);round('#91a9bb',1.848,.035,1.2,.016,0,.751,0);
       round('#abc1cc',.586,.264,.118,.058,0,.595,.688);g=root
     }else if(id==='146-9'){
       round(steel,.056,.132,1.282,.026,.246,.111,0);
       for(let z of [-.22,.22])round(steel,.698,.132,.049,.024,.597,.111,z)
     }else sides(s=>tube(steel,.03,[s*.975,.136,-.352],[s*1.16,.207,-.286],[s*1.16,.207,.286],[s*.975,.136,.352]))
   }else if(id==='3-6'){
     lathe(steel,[[.995,0],[1,.387],[.96,.388],[.96,0],[.995,0]]);rim(1,.03);rim(1,.387);rim(.994,.092);
     mesh(g,new T.CircleGeometry(.984,N),woven(),0,.072,0).rotation.x=-pi/2
   }else if(id==='3-7'){
     bowlBody(porcelain,.999,.941,.463);each(7,(i,a)=>bin(i?.618*Math.cos(a):0,i?.618*Math.sin(a):0,.061,.269,.41,i?cream:lemon,false));
     g=lid;cyl(lime,1.026,.072,0,.507,0);rim(1.015,.539,lime,.033);cyl('#b4d734',.92,.02,0,.549,0);g=root
   }else if(id==='3-8'||id==='9-12'){
     const long=id==='9-12',r=long?.295:.607;
     ball(long?gripBlue:peach,r,.189,r,0,.409,0);
     if(long){round(gripBlue,.139,1.334,.135,.061,0,1.068,0);round('#bfe9d8',.165,.813,.172,.06,0,1.617,0);loop(steel,.071,.018,0,2.076,0,0)}
     else{ball(gripBlue,.334,.278,.334,0,.65,0);rim(.44,.525,porcelain,.045)}
     each(detail?49:18,(i,a)=>{const k=r*(i%3===0?.42:.8);cyl(i%2?cream:'#dbded5',.034,.366,k*Math.sin(a),.184,k*Math.cos(a),.056)})
   }else if(id==='3-10'){
     bin(0,0,0,.643,1.21,clearShell('#bbdfe9',.48),false);rim(.644,.09,porcelain);
     g=lid;cyl('#ef7197',.687,.195,0,1.269,0);rim(.675,1.358,peach);each(detail?64:20,(i,a)=>cyl(peach,.012,.115,.687*Math.sin(a),1.267,.687*Math.cos(a)));g=root
   }else if(id==='9-5'){
     bowlBody(satin,.471,.155,.413);ball(steel,.372,.236,.37,0,.441,0);
     sides(s=>{round(satin,1.512,.115,.172,.05,.985,.428+s*.166,0).rotation.z=.157*s;
       round(s===1?lemon:'#eb9a2a',.892,.14,.18,.06,1.364,.428+s*.224,0).rotation.z=.157*s});
     front(alloy,.122,.281,-.446,.417,0);front(steel,.069,.299,-.446,.417,0);
     each(7,(i,a)=>cyl(ink,.022,.036,.118*Math.sin(a),.01,.118*Math.cos(a)))
   }else if(id==='9-6'){
     cyl('#b0582b',.051,1.895,0,.971,0);cyl(peach,.083,.864,0,1.576,0);ball(lemon,.093,.074,.093,0,2.017,0);
     each(8,(i,a)=>{const f=mesh(g,new T.SphereGeometry(1,detail?26:10,detail?14:6),i%2?peach:red,.19*Math.sin(a),.225,.19*Math.cos(a));f.scale.set(.022,.219,.244);f.rotation.set(.45,a,0,'YXZ')})
   }else if(id==='9-7'){
     round(lime,.236,1.146,.146,.072,0,.626,0);round(black,.141,.713,.032,.016,0,.578,.072);
     tube(lime,.064,[-.392,1.644,0],[-.336,1.299,0],[0,1.109,0],[.336,1.299,0],[.392,1.644,0]);
     for(let y of [1.537,1.63])block(steel,.731,.076,.027,0,y,0);loop(steel,.054,.02,0,.093,.077,0)
   }else if(id==='9-8'||id==='9-13'||id==='19-7'){
     const big=id==='9-8',set=id==='19-7';
     function vessel(r,h,y){
       const points=[[0,0],[.48,0],[.614,.031],[.815,.116],[.97,.273],[1,.416],[.976,.501],[.91,.599],[.68,.767],[.63,.814],[.63,.88],[.675,.952],[.799,.98],[.795,1],[.743,1],[.604,.922],[.593,.818],[.873,.59],[.95,.427],[.945,.317],[.732,.108],[.527,.048],[0,.041]];
       lathe(steel,points.map(([x,z])=>[x*r,z*h]),0,y);rim(.801*r,y+h);rim(.629*r,y+.84*h);
       if(big){
         for(const [k,j] of [[4,5],[6,7]])lathe(satin,points.slice(k,j+1).map(([x,z])=>[x*r+.003,z*h]),0,y);
         rim(.675*r,y+h*.776);rim(.703*r,y+h*.756)
       }else if(!set){rim(.83*r,y+.668*h);rim(.861*r,y+.644*h)}
     }
     vessel(.898,big?1.785:set?1.015:1.279,0);if(set)vessel(.659,.825,1.013)
   }else if(id==='9-9'){
     bowlBody(steel,.884,.612,.671);lugs(.872,.532);
     lathe(copper,[[0,-.012],[.562,-.012],[.623,.027],[.657,.101],[.73,.265]]);rim(.712,.253,copper);rim(.878,.598)
   }else if(id==='9-10'){
     bin(0,0,0,.454,1.223,satin,false);dome(.449,1.224);grip(.455,1.107);
     tube(steel,.053,[-.428,.512,0],[-.61,.717,0],[-.796,1.322,0],[-.922,1.404,0]);
     rim(.456,.102);rim(.454,1.087)
   }else if(id==='9-11'){
     paddle(satin,[[-.1,.935],[-.087,2.148],[.018,1.99],[.168,1.609],[.193,.915]],.023);
     round(lime,.252,.978,.139,.068,0,.497,0);round(black,.279,.114,.176,.055,0,.925,0);
     for(let y of [.203,.68])front(steel,.039,.147,0,y,0)
   }else if(['11-5','11-6','11-7'].includes(id)){
     const sport=id==='11-5',travel=id==='11-7',m=sport?gradientBottle():travel?enamel:satin;
     const r=sport?.452:travel?.368:.406,n=travel?.204:r*.773;
     lathe(m,[[0,0],[r*.879,0],[r,.065],[r,1.589],[r*.976,1.697],[n+.023,1.873],[n,1.933],[n,2.057],[n-.042,2.057],[n-.042,1.929],[r-.059,1.619],[r-.049,.083],[0,.083]]);
     rim(r,.079,sport?peach:steel);rim(n,1.94,black,.026);rim(n,1.995);
     g=lid;
     if(sport){
       cyl(peach,.389,.289,0,2.075,0);round('#ffc5b7',.689,.227,.65,.104,0,2.227,0);
       front(porcelain,.096,.078,0,2.109,.373);loop(peach,.234,.036,0,2.346,0,0)
     }else if(travel){cyl(satin,.254,.356,0,2.139,0);rim(.252,2.265);rim(.256,1.986,black)}
     else{lathe(steel,[[.364,1.916],[.407,1.916],[.404,2.337],[.364,2.382],[0,2.383],[0,2.343],[.363,2.334],[.364,1.916]]);rim(.403,1.94);rim(.379,2.362)}
     g=root;
   }else if(id==='11-8'||id==='11-9'||id==='19-5'){
     const motor=id==='19-5',short=id==='11-9',base=motor?.937:.264,h=motor?1.496:short?.538:1.01,r=short?.667:.58;
     if(motor){
       lathe(porcelain,[[0,0],[.601,0],[.669,.067],[.683,.177],[.532,.827],[.442,.928],[0,.928]]);
       rim(.664,.095,gripBlue,.036);front(gripBlue,.197,.165,0,.37,.608);front(steel,.148,.068,0,.37,.702);block(ink,.025,.116,.016,0,.43,.741)
     }
     cyl(motor?black:gripBlue,.459,.172,0,base-.079,0,.389);rim(.417,base-.148,black,.035);
     bowlBody(motor?clearShell('#b0d8dd',.42):steel,r,.431,h,base);rim(r,base+h-.014,alloy);
     if(motor)each(8,(i,a)=>{const o=block('#a5c0bc',.021,h*.93,.024,.504*Math.sin(a),base+h*.476,.504*Math.cos(a));o.rotation.set(.088,a,0,'YXZ')});
     cyl(satin,.089,.176,0,base+.091,0);
     for(let i=0;i<2;i++)round(steel,.738,.036,.109,.015,0,base+.156,0).rotation.set(0,i*pi/2,.197);
     tube(gripBlue,.082,[r-.055,base+.79*h,0],[r+.262,base+.852*h,0],[r+.359,base+.68*h,0],[r+.292,base+.185*h,0],[.445,base+.129*h,0]);
     g=lid;cyl(gripBlue,r+.032,.11,0,base+h+.039,0);
     ball(motor?porcelain:clearShell('#b5d4e9',.62),r-.02,.207,r-.02,0,base+h+.086,0);cyl(gripBlue,.165,.082,0,base+h+.284,0);g=root
   }else if(id==='11-10'){
     lathe(beaten,[[0,0],[.516,0],[.584,.046],[.651,.148],[.698,.423],[.77,.881],[.795,1.06],[.789,1.139],[.744,1.221],[.627,1.321],[.47,1.405],[.412,1.494],[.426,1.56],[.584,1.642],[.599,1.677],[.551,1.681],[.384,1.567],[.373,1.466],[.428,1.362],[.696,1.173],[.75,1.05],[.613,.187],[.512,.067],[0,.065]]);
     rim(.595,1.674,copper,.021);rim(.791,1.079,copper,.013);rim(.416,1.51,copper,.017);
     g=lid;lathe(copper,[[0,1.682],[.55,1.682],[.582,1.714],[.467,1.751],[.345,1.817],[.268,1.939],[.175,2.007],[0,2.043]]);
     rim(.466,1.754,panGold,.014);g=root
   }else if(id==='11-11'||id==='12-9'){
     const pail=id==='11-11';bowlBody(pail?satin:steel,.747,.553,1.285);rim(.719,1.117);rim(.7,1.05);
     if(pail)wireHandle(steel,1.147,.762);else kettleHandle(steel,.706,1.116)
   }else if(id==='11-12'||id==='11-13'){
     if(id==='11-12'){
       bowlBody(satin,.753,.619,.397);bowlBody(steel,.453,.31,.823,.066);rim(.453,.89);rim(.448,.837)
     }else{for(let i=0;i<4;i++)bowlBody(i%2?steel:satin,.699-.009*i,.398,.527,.146*i)}
   }else if(id==='12-6'){
     lathe(steel,[[0,0],[.59,0],[.71,.089],[.827,.321],[.842,.564],[.767,.816],[.494,1.089],[.492,1.14],[.45,1.14],[.45,1.066],[.764,.571],[.661,.142],[0,.064]]);
     rim(.492,1.119);dome(.482,1.146);kettleHandle(black,.668,.929);
     tube(black,.107,[-.639,.422,0],[-1.018,.633,0],[-1.122,1.017,0],[-1.397,1.183,0]);front(steel,.086,.063,-1.367,1.176,0).rotation.z=1.14
   }else if(id==='12-10'||id==='146-8'){
     const tiers=id==='12-10',n=tiers?3:1,r=.704;
     each(n,i=>{const y=.487*i;bin(0,0,y,r,.482,i===1?satin:steel,false);rim(r,y+.078);rim(.714,y+.451)});
     const top=.487*n;
     g=lid;cyl(steel,.727,.083,0,top+.034,0);rim(.602,top+.075,satin);
     tube(steel,.039,[-.308,top+.082,0],[-.223,top+.265,0],[.223,top+.265,0],[.308,top+.082,0]);g=root;
     if(tiers){sides(s=>{round(satin,.077,top+.093,.126,.025,s*.736,top/2,0);front(steel,.058,.156,s*.731,top+.017,0)});wireHandle(steel,top,.757)}
     else clips(.709,top)
   }else if(id==='12-11'||id==='146-7'){
     const vivo=id==='146-7',trim=vivo?polished('#26a64b'):steel;
     lathe(vivo?porcelain:steel,[[0,0],[.68,0],[.768,.038],[.812,.115],[.907,.737],[.974,.813],[.96,.858],[.885,.829],[.772,.131],[0,.131]]);
     bowlBody(satin,.89,.712,.716,.118);rim(.939,.806,steel,.024);
     sides(s=>round(vivo?porcelain:steel,.367,.083,.294,.041,s*.976,.75,0));
     if(vivo)decal(root,'floral',.927,.333,0,.383,0,.862,0,.025);
     else decal(root,'lakshmi',.604,.21,0,.449,0,.872,0,.016);
     g=lid;lathe(trim,[[0,.843],[.9,.843],[.916,.887],[.813,.969],[.619,1.043],[.311,1.079],[0,1.082]]);
     if(!vivo){rim(.863,.936);rim(.73,1.01);rim(.578,1.052)}
     tube(vivo?'#315784':steel,.058,[-.344,1.062,0],[-.178,1.206,0],[.089,1.231,0],[.33,1.061,0]).scale.z=vivo?1.6:1;g=root
   }else if(id==='12-12'){
     sides(s=>block(steel,2.05,.061,.057,0,.056,.413*s));
     each(9,i=>{const x=-.96+i*.236;tube(steel,.025,[x,.054,-.42],[x+.149,.743,-.316],[x+.166,.857,0],[x+.149,.743,.316],[x,.054,.42])})
   }else if(id==='146-5'){
     round(cast,1.743,1.882,.062,.029,0,.966,0);
     tube(ink,.051,[-.26,1.852,0],[-.196,2.12,0],[.196,2.12,0],[.26,1.852,0]);
     sides(s=>front(steel,.039,.091,s*.24,1.815,0));
     paddle('#d2a062',[[-.735,.874],[-.735,1.206],[-.35,1.171],[-.08,1.105],[.7,1.1],[.7,.98],[-.08,.98],[-.35,.909]],.062).position.z=.078;
     if(detail)for(let i=0;i<9;i++)block('#b88552',1.222,.004,.003,-.056,1+i*.01,.119)
   }else if(id==='146-6'){
     const shape=new T.Shape();shape.moveTo(-1,-.501);shape.quadraticCurveTo(.533,-.615,1.239,0);shape.quadraticCurveTo(.533,.615,-1,.501);shape.closePath();
     for(let [m,y,h,s] of [[satin,.024,.077,1],[porcelain,.124,.1,.991],[gripBlue,.249,.254,.918],[porcelain,.521,.063,.886]]){
       const o=mesh(g,new T.ExtrudeGeometry(shape,{depth:h,bevelSize:.035,bevelThickness:.024,bevelSegments:3}),m,-.031,y,0);o.rotation.x=-pi/2;o.scale.set(s,s,1)
     }
     tube(porcelain,.144,[-.842,.532,0],[-.798,.952,0],[-.519,1.089,0],[.378,1.024,0],[.829,.479,0]);
     tube(gripBlue,.079,[-.748,1.068,0],[-.52,1.163,0],[.166,1.134,0],[.436,1.035,0]);
     cyl(black,.234,.128,-.177,.64,0);rim(.123,.611,black);
     sides(s=>cyl(gripBlue,.078,.128,.42,1.134,.092*s));
     decal(root,'usha',.25,.071,-.667,.274,.472);
     if(detail)for(let i=0;i<12;i++)sides(s=>cyl(ink,.029,.01,-.851+.156*i,-.003,s*(.398-.0025*i*i)))
   }else if(id==='146-10'){
     cyl('#582820',.045,.909,0,.956,0);cyl('#693125',.139,.271,0,1.322,0,.357);
     lathe('#582820',[[0,.047],[.321,.047],[.486,.151],[.532,.254],[.518,.378],[.384,.482],[.18,.529],[0,.529]]);rim(.532,.25,panGold,.025);
     each(3,(i,a)=>{const x=Math.cos(a),z=-Math.sin(a);
       round('#693125',1.742,.041,.427,.019,1.386*x,.336,1.386*z).rotation.set(.145,a,0,'YXZ');
       round(panGold,.625,.061,.134,.026,.596*x,.325,.596*z).rotation.y=a})
   }else if(id==='19-3'){
     bowlBody(steel,.874,.817,1.164);rim(.813,.045,ink,.043);rim(.874,1.151);
     cyl(satin,.793,.159,0,.164,0);cyl(cream,.074,1.102,0,.695,0);
     sides(s=>{cyl(cast,.313,.447,s*.379,.552,0).rotation.z=pi/2;
       cyl(satin,.065,.317,s*.641,.552,0).rotation.z=pi/2});
     round(cream,1.359,.125,.221,.054,0,1.013,0);cyl(black,.138,.087,0,1.249,0)
   }else if(id==='19-6'||id==='146-1'){
     const dark=id==='146-1',m=dark?ink:porcelain,blade=dark?'#344469':'#309cd1',y=dark?1.364:1.514;
     lathe(m,[[0,0],[.617,0],[.628,.044],[.586,.094],[.343,.159],[.208,.185],[0,.184]]).scale.z=.805;
     if(dark){
       tube(m,.039,[-1.044,y,0],[-1.007,.881,0],[-.715,.463,0],[0,.223,0],[.715,.463,0],[1.007,.881,0],[1.044,y,0]);
       cyl(m,.12,.13,0,.199,0);sides(s=>cyl(black,.062,.15,1.03*s,y,0).rotation.z=pi/2);
       for(let i=-1;i<=1;i++)round('#555962',.066,.043,.123,.013,i*.09,.161,.22)
     }else{
       tube(m,.113,[0,.128,0],[0,.42,-.16],[0,y,-.262]);ball(blade,.253,.048,.13,0,.134,.272);
       cyl(porcelain,.064,.084,0,.176,.289)
     }
     front(m,.243,.512,0,y,-.237);front(ink,.106,.149,0,y,.046);
     each(dark?4:3,(i,a)=>{
       const path=new T.Shape();path.moveTo(0,.064);path.bezierCurveTo(-.137,.235,-.479,.649,-.191,.841);
       path.bezierCurveTo(.108,1.027,.42,.755,.342,.519);path.quadraticCurveTo(.264,.195,0,.064);
       const holder=place(g,new T.Group(),0,y,.035);holder.rotation.z=a;
       mesh(holder,new T.ExtrudeGeometry(path,{depth:.014,bevelThickness:.006,bevelSize:.006,bevelSegments:1,curveSegments:detail?16:5}),blade).rotation.y=.325
     });
     for(const [r,z] of [[.987,0],[.978,-.096],[.975,.124],[.711,.228],[.412,.265],[.208,.294]])loop(m,r,.012,0,y,z,0);
     each(detail?80:36,(i,a)=>{
       const x=Math.sin(a),v=Math.cos(a);
       tube(m,dark?.006:.009,[x*.159,y+v*.159,.294],[x*.682,y+v*.682,.238],[x*.97,y+v*.97,.132],[x*.983,y+v*.983,-.08],[x*.869,y+v*.869,-.171],[x*.199,y+v*.199,-.224]);
     });
     front(dark?ink:blade,.216,.084,0,y,.294);
     if(dark)decal(g,'brandFan',.364,.081,0,y,.339);else loop(porcelain,.196,.007,0,y,.339,0)
   }else if(id==='19-2'){
     const al=finish('aluminium','#d6d5d1',.839,.253);
     lathe(al,[[0,0],[.731,0],[.813,.019],[.844,.061],[.858,.111],[.86,.881],[.884,.904],[.911,.911],[.913,.952],[.819,.954],[.808,.091],[0,.091]]);
     rim(.911,.951);rim(.847,.084,satin,.009);
     round(black,1.122,.139,.238,.053,1.376,.868,0).rotation.z=.054;
     round(black,.421,.137,.274,.061,-.992,.875,0);
     decal(root,'curry',.47,.139,0,.535,0,.866);
     g=lid;
     lathe(al,[[0,.945],[.921,.945],[.933,.977],[.89,.996],[.855,1.013],[.846,1.191],[.827,1.219],[.767,1.244],[0,1.25]]);
     rim(.848,1.179);rim(.915,.976);rim(.85,1.032);
     cyl(steel,.051,.236,0,1.357,0);cyl(ink,.088,.034,0,1.268,0);
     lathe(ink,[[0,1.421],[.112,1.421],[.116,1.453],[.096,1.471],[.082,1.534],[.039,1.543],[0,1.543]]);
     cyl(steel,.054,.034,-.411,1.257,.123);cyl(black,.029,.029,-.411,1.278,.123);
     round(satin,.394,.072,.198,.019,.969,1.047,0);
     round(black,1.134,.137,.226,.05,1.439,1.019,0).rotation.z=.049;
     cyl(alloy,.032,.014,1.086,1.081,0);g=root
   }else if(id==='9-1'){
     const scarlet=polished('#ce190e');
     cyl(ink,.494,.09,0,.048,0);
     lathe(scarlet,[[0,.087],[.48,.087],[.475,.31],[.461,.352],[.37,.485],[.32,.608],[.307,.743],[.306,1.178],[.296,1.251],[.235,1.282],[0,1.285]]);
     rim(.473,.301,scarlet,.014);rim(.459,.352,scarlet,.012);
     cyl(steel,.034,1.431,0,1.108,0).rotation.z=pi/2;
     cyl(satin,.243,.043,-.753,1.108,0).rotation.z=pi/2;
     each(detail?64:26,(i,a)=>cyl(steel,.016,.064,-.777,1.108+.233*Math.cos(a),.233*Math.sin(a),.003).rotation.z=pi/2);
     tube(steel,.039,[.682,1.108,0],[.724,1.115,0],[.842,.771,0],[.917,.736,0],[1.319,.736,0]);
     cyl(alloy,.093,.508,1.179,.737,0).rotation.z=pi/2;
     for(let j=0;j<5;j++)round(satin,.409,.012,.025,.005,1.181,.737+.084*Math.sin(j*.64),.084*Math.cos(j*.64));
     tube(black,.045,[-.066,.164,.462],[-.283,.166,.466],[-.413,.342,.465]);
     decal(g,'tag',.326,.107,0,.844,0,.318)
   }else if(id==='12-0'){
     lathe(steel,[[0,0],[.49,0],[.682,.067],[.804,.226],[.853,.471],[.821,.676],[.756,.808],[.819,.858],[.819,.883],[.752,.884],[.694,.819],[.764,.556],[.704,.291],[.481,.061],[0,.061]]);
     rim(.809,.877);rim(.822,.677,satin,.014);
     sides(s=>tube(black,.066,[s*.762,.65,.181],[s*.988,.869,.196],[s*1.092,.897,0],[s*.988,.869,-.196],[s*.762,.65,-.181]));
     g=lid;lathe(steel,[[0,.879],[.821,.879],[.81,.922],[.713,.963],[.487,1.078],[.21,1.113],[0,1.117]]);
     tube(black,.058,[-.213,1.11,0],[-.116,1.262,0],[.116,1.262,0],[.213,1.11,0]);g=root
   }else if(id==='12-2'){
     const m=polished('#17191c');
     lathe(m,[[0,0],[.661,0],[.693,.079],[.699,.192],[0,.192]]);
     lathe(steel,[[0,.156],[.676,.156],[.684,.293],[.596,1.251],[.528,1.482],[.511,1.495],[.487,1.475],[.649,.269],[0,.226]]);
     rim(.685,.222);rim(.511,1.493);
     tube(m,.089,[.493,1.369,0],[.849,1.334,0],[.942,1.133,0],[.85,.436,0],[.592,.318,0]);
     const lip=paddle(m,[[-.538,1.048],[-.828,1.423],[-.725,1.417],[-.461,1.363],[-.437,1.17]],.296);lip.position.z=-.148;
     round(m,.125,.668,.037,.018,.174,.758,.624).rotation.x=-.092;
     front('#ba1917',.039,.022,0,.118,.697);
     decal(root,'lakshmi',.331,.152,0,.943,0,.633,-.254,-.007);
     g=lid;lathe(m,[[0,1.476],[.535,1.476],[.536,1.522],[.419,1.597],[.21,1.615],[0,1.615]]);g=root
   }else if(id==='146-11'||id==='146-3'){
     const strap=id==='146-11',r=strap?.434:.402;
     lathe(strap?satin:steel,[[0,0],[r-.051,0],[r,.054],[r,1.943],[r-.012,1.989],[r-.071,2.069],[r-.148,2.098],[r-.148,2.239],[r-.183,2.239],[r-.183,2.098],[r-.037,1.945],[r-.037,.073],[0,.073]]);
     rim(r,.091);rim(r,1.94);rim(r-.142,2.16,black);
     if(strap){
       tube(ink,.027,[-.143,2.215,0],[-.426,2.504,0],[-.674,2.128,0],[-.702,.735,0],[-.544,.329,0],[-.406,.281,0]);
       g=lid;cyl(black,.302,.184,0,2.215,0);cyl(ink,.147,.141,0,2.371,0);g=root;
       const tag=transfer(root,'milton',r+.006,.705,.787,.157);
       // Wrap a vertical print along the straight section, without rotating the bottle mesh.
       const pos=tag.geometry.attributes.position,uv=tag.geometry.attributes.uv;
       for(let i=0;i<pos.count;i++){
         const a=(uv.getY(i)-.5)*.39-.28;pos.setXYZ(i,.44*Math.sin(a),(.5-uv.getX(i))*.711,.44*Math.cos(a))
       }
       tag.geometry.computeVertexNormals();
       cyl(satin,.266,.382,.769,.201,.183,.224);loop(steel,.266,.014,.769,.391,.183);
       cyl(ink,.245,.014,.769,.392,.183)
     }else{
       g=lid;cyl(satin,.409,.451,0,2.174,0);rim(.414,1.956,ink,.022);rim(.396,2.389);g=root;
       front(black,.152,.024,0,1.673,.406).scale.x=1.342;
       label('cello',0,1.678,.422,.302,.111,black)
     }
   }else if(grinders[id]){
     const pink=id==='4-2',wide=id==='19-1',indigo=id==='4-3';
     const m=polished(pink?'#d81885':wide?'#620d38':indigo?'#241c63':'#400e1c');
     const x=-.457,r=.638,axis=.662,h=wide?.337:.295;
     sides(s=>sides(k=>cyl(ink,.076,.063,s*.772,.033,k*.394)));
     // The skirt and sloping shoulder form a single rounded footprint.
     for(const [mat,y,ht,w,d] of [[ink,.094,.093,2.293,1.224],[m,.196,.159,2.33,1.286],[m,.254,.063,2.287,1.244]]){
       const sh=new T.Shape(),a=w*.5,b=d*.5;
       sh.moveTo(x,b);sh.bezierCurveTo(-a-.15,b,-a-.15,-b,x,-b);sh.lineTo(axis,-b*.908);
       sh.bezierCurveTo(a+.16,-b*.87,a+.16,b*.87,axis,b*.908);sh.lineTo(x,b);
       const part=mesh(g,new T.ExtrudeGeometry(sh,{depth:ht-.034,bevelThickness:.017,bevelSize:.016,bevelSegments:detail?4:1,curveSegments:detail?32:12}),mat,0,y-ht*.5+.017,0);part.rotation.x=-pi/2
     }
     const top=wide?1.303:pink?1.206:1.193;
     lathe(m,[[.512,.214],[.51,.273],[.49,.305],[.469,.322],[.46,.366],[.449,.55],[.431,top-.106],[.428,top-.078],[.418,top-.072],[.432,top-.06],[.428,top-.037],[.411,top-.013],[.357,top+.005],[.159,top+.021],[0,top+.022]],axis).scale.z=1.194;
     loop(ink,.423,.0055,axis,top-.072,0).scale.y=1.194;
     for(let i=0;i<5;i++)for(let j=-1;j<=1;j++){
       const vent=mesh(g,new T.CylinderGeometry(.461-i*.001,.461-i*.001,.013,7,1,true,.257*j-.113,.226),ink,axis,.391+i*.028,0);
       vent.scale.z=1.185
     }
     if(wide){
       cyl(m,.685,.11,x,.28,0);
       mesh(root,new T.CylinderGeometry(.443,.449,.178,24,1,true,-.637,1.274),porcelain,axis,.872,0).scale.z=1.2;
       decal(root,'suguna',.476,.142,axis,.872,0,.45,0,-.003).scale.z=1.2;
     }
     millBowl(x,h,r);
     // The lead runs down the curved housing and enters through a rubber grommet.
     const px=indigo?.895:.792;
     if(wide)tube(ink,.012,[.276,.195,-.41],[.408,.132,-.657],[.978,.083,-.637],[1.11,.083,-.333],[1.088,.106,.335],[px,.126,.592]);
     else tube(ink,.012,[.279,.331,-.402],[.274,top-.096,-.23],[.276,top+.029,.01],[.324,top+.031,.227],[.422,top-.078,.439],[.542,.855,.54],[px,.377,.557],[px,.126,.592]);
     front(black,.032,.061,px,.13,.586);
     if(detail){
       for(let i=0;i<8;i++)round(ink,.306,.019,.042,.009,axis,.594+i*.052,-.493);
       round(ink,.134,.201,.05,.019,1.103,.631,0).rotation.y=pi/2;
       round('#770d12',.094,.15,.043,.018,1.128,.636,0).rotation.set(0,pi/2,.145);
       for(let i=0;i<7;i++)block(ink,.442,.012,.017,axis,.029,-.15+i*.05)
     }
   }else if(id==='7-1'){
     const m=polished('#b41459'),edge=polished('#d82475');
     sides(s=>sides(k=>cyl(ink,.063,.108,.509*s,.056,.444*k,.075)));
     round(ink,1.493,.135,1.249,.065,0,.151,0);
     round(m,1.552,.258,1.271,.089,0,.26,0);
     const geo=new T.RoundedBoxGeometry(1.312,.813,1.142,detail?7:2,.142),p=geo.attributes.position;
     for(let i=0;i<p.count;i++){const f=1-p.getY(i)*.164;p.setXYZ(i,p.getX(i)*f,p.getY(i),p.getZ(i)*f)}
     geo.computeVertexNormals();mesh(g,geo,m,0,.637,0);
     round(edge,1.42,.032,1.222,.015,0,.429,0);
     decal(g,'smart',.418,.081,0,.736,.564).rotation.x=-.093;
     face(g,stamp('Comfort','#b41459','#fff5f2','italic 58px Georgia'),.289,.078,0,.271,.639);
     cyl(black,.083,.024,.633,.394,.492);cyl('#25448b',.067,.022,.633,.411,.492);
     millBowl(0,1.012,.572,true);
     front(ink,.246,.154,0,1.266,.586);front(steel,.206,.068,0,1.266,.69);
     front('#38648b',.094,.079,0,1.266,.752);
     tube(ink,.067,[0,1.267,.768],[0,1.254,.83],[0,1.197,.884],[0,1.112,.886]);
     cyl(ink,.054,.034,0,1.111,.885);each(14,(i,a)=>front(black,.011,.009,.179*Math.sin(a),1.266+.179*Math.cos(a),.727))
   }else if(id==='19-0'){
     const navy=polished('#0b1641'),gripColor=polished('#13224b');
     sides(s=>{
       round('#313747',.165,.238,1.164,.041,s*.514,.129,0);
       round(ink,.149,.031,1.14,.013,s*.514,.019,0)
     });
     round('#606571',1.025,.085,1.003,.031,0,.157,0);
     round(ink,1.168,.096,1.122,.043,0,.226,0);
     const geo=new T.RoundedBoxGeometry(.993,.903,.959,detail?8:2,.168),p=geo.attributes.position;
     for(let i=0;i<p.count;i++){
       const y=p.getY(i),k=1-.47*y;
       p.setXYZ(i,p.getX(i)*k,y,p.getZ(i)*k-.084*y)
     }
     geo.computeVertexNormals();mesh(g,geo,navy,0,.657,0);
     const consolePanel=place(g,new T.Group(),0,.572,.512);consolePanel.rotation.x=-.301;g=consolePanel;
     decal(g,'preethi',.397,.127,0,.271,.003);
     front(ink,.159,.038,0,-.067,.015);front('#364057',.131,.04,0,-.067,.046);
     round('#848993',.054,.26,.068,.025,0,-.067,.084);
     block(cream,.012,.033,.004,0,.035,.119);
     for(let i=0;i<5;i++){
       const a=(i-1)*.701;
       face(g,stamp(['P','0','1','2','3'][i],'#0b1641','white','bold 86px Arial',112,112),.046,.046,.193*Math.sin(a),-.067+.193*Math.cos(a),.018)
     }
     g=root;
     cyl(black,.366,.116,0,1.113,-.045);loop(steel,.354,.012,0,1.16,-.045);
     function jar(x,y,z,r,h,short){
       cyl(ink,r*.82,.134,x,y+.057,z,r*.791);
       lathe(steel,[[0,.091],[r*.81,.091],[r*.933,.122],[r,.172],[r*1.032,h],[r*1.07,h+.023],[r*1.028,h+.034],[r*.99,h+.012],[r*.954,.192],[0,.17]],x,y,z);
       loop(steel,r*1.046,.014,x,y+h+.009,z);
       const sign=short?-1:1;
       tube(gripColor,short?.045:.061,[x+sign*.95*r,y+h-.061,z],[x+sign*(r+.234),y+h-.046,z],[x+sign*(r+.235),y+h*.62,z],[x+sign*(r+.164),y+.212,z],[x+sign*r,y+.19,z]);
       if(detail){cyl(ink,r*.147,.102,x,y+.192,z);round(satin,r*1.36,.026,.071,.008,x,y+.229,z).rotation.z=.12}
       g=lid;
       lathe(clearShell('#697d9c',.82),[[0,0],[r*1.087,0],[r*1.088,.033],[r*.836,.084],[r*.68,.128],[r*.34,.136],[r*.32,.174],[0,.174]],x,y+h+.03,z);
       loop(ink,r*1.071,.018,x,y+h+.033,z);g=root
     }
     jar(0,1.126,-.045,.407,1.034,false);jar(-.996,.011,.108,.344,.474,true)

   }else if(['4-5','7-0','4-4','12-5'].includes(id)){
     const d={'4-5':.54,'7-0':.76,'4-4':.95,'19-2':1.08,'12-5':.92}[id];
     const r=id==='4-4'?.625:.87,bowl=id==='4-5';
     lathe(steel,[[0,0],[r*(bowl?.48:.8),0],[r*(bowl?.78:.93),.11],[r*(bowl?.94:1),d*.61],[r,d],[r+.05,d+.05],[r-.018,d+.05],[r-.041,d*.75],[r*(bowl?.76:.92),.14],[r*.65,.063],[0,.063]]);
     loop(steel,r+.03,.024,0,d+.043,0);loop(alloy,r*(bowl?.5:.81),.017,0,.01,0);
     if(id==='4-4'){
       round(black,1.28,.139,.224,.065,r+.565,d-.085,0).rotation.z=.085;
     }else lugs(r,d-.08);
     if(id==='12-5')dome(r,d+.07);
   }else if(id==='4-1'){
     cyl(black,1,.13,0,.087,0);loop(steel,1,.025,0,.15,0);
     for(let i=0;i<10;i++){
       const x=i===0?0:Math.cos(i*tau/9)*.672,z=i===0?0:Math.sin(i*tau/9)*.672;
       lathe(alloy,[[0,0],[.09,.025],[.154,.09],[.195,.171],[.19,.174],[.14,.09],[.087,.04],[0,.019]],x,.15,z);
       loop(steel,.192,.008,x,.32,z)
     }lugs(.99,.1);
   }else if(['4-6','11-1','11-3','9-0'].includes(id)){
     const h={'4-6':1.19,'11-1':.51,'11-3':1.97,'9-0':1.55}[id];bin(0,0,0,.738,h);
     for(let y of [.07,h-.098])loop(steel,.74,.016,0,y,0);
     if(id==='9-0'){for(let i=0;i<19;i++)loop(steel,.736,.012,0,.18+i*.065,0);g=lid;tube(steel,.03,[-.22,h+.06,0],[-.15,h+.19,0],[.15,h+.19,0],[.22,h+.06,0]);g=root}
   }else if(['11-2','9-2','9-4','11-4'].includes(id)){
     const m=id==='11-2'?copper:steel;
     if(id==='11-4'){
       lathe(m,[[0,0],[.64,0],[.713,.087],[.706,.24],[.54,1.204],[.516,1.272],[.54,1.31],[.5,1.31],[.47,1.204],[.66,.11],[0,.064]]);
       grip(.54,1.1);loop(steel,.53,.018,0,1.306,0);
     }else{
       lathe(m,[[0,0],[.528,0],[.684,.055],[.84,.255],[.883,.49],[.865,.644],[.793,.81],[.607,1.05],[.572,1.15],[.605,1.22],[.725,1.26],[.729,1.299],[.58,1.272],[.522,1.17],[.568,1.04],[.77,.771],[.825,.55],[.795,.295],[.66,.12],[0,.077]]);
       loop(m,.72,.025,0,1.275,0);loop(m,.63,.02,0,1.06,0);
       if(id==='9-4')lathe(copper,[[0,-.01],[.53,-.01],[.693,.045],[.853,.25],[.878,.399]]);
       if(id==='11-2')dome(.71,1.31,copper);
     }
   }else if(id==='11-0'){
     const m=gold;
     lathe(m,[[0,0],[.411,0],[.446,.083],[.446,1.756],[.409,1.914],[.294,2.082],[.288,2.23],[.256,2.23],[.256,2],[0,2]]);
     loop(black,.29,.026,0,2.165,0);g=lid;cyl(m,.321,.321,0,2.345,0);loop(alloy,.315,.018,0,2.498,0);
     g=root;
   }else if(id==='12-3'){
     for(let i=-1;i<=1;i++){
      lathe(steel,[[0,0],[.314,0],[.351,.076],[.275,.42],[.346,.923],[.318,.923],[.253,.42],[.285,.085],[0,.06]],i*.754);
      loop(steel,.337,.016,i*.754,.917,0);
     }
   }else if(id==='3-1'){
     for(let i=0;i<3;i++){
       const m=['#fca821','#258ede','#7dca39'][i];const y=.398*i;
       cyl(m,.676,.367,0,y+.183,0,.604);g=i===2?lid:root;cyl(cream,.687,.046,0,y+.376,0);loop(cream,.688,.017,0,y+.373,0);g=root
     }
   }else if(id==='3-3'||id==='146-4'){
     const m=id==='3-3'?'#e3eced':steel;if(id==='146-4')round(satin,1.725,.052,1.057,.023,0,.616,0);
     round(m,1.89,.5,1.24,.125,0,.265,0);g=lid;round(m,1.947,.107,1.294,.053,0,.547,0);
     sides(s=>round(id==='3-3'?teal:alloy,.105,.264,.583,.048,s*.956,.456,0));g=root;
   }else if(id==='3-0'||id==='9-3'){
     const cover=id==='3-0',m=cover?teal:'#9dcc23';
     const shell=woven();
     const o=mesh(g,new T.SphereGeometry(.976,40,18,0,tau,0,pi/2),shell);o.scale.y=cover?.78:.41;
     loop(m,.976,.055,0,0,0);loop(m,.968,.028,0,.072,0);
     for(let i=0;i<12;i++){
       const a=i*tau/12;const pts=[];for(let j=0;j<=7;j++){const b=j*pi/14;pts.push([.979*Math.cos(a)*Math.sin(b),(cover?.77:.4)*Math.cos(b),.979*Math.sin(a)*Math.sin(b)])}
       tube(m,.012,...pts);
     }
     if(cover)loop(teal,.115,.034,0,.83,0,0);else round(m,1,.096,.14,.047,1.426,0,0);
   }else if(id==='3-2'){
     round('#d9a15f',1.4,1.85,.113,.055,0,.935,0);
     for(let i=0;i<12;i++)block(i%2?'#cc8d49':'#ebb870',.002,1.72,.002,-.613+i*.112,.944,.057);
     loop('#9f6234',.092,.013,0,1.619,.058,0);front('#845332',.078,.01,0,1.62,.06);
   }else if(id==='7-2'||id==='146-0'){
     if(id==='7-2'){
       loop(ink,.786,.064,0,.06,0);
       for(let i=0;i<4;i++){const a=i*pi/2;const o=round(black,.616,.22,.115,.023,Math.cos(a)*.671,.142,-Math.sin(a)*.671);o.rotation.y=a;}
       sides(s=>{block(ink,1.946,.092,.087,0,.05,s*.916);block(ink,.082,.092,1.913,s*.923,.05,0)});
     }else{
       round(black,1.918,.19,2.27,.067,0,.119,0);
       round(polished('#151420'),1.926,.055,1.828,.021,0,.248,-.223);
       loop(alloy,.683,.006,0,.282,-.229);
       each(detail?88:44,(i,a)=>block(cream,.009,.004,.039,.636*Math.sin(a),.281,.636*Math.cos(a)-.229).rotation.y=a);
       const mark=face(g,stamp('Prestige','#151420','#fff8ef','bold 91px Georgia'),.755,.194,0,.281,-.23);mark.rotation.x=-pi/2;
       block(cream,.686,.003,.009,0,.282,-.149);
       g=place(root,new T.Group(),0,.232,.907);g.rotation.x=.216;
       round(satin,1.879,.073,.454,.032,0,0,0);
       round(ink,1.814,.014,.194,.006,0,.039,.091);
       round(black,.307,.017,.112,.007,0,.042,-.092);
       face(g,stamp('88:88','#21151a','#ae4544','bold 77px monospace'),.283,.096,0,.053,-.092).rotation.x=-pi/2;
       decal(g,'prestige',.249,.115,-.695,.043,-.092).rotation.x=-pi/2;
       each(9,i=>{round(porcelain,.128,.019,.112,.008,(i-4)*.191,.057,.089);cyl(i===8?red:alloy,.019,.006,(i-4)*.191,.069,.088)});g=root
     }
   }else if(id==='12-1'){
     sides(s=>sides(k=>cyl(steel,.028,1.535,s*1,.767,k*.575)));
     for(let y of [.123,.909]){
       for(let i=0;i<14;i++){const x=-.966+i*.149;tube(steel,.017,[x,y+.236,-.575],[x,y,-.528],[x,y,.528],[x,y+.236,.575])}
       sides(s=>{block(steel,2.04,.042,.057,0,y+.216,.574*s);block(steel,2.04,.042,.057,0,y,.574*s)});
     }
   }else if(id==='12-4'){
     round('#2196c4',1.107,1.625,.53,.045,0,.82,0);
     tube(ink,.067,[-.341,1.619,0],[-.288,1.915,0],[.288,1.915,0],[.341,1.619,0]);
     for(let x=-3;x<=3;x++)for(let y=0;y<9;y++)front(alloy,.048,.043,x*.136,.148+y*.161,.277)
   }else if(id==='146-2'){
     const sh=new T.Shape();sh.moveTo(-1,-.5);sh.quadraticCurveTo(.3,-.556,1.185,0);sh.quadraticCurveTo(.3,.556,-1,.5);sh.lineTo(-1,-.5);
     for(const [m,h,y] of [[alloy,.065,0],[cream,.278,.079],['#204f8a',.144,.359]]){
       const o=mesh(g,new T.ExtrudeGeometry(sh,{depth:h,bevelSegments:3,bevelSize:.024,bevelThickness:.022}),m,0,y,0);o.rotation.x=-pi/2;
     }
     const trim=polished('#0664a3');
     tube(trim,.133,[-.811,.457,0],[-.804,.893,0],[-.716,.99,0],[-.189,.948,0],[.316,.906,0],[.687,.712,0],[.745,.433,0]);
     cyl(black,.218,.133,-.133,.588,0);
     decal(g,'crompton',.414,.087,-.459,.206,.496);
     tube(ink,.027,[-.944,.853,0],[-1.127,.911,0],[-1.199,.563,0],[-1.29,.107,0],[-1.135,.04,-.36]);
   }else throw new Error('Missing product geometry '+id);
   if(id==='4-6')transfer(root,'maruthi',.745,.716,.635,.49);
   if(id==='9-13'){
     transfer(root,'laana',.906,.555,.411,.188,0,-.008);
     transfer(root,'size',.903,.543,.142,.138,-.375)
   }
   if(id==='9-2'||id==='9-4'){
     transfer(root,id==='9-4'?'deluxe':'laana',.895,.553,.479,.173,0,-.005);
     transfer(root,'size',.861,.684,.122,.113,-.41,-.018)
   }
   const bounds=new T.Box3().setFromObject(root),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
   const unit=new T.Group();unit.add(root);root.position.sub(center);
   unit.userData={id,size,hasLid:!!lid.children.length,raise:size.y*.48};lid.name='lid';
   return unit;
 }
 return {decal,transfer,shopEnvironment,onLoad:fn=>refresh=fn,model,box,face,stamp,place,mesh,env,steel,alloy,black,cream,gold,red,material};
})();
