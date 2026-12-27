const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../dist/commerce.js'),'utf8');
const pause=()=>new Promise(ok=>setTimeout(ok,8));
const user={id:'test',email:'test@example.invalid',email_confirmed_at:'today'};
const product={id:'19-0',price:4650,name:'Mixer',src:'test.webp'};
let store={},last,calls=[],step='verify';
function make(search=''){
 let buttons={},ctx;
 const $=id=>buttons[id];
 const form=()=>({value:'',dataset:{},classList:{add(){},remove(){}},reportValidity:()=>true,querySelectorAll:()=>[],isConnected:true,focus(){}});
 buttons.account=form();
 const auth={onAuthStateChange(){},getSession:async()=>({data:{}}),signInWithOtp:async p=>{calls.push(p);return{}},
 verifyOtp:async p=>p.token==='12345678'&&p.type==='email'?{data:{user}}:{error:Error('Invalid OTP')},
 updateUser:async p=>{calls.push(p);return {data:{user}}},signInWithPassword:async p=>{calls.push(p);return{data:{user}}},
 exchangeCodeForSession:async code=>code==='valid'?{data:{user}}:{error:Error('Link')}};
 ctx={setTimeout,setInterval:()=>0,clearInterval,URLSearchParams,location:{search,protocol:'https:',origin:'https://store.example.invalid'},history:{replaceState(){}},
 localStorage:{setItem:(k,v)=>store[k]=v,getItem:k=>store[k],removeItem:k=>delete store[k]},
 window:{sugunaClient:{auth,rpc:async(name,args)=>{assert.equal(name,'suguna_signin_step');assert.equal(args.address,user.email);return {data:step}},functions:{invoke:async()=>({data:{ready:false}})},from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{items:{}}})})}),upsert:async d=>{last=d;return {}}})}},
 $,view:'',cart:{},panel:{open:true},item:id=>id==='19-0'?product:null,update(){},icon:()=>'',money:String,listLine:()=>'',show:(type,title,html)=>{
  ctx.view=type;ctx.title=title;ctx.html=html;buttons={account:buttons.account};
  for(let m of html.matchAll(/id="([^"]+)"/g))buttons[m[1]]=form()
 }};
 vm.runInNewContext(source+';this.shop=commerce;',ctx);return ctx
}
async function submit(x){x.$('signForm').onsubmit({preventDefault(){}});await pause()}
(async()=>{
 let x=make();x.shop.action(product,2,false);assert.equal(x.$('pass'),undefined);x.$('email').value=user.email.toUpperCase();await submit(x);assert.equal(x.title,'Check your email');assert.equal(calls[0].options.emailRedirectTo,'https://store.example.invalid/');assert.equal(calls[0].email,user.email);
 x.$('otp').value='999999';await submit(x);assert.match(x.$('authMsg').textContent,/invalid/);
 x.$('otp').value='12345678';await submit(x);assert.equal(x.title,'Set your password');
 x.$('pass').value='test-only-1';await submit(x);assert.equal(x.view,'cart');assert.equal(last.items['19-0'],2);
 step='password';calls=[];x=make();x.shop.action(product,3,true);x.$('email').value=user.email;await submit(x);
 assert.equal(x.title,'Welcome back');assert.equal(calls.length,0);assert.equal(x.$('otp'),undefined);x.$('pass').value='example-only';await submit(x);
 assert.equal(x.view,'checkout');assert.match(x.html,/pickup/);assert.match(x.html,/13950/);
 assert.equal(calls.length,1);assert.equal(calls[0].password,'example-only');
 x=make();x.shop.action(product,1,true);x.$('email').value=user.email;await submit(x);x.$('sendEmail').onclick();await pause();assert.equal(calls[1].options.shouldCreateUser,false);
 step='limited';calls=[];x=make();x.shop.action(product,1,true);x.$('email').value=user.email;await submit(x);assert.match(x.$('authMsg').textContent,/Too many/);assert.equal(calls.length,0);
 step='verify';x=make();x.shop.action(product,4,true);x.$('email').value=user.email;await submit(x);
 x=make('?code=valid');await pause();assert.equal(x.title,'Set your password');x.$('pass').value='test-only-2';await submit(x);assert.equal(x.view,'checkout');assert.match(x.html,/18600/);
 x=make('?code=bad');await pause();assert.match(x.$('authMsg').textContent,/expired/);
 x=make('?signin=1&order=test-order');await pause();
 assert.equal(x.view,'login');
 let target,token;
 x.location.replace=url=>target=url;
 x.sessionStorage={setItem:(k,v)=>{assert.equal(k,'sugunaStaff');token=v}};
 x.window.sugunaClient.functions.invoke=async(_, {body})=>{
   if(body.password!=='fixture')return {error:{context:{json:async()=>({error:'Check admin credentials'})}}};
   if(body.action==='admin-start')return {data:{sent:true}};
   assert.equal(body.action,'admin-verify');assert.equal(body.code,'123456');
   return {data:{token:'test-session'}}
 };
 x.$('email').value='Suguna@admin.com';await submit(x);
 assert.equal(x.title,'Welcome back');assert.equal(x.$('sendEmail').hidden,true);
 x.$('pass').value='wrong';await submit(x);assert.match(x.$('authMsg').textContent,/Check admin/);
 x.$('pass').value='fixture';await submit(x);assert.equal(x.title,'Check your email');assert.equal(target,undefined);
 x.$('otp').value='123456';await submit(x);
 assert.equal(token,'test-session');assert.equal(target,'/admin.html?order=test-order');
 console.log('PASS shared admin sign-in, wrong password, owner code and order link');
 console.log('PASS email code, invalid code, set password, saved cart, password login, checkout, same-browser link, quantity, expired link')
})().catch(e=>{console.error(e);process.exit(1)})
