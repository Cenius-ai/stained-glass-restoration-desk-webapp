/**
 * One-line confirmation notices.
 *
 * Redirects carry a short code, never free text, so a crafted query string can
 * never inject a message into the page.
 */

export const FLASH_MESSAGES: Record<string, string> = {
  "window-saved": "Window saved.",
  "window-deleted": "Window deleted, along with its surveys, firings and approvals.",
  "survey-saved": "Panel condition survey recorded.",
  "firing-saved": "Kiln firing logged.",
  "approval-saved": "Conservation treatment approval recorded.",
};

export function readFlash(url: URL): string | null {
  const code = url.searchParams.get("notice");
  if (!code) return null;
  return FLASH_MESSAGES[code] ?? null;
}

export function flashHref(path: string, code: string): string {
  return `${path}?notice=${encodeURIComponent(code)}`;
}
