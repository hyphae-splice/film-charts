# Method

All figures are worldwide gross in US dollars unless noted. Adjusted figures are restated in **2026 dollars**.

## Re-release tranches

Many classics earned their money across several releases. *Gone with the Wind* (1939) was re-released nine times, *Snow White* (1937) eight times, and *Star Wars* (1977) four times before its 1997 Special Edition.

Each film stores its gross as a list of **tranches**: `[year, amount]`. A film with no known re-release has one tranche (its release year). For 20 films the pipeline splits the total into estimated tranches (see `TR` in `pipeline/build2.py`):

- **Known reissue grosses** (for example *Titanic* 3D in 2012, *The Lion King* 3D in 2011, *Jurassic Park* 3D in 2013): those figures are taken as given and the original run is the remainder.
- **Classics without reliable splits** (*Snow White*, *Gone with the Wind*, *Cinderella*, *101 Dalmatians*): the original run is fixed at a historical estimate and the reissues are scaled to fill the rest in proportion to rough weights.

These splits are **estimates**. They matter most for the pre-1980 films, and they are marked as estimated on each film's card.

## The measures

| Measure | Formula, per tranche *(year y, amount a)* | Notes |
|---|---|---|
| Reported gross (`nom`) | a | As reported, nominal. |
| Inflation by year earned (`cpiE`) | a × CPI₂₀₂₆ / CPI_y | US CPI-U annual average. The default "inflation" view. |
| Inflation, release year only (`cpiR`) | total × CPI₂₀₂₆ / CPI_release | What most published lists do. It overstates classics, because their reissue money is inflated from the original release year. |
| Ticket-price adjusted (`tix`) | a × Ticket₂₀₂₆ / Ticket_y | Average US ticket price (NATO / The Numbers; 2026 uses the 2025 value of $11.31). Gaps are interpolated linearly. |
| Local currency terms (`loc`) | domestic share × US CPI factor + international share × local factor | See below. |
| Tickets sold (`adm`) | domestic share of a / Ticket_y | US and Canada admissions only. Worldwide admissions aren't estimated, because ticket prices vary too much by market. |

A measure's total is the sum over the tranches. The year slider in Rankings counts only tranches earned up to the chosen year. That's why *Gone with the Wind* climbs through the 1960s and 1970s as its reissues come in.

### Local currency terms

A dollar earned in Japan in 1980 didn't come from US prices. This measure restates the **international** share of each tranche with the local economy's inflation and exchange-rate movement:

```
local factor (country c, year y) = (CPI_c,2026 / CPI_c,y) × (FX_c,y / FX_c,2026)
```

FX is local currency per US dollar (World Bank `PA.NUS.FCRF`). CPI is the World Bank `FP.CPI.TOTL` series. Germany, France, Italy and Spain use pre-euro rates divided by their fixed euro conversion constants.

Which country's factor is used:

- **Hollywood and other English-language releases:** a weighted basket of the main overseas markets, with weights changed by era (before 2000, 2000–2011, 2012 onwards, with China's weight growing and Russia dropping out after 2022). The weights are approximate shares of overseas box office, not exact figures.
- **Non-US studio films** (for example *Ne Zha 2*, *Dangal*, *Parasite*): their home country's factor.
- **Fallback to US CPI:** before 1960 (no World Bank data), and for Iran and Argentina, where hyperinflation makes the local factor meaningless.
- **2026:** local CPI is extrapolated from the last annual growth rate, and FX holds the 2025 rate.

The domestic share comes from each film's domestic/worldwide split and is applied to every tranche. That's a simplification, because reissue splits differed.

## Budget measures

- `b26`: production budget in 2026 dollars at release-year CPI.
- **Budget multiple** (ROI matrix): worldwide gross ÷ budget. Studios get roughly half of the gross as rentals, and marketing often equals the production budget, so about **2.5×** is a common rule of thumb for break-even. The profiles' **hit rate** uses that 2.5× threshold.

## Ratings

- **Critics:** Rotten Tomatoes Tomatometer and Metacritic Metascore, from Wikidata review-score statements (P444). These are snapshots and can lag the live sites.
- **Audience:** IMDb weighted average and vote count, from `title.ratings.tsv.gz`.
- The correlation shown on the Ratings chart is Pearson's *r* between score and log gross, over the films currently shown.

## Home video

US unit sales and revenue for 20 titles from Wikipedia's list of best-selling films in the United States, compiled from The Numbers' DVD and Blu-ray charts. No comparable figures exist for the streaming era. Studios don't publish per-title streaming revenue, which is why the chart stops in the late 2010s.

## Known limitations

- Re-release splits and basket weights are estimates (see above).
- Older grosses (before about 1980) are reconstructions from rentals and trade press, and sources disagree.
- Chinese grosses include online ticketing fees in some sources and not in others. The Numbers' figures are used throughout.
- The dataset is the all-time worldwide top 200, plus 79 hand-picked classics, low-budget hits and national champions (274 films). It is not every film. Small-country rankings on the map reflect only films in this set.
