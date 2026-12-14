import { FEATURES, FIELDS, KEY_FIELDS, TYPE_LABEL } from "./catalog";
import { detectType, extract } from "./extract";
import { vagueQuestion, type VagueKind } from "./lexicon";
import { clauses, uid } from "./text";
import type { Analysis, BriefField, FieldId, Item, ProjectType, Question, ReplyChange, ReplyResult } from "./types";

export const MAX_INPUT = 5000;
export const TBC = "To be confirmed";

export type FieldState = "confirmed" | "unclear" | "missing";

/** Items that count toward the brief (pending new-scope and AI suggestions that failed Quote-Lock do not). */
function active(items: Item[]): Item[] {
  return items.filter((i) => !(i.status === "newscope" && !i.accepted) && !i.downgraded);
}

export function fieldState(items: Item[], field: FieldId): FieldState {
  const its = active(items).filter((i) => i.field === field && i.status !== "missing");
  const conf = its.filter((i) => (i.status === "confirmed" || i.status === "newscope") && i.core !== false);
  const unc = its.filter((i) => i.status === "unclear" && i.core !== false);
  if (field === "features") {
    if (unc.length) return "unclear";
    return conf.length ? "confirmed" : its.some((i) => i.status === "unclear") ? "unclear" : "missing";
  }
  if (conf.length) return "confirmed";
  if (its.some((i) => i.status === "unclear")) return "unclear";
  return "missing";
}

/** Full analysis of one request using the rule engine only (instant, no network). */
export function analyzeRequest(request: string, chosen: ProjectType | "auto" = "auto"): Analysis {
  const text = request.slice(0, MAX_INPUT);
  const detectedType = detectType(text);
  const projectType = chosen === "auto" ? detectedType : chosen;
  const items = dedupe(extract(text, projectType, "request"));
  return compose({
    request: text,
    projectType,
    detectedType,
    items,
    ai: { used: false, added: 0, downgraded: 0 },
    createdAt: new Date().toISOString(),
  });
}

