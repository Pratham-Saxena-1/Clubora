import assert from 'node:assert/strict';
import test from 'node:test';
import { hasSeenIntro, INTRO_SEEN_KEY, markIntroSeen } from '../src/utils/introStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
  };
}

test('intro loader runs once per opened session and skips subsequent refreshes', () => {
  const firstTabSession = createMemoryStorage();
  assert.equal(hasSeenIntro(firstTabSession), false);

  markIntroSeen(firstTabSession);
  assert.equal(firstTabSession.getItem(INTRO_SEEN_KEY), '1');
  assert.equal(hasSeenIntro(firstTabSession), true);

  const reopenedSession = createMemoryStorage();
  assert.equal(hasSeenIntro(reopenedSession), false);
});

test('introStorage helpers handle missing or throwing sessionStorage without crashing', () => {
  assert.equal(hasSeenIntro(null), false);
  markIntroSeen(null);

  const blockedStorage = {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('QuotaExceededError'); },
  };
  assert.equal(hasSeenIntro(blockedStorage), false);
  assert.doesNotThrow(() => markIntroSeen(blockedStorage));
});
