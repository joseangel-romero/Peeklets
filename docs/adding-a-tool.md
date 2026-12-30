# Adding a tool

Peeklets is a single website. Each tool is a module with its own address, `/<id>/`, and uses the shared pieces.

## Steps

1. Add its entry in `src/site/tools.ts`, without `ready`, its mascot in `src/site/mascots.ts` and its colour in `src/site/mascots.css`.
2. Create the module from the template:

   ```bash
   npm run new <id>
   npm run dev
   ```

   This creates `src/tools/<id>/Tool.svelte` and the page `src/pages/[...lang]/<id>.astro`.
3. Build the tool in `src/tools/<id>/`. Logic goes in separate `.ts` files, with its tests in `src/tools/<id>/tests/`.
4. Add browser tests in `e2e/<id>.spec.ts`.
5. Replace the page of the template with `ToolPage`, which adds the questions and the data for search engines, and save its picture for shared links in `public/og/<id>.png` (1200 × 630).
6. To launch it, set `ready: true` in `src/site/tools.ts`. The home page wakes its mascot and links to it. Until then its page can be visited, but it is not linked, listed in the sitemap or indexed.
7. Describe it in the README, in the table and in its own section.

## Where things go

| Folder | Contents | May import from |
| --- | --- | --- |
| `src/tools/<id>/` | Everything specific to one tool | `ui`, `lib`, `site` |
| `src/ui/` | Shared components and styles: buttons, icons, menus | `lib` |
| `src/lib/` | Shared logic without interface: file readers, background jobs | Nothing |
| `src/site/` | Page layout, languages, mascots and the tool registry | `ui`, `lib` |
| `src/pages/` | Routes. They only assemble components | Everything |

**A tool never imports from another tool.** A test enforces this and the table above. If two tools need the same code, move it to `ui` or `lib`.

Available for reuse:

- `lib/files.ts`: reads text, PDF and Word files, and downloads files.
- `lib/pdf.ts`: opens PDF files with PDF.js, which is downloaded on first use, and rotates pages when saving. The rotation depends on one line that `integrations/pdf-worker.mjs` changes in PDF.js; the build stops if an update moves it.
- `lib/csv.ts`: writes CSV files.
- `lib/sequence.ts`: finds what two lists have in common, to compare them.
- `lib/latest-job.ts`: runs jobs in a Web Worker, with cancellation and a time limit.
- `site/ToolPage.astro`: the finished page of a tool, with its heading, mascot, squared paper and questions. It brings `ui/sheet.css`, with the sheet, bar, empty state and footer. With `fills`, for tools with texts or tables, the tool takes the height of the window, its bottom edge can be dragged and a button expands it. The height is in `--tall` on screens wider than 700 px. A result that is as tall as its content, and scrolls with the page, is marked with `data-flows`. With `nav`, it links the pages of a tool that has several.
- `ui/sheet.css` also has the area for dropping a file (`.drop`), the outline while dragging (`.over`) and a short message (`.toast`).
- `lib/pixels.ts`: detects browsers that return false pixels to prevent tracking.
- `ui/CompareSlider.svelte`: two images with a divider to drag.
- `ui/Icon.svelte`, `ui/Menu.svelte` and the classes in `ui/global.css`: `.btn`, `.btn.line`, `.btn.primary`, `.btn.icon`, `.seg`, `.check`.

## Requirements

- One tool, one task.
- It runs in the browser, with no account and no uploads. The Content Security Policy in `astro.config.mjs` blocks connections to other servers and must not be relaxed.
- An example button shows a result without needing a file.
- The interface is available in English, Spanish and French. A missing translation fails the type check.
- Code, comments, tests, commit messages and documentation are written in English.
- It supports light and dark themes, keyboard use, and screens from 360 px wide.
- Large libraries are loaded with `import()` when needed, not when the page opens.
- Browser storage keys start with `peeklets:<id>:`.
- If it uses WebAssembly, its page passes `wasm` to `ToolPage` or `Base`. Other pages are not affected.
- Offline use is automatic: each visitor stores only the sections they open. Files over 250 KB, or 1 MB for WebAssembly, are stored the first time they are used, so the tool must explain when one is missing.
- Files in `models/` are left out of the offline storage, and the tool that uses them stores them itself. `integrations/speech-model.mjs` downloads the one of Squawk while building and checks its content.
- The build collects the licences of the npm packages. If a package contains other libraries without their notices, add them to `integrations/embedded.txt`.
- If it stores new data, describe it in `src/site/privacy.ts`.

## Mascots

Mascots are drawn in `src/site/mascots.ts` and animated in `src/site/mascots.css`.

| Mood | When |
| --- | --- |
| `idle` | Waiting |
| `work` | A task is running |
| `done` | The task finished |
| `oops` | Something failed |
| `sleep` | The tool is not available yet |

Change it with `setMood` from `site/mascots.ts`. The mascot accompanies the written message and never replaces it.
