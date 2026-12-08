# Ribolovc.si 🎣

A free, installable web app (PWA) for fishing in Slovenia, built especially for anglers who don't know the waters yet. It has four language versions: Slovenian, English, German and Italian.

- **Map of fishing spots** with filters by fish, technique, water type, region and "beginner friendly", plus a "near me" button.
- **Spot pages:**
  - what you can catch
  - recommended rigs and lures
  - permit and rules summary, with a link to buy the permit
  - how to get there: parking, Google/Apple Maps/Waze/OSM links
  - approved visitor photos
- **4-day conditions per spot:**
  - weather: temperature, wind/gusts, rain, cloud, pressure with its trend
  - sunrise/sunset and moon phase
  - water level, flow and water temperature from the nearest ARSO gauging station
  - waves and sea temperature for sea spots
  - an explainable **fishing score** that lists every factor
  - a **setup advisor**: pick a fish and a day and it suggests the technique, rig, lure or bait and the best time, with the reasons. The reasons cover water temperature, rain-coloured water, river flow, pressure trend, wind, sun and the section's allowed methods. The rules are in `lib/advice.ts`.
- **Species encyclopedia** (freshwater and sea), including the EU minimum sizes for sea fish.
- **Guides:** first steps, permits and the fishing exam, etiquette and catch-and-release, knots, float/feeder/hair rig/drop-shot, spinning, euro-nymphing, dry fly, huchen, sea bottom rig, eging and sea bass.
- **"Which lure?" finder:** pick fish, water clarity and season to get lures and rigs.
- **Donations** through a Ko-fi (or Buy Me a Coffee) link. No ads, no tracking.
- **Works offline** for pages, forecasts and map tiles you've already opened.

## Tech

- **App:** Next.js 16 (App Router, static generation) and TypeScript.
- **Styling and languages:** Tailwind CSS 4 and `next-intl`.
- **Map:** MapLibre GL with the free OpenFreeMap/OSM basemap and an optional EMODnet sea-depth layer.
- **Content:** YAML and Markdown in `content/`, validated with Zod. Changes go through pull requests and there is no database.
- **Conditions:** `/api/conditions?spot=<slug>` combines Open-Meteo forecast and marine data with the ARSO hydrology feed and `suncalc`. Responses are cached at the edge for 30 minutes.

## Local development

```bash
npm install
npm run dev            # http://localhost:3000
npm run check          # lint, typecheck, content validation, message parity, unit tests
npm run build
npm run test:e2e       # Playwright; runs offline against generated weather/water fixtures
```

If Playwright's own browser download isn't available, point it at a local Chromium: `PW_CHROMIUM_PATH=/path/to/chrome npm run test:e2e`.

`CONDITIONS_FIXTURE_DIR=.e2e-fixtures` makes the conditions API read `forecast.json`, `marine.json` and `arso.xml` from that folder instead of the network. `node scripts/make-fixtures.mjs <dir>` generates those files.

## Deploying (free)

