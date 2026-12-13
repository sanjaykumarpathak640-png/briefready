import { maskPII } from "./text";
import type { ProjectType } from "./types";

export interface SharePayload {
  q: string; // request
  t?: ProjectType | "auto";
  r?: string; // client reply
}

function toB64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/**
 * Build a link that carries the request (and reply) inside the URL fragment.
 * The fragment is never sent to any server; phone numbers and emails can be hidden first.
 */
export function makeShareUrl(base: string, p: SharePayload, hidePII: boolean): string {
  const payload: SharePayload = { q: hidePII ? maskPII(p.q) : p.q, t: p.t };
  if (p.r) payload.r = hidePII ? maskPII(p.r) : p.r;
  return `${base}#r=${toB64Url(JSON.stringify(payload))}`;
}

export function readShareHash(hash: string): SharePayload | null {
  const m = hash.match(/[#&]r=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    const p = JSON.parse(fromB64Url(m[1]));
    if (typeof p?.q !== "string" || !p.q.trim()) return null;
    return { q: p.q.slice(0, 5000), t: p.t, r: typeof p.r === "string" ? p.r.slice(0, 5000) : undefined };
  } catch {
    return null;
  }
}
