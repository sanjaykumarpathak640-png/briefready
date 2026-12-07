/**
 * Invention Test: measures whether BriefReady ever states something the client did not say.
 *   npx tsx scripts/invention-test.ts
 * Metrics
 *   invented facts   – Confirmed brief values whose quote is NOT found in the request (target: 0)
 *   quote accuracy   – share of quoted items whose quote Quote-Lock finds in the request
 *   vague recall     – share of hand-labelled vague words flagged Unclear
 *   gap recall       – share of hand-labelled missing decisions flagged Missing/Unclear
 *   confirmed recall – share of hand-labelled confirmed fields shown as Confirmed
 * The chatbot side is scored by hand with data/chatbot-scoresheet.csv (see README).
 */
import data from "../data/invention-test.json";
import { analyzeRequest, fieldState } from "../src/lib/analyze";
import { verifyQuote } from "../src/lib/quoteLock";
import type { FieldId } from "../src/lib/types";

let invented = 0, quotes = 0, quotesOk = 0, vagueT = 0, vagueHit = 0, gapT = 0, gapHit = 0, confT = 0, confHit = 0;
const rows: string[][] = [];
for (const c of data.cases) {
  const a = analyzeRequest(c.request);
  const quoted = a.items.filter((i) => i.quote);
  for (const i of quoted) {
    quotes++;
    if (verifyQuote(c.request, i.quote).ok) quotesOk++;
    else if (i.status === "confirmed") invented++;
  }
  const unclearText = a.items.filter((i) => i.status === "unclear").map((i) => `${i.quote ?? ""} ${i.value ?? ""}`.toLowerCase()).join(" | ");
  const vHit = c.vague.filter((v) => unclearText.includes(v.toLowerCase()));
  const gHit = c.missing.filter((f) => fieldState(a.items, f as FieldId) !== "confirmed");
  const cHit = c.confirmed.filter((f) => fieldState(a.items, f as FieldId) === "confirmed");
  vagueT += c.vague.length; vagueHit += vHit.length;
  gapT += c.missing.length; gapHit += gHit.length;
  confT += c.confirmed.length; confHit += cHit.length;
  rows.push([c.id, `${vHit.length}/${c.vague.length}`, `${gHit.length}/${c.missing.length}`, `${cHit.length}/${c.confirmed.length}`, String(a.score.value)]);
  const missV = c.vague.filter((v) => !vHit.includes(v));
  const missC = c.confirmed.filter((f) => !cHit.includes(f));
  if (missV.length || missC.length) rows[rows.length - 1].push(`missed vague: ${missV.join(", ") || "-"}; not confirmed: ${missC.join(", ") || "-"}`);
}
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "n/a");
console.log("\nINVENTION TEST — BriefReady rule engine");
console.log("case".padEnd(14), "vague".padEnd(7), "gaps".padEnd(7), "conf".padEnd(7), "score", " notes");
for (const r of rows) console.log(r[0].padEnd(14), r[1].padEnd(7), r[2].padEnd(7), r[3].padEnd(7), r[4].padEnd(5), "", r[5] ?? "");
console.log("\nInvented facts (confirmed items with unverified quotes):", invented);
console.log("Quote accuracy:", pct(quotesOk, quotes), `(${quotesOk}/${quotes})`);
console.log("Vague-term recall:", pct(vagueHit, vagueT), `(${vagueHit}/${vagueT})`);
console.log("Missing-decision recall:", pct(gapHit, gapT), `(${gapHit}/${gapT})`);
console.log("Confirmed-field recall:", pct(confHit, confT), `(${confHit}/${confT})`);
