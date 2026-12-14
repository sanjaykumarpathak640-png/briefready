"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** Free photos from Unsplash (Unsplash License), credited in the footer. */
const PHOTO = {
  freelancer: { id: "1654262609484-76d1a8f3b016", by: "Kelum Chathuranga", alt: "A freelancer working on a laptop at a table" },
  thinking: { id: "1577297627665-432deebed1a5", by: "Dollar Gill", alt: "A young man thinking, laptop on his lap" },
  phone: { id: "1615840287214-7ff58936c4cf", by: "Michal Biernat", alt: "Hands holding a phone above a laptop keyboard" },
  sweets: { id: "1758910536889-43ce7b3199fd", by: "Sadia Alam", alt: "Colourful Indian sweets in a shop display" },
  bakery: { id: "1504128668912-f893e6606db6", by: "Anh Tran", alt: "A baker behind the glass front of a bakery" },
  owner: { id: "1753351052363-53ce102830eb", by: "Vitaly Gariev", alt: "A smiling small cafe owner standing in her shop" },
  students: { id: "1758270705290-62b6294dd044", by: "Vitaly Gariev", alt: "A group of students gathered around a laptop" },
} as const;
type PhotoKey = keyof typeof PHOTO;

function Photo({ k, w, className = "", eager = false }: { k: PhotoKey; w: number; className?: string; eager?: boolean }) {
  const p = PHOTO[k];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://images.unsplash.com/photo-${p.id}?w=${w}&q=75&auto=format&fit=crop`}
      alt={p.alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
      className={`object-cover ${className}`}
    />
  );
}

/* ---------- the marked-up message (the one memorable thing) ---------- */

function Mark({ children, note, tone, step, shape = "line", below = false }: { children: ReactNode; note: string; tone: "amber" | "green"; step: number; shape?: "line" | "ring"; below?: boolean }) {
  const color = tone === "amber" ? "var(--pen-amber)" : "var(--pen-green)";
  return (
    <span className="mk relative inline-block whitespace-nowrap leading-none" style={{ ["--d" as string]: `${0.6 + step * 0.55}s` }}>
      {children}
      <svg aria-hidden className="mk-stroke pointer-events-none absolute left-[-6%] w-[112%] overflow-visible" style={{ top: shape === "ring" ? "-30%" : "100%", height: shape === "ring" ? "160%" : "12px" }} viewBox="0 0 100 20" preserveAspectRatio="none">
        {shape === "ring" ? (
          <path d="M8 10 C 8 1, 92 0, 94 9 C 96 19, 10 20, 5 12 C 3 8, 12 3, 22 3" fill="none" stroke={color} strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
        ) : (
          <path d="M2 8 C 25 3, 55 13, 98 6" fill="none" stroke={color} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
        )}
      </svg>
      <span aria-hidden className={`mk-note absolute left-1/2 -translate-x-1/2 -rotate-3 whitespace-nowrap font-hand text-[0.74em] leading-none ${below ? "top-[1.8em]" : "top-[-1.25em]"}`} style={{ color }}>
        {note}
      </span>
      <span className="sr-only"> ({note})</span>
    </span>
  );
}

export function MarkedMessage({ dark = false, caption = true }: { dark?: boolean; caption?: boolean }) {
  return (
    <figure className="relative">
      <div className="chat relative max-w-[31rem] rounded-[22px] rounded-bl-[6px] bg-white px-6 pb-4 pt-8 text-[1.18rem] leading-[3.1] text-ink shadow-[0_24px_60px_-28px_rgba(20,22,58,.55)] sm:text-[1.3rem]">
        <p>
          Hi bhai, meri bakery ke liye ek <Mark note="kaisa modern?" tone="amber" step={0} shape="ring">modern</Mark> website banani hai{" "}
          <Mark note="kab tak? date?" tone="amber" step={1}>jaldi</Mark>. <Mark note="payment kahan?" tone="amber" step={2} below>Online order</Mark> bhi lena hai aur{" "}
          <Mark note="pakka ✓" tone="green" step={3} below>menu</Mark> dikhana hai. Budget <Mark note="fixed hai?" tone="amber" step={4} below>15k ke around</Mark> hai.
        </p>
        <span className="mt-1 block text-right text-xs text-[#667085]">10:42 pm ✓✓</span>
      </div>
      {caption && <figcaption className={`mk mk-late mt-4 -rotate-1 font-hand text-[1.35rem] leading-snug ${dark ? "text-[#ffb4ab]" : "text-[var(--pen-red)]"}`} style={{ ["--d" as string]: "3.6s" }}>
        Pages? Photos kaun dega? Hosting? Kuch nahi bataya.
      </figcaption>}
    </figure>
  );
}

