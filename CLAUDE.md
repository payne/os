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
| `concepts-quiz.md` / `commands-quiz.md` | Quizzes shown under the Concepts and Commands tabs (`#concepts/quiz`, `#commands/quiz`). `##` = domain, `###` = question; options `- [ ]` wrong / `- [x]` right (several `[x]` = select all); `- [=] cmd` = an accepted typed answer (one line per form). Text after the options is the explanation. Graded in the browser; progress saved in `localStorage` key `quiz:<doc id>`. Linked to its doc by the `quiz:` field in `DOCS`. |
| `claude-log.md` | Interaction log (see above). |
| `log.md` | Log written by people, not agents. **Claude must never add or edit entries here.** Shown under the `Log` tab. |
| `.nojekyll` | Stops GitHub Pages' Jekyll from converting `.md` to `.html`, so `fetch('x.md')` works. Do not delete. |

## Conventions

- Keep the `##` / `###` heading structure: `index.html` splits documents on those headings to build cards, search, and the open-in-new-tab links.
- To add a new Markdown document to the site, add it to the `DOCS` object near the top of the script in `index.html`.
- Local preview: `python -m http.server 8000`, then open http://localhost:8000 (`fetch` doesn't work from `file://`).
