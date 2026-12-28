const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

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
  const app = read('app.js');
  const start = app.indexOf('function safeHttpUrl(url)');
  const end = app.indexOf('function playerMarkup(', start);
  assert.ok(start > 0 && end > start, 'helpers not found');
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
