"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Item, Span, Status } from "@/lib/types";

export const STATUS_META: Record<Status, { label: string; icon: string; chip: string; bar: string; mark: string; text: string }> = {
  confirmed: { label: "Confirmed", icon: "✓", chip: "bg-ok-bg text-ok", bar: "bg-ok", mark: "bg-ok-bg/90 decoration-ok", text: "text-ok" },
  unclear: { label: "Unclear", icon: "?", chip: "bg-warn-bg text-warn", bar: "bg-warn", mark: "bg-warn-bg decoration-warn", text: "text-warn" },
  missing: { label: "Missing", icon: "!", chip: "bg-miss-bg text-miss", bar: "bg-miss", mark: "bg-miss-bg", text: "text-miss" },
  newscope: { label: "New scope", icon: "+", chip: "bg-scope-bg text-scope", bar: "bg-scope", mark: "bg-scope-bg decoration-scope", text: "text-scope" },
};

export function StatusChip({ status, small }: { status: Status; small?: boolean }) {
  const m = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full font-semibold ${m.chip} ${small ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs"}`}>
      <span aria-hidden className="font-bold">{m.icon}</span>
      {m.label}
    </span>
  );
}

function useCountUp(target: number, ms = 800) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    from.current = target;
    if (start === target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => setV(target), 0);
      return () => clearTimeout(t);
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      setV(Math.round(start + (target - start) * e));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

export function ScoreRing({ value, size = 64, from, dark = false }: { value: number; size?: number; from?: number; dark?: boolean }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const color = value >= 75 ? (dark ? "#3ddc84" : "var(--ok)") : value >= 45 ? "var(--mango)" : dark ? "#ff7a6e" : "var(--miss)";
  const shown = useCountUp(value);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Brief readiness ${value} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={dark ? "rgba(255,255,255,.16)" : "var(--line)"} strokeWidth={7} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={7}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(.2,.8,.2,1), stroke 400ms", filter: dark ? `drop-shadow(0 0 6px ${color})` : undefined }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className={`font-display text-lg font-bold tabular-nums ${dark ? "text-white" : "text-ink"}`}>{shown}</span>
        {from !== undefined && from !== value && <span className={`mt-0.5 text-[10px] ${dark ? "text-white/70" : "text-muted"}`}>from {from}</span>}
      </div>
    </div>
  );
}

export function CopyButton({ text, label, className = "", icon = "⧉" }: { text: () => string; label: string; className?: string; icon?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={`btn-secondary ${className}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text());
        } catch {
          const ta = document.createElement("textarea");
          ta.value = text();
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
    >
      <span aria-hidden>{done ? "✓" : icon}</span> {done ? "Copied" : label}
    </button>
  );
}

/** Renders text with coloured marks for each item anchor. */
export function Highlighted({
  text,
  items,
  from,
  hoverId,
  onPick,
}: {
  text: string;
  items: Item[];
  from: "request" | "reply";
  hoverId: string | null;
  onPick: (id: string) => void;
}) {
  const marks = items
    .filter((i) => i.from === from && i.anchor && i.verified !== false && i.status !== "missing")
    .map((i) => ({ id: i.id, status: i.status, a: i.anchor as Span, q: i.span }));
  const hovered = items.find((i) => i.id === hoverId && i.from === from);
  const cuts = new Set<number>([0, text.length]);
  for (const m of marks) {
    cuts.add(m.a.start);
    cuts.add(m.a.end);
  }
  if (hovered?.span) {
    cuts.add(hovered.span.start);
    cuts.add(hovered.span.end);
  }
  const pts = [...cuts].filter((x) => x >= 0 && x <= text.length).sort((a, b) => a - b);
  const rank: Record<Status, number> = { unclear: 3, newscope: 2, confirmed: 1, missing: 0 };
  const nodes: ReactNode[] = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const s = pts[k];
    const e = pts[k + 1];
    if (e <= s) continue;
    const seg = text.slice(s, e);
    const cover = marks.filter((m) => m.a.start <= s && m.a.end >= e).sort((x, y) => rank[y.status] - rank[x.status])[0];
    const inQuote = hovered?.span && hovered.span.start <= s && hovered.span.end >= e;
    if (!cover && !inQuote) {
      nodes.push(<span key={k}>{seg}</span>);
      continue;
    }
    const cls = [
      cover ? `${STATUS_META[cover.status].mark} rounded-[3px] underline decoration-2 underline-offset-4 cursor-pointer` : "",
      inQuote ? "outline outline-2 outline-indigo/60 bg-indigo/10 rounded-[3px]" : "",
    ].join(" ");
    nodes.push(
      <span
        key={k}
        className={cls}
        title={cover ? `${STATUS_META[cover.status].label}: ${items.find((i) => i.id === cover.id)?.label}` : undefined}
        onClick={() => cover && onPick(cover.id)}
      >
        {seg}
      </span>,
    );
  }
  return <p className="whitespace-pre-wrap break-words text-[15px] leading-8 text-ink">{nodes}</p>;
}

export function SourceBadge({ item }: { item: Item }) {
  const map = { rule: "Rule engine", ai: "AI", user: "Edited by you", reply: "Client reply" } as const;
  return <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-medium text-ink/65">{map[item.source]}</span>;
}
