'use strict';
const like=p=>'<button class="circle like '+(likes.includes(p.id)?'on':'')+'" aria-label="Save '+p.name+'" aria-pressed="'+likes.includes(p.id)+'" data-like="'+p.id+'">'+icon('heart')+'</button>';
function drawGrid(){
 let cats=['All',...new Set(products.map(p=>p.cat))];
 $('categories').innerHTML=cats.map(c=>'<button data-cat="'+c+'" class="'+(category===c?'active':'')+'">'+c+'</button>').join('');
 const list=matchProducts($('query').value).filter(p=>category==='All'||p.cat===category);
 const priority=['4-0','4-7','11-8','9-8','3-0','146-5','11-5','7-5','4-1','12-10','3-7','19-4','9-5','12-6','11-10','7-3'];
 const rank=p=>priority.includes(p.id)?priority.indexOf(p.id):priority.length;
 list.sort((a,b)=>rank(a)-rank(b));
 const sort=$('sort').value;
 if(sort)list.sort((a,b)=>sort==='az'?a.name.localeCompare(b.name):(a.price-b.price)*(sort==='up'?1:-1));
 $('results').textContent=list.length+' product'+(list.length===1?'':'s')+' · Sample prices · Includes AI illustrations';
 $('grid').innerHTML=list.map(p=>'<article class="card"><button class="details" data-product="'+p.id+'"><img loading="lazy" decoding="async" alt="" src="'+p.src+'"><small>'+p.cat+'</small><strong>'+p.name+'</strong></button>'+like(p)+'<div class="summary"><span class="price">'+money(p.price)+'</span><button class="add" data-add="'+p.id+'" aria-label="Add '+p.name+' to cart">'+icon('plus')+'Add</button></div></article>').join('')||empty('search','No matches','Try a different category or search term.');
}
function matchProducts(text){
 return products.filter(p=>text.toLowerCase().trim().split(/\s+/).every(q=>(p.name+' '+p.cat+' '+p.desc).toLowerCase().includes(q)));
}
$('query').oninput=drawGrid;$('sort').onchange=drawGrid;
let view='',from='',amount=1,selected;
function show(type,title,html){
 stopWalking();
 inspect.release();panel.classList.toggle('inspecting',type==='product');view=type;
 panel.innerHTML='<div class="top"><h2 id="panelTitle">'+title+'</h2><button class="x" id="close" aria-label="Close">'+icon('x')+'</button></div><div class="content">'+html+'</div>';
 if(!panel.open)panel.showModal();
 $('close').onclick=()=>panel.close();
 $('close').focus();panel.scrollTop=0;
}
panel.addEventListener('close',()=>{inspect.release();panel.classList.remove('inspecting');view='';from=''});
panel.addEventListener('click',e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()});
const empty=(symbol,title,msg)=>'<div class="empty">'+icon(symbol)+'<h3>'+title+'</h3><p>'+msg+'</p><button data-all class="primary">Browse products</button></div>';
function quantity(id,n){
 return '<div class="qty"><button aria-label="Decrease quantity" data-change="-1" data-id="'+id+'" '+(n<=1?'disabled':'')+'>'+icon('minus')+'</button><b id="qty-'+id+'">'+n+'</b><button aria-label="Increase quantity" data-change="1" data-id="'+id+'" '+(n>=99?'disabled':'')+'>'+icon('plus')+'</button></div>';
}
function showProduct(p,n=1){
 from=view;selected=p;amount=n;
 const manufacturer=/^(Preethi|Suguna|SmartFingers|Maruthi|LAANA|Deluxe|USHA|Crompton|Milton|Cello|Welcome|Lakshmi|Vivo|Prestige|Samsonic|Curryleaf)\b/i.exec(p.name)?.[1];
 const name=p.name,sku='SG-'+p.id.replace('-','–'),details={
  '4-0':['Deep maroon','Steel drum, lift-off lid and side motor'],
  '4-2':['Fuchsia pink','Steel drum, lift-off lid and side motor'],
  '4-3':['Indigo blue','Steel drum, lift-off lid and side motor'],
  '19-0':['Navy blue','Xpro Duo · Tall jar and chutney jar'],
  '19-1':['Burgundy','2 L · Tabletop wet grinder'],
  '19-2':['Aluminium finish','Essential · Long handle and regulator'],
  '7-1':['Berry pink','Comfort · Front batter dispenser'],
  '146-1':['Black and blue','Four blades and a tilt stand'],
  '146-3':['Steel finish','Easystyle · Cup cap'],
  '146-11':['Steel and black','Carry strap and drinking cup'],
  '146-7':['Green and white','Micro Line · Removable lid']
 }[p.id];
 const facts=[['Category',p.cat],...(manufacturer?[['Brand',manufacturer]]:[]),...(details?[['Finish',details[0]],['Design',details[1]]]:[]),['Store section',p.s.name],['Product code',sku]];
 const back=({cart:'cart',likes:'wishlist',counter:'counter',search:'search',shelf:'shelf'}[from]||(mode===3?'showroom':'catalog'));
 show('product',name,`
  <div class="viewerWrap">
    <div id="display3d">
      <img id="referencePhoto" hidden src="${p.src}" alt="${name} · ${p.credit?'Product photo':'AI illustration'}">
      <div class="viewSwitch">
        <div class="viewChoice" role="group" aria-label="Product view">
          <button id="photoTool" aria-pressed="false">Image</button>
          <button id="modelTool" aria-pressed="false">${icon('cube')} 3D</button>
        </div>
        <button id="lidTool" hidden>Open lid</button>
      </div>
      <div id="imageCaption" hidden>${p.credit?'Photo from <a target="_blank" rel="noopener noreferrer" href="'+p.credit.url+'">'+p.credit.name+'</a>':'AI illustration · Actual finish may vary'}</div>
      <div id="tools3d"><button id="turnTool">Rotate</button><button id="panTool">Move</button><button id="minusTool" aria-label="Zoom out">${icon('minus')}</button><span id="zoomValue">100%</span><button id="plusTool" aria-label="Zoom in">${icon('plus')}</button><button id="resetTool">Reset</button></div><div id="viewerHint"></div>
    </div>
  </div>
  <div class="product">
   <div class="detailHead"><button id="resume">${icon('left')} Back to ${back}</button>${like(p)}</div>
   <small class="category">${manufacturer||'Suguna'} &nbsp; / &nbsp; ${p.cat}</small>
   <h3>${name}</h3>
   <div class="priceRow"><span class="price">${money(p.price)}</span><span>Sample price</span></div>
   <p class="description">${p.desc}</p>
   <div class="fulfil">${icon('pin')}<div><strong>Home delivery</strong><span>Free in Erode district · Courier elsewhere</span></div></div>
   <div class="summary quantityRow"><strong>Quantity</strong>${quantity('new',amount)}</div>
   <div class="purchase"><button class="secondary" data-add="${p.id}">${icon('bag')} Add to cart</button><button class="primary" data-buy="${p.id}">Buy now <span id="sum">${money(p.price*amount)}</span></button></div>
   <details open><summary>Product details</summary><dl>${facts.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')}</dl></details>
   <button id="locate" class="wide secondary">${icon('map')} View on shelf</button>
   <p class="note">The 3D model is illustrative. Confirm the exact finish and accessories with Suguna before purchase.</p>
  </div>`);
 inspect.open(p);
 $('locate').onclick=()=>visit(p.s);
 $('resume').onclick=()=>({cart:showCart,counter:showCounter,likes:showLikes,search:showSearch,shelf:()=>showShelf(p.s)}[from]||(()=>panel.close()))();
}

