const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
process.env.CORS_ORIGINS = 'https://allowed.example';
test('health and invalid visitor registration', async () => {
  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const health = await fetch(base + '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('cache-control'), 'no-store');
    assert.equal(health.headers.get('x-powered-by'), null);

    assert.equal((await health.json()).ok, true);
    const response = await fetch(base + '/api/checkin', {method:'POST',headers:{'content-type':'application/json'},body:'{}'});
    assert.equal(response.status,400);
    assert.ok((await response.json()).error);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});

test('hosted data routes require private pilot access', async () => {
  const serverPath = require.resolve('../server');
  const previous = { VERCEL: process.env.VERCEL, APP_ACCESS_PASSWORD: process.env.APP_ACCESS_PASSWORD };
  const password = 'test-only-private-pilot-password';
  const cases = [["/api/ledger","GET"],["/api/hosts","GET"],["/api/pass/no-such-pass/qr","GET"],["/api/checkin","POST"],["/api/checkout","POST"]];
  try {
    process.env.VERCEL = '1';
    for (const configured of [false, true]) {
      if (configured) process.env.APP_ACCESS_PASSWORD = password;
      else delete process.env.APP_ACCESS_PASSWORD;
      delete require.cache[serverPath];
      const server = require(serverPath).listen(0, '127.0.0.1');
      try {
        await once(server, 'listening');
        const base = 'http://127.0.0.1:' + server.address().port;
        assert.equal((await fetch(base + '/api/health')).status, 200);
        for (const [path, method] of cases) {
          const response = await fetch(base + path, { method });
          assert.equal(response.status, configured ? 401 : 503, method + ' ' + path);
        }
        if (configured) {
          const request = async (secret) => fetch(base + '/api/checkin', {
            method: 'POST',
            headers: {
              Authorization: 'Basic ' + Buffer.from('operator:' + secret).toString('base64'),
              'Content-Type': 'application/json',
            },
            body: '{}',
          });
          assert.equal((await request('incorrect')).status, 401);
          assert.equal((await request(password)).status, 400);
        }
      } finally {
        server.closeAllConnections();
        await new Promise(resolve => server.close(resolve));
      }
    }
  } finally {
    delete require.cache[serverPath];
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('CORS rejects disallowed origins without permissive headers and allows same-origin / allowlisted', async () => {
  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const post = (origin, body) => fetch(base + '/api/checkin', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Origin: origin },
      body: JSON.stringify(body),
    });

    // Disallowed cross-origin write: rejected, no CORS headers, never a 500.
    const evil = await post('https://evil.example', {});
    assert.equal(evil.status, 403);
    assert.equal(evil.headers.get('access-control-allow-origin'), null);
    assert.equal(evil.headers.get('access-control-allow-credentials'), null);

    // Disallowed preflight: no permissive CORS headers.
    const pre = await fetch(base + '/api/checkin', {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' },
    });
    assert.equal(pre.headers.get('access-control-allow-origin'), null);
    assert.equal(pre.headers.get('access-control-allow-methods'), null);

    // Same-origin browser write (the production failure): reaches validation, not the CORS error.
    const same = await post(base, {});
    assert.equal(same.headers.get('access-control-allow-origin'), base);
    assert.equal(same.status, 400);

    // Explicitly allowlisted origin is allowed and echoed.
    const allowed = await post('https://allowed.example', {});
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://allowed.example');
    assert.equal(allowed.status, 400);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});

test('CORS ignores untrusted forwarded headers and mismatched origin schemes', async () => {
  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const post = (origin, extraHeaders) => fetch(base + '/api/checkin', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Origin: origin, ...(extraHeaders || {}) },
      body: JSON.stringify({}),
    });

    // Spoofed X-Forwarded-Host must not grant same-origin status to a
    // different origin (a direct connection is not a trusted proxy).
    const spoofed = await post('https://evil.example', { 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'https', 'x-forwarded-port': '443' });
    assert.equal(spoofed.status, 403);
    assert.equal(spoofed.headers.get('access-control-allow-origin'), null);

    // Mismatched scheme (https:// against an http server) must not be same-origin.
    const schemeMismatch = await post(base.replace(/^http:/, 'https:'));
    assert.equal(schemeMismatch.status, 403);
    assert.equal(schemeMismatch.headers.get('access-control-allow-origin'), null);

    // Hosted-origin policy uses explicit deployment configuration, not headers.
    const old = Object.fromEntries(['VERCEL', 'VERCEL_ENV', 'VERCEL_URL', 'VERCEL_BRANCH_URL'].map(key => [key, process.env[key]]));
    try {
      process.env.VERCEL = '1';
      process.env.VERCEL_ENV = 'preview';
      process.env.VERCEL_URL = 'launch-test.vercel.app';
      delete process.env.VERCEL_BRANCH_URL;
      const deployed = await post('https://launch-test.vercel.app');
      assert.equal(deployed.headers.get('access-control-allow-origin'), 'https://launch-test.vercel.app');
      const forged = await post('https://evil.example', { 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'https', 'x-forwarded-port': '443' });
      assert.equal(forged.status, 403);
      assert.equal(forged.headers.get('access-control-allow-origin'), null);
      const wrongScheme = await post('http://launch-test.vercel.app');
      assert.equal(wrongScheme.status, 403);
      const wrongPort = await post('https://launch-test.vercel.app:444');
      assert.equal(wrongPort.status, 403);
      const localOnHosted = await post(base);
      assert.equal(localOnHosted.status, 403);
    } finally {
      for (const [key, value] of Object.entries(old)) {
        if (value === undefined) delete process.env[key]; else process.env[key] = value;
      }
    }

    // Same scheme, host and port remains allowed.
    const same = await post(base);
    assert.equal(same.headers.get('access-control-allow-origin'), base);
    assert.equal(same.status, 400);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});

