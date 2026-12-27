export const INTRO_SEEN_KEY = 'clubora_intro_seen';

function defaultSessionStorage() {
  return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
}

export function hasSeenIntro(storage = defaultSessionStorage()) {
  if (!storage) return false;
  try {
    return storage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeen(storage = defaultSessionStorage()) {
  if (!storage) return;
  try {
    storage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Ignore storage failures in restricted browser modes.
  }
}
