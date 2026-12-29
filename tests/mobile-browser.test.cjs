// Real Chromium viewport tests against the local application and a synthetic
// Supabase client. No credentials or requests to production data are allowed.
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),artifacts=path.join(root,'qa-artifacts');
fs.mkdirSync(artifacts,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 let name=decodeURIComponent(url.pathname);
 if(['/','/login','/signup','/dashboard','/home'].includes(name))name='/index.html';
 let f=path.resolve(root,'.'+name);
 if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 try {if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');const data=fs.readFileSync(f);res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(data)}catch{res.writeHead(404).end('Missing fixture')}
});
const today='2025-01-01T00:00:00Z';
function fakeSupabase(role){
 const user={id:'00000000-0000-4000-8000-000000000001',email:'qa@example.invalid',created_at:today};
 const owner={id:'00000000-0000-4000-8000-000000000002',full_name:'Example Creator',role:'user',created_at:today};
 const profile={id:user.id,full_name:'Test Creator',role:role.startsWith('admin')?'admin':'user',created_at:today};
 const post={id:'00000000-0000-4000-8000-000000000003',created_by:owner.id,title:'QA sample photo',description:'A synthetic fixture photo for navigation tests.',status:'published',media_type:'image',storage_path:'qa/photo.jpg',reward_amount:0.5,currency:'USD',created_at:today};
 const session=role.startsWith('guest')?null:{user,access_token:'qa-fixture-not-a-real-token'};
 const notice=role==='member-interaction'?[{id:'qa-notification',user_id:user.id,title:'QA notice',body:'Synthetic notification',created_at:today,read_at:null,target_page:'videos'}]:[];
 const earnings=role==='funded'?[{id:'qa-earning',user_id:user.id,amount:10,status:'available',currency:'USD',description:'Synthetic reward',created_at:today}]:[];
 return `
 const user=${JSON.stringify(user)},profile=${JSON.stringify(profile)},owner=${JSON.stringify(owner)},post=${JSON.stringify(post)},session=${JSON.stringify(session)};
 const tableData={profiles:[profile,owner],reference_videos:[post],earnings:${JSON.stringify(earnings)},submissions:[],withdrawal_requests:[],inbox_threads:[],inbox_messages:[],user_notifications:${JSON.stringify(notice)},user_follows:[],video_history:[],profile_saved_videos:[]};
 function query(table){
   let rows=(tableData[table]||[]).slice(),head=false,single=false,count=false,readUpdate=null;
   const q={
     select(_c,o){head=!!o?.head;count=!!o?.count;return q},
     eq(k,v){rows=rows.filter(x=>x[k]===v);return q},in(k,v){rows=rows.filter(x=>v.includes(x[k]));return q},
     neq(k,v){rows=rows.filter(x=>x[k]!==v);return q},is(k,v){rows=rows.filter(x=>(x[k]??null)===v);return q},gte(){return q},order(){return q},limit(n){rows=rows.slice(0,n);return q},
     range(a,b){rows=rows.slice(a,b+1);return q},maybeSingle(){single=true;return q},single(){single=true;return q},
     upsert(row){if(table==='video_history')tableData.video_history=[row];return q},
     insert(){throw Error('Writes blocked in synthetic browser test')},update(data){if(!['user_notifications','inbox_messages'].includes(table)||Object.keys(data).some(k=>k!=='read_at'))throw Error('Writes blocked in synthetic browser test');readUpdate=data;return q},delete(){throw Error('Writes blocked in synthetic browser test')},
     then(resolve,reject){if(readUpdate)for(const row of rows)Object.assign(row,readUpdate);return Promise.resolve({data:head?null:single?(rows[0]||null):rows,error:null,count:count?rows.length:null}).then(resolve,reject)}
   };return q;
 }
 export function createClient(){return {
   auth:{getSession:async()=>({data:{session},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
   from:query,
   rpc:async(name)=>({error:null,data:name==='richgo_wallet_currency'?'USD':name==='richgo_public_creators'?[{creator_id:owner.id,display_name:owner.full_name,total_earned:1,follower_count:1}]:name==='richgo_home_live_cards'?{}:[]}),
   storage:{from(){return {createSignedUrl:async()=>({data:{signedUrl:'/assets/icon-512.png'},error:null}),createSignedUrls:async(paths)=>({data:paths.map(path=>({path,signedUrl:'/assets/icon-512.png'})),error:null})}}}
 };}
 `;
}
async function context(browser,viewport,role){
 const c=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:viewport.width<600,hasTouch:viewport.width<600,serviceWorkers:'block'});
 // Block all real third-party calls (including CDN and Supabase). Only the
 // exact frontend dependency is substituted with our synthetic local client.
 await c.route('https://**/*',route=>route.request().url().includes('@supabase/supabase-js@2.57.4/+esm')?route.fulfill({contentType:'text/javascript',body:fakeSupabase(role),headers:{'Access-Control-Allow-Origin':'*'}}):route.abort());
 return c;
}
async function sizeCheck(page,label,results){
 const dims=await page.evaluate(()=>({width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight}));
 await page.screenshot({path:path.join(artifacts,label+'.png'),fullPage:true});
 results.push({label,...dims,overflow:dims.documentWidth>dims.width+1});
 if(dims.documentWidth>dims.width+1)console.warn(label+' global horizontal overflow '+JSON.stringify(dims));
}
async function roleTest(browser,viewport,role,results,run){
 const c=await context(browser,viewport,role),page=await c.newPage(),errors=[];
 page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));
 try{await run(page,errors);}
 catch(e){const label=viewport.width+'-'+role+'-failure';const failure={label,error:e.message,pageErrors:errors};results.push(failure);console.error(JSON.stringify(failure));await page.screenshot({path:path.join(artifacts,label+'.png'),fullPage:true}).catch(()=>{});}
 finally{await c.close();}
}
(async()=>{
 let browser,results=[];
 try{
  await new Promise(resolve=>server.listen(4173,'127.0.0.1',resolve));
  const launchOpts={headless:true,args:['--no-sandbox']};if(process.env.QA_CHROME)launchOpts.executablePath=process.env.QA_CHROME;
  browser=await chromium.launch(launchOpts);
  const base='http://127.0.0.1:4173';
  for(const width of [320,360,390,412,768,1440]){
   const viewport={width,height:({320:568,360:640,390:844,412:915,768:1024,1440:900})[width]};
   await roleTest(browser,viewport,'guest',results,async(p,errors)=>{
   await p.goto(base+'/');await p.getByRole('heading',{name:'Welcome back'}).waitFor();
   await sizeCheck(p,width+'-signin',results);
   const forgot=p.getByRole('button',{name:'Forgot password?'});assert.ok(await forgot.isVisible());
   if(width<600){const box=await forgot.boundingBox();assert.ok(box.height>=44,'Mobile forgot button target <44px: '+box.height);}
   await p.getByRole('button',{name:'Create account',exact:true}).click();
   await p.getByRole('heading',{name:'Create your account'}).waitFor();await sizeCheck(p,width+'-signup',results);
   await p.getByRole('button',{name:'Sign in',exact:true}).click();await forgot.click();
   await p.getByRole('heading',{name:'Reset your password'}).waitFor();await sizeCheck(p,width+'-forgot',results);
   assert.deepEqual(errors,[],'guest JS errors');});
   // Test real application navigation using synthetic member API responses.
   await roleTest(browser,viewport,'member',results,async(m,mErrors)=>{
   await m.goto(base+'/');await m.getByRole('button',{name:'Home',exact:true}).waitFor();
   await m.getByText('QA sample photo',{exact:true}).first().waitFor();
   await sizeCheck(m,width+'-home',results);
   await m.locator('[data-action="open-video"]').first().click();
   await m.getByRole('button',{name:'Back to previous page'}).waitFor();
   await sizeCheck(m,width+'-detail',results);
   const back=m.getByRole('button',{name:'Back to previous page'});
   assert.ok((await back.boundingBox()).height>=44,'detail back is too small');
   await back.click();await m.getByRole('button',{name:'Home',exact:true}).waitFor();
   await m.reload();await m.getByRole('button',{name:'Home',exact:true}).waitFor();
   assert.equal(await m.getByRole('button',{name:'Back to previous page'}).count(),0,'Reload reopened closed detail');
   for(const [name,selector] of [['Discover','.rg-rewards-page'],['Profile','.rich-profile-page'],['Chat','.inbox-dock']]){
     await m.getByRole('button',{name,exact:true}).click();await m.locator(selector).waitFor();await sizeCheck(m,width+'-'+name.toLowerCase(),results);
   }
   await m.getByRole('button',{name:'Profile',exact:true}).click();
   await m.locator('[data-action="open-profile-settings"]').click();await m.getByRole('heading',{name:'Settings'}).waitFor();await sizeCheck(m,width+'-settings',results);
   await m.getByRole('button',{name:'Open wallet',exact:true}).click();await m.locator('.wallet-page').waitFor();await sizeCheck(m,width+'-wallet',results);
   assert.ok(await m.getByRole('button',{name:'Withdraw',exact:true}).isDisabled(),'Zero balance withdrawal enabled');
   assert.deepEqual(mErrors,[],'member JS errors');});
   await roleTest(browser,viewport,'admin',results,async(a,aErrors)=>{
   await a.goto(base+'/');await a.getByRole('button',{name:'Dashboard',exact:true}).waitFor();await a.getByText('Needs your attention',{exact:true}).waitFor();
   await sizeCheck(a,width+'-admin-dashboard',results);
   await a.getByRole('button',{name:'Create',exact:true}).click();
   await a.getByText('Upload a video',{exact:true}).waitFor();
   await sizeCheck(a,width+'-admin-create',results);
   await a.keyboard.press('Escape');assert.equal(await a.getByRole('dialog').count(),0,'Escape did not close admin modal');
   assert.deepEqual(aErrors,[],'admin JS errors');});
  }
  // Focused interaction tests on representative phone, tablet, and desktop.
  for(const width of [390,768,1440]){
   const viewport={width,height:({390:844,768:1024,1440:900})[width]};
   await roleTest(browser,viewport,'guest-interaction',results,async(p,errors)=>{
     await p.goto(base+'/signup');await p.getByRole('heading',{name:'Create your account'}).waitFor();
     const password=p.locator('input[name="password"]');const toggle=p.getByRole('button',{name:'Show password'}).first();
     await toggle.click();assert.equal(await password.getAttribute('type'),'text');
     await p.getByRole('button',{name:'Hide password'}).first().click();assert.equal(await password.getAttribute('type'),'password');
     assert.equal(await p.locator('#auth-form').evaluate(e=>e.checkValidity()),false);
     for(const [route,title] of [['help','Help & support'],['privacy','Privacy Policy'],['terms','Terms of Service']]){
       const res=await p.goto(base+'/'+route+'/');assert.equal(res.status(),200);await p.getByRole('heading',{name:title,exact:true}).waitFor();await sizeCheck(p,width+'-public-'+route,results);
     }
     assert.deepEqual(errors,[],'public interaction errors');
   });
   await roleTest(browser,viewport,'member-interaction',results,async(m,mErrors)=>{
     await m.goto(base+'/');await m.getByText('QA sample photo',{exact:true}).first().waitFor();
     for(const name of ['Latest','Top rewards','Images','Videos','For you']){
       const tab=m.getByRole('tab',{name,exact:true});await tab.click();assert.equal(await tab.getAttribute('aria-selected'),'true',name+' tab not selected');
     }
     await m.locator('[data-action="focus-search"]').click();const search=m.locator('#video-search');await search.fill('QA sample');
     await m.getByText('QA sample photo',{exact:true}).first().waitFor();await sizeCheck(m,width+'-search',results);
     await m.locator('[data-action="close-quick-search"]').click();await m.getByRole('button',{name:'Home',exact:true}).waitFor();
     await m.locator('[data-action="open-video"]').first().click();await m.getByRole('button',{name:'Recreate',exact:true}).click();
     await m.locator('#submission-form').waitFor();await sizeCheck(m,width+'-recreate-form',results);
     await m.locator('#submission-image-input').setInputFiles(path.join(root,'assets/icon-512.png'));
     await m.getByRole('button',{name:'Submit',exact:true}).waitFor();
     await m.waitForFunction(()=>!document.querySelector('[type="submit"][form="submission-form"]')?.disabled);
     await sizeCheck(m,width+'-recreate-photo-selected',results);
     await m.getByRole('button',{name:'Back to previous page'}).click();
     await m.getByRole('button',{name:'Create',exact:true}).click();await m.getByRole('heading',{name:'Create',exact:true}).waitFor();
     await sizeCheck(m,width+'-creator-studio',results);await m.keyboard.press('Escape');
     await m.getByRole('button',{name:'Profile',exact:true}).click();
     for(const tab of ['videos','created','saved','recent','stories']){
       const button=m.locator('[data-action="profile-tab"][data-tab="'+tab+'"]');await button.click();assert.equal(await button.getAttribute('aria-pressed'),'true');
     }
     await m.locator('[data-action="open-profile-settings"]').click();const reduce=m.getByRole('switch',{name:'Reduce motion'});
     const before=await reduce.getAttribute('aria-checked');await reduce.click();assert.notEqual(await reduce.getAttribute('aria-checked'),before);await reduce.click();
     await m.getByRole('button',{name:'Home',exact:true}).click();await m.locator('[data-page="notifications"]').click();
     await m.getByText('QA notice',{exact:true}).waitFor();await sizeCheck(m,width+'-notifications',results);
     assert.deepEqual(mErrors,[],'member interaction JS errors');
   });
   await roleTest(browser,viewport,'funded',results,async(m,errors)=>{
     await m.goto(base+'/');await m.getByRole('button',{name:'Profile',exact:true}).waitFor();await m.getByRole('button',{name:'Profile',exact:true}).click();
     await m.getByRole('button',{name:'Open wallet',exact:true}).first().click();await m.locator('#withdrawal-amount-form input[name="amount"]').waitFor();
     await m.locator('#withdrawal-amount-form input[name="amount"]').fill('2.00');
     const withdraw=m.getByRole('button',{name:'Withdraw',exact:true});assert.equal(await withdraw.isDisabled(),false);await withdraw.click();
     await m.getByRole('heading',{name:'Choose payment method'}).waitFor();
     assert.ok((await m.locator('[data-role="withdrawal-quote"]').innerText()).includes('190'));
     await sizeCheck(m,width+'-withdraw-bkash',results);
     for(const method of ['payoneer','swift']){
       await m.locator('label').filter({hasText:method==='payoneer'?'Payoneer':'SWIFT'}).first().click();
       assert.ok(await m.locator('input[name="payment_method"][value="'+method+'"]').isChecked());
       await m.locator('[data-role="withdrawal-fields"] textarea').waitFor();
       assert.ok((await m.locator('[data-role="withdrawal-quote"]').innerText()).includes('$2.00'));
       await sizeCheck(m,width+'-withdraw-'+method,results);
     }
     await m.keyboard.press('Escape');assert.equal(await m.getByRole('dialog').count(),0);
     assert.deepEqual(errors,[],'withdrawal interaction JS errors');
   });
   await roleTest(browser,viewport,'admin-interaction',results,async(a,errors)=>{
     await a.goto(base+'/');await a.getByText('Needs your attention',{exact:true}).waitFor();
     for(const [action,form] of [['open-upload-video','#video-form'],['open-upload-image','#image-task-form']]){
       await a.getByRole('button',{name:'Create',exact:true}).click();
       await a.locator('[data-action="'+action+'"]').click();await a.locator(form).waitFor();
       await sizeCheck(a,width+'-admin-'+action,results);await a.keyboard.press('Escape');assert.equal(await a.getByRole('dialog').count(),0);
     }
     await a.getByRole('button',{name:'Home',exact:true}).click();await a.locator('[data-action="open-feed-filters"]').click();await a.getByRole('dialog').waitFor();
     await sizeCheck(a,width+'-admin-feed-filters',results);await a.keyboard.press('Escape');
     assert.deepEqual(errors,[],'admin interaction JS errors');
   });
  }
  console.log(JSON.stringify(results,null,2));
  const failures=results.filter(x=>x.error||x.overflow);assert.equal(failures.length,0,'Mobile QA failures: '+JSON.stringify(failures));
 }finally{fs.writeFileSync(path.join(artifacts,'results.json'),JSON.stringify(results,null,2));if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
