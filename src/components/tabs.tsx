"use client";

import { useState } from "react";
import { FIELDS } from "@/lib/catalog";
import { verifyQuote } from "@/lib/quoteLock";
import { uid } from "@/lib/text";
import { TBC } from "@/lib/analyze";
import { briefMarkdown, briefText, briefValue, effectiveQuestions, questionsMessage, type BriefEdits, type QuestionEdits } from "@/lib/export";
import type { Analysis, FieldId, Item, Lang, ReplyResult, Status } from "@/lib/types";
import { CopyButton, SourceBadge, STATUS_META, StatusChip } from "./parts";

const CARD = "rounded-[18px] border border-ink/10 bg-white shadow-[0_14px_34px_-30px_rgba(23,25,43,.7)]";
const ACCENT: Record<Status, string> = { confirmed: "#16a35a", unclear: "#ffb020", missing: "#ef5a4c", newscope: "#6d4ae0" };
const TINT: Record<Status, string> = { confirmed: "#e8f7ef", unclear: "#fff4dc", missing: "#feeceb", newscope: "#f0ebff" };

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
    { s: "newscope", title: "New scope", hint: "Asked for in the client's reply but not in the original request. Accept to add it to the brief." },
    { s: "confirmed", title: "Confirmed", hint: "Clearly stated by the client. Each one is backed by a verified quote." },
    { s: "unclear", title: "Unclear", hint: "Mentioned, but vague or open to two meanings. Not used in the brief." },
    { s: "missing", title: "Missing", hint: "Important decisions the request does not mention at all." },
  ];
  return (
    <div className="space-y-8">
      {groups.map((g) => {
        const its = a.items.filter((i) => i.status === g.s && (g.s !== "newscope" || !i.accepted));
        const accepted = g.s === "confirmed" ? a.items.filter((i) => i.status === "newscope" && i.accepted) : [];
        if (!its.length && !accepted.length) return null;
        const m = STATUS_META[g.s];
        return (
          <section key={g.s}>
            <div className="mb-3 flex items-center gap-3 rounded-2xl px-4 py-2.5" style={{ background: `linear-gradient(90deg, ${TINT[g.s]}, transparent 85%)` }}>
              <div>
                <h3 className="flex items-center gap-2 font-display text-[1.15rem] font-bold">
                  <span className="grid h-7 w-7 place-items-center rounded-full text-[13px] font-bold text-white shadow-sm" style={{ background: ACCENT[g.s] }} aria-hidden>{m.icon}</span>
                  {g.title}
                  <span className="rounded-full bg-white px-2 py-0.5 text-[12px] font-semibold text-ink/75 shadow-sm">{its.length + accepted.length}</span>
                </h3>
                <p className="mt-0.5 text-[13px] text-muted">{g.hint}</p>
              </div>
            </div>
            {g.s === "missing" ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {its.map((i) => (
                  <li key={i.id} id={`item-${i.id}`} className={`${CARD} lift relative flex gap-3 overflow-hidden px-4 py-3.5`}>
                    <span className="absolute inset-y-0 left-0 w-1" style={{ background: ACCENT.missing }} aria-hidden />
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-miss-bg text-[13px] font-bold text-miss" aria-hidden>!</span>
                    <div>
                      <p className="font-semibold text-ink">{i.label}</p>
                      <p className="mt-0.5 text-[13px] leading-5 text-muted">{i.reason}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="space-y-3">
                {[...accepted, ...its].map((i) => (
                  <ItemCard key={i.id} i={i} hover={hoverId === i.id} setHover={setHover} onRelabel={onRelabel} onDelete={onDelete} onScope={onScope} />
                ))}
              </ul>
            )}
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
  const quoteBorder = { confirmed: "border-ok", unclear: "border-warn", newscope: "border-scope", missing: "border-miss" }[shown];
  return (
    <li
      id={`item-${i.id}`}
      onMouseEnter={() => setHover(i.id)}
      onMouseLeave={() => setHover(null)}
      onFocus={() => setHover(i.id)}
      className={`${CARD} group relative overflow-hidden px-5 py-4 transition duration-200 ${hover ? "-translate-y-0.5 !border-indigo/40 ring-4 ring-indigo/10" : ""}`}
    >
      <span className="absolute inset-y-0 left-0 w-1 transition-all group-hover:w-1.5" style={{ background: ACCENT[shown] }} aria-hidden />
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-bold ${m.chip}`} aria-hidden>{m.icon}</span>
          <div className="min-w-0">
            <p className="font-semibold leading-snug text-ink">
              {i.label}
              {i.status === "newscope" && i.accepted && <span className="ml-2 text-[11px] font-semibold text-scope">added later</span>}
            </p>
            {i.quote && (
              <blockquote className={`mt-2 border-l-[3px] ${quoteBorder} pl-3 text-[14.5px] leading-6 text-ink/85`}>
                <span className={i.verified === false ? "line-through decoration-miss/60" : "italic"}>“{i.quote}”</span>
                {i.from === "reply" && <span className="ml-1 text-[11px] not-italic text-muted">from the client&apos;s reply</span>}
              </blockquote>
            )}
            <p className="mt-2 text-[13px] leading-5 text-muted">{i.reason}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {i.quote && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${i.verified ? "bg-ok-bg text-ok" : "bg-miss-bg text-miss"}`}
              title={i.verified ? `Quote-Lock: the words were found in the ${i.from === "reply" ? "reply" : "request"} (${i.quoteMethod} match)` : "Quote-Lock: these words are NOT in the request"}
            >
              {i.verified ? `🔒 ${i.quoteMethod === "fuzzy" ? "Fuzzy" : "Exact"} quote` : "⚠ Quote not found"}
            </span>
          )}
          <SourceBadge item={i} />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink/5 pt-3 pl-10">
        {i.status === "newscope" && !i.accepted ? (
          <>
            <button className="btn-primary !rounded-full !py-1.5 !text-xs" onClick={() => onScope(i.id, true)}>Accept into brief</button>
            <button className="btn-secondary !rounded-full !py-1.5 !text-xs" onClick={() => onScope(i.id, false)}>Decline</button>
          </>
        ) : (
          <>
            <label className="sr-only" htmlFor={`rl-${i.id}`}>Change label for {i.label}</label>
            <select
              id={`rl-${i.id}`}
              value={shown}
              onChange={(e) => onRelabel(i.id, e.target.value as Status)}
              disabled={!i.quote || i.verified === false}
              className="rounded-full border border-ink/15 bg-[var(--sky)] px-3 py-1 text-xs font-medium text-ink disabled:opacity-50"
            >
              <option value="confirmed">Mark Confirmed</option>
              <option value="unclear">Mark Unclear</option>
            </select>
            <button className="rounded-full px-3 py-1 text-xs font-medium text-muted hover:bg-miss-bg hover:text-miss" onClick={() => onDelete(i.id)}>
              Remove
            </button>
          </>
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
  const done = a.checklist.filter((c) => checked[c.id]).length;
  const tbc = a.brief.filter((b) => briefValue(a, b.field, edits) === TBC).length;
  const title = briefValue(a, "project", edits);
  return (
    <div className="space-y-5" id="brief-print">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <CopyButton text={() => briefText({ ...a }, edits)} label="Copy text" />
        <CopyButton text={md} label="Copy Markdown" icon="M↓" />
        <button className="btn-secondary" onClick={download}>⤓ Download .md</button>
        <button
          className="btn-secondary"
          onClick={() => {
            document.body.classList.add("print-brief");
            const doneFn = () => {
              document.body.classList.remove("print-brief");
              window.removeEventListener("afterprint", doneFn);
            };
            window.addEventListener("afterprint", doneFn);
            window.print();
          }}
        >
          ⎙ Print brief / PDF
        </button>
      </div>

      <article className="overflow-hidden rounded-[22px] border border-ink/10 bg-white shadow-[0_30px_60px_-44px_rgba(23,25,43,.8)]">
        <header className="band relative px-7 pb-6 pt-6 text-white">
          <p className="text-[13px] text-white/70">Project brief · Draft</p>
          <h3 className="mt-1 font-display text-[1.6rem] font-bold leading-tight">{title === TBC ? "Untitled project" : title}</h3>
          <p className="mt-2 text-[13px] text-white/75">
            {new Date(a.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {a.score.confirmed} of {a.score.total} key decisions settled ·{" "}
            {tbc ? `${tbc} to be confirmed` : "nothing left to confirm"}
          </p>
          <span className="absolute right-6 top-6 hidden rotate-3 rounded-md border-2 border-[var(--mango)] px-2 py-0.5 font-hand text-[15px] text-[var(--mango)] sm:inline">only what the client said</span>
        </header>
        <dl className="divide-y divide-ink/5">
          {a.brief.map((b) => {
            const v = briefValue(a, b.field, edits);
            const open = v === TBC;
            return (
              <div key={b.field} className="grid grid-cols-1 gap-1 px-7 py-3.5 sm:grid-cols-[190px_1fr] sm:gap-5">
                <dt className="pt-2 text-[13px] font-semibold text-muted">{b.label}</dt>
                <dd>
                  <input
                    aria-label={b.label}
                    value={v}
                    onChange={(e) => setEdit(b.field, e.target.value)}
                    onFocus={(e) => open && e.target.select()}
                    className={`w-full rounded-xl px-3 py-2 text-[15px] outline-none transition focus:ring-4 focus:ring-indigo/15 ${
                      open ? "border border-dashed border-warn/50 bg-warn-bg/60 font-semibold text-warn" : "border border-transparent bg-transparent text-ink hover:border-ink/10 focus:border-indigo/40"
                    }`}
                  />
                  {b.note && <p className="mt-1 px-3 text-xs text-muted">{b.note}</p>}
                  {edits[b.field] !== undefined && (
                    <button className="mt-1 px-3 text-[11px] font-semibold text-indigo underline" onClick={() => setEdit(b.field, null)}>Undo edit</button>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      </article>

      <div className={`${CARD} px-6 py-5`}>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="font-display text-[1.15rem] font-bold">Deliverables checklist</h3>
            <p className="text-[13px] text-muted">Only confirmed work. Unclear items join once the client answers.</p>
          </div>
          {a.checklist.length > 0 && <span className="text-[13px] font-semibold text-ink/70">{done}/{a.checklist.length} done</span>}
        </div>
        {a.checklist.length > 0 && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10" aria-hidden>
            <div className="h-full rounded-full bg-gradient-to-r from-[#16a35a] to-[#3ddc84] transition-all duration-500" style={{ width: `${(done / a.checklist.length) * 100}%` }} />
          </div>
        )}
        {a.checklist.length ? (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {a.checklist.map((c) => (
              <li key={c.id}>
                <label className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-sm transition ${checked[c.id] ? "border-ok/30 bg-ok-bg/50" : "border-ink/10 hover:border-ink/25"}`}>
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--ok)]" checked={!!checked[c.id]} onChange={(e) => setChecked(c.id, e.target.checked)} />
                  <span className={checked[c.id] ? "text-muted line-through" : "text-ink"}>{c.text}</span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">Nothing is confirmed yet, so there is nothing to put on the checklist.</p>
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
  if (!qs.length) return <p className={`${CARD} p-5 text-sm text-muted`}>No open questions. Every key decision is confirmed. 🎉</p>;
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-[40ch] text-[13.5px] text-muted">Sorted by impact: scope first, then timeline, budget, content and style. Untick or edit before sending.</p>
          <div className="inline-flex rounded-full border border-ink/10 bg-white p-1 text-xs font-semibold" role="group" aria-label="Question language">
            {(["en", "hi"] as Lang[]).map((l) => (
              <button key={l} onClick={() => setLang(l)} className={`rounded-full px-3.5 py-1.5 ${lang === l ? "bg-ink text-white" : "text-ink/70"}`} aria-pressed={lang === l}>
                {l === "en" ? "English" : "Hinglish"}
              </button>
            ))}
          </div>
        </div>
        <ol className="space-y-2.5">
          {qs.map((q, idx) => (
            <li key={q.id} className={`${CARD} flex gap-3 px-4 py-3 ${q.include ? "" : "!border-dashed !bg-[var(--sky)]"}`}>
              <input type="checkbox" aria-label={`Include question ${idx + 1}`} className="mt-2 h-4 w-4 shrink-0 accent-[var(--indigo)]" checked={q.include} onChange={(e) => setEdit(q.id, { include: e.target.checked })} />
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2 text-[12px] font-semibold text-muted">
                  <span>{idx + 1}. {FIELDS[q.field].label}</span>
                  {idx < 3 && <span className="rounded-full bg-spark/20 px-2 text-[11px] text-[#8a5a00]">High priority</span>}
                </div>
                <textarea
                  aria-label={`Question ${idx + 1}`}
                  value={q.text[lang]}
                  onChange={(e) => setEdit(q.id, { [lang]: e.target.value })}
                  rows={Math.max(2, Math.ceil(q.text[lang].length / 48))}
                  className="w-full resize-y [field-sizing:content] rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-[15px] leading-6 text-ink outline-none hover:border-ink/10 focus:border-indigo/40 focus:ring-4 focus:ring-indigo/10"
                />
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="xl:sticky xl:top-36 xl:self-start">
        <div className="overflow-hidden rounded-[26px] border border-ink/10 bg-white shadow-[0_30px_60px_-44px_rgba(23,25,43,.8)]">
          <div className="flex items-center gap-3 bg-[#075e54] px-4 py-3 text-white">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white/20 text-sm font-bold" aria-hidden>C</span>
            <div>
              <p className="text-sm font-semibold leading-tight">Client</p>
              <p className="text-[11px] text-white/75">Preview of your message</p>
            </div>
          </div>
          <div className="chat-wall max-h-[26rem] overflow-y-auto px-4 py-4" tabIndex={0} role="region" aria-label="Message preview">
            <div className="ml-auto max-w-[92%] rounded-2xl rounded-tr-md bg-[#d9fdd3] px-4 py-3 text-[14px] leading-6 text-ink shadow-[0_1px_1px_rgba(23,25,43,.12)]">
              <pre className="wrap-any whitespace-pre-wrap font-sans">{msg()}</pre>
              <span className="mt-1 block text-right text-[11px] text-ink/60">now ✓</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-ink/10 p-4">
            <a className="btn-primary !rounded-full !bg-none !bg-[#0b6b5f] !shadow-[0_10px_22px_-12px_#0b6b5f] hover:!bg-[#095a50]" href={`https://wa.me/?text=${encodeURIComponent(msg())}`} target="_blank" rel="noreferrer">Open in WhatsApp ↗</a>
            <CopyButton text={msg} label="Copy for WhatsApp" className="!rounded-full" />
            <CopyButton text={() => `Subject: ${subject}\n\n${msg()}`} label="Copy as email" icon="✉" className="!rounded-full" />
            <a className="btn-secondary !rounded-full" href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg())}`}>Open email ↗</a>
          </div>
        </div>
      </div>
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
    <div className="space-y-5">
      <div className={`${CARD} overflow-hidden`}>
        <div className="px-6 pt-5">
          <h3 className="font-display text-[1.2rem] font-bold">Client Reply Loop</h3>
          <p className="mt-1 text-[14px] text-muted">
            Paste what the client wrote back. Answered items move to Confirmed with the new quote; anything extra is flagged as <b className="text-scope">New scope</b>, so nothing is added to the work silently.
          </p>
        </div>
        <div className="chat-wall mt-4 px-5 py-4">
          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            rows={4}
            maxLength={5000}
            placeholder="e.g. Ok, 20 Dec tak chahiye. Photos main bhej dunga. Aur ek blog section bhi daal dena."
            className="w-full rounded-2xl rounded-tl-md bg-white px-4 py-3 text-[15px] leading-relaxed text-ink shadow-[0_1px_1px_rgba(23,25,43,.12)] outline-none focus:ring-4 focus:ring-indigo/15"
            aria-label="Client reply"
          />
        </div>
        <div className="flex flex-wrap gap-2 px-6 py-4">
          <button className="btn-primary !rounded-full" disabled={!reply.trim()} onClick={onUpdate}>Update brief from reply</button>
          {sampleReply && !reply && <button className="btn-secondary !rounded-full" onClick={() => setReply(sampleReply)}>Use sample client reply</button>}
        </div>
      </div>

      {result && (
        <div className="space-y-5">
          <div className="band pop-in flex flex-wrap items-center gap-6 rounded-[22px] px-6 py-5 text-white">
            <div className="font-display text-[2.6rem] font-extrabold leading-none tracking-tight">
              <span className="text-white/50">{prevScore ?? "–"}</span> <span className="text-white/40">→</span> <span className="text-[#3ddc84]">{a.score.value}</span>
            </div>
            <p className="max-w-[44ch] text-[14.5px] text-white/85">
              Brief readiness went up. <b className="text-white">{result.resolved.length}</b> item{result.resolved.length === 1 ? "" : "s"} resolved, <b className="text-white">{result.newScope.length}</b> new-scope request{result.newScope.length === 1 ? "" : "s"} waiting for your decision.
            </p>
          </div>

          {result.changes.length > 0 && (
            <div className={`${CARD} overflow-hidden`}>
              <div className="border-b border-ink/10 px-6 py-3 font-display font-bold">What changed in the brief</div>
              <table className="w-full text-sm">
                <thead className="bg-[var(--sky)] text-left text-xs text-muted">
                  <tr>
                    <th className="px-6 py-2 font-semibold">Field</th>
                    <th className="px-6 py-2 font-semibold">Before</th>
                    <th className="px-6 py-2 font-semibold">After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/5">
                  {result.changes.map((c, k) => (
                    <tr key={k}>
                      <td className="px-6 py-2.5 font-semibold text-ink">{c.label}</td>
                      <td className="px-6 py-2.5 text-warn line-through decoration-warn/40">{c.before}</td>
                      <td className="px-6 py-2.5 font-semibold text-ok">{c.after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pending.length > 0 && (
            <div className="rounded-[22px] border border-scope/25 bg-scope-bg/50 p-5">
              <div className="mb-3 flex items-center gap-2">
                <StatusChip status="newscope" />
                <span className="font-display font-bold text-ink">Scope Guard: work that was not in the original request</span>
              </div>
              <ul className="space-y-2">
                {pending.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white px-4 py-3">
                    <div className="text-sm">
                      <b className="text-ink">{i.label}</b> <span className="italic text-muted">“{i.quote}”</span>
                      {i.accepted && <span className="ml-2 text-xs font-semibold text-ok">✓ accepted</span>}
                    </div>
                    {!i.accepted && (
                      <div className="flex gap-2">
                        <button className="btn-primary !rounded-full !py-1 !text-xs" onClick={() => onScope(i.id, true)}>Accept</button>
                        <button className="btn-secondary !rounded-full !py-1 !text-xs" onClick={() => onScope(i.id, false)}>Decline</button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className={`${CARD} overflow-hidden`}>
            <div className="flex items-center justify-between gap-2 px-6 py-3">
              <span className="font-display font-bold text-ink">Suggested reply to the client</span>
              <CopyButton text={() => result.suggestedReply[lang]} label="Copy" className="!rounded-full" />
            </div>
            <div className="chat-wall px-5 py-4">
              <p className="wrap-any ml-auto max-w-[92%] rounded-2xl rounded-tr-md bg-[#d9fdd3] px-4 py-3 text-[14.5px] leading-6 text-ink shadow-[0_1px_1px_rgba(23,25,43,.12)]">{result.suggestedReply[lang]}</p>
            </div>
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
  const input = "mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-indigo/40 focus:ring-4 focus:ring-indigo/10";
  return (
    <div className="pop-in mb-6 overflow-hidden rounded-[22px] border border-indigo/25 bg-white shadow-[0_30px_60px_-44px_rgba(43,47,143,.9)]">
      <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#ecebff] to-[#f6f2ff] px-6 py-3.5">
        <h3 className="font-display text-[1.1rem] font-bold text-ink">Add a point the review missed</h3>
        <button className="rounded-full px-3 py-1 text-xs font-semibold text-muted hover:bg-white" onClick={onClose}>Close</button>
      </div>
      <div className="px-6 pb-5 pt-4">
        <p className="mb-4 text-[13px] text-muted">🔒 Quote-Lock still applies: you can only add words that really appear in the message or reply.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-muted">
            Exact words from the message
            <input value={quote} onChange={(e) => { setQuote(e.target.value); setErr(""); }} className={input} placeholder="e.g. notes download kar sake" />
          </label>
          <label className="text-xs font-semibold text-muted">
            Short name (optional)
            <input value={label} onChange={(e) => setLabel(e.target.value)} className={input} placeholder="e.g. Notes download" />
          </label>
          <label className="text-xs font-semibold text-muted">
            Type
            <select value={field} onChange={(e) => setField(e.target.value as FieldId)} className={input}>
              {(Object.keys(FIELDS) as FieldId[]).map((f) => (
                <option key={f} value={f}>{FIELDS[f].label}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-muted">
            Label
            <select value={status} onChange={(e) => setStatus(e.target.value as "confirmed" | "unclear")} className={input}>
              <option value="confirmed">Confirmed: the client clearly said it</option>
              <option value="unclear">Unclear: ask the client about it</option>
            </select>
          </label>
        </div>
        {err && <p role="alert" className="mt-3 rounded-xl bg-miss-bg px-3 py-2 text-sm font-medium text-miss">{err}</p>}
        <button className="btn-primary mt-4 !rounded-full" disabled={!quote.trim()} onClick={submit}>Add item</button>
      </div>
    </div>
  );
}
