# Changelog

## Round 3 – The Finish (13 Dec 2026)
- Final check (14 Dec): fixed a point being listed twice when the client repeats a word (“jaldi … jaldi please”), in the request and in the reply; 3 regression tests (83 total). Hero card says 7 questions, matching what the tool ticks by default. “Key decisions settled” wording so the score and the confirmed count no longer look contradictory. Long words and links wrap inside cards. BriefReady favicon and app icon, share preview image (Open Graph), branded 404 page, leftover template files removed, fresh screenshots of the current design. Home sections restyled (browser frame, feature cards, language card, photo labels, dark footer).
- New dark hero on the home page: the client message gets hand-marked, then the BriefReady result card slides in (real engine output for that message: score 11, 2 confirmed, 4 unclear, 4 missing, 8 questions); highlighter on “jaldi”; a moving strip of vague words with the question each one needs (pauses on hover, still for reduced motion).
- Design pass: one colour per label (Confirmed green, Unclear amber, Missing coral, New scope violet) used across the whole site; dark project header with live score ring and breakdown bar; colour-coded tabs; chat-style message panels; brief shown as a document; WhatsApp-style question preview; colourful home page with result chips and a test-results strip.
- Speed and smoothness: fonts self-hosted through next/font (preloaded, matched fallback, layout shift 0, no Google Fonts request); review screenshot as WebP (140 KB → 66 KB); tabs, panels and the score animate, with reduced-motion respected. Lighthouse (simulated mobile, gzip): home 81 → 87, tool 76 → 85; accessibility, SEO 100.
- End-to-end check of 23 user actions (labels, remove, add with Quote-Lock, share link, brief edit/undo, checklist, download, copy, Hinglish questions, WhatsApp link, client reply, accept scope, custom message, Hindi sample, resume) with no browser errors.
- New home page: a client message that gets hand-marked on load (Kalam font), real photos with credits, how it works, languages, who it's for; tool moved to `/app` with sample deep links; axe 0 issues on the home page.
- Devanagari Hindi: vague words (जल्दी, सस्ता, सुंदर, “अमेज़न जैसी”), deliverables (वेबसाइट, ऐप, लोगो, वीडियो), features (मेनू, ऑनलाइन ऑर्डर, लॉगिन…), dates (20 दिसंबर, 2 महीने में), amounts (15 हज़ार, लाख), “लगभग” as approximate, who-provides (हमारे पास, भेज दूंगा), platform (एंड्रॉइड); Hindi sample.
- Add your own item by selecting words in the message or reply; Quote-Lock rejects words that are not there.
- Share link with optional phone/email hiding; opening it restores the review and reply.
- “Print brief” prints only the brief and checklist.
- Question edits are kept after updating from a client reply.
- “How to read this” guide; message for text with no project details; summary bar not sticky on phones.
- Reliability: 14 new blind test requests; fixes for “from our raw footage”, “volunteer will write”, “Instagram post size”, typos of “website”, donations, chat, “free if possible”, Hindi platform; regression test for a fix that briefly broke video detection. Tests 37 → 80.
- Accessibility: axe-core audit to 0 issues (logo contrast, page heading, readable excluded questions).

## Round 2 – The Build (7–8 Dec 2026)
- Rule engine, Quote-Lock, Desi Vague-Radar, Client Reply Loop + Scope Guard, brief/checklist/questions, readiness score, samples, API route, Invention Test, GitHub Pages deploy with CI, demo video, user-testing kit.
