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
7. Branch from production with the required `cursor/<name>-5bae` prefix. Open the PR against `claude/gifted-knuth-eswxtl` and merge it when checks pass.
8. Append the day's entry here in the same commit as the work. Name the live URLs.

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

Source: `uploads/gsc-2026-11-08_to_12-07.json` (page + query rows). The file has 200 rows, so this is the head of the distribution, not the whole property. Window: 2026-11-08 to 2026-12-07.

- 185 clicks, 3,620 impressions, 5.11% CTR across those rows.
- Host split: www 3,547 impressions, apex 73. The apex rows are mostly old `/blog/best-*-in-<state>/` URLs that already 301 to `/states/<state>/`. Not a missing redirect.

### Top pages

| Impr. | Clicks | CTR | Pos. | URL |
| ---: | ---: | ---: | ---: | --- |
| 615 | 2 | 0.33% | 9.2 | `/colorado/lakewood/the-rink-at-belmar/` |
| 407 | 6 | 1.47% | 8.3 | `/california/turlock/fields-of-ice-outdoor-seasonal-ice-skating-rink/` |
| 368 | 5 | 1.36% | 8.6 | `/states/north-carolina/` |
| 180 | 3 | 1.67% | 9.1 | `/states/missouri/` |
| 172 | 8 | 4.65% | 9.5 | `/new-york/hewlett/grant-park-skating-rink/` |
| 169 | 6 | 3.55% | 8.1 | `/new-york/tuxedo-park/the-village-at-tuxedo-reserve/` |
| 90 | 1 | 1.11% | 6.9 | `/minnesota/maple-grove/osseo-ice-arena/` |
| 83 | 2 | 2.41% | 7.9 | `/washington/mountlake-terrace/olympic-view-arena-ova/` |
| 82 | 1 | 1.22% | 10.1 | `/kansas/leawood/the-ice-at-park-place/` |
| 81 | 4 | 4.94% | 5.7 | `/oregon/eugene/lane-ice-center/` |

### Top queries

| Impr. | Clicks | CTR | Pos. | Query |
| ---: | ---: | ---: | ---: | --- |
| 767 | 19 | 2.48% | 9.3 | ice skating near me (18 pages, mostly state hubs) |
| 389 | 1 | 0.26% | 9.5 | belmar ice rink |
| 238 | 1 | 0.42% | 8.6 | fields of ice |
| 226 | 1 | 0.44% | 8.8 | belmar ice skating |
| 174 | 8 | 4.60% | 9.3 | grant park ice skating |
| 90 | 1 | 1.11% | 6.9 | osseo ice arena |
| 85 | 2 | 2.35% | 8.6 | tuxedo reserve ice rink |
| 83 | 3 | 3.61% | 7.5 | tuxedo ice rink |
| 61 | 1 | 1.64% | 7.0 | ice skating rinks near me |
| 50 | 2 | 4.00% | 9.3 | outdoor ice skating near me |

Theme totals inside this export: "near me" 1,128 impressions, hours and schedules 164, outdoor or holiday 100. Lessons, hockey, rentals, and cost are each under 15 impressions here. December demand is local and seasonal, not informational.

### Striking distance and weak CTR

Position 5 to 20 with real impressions is almost the whole property. The CTR problems, not the position-30 problems, are the click gap:

- Belmar at position 9 with 0.33% CTR. The title was "The Rink at Belmar, Lakewood, CO: Hours & Reviews" and never said ice skating. The import also linked a summer roller page.
- Fields of Ice at position 8.3 with 1.47% CTR, on an already descriptive outdoor-seasonal name.
- North Carolina and Missouri state hubs rank for "ice skating near me" around position 9 with CTR under 2%. Titles already lead with "Ice Skating Near Me".
- Herbert Wells Ice Rink, 77 impressions at position 6.2 for "herbert wells ice rink public skate hours", 1.3% CTR.
- "outdoor ice skating near me", 50 impressions at position 9.3, landing on `/find/outdoor-ice-rinks/new-jersey/` rather than `/outdoor-ice-skating/`. The national guide had no row in this export.

## Backlog

Status values: `ready`, `shipped`, `blocked`. Ship from the top of each list. Re-rank when a new export arrives.

### Site improvements

| ID | Status | Item |
| --- | --- | --- |
| S1 | shipped 2026-12-09 | Rink titles and meta descriptions now say "ice skating" when the business name does not. See `rinkPageTitle` in `scripts/build.mjs`. |
| S2 | ready | State-hub snippets for "ice skating near me". North Carolina (368 impr., 1.36% CTR, pos. 8.6) and Missouri (180, 1.67%, 9.1) already have the head term in the title. Next lever is a description that names the biggest cities, not another title rewrite. Idaho (51) and Tennessee (40) are the same pattern, smaller. |
| S3 | ready | Hours queries at positions 5 to 10. Herbert Wells (77 impr., "public skate hours"), Grant Park hours (24), Butte schedule (22). Only rewrite the hours block when a primary source distinguishes public skate from building hours. Do not put "public skate hours" in a title if the only source is the Google weekly string. |
| S4 | ready | Review-intent snippets. "elk grove ice arena reviews" is position 5.2 with 1.27% CTR (79 impr.). Brewster reviews is 48 impr. at 7.5. The rating is in the body, not the snippet. |
| S5 | ready | `/outdoor-ice-skating/` got no rows in this export while `/find/outdoor-ice-rinks/new-jersey/` took "outdoor ice skating near me" (41 of the 50 impressions). Inspect indexation and internal links before creating a second national URL. |
| S6 | ready | Apex leftovers. 73 impressions, mostly redirected `/blog/best-*-in-<state>/` URLs. The 301 is already in place. Use Search Console URL inspection later if www replacements are not being swapped in. Not a code change by itself. |