/** The same point said twice ("jaldi … jaldi please") is one point: keep the first quote. */
export function dedupe(items: Item[]): Item[] {
  const seen = new Set<string>();
  return items.filter((i) => {
    if (i.source !== "rule" || (i.status !== "confirmed" && i.status !== "unclear")) return true;
    const k = `${i.status}|${i.field}|${i.featureId ?? ""}|${i.label.toLowerCase()}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Rebuild missing items, brief, checklist, questions and score from the current items. */
export function compose(a: Pick<Analysis, "request" | "projectType" | "detectedType" | "items" | "ai" | "createdAt">): Analysis {
  const type = a.projectType;
  const keys = KEY_FIELDS[type];
  // drop old missing items, re-derive them
  let items = a.items.filter((i) => i.status !== "missing");
  for (const f of keys) {
    const present = active(items).some((i) => i.field === f && i.core !== false && (i.status === "confirmed" || i.status === "unclear" || (i.status === "newscope" && i.accepted)));
    if (!present) {
      items.push({
        id: `missing-${f}`,
        field: f,
        label: FIELDS[f].label,
        status: "missing",
        reason: missingReason(f, type),
        source: "rule",
        questionKey: `field:${f}`,
      });
    }
  }
  items = sortItems(items);

  const confirmedCount = keys.filter((f) => fieldState(items, f) === "confirmed").length;
  const score = { value: Math.round((confirmedCount / keys.length) * 100), confirmed: confirmedCount, total: keys.length };

  return {
    ...a,
    items,
    brief: buildBrief(items, type),
    checklist: buildChecklist(items),
    questions: buildQuestions(items),
    score,
  };
}

function missingReason(f: FieldId, type: ProjectType): string {
  const base: Partial<Record<FieldId, string>> = {
    deliverable: "The request does not clearly say what should be built.",
    features: "No specific features are listed.",
    pages: type === "app" ? "The screens are not listed." : "The number or names of pages are not given.",
    platform: "Android, iPhone or both is not said.",
    deadline: "No date or time frame is given.",
    budget: "No budget is given.",
    content: "It is not said who provides the text, photos or other content.",
    hosting: "Domain and hosting are not discussed.",
    style: "No style reference, colours or examples are given.",
    revisions: "The number of revision rounds is not stated.",
    done: "Nothing says who approves the work or when it counts as finished.",
    length: "The video length is not given.",
    formats: "Sizes and file formats are not given.",
  };
  return base[f] ?? "Not mentioned in the request.";
}

const STATUS_ORDER = { confirmed: 0, unclear: 1, newscope: 2, missing: 3 } as const;
function sortItems(items: Item[]): Item[] {
  return [...items].sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      FIELDS[a.field].priority - FIELDS[b.field].priority ||
      (a.anchor?.start ?? 1e9) - (b.anchor?.start ?? 1e9),
  );
}

function confirmedValues(items: Item[], field: FieldId, filter: (i: Item) => boolean = () => true): string[] {
  const out: string[] = [];
  for (const i of active(items)) {
    if (i.field !== field || !filter(i)) continue;
    if (i.status === "confirmed" || (i.status === "newscope" && i.accepted)) {
      const v = (i.value ?? i.label) + (i.status === "newscope" ? " (added later)" : "");
      if (!out.includes(v)) out.push(v);
    }
  }
  return out;
}

function openNote(items: Item[], field: FieldId): string | undefined {
  const unc = active(items).filter((i) => i.field === field && i.status === "unclear");
  if (!unc.length) return undefined;
  if (field === "features") return `Open: ${unc.map((i) => i.label).join(", ")}`;
  const q = unc.find((i) => i.quote)?.value ?? unc[0].value;
  return q ? `Client said "${q}"` : undefined;
}

export function buildBrief(items: Item[], type: ProjectType): BriefField[] {
  const rows: BriefField[] = [];
  const row = (field: BriefField["field"], label: string, vals: string[], note?: string) =>
    rows.push({ field, label, value: vals.length ? vals.join("; ") : TBC, confirmed: vals.length > 0, note });

  const deliv = confirmedValues(items, "deliverable");
  row("project", "Project", deliv.length ? [deliv[0]] : [], deliv.length ? `Type: ${TYPE_LABEL[type]}` : undefined);
  if (deliv.length > 1) row("deliverable", "Also deliver", deliv.slice(1).map((d) => d.replace(/^Also: /, "")));

  const keys = KEY_FIELDS[type];
  for (const f of keys) {
    if (f === "deliverable" || f === "content") continue;
    const featFilter = f === "features" ? (i: Item) => i.status === "confirmed" || i.status === "newscope" : undefined;
    row(f, FIELDS[f].briefLabel, confirmedValues(items, f, featFilter), openNote(items, f));
  }
  const contentVals = confirmedValues(items, "content", (i) => i.core !== false).map((v) => {
    const it = items.find((x) => x.field === "content" && x.value === v);
    return it?.role === "builder" ? `${v} (by builder)` : `${v} (by client)`;
  });
  row("content", FIELDS.content.briefLabel, contentVals, openNote(items, "content"));

  const client = active(items).filter((i) => i.role === "client" && i.status === "confirmed").map((i) => i.value!);
  const builder = active(items).filter((i) => i.role === "builder" && i.status === "confirmed").map((i) => i.value!);
  row("clientProvides", "Client provides", [...new Set(client)]);
  if (builder.length) row("builderProvides", "Builder provides", [...new Set(builder)]);
  if (!keys.includes("revisions")) {
    const rv = confirmedValues(items, "revisions");
    if (rv.length) row("revisions", FIELDS.revisions.briefLabel, rv);
  }
  return rows;
}

export function buildChecklist(items: Item[]): Analysis["checklist"] {
  const out: Analysis["checklist"] = [];
  const push = (t: string) => out.push({ id: `c${out.length}`, text: t, done: false });
  const act = active(items);
  const deliv = act.filter((i) => i.field === "deliverable" && i.status === "confirmed");
  deliv.forEach((d) => push(`Build: ${(d.value ?? d.label).replace(/^Also: /, "")}`));
  for (const i of act) {
    if (i.field === "features" && (i.status === "confirmed" || (i.status === "newscope" && i.accepted)))
      push(`Feature: ${i.label}${i.status === "newscope" ? " (added later)" : ""}`);
    if (i.status !== "confirmed") continue;
    if (i.field === "pages" || i.field === "platform" || i.field === "length" || i.field === "formats") push(i.label);
    if (i.field === "deadline") push(`Deliver by: ${i.value}`);
    if (i.field === "budget") push(`Stay within budget: ${i.value}`);
    if (i.field === "revisions") push(`Include revisions: ${i.value}`);
    if (i.field === "style" && i.value) push(`Follow style: ${i.value}`);
    if (i.role === "client") push(`Receive from client: ${i.value}`);
    if (i.role === "builder") push(`Arrange: ${i.value}`);
  }
  return out;
}

export function buildQuestions(items: Item[]): Question[] {
  const groups = new Map<string, { field: FieldId; kind?: string; terms: string[]; featureId?: string }>();
  for (const i of items) {
    if (i.downgraded) continue;
    if (i.status !== "unclear" && i.status !== "missing") continue;
    let key = i.questionKey ?? `field:${i.field}`;
    // one question per field for time/budget/pages/revisions, preferring the vague wording
    if (/^vague:(time|budget|pages|revisions)$/.test(key) || key === `field:${i.field}`) {
      const vk = items.find((x) => x.field === i.field && x.vagueKind && x.status === "unclear" && /time|budget|pages|revisions/.test(x.vagueKind));
      key = vk ? `vague:${vk.vagueKind}` : `field:${i.field}`;
    }
    const g = groups.get(key) ?? { field: i.field, kind: key.startsWith("vague:") ? key.slice(6) : undefined, terms: [], featureId: i.featureId };
    if (i.vagueKind && i.value && !g.terms.includes(i.value)) g.terms.push(i.value);
    groups.set(key, g);
  }
  const qs: Question[] = [];
  for (const [key, g] of groups) {
    let en: string, hi: string, priority = FIELDS[g.field].priority;
    if (key.startsWith("feat:")) {
      const f = FEATURES.find((x) => `feat:${x.id}` === key)!;
      en = f.ambiguous!.en;
      hi = f.ambiguous!.hi;
      priority = 1;
    } else if (g.kind && g.terms.length) {
      ({ en, hi } = vagueQuestion(g.kind as VagueKind, g.terms.slice(0, 3)));
    } else {
      ({ en, hi } = FIELDS[g.field]);
    }
    qs.push({ id: key, field: g.field, priority, en, hi, include: true });
  }
  qs.sort((a, b) => a.priority - b.priority);
  qs.forEach((q, i) => (q.include = i < 7));
  return qs;
}

/* ---------------------------- Client Reply Loop ---------------------------- */

export function analyzeReply(prev: Analysis, reply: string): ReplyResult {
  const text = reply.slice(0, MAX_INPUT);
  const type = prev.projectType;
  const found = dedupe(extract(text, type, "reply"));
  const resolved: Item[] = [];
  const newScope: Item[] = [];
  const prevFeatureIds = new Set(prev.items.filter((i) => i.featureId).map((i) => i.featureId!));
  const prevDeliv = prev.items.filter((i) => i.field === "deliverable").map((i) => (i.value ?? i.label).toLowerCase());

  for (const it of found) {
    if (it.status !== "confirmed") continue;
    if (it.field === "features") {
      if (!it.featureId || !prevFeatureIds.has(it.featureId)) {
        newScope.push({ ...it, status: "newscope", reason: "This was not in the original request.", accepted: undefined });
      } else {
        const p = prev.items.find((x) => x.featureId === it.featureId);
        if (p && p.status === "unclear") resolved.push({ ...it, source: "reply", label: p.label, value: `${p.label}: ${it.quote}` });
      }
      continue;
    }
    if (it.field === "deliverable") {
      const label = it.label.replace(/^Also: /, "").toLowerCase();
      if (!prevDeliv.some((d) => d.includes(label.split(" for ")[0]))) {
        newScope.push({ ...it, status: "newscope", label: `Extra deliverable: ${it.label.replace(/^Also: /, "")}`, reason: "This was not in the original request." });
      }
      continue;
    }
    const before = fieldState(prev.items, it.field);
    if (before !== "confirmed" || (it.role && !prev.items.some((x) => x.role === it.role && x.value === it.value))) {
      resolved.push({ ...it, source: "reply" });
    }
  }

  // ambiguous features answered without repeating the feature word ("orders WhatsApp pe aayenge")
  const cls = clauses(text);
  for (const p of prev.items) {
    if (p.status !== "unclear" || !p.featureId || resolved.some((r) => r.featureId === p.featureId)) continue;
    const rule = FEATURES.find((f) => f.id === p.featureId);
    if (!rule?.ambiguous) continue;
    const c = cls.find((c) => rule.ambiguous!.resolveRe.test(c.text));
    if (c) {
      resolved.push({
        id: uid(),
        field: "features",
        label: p.label,
        status: "confirmed",
        quote: c.text,
        span: { start: c.start, end: c.end },
        anchor: { start: c.start, end: c.end },
        from: "reply",
        value: `${p.label}: ${c.text}`,
        reason: "The client's reply settles this.",
        source: "reply",
        verified: true,
        quoteMethod: "exact",
        featureId: p.featureId,
        core: true,
      });
    }
  }

  const resolvedFields = new Set(resolved.map((r) => (r.field === "features" ? `f:${r.featureId}` : r.field)));
  const stillOpen = prev.items.filter(
    (i) => (i.status === "unclear" || i.status === "missing") && !i.downgraded && !resolvedFields.has(i.field === "features" && i.featureId ? `f:${i.featureId}` : i.field),
  );
  // collapse to one entry per field/feature
  const seenOpen = new Set<string>();
  const open = stillOpen.filter((i) => {
    const k = i.featureId ? `f:${i.featureId}` : i.field;
    if (seenOpen.has(k)) return false;
    seenOpen.add(k);
    return true;
  });

  const changes: ReplyChange[] = resolved.map((r) => {
    const row = prev.brief.find((b) => b.field === r.field);
    return {
      field: r.field,
      label: r.field === "features" ? r.label : FIELDS[r.field].briefLabel,
      before: r.field === "features" ? "Open question" : row && !row.confirmed ? (row.note ?? TBC) : row?.value ?? TBC,
      after: r.value ?? r.label,
    };
  });

  return { reply: text, resolved, stillOpen: open, newScope, changes, suggestedReply: suggest(resolved, newScope, open) };
}

function suggest(resolved: Item[], extra: Item[], open: Item[]): { en: string; hi: string } {
  const got = resolved.map((r) => shortLabel(r, "en")).slice(0, 4);
  const gotHi = resolved.map((r) => shortLabel(r, "hi")).slice(0, 4);
  const add = extra.map((e) => e.label.replace(/^Extra deliverable: /, "")).slice(0, 4);
  const pending = open.map((o) => FIELDS[o.field].label.toLowerCase()).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
  const en: string[] = ["Thanks!"];
  const hi: string[] = ["Thanks!"];
  if (got.length) {
    en.push(`Noted: ${list(got)}.`);
    hi.push(`Note kar liya: ${list(gotHi, "aur")}.`);
  }
  if (add.length) {
    en.push(`${list(add)} ${add.length > 1 ? "were" : "was"} not in the first plan. Happy to add ${add.length > 1 ? "them" : "it"}, but it may change the timeline and cost a little. Shall I include ${add.length > 1 ? "them" : "it"}?`);
    hi.push(`${list(add, "aur")} pehle plan me nahi ${add.length > 1 ? "the" : "tha"}. Add kar sakte hain, lekin isse timeline aur cost thoda badh sakta hai. Include karein?`);
  }
  if (pending.length) {
    en.push(`To finalise the brief, I still need: ${list(pending)}.`);
    hi.push(`Brief final karne ke liye abhi bhi chahiye: ${list(pending, "aur")}.`);
  }
  return { en: en.join(" "), hi: hi.join(" ") };
}

function shortLabel(r: Item, lang: "en" | "hi"): string {
  if (r.field === "features") return r.label.toLowerCase();
  if (r.role)
    return lang === "hi"
      ? `${r.value} ${r.role === "client" ? "aap bhejenge" : "hum arrange karenge"}`
      : `${r.role === "client" ? "you'll send" : "we'll arrange"} the ${r.value}`;
  return `${FIELDS[r.field].label.toLowerCase()} ${r.value ?? ""}`.trim();
}

function list(xs: string[], and = "and"): string {
  return xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${and} ${xs[xs.length - 1]}`;
}

/** Merge a reply into the analysis: resolved items replace open ones; extras wait as New scope. */
export function applyReply(prev: Analysis, rr: ReplyResult): Analysis {
  const resolvedFeature = new Set(rr.resolved.filter((r) => r.featureId).map((r) => r.featureId));
  const resolvedField = new Set(rr.resolved.filter((r) => r.field !== "features" && r.core !== false).map((r) => r.field));
  const kept = prev.items.filter((i) => {
    if (i.status === "missing") return false;
    if (i.featureId && resolvedFeature.has(i.featureId) && i.status === "unclear") return false;
    if (resolvedField.has(i.field) && i.status === "unclear" && i.field !== "features") return false;
    return true;
  });
  return compose({ ...prev, items: [...kept, ...rr.resolved, ...rr.newScope] });
}
