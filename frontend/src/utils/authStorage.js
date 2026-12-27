export function readStoredAuth(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return null;
  try {
    const token = storage.getItem('token');
    const rawUser = storage.getItem('user');
    if (!token || !rawUser) return null;
    const parsed = JSON.parse(rawUser);
    if (!parsed || typeof parsed !== 'object' || !parsed.id || !parsed.role) {
      return null;
    }
    return parsed;
  } catch {
    storage.removeItem('token');
    storage.removeItem('user');
    return null;
  }
}
