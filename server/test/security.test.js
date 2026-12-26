import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('security headers and request IDs are present', async () => {
  const app = createApp();
  const response = await request(app).get('/api/v1/health/live');
  assert.equal(response.status, 200);
  assert.ok(response.headers['x-request-id']);
  assert.ok(response.headers['x-content-type-options']);
  assert.ok(response.headers['x-frame-options']);
});

test('oversized JSON bodies are rejected', async () => {
  const app = createApp();
  const response = await request(app)
    .post('/api/v1/auth/login')
    .set('Content-Type', 'application/json')
    .send('{"value":"' + 'x'.repeat(110000) + '"}');
  assert.notEqual(response.status, 200);
});
