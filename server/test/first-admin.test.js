import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createFirstAdmin,
  normalizeBootstrapEmail,
  validateBootstrapPassword
} from '../src/modules/auth/first-admin.service.js';
import { User } from '../src/modules/users/user.model.js';

function queryResult(value) {
  return {
    select() {
      return {
        lean: async () => value
      };
    }
  };
}

test('first-admin bootstrap normalizes email and hashes the password', async () => {
  let created;
  let hashedPassword;
  const UserModel = {
    findOne(query) {
      return queryResult(null);
    },
    async create(user) {
      created = { _id: 'admin-1', ...user };
      return created;
    }
  };

  const result = await createFirstAdmin({
    email: '  Owner@Example.COM ',
    password: 'A-secure-passphrase',
    UserModel,
    passwordHasher: async (password) => {
      hashedPassword = `hashed:${password}`;
      return hashedPassword;
    }
  });

  assert.equal(normalizeBootstrapEmail('  Owner@Example.COM '), 'owner@example.com');
  assert.equal(created.email, 'owner@example.com');
  assert.equal(created.name, 'Administrator');
  assert.equal(created.role, 'admin');
  assert.equal(created.status, 'active');
  assert.equal(created.passwordHash, hashedPassword);
  assert.equal(result.role, 'admin');
});

test('first-admin bootstrap refuses if an administrator already exists', async () => {
  let createCalled = false;
  const UserModel = {
    findOne() {
      return queryResult({ _id: 'existing-admin' });
    },
    async create() {
      createCalled = true;
    }
  };

  await assert.rejects(
    createFirstAdmin({
      email: 'owner@example.com',
      password: 'A-secure-passphrase',
      UserModel,
      passwordHasher: async () => 'unused-hash'
    }),
    /administrator account already exists/i
  );
  assert.equal(createCalled, false);
});

test('first-admin bootstrap refuses an existing email without mutating it', async () => {
  let calls = 0;
  let createCalled = false;
  const UserModel = {
    findOne() {
      calls += 1;
      return queryResult(calls === 1 ? null : { _id: 'existing-user' });
    },
    async create() {
      createCalled = true;
    }
  };

  await assert.rejects(
    createFirstAdmin({
      email: 'owner@example.com',
      password: 'A-secure-passphrase',
      UserModel,
      passwordHasher: async () => 'unused-hash'
    }),
    /account already uses that email/i
  );
  assert.equal(createCalled, false);
});

test('first-admin bootstrap validates password length', () => {
  assert.throws(() => validateBootstrapPassword('short'), /10 and 128/);
  assert.doesNotThrow(() => validateBootstrapPassword('A-secure-passphrase'));
});

test('user model has a partial unique index for administrator role', () => {
  const indexes = User.schema.indexes();
  const adminIndex = indexes.find(([fields, options]) =>
    fields.role === 1 &&
    options.unique === true &&
    options.partialFilterExpression?.role === 'admin'
  );
  assert.ok(adminIndex);
});
