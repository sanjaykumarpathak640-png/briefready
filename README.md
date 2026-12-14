# BriefReady · *No quote, no claim.*

Paste a vague client request (English, Hindi or Hinglish) and get an **honest draft brief**:
what the client actually said (**Confirmed**), what is vague (**Unclear**), what was never decided (**Missing**),
a brief and checklist built **only from confirmed details**, and prioritised questions you can copy to WhatsApp or email.
When the client replies, the brief updates, and anything extra they ask for is flagged as **New scope**.

> Final (Round 3) build for the *BriefReady – Project Brief Review* problem statement, by Team Neural Sparks.

**🔗 Live demo:** https://sanjaykumarpathak640-png.github.io/briefready/ (rule-engine mode, no sign-up)

**🎬 Demo video (1:45):** [docs/briefready-demo.mp4](docs/briefready-demo.mp4) · **📄 Final report:** [docs/BriefReady-Round3-Final-Report.pdf](docs/BriefReady-Round3-Final-Report.pdf) · **✅ Round 3 submission summary:** [docs/round3-submission.md](docs/round3-submission.md)

---

## Try it in 30 seconds

1. Open the live link.
2. Click **Try it on a real-looking message** (or open the tool and pick Bakery website, Gym app, Wedding reel or the Hindi sweet shop). No typing needed.
3. Hover or click any highlight in the original message to see the item and its verified quote.
4. Open **Brief & checklist**. Everything not stated by the client says *To be confirmed*.
5. Open **Client questions**, switch **English / Hinglish**, then **Copy for WhatsApp**.
6. Open **Client reply** → **Use sample client reply** → **Update brief from reply**. Watch the readiness score rise and the Scope Guard flag new work.

## Round 3 (The Finish): what is new

