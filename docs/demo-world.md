# Demo world

Reference content for rewriting Iris UI's component demos. Every demo that used a fictional company (Creamery Ops, Halden, Northwind, Quill, Brightline, ice-cream flavours, generic SaaS metrics) should draw from the owner's own products below instead.

Compiled 2026-10-22 from each product's repo: READMEs, landing copy, brand docs, English i18n strings, schemas, enums and seed data. Paths in "Sources" are relative to `~/DevFolder/My-Projects/` unless they start with `~/DevFolder/`. Earlier product research in `iso-figures/docs/projects/` was used as a lead and checked against the repos.

## How to use this file

- **What a product does** comes only from its files. Do not add features in demo copy.
- **Sample records are example data.** A record marked _seed_ or _verbatim_ is copied from the repo (casing may be normalised to sentence case). Everything else is composed on the product's real fields, units and markets. Composed numbers must never be presented as real traction.
- **Copy rules** (same as `docs/card-brief.md`): English, sentence case, no emoji, no exclamation marks, no lorem ipsum, digits with units (`14 m²`, `€420/month`, `308 ms`, `3.1 GiB`).
- **Money:** `€1,200/month`, `$15.99/mo`, thousands with commas. Each product has its own currency, listed in its section. Do not switch currencies inside one demo.
- **Dates:** `22 Oct 2026` in UI text, `2026-10-22` in file names, frontmatter and logs. Times 24 h (`09:41`).
- **People:** use the cast in section 2. Never use the owner's name or email, and never a real journalist, investor, politician or customer.

### Names and casing

| Write       | Not                 | Why                                                                                                           |
| ----------- | ------------------- | ------------------------------------------------------------------------------------------------------------- |
| MyRoomie    | Myroomie, myroomie  | 46 uses in `myroomiev3` English landing strings, 0 of "Myroomie"                                              |
| RoomieRadr  | Roomie Radar        | Product's own spelling; repo is `roomie-radar`                                                                |
| ReloFly     | Relofly             | README and landing                                                                                            |
| OpsisID     | Opsis ID, OpsisId   | README                                                                                                        |
| PropertyOS  | Property OS         | README, brand guide                                                                                           |
| FairRent    | Fairrent, Fair Rent | Introduced as "FairRent by PropertyOS" on first mention                                                       |
| Polaris     | PolarisAI           | Product copy says "Polaris"; "Polaris AI" only as app name and copyright                                      |
| CapyDB      | Capydb, CapyDb      | README, site                                                                                                  |
| notdocs     | Notdocs, NotDocs    | Always lowercase, also at the start of a sentence                                                             |
| Moria       | —                   | README                                                                                                        |
| Entrolytics | —                   | package and landing                                                                                           |
| Meltemi     | —                   | README                                                                                                        |
| Anasa       | —                   | README                                                                                                        |
| Nami        | —                   | BRAND.md (from 波, "wave"; not a Greek word)                                                                  |
| mpath       | MPath, Mpath        | Lowercase; README title is "Mountain Path (mpath)"                                                            |
| Kumbatio    | —                   | site                                                                                                          |
| Entropost   | Entromail           | Repo folder and env vars say entromail; product, site and code say Entropost                                  |
| ErmisAI     | HermesAI            | README, package name `ermisai`, 173 uses in `messages/en.json`; HermesAI is only the folder and plugin prefix |
| Epafi       | —                   | README                                                                                                        |
| FundDaddy   | Fund Daddy          | README                                                                                                        |
| Press Hub   | pressdb, PressHub   | Page titles; repo is `pressdb`                                                                                |

### Product nouns that must not drift

- CapyDB: a **cell**, never a "cluster". Region `eu-north-1` / "EU North", never `hel1`. Host is a "node", PgBouncer is "the pooler".
- Nami: never "user", "mode", "state", "crisis", "spoons", "AI companion" or "TL;DR". The level is the wave, never a battery.
- mpath: never a per-person energy number or a wellbeing or productivity score.
- OpsisID: never "ID verified" for level 0 or 1. "A model never decides a case."
- FundDaddy: never show a "yes" or a funded round as a product outcome. It brokers nothing.
- ErmisAI: "The desk decides what runs." Do not describe it as publishing on its own.
- FairRent: avoid "valuation", "appraisal", "comparable properties".

---

## 1. Products

Grouped by domain: homes and rentals, property data, developer and data tools, energy-aware apps, mail, newsroom and outreach.

---

### MyRoomie

**Sources:** `myroomiev3/docs/brand/BRAND_VOICE_AND_MESSAGING.md`, `myroomiev3/src/lib/i18n/locales/en/{landing,dashboard,buddyups}.json`, `myroomiev3/src/db/schema.ts`, `myroomiev3/src/types/{match-contracts,building-contracts,property-interest.types,billing-contracts,document-verification-contracts}.ts`, `myroomiev3/src/lib/matching/compatibility-engine.ts`, `myroomiev3/src/lib/subscription/{plan-codes,enforcement}.ts`, `myroomiev3/src/lib/maintenance/vocabulary.ts`, `myroomiev3/supabase/migrations/0050_seed_data.sql`, `myroomiev3/revamp/seed-rich-data.sql`, `myroomiev3/scripts/seed-boka-coworking.ts`, `myroomie-blog/content/research/en/coliving-survey-2026.mdx`, `MyRoomie-Deck/MyRoomie Pitch Deck.md`.

**What it is:** a European platform for finding a room or a flatmate, a place to work and support for moving for work, organised as three pillars, Live, Work and Move for Work, with matching on lifestyle and personality.

**Audience:** room seekers, students, expats, Buddy Ups, room owners, property managers, real estate pros, coworking operators, HR and mobility teams.

**Own nouns:** Live, Work, Move for Work (pillar names); "Home Happens Here" (master line); property, room, listing, flatmate listing, match, compatibility score, viewing, booking, building, workspace unit, portfolio, organization, community, Buddy Up, FairRent score. User types: room seeker, room owner, Buddy Up, property manager, student, expat, real estate pro. Grouping nouns: **organization** (B2B), **building**, **portfolio**, **community**, Buddy Up group.

**Real values:** match weights lifestyle 25 %, personality 25 % (16 types), budget 20 %, location 15 %, preferences 15 %. Consumer plans Essentials, Plus Boost €7.99/month, Plus Pro €14.99/month, Profile Boost from €2.99/week; B2B plans Individual, Professional, Portfolio, Enterprise. Greek market settings: rent €200–2,000, deposit 20 %, minimum stay 30 days. 27 interface languages.

**Sample records: listings** (currency EUR; London seed is GBP)

| Title                                          | City         | Rent         | Size  | Status                 | Source   |
| ---------------------------------------------- | ------------ | ------------ | ----- | ---------------------- | -------- |
| Bright double room in Pangrati                 | Athens       | €420/month   | 14 m² | verified               | composed |
| Studio in Exarchia                             | Athens       | €560/month   | 28 m² | available, FairRent B+ | composed |
| Room with balcony in Kypseli                   | Athens       | €390/month   | 13 m² | pending                | composed |
| Room in a 3-bed flat near Aristotle University | Thessaloniki | €330/month   | 12 m² | available              | composed |
| Furnished room near Koukaki metro              | Athens       | €470/month   | 15 m² | available              | composed |
| Modern 3-bedroom apartment in Mitte            | Berlin       | €1,200/month | 95 m² | available              | seed     |
| Bright room                                    | Berlin       | €380/month   | 14 m² | available              | seed     |
| Student house near TUM campus                  | Munich       | €800/month   | —     | available              | seed     |
| Sunny double room in Camden                    | London       | £950/month   | 68 m² | verified               | seed     |
| Double room B                                  | London       | £900/month   | 14 m² | occupied               | seed     |

**Sample records: matches and pipeline**

- Match 84 %: lifestyle 22/25, personality 19/25 (INFJ and ENFP), budget 18/20, location 12/15, preferences 13/15. Status `mutual`. (composed; the weights are real)
- Match 87 %, `mutual`; match 72 %, `pending` (seed values).
- Flatmate listing "CS student seeking flatmate in Munich", budget €400–600/month (seed).
- Viewing for "Bright double room in Pangrati", Thursday 18:30, status `viewing_scheduled` (composed).
- Coworking units (seed, Paphos): hot desk €10/day, dedicated desk €145/month, meeting room €25/hour, phone booth €5/hour.
- Maintenance request "Boiler pressure drops overnight", `waiting_parts` (composed).

**Metrics:** approved traction for Greece: 15,775 registered users, 1,851 listings, 11 agency partners, 300+ managed properties, 1 enterprise pilot with 28 % cost reduction. 2026 coliving survey (N = 2,601): 73 % name rent as the hardest part of finding a home, 70 % rank safety first, 60 % would consider sharing but 17 % are ready today. Dashboard labels in the product: Occupancy rate, Active matches, Viewings, Monthly revenue, Profile views. Composed values: median rent €420/month, mutual match rate 34 %, occupancy 92 %.

**States:** match `pending`, `viewed`, `mutual`, `rejected`, `expired`; match side `pending`, `liked`, `passed`, `super_liked`; property interest `pending`, `assigned`, `contacted`, `viewing_scheduled`, `viewed`, `applied`, `approved`, `rejected`, `not_interested`, `leased`, `cancelled`; building `active`, `onboarding`, `paused`, `archived`; workspace booking `pending`, `confirmed`, `cancelled`, `completed`, `no_show`; maintenance `open`, `in_progress`, `waiting_parts`, `completed`, `closed`, `cancelled`; verification document `pending`, `verified`, `rejected`.

**Brand rules:** warm, human, credible; "approachable, never robotic". Avoid disruptive, revolutionary, game-changing, synergy, best-in-class, world-class, one-stop shop, and "LaaS" in consumer copy. Retired claims, never use: "100,000+ matches", "match within 7 days", "14/28 markets". Colours: forest primary, paper cream, ember; logo gradient coral to amber. Fonts DM Sans and Fraunces. Greek market: live in Greece only, Poland planned next; an `el` locale exists. Demo copy stays English.

**Caveats:** market count disagrees (29 on the landing, 33 configured in the brand doc); avoid quoting either. All seed data is London, Berlin, Munich or Prague, so Greek listings above are composed. Deck figures (TAM, ARPU) are projections and stay out of demos. `myroomie-startup` holds funding material only, including a file with bank and tax details: do not use anything from it.

---

### RoomieRadr

**Sources:** `roomie-radar/README.md`, `roomie-radar/messages/en.json`, `roomie-radar/google-play-store-listing.md`, `roomie-radar/src/components/enhanced-landing.tsx`, `roomie-radar/src/db/schema.ts`, `myroomiev3/supabase/migrations/0050_seed_data.sql` (type names and pair scores).

**What it is:** a free flatsharing personality quiz that gives you one of 16 types and compatibility scores with the other types; part of the MyRoomie ecosystem (radr.myroomieapp.com).

**Audience:** students and young professionals looking for flatmates.

**Own nouns:** quiz, personality type, flatsharing style, compatibility, "% match", "Most compatible types". Quiz categories: Social living, Household management, Communication, Lifestyle choices. Archetypes on the landing: Kitchen warrior, Playlist curator, Night owl, Neat freak. No grouping noun.

**Sample records** (type names verbatim from the seed)

| Type | Name                         | Best match | Score |
| ---- | ---------------------------- | ---------- | ----- |
| ENFJ | The social coordinator       | INFP       | 95 %  |
| ENFP | The enthusiastic connector   | INFJ       | 94 %  |
| INFJ | The thoughtful harmonizer    | ENFP       | 94 %  |
| INTJ | The strategic planner        | ENTP       | 93 %  |
| ISFJ | The caring supporter         | —          | —     |
| ESFJ | The warm host                | —          | —     |
| ISTP | The practical problem-solver | —          | —     |
| ISFP | The gentle artist            | —          | —     |

