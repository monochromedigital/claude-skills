---
name: "crackwits-directions-deck"
description: Build the Crackwits "website directions" presentation for a client, an interactive, Crackwits-branded web deck that walks the client through two or more live website directions (screenshots, overviews, side-by-side comparison) and collects their ratings and a favourite, then publish it to Crackwits staging. Use whenever a Crackwits designer wants to present website directions, design routes, concepts or options to a client as an interactive link, says "like the HUETECH deck" or "the directions presentation", or hands over direction URLs plus a strategy Keynote/PDF to turn into a presentation, even if they don't say "deck". Internal Crackwits skill.
metadata:
  requires: "binary:node --version; binary:git --version; binary:swift --version"
---

# Crackwits website directions deck

Internal Crackwits skill. It produces a single-link presentation that a client opens in a browser. The deck is branded Crackwits throughout and carries the client's content: the brief, who the site is for, one slide per website direction with real screenshots and a link to the live site, a comparison, a voting slide and next steps. Votes are saved on the staging server and read on a private results page.

The template in `assets/template/` is complete and tested. The work for each client is: gather the material, take screenshots, write the copy into the placeholders, choose the background, check, and publish.

## What to ask for

Get these from the designer before building. Ask in one message for anything missing:

1. **Client name**, and a short form for running copy (e.g. "JETOUR GAIA" and "GAIA").
2. **One live URL per direction**, in presentation order. Two to four directions fit the layouts.
3. **The source deck** (Keynote or PDF) with the strategy overview, any personas, and a "directional approach" write-up per direction. This is where the copy comes from.
4. **The client logo folder.** You need a white (light-on-dark) wordmark PNG, tightly cropped.
5. **Project name** for the web address (e.g. `acme-directions`). Suggest `<client>-directions` and confirm it.

## Build

### 1. Start the deck

```bash
bash <skill-dir>/scripts/new-deck.sh <project-folder>/presentation <project-name>
```

This copies the template, fills in the project name, year and cache version, and lists the placeholders still to fill. Copy the client's white wordmark into the new deck as `./assets/img/client-wordmark-white.png`, and put its pixel size into `{{LOGO_W}}`/`{{LOGO_H}}`. `sips -g pixelWidth -g pixelHeight <file>` reads it.

### 2. Read the source deck

For a Keynote, export it to PDF first, then extract text and page thumbnails:

```bash
bash <skill-dir>/scripts/keynote-to-pdf.sh "<deck>.key" <scratch>/deck.pdf
swift <skill-dir>/scripts/pdf-extract.swift <scratch>/deck.pdf <scratch>/pages
```

`pages/text.txt` has every slide's text, page by page. Look at the thumbnails of the direction mock-up slides and the summary slides too, because they show which live URL belongs to which direction. Large Keynotes take a minute or two to export.

**Check before writing.** Confirm with the designer if:
- a direction has two different names in the deck
- a URL's design doesn't match any direction's mock-ups
- a direction has no URL yet

Wrong names or mismatched URLs are the mistakes the client notices first.

### 3. Screenshots

Install Playwright in a scratch folder once per session, then capture every direction:

```bash
mkdir -p <scratch>/shots && cd <scratch>/shots && npm init -y >/dev/null && npm i playwright@1.48.2
npx playwright install chromium        # only if no Chromium is cached yet
cp <skill-dir>/scripts/shoot.mjs <skill-dir>/scripts/check.mjs .
node shoot.mjs <project-folder>/presentation/assets/shots d1=<url> d2=<url> d3=<url>
```

Each direction gets six desktop screens and two mobile screens. Look at a few: a screen caught mid-transition, or on a blank WebGL canvas, should be retaken or swapped for a better scroll position. If a direction has no live URL yet, `scripts/pdf-crop.swift` can lift stand-in screens from the mock-up slides (crop box in thumbnail coordinates). Mark the slide with a `review-note` paragraph until the real site exists.

### 4. Fill in the copy

Follow `references/copy.md` for where each slide's words come from and the house voice. The template has one example of each repeating block (the direction card, the direction slide, the comparison column, the recap row, the favourite option). Duplicate them per direction: `d1`, `d2`, `d3`, with numerals I, II, III. Then:

- `deck.json`: the client name and each direction's id, numeral and name. The server and results page read the direction list from here, so it must match the slides.
- Delete the "Who it's for" slide if there are no personas, and renumber the "Step" eyebrows.
- Set `data-marker` and `data-level` on every slide for the chosen background.

### 5. Choose the background

Follow `references/field.md`. Pick the pixel or terrain field, or write a new one that suits the client, keep only that script in `js/`, and point the `{{FIELD_SCRIPT}}` tag at it.

### 6. Check

```bash
cd <project-folder>/presentation && RESULTS_KEY=test DATA_DIR=<scratch>/votes PORT=5191 node server.js &
cd <scratch>/shots && node check.mjs http://localhost:5191/ <scratch>/check
```

`check.mjs` has to report no errors and no leftover placeholders. Look at every slide image: text clear of the background, columns aligned, screenshots loading, no paragraph ending on a single word (bind the last two words of fixed sentences with `&nbsp;`), and the side rail clear of the header and pager. Then test a vote:

```bash
curl -s -X POST localhost:5191/api/vote -H 'content-type: application/json' -d '{"voter":"test-voter-1","ratings":{"d1":4},"favourite":"d1"}'
curl -s localhost:5191/api/results -H 'x-results-key: test'
```

Stop the server afterwards.

### 7. Hand over, then publish

Tell the designer what's in the deck. List anything you drafted rather than took from a source (goals, stat chips, next steps), so they can check it. Publish only when they ask, following `references/publishing.md`. It covers the push, the DNS workaround, confirming the site is live, the empty-commit fix when no app appears, and the two Dokploy settings ratings need (`DATA_DIR` on a persistent volume, and `RESULTS_KEY`).

## What the deck does

- Navigation: arrows, space, scroll (one slide per gesture), swipe, `#slide-id` links. `f` toggles full screen. `[` and `]` cycle screenshots. Clicking a screenshot enlarges it.
- Ratings: 1–5 per direction, by click or by keys `1`–`5` on a direction slide, plus a favourite and a comment. One anonymous record per browser, and resending replaces it.
- Results: `results.html#<RESULTS_KEY>` shows averages, the distribution, favourites and every comment.
- Under 900 px wide, the deck becomes a plain scrolling page.
- `?review` shows `review-note` paragraphs, for drafts.
