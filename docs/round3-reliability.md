# Round 3 – reliability log

How we tested BriefReady in Round 3, what failed, and what we changed.

## Method

1. Before touching the engine, we wrote **14 new requests** (`r3-*` in `data/invention-test.json`) that the engine had never seen:
   a formal email, typos, emojis, Devanagari Hindi, mixed Roman + Devanagari, a question that is not a request, a long email with a phone number and email,
   a design set, a video job, an NGO request, a redesign, and an “app like Uber” idea. Each was hand-labelled first (vague words, missing decisions, confirmed fields).
2. We ran `npm run invention-test` (before), reviewed every item by hand for wrong labels, fixed the causes, then ran it again (after).
3. Every fix got a regression test in `tests/round3.test.ts`.

## Results (26 requests in total: 12 from Round 2 + 14 new)

| Metric | Before fixes | After fixes |
|---|---|---|
| Invented facts (Confirmed items whose quote is not in the request) | 0 | **0** |
| Quote accuracy (quotes found in the request by Quote-Lock) | 100% (139/139) | **100% (147/147)** |
| Vague-term recall | 100% (37/37) | **100% (37/37)** |
| Missing-decision recall | 100% (109/109) | **100% (109/109)** |
| Confirmed-field recall | 95% (56/59) | **100% (59/59)** |
| Automated tests | 37 | **80** |

## Problems found and fixed

| Problem (found in the new requests) | Fix |
|---|---|
| “YouTube video **from our raw footage**”: who supplies the content was not recognised | Added “from our … footage/photos/content” as a client-provides phrase |
| “A **volunteer will write** the content” not recognised | Added “volunteer / our team / staff will write/provide…” |
| “Instagram **post size**” read as a second deliverable instead of a format | Deliverable rule ignores “post size”; format rule may share words with the deliverable |
| “**webiste**” (typo) not recognised as a website | Added common misspellings |
| “Donate button” and “chat” not recognised as features | Added Donations and Chat / messaging features |
| “No budget, do it **free if possible**” not flagged | Added to the budget vague words |
| “**एंड्रॉइड** पर चाहिए” (Hindi) platform missed | Added Devanagari platform words |
| After the footage fix, “edit a YouTube video from our raw footage” lost its deliverable | A clause only counts as “client supplies material” if it has no make/need verb; regression test added |

## Still known

- Labels were written by our team, not blind third parties; real anonymised client requests from user testing will be added next.
- Pages written as a list next to a count (“6 pages (Home, About…)”) keep the count only; list names are not separately shown.
