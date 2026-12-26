'use strict';
let pickupOrigin=null;
const inspect=(()=>{
 const T=THREE,clamp=T.MathUtils.clamp,scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.05,75);
 let renderer,canvas,model,pivot,host,zoom=1,panX=0,panY=0,move=false,raf,anim,opened=false,photo=false,spin,firstPose;
 const touches=new Map();
 function boot(){
   renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
   renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));canvas=renderer.domElement;
   canvas.tabIndex=0;canvas.ariaLabel='Rotate product with drag or arrow keys. Pinch or scroll to zoom.';
   scene.environment=Studio.env(renderer,true);scene.environmentIntensity=.92;
   scene.add(new T.HemisphereLight(0xfffaff,0xe5daca,.89));
   Studio.place(scene,new T.DirectionalLight(0xfff4ef,1.52),3,5,4);
   Studio.place(scene,new T.DirectionalLight(0xfffaf7,1.12),-4,3,-2);
   camera.position.z=5;
   canvas.oncontextmenu=e=>e.preventDefault();
   canvas.onwheel=e=>{e.preventDefault();scaleBy(Math.exp(-e.deltaY*.0016))};
   canvas.onpointerdown=e=>{
     e.preventDefault();canvas.setPointerCapture(e.pointerId);cancelAnimationFrame(raf);
     touches.set(e.pointerId,{x:e.clientX,y:e.clientY});spin=null;canvas.style.cursor='grabbing'
   };
   canvas.onpointermove=e=>{
     const p=touches.get(e.pointerId);if(!p)return;
     const x=e.clientX,y=e.clientY,dx=x-p.x,dy=y-p.y;
     if(touches.size===2){
       let q=[...touches.values()].find(a=>a!==p);
       const f=Math.hypot(q.x-x,q.y-y)/Math.max(2,Math.hypot(q.x-p.x,q.y-p.y));
       shift(dx*.5,dy*.5);scaleBy(f);
     }else if(move||e.shiftKey||e.buttons===2)shift(dx,dy);
     else{turn(dx,dy);spin={x:dx,y:dy,t:performance.now()}}
     p.x=x;p.y=y;
   };
   canvas.onpointerup=canvas.onpointercancel=e=>{
     touches.delete(e.pointerId);canvas.style.cursor=move?'move':'grab';
     if(!touches.size&&spin&&!reduce.matches&&performance.now()-spin.t<65){
       let x=clamp(spin.x,-14,14),y=clamp(spin.y,-14,14);
       function tick(){x*=.86;y*=.86;if(Math.hypot(x,y)<.3||!model)return;turn(x,y);raf=requestAnimationFrame(tick)}
       tick();
     }
     spin=null;
   };
   canvas.ondblclick=reset;
   canvas.onkeydown=e=>{
     const m={ArrowRight:[26,0],ArrowLeft:[-26,0],ArrowUp:[0,-26],ArrowDown:[0,26]};
     if(m[e.key]){e.preventDefault();(move?shift:turn)(...m[e.key])}
     if(e.key==='+'||e.key==='=')scaleBy(1.14);
     if(e.key==='-')scaleBy(1/1.14);
     if(e.key==='Home')reset()
   };
   window.addEventListener('resize',()=>{if(model)draw()});
 }
 function turn(x,y){
   if(!model)return;
   const amount=Math.hypot(x,y);if(amount===0)return;
   pivot.rotateOnWorldAxis(new T.Vector3(y,x,0).normalize(),amount*.011);
   draw()
 }
 function shift(x,y){panX=clamp(panX+x,-host.clientWidth*.41,host.clientWidth*.41);panY=clamp(panY+y,-host.clientHeight*.41,host.clientHeight*.41);draw()}
 function scaleBy(f){zoom=clamp(zoom*f,.48,3.65);draw()}
 function draw(){
   if(!host?.isConnected||!model||photo)return;
   const w=host.clientWidth,h=host.clientHeight;
   if(!w||!h)return;
   const dims=renderer.getSize(new T.Vector2());
   if(dims.x!==w||dims.y!==h)renderer.setSize(w,h,false);
   camera.aspect=w/h;camera.updateProjectionMatrix();
   const factor=2*camera.position.z*Math.tan(camera.fov*Math.PI/360)/h;
   const s=model.userData.size;
   const fit=Math.min(w*.78/s.x,Math.max(90,h-124)*.735/s.y,Math.min(w,h)*.89/Math.hypot(s.x,s.y*.5,s.z*.65));
   const lift=model.getObjectByName('lid').position.y;
   const fraction=lift/model.userData.raise;
   const offset=new T.Vector3(0,lift,-s.z*.95*Math.pow(fraction,1.6)).applyQuaternion(pivot.quaternion);
   const spread=Math.max(Math.abs(offset.y)/s.y,Math.abs(offset.x)/s.x);
   pivot.scale.setScalar(fit*factor*zoom/(1+spread*.79));
   pivot.position.set(panX*factor-offset.x*pivot.scale.y*.34,(10-panY)*factor-offset.y*pivot.scale.y*.36,0);
   $('zoomValue').textContent=Math.round(zoom*100)+'%';
   renderer.render(scene,camera);
 }
 function stop(){cancelAnimationFrame(raf);cancelAnimationFrame(anim);touches.clear();spin=null}
 function reset(){
   stop();zoom=1;panX=panY=0;opened=false;move=false;
   model.getObjectByName('lid').position.set(0,0,0);pivot.rotation.set(...firstPose);
   toggleButtons();draw();
 }
 function toggleButtons(){
    canvas.style.cursor=move?'move':'grab';$('turnTool').ariaPressed=String(!move);$('panTool').ariaPressed=String(move);
    $('viewerHint').textContent=move?'Drag to move · Pinch or scroll to zoom':'Drag to rotate · Pinch or scroll to zoom';
    if($('lidTool')){$('lidTool').textContent=opened?'Close lid':'Open lid';$('lidTool').ariaPressed=String(opened)}
 }
 function lid(){
   opened=!opened;toggleButtons();cancelAnimationFrame(anim);
   const o=model.getObjectByName('lid'),a=o.position.y,b=opened?model.userData.raise:0,start=performance.now();
   function run(t){
     const f=reduce.matches?1:clamp((t-start)/440,0,1);
     o.position.y=a+(b-a)*(.5-.5*Math.cos(f*Math.PI));
     const progress=o.position.y/model.userData.raise;
     o.position.z=-model.userData.size.z*.95*Math.pow(progress,1.6);
     draw();
     if(f<1)anim=requestAnimationFrame(run)
   }
   anim=requestAnimationFrame(run);
 }
 function release(){
   stop();
   if(!model){host=null;photo=false;return}
   scene.remove(pivot);model.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material?.transparent&&!o.material.map)o.material.dispose()});
   canvas.remove();model=null;host=null;photo=false;showroom.putBack();
 }
 function open(p){
   release();
   host=$('display3d');
   const display=showImage=>{
     if(!showImage&&!model)loadModel(p);
     photo=showImage;
     if(canvas)canvas.hidden=photo;
     host.classList.toggle('imageView',photo);
     $('referencePhoto').hidden=$('imageCaption').hidden=!photo;
     $('tools3d').hidden=$('viewerHint').hidden=photo;
     $('lidTool').hidden=photo||!model.userData.hasLid;
     $('photoTool').ariaPressed=String(photo);
     $('modelTool').ariaPressed=String(!photo);
     if(!photo)draw()
   };
   $('photoTool').onclick=()=>display(true);
   $('modelTool').onclick=()=>display(false);
   display(mode===2);
 }
 function loadModel(p){
   if(!renderer)boot();
   model=Studio.model(p.id,true);pivot=new T.Group();scene.add(pivot);pivot.add(model);
   firstPose=[['4-1','146-0','4-5','7-0','4-4','4-7','19-4','3-7','4-8','4-12','4-9','9-5','19-3','146-9','3-9','11-12','7-8','146-10','7-2','3-6'].includes(p.id)?.64:.257,-.405,0,'XYZ'];
   canvas.hidden=false;host.prepend(canvas);$('lidTool').hidden=!model.userData.hasLid;
   $('lidTool').onclick=lid;
   $('turnTool').onclick=()=>{move=false;toggleButtons()};
   $('panTool').onclick=()=>{move=true;toggleButtons()};
   $('plusTool').onclick=()=>scaleBy(1.2);$('minusTool').onclick=()=>scaleBy(1/1.2);
   $('resetTool').onclick=reset;
   reset();
   if(!reduce.matches){
     const r=host.getBoundingClientRect(),origin=pickupOrigin||{x:r.left+r.width*.5,y:r.top+r.height*.68};
     canvas.animate([{transform:'translate('+(origin.x-r.left-r.width*.5)+'px,'+(origin.y-r.top-r.height*.5)+'px) scale(.22) rotate(-9deg)',opacity:.4},{transform:'none',opacity:1}],{duration:490,easing:'cubic-bezier(.17,.75,.22,1)'});
   }
   pickupOrigin=null;
 }
 return {release,open}
})();
