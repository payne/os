# CLAUDE.md

This repo holds OpenShift notes and EX280 (Red Hat Certified OpenShift Administrator) exam prep as Markdown, served on GitHub Pages via `index.html`.

## Required: log every interaction

**Every interaction with Claude in this folder must be appended to `claude-log.md`.** This applies to every session, now and in the future.

For each user request, append an entry at the **bottom** of `claude-log.md` in this format:

```markdown
## YYYY-MM-DD — <short title>

### Prompt
> the user's prompt, verbatim (quote every line)

### Response
- concise summary of what Claude answered or did
- files created / changed
```

- Use an `##` heading per entry (the site renders each `##` as a card).
- Do the logging as part of the same turn, before finishing.
- Never rewrite or delete earlier entries.

## Repo layout

| File | Purpose |
|------|---------|
| `index.html` | GitHub Pages site. Loads the Markdown files with `fetch()` and renders them (marked.js from CDN). |
| `bookmarks.md` | One Markdown table: `Title \| URL \| Category \| Tags \| Added \| Notes`. Tags are comma-separated, Added is `YYYY-MM-DD`. Keep it a single table. |
| `concepts.md` | Major concepts. `##` = exam domain, `###` = a concept. |
| `commands.md` | Commands to practice. `##` = exam domain, `###` = a task, followed by a fenced `bash`/`yaml` block. |
| `concepts-quiz.md` / `commands-quiz.md` | Quizzes shown under the Concepts and Commands tabs (`#concepts/quiz`, `#commands/quiz`). `##` = domain, `###` = question; options `- [ ]` wrong / `- [x]` right (several `[x]` = select all); `- [=] cmd` = an accepted typed answer (one line per form). Every question's first line is `Added: <ISO 8601 date-time with offset>` (e.g. `Added: 2026-12-06T19:54:51-06:00`); **always add one, set to the current time, when writing a new question**, and never change it on existing questions. Text after the options is the explanation. Graded in the browser; progress saved in `localStorage` key `quiz:<doc id>`, answer history (every Check / Count as correct) in `quiz-history:<doc id>`; **Export JSON** downloads both. Random quizzes live at `#<doc id>/quiz/r/<code>`, where `<code>` is the chosen questions in order, 3 base64url characters each (top 18 bits of the FNV-1a hash of the id `<section slug>--<question slug>`), no separators; if a picked question's 3 characters clash with another question's, the link falls back to the older format (full base36 hashes joined by `.`), which still opens. Answers for them are stored under `quiz:<doc id>:r:<hash of code>`. Each question also has its own page at `#<doc id>/quiz/q/<section slug>--<question slug>` (the 🔗 `file:line` link on every question), showing the source file, line number, GitHub view/edit links and the raw Markdown so a bad question is easy to find and fix; answers there count toward the full quiz. Renaming a `##` or `###` heading changes the question's id, which drops its saved answers and breaks shared random-quiz and single-question links that include it, so avoid renaming. Linked to its doc by the `quiz:` field in `DOCS`. |
| `practice-exams.md` | Practice-exam information page (`#exams`, ☰ menu): how the three exams differ, practice clusters, and free / paid practice exams elsewhere on the Internet. `##` sections with tables; no `###` cards. |
| `where-to-practice.md` | "Where to practice" page (`#practice`, ☰ menu): setting up OpenShift Local (CRC) for the practice exams, and other free and paid practice clusters with estimated prices. `##` sections with tables and paragraphs; no `###` cards. |
| `practice-exam-1.md` … `practice-exam-3.md` | Hands-on EX280-style practice exams (`#exam1`–`#exam3`, ☰ menu): 1 Foundations (17 tasks, 3 h), 2 Applications and Networking (15, 3 h), 3 Troubleshooting and Operations (15, 2 h; its setup script breaks a project). `##` = a task (headings starting `Task` get a **Done** checkbox), its body = the requirements, `###` = `Solution` / `Verify` cards (collapsed). Other `##` sections (Before you start, After the exam) have no checkbox. The countdown length is `hours` in `DOCS`; the timer and Done boxes are saved in `localStorage` key `exam:<doc id>`. If an exam's task list changes, update the table in `practice-exams.md`. |
| `claude-log.md` | Interaction log (see above). |
| `log.md` | Log written by people, not agents. **Claude must never add or edit entries here.** Shown under the `Log` tab. |
| `sw.js` / `manifest.webmanifest` / `icons/` | PWA: installable, works offline. `sw.js` is network-first (falls back to the cache when offline or after 4 s) and caches every GET; its `PRECACHE` list holds every Markdown file, so **add new `.md` docs to `PRECACHE` too**. Bump `VERSION` to drop old caches. The page checks for a newer commit (GitHub API) on load, when back online, when the tab regains focus and every 15 min, and shows a Reload toast. |
| `.nojekyll` | Stops GitHub Pages' Jekyll from converting `.md` to `.html`, so `fetch('x.md')` works. Do not delete. |

## Conventions

- Keep the `##` / `###` heading structure: `index.html` splits documents on those headings to build cards, search, and the open-in-new-tab links.
- To add a new Markdown document to the site, add it to the `DOCS` object near the top of the script in `index.html`, and to `PRECACHE` in `sw.js` so it works offline.
- Docs with `menu: true` in `DOCS` are listed in the ☰ hamburger menu (left of the brand) instead of the tab bar.
- Clicking the commit hash in the header opens a menu: view commit, **Full reload** (re-downloads everything into the offline cache), **Floating header** toggle (`localStorage.floatingHeader` = `on`/`off`), **Check for updates**.
- Local preview: `python -m http.server 8000`, then open http://localhost:8000 (`fetch` doesn't work from `file://`).
