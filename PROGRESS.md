# Writing progress (read this first when resuming)

Decision (user, 2026-12-01): write ALL content first, **no testing between batches**. Run `npm run check-content`, `npm run build` and browser tests only once all content is written. Save constantly: files are written to disk immediately; this file and local git commits are the checkpoints.

How to resume after a usage limit: say "continue". Then:
1. Read this file and `COURSE-OUTLINE.md` (run `npm run outline` to refresh the [x] marks).
2. Read `CONTENT-GUIDE.md`, and one finished lesson such as `src/content/lessons/py-async.js` as the template.
3. Write the next unwritten lesson in the order below. Use `src/content/kit.js` helpers.
4. After each small batch: update the "Done so far" list below and `git add -A && git commit` in this folder.

Standards: original wording; learning folder first, then the user's web links, then official docs; every wrong option explained; add `verify` entries for anything provable by running Python, SQL (SQLite) or Git (`GITPY` helper). Python available for verifying: stdlib, pydantic, fastapi, pytest, requests. No numpy, pandas, sklearn or torch (use a scratchpad venv at the end if needed, never the user's Python).

## Order of work
1. Foundation: DONE (53 lessons + 4 boss levels written, untested)
2. Machine learning: DONE (38 lessons + 4 bosses; sklearn topic DONE (6); regression-classification DONE (7); trees-forests DONE (6); model-evaluation DONE (7); feature-engineering DONE (6); negative-sampling DONE (6)). DEEP LEARNING in progress: neural-networks topic DONE (8 lessons: nn-*). tf-pytorch topic DONE (6 fw-*). cnn-rnn DONE (7), computer-vision DONE (6) = all 27 DL lessons written. 4 DL bosses DONE. DEEP LEARNING COMPLETE (27 lessons + 4 bosses). GENAI in progress: llm-fundamentals DONE (8 llm-*). prompt-engineering DONE (10 pe-*). embeddings-vectordb DONE (7: emb-*, vdb-*). NEXT: (embeddings done), rag-architecture (9), fine-tuning (7), rag-eval (7 more); original line: Generative AI (49 lessons: llm-fundamentals 8, prompt-engineering 10, embeddings-vectordb 7, rag-architecture 9, fine-tuning 7, rag-eval 7 more; chunk-overlap already written) + bosses (builder adapt-model; cases invented-policy, missed-answer). Original line: (38 lessons + 4 bosses; `leakage-churn` case exists)
3. Deep learning (27 + 4)
4. Generative AI (49 + 4; `chunk-overlap` lesson and `policy-chatbot` builder exist)
5. AI agents and MCP (33 + 4)
6. Cloud and enterprise (47 + 4)
7. Final: `npm run check-content` (fix every error), `npm run build`, browser test pass on phone and laptop size, then report to the user.

## Done so far
- Foundation: python (7), dsa (7), system-architecture (7), git (7), sql (6), stats-la (7), apis (6), testing (6)
- Foundation boss levels: scale-chat-app, design-orders-db (builders), slow-query, vanished-commit (cases)
- Sample items from earlier: chunk-overlap, policy-chatbot, leakage-churn

## Notes for the final test pass
- ML/DL lessons use numpy/sklearn/torch in `verify` entries. At the end create a venv in the scratchpad, pip install numpy scikit-learn (and torch/tensorflow only if needed), and run `VERIFY_PYTHON=<venv python> npm run check-content` (the checker uses env var VERIFY_PYTHON, default `python`). Never install into the user's own Python.
- Builders: the checker brute-forces all setups and flags too-easy (>25% pass) or too-hard (<0.2%).
- FastAPI/pytest verify entries need `httpx` for TestClient only if used; most API lessons do not run FastAPI.
- LINK CHECK AT THE END (important): every external `url:` in lessons must be fetched and return 200. Known guesses to verify/fix: feat.engineering sub-pages (categorical-predictors.html, handling-missing-data.html, and any others), onnx.ai, xgboost.readthedocs.io, owasp.org/API-Security, 12factor.net. Replace any 404 with the site root or a verified page. Also confirm `local:` paths exist (the checker warns).
- Lessons that have `verify` with sklearn/numpy need the scratchpad venv (see above).


## LATEST CHECKPOINT
- DONE: Foundation, Machine learning, Deep learning (all lessons + bosses). GenAI: llm-fundamentals (8), prompt-engineering (10), embeddings-vectordb (7), rag-architecture first 3 (rag-simple, rag-chunking, rag-retrieval-rerank).
- rag-architecture DONE (9). fine-tuning DONE (7 ft-*). rag-eval DONE (7 reval-* + chunk-overlap). ALL 49 GENAI LESSONS DONE. GENAI MODULE COMPLETE (49 lessons + 4 bosses). AGENTS in progress: agentic-ai DONE (7 ag-*). multi-agent DONE (6 ma-*). mcp DONE (8 mcp-*). tool-calling DONE (6 tc-*). workflow-automation DONE (6 wf-*). ALL 33 AGENT LESSONS DONE. AGENTS MODULE COMPLETE (33 lessons + 4 bosses). CLOUD in progress: azure-openai DONE (7 ao-*). bedrock DONE (6 br-*). foundry DONE (6 fd-*). security-governance DONE (8 sg-*). deploy-monitor DONE (8 dm-*). copilot-studio DONE (6 cs-*). containers DONE (6 ct-*). ALL 47 CLOUD LESSONS DONE. CLOUD MODULE COMPLETE (47 lessons + 4 bosses). ALL CONTENT WRITTEN: 247 lessons + 24 boss levels across 6 modules. NEXT: final verification phase (npm run check-content, venv with numpy/sklearn via VERIFY_PYTHON, URL checks, npm run outline, npm run build, browser test).
- Testing still deferred until all content exists (user instruction). Known fix needed in final pass: re-verify all py:true numbers (one earlier arithmetic slip was caught).

