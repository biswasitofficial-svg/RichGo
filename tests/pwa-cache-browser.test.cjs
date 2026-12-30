// Chromium installed-app QA. This local server uses synthetic HTML markers
// with the actual repo service workers. No real app credentials or backend.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const historic = (commit) => execFileSync('git', ['show', commit + ':sw.js'], { cwd: root, encoding: 'utf8' });
const v57 = historic('71ec87b6662e8eaa80fdf274a4bd8698bbdb7636');
const oldQA = historic('fdfdefaf310c31ed4ec8ae05a1658ef1da37e062');
const fixed = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const cacheName = source => source.match(/const CACHE_NAME = "([^"]+)"/)[1];
let script = v57;
let marker = 'v57';
const hits = new Map();
const docs = ['/', '/index.html', '/dashboard', '/privacy', '/privacy/', '/terms/', '/help/', '/signup', '/login', '/home'];
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  hits.set(p, (hits.get(p) || 0) + 1);
  res.setHeader('Cache-Control', 'no-store');
  if (p === '/sw.js') {
    res.setHeader('Content-Type', 'text/javascript');
    res.end(script);
  } else if (docs.includes(p) || p === '/offline.html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end('<!doctype html><html><head><title>QA</title></head><body><h1>' + (p === '/offline.html' ? 'offline-fallback' : marker + ' ' + p) + '</h1></body></html>');
  } else if (p === '/rest/v1/qa') {
    res.setHeader('Content-Type', 'text/plain');
    res.end(marker);
  } else if (p === '/assets/mark.svg') {
    res.setHeader('Content-Type', 'image/svg+xml');
    res.end('<svg xmlns="http://www.w3.org/2000/svg"><title>' + marker + '</title></svg>');
  } else {
    // Service worker pre-cache uses these paths; no actual app modules execute.
    res.setHeader('Content-Type', 'text/plain');
    res.end('local asset fixture');
  }
});
const results = [];
let browser, context;
(async () => {
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = 'http://127.0.0.1:' + server.address().port;
    const opts = {headless:true,args:['--no-sandbox']};
    if (process.env.QA_CHROME) opts.executablePath = process.env.QA_CHROME;
    browser = await chromium.launch(opts);
    context = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'allow'});
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const check = (name) => { results.push(name); console.log('PASS: ' + name); };
    const active = async source => {
      const name = cacheName(source);
      await page.waitForFunction(async expected => {
        const keys = await caches.keys();
        return !!navigator.serviceWorker.controller && keys.includes(expected) && keys.filter(k=>k.startsWith('richgo-workers-')).length===1;
      },name);
    };
    const upgrade = async source => {
      await page.evaluate(async () => {
        const changed = new Promise((resolve,reject) => {
          const timeout=setTimeout(()=>reject(new Error('Worker upgrade timed out')),20000);
          navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(timeout);resolve();},{once:true});
        });
        const registration = await navigator.serviceWorker.getRegistration();
        await registration.update();
        await changed;
      });
      await active(source);
    };
    const heading = async p => {
      await page.goto(base + p, {waitUntil:'domcontentloaded'});
      return page.locator('h1').innerText();
    };
    const cached = async (p, expected) => page.waitForFunction(async ({p,expected}) => {
      const response = await caches.match(p);
      return !!response && (await response.text()).includes(expected);
    }, {p,expected});
    await page.goto(base + '/');
    await page.evaluate(async () => { await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}); await navigator.serviceWorker.ready; });
    await active(v57);
    check('v57 worker installed and controls phone viewport');
    assert.equal(await heading('/dashboard'),'v57 /dashboard');
    await cached('/dashboard','v57 /dashboard');
    await page.evaluate(() => caches.open('unrelated-app-cache'));
    script = oldQA; marker = 'old-qa';
    await upgrade(oldQA);
    assert.ok(await page.evaluate(()=>caches.has('unrelated-app-cache')));
    check('v57 to previous QA worker upgrades and removes obsolete RichGo cache only');
    for (const p of ['/dashboard','/privacy']) {
      assert.equal(await heading(p),'old-qa '+p);
      await cached(p,'old-qa '+p);
    }
    marker = 'old-qa-new-html';
    for (const p of ['/dashboard','/privacy']) {
      const count=hits.get(p);
      assert.equal(await heading(p),'old-qa '+p);
      assert.equal(hits.get(p),count,'Old worker should reproduce stale route with no network request');
      check('reproduced previous QA stale '+p);
    }
    script = fixed; marker = 'fixed-v1';
    await upgrade(fixed);
    assert.ok(await page.evaluate(()=>caches.has('unrelated-app-cache')));
    check('updated worker activates and removes only its obsolete caches');
    const routes=['/dashboard','/privacy','/privacy/','/help/','/terms/','/signup','/login','/home','/'];
    for (const p of routes) {
      assert.equal(await heading(p),'fixed-v1 '+p);
      await cached(p,'fixed-v1 '+p);
    }
    marker='fixed-v2';
    for (const p of routes) {
      const count=hits.get(p)||0;
      assert.equal(await heading(p),'fixed-v2 '+p);
      assert.ok(hits.get(p)>count,'Expected online network request '+p);
      await cached(p,'fixed-v2 '+p);
      check('online refreshed '+p+' and saved current offline copy');
    }
    assert.equal(await heading('/login?code=qa-synthetic-callback'),'fixed-v2 /login');
    assert.equal(await page.evaluate(async()=>!!(await caches.match('/login?code=qa-synthetic-callback'))),false);
    check('query-bearing document not stored in cache');
    const assetHits=hits.get('/assets/mark.svg');
    const asset=await page.evaluate(async()=>await (await fetch('/assets/mark.svg')).text());
    assert.ok(asset.includes('fixed-v1'));
    assert.equal(hits.get('/assets/mark.svg'),assetHits);
    check('static asset remains cache-first');
    for (const value of ['api-v1','api-v2']) {
      marker=value;
      assert.equal(await page.evaluate(async()=>await (await fetch('/rest/v1/qa')).text()),value);
    }
    assert.equal(await page.evaluate(async()=>!!(await caches.match('/rest/v1/qa'))),false);
    check('API stays excluded from worker cache');
    await context.setOffline(true);
    for (const p of ['/dashboard','/privacy','/help/']) {
      assert.equal(await heading(p),'fixed-v2 '+p);
      check('offline uses current cached '+p);
    }
    assert.equal(await heading('/never-visited'),'offline-fallback');
    check('offline uncached navigation uses fallback document');
    await context.setOffline(false);
    marker='reconnected';
    assert.equal(await heading('/dashboard'),'reconnected /dashboard');
    check('reconnection fetches current document');
  } finally {
    fs.mkdirSync(path.join(root,'qa-artifacts'),{recursive:true});
    fs.writeFileSync(path.join(root,'qa-artifacts','pwa-cache-results.json'),JSON.stringify(results,null,2));
    if (context) await context.close();
    if (browser) await browser.close();
    server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
