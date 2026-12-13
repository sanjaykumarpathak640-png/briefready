import type { Span } from "./types";

/** Characters that separate clauses inside a message. */
const CLAUSE_BREAK = /[.!?](?=\s|$)|[;\n।]|,(?!\d{3})|\s(?:and|aur|but|lekin|par|also|plus|then|phir|और|लेकिन|पर|फिर)\s/gi;

export interface Clause extends Span {
  text: string;
}

/** Split text into clauses, keeping offsets into the original string. */
export function clauses(text: string): Clause[] {
  const out: Clause[] = [];
  let last = 0;
  const re = new RegExp(CLAUSE_BREAK.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    push(last, m.index);
    last = m.index + m[0].length;
  }
  push(last, text.length);
  return out;

  function push(s: number, e: number) {
    while (s < e && /\s/.test(text[s])) s++;
    while (e > s && /\s/.test(text[e - 1])) e--;
    if (e > s) out.push({ start: s, end: e, text: text.slice(s, e) });
  }
}

export function clauseAt(cls: Clause[], index: number): Clause | undefined {
  return cls.find((c) => index >= c.start && index < c.end);
}

/** Trim a quote span to at most `max` chars while keeping the anchor inside it. */
export function tightSpan(text: string, clause: Span, anchor: Span, max = 70): Span {
  if (clause.end - clause.start <= max) return { start: clause.start, end: clause.end };
  let s = Math.max(clause.start, anchor.start - Math.floor((max - (anchor.end - anchor.start)) / 2));
  let e = Math.min(clause.end, s + max);
  s = Math.max(clause.start, e - max);
  // snap to word boundaries
  while (s > clause.start && /\S/.test(text[s - 1])) s--;
  while (e < clause.end && /\S/.test(text[e])) e++;
  return { start: s, end: e };
}

export interface Normalized {
  text: string;
  /** map[i] = index in original string of normalized char i */
  map: number[];
}

/** Lower-case, unify quotes and dashes, drop most punctuation, collapse spaces — keeping an index map. */
export function normalize(src: string): Normalized {
  let text = "";
  const map: number[] = [];
  let prevSpace = true;
  for (let i = 0; i < src.length; i++) {
    let ch = src[i].toLowerCase();
    if (/[‘’`´]/.test(ch)) ch = "'";
    if (/[“”]/.test(ch)) ch = '"';
    if (/[–—]/.test(ch)) ch = "-";
    if (/[\s"'()[\]{}*_~,.!?;:।]/.test(ch)) ch = " ";
    if (ch === " ") {
      if (prevSpace) continue;
      prevSpace = true;
    } else prevSpace = false;
    text += ch;
    map.push(i);
  }
  if (text.endsWith(" ")) {
    text = text.slice(0, -1);
    map.pop();
  }
  return { text, map };
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = new Array(b.length + 1);
  let cur = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[b.length];
}

export function similarity(a: string, b: string): number {
  const max = Math.max(a.length, b.length);
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max;
}

/** Mask phone numbers and emails with same-length characters so offsets stay valid. */
export function maskPII(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, (m) => "x".repeat(m.length))
    .replace(/(?:\+?\d[\d\s-]{8,}\d)/g, (m) => (m.replace(/\D/g, "").length >= 10 ? m.replace(/\d/g, "•") : m));
}

let counter = 0;
export function uid(prefix = "i"): string {
  counter = (counter + 1) % 1e9;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}`;
}

export function cap(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