## VERIFICATION PHASE
- check-content: ALL CHECKS PASSED (247/247 lessons, 12+12 bosses, 1495 questions, 471 answers verified by running code, all 12 builders feasible 0.3-6.5%).
- Fixed: br-customization syntax, 8 local paths (nn-zero-to-hero/lectures/...), fe-selection variance answer.
- Verify python env: scratchpad/verifyenv with numpy, scikit-learn, joblib, pydantic, pytest, requests, fastapi. Pass via VERIFY_PYTHON.
- NEXT: URL checks, npm run outline, npm run build, browser test.
- Links: all external URLs respond (23 files updated: 2 broken feat.engineering chapters fixed, PyTorch/Qdrant/sbert/SAM/xgboost moved URLs updated).
- Build: PASSES. Raised workbox maximumFileSizeToCacheInBytes to 12 MiB (main chunk is 2.5 MB now the whole course is bundled). PWA precaches 13 entries, 2.47 MiB, so it works fully offline.
- npm run outline: regenerated COURSE-OUTLINE.md.
- STILL TO DO: browser test pass (phone 375x812 and laptop 1280x800, dark/light, a lesson of each exercise type, one Builder, one Detective, Review/Progress/Library/Settings, export/import), then reset browser localStorage. Then report to Chadi. Hosting for phone install is still undecided - ASK before publishing anything.

## FULL TEST PASS (2026-12-02)
Round 2 of testing, after the user asked for a thorough pass. New checker: `npm run check-render`
(scripts/check-render.mjs) catches what only shows up on screen — markers printed raw, duplicate
React keys, identical answer options, missing diagrams.

Bugs found and fixed:
1. `.option` was `display: flex; flex-direction: column`, so `code` and bold inside an answer option
   became separate rows. 126 options read as three broken lines. Now `display: block`; the Builder's
   label-over-description options opt in with `.option.stack`.
2. Same flex problem in `.hint` and `.hints p`: 40 hints. Wrapped the rich text in a span.
3. `DataTable` printed cells raw, so 160 table cells showed literal `**` and backticks. Now `rich()`.
4. `.bar { flex: 1 }` inside the column-flex `.mod-progress` gave every per-module progress bar
   height 0. Scoped `flex: 1` to `.lesson-top .bar`.
5. Builder reflection half-points could be fractional (e.g. 37.5) and changed after a reload, because
   `sanitize` floors them. Now `Math.round`.
6. Review had no session cap: "Practice all 1495 questions". Capped at 20, due ones longest-waiting
   first. Its empty state pointed at Generative AI, not Foundation.
7. Review and the test-out asked questions like "what does the endpoint above return?" with nothing
   above them. Review now offers the lesson text behind a "Remind me" toggle (`QUESTIONS` carries
   `teach`); the test-out, which must be answered cold, filters those questions out (`standsAlone`).
8. Map, Module, Progress and Settings still used authoring language ("57 of 57 written", "Sample
   build 0.1"). All now learner-facing.
9. Module page opened every written topic at once; now opens the topic you are on.
10. Tables with 3+ columns were squeezed to ~75px per column on a phone (a row 302px tall). They now
    get a readable min-width, scroll sideways, and show a hint only when they actually scroll.
11. Builder slot buttons and option radios had no accessible name (grid/flex layout). Added aria-label.
12. Two content fixes the render check caught: a markdown code fence inside a table cell in
    pe-format-prefill, and backticks in two mono options in test-fixtures-mocks.

Verified in the browser (dark + light, 375x812 + 1280x800): splash, map, module, a full 6-piece lesson
covering all six exercise types with wrong-answer and retry paths, Builder fail -> pass -> reflection,
Detective evidence/pin/hints/two-part verdict, Review session + spaced-repetition boxes, test-out,
Library search, Progress, Settings export -> reset -> import round-trip (exact), bad-import error.

NOT verifiable here: the service worker. The Claude browser pane refuses to register ANY service
worker (an empty one fails too), so offline and install must be checked on a real browser once hosted.
Evidence it will work: sw.js precaches all 11 built files, and the app makes zero network requests at
runtime (checked) - no fonts, no CDN, no analytics.

## PUBLISHED (2026-12-02)
Live at https://chadi272.github.io/ai-engineering-roadmap/ from the public repo
`Chadi272/ai-engineering-roadmap`. A push to `main` redeploys through
`.github/workflows/deploy.yml` (npm ci -> check-render -> build -> upload -> deploy-pages).
Pages is switched on in the repository settings, source "GitHub Actions"; do NOT add
`enablement: true` back to `configure-pages`, a fresh repo rejects that API call and the run fails.
`base: './'` is what makes the sub-path work - keep asset paths relative.
Confirmed on the live site: service worker registers and activates, scope
`/ai-engineering-roadmap/`, 2.44 MB precached (the whole course), so it works offline.

## COMPLETE
- Library: 135 glossary terms + 8 cheat sheets (src/content/library.js). No longer a sample.
- Test-out check: BUILT. src/content/testout.js samples 2 questions per topic from that module's own
  lessons (so every question is already verified); src/screens/TestOutScreen.jsx runs it; route #/testout/:id.
  Both questions right first time passes a topic, which marks its lessons known (0 points). Bosses never skipped.
- Browser pass done at 375x812 and desktop: map, module, lesson (choice + snippet + fixbug), Builder run/fail,
  Detective evidence, Progress, Library, test-out end to end including marking lessons known. localStorage cleared.
- check-content: ALL CHECKS PASSED. Build: PASSES.
- REMAINING DECISION FOR CHADI: hosting for phone install (needs HTTPS). Nothing published.
