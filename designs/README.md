# Designs

Tutr can be shown in more than one design. Every design is the same app: the same features, the same library and
data, the same hub. Only the user experience, interface and look differ.

| Design | Folder | The idea |
|---|---|---|
| **Classic** | `static/` | The original Tutr. |
| **Yellow Room** | `designs/yellow-room/` | You study in a chip-fab lithography bay lit by amber light. Courses are silicon wafers and decks are dies. Colour exists only where white light falls: on the slide, and on whatever the tutor is showing you. |
| **Segno** | `designs/segno/` | The semester engraved as a performance score. Each course is a stave running to its exam's fermata, saved mistakes come back as repeats, and in Voice mode the spoken line is set under the slide like lyrics under a vocal line. |
| **Lemma** | `designs/lemma/` | Understanding built like a geometric proof. The next exam is a figure computed from your own progress, the tutor constructs its drawings with ruler and compass, and an answer closes with the slides it rests on. |

Each design folder has a `DESIGN.md` (the design: its world, every screen, its visual and motion system) and a
`BUILD-NOTES.md` (how it was built and anything that differs from the plan).

## Choosing a design

`start.bat` asks how to open Tutr (this computer, Wi-Fi, or a Cloudflare link), then which design. Enter keeps the
design used last time. Only the chosen design is served, so the others cost nothing.

From a terminal: `python server.py --design <folder name>` (for example `--design segno`). Without `--design`, or with
an unknown name, Tutr shows Classic. `python server.py --design ask` shows the list.

## How a design is served

A design folder holds its own `index.html`, scripts, styles and fonts. Any file it doesn't have is served from
`static/`, so the vendor libraries (`vendor/`: KaTeX, marked, mermaid, the QR code) are shared. The hub, the API and
the library format are the same for every design. A design never writes anything new to the library.

`design.json` in each folder gives the design's name and one-line description for the launcher, the two colours the
end-to-end tests check exactly (the page background in light and dark, and the tab icon's colour), and the known
defects of Classic that the design fixes (`fixes`; see `docs/functional-spec/README.md`, "Known defects").

## Testing a design

The end-to-end suite runs against any design (from `tests/e2e`):

```
TUTR_DESIGN=segno npx playwright test                 # Git Bash
$env:TUTR_DESIGN='segno'; npx playwright test         # PowerShell
```

Every workflow test is the same for every design. Each design's results and report go to
`tests/e2e/.runs/design-<name>/`, so several designs can be tested at the same time.

## Adding a design

Make `designs/<name>/` (lowercase letters, digits and hyphens) with an `index.html` and a `design.json`. Start from a
copy of `static/`'s `index.html`, `app.js`, `style.css`, `visuals.js`, `drafts.js` and `pcm-worklet.js`, change what
the design changes, and run the suite against it until it passes.
