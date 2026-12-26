'use strict';
const el=id=>document.getElementById(id),esc=x=>String(x??'—').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rupees=x=>x==null?'—':'₹'+(x/100).toLocaleString('en-IN'),date=x=>x?new Date(x).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'—';
const catalog=shelves.flatMap(s=>s.items.map(([name,category,price],i)=>({sku:s.id+'-'+i,name,category,price})));
const product=k=>catalog.find(p=>p.sku===k)?.name||k;
let session=sessionStorage.getItem('sugunaStaff'),selected=new URLSearchParams(location.search).get('order'),page=selected?'Orders':'Overview',data,expires;
const sections=['Overview','Orders','Approvals','Deliveries','Payments','Customers','Carts','Products','Email activity'];
async function call(action,extra={}){
 const {data:response,error}=await window.sugunaClient.functions.invoke('suguna-pay',{body:{action:'admin-'+action,session,...extra}});
 if(error){let reason;try{reason=(await error.context.json()).error}catch{}
 if(error.context?.status===401)clear();throw Error(reason||'Request failed. Please try again.')}
 return response
}
function clear(){sessionStorage.removeItem('sugunaStaff');session=null;data=null;clearTimeout(expires);el('shell').hidden=true;el('login').hidden=false;el('login').reset();el('otpBox').hidden=true;el('code').required=false;el('enter').textContent='Continue';for(const k of ['stats','detail','list'])el(k).replaceChildren()}
el('login').onsubmit=async e=>{
 e.preventDefault();const b=el('enter');b.disabled=true;el('error').textContent='';
 try{
 const first=el('otpBox').hidden;
 const r=await call(first?'start':'verify',{email:el('email').value.trim().toLowerCase(),password:el('password').value,code:el('code').value.trim()});
 if(first){el('otpBox').hidden=false;el('code').required=true;el('code').focus();b.textContent='Verify & open dashboard';return}
 session=r.token;sessionStorage.setItem('sugunaStaff',session);el('login').reset();await load()
 }catch(e){el('error').textContent=e.message}finally{b.disabled=false}
};
async function load(){
 try{el('reload').disabled=true;const current=session,result=await call('data');if(!session||session!==current)return;
 data=result;el('login').hidden=true;el('shell').hidden=false;el('message').textContent='';
 if(!expires)expires=setTimeout(()=>location.reload(),3600000);
 render()
 }catch(e){el('message').textContent=el('error').textContent=e.message}finally{el('reload').disabled=false}
}
el('reload').onclick=load;el('search').oninput=render;
function go(name,id=null){
 page=name;selected=id;el('search').value='';el('message').textContent='';
 history.replaceState(null,'',location.pathname+(id?'?order='+encodeURIComponent(id):''));render();window.scrollTo(0,0)
}
function table(cols,rows){return '<table><thead><tr>'+cols.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
const status=x=>'<span class="tag">'+esc(x)+'</span>';
function render(){
 if(!data)return;
 const {orders,accounts,profiles,carts,mail}=data, paid=orders.filter(o=>o.status==='paid'),approval=paid.filter(o=>o.fulfillment==='new'),real=paid.filter(o=>!o.test_mode);
 const customer=id=>accounts.find(a=>a.id===id)?.email||profiles.find(p=>p.id===id)?.email||id;
 const credits=mail.plans?.find(p=>p.type==='free'||p.creditsType==='sendLimit'||p.type==='subscription')?.credits;
 const summary=page==='Email activity'?[['Brevo credits remaining',credits??'Unavailable'],['Order alerts sent',orders.filter(o=>o.alert_state==='sent').length],['Alerts to review',paid.filter(o=>o.alert_state!=='sent').length]]:[['Paid sales · live',rupees(real.reduce((a,o)=>a+o.amount,0))],['Orders incl. test',orders.length],['Needs approval',approval.length],['Customers',accounts.length]];
 el('nav').innerHTML=sections.map(n=>'<button class="'+(n===page?'active':'')+'">'+n+'</button>').join('')+'<button>View store</button><button>Sign out</button>';
 el('nav').onclick=async e=>{if(e.target.tagName!=='BUTTON')return;const name=e.target.textContent;
 if(name==='Sign out'){try{await call('logout')}finally{clear();location.replace('/')}return}
 if(name==='View store'){location.href='/';return}go(name)};
 el('title').textContent=page;el('stats').innerHTML=summary.map(([k,v])=>'<div class="card"><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join('');
 const query=el('search').value.trim().toLowerCase(),filter=a=>a.filter(x=>JSON.stringify(x).toLowerCase().includes(query));
 let rows,cols;
 const detail=el('detail');detail.replaceChildren();
 if(page==='Products'){
 cols=['Image','SKU','Product','Category','Price'];rows=filter(catalog).map(p=>['<img loading="lazy" src="assets/p'+p.sku+'.webp" alt="">',p.sku,esc(p.name),esc(p.category),rupees(p.price*100)])
 }else if(page==='Customers'){
 cols=['Email','Mobile','Verification','Joined','Last sign-in','Orders','User ID'];
 rows=filter(accounts.map(a=>({...a,phone:a.phone||profiles.find(p=>p.id===a.id)?.phone}))).map(a=>[esc(a.email),esc(a.phone),status(a.confirmed?'Verified':'Pending'),date(a.created_at),date(a.last),orders.filter(o=>o.user_id===a.id).length,esc(a.id)])
 }else if(page==='Carts'){
 cols=['Customer','Products','Updated'];rows=filter(carts.map(c=>({...c,email:customer(c.user_id)}))).map(c=>[esc(c.email),Object.entries(c.items).map(([k,n])=>esc(product(k))+' × '+esc(n)).join('<br>')||'Empty',date(c.updated_at)])
 }else{
 if(page==='Email activity'){const msg=document.createElement('p');msg.textContent=mail.error||'Brevo provider balance · '+(mail.plans||[]).map(p=>p.type+' '+(p.credits??'—')+' '+(p.creditsType||'')).join(' · ');detail.append(msg)}
 const list=page==='Approvals'?approval:page==='Deliveries'||page==='Email activity'?paid:orders;
 cols=['Order','Placed · IST','Customer','Payment','Amount','Delivery','Fulfillment','Alert','Payment ID'];
 rows=filter(list.map(o=>({...o,email:customer(o.user_id),names:o.items.map(i=>product(i.sku))}))).map(o=>['<button data-id="'+esc(o.id)+'">'+(o.test_mode?'TEST · ':'')+esc(o.id.slice(0,8))+'</button>',date(o.created_at),esc(o.email),status(o.status),rupees(o.amount),esc(o.delivery?.method||'Pickup'),status(o.fulfillment),o.status==='paid'?status(o.alert_state):'—',esc(o.razorpay_payment_id)]);
 const o=orders.find(o=>o.id===selected);
 if(selected&&!o)detail.textContent='Order not found.';
 if(o){
  const d=o.delivery,next={new:'approved',approved:'dispatched',dispatched:'delivered'}[o.fulfillment];
  const lines=o.items.map(i=>[esc(product(i.sku)),esc(i.sku),esc(i.qty),rupees(i.unit),rupees(i.qty*i.unit)]);
  detail.innerHTML='<section class="detail"><div class="bar"><h2>'+(o.test_mode?'TEST · Do not dispatch · ':'')+'Order '+esc(o.id)+'</h2><button id="hide" class="light">Close</button></div><p>'+esc(customer(o.user_id))+' · '+esc(o.pickup_phone)+'<br>'+esc(d?[d.name,d.street,d.locality,d.city,d.area,d.pin].join(', '):'Store pickup')+'</p>'+table(['Product','SKU','Qty','Each','Total'],lines)+'<p><b>'+rupees(o.amount)+' · '+esc(o.status)+'</b> · '+date(o.paid_at)+'<br>Razorpay order '+esc(o.razorpay_order_id)+'<br>Payment '+esc(o.razorpay_payment_id)+'</p><p>'+esc(o.fulfillment)+' · '+(d?.method==='courier'?'Courier payable separately · '+(o.courier_fee==null?'Not confirmed':rupees(o.courier_fee)):d?'Free delivery':'Pickup')+'</p><div id="ops"></div></section>';
  el('hide').onclick=()=>go(page);
  if(o.status==='paid'){
   const ops=el('ops'),needs=d?.method==='courier'&&o.courier_fee==null;
   if(next&&(!o.test_mode||next==='approved')){
    if(needs)ops.innerHTML='<label>Courier fee confirmed with customer (₹)<input type="number" min="0" max="100000" step="0.01" required id="fee"></label>';
    add({approved:'Approve order',dispatched:'Mark dispatched',delivered:'Mark delivered'}[next],async()=>{
     if(needs&&!el('fee').reportValidity())return;
     await call('update',{id:o.id,next,fee:needs?Math.round(el('fee').valueAsNumber*100):o.courier_fee});await load()
    })
   }
   if(o.alert_state!=='sent')add('Retry order alert',async()=>{await call('retry',{id:o.id});await load()});
   function add(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){el('message').textContent=e.message}finally{b.disabled=false}};ops.append(b)}
  }
 }
 }
 el('count').textContent=rows.length+' records';el('list').innerHTML=rows.length?table(cols,rows):'<p>No matching records.</p>';
 el('list').onclick=e=>{if(e.target.dataset.id)go('Orders',e.target.dataset.id)}
}
if(session)load();
