import { normalize, similarity } from "./text";
import type { Span } from "./types";

export interface QuoteCheck {
  ok: boolean;
  method: "exact" | "fuzzy" | "none";
  score: number;
  span?: Span;
}

/** Minimum similarity for a fuzzy match to count as "the client said this". */
export const FUZZY_THRESHOLD = 0.85;

/**
 * Quote-Lock: checks in code that `quote` really appears in `source`
 * (exact match after normalisation, or a close fuzzy match).
 * Returns the span in the ORIGINAL source so the UI can highlight it.
 */
export function verifyQuote(source: string, quote: string | undefined | null): QuoteCheck {
  if (!quote || !quote.trim()) return { ok: false, method: "none", score: 0 };
  const src = normalize(source);
  const q = normalize(quote).text;
  if (q.length < 2) return { ok: false, method: "none", score: 0 };

  const idx = src.text.indexOf(q);
  if (idx >= 0) {
    return { ok: true, method: "exact", score: 1, span: toSpan(src.map, idx, idx + q.length) };
  }

  // Fuzzy: slide windows that start on word boundaries, lengths around the quote length.
  const starts: number[] = [0];
  for (let i = 1; i < src.text.length; i++) if (src.text[i - 1] === " ") starts.push(i);
  let best = { score: 0, s: 0, e: 0 };
  const lens = [0.85, 0.92, 1, 1.08, 1.15].map((f) => Math.max(2, Math.round(q.length * f)));
  for (const s of starts) {
    for (const L of lens) {
      if (s + L > src.text.length + 2) continue;
      const w = src.text.slice(s, s + L);
      const sc = similarity(q, w);
      if (sc > best.score) best = { score: sc, s, e: Math.min(src.text.length, s + L) };
    }
  }
  if (best.score >= FUZZY_THRESHOLD) {
    let e = best.e;
    while (e < src.text.length && src.text[e] !== " ") e++;
    return { ok: true, method: "fuzzy", score: best.score, span: toSpan(src.map, best.s, e) };
  }
  return { ok: false, method: "none", score: best.score };
}

function toSpan(map: number[], s: number, e: number): Span {
  const start = map[s];
  const end = map[Math.max(s, e - 1)] + 1;
  return { start, end };
}