**Real values:** 24 questions, 16 types, "about 2 min", free. Pair scores are on a 0–1 scale (same-type pairs 0.75–0.85). Locales cs, de, el, en, nl, pl, pt, ro.

**Metrics (composed):** quiz completion 71 %, median completion time 2 min 10 s, results shared 18 %.

**Brand rules:** same palette and fonts as MyRoomie. The product's own copy uses emoji, exclamation marks and an all-caps call to action; do not copy that tone into demos.

---

### ReloFly

**Sources:** `relofly/README.md`, `relofly/supabase/migrations/20240725000000_initial_schema.sql`, `relofly/src/types/supabase.ts`, `relofly/src/app/page.tsx`, `relofly/src/lib/validations/property-schemas.ts`.

**What it is:** a corporate relocation platform where HR managers, employers, relocating employees, real estate pros and service providers track a relocation from preferences to settling in.

**Audience:** HR managers, employers, relocating employees, service providers.

**Own nouns:** relocation, employee, employer, property match, task, document, budget, expense, service, service provider, property portfolio, phase. Roles: superadmin, admin, HR manager, employer, employee, real estate pro, service provider. Grouping noun: **employer**.

**Sample records** (all composed; the repo has no seed data)

| Relocation            | Employee         | Status                  | Budget used      | Phase |
| --------------------- | ---------------- | ----------------------- | ---------------- | ----- |
| Lisbon to Athens      | Ana Ferreira     | `visa_in_progress`      | €2,140 of €6,500 | 3     |
| Berlin to Athens      | Clara Weiss      | `viewing_scheduled`     | €900 of €5,000   | 2     |
| Athens to Kraków      | Stelios Antoniou | `paperwork_in_progress` | €3,400 of €7,200 | 4     |
| Milan to Thessaloniki | Giulia Ferri     | `settling_in`           | €5,600 of €6,000 | 6     |
| Copenhagen to Athens  | Henrik Aas       | `initiated`             | €0 of €8,000     | 1     |

Tasks: "Register for a tax number (AFM)", "Book temporary housing for 14 nights", "Open a local bank account". Expense "Temporary housing, 14 nights", €980, `pending`.

**States:** relocation `initiated`, `preferences_collected`, `matching_in_progress`, `viewing_scheduled`, `property_selected`, `visa_in_progress`, `paperwork_in_progress`, `move_scheduled`, `moving`, `settling_in`, `completed`, `cancelled`; property match `suggested`, `approved`, `visible`, `interested`, `not_interested`, `scheduled`, `visited`, `selected`, `rejected`; provider verification `pending`, `verified`, `rejected`.

**Caveats:** early repo (3 commits). Landing numbers (120+ countries, 50k+ relocations, plans at $199 and $499) and testimonials are placeholders: do not use them. No brand rules or i18n. No confirmed link to MyRoomie's Move for Work pillar.

---

### OpsisID

**Sources:** `~/DevFolder/opsisid/README.md`, `~/DevFolder/opsisid/docs/{product-proptech,build-status}.md`, `~/DevFolder/opsisid/CHANGELOG.md`, `~/DevFolder/opsisid/internal/policy/{table.json,policy.go}`, `~/DevFolder/opsisid/internal/kyc/{domain,decide,service}.go`, `~/DevFolder/opsisid/web/src/app/{checks.ts,OverviewPage.tsx,SettingsPage.tsx}`, `~/DevFolder/opsisid/web/src/site/{figures.tsx,PricingPage.tsx}`.

**What it is:** EU identity verification: a session gets a purpose and a country, the person proves who they are by eID or by ID document plus selfie, a policy table decides, and the decision goes back by signed webhook.

**Audience:** regulated businesses and platforms (AML, rentals, hiring, age checks) and their reviewers. MyRoomie is the first partner workspace, live since 2026-10-14.

**Own nouns:** session, purpose, check, method, case, decision, grade, level, policy table, hosted flow, review queue, audit trail, webhook delivery, subject, Assistant. Grouping noun: **workspace** in the dashboard (tenant in the API). Roles admin, reviewer, viewer. Levels: Contact verified (0), Name verified (1), ID verified (2).

**Sample records: sessions**

| Purpose                | Country | Level | Outcome      | Note                                                                                          | Source          |
| ---------------------- | ------- | ----- | ------------ | --------------------------------------------------------------------------------------------- | --------------- |
| `rental_lister`        | GR      | 1     | `review`     | email passed, phone passed, name passed (eID), property link running (reviewer, utility bill) | verbatim figure |
| `rental_seeker`        | PL      | 0     | `approved`   | email and phone passed                                                                        | composed        |
| `rental_seeker`        | GR      | 2     | `approved`   | identity and face match passed                                                                | composed        |
| `aml_cdd`              | GR      | —     | `review`     | decision case open, sanctions check passed                                                    | composed        |
| `age_check`            | IT      | —     | `approved`   | adult verified                                                                                | composed        |
| `employment_screening` | DE      | —     | `incomplete` | document not uploaded                                                                         | composed        |
| `identity_proofing`    | NL      | —     | `rejected`   | face match failed                                                                             | composed        |

**Real values:** hosted link valid 24 h, one-time code 10 min, sanctions list refreshed every 24 h. Retention: AML 1,826 days, identity proofing 180 days, age check 30 days, rental 1,095 days (files 30 days). Check validity: email and phone 1 year, name 2 years, identity 3 years. Policy version `2026-10-14.1`. Webhook header `Opsisid-Signature`. Pricing is quote-only.

**Metrics:** overview labels in the product: Sessions, Approval rate, Waiting for review, Median time to decision, Countries verified. Composed values: 1,284 sessions this month, approval rate 91 %, 4 waiting for review, median time to decision 6 min, 7 countries verified.

**States:** session `open`, `review`, `decided`, `closed`; check `pending`, `passed`, `failed`, `expired`; outcome `approved`, `rejected`, `review`, `incomplete`; case `open`, `resolved`. Check types: identity, face match, sanctions and PEP, bank transfer, age over 18, email, phone, name match, property link, account.

**Brand rules:** plain, exact wording. Brand blue, Inter. English only (Greek script appears only in name handling). Never "ID verified" below level 2.

---

### PropertyOS

**Sources:** `property-os/README.md`, `property-os/CLAUDE.md`, `property-os/src/lib/constants/propertyos.ts`, `property-os/src/lib/contracts/{property,fairrent-api}.ts`, `property-os/src/lib/db/analytics-schema.ts`, `property-os/src/lib/api/security.ts`, `property-os/src/app/(marketing)/{page,pricing/page,use-cases/page}.tsx`, `property-os/docs/branding-messaging/{PROPERTYOS_BRAND_GUIDELINES,BRAND_ARCHITECTURE,MESSAGING_QUICK_REFERENCE}.md`, `fairrent/config/datasets_analytics.json`.

**What it is:** a European property-data site, platform and JSON API that scores rents through FairRent, publishes a catalogue of 34 quality-graded economic datasets and reports model fit for each of the 27 EU member states.

**Audience:** rental marketplaces, property management, student housing, fintech and insurance, research and media, enterprise teams integrating FairRent.

**Own nouns:** dataset, dataset catalog, datapoints, indicator observations, quality grade, health score, FairRent Score, fairness grade, verdict, market price per m², country model, trained models, average model R², portfolio, "Data through …". Products: PropertyOS Data, PropertyOS Insights, PropertyOS API. No team grouping; properties group as a **portfolio**, data by **country**.

**Sample records: dataset catalog** (id, name, category and source verbatim from `datasets_analytics.json`; grades and coverage composed)

| Dataset                               | Category     | Source   | Unit        | Frequency | Grade | Coverage     |
| ------------------------------------- | ------------ | -------- | ----------- | --------- | ----- | ------------ |
| Mortgage lending volume               | real_estate  | ECB      | million EUR | monthly   | A     | 27 countries |
| Bank interest rates on loans          | banking      | ECB      | %           | monthly   | A     | 27 countries |
| Building permits issued               | construction | Eurostat | index       | quarterly | B     | 24 countries |
| Nights spent at tourist accommodation | tourism      | Eurostat | count       | monthly   | A     | 27 countries |
| At-risk-of-poverty rate               | social       | Eurostat | %           | yearly    | B     | 27 countries |
| Heating degree days                   | climate      | Eurostat | count       | yearly    | C     | 22 countries |

**Sample records: portfolio** (composed; fields location, rent, size, quality 1–10)

| Unit      | Size  | Rent         | Quality | Score  |
| --------- | ----- | ------------ | ------- | ------ |
| Athens 1B | 62 m² | €820/month   | 7       | 58 · C |
| Athens 3A | 48 m² | €610/month   | 5       | 66 · B |
| Athens 4C | 75 m² | €1,350/month | 8       | 31 · D |

**Verbatim API example:** Germany, 60 m², €1,500/month, quality 5, entire property, unfurnished: score 12, grade F, "Likely overpriced", market 14.81 €/m² against actual 25.0 €/m², €611.33/month above market.

**Real values:** 27 countries, 34 datasets, about 30,700 indicator observations. Free plan €0 with portfolio analysis up to 100 properties; Platform plan by agreement. Rate limits per 10 s: strict 10, standard 30, generous 100 requests. Models retrained roughly every two weeks.

**Metrics:** EU countries 27, datasets 34, indicator observations 30,700, average model R² 0.81, rate limit 30 requests / 10 s. "p95 23 ms" and "uptime 99.9 %" are brand-guide claims not backed by code: do not show them as measured.

**States:** dataset quality grade A+, A, B, C, D, F; ingestion `pending`, `running`, `success`, `failed`, `partial`; country model `excellent`, `good`, `fair`, `poor`, `unknown`, `no_model`; model `healthy`, `warning`, `needs_retraining`; contact inquiry `received`, `triaged`, `resolved`, `spam`.

**Brand rules:** "Direct, specific, credible; avoid buzzwords." First mention "FairRent by PropertyOS". Never call PropertyOS a rental product. EU27 only (no UK); Greece is `GR`. "Never present hardcoded or sample numbers as measured." Colours paper, espresso and signal red; Fraunces, IBM Plex Mono, Inter. English.

---

### FairRent

**Sources:** `fairrent/README.md`, `fairrent/CLAUDE.md`, `fairrent/docs/integrations/MYROOMIE-fairrent-api.md`, `fairrent/core/{metrics,schemas}.py`, `fairrent/container_app/routers/fairrent.py`, `fairrent/config/rent_anchors.json`, `fairrent/fairrent_data/models/*_metadata.json`.

**What it is:** a rent-fairness API that trains one model per EU country on national rental-price data, calibrates it to €/m² with capital-city rent anchors, and returns a 0–100 score and a letter grade for a given rent. It runs as a service behind PropertyOS and is called by MyRoomie.

**Audience:** API consumers: PropertyOS, MyRoomie, marketplaces, portfolio owners.

**Own nouns:** FairRent Score, letter grade, verdict, fairness category, urgency, benchmark, market price per m², estimated fair rent, price ratio, calibration, rent anchor, country model, training run, quality gates, volatile countries. Endpoints: portfolio analysis, affordability budget, market timing. Grouping: **country**.

**Sample records: score calls** (first row verbatim from the MyRoomie integration doc; others composed using the country rent anchor as the benchmark)

| Country | Size  | Rent         | Actual vs market €/m² | Score | Grade | Verdict                |
| ------- | ----- | ------------ | --------------------- | ----- | ----- | ---------------------- |
| GR      | —     | —            | 13.9 vs 14.9          | 62    | B     | Good value             |
| NL      | 70 m² | €1,450/month | 20.71 vs 24.17        | 61    | B     | Good value             |
| PT      | 45 m² | €650/month   | 14.44 vs 18.59        | 68    | B     | Good value             |
| RO      | 50 m² | €420/month   | 8.40 vs 11.52         | 72    | B     | Good value             |
| IE      | 55 m² | €2,400/month | 43.64 vs 35.67        | 35    | D     | Potentially overpriced |
| FR      | 40 m² | €1,600/month | 40.00 vs 28.62        | 25    | F     | Likely overpriced      |

