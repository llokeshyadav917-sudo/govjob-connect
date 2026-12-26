import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createImportIdentity } from '../src/integrations/import.service.js';
import { createSourceAdapter } from '../src/integrations/registry.js';

test('import identity is stable for the source and notification', () => {
  const first = createImportIdentity('source-1', 'notification-42');
  const second = createImportIdentity('source-1', 'notification-42');
  assert.equal(first, second);
  assert.notEqual(first, createImportIdentity('source-2', 'notification-42'));
  assert.match(first, /^[a-f0-9]{64}$/);
});

test('approved feed adapter rejects non-HTTPS URLs', async () => {
  const adapter = createSourceAdapter({
    name: 'Test official source',
    officialHost: 'example.gov.in',
    feedUrl: 'http://example.gov.in/jobs'
  });
  await assert.rejects(() => adapter.check(), /HTTPS/);
});
