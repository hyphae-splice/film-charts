# Data

## The film list

`pipeline/films.txt` has one film per line:

```
title|year|worldwide_gross|domestic_gross|budget|studio|director|country
```

Money is in US dollars. `country` is an ISO-3 code for the main producing country. Lines starting with `#` are section headers.

| Block | Films | Why included |
|---|---|---|
| (top) | 100 | The Numbers all-time worldwide chart, read 15 December 2026 |
| `# classics` | 24 | Inflation-era giants (*Gone with the Wind*, *Snow White*, *Star Wars*…) and extreme ROI cases (*Blair Witch*, *Paranormal Activity*) and flops (*John Carter*, *The Marvels*) |
| `# country champions` | 15 | The top film of countries otherwise missing from the map |
| `# more country films` | 20 | Further Chinese, Japanese, Indian, Korean, French, British and Australian hits |

## Identifier and score files

- `pipeline/ids_full.json`: keyed by `title|year`, holds the IMDb, TMDB and Rotten Tomatoes ids, the English Wikipedia URL, and the RT and Metacritic scores from Wikidata. Some matches were corrected by hand (see the git history).
- `pipeline/t3.csv`: Wikidata results for the 2025–26 films added after the first build.
- `pipeline/data2/cpi.json`, `fx.json`: World Bank CPI and exchange-rate series for 19 countries plus the euro area.
- `pipeline/data2/ratings.tsv.gz`: IMDb ratings dump (not committed, because it's about 8 MB; `refresh_sources.py` downloads it).

## `data.json` fields

An array of film objects. Fields that would be null are left out.

| Field | Type | Meaning |
|---|---|---|
| `t` | string | Title |
| `y` | int | Release year |
| `ww` | int | Worldwide gross, USD nominal |
| `dom` | int | US and Canada gross, USD nominal |
| `b` | int | Production budget, USD nominal (0 when unknown) |
| `b26` | int | Budget in 2026 USD |
| `st` | string | Studio group used for colour coding (Disney, Warner Bros., Universal, …, Asian studios, Other) |
| `d` | string | Director(s) |
| `c` | string | Main country (ISO-3) |
| `cs` | string[] | Co-producing countries, used by the map filter |
| `fr` | string | Franchise, or `Standalone` |
| `tr` | array | Tranches: `[year, nominal, cpiE, tix, loc, adm]` (see METHOD.md) |
| `trk` | 1 | Present when tranches are an estimated re-release split |
| `cpiR` | int | Worldwide gross in 2026 USD at release-year CPI |
| `imdb`, `tmdb`, `rtid` | string | External ids |
| `wiki` | string | English Wikipedia URL |
| `rt` | int | Rotten Tomatoes Tomatometer (%) |
| `mc` | int | Metacritic Metascore |
| `ir`, `iv` | number, int | IMDb rating and vote count |
| `hv`, `hvu` | int, number | US home video revenue (USD) and units (millions) |
| `src` | string | Gross source when not The Numbers (for example Box Office Mojo) |

## Source notes

- **The Numbers** pages block scripted downloads in some environments. The grosses are copied in by hand or fetched with a browser-like client.
- **Wikidata:** run queries by IMDb id with `VALUES`. Title-label lookups miss many films and large queries time out.
- **TMDB** needs an API key for data. The site only links to TMDB pages, so no key is needed.