**Sample records: country models** (verbatim from local model artifacts)

| Model           | CV R² | Samples | Status                                   |
| --------------- | ----- | ------- | ---------------------------------------- |
| DE_6.0_20260815 | 0.978 | 356     | healthy                                  |
| NL_6.0_20260815 | 0.965 | 356     | healthy                                  |
| PL_6.0_20260815 | 0.862 | 308     | healthy                                  |
| GR_6.0_20260825 | 0.678 | 344     | healthy                                  |
| IE_6.0_20260714 | 0.474 | 272     | warning                                  |
| ES_6.0_20260714 | −2.25 | 359     | needs retraining (below the R² 0.3 gate) |

**Real values:** 27 countries, 9 volatile (LV, CZ, BG, ES, HR, SI, SK, RO, IE). Retraining on the 1st and 15th of each month. Score = 50 − 50·log2(price ratio). Rent anchors 2025 in €/m²: GR 16.14, PL 15.55, DE 19.16, NL 24.17, IE 35.67, FR 28.62, ES 23.43, DK 31.8, BG 9.32, RO 11.52, CY 10.28.

**Metrics:** CV R² 0.978 (DE) and 0.678 (GR); MAPE 2.48 % (GR); 34 features (GR); 413 tests; retraining 2 times a month.

**States:** grade A, B+, B, C, D, F; fairness category `excellent`, `very_good`, `good`, `fair`, `overpriced`, `excessive`; verdicts Excellent deal, Very good value, Good value, Fair price, Potentially overpriced, Likely overpriced (the engine prefixes them with emoji: strip them); calibration `calibrated`, `uncalibrated`; rental type entire property, private room, shared room; training run `started`, `completed`, `failed`, `skipped`.

**Brand rules:** "FairRent" in camel case. Every € figure describes the capital-city segment. When monetary fields are invalid, show "Score unavailable", never a fallback number.

**Caveats:** the grade ladder disagrees between the engine (A ≥ 85, B+ ≥ 75, B ≥ 60, C ≥ 45, D ≥ 30) and the PropertyOS site (A 90–100, B 70–89, C 60–69). The scores above follow the engine. Dataset quality grades (PropertyOS) and rent fairness grades (FairRent) are two different A–F scales; never mix them in one demo.

---

### IQRealty (repo `realtyiq`), use with caution

**Sources:** `realtyiq/README.md`, `realtyiq/package.json`, `realtyiq/capydb/schema.sql`, `realtyiq/capydb/migrations/27_first_response_sla.sql`, `realtyiq/src/lib/service-types.ts`, `realtyiq/src/messages/en.json`, `realtyiq/DESIGN_SYSTEM.md`.

**What it is:** the public site and staff CRM of one Athens estate agency: listings sync from an external CRM, visitors search in English and Greek, save searches, get alerts and send inquiries that land in a staff dashboard.

**Why caution:** the repo carries a real domain, phone and email for the agency. It is not clear from the files whether the owner owns the IQRealty brand or built it for a client. Do not put the IQRealty name in demos until the owner confirms. Its vocabulary is useful for an "agency CRM" demo under MyRoomie's B2B side instead.

**Own nouns:** listing, lead, inquiry, saved search, property alert, property assignment, valuation, investment project, renovation request, Golden Visa review, sync session. Grouping noun: **organization** (agency, developer, investor, management).

**Usable values:** Golden Visa thresholds €800,000 (high-demand areas), €400,000 elsewhere, €250,000 for conversions; first reply due 24 h after an inquiry; sync every 15 min. Athens areas from the code: Kolonaki, Kifisia, Glyfada, Vouliagmeni, Marousi, Psychiko, Ekali, Vrilissia, Nea Smyrni, Pangrati, Exarchia, Petralona.

**States:** lead `new`, `contacted`, `qualified`, `nurturing`, `converted`, `lost`; inquiry type buying, selling, renting, investment, golden_visa, consultation, general; alert frequency `immediate`, `daily`, `weekly`; investment project `planning`, `approved`, `construction`, `marketing`, `sold_out`, `completed`, `cancelled`.

**Do not use:** its marketing stats (8.2 % ROI, 250+ visas), testimonials and team names; they look like placeholders.

---

### Polaris

**Sources:** `polarisai/README.md`, `polarisai/src/messages/en.json`, `polarisai/src/lib/contracts/{billing,domain,approval-workflows,chat-ui,marketing-tools}.ts`, `polarisai/src/lib/db/schema.ts`, `polarisai/src/lib/{publish-fidelity,integration-providers,content-governance,localization}.ts`, `polarisai/src/components/marketing/{hero-stage,performance-chart,distribution-flow}.tsx`, `polarisai/src/components/marketing/viz/content-funnel.tsx`, `polarisai/docs/design-direction.md`.

**What it is:** "Polaris writes from what your team has approved, flags any claim your material can't back, and takes the piece through review, scheduling and publishing."

**Audience:** marketing teams, working in English or Greek.

**Own nouns:** brand, brand context, voice profile, brand facts, documents, brief, generation (draft), project, campaign, claim, flag, voice score, correction, approval request, approval workflow, destination, connected account. Grouping noun: **workspace** (then brands, projects, campaigns).

**Sample records: drafts** (composed; topics drawn from other products in this file)

| Title                          | Type      | Channel  | Status      | Voice score | Claims                              |
| ------------------------------ | --------- | -------- | ----------- | ----------- | ----------------------------------- |
| FairRent API launch post       | blog post | blog     | `approved`  | 88          | 0 flags                             |
| PropertyOS Q3 coverage update  | social    | linkedin | `review`    | 82          | 1 inferred                          |
| Dataset catalog newsletter     | email     | email    | `draft`     | —           | validation pending                  |
| Rent fairness explainer thread | social    | twitter  | `failed`    | 76          | publish error: rate limited         |
| Landlord portfolio ad          | ad copy   | facebook | `scheduled` | 71          | 0 flags                             |
| Market claim draft             | social    | linkedin | `review`    | 64          | 1 unverifiable, blocked by the gate |

Verbatim from the site: brief "Write a LinkedIn post about our Q3 launch."; source "Q3 launch announcement", meta "Claims traced to source · voice check passed"; flagged claim "the fastest platform on the market", reason "No source"; proof label "draft · linkedin post · 2 flags".

**Real values:** Free 50 generations / 30 days, 2 seats, 1 connected account; Pro 1,000 generations, 10 seats, 10 accounts; Scale unlimited. Prices are not published ("Price shown at checkout"). Minimum voice score 70. Up to 3 publish attempts. Live destinations: WordPress, LinkedIn, X, Facebook.

**Metrics:** example month from the site (labelled illustrative there): 240 sources indexed, 96 drafts, 71 passed checks, 64 approved, 61 published. Impressions 15,800, engagements 1,120, clicks 2,140.

**States:** claim confidence `grounded`, `inferred`, `unverifiable`; generation `draft`, `review`, `approved`, `scheduled`, `published`, `failed`; approval `pending`, `approved`, `rejected`, `changes_requested`; campaign `planned`, `draft`, `scheduled`, `active`, `paused`, `completed`; project `planning`, `active`, `completed`, `on_hold`; chat phase retrieving, thinking, composing, validating.

**Brand rules:** sentence-case headlines ("On brand. Fact-checked. Published."). Never "revolutionary", "seamless", "supercharge". One copper accent; amber is reserved for "flagged". Geist and Geist Mono. Proofreading language. Locales en and el; demo copy stays English.

---

### CapyDB

**Sources:** `capydb/frontend/messages/en.json`, `capydb/frontend/src/lib/{display,billing}.ts`, `capydb/backend/internal/model/{regions,model,status,postgres_versions}.go`, `capydb/docs/capydb-brand-marketing-guide.md`, `capydb/docs/CapyDB - Messaging & Positioningv2.md`, `capydb/docs-site/content/docs/reference/benchmarks.mdx`, `capydb/frontend/src/app/[locale]/(marketing)/iso/cell-figure.ts`, `capydb/docs/investor-showcase-scenario.md`.

**What it is:** managed Postgres in which every project runs in its own isolated database cell, with direct and pooled connection strings, preview databases, backups and point-in-time restore (capydb.dev).

**Audience:** builders and "vibe coders" paying with their own card; coding agents can set it up after one approval.

**Own nouns:** organization (team and billing), project (what you create), database cell / cell (the runtime), preview database, ephemeral database (72 h, then claim it), region, node, the grid (singular, lowercase), plan, backup, restore point, point-in-time restore, direct and pooled connection strings, K/V (CapyDB Knight/Valkyrie, in a KV cell). Never "cluster".

**Sample records: projects** (first four names verbatim from the site figure; the rest composed)

| Project            | Kind                    | Postgres | Plan | Storage           | Connections | State                  |
| ------------------ | ----------------------- | -------- | ---- | ----------------- | ----------- | ---------------------- |
| shop               | production              | 17       | Ship | 4.2 GiB of 10 GiB | 18 of 30    | Ready                  |
| api                | production              | 17       | Ship | 2.6 GiB of 10 GiB | 11 of 30    | Ready                  |
| blog               | production              | 16       | Vibe | 0.3 GiB of 2 GiB  | 0 of 15     | Paused                 |
| pr-142             | preview of shop (clone) | 17       | —    | 1.0 GiB           | 2           | Ready, expires in 18 h |
| notdocs            | production              | 17       | Ship | 3.1 GiB of 10 GiB | 12 of 30    | Ready                  |
| meltemi-site       | production              | 18       | Vibe | 0.4 GiB of 2 GiB  | 3 of 15     | Ready                  |
| myroomie           | production              | 17       | Ship | 6.8 GiB of 10 GiB | 21 of 30    | Backing up             |
| entrolytics        | production              | 16       | Ship | 5.5 GiB of 10 GiB | 0 of 30     | Paused                 |
| ephemeral-7f3a91c2 | ephemeral               | 18       | —    | 0.1 GiB           | 1           | Ready, 72 h to claim   |

All in region `eu-north-1` (EU North, Helsinki). Backups: "Nightly · 02:00 · 3.1 GiB · Completed · Verified", "Restore point before migration 0042 · Completed · Verification pending" (composed).

**Plans** (USD, verbatim): Vibe $3.99/mo (1 vCPU, 768 MB RAM, 15 connections, 2 GiB, 32 MB K/V, 1 project, 1 preview); Ship $15.99/mo (2 vCPU, 1.5 GB, 30 connections, 10 GiB, 128 MB K/V, 3 projects, 5 previews, 7-day point-in-time restore); Business, contact us (3 vCPU, 3 GB, 60 connections, 25 GiB, 512 MB K/V, unlimited projects). First month free. Postgres 16, 17 (default), 18, 19 (beta).

**Metrics** (verbatim from published benchmarks): wake p50 308 ms, worst 358 ms; preview creation 10.2 s for 256 MB, 15.6 s for 1 GB; 2,301 tx/s at 32 clients; p95 9.5 ms at 1 client; pooled p95 24.2 ms at 32 clients; idle window 5 min.

**States:** project Provisioning, Ready, Failed, Applying configuration, Backing up, Importing, Restoring, Rotating credentials, Paused, Resuming, Deleting, Deleted; preview Provisioning, Ready, Failed, Deleting, Deleted (mode Empty or Clone); backup Completed, Pending, Running, Deleting, Failed, Expired; backup verification Verified, Verification pending, Verification failed, Not verified; job Pending, Running, Completed, Failed; public status operational, degraded, outage; incident investigating, identified, monitoring, resolved.

