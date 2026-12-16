# Website directions deck · Crackwits

Built with the `crackwits-directions-deck` skill. Run `RESULTS_KEY=<key> node server.js` and open http://localhost:3000.

- `index.html`: all slide copy. `deck.json`: client name and the direction list (ids, numerals, names), read by the server and the results page.
- `js/deck.js`: navigation, rail, screenshot stages, ratings. `js/field-*.js`: the background.
- `assets/shots/dN-desktop-1..6.jpg` (1920×1200) and `dN-mobile-1..2.jpg` (780×1688). Replace a file with the same name to swap a screenshot.
- Votes: `DATA_DIR/votes/<browser id>.json` (default `./data`). On staging, `DATA_DIR` must be on a persistent volume.
- Results: `/results.html#<RESULTS_KEY>`.
- Keys: `→` `space` `scroll` next, `←` back, `[` `]` screenshots, `1`–`5` rate, `f` full screen. `?review` shows draft notes.
