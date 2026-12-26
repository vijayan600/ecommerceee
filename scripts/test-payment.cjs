const fs=require('fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const code=fs.readFileSync('supabase/functions/suguna-pay/index.ts','utf8').replace(/^.*import pins .*$/m,'');
const pins=JSON.parse(fs.readFileSync('dist/pins.json'));
let identity={email:'customer@example.invalid',email_confirmed_at:'now'};
const env={RAZORPAY_KEY_ID:'rzp_test_example',RAZORPAY_KEY_SECRET:'test',RAZORPAY_WEBHOOK_SECRET:'wh',SUPABASE_URL:'https://example.invalid',SUPABASE_ANON_KEY:'test',SUPABASE_SERVICE_ROLE_KEY:'test'};
let handler,order=null,captured=false,uid='user1',paymentId='pay_12345678',orderId='order_12345678';
const mock=async (url,opt)=>{
 const body=opt.body&&JSON.parse(opt.body),reply=Response.json.bind(Response);
 if(url.endsWith('/auth/v1/user'))return reply({id:uid,...identity});
 if(url==='https://api.razorpay.com/v1/orders')return reply({...body,id:orderId});
 if(url.includes('/payments/'))return reply({order_id:orderId,id:paymentId,captured,status:captured?'captured':'authorized',amount:order.amount,currency:'INR'});
 if(url.includes('alert_state'))return reply([]);
 if(opt.method==='POST'){order={status:'pending',...body};return reply([order])}
 if(opt.method==='PATCH'){Object.assign(order,body);return reply([order])}
 return reply(order&&(!url.includes('user_id=eq.')||url.includes('user_id=eq.'+order.user_id))?[order]:[]);
};
const {deliveryFor}=Function('pins','Deno','fetch',code+';return {deliveryFor}')(pins,{env:{get:k=>env[k]},serve:h=>handler=h},mock);
const sig=(value,key)=>crypto.createHmac('sha256',key).update(value).digest('hex');
const send=async(data,headers={authorization:'Bearer test'})=>handler(new Request('https://example.invalid',{method:'POST',headers,body:JSON.stringify(data)}));
(async()=>{
const delivery={pin:'638009',area:'Erode, Tamil Nadu',name:'Test user',street:'285 SKC Road',locality:'Surampatti',city:'Erode'};
assert.equal(deliveryFor(delivery).method,'free');
assert.equal(deliveryFor({...delivery,pin:'600001'}),null);
assert.equal(deliveryFor({...delivery,pin:'600001',area:'Chennai, Tamil Nadu'}).method,'courier');
assert.equal(deliveryFor({...delivery,street:''}),null);
assert.equal((await send({action:'admin-data'})).status,401);
const a={action:'create',delivery,items:{'4-0':1},expectedAmount:479000,pickupPhone:'+919000000000'};
assert.equal((await send({...a,pickupPhone:undefined})).status,400);
assert.equal((await send({...a,pickupPhone:'123'})).status,400);
identity.email_confirmed_at=null;
assert.equal((await send(a)).status,403);
identity.email_confirmed_at='now';
assert.equal((await send(a,{})).status,401);
for(const item of [{'4-0':-2},{'4-0':.5},{'4-0':100},{bad:1}])assert.equal((await send({...a,items:item})).status,409);
assert.equal((await send({...a,expectedAmount:1})).status,409);
assert.equal((await send(a)).status,200);
assert.equal(order.pickup_phone,a.pickupPhone);
const v={action:'verify',razorpay_payment_id:paymentId,razorpay_order_id:orderId,razorpay_signature:sig(orderId+'|'+paymentId,'test')};
uid='user2';assert.equal((await send(v)).status,404);uid='user1';
assert.equal((await send({...v,razorpay_signature:'bad'})).status,403);
assert.equal((await send(v)).status,409);captured=true;
assert.equal((await send(v)).status,200);assert.equal(order.status,'paid');
order.status='pending';const hook={event:'payment.captured',payload:{payment:{entity:{id:paymentId,order_id:orderId}}}};
assert.equal((await send(hook,{'x-razorpay-signature':'bad'})).status,401);
assert.equal((await send(hook,{'x-razorpay-signature':sig(JSON.stringify(hook),'wh')})).status,200);
assert.equal(order.status,'paid');assert.equal((await send(v)).status,200);
env.RAZORPAY_KEY_ID='rzp_live_test';assert.equal((await send(a)).status,503);
console.log('Mock payment flow passed including captured status, callback, webhook, owner isolation, cart validation and live gate');
})();
