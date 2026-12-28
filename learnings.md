## 20 December 2026 — Singapore languages

Use the shared language definitions for multilingual bundles, routes, navigation, schema, reciprocal alternates and the sitemap. English has no path prefix. The Simplified Chinese directory is `/zh` and individual pages use `/zh-Hans`. Malay and Tamil use `/ms` and `/ta`. Retired German, French and Spanish page URLs redirect to their English equivalents and stay out of the sitemap.

Keep citations and navigation targets aligned across translations. Check long Tamil and Malay labels at narrow widths. A language migration does not count as a new article or reset a source-review date. The original guide on unpublished BTO information retains its 29 August publication and source-review dates and the 28 October Chinese translation update.

## 18 December 2026 — English guide discovery

The planning tools previously offered no direct route to these four handover guides. Verify links in the rendered page outside directory navigation. A crawlable link alone cannot establish indexing.

# Learnings

- **Website localization — 19 October 2026:** Use real translated entry pages with reciprocal alternate links; label linked English-only content. App Store listing languages do not establish native UI language support, and Apple may lock Marketing URL edits by version state.

- **Website readability — 19 October 2026:** A map application still needs a visible text explanation; place it inside the existing scrollable panel so the map and mobile questionnaire retain their layout.

- **Official facts stay separate from visual context** — project, price, wait, and amenity records remain dated and source-linked; missing facts resolve to `unknown` instead of becoming invented matches. The geospatial backdrop must not silently change product data.
- **Ship processed geometry, not source extracts** — `scripts/build-map-assets.ts` converts URA and OSM inputs from ignored `work/geo-raw/` into the compact `public/map/` contract. Raw downloads are large, unstable publication inputs and do not belong in the repository.
- **Building height is a visual approximation unless tagged** — OSM `height` and `building:levels` win when present; other heights use deterministic bands. The UI and documentation must never describe the miniature as surveyed 3D data.
- **Flat map meshes require deliberate winding and normals** — triangles viewed from above need +Y winding and normals or Three.js back-face culling makes valid terrain appear missing.
- **All map quality levels can sleep while idle** — demand rendering must keep camera transitions, damping and focus uniforms invalidating until settled. Visual fades use uncapped elapsed time; a movement-safety delta cap makes fades take extra wall time on slow frames. A gap between two slow frames is not idle: inspect the frame queue before asserting a stable counter. Use the same remaining-distance cutoff for zoom updates and invalidation, and render a final settling frame. Software/mobile paths additionally disable expensive effects and shadows.
- **The map communicates criteria, not a ranking** — every miss has equal visual weight, unanswered/unknown criteria are neutral, and selection improves inspectability without changing the match result.
- **Camera input needs one shared ownership path** — orbit, keyboard pan, wheel zoom, and scripted fly-to must update camera position and the OrbitControls target together. Wheel zoom is cursor-anchored and project selection derives its framing from the real 1 km scene radius plus HUD-safe insets.
- **Prefer honest area glyphs over false footprint matches** — amenity highlights use conservatively matched OSM polygons only when name, category, and location agree. Point-only or uncertain records remain explicit coordinate-area fallbacks instead of borrowing a nearby building.

- **Amenity groups are a presentation layer over official types** — the five user-facing groups (`lib/amenity-groups.ts`) own labels, palette and type membership; matching checks group membership, but every record keeps its official type for details and data. Stored individual types migrate to groups instead of invalidating the whole answer set.
- **Fit opacity is a rule, not a score** — `1 − 0.23 × misses` (100/77/54/31/8 %) is the only criteria encoding; selection adds a ring and emissive lift and never resets it. Results are grouped (fits / awaiting published data / trade-offs) in snapshot order, never ranked.
- **One typed view state for the right panel** — `lib/panel-view.ts` keeps `questions | results | project | amenity` with an explicit `returnTo`, independent of `selectedProjectId`, so amenity detail can replace the panel while the map keeps its focus and 1 km boundary.
- **HDB Pulse article bodies are client-rendered** — `curl` returns only the shell; render with headless Chromium (`work/`-style Playwright script) before auditing facts. As of 2026-08-28, November 2026 project names, prices, classification, coordinates and waits are unpublished; only published facts (Lakeview/Shunfu window and flat types, HFE deadline) were added.
- **Media provenance is data, not decoration** — `data/amenity-media.json` is generated from curated Commons picks with creator, licence, source and `depicts`; it is joined by amenity ID and never mixed into the official snapshot. Fonts are self-hosted OFL files via `next/font/local`; no runtime font or image fetch.
- **Restart Next development after a production build** — `next build` rewrites `.next` and invalidates a running `next dev` process. Restart the development server before Playwright, and clear inherited `CI` (`env -u CI npm run test:e2e`) when the suite should reuse the configured local server.
- **Canonical truth beats speculative AI files** — the durable discovery surface is visible, useful text with internal links, dated sources, matching JSON-LD, and crawl access. `/ai-info` states the product boundary for humans and answer engines; no `llms.txt` is added because it is not required for Google AI features and the wiki evidence did not establish it as a dependable standard.
- **Programmatic pages must earn their URL** — project pages are generated only for real records and expose unique published facts, explicit missing fields, nearby context, related projects, and official sources. The sitemap is derived from the same typed records and tested for exact coverage and duplicate paths.
- **Production canonicals use the verified public identity** — `https://wheretobto.com` is confirmed. Only explicit `NEXT_PUBLIC_SITE_URL` overrides it; local and preview hostnames must not become canonical by falling back to Vercel environment variables.
- **FAQ content is useful without rich-result theatre** — the visible FAQ and matching schema help users and machines understand the tool, but Google generally reserves FAQ rich results for authoritative government and health sites. The site makes no rich-result promise and does not imply government status.
- **Shared chrome must be literally shared** — map and content routes use the same `SiteHeader` and responsive rules. A desktop minimum-width shell can put the entire questionnaire off-screen on a phone; fix layout without gating the map behind an opt-in.
- **Editorial structure beats generated-card repetition** — the useful anti-slop changes were subtractive: remove the rounded monogram, badge, eyebrow, accent stripe, broad shadow, and identical guide cards. Plain typography, rules, source dates, and a scannable guide list better fit a housing information service.
- **The product outcome is a defensible shortlist, not completed questions** — questions should expose chosen answers and plain reasons, then lead into a capped side-by-side comparison. “Finish narrowing” is a transition into decision work, not the end of the product.
- **Persist navigation intent, not just selected IDs** — a restored amenity view must retain both its project context and whether that project came from Questions or Results. Validate every nested return target before restoring it.
- **One filter must define every visible project surface** — map clusters, labels, project tray, counts, results, and selected-project context all derive from the same launch-stage subset so hidden selections cannot leave stale map boundaries or titles.

