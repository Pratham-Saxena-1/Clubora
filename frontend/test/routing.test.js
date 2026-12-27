import assert from 'node:assert/strict';
import test from 'node:test';
import { isEntryPathname, isKnownAppPrefix } from '../src/utils/routing.js';

test('recognizes valid HTML entrypoints and flags unmatched document paths', () => {
  assert.equal(isEntryPathname('/'), true);
  assert.equal(isEntryPathname('/index.html'), true);
  assert.equal(isEntryPathname('/collection-review.html'), false);
  assert.equal(isEntryPathname('/unknown'), false);
  assert.equal(isEntryPathname('/clubs/bad-slug'), false);
  assert.equal(isEntryPathname('/host/anything'), false);
});

test('passes through internal Vite/API prefixes while flagging arbitrary app routes for 404 handling', () => {
  assert.equal(isKnownAppPrefix('/'), true);
  assert.equal(isKnownAppPrefix('/src/main.jsx'), true);
  assert.equal(isKnownAppPrefix('/assets/index.js'), true);
  assert.equal(isKnownAppPrefix('/uploads/logo.png'), true);
  assert.equal(isKnownAppPrefix('/api/clubs'), true);
  assert.equal(isKnownAppPrefix('/nonexistent-route'), false);
  assert.equal(isKnownAppPrefix('/verify/certificate/missing-id'), false);
});
