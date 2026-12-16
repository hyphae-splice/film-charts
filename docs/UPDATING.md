# Updating the data

All scripts are in `pipeline/` and use only the Python 3 standard library. They change into their own directory, so you can run them from anywhere.

## 1. Refresh scores, posters and interest (automated)

```sh
export TMDB_READ_TOKEN=...   # TMDB API read access token; optional, the TMDB step is skipped without it
python3 pipeline/refresh_sources.py            # all steps
python3 pipeline/refresh_sources.py pageviews  # or just some: wikidata, imdb, tmdb, pageviews
```

This updates:

- Rotten Tomatoes and Metacritic scores, ids, Wikipedia links and Wikidata budgets in `ids_full.json`
- the IMDb ratings dump (`data2/ratings.tsv.gz`) and runtimes and genres (`data2/basics_subset.tsv`)
- TMDB posters, genres and budgets (`data2/tmdb.json`)
- Wikipedia page views (`data2/pageviews.json`)

It needs access to `query.wikidata.org`, `datasets.imdbws.com`, `api.themoviedb.org` and `wikimedia.org`. The weekly GitHub Action runs this step for you (see DEPLOY.md). Never put the TMDB token in a file in the repo.

## 2. Update grosses (manual)

1. Open The Numbers' [all-time worldwide chart](https://www.the-numbers.com/box-office-records/worldwide/all-movies/cumulative/all-time).
2. Update `worldwide` and `domestic` in `pipeline/films.txt` for films still in release.
3. For a **new entrant**, add a line with its budget, studio group, director and country. Then add its IMDb id to `ids_full.json` under the key `Title|year`, and run step 1 so it picks up its scores.
4. If the new film belongs to a franchise, check the `FR` list in `build2.py`.
5. Opening weekends, admissions abroad and streaming minutes are small hand-kept CSVs in `pipeline/data2/`. Add a row when a new film enters those lists; each row keeps its source.

## 3. Yearly constants

Once a year, update the hard-coded values in `pipeline/build2.py`:

- `TIX`: the average US ticket price. Add the new year's figure and move the 2026 base if you rebase.

## 4. Build

```sh
python3 pipeline/build2.py      # writes data.json at the repo root
```

Then set `ASOF` at the top of `app.js` to the date the grosses were read, check the site locally, and commit. GitHub Pages redeploys on every push to `main`.

## Sanity checks after a build

- *Gone with the Wind*, *Titanic* and *Avatar* should lead the default ticket-price view. *Gone with the Wind* should lead the "Tickets sold" view, at about 250M tickets.
- `python3 -c "import json;print(len(json.load(open('data.json'))))"` should print the film count you expect (279 at the last build).

## Rebuilding the Plotly bundle

`lib/plotly-custom.min.js` holds only the chart types the site uses (about 2 MB instead of 4.8 MB). If you add a chart type, register it in `tools/plotly-bundle/entry.js`, then:

```sh
cd tools/plotly-bundle
npm install
npm run build
```