1. Push the repo to GitHub and import it on [Vercel](https://vercel.com/new). The free Hobby plan is enough.
2. Set these environment variables (see `.env.example`):
   - `NEXT_PUBLIC_SITE_URL`: e.g. `https://ribolovc.si`
   - `NEXT_PUBLIC_DONATE_URL`: your Ko-fi page, e.g. `https://ko-fi.com/yourname`
3. Add your domain (e.g. `ribolovc.si` from a `.si` registrar) under Project → Domains.

Cloudflare Pages or any Node host also works: run `npm run build && npm start`.

### Donations

1. Create a free page at [ko-fi.com](https://ko-fi.com). Ko-fi charges no platform fee on one-off donations (PayPal or Stripe processing fees still apply), and both payout options work in Slovenia.
2. Put the page URL in `NEXT_PUBLIC_DONATE_URL` and redeploy.

The **Support** button in the header, the `/podpri` page and the call to action under each spot then link to it. Donation income may be taxable, so check with a Slovenian accountant (FURS) once it becomes regular.

## Forecast box for fishing clubs

`/<locale>/za-druzine` lets a club pick its section, language and colours (light, dark, or following the visitor's device), preview the box and copy a snippet for its website:

- **The box** is `/embed/<locale>/revirji/<club>/<section>`. It leads with the water from the nearest ARSO gauge (temperature, flow class, m³/s or level), then the weather for 4 days, and links to the full section page. Trout and grayling rivers get a notice from 18 °C water, and any gauge past its first flood-warning threshold gets a high-water notice. The daily fishing score shows only with `?score=1` (a checkbox in the builder, off by default), so a "poor" day doesn't greet permit buyers on a club's own page. It is a bare page (no site header), allowed inside any site (`frame-ancestors *`), kept out of search results (`noindex`), and cached for a day.
- **The snippet** is the iframe plus a plain text link to the section page under it. Links inside an iframe don't count as links from the club's site, so that line is what turns each embed into a real backlink.
- Every section page links to the builder with that section preselected ("Vgradite to napoved na svojo stran"), and the footer links to it as "Za ribiške družine".

## Search engines (SEO)

Built in, nothing to run:

- **Sitemap** (`/sitemap.xml`): every page in all four languages, about 2,400 URLs including all 473 sections. Each entry lists its language versions and, where known, the date it last changed.
- **Language links**: every page has a canonical URL and hreflang links to its other languages; Slovenian is the default (x-default).
- **Titles and descriptions** written for search, e.g. "Učja – ribolov, dovolilnice in napoved". Section pages get their description from a short summary generated from our own data (`lib/revir-summary.ts`): water, club, region, fish, best months, methods, permit price, parking. The same text is shown on the page under "Na kratko".
- **Structured data** (JSON-LD): BreadcrumbList on detail pages, TouristAttraction with coordinates for sections and spots, Article for species and guides, WebSite on the home page.
- **Share images** generated per page (`opengraph-image.tsx`): sections and spots on a real OpenStreetMap map with their stretch or lake outline drawn on top, the species' fish drawing, or the guide title. Rendered images are cached for a week, so map tiles are fetched once per image (OSM tile policy). Fonts are in `assets/fonts` (SIL Open Font License).

After buying the domain:

1. On Vercel, set `NEXT_PUBLIC_SITE_URL` to the domain (e.g. `https://ribolovc.si`) and redeploy. Canonical URLs, the sitemap and share images all follow it.
2. **Google Search Console**: add the domain property, choose the HTML-tag method, put the code in `GOOGLE_SITE_VERIFICATION`, redeploy, verify, then submit `https://<domain>/sitemap.xml`.
3. **Bing Webmaster Tools** (also feeds DuckDuckGo and Ecosia): import from Search Console, or verify with `BING_SITE_VERIFICATION`.
4. **IndexNow** (Bing, Yandex, Seznam …): set `INDEXNOW_KEY` to a random string, redeploy, then run `SITE_URL=https://<domain> INDEXNOW_KEY=<same> npm run seo:indexnow` whenever content changes a lot (for example after a data sync).

## Fishing sections (ribiskekarte.si + OpenStreetMap)

The 473 fishing sections (*revirji*) are crawled from ribiskekarte.si and placed on the map with OpenStreetMap data:

- **Weekly refresh, never on every build.** `.github/workflows/scrape.yml` runs on Mondays (and on demand from the Actions tab).
  - It crawls ribiskekarte.si only when the stored crawl on the `data/revirji` branch is more than 7 days old.
  - Otherwise it reuses that crawl and only re-runs the fast geocoding step.
  - The crawl identifies itself, waits 1.2 s between requests and respects `robots.txt`.
- **No preview builds of the data branch.** The workflow writes a `vercel.json` with deployments turned off onto `data/revirji`, so Vercel no longer tries (and fails) to build it every week.
- **Local rebuild without crawling.** `npm run data:sync` pulls the stored crawl and OSM layers from the `data/revirji` branch, rebuilds the sections with the current geocoder and copies them to `content/revirji/`. Commit the result to publish it.
- **Placement quality** is in `data/report.md`, and every section page says how its position was found:
  - **segment:** the exact stretch, found from the "from X to Y" boundaries.
  - **water:** the whole lake, or a short river, matched by name.
  - **partial / gauge / place:** approximate.
  - **none:** not yet on the map.
- **Manual fixes.** Sections the geocoder can't place can be given coordinates in `data/overrides.yaml`.

After a sync, `npx tsx scripts/anchor-spots.ts` re-links the hand-written spots in `content/spots/` to their sections and moves their pins and parking to the matched geometry.

## Visitor photos (approved by an admin)

Every section and spot page has an **Add a photo** link that opens the GitHub issue form `.github/ISSUE_TEMPLATE/photo.yml`, with the page already filled in. Visitors drag in 1–4 photos, give a name for the credit and confirm they took the photo, agree to CC BY 4.0 and that no recognisable people or number plates are shown. Submitting needs a free GitHub account.

- **Approve:** add the `photo-approved` label to the issue. `.github/workflows/photo-approve.yml` checks that you have write access, then:
  - downloads the uploads and re-encodes them to WebP (1600 px plus a 640 px thumbnail), which removes all metadata including GPS
  - writes them to `public/photos/` and adds entries to `content/photos.yaml`
  - commits to the default branch (which redeploys the site), comments on the issue and closes it
- **Reject:** close the issue.
- **Take a photo down:** delete its entry in `content/photos.yaml` and its two files in `public/photos/`.

Create the `photo` and `photo-approved` labels once under Issues → Labels.

## Adding or fixing a spot

Spots live in `content/spots/<region>.yaml`. Copy an existing entry, then:

- Use only species slugs that exist in `content/species.yaml`.
- Set `water:` to the river or lake name as ARSO/OSM spell it, so the nearest gauging station and section are found.
- After checking the spot on site, set `approx: false` and update `lastVerified`.

Run `npm run validate:content` before committing. Guides are `content/guides/<slug>/<locale>.md`. Slovenian and English are required; German and Italian fall back to English with a notice.

## Data sources and notes

| Data | Source | Notes |
|---|---|---|
| Weather and marine forecast | [Open-Meteo](https://open-meteo.com) | CC BY 4.0. The free API is for non-commercial use; a donation-funded hobby site should qualify, but move to their paid API if the site earns real revenue or traffic grows a lot. |
| Water level, flow, temperature | [ARSO](https://www.arso.gov.si), `xml/vode/hidro_podatki_zadnji.xml` | Tested against the live feed (December 2026): 193 stations, updated every 30 minutes. Uses `wgs84_` coordinates, numeric entities for č/š/ž, flow or level classes (mali/običajni/veliki) and each station's first flood-warning threshold. About 72 % of river sections have a gauge on the same river within 25 km; most ponds and lakes have none. |
| Base map | OpenStreetMap / OpenFreeMap | Attribution is shown on the map. |
| Sea depth | EMODnet Bathymetry WMS | Check that the layer name `emodnet:mean_multicolour` still renders after deploy. |
| Fishing sections (revirji), species, methods, permits | [ribiskekarte.si](https://www.ribiskekarte.si/ribolovni-revirji), crawled weekly at most | Facts plus a short description excerpt; every page links back to the club's permit page. |
| River/lake geometry, places, parking | [Geofabrik](https://download.geofabrik.de/europe/slovenia.html) OpenStreetMap extract (ODbL) | Used to place sections; official boundaries (ZZRS RIBKAT) would be more precise if ZZRS shares them. |
| Coastal spots | Public sources; [SeaFishingSlovenia](https://seafishingslovenia.com/skriti-koticki-za-ribolov-na-slovenski-obali/) linked for more spots | Their map isn't copied. Ask the owner for permission or a partnership to import it. |
| Fishing-activity forecasts like AlgoCatch | — | AlgoCatch has no public API, so it can't be integrated. The free equivalent here is Open-Meteo Marine (waves, sea temperature, sea level) plus EMODnet depth and the explainable score. |

**Disclaimer:** the information here is guidance only. The rules on the angler's permit and the fishing club's instructions always take precedence.

## Roadmap

- **Phase 2, community** (Supabase free tier):
  - magic-link accounts
  - "suggest a spot" form with moderation
  - catch reports with photos, with the exact location hidden as an option
  - an admin page that exports approved spots into `content/`
- **Phase 3:**
  - personal catch log with stats
  - favourite spots with push alerts for good conditions or high water
  - offline map regions
  - trip planner
  - native app wrappers (Capacitor) for the Play Store and App Store
  - affiliate links in lure guides
  - partnerships with the fishing clubs (ribiške družine) and the national federation (RZS) for official data
