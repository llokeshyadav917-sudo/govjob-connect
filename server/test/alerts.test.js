import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEventKey } from '../src/modules/alerts/alerts.service.js';
import { DevelopmentEmailAdapter } from '../src/integrations/email.adapter.js';

test('notification event keys are deterministic and deduplicated', () => {
  const first = createEventKey('deadline', 'user-1', 'job-1');
  assert.equal(first, createEventKey('deadline', 'user-1', 'job-1'));
  assert.notEqual(first, createEventKey('new_job', 'user-1', 'job-1'));
  assert.match(first, /^[a-f0-9]{64}$/);
});

test('development mail adapter delivers only to the development sink', async () => {
  process.env.NODE_ENV = 'test';
  const originalLog = console.log;
  const lines = [];
  console.log = (...args) => lines.push(args.join(' '));
  try {
    const result = await new DevelopmentEmailAdapter().send({
      to: 'user@example.com',
      subject: 'Test',
      text: 'Test body'
    });
    assert.equal(result.delivered, true);
    assert.equal(lines.length, 1);
  } finally {
    console.log = originalLog;
  }
});
