# Peeklets

[![Licence: GPL v3](https://img.shields.io/badge/licence-GPL--3.0-blue.svg)](LICENSE)

Peeklets is a website of small tools for everyday files. Each tool does a single thing and runs entirely in the browser: files are processed on the user's device, no account is required, and nothing is uploaded.

**Website:** <https://joseangel-romero.github.io/Peeklets/>

![The Peeklets home page, with nine mascots peeking over a coloured bar](public/og/home.png)

## Contents

- [Tools](#tools)
- [Privacy and security](#privacy-and-security)
- [Development](#development)
- [Architecture](#architecture)
- [Adding a tool](#adding-a-tool)
- [Deployment](#deployment)
- [Automated checks](#automated-checks)
- [Contributing](#contributing)
- [Licence](#licence)

## Tools

| Tool | Purpose | Status |
| --- | --- | --- |
| Diffalyze | Compares texts, images, PDF and Word documents | Available |
| Puff | Shrinks, converts and cleans images | Available |
| Quirk | Creates and reads QR codes | Available |
| Hoot | Finds a meeting time across countries | Available |
| Braces | Tidies, checks and converts JSON | Available |
| Comb | Repairs CSV files | Available |
| Sheaf | Joins, splits, sorts and rotates PDF pages | Available |
| [Blot](docs/tools/blot.md) | Hides personal data in texts, screenshots and PDFs | Planned |
| [Squawk](docs/tools/squawk.md) | Turns audio into text | Planned |

The home page suggests the right tool for what the user has at hand, or for a file dropped on the page. Only the name and type of the file are checked.

Tools with texts, tables or pictures take the height of the window. Their bottom edge can be dragged, and a button expands them until nothing else is shown.

The site is available in English, Spanish and French, in light and dark themes, and works offline for the sections already visited.

### Diffalyze

- Side-by-side and unified views, with changes highlighted by word or character.
- Detection of moved lines, and options to ignore whitespace, letter case, blank lines or a pattern.
- Merging, line editing, undo and redo, search and syntax highlighting.
- Image comparison with slider, overlay, pixel difference and side-by-side modes.
- Share links that contain both texts, and export to `.patch`, HTML and PDF.

| Item | Limit |
| --- | --- |
| File size | 25 MB for text and documents |
| Image size | 25 megapixels |
| Share link | 32,000 characters |
| History | 30 most recent comparisons |

Scanned PDFs without selectable text and legacy `.doc` files are not supported. Document comparison covers text only.

### Puff

- Several images at once, dropped, chosen or pasted.
- Conversion between JPEG, PNG, WebP and AVIF, with a quality setting, and a maximum width and height.
- Removal of the location and all other metadata, with the orientation of the photo applied first.
- File size before and after, and a slider to compare the quality.
- Download of one image, or of all of them in a ZIP file.

When the format and size stay the same and encoding again would not make a JPEG, PNG or WebP file smaller, Puff removes the metadata and leaves the pixels untouched.

| Item | Limit |
| --- | --- |
| Image size | 64 megapixels |
| Conversion time | 5 minutes per image |

The AVIF encoder is downloaded the first time it is used, and works offline from then on. HEIC and animated images are not supported. Colours are converted to sRGB when an image is encoded again.

### Quirk

- QR codes for links, text, Wi-Fi networks and contacts. They hold the content itself, so they never expire or pass through a redirection service.
- Colours and a logo of your choice.
- Every code is read back before it can be downloaded, with a warning when phones may struggle with it.
- Export to PNG and SVG.
- Reading of one or more codes from an image, dropped, chosen or pasted. The full address is shown, with warnings about some common tricks, and nothing opens on its own.

| Item | Limit |
| --- | --- |
| Content of a new code | About 2,300 characters, or 1,270 with a logo; fewer with accents or emoji |
| Codes read from an image | 20 |

The check simulates a small, blurred picture of the code; it does not replace a test with a phone before printing. Codes lighter than their background can be read, but not created. Live video and barcodes are not supported.

### Hoot

- Search by city or country in the three languages, with more than 200 cities and the other time zones that the browser knows.
- The hours of each city side by side, with working hours, nights and days off marked.
- The working hours that everyone shares or, when there are none, the most reasonable time.
- Links that contain the meeting, and a calendar file (`.ics`).

Times are always calculated for the chosen date, so they are right when some countries have changed their clocks and others have not. The clock change rules come from the browser.

| Item | Limit |
| --- | --- |
| Cities | 12 |
| Start time | Every 30 minutes |

Working hours are the same for every city. Public holidays are not taken into account.

### Braces

- Formatted and minified JSON, with a choice of indent and sorted keys, and a tree to explore it.
- The first mistake explained in plain words, with its line and column.
- Numbers and texts are kept as written, including long numbers that other tools round. Repeated keys are pointed out.
- Comparison of two documents regardless of key order.
- Conversion of a list to CSV, with a column for each value inside its items. Cells that a spreadsheet would run as a formula are neutralised.

| Item | Limit |
| --- | --- |
| File size | 25 MB; over 200,000 characters, the text is shown but not edited |
| Depth | 500 levels |

JSON with comments and JSON Lines are explained as mistakes, not converted. Mistakes are not corrected automatically.

### Comb

- Detection of the separator, the encoding and a title above the table, all of which can be changed.
- Repair of broken accents, extra spaces, and empty rows and columns.
- Removal of repeated rows, comparing the whole row or one column.
- Dates unified in one format. When 03/04 may be March or April, Comb asks.
- Columns can be left out, renamed and moved.
- Every repair can be previewed and undone, and none is applied on its own.
- Values are kept as text, so codes keep their leading zeros. When saving, cells that a spreadsheet would run as a formula are neutralised, unless the option is turned off.

A stray quote does not swallow the rows that follow, as it does in many readers: it is kept as text and pointed out.

| Item | Limit |
| --- | --- |
| File size | 25 MB |
| Table on screen | 400,000 rows and 100 columns; the saved file has them all |

Excel files are not supported, and single cells cannot be edited.

### Sheaf

- Pages from one or more PDF files, moved by dragging them, with the keyboard or with buttons.
- Rotation and removal of pages, with undo and redo.
- Download of everything in one PDF, of the selected pages, or of a ZIP file with a PDF every few pages.
- Pages are copied as they are, with their bookmarks, links and forms. Nothing is compressed again.
- Protected files open with their password. The new PDF keeps it when all the pages come from that file, and has none when it joins several.

Every new PDF is opened again before it is downloaded, to check that no page is missing. Sheaf warns when a file is digitally signed, because any change makes the signature invalid, and when its author limited the changes.

| Item | Limit |
| --- | --- |
| Size of the files | 300 MB in total |

The PDF reader is downloaded the first time it is used, and works offline from then on. Forms made only for Adobe Reader (XFA) are not supported, and the content of a page cannot be edited.

## Privacy and security

- Files are not uploaded. A Content Security Policy restricts every page to its own origin.
- There are no cookies, analytics or third-party requests.
- Settings and history are kept in the browser. History can be disabled or deleted.
- Share links carry the content in the URL fragment, which browsers do not send to the server. Anyone with the link can read it.

## Development

Requires Node.js 22.23.4 or later.

```bash
git clone https://github.com/joseangel-romero/Peeklets.git
cd Peeklets
npm install
npm run dev
```

The development server runs at `http://localhost:4321/Peeklets/`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run new <id>` | Add a tool from the template |
| `npm run check` | Check types and components |
| `npm test` | Run the unit tests |
| `npm run build` | Build the site into `dist/` |
| `npm run preview` | Serve the built site |
| `npm run test:e2e` | Run the browser tests against the built site |

The browser tests need a built site (`npm run build`) and three browsers, installed once with `npx playwright install chromium firefox webkit`. They use port 4321, so stop the development server first.

## Architecture

Peeklets is a single static site generated with [Astro](https://astro.build). The tools are [Svelte](https://svelte.dev) components written in TypeScript, and heavy work runs in Web Workers. Each page downloads only the code it uses, so adding a tool does not slow down the others.

| Path | Contents |
| --- | --- |
| `src/pages/` | Routes; they only assemble components |
| `src/tools/<id>/` | Everything specific to one tool |
| `src/ui/` | Shared components and styles |
| `src/lib/` | Shared logic: file readers and background jobs |
| `src/site/` | Page layout, languages, mascots and the tool registry |
| `src/home/` | Home page |
| `integrations/` | Offline support, third-party notices and PDF character maps |
| `templates/tool/` | Template used by `npm run new` |
| `docs/` | Development guide and a brief for each planned tool |
| `tests/`, `e2e/` | Unit and browser tests; each tool keeps its own unit tests |

A tool never imports from another tool, and a test enforces it. Code needed by two tools moves to `src/ui/` or `src/lib/`.

## Adding a tool

`npm run new <id>` creates a planned tool from the template, and `ready: true` in `src/site/tools.ts` launches it.

The [development guide](docs/adding-a-tool.md) explains each step, the shared pieces and the requirements every tool must meet.

## Deployment

Every push to `main` runs the checks and tests, builds the site and publishes it to GitHub Pages. This requires **Settings > Pages > Source** to be set to **GitHub Actions**.

Canonical links and the sitemap use the address configured in GitHub Pages, so a custom domain needs no code changes. For any other host, set the address when building:

```bash
SITE_URL=https://example.com BASE_PATH=/ npm run build
```

## Automated checks

- **Dependabot** proposes dependency updates every week, and security fixes as soon as they are available. Each proposal must pass the tests.
- **CodeQL** looks for security problems in the TypeScript and JavaScript files and in the workflows, on every change and once a week. It does not read `.svelte` or `.astro` files.
- **Secret scanning** blocks pushes that contain known types of passwords or keys.

## Contributing

Report problems and propose changes through [GitHub Issues](https://github.com/joseangel-romero/Peeklets/issues). For a new tool, open an issue before writing code.

Before opening a pull request, run:

```bash
npm run check
npm test
npm run build
npm run test:e2e
```

Tools must work without a server, an account or third-party requests. The interface is translated into every language of the site; code, comments and documentation are written in English.

## Licence

Peeklets is distributed under the [GNU General Public License v3.0](LICENSE).

It relies on [highlight.js](https://highlightjs.org), [PDF.js](https://mozilla.github.io/pdf.js/), [Mammoth](https://github.com/mwilliamson/mammoth.js), [pixelmatch](https://github.com/mapbox/pixelmatch), [jSquash](https://github.com/jamsinclair/jSquash), [client-zip](https://github.com/Touffy/client-zip), [uqr](https://github.com/unjs/uqr) and [zxing-wasm](https://github.com/Sec-ant/zxing-wasm), and uses the Mona Sans and JetBrains Mono typefaces. Each is subject to its own licence; the build collects the full notices in `licenses.txt`.