/* ---------- language switcher ---------- */

const LANGS = [
  {
    key: "Hinglish",
    text: [["Bhai ek ", ""], ["sasta", "w"], [" aur ", ""], ["modern", "w"], [" app chahiye, ", ""], ["Zomato jaisa", "w"], [", ", ""], ["jaldi", "w"], [". Login ", ""], ["pakka", "ok"], [" chahiye.", ""]],
    font: "",
  },
  {
    key: "English",
    text: [["We need a ", ""], ["cheap", "w"], [", ", ""], ["user-friendly", "w"], [" app ", ""], ["like Zomato", "w"], [", ", ""], ["ASAP", "w"], [". It must have ", ""], ["login", "ok"], [".", ""]],
    font: "",
  },
  {
    key: "हिंदी",
    text: [["हमें एक ", ""], ["सस्ता", "w"], [" और ", ""], ["सुंदर", "w"], [" ऐप चाहिए, ", ""], ["ज़ोमैटो जैसा", "w"], [", ", ""], ["जल्दी", "w"], ["। ", ""], ["लॉगिन", "ok"], [" ज़रूर चाहिए।", ""]],
    font: "",
  },
] as const;

function Languages() {
  const [i, setI] = useState(0);
  const L = LANGS[i];
  return (
    <div>
      <div role="tablist" aria-label="Language" className="flex gap-2">
        {LANGS.map((l, k) => (
          <button
            key={l.key}
            role="tab"
            aria-selected={i === k}
            onClick={() => setI(k)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition active:scale-[.97] ${i === k ? "bg-[image:var(--grad-brand)] text-white shadow-[0_8px_20px_-10px_rgba(59,64,214,.9)]" : "bg-[var(--sky)] text-ink ring-1 ring-ink/10 hover:ring-violet/40"}`}
          >
            {l.key}
          </button>
        ))}
      </div>
      <p key={i} className="panel-in chat-wall mt-6 max-w-3xl rounded-[22px] rounded-bl-[6px] bg-[#f7f8fc] px-5 py-4 text-[1.5rem] leading-[1.9] text-ink ring-1 ring-ink/5 sm:text-[1.8rem]" lang={i === 2 ? "hi" : "en"}>
        {L.text.map(([t, kind], k) =>
          kind === "w" ? (
            <mark key={k} className="rounded-[4px] bg-[var(--hl)] px-1 text-ink">{t}</mark>
          ) : kind === "ok" ? (
            <mark key={k} className="rounded-[4px] bg-[#c9f0dc] px-1 text-ink">{t}</mark>
          ) : (
            <span key={k}>{t}</span>
          ),
        )}
      </p>
      <p className="mt-4 text-[15px] text-ink/70">
        <mark className="rounded-[4px] bg-[var(--hl)] px-1 text-ink">Yellow</mark> = vague, BriefReady asks about it.{" "}
        <mark className="rounded-[4px] bg-[#c9f0dc] px-1 text-ink">Green</mark> = clearly asked for, goes into the brief.
      </p>
    </div>
  );
}

/* ---------- page ---------- */

export default function Home() {
  return (
    <div className="home aurora min-h-screen overflow-x-clip text-ink">
      <div className="sticky top-0 z-30 border-b border-white/10 bg-[#0f1124]/75 text-white backdrop-blur-md">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
        <Link href="/" className="flex items-center gap-2" aria-label="BriefReady home">
          <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
            <defs><linearGradient id="lg-home" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5b60ff" /><stop offset="1" stopColor="#8a6bff" /></linearGradient></defs>
            <rect x="3" y="3" width="26" height="26" rx="7" fill="url(#lg-home)" />
            <path d="M10 11h12M10 16h8M10 21h5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="23" cy="21" r="3.2" fill="var(--mango)" />
          </svg>
          <span className="font-display text-[1.35rem] font-bold tracking-tight">BriefReady</span>
        </Link>
        <nav className="flex items-center gap-6 text-[15px]">
          <a href="#how" className="hidden text-white/75 transition hover:text-white sm:inline">How it works</a>
          <a href="#languages" className="hidden text-white/75 transition hover:text-white sm:inline">Languages</a>
          <Link href="/app/" className="rounded-full bg-white px-4 py-2 font-semibold text-ink transition hover:bg-[var(--mango)] active:scale-[.97]">
            Open BriefReady
          </Link>
        </nav>
      </header>
      </div>

      <main>
      {/* HERO */}
      <section className="hero-dark relative -mt-[66px] overflow-hidden pt-[66px] text-white">
        <div aria-hidden className="hero-grid pointer-events-none absolute inset-0" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-14 pt-10 sm:px-8 lg:grid-cols-[1.02fr_1fr] lg:pb-16 lg:pt-14">
          <div className="hero-copy">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[13.5px] text-white/85 backdrop-blur">
              <span className="relative flex h-2 w-2" aria-hidden><span className="absolute inset-0 animate-ping rounded-full bg-[#3ddc84] opacity-70 motion-reduce:hidden" /><span className="relative h-2 w-2 rounded-full bg-[#3ddc84]" /></span>
              For freelancers who get project briefs on WhatsApp
            </p>
            <h1 className="mt-6 font-display text-[2.9rem] font-extrabold leading-[0.98] tracking-[-0.035em] sm:text-[4.2rem] lg:text-[4.6rem]">
              Your client wrote <span className="hl-swipe relative whitespace-nowrap px-[0.06em] text-ink">“jaldi”</span>. You need a date.
            </h1>
            <p className="mt-7 max-w-[36ch] text-[1.2rem] leading-relaxed text-white/75">
              Paste any client message. BriefReady marks what they actually asked for, what is vague and what they never said, then writes the questions to send back.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/app/#sample=bakery" className="group inline-flex items-center gap-2 rounded-full bg-[var(--mango)] px-6 py-3.5 text-[1.05rem] font-semibold text-ink shadow-[0_16px_40px_-14px_rgba(255,176,32,.85)] transition hover:-translate-y-0.5 hover:bg-[#ffc24d] active:scale-[.97]">
                Try it on a real-looking message
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden className="transition-transform group-hover:translate-x-1"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </Link>
              <Link href="/app/" className="rounded-full bg-white/10 px-5 py-3.5 text-[1.05rem] font-semibold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20 hover:ring-white/60 active:scale-[.97]">
                Paste my own
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[14.5px] text-white/75">
              <li className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-[#3ddc84]/20 text-[11px] text-[#3ddc84]" aria-hidden>✓</span>Free, no sign-up</li>
              <li className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-[var(--mango)]/20 text-[11px] text-[var(--mango)]" aria-hidden>अ</span>English, Hinglish, हिंदी</li>
              <li className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-[#a993ff]/20 text-[11px] text-[#c6b8ff]" aria-hidden>🔒</span>Every claim has a quote</li>
            </ul>
          </div>

          {/* the transformation: message in, review out */}
          <div className="relative mx-auto w-full max-w-[34rem] lg:max-w-none">
            <div className="relative ml-auto w-[78%] rotate-[3deg] overflow-hidden rounded-[26px] bg-[#2a2d52] ring-1 ring-white/10 shadow-[0_40px_80px_-40px_rgba(0,0,0,.8)]">
              <Photo k="freelancer" w={900} eager className="aspect-[4/3.2] w-full opacity-80" />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#0f1124]/85 via-[#0f1124]/20 to-[#6d4ae0]/20" />
            </div>
            <div className="relative -mt-[38%] mr-[12%]">
              <MarkedMessage dark caption={false} />
            </div>
            <div className="result-in relative z-10 -mt-14 ml-auto w-[86%] max-w-[23rem] rounded-[22px] border border-white/15 bg-[#161937]/85 p-4 shadow-[0_30px_70px_-30px_rgba(0,0,0,.9)] backdrop-blur-xl sm:-mt-16">
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 shrink-0" role="img" aria-label="Brief readiness 11 out of 100">
                  <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-90" aria-hidden>
                    <circle cx="24" cy="24" r="20" stroke="rgba(255,255,255,.15)" strokeWidth="5" fill="none" />
                    <circle className="ring-fill" cx="24" cy="24" r="20" stroke="#ff7a6e" strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray="125.7" strokeDashoffset="111.9" />
                  </svg>
                  <span className="absolute inset-0 grid place-items-center font-display text-[15px] font-bold">11</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[15px] font-bold leading-tight">BriefReady review</p>
                  <div className="mt-1.5 flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
                    <span className="w-[20%] rounded-l-full bg-[#3ddc84]" /><span className="w-[40%] bg-[var(--mango)]" /><span className="w-[40%] rounded-r-full bg-[#ff7a6e]" />
                  </div>
                  <p className="mt-1 text-[12px] text-white/70">2 confirmed, 4 unclear, 4 missing</p>
                </div>
              </div>
              <ul className="mt-3.5 space-y-1.5 text-[13.5px]">
                <li className="flex items-center gap-2 rounded-xl bg-white/[.06] px-3 py-2"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#16a35a] text-[11px] font-bold" aria-hidden>✓</span><span className="truncate">Menu section <span className="text-white/60">“menu dikhana hai”</span></span></li>
                <li className="flex items-center gap-2 rounded-xl bg-white/[.06] px-3 py-2"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--mango)] text-[11px] font-bold text-ink" aria-hidden>?</span><span className="truncate">Deadline “jaldi” <span className="text-white/60">ask: kab tak chahiye?</span></span></li>
                <li className="flex items-center gap-2 rounded-xl bg-white/[.06] px-3 py-2"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#ef5a4c] text-[11px] font-bold" aria-hidden>!</span><span className="truncate">Pages / screens <span className="text-white/60">never mentioned</span></span></li>
              </ul>
              <p className="mt-3 flex items-center justify-between rounded-xl bg-[#0b6b5f] px-3 py-2 text-[13px] font-semibold">
                <span>7 questions ready to send</span><span aria-hidden>✓✓</span>
              </p>
            </div>
          </div>
        </div>

        {/* vague words the tool catches */}
        <div className="relative border-t border-white/10 bg-white/[.03] py-4" aria-label="Vague words BriefReady asks about">
          <div className="marquee flex w-max gap-3">
            {[0, 1].map((dup) => (
              <ul key={dup} aria-hidden={dup === 1} className="flex gap-3">
                {[
                  ["jaldi", "kab tak?"],
                  ["sasta", "kitna budget?"],
                  ["modern", "kaisa dikhe?"],
                  ["PW jaisa", "kaunse features?"],
                  ["लगभग 20 हज़ार", "fixed hai?"],
                  ["ASAP", "which date?"],
                  ["user-friendly", "for whom?"],
                  ["Amazon jaisa", "exactly kya?"],
                  ["सुंदर", "कैसा?"],
                  ["budget ke around", "upper limit?"],
                ].map(([w, q]) => (
                  <li key={w} className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[.05] py-1.5 pl-1.5 pr-4 text-[14px]">
                    <span className="rounded-full bg-[var(--mango)] px-2.5 py-0.5 font-semibold text-ink">“{w}”</span>
                    <span className="font-hand text-[1.05rem] text-white/85">{q}</span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </section>

      {/* PROOF STRIP */}
      <section aria-label="Test results" className="mx-auto max-w-6xl px-5 pb-16 pt-14 sm:px-8">
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["0", "invented facts in 26 test messages", "#16a35a", "#e8f7ef"],
            ["147/147", "quotes found word for word", "#3b40d6", "#ecebff"],
            ["3", "languages: English, Hinglish, हिंदी", "#c27800", "#fff4dc"],
            ["83", "automated tests before every update", "#6d4ae0", "#f0ebff"],
          ].map(([n, l, c, bg]) => (
            <div key={l} className="lift rounded-2xl border border-ink/5 px-5 py-4" style={{ background: bg }}>
              <dt className="sr-only">{l}</dt>
              <dd className="font-display text-[1.9rem] font-extrabold leading-none tracking-tight" style={{ color: c }}>{n}</dd>
              <dd className="mt-1.5 text-[14px] leading-5 text-ink/80">{l}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* WHAT USUALLY HAPPENS (a sequence) */}
      <section className="band text-white">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <h2 className="max-w-[22ch] font-display text-[2.2rem] font-bold leading-tight tracking-[-0.02em] sm:text-[2.8rem]">What usually happens after a message like that</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {(
              [
                ["phone", "The message arrives", "Late at night, on WhatsApp, half in Hinglish. It sounds clear enough to start."],
                ["thinking", "You fill the gaps yourself", "Five pages? Razorpay? Two weeks? Every guess feels reasonable at the time."],
                ["bakery", "The client sees it", "“Yeh nahi chahiye tha.” Rework, unpaid extras and an awkward talk about money."],
              ] as [PhotoKey, string, string][]
            ).map(([k, t, d], n) => (
              <li key={t} className="group">
                <div className="relative overflow-hidden rounded-2xl bg-[#2a2d52] ring-1 ring-white/10">
                  <Photo k={k} w={700} className="aspect-[4/3] w-full opacity-90 transition-transform duration-500 group-hover:scale-[1.04]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0f1124]/70 via-transparent to-transparent" />
                  <span className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-full font-display text-[1.1rem] font-extrabold text-ink shadow-lg" style={{ background: ["#ffb020", "#ff9a5c", "#ff7a6e"][n] }}>{n + 1}</span>
                </div>
                <p className="mt-5 font-display text-[1.2rem] font-bold">{t}</p>
                <p className="mt-2 max-w-[38ch] text-white/75">{d}</p>
              </li>
            ))}
          </ol>
          <p className="mt-14 max-w-[62ch] rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-white/85">
            <span className="mr-2 font-display font-bold text-[var(--mango)]">It is not just you.</span>In PMI&apos;s study of 2,000+ practitioners, nearly half of unsuccessful projects missed their goals mainly because of inaccurate requirements.
          </p>
        </div>
      </section>

      {/* HOW IT WORKS (a sequence) */}
      <section id="how" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <h2 className="max-w-[20ch] font-display text-[2.2rem] font-bold leading-tight tracking-[-0.02em] sm:text-[2.8rem]">BriefReady reads it before you start</h2>
        <div className="mt-12 grid items-start gap-12 lg:grid-cols-[0.9fr_1.4fr]">
          <ol className="space-y-9">
            {[
              ["Paste the message", "From WhatsApp, email or a call note. Nothing to set up."],
              ["See it marked up", "Green: the client said it, with their exact words. Yellow: vague. Red: never mentioned."],
              ["Send the questions", "A short, polite list in English or Hinglish, ready for WhatsApp."],
              ["Paste their reply", "Answers fill the brief. Anything new they ask for is held back as extra work until you accept it."],
            ].map(([t, d], n) => (
              <li key={t} className="flex gap-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl font-display text-[1.2rem] font-extrabold text-white shadow-[0_10px_20px_-12px_rgba(23,25,43,.7)]" style={{ background: ["#3b40d6", "#16a35a", "#0b6b5f", "#6d4ae0"][n] }}>{n + 1}</span>
                <div>
                  <p className="font-display text-[1.2rem] font-bold">{t}</p>
                  <p className="mt-1 max-w-[42ch] text-ink/75">{d}</p>
                </div>
              </li>
            ))}
          </ol>
          <figure className="relative">
            <div aria-hidden className="pointer-events-none absolute -inset-6 -z-0 rounded-[36px] bg-gradient-to-br from-[#6d4ae0]/20 via-[#3b40d6]/10 to-[#ffb020]/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-2xl bg-white shadow-[0_40px_80px_-40px_rgba(43,47,143,.75)] ring-1 ring-ink/10">
              <div className="flex items-center gap-3 border-b border-ink/10 bg-[#f4f5fb] px-4 py-2.5" aria-hidden>
                <span className="flex gap-1.5"><i className="h-3 w-3 rounded-full bg-[#ff5f57]" /><i className="h-3 w-3 rounded-full bg-[#febc2e]" /><i className="h-3 w-3 rounded-full bg-[#28c840]" /></span>
                <span className="mx-auto w-full max-w-sm truncate rounded-full bg-white px-3 py-1 text-center text-[12px] text-ink/60 ring-1 ring-ink/10">🔒 briefready / app</span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${BASE}/screens/review.webp`} width={1600} height={937} alt="The BriefReady review screen showing a highlighted client message and labelled items" loading="lazy" decoding="async" className="block h-auto w-full" />
            </div>
            <figcaption className="relative mt-4 text-sm text-ink/75">The actual review screen, not a mock-up.</figcaption>
          </figure>
        </div>
      </section>

      {/* THE PROMISE */}
      <section className="border-y border-ink/10 bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <h2 className="font-display text-[2.2rem] font-bold leading-tight tracking-[-0.02em] sm:text-[2.8rem]">No quote, no claim.</h2>
            <p className="mt-5 max-w-[48ch] text-[1.1rem] leading-relaxed text-ink/80">
              Every point BriefReady confirms comes with the client&apos;s own words, and our code checks those words are really in the message. If the client never wrote “5 pages”, the brief never says it. That field stays <b>To be confirmed</b> until they answer.
            </p>
          </div>
          <dl className="grid content-start gap-4 sm:grid-cols-2">
            {[
              ["Quote-Lock", "Checks every quote against the message. Words that are not there are rejected, even if you type them yourself.", "🔒", "#ecebff"],
              ["Desi Vague-Radar", "Knows “jaldi”, “sasta”, “PW jaisa” and “लगभग 20 हज़ार” are not answers.", "📡", "#fff4dc"],
              ["Scope Guard", "“Aur ek blog bhi daal dena” is flagged as new work, with a polite reply about time and cost.", "🛡️", "#f0ebff"],
              ["Checked, not claimed", "0 invented facts across 26 test messages. 83 automated tests run before every update.", "✅", "#e8f7ef"],
            ].map(([t, d, ic, bg]) => (
              <div key={t} className="lift rounded-2xl border border-ink/10 bg-white p-5" style={{ backgroundImage: `linear-gradient(160deg, ${bg}, #fff 70%)` }}>
                <span aria-hidden className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-white text-[1.3rem] shadow-sm">{ic}</span>
                <dt className="font-display text-[1.1rem] font-bold">{t}</dt>
                <dd className="mt-1.5 text-ink/75">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* LANGUAGES */}
      <section id="languages" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <h2 className="max-w-[24ch] font-display text-[2.2rem] font-bold leading-tight tracking-[-0.02em] sm:text-[2.8rem]">Clients don&apos;t write in one language. Neither does BriefReady.</h2>
        <div className="relative mt-10 overflow-hidden rounded-[28px] border border-ink/10 bg-white p-6 shadow-[0_30px_60px_-44px_rgba(23,25,43,.7)] sm:p-9">
          <div aria-hidden className="status-stripe absolute inset-x-0 top-0" />
          <Languages />
        </div>
      </section>

      {/* WHO IT'S FOR */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
          <h2 className="font-display text-[2.2rem] font-bold leading-tight tracking-[-0.02em] sm:text-[2.8rem]">Made for the people in these chats</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-[1.3fr_1fr_1fr]">
            {(
              [
                ["freelancer", "Freelancers", "Web, design and video work from local shops and online clients."],
                ["students", "Student and club teams", "Fest sites, club pages and NGO projects, where nobody wrote a brief."],
                ["owner", "Small business clients", "A clear list of what they still need to decide, in their own language."],
              ] as [PhotoKey, string, string][]
            ).map(([k, t, d], n) => (
              <figure key={t} className="group">
                <div className="relative overflow-hidden rounded-2xl bg-[#d9dcf0]">
                  <Photo k={k} w={n === 0 ? 900 : 600} className={`w-full transition-transform duration-500 group-hover:scale-[1.04] ${n === 0 ? "aspect-[4/3]" : "aspect-[3/4] md:aspect-[4/5]"}`} />
                  <span className="absolute left-3 top-3 rounded-full px-3 py-1 text-[12.5px] font-semibold shadow" style={{ background: ["#e8f7ef", "#fff4dc", "#f0ebff"][n], color: ["#0f6b3a", "#8a5300", "#4b2fb0"][n] }}>{["Most common", "Fests and NGOs", "The other side"][n]}</span>
                </div>
                <figcaption className="mt-4">
                  <span className="font-display text-[1.15rem] font-bold">{t}</span>
                  <p className="mt-1 text-ink/75">{d}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden">
        <Photo k="sweets" w={1600} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#2b2f8f]/90 via-[#3b2696]/85 to-[#17192b]/90" />
        <div className="relative mx-auto max-w-6xl px-5 py-24 text-white sm:px-8">
          <h2 className="max-w-[20ch] font-display text-[2.4rem] font-extrabold leading-tight tracking-[-0.02em] sm:text-[3.2rem]">Next time, reply with questions, not guesses.</h2>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/app/" className="rounded-full bg-[var(--mango)] px-6 py-3.5 text-[1.05rem] font-semibold text-ink shadow-[0_12px_28px_-12px_rgba(255,176,32,.9)] transition hover:-translate-y-0.5 hover:bg-[#ffc24d] active:scale-[.97]">
              Open BriefReady
            </Link>
            {[
              ["bakery", "Bakery website, Hinglish"],
              ["gym", "Gym app, English"],
              ["hindi", "मिठाई की दुकान, हिंदी"],
            ].map(([id, label]) => (
              <Link key={id} href={`/app/#sample=${id}`} className="rounded-full bg-white/10 px-5 py-3.5 font-semibold text-white ring-1 ring-white/30 backdrop-blur transition hover:bg-white/20 hover:ring-white active:scale-[.97]">
                {label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      </main>

      <footer className="bg-[#0f1124] text-white/75">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 text-sm sm:px-8 md:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="flex items-center gap-2 font-display text-[1.2rem] font-bold text-white">
              <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden><rect x="3" y="3" width="26" height="26" rx="7" fill="#5b60ff" /><path d="M10 11h12M10 16h8M10 21h5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /><circle cx="23" cy="21" r="3.2" fill="var(--mango)" /></svg>
              BriefReady
            </p>
            <p className="mt-3 max-w-[46ch] leading-relaxed">By Team Neural Sparks. A draft for you to check, not a contract. Messages stay in your browser.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-6 gap-y-2 md:justify-end">
            <Link href="/app/" className="text-white hover:text-[var(--mango)]">Open BriefReady</Link>
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#languages" className="hover:text-white">Languages</a>
            <a href="https://github.com/sanjaykumarpathak640-png/briefready" className="hover:text-white">Source code</a>
          </nav>
          <p className="border-t border-white/10 pt-6 text-[13px] text-white/70 md:col-span-2">
            Photos from Unsplash by {Array.from(new Set(Object.values(PHOTO).map((p) => p.by))).join(", ")}. Statistic: PMI, Pulse of the Profession: Requirements Management (2014). Fonts: Bricolage Grotesque, Hind, Kalam (SIL OFL).
          </p>
        </div>
      </footer>
    </div>
  );
}
