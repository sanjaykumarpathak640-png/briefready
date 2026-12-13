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

export function MarkedMessage({ dark = false }: { dark?: boolean }) {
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
      <figcaption className={`mk mk-late mt-4 -rotate-1 font-hand text-[1.35rem] leading-snug ${dark ? "text-[#ffb4ab]" : "text-[var(--pen-red)]"}`} style={{ ["--d" as string]: "3.6s" }}>
        Pages? Photos kaun dega? Hosting? Kuch nahi bataya.
      </figcaption>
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
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${i === k ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-ink/15 hover:ring-ink/40"}`}
          >
            {l.key}
          </button>
        ))}
      </div>
      <p className="mt-6 max-w-2xl text-[1.6rem] leading-[1.9] text-ink sm:text-[1.9rem]" lang={i === 2 ? "hi" : "en"}>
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
    <div className="home aurora min-h-screen text-ink">
      <div className="sticky top-0 z-30 border-b border-transparent bg-[var(--sky)]/70 backdrop-blur-md">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2" aria-label="BriefReady home">
          <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
            <defs><linearGradient id="lg-home" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3b40d6" /><stop offset="1" stopColor="#6d4ae0" /></linearGradient></defs>
            <rect x="3" y="3" width="26" height="26" rx="7" fill="url(#lg-home)" />
            <path d="M10 11h12M10 16h8M10 21h5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="23" cy="21" r="3.2" fill="var(--spark)" />
          </svg>
          <span className="font-display text-[1.35rem] font-bold tracking-tight">BriefReady</span>
        </Link>
        <nav className="flex items-center gap-6 text-[15px]">
          <a href="#how" className="hidden text-ink/75 hover:text-ink sm:inline">How it works</a>
          <a href="#languages" className="hidden text-ink/75 hover:text-ink sm:inline">Languages</a>
          <Link href="/app/" className="btn-primary !px-4 !py-2 !text-[15px]">
            Open BriefReady
          </Link>
        </nav>
      </header>
      </div>

      <main>
      {/* HERO */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 overflow-x-clip px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pt-14">
        <div>
          <h1 className="font-display text-[2.7rem] font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-[4rem]">
            Your client wrote “jaldi”. You need a date.
          </h1>
          <p className="mt-6 max-w-[34ch] text-[1.2rem] leading-relaxed text-ink/80">
            Paste any client message. BriefReady marks what they actually asked for, what is vague and what they never said, then writes the questions to send back.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/app/#sample=bakery" className="btn-primary !px-6 !py-3.5 !text-[1.05rem]">
              Try it on a real-looking message
            </Link>
            <Link href="/app/" className="rounded-full bg-white/70 px-5 py-3.5 text-[1.05rem] font-semibold text-ink ring-1 ring-ink/15 transition hover:bg-white hover:ring-violet/50 active:scale-[.97]">
              Paste my own
            </Link>
          </div>
          <p className="mt-6 text-sm text-ink/75">Free, no sign-up. Works in English, Hinglish and हिंदी.</p>
        </div>

        <div className="relative">
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-64 w-64 rounded-full bg-[#6d4ae0]/25 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -left-6 top-40 h-52 w-52 rounded-full bg-[#ffb020]/25 blur-3xl" />
          <div className="relative ml-auto w-[88%] overflow-hidden rounded-[28px] bg-[#d9dcf0] shadow-[0_40px_80px_-50px_rgba(43,47,143,.9)]">
            <Photo k="freelancer" w={1100} eager className="aspect-[4/3] w-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/40 via-transparent to-[#6d4ae0]/15" />
          </div>
          <ul aria-label="What BriefReady found in this message" className="absolute right-0 top-5 z-10 flex flex-col items-end gap-2 text-[13px] font-semibold sm:right-[-0.75rem]">
            <li className="float-a rounded-full bg-white/95 px-3 py-1.5 text-ok shadow-[0_10px_24px_-12px_rgba(23,25,43,.6)]"><span className="mr-1 inline-grid h-5 w-5 place-items-center rounded-full bg-[#16a35a] text-[11px] text-white" aria-hidden>✓</span>2 confirmed</li>
            <li className="float-b rounded-full bg-white/95 px-3 py-1.5 text-warn shadow-[0_10px_24px_-12px_rgba(23,25,43,.6)]"><span className="mr-1 inline-grid h-5 w-5 place-items-center rounded-full bg-[#ffb020] text-[11px] text-ink" aria-hidden>?</span>4 unclear</li>
            <li className="float-c rounded-full bg-white/95 px-3 py-1.5 text-miss shadow-[0_10px_24px_-12px_rgba(23,25,43,.6)]"><span className="mr-1 inline-grid h-5 w-5 place-items-center rounded-full bg-[#ef5a4c] text-[11px] text-white" aria-hidden>!</span>4 missing</li>
          </ul>
          <div className="relative -mt-24 mr-[10%] sm:-mt-32">
            <MarkedMessage />
          </div>
        </div>
      </section>

      {/* PROOF STRIP */}
      <section aria-label="Test results" className="mx-auto -mt-6 max-w-6xl px-5 pb-16 sm:px-8">
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["0", "invented facts in 26 test messages", "#16a35a", "#e8f7ef"],
            ["147/147", "quotes found word for word", "#3b40d6", "#ecebff"],
            ["3", "languages: English, Hinglish, हिंदी", "#c27800", "#fff4dc"],
            ["80", "automated tests before every update", "#6d4ae0", "#f0ebff"],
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
              <li key={t}>
                <div className="overflow-hidden rounded-2xl">
                  <Photo k={k} w={700} className="aspect-[4/3] w-full opacity-90" />
                </div>
                <p className="mt-5 font-display text-[1.15rem] font-bold">
                  <span className="mr-2 text-[var(--mango)]">{n + 1}.</span>
                  {t}
                </p>
                <p className="mt-2 max-w-[38ch] text-white/75">{d}</p>
              </li>
            ))}
          </ol>
          <p className="mt-14 max-w-[60ch] text-white/80">
            It is not just you. In PMI&apos;s study of 2,000+ practitioners, nearly half of unsuccessful projects missed their goals mainly because of inaccurate requirements.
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
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE}/screens/review.webp`} width={1600} height={937} alt="The BriefReady review screen showing a highlighted client message and labelled items" loading="lazy" decoding="async" className="h-auto w-full rounded-2xl ring-1 ring-ink/10 shadow-[0_30px_70px_-40px_rgba(43,47,143,.7)]" />
            <figcaption className="mt-3 text-sm text-ink/75">The actual review screen, not a mock-up.</figcaption>
          </figure>
        </div>
      </section>

      {/* THE PROMISE */}
      <section className="border-y border-ink/10 bg-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h2 className="font-display text-[2.2rem] font-bold leading-tight tracking-[-0.02em] sm:text-[2.8rem]">No quote, no claim.</h2>
            <p className="mt-5 max-w-[48ch] text-[1.1rem] leading-relaxed text-ink/80">
              Every point BriefReady confirms comes with the client&apos;s own words, and our code checks those words are really in the message. If the client never wrote “5 pages”, the brief never says it. That field stays <b>To be confirmed</b> until they answer.
            </p>
          </div>
          <dl className="grid content-start gap-7 sm:grid-cols-2">
            {[
              ["Quote-Lock", "Checks every quote against the message. Words that are not there are rejected, even if you type them yourself.", "🔒", "#ecebff"],
              ["Desi Vague-Radar", "Knows “jaldi”, “sasta”, “PW jaisa” and “लगभग 20 हज़ार” are not answers.", "📡", "#fff4dc"],
              ["Scope Guard", "“Aur ek blog bhi daal dena” is flagged as new work, with a polite reply about time and cost.", "🛡️", "#f0ebff"],
              ["Checked, not claimed", "0 invented facts across 26 test messages. 80 automated tests run before every update.", "✅", "#e8f7ef"],
            ].map(([t, d, ic, bg]) => (
              <div key={t}>
                <span aria-hidden className="mb-3 grid h-11 w-11 place-items-center rounded-2xl text-[1.3rem]" style={{ background: bg }}>{ic}</span>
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
        <div className="mt-10">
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
              <figure key={t}>
                <div className="overflow-hidden rounded-2xl">
                  <Photo k={k} w={n === 0 ? 900 : 600} className={`w-full ${n === 0 ? "aspect-[4/3]" : "aspect-[3/4] md:aspect-[4/5]"}`} />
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

      <footer className="mx-auto max-w-6xl px-5 py-10 text-sm text-ink/75 sm:px-8">
        <p>
          <b className="text-ink">BriefReady</b> by Team Neural Sparks. A draft for you to check, not a contract. Messages stay in your browser.{" "}
          <a className="underline hover:text-ink" href="https://github.com/sanjaykumarpathak640-png/briefready">Source code</a>
        </p>
        <p className="mt-2">
          Photos from Unsplash by {Array.from(new Set(Object.values(PHOTO).map((p) => p.by))).join(", ")}. Statistic: PMI, Pulse of the Profession: Requirements Management (2014).
        </p>
      </footer>
    </div>
  );
}
