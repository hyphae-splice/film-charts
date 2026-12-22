# Deployment

## GitHub Pages

The site is served by GitHub Pages from the root of the `main` branch:

**https://hyphae-splice.github.io/film-charts/**

- There's no build step: Pages serves the files as they are.
- `.nojekyll` stops Jekyll from processing the files.
- Every push to `main` triggers a new Pages deployment, usually live within a minute or two.
- To change the setup, go to **Settings → Pages**.

All asset paths are relative (`lib/…`, `topo/…`, `data.json`), so the site works under the `/film-charts/` sub-path and on a custom domain alike.

## Weekly data refresh

`.github/workflows/refresh-data.yml` runs every Monday at 06:17 UTC, and also whenever `pipeline/films.txt` changes on `main`, so a new film gets its poster and scores straight away. You can also start it by hand from the **Actions** tab ("Run workflow"). It:

1. runs `pipeline/refresh_sources.py` (Wikidata scores and budgets, IMDb ratings and genres, TMDB posters)
2. runs `pipeline/build2.py` to rebuild `data.json`, then `pipeline/previews.py` for the per-film link previews
3. commits the result if anything changed, which redeploys Pages

### The TMDB secret

The TMDB step needs the API read access token in a repository secret. Without it the workflow still runs and simply keeps the last `tmdb.json`.

1. Go to the repo's **Settings → Secrets and variables → Actions**.
2. Click **New repository secret**.
3. Name: `TMDB_READ_TOKEN`. Secret: the long "API Read Access Token" from your TMDB account's API settings (not the short API key).
4. Save. The next run (or **Actions → Refresh data → Run workflow**) picks it up.

The token is only read by the workflow. It is never written to the repo or sent to visitors.

Box office grosses aren't automated (see UPDATING.md, step 2), because The Numbers has no API.

## Other hosts

Any static host works: Netlify, Cloudflare Pages, S3 and so on. Upload the repo root, excluding `pipeline/`, `docs/` and `.github/` if you want a smaller deploy.
