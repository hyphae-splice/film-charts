# Updating the data

All scripts are in `pipeline/` and use only the Python 3 standard library. They change into their own directory, so you can run them from anywhere.

## 1. Refresh scores and posters (automated)

```sh
export TMDB_READ_TOKEN=...   # TMDB API read access token; optional, the TMDB step is skipped without it
python3 pipeline/refresh_sources.py            # all steps
python3 pipeline/refresh_sources.py tmdb       # or just some: wikidata, imdb, tmdb
```

This updates:

- Rotten Tomatoes and Metacritic scores, ids, Wikipedia links and Wikidata budgets in `ids_full.json`
- the IMDb ratings dump (`data2/ratings.tsv.gz`) and runtimes and genres (`data2/basics_subset.tsv`)
- TMDB posters, genres and budgets (`data2/tmdb.json`)

It needs access to `query.wikidata.org`, `datasets.imdbws.com` and `api.themoviedb.org`. The weekly GitHub Action runs this step for you (see DEPLOY.md). Never put the TMDB token in a file in the repo.

## 2. Update grosses (manual)

1. Open The Numbers' [all-time worldwide chart](https://www.the-numbers.com/box-office-records/worldwide/all-movies/cumulative/all-time).
2. Update `worldwide` and `domestic` in `pipeline/films.txt` for films still in release.
3. For a **new entrant**, add a line with its budget, studio group, director and country. Then add its IMDb id to `ids_full.json` under the key `Title|year`, and run step 1 so it picks up its scores.
4. If the new film belongs to a franchise, check the `FR` list in `build2.py`.
5. Opening weekends, admissions abroad and streaming minutes are small hand-kept CSVs in `pipeline/data2/`. Add a row when a new film enters those lists; each row keeps its source.

6. If a film opened late in the year, add its US and Canada takings by calendar year to `pipeline/data2/earned.csv` (the running total on 31 December, from its page on The Numbers). Once a film has rows there, any later takings are added to the last year of its original run.
7. If a film is in `grosses.csv` or `budgets.csv`, change it there: those files override `films.txt`.

## 3. Yearly constants

Once a year, update the hard-coded values in `pipeline/build2.py`:

- `TIX`: the average US ticket price. Add the new year's figure and move the 2026 base if you rebase.

## 4. Build

```sh
python3 pipeline/build2.py      # writes data.json at the repo root
python3 pipeline/previews.py    # writes f/<imdb>.html and f/img/<imdb>.png (needs Pillow 13: pip install pillow==13.0.0)
```

Then set `ASOF` at the top of `app.js` to the date the grosses were read, check the site locally, and commit. GitHub Pages redeploys on every push to `main`.

## Checks

`build2.py` runs `pipeline/check.py` before writing anything. It stops the build, and so the weekly refresh, if a film's IMDb title, year or type doesn't fit, if a more popular film shares its title and year, if a big Hollywood film has very few votes, if a Wikipedia link points to another page, or if the money doesn't add up. A correct film with an unusual title can be added to the lists at the top of `check.py`. `python3 pipeline/test_check.py` shows that the checks catch these mistakes.

## Sanity checks after a build

- *Gone with the Wind*, *Titanic* and *Avatar* should lead the default ticket-price view. *Gone with the Wind* should lead the "Tickets sold" view, at about 250M tickets.
- `python3 -c "import json;print(len(json.load(open('data.json'))))"` should print the film count you expect (325 at the last build).

## Rebuilding the Plotly bundles

The page loads `lib/plotly-light.min.js` first (bar, scatter, choropleth and treemap, about 1.5 MB). The first time someone picks 3D, it fetches `lib/plotly-custom.min.js` (the same plus scatter3d, about 2 MB) and redraws with it. If you add a chart type, register it in `tools/plotly-bundle/light.js` (and `entry.js`), then:

```sh
cd tools/plotly-bundle
npm install
npm run build
```
