import { test } from 'node:test';
import assert from 'node:assert/strict';
import { logError, errorLog, clearErrors, errorReport } from '../src/core/errlog.js';

test('the error log folds repeats, keeps the last 20 and reports them', () => {
  clearErrors();
  for (let i = 0; i < 5; i++) logError(new Error('same'), 'loop');
  assert.equal(errorLog().length, 1);
  assert.equal(errorLog()[0].n, 5);
  for (let i = 0; i < 30; i++) logError(new Error(`e${i}`), 'loop');
  assert.equal(errorLog().length, 20);
  assert.equal(errorLog()[19].msg, 'e29');
  const r = errorReport({ version: '0.5.0' });
  assert.match(r, /version: 0\.5\.0/);
  assert.match(r, /loop: e29/);
  clearErrors();
  assert.equal(errorLog().length, 0);
});
