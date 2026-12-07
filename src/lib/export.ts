import { TBC } from "./analyze";
import type { Analysis, Lang, Question } from "./types";

export type BriefEdits = Record<string, string>;
export type QuestionEdits = Record<string, { en?: string; hi?: string; include?: boolean }>;

export function briefValue(a: Analysis, field: string, edits: BriefEdits): string {
  return edits[field] ?? a.brief.find((b) => b.field === field)?.value ?? TBC;
}

export function effectiveQuestions(a: Analysis, edits: QuestionEdits): (Question & { text: { en: string; hi: string } })[] {
  return a.questions.map((q) => ({
    ...q,
    include: edits[q.id]?.include ?? q.include,
    text: { en: edits[q.id]?.en ?? q.en, hi: edits[q.id]?.hi ?? q.hi },
  }));
}

export function questionsMessage(a: Analysis, edits: QuestionEdits, lang: Lang): string {
  const qs = effectiveQuestions(a, edits).filter((q) => q.include);
  const head = lang === "hi" ? "Hi! Kaam shuru karne se pehle kuch quick sawaal:" : "Hi! A few quick questions before I start:";
  const tail = lang === "hi" ? "Inke jawab milte hi main final brief bhej dunga. Thanks!" : "Once I have these, I'll send you the final brief. Thanks!";
  return [head, "", ...qs.map((q, i) => `${i + 1}. ${q.text[lang]}`), "", tail].join("\n");
}

export function briefText(a: Analysis, edits: BriefEdits): string {
  const lines = a.brief.map((b) => `${b.label}: ${briefValue(a, b.field, edits)}`);
  return ["PROJECT BRIEF (draft)", "", ...lines].join("\n");
}

export function briefMarkdown(a: Analysis, edits: BriefEdits, qEdits: QuestionEdits, lang: Lang, checked: Record<string, boolean>): string {
  const out: string[] = [];
  const title = briefValue(a, "project", edits);
  out.push(`# Project brief: ${title === TBC ? "Draft" : title}`, "");
  out.push(`_Draft made with BriefReady on ${new Date(a.createdAt).toLocaleDateString("en-IN")}. Only details the client actually stated are filled in; everything else is marked "${TBC}"._`, "");
  out.push(`**Brief readiness:** ${a.score.value}/100 (${a.score.confirmed} of ${a.score.total} key decisions confirmed)`, "");
  out.push("## Brief", "", "| Field | Value |", "|---|---|");
  for (const b of a.brief) out.push(`| ${b.label} | ${briefValue(a, b.field, edits).replace(/\|/g, "/")}${b.note ? ` (${b.note.replace(/\|/g, "/")})` : ""} |`);
  if (a.checklist.length) {
    out.push("", "## Deliverables checklist", "");
    for (const c of a.checklist) out.push(`- [${checked[c.id] ? "x" : " "}] ${c.text}`);
  }
  const qs = effectiveQuestions(a, qEdits).filter((q) => q.include);
  if (qs.length) {
    out.push("", "## Questions for the client", "");
    qs.forEach((q, i) => out.push(`${i + 1}. ${q.text[lang]}`));
  }
  out.push("", "## What the client said (verified quotes)", "");
  for (const i of a.items.filter((x) => x.quote && x.verified && x.status !== "missing"))
    out.push(`- **${i.status === "newscope" ? "New scope" : cap(i.status)}** · ${i.label}: “${i.quote}”`);
  out.push("", "## Original request", "", "> " + a.request.replace(/\n/g, "\n> "));
  return out.join("\n");
}

function cap(s: string) {
  return s[0].toUpperCase() + s.slice(1);
}
