# Publishing to Crackwits staging

Directions decks go only to Crackwits staging, never to Vercel, Netlify or any other host, and never to GitHub. Pushing `main` to Crackwits Git is the whole deploy: an app is created for the repo and the site goes live at `https://<project-name>.crackwitsmailer.com`.

## Push

From the deck folder:

```bash
npm run build                    # the template's build is a no-op; it confirms package.json is sound
git init -b main                 # only if not already a repo
git add -A
git commit -m "<Client> website directions deck"
git remote add origin https://git.crackwitsmailer.com/design-eng/<project-name>.git
git push -u origin main
git status -sb                   # must show main...origin/main with no "ahead"
```

Project name: lowercase letters, numbers and hyphens, for example `<client>-directions`. It becomes the web address, so avoid `dashboard`, `git`, `www`, `mail`, `api`, `admin`, `app`, `traefik`, `dokploy`, `staging` and `status`.

If the browser opens a Crackwits Git sign-in page, ask the designer to sign in and click Authorize.

## If the push resets

On some mobile networks, DNS sends `git.crackwitsmailer.com` to an address that resets every connection. Pin the Cloudflare answer for this repo only, then push again:

```bash
git config http.curloptResolve "git.crackwitsmailer.com:443:$(dig +short @1.1.1.1 git.crackwitsmailer.com | head -1)"
```

## Confirm it's live

Poll the site for about 5 minutes after the push:

```bash
for i in $(seq 1 30); do c=$(curl -s -o /dev/null -w "%{http_code}" https://<project-name>.crackwitsmailer.com/); echo "$(date +%T) $c"; [ "$c" = "200" ] && break; sleep 10; done
```

A **502** means no app is serving the address yet. If it's still 502 after 5 minutes and the Dokploy project list has no "Auto-created from design-eng/<project-name>" app, push an empty commit to trigger the setup again:

```bash
git commit --allow-empty -m "Trigger staging deploy" && git push
```

That has been enough to get a missing app created. If it's still not live a few minutes after that, the designer should ask the staging admin.

Once it's live, check the page title, one screenshot URL and `results.html` all return 200, that `server.js` returns 404, and that the vote endpoint returns `{"error":"Invalid voter id"}` (400) for an empty POST.

## Ratings need two settings in Dokploy

The deck runs without these, but votes are lost or unreadable until they're set on the app (Environment and Volumes), followed by a redeploy:

1. **A persistent volume** mounted at, for example, `/data`, plus `DATA_DIR=/data`. Without it, every redeploy erases the votes.
2. **`RESULTS_KEY`**, any secret phrase. Results are then at `https://<project-name>.crackwitsmailer.com/results.html#<key>`.

Tell the designer both, every time. They're the step most likely to be forgotten.

## Updating

Commit and `git push` to `main`. The site redeploys by itself in about 2 minutes. Bump the `?v=` version on the CSS and JS tags in `index.html` when they change, so browsers don't keep an old copy.
