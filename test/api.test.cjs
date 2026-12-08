const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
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
