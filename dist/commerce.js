'use strict';
const commerce=(()=>{
 let customer=null,client=null,loading=null,writes=Promise.resolve(),timer,authRound=0;
 function loadScript(src){
   return new Promise((ok,fail)=>{
    const tag=document.createElement('script');tag.src=src;tag.async=true;tag.onload=ok;
    tag.onerror=()=>{tag.remove();fail(new Error('Network unavailable. Try again.'))};
    document.head.append(tag)
   })
 }
 function resetCustomer(){
   customer=null;cart={};update();$('account').classList.remove('marked')
 }
 async function connect(){
   if(!loading)loading=(async()=>{
     if(!window.sugunaClient)await loadScript('auth-sdk.js');
     client=window.sugunaClient;
     client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT')resetCustomer()});
     const {data}=await client.auth.getSession();
     if(data.session?.user?.email_confirmed_at&&data.session.user.user_metadata?.suguna_password)await activate(data.session.user)
   })().catch(err=>{loading=null;throw err});
   return loading
 }
 function errorText(err){
   const message=err?.message||'';
   if(err?.code==='email_address_not_authorized'||/not authorized|sending.*email|sending.*magic link/i.test(message))return 'Email delivery is unavailable for this address. Please contact Suguna or use your existing password.';
   if(/same password|different from the old/i.test(message))return 'Please choose a different password.';
   if(/provider|signups not allowed|disabled|not enabled/i.test(message))return 'Email sign-in is unavailable. Please try again later.';
   if(/rate|too many|seconds/i.test(message))return 'Please wait a minute before trying again.';
   if(/weak|password should/i.test(message))return 'Choose a stronger password with at least 8 characters.';
   if(/otp|expired|token/i.test(message))return 'That code is invalid or expired. Request a new code.';
   if(/invalid.*credentials|invalid.*login|not confirmed/i.test(message))return 'Check your password or choose Forgot password.';
   return 'Could not connect. Check your network and try again.'
 }
 async function activate(user){
   if(!user?.email_confirmed_at||!user.email)throw new Error('Email not confirmed');
   const {data,error}=await client.from('carts').select('items').eq('user_id',user.id).maybeSingle();
   if(error)throw error;
   const result={};
   for(const [k,v] of Object.entries(data?.items||{}))if(item(k)&&Number.isInteger(v)&&v>=1&&v<=99)result[k]=v;
   customer=user;cart=result;update();$('account').classList.add('marked')
 }
 function save(){
   if(!customer)return;
   const id=customer.id,items={...cart};
   writes=writes.catch(()=>{}).then(async()=>{
    if(customer?.id!==id)return;
    const {error}=await client.from('carts').upsert({user_id:id,items,updated_at:new Date().toISOString()});
    if(error)throw error
   });
   writes.catch(()=>{if(view==='cart'&&$('syncMsg'))$('syncMsg').textContent='Cart not synced. Check your connection and try again.'})
 }
 function login(next,product,qty=1,initial='start',address='',notice=''){
   const round=++authRound;
   let staffPassword='',email=address,retry=0,recovering=false;
   const active=()=>round===authRound&&panel.open&&view==='login';
   const pending=product?'<div class="intent"><img alt="" src="'+product.src+'"><div><strong>'+product.name+'</strong><p>'+qty+' × '+money(product.price)+'</p></div></div>':'';
   function stage(name){
     clearInterval(timer);
     const otp=name==='otp',password=name==='password',start=name==='start';
     const returning=name==='returning',staff=!start&&email==='suguna@admin.com';
     if(start)staffPassword='';
     const title=start?'Sign in':returning?'Welcome back':otp?'Check your email':'Set your password';
     const note=staff&&otp?'Enter the code sent to the store owner’s inbox.':start?'Enter your email to continue shopping.':returning?'Enter your password to sign in.':otp?'Enter the code from your email. If you received a link, open it in this browser.':'Use this password with your email on future visits.';
     const pass='<label>Password<input id="pass" type="password" autocomplete="'+(password?'new-password':'current-password')+'" required '+(password?'minlength="8"':'')+' maxlength="128" placeholder="'+(password?'At least 8 characters':'Your password')+'"></label>';
     show('login',title,'<form id="signForm" class="signForm">'+pending+'<p>'+note+'</p>'+
       (start?'<label>Email address<input type="email" id="email" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="254" required placeholder="you@example.com"></label>':
       '<strong id="emailLabel" style="overflow-wrap:anywhere"></strong>'+(otp?'<label>Email code<input autocomplete="one-time-code" inputmode="numeric" id="otp" required pattern="[0-9]{6,10}" maxlength="10" placeholder="Code from your email"></label>':pass))+
       '<div id="authMsg" class="feedback" role="status"></div><button class="primary wide" type="submit">'+(start?'Continue':returning?'Sign in':otp?'Verify code':'Save & continue')+'</button>'+
       (otp||returning?'<button class="secondary wide" type="button" id="sendEmail">'+(otp?'Resend email':'Forgot password?')+'</button><button type="button" id="editEmail" class="wide">Change email</button>':'')+'</form>');
     const form=$('signForm'),msg=$('authMsg'),sendButton=$('sendEmail');
     if(staff&&returning&&sendButton)sendButton.hidden=true;
     if(start)$('email').value=email;else $('emailLabel').textContent=email;
     msg.textContent=notice;notice='';
     const cooldown=()=>{
       if(!otp||!sendButton)return;
       const t=Math.ceil((retry-Date.now())/1000);
       sendButton.disabled=!!form.dataset.busy||t>0;
       sendButton.textContent=t>0?'Resend in '+t+'s':'Resend email';
       if(t<=0||!sendButton.isConnected)clearInterval(timer)
     };
     if(otp){timer=setInterval(cooldown,1000);cooldown()}
     if(otp||returning)$('editEmail').onclick=()=>stage('start');
     async function submit(send){
       if(form.dataset.busy)return;
       if(start){
         if(!form.reportValidity())return;
         email=$('email').value.trim().toLowerCase();
         if(email==='suguna@admin.com'){stage('returning');return}
         recovering=false
       }
       const value=$('pass')?.value,code=$('otp')?.value;
       form.dataset.busy='yes';for(const b of form.querySelectorAll('button'))b.disabled=true;
       msg.textContent=send?'Requesting verification email…':'Checking…';
       try{
         await connect();if(!active())return;
         if(staff){
           const verify=otp&&!send;
           const {data,error}=await client.functions.invoke('suguna-pay',{body:{
             action:verify?'admin-verify':'admin-start',email,password:otp?staffPassword:value,
             ...(verify?{code:code.trim()}:{})
           }});
           if(!active()||!form.isConnected)return;
           if(error){
             let reason;
             try{reason=(await error.context.json()).error}catch{}
             msg.textContent=reason||'Sign-in failed. Please try again.';
             return
           }
           if(verify&&data?.token){
             staffPassword='';
             sessionStorage.setItem('sugunaStaff',data.token);
             location.replace('/admin.html'+(requestedOrder?'?order='+encodeURIComponent(requestedOrder):''));
             return
           }
           if(!verify&&data?.sent){
             if(!otp)staffPassword=value;
             retry=Date.now()+60000;
             stage('otp');return
           }
           throw Error('Sign-in unavailable')
         }
         if(start){
           const {data:step,error}=await client.rpc('suguna_signin_step',{address:email});
           if(!active()||!form.isConnected)return;
           if(error)throw error;
           if(step==='password'){stage('returning');return}
           if(step==='limited'){msg.textContent='Too many requests. Please wait a minute.';return}
           if(step==='invalid'){msg.textContent='Enter a valid email address.';return}
           if(step!=='verify')throw Error('Sign-in unavailable');
           send=true;
         }
         if(send){
           if(returning)recovering=true;
           msg.textContent='Requesting verification email…';
           const emailRedirectTo=location.protocol==='https:'?location.origin+'/':'https://suguna-erode.novelwalrus4.chatgpt.site/';
           const {error}=await client.auth.signInWithOtp({email,options:{shouldCreateUser:!recovering,emailRedirectTo}});
           if(error)throw error;
           retry=Date.now()+60000;
           try{localStorage.setItem('suguna-intent',JSON.stringify({expires:Date.now()+3600000,product:product?.id,qty,goal:next.goal||'account'}))}catch{}
           if(active())stage('otp');return
         }
         if(otp){
           const {data,error}=await client.auth.verifyOtp({email,token:code,type:'email'});
           if(error)throw error;
           if(!data.user?.email_confirmed_at)throw Error('Email not confirmed');
           if(active())stage('password');return
         }
         const {data,error}=password?await client.auth.updateUser({password:value,data:{suguna_password:true}}):await client.auth.signInWithPassword({email,password:value});
         if(error)throw error;
         try{localStorage.removeItem('suguna-intent')}catch{}
         await activate(data.user);if(active())next()
       }catch(err){msg.textContent=errorText(err)}
       finally{delete form.dataset.busy;for(const b of form.querySelectorAll('button'))b.disabled=false;if(form.isConnected)cooldown()}
     }
     form.onsubmit=e=>{e.preventDefault();submit(false)};
     if(sendButton)sendButton.onclick=()=>submit(true)
   }
   stage(initial);connect().catch(()=>{})
 }
 async function completeLink(code){
   history.replaceState(null,'',location.pathname);
   try{
     await connect();
     const {data,error}=await client.auth.exchangeCodeForSession(code);
     if(error||!data.user?.email_confirmed_at)throw Error('Invalid link');
     let intent;
     try{intent=JSON.parse(localStorage.getItem('suguna-intent'));localStorage.removeItem('suguna-intent')}catch{}
     if(!intent||intent.expires<Date.now())intent={};
     const p=item(intent.product),qty=Number.isInteger(intent.qty)&&intent.qty>0&&intent.qty<=99?intent.qty:1;
     const resume=p?()=>action(p,qty,intent.goal==='buy'):intent.goal==='cart'?cartView:account;
     login(resume,p,qty,'password',data.user.email)
   }catch{login(account,null,1,'start','','This link has expired or was opened in another browser. Request a new email here.')}
 }

 async function requireLogin(next,p,n){
   if(!customer&&localStorageAvailable())try{await connect()}catch{}
   if(!customer){if(next===cartView)next.goal="cart";login(next,p,n);return}
   next()
 }
 function localStorageAvailable(){try{return !!localStorage.getItem('suguna-session')}catch{return false}}
 function cartView(notice=''){
   const list=Object.keys(cart).map(item),total=list.reduce((sum,p)=>sum+cart[p.id]*p.price,0);
   show('cart','Your cart',list.length?'<p class="note" id="syncMsg">'+(notice||'Free delivery in Erode district')+'</p>'+list.map(p=>listLine(p,'cart')).join('')+'<div class="summary totals"><b>Subtotal</b><b>'+money(total)+'</b></div><button class="wide primary" id="checkout">Checkout '+icon('right')+'</button><button class="wide secondary" id="continue">Continue shopping</button>':empty('bag','Your cart is empty','Choose items from the showroom or catalog.'));
   if(list.length){$('continue').onclick=()=>panel.close();$('checkout').onclick=()=>review({...cart},true)}
 }
 function action(p,n,buy){
   const finish=()=>{
    if(buy){review({[p.id]:n},false);return}
    if((cart[p.id]||0)+n>99){cartView('Maximum quantity is 99 per item.');return}
    cart[p.id]=(cart[p.id]||0)+n;update();save();cartView()
   };finish.goal=buy?"buy":"add";requireLogin(finish,p,n)
 }
 async function api(body){
   const {data,error}=await client.functions.invoke('suguna-pay',{body});
   if(error){let reason;try{reason=(await error.context.json()).error}catch{}throw new Error(reason||'Payment service unavailable. Check your orders before retrying.')}
   return data
 }
 async function review(items,fromCart,saved){
   const list=Object.keys(items).map(item),total=list.reduce((sum,p)=>sum+items[p.id]*p.price,0);
   if(!total)return cartView();
   show('checkout','Review order','<small class="category">Home delivery</small><h3>Order summary</h3>'+list.map(p=>'<div class="line"><img alt="" src="'+p.src+'"><span class="info">'+items[p.id]+' × '+p.name+'</span><b>'+money(items[p.id]*p.price)+'</b></div>').join('')+'<div class="summary totals"><b>Pay now</b><b>'+money(total)+'</b></div><form id="deliveryForm" class="signForm delivery"><label>Full name<input required name="name" minlength="2" maxlength="80" autocomplete="name"></label><label>Mobile number<div class="dial"><b>+91</b><input id="pickup" type="tel" autocomplete="tel-national" inputmode="tel" required maxlength="17" placeholder="10-digit number"></div></label><label>PIN code<input name="pin" id="pin" autocomplete="postal-code" required maxlength="6" pattern="[1-9][0-9]{5}" inputmode="numeric" placeholder="6-digit PIN"></label><label>District &amp; state<select name="area" id="area" required><option value="">Enter PIN first</option></select></label><p id="deliveryNote" role="status">Free in Erode district. Elsewhere, courier charges are separate and confirmed before dispatch.</p><label>House number, building &amp; street<input name="street" required minlength="5" maxlength="180" autocomplete="address-line1"></label><label>Area or village<input name="locality" required minlength="2" maxlength="100" autocomplete="address-line2"></label><label>Town or city<input name="city" required minlength="2" maxlength="80" autocomplete="address-level2"></label></form><p id="payNote" class="note" role="status">Checking payment availability…</p><button id="pay" class="wide primary" disabled>Pay with Razorpay</button><button id="edit" class="wide secondary">'+(fromCart?'Edit cart':'Back to product')+'</button>');
   const button=$('pay'),note=$('payNote');
   $('edit').onclick=()=>fromCart?cartView():showProduct(list[0],items[list[0].id]);
   try{
    const config=await api({action:'status'});
    const form=$('deliveryForm'),pin=$('pin'),area=$('area'),deliveryNote=$('deliveryNote');
   const showFee=()=>{deliveryNote.textContent=!area.value?'Select your district.':area.value==='Erode, Tamil Nadu'?'Free delivery · Erode district':'Courier delivery · Shipping is not included in this payment. Suguna will confirm the separate fee with you before dispatch.'};
   let directory;
   function lookup(){
    area.replaceChildren(new Option('Select district',''));
    const choices=directory?.pins[pin.value]||[];
    for(const i of choices)area.add(new Option(directory.areas[i],directory.areas[i]));
    if(choices.length===1)area.selectedIndex=1;
    if(!choices.length)deliveryNote.textContent=pin.value.length===6?'PIN not found. Check all six digits.':'Enter a six-digit Indian PIN.';
    else showFee()
   }
   pin.oninput=lookup;area.onchange=showFee;
   if(!config.ready){note.textContent='Online payments are not enabled yet. No payment has been taken.';return}
   try{directory=await (await fetch('pins.json')).json()}catch{note.textContent='PIN directory unavailable. Reopen checkout to retry.';return}
   if(saved)for(const [k,v] of Object.entries(saved))if(form.elements.namedItem(k))form.elements.namedItem(k).value=v;
   lookup();if(saved){area.value=saved.area;showFee();$('pickup').value=saved.phone}
   form.onsubmit=e=>{e.preventDefault();button.click()};
    note.textContent=config.test?'Test checkout · No real payment will be taken.':'Secure checkout via Razorpay.';
    button.disabled=false;
    button.onclick=async()=>{
     if(!form.reportValidity())return;
     const delivery=Object.fromEntries(new FormData(form));delete delivery[''];
     for(const field of ['name','city','locality','street']){delivery[field]=delivery[field].trim();if(!/[\p{L}]/u.test(delivery[field])||delivery[field].length<(field==='street'?5:2)||/[<>]/.test(delivery[field])){note.textContent='Check your delivery details.';form.elements[field].focus();return}}
     const pickup=$('pickup');
     saved={...delivery,phone:pickup.value};
     let digits=pickup.value.replace(/[ ()-]/g,'').replace(/^(?:[+]91|91|0)(?=[6-9][0-9]{9}$)/,'');
     if(!/^[6-9][0-9]{9}$/.test(digits)){note.textContent='Enter your 10-digit mobile number for pickup.';pickup.focus();return}
     const pickupPhone='+91'+digits;
     button.disabled=true;note.textContent='Preparing secure checkout…';
     try{
      if(!window.Razorpay)await loadScript('https://checkout.razorpay.com/v1/checkout.js');
      if(!button.isConnected)return;
      const order=await api({action:'create',items,delivery,pickupPhone,expectedAmount:total*100});
      if(!button.isConnected)return;
      let verifying=false;
      const gateway=new window.Razorpay({key:order.key,order_id:order.orderId,amount:order.amount,currency:'INR',name:'Suguna Home Appliances',description:'Suguna home delivery',prefill:{email:customer.email,contact:pickupPhone},theme:{color:'#00685f'},
       modal:{ondismiss:()=>{if(!verifying)review(items,fromCart,saved)}},
       handler:async result=>{
        verifying=true;show('payment','Checking payment','<p class="note">Confirming payment with the store…</p>');
        try{
         const confirmation=await api({action:'verify',razorpay_order_id:result.razorpay_order_id,razorpay_payment_id:result.razorpay_payment_id,razorpay_signature:result.razorpay_signature});
         if(!confirmation.paid)throw Error();
         if(fromCart){for(const [id,n] of Object.entries(items)){if(cart[id]>n)cart[id]-=n;else delete cart[id]}update();save()}
         show('complete',confirmation.test?'Test payment confirmed':'Payment confirmed','<div class="empty">'+icon('check')+'<h3>'+money(total)+'</h3><p>'+(confirmation.test?'No real charge or delivery.':'View your delivery status in My account.')+'</p><button class="primary" id="done">View orders</button></div>');
         $('done').onclick=account
        }catch{show('payment','Check your orders','<p>We could not confirm payment. Check your order status before paying again.</p><button id="history" class="wide primary">View orders</button>');$('history').onclick=account}
       }
      });
      panel.close();gateway.open()
     }catch(err){if(!panel.open){review(items,fromCart,saved);return}note.textContent=err.message;button.disabled=false}
    }
   }catch(err){note.textContent=err.message}
 }
 async function account(){
   if(!customer)return requireLogin(account);
   show('account','My account','<small class="category">Verified email</small><h3 id="verifiedEmail" style="overflow-wrap:anywhere"></h3><button class="secondary wide" id="logout">Sign out</button><h3 class="historyTitle">Recent orders</h3><div id="orders">Loading orders…</div>');
   $('verifiedEmail').textContent=customer.email;
   $('logout').onclick=async()=>{await writes.catch(()=>{});await client.auth.signOut({scope:'local'});resetCustomer();panel.close()};
   const history=$('orders');
   const {data,error}=await client.from('orders').select('amount,status,created_at,items,test_mode,razorpay_order_id,delivery,fulfillment,courier_fee').order('created_at',{ascending:false}).limit(20);
   history.textContent=error?'Could not load orders.':data.length?'':'No orders yet.';
   for(const row of data||[]){
    const line=document.createElement('p');line.className='orderRow';
    line.textContent=(row.test_mode?'Test · ':'')+new Date(row.created_at).toLocaleDateString('en-IN')+' · '+money(row.amount/100)+' · '+row.status+'\n'+row.items.map(i=>i.qty+' × '+(item(i.sku)?.name||i.sku)).join(', ')+'\n'+row.razorpay_order_id;
    if(row.delivery){const d=row.delivery;line.textContent+='\n'+[d.name,d.street,d.locality,d.city,d.area,d.pin].join(', ')+'\n'+(d.method==='free'?'Free delivery':row.courier_fee==null?'Courier charge to be confirmed':'Courier due separately '+money(row.courier_fee/100))+' · '+row.fulfillment}
    history.append(line)
   }
 }
 $('account').onclick=()=>requireLogin(account);
 const callback=new URLSearchParams(location.search);
 const requestedOrder=callback.get('order');
 if(callback.get('signin')==='1')setTimeout(()=>login(account),0);
 else if(callback.get('code'))setTimeout(()=>completeLink(callback.get('code')),0);
 else if(localStorageAvailable())connect().catch(()=>{});
 return {action,save,cart:()=>requireLogin(cartView),account};
})();
