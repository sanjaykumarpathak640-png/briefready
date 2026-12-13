import { ASSETS, BUILDER_PROVIDES, CLIENT_PROVIDES, DELIVERABLES, FEATURES, FIELDS } from "./catalog";
import { APPROX, VAGUE } from "./lexicon";
import { verifyQuote } from "./quoteLock";
import { cap, clauseAt, clauses, tightSpan, uid, type Clause } from "./text";
import type { FieldId, Item, ProjectType, Span, Status } from "./types";

const MONTHS =
  "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const HI_MONTHS = "जनवरी|फ़रवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|सितम्बर|अक्टूबर|नवंबर|नवम्बर|दिसंबर|दिसम्बर";
const DAYS = "monday|tuesday|wednesday|thursday|friday|saturday|sunday|somvar|mangalvar|budhvar|guruvar|shukravar|shanivar|ravivar";
const FESTIVALS = "diwali|deepawali|holi|eid|christmas|new year|navratri|durga puja|chhath|rakhi|raksha bandhan|independence day|republic day|valentine'?s day|dussehra";

const DEADLINE_RES: RegExp[] = [
  new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s*(?:of\\s*)?(?:${MONTHS})\\b(?:\\s*\\d{4})?`, "gi"),
  new RegExp(`\\b(?:${MONTHS})\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?:,?\\s*\\d{4})?`, "gi"),
  /\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/g,
  /\b\d{1,2}\.\d{1,2}\.\d{2,4}\b/g,
  /\b(?:within|in|under|next)\s+\d+\s*(?:days?|weeks?|months?)\b/gi,
  /\b\d+\s*(?:days?|weeks?|months?|din|dino|dinon|hafte|hafton|mahine|mahina)\s*(?:me|mein|main|tak|ke andar|ke andr|within)\b/gi,
  /\b(?:within|in)\s+(?:a|one|two|three|four)\s+(?:days?|weeks?|months?)\b/gi,
  new RegExp(`\\b(?:by|before|till|until|on)\\s+(?:${DAYS}|tomorrow|next week|next month|end of (?:the )?(?:week|month)|month end)\\b`, "gi"),
  new RegExp(`\\b(?:${DAYS}|kal|parso|agle hafte|next week|next month|month end|is mahine|end of month)\\s*(?:tak|se pehle)\\b`, "gi"),
  new RegExp(`\\b(?:${FESTIVALS})\\s*(?:se pehle|tak|before|ke pehle)\\b`, "gi"),
  new RegExp(`\\b(?:before|by|till)\\s+(?:${FESTIVALS})\\b`, "gi"),
  // Hindi (Devanagari)
  new RegExp(`\\d{1,2}\\s*(?:${HI_MONTHS})(?![\\p{L}\\p{M}])`, "giu"),
  /\d+\s*(?:दिन|दिनों|हफ्ते|हफ़्ते|हफ्तों|महीने|महीनों)\s*(?:में|तक|के अंदर)/gu,
  /(?:दिवाली|होली|ईद|क्रिसमस|नए साल)\s*(?:से पहले|तक)/gu,
];

const BUDGET_RES: RegExp[] = [
  /(?:₹|\brs\.?|\binr|\brupees?)\s*\d[\d,]*(?:\.\d+)?\s*(?:k|lakhs?|lacs?|l|thousand|hazaa?r)?\b/gi,
  /\b\d[\d,]*(?:\.\d+)?\s*(?:k|lakhs?|lacs?|thousand|hazaa?r|rupees?|rs)\b/gi,
  /\$\s*\d[\d,]*(?:\.\d+)?\s*k?\b/gi,
  /\d[\d,]*(?:\.\d+)?\s*(?:हज़ार|हजार|लाख|रुपये|रुपए)(?![\p{L}\p{M}])/giu,
];
const BUDGET_CONTEXT = /₹|\brs\b|\binr\b|rupee|lakh|lac|\bbudget|price|cost|pay|charge|paisa|paise|fees?|rate|kharcha|amount|\$|बजट|पैसे|कीमत|रुपये|रुपए|खर्च/i;

const PAGES_COUNT = /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|ek)\s*[- ]?(?:pages?|pager|screens?)\b|\d+\s*(?:पेज|पन्ने|पेजों)(?![\p{L}\p{M}])/giu;
const PAGES_SINGLE = /\b(?:single[- ]page|one[- ]pager|landing page)\b/gi;
const PAGE_NAMES = /\b(?:home|about(?: us)?|services|contact(?: us)?|gallery|pricing|faq|careers|blog|team|products?|shop|menu|login|dashboard|profile|cart|checkout|settings)\b/gi;
const PLATFORM_RE = /\b(?:android|ios|iphone|both platforms?|cross[- ]platform|play ?store|app ?store)\b|एंड्रॉइड|एंड्रॉयड|आईफोन|आईओएस/gi;
const LENGTH_RE = /\b\d+(?:\s*(?:-|to)\s*\d+)?\s*(?:sec(?:ond)?s?|min(?:ute)?s?)\b/gi;
const FORMATS_RE = /\b(?:a[345]\b|png|jpe?g|pdf|svg|psd|ai file|\d{3,4}\s*[x×]\s*\d{3,4}|instagram (?:post|story) size|(?:post|story|reel) size|print[- ]ready)\b/gi;
const REVISIONS_RE = /\b(?:\d+|one|two|three|ek|do|teen)\s*(?:rounds? of\s*)?(?:revisions?|changes|iterations|corrections)\b/gi;
const DONE_RE = /\b(?:approv(?:e|al|ed)|sign[- ]?off|acceptance criteria|final review|test(?:ing)? before (?:launch|handover)|handover)\b/gi;
const STYLE_CONCRETE = /\b(?:(?:red|blue|green|black|white|yellow|orange|pink|purple|golden|gold|brown|maroon|navy|pastel|dark|light|neela|lal|hara|kala|safed|peela)\s+(?:theme|colou?rs?|background|mode|rang)|brand (?:colou?rs|guidelines|kit)|colou?r scheme|https?:\/\/\S+|www\.\S+)\b/gi;
const HOSTING_RE = /\b(?:domain|hosting|server|godaddy|hostinger)\b/gi;

const PURPOSE_RES: RegExp[] = [
  /\b(?:meri|mera|mere|hamari|humari|hamara|humara|hamare|humare|apni|apna|apne)\s+([a-z]+(?:\s[a-z]+)?)\s+(?:ke liye|ki|ka|ke)\b/i,
  /\b(?:for|ke liye)\s+(?:my|our|a|an|the)\s+([a-z]+(?:\s[a-z]+)?)\b/i,
  /\b(?:my|our)\s+([a-z]+(?:\s[a-z]+)?)\s+(?:needs|wants|ke liye)\b/i,
  /(?:मेरी|मेरा|मेरे|हमारी|हमारा|हमारे|अपनी|अपना|अपने)\s+([\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+){0,2}?)\s+के लिए/u,
  /(?:मेरी|मेरा|मेरे|हमारी|हमारा|हमारे|अपनी|अपना|अपने)\s+([\p{L}\p{M}]+)\s+(?:की|का|के)(?![\p{L}\p{M}])/u,
];
const PURPOSE_NOUN2 = /^(?:shop|store|centre|center|classes|clinic|institute|business|company|studio|restaurant|cafe|salon|agency|startup|brand|school|academy|hotel|club|gym|parlour|parlor|kitchen|bakery|boutique|wedding|shaadi|event|fest)$/i;
const PURPOSE_STOP = /^(?:own|new|first|a|an|the|website|app|site|business|kaam|liye)$/i;

export interface ExtractResult {
  type: ProjectType;
  items: Item[];
}

export function detectType(text: string): ProjectType {
  let best: { type: ProjectType; idx: number } | null = null;
  const cls = clauses(text);
  for (const d of DELIVERABLES) {
    for (const m of text.matchAll(rx(d.re))) {
      const c = clauseAt(cls, m.index!);
      if (c && suppliedOnly(c.text)) continue;
      if (!best || m.index! < best.idx) best = { type: d.type, idx: m.index! };
      break;
    }
  }
  return best?.type ?? "general";
}

/**
 * Rule engine: deterministic extraction. Every item it creates carries
 * the exact span from `text`, so Quote-Lock always verifies it.
 */
export function extract(text: string, type: ProjectType, from: "request" | "reply" = "request"): Item[] {
  const cls = clauses(text);
  const items: Item[] = [];
  const anchors: Span[] = [];

  const add = (o: {
    field: FieldId;
    label: string;
    status: Status;
    anchor: Span;
    clause?: Clause;
    value?: string;
    reason: string;
    extra?: Partial<Item>;
    max?: number;
  }) => {
    const clause = o.clause ?? clauseAt(cls, o.anchor.start) ?? { ...o.anchor, text: text.slice(o.anchor.start, o.anchor.end) };
    const span = tightSpan(text, clause, o.anchor, o.max ?? 70);
    const quote = text.slice(span.start, span.end);
    const check = verifyQuote(text, quote);
    const it: Item = {
      id: uid(),
      field: o.field,
      label: o.label,
      status: o.status,
      quote,
      span,
      anchor: o.anchor,
      from,
      value: o.value,
      reason: o.reason,
      source: "rule",
      verified: check.ok,
      quoteMethod: check.method,
      ...o.extra,
    };
    items.push(it);
    anchors.push(o.anchor);
    return it;
  };
  const overlaps = (s: Span) => anchors.some((a) => s.start < a.end && a.start < s.end);

  // 1. Deliverables (what to build) + purpose ("for my bakery")
  const deliverables: { label: string; type: ProjectType; anchor: Span }[] = [];
  for (const d of DELIVERABLES) {
    for (const m of text.matchAll(rx(d.re))) {
      const a = { start: m.index!, end: m.index! + m[0].length };
      const c = clauseAt(cls, a.start);
      if (c && (suppliedOnly(c.text) || (BUILDER_PROVIDES.test(c.text) && /logo/i.test(m[0])))) continue;
      if (deliverables.some((x) => x.label.toLowerCase() === d.label(m[0]).toLowerCase())) continue;
      if (deliverables.some((x) => a.start < x.anchor.end && x.anchor.start < a.end)) continue;
      deliverables.push({ label: d.label(m[0]), type: d.type, anchor: a });
    }
  }
  deliverables.sort((a, b) => a.anchor.start - b.anchor.start);
  let purpose: string | undefined;
  for (const re of PURPOSE_RES) {
    const m = text.match(re);
    if (m && m[1]) {
      if (/[\u0900-\u097F]/.test(m[1])) {
        purpose = m[1].trim();
        break;
      }
      const [w1, w2] = m[1].trim().toLowerCase().split(/\s+/);
      if (PURPOSE_STOP.test(w1) || /^(?:website|app|site|वेबसाइट|ऐप|साइट)$/.test(w1)) continue;
      purpose = w2 && PURPOSE_NOUN2.test(w2) ? `${w1} ${w2}` : w1;
      break;
    }
  }
  deliverables.forEach((d, i) => {
    const main = i === 0;
    const label = main && purpose ? `${d.label} for ${purpose}` : d.label;
    add({
      field: "deliverable",
      label: main ? label : `Also: ${d.label}`,
      status: "confirmed",
      anchor: d.anchor,
      value: label,
      reason: main ? "The client names what to build." : "A second deliverable is mentioned.",
      extra: { core: true },
    });
  });

  // 2. Features
  const seen = new Set<string>();
  for (const f of FEATURES) {
    if (f.id === "logo_design" && deliverables.some((d) => /logo/i.test(d.label))) continue;
    for (const m of text.matchAll(rx(f.re))) {
      if (seen.has(f.id)) break;
      const a = { start: m.index!, end: m.index! + m[0].length };
      if (overlaps(a) && f.id !== "ecommerce") continue;
      const c = clauseAt(cls, a.start);
      if (f.id === "menu" && c && CLIENT_PROVIDES.test(c.text)) continue;
      if (f.id === "login" && type !== "app" && type !== "website" && type !== "general") continue;
      seen.add(f.id);
      let status: Status = "confirmed";
      let reason = "The client asks for this feature.";
      let questionKey: string | undefined;
      if (f.ambiguous) {
        const rest = c ? c.text.replace(m[0], " ") : "";
        const settled = (f.ambiguous.unlessRe && f.ambiguous.unlessRe.test(m[0])) || f.ambiguous.resolveRe.test(rest);
        if (!settled) {
          status = "unclear";
          reason = f.ambiguous.reason;
          questionKey = `feat:${f.id}`;
        }
      }
      add({
        field: "features",
        label: f.label,
        status,
        anchor: a,
        value: f.label,
        reason,
        extra: { featureId: f.id, questionKey, core: true },
      });
    }
  }

  // 3. Responsibilities: who provides which asset
  for (const c of cls) {
    const client = CLIENT_PROVIDES.test(c.text);
    const builder = !client && BUILDER_PROVIDES.test(c.text);
    if (!client && !builder) continue;
    for (const asset of ASSETS) {
      const m = c.text.match(asset.re);
      if (!m) continue;
      if (builder && asset.label === "logo") continue;
      const a = { start: c.start + m.index!, end: c.start + m.index! + m[0].length };
      if (overlaps(a)) continue;
      add({
        field: asset.field,
        label: `${client ? "Client" : "Builder"} provides: ${asset.label}`,
        status: "confirmed",
        anchor: a,
        clause: c,
        value: asset.label,
        reason: client ? "The client says they will supply this." : "The client asks the builder to supply this.",
        extra: { role: client ? "client" : "builder", core: asset.core },
      });
    }
  }

  // 4. Concrete values: deadline, budget, pages, platform, length, formats, revisions, done, style
  const firstOf = (res: RegExp[], filter?: (m: RegExpMatchArray, c?: Clause) => boolean, allowOverlap = false) => {
    let best: RegExpMatchArray | null = null;
    for (const re of res)
      for (const m of text.matchAll(rx(re))) {
        const c = clauseAt(cls, m.index!);
        if (filter && !filter(m, c)) continue;
        if (!allowOverlap && overlaps({ start: m.index!, end: m.index! + m[0].length })) continue;
        if (!best || m.index! < best.index!) best = m;
        break;
      }
    return best;
  };
  const approxAdd = (field: FieldId, labelPrefix: string, m: RegExpMatchArray | null, exactReason: string) => {
    if (!m) return;
    const a = { start: m.index!, end: m.index! + m[0].length };
    const c = clauseAt(cls, a.start);
    const am = c ? c.text.match(APPROX) : null;
    const approx = !!am;
    let phrase = m[0].trim();
    if (am && c) {
      const s = Math.min(a.start, c.start + am.index!);
      const e = Math.max(a.end, c.start + am.index! + am[0].length);
      if (e - s < 40) phrase = text.slice(s, e).trim();
    }
    add({
      field,
      label: `${labelPrefix}: ${m[0].trim()}`,
      status: approx ? "unclear" : "confirmed",
      anchor: a,
      value: m[0].trim(),
      reason: approx ? "A value is given but it is approximate, so it is not final." : exactReason,
      extra: approx
        ? { core: true, questionKey: `vague:${field === "deadline" ? "time" : field === "budget" ? "budget" : "time"}`, vagueKind: field === "deadline" ? "time" : field === "budget" ? "budget" : undefined, value: phrase }
        : { core: true },
    });
  };

  approxAdd(
    "budget",
    "Budget",
    firstOf(BUDGET_RES, (m, c) => {
      const after = text.slice(m.index! + m[0].length, m.index! + m[0].length + 14);
      if (/^\s*(?:video|resolution|quality|footage|followers|views|subscribers|users)/i.test(after)) return false;
      return /₹|rs|inr|rupee|\$/i.test(m[0]) || (c ? BUDGET_CONTEXT.test(c.text) : false);
    }),
    "The client states an amount.",
  );
  approxAdd("deadline", "Deadline", firstOf(DEADLINE_RES), "The client gives a date or time frame.");
  if (type === "video") approxAdd("length", "Length", firstOf([LENGTH_RE]), "The client states the length.");

  // pages
  if (type === "website" || type === "app" || type === "general") {
    const count = firstOf([PAGES_COUNT, PAGES_SINGLE]);
    if (count) {
      add({ field: "pages", label: `Pages: ${count[0].trim()}`, status: "confirmed", anchor: span(count), value: count[0].trim(), reason: "The client states the number of pages.", extra: { core: true } });
    } else {
      const pageClause = cls.find((c) => /\bpages?\b|\bscreens?\b/i.test(c.text) && (c.text.match(PAGE_NAMES) || []).length >= 1);
      const listClauses = cls.filter((c) => /\bpages?\b|\bscreens?\b/i.test(c.text));
      const names = new Set<string>();
      let anchor: Span | null = null;
      for (const c of pageClause ? [pageClause, ...listClauses] : []) {
        for (const m of c.text.matchAll(new RegExp(PAGE_NAMES.source, "gi"))) {
          names.add(cap(m[0].toLowerCase()));
          const s = c.start + m.index!;
          if (!anchor) anchor = { start: s, end: s + m[0].length };
          else anchor = { start: Math.min(anchor.start, s), end: Math.max(anchor.end, s + m[0].length) };
        }
      }
      if (anchor && names.size >= 2 && !overlaps(anchor)) {
        add({ field: "pages", label: `Pages: ${[...names].join(", ")}`, status: "confirmed", anchor, value: [...names].join(", "), reason: "The client lists the pages.", extra: { core: true }, max: 90 });
      }
    }
  }
  if (type === "app") {
    const m = firstOf([PLATFORM_RE], undefined, true);
    if (m) add({ field: "platform", label: `Platform: ${m[0]}`, status: "confirmed", anchor: span(m), value: m[0], reason: "The client names the platform.", extra: { core: true } });
  }
  if (type === "design") {
    const m = firstOf([FORMATS_RE], undefined, true);
    if (m) add({ field: "formats", label: `Format: ${m[0]}`, status: "confirmed", anchor: span(m), value: m[0], reason: "The client names a size or format.", extra: { core: true } });
  }
  {
    const m = firstOf([REVISIONS_RE]);
    if (m) add({ field: "revisions", label: `Revisions: ${m[0]}`, status: "confirmed", anchor: span(m), value: m[0], reason: "The client states how many changes.", extra: { core: true } });
  }
  {
    const m = firstOf([DONE_RE]);
    if (m) add({ field: "done", label: "Approval step mentioned", status: "unclear", anchor: span(m), reason: "Approval is mentioned, but who approves and what counts as done is not fully stated.", extra: { core: true, questionKey: "field:done" } });
  }
  {
    const m = firstOf([STYLE_CONCRETE]);
    if (m) add({ field: "style", label: `Style: ${m[0]}`, status: "confirmed", anchor: span(m), value: m[0], reason: "The client gives a concrete colour or reference link.", extra: { core: true } });
  }
  if (!items.some((i) => i.field === "hosting")) {
    const m = firstOf([HOSTING_RE]);
    if (m) add({ field: "hosting", label: "Domain / hosting mentioned", status: "unclear", anchor: span(m), reason: "Domain or hosting is mentioned, but who arranges and pays for it is not clear.", extra: { core: true, questionKey: "field:hosting" } });
  }

  // 5. Desi Vague-Radar
  for (const v of VAGUE) {
    for (const m of text.matchAll(rx(v.re))) {
      const a = span(m);
      if (overlaps(a)) continue;
      const term = m[0].trim();
      add({
        field: v.field,
        label: `${FIELDS[v.field].label}: "${term}"`,
        status: "unclear",
        anchor: a,
        reason: v.reason(term),
        max: 42,
        extra: { vagueKind: v.kind, questionKey: `vague:${v.kind}`, value: term },
      });
    }
  }

  return items.sort((a, b) => (a.anchor?.start ?? 0) - (b.anchor?.start ?? 0));
}

/** A clause where the client only says they will SUPPLY something ("Logo humare paas hai"), not ask for it to be made. */
const MAKE_VERB = /\b(?:edit|make|create|build|design|develop|need|want|banana|banani|banwana|chahiye|bana do|bana dena|redesign)\b|बनाना|बनानी|चाहिए|बना दो/i;
function suppliedOnly(clause: string): boolean {
  return CLIENT_PROVIDES.test(clause) && !MAKE_VERB.test(clause);
}

/** Global copy of a regex that keeps its other flags (the Unicode flag matters for Hindi). */
function rx(re: RegExp): RegExp {
  return new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
}

function span(m: RegExpMatchArray): Span {
  return { start: m.index!, end: m.index! + m[0].length };
}
