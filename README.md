# OpenShift EX280 Notes

Study notes for the **Red Hat Certified OpenShift Administrator (EX280)** exam, published with GitHub Pages.

| File | What's in it |
|------|--------------|
| [bookmarks.md](bookmarks.md) | Useful links (one Markdown table — filterable/sortable on the site) |
| [concepts.md](concepts.md) | Major concepts, by exam domain |
| [commands.md](commands.md) | `oc` / `helm` / YAML to know and practice |
| [concepts-quiz.md](concepts-quiz.md) | Quiz on the concepts (Concepts tab → Quiz) |
| [commands-quiz.md](commands-quiz.md) | Quiz on the commands, incl. type-the-command questions (Commands tab → Quiz) |
| [claude-log.md](claude-log.md) | Log of every interaction with Claude in this repo |
| [index.html](index.html) | The site: renders the files above with search, filters and open-in-new-tab links |
| [sw.js](sw.js), [manifest.webmanifest](manifest.webmanifest), [icons/](icons/) | Makes the site an installable PWA that works offline |

## Publish on GitHub Pages

Settings → Pages → *Deploy from a branch* → `main` / `(root)`.
`.nojekyll` keeps the `.md` files served as-is so the page can `fetch()` them.

## Preview locally

```bash
python -m http.server 8000   # then open http://localhost:8000
```