**Changelog titles** (verbatim): "Postgres 18, first class"; "Pause when idle, and confirmation before destructive work"; "Verified TLS, warm previews, and published benchmarks"; "Index advisor and Supabase RLS conversion"; "One Postgres per cell"; "Cloudflare Workers, Netlify, and eight languages".

**Brand rules:** direct, technically precise, funny with restraint; not VC-deck, not meme-first. "Cell" is the only invented word. Hide infrastructure terms (node, pooler, EU North). Orange brand colour; Inter, Archivo, JetBrains Mono. 8 locales; demo copy stays English.

**Caveats:** only one region exists today; do not show US or Asia regions as live. A share card says "wakes in 250 ms"; the published p50 is 308 ms.

---

### notdocs

**Sources:** `notdocs/README.md`, `notdocs/CHANGELOG.md`, `notdocs/packages/core/src/{schemas,starter}.ts`, `notdocs/packages/contract/src/plans.ts`, `notdocs/apps/web/src/app/globals.css`, `notdocs-docs/README.md`, `notdocs-docs/docs/{documents,hosted,comments,editing-together}.md`.

**What it is:** a Notion-like workspace on your git repo: pages, tasks and decisions are markdown files that people edit in a web UI and coding agents edit over MCP and a CLI, so nothing syncs and there is one history (notdocs.dev).

**Audience:** indie hackers and small product teams working with coding agents.

**Own nouns:** organization (gets a subdomain), project (a repository), document with a type (page, task, decision, spec, meeting, launch, runbook, postmortem, release, experiment, persona, brief, slo, playbook; also letter, proposal, invoice, contract, memo, report, terms, privacy, nda, dpa, sla), query block (views board, table, list, calendar, gallery), comment, history, project token. Agents appear as `name@agent`.

**Sample records: documents** (Roadmap and the two starter tasks are verbatim; the other rows use verbatim metadata from the docs (type, status, priority, dates) with titles composed where the docs give none; people renamed to the cast)

| Title                           | Type       | Status   | Priority | Owner             | Date           |
| ------------------------------- | ---------- | -------- | -------- | ----------------- | -------------- |
| Roadmap                         | page       | —        | —        | —                 | —              |
| Write the first spec            | task       | todo     | —        | —                 | —              |
| Connect an agent                | task       | todo     | —        | —                 | —              |
| Add login                       | task       | doing    | p1       | katerina          | due 2026-09-22 |
| Search                          | spec       | draft    | —        | stelios           | —              |
| Seat-based pricing              | decision   | accepted | —        | —                 | 2026-09-15     |
| API outage                      | postmortem | draft    | —        | —                 | 2026-09-16     |
| Weekly sync                     | meeting    | —        | —        | katerina, stelios | 2026-09-16     |
| Changelog launch                | launch     | ready    | —        | —                 | 2026-09-22     |
| Activation experiment           | experiment | running  | —        | katerina          | —              |
| Use CapyDB for the hosted index | decision   | accepted | —        | —                 | composed       |
| Move pricing page to EUR        | task       | review   | p2       | nefeli            | composed       |

Agents (verbatim): `docs-bot@agent`, `claude-code@agent`, `deploy-bot@agent`.

**Plans** (EUR, verbatim): Free €0 (1 seat, 2 projects, bring your own AI key); Solo €12/month (3 seats, 10 projects, semantic search, public site); Team €39/month (10 seats, unlimited projects, custom domain); Enterprise not priced.

**Metrics:** verbatim: at most 1.5 s of typing lost on a server crash. Composed: 214 documents, 38 open tasks, 6 decisions this month, 3 agents connected.

**States:** task `todo`, `doing`, `blocked`, `review`, `done`; priority `p0`–`p3`; decision `proposed`, `accepted`, `rejected`, `superseded`; spec `draft`, `review`, `approved`, `implemented`; launch `planning`, `ready`, `launched`, `retro`; experiment `proposed`, `running`, `concluded`; proposal `draft`, `sent`, `accepted`, `declined`; severity `sev1`–`sev4`.

**Changelog lines** (verbatim): "Print preview: Print or save as PDF" (1.5.0, 2026-09-30); "The workspace fits a phone." (1.5.0); "Custom domains: a change shows at once." (1.4.0); "/sign-in and /sign-up on notdocs.dev open the workspace" (1.6.0).

**Brand rules:** "notdocs" always lowercase. Plain declarative prose; changelog lines say what changed, then what it did before. Warm greys with a wine accent; status colours todo grey, doing wine, blocked rust, review ochre, done green. English.

**Caveats:** the docs use a fictional "Acme" org and `ada@acme.dev`; replace with the cast. The README shows `priority: high`, which the schema (p0–p3) rejects; use p0–p3.

---

### Moria

**Sources:** `~/DevFolder/Moria/README.md`, `~/DevFolder/Moria/CHANGELOG.md`, `~/DevFolder/Moria/Sources/MoriaCore/{FileKind,Settings}.swift`, `~/DevFolder/Moria/Sources/MoriaCore/{Database/IndexDatabase,Index/IndexController,Search/SearchEngine,Search/Duplicates,Extract/ContentExtractor,MCP/MCPServer}.swift`, `~/DevFolder/Moria/Sources/MoriaApp/Search/Navigation.swift`, `~/DevFolder/Moria/website/src/sections/{Hero,Features}.tsx`.

**What it is:** deep search for macOS from its own local index: file names, the text inside documents, PDFs, code and images, regular expressions and optionally meaning, with nothing sent to the cloud; also a CLI and an MCP server.

**Audience:** Mac power users; AI agents through `moria mcp`.

**Own nouns:** mode (Everything, Names, Contents, Regex, Ask, Answer), filter, Collections, Saved Searches, Locations, Home, inspector, Criteria builder, Regex builder, Find Similar, Meaning. Match reasons: Name, Contents, Text in image, Meaning. Collections: Recent documents, Downloads, Screenshots, PDFs, Images, Recent code, Large files, Duplicates. Single-user; grouping is **Locations**.

