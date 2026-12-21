/**
 * Static assets: one stylesheet, one script, the icon and the local fonts.
 *
 * The URL path and the on-disk path are identical below /assets, so every
 * reference in the HTML resolves to a real file.
 */

import { asset, text } from "../server/respond.ts";

const ASSET_ROOT = new URL("../public/", import.meta.url);

const CONTENT_TYPES: Record<string, string> = {
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  svg: "image/svg+xml",
  woff2: "font/woff2",
  ico: "image/x-icon",
  png: "image/png",
};

/** Reject anything that is not a plain relative asset name. */
function resolveAsset(name: string): { url: URL; contentType: string } | null {
  if (!/^[A-Za-z0-9_./-]+$/.test(name)) return null;
  if (name.includes("..")) return null;
  const extension = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
  const contentType = CONTENT_TYPES[extension];
  if (!contentType) return null;
  return { url: new URL(name, ASSET_ROOT), contentType };
}

export async function serveAsset(name: string): Promise<Response> {
  const resolved = resolveAsset(name);
  if (!resolved) return text("Not found", 404);
  try {
    const bytes = await Deno.readFile(resolved.url);
    return asset(bytes, resolved.contentType);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return text("Not found", 404);
    throw error;
  }
}
