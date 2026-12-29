const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const fileMap = {"app.js": "src/core/app-runtime.mjs", "styles.css": "src/styles/base.css", "home-ui.css": "src/features/home/home.css", "profile-ui.css": "src/features/profile/profile.css", "upload-ui.css": "src/features/studio/upload.css", "rewards-ui.css": "src/features/rewards/rewards.css"};
const read = file => fs.readFileSync(path.join(root, fileMap[file] || file), 'utf8');

test('manifest.webmanifest is valid and all PNG/maskable/SVG icons exist', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.some(i => i.type === 'image/png' && i.sizes === '192x192'));
  assert.ok(manifest.icons.some(i => i.type === 'image/png' && i.sizes === '512x512' && i.purpose === 'maskable'));
  for (const icon of manifest.icons) {
    const file = icon.src.replace(/^\//, '');
    assert.ok(fs.existsSync(path.join(root, file)), 'missing icon: ' + file);
  }
});

test('SVG brand icons are centered without clipping or misaligned inner path', () => {
  for (const name of ['assets/icon.svg', 'assets/mark.svg']) {
    const svg = read(name);
    assert.ok(svg.includes('viewBox="0 0 128 128"'), name);
    assert.ok(svg.includes('fill-rule="evenodd"'), name);
    assert.ok(!svg.includes('M68 48h9'), name + ' misaligned white path should be removed');
  }
});

test('index.html has PNG apple-touch-icon, OG metadata, and no inline onclick', () => {
  const html = read('index.html');
  assert.ok(html.includes('href="/assets/apple-touch-icon.png"'));
  assert.ok(html.includes('property="og:title"'));
  assert.ok(html.includes('viewport-fit=cover'));
  assert.ok(!/\son(click|change|submit|load|error)=/i.test(html));
});

test('vercel.json and _headers share hardened security and cache policies', () => {
  const vercel = JSON.parse(read('vercel.json'));
  const all = Object.fromEntries(vercel.headers.find(h => h.source === '/(.*)').headers.map(h => [h.key, h.value]));
  assert.equal(all['X-Content-Type-Options'], 'nosniff');
  assert.equal(all['X-Frame-Options'], 'DENY');
  assert.ok(all['Strict-Transport-Security']?.includes('max-age='));
  assert.ok(all['Content-Security-Policy']?.includes("frame-ancestors 'none'"));
  assert.ok(all['Content-Security-Policy']?.includes('https://*.supabase.co'));
  const cf = read('_headers');
  assert.ok(cf.includes('Strict-Transport-Security:'));
  assert.ok(cf.includes('/sw.js'));
  assert.ok(cf.includes('application/manifest+json'));
});

