# Film Charts: the most successful films of all time

Interactive charts of the 279 most successful films ever made, from *Snow White* (1937) to this year's releases. Rankings default to ticket-price adjusted dollars, and you can switch to reported gross or tickets sold and watch the order change. A year slider replays the top 10 as it stood at the end of each year, and the timeline draws every film as a small pie of its US and international takings. A world map shows the biggest film from 24 countries. Budget is plotted against revenue in a flat ROI matrix or in 3D. There are also genre trends, opening weekends against final grosses, tickets sold country by country, Wikipedia interest over time, franchise totals, studio and director profiles, critic and audience ratings, box office against home video, and a side-by-side comparison of up to four films. Every view has a link you can share.

**Live site:** https://hyphae-splice.github.io/film-charts/

![The all-time rankings chart](docs/screenshot.png)

## What's on the site

| Section | What it shows |
|---|---|
| **Rankings** | Top films as stacked bars (US & Canada solid, international pale) or as a release-year timeline where each dot is a pie of the same split. Press **Play** or drag the year slider to watch the top 10 change from 1937 to today. |
| **World map** | The biggest film from each country. Click a country to filter every chart on the page. |
| **Budget & ROI** | Budget against worldwide gross on log scales, with break-even and 10× guides. Switch to **3D** to add a third axis (release year, Rotten Tomatoes or IMDb score, or international share) and use the camera presets (angle, top, side, front). |
| **Ratings** | Critic (Rotten Tomatoes, Metacritic) and audience (IMDb) scores against gross, with the correlation shown. |
| **Genres** | Total takings by genre, or each genre's share by decade (IMDb genre tags). |
| **Openings** | Opening weekend against final US gross, with 2×–5× guide lines showing which films had long legs. |
| **Tickets** | Tickets sold in the US & Canada, France, Germany and South Korea, plus a map of one film's audience. |
| **Interest** | English Wikipedia page views per year since 2016, as a sign of which films people still look up. |
| **Franchises** | A treemap of franchise totals. Click a film tile to open its card. |
| **Profiles** | Studio and director totals, film count, median budget multiple, hit rate (share of films that earned at least 2.5× budget) and average scores. |
| **Video & streaming** | Box office against US home video sales (DVD and Blu-ray era), plus Nielsen US streaming minutes for the films that made its yearly top lists. |
| **Compare** | Up to four films side by side. |
| **All films** | A searchable, sortable table of all 279 films, with genres and runtime. |

Every film opens a card with its poster, all measures, opening weekend, tickets by country, re-release tranches, scores and links to IMDb, TMDB, Rotten Tomatoes, Metacritic, Wikipedia and Box Office Mojo.

### The measure switch

The toolbar's **Measure** picker re-ranks every chart:

- **Ticket-price adjusted (default):** each year's takings scaled by how much the average US ticket has risen since, so a re-release counts at its own year's prices.
- **Reported gross:** nominal dollars, as reported. The raw baseline.
- **Tickets sold:** estimated US & Canada admissions.

Earlier versions also offered two CPI views and a local-currency view. They were dropped because ticket prices track what cinema-going actually cost, and the extra views mostly confused the rankings. See [docs/METHOD.md](docs/METHOD.md) for the reasoning and formulas.

### Search, tour and shortcuts

- Type in **Find a film** (or press `/`) to open any film's card.
- **Take the tour** walks through seven steps of the story, from the record books to China's rise (`#story` links straight to it).
- Press `?` for keyboard shortcuts: `m` cycles the measure, `s` starts or stops the tour, `j`/`k` jump between sections, `c` clears a country filter.

### Shareable links

Every view has a URL. Examples:

- `#rankings`, `#world`, `#budget` jump to a section
- `#film-tt0499549` opens Avatar's card
- `#compare-tt0499549-tt0120338` compares Avatar and Titanic
- `#country-kor` filters to South Korea
- `#studio-disney` and `#director-christopher-nolan` open a profile
- `#story` starts the guided tour

### Embedding a chart

Each section has an **Embed** button that copies an `<iframe>` for `?embed=<section>`, which shows that one chart without the rest of the page. For example `https://hyphae-splice.github.io/film-charts/?embed=openings`.

## Running it locally

There's no build step. The site is plain HTML, CSS and JavaScript, with a trimmed Plotly bundle in `lib/`.

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

Open it through a server, not `file://`, because the page loads `data.json` and the map topology with `fetch`.

## Repository layout

```
index.html            page, styles and layout
app.js                all chart and interaction code
data.json             built dataset (279 films), generated by pipeline/build2.py
lib/                  custom Plotly 4.2.0 bundle (bar, scatter, choropleth, treemap, scatter3d; MIT)
topo/world_110m.json  world map topology (sane-topojson)
pipeline/             data sources and build scripts
docs/                 method, data dictionary, update and deploy guides
tools/plotly-bundle/  how lib/plotly-custom.min.js is built (esbuild)
```

## Documentation

- [docs/METHOD.md](docs/METHOD.md): how the ticket-price and admissions figures are calculated, why the CPI views were dropped, and the limits
- [docs/DATA.md](docs/DATA.md): sources, the film list, and every field in `data.json`
- [docs/UPDATING.md](docs/UPDATING.md): refreshing the data and adding films
- [docs/DEPLOY.md](docs/DEPLOY.md): GitHub Pages hosting, the weekly refresh workflow and its TMDB secret

## Data sources

Grosses from [The Numbers](https://www.the-numbers.com/) (all-time worldwide chart and biggest opening weekends) and [Box Office Mojo](https://www.boxofficemojo.com/). IDs, links, budgets and critic scores from [Wikidata](https://query.wikidata.org/). Audience ratings, runtimes and genres from [IMDb's non-commercial datasets](https://developer.imdb.com/non-commercial-datasets/). Posters, genres and budget cross-checks from [TMDB](https://www.themoviedb.org/). Page views from the [Wikimedia Pageviews API](https://wikimedia.org/api/rest_v1/). Admissions abroad from Wikipedia's all-time lists for France, Germany and South Korea (each sourced to CNC, FFA and KOFIC). Streaming minutes from Nielsen's yearly top-10 lists. Home video from Wikipedia's list of best-selling films in the United States. Average US ticket prices from NATO and The Numbers.

<img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" width="90"> This product uses the TMDB API but is not endorsed or certified by TMDB.

## License

Code is MIT (see [LICENSE](LICENSE)). The data is compiled from the sources above and remains subject to their terms. IMDb data is for personal, non-commercial use.