- **Short keyboard taps can land between frames** — preserve a discrete pan step until rendering consumes it; merely checking which keys are still held loses a press released before the next frame. Reset/selection clears pending movement.
- **Touch camera corrections preserve the orbit** — translating a constrained controls target requires the same translation of the camera. Selected-project framing must respond to viewport changes until manual control takes ownership; reset returns to the relevant scripted goal.
- **WebGL verification must account for the runner** — full Chromium can use a local GPU, but Linux CI still uses software rendering. Run real-geometry browser checks sequentially against the production build, retain failure traces, and keep test camera access behind an explicit CI-build flag. Device emulation does not prove physical Safari behavior.
- **Keep expensive browser scenarios bounded** — a combined gesture/resize test can exhaust its whole-test budget after every gesture passed. Inspect trace timings, separate independent layout coverage, and verify one complete reset instead of repeatedly resetting between gestures.
- **DIA is timing, not an entitlement forecast** — use the applicant's sales cohort and stated HDB-loan assumptions. Keep usable CPF after signing separate from grants; default grants to zero, preserve funding conservation, and distinguish a loan ceiling from an approved loan. Age/lease eligibility and fees remain external constraints.
- **Transit accuracy needs a date and defensible anchors** — free Maps URLs provide current external directions without a key, while OneMap in-app routing requires registration and renewable authentication. Straight-line matching and future-BTO service uncertainty must remain explicit.
- **Reddit identifies questions, official sources answer them** — dated HDB/CPF/IRAS sources resolve policy; anecdotes cannot establish eligibility or future grants. Preserve different sales-cohort rules instead of merging them into one generic answer.
- **Index exclusions are not all defects** — expected redirects should remain redirects. Discovered-but-not-indexed pages have not yet been crawled; successful public HTTP responses do not prove Google fetched or indexed them. Report aggregate status separately from unavailable URL-level evidence.

- **A reserve is not extra funding** — explain each buyer's OA retention limit before adding a household reserve. The roadmap protects its entered reserve at purchase and repayment stages; do not subtract it from starting OA and enter it again, or describe its household input as per-person eligibility validation.
- **Screenshot the content scroller, not only the page** — content pages scroll inside `.content-shell` while body overflow is hidden. A `fullPage` screenshot taken after focusing a footer link can show only the footer. Capture the hero and each article section at the real viewport, plus the focused CTA; check the scroller's own width as well as the document.
- **Keep publication evidence tied to the current article** — retain responsive screenshots and ordinary-production generated HTML from the exact PR head. A previous guide's screenshot or a verification build alone does not establish the current release.

**Last updated:** 2026-10-19 (UTC; new SEO findings)

- **A guide date is not a project-data audit** — use per-guide publication/source-check dates throughout visible copy, Open Graph, JSON-LD and sitemap output. Preserve older guide dates and the official snapshot date when publishing another article.
- **HFE preparation is separate from sales eligibility** — HDB's recommended document date, processing from complete documents, a valid issued letter at flat application and service suspension during a sales window are different steps. Annex B of the August 2026 release governs existing-letter transition decisions.
- **Read GSC report cutoffs explicitly** — on 17 October the latest complete performance date was 15 October; the indexing report was dated 12 October and sitemap last-read 14 October. A discovered URL can return HTTP 200 and a valid canonical yet remain uncrawled.
- **Current Vercel CLI can resolve a project when the connector cannot** — the connector returned an empty project list/404 in the correct team, while the authenticated CLI resolved the existing project and production commit. Keep the explicit team scope and use provider Ready status plus canonical HTTP checks.
- **A savings forecast needs payment ordering** — apply contributions after the month’s payments, retain the pre-contribution cash low and credit the option fee once. Month-end balances can look positive while an earlier payment still needs bridging cash. Under bank-loan DIA, the initial 2.5% is cash-only; a generic CPF-first preference cannot override it.
- **A repayment chart must cover its stated term** — keep full loan amortisation separate from the shorter savings runway. Give charts visible scales and tabular data; label loan/grant figures as assumptions and keep financial storage opt-in.


## 23 October 2026 — Queue interpretation and publication gates

- Queue position, invitation and booking are separate states. Compare the applicant's actual town/type/category supply pool; a ratio is not a household probability, and a saved unit is not reserved.
- Use dated exercise conditions for application restrictions and tentative timetables. A current site footer or crawl date does not turn an August announcement into new October news. Incomplete index access leaves the news interval open.
- Preserve full existing answers and all open-PR heads. PR5 concerns manual ad rendering and ownership, not a competing queue article; never merge or copy its tracking changes during SEO work.
- New guide directory entries can change an exact browser-count fixture. A publisher scope denial for a required test path is a concrete release blocker; retain the same draft and do not remove coverage or bypass the approved writer.
- Planner synonyms are not additive traffic. Null exact-query estimates and suppressed Search Console rows remain unknown; tiny dated declines do not establish a content cause.


## 29 October 2026 — Five-language booking preparation (PR #17)

