# AI Engineering Roadmap

A game that teaches AI engineering. By Chadi Ghosn.

The sample build (0.1) was approved. The course outline is in `COURSE-OUTLINE.md` (247 lessons and 24 boss levels planned; run `npm run outline` to refresh it). The content is being written module by module: see `CONTENT-GUIDE.md` for how, and run `npm run check-content` to see what is done.

## Run it on your laptop

Double-click `Start AI Engineering Roadmap.bat`. It builds the app and opens http://localhost:4173. Close the window to stop it.

Or from a terminal in this folder:

```
npm install        (first time only)
npm run build
npm run preview -- --port 4173
```

### Why not `npm run dev`?

The folder name contains `#`, which Vite's development server can't read (Vite warns about this too). Building and previewing works fine, so use that. If you ever want the live-reload dev server, rename this folder without the `#`.

## What is in the sample

| Where | What |
|---|---|
| Generative AI > RAG evaluation | Lesson: why chunks overlap (all six exercise types) |
| Generative AI > Boss levels | Builder: support chatbot (RAG pipeline) |
| Machine learning > Boss levels | Detective: Case 7, the 99% model (data leakage) |
| Library | Sample glossary and two cheat sheets |

## Project layout

- `src/content/` all course content as plain data files (modules and topics, lessons, Builder challenges, Detective cases, glossary, cheat sheets)
- `src/components/Exercises.jsx` the six exercise types: choice, predict the output, fill the blank, write a snippet, arrange the lines, find and fix the bug. Answers are checked against prepared answers; the app never runs code.
- `src/screens/` one file per page
- `src/state.jsx` and `src/backup.js` progress, points, streak, badges, review schedule, and export/import
- `src/styles.css` the purple and teal theme (light and dark follow the device)

## Notes

- Progress is saved in the browser on each device. Move it with Settings > Move your progress (file or code).
- Installing on a phone as an app needs the app to be hosted over HTTPS. Nothing is published anywhere yet.
- `npm audit` lists 4 moderate warnings in build-time tools (via the PWA plugin). They are not part of the app that runs.
