# Updating the data

All scripts are in `pipeline/` and use only the Python 3 standard library. They change into their own directory, so you can run them from anywhere.

## 1. Refresh scores and economic data (automated)

```sh
python3 pipeline/refresh_sources.py
```

This updates:

- Rotten Tomatoes and Metacritic scores, ids and Wikipedia links in `ids_full.json`, from Wikidata
- the IMDb ratings dump (`data2/ratings.tsv.gz`)
- World Bank CPI and exchange rates (`data2/cpi.json`, `data2/fx.json`)

It needs access to `query.wikidata.org`, `datasets.imdbws.com` and `api.worldbank.org`. The weekly GitHub Action runs this step for you (see DEPLOY.md).

## 2. Update grosses (manual)

1. Open The Numbers' [all-time worldwide chart](https://www.the-numbers.com/box-office-records/worldwide/all-movies/cumulative/all-time).
2. Update `worldwide` and `domestic` in `pipeline/films.txt` for films still in release.
3. For a **new entrant**, add a line with its budget, studio group, director and country. Then add its IMDb id to `ids_full.json` under the key `Title|year`, and run step 1 so it picks up its scores.
4. If the new film belongs to a franchise, check the `FR` prefix list in `build2.py`.

## 3. Yearly constants

Once a year, update the hard-coded values in `pipeline/build2.py`:

- `US`: the US CPI-U annual averages. Add the new year and move the 2026 base if you rebase.
- `TIX`: the average US ticket price.
- The `basket()` weights, if the overseas market mix has shifted.

## 4. Build

```sh
python3 pipeline/build2.py      # writes data.json at the repo root
```

Then set `ASOF` at the top of `app.js` to the date the grosses were read, check the site locally, and commit. GitHub Pages redeploys on every push to `main`.

## Sanity checks after a build

- Avatar, Titanic and *Gone with the Wind* should lead the "Inflation, by year earned" view. *Gone with the Wind* should lead the "Tickets sold" view, at about 250M tickets.
- `python3 -c "import json;print(len(json.load(open('data.json'))))"` should print the film count you expect (159 at the last build).