function listLine(p,kind){
 let qty=kind==='cart'?cart[p.id]:1;
 let action=kind==='cart'?'<button class="circle" data-remove="'+p.id+'" aria-label="Remove '+p.name+'">'+icon('trash')+'</button>':kind==='likes'?like(p):'<button class="circle" aria-label="View '+p.name+'" data-product="'+p.id+'">'+icon('right')+'</button>';
 return '<div class="line"><button data-product="'+p.id+'" aria-label="Open '+p.name+'"><img src="'+p.src+'" alt=""></button><div class="info"><button data-product="'+p.id+'">'+p.name+'</button><p>'+money(p.price*qty)+'</p>'+(kind==='cart'?quantity(p.id,qty):'')+'</div>'+action+'</div>';
}
function showCart(){commerce.cart()}
function showLikes(){
 show('likes','Wishlist',likes.length?'<p class="note">Sample prices</p>'+likes.map(id=>listLine(item(id),'likes')).join(''):empty('heart','No saved products yet','Tap the heart on a product to save it here.'));
}
let lastSearch='';
function showSearch(){
 show('search','Search products','<label class="field">'+icon('search')+'<input aria-label="Search all products" type="search" id="term" placeholder="Try wet grinder"></label><p class="note" id="matches"></p><div id="found"></div>');
 $('term').value=lastSearch;
 $('term').oninput=()=>{
    lastSearch=$('term').value;
    const list=matchProducts(lastSearch);
    $('matches').textContent=list.length+' matches · Sample prices';
    $('found').innerHTML=list.map(p=>listLine(p,'search')).join('')||empty('search','No matches','Try a product name or category.');
 };
 $('term').oninput();$('term').focus();
}
function showCounter(){
 const ids=['19-4','11-9','12-1','12-2','19-5','19-3','9-10','11-12','11-5','11-8','12-6','11-10','12-3','11-1','9-12','3-4'];
 show('counter','Counter display','<p class="note">Select an item to inspect it in 3D.</p>'+ids.map(id=>listLine(item(id),'counter')).join(''));
}
function showShelf(s){
 show('shelf',s.name,'<img class="big" src="assets/r'+s.id+'.webp" alt="'+s.name+' shelf"><p class="note">Sample prices · Select a product for details</p>'+products.filter(p=>p.s===s||(s.id===3&&p.id==='146-1')).map(p=>listLine(p,'shelf')).join(''));
}
function visit(s){
 if(busy)return;
 changeMode(3);travel(stationFor(s.id));
}
function showMap(){
 stopWalking();
 const here=stops[step],u=walked>=track[1]?cam.x/plan.scale+1055:1055,v=step?Math.min(cam.z/plan.scale+704,694):706;
 const entries=stops.map((s,i)=>({...s,i})).filter(s=>s.id||[0,1,4,5,7,9,11].includes(s.i));
 const points='1055,705 1055,602 1032,578 838,578 813,562 813,529 833,518 1041,518';
 const svg='<svg class="planMap" viewBox="608 380 514 356" role="img" aria-label="Right entrance. The walking route turns left in front of the fixed counter, then goes around its left end by the owner’s desk.">'+
 '<path fill="#e4f0ef" d="M629 404H1097V704H1013V621H629Z"/><path fill="#d6d3cc" d="M629 404H754V621H629Z"/>'+
 '<path fill="#d5e5d9" d="M754 404H1013V505H754Z"/><path fill="#a3cfca" d="M1013 404H1097V505H1013Z"/>'+
 '<path stroke="#553b29" stroke-width="4" fill="none" d="M1013 704V621H629V404H1097V704M754 404V504M754 537V621M1013 404V504"/>'+
 '<path d="M838 537V554H1097V537Z" fill="#005d54"/><rect x="756" y="563" width="30" height="54" rx="3" fill="#9f633a"/>'+
 '<polyline fill="none" stroke="#006c63" stroke-width="4.4" stroke-dasharray="8 5" points="'+points+'"/>'+
 '<path fill="#006c63" d="M925 570l-16 8 16 8ZM805 558l8-16 8 16ZM968 510l16 8-16 8Z"/>'+
 '<g text-anchor="middle" fill="#36271e" font-family="Segoe UI,Arial" font-weight="600" font-size="16"><text x="692" y="499">Storeroom</text><text x="692" y="521" font-size="14">Staff only</text><text x="883" y="460">Small products</text><text x="1055" y="444">Large</text><text x="1055" y="465">items</text><text x="961" y="550" fill="white" font-size="14">Fixed handover counter</text><text x="948" y="673">Owner’s desk</text><text x="1055" y="728">Entrance</text></g>'+
 '<path stroke="#3798a7" stroke-width="6" d="M822 621H1009"/><text x="905" y="644" text-anchor="middle" font-family="Segoe UI,Arial" fill="#215761" font-size="14">Street window</text><path stroke="#8d6749" stroke-width="2" fill="none" d="M887 667H771V621"/><circle cx="'+u+'" cy="'+v+'" r="12" fill="#153f32" stroke="white" stroke-width="4"/></svg>';
 const links=entries.map(s=>'<button data-position="'+s.i+'" class="planStop '+(s.i===step?'selected':'')+'">'+(s.id?'<img alt="" src="assets/r'+s.id+'.webp">':icon(s.i===0?'pin':'map'))+'<span>'+s.name+'</span>'+icon('right')+'</button>').join('');
 const help=matchMedia('(pointer:coarse)').matches||W()<=760
   ? 'Swipe up or down to walk the aisle. Drag sideways to turn, or hold briefly and drag to look up and down. Use the right joystick to walk freely. Tap any product to inspect it.'
   : 'Scroll to follow the aisle. Drag to look around and click any product. Use WASD to walk freely. Press R to face the aisle.';
 show('map','Store map',svg+'<p class="where"><b></b>You’re at '+here.name+'</p><p class="note">'+help+'</p>'+links);
}