test('checkin reports truthful notification state (no SMS claim)', async () => {
  const app = require('../server');
  const fs2 = require('node:fs');
  const path2 = require('node:path');
  const html = fs2.readFileSync(path2.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(/notified via Slack\/SMS/i.test(html), false);
  for (const f of ['index.html', 'app.js']) {
    const src = fs2.readFileSync(path2.join(__dirname, '..', f), 'utf8');
    assert.equal(/notified via Slack|SMS alert was sent|texted your host/i.test(src), false, f + ' must not claim SMS delivery');
  }
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const res = await fetch(base + '/api/checkin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Test Visitor', phone: '5550100123', purpose: 'Meeting', host: 'Test Host' }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.ok(body.notify === 'none' || body.notify === 'slack');
    assert.equal(body.notify, process.env.SLACK_WEBHOOK_URL ? 'slack' : 'none');
  } finally { server.closeAllConnections(); await new Promise(r => server.close(r)); }
});


test('Google account mode fails closed and uses only user-token account table requests', () => {
  const { execFileSync } = require('node:child_process');
  execFileSync(process.execPath, ['-e', "const assert = require('node:assert/strict');\nconst { once } = require('node:events');\nconst actualFetch = global.fetch;\nlet reads = 0;\nglobal.fetch = async (input, options = {}) => {\n  const url = new URL(input);\n  if (url.hostname !== 'project.example') return actualFetch(input, options);\n  if (url.pathname === '/auth/v1/user') {\n    assert.equal(options.headers.apikey, 'test-publishable');\n    if (options.headers.Authorization !== 'Bearer synthetic-session') return new Response('{}', {status:401});\n    return new Response(JSON.stringify({id:'11111111-1111-4111-8111-111111111111', role:'authenticated', app_metadata:{providers:['google']}}));\n  }\n  if (url.pathname === '/rest/v1/guest_passes_accounts') {\n    assert.equal(options.headers.apikey, 'test-publishable');\n    assert.equal(options.headers.Authorization, 'Bearer synthetic-session');\n    reads++;\n    return new Response('[]');\n  }\n  throw new Error('Unexpected test request');\n};\n(async () => {\n  const server = require('./server').listen(0,'127.0.0.1');\n  try {\n    await once(server,'listening');\n    const base = 'http://127.0.0.1:' + server.address().port;\n    const noAuth = await actualFetch(base + '/api/ledger');\n    assert.equal(noAuth.status,401);\n    const invalid = await actualFetch(base + '/api/ledger',{headers:{Cookie:'__Host-vr-session=bad'}});\n    assert.equal(invalid.status,401);\n    assert.equal(reads,0);\n    const logged = await actualFetch(base + '/api/ledger',{headers:{Cookie:'__Host-vr-session=synthetic-session'}});\n    assert.equal(logged.status,200);\n    assert.equal(reads,1);\n    const blockedPage = await actualFetch(base + '/', {redirect:'manual'});\n    assert.equal(blockedPage.status,303);\n    for (const path of ['/', '/index.html']) {\n      const page = await actualFetch(base + path,{headers:{Cookie:'__Host-vr-session=synthetic-session'}});\n      assert.equal(page.status,200);\n      assert.match(await page.text(), /<!DOCTYPE html>/i);\n    }\n    const login = await actualFetch(base + '/auth/google',{redirect:'manual'});\n    assert.equal(login.status,303);\n    assert.equal(new URL(login.headers.get('location')).searchParams.get('provider'),'google');\n    assert.match(login.headers.get('set-cookie'),/HttpOnly/);\n    assert.match(login.headers.get('set-cookie'),/Secure/);\n    const csrf = await actualFetch(base + '/auth/logout',{method:'POST',headers:{Origin:'https://evil.example'}});\n    assert.equal(csrf.status,403);\n    const logout = await actualFetch(base + '/auth/logout',{method:'POST',redirect:'manual',headers:{Origin:'https://guestpass-qr.vercel.app',Cookie:'__Host-vr-session=synthetic-session'}});\n    assert.equal(logout.status,303);\n    assert.match(logout.headers.get('set-cookie'),/__Host-vr-session=/);\n  } finally {server.closeAllConnections(); await new Promise(r=>server.close(r));}\n})().catch(e=>{console.error(e);process.exitCode=1;});"], {cwd:require('node:path').join(__dirname,'..'),timeout:20000,env:{...process.env,APP_AUTH_MODE:'google',APP_AUTH_ORIGIN:'https://guestpass-qr.vercel.app',SUPABASE_URL:'https://project.example',SUPABASE_PUBLISHABLE_KEY:'test-publishable',SUPABASE_SERVICE_ROLE_KEY:'test-service-role-must-not-be-used',APP_ACCESS_PASSWORD:'',NODE_ENV:'production'},stdio:'pipe'});
});


test('Vercel includes protected dashboard HTML in the server bundle', () => {
  const config = require('../vercel.json');
  const server = config.builds.find(b => b.src === 'server.js');
  assert.ok(server.config.includeFiles.includes('index.html'));
  assert.equal(config.routes.find(r => r.src === '/').dest, '/server.js');
  assert.equal(config.routes.at(-1).dest, '/server.js');
});