**Sample records: search results** (the first six rows are verbatim from the site apart from sizes; the lease rows use file names from the product's iso figure with folders, matches and sizes composed)

| Query                           | Result                 | Folder              | Match         | Kind     | Size   |
| ------------------------------- | ---------------------- | ------------------- | ------------- | -------- | ------ |
| `invoice ext:pdf modified:<30d` | Invoice-2026-09.pdf    | ~/Documents/Clients | Name          | pdf      | 182 KB |
| same                            | Re: invoice #4417.emlx | ~/Library/Mail      | Name          | document | 24 KB  |
| `beach kind:image`              | IMG_2041.heic          | ~/Pictures/Trip     | Text in image | image    | 2.8 MB |
| same                            | beach-sunset.png       | ~/Desktop           | Name          | image    | 4.1 MB |
| `/api.*token/ kind:code`        | auth.swift             | ~/Dev/app/Sources   | Regex         | code     | 12 KB  |
| same                            | client.ts              | ~/Dev/web/src       | Regex         | code     | 9 KB   |
| `lease`                         | Lease notes.md         | ~/Documents/Flat    | Contents      | text     | 6 KB   |
| same                            | lease-template.docx    | ~/Documents/Flat    | Name          | document | 48 KB  |
| same                            | Deposit receipt.pdf    | ~/Documents/Flat    | Contents      | pdf      | 210 KB |
| same                            | Scan 2026-04-12.pdf    | ~/Downloads         | Text in image | pdf      | 1.4 MB |

The site also shows Greek queries (`απόδειξη` finding `αποδείξεις 2025.pdf`); Greek stemming is a selling point, but keep demo copy English unless the demo is about search language support. The site's "Q3 invoice — Acme.pdf" uses Acme; replace it.

**Real values:** 256 KB text kept per file; files over 100 MB indexed by name only; 10 OCR pages; 500 results per search; ranking fusion k = 60 with weights name 1.5, content 1.0, label 0.8, meaning 0.9; duplicates compared on a 64 KB head hash. Site: 4M+ entries per index, 6 modes, 20+ query operators, 0 bytes to the cloud. Requires macOS 26. Shortcut ⌃⌥Space.

**Metrics (composed):** 4,212,880 entries indexed, 186,400 with contents, index size 1.3 GB, last scan 42 s ago.

**States:** content `pending`, `indexed`, `none`, `failed`, `cloudOnly`, `excluded`, `stale`, `link`; index phase idle, scanning, updating, extracting, recognizing text, transcribing, reading details, embedding; file kind folder, application, package, document, pdf, image, audio, video, archive, text, code, other.

**Brand rules:** depth and strata; band colours indigo, azure, teal, moss, ember, sand. Apple-native tone with macOS key glyphs. No price on the site.

---

### Entrolytics

**Sources:** `entrolytics-ecosystem/README-V2.md`, `entrolytics-ecosystem/entrolytics/{package.json,CHANGELOG.md}`, `entrolytics-ecosystem/entrolytics/packages/config/src/billing-plans.ts`, `entrolytics-ecosystem/entrolytics/packages/db/src/schema/{billing,organization,reports,webhooks,feature-flags}.ts`, `entrolytics-ecosystem/entrolytics/packages/db/clickhouse/001_init.sql`, `entrolytics-ecosystem/entrolytics/apps/web/src/app/(marketing)/page.tsx`, `entrolytics-ecosystem/entrolytics/apps/web/src/components/{funnel-demo,bento-grid,entrolytics-hero}.tsx`.

**What it is:** privacy-first web analytics with no cookies and no consent banner, a script of about 1 KB, and a dashboard for visitors, events, funnels and reports (entrolytics.dev).

**Audience:** solo founders, marketing teams, product teams, agencies, developers.

**Own nouns:** organization (roles owner, admin, member, viewer), website, board, widget, segment, pixel, link, report, feature flag, webhook, share link, API key; metrics visitors, sessions, pageviews, events. Grouping noun: **organization**, containing **websites**.

**Sample records: top pages** (composed on the real columns path, referrer, country, device; the tracked sites are the owner's own domains)

| Website         | Path                  | Visitors | Top referrer         | Country | Device  |
| --------------- | --------------------- | -------- | -------------------- | ------- | ------- |
| capydb.dev      | /pricing              | 4,210    | news.ycombinator.com | DE      | desktop |
| capydb.dev      | /docs/getting-started | 2,980    | google.com           | US      | desktop |
| notdocs.dev     | /                     | 2,140    | github.com           | GB      | desktop |
| entrolytics.dev | /blog                 | 1,140    | google.com           | GR      | mobile  |
| notdocs.dev     | /docs/documents       | 860      | notdocs.dev          | NL      | desktop |
| capydb.dev      | /changelog            | 640      | x.com                | FR      | mobile  |

**Verbatim demo data:** funnel Visitors 12,847 → Signups 4,521 → Activated 2,103 → Converted 847. Events `signup_click` 234 (+12 %), `add_to_cart` 189 (+8 %), `checkout` 67 (+23 %). Journey `/` 0 s → `/pricing` 23 s → `/signup` 1 min 12 s. Live counters: 847 visitors, 3,421 pageviews, 1,294 events.

**Plans** (currency not stated in code; show without a symbol or confirm first): Free 0 (25,000 pageviews/month, 30-day retention, 1 seat, 2 websites); Pro 29 (250,000 pageviews, 365 days, 5 seats, 10 websites); Business 99 (1,000,000 pageviews, 730 days, 20 seats, unlimited websites); Enterprise custom.

**Metrics:** landing strip: script ~1 KB, load time < 50 ms, 0 cookies. Composed: 18,240 visitors / week, bounce rate 41 %, median visit 1 min 48 s, 62 % desktop, 71 % of the 25,000 pageview allowance used.

**States:** subscription `active`, `canceled`, `past_due`, `trialing`; invitation `pending`, `accepted`, `expired`; report type pageviews, events, funnel, retention, journey, goal; export `pending`, `processing`, `completed`, `failed`, `expired`; webhook delivery `success`, `failed`, `pending`, `retrying`, `sending`; feature flag boolean, percentage rollout, multivariate.

**Changelog lines** (verbatim): "Webhook signing secrets are shown once and can be rotated."; "Organization owners can transfer ownership"; "The weekly traffic heatmap shows data"; "Segments count their members."

**Brand rules:** blue-to-cyan palette; tagline "Know your audience without invading their privacy". Privacy and GDPR framing. English. Repo docs use emoji; keep them out.

---

### Meltemi

**Sources:** `meltemi/README.md`, `meltemi/CHANGELOG.md`, `meltemi/package.json`, `meltemi/src-tauri/src/seed.rs`, `meltemi-site/README.md`, `meltemi-site/src/i18n/messages/en.ts`, `meltemi-claude-plugin/README.md`.

**What it is:** a keyboard-first desktop email client for macOS, Windows and Linux with an encrypted local store, support for IMAP, JMAP, Gmail, Microsoft Graph and POP3, and "a battery you set" that narrows the inbox to your energy (meltemi.email).

**Audience:** people with several mail accounts who want local-first, private email; Claude users through the plugin.

**Own nouns:** account, conversation, folder, label, category tab, shelves (Reply later, Later), Who Dis (the screener), Paper Trail (receipts), Outbox, snooze, routines, the battery (Rest, Low, Steady, Active, Peak), answer-and-queue, attention budget, delivery windows. Inbox views Rows, Board, Briefing, Mosaic, Stacks, Table. Grouping noun: **account** (single user, unified inbox).

**Sample records: inbox** (subjects verbatim from the seed; attachment name adjusted)

| From                | Subject                                                                               | Category    |
| ------------------- | ------------------------------------------------------------------------------------- | ----------- |
| Elena Papadaki      | Ferry tickets for the Heraklion trip (ferry-eticket.pdf 180 KB, cabin-plan.png 92 KB) | personal    |
| Nord Hosting        | Invoice #8841 - payment due Friday (€64.00)                                           | updates     |
| Márta Kovács        | Re: sync engine PR - two blocking comments                                            | personal    |
| Dr. Sifaki's office | Appointment reminder - Tuesday 09:30                                                  | updates     |
| Iris Chen           | Type pairing for the reading pane                                                     | personal    |
| Uptime Sentinel     | Resolved: api.myroomie.gr latency back to normal (peak 2.4 s, 7 min)                  | updates     |
| The Kernel Letter   | How io_uring changed the mail server                                                  | newsletters |
| Cloud Metrics       | Your June cost report is ready (€118.40, −12 % vs May)                                | archive     |

**Real values:** version 0.9.0; undo window grows from 5 s to 20 s as energy drops; ranked search above 20,000 messages; AI budget warning at 80 %. Price undecided ("There is no number on this site"); beta.

**Metrics (composed):** 14 in inbox, 5 unread, 3 on Reply later, AI spend €0.42 this month, attention budget 12 of 20 left.

**States:** folder inbox, sent, archive, trash; category personal, updates, newsletters, promotions; AI consent off, metadata, full.

**Changelog lines** (verbatim, 0.9.0 and 0.8.0): "An Outbox."; "The command palette remembers what you use."; "Try a theme on from the command palette."; "Trackpad haptics on macOS."; "Outlook .pst files import on every computer."

**Brand rules:** "Kinetic Editorial": obsidian surfaces, violet Pulse accent, Newsreader italic display, Manrope UI, 0 px radius. Plain, honest copy. Named for the Aegean wind; 9 site locales including el. Demo copy stays English.

**Do not use:** the seed's owner email, the owner's first name, and the family messages.

---

### Anasa

**Sources:** `anasa/README.md`, `anasa/apps/landing/messages/en.json`, `anasa/apps/landing/src/components/landing/app-mock.tsx`, `anasa/packages/types/src/{billing.js,entities.ts}`, `anasa/packages/services/src/templates/index.ts`, `anasa/packages/i18n/messages/en.json`, `anasa/apps/desktop/src/lib/energy-system.ts`.

**What it is:** a local-first desktop notes app for macOS, Windows and Linux: plain Markdown files in a folder you choose, with links, backlinks, a knowledge graph, tasks inside notes, boards, optional AI and an Energy System that changes how much interface is shown.

**Audience:** individuals writing and planning at a desk.

**Own nouns:** vault, note, daily note, wikilink, backlink, tag, knowledge graph, task (a Markdown checkbox), Kanban board, lane, card, template, Quick capture, Smart Connections, Energy System, Anasa Cloud, license, AI credits, device. Energy levels on the site: Full 100 %, Balanced 75 %, Quiet 50 %, Focus 25 %, Blank 0 % (shortcut ⌘⇧⌥E). Grouping noun: **vault**.

**Sample records: notes** (verbatim from the app mock)

| Note          | Folder       | Words   |
| ------------- | ------------ | ------- |
| Morning pages | Daily / 2026 | 214     |
| Today's note  | Daily / 2026 | 86      |
| Anasa launch  | Projects     | 1,200   |
| Reading list  | Projects     | 452     |
| Zettelkasten  | Projects     | 960     |
| Weekly goals  | —            | unsaved |

Note body (verbatim): "Three quiet pages before the day begins. Today I want to map the [[Anasa Launch]] and revisit #focus." Tasks: "Draft the energy section" (done), "Sketch the knowledge graph", "Write tomorrow's intention". Status bar: "Saved 09:24 · My Vault / Daily / Morning Pages · 214 words". Templates: Daily note, Meeting notes, Project plan, Daily journal, Research notes, Book notes. Composed task with real syntax: `- [ ] Order garlic @due:2026-10-12 @priority:high` in `Garden plan.md`.

**Plans** (EUR, verbatim): local app free with your own AI key; Lifetime license €49.99 once (500 credits, 2 devices, all 1.x updates; 14-day refund if credits unused); Cloud €4.99/month or €39.99/year (400 credits/month, 5 GiB); Cloud Plus €6.99/month or €69.99/year (1,000 credits, 10 GiB); Cloud Pro €10.99/month or €119.99/year (2,500 credits, 50 GiB). Credit costs: Smart Connections 3, tag suggestions 1, daily summary 10, note summary 5, chat 3.

**Metrics:** credits "320 of 400 left", "+80 rolled over"; storage "1.2 GB of 5 GB"; devices "1 of 2"; word counts per note.

**States:** task `created`, `in-progress`, `blocked`, `completed`, `cancelled`; note `draft`, `active`, `archived`; priority high, medium, low; project plan template Planning, In progress, On hold, Completed.

**Brand rules:** calm and plain, no hype ("The local app is free. Hosted services are optional."). Sentence-case headings. Verdigris accent, IBM Plex in the editor. Anasa (ανάσα) means "breath" in Greek; 10 landing locales including el. Demo copy stays English.

**Caveats:** two level vocabularies exist in code (Full…Blank on the site, Peak…Rest from the shared SDK). Use Full…Blank for Anasa demos and Peak…Rest for the others; never mix them in one demo. Cloud vault limits are unconfirmed by the owner.

---

### Nami

**Sources:** `nami-ai-app/BRAND.md`, `nami-ai-app/src/lib/energy.ts`, `nami-ai-app/messages/en/{landing,planning,memories,recovery,common}.json`, `nami-ai-app/capydb/schema.sql`, `nami-ai-app/src/lib/polar/price.ts`.

**What it is:** "Nami is the AI that meets you at the day you are actually having. Set your capacity, and chat, plans, memory and rest scale to it."

**Audience:** people whose capacity varies from day to day; first adults with ADHD and executive dysfunction, then chronic illness, fatigue and burnout. Diagnosis labels stay out of headlines.

**Own nouns:** the level (Peak, Active, Steady, Low, Rest), Today, the board, the wall, Recovery, Something arrived, a memory (cue and content), a note, a step, the one thing, what helps, a wait, a kept plan, a check-in, a reading, the morning email, Say it for me, Smaller, Not this one. Navigation: Today, Chat, Plan, Notes, Memories, Recovery, Settings. Grouping: a personal account only.

**Sample records** (verbatim from the messages files)

- Plan "Book the dentist", 8 steps: Find the practice's number; Check Thursday afternoon is free; Write the sentence you will say; Call, or use the online form; Put it in the calendar; Set a reminder for the day before; Check how you will get there; Put the card by the door.
- At Low the plan shows 3 steps; footnote "3 of 8 steps. The rest wait for a fuller day."
- Chat: "I keep not booking the dentist. It has been three months." Reply at Low: "Find the number today; that is the whole task."
- Memory: cue "molar"; content "Dentist, Tuesday at ten. Bring the insurance card."; context "Mornings, before appointments, when I am packing".
- Recovery: "Five minutes of breathing", "A cup of tea, slowly", "Box breathing", "Sounds from outside", "Gentle stretching", "Doodling", "A bath or a shower", "Five senses".
- What helps: "Headphones, a quiet room, the window open". Reward: "Coffee on the balcony". A wait: "The practice to reply".
- Placeholders: "Sort out the tax return", "Reply to Sam", "Clean the kitchen".

**Real values:** levels 100 / 75 / 50 / 25 / 0, shown as "Steady · 50"; plan steps shown per level 8 / 6 / 4 / 3 / 1; 30-day free trial shown as a date (for example "Trial until 21 Nov", composed). Readings: stress and social battery 0–10, cognitive load 1–10. Price: not verifiable (read live from the billing provider; "€9 a month" in docs is a placeholder).

**Metrics:** minutes per step, "about 22 min" for a plan, "12 minutes in" (time counts up, never down), "3 of 8 steps". No streaks, goal counters, queues, countdowns or message meters.

**States:** board columns Not started, In motion, Done; task priority low, medium, high, urgent; memory categories Personal, Work, Health, Projects, Messages, Learning, What helps, Wins; recovery kinds Senses, Body, Mind, Making something, Comfort.

**Brand rules:** sentence case everywhere, no title case, no all caps. No emoji, no urgency. Digits from 2 upward, "one" in words. Never "user" (say "you"), "mode", "state", "crisis", "spoons", "AI companion", "TL;DR". The level is set by the person, never inferred. One metaphor: the wave, never a battery. Fraunces and Inter. Locales de, el, en, es, fr, it, pt; demo copy stays English.

**Caveats:** the schema still holds retired values (`crisis`, `tldr`); never show them.

---

### mpath

**Sources:** `mpath/README.md`, `mpath/src/lib/terminology.ts`, `mpath/capydb/schema.sql`, `mpath/src/lib/config/{energy-levels,energy-privacy}.ts`, `mpath/src/lib/domain/planning.ts`, `mpath/src/components/marketing/{HeadspaceHero,WarmBentoGrid,AlternatingContentBlocks}.tsx`, `mpath/src/lib/marketing-pages.ts`, `mpath/docs/marketing/positioning-and-voice.md`.

**What it is:** "a project workspace that makes capacity, availability, recovery, and context part of the plan": projects, tasks, milestones, docs and meetings plus voluntary energy check-ins and availability signals.

**Audience:** leads of small distributed teams, and individuals.

**Own nouns** (Trail terms / Plain terms; the app defaults to Plain, marketing uses Trail): Mountain / Initiative, Expedition / Project, Peak / Goal, Waypoint / Milestone, Trail Marker / Task, Cairn / Document, Summit Circle / Meeting, Path Signal / Status, Rest Site / Break, Base Camp / Dashboard, Energy Level / Capacity, rope link / dependency. Grouping: **organisation** then **team**; per-expedition roles expedition lead, climber, observer.

**Sample records** (verbatim unless marked)

| Item                            | Kind          | State       | Detail                                           |
| ------------------------------- | ------------- | ----------- | ------------------------------------------------ |
| Public launch                   | expedition    | ascent      | —                                                |
| Legal pages                     | waypoint      | reached     | —                                                |
| Beta invites                    | waypoint      | reached     | —                                                |
| Pricing page                    | waypoint      | in progress | —                                                |
| Launch notes                    | waypoint      | not reached | —                                                |
| Publish legal information pages | task          | on trail    | Best fit: medium energy                          |
| Draft pricing page copy         | task          | on trail    | high, reach by 2026-11-04, deep focus (composed) |
| Review cookie notice            | task          | trailhead   | normal (composed)                                |
| Launch go/no-go                 | Summit Circle | —           | sync, 5 seats (composed)                         |

Cairns (verbatim): "Public launch brief" (plan, 2026-03-02), "Why we chose Clerk" (guide, 2026-03-19), "Contracting entity" (article, 2026-04-07), "Launch retrospective" (2026-05-28), "Launch summit record" (summary, 2026-06-12).

**Real values:** check-in scale 1–5 labelled Depleted, Drained, Steady, Energized, Vibrant; team energy shown only with at least 3 contributors; "a 2/5 check-in is not 40 % capacity". Pricing: none, "in private preview and free while it lasts".

**Metrics:** expedition progress 58 %; tasks reached "12 of 20"; hours of rest; check-ins logged this week (a count, not a score). Team energy only as a label, with "3+ contributors". Never a per-person energy number or a wellbeing or productivity score.

**States:** task `trailhead`, `on_trail`, `reached`, `blocked`, `abandoned` (Plain: not started, in progress, completed, blocked, cancelled); priority low, normal, high, urgent; expedition `preparation`, `approach`, `ascent`, `summited`, `paused`, `abandoned`; waypoint `not_reached`, `in_progress`, `reached`, `skipped`; Path Signal `ascending`, `at_camp`, `surveying`, `resting` (Plain: Deep focus, Available, Thinking, Away); rope link blocks, unlocks, travels with, supported by; rest type quick stop, camp rest, off mountain.

**Brand rules:** plain and calm, no exclamation marks, no superlatives without proof, British spelling (organisation, summarise). "No keystroke, screenshot, or automatic presence monitoring. No productivity score." Lexend. English only.

---

### Kumbatio

**Sources:** `kumbatio/energy-system/{README.md,package.json}`, `kumbatio/energy-system/src/{levels,strategies}.ts`, `kumbatio/kumbatio-web/mission.md`, `kumbatio/kumbatio-web/src/components/{built-on-the-engine,product-bento,ecosystem-view}.tsx`, `kumbatio/kumbatio-web/src/components/home/demand-ledger.tsx`.

**What it is:** "Open-source software and work practices built around changing cognitive capacity", with a shared MIT library, `@kumbatio/energy-system` (v2.2.2), that apps use to adapt to an energy level.

**Audience:** developers using the SDK; neurodivergent people and mixed-neurotype teams.

**Own nouns:** energy level, strategy, engine, ecosystem; "Energy > Time"; "ph ≤ wh" (productive hours within work hours). Levels: Peak, Active, Steady, Low, Rest (100 / 75 / 50 / 25 / 0). Strategies: `ui-visibility`, `notifications`, `task-complexity`, `interaction-forgiveness`, `autonomy`, `deferral`, `demand-admission`.

**Level descriptions** (verbatim): Peak "High capacity. Planning, complex decisions, creative work." Active "Good capacity. Focused execution, problem-solving." Steady "Moderate capacity. Routine tasks, familiar work." Low "Limited capacity. Simple tasks, review, light work." Rest "Recovery. Consumption only — reading, reflecting."

**Sample records: the demand ledger** (verbatim; time, from, what it wants, minutes of attention)

| Time  | From                  | Wants                   | Cost   |
| ----- | --------------------- | ----------------------- | ------ |
| 07:58 | Newsletter #4,092     | attention               | 3 min  |
| 08:14 | Recruiter             | "15 min to connect"     | 15 min |
| 08:41 | Reply-all thread (41) | a decision              | 40 min |
| 09:37 | Calendar invite       | tomorrow, 14:00         | 60 min |
| 10:05 | Shipping notification | nothing, arrives anyway | 2 min  |
| 11:12 | Invoice overdue       | money and admin         | 30 min |
| 14:55 | Approval request      | a signature             | 10 min |
| 15:38 | Group chat, forwarded | a reaction              | 5 min  |
| 17:52 | "Just bumping this"   | your evening            | 35 min |

Products in the ecosystem (verbatim statuses): Anasa "Public alpha", mpath "In design", Nami "In design"; integrations Meltemi "Email client · private beta", Equidock "Desktop canvas · pre-release". Paper: "Energy > Time: A framework for humane work design".

**Metrics:** minutes of attention ("1 h 05 min"), level as one of 5 steps. Never a value like "63 %".

**Brand rules:** Fraunces (italic accent), Geologica, Geist Mono; dark warm background. Rest is empty, never an alarm. Not diagnosis or treatment. English.

---

### Entropost

**Sources:** `entromail/BRAND.md`, `entromail/apps/web/src/pages/{Home,Pricing,Contact}.tsx`, `entromail/apps/web/src/seo.ts`, `entromail/packages/shared/src/types/*.ts`, `entromail/apps/dashboard/src/{keyboard/bindings.ts,lib/snoozeOptions.ts,lib/energy.ts,components/ThreadList.tsx}`.

**What it is:** a mail client that puts one letter on stage at a time across Gmail, Outlook, any IMAP account and hosted mailboxes on your own domain; each letter gets a next step: Answer ⌘↵, Done e, Later h, Undo (entropost.com).

**Audience:** people with several inboxes, from individuals to small teams; self-hosted for people who run their own mail.

**Own nouns:** letter, the stage, the stack, the postmark, stamps, Inbox zero, thread, message, mailbox, label, account, identity (sender identity), organisation, member, contact. Design system "Envelope"; themes Stage, Atelier, Nyx, Desk, Daylight, Linotype. Grouping noun: **organisation**.

**Sample records: letters** (first four verbatim from the landing; senders are the landing's fictional names)

| From          | Time  | Subject                                  | State             |
| ------------- | ----- | ---------------------------------------- | ----------------- |
| Maya Lindholm | 09:41 | Type proofs for the spring catalogue     | unread            |
| Arturo Vega   | 09:12 | Re: the venue holds Friday for us        | unread            |
| Accounts      | 08:56 | Invoice 2041 - settled in full           | read              |
| The Fold      | 07:30 | Sunday edition: slow software            | read              |
| Nefeli Kontou | 07:05 | Revised floor plans for the Kypseli flat | unread (composed) |

Accounts (stamps, verbatim): Gmail `oauth`, Outlook `oauth`, Any IMAP `imap · smtp`, Your domain `hosted`. Later presets: Later today 18:00, Tomorrow morning 08:00, This weekend, Next week. Toast: "Snoozed until tomorrow morning".

**Real values:** Starter 3 accounts, 3 seats, 1,000 contacts, 5 sender identities; Pro 50 accounts and seats, 10,000 contacts, 25 identities, scheduled send; Self-hosted $0. Starter and Pro prices are "Shown at checkout" and could not be verified.

**Metrics:** position "4 of 23 · Inbox", accounts "3 of 3", undo window "5 s". No anxious counts or badges.

**States:** account `queued`, `ready`, `error`, `reauth_required`; draft `saved`, `sending`, `sent`; scheduled send `scheduled`, `processing`, `sent`, `failed`, `uncertain`, `canceled`; domain `pending_dns`, `pending_config`, `pending_tls`, `ready`; member role owner, admin, member.

**Brand rules:** calm, direct, second person; no fake urgency, no confetti, no exclamation marks. Marketing has no uppercase and no letter-spacing. One champagne accent (forest green in the Atelier theme). Instrument Serif (one weight, never bold), Inter Tight, Spline Sans Mono for counts, times and keys. Postal and theatrical idiom; "Nothing spins". Retired words: Hearth, ember, the Current. English.

**Caveats:** inside the app the commands read "Archive" and "Snooze until…", not Done and Later. "Maya Lindholm" is close to the existing Iris UI name "Maya Lindqvist"; avoid using both in one demo.

---

### ErmisAI

**Sources:** `hermesai/README.md`, `hermesai/package.json`, `hermesai/messages/en.json`, `hermesai/src/lib/billing/catalog.ts`, `hermesai/src/lib/contracts/{story,newsroom,team}.ts`, `hermesai/src/lib/auth/newsroom-roles.ts`, `hermesai/src/lib/stories/{confidence,compose-contract}.ts`, `hermesai/src/lib/i18n/config.ts`, `hermesai/src/lib/services/rss-aggregation.ts`, `hermesai/news-sources/catalog.v1.json`, `hermesai/src/components/marketing/animations/LocalizedDraftsAnimation.tsx`, `hermesai-newsroom-wp-plugin/README.md`.

**What it is:** an AI newsroom for publishers that puts its sources on your wire, clusters every angle of a story and lays a localized draft on your desk with sources, confidence and conflicts attached; "The desk decides what runs."

**Audience:** publishers, newsrooms, independent editors and newsletters.

**Own nouns:** story, source, feed, draft, article, desk, wire, signal, conflicts, sensitive, cluster, compose, monitoring rule, alert, delivery, integration, Lyra (the writing assistant). Grouping noun: **newsroom** (roles owner, admin, member). Job titles: Editor-in-chief, Managing editor, Desk editor, Reporter, Producer, Analyst, Publisher, Contributor, Freelancer.

**Sample records: stories** (headlines 1–6 verbatim from the site; all numbers composed, consistent with the scoring bands)

| Headline                                                                            | Sources | Signal             | Lang | State     | Flags           |
| ----------------------------------------------------------------------------------- | ------- | ------------------ | ---- | --------- | --------------- |
| Greek bond yields touch 18-month low ahead of surplus announcement                  | 3       | 74 Developing      | el   | in review | 2 conflicts     |
| ECB signals further rate adjustments as eurozone inflation stabilises below target  | 6       | 91 Verified signal | en   | draft     | —               |
| UN Security Council convenes emergency session over Black Sea corridor dispute      | 5       | 86 Strong          | en   | in review | sensitive, high |
| Brussels proposes unified AI liability framework covering newsroom automation tools | 4       | 78 Strong          | en   | in review | —               |
| Eastern Mediterranean energy consortium reaches preliminary pipeline agreement      | 3       | 71 Developing      | en   | in review | —               |
| Ferry strike halts morning routes                                                   | 1       | 62 Developing      | el   | in review | sensitive, high |
| Central bank holds rates for a third month                                          | 5       | 88 Strong          | en   | published | quick brief     |
| Athens metro extension opens two new stations                                       | 2       | 64 Developing      | el   | rejected  | —               |
| Regional airports report record September traffic                                   | 4       | 80 Strong          | it   | published | digest block    |

**Plans** (EUR, verbatim): Free €0 (20 sources, 20 deliveries/day); Plus €20/month (80 sources, 100/day); Pro €80/month (350 sources, 500/day); Business Plus €79/month for 5 seats, then €15/seat; Business Pro €239/month for 5 seats, then €39/seat; Enterprise custom (2,000 sources).

**Real values:** 10 article languages: en, el, it, es, pt, pl, sv, da, nb, fi. Source catalogue file: 1,174 sources (wire 15, tier 1 174, tier 2 330, tier 3 655; the site says 1,400+). Feed windows 6 / 12 / 24 / 48 h. Compose lengths: short 80–160 words, medium 180–320, long 320–700. Formats: quick brief, full story, broadcast script, digest block. Tones: neutral, concise, formal newsroom. Landing metrics: 10 article languages, about 2 min from signal to article, 3 newsroom roles.

**Metrics (composed):** 46 stories today, 18 of 20 delivered today, 3 queued, 342 of 350 sources monitored, AI capacity €71 of €120 this month, review queue 7 (1 urgent, 2 high, 2 sensitive). "Stories", "Delivered" and "Queued" are the product's own labels.

**States:** pipeline collecting, clustering, synthesizing, review, published (labels Source intake, Article synthesis, Editorial review, Published); editorial `draft`, `in_review`, `rejected`, `published`; priority standard, high, urgent; signal bands Verified signal ≥ 90, Strong ≥ 75, Developing ≥ 60, Low < 60 (shown as `74/100`); source type rss, scraper, wire; member active, invited.

**Brand rules:** wire-desk voice ("Read the world. File the story."). Amber brand colour; Bebas Neue, Geologica, Geist Mono. Keep the footnote next to scores: "Signals support editorial review. They are not a legal or factual guarantee." Greek angle: kicker "ErmisAI · Athens", el locale, Greek-writing newsroom in the investor demo. Demo copy stays English.

**Caveats:** the code moves non-sensitive stories with confidence ≥ 85 to a `published` phase, which contradicts "Nothing publishes itself"; demos must show a person approving. The landing's live feed names real news agencies; do not reuse them. The site's 1,400+ source count is not what the catalogue file holds; prefer "350 sources monitored" style counts tied to a plan.

---

### Epafi

**Sources:** `epafi/README.md`, `epafi/backend/app/models/{duplicate,contact,company,import_job,task,activity,subscription,export_history}.py`, `epafi/backend/app/schemas/matching.py`, `epafi/backend/app/services/matching/{engine,scoring,greek}.py`, `epafi/src-web/src/components/landing/plans.ts`, `epafi/src-web/src/app/{page,pricing/page,enterprise/page,opengraph-image}.tsx`, `epafi/src-web/src/styles/landing.css`.

**What it is:** a contact manager that imports contacts, finds duplicates, lets you review and merge them (with unmerge), and adds tasks, workflows, scheduled exports and optional enrichment. Tagline: "Every contact. One record."

**Audience:** individuals and small teams cleaning contact lists from CSV, vCard, Google Contacts and LinkedIn.

**Own nouns:** contact, company, duplicate, pair, match, merge, unmerge, golden record, master contact, snapshot, import, field mapping, enrichment credits, tag, segment, task, workflow, scheduled export, activity timeline, API key, locked fields. No team grouping (shared workspaces are not built); use **tag** or **segment**.

**Sample records: duplicate pairs** (rows 1–2 verbatim from the landing; others composed with fictional names; Greek and Latin forms of one name are the product's core case)

| Record A                     | Record B                     | Signal                | Score | Recommendation   | Status      |
| ---------------------------- | ---------------------------- | --------------------- | ----- | ---------------- | ----------- |
| John Smith, john@company.com | J. Smith, jsmith@company.com | same phone            | 94 %  | review and merge | pending     |
| Maria Garcia                 | Maria G.                     | same phone            | 87 %  | review and merge | pending     |
| Γιώργος Ανδριώτης            | Giorgos Andriotis            | same mobile           | 96 %  | auto merge       | auto merged |
| Ελένη Μαυρίδου               | ELENI MAVRIDOU               | accents and case only | 100 % | auto merge       | auto merged |
| Βασίλης Καραλής              | Vassilis Karalis             | same email            | 91 %  | review and merge | merged      |
| Κώστας Δρακόπουλος           | Konstantinos Drakopoulos     | nickname, same domain | 89 %  | review and merge | pending     |
| Τάσος Ζερβός                 | Anastasios Zervos            | nickname              | 84 %  | review           | pending     |
| Maria Theodorou              | Marianna Theodorou           | different email       | 49 %  | no action        | rejected    |

Imports (verbatim): contacts.csv mapped, 14 fields; google-contacts.csv mapped, 12 fields; linkedin.csv queued.

**Plans** (USD, verbatim): Free $0 (100 contacts, 5 imports/month, 50 enrichment credits); Starter $29 (1,000 contacts); Professional $99 (10,000 contacts, 5,000 credits); Business $299 (50,000 contacts); Enterprise "Talk to us". 30-day Professional trial. Every plan currently says "Join the waitlist".

**Real values:** thresholds review 0.70, match 0.80, auto-merge 0.95. Field weights: email 1.0, LinkedIn 1.0, phone 0.9, name 0.8, last name 0.6, first name 0.5, company 0.5, address 0.4, job title 0.3.

**Metrics:** verbatim: 23 pairs pending. Composed: 8,412 of 10,000 contacts, 612 duplicates found, 418 auto-merged, 194 merges this month, 3,120 of 5,000 credits used, 37 of 100 imports.

**States:** duplicate `pending`, `reviewed`, `merged`, `rejected`, `auto_merged`; match type exact, fuzzy, partial, potential; import `pending`, `queued`, `processing`, `completed`, `failed`; export csv, json, vcard; task `todo`, `in_progress`, `completed`, `cancelled`; enrichment `pending`, `completed`, `failed`, `not_found`.

**Brand rules:** royal blue with one amber accent, cream. Archivo, Inter, Fira Code. Blunt, poster-like copy ("Pay for clean.", "Three steps."). English-only UI; the Greek slant is in matching (Greek and Latin transliteration, nicknames). Demo copy stays English; Greek names only where the demo is about matching.

**Caveats:** the landing shows "threshold 0.85", the code uses 0.70 / 0.80 / 0.95. Do not use names from the matching README or the raw contact folders (they may be real address-book data).

---

### FundDaddy

**Sources:** `startup-os/funddaddy/README.md`, `startup-os/funddaddy/CHANGELOG.md`, `startup-os/funddaddy/messages/en.json`, `startup-os/funddaddy/src/lib/{pipeline,check-size,stages,segments,constants}.ts`, `startup-os/funddaddy/src/db/{schema,seed}.ts`, `startup-os/funddaddy/src/content/public-pages.tsx`, `startup-os/funddaddy/src/components/home/fragments.tsx`.

**What it is:** a free investor register that finds investors whose cheque size, stage, sector and geography fit the round you are raising, with lists and a pipeline.

**Audience:** founders raising a round; a list can also be set to dealflow for investors.

**Own nouns:** investor, firm, fund, person, company, round, cheque, stage, focus, register, segment (VC, angel networks, accelerators and incubators, crowdfunding platforms), list (General, Raise, Dealflow), pipeline, activity, follow-up, saved view, claim, intro path. Grouping noun: **list**.

**Sample records: firms** (all fictional, in the seed's field shapes)

| Firm                      | Type            | City       | Cheque        | Stage               | Focus           | Profile |
| ------------------------- | --------------- | ---------- | ------------- | ------------------- | --------------- | ------- |
| Halcyon Ridge Ventures    | Venture capital | Berlin     | $500K – $3M   | Pre-seed, Seed      | SaaS, B2B       | rich    |
| Kestrel Bay Capital       | Micro VC        | Lisbon     | $100K – $750K | Pre-seed            | Marketplaces    | solid   |
| Aegean Seed Partners      | Venture capital | Athens     | €300K – €2M   | Seed                | B2B, Deep tech  | rich    |
| Northlight Angels         | Angel network   | Copenhagen | $25K – $150K  | Pre-seed            | Climate, Energy | sparse  |
| Ferrovia Growth           | Private equity  | Milan      | $20M+         | Growth              | Fintech         | solid   |
| Kiln Street Labs          | Accelerator     | Amsterdam  | $125K         | Pre-seed            | Generalist      | solid   |
| Morrow Corporate Ventures | Corporate VC    | Paris      | not on file   | Series A            | Mobility        | sparse  |
| Quayside Fund             | Venture capital | Dublin     | $2M – $10M    | Series A, Series B+ | AI/ML, DevTools | rich    |

The seed stores cheque bounds as raw strings, so a € row among $ rows is plausible in this one table; switch it to $ if the demo needs a single currency.

Pipeline: Halcyon Ridge Ventures in list "Series A investors" (verbatim placeholder), stage Meeting, task "Send deck" due Thursday; Kestrel Bay Capital, Passed, last activity "Moved to Passed".

**Real values:** 38k+ firms, 63k+ people, 32k+ contact addresses. Cheque bands: Angel under $250K, Seed $250K–$2M, Venture $2M–$15M, Growth $15M+; log axis $10K to $250M. Stages Pre-seed, Seed, Series A, Series B+, Growth. CSV export up to 300 rows. Free: "No card, no trial clock." Locales de, el, en, es, fr, it.

**Metrics (composed):** 412 firms match; list "Seed raise" with 48 entries (to contact 21, contacted 14, meeting 7, diligence 3, committed 1, passed 2); 4 follow-ups due; median cheque $1.2M; 61 % contactable. The hero narrowing 11,240 → 2,860 → 190 → 9 is labelled "sample" on the site.

**States:** pipeline To contact, Contacted, Meeting, Diligence, Committed, Passed; activity note, email, meeting, call, status, task; email verification unverified, valid, invalid, disposable, catchall, unknown; profile rich, solid, sparse.

**Brand rules:** "annotated instrument" look, warm paper with a gold accent. British "cheque" with $ amounts. It "brokers nothing, moves no money, and promises no outcome". English.

**Caveats:** the seed contains real firm names and one real angel; do not reuse any.

---

### Press Hub

**Sources:** `startup-os/pressdb/src/lib/page-title.ts`, `startup-os/pressdb/src/app/layout.tsx`, `startup-os/pressdb/src/db/{schema,schema-outreach,sendable}.ts`, `startup-os/pressdb/src/lib/{address-state,taxonomy,topics,pipeline,prominence}.ts`, `startup-os/pressdb/src/content/{public-pages,product-pages,changelog}.tsx`, `startup-os/pressdb/messages/en.json`, `startup-os/pressdb/pressdb-animations/main.tsx`.

**What it is:** a European media-relations database of publications, journalists and newsroom contacts, with a planner, a release editor and campaigns that report honestly who was not sent and why.

**Audience:** founders and comms operators announcing news.

**Own nouns:** outlet, publication, contact, journalist, beat, topic, category, register, list, pipeline, plan, brief, wave, release, campaign, recipient, audience, sender domain, suppression, follow-up, preflight, coverage, prominence. Grouping noun: **workspace**.

**Sample records** (release, audience and report verbatim from the animations; outlets and contacts fictional)

- Release "Fintech startup raises €12M Series A to expand across the EU". Brief: Series A, €12M, led by a Milan fund; home market IT, then DE and GR. Waves: 1 trade press, embargoed 08:00; 2 national dailies; 3 DE and GR follow.
- Audience resolution: 4,000 filtered contacts; removed no address 1,731, suppressed 834, hard-bounced 412, already reached 211; result 812 recipients.
- Campaign report: sent 812, delivered 786, opened 231, unconfirmed 9.

| Outlet                | Category        | Country | Language | Topic             | Prominence |
| --------------------- | --------------- | ------- | -------- | ----------------- | ---------- |
| Il Mercato Quotidiano | Daily newspaper | IT      | it       | Business          | 94         |
| Wirtschaftsbrief      | Newsletter      | DE      | de       | Startups & VC     | 71         |
| Agora Business Review | Magazine        | GR      | el       | Business          | 63         |
| Fintech Lisboa        | Podcast         | PT      | pt       | Finance & markets | 38         |
| Nordic Ledger         | News portal     | SE      | sv       | Technology        | 57         |

Contacts: "Chiara Bellandi, business editor, Il Mercato Quotidiano, Deliverable"; "news desk mailbox, Wirtschaftsbrief, Risky". Invented addresses go on `.example` domains.

**Real values:** 45,698 outlets, 69k+ contacts, 160 countries; 68k of 69k addresses unverified; prominence is a 0–100 percentile. No paid plans today. Locales de, el, en, es, fr, it.

**Metrics:** list 312 outlets; audience 812; delivered 786 (96.8 %); opened 231 (28.4 %); 14 follow-ups due; 834 suppressions.

**States:** release `draft`, `published`, `archived`; campaign `draft`, `scheduled`, `sending`, `paused`, `sent`, `failed`, `cancelled`; recipient `pending`, `sent`, `delivered`, `opened`, `clicked`, `replied`, `bounced`, `complained`, `failed`, `skipped`, `unconfirmed`; suppression reason bounce, complaint, unsubscribe, manual, invalid; address Do not send, Risky, Unknown, Deliverable; list pipeline To contact, Contacted, Meeting, Interested, Covered, Passed; outlet categories News agency, Daily newspaper, Weekly, News portal, Magazine, Podcast, Newsletter, Television, Radio.

**Brand rules:** same "annotated instrument" family as FundDaddy; teal accent, dark theme by default. No glow, no bounce. The public tier never shows a journalist's name, role or address. Candid copy: "Tell them, and prove what happened." English.

**Caveats:** "embargoed" appears in the animations but is not a campaign status; show it as a wave note, not a status.

---

## 2. Cast

Fictional people for avatars, assignees, authors, senders and comment threads. None appears in the product repos or the current Iris UI demos (avoid Lena Ostrova, Mateo Alvarez, Maya Lindqvist, Oda Lindqvist, Sofia Ramirez, Theo Ramirez, which are already used). None is meant to be a real public figure. The owner's own name and email stay out.

| Name             | Initials | Based in     | Role                 | Fits                                                |
| ---------------- | -------- | ------------ | -------------------- | --------------------------------------------------- |
| Katerina Vlachou | KV       | Athens       | Product lead         | notdocs owner, mpath expedition lead, Polaris admin |
| Stelios Antoniou | SA       | Athens       | Backend engineer     | CapyDB projects, notdocs specs, incident threads    |
| Nefeli Kontou    | NK       | Athens       | Product designer     | comments, Entropost sender, design reviews          |
| Myrto Lekka      | ML       | Athens       | Desk editor          | ErmisAI review queue, Press Hub campaigns           |
| Thanos Galanis   | TG       | Thessaloniki | Property manager     | MyRoomie buildings, maintenance, viewings           |
| Ioanna Sarri     | IS       | Athens       | Compliance reviewer  | OpsisID review queue and cases                      |
| Dafni Rokka      | DR       | Patras       | Student, room seeker | MyRoomie listings, RoomieRadr results               |
| Pavlos Kyriazis  | PK       | Heraklion    | Founder              | FundDaddy raise list, Press Hub release             |
| Ana Ferreira     | AF       | Lisbon       | Relocating engineer  | ReloFly, MyRoomie Move for Work                     |
| Clara Weiss      | CW       | Berlin       | Data analyst         | PropertyOS datasets, Entrolytics boards             |
| Giulia Ferri     | GF       | Milan        | Marketing manager    | Polaris drafts and approvals                        |
| Tomasz Wrona     | TW       | Kraków       | Frontend engineer    | notdocs tasks, Entrolytics websites                 |
| Henrik Aas       | HA       | Copenhagen   | Operations lead      | ReloFly employer, billing settings                  |
| Noor Haddad      | NH       | Amsterdam    | Growth lead          | Entrolytics funnels, Polaris campaigns              |
| Liam Doyle       | LD       | Dublin       | Investor relations   | FundDaddy pipeline (as founder-side contact)        |

Handles for code-like contexts: `katerina`, `stelios`, `nefeli`, `myrto`; emails on `.example` domains (`katerina@studio.example`). Agents in notdocs style: `claude-code@agent`, `docs-bot@agent`, `deploy-bot@agent`.

### Teams and workspaces

Drawn from each product's own grouping noun.

| Name                | Kind                     | Product          |
| ------------------- | ------------------------ | ---------------- |
| Pangrati house      | building                 | MyRoomie         |
| Kypseli portfolio   | portfolio (organization) | MyRoomie         |
| Rentals GR          | workspace                | OpsisID          |
| Aegean evening desk | newsroom                 | ErmisAI          |
| Public launch       | expedition               | mpath            |
| North ridge team    | team                     | mpath            |
| Launch desk         | workspace                | Polaris          |
| Series A launch     | workspace list           | Press Hub        |
| Seed raise          | list                     | FundDaddy        |
| My Vault            | vault                    | Anasa (verbatim) |

For a code-flavoured org slug, the owner's studio appears as `entro314` / Entro314 Labs in several repos; it is real, so use it only where the owner's own org is meant.

---

## 3. Which product for which demo

| Demo need                                                | Best fit                                                                                               | Example content                                                                                                                                                                                                                                           |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data table rows                                          | CapyDB projects; MyRoomie listings; Epafi duplicate pairs                                              | `shop` · PG 17 · Ship · 4.2 GiB of 10 GiB · 18 of 30 connections · Ready. "Bright double room in Pangrati" · Athens · €420/month · 14 m² · verified                                                                                                       |
| Records table with tags (replaces Northwind/Halden rows) | FundDaddy firms; Press Hub outlets                                                                     | "Halcyon Ridge Ventures · Berlin" tags Seed, SaaS · last activity 2 days ago · profile rich                                                                                                                                                               |
| KPI stat tiles                                           | OpsisID overview; ErmisAI desk; Epafi                                                                  | Approval rate 91 %, Waiting for review 4, Median time to decision 6 min                                                                                                                                                                                   |
| Chart series                                             | Entrolytics; FairRent; CapyDB benchmarks                                                               | Weekly visitors for capydb.dev and notdocs.dev; funnel 12,847 → 4,521 → 2,103 → 847; R² by country DE 0.978, NL 0.965, PL 0.862, GR 0.678; wake time p50 308 ms                                                                                           |
| Notifications                                            | CapyDB; ErmisAI; OpsisID; Press Hub                                                                    | "Backup verified for notdocs · 3.1 GiB"; "Preview pr-142 expires in 18 h"; "2 conflicts flagged on Greek bond yields story"; "Session for rental_lister moved to review"; "Campaign Series A · wave 1 delivered to 786 of 812"                            |
| Chat or agent conversation                               | Nami; Polaris; Moria Ask; CapyDB agent setup                                                           | Nami: "I keep not booking the dentist. It has been three months." / "Find the number today; that is the whole task." Polaris: "Write a LinkedIn post about our Q3 launch." with phases retrieving, thinking, composing, validating and a flag "No source" |
| Pricing tiers                                            | CapyDB (USD); notdocs (EUR); Anasa (EUR); ErmisAI (EUR)                                                | Vibe $3.99/mo · Ship $15.99/mo · Business contact us. Free €0 · Solo €12/month · Team €39/month                                                                                                                                                           |
| File names                                               | Moria; notdocs; Meltemi attachments                                                                    | Invoice-2026-09.pdf · 182 KB; Lease notes.md; `docs/decisions/seat-based-pricing.md`; cabin-plan.png · 92 KB                                                                                                                                              |
| Changelog entries                                        | CapyDB; notdocs; Meltemi; Entrolytics                                                                  | "Postgres 18, first class"; "The workspace fits a phone."; "An Outbox."; "Segments count their members."                                                                                                                                                  |
| Calendar events                                          | mpath; MyRoomie; Press Hub; FairRent                                                                   | "Launch go/no-go" Summit Circle, Thu 11:00, 5 seats; viewing "Studio in Exarchia" Thu 18:30; "Series A · wave 1" embargo 08:00 CET; model retraining 1st and 15th, 03:30                                                                                  |
| Search results / command palette                         | Moria; notdocs                                                                                         | `invoice ext:pdf modified:<30d` → Invoice-2026-09.pdf (Name), Re: invoice #4417.emlx (Name); notdocs "Search" spec, "Roadmap" page                                                                                                                        |
| User and team menus                                      | notdocs organizations; CapyDB organization; Polaris workspace                                          | Katerina Vlachou · Owner · Launch desk; switch to Rentals GR, Aegean evening desk; plan badge "Team"                                                                                                                                                      |
| Onboarding checklist                                     | CapyDB; notdocs starter; MyRoomie profile                                                              | Create a project · Copy the pooled connection string · Create a preview database. notdocs: Write the first spec · Connect an agent                                                                                                                        |
| Comments and review threads                              | ErmisAI review; Polaris approvals; notdocs comments                                                    | Myrto Lekka: "Second source contradicts the yield figure; holding for the 14:00 update." Status `changes_requested` on "Market claim draft"                                                                                                               |
| Inbox / mail list                                        | Entropost; Meltemi                                                                                     | "Type proofs for the spring catalogue" · 09:41 · unread; "Invoice #8841 - payment due Friday (€64.00)"                                                                                                                                                    |
| Kanban board                                             | notdocs tasks; mpath Trail Markers; Nami board                                                         | Columns todo, doing, blocked, review, done with "Add login" (p1, doing)                                                                                                                                                                                   |
| Status badges                                            | CapyDB project state; OpsisID outcome; Epafi duplicate                                                 | Ready, Paused, Backing up; approved, review, rejected; pending, auto merged                                                                                                                                                                               |
| Progress and usage meters                                | Anasa credits; Entrolytics allowance; CapyDB storage                                                   | 320 of 400 credits; 71 % of 25,000 pageviews; 3.1 GiB of 10 GiB                                                                                                                                                                                           |
| Timeline / activity feed                                 | Kumbatio demand ledger; FundDaddy activity                                                             | 08:41 Reply-all thread (41) · a decision · 40 min; "Moved to Meeting"                                                                                                                                                                                     |
| Logo marquee ("teams that ship with")                    | The products themselves                                                                                | CapyDB, notdocs, MyRoomie, ErmisAI, Anasa, Entrolytics, Polaris, OpsisID (text wordmarks, no third-party logos)                                                                                                                                           |
| Forms                                                    | MyRoomie listing; OpsisID session; FairRent request                                                    | Rent €420/month, size 14 m², rental type private room, furnishing furnished; purpose `rental_seeker`, country GR                                                                                                                                          |
| Image placeholders and cards                             | MyRoomie floor plan; Anasa notes                                                                       | Flat shapes suggesting a floor plan or a note page, per the card brief                                                                                                                                                                                    |
| Testimonials                                             | Avoid                                                                                                  | No quotes attributed to real or composed customers. Use a product fact instead ("Every project gets its own database cell").                                                                                                                              |
| Energy or capacity controls                              | Kumbatio levels (Peak · Active · Steady · Low · Rest); Anasa (Full · Balanced · Quiet · Focus · Blank) | "Steady · 50"; never a percentage for wellbeing, never a battery for Nami                                                                                                                                                                                 |

---

## 4. Not verified, and what to keep out

**Could not verify from files**

- Prices for Nami (read live from the billing provider), Entropost Starter and Pro ("Shown at checkout"), Polaris paid plans, OpsisID (quote only) and Meltemi (undecided).
- Entrolytics plan currency (code has 0 / 29 / 99 without a currency).
- Whether the owner owns the IQRealty brand.
- A link between ReloFly and MyRoomie's Move for Work pillar.
- CapyDB scale-to-zero in production; PropertyOS "p95 23 ms" and "99.9 % uptime"; dataset quality grades and row counts per dataset.
- Anasa cloud vault limits (marked as owner-to-confirm in code).
- Real note, task or story content beyond the mocks: every product's seed data is thin, so most records here are composed.

**Keep out of demos**

- Anything from `myroomie-startup/MyRoomie/funding-applications/COMPANY-FACTS.md` (bank, tax and cap-table details, NDA partner).
- The owner's name and email, and the family messages in Meltemi's seed.
- Real firm names and the angel's name in FundDaddy's seed; real agency names in ErmisAI's live feed; names in Epafi's matching README and raw contact folders; IQRealty testimonials and team names.
- `hel1` and any US or Asia CapyDB region shown as live.
- Retired claims: MyRoomie "100,000+ matches", "match within 7 days"; Nami `crisis`, `tldr`; Entropost "Hearth", "ember", "the Current".
- Emoji from FairRent verdicts, RoomieRadr copy and Entrolytics docs.
