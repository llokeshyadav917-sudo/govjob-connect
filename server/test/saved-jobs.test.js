import assert from 'node:assert/strict';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('saved job routes require authentication', async () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
  const app = createApp();

  const response = await request(app).get('/api/v1/users/me/saved-jobs');

  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'AUTH_REQUIRED');
});

test('saved job routes reject malformed job IDs', async () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
  const app = createApp();
  const token = jwt.sign(
    { sub: '507f1f77bcf86cd799439011', role: 'user', status: 'active' },
    process.env.JWT_SECRET,
    { issuer: 'govjob-connect', audience: 'govjob-connect-web' }
  );

  const response = await request(app)
    .put('/api/v1/users/me/saved-jobs/not-an-id')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_JOB_ID');
});

test('alert preferences reject unknown states', async () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
  const app = createApp();
  const token = jwt.sign(
    { sub: '507f1f77bcf86cd799439011', role: 'user', status: 'active' },
    process.env.JWT_SECRET,
    { issuer: 'govjob-connect', audience: 'govjob-connect-web' }
  );

  const response = await request(app)
    .put('/api/v1/users/me/alert-preferences/me')
    .set('Authorization', `Bearer ${token}`)
    .send({ newJobs: true, deadlines: false, states: ['KA'] });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_REQUEST');
});
