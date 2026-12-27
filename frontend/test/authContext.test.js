import assert from 'node:assert/strict';
import test from 'node:test';
import { readStoredAuth } from '../src/utils/authStorage.js';

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

test('readStoredAuth recovers safely from corrupted localStorage JSON without throwing', () => {
  const bad = createMemoryStorage({ token: 'abc', user: '{corrupted-json' });
  assert.equal(readStoredAuth(bad), null);
  assert.equal(bad.getItem('token'), null);
  assert.equal(bad.getItem('user'), null);

  const partial = createMemoryStorage({ token: 'abc', user: JSON.stringify({ name: 'NoID' }) });
  assert.equal(readStoredAuth(partial), null);

  const valid = createMemoryStorage({
    token: 'jwt',
    user: JSON.stringify({ id: 'u1', role: 'Student', name: 'Riya' }),
  });
  assert.deepEqual(readStoredAuth(valid), { id: 'u1', role: 'Student', name: 'Riya' });
});