$('cart').onclick=()=>showCart();$('saved').onclick=showLikes;$('search').onclick=()=>{lastSearch='';showSearch()};
$('map').onclick=showMap;
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.go)go(+d.go);
 if(d.side)choose(+d.side);
 if(d.row!==undefined)travel(step,side,+d.row);
 if(b.id==='browse')showShelf(current());
 if(b.id==='counterGoods')showCounter();
 if(d.position!==undefined&&!busy){panel.close();travel(+d.position)}
 if(d.visit)visit(shelves.find(s=>s.id===+d.visit));
 if(d.product)showProduct(item(d.product));
 if(d.add||d.buy)commerce.action(item(d.add||d.buy),b.closest('dialog')?amount:1,!!d.buy);
 if(d.like){
   likes=likes.includes(d.like)?likes.filter(id=>id!==d.like):[...likes,d.like];
   update();if(panel.open&&view==='likes')showLikes()
 }
 if(d.cat){category=d.cat;drawGrid();$('categories').querySelector('.active').scrollIntoView({block:'nearest',inline:'nearest'})}
 if(d.all!==undefined){category='All';$('query').value='';changeMode(2)}
 if(d.remove){delete cart[d.remove];update();commerce.save();showCart()}
 if(d.change){
   const delta=+d.change;
   if(d.id==='new'){
     amount=Math.max(1,Math.min(99,amount+delta));
     $('qty-new').parentNode.outerHTML=quantity('new',amount);
     $('sum').textContent=money(selected.price*amount);
   }else{
     const scroll=panel.scrollTop;
     cart[d.id]=Math.max(1,Math.min(99,cart[d.id]+delta));update();commerce.save();showCart();panel.scrollTop=scroll;
   }
 }
});
function openView(){
 const destination={'#aisle':5,'#counter':4,'#tools':2,'#kitchen':3,'#bottles':12,'#steel':13,'#large':15,'#window':7,'#pots':8,'#racks':11,'#grinders':6,'#appliances':14}[location.hash];
 if(location.hash==='#catalog'){changeMode(2)}else if(location.hash==='#mixers'){changeMode(2);showProduct(item('19-0'))}else if(destination!==undefined){
   changeMode(3);
   step=destination;walked=goal=track[step];row=side=0;refresh(true);
 }else if(location.hash==='#map'){changeMode(3);showMap()}
 else if(!location.hash){changeMode(3);travel(0)}
}
update();refresh();
if(location.hash)openView();
window.addEventListener('hashchange',openView);
