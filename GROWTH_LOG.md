# Growth log

Daily organic-growth log for iceskatingnearyou.com. Future runs should read this file first, ship the next three items, and add a dated entry at the bottom of [Daily ships](#daily-ships).

Goal: grow organic traffic until AdSense earns about $500 a month. The publisher id is `pub-9332749804326149`.

## How to run the next day

1. Read the latest entry under Daily ships and skip anything already marked shipped.
2. Pick exactly three items that are not shipped yet:
   - one site improvement (technical, UX, or SEO, usually in `scripts/build.mjs` or a shared template)
   - one update to an existing URL
   - one new URL, linked from relevant pages and included in the sitemap
3. Prefer the top of the backlog. If a new Search Console export is attached, refresh the baseline section and reorder the backlog before choosing.
4. Do not invent hours, prices, or dates. A fact needs a field in `data/listings.json` or a public page you checked, with the date written on the page. Hedge when the listing and the operator disagree.
5. Keep ads within the existing slots in `AD_SLOTS`. Do not add more units to chase revenue. `ads.txt` must stay exactly `google.com, pub-9332749804326149, DIRECT, f08c47fec0942fa0`.
6. `npm test` (build, then `scripts/check.mjs`). Titles must be 60 characters or fewer. Meta descriptions must be 150 to 160.
7. Branch from production with the `cursor/<name>-<suffix>` prefix required for that run. Open the PR against `claude/gifted-knuth-eswxtl` and merge it when checks pass.
8. Append the day's entry here in the same commit as the work. Name the live URLs.
9. Enrich one rink listing a day. Pick the listing page with the most 28-day clicks (ties on impressions) that is not already under Enriched listings. Research it, add an entry to `data/enrichment.json` (see Enriched listings), and add the rink to the table below.

## How the site is built

Static generator. `scripts/build.mjs` reads `data/listings.json` and `src/pages/**/*.html`, writes `dist/`. Vercel runs `npm run build` and publishes `dist/` (`vercel.json`). There is no server render.

Page types that matter for growth:

- `/states/<state>/` money pages for "ice skating near me"
- `/<state>/<city>/` and `/<state>/<city>/<rink>/` generated from listings
- `/find/<type>/` and `/find/<type>/<state>/`
- `/near/<metro>/`, `/near/<metro>/christmas-ice-skating/`, `/near/<metro>/outdoor-ice-rinks/` only when at least three listings qualify
- `/outdoor-ice-skating/` national guide
- `/blog/<slug>/` hand-written guides in `src/pages/blog/`
- Rink-specific corrections live in `scripts/lib/rink-notes.mjs`, keyed by Google place id, so the next Outscraper import does not wipe them

`npm test` fails on a title over 60 characters, a description outside 150 to 160, a broken internal link, a non-www absolute URL, invalid JSON-LD, or a sitemap URL that is missing or noindex.

## Production

Confirmed from Vercel project `iceskatingnearyou.com` (`prj_wMadVo8IpzDktbi25xoO3sQtBd6r`, team `team_jULpSbO6SwzmLMpMm18nLtQP`), not from the git default alone.

- Production branch: `claude/gifted-knuth-eswxtl`. Every recent production deployment, including the live one, has `githubCommitRef` set to that branch.
- Live deployment when this log was created: `dpl_7qMm6Lb3a1cTbtS6FPojMuUCSon6`, commit `917685f` ("Manual AdSense units: square, vertical, horizontal").
- Canonical host: `https://www.iceskatingnearyou.com`. The apex domain 301s to www (`redirectStatusCode` 301 on `iceskatingnearyou.com`).
- `ads.txt` is already written by the build with the required line. Manual slots are filled: square `2166815448`, vertical `5763666715`, horizontal `8358040461`. Do not add a fourth pattern.

## Baseline

Source: Search Console export `gsc-2026-12-15.json` for `sc-domain:iceskatingnearyou.com`. Current window 2026-11-15 to 2026-12-12 versus prior window 2026-10-18 to 2026-11-14. Page table is the top 1,000 rows. Query table is the top 1,000. Page+query is the top 5,000. The 2026-12-14 baseline (750 clicks, 133,157 impressions, position 17.4) is retired. The top-page table under this heading is still that prior export. The December 15 striking-distance list is in the daily ship.

- Clicks 759 vs 468. Impressions 132,727 vs 90,266. Average position 17.5 vs 12.6. CTR about 0.57% vs 0.52%.
- Position is still worse than the prior window while impressions are higher. "Ice skating near me" is 14 clicks and 2,365 impressions at position 9.8. "Outdoor ice skating near me" is 2 clicks and 448 impressions at position 9.5. `/outdoor-ice-skating/` is still absent from the top 1,000 pages. Ice Palace Hawaii is 690 impressions, 0 clicks, position 15.3. Manhattan Ice Rink in Kansas is 580 impressions, 0 clicks, position 10.6.
- Page+query has no Body Zone row in the top 5,000. The query table still has "body zone ice skating" (105 impressions, 0 clicks, position 14.3), "bodyzone ice skating" (92, 0 clicks, position 13.2), and "body zone public skating" (88, 0 clicks, position 12.1). "Public ice skating near me" is 120 impressions at position 12.7, "open skate near me" is 61 at 9.9, and "open ice skating near me" is 41 at 8.4. Their page+query landings are scattered one- and two-impression rows, not one URL. Lane Ice Center's only page+query row is "lane ice center" (67 impressions, 2 clicks, position 6.2). The page itself is 292 impressions at position 12.2.

### Top pages in the current window

| Impr. | Clicks | CTR | Pos. | URL |
| ---: | ---: | ---: | ---: | --- |
| 1,663 | 9 | 0.54% | 9.2 | `/california/turlock/fields-of-ice-outdoor-seasonal-ice-skating-rink/` |
| 1,583 | 2 | 0.13% | 9.2 | `/colorado/lakewood/the-rink-at-belmar/` |
| 1,479 | 6 | 0.41% | 11.2 | `/states/north-carolina/` |
| 1,204 | 1 | 0.08% | 7.2 | `/blog/ice-skating-with-kids/` |
| 1,036 | 3 | 0.29% | 10.6 | `/kansas/leawood/the-ice-at-park-place/` |
| 970 | 34 | 3.51% | 7.8 | `/new-york/tuxedo-park/the-village-at-tuxedo-reserve/` |
| 923 | 3 | 0.33% | 10.7 | `/california/city-of-atwater/the-rink-at-castle/` |
| 856 | 5 | 0.58% | 20.4 | `/states/virginia/` |
| 762 | 2 | 0.26% | 17.4 | `/pennsylvania/reading/body-zone-sports-and-wellness-complex/` |

Belmar was rewritten on the morning of 2026-12-09. The page is still 1,583 impressions at 0.13% CTR. Do not rewrite it again unless the operator page changes. Downtown Cuyahoga Falls was not in the top 500. Ice Palace Hawaii was not in the top 500. Virginia rose to 856 impressions at position 20.4. Body Zone in Reading is 762 impressions at 0.26% CTR, position 17.4.

### Top queries

| Impr. | Clicks | CTR | Pos. | Query |
| ---: | ---: | ---: | ---: | --- |
| 2,496 | 14 | 0.56% | 9.8 | ice skating near me |
| 656 | 2 | 0.30% | 8.8 | ice rinks near me |
| 586 | 2 | 0.34% | 8.1 | ice rink near me |
| 479 | 2 | 0.42% | 10.9 | ice skating |
| 473 | 2 | 0.42% | 8.2 | ice skating rinks near me |
| 448 | 5 | 1.12% | 7.9 | ice skating rink near me |
| 435 | 2 | 0.46% | 9.7 | outdoor ice skating near me |
| 371 | 1 | 0.27% | 9.8 | belmar ice rink |
| 146 | 2 | 1.37% | 7.6 | indoor ice skating near me |
| 120 | 1 | 0.83% | 12.7 | public ice skating near me |
| 80 | 1 | 1.25% | 6.5 | herbert wells ice rink public skate hours |
| 54 | 1 | 1.85% | 8.5 | ice skating near me open now |

This export has no page+query rows, so landing pages for those queries are not restated. "Outdoor ice skating near me" is 435 impressions at position 9.7. The national outdoor guide still had no rows in the top 500. State outdoor tag pages did: Illinois 562 impressions at position 38.3, Ohio 401 at 31.0, North Carolina 352 at 23.3, Kentucky 177 at 14.8. `/blog/public-skating-sessions-explained/` had 645 impressions at position 9.0. Do not write a second generic hours guide. "Holiday ice skating near me" was 32 impressions at position 8.3. "Christmas ice skating near me" was 14 impressions at position 7.5. "Ice skating near me open now" was 54 impressions at position 8.5. "Ice skating classes near me" was not in the top 1,000 queries. "Herbert wells ice rink public skate hours" was 80 impressions at position 6.5.

### Striking distance and weak CTR

Position 5 to 20 with real impressions is still where the clicks are. CTR on the biggest URLs is under 1%:

- Belmar, 1,583 impressions, 0.13% CTR, position 9.2. Do not rewrite it again unless the operator page changes.
- Fields of Ice, 1,663 impressions, 0.54% CTR, position 9.2. Enriched 2026-12-11. Do not rewrite it again unless the operator page changes.
- North Carolina, 1,479 impressions, 0.41% CTR, position 11.2. The state description already names Charlotte, Greensboro, and Raleigh. Do not rewrite that description unless a newer export shows the snippet failed.
- `/blog/ice-skating-with-kids/`, 1,257 impressions, 1 click, position 7.3 in the window ending 2026-12-12. Page+query now shows age queries at positions 3 to 7 with 0 clicks, led by "what age can kids ice skate" (46 impressions, position 5.4). Title and the opening answer were updated 2026-12-15. Do not rewrite that title again unless a newer export shows the age snippet still failed.
- The Ice at Park Place, 1,036 impressions, 0.29% CTR, position 10.6. Updated 2026-12-11.
- The Rink at Castle, 923 impressions, 0.33% CTR, position 10.7. Updated 2026-12-12.
- Ice Palace Hawaii was not in the top 500 pages in the window ending 2026-12-11. Do not treat the old 772-impression row as current.
- Body Zone in Reading, 762 impressions, 0.26% CTR, position 17.4. Updated 2026-12-14 from the operator public-skating page. Do not rewrite it again unless that page changes. Queries in the query table, not in the page+query top 5,000: "body zone ice skating" (105 impressions, 0 clicks, position 14.3), "bodyzone ice skating" (92, position 13.2), and "body zone public skating" (88, position 12.1).
- Virginia, 856 impressions, 0.58% CTR, position 20.4.
- Review queries are a separate weak-CTR set. "Bayville winter wonderland reviews" was 87 impressions at position 11.2 with 0 clicks. "Brewster ice arena reviews" was 52 impressions at position 9.4. The default rink lede now includes the Google rating.

## Backlog

Status values: `ready`, `shipped`, `blocked`. Ship from the top of each list. Re-rank when a new export arrives.

### Site improvements

| ID | Status | Item |
| --- | --- | --- |
| S1 | shipped 2026-12-09 | Rink titles and meta descriptions now say "ice skating" when the business name does not. See `rinkPageTitle` in `scripts/build.mjs`. |
| S2 | shipped 2026-12-09 | State-hub descriptions now name the cities with the most listings and say "ice rinks near you". North Carolina (1,221 impr., 0.49% CTR, pos. 10.8) is the largest hub in the new export. See `stateHubDescription` in `scripts/build.mjs`. |
| S3 | ready | Hours queries still open after Herbert Wells shipped as U3 on 2026-12-13: Amelia Park public skate hours (22 impr., position 9.8), Brady's Run public skate hours (21 plus 11). Grant Park and Butte are already enriched. Only rewrite the hours block when a primary source distinguishes public skate from building hours. Do not put "public skate hours" in a title if the only source is the Google weekly string. |
| S4 | shipped 2026-12-12 | Default rink ledes and the front of default meta descriptions now include the Google rating. "Bayville winter wonderland reviews" was 87 impressions, 0 clicks, position 11.2. Custom rink notes keep their own lede and description. Titles were left alone so "ice skating" stays first. |
| S5 | shipped 2026-12-13 | `/outdoor-ice-skating/` still had no rows in the top 500 while state outdoor tag pages did. Every outdoor find page now links to that national guide and says the tag list is not the wording-checked list. No second national URL. |
| S6 | ready | Apex leftovers. 73 impressions, mostly redirected `/blog/best-*-in-<state>/` URLs. The 301 is already in place. Use Search Console URL inspection later if www replacements are not being swapped in. Not a code change by itself. Kentucky's outdoor find page still has an apex row in the 2026-12-10 export. |
| S7 | shipped 2026-12-10 | Outdoor and indoor find titles now say "ice skating". "Outdoor ice skating near me" was 437 impressions at position 9.7 and was landing on state find pages titled "Outdoor Ice Rinks". "Indoor ice skating near me" was 144 impressions at position 7.3. See `findQueryLabel` in `scripts/build.mjs`. |
| S8 | shipped 2026-12-11 | Lessons find titles, H1s, and descriptions now say "Ice Skating Classes". "Ice skating classes near me" was 1,153 impressions, 0 clicks, position 7.9, and Maryland's lessons page alone had 599 impressions at position 7.0. See `findQueryLabel` in `scripts/build.mjs`. |
| S10 | shipped 2026-12-14 | Google website buttons had stored the query string as `%3F` and `%26`, so the href path was not a real URL. About 60 listings. Decode once in `repairEncodedWebsite` in `scripts/build.mjs`. Body Zone's note points at the public skating page instead of the decoded homepage. |
| S11 | shipped 2026-12-15 | Lessons state-page descriptions now name the cities with the most lesson-tagged listings. "Ice skating classes near me" was still 0 clicks at position 7.1 on Maryland (395 impressions) and position 8.6 on Michigan (402). S8 had already put "Ice Skating Classes" in the title. See `lessonCityDescription` in `scripts/build.mjs`. |

### Page updates

| ID | Status | Item |
| --- | --- | --- |
| U1 | shipped 2026-12-09 | `/colorado/lakewood/the-rink-at-belmar/`. Season copy, operator URL, and query title. Note stays in `scripts/lib/rink-notes.mjs`. |
| U2 | shipped 2026-12-09 | `/california/turlock/fields-of-ice-outdoor-seasonal-ice-skating-rink/`. In the full export: 1,574 impr., 0.44% CTR, pos. 9.1. Queries include "fields of ice" (234), "turlock ice skating rink" (49), "fields of ice reviews" (27 at pos. 5.1), "ram farms ice skating" (33). Note stays in `scripts/lib/rink-notes.mjs`. |
| U3 | shipped 2026-12-13 | `/maryland/college-park/herbert-wells-ice-rink/`. The county page re-read December 13, 2026 prints October 2026–April 2027 public skating hours separate from office hours. The query was 80 impressions at position 6.5. Google's weekly string is the office hours and is not in JSON-LD. |
| U4 | ready | `/states/north-carolina/`. 1,221 impr., 0.49% CTR, pos. 10.8. S2 already changed the description. Do not rewrite the title again unless a newer export shows the new snippet failed. |
| U5 | shipped 2026-12-10 | `/states/missouri/`. In the 2026-12-10 export: 747 impr., 5 clicks, 0.67% CTR, pos. 19.7 (was 240 impr. at pos. 10.3). Title and the S2 description were left alone. The body now has an "Ice skating in Missouri" section from the directory's own listings. The old `/blog/best-ice-skating-rinks-in-missouri/` URL still had 183 impr. at pos. 16.7 and already 301s here. |
| U6 | shipped 2026-12-09 | `/new-york/tuxedo-park/the-village-at-tuxedo-reserve/`. Fully enriched (see Enriched listings). 47 clicks and 1,002 impr. in the 28 days to 2026-12-08, the top listing page by clicks. |
| U7 | ready | `/illinois/chicago/millennium-park-ice-rink/`. 41 impr., "millennium park ice skating", pos. 11.5. |
| U8 | ready | `/states/south-carolina/`. The old blog URL still shows 31 impr. at pos. 6.8 for "ice skating sc" and "ice skating in south carolina", and it 301s here. The state title should meet that query once Google swaps the URL. |
| U9 | shipped 2026-12-11 | `/kansas/leawood/the-ice-at-park-place/`. In the 2026-12-11 export: 1,041 impr., 3 clicks, 0.29% CTR, pos. 10.5. The operator page states the season and does not print session hours or prices. A December 1 guide is quoted and labeled as a guide. |
| U10 | ready | `/oregon/eugene/lane-ice-center/`. 81 impr. at pos. 5.7 and 4.94% CTR. Closest branded page to a move up. Light touch only. |
| U11 | shipped 2026-12-12 | `/california/city-of-atwater/the-rink-at-castle/`. In the 2026-12-12 export: 909 impr., 3 clicks, 0.33% CTR, pos. 10.7. The operator page states the season and does not print a public skate grid or an admission price. Downtown Cuyahoga Falls was not in the top 1,000. |
| U12 | shipped 2026-12-14 | `/pennsylvania/reading/body-zone-sports-and-wellness-complex/`. 762 impr., 2 clicks, 0.26% CTR, pos. 17.4. The public skating page, checked December 14, 2026, lists $15 with skates and December session times that do not print a year. Fitness hours match Google and are not the session. |
| U13 | shipped 2026-12-15 | `/blog/ice-skating-with-kids/`. 1,257 impr., 1 click, pos. 7.3. Page+query age queries were positions 3 to 7 with 0 clicks. Title is now "What Age Can Kids Ice Skate? Parent Guide". Do not rewrite that title again unless a newer export shows the snippet failed. |

### New pages

| ID | Status | Item |
| --- | --- | --- |
| N1 | shipped 2026-12-09 | `/blog/ice-skating-near-denver-this-winter/`. Denver has no outdoor hub, and Belmar was missing from that guide. |
| N2 | ready | A Turlock or Central Valley seasonal page only if a later export shows Fields of Ice is one of several outdoor listings sharing the query. Do not split the Fields of Ice URL while it holds 1,574 impressions. |
| N3 | ready | Charlotte or Raleigh "near me" pages only if a newer export shows those metros, not the North Carolina state URL, collecting impressions. Both metros already exist under `/near/` when they clear three rinks. |
| N4 | shipped 2026-12-11 | `/blog/outdoor-ice-skating-new-jersey-december-2026/`. "Outdoor ice skating near me" was 437 impressions at position 9.7 and New Jersey's outdoor find page was a landing (38 impressions at position 9.6). The guide quotes Camden County, Middlesex County, and Livingston, checked December 11, 2026. It is not a second national outdoor URL. |
| N5 | ready | A public-skate-hours explainer already exists at `/blog/public-skating-sessions-explained/` and got no rows in the old sample. In the full export that URL has 642 impressions, 0.78% CTR, position 8.4. Do not write a second generic hours guide. Put hours on the rink pages in S3 instead, or rewrite this URL's snippet if a later export shows the queries. |
| N6 | shipped 2026-12-09 | `/blog/holiday-ice-skating-december-2026/`. "Holiday ice skating near me" (32 impr., pos. 8.7) had no dedicated page. December 2026 openings that are missing from the October import are quoted from operator or news pages checked December 9, 2026. |
| N7 | shipped 2026-12-10 | `/blog/outdoor-ice-skating-central-iowa-december-2026/`. Ames ice skating queries were at positions 37 to 80, and the national outdoor guide still had no rows. The page quotes city sites checked December 10, 2026 and KCCI's December 2, 2026 list. It is not a second national outdoor URL. Herbert Wells stays on its existing rink URL (77 impr., pos. 6.2 for "public skate hours"). Do not add a second hours URL. |
| N8 | shipped 2026-12-12 | `/blog/holiday-ice-skating-southern-california-2026/`. Christmas week hours. "Christmas ice skating near me" was 14 impr. at pos. 7.5. The page quotes Pershing Square and L.A. LIVE, checked December 12, 2026. It is not a second national outdoor URL. |
| N9 | shipped 2026-12-13 | `/blog/christmas-ice-skating-washington-dc-2026/`. "Christmas ice skating near me" was still 14 impressions at position 7.5, and Virginia's state page was 856 impressions at position 20.4. The page quotes The Wharf, Reston, and Cameron Run, checked December 13, 2026. It is not a second national outdoor URL. |
| N10 | shipped 2026-12-14 | `/public-ice-skating-near-me/`. "Public ice skating near me" was 120 impressions at position 12.7, "open skate near me" was 61 at 9.9, and "open ice skating near me" was 41 at 8.4. No URL matched them. The page lists 66 listings whose own text says public skate or open skate. It is not a second hours guide. |
| N11 | shipped 2026-12-15 | `/blog/new-years-eve-ice-skating-2026/`. No New Year's Eve URL was in the page or page+query tables. The page quotes Bee Cave, Baltimore Inner Harbor, Great Neck, Hartford, and Empire State Plaza, checked December 15, 2026. It is not a second December holiday guide. |

## Enriched listings

One rink listing a day gets the full treatment: exact prices, public skate hours, season and holiday dates, parking and transit, lessons and parties, rules and amenities, 3 to 5 places to eat and 3 to 5 things to do nearby (each with a distance), FAQs, and a "Prices and hours last checked <date>" line.

How it works:

- Content lives in `data/enrichment.json`, keyed by Google place id. The renderer is `scripts/lib/rink-enrichment.mjs`, called from the rink loop in `scripts/build.mjs`. It adds the sections, appends the FAQs (which also feed FAQ JSON-LD), replaces the Google "Hours of operation" block with the operator hours, overrides the Hours row in Rink details, and writes `openingHoursSpecification` with `validFrom` and `validThrough` for the season.
- Title, description, lede and the address, hours and phone FAQs still go in `scripts/lib/rink-notes.mjs` for the same place id. Keep the title at 60 characters or fewer and the description at 150 to 160.
- Every block carries source links. Put anything that no public page confirms under `confirm` so the page tells visitors to ask the rink. Do not publish template placeholders from operator sites (a page that still says `[OPEN]` or `$[ ]` is not a source).
- Keep the ad slots as they are. The enriched sections sit above the existing mid ad.
- Pick the next rink from the Search Console page report (28 days, individual listing pages only, no hubs or guides). Butte Community Ice Center is in Butte, Montana, not Chico, California. That earlier line was wrong. Butte was enriched on 2026-12-13. Cuddy Family Lake Ice Skating was enriched on 2026-12-14. Bobby Hull Community Ice Rink in Cicero was enriched on 2026-12-15 (5 clicks / 464 impressions, position 8.4, in the window ending 2026-12-12). Next: S.M.A.C. in West Bloomfield Township, Michigan (5 clicks / 53 impressions, position 11.6). Sheldon Lake in Fort Collins also had 5 clicks, on 16 impressions, so impressions break the tie toward S.M.A.C. Do not enrich Long Beach, Fields of Ice, Butte, Cuddy, or Bobby Hull again. North River Ames was enriched 2026-12-10. Skipped on purpose: Centennial Park Ice Skating and Volleyball Basin, Spring TX (14 clicks / 65 impressions in this window), which has no website, phone, rating or other sign that a rink exists. Consider a noindex or blocklist entry for it instead of enriching it.
- Some operator sites block automated fetches (skatepierre.com, skatingatsilverspring.com, wintersvillage.com, thescny.org is a 2018 stub). When that happens, use tourism boards, county and city pages and dated news, label each fact with its source and date, and list the rest under `confirm`. Do not present old or unofficial prices as current.
- Renderer options added with the second batch: `notice` (a boxed status line, used when a rink's season is unconfirmed), `operatorLabel`, `sections[]` (free paragraphs and lists), several sessions per day via `rows[].windows`, `hours.noStructuredHours` (show the table but skip JSON-LD when the schedule is last season's), optional `prices.rows`, `contact.phone`, and the `hours` block may be omitted so the Google hours stay (add `hoursCaution` in rink-notes).

| Rink | Page | Enriched | 28-day clicks / impr. when picked |
| --- | --- | --- | --- |
| The Village Ice at The Village at Tuxedo Reserve | `/new-york/tuxedo-park/the-village-at-tuxedo-reserve/` | 2026-12-09 | 47 / 1,002 |
| Grant Park Skating Rink, Hewlett NY | `/new-york/hewlett/grant-park-skating-rink/` | 2026-12-09 | 12 / 347 |
| PAYSA Ice Rink, Pierre SD | `/south-dakota/pierre/paysa-ice-rink/` | 2026-12-09 | 12 / 175 |
| De Matteis Ice Rink, Uniondale NY | `/new-york/uniondale/de-matteis-ice-rink/` | 2026-12-09 | 9 / 199 |
| Winter's Village at Green Valley Ranch, Henderson NV | `/nevada/henderson/winter-s-village-at-green-valley-ranch/` | 2026-12-09 | 8 / 120 |
| Silver Spring Ice Skating (Tristate Ice Management), MD | `/maryland/silver-spring/tristate-ice-management-ice-skating/` | 2026-12-09 | 8 / 112 |
| North River Seasonal Ice Skating Rink, Ames IA | `/iowa/ames/north-river-seasonal-ice-skating-rink/` | 2026-12-10 | 8 / 29 |
| Fields of Ice, Turlock CA | `/california/turlock/fields-of-ice-outdoor-seasonal-ice-skating-rink/` | 2026-12-11 | 7 / 1,622 |
| LA Kings Holiday Ice at The Pike Outlets, Long Beach CA | `/california/long-beach/la-kings-holiday-ice-pike-outlets/` | 2026-12-12 | 6 / 237 |
| Butte Community Ice Center, Butte MT | `/montana/butte/butte-community-ice-center/` | 2026-12-13 | 6 / 171 |
| Cuddy Family Lake Ice Skating, Anchorage AK | `/alaska/anchorage/cuddy-family-lake-ice-skating/` | 2026-12-14 | 5 / 66 |
| Bobby Hull Community Ice Rink, Cicero IL | `/illinois/cicero/bobby-hull-community-ice-rink/` | 2026-12-15 | 5 / 464 |

## Linkable assets

Original pages built from this directory's own listings, meant to be cited. Each one needs a methodology, a last-updated date, and a cite-or-embed snippet. Do not publish a second national count that repeats the table below.

| ID | Status | Page | Outreach to try |
| --- | --- | --- | --- |
| L1 | shipped 2026-12-14 | `/us-ice-rinks-by-state/` | National Recreation and Park Association research (nrpa.org). Ice Skating Institute (skateisi.org). Anchorage Parks and Recreation, because Alaska leads listings per 100,000 residents in this count (6.78, from 50 listings). Minnesota Recreation and Park Association, because Minnesota has the most listings (189). A data desk that republishes state rankings with a citation, such as Stacker. |
| L2 | shipped 2026-12-15 | `/cheapest-public-ice-skating-by-state/` | Barnstable Recreation or Hyannis Youth and Community Center, because the lowest comparison figure in the file is their $3 senior/military piece (the same string lists $8 for adults 18+). Manhattan Parks and Recreation (mhkprd.com), because $3.50 adult or child at Manhattan Ice Rink is the lowest single rate that names both adults and children. U.S. National Whitewater Center, because $26 is the highest comparison figure. Ice Skating Institute (skateisi.org). National Recreation and Park Association research (nrpa.org). |

The L1 count uses the 1,811 listings the state pages publish, from the October 8, 2026 Google import, and the Census Bureau July 1, 2025 state population (NST-EST2025-ALLDATA, retrieved December 14, 2026). Outdoor and seasonal columns are text tags, not site visits. 203 temporarily closed listings stay in the count. Last updated December 14, 2026.

L2 uses the 121 published listings that have a dollar amount in `data/prices.json`. The comparison figure is the lowest dollar in the admission string, after a piece that says "and under" is left out when the string has another price. Toddler rates do not set the rank. A senior, military, resident, or weekday rate still can. The full admission string is on the page. Price-checked dates are the dates stored with each row, mostly December 12, 2026. The comparison was assembled December 15, 2026. It is not a second national rink count.

## Daily ships

### 2026-12-09

Search Console window used: 2026-11-08 to 2026-12-07 (200 page + query rows).

- Site improvement: S1. Rink titles and descriptions now include "ice skating" when the name does not. Example that is not the custom Belmar title: "The Village at Tuxedo Reserve Ice Skating, Tuxedo Park, NY". Ads and `ads.txt` were already correct, and the apex already 301s to www, so those were not the gap.
- Updated page: U1. [The Rink at Belmar](https://www.iceskatingnearyou.com/colorado/lakewood/the-rink-at-belmar/). Title is now "Belmar Ice Skating Rink in Lakewood, CO". The season section quotes the operator page checked December 9, 2026 (open November 20, 2026 through January 31, 2027), replaces the summer roller URL, and labels the imported Google hours as not the public skate schedule. Structured opening hours for this rink are omitted so the bad Google string is not repeated in JSON-LD. The Google street address is kept and the operator address is shown beside it.
- New page: N1. [Ice skating near Denver this winter](https://www.iceskatingnearyou.com/blog/ice-skating-near-denver-this-winter/). Linked from the homepage hub, the Colorado state page, the Lakewood city page, the Denver metro page, the national outdoor guide, and the Belmar rink page. In the sitemap via the blog build.
- Build: `npm test`.
- Next up if the export is unchanged: U2 Fields of Ice, then S2 North Carolina snippet, then N4 or S5. Do not rewrite Belmar again unless the operator page changes.

### 2026-12-09 (full Search Console export)

Search Console window: 2026-11-10 to 2026-12-07 versus 2026-10-13 to 2026-11-09. Property totals: clicks 753 vs 311 (+142%), impressions 136,824 vs 59,878 (+128%), average position 16.5 vs 12.3, CTR about 0.55%. Page and query tables are the top 1,000 rows.

- Site improvement: S2. State-hub meta descriptions now name the cities with the most listings and say "ice rinks near you", which matches "ice skating near me" (2,938 impressions, position 9.6) and "ice rinks near me" (678 impressions, position 8.7). Example: North Carolina's description is "Find ice rinks near you in North Carolina: Charlotte, Greensboro and Raleigh. 22 listings with hours, phones and addresses. Check session times first." Titles were left alone. No new ad units.
- Updated page: U2. [Fields of Ice in Turlock](https://www.iceskatingnearyou.com/california/turlock/fields-of-ice-outdoor-seasonal-ice-skating-rink/). 1,574 impressions, 0.44% CTR, position 9.1. Title is now "Fields of Ice Turlock: Hours & Reviews". The season section quotes turlockfieldsofice.com, checked December 9, 2026: weekday hours, weekend session times, holiday hours, the two unlabeled admission pairs, season passes, and the December 24, 2026 bundle deadline. The Google "temporarily closed" banner is suppressed because that flag is the October 8 import and the operator page is written as the current season. The homepage does not print an opening or closing date. The Modesto Bee's November 17, 2026 report (planned open November 22 through January 18) is cited as a news report, not as an operator date. R.A.M. Farms is linked as a separate listing at the same address.
- New page: N6. [Holiday ice skating near me in December 2026](https://www.iceskatingnearyou.com/blog/holiday-ice-skating-december-2026/). Fills "holiday ice skating near me" (32 impressions, position 8.7), which had been landing on the Illinois seasonal list. Quotes, with the check date: Fields of Ice; the Mid Valley Times report on Selma (November 30, 2026); Ice at The Oaks (opens December 11, 2026); the City of West Hollywood news post for the WeHo Winter Ice Rink (November 5, 2026); Empire State Plaza (already in the directory); the City of Martinsville page for Uptown Nights on Ice; and the Brandywine Museum announcement (opens December 18, 2026). Linked from the homepage hub, the outdoor guide, outdoor and seasonal find pages, the California, New York, Virginia, and Pennsylvania state pages, and the Fields of Ice rink page. In the sitemap.
- Build: `npm test` (build, then `scripts/check.mjs`). All checks passed.
- Next up: U9 The Ice at Park Place (1,006 impressions, 0.20% CTR, position 10.4), then The Rink at Castle in Atwater or Ice Palace Hawaii, then S5 if the outdoor guide is still absent from Search Console. Do not rewrite Belmar, Fields of Ice, or the state descriptions unless the source page changes. N4 (a New Jersey December city guide) is still open. N2 stays blocked while Fields of Ice holds the Turlock query.

### 2026-12-09 (enriched listing)

Search Console window used: 2026-11-11 to 2026-12-08, by page. The top individual listing page was The Village at Tuxedo Reserve, Tuxedo NY: 47 clicks, 1,002 impressions, position 7.5. Its top queries are "tuxedo ice rink" (84 impr.) and "tuxedo reserve ice rink" (85 impr.).

- Enriched listing: [The Village Ice at Tuxedo Reserve](https://www.iceskatingnearyou.com/new-york/tuxedo-park/the-village-at-tuxedo-reserve/). The rink opened November 21, 2026, and the October import still shows Google's "Open 24 hours". New sections: prices (launch figures from Hudson Valley Magazine, November 16, 2026, labeled as such because the operator's ticket calendar is not readable without a browser), public skate hours and season (November 21, 2026 to February 28, 2027) from the operator page, December events, parking, transit and accessibility, lessons and parties (no prices published), amenities, five places to eat in Sloatsburg and Tuxedo, four things to do nearby with distances, visitor tips, a list of details to confirm with the rink, and nine FAQs. Every block links its sources. The line "Prices and hours last checked Dec 9, 2026" is on the page. The operator's FAQ, lessons, party, season pass and plan-your-visit pages were unfilled templates on December 9, so none of their placeholders were used.
- Site improvement: a reusable enrichment data model (`data/enrichment.json` plus `scripts/lib/rink-enrichment.mjs`). Structured data now carries the operator hours with season validity instead of the Google 24-hour string, plus the nine FAQs.
- Title is now "Tuxedo Reserve Ice Rink: Village Ice Hours & Prices" and the description names the season, admission, rental and parking.
- Build: `npm test`. All checks passed.
- Next up: the next candidate in Enriched listings.

### 2026-12-09 (enriched listings, batch of five)

Search Console window used: 2026-11-11 to 2026-12-08, by page. The next five individual rink pages after Village Ice were: Grant Park Skating Rink (12 clicks / 347 impressions), PAYSA Ice Rink (12 / 175), De Matteis Ice Rink (9 / 199), Winter's Village at Green Valley Ranch (8 / 120) and Tristate Ice Management in Silver Spring (8 / 112). Centennial Park Ice Skating and Volleyball Basin, Spring TX (10 / 57) was skipped because no evidence of a real rink exists.

- Grant Park: Nassau County fees ($10 / $6 with Leisure Pass, $15 / $10 without, $5 for seniors, veterans and others, $5 rental, season passes, ice rental) and the county's session flyer, which is titled 2025-2026. No 2026-27 flyer was posted, so the page says so and tells visitors to call 516-571-7821. Structured hours are skipped on purpose. The Google "Open 24 hours" entries are replaced by the flyer table.
- PAYSA: only the building hours on Google, year-round public skating and programs from Travel South Dakota, and the 2020 Sunday open-skate times and prices (labeled old). Email skatepierre1@gmail.com is the contact. The Google hours table stays.
- De Matteis: no current schedule or prices exist online. The page uses Long Island Press (Jan 2020) as dated figures, notes that sources disagree on indoor or outdoor, and points to the Northwell Health Ice Center public sessions 1.5 miles away.
- Winter's Village: could not confirm the rink is running in 2026-27, and says so in a notice. The page lists resort dining and the confirmed holiday attractions nearby.
- Silver Spring (Veterans Plaza): season Dec 4, 2026 to Mar 1, 2027, per-day hours, holiday hours, $13 / $12 / $12 admission, $5 rental, county garage rates, and last season's weekend classes (labeled 2025-26).
- Each page has 5 or more FAQs, food and things to do with approximate distances, a "confirm with the rink" list, and the line "Prices and hours last checked Dec 9, 2026".
- Build: `npm test`. All checks passed.
- Next up: Fields of Ice (convert its hand-written note to the data model), then LA Kings Holiday Ice at Pike Outlets.

### 2026-12-10

Search Console window: 2026-11-12 to 2026-12-09 versus 2026-10-15 to 2026-11-11. Property totals: clicks 741 vs 372 (+99%), impressions 133,518 vs 71,261 (+87%), average position 17.0 vs 12.3, CTR about 0.55%. Page and query tables are the top 1,000 rows. Page+query is the top 5,000.

- Site improvement: S7. Outdoor and indoor find pages now say "ice skating" in the title, H1, and description. Example: [outdoor ice skating near me in Illinois](https://www.iceskatingnearyou.com/find/outdoor-ice-rinks/illinois/) was "Outdoor Ice Rinks Near Me in Illinois". "Outdoor ice skating near me" had 437 impressions at position 9.7 and was landing on those state find pages, not on `/outdoor-ice-skating/` (still no rows in this export). "Indoor ice skating near me" had 144 impressions at position 7.3. No new ad units. `ads.txt` was not changed.
- Updated page: U5. [Ice skating rinks in Missouri](https://www.iceskatingnearyou.com/states/missouri/). 747 impressions, 5 clicks, position 19.7, down from position 10.3 on 240 impressions in the prior window. The S2 description was left in place. A new section names Centene Community Ice Center, Steinberg Skating Rink, Crown Center Ice Terrace, Brightspeed Ice Park, Bode Ice Arena, and Queeny Park Rink from this directory, and it says the old best-rinks blog URL redirects here. That old URL still had 183 impressions at position 16.7. "Ice skating in Missouri" (30 impressions) was sitting on the indoor find page at position 87.9.
- New page: N7. [Outdoor ice skating in central Iowa](https://www.iceskatingnearyou.com/blog/outdoor-ice-skating-central-iowa-december-2026/). Ames queries such as "ames ice skating" were at position 80.8 with 4 impressions. The page quotes the City of Ames, the City of Des Moines, the City of Johnston, and the City of Ankeny, checked December 10, 2026, plus KCCI's December 2, 2026 guide and the Iowa Wild's January 16, 2026 release. Ankeny's city heading said the rink is closed for the season, and the page says so. Linked from the homepage hub, the Iowa state page, the Ames and Des Moines city pages, the outdoor guide, the holiday guide, and the North River rink page. Iowa has no outdoor find page, because these community rinks are not tagged outdoor in the October import. In the sitemap.
- Enriched listing: [North River Seasonal Ice Skating Rink](https://www.iceskatingnearyou.com/iowa/ames/north-river-seasonal-ice-skating-rink/). 8 clicks and 29 impressions, position 7.0, the highest-click individual listing that was not yet enriched. The City of Ames page puts two portable rinks at River Valley Park, 725 E 13th St. Admission is free per KCCI. There is no skate rental. Park hours are 6 a.m. to 10:30 p.m. daily. No 2026-27 opening date is published, so structured opening hours were omitted on purpose. Food and things to do use straight-line distances from the North River Valley Park map point. The line "Prices and hours last checked Dec 10, 2026" is on the page.
- Herbert Wells was not given a new URL. The existing rink page already ranks position 6.2 for "herbert wells ice rink public skate hours" (77 impressions, 1 click). A second hours page would split that query. U3 stays open until a primary source distinguishes public skate from building hours.
- Build: `npm test` (build, then `scripts/check.mjs`). All checks passed.
- Next up: U3 Herbert Wells only if a primary source publishes public skate hours, then U9 The Ice at Park Place (1,040 impressions, position 10.5). Next enrichment: Fields of Ice, converting the hand-written note into `data/enrichment.json`, then LA Kings Holiday Ice at Pike Outlets. Do not rewrite Belmar, Fields of Ice's season copy, or the state-hub descriptions unless the source page changes.

### 2026-12-11

Search Console window: 2026-11-12 to 2026-12-09 versus 2026-10-15 to 2026-11-11. Property totals: clicks 742 vs 372, impressions 133,698 vs 71,261, average position 17.0 vs 12.3. Same window as the December 10 export. The totals moved from 741 clicks and 133,518 impressions.

- Site improvement: S8. Lessons find pages now say "Ice Skating Classes" in the title, H1, and description. Example: [ice skating classes near me in Maryland](https://www.iceskatingnearyou.com/find/ice-skating-lessons/maryland/). "Ice skating classes near me" had 1,153 impressions, 0 clicks, position 7.9. Maryland's lessons page had 599 of those impressions at position 7.0. The body still says a rink is listed only when its own Google listing mentions lessons, classes, or a skating school, so "ice skating lessons near me" (172 impressions, position 10.3) stays in the snippet. No new ad units. `ads.txt` was not changed.
- Updated page: U9. [The Ice at Park Place](https://www.iceskatingnearyou.com/kansas/leawood/the-ice-at-park-place/). 1,041 impressions, 3 clicks, position 10.5. The operator page checked December 11, 2026 says the rink is open every day from mid-November through March 1, including holidays, and it does not print session hours or prices. The old website URL returned a 404. Google's October import still says temporarily closed, and that banner is suppressed. Macaroni KID's guide, checked by that publisher on December 1, 2026, is quoted for hours and prices and labeled as a guide, not as the operator page. The footer address 11549 Ash Street is shown next to Google's 11565 Ash St.
- New page: N4. [Outdoor ice skating in New Jersey this December](https://www.iceskatingnearyou.com/blog/outdoor-ice-skating-new-jersey-december-2026/). "Outdoor ice skating near me" had 437 impressions at position 9.7, and New Jersey's outdoor find page was one landing. The page quotes Camden County's WinterFest page, Middlesex County's Roosevelt Park page, and Livingston's Littell's Pond page, all checked December 11, 2026. Littell's Pond is still marked closed on the township page. Linked from the homepage hub, the New Jersey state page, the Cherry Hill, Edison, and Livingston city pages, the New Jersey outdoor find page, the national outdoor guide, the holiday guide, and the three rink pages. In the sitemap.
- Enriched listing: [Fields of Ice](https://www.iceskatingnearyou.com/california/turlock/fields-of-ice-outdoor-seasonal-ice-skating-rink/). 7 clicks and 1,622 impressions, position 9.2. The hand-written season block moved into `data/enrichment.json`. Weekday and weekend prices are labeled from the December 11 homepage plus Daysout's November 29 reading of that site. Structured opening hours are omitted on purpose because Friday is not listed and holiday weeks replace the weekday window. Food and things to do use straight-line distances from the OpenStreetMap point. The line "Prices and hours last checked Dec 11, 2026" is on the page.
- Herbert Wells was not rewritten. No primary source in this pass distinguished public skate hours from building hours. U3 stays open.
- Build: `npm test` (build, then `scripts/check.mjs`). All checks passed.
- Next up: U3 Herbert Wells only if a primary source publishes public skate hours. Then Ice Palace Hawaii (778 impressions, 0 clicks, position 14.6) or The Rink at Castle (878 impressions, position 10.6) or the Cuyahoga Falls rink (578 impressions, 0 clicks, position 9.8). Next enrichment: LA Kings Holiday Ice at Pike Outlets. Do not rewrite Belmar, the state-hub descriptions, or Fields of Ice again unless the source page changes.

### 2026-12-12

Search Console window: 2026-11-13 to 2026-12-10 versus 2026-10-16 to 2026-11-12. Property totals: clicks 749 vs 394 (+90%), impressions 133,799 vs 75,681 (+77%), average position 17.3 vs 12.2. Page and query tables are the top 1,000. This export has no page+query table.

- Site improvement: S4. Default rink ledes now include the Google rating, and the default meta description leads with it when a rating exists. Example: an uncustomized rink lede now reads "Ice rink in Wexford, PA, rated 4.3 out of 5 from 201 Google reviews." "Bayville winter wonderland reviews" had 87 impressions, 0 clicks, position 11.2. Custom notes, including Belmar and Fields of Ice, keep their own ledes. Titles were not changed. No new ad units. `ads.txt` was not changed.
- Updated page: U11. [The Rink at Castle](https://www.iceskatingnearyou.com/california/city-of-atwater/the-rink-at-castle/). 909 impressions, 3 clicks, position 10.7. The operator homepage and party page, checked December 12, 2026, say outdoor skating runs November 22, 2026 through January 3, 2027 at 3450 D St, after the move from downtown Atwater. They do not print weekly public skate hours or an admission price. Hockey times on the homepage are labeled as hockey. Structured opening hours are omitted. Downtown Cuyahoga Falls was not in the top 1,000. Ice Palace Hawaii stayed at 772 impressions, 0 clicks, position 14.8; its public-skate hours page did not print a day grid.
- New page: N8. [Holiday ice skating in Southern California](https://www.iceskatingnearyou.com/blog/holiday-ice-skating-southern-california-2026/). "Christmas ice skating near me" had 14 impressions at position 7.5, and "outdoor ice skating near me" rose from 103 to 436. The page quotes the Pershing Square operator page and the L.A. LIVE festival page, both checked December 12, 2026, including Christmas-week hours. It says Long Beach is not confirmed. Linked from the homepage hub, the California state page, the Los Angeles and Long Beach city pages, the California seasonal find page, the December holiday guide, the national outdoor guide's related links, and the Pershing Square, L.A. LIVE, and Long Beach rink pages. In the sitemap. It is not a second national outdoor URL.
- Enriched listing: [LA Kings Holiday Ice at The Pike Outlets](https://www.iceskatingnearyou.com/california/long-beach/la-kings-holiday-ice-pike-outlets/). 6 clicks and 237 impressions, position 10.5. lakingsholidayice.com timed out. thepikeoutlets.com/events returned a 404, and the live Pike events page listed no ice rink. A Yelp search-result title said CLOSED, updated September 2026, and the Yelp page returned a block page. The page uses a notice, labels the January 20, 2017 article's prices and dates as that article, omits structured hours, and points to Pershing Square, L.A. LIVE, and year-round rinks in Lakewood, Paramount, and Anaheim. Parking rates are from the City of Long Beach page checked December 12, 2026. Food and things to do use straight-line distances from the rink pin to OpenStreetMap points. The line "Prices and hours last checked Dec 12, 2026" is on the page.
- Herbert Wells was not rewritten today. The Prince George's County page checked December 12, 2026 does print public skating hours separate from office hours. U3 is unblocked. Re-read https://www.pgparks.com/facilities/herbert-w-wells-ice-rink-building before publishing those hours.
- Build: `npm test` (build, then `scripts/check.mjs`). All checks passed.
- Next up: U3 Herbert Wells, using the county page above. Then Ice Palace Hawaii (772 impressions, 0 clicks, position 14.8). Next enrichment: Butte Community Ice Center, then Bobby Hull Ice Arena. Do not rewrite Belmar, the state-hub descriptions, Fields of Ice, or The Rink at Castle again unless the source page changes.

### 2026-12-13

Search Console window: 2026-11-14 to 2026-12-11 versus 2026-10-17 to 2026-11-13. Property totals: clicks 750 vs 429, impressions 133,157 vs 82,096, average position 17.4 vs 12.5. Page table is the top 500. Query table is the top 1,000. This export has no page+query table. Trends was not read. No verified Trends numbers are in this entry.

- Site improvement: S5. [Outdoor ice skating near me](https://www.iceskatingnearyou.com/outdoor-ice-skating/) still had no rows in the top 500 pages. "Outdoor ice skating near me" was 435 impressions at position 9.7. State outdoor tag pages did show up: Illinois 562 impressions at position 38.3, Ohio 401 at 31.0, North Carolina 352 at 23.3, Kentucky 177 at 14.8. The national guide link on those state pages used to render only when the state already had an outdoor hub. Every outdoor find page now says the Google tag is not the wording-checked list and links to the same national guide. No second national URL. No new ad units. `ads.txt` was not changed.
- Updated page: U3. [Herbert Wells Ice Rink](https://www.iceskatingnearyou.com/maryland/college-park/herbert-wells-ice-rink/). The query "herbert wells ice rink public skate hours" was 80 impressions at position 6.5. The Prince George's County page was re-read on December 13, 2026. Public skate for October 2026 through April 2027 is Wednesday noon to 2:00 p.m., Friday 3:00 to 5:00 p.m. and 9:30 to 11:30 p.m., Saturday 2:00 to 4:00 p.m., and Sunday 2:30 to 4:30 p.m. Closed Thanksgiving Day, Christmas Day, New Year's Day, and Easter Sunday. Office hours, which match Google, are Monday to Friday 9:00 a.m. to 7:00 p.m. and Saturday and Sunday noon to 5:00 p.m. The page says those office hours differ from public skate. Structured opening hours are omitted so the office string is not repeated in JSON-LD. Admission lines are quoted, including the header that says rental is extra and the footnote that says the group rate includes rental. Title is "Herbert Wells Ice Rink Public Skate Hours".
- New page: N9. [Christmas ice skating near Washington, DC](https://www.iceskatingnearyou.com/blog/christmas-ice-skating-washington-dc-2026/). "Christmas ice skating near me" was 14 impressions at position 7.5. Virginia's state page was 856 impressions at position 20.4. The Wharf page says the rink opens Wednesday, December 16, 2026 and does not print weekly hours or a price. Reston prints November 10, 2026 through March 2027, with Sunday to Thursday 11:30 a.m. to 9:00 p.m. and Friday and Saturday 11:30 a.m. to 11:00 p.m., and it names extended holiday hours without a second grid. Cameron Run's old events URL redirected to Bright Nights, whose 2026 page does not mention ice. Herbert Wells is included for the Christmas Day and New Year's Day closures. westposticeskating.com, glenburnieiceskating.com, and rockvilleiceskating.com returned 403, so those hours are not quoted. Linked from the homepage hub, the District of Columbia, Virginia, and Maryland state pages, the Washington, Reston, Alexandria, and College Park city pages, the December holiday guide, the national outdoor guide, and the Wharf, Reston, Cameron Run, and Herbert Wells rink pages. In the sitemap. It is not a second national outdoor URL.
- Enriched listing: [Butte Community Ice Center](https://www.iceskatingnearyou.com/montana/butte/butte-community-ice-center/). 6 clicks and 171 impressions, position 8.4. The rink is in Butte, Montana. The earlier "Chico CA" line was wrong. Southwest Montana says public skating is offered Sundays, hours vary, and does not print a clock time. coppercitykings.org/iceschedule did not load. Structured opening hours are omitted. No admission price is published. The December 5, 2024 NBC Montana free-skate list is labeled 2024. Learn to Skate session 1 dates and the J & C Body Shop sponsorship are from the association page, which still says session 2 registration is next month. Food and things to do use straight-line distances from the rink pin to OpenStreetMap points. ZIP 59701 and 59702, and phones 406-498-8313 and 406-782-2901, are both printed with their sources. The line "Prices and hours last checked Dec 13, 2026" is on the page.
- Build: `npm test` (build, then `scripts/check.mjs`). All checks passed.
- Next up: Body Zone in Reading (762 impressions, 0.26% CTR, position 17.4), then Lane Ice Center (U10, 292 impressions, position 12.2) if a light touch is still the right update. Ice Palace Hawaii was not in the top 500. Next enrichment: Bobby Hull Ice Arena, Cicero IL (4 clicks / 448 impressions). Do not rewrite Belmar, the state-hub descriptions, Fields of Ice, The Rink at Castle, or Herbert Wells again unless the source page changes. Do not enrich Butte again.

### 2026-12-14

Search Console window: 2026-11-14 to 2026-12-11 versus 2026-10-17 to 2026-11-13. Property totals: clicks 750 vs 429, impressions 133,157 vs 82,096, average position 17.4 vs 12.5. Same window as the December 13 export. This file adds a page+query table (top 5,000) and a 1,000-row page table. No verified Google Trends numbers. Seasonal context only: mid-December holiday rinks, outdoor rinks opening, and winter-break skating.

- Site improvement: S10. Imported website URLs that stored `?` and `&` as `%3F` and `%26` now decode once before any page is rendered. About 60 listings had that break, including Body Zone's Google button URL. Official links and `sameAs` use the decoded URL unless a rink note sets a better page. No new ad units. `ads.txt` was not changed.
- Updated page: U12. [Body Zone Sports and Wellness Complex](https://www.iceskatingnearyou.com/pennsylvania/reading/body-zone-sports-and-wellness-complex/). 762 impressions, 2 clicks, 0.26% CTR, position 17.4. The page+query top 5,000 has no Body Zone row. The query table has "body zone ice skating" (105 impressions, 0 clicks, position 14.3), "bodyzone ice skating" (92, position 13.2), and "body zone public skating" (88, position 12.1). The public skating page, checked December 14, 2026, lists December weekend sessions and a holiday week, $15 with skate rental, ages 3 and up, 90 minutes on Rink 2. The date lines do not print a year. The holiday-week lines do not print an end time. Fitness hours, which match Google, are Monday to Thursday 5:00 a.m. to 10:00 p.m. for September 8, 2026 through May 31, 2027, and the hours page says ice hours vary by program. Structured opening hours are omitted. Google says Reading. The operator says Wyomissing. Same street and ZIP. Title is "Body Zone Ice Skating: Public Skating Hours".
- New page: N10. [Public ice skating near me](https://www.iceskatingnearyou.com/public-ice-skating-near-me/). "Public ice skating near me" was 120 impressions at position 12.7. "Open skate near me" was 61 at position 9.9. "Open ice skating near me" was 41 at position 8.4. Page+query landings for those queries are scattered. The page lists 66 listings in 24 states whose own October 8, 2026 text says public skate or open skate. It links to the existing sessions guide and does not print hours. Linked from the homepage hub, the find index, indoor find pages, the sessions guide, the state-count page, and the Body Zone page. In the sitemap. It is not a second national hours guide.
- Linkable asset: L1. [Which states have the most ice rinks per person?](https://www.iceskatingnearyou.com/us-ice-rinks-by-state/). Shareable title on the H1. HTML title is "US Ice Rinks by State: 2026 Count". Alaska has 6.78 listings per 100,000 residents (50 listings). Minnesota has the most listings (189). Illinois has the most outdoor tags (9). Maine has the most outdoor tags per 100,000 residents (0.42). Methodology, Census citation, last updated December 14, 2026, a pasteable citation, and a CSV of the table are on the page. Linked from the homepage hub, the states index, the find index, the outdoor guide, and the Cuddy page. In the sitemap. Suggested outreach is in Linkable assets. No new ad units.
- Enriched listing: [Cuddy Family Lake Ice Skating](https://www.iceskatingnearyou.com/alaska/anchorage/cuddy-family-lake-ice-skating/). 5 clicks and 66 impressions, position 7.7. The city lists a skating pond and a paved oval, both at 201 W 40th Ave. The December 9, 2026 status update said lake maintenance had not started and the pond was Establishing Ice (Closed) at 8.5 inches, while the oval row said Excellent and the outdoor banner said maintenance had not started. The page tells visitors to use the live status page and does not treat either line as current. The solstice page, checked December 14, 2026, says December 18, 2026, 5 to 8 pm, is free at 201 E 40th Ave and to bring skates. Today in AK (December 11, 2026) lists Skater Tots dates at the oval. The city Skater Tots page does not. Those dates stay labeled as the guide. alaska.org supplies the Denali lot (53 spaces, 2 handicap), ZIP 99503, and 15.4 acres. No everyday fee, hours, or rental was posted. Structured opening hours are omitted. Food and things to do use straight-line distances from the rink pin to OpenStreetMap points. The line "Prices and hours last checked Dec 14, 2026" is on the page.
- Build: `npm test` (build, then `scripts/check.mjs`). All checks passed.
- Next up: Lane Ice Center (U10). The only page+query row is "lane ice center" (67 impressions, 2 clicks, position 6.2). The page is 292 impressions at position 12.2. Light touch only. Ice Palace Hawaii is back in the 1,000-row page table at 722 impressions, 0 clicks, position 15.0. Next enrichment: Bobby Hull Ice Arena, Cicero IL (4 clicks / 448 impressions, position 8.2). Do not rewrite Belmar, the state-hub descriptions, Fields of Ice, The Rink at Castle, Herbert Wells, or Body Zone again unless the source page changes. Do not enrich Butte or Cuddy again. Do not add a second national rink-count URL.

### 2026-12-15

Search Console window: 2026-11-15 to 2026-12-12 versus 2026-10-18 to 2026-11-14. Property totals: clicks 759 vs 468, impressions 132,727 vs 90,266, average position 17.5 vs 12.6. Page and query tables are the top 1,000. Page+query is the top 5,000. Trends context, not a Trends export: December demand for "ice skating near me," holiday and outdoor rinks, New Year's Eve skating, and skating-lesson interest after the 2026 Olympics. No verified Trends numbers are in this entry.

- Site improvement: S11. Lessons state pages now name cities in the meta description and in a short count paragraph. Example: [ice skating classes near me in Maryland](https://www.iceskatingnearyou.com/find/ice-skating-lessons/maryland/) now says Baltimore, Bowie, and Columbia. "Ice skating classes near me" was 395 impressions at position 7.1 on that page and 402 impressions at position 8.6 on Michigan, both with 0 clicks. S8 had already changed the title to "Ice Skating Classes." Titles were left alone. Where every city has the same count, the names are alphabetical. No new ad units. `ads.txt` was not changed.
- Updated page: U13. [What age can kids ice skate?](https://www.iceskatingnearyou.com/blog/ice-skating-with-kids/). 1,257 impressions, 1 click, position 7.3. Page+query rows, which the December 14 export did not have, are age questions at positions 3 to 7 with 0 clicks. The largest is "what age can kids ice skate" (46 impressions, position 5.4). The title is now "What Age Can Kids Ice Skate? Parent Guide." The first sentence answers with age 3 or 4. The page was updated December 15, 2026. North Carolina's state description was left alone. Ice Palace Hawaii (690 impressions, 0 clicks, position 15.3) and Manhattan Ice Rink (580 impressions, 0 clicks, position 10.6) had no page+query rows in the top 5,000.
- New page: N11. [New Year's Eve ice skating hours for 2026](https://www.iceskatingnearyou.com/blog/new-years-eve-ice-skating-2026/). No New Year's Eve URL was in the page or page+query tables. The page quotes, checked December 15, 2026: the City of Bee Cave (two December 31 lines that overlap, $16 plus tax, not in the directory); the Waterfront Partnership Inner Harbor page (December 31, 10 a.m. to 11 p.m., no general admission price printed); Great Neck Park District (four December 31 sessions, resident $8, non-resident $14); Winterfest Hartford (11:00 a.m. to 6:00 p.m., and a separate 5:30 p.m. entry line); and Empire State Plaza (December 31 ending at 5:00 p.m., skating free, rental $5). Linked from the homepage hub, the December holiday guide, the national outdoor guide, the Texas, Maryland, New York, and Connecticut state pages, and the Inner Harbor, Great Neck, Hartford, and Albany rink pages. In the sitemap. It is not a second December holiday guide.
- Linkable asset: L2. [Where is public ice skating cheapest?](https://www.iceskatingnearyou.com/cheapest-public-ice-skating-by-state/). Shareable title on the H1. HTML title is "Cheapest Public Ice Skating by State, 2026." 121 published listings have a dollar amount in `data/prices.json`. The lowest comparison figure is $3 at Hyannis Youth and Community Center, and that piece is seniors/military in a string that also lists $8 for adults 18+. The highest comparison figure is $26 at the U.S. National Whitewater Center. A piece that says "and under" is left out when the string has another price. Methodology, last updated December 15, 2026, a pasteable citation, and a CSV are on the page. Linked from the homepage hub, the states index, the find index, the public-skate wording page, and the cost guide. In the sitemap. Suggested outreach is in Linkable assets. It is not a second national rink count. No new ad units.
- Enriched listing: [Bobby Hull Community Ice Rink](https://www.iceskatingnearyou.com/illinois/cicero/bobby-hull-community-ice-rink/). 5 clicks and 464 impressions, position 8.4. The November 2026 Cicero Town News advertises November 29, 2026, 4:00 p.m. to 7:00 p.m., at Cicero Community Park, 34th St. and Laramie Ave, as the opening of the rink. That clock time is the event, not a weekly grid. The FY2026 budget says ice in winter when temperatures allow and roller in spring and summer, and it does not print a per-skater price. Do312, checked December 15, 2026, lists undated resident open skate and rental at $1 and non-resident open skate at $5, plus hockey and stick-and-puck rates, and the photo-ID rules. Nova repeats the open-skate and rental figures and says parking is free. The town pages do not. The May 2025 town news names a parking lot at 5410 West 34th Street. The November 2026 contact page uses that address for the Public Safety Building. CTA's 54th/Cermak page lists 2134 S. 54th Av., Pink Line, park-and-ride $4 for 12 hours, and bus connections at the station. OpenStreetMap's station point is about 1.5 miles from the rink pin and prints 2151. Facebook did not load. Structured opening hours are omitted. Food and things to do use straight-line distances from the rink pin to OpenStreetMap points. The line "Prices and hours last checked Dec 15, 2026" is on the page.
- Build: `npm test` (build, then `scripts/check.mjs`). All checks passed.
- Next up: Lane Ice Center (U10) is still the light-touch branded page. In this export it is 268 impressions, 2 clicks, position 12.5, and the only page+query row is still "lane ice center" (64 impressions, 2 clicks, position 6.2). Ice Palace Hawaii is 690 impressions, 0 clicks, position 15.3, with no page+query row in the top 5,000. Manhattan Ice Rink in Kansas is 580 impressions, 0 clicks, position 10.6, also with no page+query row. Next enrichment: S.M.A.C. in West Bloomfield Township, Michigan (5 clicks / 53 impressions, position 11.6). Sheldon Lake in Fort Collins also had 5 clicks, on 16 impressions. Do not rewrite Belmar, the state-hub descriptions, Fields of Ice, The Rink at Castle, Herbert Wells, Body Zone, or the kids-page title again unless the source or a newer export says the snippet failed. Do not enrich Butte, Cuddy, or Bobby Hull again. Do not add a second national rink-count URL or a second admission-comparison URL.

### 2026-12-19

Search Console window: 2026-11-19 to 2026-12-16. One change only, per the owner's rule (improve the current build, no new pages).

- Site improvement: S12. Lessons state pages now end with "Other indoor rinks in <state> to ask about classes": up to 12 open indoor rinks whose own Google listing does not mention lessons, ranked the same way as the list, with a plain note that they are not confirmed class providers. [Michigan](https://www.iceskatingnearyou.com/find/ice-skating-lessons/michigan/) had 637 impressions, 1 click, position 15.6; "ice skating classes near me" was 501 impressions at position 9.0 with 0 clicks, and the page listed only 4 of Michigan's 116 rinks. Maryland: 200 impressions at position 7.2 for the same query. S8 (title) and S11 (city names) are unchanged. Same-city doubles in the import (Buhr Park / Buhr Park Ice Arena) show once. See `lessonAskSection` in `scripts/build.mjs`.
- Build: `npm test`. All checks passed.

### 2026-12-19 Verified listings
- New: [Get your rink verified](https://www.iceskatingnearyou.com/get-verified/), US$59 one-time for one year, paid through the IceSkatingNearYou Stripe account (payment link plink_1UoUpOA1ecCDI99MFfe4VQdE, product prod_VqBBByMi6VYaDw). Checkout collects rink name, listing page, email and phone; rink pages pass their slug as client_reference_id. Thank-you page /get-verified/thanks/ is noindex.
- Linked from the footer and a "Own or manage this rink? Get verified" line on every unverified rink page. About and Contact copy updated (no paid ranking; Verified does not change ranking).
- To turn on a rink's badge after payment: add `{ "id": "<slug>", "until": "YYYY-MM-DD" }` to data/verified.json and rebuild.
