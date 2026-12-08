import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

// neon-api modules are ESM written as .js. Node loads those as ESM only when
// module detection is on, so re-run once under that flag and then continue.
if (!process.execArgv.includes('--experimental-detect-module')) {
  const r = spawnSync(process.execPath, ['--experimental-detect-module', ...process.execArgv, process.argv[1], ...process.argv.slice(2)], { stdio: 'inherit' });
  process.exit(r.status == null ? 1 : r.status);
}

const { partnerApplyProfileUrl } = await import('../neon-api/functions/api/partnerApply.js');

const appHtml = readFileSync(new URL('../v3/app/index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../v3/app/sw.js', import.meta.url), 'utf8');
const applySrc = readFileSync(new URL('../neon-api/functions/api/partnerApply.js', import.meta.url), 'utf8');

assert.equal(partnerApplyProfileUrl([{ id: 482 }]), '/app/#p/482');
assert.equal(partnerApplyProfileUrl([{ id: '482' }]), '/app/#p/482');
assert.equal(partnerApplyProfileUrl([{ id: 0 }]), '/app/#partners', 'a missing id stays on the list');
assert.equal(partnerApplyProfileUrl([{}]), '/app/#partners');
assert.equal(partnerApplyProfileUrl([]), '/app/#partners');
assert.equal(partnerApplyProfileUrl(null), '/app/#partners');
assert.equal(partnerApplyProfileUrl({ id: 9 }), '/app/#partners', 'a bare object is not a Supabase row list');
assert.match(applySrc, /returning:\s*'representation'/);
assert.doesNotMatch(applySrc, /returning:\s*'minimal'/);
assert.match(applySrc, /url:\s*partnerApplyProfileUrl\(ins\)/);

// Same hash parse render() uses on load and on hashchange.
function routeFromHash(hash) {
  const [name, ...rest] = (decodeURIComponent(String(hash || '').slice(1)) || 'home').split('/');
  return { name, arg: rest.join('/') };
}
assert.deepEqual(routeFromHash('#p/482'), { name: 'p', arg: '482' });
assert.deepEqual(routeFromHash('#p/482/extra'), { name: 'p', arg: '482/extra' });
assert.deepEqual(routeFromHash(''), { name: 'home', arg: '' });
assert.deepEqual(routeFromHash('#partners'), { name: 'partners', arg: '' });
assert.match(appHtml, /decodeURIComponent\(location\.hash\.slice\(1\)\) \|\| 'home'/);
assert.match(appHtml, /ROUTES\.p = async/);
assert.match(appHtml, /window\.addEventListener\('hashchange', render\)/);
// Cold start: the page calls render() after the listener is installed, so a
// window opened at /app/#p/<id> routes from the hash that is already set.
assert.match(appHtml, /type === 'open'[\s\S]*?\nrender\(\);\nloadMe\(\);/);

function applyOpenMessage(location, data) {
  const calls = [];
  const e = { data };
  if (e.data && e.data.type === 'open' && e.data.url) {
    const h = new URL(e.data.url, location.origin).hash || '#home';
    if (location.hash === h) calls.push('render'); else location.hash = h;
    return calls;
  }
  return calls;
}
const origin = 'https://crm.neongiantmoving.com';
{
  const location = { origin, hash: '#home' };
  const calls = applyOpenMessage(location, { type: 'open', url: origin + '/app/#p/482' });
  assert.equal(location.hash, '#p/482');
  assert.deepEqual(calls, []);
}
{
  const location = { origin, hash: '#p/482' };
  const calls = applyOpenMessage(location, { type: 'open', url: '/app/#p/482' });
  assert.equal(location.hash, '#p/482');
  assert.deepEqual(calls, ['render']);
}
{
  const location = { origin, hash: '#inbox' };
  applyOpenMessage(location, { type: 'open', url: origin + '/app/' });
  assert.equal(location.hash, '#home');
}
{
  const location = { origin, hash: '#inbox' };
  const calls = applyOpenMessage(location, { type: 'push', url: '/app/#p/1' });
  assert.equal(location.hash, '#inbox');
  assert.deepEqual(calls, []);
}
assert.match(appHtml, /e\.data\.type === 'open' && e\.data\.url/);
assert.match(appHtml, /new URL\(e\.data\.url, location\.origin\)\.hash \|\| '#home'/);
assert.match(appHtml, /if \(location\.hash === h\) render\(\); else location\.hash = h;/);

async function clickTarget(clients, url) {
  for (const c of clients) {
    let path = '';
    try { path = new URL(c.url).pathname; } catch (_) { path = ''; }
    if (path.startsWith('/app')) return { action: 'message', url, focused: c.id };
  }
  return { action: 'openWindow', url };
}
const profile = origin + '/app/#p/482';
assert.deepEqual(await clickTarget([
  { id: 'desktop', url: origin + '/' },
  { id: 'phone', url: origin + '/app/#inbox' },
], profile), { action: 'message', url: profile, focused: 'phone' });
assert.deepEqual(await clickTarget([
  { id: 'index', url: origin + '/app/index.html' },
], profile), { action: 'message', url: profile, focused: 'index' });
assert.deepEqual(await clickTarget([
  { id: 'portal', url: 'https://refer.neongiantmoving.com/' },
], profile), { action: 'openWindow', url: profile });
assert.deepEqual(await clickTarget([
  { id: 'bad', url: 'not a url' },
], profile), { action: 'openWindow', url: profile });
assert.match(sw, /const SHELL = 'ncrm-shell-v10'/);
assert.match(sw, /path\.startsWith\('\/app'\)/);
assert.match(sw, /c\.postMessage\(\{ type: 'open', url \}\)/);
assert.match(sw, /self\.clients\.openWindow\(url\)/);
assert.doesNotMatch(sw, /c\.navigate/);

console.log('push-profile-open: ok');
