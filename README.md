# AI Engineering Roadmap

A game that teaches AI engineering, by Chadi Ghosn.

**Play it: https://chadi272.github.io/ai-engineering-roadmap/**

Six modules, 247 lessons and 24 boss levels. Each lesson is about five minutes: read a little, then
answer a question about it. Finish a module's lessons and you face its boss levels — Builder
challenges, where you assemble a system and have to hit every goal, and Detective cases, where you
read the evidence and name both the cause and the fix.

It installs as an app and works with no connection: the whole course is stored on your device.

## Install it on your phone

1. Open https://chadi272.github.io/ai-engineering-roadmap/ in Chrome.
2. Tap the ⋮ menu, then **Add to Home screen** (or **Install app**).
3. Open it from the home screen. After the first visit it works offline.

On a laptop, open the same link in Chrome or Edge and use the install icon in the address bar.

Progress is saved on each device separately. To move it, use **Settings → Move your progress**,
which gives you a file or a short code to paste on the other device.

## What is in it

| Module | Lessons | Boss levels |
|---|---|---|
| 1. Foundation | 53 | 2 Builder, 2 Detective |
| 2. Machine learning | 38 | 2 Builder, 2 Detective |
| 3. Deep learning | 27 | 2 Builder, 2 Detective |
| 4. Generative AI | 49 | 2 Builder, 2 Detective |
| 5. AI agents and MCP | 33 | 2 Builder, 2 Detective |
| 6. Cloud and enterprise | 47 | 2 Builder, 2 Detective |

1,495 questions in six formats: multiple choice, predict the output, fill the blank, write a
snippet, arrange the lines, and find and fix the bug. Answers are checked against prepared answers —
the app never runs your code.

471 of those answers are proven by actually running the code (Python, SQL and Git) in the content
checker, so the course never teaches a wrong output.

There is also a **Library** with 135 glossary terms and 8 one-page cheat sheets, a **Review** that
brings questions back at growing gaps, and a **test-out check** per module: answer two questions per
topic correctly first time and you can skip the lessons you already know.

## Run it locally

Double-click `Start AI Engineering Roadmap.bat`, which builds the app and opens
http://localhost:4173. Or, from a terminal in this folder:

```
npm install
npm run build
npm run preview -- --port 4173
```

`npm run dev` does not work here: the folder name contains `#`, which Vite's dev server cannot read.
Build and preview instead, or rename the folder without the `#`.

## Checks

```
npm run check-content   # structure, answer keys, Builder difficulty; runs the `verify` code
npm run check-render    # what only shows up on screen: raw markers, duplicate keys, dead diagrams
npm run check-pieces    # renders all 1,495 pieces through the real components
npm run check-links     # every external link still responds
npm run outline         # refresh COURSE-OUTLINE.md
```

`check-content` runs Python for the verified answers. Some need numpy, scikit-learn, joblib,
pydantic and pytest; point it at an environment that has them with the `VERIFY_PYTHON` environment
variable.

## Project layout

- `src/content/` every lesson, Builder challenge, Detective case, the glossary and the cheat sheets,
  all as plain data. `modules.js` is the outline; `kit.js` holds the authoring helpers.
- `src/components/Exercises.jsx` the six exercise types.
- `src/screens/` one file per page.
- `src/state.jsx` and `src/backup.js` progress, points, streak, badges, the review schedule, and
  export/import.
- `src/styles.css` the purple and teal theme; light and dark follow the device.
- `CONTENT-GUIDE.md` how a lesson is written. `COURSE-OUTLINE.md` the full outline.

## Sources

Written in original words, based on Chadi's own learning folder and web links first, then official
documentation: Python, scikit-learn, PyTorch, TensorFlow, Hugging Face, LangChain, LangGraph,
Anthropic, OpenAI, Microsoft, AWS, Git, SQLite, Docker, OWASP, NIST and the original papers for
ReAct, LoRA, QLoRA, Chinchilla, ResNet, Dropout and Adam.

Cloud services change often. The cloud lessons teach the patterns and say where names and prices
move; check current documentation before relying on a specific detail.