### Page updates

| ID | Status | Item |
| --- | --- | --- |
| U1 | shipped 2026-12-09 | `/colorado/lakewood/the-rink-at-belmar/`. Season copy, operator URL, and query title. Note stays in `scripts/lib/rink-notes.mjs`. |
| U2 | ready | `/california/turlock/fields-of-ice-outdoor-seasonal-ice-skating-rink/`. 407 impr., 1.47% CTR, pos. 8.3. Queries: "fields of ice" (238), "turlock ice skating rink" (53), "fields of ice reviews" (25 at pos. 5.3). Confirm the current season on the rink's own site before writing dates or prices. |
| U3 | ready | `/maryland/college-park/herbert-wells-ice-rink/`. 77 impr. at pos. 6.2 for public skate hours, 1.3% CTR. |
| U4 | ready | `/states/north-carolina/`. 368 impr. for "ice skating near me" and "ice skating rinks near me". |
| U5 | ready | `/states/missouri/`. 180 impr., same query family. |
| U6 | ready | `/new-york/tuxedo-park/the-village-at-tuxedo-reserve/`. 169 impr. ("tuxedo ice rink", "tuxedo reserve ice rink"). CTR is already 3.55%. S1 changes the title. Re-check before a content rewrite. |
| U7 | ready | `/illinois/chicago/millennium-park-ice-rink/`. 41 impr., "millennium park ice skating", pos. 11.5. |
| U8 | ready | `/states/south-carolina/`. The old blog URL still shows 31 impr. at pos. 6.8 for "ice skating sc" and "ice skating in south carolina", and it 301s here. The state title should meet that query once Google swaps the URL. |
| U9 | ready | `/minnesota/maple-grove/osseo-ice-arena/` (90 impr., pos. 6.9, 1.11% CTR) and `/kansas/leawood/the-ice-at-park-place/` (82, pos. 10.1). |
| U10 | ready | `/oregon/eugene/lane-ice-center/`. 81 impr. at pos. 5.7 and 4.94% CTR. Closest branded page to a move up. Light touch only. |

### New pages

| ID | Status | Item |
| --- | --- | --- |
| N1 | shipped 2026-12-09 | `/blog/ice-skating-near-denver-this-winter/`. Denver has no outdoor hub, and Belmar was missing from that guide. |
| N2 | ready | A Turlock or Central Valley seasonal page only if U2 shows Fields of Ice is one of several outdoor listings. Do not split the Fields of Ice URL while it holds 407 impressions. |
| N3 | ready | Charlotte or Raleigh "near me" pages only if a newer export shows those metros, not the North Carolina state URL, collecting impressions. Both metros already exist under `/near/` when they clear three rinks. |
| N4 | ready | One more December city guide after Denver, chosen from a state that has both seasonal listings and impressions (New Jersey outdoor find page is the current outdoor "near me" landing). Do not duplicate `/outdoor-ice-skating/`. |
| N5 | ready | A public-skate-hours explainer already exists at `/blog/public-skating-sessions-explained/` and got no rows. Do not write a second generic hours guide. Put hours on the rink pages in S3 instead. |

## Daily ships

### 2026-12-09

Search Console window used: 2026-11-08 to 2026-12-07 (200 page + query rows).

- Site improvement: S1. Rink titles and descriptions now include "ice skating" when the name does not. Example that is not the custom Belmar title: "The Village at Tuxedo Reserve Ice Skating, Tuxedo Park, NY". Ads and `ads.txt` were already correct, and the apex already 301s to www, so those were not the gap.
- Updated page: U1. [The Rink at Belmar](https://www.iceskatingnearyou.com/colorado/lakewood/the-rink-at-belmar/). Title is now "Belmar Ice Skating Rink in Lakewood, CO". The season section quotes the operator page checked December 9, 2026 (open November 20, 2026 through January 31, 2027), replaces the summer roller URL, and labels the imported Google hours as not the public skate schedule. Structured opening hours for this rink are omitted so the bad Google string is not repeated in JSON-LD. The Google street address is kept and the operator address is shown beside it.
- New page: N1. [Ice skating near Denver this winter](https://www.iceskatingnearyou.com/blog/ice-skating-near-denver-this-winter/). Linked from the homepage hub, the Colorado state page, the Lakewood city page, the Denver metro page, the national outdoor guide, and the Belmar rink page. In the sitemap via the blog build.
- Build: `npm test`.
- Next up if the export is unchanged: U2 Fields of Ice, then S2 North Carolina snippet, then N4 or S5. Do not rewrite Belmar again unless the operator page changes.
