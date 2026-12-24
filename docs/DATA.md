# Data

## The film list

`pipeline/films.txt` has one film per line:

```
title|year|worldwide_gross|domestic_gross|budget|studio|director|country
```

Money is in US dollars. `country` is an ISO-3 code for the main producing country. Lines starting with `#` are section headers.

| Block | Films | Why included |
|---|---|---|
| (top) | 100 | The Numbers all-time worldwide chart, ranks 1–100, read 15 December 2026 |
| `# the numbers 101-200` | 95 | Ranks 101–200 of the same chart, read 16 December 2026 (the other five, all Chinese or Japanese, are in the country blocks) |
| `# the numbers 201-250` | 45 | Ranks 201–250 of the same chart, read 23 December 2026 (the other five were already in other blocks) |
| `# classics` | 38 | Inflation-era giants (*Gone with the Wind*, *Snow White*, *Bambi*, *The Ten Commandments*, *The Godfather*, the original *Star Wars* trilogy…), extreme ROI cases (*Blair Witch*, *Paranormal Activity*) and flops (*John Carter*, *The Marvels*) |
| `# country champions` | 20 | The top film of countries otherwise missing from the map |
| `# more country films` | 26 | Further Chinese, Japanese, Indian, Korean, French, British and Australian hits |

325 films in all.

## Identifier and score files

- `pipeline/ids_full.json`: keyed by `title|year` (new films: IMDb ids matched from IMDb's `title.basics` dump by title and year, then checked against Wikidata), holds the IMDb, TMDB and Rotten Tomatoes ids, the English Wikipedia URL, and the RT and Metacritic scores from Wikidata. Some matches were corrected by hand (see the git history).
- `pipeline/t3.csv`: Wikidata results for the 2025–26 films added after the first build.
- `ids_full.json` also holds `wdcost`, the Wikidata budget (P2130, USD only), used for the budget cross-check.
- `pipeline/data2/grosses.csv`: for the 84 films outside The Numbers' chart, the gross used, the low and high of the credible figures, the source and a note. It overrides `films.txt`.
- `pipeline/data2/budgets.csv`: reviewed budgets, with the range and the reason. It overrides `films.txt`.
- `pipeline/data2/earned.csv`: US and Canada takings by calendar year.
- `pipeline/data2/overseas.csv`: share of each film's European admissions by calendar year, worked out from the [LUMIERE database](https://lumiere.obs.coe.int/) (© European Audiovisual Observatory). Only the shares are kept, not its admissions tables. `markets` is the number of countries counted.
- `pipeline/data2/match_warnings.json`: films whose title and year also fit a more popular IMDb entry (empty when all is well).
- `pipeline/data2/basics_subset.tsv`: runtime, genres, type, title and year for the films' IMDb ids, cut from IMDb's `title.basics` dump.
- `pipeline/data2/tmdb.json`: per IMDb id, TMDB's poster path, budget, revenue, runtime, genres and release date.
- `pipeline/data2/openings.csv`: the 100 biggest US & Canada opening weekends (The Numbers), with titles matched to `films.txt`.
- `pipeline/data2/admissions.csv`: reported admissions in South Korea, France and Germany, each row with its source URL.
- `pipeline/data2/streaming.csv`: Nielsen US streaming minutes for films that made the yearly top 10s.
- `pipeline/data2/ratings.tsv.gz`: IMDb ratings dump (not committed, because it's about 8 MB; `refresh_sources.py` downloads it).

## Biggest flops

`pipeline/data2/flops.csv` holds the 40 films with the largest estimated losses, from [Wikipedia's list of biggest box-office bombs](https://en.wikipedia.org/wiki/List_of_biggest_box-office_bombs) (read 23 December 2026), which cites a trade outlet for each estimate. Columns: title, year, budget low/high, worldwide gross, loss low/high (all nominal USD), studio group, director, IMDb and TMDB ids, TMDB poster path, and a note. The 40 were picked by the middle of each loss estimate restated in 2026 ticket prices. `build2.py` writes them to `flops.json` (fields `t`, `y`, `st`, `d`, `imdb`, `tmdb`, `po`, `b` [low, high], `ww`, `loss` [low, high], `loss26` [low, high], `note`, `src`). Films also in the main set get `flop: 1` in `data.json`.

## Link previews

`pipeline/previews.py` writes `f/<imdb>.html` (title, description and Open Graph tags, then a redirect to `#film-<imdb>`) and `f/img/<imdb>.png` (1200×630, drawn with Pillow using the bundled Anton and Archivo fonts in `pipeline/fonts/`, both under the SIL Open Font License). The weekly workflow regenerates them.

## `data.json` fields

An array of film objects. Fields that would be null are left out.

| Field | Type | Meaning |
|---|---|---|
| `t` | string | Title |
| `y` | int | Release year |
| `ww` | int | Worldwide gross, USD nominal |
| `dom` | int | US and Canada gross, USD nominal |
| `b` | int | Production budget, USD nominal (0 when unknown) |
| `b26` | int | Budget in 2026 USD, ticket-price adjusted |
| `st` | string | Studio group used for colour coding (Disney, Warner Bros., Universal, …, Asian studios, Other) |
| `d` | string | Director(s) |
| `c` | string | Main country (ISO-3) |
| `cs` | string[] | Co-producing countries, used by the map filter |
| `fr` | string | Franchise, or `Standalone` |
| `tr` | array | Tranches: `[year, nominal, ticket-price adjusted, US tickets]` (see METHOD.md) |
| `trk` | 1 | Present when tranches include an estimated re-release split |
| `trm` | 1 or 2 | The US and Canada part comes from The Numbers' figures by year (2: with gaps filled from reported re-release totals) |
| `tro` | 1 | Present when the international split by year follows European admissions |
| `wr`, `wn` | array, string | Range `[low, high]` of published worldwide grosses, and a note on it |
| `br`, `bn` | array, string | Range `[low, high]` of published budgets, and why this one is used |
| `imdb`, `tmdb`, `rtid` | string | External ids |
| `wiki` | string | English Wikipedia URL |
| `rt` | int | Rotten Tomatoes Tomatometer (%) |
| `mc` | int | Metacritic Metascore |
| `ir`, `iv` | number, int | IMDb rating and vote count |
| `hv`, `hvu` | int, number | US home video revenue (USD) and units (millions) |
| `src`, `su` | string | Gross source (`tn` The Numbers' chart, `tnf` its film page, `wp` Wikipedia backed by another database, `est` approximate), and a URL for it |
| `rn` | int | Runtime, minutes (IMDb) |
| `g`, `tg` | string[] | Genres from IMDb and from TMDB |
| `po` | string | TMDB poster path (shown from `image.tmdb.org/t/p/w342`) |
| `op`, `opt` | int | Opening weekend, US & Canada (USD nominal), and the same in estimated tickets |
| `ad` | object | Reported admissions abroad: `{KOR, FRA, DEU}` |
| `sm` | array | Streaming: `[[year, minutes, source], …]` |
| `bwd`, `btm` | int | Wikidata or TMDB budget, present only when it differs from `b` by more than 20% |

## Source notes

- **The Numbers** pages block scripted downloads in some environments. The grosses are copied in by hand or fetched with a browser-like client.
- **Wikidata:** run queries by IMDb id with `VALUES`. Title-label lookups miss many films and large queries time out.
- **TMDB** data needs an API read access token, used only by `refresh_sources.py` at build time. It is never committed and never sent to the browser; the page only loads public poster images from `image.tmdb.org`. In GitHub the token lives in the `TMDB_READ_TOKEN` Actions secret.
