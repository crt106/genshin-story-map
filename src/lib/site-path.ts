const base = (import.meta.env.BASE_URL ?? '/').replace(/\/?$/, '/');

export function sitePath(path: string): string {
  if (!path || path.startsWith('http://') || path.startsWith('https://') || path.startsWith('#')) {
    return path;
  }
  const clean = path.startsWith('/') ? path.slice(1) : path;
  return `${base}${clean}`;
}
