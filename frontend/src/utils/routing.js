const ENTRY_PATHNAMES = new Set(['/', '/index.html', '/collection-review.html']);

/**
 * Returns true if the URL pathname maps to one of Clubora's known HTML entrypoints.
 */
export function isEntryPathname(pathname = '/') {
  return ENTRY_PATHNAMES.has(pathname || '/');
}

const KNOWN_INTERNAL_PREFIXES = ['/@', '/src/', '/node_modules/', '/assets/', '/uploads/', '/api/'];

/**
 * Returns true if the request path should pass through Vite without forcing an HTTP 404.
 */
export function isKnownAppPrefix(pathname = '/') {
  if (isEntryPathname(pathname)) return true;
  return KNOWN_INTERNAL_PREFIXES.some(prefix => pathname.startsWith(prefix));
}
