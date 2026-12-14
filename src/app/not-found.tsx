import Link from "next/link";

export default function NotFound() {
  return (
    <main className="hero-dark relative grid min-h-screen place-items-center overflow-hidden px-5 text-white">
      <div aria-hidden className="hero-grid pointer-events-none absolute inset-0" />
      <div className="relative max-w-xl text-center">
        <p className="mx-auto w-fit rounded-full bg-[var(--mango)] px-3 py-1 font-display text-sm font-bold text-ink">404</p>
        <h1 className="mt-5 font-display text-[2.6rem] font-extrabold leading-tight tracking-[-0.03em] sm:text-[3.4rem]">This page is Missing.</h1>
        <p className="mt-4 text-[1.15rem] leading-relaxed text-white/75">
          The link may be old or typed wrong. The tool and the home page are still here.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/app/" className="rounded-full bg-[var(--mango)] px-6 py-3 font-semibold text-ink transition hover:bg-[#ffc24d] active:scale-[.97]">Open BriefReady</Link>
          <Link href="/" className="rounded-full bg-white/10 px-6 py-3 font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/20 active:scale-[.97]">Go to the home page</Link>
        </div>
      </div>
    </main>
  );
}