Goal: deliver one distinct appointment-preparation guide, https://wheretobto.com/guides/bto-flat-booking-appointment-checklist . Actual PR https://github.com/radiansnail-1/bto-narrowing-map/pull/17 ; retained branch seo/bto-flat-booking-appointment-20261029. Complete en/es/fr/de/zh-Hans bundle at data/article-bundles/bto-flat-booking-appointment-checklist.json; original publication/source-review/update dates29October. Six sections/twelve paragraphs per language, full titles/descriptions/answers/source labels/callout/navigation manually reviewed for factual meaning and natural prose. No external reviewer claimed. Existing five-language authoring schema and renderer reused. No project/calculator/tracking/template changes.

Current source86fc445ce620bf73b73d69d7516c919a1b736e45: complete practical/legacy answers and canary reviewed;48page coverage includes published PR14 and four canary translations, all43 old cards preserved. OTHER PR5 head278bfc377910aabc5cd35b6ed48f0561dbc09f31 full patches reviewed; ad integration, no competing article. Payment timeline/roadmap own money; queue guide owns position/availability, mentions invitation but lacks preparation worksheet. Queue coverage-only refresh opportunities:[] revision10; selected-only research revision11 and before-writing passed. Remaining ready/research cards retained with original dates; no new duplicate rejection.

Primary sources actually read29October: https://www.hdb.gov.sg/buying-a-flat/bto-sbf-and-open-booking-of-flats/process-for-buying-a-new-flat/booking-of-flat (direct extraction collapses accordions; full indexed official invitation/documents/attendance text read), https://www.mynicehome.gov.sg/get-started/hdb-bto-sbf-buying-guide/ (official guide updated29June2026). Invitation-specific checklist, fictional couple example, document privacy and no unverified representative form. No universal document completeness/eligibility/availability guarantee. Booking/lease/keys separate; no new finance rule or amount.

News check29October, limited: HDB indexed current23October quarterly release confirms November about7,960flats/same6towns and later details.28October innovation release is industry research/pilots, not buyer entitlement.28October Sunset Way/Maju Forest and Gillman Barracks revised conceptual plans were read: broad public/private housing estimates and future works, with housing mix/launch date still to come. Do not convert an area-wide public-housing plan into an invented BTO project, unit mix, centroid, launch cohort or ready amenity. No existing22project record is those sites; no current BTO fact/calculator rule established for replacement. Sources: https://www.hdb.gov.sg/hdb-pulse/news/2026/3rd-quarter-2026-public-housing-data-and-upcoming-flat-supply ; https://www.hdb.gov.sg/hdb-pulse/news/2026/enterprise-singapore-and-hdb-launch-new-initiatives ; https://www.hdb.gov.sg/hdb-pulse/news/2026/revised-plans-for-sunset-way-and-gillman-barracks-to-integrate-new-homes-with-more-greenery . Direct HDB index empty shell, MND robot check; CPF latest17October retirement item, IRAS newsroom/relevant official searches no newly confirmed housing rule. Last complete news cutoff17October22:45UTC remains; limited checks do not advance project snapshot dates.

Actual final GSC sc-domain:wheretobto.com, America/Los_Angeles, read29October04:33:48UTC, cutoff26October.20–26October1click/22impressions versus13–19October3clicks/221impressions; tiny/inconclusive, no cause or topic-demand proof. Latest query read30row bound mainly branded/location, no appointment evidence; omitted/suppressed unknown. Planner English Singapore supplementary request recorded separately below; estimates not traffic/organic difficulty. Indexing/AItraffic/business outcomes unknown, no submissions/tracking changes.

Shared observation29October00:40–00:41UTC, Codex CLI0.163.0 live-web-search, configuredgpt-6-luna/actualmodelunreported, question-set2026-10-20-v1, graderfinal-answer-links-v2: branded own-host citations1/1, unbranded0/2; literalname1/1and0/2, identityunverified. Branded answer includes one malformed https://https:// link plus valid methodology/FAQ links; do not count malformed link independently. Isolated15question benchmark, not consumer-wide or traffic. No new dispatch.

PR14 release24October and PR15 test-only maintenance25October are verified history; their old pending notes below are superseded, not new blockers. Current PR17 must pass actual exact-head hosted npm ci/lint/test, camera-flag verification build/one-worker browser, ordinary production build without flag and all5article390/1440 language proofs. Empty checks alone are not a pass. Next: validate samePR finalhead, repair supported failures, fresh exact-head before-merge overlap, normal checked merge/candidate/promotion/all5liveURL verification. Not yet published; future observation pending. Preserve prior7/28day observations, no measured gain. New guide review7/28days after actual verified release. Preserve all owner TODOs and physical Safari/hardware/indexing limits below.

Planner receipt: {"source":"Google Ads Keyword Planner","site":"where-to-bto","available":true,"fallback":"Search Console","estimates":true,"cached":true,"observed_at":"2026-10-29T04:34:32.586Z","host":"wheretobto.com","geography":"specified_targets","geo_target_constants":["geoTargetConstants/2702"],"keywords":[{"keyword":"bto booking checklist","average_monthly_searches":null,"advertiser_competition":null},{"keyword":"bto flat booking appointment","average_monthly_searches":"10","advertiser_competition":"LOW"},{"keyword":"hdb flat booking documents","average_monthly_searches":null,"advertiser_competition":null}],"caution":"Estimates; advertiser competition is not organic ranking difficulty. Missing metrics are not zero."}


## 29 October 2026 — Owner-requested retained PR17 repair

PR17 retains the original flat-booking appointment guide and its five complete language records. The historical canary date assertion now selects handling-unpublished-bto-information by stable slug instead of the first sorted article; all date and sitemap assertions remain. This is a source repair, not a release. Rerun native tests and the full hosted five-language build/layout receipt, refresh current source and other-draft comparisons, then use the normal merge and live release at the next eligible slot. Project-news cutoffs and original article dates remain unchanged.


## Non-selection guidance — 31 October 2026

Separate an unsuccessful application from declining an available flat. Explain household categories and the limited-choice waiver using current HDB guidance. A personal shortlist is not the official available-choice count. Keep the June 2026 annex visibly dated and preserve Singapore policy meaning in every translation. Do not promise an individual waiver or future eligibility.


