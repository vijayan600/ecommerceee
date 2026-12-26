'use strict';
const $=id=>document.getElementById(id);
const paths={
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
 cube:'M12 2 21 7V17L12 22 3 17V7ZM3 7l9 5 9-5M12 12V22',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
 heart:'M12 21S2 15 2 8.5C2 3.2 8.5 1 12 6c3.5-5 10-2.8 10 2.5C22 15 12 21 12 21Z',
 bag:'M4 7h16l1 14H3ZM8 9V6a4 4 0 0 1 8 0v3',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',x:'M5 5l14 14M5 19 19 5',
 left:'M20 12H4m7-7-7 7 7 7',right:'M4 12H20m-7-7 7 7-7 7',
 up:'M5 12l7-7 7 7M5 19l7-7 7 7',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16',
 pin:'M19.5 10c0 5.1-7.5 12-7.5 12S4.5 15.1 4.5 10a7.5 7.5 0 1 1 15 0Zm-5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
 check:'M4 12l5 5L20 6',trash:'M3 6h18m-16 0 1 15h12l1-15M9 6V3h6v3m-8 4v7m4-7v7'
};
const icon=k=>'<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg></i>';
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
$('intro').innerHTML='<div class="brand">'+$('home').innerHTML+'</div>';
setTimeout(()=>$('intro').remove(),1550);
$('map').ariaLabel='Store map';
const photoSources={
 '19-0':{name:'Preethi',url:'https://www.shop.preethi.in/collections/2-jars-mixer-grinder/products/preethi-xpro-duo-mg-198'},
 '146-2':{name:'Brand Store',url:'https://brandstoreap.com/product/crompton-rd-750w-automatic-dry-iron'}
};
const products=shelves.flatMap(s=>s.items.map(([name,cat,price,box,desc],i)=>{
 const id=s.id+'-'+i,[l,t,r,b]=box;
 return {id,name,cat,price,desc,s,credit:photoSources[id],x:(l+r)/2,y:(t+b)/2,src:'assets/p'+id+'.webp'};
}));
const item=id=>products.find(p=>p.id===id);
const money=v=>'₹'+v.toLocaleString('en-IN');
const panel=$('panel'),tour=$('tour');
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
let mode=3,side=0,step=0,row=0,category='All',busy=false,toastTimer;
let cart={},likes=[];
try{
 const saved=JSON.parse(localStorage.getItem('suguna-v1')||'{}');
 likes=(saved.likes||[]).filter(item);
}catch{}
function update(){
 $('count').textContent=Object.values(cart).reduce((a,n)=>a+n,0);
 $('saved').classList.toggle('marked',likes.length>0);
 try{localStorage.setItem('suguna-v1',JSON.stringify({likes}))}catch{}
 document.querySelectorAll('[data-like]').forEach(b=>{
   const active=likes.includes(b.dataset.like);
   b.classList.toggle('on',active);b.setAttribute('aria-pressed',active);
 });
}
function toast(message){
 clearTimeout(toastTimer);$('toast').textContent=message;$('toast').className='show';
 toastTimer=setTimeout(()=>$('toast').className='',2000);
}
const W=()=>tour.clientWidth,H=()=>tour.clientHeight;
const phone=()=>W()<=760&&H()>550;
// Plan coordinates refer to the lines on the supplied 1920 x 1080 sketch.
// Right and down on the plan correspond to +X and +Z. Heights are estimated.
const plan={
 scale:.024, left:629, store:754, turn:838, divider:1013, right:1097,
 rear:404, gap:504, counterBack:537, counter:554, front:621, door:704,
 x:u=>(u-1055)*.024,z:v=>(v-704)*.024
};
// Route stations are ordered by walking distance, including the two bends at the fixed counter.
const stops=[
 ['Store entrance',936,932,0,.01,50],
 ['Entrance passage',1055,724,0,-.095,68],
 ['Front display',1066,665,1.57,-.18,92,7],
 ['Kitchen essentials',1044,665,-1.57,-.14,92,3],
 ['Handover counter',1055,602,0,-.27,76],
 ['Left passage',1032,581,1.79,-.098,77],
 ['Grinders & cookware',967,566,2.91,-.124,86,4],
 ['Street window',913,573,Math.PI,-.07,73],
 ['Pots & tools',865,566,2.89,-.125,86,9],
 ['Owner’s desk',838,580,1.48,-.14,76],
 ['Around the counter',812,571,.20,-.12,77],
 ['Small products',812,519,-.36,-.14,76],
 ['Bottles & canisters',801,516,0,-.1,64,11],
 ['Steel & serveware',884,512,0,-.1,64,12],
 ['Home appliances',966,512,0,-.1,64,146],
 ['Large appliances',1001,519,-1.28,-.14,70,19]
].map(([name,u,v,yaw,pitch,fov,id])=>({name,u,v,yaw,pitch,fov,id}));
const stationFor=id=>stops.findIndex(s=>s.id===id);
const current=()=>shelves.find(s=>s.id===stops[step].id);
let cam,tipShown=false;
function controls(){
 const here=stops[step],choice=step===4&&!side&&!looking;
 const facing=wrap(cam.yaw-sample(walked).yaw);
 const onCounter=step>=5&&step<=9&&facing<-.63&&facing>-2.47;
 const rack=Math.abs(wrap(cam.yaw-here.yaw))<.95?current():null;
 const inside=walked>=track[1]-.01;
 $('lookPad').hidden=!inside;$('walkPad').hidden=!inside;
 if(inside&&!tipShown){
   tipShown=true;$('walkTip').hidden=false;setTimeout(()=>$('walkTip').hidden=true,6000)
 }
 if(looking||step===4)$('walkTip').hidden=true;
 tour.classList.toggle('inside',step!==0);
 $('directions').hidden=!choice;
 $('entryViews').hidden=step!==1||looking;
 $('shelfBar').hidden=!rack;
 const aisle=step>=5&&step<=9;
 const relative=facing;
 $('scene').textContent=side?'Large appliances':onCounter?'Counter display':aisle&&Math.abs(relative)<.63?'Left passage':aisle&&Math.abs(relative)>2.47?'Entrance passage':here.name;
 const prev='<button class="round" data-go="-1" aria-label="Go back">'+icon('left')+'</button>';
 const forward=label=>'<button class="forward" data-go="1"><span class="go">'+icon('up')+'</span>'+label+'</button>';
 if(rack){
   $('rows').innerHTML=[0,1,2,3].map(i=>'<button class="'+(row===i?'active':'')+'" data-row="'+i+'">'+['All','Top','Middle','Bottom'][i]+'</button>').join('');
 }
 let nextLabel=step===0?'Enter store':step===stops.length-1?'Return to entrance':step===4?'Turn left':step===9?'Walk around':step===1?'Go to counter':'Continue';
 const list=onCounter?'<button class="glass" id="counterGoods">Products</button>':rack?'<button class="glass" id="browse">Products</button>':'';
 $('move').innerHTML=step===0&&walked<.01?forward(phone()?'Swipe up to enter':'Scroll to enter'):prev+list+
 (choice?'':'<button data-go="1" class="'+(rack||onCounter?'round':'glass')+'" aria-label="'+nextLabel+'">'+(rack||onCounter?'':nextLabel)+icon(step===stops.length-1?'check':step===4?'left':'right')+'</button>');
 showroom.prompt();
}
// Distances along the aisle. Rack views are separate, explicit destinations.
const track=[0,6.8,8.21,8.21,9.72,11.05,12.8,14.28,15.68,16.85,18.03,19.5,20.46,22.51,24.5,26.32];
const pathIds=[0,1,4,5,6,7,8,9,10,11,12,13,14,15];
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),smooth=t=>t*t*(3-2*t);
const keys=['x','y','z','yaw','pitch','fov'],halfTurn=Math.PI/2;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
let walked=0,goal=0,speed=0,goingTo=null,route,clock=0,frame=0,phase=0,lastWheel=-Infinity;
let focus=null,transition=0,cruise=0,offset={},join=null,turnFrame=0;
let looking=false,panYaw=0,panPitch=0;
const freeKeys=new Set();
let stick=null,freeFrame=0,freeClock=0;
function makePath(){
 const marks=pathIds.map(n=>{
   const v=showroom.pose(n,0,0);
   if(n>0){
     v.y=1.49;v.pitch=-.127;v.fov=W()/H()<.86?86:74;
     if(n<=4){v.x=plan.x(1055);v.yaw=0}
     if(n===4)v.pitch=-.206;
     if(n>=5&&n<=9){v.z=plan.z(578);v.yaw=halfTurn}
     if(n===10){v.x=plan.x(813);v.z=plan.z(562);v.yaw=0}
     if(n===11){v.x=plan.x(813);v.z=plan.z(529);v.yaw=-.23}
     if(n>=12){
       v.x=plan.x(n===12?833:n===15?1041:stops[n].u);
       v.z=plan.z(518);v.yaw=-halfTurn;
     }
   }
   return {...v,s:track[n]};
 });
 marks.splice(1,0,{...marks[1],x:plan.x(1045),z:plan.z(799),s:4.94,yaw:-.082,pitch:-.055});
 for(let i=0;i<marks.length;i++){
   const p=marks[i],a=marks[i-1],b=marks[i+1];p.m={};
   for(const k of keys){
     const l=a?(p[k]-a[k])/(p.s-a.s):0,r=b?(b[k]-p[k])/(b.s-p.s):0;
     p.m[k]=l*r>0?2*l*r/(l+r):!a?r:!b?l:0;
   }
 }
 return marks;
}
function sample(s){
 let i=1;
 while(i<route.length-1&&route[i].s<s)i++;
 const a=route[i-1],b=route[i],len=b.s-a.s,t=clamp((s-a.s)/len,0,1),v={};
 for(const k of keys)v[k]=a[k]+(b[k]-a[k])*smooth(t)+len*t*(1-t)*((1-t)*a.m[k]-t*b.m[k]);
 return v;
}
function nearest(s){
 return pathIds.reduce((best,n)=>Math.abs(track[n]-s)<Math.abs(track[best]-s)?n:best,0);
}
// Public floor only. Bounds include space for the camera and the overhanging tools.
// Coordinates use the same drawing as the counters, doors and racks.
const floorAreas=[
 [1036,1073,565,739],[799,1069,564,590],[799,827,512,589],
 [783,985,440,526],[788,1060,514,526],[1024,1061,448,526]
];
function onFloor(u,v){return floorAreas.some(([a,b,c,d])=>u>=a&&u<=b&&v>=c&&v<=d)}
const uOf=x=>x/plan.scale+1055,vOf=z=>z/plan.scale+704;
function clearLine(a,b){
 const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.042);
 for(let i=0;i<=n;i++){
   const f=i/(n||1);
   if(!onFloor(uOf(a.x+(b.x-a.x)*f),vOf(a.z+(b.z-a.z)*f)))return false
 }
 return true;
}
// Rejoin only at an aisle point reachable without going through fixtures.
let anchors=[];
function nearestWalk(pos){
 let best=walked,min=Infinity;
 for(const p of anchors){
   const dist=(p.x-pos.x)**2+(p.z-pos.z)**2;
   if(dist<min){min=dist;best=p.s}
 }
 if(clearLine(pos,sample(best)))return best;
 min=Infinity;
 for(const p of anchors){
   const dist=(p.x-pos.x)**2+(p.z-pos.z)**2;
   if(dist<min&&clearLine(pos,p)){min=dist;best=p.s}
 }
 return best;
}
function rebuildRoute(){
 route=makePath();anchors=[];
 for(let s=track[1];s<track.at(-1);s+=.075)anchors.push({...sample(s),s});
 anchors.push({...sample(track.at(-1)),s:track.at(-1)});
}
function showPose(v){
 cam=v;showroom.render(cam);
 const dial=$('headingNeedle');
 if(dial)dial.style.transform='rotate('+wrap(sample(walked).yaw-cam.yaw)+'rad)';
}
function refresh(reset=false){
 if(mode!==3)return;
 rebuildRoute();
 if(!cam||reset){
   looking=false;panYaw=panPitch=0;
   showPose(stops[step].id||side?showroom.pose(step,side,row):sample(walked))
 }else{
   if(walked===0&&!looking)cam=sample(0);
   showPose(cam);
 }
 controls();
}
function cancelTurn(){if(turnFrame)cancelAnimationFrame(turnFrame);turnFrame=0}
function registerLook(){
 const base=sample(walked);
 panYaw=wrap(cam.yaw-base.yaw);panPitch=cam.pitch-base.pitch;
 looking=Math.abs(panYaw)+Math.abs(panPitch)>.0001;
}
function lookBy(yaw,pitch){
 cancelTurn();
 cam.yaw=wrap(cam.yaw+yaw);cam.pitch=clamp(cam.pitch+pitch,-1.285,1.265);
 registerLook();showPose(cam);
}
function turnTo(yaw,pitch,reset=false){
 stopWalking();showroom.clear();
 const a={...cam},delta=wrap(yaw-a.yaw),base=sample(walked);
 let start=0;
 const duration=reduce.matches?0:Math.min(580,178+138*Math.abs(delta));
 function tick(t){
   if(!start)start=t;
   const f=duration?smooth(clamp((t-start)/duration,0,1)):1;
   showPose({...a,yaw:wrap(a.yaw+delta*f),pitch:a.pitch+(pitch-a.pitch)*f,
     y:a.y+(reset?base.y-a.y:0)*f,fov:a.fov+(reset?base.fov-a.fov:0)*f,roll:0});
   registerLook();
   if(f<1)turnFrame=requestAnimationFrame(tick);
   else {turnFrame=0;if(reset){row=side=0;looking=false;panYaw=panPitch=0}showPose(cam);controls()}
 }
 if(duration)turnFrame=requestAnimationFrame(tick);else tick(1)
}
function faceForward(){
 const base=sample(walked);turnTo(base.yaw,base.pitch,true)
}
function turnSide(sign){
 // Face the chosen side of the aisle without changing the standing position.
 const base=sample(walked);
 turnTo(base.yaw+sign*halfTurn,sign<0&&step>=5&&step<=9?-.353:-.148)
}
function motionUI(){
 $('directions').hidden=true;$('entryViews').hidden=true;$('shelfBar').hidden=true;
 $('move').style.visibility='hidden';$('hoverName').hidden=true;$('objectHint').hidden=true;
}
function updatePlace(){
 const n=nearest(walked);
 if(step!==n){
   step=n;$('scene').textContent=stops[n].name;
   tour.classList.toggle('inside',step!==0);
 }
}
function finish(){
 step=goingTo??nearest(walked);
 goingTo=null;speed=0;busy=false;clock=frame=transition=0;join=null;
 const v=focus||sample(walked);
 if(!focus&&looking){v.yaw+=panYaw;v.pitch=clamp(v.pitch+panPitch,-1.285,1.265)}
 focus=null;
 $('move').style.visibility='';showPose(v);controls();
}
function startWalking(){
 cancelTurn();
 if(!busy){
   const base=sample(walked);
   const dist=Math.hypot(base.x-cam.x,base.z-cam.z);
   // Walk back from an off-axis position first, then start along the aisle.
   join=dist>.038?{x:cam.x,z:cam.z,elapsed:0,duration:clamp(dist/1.68,.18,1.5)}:null;
   for(const k of keys)offset[k]=cam[k]-base[k];
   offset.yaw=wrap(offset.yaw-panYaw);offset.pitch-=panPitch;
   if(join)offset.x=offset.z=0;
   transition=1;busy=true;motionUI();
 }
 if(reduce.matches){walked=goal;finish();return}
 if(!frame)frame=requestAnimationFrame(walkFrame);
}
function walkFrame(t){
 const dt=clock?clamp((t-clock)/1000,.001,.09):1/60;clock=t;
 const distance=goal-walked,old=walked,dir=Math.sign(distance);
 const a=sample(walked),b=sample(walked+.31*dir),c=sample(walked+.63*dir);
 const curve=Math.max(Math.abs(b.yaw-a.yaw)/.31,.81*Math.abs(c.yaw-b.yaw)/.32);
 const angularLimit=(goingTo!==null&&cruise>3.6?3.4:1.97)/Math.max(.01,curve);
 const wanted=dir*Math.min(cruise,angularLimit,Math.sqrt(8.3*cruise*Math.abs(distance)),Math.abs(distance)*9);
 if(!join){
   speed+=(wanted-speed)*(1-Math.exp(-dt*15));
   if(Math.abs(distance)<.003||Math.abs(speed*dt)>Math.abs(distance)&&distance*speed>0){walked=goal;speed=0}
   else walked=clamp(walked+speed*dt,0,track.at(-1));
 }
 transition=Math.max(0,transition-dt*2.37);
 const v=sample(walked),weight=smooth(transition);
 if(join){
   join.elapsed+=dt;
   const f=smooth(clamp(join.elapsed/join.duration,0,1));
   v.x=join.x+(v.x-join.x)*f;v.z=join.z+(v.z-join.z)*f;
   if(f===1)join=null;
 }
 v.yaw+=panYaw;v.pitch+=panPitch;
 for(const k of keys)v[k]+=offset[k]*weight;
 if(focus&&!join){
   const q=smooth(clamp(1-Math.abs(goal-walked)/.89,0,1))*(1-weight);
   for(const k of keys)v[k]+=(k==='yaw'?wrap(focus[k]-v[k]):focus[k]-v[k])*q;
 }
 v.pitch=clamp(v.pitch,-1.285,1.265);
 if(!join&&walked===goal&&(!transition||(!focus&&keys.every(k=>Math.abs(offset[k])<.0001))))return finish();
 phase+=Math.min(Math.abs(walked-old),dt*2.05)*4.45;
 const gait=Math.min(1,Math.abs(speed)/1.55);
 v.y+=.008*gait*Math.sin(2*phase);
 const sway=.006*gait*Math.sin(phase);
 v.x+=Math.cos(a.yaw)*sway;v.z-=Math.sin(a.yaw)*sway;
 v.roll=.0012*gait*Math.sin(phase);
 showPose(v);updatePlace();frame=requestAnimationFrame(walkFrame);
}
function travel(next,direction=0,zoomRow=0,inspectRack=true){
 if(!stops[next]||mode!==3)return;
 stopWalking();showroom.clear();
 goingTo=next;goal=track[next];side=direction;row=zoomRow;
 focus=(row||side||inspectRack&&stops[next].id)?showroom.pose(next,side,row):null;
 if(inspectRack||next===0||direction||next===5&&step===4){panYaw=panPitch=0;looking=false}
 cruise=clamp(Math.abs(goal-walked)/2.9,1.65,7.2);
 if(next===1&&step===0)cruise=3.25;
 startWalking();
}
function go(n){
 if(mode!==3||panel.open)return;
 if(step===0&&walked>0&&n<0)return travel(0);
 if(side&&n<0)return travel(4);
 if(step===2||step===3)return travel(n>0?4:1);
 if(step===stops.length-1&&n>0)return travel(0);
 const next=pathIds[pathIds.indexOf(step)+n];
 if(next!==undefined)travel(next,0,0,false)
}
function choose(s){
 if(step===1)return travel(s<0?2:3);
 if(step===4&&!busy)travel(s<0?5:4,s>0?1:0)
}
function advance(delta,touch=false){
 if(mode!==3||panel.open||!delta||freeFrame)return;
 const now=performance.now(),fresh=now-lastWheel>190;lastWheel=now;
 if(goingTo!==null)stopWalking();
 if(delta*(goal-walked)<0)speed=0;
 const stop=track[4];
 if(delta>0&&goal===stop&&(!fresh||busy)&&!touch)return;
 let next=clamp(goal+delta,Math.max(0,walked-2.6),Math.min(track.at(-1),walked+2.6));
 if(delta>0&&goal<stop&&next>=stop-.07)next=stop;
 if(next===goal)return;
 goal=next;goingTo=null;focus=null;row=side=0;
 cruise=clamp(1.9+Math.abs(goal-walked)*.58,1.9,3.45);
 startWalking();
}
function stopWalking(){
 cancelTurn();releaseFree();
 if(!busy)return;
 cancelAnimationFrame(frame);frame=clock=0;goal=walked;busy=false;
 goingTo=focus=join=null;speed=transition=0;row=side=0;step=nearest(walked);
 $('move').style.visibility='';showPose({...cam,roll:0});controls();
}
function releaseFree(){
 freeKeys.clear();stick=null;
 if(freeFrame)cancelAnimationFrame(freeFrame);
 freeFrame=0;freeClock=0;
 const knob=$('stickKnob');if(knob)knob.style.transform='';
}
function freeTick(t){
 if(panel.open||mode!==3){releaseFree();return}
 const dt=freeClock?clamp((t-freeClock)/1000,.001,.075):.017;freeClock=t;
 const held=k=>Number(freeKeys.has(k));
 const turn=held('arrowleft')-held('arrowright'),tilt=held('i')-held('k');
 const fwd=held('w')+held('arrowup')-held('s')-held('arrowdown')+(stick?.fwd||0);
 const across=held('d')-held('a')+(stick?.across||0);
 let v={...cam};
 if(turn||tilt){
   v.yaw=wrap(v.yaw+turn*dt*1.97);v.pitch=clamp(v.pitch+tilt*dt*1.33,-1.285,1.265);
 }
 const length=Math.hypot(fwd,across);
 if(length>.025&&walked<track[1]-.01){
   // Align with the doorway before handing movement over to the walkable floor.
   const prior=walked;
   walked=goal=clamp(walked+dt*fwd*2.4,0,track[1]);
   const previous=sample(prior),next=sample(walked);
   next.yaw+=wrap(v.yaw-previous.yaw);
   next.pitch=clamp(next.pitch+v.pitch-previous.pitch,-1.285,1.265);
   v=next;updatePlace();
 }else if(length>.025){
   const m=dt*1.49/(plan.scale*Math.max(1,length));
   const dx=(-Math.sin(v.yaw)*fwd+Math.cos(v.yaw)*across)*m;
   const dz=(-Math.cos(v.yaw)*fwd-Math.sin(v.yaw)*across)*m;
   let u=uOf(v.x),z=vOf(v.z);
   // Slide along cases instead of walking through them, even on a slow frame.
   const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/1.5));
   for(let i=0;i<steps;i++){
     if(onFloor(u+dx/steps,z))u+=dx/steps;
     if(onFloor(u,z+dz/steps))z+=dz/steps;
   }
   v.x=plan.x(u);v.z=plan.z(z);v.y+=(1.49-v.y)*(1-Math.exp(-dt*7));
   v.fov+=((W()/H()<.86?86:74)-v.fov)*(1-Math.exp(-dt*6));
   row=side=0;
   walked=goal=nearestWalk(v);updatePlace();
 }
 if(length>.025||turn||tilt){showPose(v);registerLook()}
 freeFrame=requestAnimationFrame(freeTick)
}
function startFree(){
 if(freeFrame)return;
 cancelTurn();$('hoverName').hidden=true;$('objectHint').hidden=true;
 freeFrame=requestAnimationFrame(freeTick);
}
function endFree(){
 if(freeKeys.size||stick)return;
 releaseFree();showPose(cam);controls()
}

