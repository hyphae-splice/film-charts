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

`.github/workflows/refresh-data.yml` runs every Monday at 06:17 UTC. You can also start it by hand from the **Actions** tab ("Run workflow"). It:

1. runs `pipeline/refresh_sources.py` (Wikidata scores, IMDb ratings, World Bank CPI and FX)
2. runs `pipeline/build2.py` to rebuild `data.json`
3. commits the result if anything changed, which redeploys Pages

Box office grosses aren't automated (see UPDATING.md, step 2), because The Numbers has no API.

## Other hosts

Any static host works: Netlify, Cloudflare Pages, S3 and so on. Upload the repo root, excluding `pipeline/`, `docs/` and `.github/` if you want a smaller deploy.
