"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { analyzeReply, analyzeRequest, applyReply, compose, MAX_INPUT } from "@/lib/analyze";
import { TYPE_LABEL } from "@/lib/catalog";
import type { BriefEdits, QuestionEdits } from "@/lib/export";
import { SAMPLES } from "@/lib/samples";
import type { Analysis, Item, Lang, ProjectType, ReplyResult, Status } from "@/lib/types";
import { makeShareUrl, readShareHash, type SharePayload } from "@/lib/share";
import { CopyButton, Highlighted, ScoreRing, StatusChip } from "./parts";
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

  return (
    <div className="min-h-screen bg-paper">
      <Header onHome={() => { setA(null); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
      {!a && (
        <Landing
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
        <main ref={workspaceRef} className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6">
          <h1 className="sr-only">BriefReady review of the client request</h1>
          {/* summary bar */}
          <div className="z-20 -mx-4 mb-4 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:sticky lg:top-0 print:static">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <ScoreRing value={a.score.value} from={prevScore ?? undefined} />
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted">Brief readiness</div>
                <div className="text-sm text-ink">
                  <b>{a.score.confirmed}</b> of {a.score.total} key decisions confirmed · {TYPE_LABEL[a.projectType]}
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <StatusChip status="confirmed" small /> <span className="text-xs text-muted">{counts.confirmed}</span>
                  <StatusChip status="unclear" small /> <span className="text-xs text-muted">{counts.unclear}</span>
                  <StatusChip status="missing" small /> <span className="text-xs text-muted">{counts.missing}</span>
                  {counts.newscope > 0 && (
                    <>
                      <StatusChip status="newscope" small /> <span className="text-xs text-muted">{counts.newscope}</span>
                    </>
                  )}
                </div>
              </div>
              <AiBadge state={aiState} a={a} />
              <div className="relative ml-auto flex flex-wrap gap-2 print:hidden">
                <button className="btn-secondary" onClick={() => { setA(null); window.scrollTo({ top: 0 }); }}>
                  ← New request
                </button>
                <button className="btn-secondary" aria-expanded={shareOpen} onClick={() => setShareOpen((v) => !v)}>
                  🔗 Share
                </button>
                {shareOpen && (
                  <div className="absolute right-0 top-11 z-30 w-80 rounded-xl border border-line bg-white p-4 text-sm shadow-xl">
                    <p className="font-semibold text-ink">Share this review</p>
                    <p className="mt-1 text-xs text-muted">The message is stored inside the link itself. Nothing is uploaded, but anyone with the link can read it.</p>
                    <label className="mt-3 flex items-center gap-2 text-xs text-ink">
                      <input type="checkbox" className="h-4 w-4 accent-[var(--indigo)]" checked={hidePII} onChange={(e) => setHidePII(e.target.checked)} />
                      Hide phone numbers and emails
                    </label>
                    <div className="mt-3 flex gap-2">
                      <CopyButton
                        label="Copy link"
                        text={() => makeShareUrl(window.location.origin + window.location.pathname, { q: a.request, t: a.projectType, r: replyText || undefined }, hidePII)}
                      />
                      <button className="text-xs text-muted underline" onClick={() => setShareOpen(false)}>Close</button>
                    </div>
                  </div>
                )}
                <button className="btn-primary" onClick={() => setTab("questions")}>
                  {sendQs ? `Send ${sendQs} question${sendQs === 1 ? "" : "s"} →` : "View questions →"}
                </button>
              </div>
            </div>
          </div>

          {a.items.every((i) => i.status === "missing") && (
            <div role="status" className="mb-4 rounded-xl border border-warn/30 bg-warn-bg/70 px-4 py-3 text-sm text-ink">
              <b>No project details found in this text.</b> Paste the client&apos;s actual request (what they want built, by when, for how much). Everything is shown as Missing, so the questions below cover the basics.
            </div>
          )}
          {showGuide && (
            <div className="mb-4 flex flex-wrap items-start gap-x-6 gap-y-2 rounded-xl border border-indigo/15 bg-white px-4 py-3 text-[13px] text-ink/85 print:hidden">
              <span className="font-semibold text-indigo">How to read this:</span>
              <span><StatusChip status="confirmed" small /> the client said it (quote shown)</span>
              <span><StatusChip status="unclear" small /> vague or open, so ask</span>
              <span><StatusChip status="missing" small /> never mentioned</span>
              <span>Select any words in the message to add your own item.</span>
              <button className="ml-auto text-xs font-semibold text-indigo underline" onClick={() => setShowGuide(false)}>Got it</button>
            </div>
          )}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            {/* original text */}
            <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
              <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_0_rgba(0,0,0,.02)]">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Client request · original words</h2>
                  <span className="text-[11px] text-muted">click a highlight · select words to add</span>
                </div>
                <div onMouseUp={onSelectText("request")}>
                  <Highlighted text={a.request} items={a.items} from="request" hoverId={hoverId} onPick={pick} />
                </div>
                {replyText && (
                  <>
                    <h2 className="mb-2 mt-5 border-t border-line pt-4 text-xs font-semibold uppercase tracking-wider text-muted">Client reply</h2>
                    <div onMouseUp={onSelectText("reply")}>
                      <Highlighted text={replyText} items={a.items} from="reply" hoverId={hoverId} onPick={pick} />
                    </div>
                  </>
                )}
                <div className="mt-4 flex flex-wrap gap-3 border-t border-line pt-3 text-[11px] text-muted">
                  <Legend cls="bg-ok-bg decoration-ok" label="Confirmed" />
                  <Legend cls="bg-warn-bg decoration-warn" label="Unclear / vague" />
                  {replyText && <Legend cls="bg-scope-bg decoration-scope" label="New scope" />}
                </div>
              </div>
              <div className="mt-3 rounded-xl border border-indigo/15 bg-indigo/5 px-4 py-3 text-[13px] leading-5 text-ink/80">
                <b className="text-indigo">No quote, no claim.</b> Every Confirmed or Unclear point links to words that Quote-Lock found in this text. Nothing the
                client did not say is put in the brief.
              </div>
            </aside>

            {/* tabs */}
            <section className="min-w-0">
              <div role="tablist" aria-label="Results" className="mb-4 flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1 print:hidden">
                {(
                  [
                    ["review", "Review", `${a.items.length}`],
                    ["brief", "Brief & checklist", ""],
                    ["questions", "Client questions", `${openQs}`],
                    ["reply", "Client reply", counts.newscope ? `+${counts.newscope}` : ""],
                  ] as [Tab, string, string][]
                ).map(([k, label, n]) => (
                  <button
                    key={k}
                    role="tab"
                    aria-selected={tab === k}
                    onClick={() => setTab(k)}
                    className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition ${tab === k ? "bg-indigo text-white shadow" : "text-muted hover:bg-paper hover:text-ink"}`}
                  >
                    {label}
                    {n && <span className={`ml-1.5 rounded-full px-1.5 text-[11px] ${tab === k ? "bg-white/20" : "bg-paper"}`}>{n}</span>}
                  </button>
                ))}
              </div>
              {tab === "review" && (
                <>
                  {addOpen ? (
                    <AddItem key={prefill?.quote ?? "blank"} a={a} replyText={replyText} prefill={prefill} onAdd={onAdd} onClose={() => { setAddOpen(false); setPrefill(null); }} />
                  ) : (
                    <button className="btn-secondary mb-4" onClick={() => setAddOpen(true)}>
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
                <ReplyTab
                  a={a}
                  reply={reply}
                  setReply={setReply}
                  sampleReply={sample?.reply}
                  onUpdate={onReply}
                  result={replyResult}
                  prevScore={prevScore}
                  lang={lang}
                  onScope={onScope}
                />
              )}
            </section>
          </div>
        </main>
      )}
      <Footer />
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
    off: { t: "Rule engine mode", c: "bg-paper text-muted border border-line", title: "No AI key configured. All results come from the deterministic rule engine." },
    error: { t: "AI unavailable · rule engine result", c: "bg-warn-bg text-warn", title: "The AI service did not respond in time. The rule engine result is complete and still works." },
  };
  const m = map[state];
  if (!m.t) return null;
  return (
    <span title={m.title} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${m.c}`}>
      {state === "loading" && <span className="h-2 w-2 animate-pulse rounded-full bg-indigo" />}
      {m.t}
    </span>
  );
}

function Header({ onHome }: { onHome: () => void }) {
  return (
    <header className="border-b border-line bg-paper print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <button onClick={onHome} className="flex items-center gap-2" aria-label="Start a new review">
          <Logo />
          <span className="font-display text-xl font-bold tracking-tight text-ink">
            Brief<span className="text-spark-ink">Ready</span>
          </span>
        </button>
        <nav className="flex items-center gap-4 text-sm text-muted">
          <Link href="/" className="hover:text-ink">Home</Link>
          <a href="#how" className="hidden hover:text-ink sm:inline">How it works</a>
          <a href="#api" className="hidden hover:text-ink sm:inline">API</a>
          <span className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold text-ink">No quote, no claim.</span>
        </nav>
      </div>
    </header>
  );
}

function Logo() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
      <rect x="3" y="3" width="26" height="26" rx="7" fill="var(--indigo)" />
      <path d="M10 11h12M10 16h8M10 21h5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="23" cy="21" r="3.2" fill="var(--spark)" />
    </svg>
  );
}

function Landing({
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
    <main>
      <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-12 pt-10 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:pt-16">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-spark/15 px-3 py-1 text-xs font-semibold text-[#8a5a00]">
            For freelancers & small teams · English, Hindi, Hinglish
          </p>
          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl">
            Turn a vague client message into an <span className="relative whitespace-nowrap text-indigo">honest brief<svg className="absolute -bottom-2 left-0 w-full" height="10" viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden><path d="M2 7 Q 100 0 198 6" stroke="var(--spark)" strokeWidth="4" fill="none" strokeLinecap="round" /></svg></span>.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/75">
            Paste the request. BriefReady shows what the client <b>actually said</b>, what is <b>vague</b>, and what was <b>never decided</b>, then writes the questions to send back.
            It never fills gaps with guesses.
          </p>

          <div className="mt-7 rounded-2xl border border-line bg-white p-4 shadow-[0_18px_50px_-30px_rgba(43,47,143,.45)]">
            <label htmlFor="req" className="mb-2 block text-sm font-semibold text-ink">
              Client request
            </label>
            <textarea
              id="req"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") onRun(input, null);
              }}
              rows={5}
              maxLength={MAX_INPUT}
              placeholder="Paste the WhatsApp message or email here… e.g. “Build a modern website quickly for my coaching centre”"
              className="w-full resize-y rounded-xl border border-line bg-paper px-3.5 py-3 text-[15px] leading-relaxed text-ink outline-none placeholder:text-muted/70 focus:border-indigo focus:ring-2 focus:ring-indigo/20"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="text-xs text-muted" htmlFor="ptype">
                Project type
              </label>
              <select
                id="ptype"
                value={ptype}
                onChange={(e) => setPtype(e.target.value as ProjectType | "auto")}
                className="rounded-lg border border-line bg-paper px-2 py-1.5 text-sm text-ink"
              >
                <option value="auto">Detect automatically</option>
                <option value="website">Website</option>
                <option value="app">App</option>
                <option value="design">Design</option>
                <option value="video">Video</option>
                <option value="general">Other</option>
              </select>
              <span className="text-xs text-muted">{input.length}/{MAX_INPUT}</span>
              {canResume && (
                <button className="text-xs font-semibold text-indigo underline" onClick={onResume}>
                  Resume last review
                </button>
              )}
              <button className="btn-primary ml-auto !px-5 !py-2.5 !text-[15px]" disabled={!input.trim()} onClick={() => onRun(input, null)}>
                Review request →
              </button>
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold text-ink">No message handy? Try one in one click:</p>
            <div className="flex flex-wrap gap-2">
              {SAMPLES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => onRun(s.request, s.id)}
                  className="group flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-left transition hover:-translate-y-0.5 hover:border-indigo/40 hover:shadow-md"
                >
                  <span className="text-xl" aria-hidden>{s.emoji}</span>
                  <span>
                    <span className="block text-sm font-semibold text-ink">{s.title}</span>
                    <span className="block text-[11px] text-muted">{s.lang}</span>
                  </span>
                  <span className="ml-1 text-indigo opacity-0 transition group-hover:opacity-100">→</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <DemoCard />
      </section>

      <section id="how" className="border-y border-line bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <h2 className="font-display text-3xl font-bold text-ink">Three ideas that keep the brief honest</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              ["🔒", "Quote-Lock", "Every Confirmed or Unclear point must point to words our code finds in the message (exact or near-exact). If an AI suggestion's quote is not there, it is rejected and never reaches the brief."],
              ["🎯", "Desi Vague-Radar", "Catches words that sound clear but settle nothing: “modern”, “ASAP”, “user-friendly”, and also “jaldi”, “sasta”, “Zomato jaisa”, “budget ke around”."],
              ["🔁", "Reply Loop + Scope Guard", "Paste the client's answer. Answered items become Confirmed with the new quote; anything extra is flagged as New scope with a polite reply about time and cost."],
            ].map(([i, t, d]) => (
              <div key={t} className="rounded-2xl border border-line bg-paper p-5">
                <div className="text-2xl" aria-hidden>{i}</div>
                <h3 className="mt-2 font-display text-xl font-bold text-ink">{t}</h3>
                <p className="mt-2 text-sm leading-6 text-ink/75">{d}</p>
              </div>
            ))}
          </div>
          <ol className="mt-10 grid gap-4 text-sm text-ink/80 md:grid-cols-5">
            {["Paste one request", "Instant rule-engine scan", "AI suggestions checked by Quote-Lock", "Edit labels, brief and questions", "Copy to WhatsApp or email"].map((s, k) => (
              <li key={s} className="flex items-start gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo text-xs font-bold text-white">{k + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="api" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 md:grid-cols-[1fr_1.2fr] md:items-center">
          <div>
            <h2 className="font-display text-3xl font-bold text-ink">For developers</h2>
            <p className="mt-3 text-ink/75">
              The same review is available as a JSON API, so freelance platforms or AI assistants can check a brief before a job starts.
            </p>
          </div>
          <pre className="overflow-x-auto rounded-2xl bg-ink p-5 text-[13px] leading-6 text-[#e7e8f5]">
{`curl -X POST https://<server-deploy>/api/review \\
  -H "content-type: application/json" \\
  -d '{"request":"Need a modern website ASAP, budget 20k",
       "reply":"Launch on 20 Dec. Add a blog too."}'`}
          </pre>
        </div>
      </section>
    </main>
  );
}

function DemoCard() {
  return (
    <div className="relative hidden lg:block" aria-hidden>
      <div className="absolute -right-4 -top-4 h-40 w-40 rounded-full bg-spark/25 blur-3xl" />
      <div className="absolute -bottom-6 left-10 h-40 w-40 rounded-full bg-indigo/20 blur-3xl" />
      <div className="relative rotate-[1.2deg] rounded-2xl border border-line bg-white p-5 shadow-[0_30px_70px_-35px_rgba(23,25,43,.5)]">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">WhatsApp message</div>
        <p className="mt-2 text-[15px] leading-8 text-ink">
          Hi bhai, meri <span className="rounded bg-ok-bg underline decoration-ok decoration-2 underline-offset-4">bakery ke liye ek … website</span> banani hai{" "}
          <span className="rounded bg-warn-bg underline decoration-warn decoration-2 underline-offset-4">jaldi</span>.{" "}
          <span className="rounded bg-warn-bg underline decoration-warn decoration-2 underline-offset-4">Online order</span> bhi lena hai aur{" "}
          <span className="rounded bg-ok-bg underline decoration-ok decoration-2 underline-offset-4">menu</span> dikhana hai.
        </p>
        <div className="mt-4 space-y-2">
          <Row s="confirmed" t="Menu section" q="menu dikhana hai" />
          <Row s="unclear" t={'Deadline: "jaldi"'} q="gives no date" />
          <Row s="missing" t="Pages, content, hosting" q="never mentioned" />
        </div>
        <div className="mt-4 rounded-xl bg-paper p-3 text-sm text-ink">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Question 1 · copy-ready</div>
          Online order me customer website pe hi payment karega, ya order WhatsApp pe aayega?
        </div>
      </div>
      <div className="absolute -bottom-5 -left-6 -rotate-3 rounded-xl border border-line bg-white px-4 py-2 shadow-lg">
        <span className="font-display text-2xl font-bold text-miss">11</span>
        <span className="text-muted"> → </span>
        <span className="font-display text-2xl font-bold text-ok">44</span>
        <span className="ml-2 text-xs text-muted">readiness after reply</span>
      </div>
    </div>
  );
}

function Row({ s, t, q }: { s: Status; t: string; q: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <StatusChip status={s} small />
      <span className="font-semibold text-ink">{t}</span>
      <span className="truncate text-muted">· {q}</span>
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line bg-white print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-muted sm:px-6">
        <span>
          <b className="text-ink">BriefReady</b> by Team Neural Sparks · A draft for you to check, not a contract. Requests stay in your browser; only the AI check sends the
          text (phone numbers and emails masked).
        </span>
        <span>Built with Next.js · AI: Gemini (optional) · AI coding assistance disclosed in README</span>
      </div>
    </footer>
  );
}
