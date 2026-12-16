# Writing the deck copy

The client reads this deck to choose a direction, so every slide either explains the brief back to them or helps them tell the directions apart. Copy comes from what the client and Crackwits already wrote (the strategy Keynote, the brief, the live sites), condensed, never invented.

## Where each slide's copy comes from

| Slide | Source | How to write it |
|---|---|---|
| Cover | The number of directions and the client name | Three short lines with the client wordmark as the middle line (e.g. "Three roads for / [wordmark] / [sub-brand]."). The lede says what the directions are for, in one or two sentences. |
| Disclaimer | Template | Keep the Crackwits text verbatim. It refers to the deck as a “site” or “interface”, never a “document”, and the “Kindly note…” line is bold except for the ™. |
| The brief | The UX/strategy overview in the source deck | Title: the site's positioning, two short lines. Lede: the overview condensed to three or four sentences. Four goals: a bold imperative plus one line each. Four stat chips: only figures the client gave (model count, markets, languages, persona count, a year founded). Never put a statistic on a chip without its context. A bare "96.5%" from a design-insight slide misleads. |
| Who it's for | Persona slides, if there are any | One row per persona: first name, role (and age for consumers), and the one thing they need from the site, in under eight words. Group B2C apart from B2B/B2G. If there are no personas, delete the slide. |
| Directions overview | Direction names and style words | One card per direction: numeral, name, two style words ("Cinematic · Personal"). |
| Each direction | The "directional approach" slide for that direction, plus the live site | Title: the site's own hero line, or the idea in two short lines. Style line: the same two words as the card. Lede: the directional approach condensed to three sentences. Three points: each names something a visitor can see on the live site (take them from its headings; see below). Three tags. |
| Side by side | The directions themselves | Four rows: Feels, Structure, Signature moment, "Choose it if [client] wants to…". One short phrase per cell. The lede says directions can be mixed, naming one feature from two of them. |
| Your pick | Template | Swap in the client's short name. |
| Next steps | Template | Choose and Launch stay, and step III is "Pave", never "Build" (client-approved word). Refine and Pave get one line each specific to the project (e.g. "Every page in English and Arabic, the configurator, and connected test-drive booking"). |

## Facts that need checking against the source

- **Direction names.** A source deck can name a direction differently on its divider and on its summary slides. Ask the designer which one to use. Don't pick one yourself.
- **Which URL is which direction.** Compare each site's hero with the mock-up slides in the source deck. When a URL doesn't match any direction's screens (a different language version of one site, say), ask before mapping it.
- **Numbers.** Every number on the brief slide must trace to a source the designer can name.

## Pulling points from a live site

List the site's headings, and use them so the points describe what's really there:

```js
// in a Playwright page, after load
[...document.querySelectorAll('h1,h2,h3,nav a')].map(e => e.tagName + ': ' + e.innerText.trim())
```

## Voice

Plain, confident, short. Sentences under about 25 words. No "elevate", "seamless", "unlock" or "cutting-edge". Name the real thing ("a configurator with seven official colours"), not the category ("rich interactive features"). British spelling matches the template (colour, favourite).
