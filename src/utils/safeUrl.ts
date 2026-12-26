/**
 * Links and files come from records people type in, so a stored `javascript:` or `data:` URL
 * would run script in the viewer's session when clicked. Only web and mail links are followed.
 */
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/** The URL if it is safe to open, otherwise undefined (so an `href` renders no link). */
export function safeUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed, window.location.origin);
    return ALLOWED_PROTOCOLS.has(parsed.protocol) ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

/** Opens a stored URL in a new tab, without giving the new page a handle on this one. */
export function openSafeUrl(url: string | null | undefined): boolean {
  const safe = safeUrl(url);
  if (!safe) return false;
  window.open(safe, '_blank', 'noopener,noreferrer');
  return true;
}
