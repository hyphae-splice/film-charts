# Method

All figures are worldwide gross in US dollars unless noted. Adjusted figures are restated in **2026 dollars**.

## Re-release tranches

Many classics earned their money across several releases. *Gone with the Wind* (1939) was re-released nine times, *Snow White* (1937) eight times, and *Star Wars* (1977) four times before its 1997 Special Edition.

Each film stores its gross as a list of **tranches**: `[year, amount]`. A film with no known re-release has one tranche (its release year). For 20 films the pipeline splits the total into estimated tranches (see `TR` in `pipeline/build2.py`):

- **Known reissue grosses** (for example *Titanic* 3D in 2012, *The Lion King* 3D in 2011, *Jurassic Park* 3D in 2013): those figures are taken as given and the original run is the remainder.
- **Classics without reliable splits** (*Snow White*, *Gone with the Wind*, *Cinderella*, *101 Dalmatians*): the original run is fixed at a historical estimate and the reissues are scaled to fill the rest in proportion to rough weights.

These splits are **estimates**. They matter most for the pre-1980 films, and they are marked as estimated on each film's card.

## The measures

The site keeps three measures. Reported gross is the raw baseline; ticket-price adjusted is the default because it answers the question most people mean by "biggest": how big was this film compared with what going to the cinema cost at the time?

| Measure | Formula, per tranche *(year y, amount a)* | Notes |
|---|---|---|
| Ticket-price adjusted (`tix`, default) | a × Ticket₂₀₂₆ / Ticket_y | Average US ticket price (NATO / The Numbers; 2026 uses the 2025 value of $11.31). Gaps are interpolated linearly. |
| Reported gross (`nom`) | a | As reported, nominal. |
| Tickets sold (`adm`) | domestic share of a / Ticket_y | US and Canada admissions only. Worldwide admissions aren't estimated, because ticket prices vary too much by market. Reported admissions for France, Germany and South Korea are shown separately in the Tickets section. |

A measure's total is the sum over the tranches. The year slider in Rankings counts only tranches earned up to the chosen year. That's why *Gone with the Wind* climbs through the 1960s and 1970s as its reissues come in.

### Why the CPI and local-currency views were dropped

Earlier builds also had CPI by year earned, CPI by release year only, and a local-currency view. They were removed in December 2026:

- **CPI, release year only** inflates reissue money from the original release year, so it overstates classics. It is what most published lists use, but it is the least accurate.
- **CPI, by year earned** gave almost the same order as ticket prices, so it added a choice without adding insight. Ticket prices have risen faster than general inflation since the 1970s, and they reflect what audiences actually paid.
- **Local currency terms** depended on an estimated basket of overseas markets and exchange rates. It was hard to explain and its rankings moved for reasons unrelated to the films.

## Budget measures

- `b26`: production budget in 2026 dollars, scaled by release-year ticket prices so it is on the same footing as the default gross.
- **Budget cross-checks:** when Wikidata's or TMDB's budget is more than 20% away from the one used, the film card says so.
- **Budget multiple** (ROI matrix): worldwide gross ÷ budget. Studios get roughly half of the gross as rentals, and marketing often equals the production budget, so about **2.5×** is a common rule of thumb for break-even. The profiles' **hit rate** uses that 2.5× threshold.

## Biggest flops

A film's loss is not published by the studio. Reporters estimate it from the production budget, marketing (often as much again), and the studio's share of ticket sales (roughly half in the US, less abroad, about a quarter in China), sometimes counting home video and TV income. Different outlets reach different numbers, so the site keeps the low and high estimate from Wikipedia's list and draws them as a range. The 2026 figures scale each end by the ticket-price index for the release year. Films that went largely to streaming during 2020–22 (*Mulan*, *Soul*, *Onward*, *Turning Red*) count cinema takings only, which overstates their loss.

## Ratings

- **Critics:** Rotten Tomatoes Tomatometer and Metacritic Metascore, from Wikidata review-score statements (P444). These are snapshots and can lag the live sites.
- **Audience:** IMDb weighted average and vote count, from `title.ratings.tsv.gz`.
- The correlation shown on the Ratings chart is Pearson's *r* between score and log gross, over the films currently shown.

## Opening weekends

From The Numbers' list of the 100 biggest US & Canada opening weekends (88 of them are films in this set). The Openings chart plots opening against final domestic gross; the ratio is the film's "multiplier", and guide lines mark 2× to 5×. Under the ticket-price measure both axes are adjusted with the release-year ticket price; under tickets sold both are divided by it.

## Genres

IMDb's genre tags (up to three per film, from `title.basics`). A film counts fully in each of its genres, so genre totals add up to more than the overall total. TMDB's genres are shown on the film card as well.

## Home video

US unit sales and revenue for 20 titles from Wikipedia's list of best-selling films in the United States, compiled from The Numbers' DVD and Blu-ray charts. Studios don't publish per-title streaming revenue. As the closest public measure, the site shows Nielsen's US streaming minutes for films in this set that made Nielsen's yearly top-10 movie lists. Minutes viewed aren't money, so the two charts are kept separate.

## Known limitations

- Re-release splits are estimates (see above).
- Average ticket prices are US figures. Applying them to international takings assumes overseas prices moved in step, which is only roughly true.
- Older grosses (before about 1980) are reconstructions from rentals and trade press, and sources disagree.
- Chinese grosses include online ticketing fees in some sources and not in others. The Numbers' figures are used throughout.
- The dataset is the all-time worldwide top 250, plus hand-picked classics, low-budget hits and national champions (325 films). It is not every film. Small-country rankings on the map reflect only films in this set.
