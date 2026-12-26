import assert from 'node:assert/strict';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('admin routes require a bearer token with the admin role', async () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
  const app = createApp();

  const missing = await request(app).get('/api/v1/admin/jobs');
  assert.equal(missing.status, 401);
  assert.equal(missing.body.error.code, 'AUTH_REQUIRED');

  const userToken = jwt.sign({ sub: 'user-1', role: 'user' }, process.env.JWT_SECRET);
  const forbidden = await request(app)
    .get('/api/v1/admin/jobs')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.body.error.code, 'ADMIN_REQUIRED');
});

test('admin job creation rejects malformed job data before database writes', async () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
  const app = createApp();
  const adminToken = jwt.sign({ sub: 'admin-1', role: 'admin' }, process.env.JWT_SECRET);

  const response = await request(app)
    .post('/api/v1/admin/jobs')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ state: 'XX', title: '' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_REQUEST');
});