test('embedUrl and safeHttpUrl block spoofed hosts and non-http protocols', () => {
  const app = read('src/features/studio/media-rules.mjs').replace(/^export /gm,'');
  const start = app.indexOf('function safeHttpUrl(url)');
  const end = app.indexOf('const VIDEO_EXTENSIONS=', start);
  assert.ok(start >= 0 && end > start, 'helpers not found');
  const ctx = vm.createContext({ URL });
  vm.runInContext(app.slice(start, end), ctx);

  assert.equal(ctx.safeHttpUrl('javascript:alert(1)'), '');
  assert.equal(ctx.safeHttpUrl('data:text/html,hi'), '');
  assert.equal(ctx.safeHttpUrl('https://example.com/a'), 'https://example.com/a');
  assert.equal(ctx.embedUrl('https://evil-youtube.com/watch?v=dQw4w9WgXcQ'), '');
  assert.equal(ctx.embedUrl('https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ'), '');
  assert.equal(ctx.embedUrl('javascript:alert(1)'), '');
  assert.equal(ctx.embedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  assert.equal(ctx.embedUrl('https://youtu.be/dQw4w9WgXcQ'), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  assert.equal(ctx.embedUrl('https://vimeo.com/123456789'), 'https://player.vimeo.com/video/123456789');
});

test('.assetsignore excludes internal directories and richgo-admin checks UUIDs cleanly', () => {
  const ignore = read('.assetsignore');
  for (const entry of ['docs/', 'supabase/', 'tests/']) {
    assert.ok(ignore.includes(entry), 'missing ignore: ' + entry);
  }
  const fn = read('supabase/functions/richgo-admin/index.ts');
  assert.ok(fn.includes('X-Content-Type-Options'));
  assert.ok(fn.includes('Cache-Control'));
  assert.ok(fn.includes('Invalid JSON body'));
  assert.ok(fn.includes('!UUID_RE.test(withdrawalId)'));
});

test('For You promotions stay on the intended filter and old Not submitted tab is hidden', () => {
  const app=read('app.js');
  const start=app.indexOf('function renderHomePromos()');
  const end=app.indexOf('function renderNotificationLive()',start);
  const state={feedMedia:"all",feedFilter:"all",search:"",quickSearchOpen:false};
  const ctx=vm.createContext({state,renderInstallBanner:()=>"<article>app</article>",renderEarnGuideCard:()=>"<article>guide</article>"});
  vm.runInContext(app.slice(start,end),ctx);
  assert.match(ctx.renderHomePromos(),/data-count="2"/);
  for(const filter of ["new","reward","submitted"]){state.feedFilter=filter;assert.equal(ctx.renderHomePromos(),"");}
  state.feedFilter="all";state.feedMedia="image";assert.equal(ctx.renderHomePromos(),"");
  state.feedMedia="all";state.search="test";assert.equal(ctx.renderHomePromos(),"");state.search="";state.quickSearchOpen=true;assert.equal(ctx.renderHomePromos(),"");
  assert.ok(!app.includes('{ label: "Not submitted"'));
});

test('a failed optional read does not block a verified member profile or enable failed wallet', () => {
  const app=read('app.js');
  const start=app.indexOf('function pageDependencies(page)');
  const end=app.indexOf('function pageLoadGate(page)',start);
  const state={isAdmin:false,pageLoads:{wallet:"error",profile:"error",feed:"ready"}};
  const ctx=vm.createContext({state});vm.runInContext(app.slice(start,end),ctx);
  assert.equal(ctx.pageDataStatus("profile"),"ready");
  assert.equal(ctx.pageDataStatus("wallet"),"error");
  state.isAdmin=true;assert.equal(ctx.pageDataStatus("profile"),"error");
});

test('actual photo signatures are recognized without trusting file extensions', async () => {
  const app=read('app.js');
  const start=app.indexOf('function photoBytes(blob)');
  const end=app.indexOf('function preparedPhoto(input)',start);
  const ctx=vm.createContext({Uint8Array});vm.runInContext(app.slice(start,end),ctx);
  const blob=arr=>new Blob([arr]);
  assert.equal(await ctx.rasterMime(blob(Uint8Array.from([255,216,255,0]))),"image/jpeg");
  assert.equal(await ctx.rasterMime(blob(Uint8Array.from([137,80,78,71,13,10,26,10]))),"image/png");
  assert.equal(await ctx.rasterMime(blob(Buffer.from("RIFF0000WEBP"))),"image/webp");
  assert.equal(await ctx.rasterMime(blob(Buffer.from("GIF89a"))),"image/gif");
  assert.equal(await ctx.rasterMime(blob(Buffer.from("BM"))),"image/bmp");
  assert.equal(await ctx.rasterMime(blob(Buffer.from("0000ftypavif"))),"image/avif");
  assert.equal(await ctx.rasterMime(blob(Buffer.from("<svg onload='alert(1)'/>"))),"");
});

test('UUID fallback remains a cryptographic RFC4122 v4 identifier on older browsers', () => {
  const app=read('src/core/format.mjs').replace(/^export /gm,''),start=app.indexOf('function richgoUUID()'),end=app.indexOf('const esc =',start);
  const ctx=vm.createContext({crypto:{getRandomValues:b=>{for(let i=0;i<b.length;i++)b[i]=i;return b}},Uint8Array});
  vm.runInContext(app.slice(start,end),ctx);
  assert.match(ctx.richgoUUID(),/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('first signed-in new creator starts Create once, not returning users or administrators', () => {
 const app=read('app.js'),start=app.indexOf('function firstCreatorEntry('),end=app.indexOf('async function acceptSession',start);
 const map=new Map(),state={isAdmin:false,isAdminAccount:false},localStorage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const ctx=vm.createContext({state,localStorage,Date});vm.runInContext(app.slice(start,end),ctx);
 const now=Date.parse("2026-12-29T00:00:00Z"),fresh={id:"new",created_at:"2026-12-28T23:30:00Z"},old={id:"old",created_at:"2026-12-01T00:00:00Z"};
 assert.equal(ctx.firstCreatorEntry(fresh,null,now),true);
 assert.equal(ctx.firstCreatorEntry(fresh,{page:"profile",userId:"new"},now),false);
 assert.equal(ctx.firstCreatorEntry(old,null,now),false);
 assert.equal(ctx.firstCreatorEntry({id:"returning",created_at:fresh.created_at},{page:"wallet",userId:"returning"},now),false);
 localStorage.setItem("richgo-signup-start:delayed","1");assert.equal(ctx.firstCreatorEntry({...old,id:"delayed"},null,now),true);
 state.isAdmin=true;assert.equal(ctx.firstCreatorEntry({...fresh,id:"admin"},null,now),false);
});

test('expanded video container mapping preserves correct MIME/extension and rejects non-video types',()=>{
 const app=read('src/features/studio/media-rules.mjs').replace(/^export /gm,''),start=app.indexOf('const VIDEO_EXTENSIONS='),end=app.length;
 const ctx=vm.createContext({});vm.runInContext(app.slice(start,end),ctx);
 for(const [name,type,expected,ext] of [["a.m4v","video/x-m4v","video/mp4","m4v"],["a.3gp","video/3gpp","video/3gpp","3gp"],["a.3g2","video/3gpp2","video/3gpp2","3g2"],["a.mkv","application/octet-stream","video/x-matroska","mkv"],["a.ogv","video/ogg","video/ogg","ogv"],["a.avi","video/avi","video/x-msvideo","avi"],["a.mpg","video/mpeg","video/mpeg","mpg"],["a.wmv","","video/x-ms-wmv","wmv"]]){assert.equal(ctx.getVideoMimeType({name,type}),expected);assert.equal(ctx.getVideoExtension({name,type}),ext);}
 assert.equal(ctx.getVideoMimeType({name:"fake.mp4",type:"text/html"}),"");
 assert.equal(ctx.getVideoMimeType({name:"fake.svg",type:"image/svg+xml"}),"");
});

test('journey uses verified states and rewards, with optional installation and eligible daily tasks',()=>{
 const app=read("src/features/home/journey.mjs").replace(/^export /gm,""),start=app.indexOf("function homeJourneyModel("),end=app.length;
 const ctx=vm.createContext({money:(n)=>"$"+Number(n).toFixed(2)});vm.runInContext(app.slice(start,end),ctx);
 const d={video:{id:"vid",reward:5},photo:{id:"photo",reward:3},balance:2,earned_recreation:false,pending:0};
 let model=ctx.homeJourneyModel(d,{bonusReady:true});assert.equal(model.action,"install-richgo");assert.equal(model.secondary,"home-skip-install");
 model=ctx.homeJourneyModel(d,{skip:true});assert.equal(model.id,"vid");assert.equal(model.title,"First reward $5.00");
 model=ctx.homeJourneyModel({...d,claim:{submission_id:"sub",amount:1}},{installed:true});assert.equal(model.action,"home-claim");assert.equal(model.id,"sub");
 model=ctx.homeJourneyModel({...d,pending:1},{installed:true});assert.equal(model.action,"home-review");
 model=ctx.homeJourneyModel({...d,earned_recreation:true},{installed:true});assert.equal(model.id,"photo");
 const seen=new Set([0,1,2].map(day=>ctx.homeJourneyModel({...d,earned_recreation:true,earned_photo:true},{installed:true,day}).action));assert.ok(seen.has("home-wallet"));assert.ok(seen.has("home-task"));
 model=ctx.homeJourneyModel(null,{installed:true});assert.equal(model.action,"explore-paid-tasks");assert.ok(!model.title.includes("$"));
});

test('optional original titles generate readable bounded defaults',()=>{
 const app=read('app.js'),start=app.indexOf('function autoOriginalTitle('),end=app.indexOf('function openOwnUploadModal',start);
 const ctx=vm.createContext({state:{profile:{full_name:"Example Creator"}}});vm.runInContext(app.slice(start,end),ctx);
 assert.equal(ctx.autoOriginalTitle("","image"),"Photo by Example Creator");
 assert.equal(ctx.autoOriginalTitle("  ","video"),"Video by Example Creator");
 assert.equal(ctx.autoOriginalTitle("  Go  ","video"),"Go");
 assert.equal(ctx.autoOriginalTitle("x".repeat(150),"image").length,140);
});

test('gallery validation ignores unreliable MIME metadata but checks actual signatures and size', async()=>{
 const app=read('app.js'),start=app.indexOf('function photoBytes(blob)'),end=app.indexOf('function preparedPhoto(input)',start);
 const ctx=vm.createContext({Uint8Array});vm.runInContext(app.slice(start,end),ctx);
 const photo=new Blob([Uint8Array.from([255,216,255,0])],{type:"application/octet-stream"});
 assert.equal(ctx.validPhotoFile(photo),true);
 assert.equal(await ctx.rasterMime(photo),"image/jpeg");
 const fake=new Blob(["hello"],{type:"image/jpeg"});
 assert.equal(await ctx.rasterMime(fake),"");
 assert.equal(ctx.validPhotoFile(new Blob()),false);
 assert.equal(ctx.validPhotoFile(new Blob([new Uint8Array(11*1024*1024)])),false);
});

test('admin profile shows only the selected review or media category',()=>{
 const app=read('app.js'),start=app.indexOf('function renderAdminProfileLibrary()'),end=app.indexOf('async function adminDeletePost',start);
 const state={adminLibraryTab:'uploads',videos:[{status:'pending_review'}],submissions:[{status:'pending'}],withdrawals:[{status:'pending'}]};
 const ctx=vm.createContext({state,renderAdminArchived:()=>'<section>ARCHIVE-ONLY</section>',renderOriginalReviewsPage:()=>'<section>UPLOADS-ONLY</section>',renderAdminSubmissions:()=>'<section>RECREATIONS-ONLY</section>',renderAdminWithdrawals:()=>'<section>WITHDRAWALS-ONLY</section>',renderAdminPublished:()=>'<section>PUBLISHED-ONLY</section>'});
 vm.runInContext(app.slice(start,end),ctx);
 for(const [tab,label] of [['uploads','UPLOADS'],['recreations','RECREATIONS'],['published','PUBLISHED'],['archive','ARCHIVE'],['withdrawals','WITHDRAWALS']]){
  state.adminLibraryTab=tab;const html=ctx.renderAdminProfileLibrary();assert.ok(html.includes(label+'-ONLY'));assert.equal((html.match(/-ONLY/g)||[]).length,1);
 }
});
test('admin delete uses current backend dependency check, not cached review loading',async()=>{
 const app=read('app.js'),start=app.indexOf('async function adminDeletePost('),end=app.indexOf('async function adminDeleteRecreation(',start);
 const state={isAdmin:true,user:{id:'admin'},videos:[{id:'p'}]};let deletes=0,tombstone;
 const supabase={from:name=>name==='submissions'?{select:()=>({eq:async()=>({count:0,error:null})})}:{delete:()=>{deletes++;return {eq:()=>({select:()=>({single:async()=>({data:{id:'p'}})})})}},update:payload=>{tombstone=payload;return {eq:()=>({select:()=>({single:async()=>({data:{id:'p',content_deleted_at:payload.content_deleted_at}})})})}}}};
 const ctx=vm.createContext({state,supabase,deletedPostIds:new Set(),archivedPostIds:new Set(),toast:()=>{},closeModal:()=>{},render:()=>{},loadData:async()=>{},finishDeletedMedia:async()=>({failed:false,shared:false})});
 vm.runInContext(app.slice(start,end),ctx);
 await ctx.adminDeletePost({dataset:{id:'p'}});assert.equal(deletes,1);assert.equal(state.videos.length,0);
 state.videos=[{id:'p',source_submission_id:'s'}];await ctx.adminDeletePost({dataset:{id:'p'}});assert.equal(deletes,1);assert.equal(state.videos.length,0);assert.equal(tombstone.storage_path,null);assert.equal(tombstone.status,'archived');assert.ok(tombstone.content_deleted_at);
 state.isAdmin=false;state.videos=[{id:'p'}];await ctx.adminDeletePost({dataset:{id:'p'}});assert.equal(deletes,1);
});
test('admin media, wallet, avatar and inbox presentation retains requested controls',()=>{
 const app=read('app.js'),css=read('upload-ui.css'),rewards=read('rewards-ui.css');
 assert.ok(read('src/core/state.mjs').includes('adminLibraryTab:"uploads"'));
 assert.ok(read('src/features/settings/view.mjs').includes('aria-label="Edit profile"'));
 assert.ok(!app.includes('>Screenshot</button>'));
 assert.ok(app.includes('adminActionGlyph("Share")'));
 assert.match(css,/rg-inbox-filters\{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important/);
 assert.match(css,/rg-wallet-bottom button:disabled\{display:block!important;visibility:visible!important;opacity:1!important;background:#f5f5f5/);
 assert.ok(rewards.includes('rg-current-page-brand>span{display:inline-block!important'));
});

test('leaderboard management is admin-only and both profile types have a start guide',()=>{
 const app=read("app.js"),start=app.indexOf("function leaderboardAdminEdit("),end=app.indexOf("function renderPageContent()",start);
 const state={isAdmin:true,user:{id:"admin"},profiles:[{id:"real",role:"user"}],walletAdjustmentsReady:true,followingIds:[]};
 const list=[{creator_id:"real",display_name:"Creator",total_earned:1,follower_count:2},{creator_id:"partner:1",id:"1",display_name:"Network",partner:true,total_earned:3,follower_count:4,source_app:"Another app"}];
 let opened="";
 const ctx=vm.createContext({state,esc:String,adminActionGlyph:()=>"EDIT",unitedLeaderboard:()=>list,openPartnerCreator:id=>opened=id,dispatchAction:()=>opened="self",toast:()=>{},modal:html=>opened=html,icon:()=>"ICON",dockIcon:()=>"CROWN",creatorAvatarMarkup:()=>"AVATAR",money:v=>"$"+v,emptyState:()=>"",pageLoadGate:()=>"",roundBack:()=>"BACK"});
 vm.runInContext(app.slice(start,end),ctx);
 assert.equal((ctx.renderLeaderboardPage().match(/data-action="manage-leaderboard-creator"/g)||[]).length,4);
 ctx.manageLeaderboardCreator("real");assert.ok(opened.includes("Wallet & bonus")&&opened.includes("Follower target"));
 ctx.manageLeaderboardCreator("partner:1");assert.equal(opened,"1");
 for(const id of ["real","partner:1"]){state.publicCreatorId=id;const p=ctx.renderPublicCreatorPage();assert.ok(p.includes("You could be No. 1.")&&p.includes("How to start"));}
 state.isAdmin=false;assert.ok(!ctx.renderLeaderboardPage().includes("manage-leaderboard-creator"));
});

test('admin media cards share a compact layout and owned admin publishing has a distinct action',()=>{
 const app=read("app.js"),css=read("upload-ui.css");
 assert.ok(app.includes('rg-original-review-row rg-admin-media-card'));
 assert.ok(app.includes('rg-admin-review-row rg-admin-media-card'));
 assert.ok(app.includes('rg-admin-post-row rg-admin-media-card'));
 assert.ok(css.includes('.rg-admin-media-card{display:grid!important'));
 assert.ok(app.includes('v.created_by===uid?"Publish as admin":"Approve &amp; publish"'));
 const sql=read('supabase/migrations/20261228221415_richgo_publish_own_admin_original.sql');
 assert.ok(sql.includes('NOT private.is_richgo_admin()'));
 assert.ok(sql.includes('item.created_by=reviewer AND p_decision<>'));
 assert.ok(sql.includes("bucket_id='reference-videos' AND name=item.storage_path"));
 assert.ok(!sql.includes('INSERT INTO public.earnings'));
});

test('administrator uploads publish directly without crediting earnings; members await review',()=>{
 const app=read("app.js"),start=app.indexOf("async function createOwnVideo("),end=app.indexOf("function reportedTaskFields(",start),code=app.slice(start,end);
 assert.ok(code.includes('publishDirect=!!state.isAdminAccount,expectedStatus=publishDirect?"published":"pending_review"'));
 assert.ok(code.includes('status: expectedStatus'));
 assert.ok(code.includes('reward_amount: 0'));
 assert.ok(code.includes('if(saved?.status!==expectedStatus)'));
 assert.ok(!code.includes('from("earnings")'));
});

test('deleted media cleanup checks other references and verifies actual storage removal',async()=>{
 const app=read("app.js"),start=app.indexOf("async function cleanupDeletedMedia("),end=app.indexOf("async function adminDeletePost(",start);
 let refs=1,removed=0;const supabase={from:()=>({select:()=>({eq:async()=>({count:refs})})}),storage:{from:()=>({remove:async()=>{removed++;return {data:[],error:null}},list:async()=>({data:[],error:null})})}};
 const ctx=vm.createContext({supabase});vm.runInContext(app.slice(start,end),ctx);
 assert.equal(await ctx.cleanupDeletedMedia("reference-videos","owner/photo.jpg","reference_videos","storage_path"),"shared");assert.equal(removed,0);
 refs=0;assert.equal(await ctx.cleanupDeletedMedia("reference-videos","owner/photo.jpg","reference_videos","storage_path"),"removed");assert.equal(removed,1);
 assert.ok(app.includes('v.status==="archived"&&!v.content_deleted_at'));
 const sql=read('supabase/migrations/20261228221748_richgo_remove_linked_media_preserve_ledger.sql');
 assert.ok(sql.includes("storage_path is null and thumbnail_path is null"));
});

test('common filters use one popup trigger and preserve navigation tabs',()=>{
 const app=read("app.js"),start=app.indexOf("function filterIcon()"),end=app.indexOf("function renderAdminSubmissions(",start),css=read("upload-ui.css");
 const state={isAdmin:true,feedMedia:"all",feedFilter:"reward",adminReviewFilters:{status:"pending",sort:"high"},originalReviewFilter:"pending_review",adminPublishedTab:"image"};
 let shown="";const ctx=vm.createContext({state,esc:String,modal:html=>shown=html,root:{querySelector:()=>({classList:{add(){}}})}});
 vm.runInContext(app.slice(start,end),ctx);
 ctx.openFeedFilters();assert.ok(shown.includes('id="feed-filter-form"')&&shown.includes('value="reward" checked'));
 ctx.openAdminReviewFilters();assert.ok(shown.includes('id="admin-review-filter"')&&shown.includes("Min reward")&&shown.includes("From"));
 assert.equal(ctx.adminFilterCount(),2);
 ctx.openOriginalFilters();assert.ok(shown.includes("Upload status")&&shown.includes("Approved"));
 ctx.openPublishedFilters();assert.ok(shown.includes('value="image" checked'));
 state.isAdmin=false;shown="";ctx.openAdminReviewFilters();assert.equal(shown,"");
 assert.ok(css.includes(".rg-filter-sheet-actions")&&css.includes(".rg-filter-trigger"));
});

test('admin media upload uses one action, optional title, and confirmed publication',async()=>{
 const app=read("app.js"),i=app.indexOf("function openImageUploadModal()"),j=app.indexOf("async function createImageTask",i),k=app.indexOf("async function openUploadModal()"),l=app.indexOf("async function openSubmissionModal",k);let shown="";
 const ctx=vm.createContext({modal:s=>shown=s,icon:()=>"ICON",esc:String,autoOriginalTitle:()=>"Automatic title",recreationNoteFields:()=>"GUIDE",reportedTaskFields:()=>"STATS",exclusiveChoice:()=>"EXCLUSIVE"});
 vm.runInContext(app.slice(i,j)+app.slice(k,l),ctx);
 ctx.openImageUploadModal();assert.ok(!shown.includes('name="description"')&&!shown.includes("Save draft")&&!shown.includes("Visibility")&&shown.includes("Upload photo"));
 await ctx.openUploadModal();assert.ok(!shown.includes("Save draft")&&!shown.includes("Visibility")&&shown.includes("Upload video")&&shown.includes('name="description"'));
 const photo=app.slice(j,k);assert.ok(photo.includes('status:"published"')&&photo.includes('description:""')&&!photo.includes('from("thumbnails").upload'));
 const vStart=app.indexOf("async function createVideo("),vEnd=app.indexOf("\nasync function",vStart+20),video=app.slice(vStart,vEnd);assert.ok(video.includes('status: "published"')&&video.includes('update.data?.status!=="published"'));
 assert.ok(read("upload-ui.css").includes('#image-task-form,#video-form){display:grid!important;grid-template-columns:minmax(0,1fr)'));
});

test('admin and member feed exclude deleted, archived, drafts and stale cached posts',()=>{
 const app=read("app.js"),start=app.indexOf("function renderVideoGrid()"),end=app.indexOf("function adminStat(",start);
 const state={isAdmin:true,feedStatus:"ready",feedFilter:"all",feedMedia:"all",search:"",videos:[{id:"ok",status:"published",title:"Live"},{id:"archived",status:"archived",title:"Archived"},{id:"removed",status:"archived",content_deleted_at:"2026-12-28",title:"Deleted"},{id:"stale",status:"published",title:"Stale"},{id:"draft",status:"draft",title:"Draft"},{id:"stale-archive",status:"published",title:"Stale Archive"}]};
 const ctx=vm.createContext({state,deletedPostIds:new Set(["stale"]),archivedPostIds:new Set(["stale-archive"]),renderForYouFeed:items=>items.map(x=>x.id),groupStatus:()=>"ready"});
 vm.runInContext(app.slice(start,end),ctx);
 assert.equal(JSON.stringify(ctx.renderVideoGrid()),'["ok"]');
 state.isAdmin=false;assert.equal(JSON.stringify(ctx.renderVideoGrid()),'["ok"]');
});

test('ordinary user Home retains tabs without a filter popup; admin gets compact icon',()=>{
 const app=read('app.js'),start=app.indexOf('function renderVideosPage()'),end=app.indexOf('function renderCreatePage()',start),state={isAdmin:false,feedFilter:'all',feedMedia:'all',search:''};
 const ctx=vm.createContext({state,filterTrigger:()=>'<button>FILTER-POPUP</button>',renderHomePromos:()=>'',renderVideoGrid:()=>'',esc:String});
 vm.runInContext(app.slice(start,end),ctx);
 assert.ok(!ctx.renderVideosPage().includes('FILTER-POPUP'));assert.ok(ctx.renderVideosPage().includes('For you'));
 state.isAdmin=true;assert.ok(ctx.renderVideosPage().includes('FILTER-POPUP'));
});
test('full-screen creator detail has a visible Back action and clears saved detail routes',()=>{
 const app=read("app.js"),detail=read("src/features/studio/detail-view.mjs");
 assert.ok(detail.includes('data-action="detail-back"'));
 assert.ok(detail.includes('aria-label="Back to previous page"'));
 const css=read("upload-ui.css");assert.match(css,/rg-detail-back[^}]+min-height:44px/);
 assert.match(app,/action === "detail-back"\) \{\s*leaveCreatorDetail\(\)/);
 const fstart=app.indexOf("function leaveCreatorDetail("),fend=app.indexOf("function showRecreationUpload(",fstart);
 let busy=false,saved=[],rendered=0,cleaned=0,notices=0;
 const state={page:"profile",detailReturnPage:"videos",detailVideoId:"photo",pendingDetailRoute:"photo"};
 const context=vm.createContext({state,root:{querySelector:()=>({classList:{contains:()=>busy}})},toast:()=>notices++,clearSubmissionPreview:()=>cleaned++,saveAppRoute:()=>saved.push({...state}),render:()=>rendered++});
 vm.runInContext(app.slice(fstart,fend),context);
 busy=true;assert.equal(context.leaveCreatorDetail(),false);assert.equal(state.detailVideoId,"photo");assert.equal(notices,1);
 busy=false;assert.equal(context.leaveCreatorDetail(),true);assert.equal(state.page,"profile");assert.equal(state.detailVideoId,"");assert.equal(state.pendingDetailRoute,"");assert.equal(saved[0].detailVideoId,"");assert.equal(rendered,1);assert.equal(cleaned,1);
 state.detailVideoId="another";assert.equal(context.leaveCreatorDetail(true),true);assert.equal(state.page,"videos");
 assert.ok(app.includes('video.media_type === "image" ? "REFERENCE PHOTO" : "REFERENCE VIDEO"'));
});

test('module import graph, CSS entries and service-worker cache paths are complete',()=>{
 const all=(dir)=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?all(path.join(dir,x.name)):[path.join(dir,x.name)]);
 const src=all(path.join(root,'src'));const sw=read('sw.js'),html=read('index.html');
 for(const file of src){
   const relative=path.relative(root,file).split(path.sep).join('/');
   assert.ok(sw.includes('"/'+relative+'"'),'PWA missing '+relative);
   if(file.endsWith('.mjs'))for(const match of fs.readFileSync(file,'utf8').matchAll(/(?:from\s+|import\s*)["'](\.\.?\/[^"']+)["']/g)){
     assert.ok(fs.existsSync(path.resolve(path.dirname(file),match[1])),'missing import '+relative+' '+match[1]);
   }
 }
 for(const match of html.matchAll(/href="(\/src\/[^"]+\.css)"/g))assert.ok(fs.existsSync(path.join(root,match[1])),'missing '+match[1]);
 for(const route of ['privacy','terms','help'])assert.ok(fs.existsSync(path.join(root,route,'index.html')));
 const routes=JSON.parse(read('vercel.json')).rewrites.map(x=>x.source);
 for(const route of ['/login','/signup','/home','/dashboard'])assert.ok(routes.includes(route),'missing entry route '+route);
});

test('shared component library escapes labels, generates active nav and reuses a single layout',async()=>{
 const {buttonMarkup,appFrameMarkup,dockNavigation,modalMarkup,emptyState}=await import('../src/ui/components.mjs');
 assert.ok(buttonMarkup({label:'<unsafe>',action:'test',ariaLabel:'"quoted"'}).includes('&lt;unsafe&gt;'));
 assert.ok(buttonMarkup({label:'Disabled',disabled:true}).includes(' disabled'));
 const nav=dockNavigation('videos',false);assert.equal((nav.match(/aria-current="page"/g)||[]).length,1);
 assert.ok(nav.includes('aria-label="Profile"'));assert.ok(dockNavigation('profile',true).includes('aria-label="Dashboard"'));
 const frame=appFrameMarkup({navigation:nav,content:'<p>fixture</p>'});
 assert.equal((frame.match(/id="modal-root"/g)||[]).length,1);assert.ok(frame.includes('<nav class="bottom-nav"'));
 assert.ok(modalMarkup('<p>fixture</p>',{sheet:true}).includes('aria-label="Close"'));
 assert.ok(emptyState('<img>', 'Text').includes('&lt;img&gt;'));
});

test('entry URLs resolve without granting an unauthorized role',async()=>{
 const {bootIntent}=await import('../src/core/router.mjs');
 assert.equal(bootIntent('/signup/').authMode,'signup');
 assert.equal(bootIntent('/dashboard').page,'profile');
 assert.equal(bootIntent('/invalid').page,null);
 assert.equal(bootIntent('/home').page,'videos');
});

test('feature view factories render with injected dependencies and synthetic state',async()=>{
 const {state}=await import('../src/core/state.mjs');const before={...state};
 try{
  Object.assign(state,{user:{id:'qa',email:'qa@example.invalid',created_at:'2025-01-01'},profile:{full_name:'QA Creator'},page:'profile',isAdmin:false,isAdminAccount:false,submissions:[],videos:[],earnings:[],walletAdjustments:[],withdrawals:[],history:[],savedVideos:[],profiles:[],inboxThreads:[],inboxMessages:[],notifications:[],profileCounts:{},socialStats:{followers:0,following:0},usdWalletReady:true,walletAdjustmentsReady:true,historyReady:true,savedReady:true,profileRankLoaded:true,profileTab:'videos'});
  const {createRenderProfilePage}=await import('../src/features/profile/view.mjs');
  const {createRenderSettingsPage}=await import('../src/features/settings/view.mjs');
  const {createRenderWalletPage}=await import('../src/features/wallet/view.mjs');
  const {createRenderInboxPage}=await import('../src/features/inbox/view.mjs');
  const ownRows=(rows)=>rows,groupStatus=()=>'ready',zero=()=>0,empty=()=>'',text=()=>'fixture';
  const profile=createRenderProfilePage({ownRows,groupStatus,myRank:zero,pendingBalanceMarkup:empty,myWalletBalance:zero,myEarnings:zero,profileMediaThumb:text,submissionDisplayTitle:text,recreationRewardMarkup:empty,referenceProfileThumb:text,rewardOpportunity:text,bookmarkButton:empty});
  assert.ok(profile().includes('QA Creator')&&profile().includes('Recreated'));
  const settings=createRenderSettingsPage({balance:zero,pendingBalanceMarkup:empty,knownInstalled:()=>false});
  assert.ok(settings().includes('Settings')&&settings().includes('How to earn'));
  const wallet=createRenderWalletPage({groupStatus,pageLoadError:empty,pageSkeleton:empty,walletBottom:()=>'<button disabled>Withdraw</button>',ownRows,balance:zero,walletWithdrawalHistory:empty});
  assert.ok(wallet().includes('Total available balance')&&wallet().includes('disabled'));
  const inbox=createRenderInboxPage({adminInboxThreads:x=>x,adminThreadFilters:empty,threadAttention:()=>({}),adminThreadAvatar:empty,adminInstallClaimPanel:empty,renderInboxUploadStatus:empty,welcomeGuide:text});
  assert.ok(inbox().includes('RichGo Support'));
 }finally{Object.assign(state,before)}
});


test('invalid date values and missing welcome timestamps never break Chat rendering', async()=>{
 const {safeDate,dateText,dateTimeText}=await import('../src/core/format.mjs');
 for(const value of [undefined,null,'',[],{},'invalid']){assert.equal(safeDate(value),null);assert.equal(dateText(value),'—');assert.equal(dateTimeText(value),'—');}
 assert.ok(safeDate('2025-01-01T00:00:00Z') instanceof Date);
 const {state}=await import('../src/core/state.mjs'),before={...state};
 const {createRenderInboxPage}=await import('../src/features/inbox/view.mjs');
 try{Object.assign(state,{user:{id:'qa'},isAdmin:false,isAdminAccount:false,welcomeGuideAt:[],inboxThreads:[{id:'t',user_id:'qa',thread_type:'support'}],inboxMessages:[{thread_id:'t',sender_id:'qa',body:'Hi',created_at:'invalid'}],activeThreadId:'t',profiles:[],bonusClaims:[]});const empty=()=>'';const view=createRenderInboxPage({adminInboxThreads:x=>x,adminThreadFilters:empty,threadAttention:()=>({}),adminThreadAvatar:empty,adminInstallClaimPanel:empty,renderInboxUploadStatus:empty,welcomeGuide:()=>{throw Error('invalid guide must not render')}});assert.ok(view().includes('Hi'));assert.ok(view().includes('—'));}finally{Object.assign(state,before)}
});
