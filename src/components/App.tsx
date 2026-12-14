"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { analyzeReply, analyzeRequest, applyReply, compose, MAX_INPUT } from "@/lib/analyze";
import { TYPE_LABEL } from "@/lib/catalog";
import type { BriefEdits, QuestionEdits } from "@/lib/export";
import { SAMPLES } from "@/lib/samples";
import type { Analysis, Item, Lang, ProjectType, ReplyResult, Status } from "@/lib/types";
import { makeShareUrl, readShareHash, type SharePayload } from "@/lib/share";
import { MarkedMessage } from "./Home";
import { CopyButton, Highlighted, ScoreRing } from "./parts";
import { AddItem, BriefTab, QuestionsTab, ReplyTab, ReviewTab } from "./tabs";

type Tab = "review" | "brief" | "questions" | "reply";
type AiState = "idle" | "loading" | "on" | "off" | "error";
const STORE = "briefready:v1";

export default function App() {
  const [input, setInput] = useState("");
  const [ptype, setPtype] = useState<ProjectType | "auto">("auto");
  const [a, setA] = useState<Analysis | null>(null);
  const [tab, setTab] = useState<Tab>("review");
  const [hoverId, setHover] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>("en");
  const [aiState, setAiState] = useState<AiState>("idle");
  const [briefEdits, setBriefEdits] = useState<BriefEdits>({});
  const [qEdits, setQEdits] = useState<QuestionEdits>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [reply, setReply] = useState("");
  const [replyResult, setReplyResult] = useState<ReplyResult | null>(null);
  const [replyText, setReplyText] = useState("");
  const [prevScore, setPrevScore] = useState<number | null>(null);
  const [sampleId, setSampleId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [prefill, setPrefill] = useState<{ quote: string; from: "request" | "reply" } | null>(null);
  const [showGuide, setShowGuide] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [hidePII, setHidePII] = useState(true);
  const runId = useRef(0);
  const workspaceRef = useRef<HTMLDivElement>(null);

  const hasSaved = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return !!localStorage.getItem(STORE);
      } catch {
        return false;
      }
    },
    () => false,
  );
  // restore last review (this browser only), on request
  const resume = () => {
    try {
      const s = JSON.parse(localStorage.getItem(STORE) ?? "null");
      if (!s?.a?.items) return;
      setInput(s.input ?? "");
      setA(s.a);
      setLang(s.lang ?? "en");
      setBriefEdits(s.briefEdits ?? {});
      setQEdits(s.qEdits ?? {});
      setChecked(s.checked ?? {});
      setReplyText(s.replyText ?? "");
      setSampleId(s.sampleId ?? null);
      setAiState(s.a.ai?.used ? "on" : "off");
    } catch {
      /* storage unavailable */
    }
  };
  useEffect(() => {
    try {
      if (a) localStorage.setItem(STORE, JSON.stringify({ input, a, lang, briefEdits, qEdits, checked, replyText, sampleId }));
    } catch {
      /* ignore */
    }
  }, [a, input, lang, briefEdits, qEdits, checked, replyText, sampleId]);

  const loadShared = (p: SharePayload) => {
    let next = analyzeRequest(p.q, p.t ?? "auto");
    let rr: ReplyResult | null = null;
    if (p.r) {
      rr = analyzeReply(next, p.r);
      setPrevScore(next.score.value);
      next = applyReply(next, rr);
    }
    setInput(p.q);
    setA(next);
    setReplyResult(rr);
    setReplyText(rr?.reply ?? "");
    setReply(p.r ?? "");
    setTab("review");
    setAiState("off");
    setLang(/[\u0900-\u097F]|\b(?:hai|chahiye|bhi|karna|banana|kya|mera|meri|humare|jaldi)\b/i.test(p.q) ? "hi" : "en");
  };


  const run = useCallback(
    async (text: string, type: ProjectType | "auto", sid: string | null) => {
      if (!text.trim()) return;
      const id = ++runId.current;
      const base = analyzeRequest(text, type);
      setA(base);
      setTab("review");
      setBriefEdits({});
      setQEdits({});
      setChecked({});
      setReply("");
      setReplyResult(null);
      setReplyText("");
      setPrevScore(null);
      setAddOpen(false);
      setPrefill(null);
      setSampleId(sid);
      setLang(sid && SAMPLES.find((s) => s.id === sid)?.lang === "Hinglish" ? "hi" : /[\u0900-\u097F]|\b(?:hai|chahiye|bhi|karna|banana|kya|mera|meri|humare|jaldi)\b/i.test(text) ? "hi" : "en");
      if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "1") {
        setAiState("off");
        requestAnimationFrame(() => workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
        return;
      }
      setAiState("loading");
      requestAnimationFrame(() => workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      try {
        const res = await fetch("/api/review", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ request: text, projectType: type }),
        });
        const j = await res.json();
        if (id !== runId.current) return;
        const enriched: Analysis | undefined = j?.analysis;
        if (!res.ok || !enriched) return setAiState("error");
        if (!enriched.ai?.used) return setAiState(enriched.ai?.error && enriched.ai.error !== "no-provider" ? "error" : "off");
        const aiItems = enriched.items.filter((i) => i.source === "ai");
        setA((cur) => (cur ? compose({ ...cur, items: [...cur.items.filter((i) => i.source !== "ai"), ...aiItems], ai: enriched.ai }) : cur));
        setAiState("on");
      } catch {
        if (id === runId.current) setAiState("error");
      }
    },
    [],
  );

  // Open a review shared by link (#r=…). The text lives in the link itself; nothing is uploaded.
  useEffect(() => {
    const sample = window.location.hash.match(/sample=([a-z]+)/)?.[1];
    const sp = sample ? SAMPLES.find((x) => x.id === sample) : undefined;
    if (sp) {
      const t = setTimeout(() => {
        setInput(sp.request);
        run(sp.request, "auto", sp.id);
      }, 0);
      return () => clearTimeout(t);
    }
    const p = readShareHash(window.location.hash);
    if (!p) return;
    const t = setTimeout(() => loadShared(p), 0);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (fn: (items: Item[]) => Item[]) => setA((cur) => (cur ? compose({ ...cur, items: fn(cur.items) }) : cur));
  const onRelabel = (id: string, s: Status) =>
    update((its) => its.map((i) => (i.id === id ? { ...i, status: s, source: "user", reason: s === "confirmed" ? "Marked Confirmed by you." : "Marked Unclear by you.", questionKey: s === "unclear" ? `field:${i.field}` : undefined } : i)));
  const onDelete = (id: string) => update((its) => its.filter((i) => i.id !== id));
  const onScope = (id: string, accept: boolean) => update((its) => (accept ? its.map((i) => (i.id === id ? { ...i, accepted: true } : i)) : its.filter((i) => i.id !== id)));
  const onReply = () => {
    if (!a || !reply.trim()) return;
    const rr = analyzeReply(a, reply);
    setPrevScore(a.score.value);
    setA(applyReply(a, rr));
    setReplyResult(rr);
    setReplyText(rr.reply);
  };
  const onAdd = (item: Item) => {
    update((its) => [...its, item]);
    setAddOpen(false);
    setPrefill(null);
    setHover(item.id);
    setTimeout(() => document.getElementById(`item-${item.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  };
  /** Selecting words in the message opens "Add item" with those words. */
  const onSelectText = (from: "request" | "reply") => (e: React.MouseEvent<HTMLDivElement>) => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !e.currentTarget.contains(sel.anchorNode)) return;
    const t = sel.toString().replace(/\s+/g, " ").trim();
    if (t.length < 2 || t.length > 200) return;
    setPrefill({ quote: t, from });
    setAddOpen(true);
    setTab("review");
  };
  const pick = (id: string) => {
    setHover(id);
    setTab("review");
    setTimeout(() => document.getElementById(`item-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  };

  const counts = useMemo(() => {
    const c = { confirmed: 0, unclear: 0, missing: 0, newscope: 0 };
    a?.items.forEach((i) => (i.status === "newscope" && i.accepted ? c.confirmed++ : c[i.status]++));
    return c;
  }, [a]);
  const sample = SAMPLES.find((s) => s.id === sampleId);
  const openQs = a ? a.questions.length : 0;
  const sendQs = a ? a.questions.filter((q) => qEdits[q.id]?.include ?? q.include).length : 0;

  const projectTitle = a?.brief.find((b) => b.field === "project");
  const title = projectTitle?.confirmed ? projectTitle.value : "Untitled request";
  const goNew = () => {
    setA(null);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="aurora min-h-screen text-ink">
      <Header onNew={a ? goNew : undefined} />
      {!a && (
        <Composer
          canResume={hasSaved}
          onResume={resume}
          input={input}
          setInput={setInput}
          ptype={ptype}
          setPtype={setPtype}
          onRun={(t, sid) => {
            if (sid) {
              const s = SAMPLES.find((x) => x.id === sid)!;
              setInput(s.request);
              run(s.request, "auto", sid);
            } else run(t, ptype, null);
          }}
        />
      )}
      {a && (
        <main ref={workspaceRef} className="pb-20">
          <h1 className="sr-only">BriefReady review of the client request</h1>

          {/* project header */}
          <div className="band text-white shadow-[0_20px_40px_-30px_rgba(23,25,43,.9)] lg:sticky lg:top-0 lg:z-20 print:static">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-4 px-5 py-4 sm:px-8">
              <div className="w-full min-w-0 md:w-auto md:flex-1">
                <p className="text-[13px] text-white/70">
                  <button className="hover:text-white hover:underline" onClick={goNew}>Reviews</button> <span aria-hidden>/</span> {TYPE_LABEL[a.projectType]}
                </p>
                <p className="truncate font-display text-[1.6rem] font-bold leading-tight tracking-[-0.01em] text-white">{title}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <AiBadge state={aiState} a={a} />
                  {replyText && <span className="pop-in rounded-full bg-[#d9ceff] px-2.5 py-0.5 text-xs font-semibold text-[#3b2696]">Client replied</span>}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <ScoreRing value={a.score.value} from={prevScore ?? undefined} size={66} dark />
                <div className="w-52 max-w-[calc(100vw-8rem)]">
                  <p className="text-[13px] text-white/85" title="A decision (like Features or Deadline) is settled only when everything the client said about it is clear. One unclear point keeps it open.">
                    <b className="text-white">{a.score.confirmed}</b> of {a.score.total} key decisions settled
                  </p>
                  <Breakdown c={counts} dark />
                </div>
              </div>

              <div className="relative flex flex-wrap gap-2 print:hidden">
                <button className="btn-secondary !border-white/20 !bg-white/10 !text-white hover:!bg-white/20" onClick={goNew}>← New request</button>
                <button className="btn-secondary !border-white/20 !bg-white/10 !text-white hover:!bg-white/20" aria-expanded={shareOpen} onClick={() => setShareOpen((v) => !v)}>🔗 Share</button>
                {shareOpen && (
                  <div className="pop-in absolute left-0 top-12 z-30 w-[min(22rem,calc(100vw-2.5rem))] origin-top-right rounded-2xl border border-ink/10 bg-white p-5 text-sm text-ink shadow sm:left-auto sm:right-0 shadow-[0_30px_60px_-30px_rgba(23,25,43,.5)]">
                    <p className="font-display text-base font-bold text-ink">Share this review</p>
                    <p className="mt-1 text-[13px] leading-5 text-muted">The message is stored inside the link itself. Nothing is uploaded, but anyone with the link can read it.</p>
                    <label className="mt-4 flex items-center gap-2 text-[13px] text-ink">
                      <input type="checkbox" className="h-4 w-4 accent-[var(--indigo)]" checked={hidePII} onChange={(e) => setHidePII(e.target.checked)} />
                      Hide phone numbers and emails
                    </label>
                    <div className="mt-4 flex items-center gap-3">
                      <CopyButton
                        label="Copy link"
                        className="!bg-ink !text-white !border-ink"
                        text={() => makeShareUrl(window.location.origin + window.location.pathname, { q: a.request, t: a.projectType, r: replyText || undefined }, hidePII)}
                      />
                      <button className="text-[13px] text-muted underline" onClick={() => setShareOpen(false)}>Close</button>
                    </div>
                  </div>
                )}
                <button className="btn-primary !bg-none !bg-[var(--mango)] !text-ink !shadow-[0_10px_24px_-10px_rgba(255,176,32,.9)] hover:!bg-[#ffc24d]" onClick={() => setTab("questions")}>
                  {sendQs ? `Send ${sendQs} question${sendQs === 1 ? "" : "s"} →` : "View questions →"}
                </button>
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-7xl px-5 pt-6 sm:px-8">
            {a.items.every((i) => i.status === "missing") && (
              <div role="status" className="mb-5 rounded-2xl border border-warn/30 bg-warn-bg/70 px-5 py-4 text-[15px] text-ink">
                <b>No project details found in this text.</b> Paste the client&apos;s actual request: what they want built, by when, and for how much. Everything is shown as Missing, so the questions cover the basics.
              </div>
            )}
            {showGuide && (
              <div className="panel-in mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-ink/10 bg-white/90 px-4 py-3 text-[13.5px] text-ink/80 shadow-[0_10px_30px_-26px_rgba(23,25,43,.6)] print:hidden">
                <span className="mr-1 font-display font-bold text-ink">How to read this</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-bg px-3 py-1 text-ok"><b>✓ Confirmed</b> the client said it</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-warn-bg px-3 py-1 text-warn"><b>? Unclear</b> vague, so ask</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-miss-bg px-3 py-1 text-miss"><b>! Missing</b> never mentioned</span>
                <span className="text-muted">Tip: select words in the message to add a point.</span>
                <button className="ml-auto rounded-full bg-ink px-3.5 py-1 text-xs font-semibold text-white hover:bg-indigo" onClick={() => setShowGuide(false)}>Got it</button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              {/* the conversation */}
              <aside className="min-w-0 lg:sticky lg:top-36 lg:self-start">
                <div className="overflow-hidden rounded-[22px] border border-ink/10 bg-white shadow-[0_24px_50px_-36px_rgba(23,25,43,.6)]">
                  <div className="status-stripe" aria-hidden />
                  <div className="flex items-center gap-3 border-b border-ink/10 px-5 py-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-[image:var(--grad-brand)] text-sm font-bold text-white" aria-hidden>C</span>
                    <div className="min-w-0">
                      <h2 className="font-semibold leading-tight text-ink">Client message</h2>
                      <p className="text-xs text-muted">Original words · click a highlight, or select words to add a point</p>
                    </div>
                  </div>
                  <div className="chat-wall space-y-4 px-4 py-5 sm:px-5">
                    <div className="wrap-any relative max-w-[94%] rounded-2xl rounded-tl-md bg-white px-4 py-3 shadow-[0_1px_1px_rgba(23,25,43,.12)]" onMouseUp={onSelectText("request")}>
                      <Highlighted text={a.request} items={a.items} from="request" hoverId={hoverId} onPick={pick} />
                    </div>
                    {replyResult && (
                      <div className="ml-auto max-w-[80%] rounded-2xl rounded-tr-md bg-[#d9fdd3] px-4 py-2.5 text-[14px] text-ink shadow-[0_1px_1px_rgba(23,25,43,.12)]">
                        You sent {sendQs || a.questions.length} question{(sendQs || a.questions.length) === 1 ? "" : "s"} ✓✓
                      </div>
                    )}
                    {replyText && (
                      <div className="wrap-any relative max-w-[94%] rounded-2xl rounded-tl-md bg-white px-4 py-3 shadow-[0_1px_1px_rgba(23,25,43,.12)]" onMouseUp={onSelectText("reply")}>
                        <p className="mb-1 text-xs font-semibold text-scope">Client reply</p>
                        <Highlighted text={replyText} items={a.items} from="reply" hoverId={hoverId} onPick={pick} />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-4 border-t border-ink/10 px-5 py-3 text-xs text-muted">
                    <Legend cls="bg-ok-bg decoration-ok" label="Confirmed" />
                    <Legend cls="bg-warn-bg decoration-warn" label="Unclear / vague" />
                    {replyText && <Legend cls="bg-scope-bg decoration-scope" label="New scope" />}
                  </div>
                </div>
                <div className="mt-4 flex gap-3 rounded-2xl border border-indigo/15 bg-gradient-to-br from-white to-[#f1efff] px-5 py-4 text-[13.5px] leading-5 text-ink/80">
                  <span aria-hidden className="text-lg">🔒</span>
                  <p>
                    <b className="text-indigo">No quote, no claim.</b> Every Confirmed or Unclear point links to words Quote-Lock found in this text. Nothing the client did not say goes into the brief.
                  </p>
                </div>
              </aside>

              {/* results */}
              <section className="min-w-0">
                <div role="tablist" aria-label="Results" className="mb-5 grid grid-cols-2 gap-1 rounded-2xl border border-ink/10 bg-white p-1.5 shadow-[0_10px_30px_-26px_rgba(23,25,43,.6)] sm:grid-cols-4 print:hidden">
                  {(
                    [
                      ["review", "Review", `${a.items.length}`, "M4 12l5 5L20 6", "#2b2f8f", "#e7e8ff"],
                      ["brief", "Brief & checklist", "", "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6", "#12764a", "#def3e8"],
                      ["questions", "Client questions", `${openQs}`, "M4 5h16v11H9l-5 4z", "#0b6b5f", "#d7f3ee"],
                      ["reply", "Client reply", counts.newscope ? `+${counts.newscope}` : "", "M10 8L4 13l6 5M4 13h11a5 5 0 015 5", "#5b3cc4", "#ebe5ff"],
                    ] as [Tab, string, string, string, string, string][]
                  ).map(([k, label, n, d, col, tint]) => (
                    <button
                      key={k}
                      role="tab"
                      aria-selected={tab === k}
                      onClick={() => setTab(k)}
                      style={tab === k ? { background: col, boxShadow: `0 10px 22px -12px ${col}` } : undefined}
                      className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200 active:scale-[.97] ${tab === k ? "text-white" : "text-ink/75 hover:bg-[var(--sky)] hover:text-ink"}`}
                    >
                      <span className="grid h-6 w-6 place-items-center rounded-full transition-colors" style={{ background: tab === k ? "rgba(255,255,255,.2)" : tint, color: tab === k ? "#fff" : col }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
                      </span>
                      {label}
                      {n && <span className={`rounded-full px-1.5 text-[11px] ${tab === k ? "bg-white/25" : "bg-[var(--sky)]"}`}>{n}</span>}
                    </button>
                  ))}
                </div>
                <div key={tab} className="panel-in">
                {tab === "review" && (
                  <>
                    {addOpen ? (
                      <AddItem key={prefill?.quote ?? "blank"} a={a} replyText={replyText} prefill={prefill} onAdd={onAdd} onClose={() => { setAddOpen(false); setPrefill(null); }} />
                    ) : (
                      <button className="mb-5 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-violet/35 bg-white/70 px-4 py-3 text-sm font-semibold text-indigo transition hover:border-violet/70 hover:bg-[#f6f3ff] active:scale-[.99]" onClick={() => setAddOpen(true)}>
                        ＋ Add a point the review missed
                      </button>
                    )}
                    <ReviewTab a={a} hoverId={hoverId} setHover={setHover} onRelabel={onRelabel} onDelete={onDelete} onScope={onScope} />
                  </>
                )}
                {tab === "brief" && (
                  <BriefTab
                    a={a}
                    edits={briefEdits}
                    setEdit={(f, v) =>
                      setBriefEdits((e) => {
                        const n = { ...e };
                        if (v === null) delete n[f];
                        else n[f] = v;
                        return n;
                      })
                    }
                    checked={checked}
                    setChecked={(id, v) => setChecked((c) => ({ ...c, [id]: v }))}
                    qEdits={qEdits}
                    lang={lang}
                  />
                )}
                {tab === "questions" && (
                  <QuestionsTab a={a} edits={qEdits} setEdit={(id, p) => setQEdits((e) => ({ ...e, [id]: { ...e[id], ...p } }))} lang={lang} setLang={setLang} />
                )}
                {tab === "reply" && (
                  <ReplyTab a={a} reply={reply} setReply={setReply} sampleReply={sample?.reply} onUpdate={onReply} result={replyResult} prevScore={prevScore} lang={lang} onScope={onScope} />
                )}
                </div>
              </section>
            </div>
          </div>
        </main>
      )}
      <Footer />
    </div>
  );
}

function Dot({ c }: { c: string }) {
  return <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c }} />;
}

function Breakdown({ c, dark = false }: { c: { confirmed: number; unclear: number; missing: number; newscope: number }; dark?: boolean }) {
  const total = c.confirmed + c.unclear + c.missing + c.newscope || 1;
  const seg = [
    [dark ? "#3ddc84" : "var(--ok)", c.confirmed, "Confirmed"],
    ["var(--mango)", c.unclear, "Unclear"],
    [dark ? "#ff7a6e" : "#e5484d", c.missing, "Missing"],
    [dark ? "#a993ff" : "var(--scope)", c.newscope, "New scope"],
  ] as const;
  return (
    <div className="mt-1.5">
      <div className={`flex h-2 gap-0.5 overflow-hidden rounded-full ${dark ? "bg-white/15" : "bg-ink/10"}`} aria-hidden>
        {seg.map(([col, n], k) => n > 0 && <span key={k} className="transition-[width] duration-700 ease-out first:rounded-l-full last:rounded-r-full" style={{ width: `${(n / total) * 100}%`, background: col }} />)}
      </div>
      <p className={`mt-1.5 flex flex-wrap gap-x-3 text-[12px] ${dark ? "text-white/80" : "text-muted"}`}>
        {seg.map(([col, n, l], k) => (n > 0 || k < 3) && (
          <span key={l} className="inline-flex items-center gap-1"><Dot c={col} /> {n} {l}</span>
        ))}
      </p>
    </div>
  );
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`inline-block h-3 w-5 rounded-sm underline decoration-2 ${cls}`} /> {label}
    </span>
  );
}

function AiBadge({ state, a }: { state: AiState; a: Analysis }) {
  const map: Record<AiState, { t: string; c: string; title: string }> = {
    idle: { t: "", c: "", title: "" },
    loading: { t: "AI check running…", c: "bg-indigo/10 text-indigo", title: "Rule engine results are shown already; AI suggestions will be added after Quote-Lock." },
    on: {
      t: `AI + Quote-Lock: +${a.ai.added} item${a.ai.added === 1 ? "" : "s"}${a.ai.downgraded ? `, ${a.ai.downgraded} rejected` : ""}`,
      c: "bg-ok-bg text-ok",
      title: "AI suggestions were checked by Quote-Lock. Any suggestion whose words are not in the request was rejected.",
    },
    off: { t: "Rule engine mode", c: "bg-[var(--sky)] text-muted", title: "All results come from the deterministic rule engine running in your browser." },
    error: { t: "AI unavailable, rule engine result", c: "bg-warn-bg text-warn", title: "The AI service did not respond in time. The rule engine result is complete and still works." },
  };
  const m = map[state];
  if (!m.t) return null;
  return (
    <span title={m.title} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${m.c}`}>
      {state === "loading" && <span className="h-2 w-2 animate-pulse rounded-full bg-indigo" />}
      {m.t}
    </span>
  );
}

function Header({ onNew }: { onNew?: () => void }) {
  return (
    <header className="border-b border-ink/10 bg-white/80 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
        <Link href="/" className="flex items-center gap-2" aria-label="BriefReady home">
          <Logo />
          <span className="font-display text-[1.25rem] font-bold tracking-tight text-ink">BriefReady</span>
        </Link>
        <nav className="flex items-center gap-5 text-[14px] text-ink/70">
          <Link href="/" className="hover:text-ink">Home</Link>
          <Link href="/#how" className="hidden hover:text-ink sm:inline">How it works</Link>
          {onNew ? (
            <button onClick={onNew} className="btn-primary">New review</button>
          ) : (
            <span className="hidden rounded-full border border-ink/15 px-3 py-1 text-xs font-semibold text-ink sm:inline">No quote, no claim.</span>
          )}
        </nav>
      </div>
    </header>
  );
}

function Logo() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
      <defs><linearGradient id="lg-app" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3b40d6" /><stop offset="1" stopColor="#6d4ae0" /></linearGradient></defs>
      <rect x="3" y="3" width="26" height="26" rx="7" fill="url(#lg-app)" />
      <path d="M10 11h12M10 16h8M10 21h5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="23" cy="21" r="3.2" fill="var(--spark)" />
    </svg>
  );
}

const AVATAR_BG: Record<string, string> = { bakery: "#ffe9c7", gym: "#dbe7ff", reel: "#ffdde4", hindi: "#ffefc2" };

function Composer({
  canResume,
  onResume,
  input,
  setInput,
  ptype,
  setPtype,
  onRun,
}: {
  canResume: boolean;
  onResume: () => void;
  input: string;
  setInput: (s: string) => void;
  ptype: ProjectType | "auto";
  setPtype: (t: ProjectType | "auto") => void;
  onRun: (text: string, sampleId: string | null) => void;
}) {
  return (
    <main className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 lg:pt-14">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
        <div>
          <h1 className="font-display text-[2.4rem] font-extrabold leading-[1.05] tracking-[-0.025em] sm:text-[3.1rem]">Review a client message</h1>
          <p className="mt-3 max-w-[52ch] text-[1.08rem] leading-relaxed text-ink/75">
            Paste what the client sent. You&apos;ll see what they actually asked for, what is vague and what they never said, with questions ready to send back.
          </p>
          <ul className="mt-5 flex flex-wrap gap-2 text-[13px] font-semibold" aria-label="Every point gets one of four labels">
            <li className="rounded-full bg-ok-bg px-3 py-1 text-ok">✓ Confirmed</li>
            <li className="rounded-full bg-warn-bg px-3 py-1 text-warn">? Unclear</li>
            <li className="rounded-full bg-miss-bg px-3 py-1 text-miss">! Missing</li>
            <li className="rounded-full bg-scope-bg px-3 py-1 text-scope">+ New scope</li>
          </ul>

          <div className="mt-7 overflow-hidden rounded-[22px] border border-ink/10 bg-white shadow-[0_30px_60px_-40px_rgba(23,25,43,.7)] transition-shadow focus-within:shadow-[0_30px_60px_-30px_rgba(109,74,224,.55)] focus-within:ring-4 focus-within:ring-violet/15">
            <div className="status-stripe" aria-hidden />
            <div className="flex items-center gap-3 border-b border-ink/10 px-5 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[image:var(--grad-brand)] text-sm font-bold text-white" aria-hidden>C</span>
              <div>
                <label htmlFor="req" className="block font-semibold leading-tight text-ink">Client request</label>
                <span className="text-xs text-muted">From WhatsApp, email or call notes. English, Hinglish or हिंदी.</span>
              </div>
            </div>
            <div className="chat-wall px-4 py-4">
              <textarea
                id="req"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") onRun(input, null);
                }}
                rows={6}
                maxLength={MAX_INPUT}
                placeholder="Paste the client's message here… e.g. “Build a modern website quickly for my coaching centre”"
                className="w-full resize-y rounded-2xl rounded-tl-md bg-white px-4 py-3.5 text-[16px] leading-relaxed text-ink shadow-[0_1px_1px_rgba(23,25,43,.12)] outline-none placeholder:text-muted/80"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t border-ink/10 px-5 py-3">
              <label className="text-xs text-muted" htmlFor="ptype">Project type</label>
              <select id="ptype" value={ptype} onChange={(e) => setPtype(e.target.value as ProjectType | "auto")} className="rounded-full border border-ink/15 bg-[var(--sky)] px-3 py-1.5 text-sm text-ink">
                <option value="auto">Detect automatically</option>
                <option value="website">Website</option>
                <option value="app">App</option>
                <option value="design">Design</option>
                <option value="video">Video</option>
                <option value="general">Other</option>
              </select>
              <span className="text-xs text-muted">{input.length}/{MAX_INPUT}</span>
              {canResume && (
                <button className="text-xs font-semibold text-indigo underline" onClick={onResume}>Resume last review</button>
              )}
              <button className="btn-primary ml-auto !rounded-full !px-6 !py-2.5 !text-[15px]" disabled={!input.trim()} onClick={() => onRun(input, null)}>
                Review request
              </button>
            </div>
          </div>

          <h2 className="mt-10 font-display text-[1.3rem] font-bold">Or open a sample chat</h2>
          <ul className="mt-3 divide-y divide-ink/10 overflow-hidden rounded-[22px] border border-ink/10 bg-white shadow-[0_20px_40px_-34px_rgba(23,25,43,.6)]">
            {SAMPLES.map((s) => (
              <li key={s.id}>
                <button onClick={() => onRun(s.request, s.id)} className="group flex w-full items-center gap-4 px-5 py-3.5 text-left transition hover:bg-[#f6f5ff] active:bg-[#efedff]">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-2xl transition-transform duration-200 group-hover:scale-110" style={{ background: AVATAR_BG[s.id] ?? "#eef0f7" }} aria-hidden>{s.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{s.title}</span>
                      <span className="rounded-full bg-[var(--sky)] px-2 py-0.5 text-[11px] font-semibold text-ink/70">{s.lang}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-[14px] text-muted">{s.request}</span>
                  </span>
                  <span className="hidden shrink-0 rounded-full bg-indigo/10 px-3 py-1 text-sm font-semibold text-indigo transition group-hover:bg-indigo group-hover:text-white sm:inline">Open</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:pt-24">
          <div className="home band rounded-[26px] p-6 text-white shadow-[0_40px_80px_-50px_rgba(43,47,143,.9)] sm:p-7">
            <p className="font-display text-[1.25rem] font-bold">What you&apos;ll get</p>
            <p className="mt-1 text-[14px] text-white/70">This is what BriefReady does to a real-looking message.</p>
            <div className="mt-6 text-ink">
              <MarkedMessage dark />
            </div>
            <ul className="mt-6 space-y-3 text-[14px] text-white/85">
              <li className="flex gap-3"><Dot c="#3ddc84" /> <span><b className="text-white">Confirmed</b> with the client&apos;s exact words, checked by Quote-Lock</span></li>
              <li className="flex gap-3"><Dot c="var(--mango)" /> <span><b className="text-white">Unclear</b> words like “jaldi”, “modern”, “15k ke around”</span></li>
              <li className="flex gap-3"><Dot c="#ff8a80" /> <span><b className="text-white">Missing</b> decisions like pages, content and hosting</span></li>
            </ul>
          </div>
          <div id="api" className="mt-5 rounded-[22px] border border-ink/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display font-bold"><span className="rounded-md bg-violet/10 px-1.5 py-0.5 font-mono text-[11px] text-violet">{"{ }"}</span> For developers</p>
            <p className="mt-1 text-[14px] text-ink/70">The same review is available as JSON on a server deploy.</p>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-[#14162a] p-4 text-[12px] leading-5 text-[#e7e8f5]">{`POST /api/review
{ "request": "Need a modern website ASAP, budget 20k",
  "reply": "Launch on 20 Dec. Add a blog too." }`}</pre>
          </div>
        </div>
      </div>
    </main>
  );
}

function Footer() {
  return (
    <footer className="border-t border-ink/10 bg-white print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-muted sm:px-8">
        <span>
          <b className="text-ink">BriefReady</b> by Team Neural Sparks. A draft for you to check, not a contract. Messages stay in your browser; only the optional AI check sends text, with phone numbers and emails masked.
        </span>
        <Link href="/" className="font-semibold text-indigo hover:underline">Back to home</Link>
      </div>
    </footer>
  );
}
