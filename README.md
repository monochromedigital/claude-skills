# Monochrome skills

Private Claude Code plugin with Monochrome Digital's full skill library: 142 skills, one folder each under `skills/`.

**Keep this repo private.** It holds third-party skills (Shopify, SEO, marketing, design) and one client skill (`crackwits-directions-deck`).

## Install on a machine (once)

```
claude plugin marketplace add monochromedigital/claude-skills
claude plugin install monochrome-skills@monochrome
```

The machine needs GitHub access to this private repo (`gh auth login` or a git credential helper). The skills then work in every project. Their full names look like `monochrome-skills:seo`. You can also just describe the task and Claude picks the skill.

To get new versions:

```
claude plugin marketplace update monochrome
claude plugin update monochrome-skills@monochrome
```

## Use in a repo (and in cloud sessions)

Add this to the repo's `.claude/settings.json` and commit it. Anyone who opens the repo in Claude Code is asked to install the plugin:

```json
{
  "extraKnownMarketplaces": {
    "monochrome": { "source": { "source": "github", "repo": "monochromedigital/claude-skills" } }
  },
  "enabledPlugins": { "monochrome-skills@monochrome": true }
}
```

## SEO skill: one-time setup per machine

The `seo` skills use a Python environment and Chromium. These are not stored in git. In Claude Code, run:

```
/seo setup
```

`/seo doctor` checks readiness. The environment lives outside the repo (macOS: `~/Library/Application Support/claude-seo`). Needs Python 3.10+.

## Updating the library

`~/.claude/skills` on the main Mac is the source. To publish changes:

```
cd ~/claude-skills
git pull
scripts/sync.sh
git add -A && git commit -m "Sync skills" && git push
```

`scripts/sync.sh` copies the skills without caches, virtualenvs, browsers or secrets. It rewrites the SEO skills' `$HOME/.claude/skills/seo` paths to `${CLAUDE_SKILL_DIR}`, so they work from the plugin folder. It stops if any file is over GitHub's 50 MB limit. Bump `version` in `.claude-plugin/plugin.json` so machines see the update.

On the Mac itself, either keep using `~/.claude/skills` and skip the plugin there, or install the plugin and move `~/.claude/skills` elsewhere. Having both shows every skill twice.

## Skills by area

**Design and UI:** `algorithmic-art`, `anatomy`, `apple-design`, `atomic-design`, `banner-design`, `brand`, `break-ui`, `canvas-design`, `cutaway`, `design-pro`, `design-system`, `emil-design-eng`, `image`, `impeccable`, `mobile-native`, `pick-ui-library`, `prototype`, `site-architecture`, `site-check`, `slides`, `taste-skill`, `threejs-scene`, `ui-styling`, `ui-ux-pro-max`, `video`, `write-swift`

**Animation and motion:** `animate`, `animate-expo`, `animation-performance`, `animation-vocabulary`, `ask-sonner`, `find-animation-opportunities`, `improve-animations`, `remove-animations`, `review-animations`, `scroll-craft`, `scroll-film`

**SEO and search:** `ai-seo`, `aso`, `directory-submissions`, `marketing-seo-audit`, `programmatic-seo`, `schema`, `seo`, `seo-ahrefs`, `seo-audit`, `seo-backlinks`, `seo-bing`, `seo-cluster`, `seo-competitor-pages`, `seo-content`, `seo-content-brief`, `seo-dataforseo`, `seo-drift`, `seo-ecommerce`, `seo-firecrawl`, `seo-flow`, `seo-geo`, `seo-google`, `seo-hreflang`, `seo-image-gen`, `seo-images`, `seo-local`, `seo-maps`, `seo-page`, `seo-plan`, `seo-profound`, `seo-programmatic`, `seo-schema`, `seo-seranking`, `seo-sitemap`, `seo-sxo`, `seo-technical`, `seo-unlighthouse`

**Marketing, growth and sales:** `ab-testing`, `ad-creative`, `ads`, `analytics`, `attribution`, `churn-prevention`, `co-marketing`, `cold-email`, `community-marketing`, `competitors`, `content-humanizer`, `content-strategy`, `copy-editing`, `copywriting`, `cro`, `customer-research`, `emails`, `free-tools`, `influencer-marketing`, `launch`, `lead-magnets`, `marketing-council`, `marketing-ideas`, `marketing-loops`, `marketing-plan`, `marketing-psychology`, `offers`, `onboarding`, `paywalls`, `popups`, `pricing`, `product-marketing`, `prospecting`, `public-relations`, `referrals`, `revops`, `sales-enablement`, `signup`, `sms`, `social`

**Shopify:** `shopify-admin`, `shopify-app-store-review`, `shopify-custom-data`, `shopify-customer`, `shopify-dev`, `shopify-functions`, `shopify-hydrogen`, `shopify-liquid`, `shopify-onboarding-dev`, `shopify-onboarding-merchant`, `shopify-partner`, `shopify-payments-apps`, `shopify-polaris-admin-extensions`, `shopify-polaris-app-home`, `shopify-polaris-checkout-extensions`, `shopify-polaris-customer-account-extensions`, `shopify-pos-ui`, `shopify-shopifyql`, `shopify-storefront-graphql`, `shopify-use-shopify-cli`, `ucp`

**Studio and workflow:** `cloud-env-tracking`, `competitor-profiling`, `crackwits-directions-deck`, `linear-feature-labels`, `linear-ticket-writing-mono`, `skill-inspector`, `task-observer`
