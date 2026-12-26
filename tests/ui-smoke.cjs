const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const videoPath = path.join(os.tmpdir(),'richgo-ui-test.mp4');
fs.writeFileSync(videoPath, Buffer.from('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','base64'));
const output=path.resolve('ui-test-artifacts');fs.mkdirSync(output,{recursive:true});
const fixture=[
 {id:'1',title:'Published video reference',description:'A short example to recreate.',instructions:'Record your own version.',reward_amount:2,currency:'USD',status:'published',media_type:'video',storage_path:'1/reference.mp4',created_at:'2026-12-25T00:00:00Z'},
 {id:'2',title:'Hidden draft reference',description:'Not available yet',reward_amount:3,currency:'USD',status:'draft',media_type:'video',external_video_url:'https://example.com/video.mp4',created_at:'2026-12-25T00:00:00Z'},
 {id:'3',title:'Another published reference',description:'Practice task',reward_amount:1,currency:'USD',status:'published',media_type:'video',external_video_url:'https://example.com/video.mp4',created_at:'2026-12-24T00:00:00Z'},
 {id:'4',title:'Third published reference',description:'Community example',reward_amount:0,currency:'USD',status:'published',media_type:'video',created_at:'2026-12-23T00:00:00Z'}
];
const mock=`
export function createClient(){
const user={id:'tester',email:'tester@example.com'};
const session={user,access_token:'mock-token'};
const rows=JSON.parse(localStorage.getItem('fixtures')||'[]');
const role=localStorage.getItem('role')||'member';
window.mockRows=rows;
class Query {
 constructor(table){this.table=table;this.filters=[];this.operation='select';this.one=false}
 select(){return this} eq(k,v){this.filters.push(x=>x[k]===v);return this}
 order(){return this} limit(){return this} in(){return this} neq(){return this} is(){return this}
 maybeSingle(){this.one=true;return this} single(){this.one=true;return this}
 insert(v){this.operation='insert';this.payload=v;return this}
 update(v){this.operation='update';this.payload=v;return this}
 delete(){this.operation='delete';return this} upsert(){return this}
 then(resolve,reject){try{
 let data=this.table==='reference_videos'?rows:this.table==='profiles'?[{id:'tester',role,full_name:'Test Creator'}]:[];
 if(this.operation==='insert'){const rec={id:'mock-'+rows.length,created_at:new Date().toISOString(),...this.payload};rows.unshift(rec);data=[rec]}
 else if(this.operation==='update'){data=data.filter(x=>this.filters.every(f=>f(x)));data.forEach(x=>Object.assign(x,this.payload))}
 else if(this.operation==='delete'){data.filter(x=>this.filters.every(f=>f(x))).forEach(x=>rows.splice(rows.indexOf(x),1));data=[]}
 else data=data.filter(x=>this.filters.every(f=>f(x)));
 localStorage.setItem('fixtures',JSON.stringify(rows));
 return Promise.resolve({data:this.one?data[0]||null:data,error:null}).then(resolve,reject);
 }catch(e){return Promise.reject(e).then(resolve,reject)}}
}
return {auth:{getSession:async()=>({data:{session:role==='guest'?null:session}}),onAuthStateChange:()=>{},signOut:async()=>({})},from:t=>new Query(t),rpc:async n=>({data:n==='richgo_wallet_currency'?'USD':[],error:null}),storage:{from:b=>({createSignedUrl:async path=>({data:{signedUrl:b==='thumbnails'?'/assets/mark.svg':'/fixture.mp4'}}),upload:async()=>({data:{},error:null}),remove:async()=>({data:{},error:null})})}};
}
`;
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
 for(const [role,width,height] of [['guest',390,844],['guest',1280,800],['member',390,844],['member',768,1024],['member',1280,800],['admin',390,844],['admin',1280,800]]){
 const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
 await context.addInitScript(({role,fixture})=>{localStorage.setItem('role',role);localStorage.setItem('fixtures',JSON.stringify(fixture));}, {role,fixture});
 await context.route('**/supabase-js@*/+esm',r=>r.fulfill({contentType:'application/javascript',body:mock}));
 await context.route('**/tus-js-client@*/+esm',r=>r.fulfill({contentType:'application/javascript',body:'export class Upload {constructor(file,opts){this.opts=opts;this.file=file;} async findPreviousUploads(){return [];} start(){this.opts.onProgress(this.file.size,this.file.size);setTimeout(()=>this.opts.onSuccess(),150);}}'}));
 await context.route('**/fixture.mp4',r=>r.fulfill({path:videoPath,contentType:'video/mp4'}));
 await context.route('https://example.com/**',r=>r.abort());
 const page=await context.newPage();let errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:4173/');
 if(role==='guest'){
   await page.getByRole('heading',{name:'Welcome to RichGo'}).waitFor();
   await page.getByRole('button',{name:'Create account',exact:true}).click();
   await page.getByRole('heading',{name:'Create your account'}).waitFor();
   assert(await page.locator('[name=full_name]').isVisible());
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.screenshot({path:path.join(output,'signup-'+width+'.png')});
   await page.goto('http://127.0.0.1:4173/?join=1');
   await page.getByRole('heading',{name:'Create your account'}).waitFor();
   assert.equal(errors.length,0,errors.join('\n'));
   await context.close();console.log('PASS guest',width);continue;
 }
 if(role==='admin'){
   await page.locator('.admin-app-frame').waitFor();
   await page.screenshot({path:path.join(output,'admin-overview-'+width+'.png')});
   const nav=page.getByRole('button',{name:width>=1024?'Reference tasks':'Tasks',exact:true});
   assert(await nav.locator('span').isVisible(),'Task navigation label should be visible');
   await nav.click();
 }
 await page.locator('.launch-video-grid').waitFor();
 assert.equal(await page.locator('.home-video-card').count(),role==='admin'?4:3);
 assert.equal(await page.getByText('Hidden draft reference',{exact:true}).count(),role==='admin'?1:0);
 const metrics=await page.locator('.launch-video-grid').evaluate(el=>({columns:getComputedStyle(el).gridTemplateColumns, width:el.getBoundingClientRect().width, viewport:innerWidth, scroll:document.documentElement.scrollWidth}));
 assert(metrics.scroll<=width+1,JSON.stringify(metrics));
 await page.screenshot({path:path.join(output,role+'-'+width+'.png')});
 if(role==='member'){
   await page.locator('#video-search').fill('Another published');
   assert.equal(await page.locator('.home-video-card').count(),1);
   await page.locator('#video-search').fill('');
   await page.getByRole('button',{name:'Published video reference',exact:true}).click();
   await page.getByRole('heading',{name:'Published video reference'}).waitFor();
   assert(await page.getByText('Record your own version.').isVisible());
 }else{
   await page.getByRole('button',{name:'Draft',exact:true}).click();
   assert.equal(await page.locator('.home-video-card').count(),1);
   await page.getByRole('button',{name:'All tasks',exact:true}).click();
   await page.locator('.launch-feed-heading').getByRole('button',{name:'Upload video',exact:true}).click();
   const form=page.locator('#video-form');
   await form.locator('[name=title]').fill('Fresh task');
   await form.locator('[name=reward_amount]').fill('1.25');
   await form.locator('[name=instructions]').fill('Make a new video.');
   await form.locator('[name=video_file]').setInputFiles(videoPath);
   await form.locator('.upload-selected-preview').waitFor();
   assert(await form.locator('.launch-file-name').isVisible());
   assert(await page.evaluate(()=>Boolean(document.elementFromPoint(innerWidth/2,innerHeight-10)?.closest('.modal-backdrop'))),'Upload dialog must cover the navigation dock');
   assert(await form.locator('.upload-selected-preview').evaluate(el=>el.scrollHeight<=el.clientHeight+2),'Selected filename must not be clipped');
   await page.screenshot({path:path.join(output,'upload-'+width+'.png')});
   await form.getByRole('button',{name:'Publish video task'}).click();
   await page.getByText('Fresh task',{exact:true}).waitFor({timeout:20000});
   const saved=await page.evaluate(()=>window.mockRows.find(x=>x.title==='Fresh task'));
   assert.equal(saved.status,'published');assert(saved.storage_path);
   await page.locator('.launch-feed-heading').getByRole('button',{name:'Upload video',exact:true}).click();
   await form.locator('[name=title]').fill('Draft test');
   await form.locator('[name=reward_amount]').fill('0');
   await form.locator('[name=external_video_url]').fill('https://example.com/video.mp4');
   await form.locator('[name=status]').selectOption('draft');
   await form.getByRole('button',{name:'Save draft'}).click();
   await page.getByText('Draft test',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>window.mockRows.find(x=>x.title==='Draft test').status),'draft');
 }
 assert.equal(errors.length,0,errors.join('\n'));
 console.log('PASS',role,width,metrics);
 await context.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
