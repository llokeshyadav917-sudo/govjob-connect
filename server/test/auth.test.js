import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import express from 'express';
import { createApp } from '../src/app.js';
import { hashPassword, verifyPassword } from '../src/modules/auth/auth.service.js';
import { createAuthRouter } from '../src/modules/auth/auth.routes.js';

test('password hashing and verification preserve credentials', async () => {
  const hash = await hashPassword('A-secure-passphrase');
  assert.notEqual(hash, 'A-secure-passphrase');
  assert.equal(await verifyPassword('A-secure-passphrase', hash), true);
  assert.equal(await verifyPassword('wrong-passphrase', hash), false);
});

test('registration validates email and password before account creation', async () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
  process.env.NODE_ENV = 'test';
  const app = createApp();

  const response = await request(app)
    .post('/api/v1/auth/register')
    .send({ name: 'A', email: 'not-an-email', password: 'short' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_REQUEST');
});

test('protected profile routes require authentication', async () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
  const app = createApp();

  const response = await request(app).get('/api/v1/auth/me');

  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'AUTH_REQUIRED');
});

test('public registration cannot create an administrator even when role is submitted', async () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
  process.env.NODE_ENV = 'test';
  let createdUser;
  const UserModel = {
    findOne() {
      return {
        select() {
          return Promise.resolve(null);
        }
      };
    },
    async create(user) {
      createdUser = { _id: 'public-user-1', ...user };
      return createdUser;
    }
  };
  const SessionModel = {
    async create() {
      return {};
    }
  };
  const app = express();
  app.use(express.json());
  app.use('/api/v1/auth', createAuthRouter(UserModel, SessionModel));

  const response = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Public User',
      email: 'PUBLIC@example.com',
      password: 'A-secure-passphrase',
      role: 'admin'
    });

  assert.equal(response.status, 201);
  assert.equal(createdUser.role, 'user');
  assert.equal(response.body.data.user.role, 'user');
});
