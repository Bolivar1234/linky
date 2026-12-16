// Run after the marketing and frontend releases. Never send a session cookie.
// Following redirects here would let a login form count as a working homepage.
import assert from 'node:assert/strict';

const origin = new URL(process.argv[2] || 'https://abtme.nyc').origin;
const failures = [];
async function check(path, markers) {
  try {
    const response = await fetch(new URL(path, origin), {
      redirect: 'manual',
      signal: AbortSignal.timeout(20000),
    });
    assert.equal(
      response.status,
      200,
      `${response.status} ${response.headers.get('location') || response.statusText}`
    );
    const html = (await response.text()).replace(
      /<script\b[^>]*>[\s\S]*?<\/script>/gi,
      ''
    );
    for (const marker of markers) {
      assert.ok(html.includes(marker), `missing ${marker}`);
    }
    console.log('PASS', path);
  } catch (error) {
    failures.push(path);
    console.error('FAIL', path, error.message);
  }
}
const hero = [
  'nyc-taxi.png',
  'Your own',
  'Brooklyn',
  'href="/login"',
  'href="/signup"',
  'href="/i/explore"',
];
await check('/', hero);
await check('/?ref=ig', hero);
await check('/signup', ['Create your page', 'Continue with Email']);
await check('/login', ['Sign in', 'Continue with Email']);
await check('/i/explore', ['Meet your neighbors', 'href="/signup"']);
if (origin === 'https://abtme.nyc') {
  const target = await fetch('https://www.abtme.nyc/?ref=ig', {
    redirect: 'manual',
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(target.status, 308);
  assert.equal(target.headers.get('location'), origin + '/?ref=ig');
}
if (failures.length) process.exitCode = 1;
