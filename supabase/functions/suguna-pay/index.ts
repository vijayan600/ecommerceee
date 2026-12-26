// Supabase Edge Function. Verify customers with Auth and webhook calls with Razorpay.
const prices = {"7-0":395,"7-1":3490,"7-2":190,"7-3":175,"7-4":165,"7-5":185,"7-6":155,"7-7":90,"7-8":150,"7-9":275,"7-10":195,"19-0":4650,"19-1":5490,"19-2":1850,"19-3":1575,"19-4":3950,"19-5":2100,"19-6":1895,"19-7":1325,"4-0":4790,"4-1":420,"4-2":4890,"4-3":4790,"4-4":390,"4-5":620,"4-6":365,"4-7":2890,"4-8":545,"4-9":435,"4-10":695,"4-11":275,"4-12":220,"4-13":585,"9-0":890,"9-1":295,"9-2":499,"9-3":125,"9-4":735,"9-5":245,"9-6":95,"9-7":115,"9-8":1195,"9-9":935,"9-10":365,"9-11":165,"9-12":115,"9-13":985,"3-0":165,"3-1":240,"3-2":210,"3-3":235,"3-4":85,"3-5":210,"3-6":245,"3-7":325,"3-8":110,"3-9":390,"3-10":145,"12-0":740,"12-1":1450,"12-2":1250,"12-3":310,"12-4":180,"12-5":1140,"12-6":745,"12-7":110,"12-8":150,"12-9":265,"12-10":925,"12-11":965,"12-12":485,"11-0":440,"11-1":260,"11-2":1890,"11-3":520,"11-4":330,"11-5":475,"11-6":785,"11-7":395,"11-8":695,"11-9":420,"11-10":2390,"11-11":765,"11-12":230,"11-13":270,"146-0":2490,"146-1":1690,"146-2":795,"146-3":670,"146-4":490,"146-5":695,"146-6":1350,"146-7":695,"146-8":490,"146-9":295,"146-10":2190,"146-11":895};
const gateway = 'https://api.razorpay.com/v1/';
const env = name => Deno.env.get(name) || '';
const cors = {
 'Access-Control-Allow-Origin':'*',
 'Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type',
 'Access-Control-Allow-Methods':'POST, OPTIONS',
 'Cache-Control':'no-store'
};
const reply = (data,status=200)=>Response.json(data,{status,headers:cors});
const fail = (error,status=400)=>reply({error},status);
const validId = (v,type)=>typeof v==='string' && new RegExp('^'+type+'_[A-Za-z0-9]{5,48}$').test(v);
async function signed(body,hex,secret){
 if(!secret || typeof hex!=='string'||!/^[a-f0-9]{64}$/i.test(hex))return false;
 const enc=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 return crypto.subtle.verify('HMAC',key,Uint8Array.from(hex.match(/../g),n=>parseInt(n,16)),enc.encode(body));
}
function quote(basket){
 if(!basket||typeof basket!=='object'||Array.isArray(basket))return null;
 const items=[];let amount=0;
 for(const [sku,qty] of Object.entries(basket)){
   if(!Object.hasOwn(prices,sku)||!Number.isInteger(qty)||qty<1||qty>99)return null;
   const unit=prices[sku]*100;
   items.push({sku,qty,unit});amount+=qty*unit;
 }
 return items.length && Number.isSafeInteger(amount)&&amount>0&&amount<2147483648 ? {amount,items}:null;
}
async function checkout(request){
 if(request.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(request.method!=='POST')return fail('POST required',405);
 const id=env('RAZORPAY_KEY_ID'),key=env('RAZORPAY_KEY_SECRET'),wh=env('RAZORPAY_WEBHOOK_SECRET');
 const test=id.startsWith('rzp_test_');
 const ready=!!(key&&(test||(id.startsWith('rzp_live_')&&wh&&env('SUGUNA_LIVE_PRICES_CONFIRMED')==='true')));
 const url=env('SUPABASE_URL'),admin=env('SUPABASE_SERVICE_ROLE_KEY');
 const raw=await request.text();
 if(raw.length>60000)return fail('Invalid request');
 const header=request.headers.get('x-razorpay-signature');
 if(header!==null&&!await signed(raw,header,wh))return fail('Invalid webhook',401);
 let input;try{input=JSON.parse(raw)}catch{return fail('Invalid JSON')}
 if(!input||typeof input!=='object')return fail('Invalid request');
 if(input.action==='status'&&header===null)return reply({ready,test});
 if(!ready||!admin||!url)return fail('Payments are not enabled yet.',503);
 async function orders(query,method='GET',data){
   const response=await fetch(url+'/rest/v1/orders'+query,{method,headers:{
    apikey:admin,Authorization:'Bearer '+admin,'Content-Type':'application/json',Prefer:'return=representation'
   },body:data&&JSON.stringify(data)});
   if(!response.ok)throw new Error('Order storage');
   return response.json();
 }
 async function provider(path,data){
   const result=await fetch(gateway+path,{method:data?'POST':'GET',headers:{
    Authorization:'Basic '+btoa(id+':'+key),'Content-Type':'application/json'
   },body:data&&JSON.stringify(data)});
   if(!result.ok)throw new Error('Gateway unavailable');
   return result.json();
 }
 let user,orderId,paymentId;
 if(header!==null){
   if(!['payment.captured','order.paid'].includes(input.event))return reply({ignored:true});
   const entity=input.payload?.payment?.entity;
   paymentId=entity?.id;orderId=entity?.order_id;
 }else{
   const authorization=request.headers.get('authorization')||'';
   if(!/^Bearer [\w.-]+$/i.test(authorization))return fail('Sign in again.',401);
   const auth=await fetch(url+'/auth/v1/user',{headers:{apikey:env('SUPABASE_ANON_KEY'),Authorization:authorization}});
   if(!auth.ok)return fail('Sign in again.',401);
   user=await auth.json();
   const verifiedEmail=!!(user.email_confirmed_at && user.email);
   const verifiedPhone=!!(user.phone_confirmed_at && user.phone);
   if(!user.id||user.is_anonymous||!(verifiedEmail||verifiedPhone))return fail('Verify your email before checkout.',403);
   if(input.action==='create'){
     const pickup=input.pickupPhone ?? (verifiedPhone?'+'+user.phone.replace(/^\+/,''):'');
     if(typeof pickup!=='string'||!/^\+91[6-9]\d{9}$/.test(pickup))return fail('Enter a valid pickup phone number.',400);
     const cart=quote(input.items);
     if(!cart||input.expectedAmount!==cart.amount)return fail('Recheck your items and total.',409);
     const recent=await orders('?user_id=eq.'+encodeURIComponent(user.id)+'&status=eq.pending&created_at=gte.'+encodeURIComponent(new Date(Date.now()-600000).toISOString())+'&select=id&limit=10');
     if(recent.length>=10)return fail('Please wait before retrying checkout.',429);
     const receipt=crypto.randomUUID();
     const response=await provider('orders',{amount:cart.amount,currency:'INR',receipt});
     if(response.amount!==cart.amount||response.currency!=='INR'||!validId(response.id,'order'))return fail('Invalid gateway order.',502);
     await orders('','POST',{id:receipt,user_id:user.id,...cart,pickup_phone:pickup,test_mode:test,razorpay_order_id:response.id});
     return reply({key:id,test,amount:cart.amount,orderId:response.id});
   }
   if(input.action!=='verify')return fail('Unsupported request.');
   orderId=input.razorpay_order_id;paymentId=input.razorpay_payment_id;
 }
 if(!validId(orderId,'order')||!validId(paymentId,'pay'))return fail('Missing payment identifiers.');
 const filter='?razorpay_order_id=eq.'+orderId+'&test_mode=eq.'+test+(user?'&user_id=eq.'+encodeURIComponent(user.id):'');
 const [order]=await orders(filter);
 if(!order)return fail('Order not found.',404);
 if(user&&!await signed(order.razorpay_order_id+'|'+paymentId,input.razorpay_signature,key))return fail('Payment signature mismatch.',403);
 if(order.status==='paid'&&order.razorpay_payment_id===paymentId)return reply({paid:true,test});
 if(order.status!=='pending')return fail('Order is not pending.',409);
 const payment=await provider('payments/'+paymentId);
 if(payment.id!==paymentId||payment.order_id!==order.razorpay_order_id||payment.currency!=='INR'||payment.amount!==order.amount)return fail('Payment does not match this order.',409);
 if(payment.status!=='captured'||!payment.captured||payment.amount_refunded>0)return fail('Capture not confirmed. Check your orders before paying again.',409);
 const updated=await orders(filter+'&status=eq.pending','PATCH',{status:'paid',razorpay_payment_id:paymentId,paid_at:new Date().toISOString()});
 if(!updated.length){
   const [same]=await orders(filter);
   if(same?.status!=='paid'||same.razorpay_payment_id!==paymentId)return fail('Check payment status.',409)
 }
 return reply({paid:true,test});
}
Deno.serve(async request=>{
 try{return await checkout(request)}
 catch{return fail('Payment service unavailable. Check your orders before retrying.',502)}
});