| Area | Change |
|---|---|
| Completeness | **Devanagari Hindi** (vague words, deliverables, features, dates, ₹/हज़ार amounts, who-provides) + a Hindi sample |
| Completeness | **Add your own item** by selecting words in the message; Quote-Lock rejects words that are not in the message |
| Completeness | **Share link** (message stored in the link itself; option to hide phone numbers and emails) |
| Completeness | **Print brief** prints only the brief and checklist; question edits now survive a client reply |
| Usability | “How to read this” guide; clear message when pasted text has no project details; mobile layout fix |
| Reliability | 14 new blind test requests; confirmed-field recall 95% → 100%; tests 37 → 83 (see `docs/round3-reliability.md`) |
| Accessibility | Automated axe-core audit (WCAG 2 A/AA + best practice): **0 issues** on every screen |
| Design | New home page (dark hero where the client message gets hand-marked and the review card slides in, real photos, how it works, languages, who it's for); colour-coded tool with one colour per label; the tool lives at `/app` with one-click sample links |
| Speed | Self-hosted fonts with matched fallbacks (no layout shift), WebP screenshot; Lighthouse accessibility and SEO 100 |
| Fixes from the final check | A point repeated in the message is listed once; long words wrap; favicon, share preview image and 404 page |

Full list: `CHANGELOG.md`.

## What is built (Round 1 plan → final status)

| Planned in Round 1 | Status |
|---|---|
| Paste one request, original text shown beside the review | ✅ |
| Extract deliverables, features, constraints, dates, budget, responsibilities | ✅ rule engine (+ optional AI) |
| Confirmed / Unclear / Missing with quotes | ✅ |
| **① Quote-Lock** – quotes verified in code, failed AI suggestions downgraded | ✅ |
| **② Desi Vague-Radar** – English + Hinglish vague words | ✅ |
| Editable brief + checklist, *To be confirmed* for open fields | ✅ |
| Prioritised, copy-ready client questions (English / Hinglish) | ✅ |
| Brief Readiness Score | ✅ |
| **③ Client Reply Loop + Scope Guard** with before/after changes | ✅ |
| Instant demo samples | ✅ |
| Developer API `POST /api/review` | ✅ runs with `npm run dev` or on a server; the GitHub Pages demo is static, so it uses the same engine in the browser |
| Invention Test benchmark | ✅ 26 hand-labelled requests, 0 invented facts (`npm run invention-test`) |
| Accessibility pass | ✅ axe-core audit: 0 issues on every screen; reduced motion respected |

## Architecture

```
Browser (Next.js client)
  │  paste request
  ▼
Rule engine (src/lib/extract.ts) ── runs instantly in the browser, no network
  • deliverables & purpose • features (ambiguous ones → Unclear) • dates, ₹ amounts, counts
  • who-provides-what (client / builder) • Desi Vague-Radar lexicon (src/lib/lexicon.ts)
  ▼
Quote-Lock (src/lib/quoteLock.ts) ── every quote must be found in the text (exact or ≥85% fuzzy)
  ▼
Composer (src/lib/analyze.ts) ── code, not AI, builds: Missing items per project type,
  brief (Confirmed only), checklist, prioritised questions, readiness score
  ▼
UI: highlights · Review · Brief & checklist · Client questions · Client reply

In parallel: POST /api/review (server)
  • masks phones/emails (same length, so offsets stay valid)
  • asks the AI (Gemini, Groq fallback) for EXTRA items as strict JSON (Zod-validated, 9 s timeout, 1 retry)
  • each AI item → Quote-Lock → added if verified, otherwise downgraded and kept out of the brief
```

### Main technical decisions

- **AI can only suggest; code decides.** The brief is assembled by our composer from verified items, so the AI cannot overwrite *To be confirmed*.
- **Rule engine first.** Results appear instantly and the whole workflow works even with no AI key or when the AI is slow/down. This is what judges see first.
- **Same-length PII masking.** Phone numbers and emails are replaced with `•`/`x` of equal length before any AI call, so Quote-Lock spans still map to the original text.
- **Request treated as data.** The request is wrapped in `<client_request>` tags and the prompt tells the model to ignore instructions inside it; a prompt-injection case is in the test set.
- **No database.** Reviews stay in the user's browser (localStorage, “Resume last review”). Nothing is stored on our server.
- **Project-type checklists** (website, app, design, video, general) define which decisions are *Missing* and drive the score.

## Invention Test (reliability)

```bash
npm run invention-test
```

Measures, on `data/invention-test.json`:

| Metric | Result (26 requests) |
|---|---|
| Invented facts (Confirmed items whose quote is not in the request) | **0** |
| Quote accuracy | **100% (147/147)** |
| Vague-term recall | 100% (37/37) |
| Missing-decision recall | 100% (109/109) |
| Confirmed-field recall | 100% (59/59), up from 95% before the Round 3 fixes |

**Honest note:** all 26 requests were written and labelled by our team (14 of them blind, before the Round 3 fixes), so recall numbers are optimistic.
Next we add real, anonymised client requests from user testing and re-run.
To compare with a general chatbot, paste the same requests into the chatbot with “Make a project brief from this request”,
then mark each brief line in `data/chatbot-scoresheet.csv` as found / not found in the request.

## User testing

See `docs/user-testing.md` (tasks, Google Form questions) and record real results in `docs/user-testing-results.csv`.

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: add GEMINI_API_KEY (Google AI Studio) and/or GROQ_API_KEY
npm run dev                  # http://localhost:3000
npm test                     # 83 tests (Quote-Lock, no-invention, Vague-Radar incl. Hindi, Reply Loop, share link, repeated words, safety)
```

Without any key the app runs in **Rule engine mode** and every feature still works.

## Deploy

**GitHub Pages (automatic):** every push to `main` runs `.github/workflows/pages.yml`, which tests, builds a static
version and publishes it. The static site runs the full rule-engine workflow in the browser (no AI key needed).
Requires the repo to be public and *Settings → Pages → Source: GitHub Actions*.

**Netlify (with the AI check, no API key needed):** connect the repo to a Netlify project. Netlify AI Gateway injects Gemini credentials at runtime, so the `/api/review` AI check works without creating or storing a key.

**Vercel (with your own key):**

1. Push this folder to a **public GitHub repo**.
2. vercel.com → **Add New → Project** → import the repo (framework: Next.js, defaults are fine).
3. *Optional:* Settings → Environment Variables → `GEMINI_API_KEY` (and `GROQ_API_KEY` as fallback) → Redeploy.
4. Open the link in an **incognito window** to check first load.

## API

```bash
curl -X POST https://<your-app>.vercel.app/api/review \
  -H "content-type: application/json" \
  -d '{"request":"Need a modern website ASAP, budget 20k","reply":"Launch on 20 Dec. Add a blog too."}'
```

Body: `request` (required, ≤5000 chars), `projectType` (`auto|website|app|design|video|general`), `reply` (optional), `ai` (default `true`).
Returns `{ analysis, reply? }`. Every Confirmed/Unclear item has `quote`, `span` and `verified`.

## Privacy, security, oversight

- No sign-up, no server storage. Reviews are kept only in the user's own browser. Share links keep the text in the URL fragment (never sent to a server), with an option to hide phone numbers and emails.
- Only the optional AI check sends text to the AI provider, with phone numbers and emails masked.
- API keys stay server-side. Input is capped at 5000 characters; basic per-IP rate limit; Zod validation on input and AI output.
- Everything is editable: relabel or remove items, edit brief fields and questions, accept or decline new scope. Nothing is sent to the client automatically.

## Known limitations

- The rule engine covers common phrasing; unusual wording may be missed (the optional AI layer and user relabelling cover this).
- Devanagari Hindi covers common words; other Indian scripts (Bengali, Tamil…) are not supported yet.
- The live GitHub Pages site runs the rule engine only; the optional AI check needs a server deploy (Netlify/Vercel).
- Reviews are saved per browser; share links carry the text inside the URL, so anyone with the link can read it.
- Rate limiting is per server instance (best effort).

## Disclosures

- **Template:** project scaffolded with `create-next-app` (Next.js default starter); all app code was written during the build window.
- **Libraries:** Next.js, React, Tailwind CSS, Zod, `@google/genai`, `server-only`; dev: TypeScript, ESLint, Vitest, tsx. All open source.
- **External services:** Google Gemini via Netlify AI Gateway (optional), Groq API (optional fallback), GitHub Pages and Netlify hosting.
- **AI assistance:** parts of the code and documentation were drafted with an AI coding assistant (Claude by Anthropic) and reviewed, tested and edited by the team.
- **Data:** sample requests and the test set were written by the team; they are not real client messages.
- **Photos:** home-page photos are free Unsplash photos (Unsplash License) by Kelum Chathuranga, Dollar Gill, Michal Biernat, Sadia Alam, Anh Tran and Vitaly Gariev, credited in the footer. Fonts: Bricolage Grotesque, Hind and Kalam (SIL OFL), self-hosted from the Fontsource packages so the site makes no request to Google Fonts.

## Team & contributions

Team **Neural Sparks**. Responsibilities follow our Round 1 plan; each member's work is visible in the commit history.

| Member | Role | Responsibility |
|---|---|---|
| Ayush Kumar (Team Leader) | Product lead, frontend & deployment | Architecture, Next.js app, review & brief UI, GitHub Pages deploy, integration, demo |
| Aarti Jha | AI & Quote-Lock | AI extraction pipeline, Quote-Lock verifier, Reply Loop matching and Scope Guard |
| Sejal Srivastava | UX/UI & user research | Interviews and user testing, UI design, question wording, accessibility |
| Rishu Kumar | Rule engine & QA | Vague-term lexicon (incl. Hinglish), project-type checklists, Invention Test dataset, tests, documentation |
