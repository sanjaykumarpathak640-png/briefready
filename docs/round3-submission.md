# BriefReady – Round 3 submission (Team Neural Sparks)

| | |
|---|---|
| Live project | https://sanjaykumarpathak640-png.github.io/briefready/ (no sign-up; the tool is at `/app/`) |
| Source code | https://github.com/sanjaykumarpathak640-png/briefready |
| Project PDF | [`docs/BriefReady-Round3-Final-Report.pdf`](BriefReady-Round3-Final-Report.pdf) (12 pages) |
| Demo video (optional) | [`docs/briefready-demo.mp4`](briefready-demo.mp4) |

## Completed improvements (the three promised at Round 2)

| # | Improvement | What it does | Where in the code | How to check |
|---|---|---|---|---|
| 1 | **Quote-Lock** | Every Confirmed or Unclear point carries the client's exact words, and code checks those words are really in the message (exact, or a ≥85% fuzzy match on word windows). AI suggestions that fail are downgraded; a point a user adds is rejected if its words are not in the message. | `src/lib/quoteLock.ts`, `src/lib/analyze.ts`, `AddItem` in `src/components/tabs.tsx` | Open the bakery sample → **＋ Add a point the review missed** → type “5 pages chahiye” → it is rejected. `npm run invention-test`: 0 invented facts, 147/147 quotes found. |
| 2 | **Desi Vague-Radar** | Recognises vague words the way Indian clients write them: English, Hinglish and Devanagari Hindi (“jaldi”, “sasta”, “PW jaisa”, “लगभग 20 हज़ार”, “ASAP”), marks them Unclear and writes the right question (date, budget, style…), in English or Hinglish. | `src/lib/lexicon.ts`, `src/lib/extract.ts` | Bakery (Hinglish) and Sweet shop (Hindi) samples; Client questions → Hinglish. Vague-term recall 37/37. |
| 3 | **Client Reply Loop + Scope Guard** | Paste the client's answer: answered points move to Confirmed with the new quote, the brief and score update, a before/after table shows what changed, and anything new the client asks for is held as **New scope** until you accept or decline it, with a polite reply ready to send. | `analyzeReply` / `applyReply` in `src/lib/analyze.ts`, `ReplyTab` | Bakery sample → Client reply → **Use sample client reply** → **Update brief from reply**: score 11 → 44, blog and Instagram feed flagged as New scope. |

Also added in Round 3: Devanagari Hindi, select words to add a point, share link (phone/email can be hidden), print brief only, “How to read this” guide, clear message for non-request text, full redesign (home page and colour-coded tool), accessibility audit, final bug fixes. Full list: `CHANGELOG.md`.

## Changes to our original plan

| Planned | What we did | Why |
|---|---|---|
| Host on Vercel | GitHub Pages + GitHub Actions | Opens instantly, free, and tests must pass before each publish |
| AI extraction at the centre | Rule engine at the centre; AI optional | The core never waits on or breaks because of an outside service; AI can only suggest, Quote-Lock verifies |
| Developer API in Round 3 | Built in Round 2 (`POST /api/review`) | Runs on a server deploy (`npm run dev`); the static live demo runs the same engine in the browser |
| English + Hinglish | Added Devanagari Hindi | Many small-business clients write in Hindi |
| Real-user testing results | Feedback form live; results still being collected | We report no user numbers we do not have |

## Technical details

- **Stack:** Next.js 16 (App Router, static export), React, TypeScript, Tailwind CSS v4, Zod, Vitest; optional Gemini via `@google/genai` (Netlify AI Gateway or own key) with Groq fallback.
- **Pipeline:** rule engine (`extract.ts`) → Desi Vague-Radar (`lexicon.ts`) → Quote-Lock (`quoteLock.ts`) → composer (missing items, brief, checklist, questions, score) → Reply Loop + Scope Guard.
- **Privacy:** no sign-up, no server storage; on the live site the text never leaves the browser; share links keep the text in the URL fragment.
- **Deploy:** GitHub Actions runs the tests, builds the static site and publishes to GitHub Pages.
- Architecture diagram and API: `README.md`.

## Testing notes

- **Invention Test** (26 hand-labelled requests, 14 of them new and unseen in Round 3): 0 invented facts; quote accuracy 147/147; vague-term recall 37/37; missing-decision recall 109/109; confirmed-field recall 59/59 (was 56/59 before the Round 3 fixes). Details: `docs/round3-reliability.md`.
- **Automated tests:** 83 (Vitest), run before every deploy.
- **End-to-end check:** 23 user actions and 10 unusual inputs (empty text, HTML/script tags, a 400-letter word, a 5,000-character message, Hindi, an instruction to the tool…): no crash, no browser error.
- **Accessibility:** axe-core (WCAG 2 A/AA): 0 issues on every screen; reduced motion respected. Lighthouse (simulated mobile): accessibility 100, SEO 100.
- **User testing:** task list and Google Form in `docs/user-testing.md`; results go in `docs/user-testing-results.csv`. Labels in the Invention Test were written by our team, so recall numbers are optimistic.

## Team-member contributions

| Member | Role | Part they built |
|---|---|---|
| Ayush Kumar (Team Leader) | Product lead, frontend & deployment | Architecture, Next.js app, review and brief screens, home page, GitHub Pages deploy, integration, demo |
| Aarti Jha | AI & Quote-Lock | AI extraction pipeline, Quote-Lock verifier, Reply Loop matching and Scope Guard |
| Sejal Srivastava | UX/UI & user research | User testing, UI design, question wording, accessibility |
| Rishu Kumar | Rule engine & QA | Vague-term lexicon (Hinglish and Hindi), project-type checklists, Invention Test dataset, tests, documentation |

## Disclosures

AI assistance (Claude by Anthropic) was used for parts of the code, this documentation and the report; the team reviewed and tested the work. The project started from the standard `create-next-app` template. Libraries, fonts (SIL OFL) and photos (Unsplash License) are credited in `README.md`.
