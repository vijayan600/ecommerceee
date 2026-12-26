'use strict';
const showroom=(()=>{
 const T=THREE,{box,face,stamp,mesh,place,material,steel,alloy,black,cream,gold,red}=Studio;
 const canvas=$('room'),scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.035,45);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
 const fullRatio=Math.min(devicePixelRatio,1.45,Math.sqrt(2200000/(W()*H())));renderer.setPixelRatio(fullRatio);
 scene.background=new T.Color('#ddd0ba');scene.environment=Studio.env(renderer);scene.environmentIntensity=.37;
 scene.add(new T.HemisphereLight(0xf4f9ff,0xc7b7a1,.69));
 const key=place(scene,new T.DirectionalLight(0xfff6e8,1.5),-4,6,6);
 const pocket=typeof screen!=='undefined'&&(Math.min(screen.width,screen.height)<=600||matchMedia('(pointer:coarse)').matches);
 key.castShadow=true;key.shadow.mapSize.setScalar(pocket?1024:2048);
 Object.assign(key.shadow.camera,{left:-9,right:7,top:7,bottom:-6,near:.1,far:23});
 key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.006;key.shadow.bias=-.00025;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const pi=Math.PI,wood='#92532f',trim='#a6291f',post='#b32120',wall='#efdcbf',dark='#33251d',green='#174b38';
 const light=new T.MeshBasicMaterial({color:0xfcfeff});
 place(scene,new T.DirectionalLight(0xc6defd,.68),3,4,-5);
 function texture(name,w,h,paint){
   const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.name=name;
   return map;
 }
 const loader=new T.TextureLoader(),printed=new Map();
 const asset=name=>{const key='assets/'+name+'.webp';return typeof images==='undefined'?key:images[key]};
 let ready=false,dirty=false;
 function invalidate(){
   if(!ready||dirty)return;
   dirty=true;
   requestAnimationFrame(()=>{dirty=false;if(last&&!busy&&!freeFrame&&mode===3)render(last)});
 }
 Studio.onLoad(invalidate);
 function picture(name){
   const url=name.startsWith('r')?asset(name):name;
   if(!printed.has(url)){
     let tex;
     const loaded=new Promise((resolve,reject)=>{
       tex=loader.load(url,t=>{resolve(t.image);invalidate()},undefined,()=>resolve(null));
     });
     tex.userData.loaded=loaded;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
     printed.set(url,new T.MeshBasicMaterial({map:tex}));
   }
   return printed.get(url)
 }
 // Use the supplied shop photos as the reflection environment. Bright ceiling tubes
 // and the street act as highlights on round steel rims and glass.
 function interiorReflection(){
   const pictures=['r4','r9','r12','r11'].map(p=>picture(p).map);
   Promise.all(pictures.map(tex=>tex.userData.loaded)).then(pics=>{
     if(!pics.every(Boolean))return;
     const w=1024,h=512,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
     const c=canvas.getContext('2d',{willReadFrequently:true});
     c.fillStyle='#947e69';c.fillRect(0,0,w,h);c.fillStyle='#d6d5cd';c.fillRect(0,0,w,142);
     pics.forEach((p,i)=>c.drawImage(p,i*256,142,256,233));
     const pix=c.getImageData(0,0,w,h).data,values=new Float32Array(w*h*4);
     for(let i=0;i<w*h;i++){
       const x=i%w,y=Math.floor(i/w),tube=((y>=92&&y<103||y>153&&y<160)&&x%256<166)||(y>=180&&y<284&&x%267<8);
       for(let k=0;k<3;k++){
         const l=pix[i*4+k]/255;
         values[i*4+k]=tube?10.3:Math.pow(l,2.49)*(l>.95?3.3:1.2);
       }
       values[i*4+3]=1;
     }
     Studio.shopEnvironment(values,w,h);
     const src=new T.DataTexture(values,w,h,T.RGBAFormat,T.FloatType);
     src.mapping=T.EquirectangularReflectionMapping;src.flipY=true;src.needsUpdate=true;
     const generator=new T.PMREMGenerator(renderer);
     const prev=scene.environment;
     scene.environment=generator.fromEquirectangular(src).texture;generator.dispose();src.dispose();prev.dispose();
     scene.environmentIntensity=.71;invalidate();
   }).catch(()=>{ /* Local file previews may restrict reading a canvas. Keep the studio lighting. */ });
 }
 const glassShelf=new T.MeshStandardMaterial({color:'#c1dbd6',metalness:.36,roughness:.155,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide});
 const ceilingTile=texture('embossed panels',512,512,(c,w,h)=>{
   c.fillStyle='#b5b2a5';c.fillRect(0,0,w,h);
   for(let i=0;i<24000;i++){
     const x=Math.random()*w,y=Math.random()*h,r=Math.random()*2.5+.5;
     c.fillStyle='#565b5e41';c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();
     c.fillStyle='#ffffff59';c.fillRect(x,y-1,r,r);
   }
 });
 ceilingTile.wrapS=ceilingTile.wrapT=T.RepeatWrapping;ceilingTile.repeat.set(7,3.6);
 const tin=new T.MeshStandardMaterial({map:ceilingTile,roughness:.57,bumpMap:ceilingTile,bumpScale:.006});
 const tubeHalo=new T.MeshBasicMaterial({map:texture('tube glow',128,128,c=>{
   const a=c.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'#e7f8ffba');a.addColorStop(.28,'#b5e1fe62');a.addColorStop(1,'#739ac700');c.fillStyle=a;c.fillRect(0,0,128,128)
 }),transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
 function glow(u,v){
   const g=face(scene,tubeHalo,1.84,.59,X(u),2.674,Z(v));g.rotation.x=pi/2;
 }
 // Each print is a four-corner UV sample from one of the supplied store photographs.
 // Coordinates are TL, TR, BL, BR in the corresponding reference view.
 const artwork={
   mixer:[19,'19-0',346,336,490,275,360,460,504,392],
   suguna:[19,'19-1',520,268,611,230,527,384,611,330],
   cooker:[19,'19-2',194,354,329,317,208,457,346,409],
   smart:[7,'7-1',374,232,473,242,380,400,475,405],
   ironA:[21,'146-2',201,222,276,219,201,255,277,253],
   ironB:[21,'146-6',297,211,363,208,297,248,364,246],
   ironC:[21,'146-2',371,228,431,225,372,259,433,257],
   ironD:[21,'146-2',443,189,514,182,441,223,514,217],
   flask:[21,'146-3',424,298,455,297,424,383,455,385],
   flask2:[21,'146-11',375,304,398,304,376,380,398,381],
   flask3:[21,'146-11',455,297,482,295,455,383,481,383],
   fanA:[21,'146-1',102,64,218,48,99,125,218,111],
   fanB:[21,'146-10',225,49,357,40,225,105,357,99],
   fanC:[22,'19-6',368,593,466,645,343,706,428,796],
   cooktop:[22,'146-0',326,90,381,92,319,171,369,176],
   cooktop2:[22,'146-7',438,81,492,79,428,179,485,182],
   steelbox:[22,'146-4',292,205,331,210,285,253,325,261],
   pan:[21,'7-0',197,315,241,315,197,342,242,342],
   tiffin:[21,'3-3',66,323,126,326,68,381,125,383],
   kettle:[12,'12-2',534,251,563,251,534,288,564,288],
   kettle2:[12,'12-2',569,251,598,252,568,288,599,289],
   potset:[12,'12-5',177,53,234,55,176,96,234,97],
   panset:[12,'4-5',296,54,380,54,296,98,381,98],
   tools:[12,'12-4',383,54,462,56,383,100,461,101],
   utensil:[9,'9-3',204,394,254,390,206,482,254,488],
   lids:[3,'3-3',357,122,442,122,352,179,441,183],
   supplies:[23,null,607,381,647,380,600,460,640,461],
   scour:[7,null,479,73,523,70,465,134,510,134],
   redtool:[12,null,281,100,300,99,281,147,301,147],
   knife:[12,'9-11',321,100,338,102,323,150,339,151],
   cutlery:[9,'9-5',358,382,416,388,350,481,408,480],
   dish:[9,null,105,444,139,427,153,540,186,525],
   spice:[23,null,321,473,352,470,305,550,340,553],
   greenpack:[23,null,553,502,583,497,557,578,588,578],
   peel:[12,'9-7',428,106,440,106,427,147,440,147],
   blister:[12,null,499,128,557,128,497,209,553,210],
   brush:[23,'9-12',662,169,716,173,647,286,702,292],
   grate:[12,'12-8',144,99,160,99,138,139,156,142],
   sponge:[3,'3-4',199,459,245,464,190,502,230,511],
   spoon:[12,'7-4',305,99,315,98,305,144,315,146],
   spoons:[9,null,490,473,518,474,502,555,527,554],
   wrapping:[3,null,436,54,539,47,432,115,542,111],
   smallbox:[23,null,417,496,457,497,418,546,456,548],
   pinkpack:[7,null,182,507,233,522,160,574,222,588],
   bluewrap:[3,'3-5',568,99,648,104,563,132,647,141],
   bag:[23,null,468,379,509,385,457,440,494,447]
 };
 const paperMats=new Map();
 const cartons={mixer:'mixer',suguna:'grinder',cooker:'cooker',smart:'smartbox',ironA:'iron',ironB:'steam',ironC:'iron',ironD:'iron',flask:'cup',flask2:'thermos',flask3:'thermos',fanC:'fan',fanA:'fanSide',cooktop:'induction',cooktop2:'vivo',hotbox:'hotbox'};
 artwork.hotbox=[24,'12-11'];
 const flap={mixer:'topMixer',suguna:'topGrinder',cooker:'topCooker'};
 const sideMaterial=stamp('↑ ↑     ♧     ▥','#e7e1d3','#665748','bold 69px Arial');
 const tape=new T.MeshStandardMaterial({color:'#eee2bd',roughness:.17,opacity:.34,transparent:true,depthWrite:false});
 function graphic(g,key,w,h,x,y,z){
   if(cartons[key])return Studio.decal(g,cartons[key],w,h,x,y,z);
   const [page,,...uv]=artwork[key];
   if(!paperMats.has(page)){
     const tex=picture('r'+page).map;
     const m=new T.MeshStandardMaterial({map:tex,roughness:.53,metalness:.015,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.14});
     paperMats.set(page,m);
   }
   const o=face(g,paperMats.get(page),w,h,x,y,z),a=o.geometry.attributes.uv;
   const portrait=page===21||page===22;
   for(let i=0;i<4;i++)a.setXY(i,uv[i*2]/(portrait?600:800),1-uv[2*i+1]/(portrait?800:600));
   return o;
 }
 let seed=42776;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const pickOne=list=>list[Math.floor(rnd()*list.length)];

 const paper='#e7e3da',kraft='#b4915e';
 function linkStock(o,id){
   if(!id)return o;
   o.userData.id=id;o.traverse(m=>{if(m.isMesh){m.userData.pick=o;solids.push(m)}});
   return o;
 }
 const prints={'19-0':'mixer','19-1':'suguna','19-2':'cooker','7-1':'smart','146-1':'fanA','146-2':'ironA','3-3':'tiffin'};
 function packageBox(parent,name,x,y,z,w,h,d,yaw=0){
   const g=group(parent,x,y+h*.5,z,yaw);
   box(g,paper,w-.002,h-.002,d,0,0,0);
   graphic(g,name,w-.003,h-.003,0,0,d*.5+.0007);
   // Use separate lid and side prints with a narrow folded edge.
   if(cartons[name]){
     for(const side of [-1,1]){
       const panel=graphic(g,name,d*.878,h*.654,side*w*.5,h*.122,0);panel.rotation.y=side*pi*.5;
       face(g,sideMaterial,d*.648,h*.125,side*w*.5,-h*.328,0).rotation.y=side*pi*.5
     }
     if(flap[name])Studio.decal(g,flap[name],w*.992,d*.984,0,h*.5,0).rotation.x=-pi/2;
     box(g,'#a2988b',w*.998,.0006,.0018,0,h*.5+.0004,0);
     face(g,tape,w*.993,Math.min(d*.23,.048),0,h*.5+.001,0).rotation.x=-pi/2;
     return linkStock(g,artwork[name][1])
   }
   for(let side of [-1,1]){
     const f=graphic(g,name,d*.962,h*.96,side*w*.5,0,0);
     f.rotation.y=side*pi*.5;
   }
   const top=graphic(g,name,w*.964,d*.94,0,h*.5+.0003,0);
   top.rotation.x=-pi/2;
   box(g,'#ccbd9e',w*.087,.001,d*.998,0,h*.5+.0013,0);
   return linkStock(g,artwork[name][1]);
 }
 const packetPrints=['redtool','knife','spoon','peel','brush','dish','spice','greenpack','cutlery','spoon','grate','supplies'];
 function packet(g,name,x,y,z,w,h,tilt=0){
   const c=group(g,x,y-h*.5,z,rnd()*.095-.05);
   c.rotation.z=tilt;
   box(c,paper,w,h,.009,0,0,0);
   graphic(c,name,w*.985,h*.989,0,0,.005);
   mesh(c,new T.CylinderGeometry(.004,.004,.041,6),alloy,0,h*.45,-.007).rotation.x=pi/2;
   if(['redtool','knife','spoon','peel','brush','grate'].includes(name)){
     const a=mesh(c,new T.SphereGeometry(1,8,5),steel,0,-h*.13,.008);
     a.scale.set(w*.074,h*.253,.008);
   }
   linkStock(c,artwork[name][1]);
 }
 function railStock(g,x,top,z,len,count,scale=1,names=packetPrints){
   box(g,alloy,len,.014,.025,x,top-.014,z-.016);
   for(const sign of [-1,1])box(g,alloy,.012,.025,.063,x+sign*(len/2-.012),top-.014,z-.043);
   for(let j=0;j<count;j++){
     const name=names[(j+Math.floor(Math.abs(x*154+top*36)))%names.length],w=len/count*(.78+rnd()*.18);
     const h=scale*(.159+.121*rnd()),u=x-len/2+len*(j+.5)/count;
     packet(g,name,u,top,z,w,h,(rnd()-.5)*.122);
   }
 }
 function tray(g,x,y,z,w,d,color,items,cols=5,depth=3){
   const b=group(g,x,y,z,.06*rnd()-.03);
   const pitch=(w-.024)/cols,space=(d-.02)/depth;
   box(b,color,w,.012,d,0,.006,0);
   for(const s of [-1,1]){
     box(b,color,w,.076,.01,0,.04,s*(d-.01)/2);
     box(b,color,.009,.077,d,s*(w-.01)/2,.04,0);
   }
   for(let j=0;j<depth;j++)for(let k=0;k<cols;k++){
     const n=items[(k+j*2)%items.length],h=.155+.041*rnd()+(depth-1-j)*.055;
     const o=group(b,(k-(cols-1)/2)*pitch,.014+h/2,(j-(depth-1)/2)*space,(rnd()-.5)*.13);
     o.rotation.x=-.12-rnd()*.1;
     box(o,paper,pitch*.924,h,.016,0,0,0);
     graphic(o,n,pitch*.921,h,0,0,.0086);
     linkStock(o,artwork[n][1]);
   }
 }


 const shadow=new T.MeshBasicMaterial({map:texture('contact',128,128,ctx=>{
   const g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#190801b9');g.addColorStop(.6,'#19080167');g.addColorStop(1,'#19080100');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 }),transparent:true,depthWrite:false});
 const tile=texture('ceramic',256,256,(ctx,w,h)=>{
   ctx.fillStyle='#958c7e';ctx.fillRect(0,0,w,h);ctx.fillStyle='#cfcbc0';ctx.fillRect(1,1,254,254);
   for(let i=0;i<7800;i++){ctx.fillStyle=['#ffffff31','#574f4027','#252e2a19'][i%3];ctx.fillRect(Math.random()*256,Math.random()*256,Math.random()*3,Math.random()*2.5)}
 });
 tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.set(38,32);
 const floor=face(scene,new T.MeshStandardMaterial({map:tile,bumpMap:tile,bumpScale:.002,color:'#c5c2b7',roughness:.36,metalness:.095}),32,26,-4,-.008,-.6);
 floor.rotation.x=-pi/2;
 const spacing=.61,base=.25,depth=.56;
 const stock=[],cache=new Map(),solids=[],frames=[];
 function group(parent,x,y,z,angle=0){
   const g=place(parent,new T.Group(),x,y,z);g.rotation.y=angle;return g;
 }
 function stockItem(g,id,x,y,z,w,h,turn=0,hanging=false){
   if(!cache.has(id))cache.set(id,Studio.model(id));
   const src=cache.get(id),obj=src.clone(),s=src.userData.size;
   const scale=Math.min(w/s.x,h/s.y,.51/s.z);
   obj.scale.setScalar(scale);obj.position.set(x,y+s.y*scale*.5,z);obj.rotation.y=turn;
   obj.userData.mid=new T.Vector3();obj.userData.h=s.y*scale;
   obj.traverse(o=>{if(o.isMesh){o.userData.pick=obj;solids.push(o)}});
   g.add(obj);stock.push(obj);
   if(!hanging)face(g,shadow,Math.min(s.x*scale*1.42,w*1.21),s.z*scale*1.28,x,y+.002,z).rotation.x=-pi/2;
   return obj;
 }
 // Spun steel profiles for the nested vessels. Each short column is a selectable
 // stack. Its lid, rim, seam and base ring follow the same dimensions.
 const silver=new T.MeshStandardMaterial({color:0xf8f8f4,metalness:.974,roughness:.128,side:T.DoubleSide});
 const brushed=new T.MeshStandardMaterial({color:0xcfd0cd,metalness:.97,roughness:.17,side:T.DoubleSide});
 const bronze=new T.MeshStandardMaterial({color:0xdd8a50,metalness:.94,roughness:.13,side:T.DoubleSide});
 const steelIDs={tin:'11-1',can:'4-6',tall:'11-3',rib:'9-0',pot:'9-2',copper:'9-4',bowl:'4-5',pan:'7-0',cups:'12-3',lunch:'146-4'};
 function spun(parent,kind,x,y,z,diameter,height,count=1){
   const id=steelIDs[kind],r=diameter/2;
   const g=group(parent,x,y,z,rnd()*.34-.17);
   const radial=r<.075?18:r<.118?22:32;
   function shape(where,pts,finish=silver){
     const obj=mesh(where,new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),radial),finish,0,0,0);
     return obj;
   }
   function sticker(where,rad,at){
     const angle=(rnd()-.5)*.53;
     if(kind==='pot'||kind==='copper'){
       const rr=rad*1.011;
       Studio.transfer(where,kind==='pot'?'laana':'deluxe',rr,at,rad*.644,Math.min(rise*.204,rad*.255),angle,-rad*.013);
       Studio.transfer(where,'size',rr,at+.044*rise,rad*.154,rad*.145,angle-.45,-rad*.014);
       if(rad>.123)Studio.decal(where,'tag',rad*.468,rad*.146,0,at+.117*rise,0,rad*.98,angle+.386,-rad*.021)
     }else if(kind==='can'){
       Studio.transfer(where,'maruthi',rad*1.009,at,rad*.811,Math.min(rise*.554,rad*.664),angle)
     }else if(kind==='tall'||kind==='rib'){
       Studio.decal(where,'tag',rad*.465,rad*.151,0,at,0,rad*1.024,angle)
     }
   }
   const bowl=kind==='bowl'||kind==='pan'||kind==='cups';
   const pot=kind==='pot'||kind==='copper';
   const pitch=bowl?height/(count+(kind==='cups'?2.5:2)):height/count;
   const rise=bowl?height-pitch*(count-1):pitch;
   for(let i=0;i<count;i++){
     const p=group(g,i?(rnd()-.5)*.005:0,i*pitch,0,.1*(rnd()-.5));
     const R=r*(1-i*(bowl?.012:pot?.041:.019)),h=rise-.002;
     if(pot){
       shape(p,[[0,0],[R*.58,0],[.77*R,.063*h],[.94*R,.222*h],[R,.414*h],[R*.987,.531*h],[.945*R,h*.632],[.741*R,.807*h],[.692*R,.861*h],[.711*R,.911*h],[.856*R,.964*h],[.884*R,h],[.825*R,h],[.63*R,.908*h],[.678*R,.799*h],[.936*R,.503*h],[.836*R,.198*h],[.66*R,.075*h],[0,.072*h]]);
       if(kind==='pot'&&i%2===1)shape(p,[[R*.991,h*.543],[R*.953,h*.631],[R*.903,h*.677]],brushed);
       if(kind==='copper')shape(p,[[0,-.001],[R*.59,-.001],[R*.786,h*.06],[R*.95,.22*h],[R*1.004,h*.359],[R*1.006,.397*h]],bronze);
       shape(p,[[R*.711,h*.876],[R*.747,.89*h],[R*.707,h*.899]]);
       if(i===0||rnd()>.68)sticker(p,R,h*.47);
     }else if(bowl){
       const b=kind==='cups'?.72:kind==='pan'?.66:.46;
       shape(p,[[0,0],[R*b,0],[R*(b+.083),.052*h],[R*.902,h*.63],[R*.987,h*.909],[R*1.03,h*.975],[R,h],[R*.945,h*.996],[R*.88,h*.634],[R*b,h*.113],[0,h*.089]]);
       if(kind!=='cups'){
         for(const s of [-1,1]){
           const handle=mesh(p,new T.TorusGeometry(R*.321,.0038,4,12,pi),silver,s*R*.866,.767*h,0);
           handle.rotation.set(.144,pi/2,-s*.8);
         }
       }
     }else if(kind==='lunch'){
       mesh(p,new T.RoundedBoxGeometry(R*2,h*.81,R*1.51,1,.014),silver,0,h*.43,0);
       mesh(p,new T.RoundedBoxGeometry(R*2.02,h*.177,R*1.56,1,.007),brushed,0,h*.895,0);
       for(let s of [-1,1])box(p,silver,.012,h*.36,R*.66,s*R,.66*h,0);
       box(p,alloy,.031,.022,.008,0,h*.77,R*.8);
     }else{
       const pts=[[0,0],[R*.9,0],[R*.982,h*.038],[R*.985,h*.095],[R,h*.11],[R*.982,h*.136]];
       if(kind==='rib'){
         for(let j=0;j<14;j++){
           const a=(.15+.048*j)*h;
           pts.push([R*.984,a],[R,a+.014*h],[R*.985,a+.035*h]);
         }
       }
       pts.push([R*.982,h*.818],[R,h*.848],[R*.987,h*.855],[R,h*.88],[R*1.016,h*.889],[R*1.02,h*.971],[R,h],[R*.924,h],[R*.898,.987*h],[R*.878,h],[0,h]);
       shape(p,pts,i%4===3?brushed:silver);
       shape(p,[[R*.988,h*.856],[R*1.002,h*.863],[R*.993,h*.877]],brushed);
       if((h>R*.84&&rnd()>.53)||(i===0&&count>1))sticker(p,R*.988,h*(.49+rnd()*.12));
       if(kind==='rib'&&i===count-1){
         box(p,silver,R*.55,.009,.018,0,h+.014,0);
         for(let s of [-1,1])box(p,brushed,.008,.017,.014,s*R*.25,h+.006,0);
       }
     }
   }
   face(parent,shadow,diameter*1.48,diameter*1.35,x,y+.0016,z).rotation.x=-pi/2;
   return linkStock(g,id);
 }
 // Fit each group to its bay, using separate front, back and suspended stock.
 // 'kind/count' selects nested steel, '@print' selects a carton, other codes
 // identify an interactive full model.
 function line(g,width,y,z,pattern,high=.506,center=0){
   const tokens=pattern.split(' ').map(s=>s.split(':'));
   const total=tokens.reduce((sum,a)=>sum+Number(a[1]||1),0);
   let cursor=center-width/2;
   for(const [token,factor=1,fit=1] of tokens){
     const span=width*factor/total,x=cursor+span*.5;
     cursor+=span;if(token==='-')continue;
     const [code,n]=token.split('/'),num=Number(n||1);
     const w=span*.952,h=high*fit*(.951+.049*rnd());
     const atZ=z+(rnd()-.5)*.014;
     if(steelIDs[code]){
       spun(g,code,x,y,atZ,Math.min(w,.424),h,num);
     }else if(code[0]==='@'){
       for(let i=0;i<num;i++)packageBox(g,code.slice(1),x,y+i*h/num,atZ,w,h/num,Math.min(z<-.095?.169:.36,w*.77),.043*(rnd()-.5));
     }else{
       const tilted=['146-0','4-1','7-8','7-2','146-9','4-12','3-9','3-6'].includes(code);const item=stockItem(g,code,x,y,atZ,tilted?Math.min(w,h):w,h,.28*(rnd()-.5));
       if(['146-0','4-1','7-8','7-2','146-9','4-12','3-9','3-6'].includes(code)){
         item.rotation.x=1.32;
         const s=item.userData.size;
         item.position.y=y+(s.z*Math.sin(1.32)+s.y*Math.cos(1.32))*item.scale.x*.5;
       }
       if(code==='4-0'&&g.userData.exterior)frames.push({id:code,object:item});
     }
   }
 }


 // Each bay follows its own reference. From the floor upwards the shelf
 // surfaces are 0.25, 0.86 and 1.47 metres. Keep the window gap open.
 function fill(g,bay,w){
   const width=w-.074;
   const row=(level,z,pat,h=.518)=>line(g,width,base+level*spacing,z,pat,h);
   const hook=(x,len,n,scale=1,names)=>railStock(g,x,2.066,.314,len,n,scale,names);
   const cap=(pat,h=.325)=>line(g,width,2.076,-.013,pat,h);
   // Stock individual shelves by function. Keep the glazed areas clear at eye level.
   const rail=(x,y,w,ids,height=.34,z=.37)=>{
     box(g,alloy,w,.012,.015,x,y,z);
     for(let j=0;j<ids.length;j++){
       const px=x-w/2+(j+.5)*w/ids.length;
       const o=stockItem(g,ids[j],px,0,z+.021,w/ids.length*.96,height*(.861+rnd()*.138),.3*rnd()-.15,true);
       o.position.y=y-.042-o.userData.h/2;o.rotation.z=(rnd()-.5)*.163;
       const a=mesh(g,new T.TorusGeometry(.022,.003,6,12),steel,px,y-.021,z+.013);a.rotation.y=1.32
     }
   };
   switch(bay){
    case 4:
     row(0,-.176,'@cooktop:1.8 @panset:1.3 @pan/2 @cooker',.452);
     row(0,.117,'4-7:2.49 4-13:1.32 4-11:1.1 4-5:1.2 4-12:1',.443);
     row(1,.002,'tin/3:1.18:.78 4-6:1.09 4-0:2.46 4-3:2.44');
     row(2,-.084,'can/2:1.14:.91 4-10:1.42 11-3 4-2:2.72 11-9:1.1');
     cap('@potset:1.15 @panset:1.4 @cooker @pan/2 @steelbox',.282);
     hook(-.624,.224,2,.87,['knife','redtool']);
     hook(.79,.106,1,1.15,['brush']);
     rail(.01,2.076,.184,['12-8'],.348);
     break;
    case 9:
     row(0,-.168,'@utensil:1.4 @tools @cutlery:1.14 @supplies @smallbox/2 @steelbox',.447);
     for(let j=0;j<3;j++){
       const pitch=width/3,x=(j-1)*pitch;
       tray(g,x,.253,.027,pitch-.016,.174,[kraft,'#c48b38','#11557a'][j],
          [['utensil','spice','bag'],['cutlery','redtool','knife'],['sponge','scour','greenpack']][j],5,2);
       box(g,[kraft,'#c48b38','#11557a'][j],pitch-.016,.072,.159,x,.29,.193)
     }
     line(g,width,.326,.19,'9-6:.76 9-10:1.2 9-5:1.29 9-7:.69 9-11:.48 9-12:.69 3-4:1.4',.293);
     row(1,.004,'pot/2:1.04:.89 9-1:.94 9-8:1.19 9-13:1.22 copper/2:1.17:.94',.539);rail(-.295,1.451,.19,['9-12','12-7'],.243,.344);
     row(2,.047,'rib:1.08 4-10:1.17 11-11:1.16 9-9:1.26 pan/4:1.34',.532);
     line(g,.864,1.47,-.166,'tin/3 can/2 tall 11-3',.489,.131);
     rail(.237,2.085,.389,['7-10','9-11','7-3'],.355);
     cap('tin/3 @steelbox @flask3 @kettle2:1.36 @flask2 7-9:1.32',.34);
     hook(.602,.224,2,1.36,['brush','peel']);rail(-.263,2.065,.335,['7-4','7-6','7-5'],.419);
     break;
    case 7:
     row(0,-.141,'@pan/3 @fanB/2 @cooktop @kettle @cooker',.419);
     row(0,.125,'7-7:.98 7-8:1.54 7-9:1.28 7-2:1.36 7-0:1.52',.333);
     row(1,-.003,'@smart:1.14 7-1:1.17 @panset:1.23 7-0:1.24 12-9:1.03');
     row(2,.064,'pan/3:1.4 11-1 4-13:1.32 9-2:1.16 12-10:1.12 bowl/4:1.34');
     line(g,1.15,1.471,-.153,'@kettle2 @steelbox @ironC/3 @tiffin',.426,-.06);
     line(g,.552,.863,-.149,'@tools @bluewrap/2',.45,.549);
     cap('@panset:1.6 @cooker @pan/2 @tools:1.8 @potset',.308);
     for(let k=0;k<2;k++)for(let i=0;i<5;i++)packet(g,k?'scour':'greenpack',.47+.145*k,2.067-i*.132-k*.039,.344+i*.008,.141,.174,.072*rnd());
     rail(-.524,2.104,.587,['7-3','7-4','7-6','7-5'],.524);
     rail(.177,2.104,.371,['7-10','12-7'],.465);
     break;
    case 3:
     row(0,-.158,'@lids/3 @bluewrap/3 @wrapping/3 @tiffin/2 @greenpack',.456);
     line(g,width,.254,.087,'3-6:1.32 3-4:1.09 3-9:1.61 3-8:.84 9-3:1.34',.412);
     line(g,.835,.86,-.13,'@tiffin @wrapping/2 @lids/3',.483,-.399);
     row(1,.076,'3-10:1.04 3-2:1.16 3-1:1.12 3-7:1.28 3-0:1.84');
     line(g,1.033,1.47,-.122,'@lids/3 @bluewrap/3 @wrapping/3',.487);
     row(2,.103,'146-1:1.58 3-3:1.28 3-5:1.31 19-6:1.58');
     line(g,.77,.862,-.138,'@greenpack:1.31 @tools:1.4',.441,.422);
     rail(.507,2.072,.442,['9-12','9-7','7-7'],.348);
     cap('@fanA:1.33 @fanB:1.42 @fanC:1.33 @tools:1 @fanA:1.3',.313);
     hook(-.211,.38,4,.79);hook(.766,.119,1,1.36,['cutlery']);
     break;
    case 11:
     row(0,-.132,'tin/3 @kettle2:1.2 @tools:1.3 can/2 @flask2 @flask3 @steelbox:1.19 tin/4',.494);
     row(0,.118,'11-8:1.41 11-9:1.24 11-4:1.29 11-12:1.24 11-13:1.12 7-9:1.21 cups/3:.75:.72 11-1:1.15',.35);
     row(1,-.14,'@flask @flask2 @flask3 @tiffin:1.42 @steelbox:1.44 can/3:1.25 tall:1.1 tin/4:1.15',.502);
     row(1,.125,'11-5:1.02 11-6 11-7:.86 11-0:.89 146-11:1.24 146-3:1.14 12-10:1.28 11-2:1.42 11-10:1.51',.433);
     line(g,width,1.47,-.157,'can/2 rib tall tin/4 11-6 @flask3 4-6 @steelbox:1.39',.443);
     row(2,.089,'11-11:1.37 11-3:1.15 4-10:1.26 rib:1.27 can/2:1.1 146-8:1.16 tin/4:1.08 9-8:1.31',.51);
     cap('@potset @steelbox @tiffin @pan/2 @panset:1.42 @cooker',.314);
     hook(-.864,.167,2,1.31,['brush','knife']);hook(.735,.32,3,.884);
     break;
    case 12:
     row(0,-.098,'12-5:1.42 12-1:2.14 12-12:1.59 4-6:1.18 12-11:1.57');
     line(g,width,.25,.193,'11-12:1.13 12-3:1.71 cups/3:.69 11-13 12-9:1.14 11-4:1.22 tin/3:1.11 9-10:.84',.237);
     row(1,-.128,'tin/3 @steelbox:1.28 can/2 @kettle:1.39 @kettle2:1.48 @tiffin:1.41 rib:1.28',.477);
     row(1,.12,'12-10:1.13 9-13:1.11 12-3:1.31 11-12:1.02 12-2:1.57 12-9:1.13 11-13:1.06 cups/4:.74:.84',.384);
     line(g,width,1.47,-.14,'tin/5 @kettle @kettle2 can/2 @flask @tools:1.41 @potset:1.3',.431);
     row(2,.085,'12-4:1.11 4-10:1.24 tin/4:1.03 12-0:1.85 12-6:1.95 12-5:1.63 11-3:1.08',.493);
     cap('@panset:1.1 @potset:1.38 @tools:1.31 @pan/2:1.18 @tiffin',.295);
     hook(.265,.831,9,1.08);
     rail(-.564,2.119,.817,['7-7','12-7','12-8','7-5','9-7'],.359);
     packet(g,'blister',.835,2.029,.318,.284,.385,-.071);
     break;
    case 146:
     row(0,-.136,'@cooktop @cooktop2 @ironA/3 @ironB/3 @flask @flask3 @flask2',.502);
     row(0,.124,'lunch/4 146-8 tin/3:.98:.95 12-10:1.14 146-4:1.23 146-9:1.32 11-13',.421);
     line(g,.383,.866,-.149,'@tiffin',.469,-.728);
     row(1,.061,'146-7:1.54 @ironA/3:1.44 146-2:1.56 @ironB/3:1.38 146-11:1.14 146-3:.86 @flask:.75',.509);
     line(g,width,1.47,-.148,'@cooktop @cooktop2 @ironB/3 @kettle @hotbox @flask3',.464);
     row(2,.089,'146-0:1.4 @cooktop2:1.26 146-5:1.22 @ironD/3:1.31 146-6:1.38 @ironC/3:1.21');
     cap('@fanA @fanB @fanC @tools @potset',.301);
     hook(-.885,.124,1,1.34,['brush']);break;
    case 19:
     row(0,-.146,'@cooker @panset:1.3 @hotbox @cooktop @smart',.481);
     line(g,width,.25,.136,'19-2:1.52 19-4:2.17 19-7:1.17 12-11:1.4',.352);
     row(1,0,'19-1:1.88 19-3:1.27 19-0:1.12 19-5:1.05 11-8:1.21',.519);
     row(2,0,'@mixer 19-6:1.33 @smart 7-1:1.24 @suguna:1.34 146-1:1.24',.521);
     cap('@cooker @ironB/3 @fanB:1.4 @fanA:1.3 @panset:1.44',.319);
     hook(.849,.224,2);break;
    case 'corner':
     row(0,.01,'lunch/4 11-13:1.12 146-9:1.53 146-8 tin/4 12-10:1.21');
     line(g,width,.861,-.137,'@potset @steelbox @kettle2 @panset:1.4 @flask3',.447);
     row(1,.099,'9-10 9-9:1.49 19-7:1.15 11-2:1.14 rib copper/2:1.31');
     row(2,.005,'11-10:1.24 11-6:1 11-11:1.25 can/2 11-3 pot/2:1.26');
     cap('@kettle @potset @kettle2 @fanB:1.5 @tiffin',.283);break;
    case 'right':
     row(0,-.006,'146-9:1.31 pan/4:1.1:.91 12-10 copper/2:1.24 tin/4');
     row(1,0,'@flask @flask3 11-7 @tiffin/2:1.66 146-7:1.45 146-3:1.17 11-0:1.01');
     line(g,width,1.474,-.158,'@kettle2 @tools @flask2 @smart @ironD/3',.437);
     row(2,.108,'@kettle 12-6:1.43 11-8:1.14 12-2:1.33 @kettle2');
     cap('@fanA @fanB @potset @cooker',.285);hook(.486,.362,4);break;
    case 690:
     line(g,2.685,.862,-.16,'@kettle @kettle2 @potset:1.35 @suguna @cooker @mixer @smart @tiffin/2 @pan/2',.517);
     row(0,0,'@smart @mixer @kettle @suguna @steelbox @cooktop @cooker');
     row(1,.114,'12-1:2.3 12-0:1.4 11-11:1.15 12-2:1.44 12-5:1.39 11-2:1.2 tin/3 12-6:1.64');
     row(2,0,'tin/4 rib 11-6 can/2 cups/4 11-3 4-10:1.1 12-10 pot/2:1.26 9-8 11-10');
     hook(-.81,.71,6,1.29);hook(.935,.563,5,1.16);break;
    case 796:
     line(g,1.86,.863,-.167,'@mixer @potset @fanA @suguna @pan/2 @smart @tiffin/2',.488);
     row(0,0,'@mixer @cooker @smart @suguna @potset');
     row(1,.114,'19-0:1.32 12-2:1.52 copper/2 19-5:1.1 11-2:1.2 pan/4:1.3');
     row(2,.007,'11-0:.75 146-3:.8 11-5:.76 tall can/2 tin/4 rib:1.14 11-7 9-13:1.26');
     hook(.356,.381,3,1.35);break;
    case 982:
     g.userData.exterior=true;
     row(0,0,'@cooker @smart @mixer');
     row(1,.023,'4-3 4-0 4-2');
     row(2,0,'rib 12-10 4-10 copper/2 11-11');
     hook(-.521,.172,2,.99);break;
   }
 }

 const backMat=new T.MeshStandardMaterial({map:texture('shelf shadow',512,256,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#735030');g.addColorStop(.32,'#d8b183');g.addColorStop(.88,'#c39056');g.addColorStop(1,'#765033');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    for(let i=0;i<1950;i++){
      ctx.fillStyle=i%2?'#4524120c':'#fff5cf12';ctx.fillRect(Math.random()*w,Math.random()*h-h*.55,Math.random()*1.2,h*(Math.random()+.2))
    }
    const v=ctx.createLinearGradient(0,0,w,0);v.addColorStop(0,'#271404a8');v.addColorStop(.14,'#27140400');v.addColorStop(.86,'#27140400');v.addColorStop(1,'#271404a8');
    ctx.fillStyle=v;ctx.fillRect(0,0,w,h);
 })});
 const timber=new T.MeshStandardMaterial({map:texture('teak',256,512,(c,w,h)=>{
   c.fillStyle='#925a36';c.fillRect(0,0,w,h);
   for(let j=0;j<700;j++){
     const x=(j*.377)%w;
     c.strokeStyle=j%3?'#6730182b':'#fdc28429';c.lineWidth=.5+1.4*Math.random();
     c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+2,h*.32,x-3,h*.63,x+.7,h);c.stroke()
   }
 }),roughness:.56});
 function rack(g,bay,w,wooden,style){
   const frame=wooden?timber:style==='blue'?blueFrame:style==='green'?green:post,open=style==='window'||style==='green'||style==='entry';
   face(g,shadow,w*1.53,1.59,0,-.003,.12).rotation.x=-pi/2;
   for(let s of [-1,1])for(let z of [-.266,.266])box(g,frame,.051,2.154,.051,w*s/2,1.077,z);
   for(let j=0;j<=3;j++){
     let y=base+j*spacing;
     box(g,(open||wooden)&&j>0?glassShelf:wooden?'#bb936d':'#929398',w,.019,depth,0,y-.012,0);
     box(g,frame,w,.032,.031,0,y-.019,-.263);
     if(open||wooden)box(g,'#56918a',w,.008,.012,0,y-.004,.286);
     box(g,wooden&&j>0?'#252a2c':frame,w,wooden?.022:.043,.036,0,y-.024,.264);
     for(const s of [-1,1])mesh(g,new T.SphereGeometry(.012,8,6),steel,w*s/2,y-.026,.29);
     box(g,'#887d69',w-.048,.009,.036,0,y+.002,.226);
     if(j===3)break;
     if(!open)face(g,backMat,w,spacing,0,y+spacing*.5,-.278);
     if(wooden){
       for(const side of [-1,1])box(g,timber,.036,spacing,.552,side*(w/2-.006),y+spacing*.5,0);
     }
   }
   g.userData.bayWidth=w;fill(g,bay,w);
   box(g,frame,w,.159,.56,0,.102,0);
   box(g,'#412d21',w,.046,.51,0,.023,0);
 }
 // Shop shell. Horizontal dimensions follow the supplied plan, not the street photo perspective.
 const {x:X,z:Z,scale:unit,left,store,turn,divider,right,rear,gap,counterBack,counter,front,door}=plan;
 const at=(u,v,a=0)=>group(scene,X(u),0,Z(v),a);
 function slab(m,u1,v1,u2,v2,bottom,top){
   return box(scene,m,(u2-u1)*unit,top-bottom,(v2-v1)*unit,X((u1+u2)/2),(bottom+top)/2,Z((v1+v2)/2))
 }
 const plaster=new T.MeshStandardMaterial({map:texture('painted plaster',256,512,(c,w,h)=>{
   const grad=c.createLinearGradient(0,0,0,h);
   for(const [s,col] of [[0,'#ac9680'],[.12,'#dfd0b9'],[.43,'#f2e8d7'],[.87,'#dfd2bd'],[1,'#a7967e']])grad.addColorStop(s,col);
   c.fillStyle=grad;c.fillRect(0,0,w,h);
   for(let i=0;i<4000;i++){c.fillStyle=i%2?'#79655411':'#fffce810';c.fillRect(Math.random()*w,Math.random()*h,1,1)}
 }),roughness:.83}),beam='#a99069',blueFrame='#164b87';
 const wallAt=(u,v,r,b)=>slab(plaster,u,v,r,b,0,2.88);
 wallAt(left-3,rear-3,right+3,rear);
 wallAt(left-3,rear,left,front);
 wallAt(right,rear,right+3,door);
  // The glass runs down the road-facing side of the red cases.
 wallAt(left,front,793,front+3);
 slab('#433c33',793,front,divider,front+3,0,.18);
 slab('#60544b',793,front,divider,front+3,2.46,2.88);
 const glazing=new T.MeshStandardMaterial({color:'#cceef5',roughness:.055,metalness:.85,transparent:true,opacity:.17,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.28});
 const rail='#849297';
 for(const u of [794,847,897,930,978,1012]){
   slab('#3b3b37',u-1.23,620.85,u+1.23,623.2,.17,2.47);
   slab(rail,u-.73,620.68,u+.73,623.42,.17,2.47);
 }
 for(const y of [.19,2.426])slab(rail,793,620.65,1013,623.29,y,y+.044);
 const windowGlass=face(scene,glazing,5.26,2.2,X(903),1.333,Z(622));
 windowGlass.rotation.y=pi;
 // Faint angled highlights in the panes, with a soft edge along the gasket.
 const sheen=new T.MeshBasicMaterial({map:texture('daylight',512,512,(c,w,h)=>{
   const a=c.createLinearGradient(0,0,w,h*.4);
   for(const [s,opacity] of [[0,0],[.22,.03],[.225,.085],[.29,0],[.55,.01],[.56,.09],[.58,.01],[.611,.059],[.78,0],[1,.032]])a.addColorStop(s,'rgba(232,251,255,'+opacity+')');
   c.fillStyle=a;c.fillRect(0,0,w,h)
 }),transparent:true,depthWrite:false,side:T.DoubleSide});
 face(scene,sheen,5.24,2.18,X(903),1.332,Z(621.93)).rotation.y=pi;
 // A curved panorama beyond the pavement. The glass, frame, racks and stock
 // all remain separate objects, so their apparent positions change as you walk.
 const street=picture('r20');
 street.color.setRGB(1.32,1.37,1.42);
 const streetWall=new T.PlaneGeometry(1,1,72,1),vertices=streetWall.attributes.position;
 for(let i=0;i<vertices.count;i++){
   const a=vertices.getX(i)*2.98;
   vertices.setXYZ(i,X(923)-10.3*Math.sin(a),2.26+vertices.getY(i)*9.7,Z(702)+10.3*Math.cos(a));
 }
 mesh(scene,streetWall,street);
 const streetSide=texture('asphalt',512,512,(c,w,h)=>{
   c.fillStyle='#939292';c.fillRect(0,0,w,h);
   for(let i=0;i<240;i++){
     const x=Math.random()*w,y=Math.random()*h,r=10+Math.random()*55;
     const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,'#ffedd83b');a.addColorStop(1,'#ffeacf00');
     c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2);
   }
   for(let i=0;i<24000;i++){c.fillStyle=i%2?'#efeeee36':'#2e272336';c.fillRect(Math.random()*w,Math.random()*h,Math.random()*3,2)}
 });
 streetSide.wrapS=streetSide.wrapT=T.RepeatWrapping;streetSide.repeat.set(11,4);
 const asphalt=face(scene,new T.MeshBasicMaterial({map:streetSide}),32,12,-4,-.005,Z(992));
 asphalt.rotation.x=-pi/2;
 slab('#bcb4a3',590,705,1170,742,-.007,.006);
 for(let u=597;u<1172;u+=29)slab('#7e807c',u,705,u+.42,742,.006,.007);
 for(let v=705;v<=742;v+=18)slab('#888780',590,v,1170,v+.32,.006,.008);
 slab('#cec9bb',590,740,1170,743,0,.052);
 // Thin aluminium channels and glass inserts on the perpendicular return by the entrance.
 slab('#5c5148',divider-3,front,divider,door,0,.23);
 slab('#5c5148',divider-3,front,divider,door,2.265,2.8);
 for(let v of [622,662,703])slab(rail,1010,v-1,1013,v+1,.19,2.32);
 face(scene,glazing,1.88,2.06,X(1011.6),1.23,Z(662)).rotation.y=pi/2;


 wallAt(store-3,rear,store,gap);
 wallAt(store-3,counterBack,store,front);
 wallAt(divider-2,rear,divider+1,gap);
 // Staff-only store room, left closed off from the shopping route.
 slab('#714931',store-2,gap,store,counterBack,0,2.24);
 slab(beam,store-2,gap,store,counterBack,2.24,2.86);
 const doorPlate=at(store+1,520,pi/2);
 face(doorPlate,stamp('STAFF ONLY',dark),.56,.142,0,1.57,0);
 mesh(doorPlate,new T.SphereGeometry(.036,12,8),gold,.264,1.028,.046);
 // Suspended tiled ceiling. The shared counter and passage run left to right.
 slab(tin,left,rear,right,front,2.79,2.86);
 slab(tin,left,front,right,door,2.79,2.86);
 for(let u=left;u<=right;u+=28)slab('#88867d',u,404,u+.78,704,2.767,2.79);
 for(let v=404;v<=704;v+=28)slab('#82796c',left,v,right,v+.78,2.768,2.79);
 for(const v of [435,491,562,607,662]){
   for(const u of (v===662?[1055]:[789,897,983,1054])){
     slab(alloy,u-21,v-2.4,u+21,v+2.4,2.718,2.769);
     slab(light,u-20,v-1.76,u+20,v+1.76,2.69,2.72);glow(u,v);
   }
 }
 for(let u of [824,952]){
   const ceilingFan=stockItem(at(u,465),'146-10',0,2.354,0,1.34,.411,.2,true);
   ceilingFan.scale.setScalar(.289);ceilingFan.position.y=2.57;
 }
 // Actual carton photos are used on the faces of 3D boxes, with the product linked to each.

 function carton(g,id,x,y,z,w,h,d){
   return packageBox(g,prints[id],x,y,z,w,h,d);
 }
 function display(u,v,a,id,w,style,compact=false){
   const g=at(u,v,a);
   rack(g,id,w,style==='wood',style);
   if(compact)g.scale.z=.72;
   return g;
 }
 // Wood cabinets from photos 11–14. Rear right is reserved for large appliances.
 display(797,417,0,11,1.95,'wood');
 display(882,417,0,12,2.04,'wood');
 display(967,417,0,146,1.96,'wood');
 const appliances=display(1084,483,-pi/2,19,2.06,'wood');
 for(let j=0;j<3;j++){
   const edge=group(appliances,1.064,.69+j*.446,0,pi/2);
   railStock(edge,0,0,.03,.47,4,1.29);
 }
 const big=at(1054,419);
 for(let k=0;k<2;k++)for(let i=0;i<3;i++)carton(big,'19-1',(i-1)*.548,k*.455,0,.532,.451,.538);
 stockItem(big,'4-0',-.401,.915,0,.773,.65);stockItem(big,'19-3',.412,.915,0,.748,.62);
 // Interior red glass cases run along the south wall facing the fixed counter.
 // Red display cases with a sight line between them. No opaque shelf backs here.
 const red1=display(968,610,pi,4,1.79,'window',true);
 const red2=display(865,610,pi,9,1.54,'window',true);
 // Wrapped utensils, hanging packs, and small boxes along the edges of the shelves.
 function hanger(g,x,y,id){
   const pivot=group(g,x,y,.324);
   box(pivot,alloy,.009,.23,.009,0,.057,0);
   const hook=mesh(pivot,new T.TorusGeometry(.029,.005,5,14),steel,0,.159,0);hook.rotation.y=pi/2;
   const piece=stockItem(pivot,id,0,-.326,.026,.287,.312,.08,true);
   piece.rotation.x=1.405;piece.position.y=-.158;
 }
 hanger(red1,.302,1.898,'4-1');hanger(red1,.712,1.659,'4-9');
 hanger(red2,-.64,1.915,'9-3');
 hanger(red1,-.309,1.727,'4-8');
 // More hanging tools at the end post, away from the centre of the glass.
 packet(red2,'blister',.726,1.52,.334,.17,.26,.04);
 packet(red2,'brush',.711,1.252,.343,.122,.269,-.048);
 // Trimmed glass panel between the two racks and a shallow plinth at the sill.
 slab('#78271e',898,613,930,621,.015,.17);
 slab('#b5b4a8',898,612,930,621,.17,.193);
 for(let s of [898,930])slab('#c4c9c4',s-.65,614,s+.65,620,.19,2.43);
 const smallWindow=at(913,615,pi);
 box(smallWindow,alloy,.742,.021,.022,0,2.267,0);
 for(let i=-1;i<=1;i++){
   const x=.213*i;
   box(smallWindow,steel,.008,.181,.009,x,2.186,0);
   const spoon=mesh(smallWindow,new T.SphereGeometry(1,13,8),steel,x,2.065,0);spoon.scale.set(.058,.077,.028);
 }


 // Left side of the entrance passage and the blue fan rack on the right.
 const entranceBay=display(1022,665,pi/2,7,1.75,'entry',true);hanger(entranceBay,-.123,1.529,'4-5');
 display(1088,665,-pi/2,3,1.75,'blue',true);
 // Front counter with the dark mat, plate rack and boxed appliances below.
 
 slab('#853126',turn,counterBack,right,counter,.02,.854);
 slab('#321f1c',turn-1,counterBack-1,right,counter+.5,.848,.903);
 function runner(a,b,color){
   const mat=texture('woven mat',128,64,(ctx,w,h)=>{
     ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
     for(let i=0;i<w;i+=4)for(let j=0;j<h;j+=4){
       ctx.fillStyle='#ffffff39';ctx.fillRect(i,j,2,3);
       ctx.fillStyle='#130c2359';ctx.fillRect(i+2,j+2,2,2);
     }
   });
   mat.wrapS=mat.wrapT=T.RepeatWrapping;mat.repeat.set((b-a)/22,1.7);
   slab(new T.MeshStandardMaterial({map:mat,bumpMap:mat,bumpScale:.0018,roughness:.91}),a,counterBack,b,counter,.905,.921)
 }
 runner(turn,859,'#c39248');runner(859,880,'#8f9359');runner(880,948,'#46485e');runner(948,right,'#2f343f');
 slab('#563428',turn-1,counterBack,turn+1,counter,.9,1.016);
 for(let i=0;i<13;i++){
   const packs=['cooker','mixer','suguna','smart','potset','tiffin','cooktop2','panset','fanC','kettle','steelbox','fanB','tools'];
   const g=at(848+i*19.89,552);
   for(let j=0;j<2;j++)packageBox(g,packs[(i+j*4)%13],0,.038+j*.394,0,.469,.389,.152,.011*(rnd()-.5));
 }
 const wares=at(895,545);
 line(wares,2.46,.924,.012,'9-10 11-12 11-5:.74 11-8:1.12 12-6:1.42 11-10:1.09 19-3:1.17',.334);
 const dropSide=at(954,545);
 tray(dropSide,0,.924,.014,.369,.32,'#459719',['scour','sponge','greenpack','brush'],4,3);
 const drop=at(1055,545);
 for(let i=0;i<7;i++)face(scene,shadow,1.66,1.58,X(854+i*38),-.004,Z(546)).rotation.x=-pi/2;
 stockItem(drop,'12-1',.541,.921,.015,.514,.354);
 for(let i=0;i<5;i++){
   const plate=mesh(drop,new T.CylinderGeometry(.108,.094,.016,26),silver,.4+i*.064,1.067,.005);
   plate.rotation.z=1.34;
 }
 line(drop,.425,1.165,.01,'cups/2 cups/2 tin/2',.137,.539);
 const tallBox=at(1013,545);
 packageBox(tallBox,'kettle',0,.924,.005,.307,.353,.297,-.061);
 packageBox(tallBox,'kettle2',.011,1.277,.006,.304,.35,.299,.032);
 stockItem(drop,'19-4',-.382,.921,0,.71,.48);
 stockItem(drop,'11-9',.134,.92,0,.177,.184);
 const appliance=at(985,545);
 stockItem(appliance,'19-3',-.256,.92,0,.65,.422);
 stockItem(appliance,'19-5',.343,.92,0,.36,.478);
 // The near side of the handover table is visible along the full walk.
 // Rounded steel edging, mat binding and shaded glass rebates follow the counter.
 const edging=new T.MeshStandardMaterial({color:0xb5b4ac,metalness:.88,roughness:.254});
 const span=(right-turn)*unit,mid=X((right+turn)/2);
 for(const n of [counter+.49,counterBack-.99]){
   const lip=mesh(scene,new T.CylinderGeometry(.011,.011,span+.024,12),edging,mid,.893,Z(n));
   lip.rotation.z=pi/2;
   box(scene,'#151519',span,.006,.007,mid,.907,Z(n));
 }
 for(const n of [counter-.08,counterBack+.08]){
   box(scene,'#272526',span,.007,.009,mid,.922,Z(n))
 }
 const sideGrain=texture('rosewood veneer',512,256,(c,w,h)=>{
   c.fillStyle='#743c28';c.fillRect(0,0,w,h);
   for(let i=0;i<950;i++){
     const y=rnd()*h;
     c.strokeStyle=i%3?'#ffcb8d12':'#10080524';c.lineWidth=rnd()*1.5;
     c.beginPath();c.moveTo(0,y);c.bezierCurveTo(152,y+2,312,y-2,512,y+.9);c.stroke()
   }
 });
 const veneer=new T.MeshStandardMaterial({map:sideGrain,bumpMap:sideGrain,bumpScale:.0015,roughness:.48});
 for(let i=0;i<8;i++){
   const x=mid+(i-3.5)*span/8;
   box(scene,veneer,span/8-.005,.79,.019,x,.445,Z(counterBack-.33));
   box(scene,edging,.012,.801,.024,x-span/16,.445,Z(counterBack-.42));
   box(scene,edging,.172,.013,.013,x,.759,Z(counterBack-1.39));
   for(let s of [-1,1])box(scene,edging,.012,.012,.029,x+s*.076,.759,Z(counterBack-.82))
 }
 box(scene,'#211d1a',span,.051,.026,mid,.039,Z(counterBack-.31));
 box(scene,edging,span,.016,.028,mid,.03,Z(counter+1.72));
 for(let i=0;i<=13;i++)box(scene,'#32261c',.009,.804,.013,X(838.1+i*19.89),.44,Z(555.49));
 // The appliance leads lie loose on the woven runner behind the jars.
 function flex(g,pts){
   const path=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
   mesh(g,new T.TubeGeometry(path,38,.0045,5),black);
   const [x,y,z]=pts.at(-1);
   mesh(g,new T.RoundedBoxGeometry(.043,.023,.03,1,.005),black,x,y,z);
   for(const k of [-1,1])mesh(g,new T.CylinderGeometry(.0022,.0022,.018,8),edging,x+.029,y,z+k*.007).rotation.z=pi/2
 }
 flex(appliance,[[.335,.981,-.104],[.316,.931,-.139],[.184,.93,-.158],[.097,.931,-.094],[.178,.931,-.026],[.145,.93,.045],[.086,.935,.08]]);
 // A strip of small utensils on the end panel behind the hob.
 const railEnd=at(1014,466,pi/2);
 box(railEnd,timber,1.29,1.19,.025,0,1.57,.005);
 for(let i=0;i<3;i++)railStock(railEnd,0,2.133-i*.362,.099,1.213,9,1.127,['redtool','knife','grate','cutlery','brush','spoon','peel','sponge','supplies'].slice(i));
 const bind=at(1011,468,-pi/2);
 box(bind,wood,1.35,.054,.068,0,2.198,.034);
 // A soft pool of warm light falls from the fixtures onto the display.
 const ambience=new T.PointLight(0xffedce,1.93,4.2,1.7);
 place(scene,ambience,X(936),2.48,Z(560));
 const daylight=new T.PointLight(0xeaf6ff,1.5,3.95,1.8);
 place(scene,daylight,X(1038),2.21,Z(638));

 // Owner's desk sits by the left end of the counter, leaving the gap to its right open.
 slab('#85482e',757,565,782,618,.018,.805);
 slab(timber,756,564,784,619,.805,.872);
 for(let i=0;i<3;i++){
   const n=573.25+i*17.56;
   box(scene,veneer,.025,.694,.414,X(782.38),.438,Z(n));
   box(scene,edging,.021,.018,.13,X(783.34),.704,Z(n));
 }
 box(scene,'#291911',.04,.077,1.288,X(782),.04,Z(591.5));
 const desk=at(770,586,pi/2);
 tray(desk,.38,.873,-.162,.368,.213,'#184c7d',['greenpack','sponge','smallbox','spice'],5,2);
 line(desk,.268,.874,.113,'11-12 12-9',.22,-.48);
 face(desk,shadow,2.23,1.76,0,-.003,.115).rotation.x=-pi/2;
 box(desk,black,.346,.018,.201,-.172,.885,0);
 box(desk,black,.047,.218,.052,-.172,.974,0);
 box(desk,'#2d3133',.492,.302,.04,-.172,1.15,0);
 face(desk,stamp('Suguna','#74271a'),.358,.092,-.172,1.157,.024);
 box(desk,cream,.241,.032,.202,.275,.896,.028);
 box(desk,'#315246',.248,.006,.209,.275,.914,.028);
 for(let k=0;k<15;k++)box(desk,cream,.165,.001,.001,.282,.911,.129-k*.001);
 box(desk,black,.215,.012,.077,-.152,.881,.167);
 for(let j=0;j<4;j++)for(let i=0;i<13;i++)box(desk,'#45494c',.013,.003,.01,-.245+i*.015,.888,.146+j*.014);
 const mouse=mesh(desk,new T.SphereGeometry(1,14,8),black,.008,.881,.178);mouse.scale.set(.023,.012,.034);
 flex(desk,[[-.178,.894,.134],[-.222,.883,.078],[-.307,.884,-.061],[-.321,.884,-.141],[-.231,.887,-.193]]);
 
 box(desk,'#1c414a',.16,.045,.092,.28,.938,.015);
 const chair=at(790,606,-pi/2);
 box(chair,black,.367,.075,.347,0,.442,0);
 box(chair,black,.364,.443,.062,0,.677,-.147);
 mesh(chair,new T.CylinderGeometry(.042,.059,.41,12),alloy,0,.207,0);
 for(let j=0;j<5;j++){
   const a=j*2*pi/5;
   box(chair,black,.231,.026,.041,.115*Math.cos(a),.065,-.115*Math.sin(a)).rotation.y=a;
   mesh(chair,new T.SphereGeometry(.034,10,8),black,.219*Math.cos(a),.034,-.219*Math.sin(a));
 }
 // Pegboard and packets next to the owner, as in the red shelf photograph.
 function packets(g,n,x,y,z,pitch){railStock(g,x,y+.145,z+.035,pitch*n,n,1.03)}
 const peg=at(755,582,pi/2);
 box(peg,'#935736',1.47,.903,.041,0,1.854,0);
 for(let j=0;j<2;j++)packets(peg,10,0,1.651+j*.343,.034,.136);
 box(peg,post,1.52,.039,.245,0,2.333,.101);
 for(let k=0;k<4;k++)carton(peg,k%2?'19-2':'19-0',(k-1.5)*.352,2.355,.105,.341,.27,.235,k%2?'Curryleaf':'Preethi',k%2?'#254573':'#9b3024');
 const endBay=at(814,612,pi);
 box(endBay,post,.775,1.89,.072,0,.945,0);
 for(let j=0;j<4;j++)packets(endBay,5,0,.662+j*.338,.053,.139);
 box(endBay,wood,.781,.428,.324,0,.214,.106);
 for(let j=0;j<3;j++)stockItem(endBay,['11-11','11-3','9-8'][j],(j-1)*.218,1.89,0,.195,.379);
 const corner=at(762,455,pi/2);
 corner.position.z=Z(466);
 rack(corner,'corner',1.614,true,'wood');
 corner.scale.z=.65;
 const rightBay=at(1002,466,-pi/2);
 rack(rightBay,'right',1.605,true,'wood');
 rightBay.scale.z=.69;
 // Front facade is one continuous shop, with the doorway on the far right.
 slab('#91a6c2',left-34,695,right+55,700,2.358,9.8);
 for(let u of [665,770,882,989,1082]){
   slab('#445263',u-21,700,u+21,701,3.636,4.865);
   for(let i=0;i<9;i++)slab('#928371',u-20+i*5,701,u-19.35+i*5,702,3.65,4.856);
 }
 for(let u of [left,751,841,divider,right])slab('#dac4a2',u-2.16,677,u+2.16,704,0,2.433);
 // Green pavement racks leave a broad clear section of street-facing glass.
 for(const [u,w] of [[690,2.82],[796,1.95],[982,1.318]]){
   rack(at(u,688),u,w,false,'green');
 }
 // Low stand with aluminium pots in front of the street window.
 const low=at(900,689);
 face(low,shadow,3.33,1.52,0,-.002,0).rotation.x=-pi/2;
 for(let side of [-1,1])for(let z of [-.24,.24])box(low,green,.041,.533,.041,1.133*side,.27,z);
 for(let y of [.086,.536]){
   box(low,green,2.33,.044,.561,0,y,0);
   line(low,2.238,y+.023,.016,y>.2?'pan/3 11-11 copper bowl/4 9-8 9-9 4-11':'tin/3 pan/4 can/2 pot/2 12-10 11-13 146-8 9-13',y>.2?.278:.371);
 }
 for(let j=0;j<3;j++){
   const g=at(850+j*8,702);
   box(g,steel,.01,.249,.011,0,2.117,0);
   const pan=mesh(g,new T.SphereGeometry(1,16,9),j===1?'#a0572e':steel,0,1.921,0);pan.scale.set(.087,.095,.036);
 }


 slab('#682c19',left,698,891,705,2.37,3.523);
 face(scene,stamp('சுகுணா','#9e3525','#ffeed3','bold 166px "Nirmala UI",sans-serif',1340,240),6.224,.804,X(760),3.095,Z(705.2));
 face(scene,stamp('வெட் கிரைண்டர் & ஹோம் அப்ளையன்சஸ்','#9e3525','#ffd57d','bold 50px "Nirmala UI",sans-serif',1300,90),6.224,.311,X(760),2.538,Z(705.2));
 slab(green,890,698,right+4,705,2.37,3.523);
 face(scene,picture(typeof images==='undefined'?'assets/r0.webp':images['assets/r0.webp']),5.021,1.129,X(995.5),2.943,Z(705.2));
 for(let i=0;i<138;i++)box(scene,i%2?'#e2d9c8':'#afa99d',.087,.029,.581,X(left)+i*.0827,2.303,Z(707)).rotation.x=.215;
 box(scene,'#78654d',11.47,.046,.059,X(863),2.218,Z(718));
 slab('#c3b5a4',divider,704,right,715,-.009,.023);
 // Black metal table on the right of the doorway with Suguna grinder cartons.
 const outside=at(1112,718,-.21);
 for(const k of [-1,1])for(const s of [-1,1])box(outside,black,.035,.642,.035,k*.348,.321,s*.233);
 box(outside,'#655449',.79,.051,.547,0,.643,0);
 for(let j=0;j<2;j++)carton(outside,'19-1',0,.669+j*.438,0,.697,.431,.498);
 face(outside,shadow,1.52,1.25,0,.01,0).rotation.x=-pi/2;
 const stand=at(1091,707);
 mesh(stand,new T.CylinderGeometry(.021,.021,1.68,12),black,0,.841,0);
 for(let j=0;j<3;j++){
   mesh(stand,new T.CylinderGeometry(.179,.179,.022,16),black,0,.527+j*.525,0);
   for(let k=0;k<11;k++){
     const a=k*2*pi/11,card=group(stand,.168*Math.sin(a),.308+j*.525,.168*Math.cos(a),a);
     packet(card,pickOne(packetPrints),0,.198,.012,.085,.348,(rnd()-.5)*.028);
   }
 }
 for(let j=0;j<7;j++){
   const g=at(1009+j*5.6,704);
   box(g,steel,.009,.23,.009,0,2.125,0);
   const pot=stockItem(g,['4-4','7-0','4-9','4-1','4-5','4-8','4-13'][j],0,1.793,.004,.147,.17,.318*rnd());
   pot.rotation.x=1.56;pot.position.y=1.949;pot.rotation.z=pi/2;
 }
 // Stacked goods beside the boxed appliances in the rear alcove.
 const rearStack=at(1054,410);
 line(rearStack,1.807,1.701,0,'@mixer @suguna @cooker @smart @suguna',.423);
 box(rearStack,wood,1.854,.038,.423,0,1.677,0);
 line(rearStack,1.807,2.131,0,'@fanB @fanA @fanA @fanB',.31);
 for(const x of [-.903,.903])box(rearStack,wood,.035,2.44,.415,x,1.22,0);
 const wallHook=at(1096,587,-pi/2);
 box(wallHook,timber,1.34,1.038,.036,0,1.56,.025);
 for(const y of [.17,.59,1.013]){
   box(wallHook,blueFrame,1.325,.031,.352,0,y,.19);
 }
 for(const x of [-.645,.645])box(wallHook,blueFrame,.026,1.04,.031,x,.531,.352);
 line(wallHook,1.254,.19,.208,'@mixer @tiffin/2 @kettle @potset',.372);
 line(wallHook,1.245,.608,.208,'tin/3 11-13 9-9:1.33 4-10:1.23 11-8',.372);
 box(wallHook,wood,1.31,.03,.16,0,2.06,.079);
 for(let i=0;i<3;i++)railStock(wallHook,0,2.031-.318*i,.133,1.25,11,1.09);
 line(wallHook,1.278,2.075,.096,'@flask @flask2 @flask3 @kettle @kettle2 @flask @flask2',.315);
 
 // Bake soft shelf occlusion in bay coordinates. A part near the rear panel or
 // underneath another shelf gets less of the ceiling reflection than its front edge.
 // Use independent materials so the inspection view still has full studio lighting.
 scene.updateMatrixWorld(true);
 const finishes=new Map(),pt=new T.Vector3(),local=new T.Matrix4();
 scene.traverse(bay=>{
   if(!bay.userData.bayWidth)return;
   const inv=bay.matrixWorld.clone().invert(),half=bay.userData.bayWidth*.5;
   bay.traverse(o=>{
     if(!o.isMesh||!o.userData.pick||!o.material.isMeshStandardMaterial||o.material.transparent)return;
     const original=o.material;
     if(!finishes.has(original)){
       const m=original.clone();
       m.onBeforeCompile=shader=>{
         shader.vertexShader='attribute float exposureAtShelf; varying float rackLight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rackLight=exposureAtShelf;');
         shader.fragmentShader='varying float rackLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight *= rackLight;\n#include <opaque_fragment>');
       };
       finishes.set(original,m);
     }
     o.material=finishes.get(original);
     // Cache geometry still belongs to the product, so detach before adding attributes.
     const geo=o.geometry=o.geometry.clone(),vertices=geo.attributes.position;
     const weights=new Uint8Array(vertices.count);
     local.multiplyMatrices(inv,o.matrixWorld);
     for(let i=0;i<vertices.count;i++){
       pt.fromBufferAttribute(vertices,i).applyMatrix4(local);
       const y=Math.max(0,pt.y-base),d=Math.min(1,Math.max(0,(.32-pt.z)/.59));
       const side=Math.max(0,1-(half-Math.abs(pt.x))/.16);
       const above=y>=spacing*3?1:spacing-(y%spacing);
       const underneath=y%spacing;
       const shade=1-.56*d*d-.16*side-.18*Math.max(0,1-above/.163)-.34*Math.max(0,1-underneath/.062);
       weights[i]=Math.round(255*Math.min(1,Math.max(.27,shade)))
     }
     geo.setAttribute('exposureAtShelf',new T.BufferAttribute(weights,1,true));
   })
 });

 // Batch the static fittings and the visible display models independently. The
 // original parts stay available for precise picking, including through the glass.
 scene.updateMatrixWorld(true);
 const groups=new Map(),pickCopies=new Map(),barriers=[];
 scene.traverse(o=>{
   if(!o.isMesh)return;
   const pick=o.userData.pick,mat=o.material;
   if(mat.transparent&&mat!==shadow&&mat!==tubeHalo)return;
   const loc=o.matrixWorld.elements,zone=pick?(loc[14]>-.1?'front':loc[14]>-3.65?'aisle':'back'):'fixtures';
   const key=zone+'-'+mat.uuid+'-'+Boolean(o.geometry.index);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(o);
 });
 for(const parts of groups.values()){
   const source=parts[0],pick=source.userData.pick,m=source.material;
   let batched=source;
   if(parts.length>1){
     const combined=T.mergeGeometries(parts.map(o=>o.geometry.clone().applyMatrix4(o.matrixWorld)));
     if(combined){
       batched=mesh(scene,combined,m);
       let first=0;
       for(const o of parts){
         if(pick){
           // Hiding a held product only changes its own ranges in the merged buffers.
           const attr=combined.attributes.position,n=o.geometry.attributes.position.count;
           const root=o.userData.pick;
           if(!pickCopies.has(root))pickCopies.set(root,[]);
           pickCopies.get(root).push({attr,first,n});first+=n;
           o.visible=false;
         }else o.removeFromParent();
       }
     }
   }
   if(!pick&&!m.transparent)barriers.push(batched);
   if(!m.transparent&&!m.isMeshBasicMaterial){batched.receiveShadow=true;batched.castShadow=batched!==floor}
 }
 function stockVisibility(obj,on){
   obj.visible=on;
   for(const block of pickCopies.get(obj)||[]){
     const {attr,first,n}=block,start=3*first,end=start+n*3;
     if(on){attr.array.set(block.saved,start);block.saved=null}
     else{block.saved=attr.array.slice(start,end);attr.array.fill(0,start,end)}
     attr.addUpdateRange(start,n*3);attr.needsUpdate=true;
   }
 }
 scene.updateMatrixWorld(true);
 scene.matrixWorldAutoUpdate=false;
 ready=true;interiorReflection();


 // Use fixed world bounds to cull entire stacks before testing the individual
 // metal, package and handle surfaces against the cursor.
 const byItem=new Map(),boxBounds=new T.Box3();
 for(const part of solids){
   const root=part.userData.pick;
   if(!byItem.has(root))byItem.set(root,{bounds:new T.Box3(),parts:[]});
   const record=byItem.get(root);
   if(!part.geometry.boundingBox)part.geometry.computeBoundingBox();
   boxBounds.copy(part.geometry.boundingBox).applyMatrix4(part.matrixWorld);
   record.bounds.union(boxBounds);record.parts.push(part);
 }
 const ray=new T.Raycaster(),nearby=[];
 function pose(n=step,look=side,level=row){
   const s=stops[n],aspect=Math.max(.32,W()/H());
   const view={x:X(s.u),z:Z(s.v),y:1.446,yaw:s.yaw,pitch:s.pitch,fov:s.fov};
   const fit=(w,h,d)=>2*Math.atan(Math.max(w/aspect,h)*.5/d)*180/pi;
   if(n===0){
     view.x=X(881);view.y=1.487;
     view.fov=fit(12.45,4.58,5.43);
     if(aspect<1.65){view.x=X(992);view.fov=fit(7.12,4.77,5.43)}
     if(aspect<.81){view.x=X(1026);view.fov=Math.min(94,fit(5.37,4.77,5.43))}
   }else if(s.id){
     const distance=({7:.89,3:.89,4:.88,9:.88,11:2.12,12:2,146:2,19:1.78})[s.id];
     view.y=level?[0,1.724,1.13,.495][level]:1.302;
     view.pitch=level?-.022:-.105;if(level===3){view.y=distance<1?.725:.834;view.pitch=distance<1?-.283:-.161}
     view.fov=Math.min(level?100:105,fit(level?1.69:2.26,level?1.04:2.52,distance));
     if(s.id===4||s.id===9){
       if(level)view.yaw=pi;
       else {view.y=1.36;view.pitch=-.139;view.fov=aspect<1?99:88}
     }
   }else if(n===4){
     view.y=1.52;view.pitch=-.234;view.fov=aspect<1?92:71;
     if(look){view.yaw=-.12;view.y=1.59;view.pitch=-.129;view.fov=aspect<1?64:48}
   }else if(aspect<1)view.fov+=16;
   return view;
 }


 let last;
 function render(v){
   last=v;
   if(!W()||!H())return;
   const moving=busy||freeFrame||turnFrame||start?.drag;
   const ratio=moving?Math.min(fullRatio,Math.sqrt((pocket?310000:690000)/(W()*H()))):fullRatio;
   if(Math.abs(renderer.getPixelRatio()-ratio)>.001)renderer.setPixelRatio(ratio);
   const size=renderer.getSize(new T.Vector2());
   if(size.x!==W()||size.y!==H())renderer.setSize(W(),H(),false);
   camera.aspect=W()/H();camera.fov=v.fov;camera.updateProjectionMatrix();
   camera.position.set(v.x,v.y,v.z);camera.rotation.set(v.pitch,v.yaw,v.roll||0,'YXZ');
   renderer.render(scene,camera);
 }
 function hit(e){
   const r=canvas.getBoundingClientRect();
   ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
   nearby.length=0;
   for(const {bounds,parts} of byItem.values())if(ray.ray.intersectsBox(bounds))nearby.push(...parts);
   const hit=ray.intersectObjects(nearby,false)[0];
   if(!hit)return null;
   ray.far=hit.distance;
   const blocked=ray.intersectObjects(barriers,false).length>0;
   ray.far=Infinity;
   return blocked?null:hit.object.userData.pick;
 }
 const hint=$('objectHint');let start=null;
 function prompt(){
   hint.hidden=true;
   if(step===0&&walked<.02&&!busy&&!looking){
     const obj=frames.find(o=>o.id==='4-0').object,pt=obj.getWorldPosition(new T.Vector3()).project(camera);
     const x=W()*(pt.x+1)*.5,y=H()*(1-pt.y)*.5;
     const left=Math.max(82,Math.min(W()-82,x));
     hint.style.left=left+'px';hint.style.setProperty('--stem',(x-left)+'px');hint.style.top=(y-42)+'px';
     hint.hidden=pt.x<-.99||pt.x>1||pt.y<-1||pt.y>1;
   }
 }

 let held;
 function putBack(){
   if(!held)return;
   stockVisibility(held,true);held=null;
   if(mode===3&&last)render(last);
 }
 function pop(obj){
   if(!obj||busy||panel.open)return;
   const pos=obj.getWorldPosition(new T.Vector3()).project(camera);
   pickupOrigin={x:(pos.x+1)*W()/2,y:(1-pos.y)*H()/2+canvas.getBoundingClientRect().top};
   held=obj;stockVisibility(obj,false);render(last);$('hoverName').hidden=true;
   showProduct(item(obj.userData.id));
 }
 let hoverClock=-Infinity;
 const fingers=new Map();
 let wheelY=null,paint=0;
 function endDrag(){
   fingers.clear();start=null;wheelY=null;
   if(paint){cancelAnimationFrame(paint);paint=0}
   canvas.style.cursor='grab';
 }
 function pan(e){
   if(!start||e.pointerId!==start.id)return;
   const x=e.clientX-start.x,y=e.clientY-start.y;
   const touch=e.pointerType==='touch';
   if(!start.drag&&Math.hypot(x,y)<(touch?10:6))return;
   if(!start.drag){
     // Lock to the first deliberate gesture. A held drag still allows vertical free look.
     const lookingAround=stick||e.timeStamp-start.time>300&&walked>=track[1]-.01;
     start.drag=true;start.walk=touch&&!lookingAround&&Math.abs(y)>Math.abs(x)*1.15;
     hint.hidden=true;$('hoverName').hidden=true;canvas.style.cursor='grabbing';
   }
   if(start.walk){
     advance((start.prevY-e.clientY)*6.9/Math.max(H(),480),true);
     start.prevY=e.clientY;return
   }
   if(busy)stopWalking();
   const rate=clamp(4.22/W(),.0028,.0087);
   const yaw=wrap(start.a+x*rate),pitch=clamp(start.b+y*clamp(2.2/H(),.0021,.005),-1.285,1.265);
   cancelTurn();cam.yaw=yaw;cam.pitch=pitch;
   registerLook();
   if(!paint)paint=requestAnimationFrame(()=>{paint=0;if(!busy&&!panel.open&&mode===3)showPose(cam)});
 }
 canvas.onpointerdown=e=>{
   if(panel.open||e.button!==0)return;
   if(busy)stopWalking();cancelTurn();
   canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e.clientY);
   if(fingers.size>1){
     start=null;wheelY=[...fingers.values()].reduce((a,b)=>a+b)/fingers.size;return
   }
   start={x:e.clientX,y:e.clientY,prevY:e.clientY,a:cam.yaw,b:cam.pitch,id:e.pointerId,time:e.timeStamp,drag:false};
 };
 canvas.onpointermove=e=>{
   if(fingers.has(e.pointerId))fingers.set(e.pointerId,e.clientY);
   if(fingers.size>1){
     const y=[...fingers.values()].reduce((a,b)=>a+b)/fingers.size;
     if(wheelY!==null)advance((wheelY-y)*7.4/Math.max(H(),480),true);
     wheelY=y;return
   }
   if(start){pan(e);return}
   if(e.pointerType!=='mouse'||busy||freeFrame||turnFrame||panel.open)return;
   if(e.timeStamp-hoverClock<42)return;hoverClock=e.timeStamp;
   const obj=hit(e);canvas.style.cursor=obj?'pointer':'grab';
   $('hoverName').hidden=!obj;
   if(obj){
     $('hoverName').textContent=item(obj.userData.id).name+'  ↗';
     $('hoverName').style.left=Math.max(95,Math.min(W()-95,e.clientX))+'px';
     $('hoverName').style.top=Math.max(42,e.clientY-canvas.getBoundingClientRect().top-28)+'px'
   }
 };
 canvas.onpointerup=e=>{
   fingers.delete(e.pointerId);
   if(!start||start.id!==e.pointerId)return;
   if(!start.drag||start.walk)pan(e);
   const dragged=start.drag;start=null;canvas.style.cursor='grab';
   if(!dragged){
     const obj=hit(e);if(obj){stopWalking();pop(obj);return}
   }else if(!busy&&!freeFrame){
     if(paint){cancelAnimationFrame(paint);paint=0}
     showPose(cam);controls()
   }
   prompt()
 };
 canvas.onpointercancel=e=>{endDrag();if(!busy)showPose(cam)};
 canvas.onlostpointercapture=e=>{if(start?.id===e.pointerId)endDrag()};
 canvas.onpointerleave=()=>{$('hoverName').hidden=true};
 hint.onclick=()=>pop(frames.find(o=>o.id==='4-0').object);
 function clear(){
   endDrag();hint.hidden=true;$('hoverName').hidden=true;
 }

 return {pose,render,prompt,clear,putBack};
})();