function changeMode(n){
 stopWalking();
 if(panel.open)panel.close();
 mode=n;tour.hidden=n!==3;$('shop').hidden=n!==2;
 $('three').setAttribute('aria-pressed',n===3);$('two').setAttribute('aria-pressed',n===2);
 if(n===2){drawGrid();window.scrollTo(0,0)}else refresh();
}
$('three').onclick=()=>changeMode(3);$('two').onclick=()=>changeMode(2);
$('home').onclick=()=>{changeMode(3);if(!busy)travel(0)};
$('back').onclick=()=>travel(4);
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{toast('Full screen is unavailable here')}
};
window.addEventListener('resize',()=>{
 if(!cam)return;
 if(busy)rebuildRoute();else refresh()
});
tour.addEventListener('wheel',e=>{
 if(e.ctrlKey||panel.open||mode!==3)return;
 e.preventDefault();
 if(Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.5){
   if(busy)stopWalking();lookBy(-e.deltaX*.0038,0);return
 }
 const pixels=e.deltaY*(e.deltaMode===1?30:e.deltaMode===2?H():1);
 advance(clamp(pixels*.0056,-2.1,2.1));
},{passive:false});
$('lookLeft').onclick=()=>turnSide(1);
$('lookRight').onclick=()=>turnSide(-1);
$('faceAhead').onclick=faceForward;
const pad=$('walkPad');
function movePad(e){
 const rect=pad.getBoundingClientRect();
 const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
 const distance=Math.hypot(x,y),deadZone=rect.width*.065;
 const strength=clamp((distance-deadZone)/(rect.width*.31-deadZone),0,1);
 const gain=strength/Math.max(1,distance),radius=(rect.width-34)/2-2;
 stick.across=x*gain;stick.fwd=-y*gain;
 $('stickKnob').style.transform='translate('+(stick.across*radius)+'px,'+(-stick.fwd*radius)+'px)';
}
pad.onpointerdown=e=>{
 if(stick||panel.open||e.button!==0)return;
 if(busy)stopWalking();
 e.preventDefault();pad.setPointerCapture(e.pointerId);
 stick={id:e.pointerId};movePad(e);startFree()
};
pad.onpointermove=e=>{if(stick?.id===e.pointerId)movePad(e)};
pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{
 if(stick?.id!==e.pointerId)return;
 stick=null;$('stickKnob').style.transform='';endFree()
};
window.addEventListener('keydown',e=>{
 if(panel.open||mode!==3||e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.key.toLowerCase();
 if(k==='escape'||k===' '){
   if(k===' '&&!busy&&!freeFrame&&e.target.tagName==='BUTTON')return;
   e.preventDefault();if(busy||freeFrame||turnFrame)stopWalking();else if(k==='escape')faceForward();return
 }
 if(k==='home'){e.preventDefault();travel(0);return}
 if(k==='r'){faceForward();return}
 if(k==='pagedown'||k==='pageup'){e.preventDefault();if(!e.repeat)go(k==='pagedown'?1:-1);return}
 if(!['w','a','s','d','i','k','arrowleft','arrowright','arrowup','arrowdown'].includes(k))return;
 e.preventDefault();
 if(busy)stopWalking();
 if(!freeKeys.has(k)){
   freeKeys.add(k);startFree();
   if(!e.repeat){cancelAnimationFrame(freeFrame);freeTick(performance.now())}
 }
});
window.addEventListener('keyup',e=>{
 if(freeKeys.delete(e.key.toLowerCase()))endFree()
});
window.addEventListener('blur',()=>{if(freeFrame||busy||turnFrame)stopWalking()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopWalking()});
