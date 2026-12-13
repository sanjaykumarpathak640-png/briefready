# Changelog

## Round 3 – The Finish (13 Dec 2026)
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