Publication checkpoint: [PR18](https://github.com/radiansnail-1/bto-narrowing-map/pull/18) contains the complete five-language non-selection guide. Source and translation review are complete; exact-head tests, build and layout verification, checked merge and independent production verification remain pending. Resume this same article if a check fails. Existing published articles and unfinished owner work remain preserved.


## 2 November 2026 — Existing answer and partial project records

The current booking guide already answers unit-shortlist preparation, so expand that page rather than add a duplicate. An official watchlist is monitoring, not reservation. A town bucket can contain several projects: Bayshore Oasis needs a separate record from the additional unnamed Bedok project. Partial announcement updates retain unknown prices, classification and exact locations. Keep the full snapshot audit date separate from individual record checks. Waiting-time filters use the published 34/38-month values; revised CCA and rental counts must remain distinct.


PR19 fixture diagnosis, 2 November 2026: derive corpus counts from the content registry while preserving explicit shortlist limits. Individual project checks may postdate the last complete snapshot audit; do not advance the full audit date to satisfy an old fixture. Repair the actual date invariant after reading its source. A service scope refusal is a capability blocker; retain the exact path and error instead of using another writer.


## 2 November 2026 — PR19 source-backed fixture repair

The existing booking guide and all five versions remain on PR19. Reproduced both failures at retained head 5714782752b579805d6aee70a1ee596fadee1fb4: an obsolete 22-project filter fixture and the assumption that every individual source check predates the last full audit. Added the two already-cited HDB announcement references (31 October and 1 November), read again on 2 November, to the central source register. A partial check after the full audit now requires a matching dated source linked to that individual project. The 28 August full-audit date and all project values/unknowns remain unchanged. Filter assertions compare exact ordered membership to the raw registry, with an independent interleaved-status fixture. The two affected files pass all 13 tests. Final exact-head hosted tests, builds, browser/layout checks, overlap review and checked release remain required. Existing publication dates, earlier work and observation plans remain preserved.


PR19 full-browser recovery, 2 November 2026: native verify on b3ec02de9ff8deec5e62eb3c02d31156f2c492ea passed unit coverage and 18 browser flows, then exposed two remaining mobile expectations tied to the old 22-project corpus. Both now read the existing snapshot project count, including the exact Browse button name. No timeout, gesture, viewport, map, transit-link or shortlist assertion is removed or loosened. Re-run the complete checks and ten language layouts on the resulting head before release.


## 3 November 2026 — Project-specific layout evidence

White Flat, default layout and OCS are related but separate choices. Use the exact project and flat-type documents; a dated Crawford Heights brochure illustrates exclusions, not Plantation Dew pricing or five-room terms. Compare an equal household requirement and written work scope before inferring net savings. A layout sketch is not renovation approval. Current coverage refresh can preserve all card history through opportunities:[]; update actually changed answers from exact source and retain original individual checks/full-audit dates.

Article retained in PR20: https://github.com/radiansnail-1/bto-narrowing-map/pull/20 . Final checks and production release are pending.


## 4 November 2026 — PR21
Mortgage protection, reinstatement of HDB-provided elements and private contents cover are separate interests. A receipt or renovation quotation does not prove active cover. Compare actual covered people/property, periods, limits and conditions. Preserve Singapore-policy meaning and source URLs across translations; no insurer ranking or assumed individual approval.

## 5 November 2026 — PR22

Keep early defect reporting, the one-year DLP, individual assessment and actual repair scheduling separate. Retain item references through joint and closing inspections. A partial launch check leaves missing site values unverified; it does not prove HDB has not published them. Preserve existing project URLs and historical full-audit dates.

## 6 November 2026 — Owner-requested retained PR23 handoff

PR #23: BTO key-collection notice. The retained article answers what to check in a key-collection notice before the appointment. Current production coverage was refreshed across 74 pages. Native CI 42164361949 still needs terminal-status reconciliation; it is not the final hosted five-language proof. This handoff repair changes the PR head, so repeat exact-head source, editorial, five-language, layout and navigation checks, then compare current production and all other open PR heads before normal merge and release. No merge, live delivery or search outcome is claimed.


## 8 November 2026 — Source identity checks
For PR #23, production coverage uses the current main SHA; before-merge review separately binds the final validated article head. A handoff repair changes that article head and requires fresh validation. Key-collection preparation must use the household's actual notice and HDB's stage-specific attendance and POA guidance, separately from booking or post-key defects.
# 10 November 2026 — Verify runtime packaging as well as generated XML

The article loader discovers JSON files at runtime. A successful prebuilt sitemap does not prove that all server functions contain those files: the original sitemap trace included the seven bundles while the fallback trace omitted them. Keep the explicit narrow JSON include for all server traces and the build-output regression. Unknown sitemap component URLs should return 404, not a server error; preserve the real XML sitemap and existing article routes.


## 11 November 2026 — PR25
PR25 https://github.com/radiansnail-1/bto-narrowing-map/pull/25 adds a complete five-language contractor/permit preparation guide using the existing article-bundle renderer. Keep quotation, directory listing, application and actual approval distinct; owners retain responsibility. Current79answers and OTHER PR5 compared; coverage-only save now passes and preserves all cards. Earlier releases/packaging repair are history. Final exact-head tests/layouts and checked canonical release remain pending. Evidence, dated baseline, five URLs and7/28day review plan are in artifacts/seo-log.md. Preserve unrelated owner tasks and earlier observations.


## 14 November 2026 — PR26
BTO utilities guide: separate SP account receipt, actual water/electricity readiness and separately arranged gas. Five complete translations; SP/HDB sources read today. Source/measurement detail in artifacts/seo-log.md and PR26. Existing facts, snapshot dates and owner TODOs preserved. Final exact-head validation and live release pending; retain7/28-day observation plans.


## 15 November 2026 — PR 28 address-change preparation
PR 28 https://github.com/radiansnail-1/bto-narrowing-map/pull/28 adds complete en/es/fr/de/zh-Hans move-in address reporting through the existing JSON loader. ICA current service, deadline FAQ and 2025 group procedure read today. Separate actual move, submission, each consent, PIN verification, status and sticker; private worksheet and fictional example are planning aids. No identity collection or account action. Preserve owner tasks, earlier releases, all project research dates and pending observations. Final exact-head validation and checked live release remain pending.


## 16 November 2026 — PR 29 parking records
Availability, an application and a confirmed validity period are separate records. Keep a new purchase distinct from renewal or transfer; confirm actual category and displayed terms rather than inferring entitlement from flat ownership. Full official search results can be richer than heading-only direct extraction; retain that limitation. Coverage-only and partial card upserts preserve omitted cards and research dates. Final release proof remains required.


## 17 November 2026 — PR 31 season parking renewal
PR 31 https://github.com/radiansnail-1/bto-narrowing-map/pull/31 adds complete en/es/fr/de/zh-Hans renewal preparation using the existing bundle loader. Read current HDB renewal guidance, help and terms; separate expiry, booking date, automatic setup, payment outcome and confirmed validity. Late renewal is not retrospective parking permission. Existing first-purchase guide remains separate. Preserve project facts, snapshot dates, owner work and OTHER PR 5. Source and translation meaning reviewed; final exact-head lint, unit, build, one-worker browser, ten layouts and checked live release remain pending.


## 18 November 2026 — PR 32 parking transfer
PR 32: https://github.com/radiansnail-1/bto-narrowing-map/pull/32 . Five complete languages distinguish permanent moves and temporary parking transfers. Read current HDB guidance and terms. Immediate effect, availability, transfer limits, one allocated group and charges remain explicit. Existing project facts and owner history are preserved. Source and translation review passed; final validation and release remain pending.

Temporary return is bounded by the original parking validity. Paginate coverage with the returned next offset, because response byte limits may return fewer rows than requested.


## 24 November 2026 — HFE same-URL update, PR #35

- Existing URL: https://wheretobto.com/guides/november-2026-bto-hfe-checklist . Retained PR: https://github.com/radiansnail-1/bto-narrowing-map/pull/35 . This is an update, not a new intent or project-fact snapshot.
- Migrate only the exact legacy HFE record into a complete en/es/fr/de/zh-Hans bundle. Preserve 18 October original publication visibly and in metadata, four original next links plus /guides, disclaimer and unrelated source bytes. Keep all project snapshot dates unchanged.
- Primary sources checked 24 November: HDB 4 November launch notice, 22 August income-ceiling announcement and Annex B, full indexed HFE stage table and new-flat during/after-exercise table. Historical November window is closed; service resumed 12 November. Approved-HFE income-only guidance must not be generalised to a submitted flat application. Post-exercise household or financial changes go to MyRequest for HDB determination.
- Current production 8a0466721d0efa256d4bfaf177ce398aee98d9a3; all 109 coverage records paginated, OTHER PR #5 head 278bfc377910aabc5cd35b6ed48f0561dbc09f31 guide-related patches read. Queue revision 75 preserves all 21 omitted cards. HFE correctness outranks Tampines precise-location work (official Bliss plan still needed), then parking termination (generic rule/example already covered by HDB); same-vehicle IU/OBU record work remains a researched alternative.
- Baseline: final GSC Web/Pacific 15–21 November 2 clicks / 9 impressions versus 8–14 November 9 / 180, all 14 dates. 22–23 November absent, unknown. Exact-intent baseline not established; tiny sample inconclusive. Complete Vercel 17–23 November UTC production-project-wide referrer aggregate: 99 pageviews, 70 blank referrers unattributed, no recognized assistant hostname. No sessions, actions or installs inferred.
- Hypothesis: the dated stage-and-change worksheet prevents ambiguous cancellation advice and may support useful discovery. Service-owned seven-day discovery and 28-day comparable outcome checks apply to the exact URL and five-language group, preserving late reviews. Publication, indexing and impact are separate.
- Next action: run exact-head lint, unit, production build, one-worker browser and five-language ten-layout checks, review current checks/base/opportunity before merge, then exact-source candidate, promotion and independent live acceptance. No release is claimed by this source note.

## Tampines Bliss location update — 1 December 2026 — PR 38

Retained plan plan-7a59e6341e7977e003e72b2945eb0164; intent bto-tampines-bliss-location-answer. Actual PR https://github.com/radiansnail-1/bto-narrowing-map/pull/38, branch seo/tampines-bliss-location-20261201. Update https://wheretobto.com/bto-projects/tampines-bliss with full translated answers at /es, /fr, /de and /zh-Hans/bto-projects/tampines-bliss. Exact HDB February brochure and Annex A read 1 December; street bounds are Avenue 2 and Street 22, while Street 11 is a market address. Locate plans by heading because PDF and printed page numbers differ. Preserve original project check 27 August, whole snapshot audit 28 August and approximate coordinates. No calculator or matching changes.

All 113 coverage answers paginated; OTHER PR 5 patch reviewed at 278bfc377910aabc5cd35b6ed48f0561dbc09f31. Same-URL location gap outranks parking termination and vehicle-record alternatives. No matching pilot priority update. Manual Toa Payoh PR 33 remains excluded from scheduled counts.

Baseline: final Pacific 23–29 November target 0 clicks / 7 impressions versus prior week 0 / 0, tiny sample inconclusive. Planner English Singapore estimates location 70 and site plan 10 monthly, not a forecast. Complete UTC 24–30 November production-project-wide analytics 66 pageviews, 46 blank unattributed and 0 recognized assistant referrers; tagged sessions and actions unknown.

Hypothesis: explicit street bounds, primary links and a block-to-destination worksheet better answer observed location searches. Service-owned seven-day discovery and 28-day comparable outcome checks after verified release and reporting lag must use all five target URLs, final relevant query/page impressions and clicks; preserve late reviews. No claimed causal gain, installs or missing-source zeroes.

Status: PR source committed; exact-head source, lint, tests, build, ten 390/1440 layouts, links, metadata, robots and sitemap, before-merge overlap, checked deployment and independent live acceptance remain required. Resume the same PR on failure, without a replacement article. Public repository notes contain no private user information.


## 2 December 2026 — PR 39 renewal GIRO clarification

PR https://github.com/radiansnail-1/bto-narrowing-map/pull/39 updates the existing /guides/bto-season-parking-renewal-checks answer and its es/fr/de/zh-Hans versions. Current official HDB renewal guidance and public GIRO dashboard indexed text read 2 December: parking termination and GIRO cancellation are separate actions. A fictional two-status record keeps the unresolved arrangement pending. Direct GIRO service extraction redirected to IAM and was unavailable; no personal transaction or outcome tested. Preserve original 17 November publication and general check dates, with the new section explicitly checked 2 December. All project snapshots and untouched source bytes remain unchanged.

All 113 prior coverage records paginated to null; completed Tampines PR 38 source/copy adds four actual locale records for 117 total. OTHER PR 5 full patch read at 278bfc377910aabc5cd35b6ed48f0561dbc09f31; it adds advertising wrappers without a competing answer. Pilot pr33/7 says continue observing; manual PR 33 stays out of scheduled counts. Generic refund examples already answered by HDB are deferred. Keat Hong Grange has observed directory queries but historical launch sources do not establish current completion; research before adding facts.

Baseline checked 2 December: final GSC Pacific 23–29 November 1 click/103 impressions vs 16–22 November 2/9, all 14 dates. Exact renewal URL has 14 explicit daily zero rows. Later missing dates are unknown; tiny samples inconclusive. English Singapore Planner exact GIRO seeds unknown; adjacent refund estimate 70 is not exact demand or a forecast. Vercel production-project-wide 25 November–1 December UTC: 64 pageviews, 44 blank unattributed, zero recognized assistant hostnames; tagged sessions and website actions unknown.

Hypothesis: the specific cancellation distinction makes the existing renewal checklist more useful without creating another parking URL. Service-owned seven-day discovery and 28-day comparable outcome checks after verified release and reporting lag cover https://wheretobto.com/guides/bto-season-parking-renewal-checks and its /es, /fr, /de and /zh-Hans equivalents. Preserve late observations; publication is not proof of indexing or impact.

Status before final validation: complete copy and meaning reviewed. Exact-head lint, unit tests, build, one-worker browser checks, ten language layouts, metadata, links, robots/sitemap, fresh before-merge comparison, normal merge, Ready deployment and independent live acceptance remain required. Resume this same PR on failure. Preserve owner work and prior observations.


## 3 December 2026 — PR 40: device-only parking update

PR https://github.com/radiansnail-1/bto-narrowing-map/pull/40 adds the same-plate IU/OBU update route and fictional confirmation record to /guides/bto-season-parking-transfer-checks in en/es/fr/de/zh-Hans. Two full indexed official HDB answers read 3 December; direct extraction is limited. Preserve original publication and general checked dates, existing copy, citations and project snapshots. Only the addition has a new source-check statement.

Selection: pr35/7 HFE discovery checked first. All five pages returned 200/self canonical/no noindex, with index links and sitemap inclusion; no source defect established. Keat Hong Grange remains next conditional project candidate: current completion and accessible exact official map are missing despite historical Annex A and observed directory queries. No filler briefs. All 117 coverage records paginated; exact production diff is completed PR 39. OTHER PR 5 full advertising patch read at 278bfc377910aabc5cd35b6ed48f0561dbc09f31, no competing answer.

3 December baseline: final GSC Pacific cutoff 30 November; 24–30 November 0 clicks/101 impressions vs 17–23 November 3/11. Transfer URL 14 explicit daily zero rows; newer missing dates unknown, tiny samples inconclusive. Singapore Planner device seed 20 monthly estimate, not traffic/difficulty. Vercel 26 November–2 December UTC production-project-wide: 62 pageviews, 43 blank unattributed, 0 recognized assistant referrer. Tagged sessions/actions unknown.

Hypothesis: the routing distinction improves this existing checklist without a duplicate URL. Service owns seven-day discovery and 28-day comparable reviews for the canonical transfer URL and /es,/fr,/de,/zh-Hans versions after complete windows plus lag. Preserve late reviews. Exact-head native/hosted gates, five languages, ten layouts, fresh overlap, normal merge, Ready release and independent live acceptance remain required. Resume SAME PR on failure; no post-merge status commit.


## 4 December 2026 — PR 41: December stamping preparation

PR https://github.com/radiansnail-1/bto-narrowing-map/pull/41 updates the existing /guides/bto-key-collection-preparation and its es/fr/de/zh-Hans versions. IRAS e-stamping FAQ and HDB buyer guidance read 4 December: portal outage 22 December 00:00 to 29 December 08:00 Singapore time, with only stamping/payment deadlines due 22–28 December extended to 5 January 2027. HDB is an authorised collector. The addition distinguishes the actual collecting party and a confirmed HDB instruction from the general IRAS notice. A fictional worksheet never treats the notice as an HDB appointment extension. Original 8 November publication/general check retained; only the addition is checked 4 December. No project snapshot or calculator changes.

Selection: pr35/7 discovery inspected first; five HFE pages are 200, self canonical, indexable and in sitemap, robots allows crawling and English guide index links the answer. No technical defect proven. Keat Hong Grange and Kim Keat Ripples searches lack current public completion evidence; historical plans and illustrative interiors do not establish readiness. Generic parking refunds are already explained by HDB and the GIRO distinction is completed history. All 117 coverage records paginated using actual offsets; full changed PR 40 bundle and relevant answers read. OTHER PR 5 full advertising patch reviewed at unchanged head 278bfc377910aabc5cd35b6ed48f0561dbc09f31. Manual PR 33 stays excluded from scheduled counts.

Baseline checked 4 December: final GSC Pacific cutoff 1 December; 25 November–1 December site 0 clicks/77 impressions vs 18–24 November 3/40, all fourteen dates. Exact key-collection URL fourteen explicit daily zero rows. Later missing dates unknown; tiny samples inconclusive and no exact-intent keyword volume. Complete Vercel UTC 27 November–3 December production-project-wide 66 pageviews, 50 blank unattributed, 0 exact recognized assistant referrer. Tagged sessions/actions unknown.

Hypothesis: a dated collecting-party and confirmation record improves current payment preparation without competing URLs or an implied deadline change. Service owns seven-day discovery and 28-day comparable final exact-page/query reviews for all five URLs after complete windows plus reporting lag; preserve late reviews. No causal, traffic, eligibility or tax-outcome claim. Current complete copy and translated additions reviewed, exact source readback preserves all prior content. Final exact-head lint/tests/build, one-worker browsers, ten layouts, links/metadata/robots/sitemap, fresh before-merge review, Ready candidate and independent live acceptance remain required. Resume SAME PR on failure; no post-merge status-only commit.


## 15 December 2026 — DIA calculator navigation update (PR 43)

PR https://github.com/radiansnail-1/bto-narrowing-map/pull/43 retains https://wheretobto.com/tools/dia-calculator. Added three in-page shortcuts to payment assumptions, payment results and detailed model limits with focusable targets. This existing-page update follows the owner priority and current demand; it creates no new topic or locale. Existing calculation, finance copy, source-check dates, neutral project criteria and source snapshots are preserved.

Read exact production README, complete calculator page/component and relevant full coverage answers; all 117 coverage records paginated to null. OTHER PR 5 full advertising diff reviewed at head 278bfc377910aabc5cd35b6ed48f0561dbc09f31, no competing calculator answer. Complete authoring canary read. HDB booking and housing-loan pages checked 15 December; full indexed DIA conditions read, loan extraction limited to headings. No new finance rule or complete policy re-audit claimed. Bounded current HDB news search found 9 December aggregate 2027 supply; no exact new project facts inferred. Discovery HTTP probes for HFE and German Tampines passed accessible/canonical/indexable checks; German unpublished-information page links Tampines in German. Manual PR 33 remains separate.

Baseline 15 December: final GSC Pacific cutoff 12 December, 6–12 December 0 clicks / 122 impressions versus 29 November–5 December 0 / 36, all fourteen daily rows. DIA URL 23 impressions / 0 clicks; downpayment query 4 / 0, tiny and inconclusive. Later absent dates unknown. Vercel complete UTC 8–14 December production-project-wide 47 pageviews, 1 exact chatgpt.com and 28 blank unattributed; canonical-host-only coverage, tagged sessions/actions unavailable.

Hypothesis: direct navigation makes calculator output and limits easier to reach without changing its meaning. Service owns seven-day discovery and 28-day comparable final exact-URL/query reviews after verified release and complete windows plus lag; preserve late reviews. No indexing, traffic or causal gain claimed. Trial work is update, not a new first-published topic; 14 December history has no release and current production is unchanged.

Next: exact-head current lint/unit/build and sequential browser gates, unique link targets and keyboard behavior at 390/1440, existing tool behavior and site contracts; use site_page validation. Only after passing current gates, before_merge and checked merge/candidate/promotion may independent production verification establish delivery. If blocked retain this same PR and opportunity. Next ranked research after this update remains exact official Keat Hong Grange floor plan/current block evidence, followed by Ripples and Edge; no historical snapshot dates advanced.


## 16 December 2026 — Directory update, PR 44

https://github.com/radiansnail-1/bto-narrowing-map/pull/44 adds November launch links at https://wheretobto.com/bto-projects, with closed-application and original fact-date limits. No new topic, project facts, ranking or locale changes. HDB November table and December supply announcement checked through full indexed official text; direct extraction is limited. The 15 December rate notice matches the existing illustrative 2.6%; no numeric correction.

All 117 coverage records paginated; current directory and adjacent full answers compared. OTHER PR 5 advertising patch read at unchanged head. Five HFE pages and German Tampines pass live crawl checks. Yesterday's DIA update is complete.

Baseline: final Pacific 8–14 December 0 clicks / 114 impressions versus 1–7 December 0 / 36; directory 45 impressions versus 17. Tiny sample, missing queries unknown. UTC 9–15 December project-wide analytics: 42 pageviews, 25 unattributed, no recognized assistant referrer. Sessions/actions unknown.

Hypothesis: direct dated links improve access to verified project records. Service owns 7-day discovery and 28-day comparable exact-page/query reviews, retaining late observations. Zero new topics verified this week: 14 December no release; PR 43 and PR 44 are updates. Manual PR 33 separate.

Next: exact-head site-page validation, 390/1440 layouts and seven links, fresh overlap/checks, checked release and live proof. Retain PR 44 if blocked. Next research: exact official Keat Hong floor-plan/current block evidence. Preserve source dates and owner history.


## 17 December 2026 — Bayshore Sails waiting-time update, PR 45

https://github.com/radiansnail-1/bto-narrowing-map/pull/45 updates https://wheretobto.com/bto-projects/nov-2026-bedok-unnamed. HDB’s 4 November launch Annex A, Table A(1)(a), lists 44 months and measures it from the median month of flat selection to the median projected block completion month. The figure is a launch estimate. The original November application dates and stable URLs are retained. The waiting-time check is dated separately from the original project check and the full snapshot audit.

A historical launch annex can confirm a single missing project field. Record its own verification date in the visible citation note. Preserve the existing project check date, the full snapshot audit and all independently unknown fields. The focused data test checks the official 44-month input and that a missing wait remains neutral.


## 20 December 2026 — Separate HFE preparation from application

PR #47 revises an expired preparation recommendation across the existing HFE languages. Read paragraph 19 of the November launch notice alongside HDB's current flat application instructions. A guide can pass crawl checks while its dated wording needs correction.


## 22 December 2026 — November project records from the map

The map already names the comparison criteria and links to its sources. The missing step was a contextual route to the dated project records. The project directory remains the place to verify names, launch phase and available project facts. Search impressions alone do not show whether visitors find the link.


## 23 December 2026 — Tampines Bliss launch supply, PR 54

PR https://github.com/radiansnail-1/bto-narrowing-map/pull/54 corrects the existing English project total at https://wheretobto.com/bto-projects/tampines-bliss from unverified to 284. HDB February brochure PDF page 3 explicitly states 284; February Annex A Table A(1)(a) gives 80 three-room and 204 four-room flats. The source note is checked separately on 23 December and distinguishes historical launch supply from available flats today. Original project/full snapshot dates, unknown completion, prices, waits and existing language copy are preserved. A regression checks total against the flat mix and preserves dated limits. This update counts zero new topics.

Final Pacific 24 November to 21 December baseline: 28 explicit exact-page date rows, zero clicks and 12 impressions. Sparse query data and useful site actions remain unknown. After verified release, compare 7 and 28 complete Pacific days excluding launch day, retaining the directory as an unchanged peer. The completed homepage, DIA navigation, HFE and manual PR 46 observations remain pending their own full windows. Tampines correctness outranks repeated navigation edits and speculative February project additions. Required exact-head native and hosted tests/build/browser, current overlap, checked release and live proof remain the next gates; retain this same PR if blocked.


## 28 December 2026 Singapore — explain DIA cash at keys, PR 55

PR https://github.com/radiansnail-1/bto-narrowing-map/pull/55 updates the existing English calculator at https://wheretobto.com/tools/dia-calculator. Its adjacent explanation reconciles price less signing payment, assumed grant, modelled loan and CPF used at keys to the cash requirement, using the existing calculated outputs. Entered cash is a budget comparison, not extra loan funding. Calculation logic, defaults, original policy/source dates, map facts and language URLs are preserved. Tests exercise edited CPF, grant and cash, invalid inputs and reset at 390 and 1440 pixels. Native and exact-head hosted site-page validation, current overlap, normal merge and independent production acceptance are required; this note is not a release receipt. Zero new topics.

HDB signing/payment guidance and the current model support the explanation. Final Web Search Console Pacific 28 November–25 December baseline: calculator 0 clicks/39 impressions versus 8/126 in 31 October–27 November; site 4/263 versus 30/719. Seven days 19–25 December: site 4/62 versus 0/41 in 12–18 December; calculator 0/6 versus 0/11. Query suppression and qualified actions remain unknown. Compare exact-page and same-intent queries per day over the first 7 and 28 full Pacific days after verified release, excluding launch day, against the saved baseline; retain the roadmap as an unchanged peer. If released on 27 December Pacific, review 28 December–3 January and 28 December–24 January. No SEO effect is yet established.

Manual PR 46 is separately verified merged. The four added English destination links remain present in current source; 19–25 December exact destination date rows are complete and each reports 0 clicks/0 impressions, as does each 20 November–17 December baseline. This is inconclusive, not proof of exclusion; keep the longer 19 December–15 January review and all other observation windows. Completed homepage, HFE and Tampines changes remain history. The directory alternative needs current primary completion evidence; an unchanged illustrative rate does not justify a numerical correction. New topics remain held if their weekly first-live count is not verified.


## 28 December 2026 Singapore — Keat Hong Grange source finder, PR 56

PR https://github.com/radiansnail-1/bto-narrowing-map/pull/56 prepares an update to https://wheretobto.com/bto-projects. The HDB welcome toolkit at https://file.go.gov.sg/hdb-keathonggrange.pdf (PDF pages 1, 4 and 7 visually reviewed) is linked by https://www.mynicehome.gov.sg/get-settled-in/roadshows/, updated 18 December. The new section separates the public site plan from an individual unit plan, then routes personal progress and appointments through HDB's key-collection guidance. No mapped project, price, wait, current completion or new URL is added. Only this source check is dated; snapshot and existing source dates stay intact.

Final Search Console Web/Pacific cutoff 25 December: directory 0 clicks/86 impressions in 28 November–25 December versus 0/120 in 31 October–27 November; all 56 exact-page date rows returned. Keat Hong Grange completion, floor-plan and progress queries each have 1 impression/0 clicks. Chai Chee Green and Yio Chu Kang Beacon each have 5 impressions/0 clicks. Singapore Planner on 27 December gives broad estimates of 1600/month for each alternative and 70 for Keat Hong Grange floor plan; estimates are not traffic or organic difficulty. Chai Chee's original PDF remains inaccessible. Yio Chu Kang's readable official tour is illustrative and does not establish an individual plan or current completion. The newly verified Keat Hong source supports a narrower useful directory answer.

Release is held for the next eligible day: today's DIA update in PR 55 is complete and must not be repeated or treated as unfinished. Retain PR 56, finish exact-head source/lint/test/build/one-worker browser and 390/1440 site-page checks, refresh base and overlap before any later merge, and obtain independent production acceptance. This note is a draft handoff, not a release receipt. Zero first-published topics verified in the elapsed Singapore week beginning 28 December; PR 55 is an existing-page repair. No second live delivery today.

Hypothesis: exact official source routes answer observed project searches more usefully than generic directory cards. After verified release, compare exact directory and same-intent query clicks/impressions per day over the first 7 and 28 complete Pacific days excluding launch day, against the saved prechange baseline. Keep the existing price/wait guide as an unchanged peer, and preserve the DIA, homepage, HFE, Tampines and manual PR 46 reviews. Tagged actions, current indexing and current completion remain unknown. No causal gain is claimed.


## 29 December 2026 Singapore — Toa Payoh Hillside waiting-time explanation, PR 57

A displayed duration can omit the reader's actual question. HDB November Annex A PDF pages 1–2 defines the median-month reference period; personal progress remains a separate official check. Current project and adjacent full answers were compared before choosing this bounded explanation over speculative Yio Chu Kang Beacon or Chai Chee Green source finders. Broad-name estimates alone did not establish their precise gap. A source-reader preview needs unique replacements for test edits; append is for public handoffs. No map data audit date should advance for an explanatory note.
