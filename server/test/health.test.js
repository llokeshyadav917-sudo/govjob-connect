import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp();

test('liveness endpoint returns a non-sensitive status', async () => {
  const response = await request(app).get('/api/v1/health/live');

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { data: { status: 'ok' } });
  assert.ok(response.headers['x-request-id']);
});

test('unknown API routes return the standard error envelope', async () => {
  const response = await request(app).get('/api/v1/unknown');

  assert.equal(response.status, 404);
  assert.equal(response.body.error.code, 'NOT_FOUND');
  assert.ok(response.body.error.requestId);
});
