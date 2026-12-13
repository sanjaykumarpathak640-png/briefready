"use client";

import { useState } from "react";
import { FIELDS } from "@/lib/catalog";
import { verifyQuote } from "@/lib/quoteLock";
import { uid } from "@/lib/text";
import { TBC } from "@/lib/analyze";
import { briefMarkdown, briefText, briefValue, effectiveQuestions, questionsMessage, type BriefEdits, type QuestionEdits } from "@/lib/export";
import type { Analysis, FieldId, Item, Lang, ReplyResult, Status } from "@/lib/types";
import { CopyButton, SourceBadge, STATUS_META, StatusChip } from "./parts";

/* ------------------------------- Review tab ------------------------------- */

export function ReviewTab({
  a,
  hoverId,
  setHover,
  onRelabel,
  onDelete,
  onScope,
}: {
  a: Analysis;
  hoverId: string | null;
  setHover: (id: string | null) => void;
  onRelabel: (id: string, s: Status) => void;
  onDelete: (id: string) => void;
  onScope: (id: string, accept: boolean) => void;
}) {
  const groups: { s: Status; title: string; hint: string }[] = [
    { s: "newscope", title: "New scope", hint: "Asked for in the client's reply, but not part of the original request. Accept to add it to the brief." },
    { s: "confirmed", title: "Confirmed", hint: "Clearly stated by the client. Each one is backed by a verified quote." },
    { s: "unclear", title: "Unclear", hint: "Mentioned, but vague or open to two meanings. Not used in the brief." },
    { s: "missing", title: "Missing", hint: "Important decisions the request does not mention at all." },
  ];
  return (
    <div className="space-y-6">
      {groups.map((g) => {
        const its = a.items.filter((i) => i.status === g.s && (g.s !== "newscope" || !i.accepted));
        const accepted = g.s === "confirmed" ? a.items.filter((i) => i.status === "newscope" && i.accepted) : [];
        if (!its.length && !accepted.length) return null;
        return (
          <section key={g.s}>
            <div className="mb-2 flex items-baseline gap-2">
              <StatusChip status={g.s} />
              <span className="text-sm font-semibold text-ink">{its.length + accepted.length}</span>
              <span className="text-xs text-muted">{g.hint}</span>
            </div>
            <ul className="space-y-2">
              {[...accepted, ...its].map((i) => (
                <ItemCard key={i.id} i={i} hover={hoverId === i.id} setHover={setHover} onRelabel={onRelabel} onDelete={onDelete} onScope={onScope} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function ItemCard({
  i,
  hover,
  setHover,
  onRelabel,
  onDelete,
  onScope,
}: {
  i: Item;
  hover: boolean;
  setHover: (id: string | null) => void;
  onRelabel: (id: string, s: Status) => void;
  onDelete: (id: string) => void;
  onScope: (id: string, accept: boolean) => void;
}) {
  const shown: Status = i.status === "newscope" && i.accepted ? "confirmed" : i.status;
  const m = STATUS_META[shown];
  return (
    <li
      id={`item-${i.id}`}
      onMouseEnter={() => setHover(i.id)}
      onMouseLeave={() => setHover(null)}
      onFocus={() => setHover(i.id)}
      className={`group relative overflow-hidden rounded-xl border bg-white pl-4 pr-3 py-2.5 transition ${hover ? "border-indigo/50 shadow-[0_4px_18px_-8px_rgba(43,47,143,.45)]" : "border-line"}`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${m.bar}`} aria-hidden />
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-ink">{i.label}</span>
            {i.status === "newscope" && i.accepted && <span className="text-[11px] font-medium text-scope">added later</span>}
          </div>
          {i.quote && (
            <p className="mt-1 text-sm text-ink/80">
              <span className="text-muted">“</span>
              <span className={i.verified === false ? "line-through decoration-miss/60" : "italic"}>{i.quote}</span>
              <span className="text-muted">”</span>
              {i.from === "reply" && <span className="ml-1 text-[11px] text-muted">(client reply)</span>}
            </p>
          )}
          <p className="mt-1 text-[13px] leading-5 text-muted">{i.reason}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {i.quote && (
            <span
              className={`rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${i.verified ? "bg-ok-bg text-ok" : "bg-miss-bg text-miss"}`}
              title={i.verified ? `Quote-Lock: the words were found in the ${i.from === "reply" ? "reply" : "request"} (${i.quoteMethod} match)` : "Quote-Lock: these words are NOT in the request"}
            >
              {i.verified ? `🔒 ${i.quoteMethod === "fuzzy" ? "Fuzzy" : "Exact"} quote` : "⚠ Quote not found"}
            </span>
          )}
          <SourceBadge item={i} />
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {i.status === "newscope" && !i.accepted ? (
          <>
            <button className="btn-primary !py-1 !text-xs" onClick={() => onScope(i.id, true)}>
              Accept into brief
            </button>
            <button className="btn-secondary !py-1 !text-xs" onClick={() => onScope(i.id, false)}>
              Decline
            </button>
          </>
        ) : i.status !== "missing" ? (
          <>
            <label className="sr-only" htmlFor={`rl-${i.id}`}>
              Change label for {i.label}
            </label>
            <select
              id={`rl-${i.id}`}
              value={shown}
              onChange={(e) => onRelabel(i.id, e.target.value as Status)}
              disabled={!i.quote || i.verified === false}
              className="rounded-md border border-line bg-paper px-2 py-1 text-xs text-ink disabled:opacity-50"
            >
              <option value="confirmed">Mark Confirmed</option>
              <option value="unclear">Mark Unclear</option>
            </select>
            <button className="rounded-md px-2 py-1 text-xs text-muted hover:bg-miss-bg hover:text-miss" onClick={() => onDelete(i.id)}>
              Remove
            </button>
          </>
        ) : (
          <span className="text-xs text-muted">Question added to the client list.</span>
        )}
      </div>
    </li>
  );
}

/* -------------------------------- Brief tab -------------------------------- */

export function BriefTab({
  a,
  edits,
  setEdit,
  checked,
  setChecked,
  qEdits,
  lang,
}: {
  a: Analysis;
  edits: BriefEdits;
  setEdit: (field: string, v: string | null) => void;
  checked: Record<string, boolean>;
  setChecked: (id: string, v: boolean) => void;
  qEdits: QuestionEdits;
  lang: Lang;
}) {
  const md = () => briefMarkdown(a, edits, qEdits, lang, checked);
  const download = () => {
    const blob = new Blob([md()], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const el = document.createElement("a");
    el.href = url;
    el.download = "project-brief.md";
    el.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-6" id="brief-print">
      <div className="rounded-xl border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">Draft brief</h3>
            <p className="text-xs text-muted">Filled only from Confirmed items. Anything else stays “{TBC}”. Click a value to edit it.</p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <CopyButton text={() => briefText({ ...a }, edits)} label="Copy text" />
            <CopyButton text={md} label="Copy Markdown" icon="M↓" />
            <button className="btn-secondary" onClick={download}>
              ⤓ .md
            </button>
            <button
              className="btn-secondary"
              onClick={() => {
                document.body.classList.add("print-brief");
                const done = () => {
                  document.body.classList.remove("print-brief");
                  window.removeEventListener("afterprint", done);
                };
                window.addEventListener("afterprint", done);
                window.print();
              }}
            >
              ⎙ Print brief / PDF
            </button>
          </div>
        </div>
        <dl className="divide-y divide-line">
          {a.brief.map((b) => {
            const v = briefValue(a, b.field, edits);
            const tbc = v === TBC;
            return (
              <div key={b.field} className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-[180px_1fr] sm:gap-4">
                <dt className="pt-1.5 text-sm font-medium text-muted">{b.label}</dt>
                <dd>
                  <input
                    aria-label={b.label}
                    value={v}
                    onChange={(e) => setEdit(b.field, e.target.value)}
                    onFocus={(e) => tbc && e.target.select()}
                    className={`w-full rounded-md border px-2.5 py-1.5 text-sm outline-none transition focus:border-indigo focus:ring-2 focus:ring-indigo/20 ${tbc ? "border-warn/30 bg-warn-bg/60 font-semibold text-warn" : "border-transparent bg-transparent text-ink hover:border-line"}`}
                  />
                  {b.note && <p className="mt-1 px-2.5 text-xs text-muted">{b.note}</p>}
                  {edits[b.field] !== undefined && (
                    <button className="mt-1 px-2.5 text-[11px] text-indigo underline" onClick={() => setEdit(b.field, null)}>
                      Undo edit
                    </button>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>

      <div className="rounded-xl border border-line bg-white px-4 py-3">
        <h3 className="font-display text-lg font-bold text-ink">Deliverables checklist</h3>
        <p className="mb-2 text-xs text-muted">Only confirmed work. Unclear items join this list once the client answers.</p>
        {a.checklist.length ? (
          <ul className="space-y-1.5">
            {a.checklist.map((c) => (
              <li key={c.id}>
                <label className="flex cursor-pointer items-start gap-2 text-sm text-ink">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--indigo)]" checked={!!checked[c.id]} onChange={(e) => setChecked(c.id, e.target.checked)} />
                  <span className={checked[c.id] ? "text-muted line-through" : ""}>{c.text}</span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Nothing is confirmed yet, so there is nothing to put on the checklist.</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ Questions tab ------------------------------ */

export function QuestionsTab({
  a,
  edits,
  setEdit,
  lang,
  setLang,
}: {
  a: Analysis;
  edits: QuestionEdits;
  setEdit: (id: string, patch: { en?: string; hi?: string; include?: boolean }) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
}) {
  const qs = effectiveQuestions(a, edits);
  const msg = () => questionsMessage(a, edits, lang);
  const subject = lang === "hi" ? "Project shuru karne se pehle kuch sawaal" : "A few questions before we start";
  if (!qs.length)
    return <p className="rounded-xl border border-line bg-white p-4 text-sm text-muted">No open questions. Every key decision is confirmed. 🎉</p>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Sorted by impact: scope first, then timeline, budget, content and style. Untick or edit before sending.</p>
        <div className="inline-flex rounded-lg border border-line bg-white p-0.5 text-xs font-semibold" role="group" aria-label="Question language">
          {(["en", "hi"] as Lang[]).map((l) => (
            <button key={l} onClick={() => setLang(l)} className={`rounded-md px-3 py-1 ${lang === l ? "bg-indigo text-white" : "text-muted"}`} aria-pressed={lang === l}>
              {l === "en" ? "English" : "Hinglish"}
            </button>
          ))}
        </div>
      </div>
      <ol className="space-y-2">
        {qs.map((q, idx) => (
          <li key={q.id} className={`flex gap-3 rounded-xl border bg-white px-3 py-2.5 ${q.include ? "border-line" : "border-dashed border-muted/40 !bg-paper"}`}>
            <input
              type="checkbox"
              aria-label={`Include question ${idx + 1}`}
              className="mt-2 h-4 w-4 shrink-0 accent-[var(--indigo)]"
              checked={q.include}
              onChange={(e) => setEdit(q.id, { include: e.target.checked })}
            />
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
                <span>{FIELDS[q.field].label}</span>
                {idx < 3 && <span className="rounded bg-spark/20 px-1.5 text-[10px] text-[#8a5a00]">High priority</span>}
              </div>
              <textarea
                aria-label={`Question ${idx + 1}`}
                value={q.text[lang]}
                onChange={(e) => setEdit(q.id, { [lang]: e.target.value })}
                rows={2}
                className="w-full resize-y rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm text-ink outline-none hover:border-line focus:border-indigo focus:ring-2 focus:ring-indigo/20"
              />
            </div>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2 rounded-xl bg-indigo/5 p-3">
        <CopyButton text={msg} label="Copy for WhatsApp" />
        <a className="btn-primary" href={`https://wa.me/?text=${encodeURIComponent(msg())}`} target="_blank" rel="noreferrer">
          Open in WhatsApp ↗
        </a>
        <CopyButton text={() => `Subject: ${subject}\n\n${msg()}`} label="Copy as email" icon="✉" />
        <a className="btn-secondary" href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg())}`}>
          Open email ↗
        </a>
      </div>
      <details className="rounded-xl border border-line bg-white px-3 py-2 text-sm">
        <summary className="cursor-pointer font-medium text-ink">Preview message</summary>
        <pre className="mt-2 whitespace-pre-wrap font-sans text-sm text-ink/90">{msg()}</pre>
      </details>
    </div>
  );
}

/* -------------------------------- Reply tab -------------------------------- */

export function ReplyTab({
  a,
  reply,
  setReply,
  sampleReply,
  onUpdate,
  result,
  prevScore,
  lang,
  onScope,
}: {
  a: Analysis;
  reply: string;
  setReply: (s: string) => void;
  sampleReply?: string;
  onUpdate: () => void;
  result: ReplyResult | null;
  prevScore: number | null;
  lang: Lang;
  onScope: (id: string, accept: boolean) => void;
}) {
  const pending = a.items.filter((i) => i.status === "newscope");
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-white p-4">
        <h3 className="font-display text-lg font-bold text-ink">Client Reply Loop</h3>
        <p className="mb-3 text-sm text-muted">
          Paste what the client wrote back. BriefReady moves answered items to Confirmed (with the new quote) and flags anything extra as <b className="text-scope">New scope</b>,
          so nothing is added to the work silently.
        </p>
        <textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          rows={4}
          maxLength={5000}
          placeholder="e.g. Ok, 20 Dec tak chahiye. Photos main bhej dunga. Aur ek blog section bhi daal dena."
          className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-indigo focus:ring-2 focus:ring-indigo/20"
          aria-label="Client reply"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="btn-primary" disabled={!reply.trim()} onClick={onUpdate}>
            Update brief from reply
          </button>
          {sampleReply && !reply && (
            <button className="btn-secondary" onClick={() => setReply(sampleReply)}>
              Use sample client reply
            </button>
          )}
        </div>
      </div>

      {result && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-ok/30 bg-ok-bg/50 p-4">
            <div className="font-display text-3xl font-bold text-ink">
              {prevScore ?? "–"} <span className="text-muted">→</span> <span className="text-ok">{a.score.value}</span>
            </div>
            <p className="text-sm text-ink">
              Brief readiness went up. <b>{result.resolved.length}</b> item{result.resolved.length === 1 ? "" : "s"} resolved,{" "}
              <b>{result.newScope.length}</b> new-scope request{result.newScope.length === 1 ? "" : "s"} waiting for your decision.
            </p>
          </div>

          {result.changes.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-line bg-white">
              <div className="border-b border-line px-4 py-2 text-sm font-semibold text-ink">What changed in the brief</div>
              <table className="w-full text-sm">
                <thead className="bg-paper text-left text-xs text-muted">
                  <tr>
                    <th className="px-4 py-1.5 font-medium">Field</th>
                    <th className="px-4 py-1.5 font-medium">Before</th>
                    <th className="px-4 py-1.5 font-medium">After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {result.changes.map((c, k) => (
                    <tr key={k}>
                      <td className="px-4 py-2 font-medium text-ink">{c.label}</td>
                      <td className="px-4 py-2 text-warn line-through decoration-warn/40">{c.before}</td>
                      <td className="px-4 py-2 font-medium text-ok">{c.after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pending.length > 0 && (
            <div className="rounded-xl border border-scope/30 bg-scope-bg/40 p-4">
              <div className="mb-2 flex items-center gap-2">
                <StatusChip status="newscope" />
                <span className="text-sm font-semibold text-ink">Scope Guard: the client added work that was not in the original request</span>
              </div>
              <ul className="space-y-2">
                {pending.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2">
                    <div className="text-sm">
                      <b className="text-ink">{i.label}</b>{" "}
                      <span className="italic text-muted">“{i.quote}”</span>
                      {i.accepted && <span className="ml-2 text-xs font-semibold text-ok">✓ accepted</span>}
                    </div>
                    {!i.accepted && (
                      <div className="flex gap-2">
                        <button className="btn-primary !py-1 !text-xs" onClick={() => onScope(i.id, true)}>
                          Accept
                        </button>
                        <button className="btn-secondary !py-1 !text-xs" onClick={() => onScope(i.id, false)}>
                          Decline
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl border border-line bg-white p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink">Suggested reply to the client</span>
              <CopyButton text={() => result.suggestedReply[lang]} label="Copy" />
            </div>
            <p className="text-sm text-ink/90">{result.suggestedReply[lang]}</p>
          </div>

          {result.stillOpen.length > 0 && (
            <p className="text-sm text-muted">
              Still open: {result.stillOpen.map((i) => (i.featureId ? i.label : FIELDS[i.field].label)).join(", ")}. The Questions tab now lists only what is left.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Add your own item ------------------------------ */

export function AddItem({
  a,
  replyText,
  prefill,
  onAdd,
  onClose,
}: {
  a: Analysis;
  replyText: string;
  prefill: { quote: string; from: "request" | "reply" } | null;
  onAdd: (i: Item) => void;
  onClose: () => void;
}) {
  const [field, setField] = useState<FieldId>("features");
  const [status, setStatus] = useState<"confirmed" | "unclear">("confirmed");
  const [quote, setQuote] = useState(prefill?.quote ?? "");
  const [label, setLabel] = useState("");
  const [err, setErr] = useState("");
  const submit = () => {
    const sources: ["request" | "reply", string][] = [["request", a.request]];
    if (replyText) sources.push(["reply", replyText]);
    if (prefill?.from === "reply") sources.reverse();
    for (const [from, text] of sources) {
      const check = verifyQuote(text, quote);
      if (check.ok && check.span) {
        const words = text.slice(check.span.start, check.span.end);
        const name = label.trim() || (field === "features" ? words : `${FIELDS[field].label}: ${words}`);
        onAdd({
          id: uid("u"),
          field,
          label: name.length > 80 ? name.slice(0, 77) + "…" : name,
          status,
          quote: words,
          span: check.span,
          anchor: check.span,
          from,
          value: label.trim() || words,
          reason: status === "confirmed" ? "Added by you from the client's words." : "Added by you as an open point to ask about.",
          source: "user",
          verified: true,
          quoteMethod: check.method,
          core: true,
          questionKey: status === "unclear" ? `field:${field}` : undefined,
        });
        return;
      }
    }
    setErr("Quote-Lock: these words are not in the client's message. Copy them exactly, or select them in the message on the left.");
  };
  return (
    <div className="mb-5 rounded-xl border border-indigo/30 bg-indigo/5 p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="font-semibold text-ink">Add a point the review missed</h3>
        <button className="text-xs text-muted underline" onClick={onClose}>
          Close
        </button>
      </div>
      <p className="mb-3 text-xs text-muted">Quote-Lock still applies: you can only add words that really appear in the message or reply.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs font-medium text-muted">
          Exact words from the message
          <input value={quote} onChange={(e) => { setQuote(e.target.value); setErr(""); }} className="mt-1 w-full rounded-md border border-line bg-white px-2 py-1.5 text-sm text-ink" placeholder="e.g. notes download kar sake" />
        </label>
        <label className="text-xs font-medium text-muted">
          Short name (optional)
          <input value={label} onChange={(e) => setLabel(e.target.value)} className="mt-1 w-full rounded-md border border-line bg-white px-2 py-1.5 text-sm text-ink" placeholder="e.g. Notes download" />
        </label>
        <label className="text-xs font-medium text-muted">
          Type
          <select value={field} onChange={(e) => setField(e.target.value as FieldId)} className="mt-1 w-full rounded-md border border-line bg-white px-2 py-1.5 text-sm text-ink">
            {(Object.keys(FIELDS) as FieldId[]).map((f) => (
              <option key={f} value={f}>{FIELDS[f].label}</option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-muted">
          Label
          <select value={status} onChange={(e) => setStatus(e.target.value as "confirmed" | "unclear")} className="mt-1 w-full rounded-md border border-line bg-white px-2 py-1.5 text-sm text-ink">
            <option value="confirmed">Confirmed: the client clearly said it</option>
            <option value="unclear">Unclear: ask the client about it</option>
          </select>
        </label>
      </div>
      {err && <p role="alert" className="mt-2 text-sm font-medium text-miss">{err}</p>}
      <button className="btn-primary mt-3" disabled={!quote.trim()} onClick={submit}>
        Add item
      </button>
    </div>
  );
}
