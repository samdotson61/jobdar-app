# Changelog

All notable changes to Jobdar are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and Jobdar adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [desktop 0.5.3] — 2026-12-01

**Desktop 0.5.3 — engine 1.76.1 reaches the desktop app.** App `1.37.1`, desktop `0.5.3` (engine
1.76.1, winc runtime 1.49.2-jobdar.1); 247 tests. No engine code change in this version — it rebuilds
the desktop from the 1.76.1 commit, so desktop users get everything shipped since 0.5.2 (engine
1.67.4):

- **The evaluator now scores interview likelihood the way a screener reads it** (the v3 prompt,
  1.75.0), counts **only the years you spent doing that kind of work** against a posting's years ask
  (1.73.0), and reads **degree waivers from the clause and the next sentence** ("… or equivalent
  experience"; "… can be used in lieu of education requirements" — a negated one never softens it;
  1.74.0 + 1.76.0). An Apply that misses two or more stated requirements — or shows under half the
  field-years asked — is held at Research with the gaps named, and only a missing degree, license,
  certification or clearance forces Don't on its own (1.76.0). A long résumé keeps its Education,
  Certification and License sections whole in every prompt, so the degree always reaches the model
  (1.76.1).
- **Scanner gains since 1.67.4:** Workday's human check — stop at it, read Workday's own job sitemap,
  fall back to the National Labor Exchange; Jobdar never gets past a human check (1.72.0); multi-city
  targets (`target_metros`, 1.71.0); **Workable** boards and a link no provider owns read from the
  page's JSON-LD / schema.org microdata (HTTPS, that page's own host; 1.76.0).
- **The model is told the code-measured commute distance** ("about 2 miles (4 km) from the candidate's
  home … a commute, no relocation needed") and title-case state codes place correctly ("Highland
  Heights, Ky" is Kentucky; 1.76.0).
- The bundled **winc runtime moves 1.41.0-jobdar.2 → 1.49.2-jobdar.1** (master merges v1.48–v1.49.2;
  every merge leaves the jobdar eval path untouched, and the newest — a stale-binary warning — never
  fires for the bundled binary, which has no source beside it).
- Windows installers built and smoke-tested on Windows (portable zip self-test + silent install →
  self-test → uninstall round trip); the Mac zips are built on the Mac from this same commit.

## [1.76.1] — 2026-12-01

**The résumé's degree reaches the model.** App `1.37.1`; desktop stays `0.5.2` until it is rebuilt; 247 tests.

### Fixed
- **A long résumé no longer loses its Education section.** Every prompt that carries the résumé cut it at
  a character cap (eval 6,000, triage 1,500, tailor 6,000, outreach 4,000), and résumés list Education
  last. On the Mac's labeled bench the 7.2 KB résumé's degree line sat at character 6,136, so the
  model wrote "résumé contains no degree information", rated education `none` on 27 of 50 roles, and
  1.76.0's rule (a missing degree forces Don't) clamped Cincinnati Children's IS Project Manager II, a
  labeled Apply, from 4.3 to 3.1. New `fitResume` (lib/experience.mjs): under the cap the text is
  untouched (short résumés see byte-identical prompts); over it, Education / Certification / License
  sections (English and Spanish headings, markdown or ALL CAPS) stay whole and in place, and the cut
  comes from the other sections, marked `[…]`. Used by all four prompts.
- **A years ask ending "in a related field" is not a missing degree.** The unmet-line degree reader
  counted "related field", "field of study" and "major" as degree words, so "Six or more years of
  experience in technology or related field" forced Don't, against 1.76.0's own rule that a years count
  never does. Showing the model the degree exposed it: Nationwide's Consultant, Technology Project
  Manager reached raw 4.3, then was clamped to 3.4. Those words now count only on a line that isn't a
  years ask (`namesDegree`); "Bachelor's degree in a related field" still clamps, and `no_degree` never
  does.

### Vetted (2026-12-01, the Mac's 50-row hand-labeled corpus, the maintainer's résumé, 1.76.0 vs 1.76.1 through each version's own `evalRole`, interleaved per row on one winc 1.49.0-jobdar.1 server, engine b12774)
- Label agreement 36/50 on both, with no labeled-Don't role moved up (36/36 on both). Bands differ on one
  role: Cincinnati Children's IS PM II, 3.1 Don't (clamped) → 3.8 Research (label Apply). Nationwide's
  Consultant, Technology PM: 3.7 → 3.9 Research (raw 4.3, held by the 2-unmet cap instead of clamped).
  Education rated `none` on 27 → 13 roles; mean score 1.30 → 1.26.
- Still open on this corpus, both versions: 0/5 Apply and 0/9 Research labels matched. 49 of 50 roles band
  Don't, mostly on `partial` skills ratings under the v3 prompt plus the metro penalty (40 of 50 roles are in
  Columbus or Dayton, against a Cincinnati profile). One case of the prompt's prose contradicting the band:
  Path Robotics' Project Coordinator (0 unmet) scores 3.0 Don't while its recommendation says "An
  interview is likely". Not changed here; the results went to the PC.

## [1.76.0] — 2026-11-30

**Five defects from a live job search in Covington, KY, and three scoring calls.** App `1.37.0`; desktop
stays `0.5.2` until it is rebuilt from this version; 243 tests.

### Fixed
- **A degree waiver in the next sentence counts.** UC writes "Bachelor's Degree. Nine (9) years of relevant
  work experience … can be used in lieu of education requirements." Prescreen only looked for a waiver in the
  degree's own sentence, so the ask read as unwaived and the model listed the 9-year substitution as a
  requirement the candidate missed. Prescreen now also reads the next sentence when it says experience
  stands in for the education or degree ask (a negated one — "cannot be used in lieu of the degree" — never
  softens it), and the substitution line itself is never an unmet requirement. Live, both UC roles still
  score Don't on the model's own reading (a degree in another field; no K-12 partnership work); a louder
  waiver line in the prompt was tried on both and moved nothing, so the prompt's degree line is unchanged.
- **The model is told how far the job is.** It saw only "Candidate: Cincinnati, OH · Job: Fort Wright, KY"
  and wrote that the candidate would need to relocate to Kentucky, for a job 8 km away. The user message now
  carries one code-measured sentence ("The job is about 2 miles (4 km) from the candidate's home, in the
  same metro area — a commute, no relocation needed."); nothing is added for remote or unplaceable roles.
- **"Highland Heights, Ky" is Kentucky.** A title-case state code named no state, so the place table chose
  the most populous Highland Heights (Ohio, near Cleveland) and NKU, 10 km from Covington, took the
  out-of-metro penalty. A title-case pair after a comma that ends the location is read as a state code.
- **Workable boards scan and score.** New `workable` provider on Workable's public API (listing with
  `nextPage` paging, the full JD from description + requirements + benefits, the employer's name).
- **A link no provider owns is read from the page's structured data.** `eval <link>` returned nothing for
  sites like jobs.uc.edu (SuccessFactors). It now reads the page's JSON-LD `JobPosting`, then schema.org
  microdata (`itemprop="description"`), over HTTPS from that page's own host only, no redirects; a page
  with neither is still "no JD".
- **A job scored straight from its link gets a company and role.** They were saved blank; the role now
  comes from the job page and the company from the page, else from the link ("uscareers-medpace.icims.com" →
  medpace, "apply.workable.com/dean-dorton/…" → dean-dorton).

### Changed (Sam's calls)
- **Under half the years asked → Research.** When the field-years check measures less than half the years
  of this kind of work the posting asks for, an Apply is held at Research, and the note leads with
  "Research, not Apply — under half the years asked (…)". Exactly half or more stays Apply. Medpace's BA /
  Product Owner (2+ years in software development, none on the résumé) moved from 4.3 Apply to 3.9
  Research.
- **Only a missing degree, license, certification or clearance forces Don't.** Before, any requirements
  fail other than a years count clamped to Don't. Now a missing tool, domain or skill is one `unmet` item:
  one stays Apply, two or more hold at Research. The unmet list is read when there is one (the note often
  names what the candidate does hold); a waived degree or a `no_degree` profile never clamps.
- **`commute_km` (new, optional).** The person's own city is measured by their commute limit instead of
  the 60 km metro circle; a role past it loses the usual few tenths and the note gives the distance ("0.3
  off for Mason vs Covington — 36 km, past the 20 km commute limit"). `target_metros` keep 60 km. Unset or 0
  behaves exactly as before.

### Vetted (2026-12-01, 1.75.0 vs 1.76.0 through each version's own `evalRole`, interleaved on one winc server)
- The 52 hand-labeled live roles from the 1.75.0 bench: agreement with the labels 34 → 36 of 51, roles
  scored above their label 7 → 5, below 10 → 10. Starter set 9/11 on both. 2 of 67 bands differ between
  the versions.
- A real interview as ground truth: the person whose résumé the bench uses was interviewed for level-1
  Product Owner roles at Western & Southern; its current "Product Owner Level 1, Insurance Operations"
  posting scores 5.0 Apply on both versions (Product Owner Level 2 and IT Business Analyst II: 5.0 Apply;
  ServiceNow CMDB Product Owner: Don't, clamped on its IT/CS/IS degree ask).
- One reply ran to the 1,024-token cap on both versions (a Stripe TPM posting with long quoted
  requirements); a re-run parsed. Not caused by this release.

## [1.75.0] — 2026-11-30

**Jobdar's purpose, written down and built into the score: the jobs you are likely to be interviewed
for.** App `1.36.0`; desktop stays `0.5.2` until it is rebuilt from this version; 233 tests.

### Why
Jobdar exists to put in front of a person the jobs they are likely to be interviewed for. The docs never
said so, and the eval prompt asked the model "how well ONE job fits". Fit and interview odds are not the
same thing: a job can match someone's skills and interests and still be one a screener would pass over.

### What changed
- **The purpose is stated where people and agents read it:** README (EN + ES), AGENTS.md, CLAUDE.md and
  the eval mode. Apply = an interview is likely; Research = possible, with a gap worth checking first;
  Don't = unlikely as things stand. A score doesn't measure how appealing a job is.
- **The eval prompt asks how likely an interview is** (`EVAL_SYSTEM` v3, `lib/eval_engine.mjs`): "judging
  how likely a candidate … is to be invited to interview for ONE job: read the résumé against the JD the
  way the employer’s screener would", and the recommendation now says whether an interview is likely and
  what decides it. The criteria, the strictness rules, the requirements list and the JSON template are
  unchanged. Every surface gets it (CLI, Batches, `serve`, the phone app).
- **The agent rubric's bands are defined by interview likelihood** (`modes/_shared.md`, EN + ES).
- **The requirements list is capped at 6 items in the JSON grammar.** The small model sometimes repeated
  the same two misses until the 1,024-token cap, and the cut-off reply didn't parse (2 of 104 real evals
  on the old prompt; one Datadog posting on every run of the new one). A reply that stays within 6 items
  is unchanged; the Research cap needs 2.

### Measured (2026-11-30, qwen3.5-4b on winc, one server)
- Corpus: one résumé (a technical project manager's) against 52 live roles in Cincinnati, Chicago and
  New York, each hand-labeled likely / possible / unlikely to get an interview **before** any run, plus
  the 11-item starter calibration set.
- Interleaved (the prompts alternating role by role, twice per role, in two separate sessions):
  agreement with the labels 53 / 53 / 52 / 56% → 61 / 61 / 60 / 63%; roles scored above their label
  about 15 → about 8 per run; roles labeled unlikely but scored Research or Apply 26 → 12 of 64.
- Sequential (each prompt once through the shipped code path, the 6-item cap on both): 52% → 63%; roles
  scored above their label 16 → 9, of them Apply 5 → 2; no parse failures either way.
- **The cost: stricter on borderline roles.** Roles labeled possible kept Research in 6–7 of 34
  interleaved runs (was 12–13), mostly dropping to Don't; in the sequential runs the two prompts were
  level (6 of 17 each). The starter set's "junior analyst with a real domain gap" (meets every required
  item; misses only preferred healthcare-claims experience) drops from Research to Don't on every run,
  so `jobdar calibrate` under a career-changer profile reads 17/22 where the old prompt read 20/22 (under
  a neutral profile the two were level: 17 → 18 and 18 → 17 of 22).
- Bands drift between runs of the *same* prompt when the server's cache state differs (7 of 62 moved
  between two runs of the new prompt), so every comparison above was made within one server session.
- Datadog Product Operations Manager (4+ years asked, none of that kind of work on the résumé): 4.1
  Apply → 3.1 Don't, with the note "An interview is unlikely unless …". Medpace Software and IT Project
  Manager: 3.5 Research → 5.0 Apply, above their "possible" label; the old prompt said the candidate
  "fails the hard requirement for a specific degree" although the posting accepts equivalent experience,
  and the new one reads the waiver and the 4 yrs 3 mo of project work against the 3+ years asked.
- Rejected: the new opening without the recommendation line. It was noisier (5 band changes between
  its own two runs, against the old prompt's 3) and lifted a new-grad program (0–2 years, CS degree) from
  1.0 Don't to 3.8 Research.
- Rejected: the new prompt plus "a missing preferred or nice-to-have item lowers the odds, but never on its
  own makes an interview unlikely". It didn't save the junior-analyst item (3.4 Don't) and gave back the
  real-role gain (52%, no possible-labeled role in Research).

## [1.74.0] — 2026-11-25

**A degree ask the posting itself waives is no longer a missed requirement.** App `1.35.0`; desktop
stays `0.5.2` until it is rebuilt from this version; 231 tests.

### Why
Medpace's IT Project Manager and Software Project Manager postings ask for "Bachelor's degree in
Information Technology, Computer Science, Business Administration, or related field (or equivalent
experience)". Prescreen already read the waiver (1.71.0) and told the model the degree requirement was
"unclear", but the model still listed the degree as unmet and answered that the candidate fails the
requirements ("lacks the specific major required by the JD"), and the clamp took both 3.5s to Don't.

### What changed
- **Prescreen marks a waived degree ask** (`extractDegreeGate` → `waived: true`) when the degree's own
  clause says "or equivalent", "equivalent … experience" or "in lieu of". A hard ask, a waiver in a
  neighbouring sentence, and a "preferred" degree are not marked.
- **Code drops the degree from the requirements when the JD waives it** (`degreeWaiverCheck`,
  `lib/eval_engine.mjs`): degree-only lines leave the unmet list (so they no longer count toward the
  two-miss Research cap), and if the model's requirements fail was only the degree plus years asks
  (which never clamp, the 1.41.x rule), it passes. A line that names the degree with something else
  ("Bachelor's degree and prior eClinical experience") is kept, and any other real miss still clamps.
  The note leads with "the posting accepts equivalent experience in place of its degree ask"; the
  verdict carries `degreeWaived`.
- Ratings are untouched: the education criterion still scores the major as the model judged it. The
  eval prompt is unchanged, byte for byte. Every surface (CLI, Batches, `serve`, the phone app) gets it
  through `buildVerdict`.

### Measured (2026-11-25, the same 26 Cincinnati roles, qwen3.5-4b on winc, 1.73.0 vs 1.74.0 on one server)
- Medpace IT Project Manager and Software Project Manager: 3.4 Don't (clamped) → 3.5 Research; the
  degree line is gone from both unmet lists.
- Medpace BSA – Imaging ("Bachelor's Degree in Computer Science, Business Administration, or related
  area", no waiver) stays clamped, as it should. eClinical Project Manager (degree + eClinical
  experience in one line) stays clamped.
- Three other roles scored differently between the two runs, but their raw scores (computed before
  this check runs) moved and their unmet lists were identical: model drift, not this change. Drift
  shows up even within one server session.

## [1.73.0] — 2026-11-24

**Years of experience are counted in the field, not overall.** App `1.34.0`; desktop stays `0.5.2`
until it is rebuilt from this version; 228 tests.

### Why
A posting's "3+ years of experience managing IT projects" means three years doing that kind of work.
The evaluator was handed the years ask and the whole résumé and left to count, so it took a summary
line ("more than five years in enterprise environments") or every date on the page, and an IT
administrator with about a year and a half of project work read as a fit for 3+-year project-manager
roles.

### What changed
- **Code measures each job on the résumé from its own dates** (`lib/experience.mjs`, `resumeJobs`):
  title, start, end and months, with the job's own lines. Only jobs under a work-history heading count
  when the résumé has one; projects, education and coursework never count as years (they still earn
  skills credit in the eval). English and Spanish month names and headings; "Present"/"actualidad"
  resolve to today; year-only ranges take mid-year ("2019 – 2021" = 24 months).
- **A separate short question names which jobs count** (`FIELD_SYSTEM`, `pickFieldJobs`): it gets the
  JD's years line (widened from prescreen's short quote to the field it names), the start of the
  posting, and each job with what was done there, and answers `{"work": …, "field_jobs": [n…]}`. It
  runs only when the JD states a years ask and the résumé has dated jobs.
- **Code sums the chosen jobs** (overlaps merged, rounded down) and compares them with the ask. Short →
  the experience rating is held at *partial* (never raised, never pushed lower), the miss joins the
  stated-requirements list (so a second miss still means Research), and the note leads with the figure:
  "1 yr 8 mo of this kind of work on the résumé vs 3+ years asked". Enough → the model's own miss for
  that ask is dropped (code owns the count); other misses, and other years asks, stay. A hard clamp
  keeps its reason first and the figure follows it.
- The verdict carries `fieldYears {years, months, asked, short, jobs}`. If the field question fails or
  answers in something other than the JSON, the verdict is exactly what it was before 1.73.0 and says so
  (`fieldError`, printed by `eval --next`) — never dropped silently.
- Every surface: CLI single and `--next` evals, the Batches path (the field question runs live while
  preparing), `serve`'s `/evaluate`, and the phone app's on-device eval (`apps/jobdar`, app 1.34.0).
  `@jobdar/engine` now exports `lib/experience.mjs`.
- **The eval prompt is unchanged, byte for byte.** No recalibration of the 1.52.0 bench was needed.
- **`jobdar calibrate` finds its starter set on Windows.** It looked for `/C:/…` (a URL path, not a
  file path), so the bundled set never loaded there (CI runs on Ubuntu and never saw it).

### Measured (2026-11-24, 26 live Cincinnati roles, qwen3.5-4b on winc, one résumé)
- **First design rejected:** asking for `field_jobs` inside the main eval reply, with a line telling the
  model that Jobdar checks the years itself, made the model stop checking requirements: unmet lists
  emptied, degree and domain clamps vanished, 9 of 26 roles jumped to Apply (several to 5.0), and it
  counted every job as field work.
- **Field-question wording:** a "be strict, adjacent work does not count" version answered "no job
  counts" for 11 of 13 years asks (including "2+ years in IT or Information Security" against three IT
  jobs). The shipped balanced version got 9 of 11 clear cases right. Its two misses: it counted three
  non-manager jobs as "management positions", and it missed product-owner work as "a software
  development environment". A third version adding a rule about positions did worse.
- **The cap:** a "weak" tier for under half the ask took a Systems Engineer role (2+ years of Windows
  Server, which the résumé has) from Research to Don't over its secondary "1+ years of web hosting",
  so a shortfall holds experience at *partial* only. A years gap never sinks a role on its own (the
  1.41.x rule).
- **Old vs new on the same server:** no band changes; the four roles whose asks the résumé falls short
  of moved 5.0 → 4.3 with the figure in the note; the rest scored identically. Run to run, the same
  unchanged code scored 6 of 26 roles differently after a server restart (IT Support 5.0 → 3.4, an
  infrastructure manager 3.5 → 1.8). Compare old and new only within one server session.
- Starter calibration set: 91% band agreement before and after. Its résumés carry no dated jobs, so
  the field check never applies there.

## [1.72.0] — 2026-11-20

**Workday's human check: stop at it, read Workday's own job sitemap, and fall back to the National
Labor Exchange for a person's search.** App `1.33.0`; desktop stays `0.5.2` until it is rebuilt from
this version; 223 tests.

### What changed at Workday
Since 2026-11-16 most Workday shards (wd1, wd5, wd12, wd108; wd115 intermittently) answer automated
readers with a Cloudflare **human check** — HTTP 429 with `cf-mitigated: challenge` and a "verify you
are human" page — on job lists, job pages and job sitemaps alike, from GitHub's runners and from a home
connection. It is not a rate limit: eight requests four seconds apart were all refused, and the daily
baseline was refused on its very first Workday request every day since (35–46 of 123 boards failed,
runs grew from ~25 minutes to ~1 h 45 min of back-off). The check is intermittent, so some requests are
answered. **Jobdar does not get past a human check** and never presents itself as a person or a browser.

### Stop at a human check
- `lib/http.mjs` marks such a refusal (`err.humanCheck`, `isHumanCheck(err)`; the message ends "(the
  site asked for a human check)"). Workday never retries one — not the list, not a job page at eval, not
  the 429 back-off (which stays for real rate limits).
- A refusal part-way through a listing keeps what was read (marked incomplete, so nothing is closed)
  and asks the board nothing more; a board read in partitions stops every partition still waiting.
- `jobdar scan` says it in words (EN + ES): "the board asked for a human check, and Jobdar does not get
  past those — its roles will come back when the employer lifts it".

### The daily baseline reads Workday's own job sitemap
- Every Workday tenant's `robots.txt` offers crawlers `/{site}/siteMap.xml`. The baseline now asks for
  it first: where the tenant lists every posting there, the whole board is **one request** (Lowe's: 13,091
  postings in one file, where the listing takes ~650 requests). A human check on it ends the board for the
  day — no listing request after it. No sitemap → the listing, as before.
- A sitemap may close postings only when (1) its size is at least 85% of the board's last complete read
  and (2) at least 75% of the postings on record appear in it by the same URL (`sitemapMatchesRecord`).
  Some tenants publish a short sample (Trinity Health: 100 of ~6,700) — that only ADDS. URLs are rebuilt
  with the catalog's site spelling, so they are the listing's URLs exactly (Integrity Express: 20 of 20
  matched on record, nothing closed). Titles and places are read back from the URL (approximate — the
  ledger keeps the title a posting was first seen with); there are no posting dates.
- The run log says which boards came from the sitemap, which stopped at a human check, and why a
  sitemap was taken as additions only.

### A person's search falls back to the National Labor Exchange
- New optional catalog field **`nlx:`** — the employer's National Labor Exchange microsite. Seven Workday
  employers have one: OhioHealth (~1,085 openings), Ochsner Health (~1,832), Banner Health (~1,755),
  Highmark Health (~7,082), M&T Bank (~928), Pfizer (~455 US) and Mastercard (~1,391).
- When the Workday board refuses the first request, or refuses part-way with fewer roles than the
  Exchange lists, a person's scan reads the Exchange listing instead — one list per board, never both.
  CLI, `serve` (desktop) and the phone all get it (it lives in the Workday provider). The scan line says
  so; those roles carry no readable description, so they can be tracked but not scored (as HCA's since
  1.69.0). Older `portals.yml` files pick `nlx` up from the catalog by URL.
- **The public baseline never reads the Exchange** — it licenses personal job search, not
  republishing.

### Known gap
- Workday boards have gaps in their history from 2026-11-16: gaps, not false closures (a board that was
  not read closes nothing). Lifting the check is Workday's call; the route open to Jobdar is Cloudflare's
  verified-bot / signed-agent programme. Docs: ROADMAP known gaps, troubleshooting (a new row), getting
  started (EN + ES) on `nlx:`.

## [1.71.0] — 2026-11-16

**Search several cities at once; eval keeps what it computes; fixes from the three-city run (2026-11-13).**
App `1.32.0`; desktop stays `0.5.2` until it is rebuilt from this version; 217 tests.

### Several cities
- **`target_metros`** in the profile — a list of "City, ST" (`jobdar init --metros "Cincinnati, OH;
  Chicago, IL; New York, NY"`, or the new *Cities* field beside the region chips in the desktop and
  phone apps). Empty means exactly the 1.70.0 behaviour. When set:
  - the boards a scan reads are the catalog employers whose metro lies within 60 km of **any** target
    city, across regions (`seed`, `init`, `serve /scan` and the on-device scan all share
    `lib/portals_pure.mjs employersNearMetros`);
  - a role is kept when **any** place it names is within 60 km of any target city; remote roles are
    kept; a bare state is kept only if it holds a target; "4 Locations" stays a lenient keep;
  - the metro penalty measures against the **nearest** target city, so a Chicago role isn't docked for
    a Cincinnati résumé when Chicago is a target.
  - `seed` with no `--metro`/`--region` follows the profile's cities; a city the place table can't
    place is refused by name instead of silently matching nothing.
- **Campus names are placed through the board's catalog metro.** "Burnet Campus", "MOB - 3430
  Burnet", "NYP/Weill Cornell Medical Center" name no city, so they couldn't be filtered by metro or
  take the metro penalty. Each scanned row now carries its board's catalog `metro` (new `metro` column,
  appended — older pipeline files read it as blank; older `portals.yml` files pick it up from the
  catalog by URL). It is used **only** to measure a location that names no place and isn't remote; the
  row still shows the board's own text.
- **"New York, NY" now places.** The place table only knew "New York City", so the usual spelling
  placed nowhere — NYC roles escaped the 1.70.0 metro penalty entirely. "NYC" places anywhere; "New
  York" only in a location's city slot (first segment, or first after a `;`), so "Rochester, New York"
  stays Rochester while "Boston, MA; New York, New York" lists both — four target-city roles at Datadog
  and Ramp had been dropped for exactly that.
- **"N Locations" gives way to the real list.** Workday list pages say "4 Locations" for a multi-site
  posting; eval now reads the job page's primary **and** additional locations ("Pittsburgh, PA;
  Chicago, IL; Phoenix, AZ; Tampa, FL") and saves them on the row (a location that already names a
  place is never replaced). The penalty is taken against the nearest listed city.

### Evaluator output
- **Two missed requirements hold an Apply at Research.** The model now lists each hard requirement
  the résumé misses (`required.unmet`, quoted from the JD; an empty list when none, and never items the
  JD calls preferred, a plus or nice to have). An Apply verdict naming **two or more** is held at
  Research (top of the band, 3.9) and its note leads with them: "Research, not Apply — misses 2 stated
  requirements: …". **One miss stays Apply** — a single gap is often worth applying through. Hard
  clamps to Don't are unchanged, and a reply without the list counts as none (the count is never
  guessed from prose). The CLI line says "held at Research — N unmet requirements". This changes the
  rubric prompt (a recalibration event): calibration band agreement went from **82% to 100%** (11/11,
  twice), with the years-shortfall and logistics cases now landing in Research as labeled.
- **Pay is saved.** Eval computed the stated pay band and printed it, then dropped it — only prescreen
  ever wrote the column, so a role scored without a prescreen never showed pay (blank on all 177 rows
  of the three-city run; 78 had printed it). Every save path now stores it — `eval <url>`, `eval
  --next`, the Batches path, `serve /eval/save`, the desktop/phone save — and a blank never overwrites
  a stored band.
- **The whole note is kept.** The stored recommendation was cut at 200 characters, usually mid-word and
  often right before the blocker ("The primary barrier"). It now keeps up to 1,000 characters with
  whitespace flattened. (No list view displays the model's note, so no layout changed.)
- **A skipped eval says why.** "model reply didn't parse" now names the cause — an empty reply, a reply
  cut off at the output limit (`finish_reason=length`), the guaranteed-JSON call failing (its error is
  kept instead of silently retrying in free text), or a complete reply that isn't the expected JSON —
  and says the role is left pending. A JD that couldn't be fetched prints the fetch error (an HTTP 429
  read as "couldn't fetch the JD" before).
- **A throttled Workday job page is retried.** Scanning already backed off on HTTP 429; the eval-time
  job-page fetch didn't, so once Workday started throttling, every role from that employer was
  skipped. It now waits 5 s, then 15 s, before giving up with the reason.
- **Degree waivers past a long field list are read.** Medpace's "Bachelor's degree in Information
  Technology, Computer Science, Business Administration, or related field (or equivalent experience)"
  put the waiver ~105 characters after "Bachelor's"; the gate looked 90 characters ahead, read a hard
  "required" degree, told the model so, and the model clamped two roles to Don't on a degree the JD
  waives. The gate now reads the whole clause (to the next `;`, sentence break or newline) on both
  sides — and a waiver in a *neighbouring* sentence no longer softens a hard requirement. Both Medpace
  roles now score 3.7 Research on 10 of 10 runs; calibration band agreement unchanged at 82%.

### CLI
- **Comma lists typed in PowerShell work.** An unquoted `--levels entry,mid` reached Jobdar as "entry
  mid" (PowerShell's array → the npm shim's space-join) and `init` wrote one invalid level. Every list
  flag — `scan --levels/--regions`, `init --levels`, `seed --region/--sector` — splits on commas and
  spaces, and an unknown value exits 1 naming it; nothing invalid is written to `profile.yml`.
  `--metro`/`--metros` split on `;`.
- **`import --write` keeps your levels.** It replaced the levels you chose with one guessed from the
  résumé (entry + mid became "mid"), which also changed the level-fit input of every later eval. The
  résumé's guess now only fills an empty choice; a second import changes nothing.
- **The scan line says what the board listed.** "Relativity: 0 role(s)" read the same for a moved
  board and a live one with nothing at your level. Now: "0 role(s) — the board listed 395; 196 outside
  your level(s), 199 outside your region(s)", or "the board listed 0 roles — it may have moved or be
  empty".

### Catalog
- **Advocate Health** moved Workday shards (wd5 → wd115; the old endpoint answers HTTP 410) —
  repointed; the baseline reads it whole again (5,363 postings in 55 partitions).
- **Ten anchor employers added**, each live-verified through the real provider on 2026-11-16 —
  Cincinnati: Western & Southern (iCIMS), Great American Insurance, St. Elizabeth Healthcare; Chicago:
  Abbott (reads the 2,000-posting window; the baseline's partitions read it whole), Allstate, Northern
  Trust, Motorola Solutions; New York: AIG, Pfizer, Mastercard (Workday). A three-city search now reads
  42 boards (was 32). Twenty-two more candidates run on platforms no provider reads yet (Oracle Cloud
  HCM ×7, Phenom ×3, Avature ×3, Eightfold ×2, others) and five refuse automated readers — recorded in
  ROADMAP 5.5.5 as provider demand, not added.
- **Relativity, Cameo, Kalderos** re-verified: Relativity and Cameo are live (their "0 role(s)" was the
  level/region filter); Kalderos's own careers page still embeds the same board, which lists no
  openings today.

## [1.70.0] — 2026-10-15

**A role outside your own metro scores a little lower.** App `1.31.0`; desktop stays `0.5.2`; 203 tests.

- **Code's slight preference for your city.** A fit score now loses a few tenths — **0.3** by default —
  when the role sits outside your metro: the same role in Columbus, Grand Rapids or Carmel no longer
  ties a Cincinnati one at 5.0. Enough to break a tie in favour of the local role, never enough to move
  a strong Apply to Don't (the penalty is capped under one band). It comes off **before** the band is
  read, so the saved band follows it, and the verdict's note leads with why ("0.3 off for Columbus vs
  Cincinnati"). The model judges fit, code owns the number: `lib/regions.mjs metroPenalty`, applied in
  `buildVerdict` — the one engine behind the CLI, `serve`, the desktop and the phone.
- **What counts as your metro.** The place table now carries coordinates (`scripts/gen-places.mjs`
  regenerated from GeoNames on 2026-10-15), and a role within **60 km** (≈ 37 mi) of your profile
  `location` is home — Mason, Blue Ash, Florence KY and Covington KY sit inside Cincinnati's circle;
  Dayton, Columbus and Indianapolis outside it. A multi-site role is measured at its nearest site.
  Nothing comes off when there is nothing to measure: a listing that says **remote** (even "Remote -
  Columbus, OH"), "2 Locations", a bare state, a blank location, or a profile location the table
  can't place.
- **`score_weights.location` finally does something.** The profile has carried `location: 0.15` for
  a long time, and no score ever read it. It is now the penalty's size, doubled into points: 0.15 →
  0.3, 0.2 → 0.4, never above 0.5; `0` turns the penalty off. (The résumé and seniority weights are
  still not read by the scorer; salary nudges the prescreen rank as before.)
- **Workday postings with no location line.** Some tenants omit `locationsText` and carry "City, ST"
  in `bulletFields` beside the req id — every one of Corewell's 1,097 postings had scanned with a blank
  location, so nothing could ever have been measured. The provider now reads the first bullet field
  that is a place, and `eval` takes the board's own location for a row scanned without one.
- **Measured** on today's Technical PM run (Qwen3.5-4B local, the same résumé and profile): Medpace IT
  Project Manager (Cincinnati) 5.0 → 5.0; Nationwide Children's Project Manager — Population Health
  (Columbus) 5.0 → 4.7; Corewell Agile Product Owner (Grand Rapids — a row that had scanned with no
  location and now reads "Grand Rapids, MI" from the board) 4.9 → 4.6. All three still Apply; the
  Cincinnati role is alone at the top.

## [1.69.0] — 2026-10-06

**HCA Healthcare is back — read from the National Labor Exchange.** App `1.30.0`; desktop stays `0.5.2`;
199 tests. Catalog: 114 employers.

- **A new provider for DirectEmployers microsites (`providers/dejobs.mjs`).** Federal contractors must
  list every opening with the National Labor Exchange, and DirectEmployers publishes each member's
  openings on a public microsite with a standard job sitemap — `https://{employer}.dejobs.org/sitemaps/index.xml`.
  HCA's (`hcahealthcare.dejobs.org`) lists about 17,000 openings, refreshed daily, and its robots rules
  allow reading it: two requests read the whole board in under three seconds. The title and "City, ST"
  are read back from each posting's address; the sitemap's dates are its own regeneration date, so no
  posting date is claimed (the ledger's first-seen stands in).
- **What it cannot do, said plainly:** the job pages are drawn by scripts from an API that serves only
  the site itself, so no description can be read — HCA roles can be found, filtered and tracked, but
  not prescreened or scored ("JD unavailable"). careers.hcahealthcare.com itself sits behind an
  interactive bot check for people and scripts alike, which Jobdar will not try to pass.
- **An unreadable role ranks last everywhere.** The prescreen gate gave a role with no readable
  description a résumé-blind neutral 30 skill points, so HCA's 4,854 Southeast roles landed at 70 — above
  every readable role at 46. The gate now floors such a role at 8 on every surface (the apps had done
  this on their own), and the apps say which kind it is: an expired page, or a board with no description
  route.
- **Personal scans only.** The Exchange's terms license a job seeker's own search and forbid
  republishing its content, so the catalog entry carries `baseline: false`: a person's `jobdar scan`
  reads it, the public daily baseline leaves it out, and HCA earns no employer-behaviour reading. A data
  licence from DirectEmployers would lift that.

## [1.68.1] — 2026-10-06

**The first whole-catalog baseline on GitHub, and what it taught.** App `1.29.1`; desktop stays `0.5.2`;
198 tests.

- The 1.68.0 reader's first scheduled run on GitHub read 107 boards complete in 12 minutes and recorded
  the ledger's first closures (87,282 postings; 5,764 closed since the day before) — but drew **HTTP 429**
  from Workday on two boards (Gundersen, Caterpillar) and cut three more short (Corewell, Advocate,
  Sanford), because four boards in flight with partitions read four at a time is too fast for one client.
- **A 429 is now retried with a growing pause** (5, 10, 20, 40 s) instead of failing the page or the
  board; boards are read two at a time and partitions two at a time. Slower (the run should take about
  25 minutes) and polite.

## [1.68.0] — 2026-10-06

**Every catalog board is read whole by the baseline; a person's scan reads up to 5,000 postings.**
App `1.29.0`; desktop stays `0.5.2`; 196 tests.

- **Two kinds of big Workday board, both read whole by the baseline now.** A tenant that reports its
  true total pages to any depth (Lowe's: 12,661 postings, 633 pages, read whole in one pass). A tenant
  that reports `total` as exactly 2,000 (Trinity, Advocate, Sanford, Kohl's, AdventHealth, PNC, T-Mobile,
  Corewell) has a real 2,000-row window — offsets past it answer with page one again — so the baseline
  reads such a board in **facet partitions** — the facet with the fewest values that each fit the window
  (Trinity by state: 20; Advocate by job family: 55; AdventHealth by job category: 18; PNC, T-Mobile and
  Corewell by full/part time: 2), a partition still too big split once more (Sanford: 30), nested
  location groups applied under their own key (Kohl's: 1,164 stores, read four at a time, 4 minutes) — and
  unions them. Measured whole: Lowe's 12,661, Trinity 6,588, Advocate 5,227, Sanford 4,119, AdventHealth
  4,009, Kohl's 6,103, T-Mobile 2,423, PNC 2,093, Corewell 2,049. `jobdar scan` reads up to **5,000** per board (250
  pages; was 2,000) and stops honestly at a wrapped window instead of looping.
- **The board ledger trusts the provider's `incomplete` flag**, not a 2,000-row size guess, to decide
  whether a missing posting means anything.
- The desktop and phone are unchanged (9-second budget; 200 per board).

## [1.67.5] — 2026-10-06

**Works as advertised: an audit of every command against the real product, with the local AI running.**
App `1.28.5`; desktop stays `0.5.2` (nothing here changes the desktop app's behaviour); 196 tests.

Every CLI command, the desktop backend's endpoints and the phone's scan path were driven in scratch homes
against live boards and a live local model (winc 1.41.0-jobdar.2, Qwen3.5-4B): set-up, résumé import
(DOCX + PDF), scan, prescreen, eval (single, `--next`, pre-confirm), tailor (+ directives), outreach
(links, draft, log, due), pdf, feedback, report, recheck, tracker, dashboard, calibrate (82% band
agreement on the 12-role fixture), `backend --check`. Four things were not as advertised; all fixed:

- **`jobdar eval <url>` now scores the role.** With the local model running it still printed the job
  description and instructions to run the eval in an AI CLI — a leftover from before the on-device
  backend existed — while `eval --next 5` scored automatically. It now scores that one role on the
  configured backend; `--guide` (or no backend) gives the old instructions.
- **Windows: no more crash after a model call.** On Windows (Node 24) every command that had just talked
  to the model — `backend --check`, `tailor --list` — died on exit with "Assertion failed:
  !(handle->flags & UV_HANDLE_CLOSING)" and a non-zero exit code, after printing its successful result.
  The CLI now sets an exit code and lets Node exit on its own instead of forcing it.
- **`jobdar pipeline` is marked as planned.** The README listed it as "scan → evaluate → track, end to
  end"; it is a stub that says so. The command list no longer shows it; help labels `pipeline` and
  `update` as planned.
- **`jobdar doctor` recognises pdf.js as a PDF reader** (a checkout that resolves `pdfjs-dist`, as the
  desktop app does) instead of warning "no PDF reader" where `jobdar import résumé.pdf` works.
- **The test suite passes with `JOBDAR_HOME` set in the shell.** The portability test assumed the
  default home and failed for anyone who had relocated theirs.

Not exercised: a real phone, and the installed desktop app's GUI (its backend was driven directly).

## [1.67.4] — 2026-10-05

**Switching region no longer scans the wrong employers.** App `1.28.4`; desktop `0.5.2` rebuilt from
this version; 196 tests.

- **The desktop and phone scanned the first region's employer list forever.** Both seeded their saved
  board list from the catalog once — on the first scan, for that day's region — and read that list
  verbatim ever after. Searching the West first and the Midwest later therefore scanned the West's
  employers filtered to Midwest locations: almost nothing. Every scan now reads the catalog boards for
  the regions asked for **plus** every board the person added themselves (`/discover`, or by hand);
  catalog boards from other regions are left out of that scan but never deleted
  (`lib/portals_pure.mjs` → `portalsForScan`, shared by `jobdar serve` and the on-device scan).
  Driven live: West → Salesforce, then Midwest → 13 Hudl and 244 Medpace roles (0 before).

## [1.67.3] — 2026-10-05

**Desktop 0.5.2 — the 1.66–1.67 scanner fixes reach the desktop app.** App `1.28.3`, desktop `0.5.2`
(engine 1.67.3, winc 1.41.0-jobdar.2); 195 tests. No engine code change in this version. *(0.5.2 was
rebuilt from 1.67.4 before publication, so it also carries the region-switch fix.)*

- The desktop app re-vendors the engine, so it now reads Workday boards past the first 40 roles (with
  the 9-second per-board budget), dates Greenhouse roles by first publication, carries the repaired
  113-employer catalog, and reads UKG and Jibe boards. Windows installers built and smoke-tested on
  Windows (portable zip self-test + silent install → self-test → uninstall round trip); the Mac zips
  are built on the Mac from this same commit.

## [1.67.2] — 2026-10-05

**Documentation brought into line with 1.66.0–1.67.1.** No code change. App `1.28.2`; desktop stays
`0.5.1`; 195 tests.

- **ROADMAP:** new **Phase 7.9 — Employer hiring behaviour (the board ledger)** records what shipped
  (true posting dates, the ledger, the daily baseline scan) and what follows (per-employer measures,
  readings in the apps, public-record signals). **Known gaps** gains three entries — the desktop
  download carries the engine it was built with (0.5.1 = engine 1.65.1); very large boards are read in
  part (2,000 / 9 seconds / 200 on a phone); hiring-pattern readings are not shown yet — and drops the
  stale claim that Windows desktop builds were never run on a real PC. Catalog counts corrected (113).
- **Getting started (EN + ES):** how long a full scan takes now that boards are read whole, and how to
  add an employer by hand, including the one extra line (`provider: jibe` / `jsonld`) for sites on an
  employer's own address.
- **`modes/scan.md` (EN + ES):** the provider list said Lever and Ashby were still to come; it now lists
  all nine and notes that a board not read to its end is left out of the "no longer posted" check.
- **README (EN + ES):** the status paragraph mentions the daily board history.

## [1.67.1] — 2026-10-05

**Four faults found by driving the real product end to end** — a fresh home through `init`, a live
48-board scan, `prescreen`, a re-scan, the `serve` API and the phone's scan path. App `1.28.1`; desktop
stays `0.5.1`; 195 tests.

- **Blank roles from Workday.** Big boards carry the odd placeholder entry with no title and no link;
  once boards were read whole (1.66.0), five of them were saved as blank roles pointing at the board
  itself. Entries without a title and a path are no longer roles. (`jobdar scan --prune` clears any
  already saved.)
- **Greenhouse roles on an employer's own web address had no description.** Boards such as Jamf,
  Sprout Social, SpotHero and Jellyvision publish each role under their own site
  (`jamf.com/…?gh_jid=…`), a URL that names no board — so those roles could never be prescreened or
  scored (25 in a Midwest scan). They are now listed under Greenhouse's own job URL, which sends a
  person to the same employer page and gives the description a route. Roles saved earlier under the old
  address keep it.
- **The desktop scan dropped long iCIMS boards whole.** Only Workday honoured the per-board time budget;
  Benedictine (608 postings, 13 s) ran past the desktop's 12-second cut-off and returned nothing. iCIMS
  now honours the budget too and hands back the pages read so far. It also marks a list `incomplete`
  whenever it stopped for any reason but an empty page (budget, size limit, a failed page) — before, a
  failed page ended the list silently, which the board ledger would have read as closures.
- **A big Workday board could still be lost under load.** With a dozen boards loading at once, one slow
  page after the budget pushed Cleveland Clinic past the cut-off in one desktop scan out of two. Under a
  budget a request now gets only the time that is left, and a failed page is not retried when there is
  no time to retry it. Three desktop scans in a row returned all 44 employers.

## [1.67.0] — 2026-10-05

**Two new scanner providers bring Medpace and Genesco back.** App `1.28.0`; desktop stays `0.5.1`;
195 tests.

- **UKG / UltiPro (`providers/ultipro.mjs`).** Reads the public job boards on
  `recruiting.ultipro.com/{tenant}/JobBoard/{id}` through the same JSON the board's own page uses —
  newest first, paged — and pulls a role's description from the posting its detail page embeds.
  Detected by URL like the other hosted boards; requests are pinned to UKG's recruiting hosts.
- **Jibe (`providers/jibe.mjs`, opt-in: `provider: jibe`).** Jibe is a branded careers site an employer
  places in front of its applicant system, after which the system's own search page refuses outside
  readers (Medpace's iCIMS search now answers with a script that bounces to the Jibe site). The Jibe
  site's feed is read instead, US roles only, and each role is listed under the applicant system's job
  URL when the feed names one Jobdar already reads — so the description still comes through the iCIMS
  provider. Like the JSON-LD reader it lives on the employer's own domain, so it is never auto-detected
  and its requests are pinned to that one host. Its feed carries every role's full description (about
  17 KB a role), so the phone's 200-posting board limit matters most here.
- **Catalog: 113 employers.** Medpace (326 US roles) and Genesco (20) are back, re-verified live
  including one job description each. HCA Healthcare stays out — its careers site refuses automated
  readers and no public board for it was found.
- Both providers honour `ctx.maxPostings` and mark a board they did not read to its end `incomplete`.

## [1.66.1] — 2026-10-05

**Honest Greenhouse dates, a repaired catalog, and size limits for scanning on a phone.** App `1.27.3`;
desktop stays `0.5.1`; 193 tests.

- **Greenhouse roles are dated by when they were first published.** The scanner preferred `updated_at`,
  which moves on any edit and on board-wide refreshes — every one of Hudl's 36 roles had been "updated"
  within 11 days, though some were first published 504 days earlier, so year-old postings ranked as
  fresh. `first_published` now wins; the edit date is used only when it is all a board gives. The board
  ledger keeps the earliest date it has seen for a posting, so its first day of entries corrects itself.
- **Catalog repairs (111 employers).** Avant, Tempus and Qualifacts moved from Greenhouse to Workday and
  Kohl's moved Workday servers — all four repointed and re-verified live. Medpace, Genesco and HCA
  Healthcare were removed: none has a board a current provider can read (Medpace and Genesco publish
  feeds a future provider could use; HCA's site refuses automated readers).
- **A phone takes at most 200 postings from one board** (`ctx.maxPostings` + `capNewest`). Workday and
  iCIMS stop requesting pages once they have them; a board with real dates keeps its newest. Measured on
  the catalog: the median board has 201 postings, so half are still read whole, while a Midwest scan
  drops from about 790 requests to about 200. The desktop keeps its 9-second budget and `jobdar scan`
  still reads everything.
- **A phone keeps at most 3,000 never-opened roles** (`capScanned`). Nothing on the device ever removed
  a discovered role, so the saved list grew with every scan. Past the limit, roles no board showed this
  scan go first (oldest first); if what the boards list right now is still over the limit, every
  employer keeps an even share, a prescreen fit first. Evaluated and tracked roles are never dropped.

## [1.66.0] — 2026-10-05

**Workday boards are read past the first 40 roles, and Jobdar starts keeping a history of every catalog
board.** App `1.27.2`; desktop stays `0.5.1` (it picks this engine up at its next build); 190 tests.

- **A Workday scan stopped at 40 postings on most boards.** Many Workday sites report the total number
  of openings on the first page only and `0` on every page after it; the scanner read that zero as "no
  more" and stopped after two pages. Measured on the shipped catalog: 34 of 45 Workday boards returned
  exactly 40 roles — Salesforce lists 1,513. A zero after the first page is now ignored.
  - `jobdar scan` reads every page (up to the existing 2,000-posting bound). A full-catalog scan takes
    about 10 minutes now, because those boards are really being read.
  - The desktop and phone scans give each board a 9-second budget (`ctx.budgetMs`) and keep the newest
    postings gathered in that time — 240 from Salesforce instead of 40 — so the desktop's 12-second
    per-board cut-off never drops a big board whole.
  - One failed page deep in a long board (a 502, a stalled connection) is retried once, then paging stops
    with the pages already read instead of losing the board.
  - A board that was not read to its end is returned with `incomplete = true`, and `jobdar scan` leaves
    such a board out of the "no longer posted" check — a role missing from a cut-off list proves nothing.
- **The board ledger and the daily baseline scan (new).** `lib/board_ledger_pure.mjs` keeps one row per
  posting ever seen on a board: when it appeared, when it disappeared, and whether it came back. That
  history is what lets an employer's own hiring pattern be measured — how long its roles stay open, how
  many close a month, how often a closed role is reposted. `scripts/baseline-scan.mjs` reads every
  employer in the catalog, unfiltered, and `.github/workflows/baseline-scan.yml` runs it once a day and
  stores the result on the `baseline-data` branch (`ledger.tsv`, `boards.tsv`, `runs.tsv`). Only public
  job boards are read; nothing about any user is involved. Nothing is shown in the apps yet — the
  history has to accumulate first.
  - A posting is closed only by a complete look at its board: a failed, cut-off, or suddenly-half-size
    listing adds what it saw and closes nothing. A posting missing from a single look is restored without
    being counted as a repost.
  - First full run: 114 boards, 48,964 open postings.
- **Known, not fixed here:** nine catalog boards exceed the 2,000-posting bound (their history records
  arrivals but not closures), and seven catalog entries no longer answer (Avant, Tempus, Medpace,
  Qualifacts, Genesco, HCA Healthcare, Kohl's).

## [1.65.1] — 2026-09-29

**Mechanically sound Windows releases, and the AI reads the right roles.** App `1.27.1`, desktop `0.5.1`;
183 tests.

- **The first `desktop-v0.5.0` Windows upload couldn't be uninstalled — or upgraded.** Built on the Mac,
  its uninstaller failed NSIS's own check on real Windows ("Installer integrity check has failed"), so
  Settings → Apps couldn't remove Jobdar, and any newer installer stopped with "Failed to uninstall old
  application files: 2". electron-builder can't run Windows programs on a Mac and rebuilds the uninstaller
  with a JS reader instead; the same commit built on Windows is fine. The 0.5.0 Windows files were
  replaced with Windows-built ones (checksums updated in the release notes). To keep it from recurring:
  - `after-pack.cjs` **refuses to build Windows installers off Windows**; `dist-native.mjs` builds each
    machine's own targets (`dist`, `dist:win`, `dist:mac`, `dist:all` all use it).
  - `installer.nsh` (`customUnInstallCheck*`): when the previous version's uninstaller fails, the installer
    logs it and installs over it in place — so 0.5.1 also rescues anyone on the broken 0.5.0.
  - `npm run smoke:installer` (Windows): silent install → the installed app's `--smoke` → silent uninstall
    → nothing left; `--over-existing` tests an upgrade on purpose. RELEASING: one release, built by both
    machines, assembled as a draft.
- **The AI's triage reads go to your lane.** Past the real title matches, its 24-read shortlist was filled
  by keyword score, so "Forklift certified" spent 20 reads on nursing/medical-assistant jobs for a
  warehouse lead (2 fits out of 24). The filler now needs a lane word (`laneScore` — generic words like
  "certified"/"training" don't count) or a prescreen fit, and stays inside the chosen regions/levels
  (`inProfileScope`, shared with the Apply queue). The AI may read fewer than 24 — each skipped read was a
  guaranteed "not your lane".

Not a code fix: the Midwest employer catalog has few warehouse/logistics boards (4 such roles among
1,093 for the warehouse persona) — widening it is catalog work.

## [1.65.0] — 2026-09-29

**Entry-level roles are never filtered out, and job locations get placed.** App `1.27.0`, desktop `0.5.0`
(Mac and Windows built together from this commit); 181 tests. Both settle the two decisions 1.64.3 left
open.

- **Entry-level roles are always kept.** Selecting mid or senior now *adds* roles; it never removes
  entry-level ones (`levelDecision` → `entry-always`). Before, an auto-detected **Mid** level hid every
  role the engine classes as entry — including a résumé's own stated target (the Windows drive-test's
  warehouse lead lost "logistics coordinator"). Senior stays opt-in; a mid role below a senior-only
  selection is still filtered.
- **Locations get placed instead of shrugged at.** A bundled, offline place table built from GeoNames
  (`lib/places_data.mjs`, generated by the new `scripts/gen-places.mjs`; CC BY 4.0, attributed in NOTICE)
  is the last step of `parseLocation`, after the state and metro rules: 5,973 US places of 5,000+ people
  map to their state(s), and 33,070 non-US cities (15,000+), regions, countries and market codes (UK, UAE,
  EMEA, APAC, APJ, LATAM) mark a location foreign. A named **country** always beats a same-named US town —
  auditing real rows caught "São Paulo, Brazil" → Brazil, IN and "Mexico City, Mexico" → Mexico, MO before
  it shipped — and the table is skipped when a known foreign place is already named. "Beavercreek" → OH, "Greater Cincinnati Area" → OH; "Sosnowiec, Silesian", "Munich,
  Bavarian", "Hamburg, Germany" and "São Paulo" now leave a US search instead of being kept as "can't
  tell". A US name shared by several states keeps every candidate — "Springfield", "Dayton" match the
  Midwest because one of theirs is in it — so placing never drops a real match on a guess. A name shared
  with a foreign city goes abroad only when that city is 20× bigger ("London", "Paris" → foreign;
  "Newport", "Manchester", "Cambridge" stay US). US-state evidence still wins ("London, KY"), and strings
  with no place in them ("Remote", "2 Locations", blank, hospital-facility names) are still kept — guessing
  from a facility's first word would misfire ("Riverside Methodist" in Columbus → Riverside, CA). `nyc` and
  `dmv` join the metro aliases. No network at runtime; no key.
- **Measured on a real search** (packaged Mac 0.5.0, the no-degree persona auto-detected as Mid, 1,554
  scanned rows): 307 entry-level roles kept that Mid had hidden, and the AI's good fits went from 2 to 6
  ("Distribution Clerk", "Supply Chain Associate" now surface); 32 locations newly placed by the table, the
  foreign ones dropped from the Midwest list.
- Docs: README/README.es level line and download table, ROADMAP status, NOTICE (GeoNames), version lines.

## [1.64.3] — 2026-09-29

**The follow-ups from the first Windows drive-test.** App `1.26.1`, desktop `0.4.2`; 179 tests (CI now runs
them on Windows too). Re-driven live on Windows 11 with the same two personas.

- **Apply scores the right person's roles.** After a new résumé, the Apply list and "Score top N" had kept
  — and scored — the previous person's roles (a warehouse lead got "Social Media Coordinator"), because
  both drew from prescreen chips that outlive a résumé change. They now share one queue (`applyQueue`):
  rows relevant to the current résumé/intent, or the AI's fit/maybe, inside the chosen regions/levels
  (the same live filter Search applies — the Apply list had held a warehouse job in Poland). Screened,
  gone and AI-skipped rows never belong; a role you already scored stays.
- **Uploaded résumés rank their own lane.** `termsFromResume` found no job titles in an uploaded résumé
  (docparse writes roles as plain lines, not `###` headers) and shredded "Looking for a warehouse lead,
  inventory control, or logistics coordinator role" into loose words. It now reads the stated target
  roles (`targetRolesFromResume`, leading the title list) and plain-line Experience titles, and keeps the
  name heading and Education lines out of the keywords. Relevance is judged on the job title (+ company
  for a typed intent) — never the location — and a résumé match needs a title phrase, two keywords with
  at least one lane word, or one specific lane word (`relevanceTier`): "Machine Operator", "Vault Teller"
  and "Certified Nursing Assistant" no longer rank beside a marketing grad's or a forklift lead's real fits.
- **A reload no longer loses the engine.** Tab navigation drops the `?serve=` the desktop shell passes, so
  Ctrl+R showed "Can't reach the backend" beside a healthy engine; the pin now lives in sessionStorage.
- **The download ETA waits for a real rate** (`settledEta`): no more "about 2195 min left" at 0% — nothing
  for the first 8 s / 1%, then a steady estimate.
- **Relaunch never strands the AI card on "Start the AI".** `setup()` reports `starting` synchronously,
  before its up-to-2.5 s adopt probe, so a page loading meanwhile follows the start.
- **0.4.0-era installs get 1.4 GB back.** On start the app deletes the unused DFlash head + vision
  projector from an AI folder it created (marked by its own `winc.toml` header — a `JOBDAR_WINC_HOME`
  pointed at someone's own winc is never touched).
- **The desktop smoke fails when it should.** It printed "SMOKE OK" with no GUI built; now a missing GUI
  bundle, a non-200 API, an error page, or not reaching the Apply tab each fail it.
- **CI runs `test` on `windows-latest`** as well as Ubuntu (Node 20 + 22).

Not changed, for a decision: an auto-detected **Mid** level filters out titles the engine classes as
entry — including a résumé's own stated target ("logistics coordinator") — in Search and now Apply alike;
and locations the engine can't place (e.g. "Sosnowiec, Silesian") are kept by design.

## [1.64.2] — 2026-09-29

**The desktop app's first run on real Windows hardware — and it couldn't start there.** Desktop `0.4.1`;
174 tests, now passing on Windows too. **The public `desktop-v0.4.0` Windows downloads (both installers
and both portable zips) are affected by the start-up bug below — replace them with 0.4.1;** the Mac
builds are unaffected by it.

Driven on Windows 11 x64 (RTX 5070 Ti) with the same two first-time users as 1.64.0 — the new grad
(PDF résumé) and the no-degree shift lead (Word résumé) — through the real 2.7 GB model download,
search, batch scoring, "Why this score", a drafted follow-up note, EN/ES, quit and relaunch; then the
packaged `win-x64` zip through `smoke:packed`.

- **Fixed: the Windows desktop app never started its engine.** `main.cjs` loaded the engine with
  `import(<absolute path>)`; on Windows `C:\…` parses as an unknown `c:` URL scheme
  (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), so every Windows build failed at launch. The three engine imports
  now go through `pathToFileURL` — the identical URL on macOS, a valid one on Windows (including from
  inside the packaged `app.asar`).
- **`npm run smoke:packed` runs on Windows.** It was macOS-only (`ditto`, the mac zip); on Windows it
  extracts the `win-<arch>` zip with Windows' own `tar.exe` and runs `Jobdar.exe --smoke`.
- **The test suite passes on Windows** (CI is Linux-only, so these had never run there): the fake-home
  test now sets `USERPROFILE` (what `os.homedir()` reads on Windows), and the two SIGINT-path winc-manager
  tests pin `platform: 'linux'` (on win32 the manager correctly hard-kills instead).
- **The AI setup downloads what it says — and the check asks for enough disk.** "Set up the AI (2.7 GB)"
  actually fetched ~5.2 GB: the winc engine (1.1 GB for the Windows CUDA build) plus, beyond the model,
  a DFlash drafter head (0.69 GB — winc's "also download it?" prompt defaults to yes with no terminal)
  and a vision projector (0.67 GB), which the eval server then loaded into memory for text-only scoring.
  With the bundled **winc 1.41.0-jobdar.2** the setup runs `winc -d qwen3.5-4b --eval` (the model only)
  and the eval profile runs with no projector and no speculation (DFlash and ngram off — with the
  projector loaded nothing speculated, so dropping it alone had switched ngram on: measured 4% draft
  acceptance, pure overhead; the scoring path now matches the bench-validated one). The free-space check rises from 4 GB to **5 GB**
  (it had assumed a ~0.5 GB engine). Installs made with 1.64.0 keep the two extra files on disk (unused
  now); delete `~/.jobdar/ai/models/Qwen3.5-4B-DFlash.gguf` and `…-mmproj.gguf` to reclaim 1.4 GB.
- Verified working on Windows, unchanged: one-click AI setup (download → CUDA llama-server → ready), PDF
  via the bundled pdf.js and `.docx` via the built-in zip reader with nothing installed, quit stops winc
  **and** its llama-server (no orphans), relaunch restarts the AI in under 10 s with every score kept.

## [1.64.1] — 2026-09-29

**Docs: the desktop app has a public download.** The first GitHub release,
[`desktop-v0.4.0`](https://github.com/samdotson61/jobdar-app/releases/tag/desktop-v0.4.0) (pre-release —
unsigned beta), carries the four installers + two portable Windows zips built from 1.64.0, with SHA-256s
and layman install steps in its notes. README + README.es + `docs/desktop-beta.md` now send people to the
Releases page instead of "your beta invite"; RELEASING documents the publish step (tag
`desktop-v<version>` on the full commit SHA — `gh` rejects a short one); the "public download page" item
leaves the README's next steps. Docs only — app `1.26.0` and desktop `0.4.0` unchanged.

## [1.64.0] — 2026-09-29

**The desktop app installs and runs for someone who has never opened a terminal.** App `1.26.0`, desktop
`0.4.0`; 174 tests.

Found by installing the packaged app the way a tester gets it — a downloaded, quarantined zip opened
through LaunchServices with an empty profile and data home — and driving it start to finish as two
first-time users: a new-grad marketing major (PDF résumé) and a warehouse shift lead with no college
degree (Word résumé), with the real 2.7 GB model download each time. Every fix below was re-verified in
the rebuilt package.

- **One-click private AI — no terminal.** The desktop app now **bundles the winc-jobdar runtime** (built
  per OS/arch by the new `apps/desktop/prepare-winc.mjs`; it refuses any non-`-jobdar.N` build, because
  master can't `serve --eval`). A first-run card — *"One more step: set up the private AI"* — offers
  **Set up the AI (2.7 GB, one time)**; the click is the consent. `lib/winc_manager.mjs` then runs
  `winc -d qwen3.5-4b` + `winc serve --eval qwen3.5-4b` under `WINC_HOME=~/.jobdar/ai` on its own port
  (43211, clear of the usual :8080), and `jobdar serve` reports the phase and **real download progress**
  on `/health` (`backend.setup`) — "Downloading the AI model — 42% (1.1 of 2.7 GB) · about 2 min left".
  Search works while it downloads. Once downloaded, the AI **starts with the app** (≈6 s) and **stops
  when you quit** (SIGINT, so winc stops its llama-server; quitting mid-download stops the download,
  which resumes next time). A 4 GB free-space check runs first; an AI already on :8080 or a configured
  `inference_url` is used instead. Measured on this Mac: click → ready in 2m10–2m30. Before: testers had
  to `git clone` winc, run its installer and keep `winc serve --eval` running in a terminal.
- **The Mac bundle is sealed.** electron-builder's `identity: null` had left it unsealed — `codesign
  --verify` failed ("code has no resources but signature indicates they must be present") and Apple's
  `syspolicy_check` rated that **Fatal**, which a downloaded copy meets as *"'Jobdar' is damaged"*. The
  new `after-pack.cjs` ad-hoc seals every Mac build and verifies it; the only Fatal left is notarization
  (needs the Apple Developer account). The app clears the quarantine flag on its own bundled winc so an
  approved app can launch it.
- **Résumés parse on a stock machine.** `.docx` is read by a built-in zip reader (`node:zlib`) instead of
  the system `unzip` (Windows has none); `.pdf` falls back from `pdftotext` to **macOS's built-in PDFKit**
  and then to **pdf.js**, which the desktop app ships — so PDF upload no longer needs Homebrew poppler
  (this Mac had only passed because Homebrew was on the GUI PATH). `jobdar doctor` and the error text say
  so; only a Linux/Windows CLI without poppler still can't read PDFs.
- **No more silent failures.** With the AI down, the desktop showed no warning at all and **⚡ Score top
  N** failed silently (every 503 swallowed as "no verdict"). One shared status card now sits on Search
  and Apply (setup offer / progress / starting / "couldn't start: <winc's own words>" / disk space), the
  score button waits for the AI, and a pass that can't run says *"Scoring paused — the AI isn't ready
  yet."* Per-role failures are counted, not hidden.
- **Your choices reach the scorer.** `jobdar serve` read the profile **once at startup**, so on a first
  run every GUI choice (levels, the uploaded name, tuning) was invisible to the evaluator and prescreen
  until a restart — it now reloads after each `POST /profile`, and level/region/salary taps save (only
  sponsorship did). An upload during the AI download — the normal desktop first run — left the level
  **empty, which searched every level including senior** (a $150k product-marketing-manager role landed
  in a new grad's list); it now falls back to the documented default, Entry, and says so: *"Entry (the
  default — change it below)"*.
- **A no-degree path you can reach.** The app had no way to select `tuning_profile: no_degree`. A
  deterministic `noCollegeDegree()` reads the résumé (explicit "no college degree", or a diploma/GED with
  no degree named); the upload note says *"no college degree — a degree ask counts as a stretch, never a
  wall"*, a **No college degree** chip toggles it, and `POST /profile` accepts `tuning_profile`.
- **Search that explains itself.** In typed-intent searches the AI's "not your lane" rows stayed in the
  default view (#2 of the list); they now sit under **Skip** with their reasons, the AI's fits rank first,
  screened rows sink, and the *"The AI read the top N…"* summary shows — the same rules résumé mode had.
  Intent keywords no longer include place names or filler (`columbus`, `ohio`, `no`, `required`,
  `degree`), which had made every Columbus posting "relevant" to a warehouse lead. Two screen reasons
  showed raw keys (`prescreen.reason_credential`, `prescreen.reason_field`) and every reason printed
  twice — labeled EN/ES now (a test covers every gate kind), printed once. "winc" in Search copy → "the AI".
- **Follow-up honesty.** Drafting with no recipient produced *"Hi Derek,"* — from Derek — and passed every
  check; a recipient is now required, an unnamed prompt opens with "Hi there,", and a new `self_greeting`
  lint catches it. **"Log sent contact" had a hard-coded fallback that wrote a made-up person ("Alex Kim")
  into the outreach ledger** — removed; a name is required. Lint problems rendered as `[object Object]`
  → plain EN/ES; a "Drafting…" state; the tab's English-only strings moved to i18n.
- **Removed as announced in 1.63:** the Jobfaro-era compat shims — `JOBFARO_*` env mirroring, the
  `~/.jobfaro` data-home fallback, `JOBFARO_API_KEY=` in credentials, the `jf` bin alias, the app's
  `jobfaro-*` storage-key carry-over, the desktop's `jobfaro-desktop` userData copy, `JOBFARO_APP_ORIGIN`,
  and the installers' `JOBFARO_DIR`/`JOBFARO_REPO`; doctor's two migration warnings retired with them.
- Docs lockstep: README + README.es gain **"The easiest way in: the desktop app"** (download table,
  current macOS *Open Anyway* steps, one-click AI, where data lives, uninstall); `docs/desktop-beta.md`
  rewritten around the no-terminal flow with troubleshooting and honest limits (Windows builds are
  produced but **not yet run on real Windows hardware**); RELEASING (Go for `prepare-winc`, the sealing
  step, the notarization path), ROADMAP (status, known gaps, 8b), SECURITY (the AI's downloads and
  loopback port), troubleshooting, getting-started (EN/ES), apps/README, phase9-architecture; every
  version line to 1.64.0 / app 1.26.0 / desktop 0.4.0.

## [1.63.2] — 2026-09-25

**Northeast and West are real regions now, and the docs stop promising things that haven't happened.**
App `1.25.2`, desktop `0.3.2` (both carry the new catalog); 164 tests.

- **Employer catalog: 68 → 114.** The README had advertised Northeast and West since June while the
  catalog had **zero** employers in either — the region toggle landed users on an empty scan. Added
  **21 Northeast** (Boston / NYC / Philadelphia / Pittsburgh / Hartford / Buffalo) and **25 West**
  (Bay Area / Seattle / Portland / LA / Denver) employers, each one **live-verified today through the real
  provider code** (87 candidates probed + 50 alternate Workday site names; only URLs that returned public
  postings were kept). Mix: Greenhouse (HubSpot, Toast, Datadog, MongoDB, Oscar Health, Airbnb, Stripe,
  DoorDash, Coinbase…), Ashby (Ramp, Notion, OpenAI — the catalog's first Ashby rows), Workday (PNC,
  Highmark, NewYork-Presbyterian, Travelers, M&T, Intel, Boeing, Adobe, Salesforce, Zillow, T-Mobile,
  Chevron, Disney…). Honest gap: most large **health systems and retailers** on Workday in these regions
  reject the public CXS call (HTTP 422 — site-name guesses; the same class as the 5.5.4 quirk tenants),
  so the two new regions skew tech/finance for now; the seed test now requires ≥15 employers per region,
  region-disjoint, no duplicate company or URL anywhere in the catalog.
- **Stale copy sweep (EN + ES):** "TestFlight beta soon" (said since July) → "built and running fully
  on-device — **not on TestFlight yet**" with what it waits on (README ×4, getting-started); ROADMAP no
  longer claims `npx jobdar` works before the npm publish or that on-device inference arrives "once
  Phase 8 lands" (it shipped in 8b); `docs/legal.md` no longer promises a Spanish translation nobody has
  scheduled; getting-started points app-curious readers at the desktop beta that exists today.
- Docs lockstep: status lines to 1.63.2 / app 1.25.2; ROADMAP Open Decision 4 (regions) records what was
  seeded and the Workday 422 finding.

## [1.63.1] — 2026-09-25

**Security + hygiene pass from the 2026-09-25 audit (re-verified after the rename).** App `1.25.1`,
desktop `0.3.1`; 164 tests.

- **`jobdar serve` answers loopback `Host` values only** (`127.0.0.1` / `localhost` / `::1` → else
  `421`). The token-less loopback bind was open to DNS rebinding: a page whose DNS flips to 127.0.0.1 is
  same-origin in the browser's eyes, so the CORS guard could not stop it — but its requests carry the
  attacker's hostname. Non-loopback binds keep the mandatory token (which already defeats rebinding).
- **Auth is `Authorization: Bearer` only.** `?token=` is no longer accepted — it landed in access logs,
  browser history and Referer headers. The GUI always sent the header; the CLI hint and the 401 text say so.
- **SSRF: resolve-then-check.** `lib/http.mjs` gains a resolver seam (`setHostResolver`); Node entry
  points (CLI, `serve` — hence the desktop app — and the scanner proxy) install `lib/http_node.mjs`, so a
  hostname that resolves to a loopback/private/link-local/CGNAT address is refused **before** any request.
  `isBlockedHost` now also blocks `100.64.0.0/10` and hex-form IPv4-mapped IPv6 (`::ffff:7f00:1`). The
  native app keeps the name-level guard (Metro can't bundle `node:dns`) — stated in SECURITY.md.
- **Every network hop is bounded:** the Anthropic Batches create/poll/results calls (60 s / 30 s / 300 s),
  the desktop shell's engine probes (10 s) and the app's serve client (10 min, then the backend-down
  shape instead of a spinner forever). `@jobdar/server` gets the same 2 MB body cap as `serve`.
- **App-side state carry-over the 1.63.0 rename missed:** the persisted store (`jobdar-app-v1`) and the
  backend config read their `jobfaro-*` predecessors when the new key is empty; the desktop shell copies
  a `jobfaro-desktop` userData folder to `jobdar-desktop` once (before `ready`). `@jobdar/server` honors
  a stale `JOBFARO_APP_ORIGIN` with the same loud line; `install.sh`/`install.ps1` honor `JOBFARO_DIR` /
  `JOBFARO_REPO`. (Removed together with the CLI shims in 1.64.)
- **The desktop `--smoke` self-test now runs in a throwaway userData folder** — it drives onboarding →
  Apply and had been doing so inside the real profile.
- **Packaging:** `docs/reports/` (internal analysis, gitignored) was shipping in the npm tarball and
  hence inside the desktop bundle because `files` listed `docs/` — now excluded, and CI fails if the
  packed file list ever contains reports, credentials, a profile or a résumé. Stale lockfiles removed
  (root `package-lock.json`, the nested `apps/jobdar/pnpm-lock.yaml`); pnpm's root lock is canonical,
  the desktop's npm lock stays by design.
- **CI typechecks the app** (new `typecheck` job: pnpm, `--ignore-scripts`, `tsc --noEmit`); the three
  pre-existing `ColorValue` errors in the tab layout fixed so it starts green.
- **SECURITY.md rewritten** to match the code: all seven providers' allowlists, the private-range block by
  name and by address (with its honest limits), what leaves the machine and when (incl. the API backend
  and USAJobs), the two local servers, secrets at rest.
- Docs lockstep: every "current version" line (CLAUDE.md, AGENTS.md, the slash command, skills README,
  phase9-architecture) brought to 1.63.1; getting-started's alias line no longer runs into the Windows
  heading and says when `jd` exists (after `npm link`); troubleshooting covers a `jd` already on PATH
  (Homebrew's JSON-diff tool) — `jobdar` always works; ROADMAP 0.2 lists all three domains being
  registered (`jobdar.app` / `.io` / `.ai`); the desktop-beta Windows step no longer points at a
  "winc-jobdar release" that does not exist (the eval profile lives on the branch; Windows testers
  build from source or point Settings at a Mac's serve); README.es regains the telemetry/SSRF parity line.

## [1.63.0] — 2026-09-25

**RENAMED BACK: Jobfaro → Jobdar, everywhere.** App `@jobdar/app` **1.25.0**, desktop **0.3.0**; 163 tests green.

Two facts changed since the 2026-07-16 rename. **jobfaro.com is now a live third-party business** (registered
2026-07-25 — nine days after we took the name — and serving a roofing-contractor CRM called "JobFaro"), so the
name we had picked for being clear was no longer clear. And prospective users, asked cold, said "Jobdar" — job +
radar, the metaphor the product already wears (the 📡 sweep, the radar-beacon icon, `scan`/`recheck`) — was the
better name. Still pre-publish, so this is once more a clean break with zero user migration: nothing was ever
published under either name. Verified 2026-09-25: npm `jobdar` free; `jobdar.app` / `.io` / `.ai` unregistered.

- **Everything user-visible and every identifier**, mirroring 1.49.0 in reverse: package `jobdar`, bin
  `bin/jobdar`, short alias **`jd`** (`jd scan` ≡ `jobdar scan`; `jf` still resolves for one release and
  goes away in 1.64), slash command `/jobdar`, packages `@jobdar/engine` + `@jobdar/app` + `@jobdar/server`
  + `jobdar-desktop`, app name/slug/scheme `jobdar` (deep links `jobdar://`), **bundle ID `com.jobdar.app`**
  (iOS + Android — no App Store Connect record existed, so this is free), desktop `com.jobdar.desktop` /
  `Jobdar.app` / `Jobdar-beta-*` artifacts, data home `~/.jobdar`, env vars `JOBDAR_*`, storage keys
  `jobdar-*`, GitHub repo **samdotson61/jobdar-app** (the July URLs redirect).
- **Compat shims, loud and temporary (removed in 1.64):** a stale `JOBFARO_*` export is mirrored onto its
  `JOBDAR_*` name with one stderr line; an existing `~/.jobfaro` is used as the data home only while
  `~/.jobdar` is absent; `loadApiKey` still reads a `JOBFARO_API_KEY=` line `init` wrote in 1.49–1.62.
  `jobdar doctor` names both situations with the exact fix (EN/ES). Four new tests cover the shims and
  assert that the only "jobfaro" left in the UI strings is a migration hint.
- **History: product name unified, rename facts preserved.** Every entry now calls the product Jobdar
  (the July pass did the same in reverse), but the four entries that describe the July rename itself
  (1.49.0 / 1.49.1 / 1.49.2 / 1.50.0) keep the Jobfaro-era identifiers they introduced, with a pointer
  here. The July blanket rename had also mutated real winc tag names (`1.21.x-jobdar.N`) into ones that
  never existed — this pass restores every one of them.
- **`pnpm-workspace.yaml` now excludes `apps/desktop`.** A root `pnpm install` had rewritten the
  desktop's `node_modules` into a pnpm layout (and grown the lockfile by 2.5k lines); the desktop is
  npm-managed on purpose (vendored engine tarball — electron-builder can't traverse a `file:` symlink).
- Deliberately unchanged, as before: the `winc-jobdar` branch (already the right name), `USAJOBS_*` keys,
  git history. ROADMAP 0.2 records the round trip and the reason.
- Housekeeping en route: ROADMAP header date and the known-gaps "current as of" line brought to 1.63.0.

## [1.62.2] — 2026-09-24

**Docs: model-alternatives note corrected on disk state.** The three candidates downloaded for the 1.62.1 bench
(Granite 4.2 3B, Gemma 4 E4B, Qwen3.5-9B, with their mmproj files — ~14.9 GB) were removed the same evening on
Sam's call; LFM2.5-8B-A1B predates the session (a July winc fixture) and stays. Docs only.

## [1.62.1] — 2026-09-24

**Docs: eval-model alternatives benched — none better than qwen3.5-4b.** New
[`docs/eval-model-alternatives.md`](docs/eval-model-alternatives.md): Granite 4.2 3B, Gemma 4 E4B, LFM2.5-8B-A1B
and Qwen3.5-9B run on the same harness / rows / engine (b11146) / v2 prompt as the shipped model and re-scored
under the 1.62.0 weights. Apply precision: qwen3.5-4b **4/5** (4 of 5 real fits found, 39/50 agreement) vs
Granite 1/1 (1 fit found), Qwen-9B 2/6 (4 false Applies, 6 unparsed rows), Gemma E4B and LFM **0 Applies on 50
rows**. LFM is 2.9× faster and ignores `--reasoning off` (empty output under the eval profile); Granite's
json_schema grammar breaks if thinking-off flags are added. **No model change**; eval picker untouched. Docs
only, no code.

## [1.62.0] — 2026-09-24

**Eval rubric: logistics + education weights halved (the "half-weight fix").** Raw weights now
skills 35 / experience 25 / level_fit 20 / **logistics 5 / education 5**; `scoreFromJudgments` normalizes by
the total, so the effective shares are 39 / 28 / 22 / 5.6 / 5.6. App `@jobdar/app` **1.24.0**; 159 tests.

- **Why:** on the 50-row labeled bench (shipped v2 prompt, qwen3.5-4b, engine b11146) those two criteria
  were mostly noise — the model rated logistics "strong" on nearly every row regardless of the job. Halving
  them lifts label agreement **32 → 39/50** with Apply precision and recall **unchanged (4/5)**; the eight
  labeled-Don't admin-support roles that sat in the Research band at exactly 3.5 drop to Don't; one
  labeled-Research row (#1) is lost. Half and zero weights bench identically — half keeps the criteria
  visible in the rubric. Verified through the shipped code path (reconstructed judgments →
  `scoreFromJudgments` → bands), not just the counterfactual script.
- **App parity:** the Apply tab's per-criterion percentages are now **derived from the engine's
  `SUBCRITERIA`** (normalized) instead of a duplicated constant — the shares the user sees are exactly the
  ones the score used (39% / 28% / 22% / 6% / 6%). The on-device backend inherits the change via
  `buildVerdict`.
- **Rounding:** `scoreFromJudgments` adds a 1e-9 epsilon before rounding — ratings are multiples of .25
  and weights of .05, so true scores are exact decimals; the epsilon only cancels binary noise at .x5
  boundaries (0.675/0.9 = 0.7499999… would otherwise round 3.75 down to 3.7).
- Tests updated to the new arithmetic (3.6 → 3.9; the "logistics-strong lifts a weak-experience fit into
  Research" example now lands at 3.4 — the intended effect). Docs: eval-tuning-research weights table
  carries a superseded note; the evidence lives in `docs/spark-x2.5-eval-candidate.md`.

## [1.61.5] — 2026-09-24

**Docs: the logistics/education weight fix tried on both models (counterfactual over unchanged ratings).**
qwen: agreement 32 → **39/50**, Apply precision/recall unchanged 4/5, Research band 11 → 3 (the eight
labeled-Don't admin-support rows leave it; one labeled-Research row is lost); half weights (.05/.05) give
the identical result to zero. Spark: gets *worse* at the Apply end (1/2 → 0/2) — its residual errors are on
skills/experience/level_fit, untouched by the fix. Conditional resolved: Spark is not "always better";
no pivot. Recommendation recorded (half-weight form, renormalized) — a shipped-rubric change, held for
Sam's go. Nothing in code changed.

## [1.61.4] — 2026-09-24

**Docs: Spark result decomposed — model fail vs eval fail, quantified.** Per-criterion diagnostics show the
eval is qwen-shaped: logistics (−2.44 notches, lower on 43/50 rows, higher on 0) and education (−1.52)
penalize Spark on every row; qwen uses only three of the five rating rungs (good: 3/250). Counterfactual
re-scores: neutralizing the mismatch lifts Spark's Apply precision 1/2 → 3/6, still short of qwen's 4/5 —
so roughly half the gap is the eval, half is Spark's judgment on the high-weight criteria (under an
untuned prompt). Side finding: zero-weighting logistics+education improves qwen's label agreement
32 → 39/50 at unchanged Apply precision (candidate eval improvement; weights unchanged). Rejection stands;
the claim is narrowed to "worse at the Apply end under the current, qwen-tuned prompt."

## [1.61.3] — 2026-09-24

**Docs correction: Spark findings re-scored on precision ("good jobs, not more jobs").** The Step-2 engine-
drift acceptance rule had a recall bias when reused for the model swap. Re-scored: Apply precision qwen
**0.80** (4/5 shown) vs Spark **0.50** (1/2 shown) — the rejection stands for the right reason (Spark is less
discriminating, not stricter). Newly credited eval finding: qwen matches labels on only 2/9 Research rows;
eight of Spark's "Research → Don't" moves were correct (labeled-Don't admin-support roles qwen parks at
exactly 3.5, the band floor) — calibration evidence for the pending thumbs-driven recalibration. Bands
unchanged.

## [1.61.2] — 2026-09-24

**Spark-X2.5-4B evaluated as an eval-tier candidate — REJECTED (Step 5 of docs/winc-1.41-upgrade-plan.md;
research only, nothing shipped).** Same engine (b11146), same shipped v2 prompt, same 50 labeled rows,
eval-profile flags replicated verbatim via a direct llama-server (Spark is outside winc's picker),
reasoning-off honored, 0 errors. Result vs qwen3.5-4b: bands **2/2/46** vs 5/11/34 (labels 5/9/36);
agreement **24/30** vs 27/30; **4 Apply↔Don't flips** (3 demote genuine labeled-Apply roles to Don't, 1 is
a correct rejection qwen missed); one invented Apply on a labeled-Don't admin role; the Research band
collapses 11→2. Measured end-to-end speed gain only **18%** (8m34s vs 10m30s per 50), not the 36% decode
headline. Mobile parity is impossible anyway: llama.rn 0.12.5 bundles llama.cpp b9769 < the b10828 Spark
needs. **qwen3.5-4b stays.** Full note: `docs/spark-x2.5-eval-candidate.md`. The qwen eval serve was
restored on :8080 afterwards.

## [1.61.1] — 2026-09-24

**Eval bench re-validated on engine b11146 (Step 2 of docs/winc-1.41-upgrade-plan.md) — PASS.** Shipped v2
prompt, same 50-row labeled corpus, same labels, greedy; the engine (b10621 → b11146, with upstream's
Gated-DeltaNet normalization fix for the Qwen3.5 line) was the only variable. Result: band distribution
**identical** to the 2026-08-28 baseline (apply 5 / research 11 / dont 34 — labels 5/9/36), label
agreement identical (27/30 non-debatable), **0 band moves, 0 Apply↔Don't flips**, mean score Δ −0.05.
Largest per-row swing: #9 Therapy Aide (Nationwide Children's) 2.4 → 1.0, Don't both times — more
decisive on a clear non-fit. Harness unchanged (`data/eval-bench-2026-09-24-b11146/`, local; a
cross-engine `compare-engines.mjs` scripts the acceptance rule). Docs-only record; no code change.

## [1.61.0] — 2026-09-24

**`jobdar backend --install` refuses a too-old winc up front (Step 4 of docs/winc-1.41-upgrade-plan.md).**
Since llama.cpp's 2026-08-21 release-scheme change, any winc below 1.40.0 can no longer fetch an engine —
`winc setup` would fail mid-install. `install()` now compares the found winc against `MIN_WINC = 1.40.0`
and, when older, says so (EN/ES) with the fix (`winc update` for git-clone installs, or reinstall the
prebuilt) and returns `{installed:false, tooOld:true}` with exit code 1 instead of delegating. New
`compareWincVersion(a, b)` compares by base X.Y.Z (numeric, so 1.9.9 < 1.40.0; the branch's `-jobdar.N`
suffix is ignored; unparseable → null and never blocks). Unit-tested (7 cases, 159 tests green) and
live-verified both ways: a stubbed `winc 1.21.4-jobdar.4` on PATH is stopped with the hint; the real
1.41.0-jobdar.1 proceeds unchanged.

## [1.60.1] — 2026-09-24

**Docs: winc dependency pin `1.41.0-jobdar.1` + engine b11146 (Step 1+3 of docs/winc-1.41-upgrade-plan.md).**
- Backend re-canaried today on **winc 1.41.0-jobdar.1 (66262ba) + llama.cpp engine b11146**: `jobdar
  backend --check` round-trip green (apply 4.1 on the fit probe), engine asserted from the running
  `llama-server`. The eval profile (`winc serve --eval`) is byte-identical across v1.40/1.41 — zero client
  code change.
- ROADMAP + eval-tuning-research: the live pin now reads `1.41.0-jobdar.1`, with the new requirement stated
  once: **winc ≥ 1.40.0** (older winc cannot install/update an engine since llama.cpp's 2026-08-21
  release-scheme change). Historical tags the July rename had mutated (`1.21.x-jobfaro.4` never existed)
  are restored to their real `-jobdar.N` spelling. No `--mlock`/`extra_server_args` advice existed to drop.
- Eval-bench re-validation on b11146 is running separately (Step 2); its result lands in its own entry.

## [1.60.0] — 2026-08-31

**Never serve a dead role.** Liveness was only as fresh as the last manual `recheck`; a posting
could die overnight and still wear its green Apply badge the next morning. Proven live on day one:
the gate's first run caught an Apply-band role (Cincinnati Children's EMR Analyst I) that had gone
dead since being scored the previous day, and marked it before it rendered.

### Added

- **Verify-before-present**: `tui`, `dashboard`, and `report` now auto-verify every actionable row
  (evaluated, un-tracked, Apply/Research band) that lacks a **same-day** board check before showing
  it — probes stamp `listing_state`/`checked` exactly like `recheck`, dead rows render "no longer
  posted", and the pass is a silent no-op when everything is fresh (the usual case after a scan,
  which stamps liveness for covered boards for free). `--no-verify` skips the gate (e.g. offline);
  unreachable boards persist nothing and are disclosed as "shown with their last-known state".
- `POST /recheck {stale:true}` on `serve`: the same cheap gate for front-ends — verifies only
  actionable rows without a same-day check, so the app can guard its Apply list before rendering.
- Pure primitives `staleActionable` + `verifyBeforePresent` (injectable probe/persist) in
  `lib/liveness.mjs`, covered by offline tests (158 passing).

## [1.59.1] — 2026-08-31

**Auto-eval stops re-serving dead postings.** A live run found `eval --next N` re-picking the same
~15 unfetchable roles every batch (a whole batch of 15 scored 0): a JD fetch that fails with a
positive board answer — Workday CXS 403s an unposted job, Greenhouse/iCIMS 404/410 a closed one
(verified in a real browser: the board itself says "the page you are looking for doesn't exist") —
was swallowed as a plain skip, so the row stayed pending forever.

### Fixed

- `eval` (live loop + `--batch` prep) now classifies JD-fetch failures with the same 1.53.0 liveness
  rule `recheck` uses: HTTP 403/404/410 → the row is stamped `listing_state: gone` ("no longer
  posted" — kept, never deleted) and leaves the pending queue; network errors and empty JDs remain
  ordinary skips, never claimed gone. Regression-tested (`markGoneIfDead`, injectable persist seam).

## [1.59.0] — 2026-08-28

**Recommendations that are actually for YOU.** App 1.23.0 · desktop 0.2.4. Driven by a live failure:
an infrastructure-IT résumé with an $80k target got customer-service and sales recommendations. Fixed,
measured on the packaged app through six drive-test rounds, fixed again — final result for that same
résumé: 8 targeted rows led by a winc-confirmed IT fit, zero customer service, and every excluded role
carrying its quoted reason.

### Changed

- **The résumé is the default search intent** (`termsFromResume`, pure): job-title lines become
  phrase-matched title terms, headline + skills sections become the domain keyword set — contact
  lines excluded (a "Columbus, OH" line was handing every local role a relevance hit), résumé
  furniture and bare role nouns (support/specialist/coordinator…) excluded (a hospital's
  "…-SUPPORT" departments were matching an IT résumé's "support"). Typed intent always wins.
- **winc semantic triage in Search** (`POST /confirm`, batch pre-confirm): the top ~24 candidates
  get a model read against the résumé — fit / maybe / not-your-lane, each with a one-line reason
  shown on the card (🤖). Word overlap can't tell "Inside Sales" from "Desktop Support"; a model
  can. The triage knows the user's DECLARED level targets (without that it skipped entry-level
  roles as "level too low" for an experienced candidate who chose entry). AI-skips leave the
  default view and the Apply queue but sit under the Skip filter with their reasons — honest,
  not hidden. A summary line reports the verdict counts, and when the boards hold little in the
  person's lane it says so and points at 🧭 Discover instead of padding the list.
- **Résumé-mode ranking**: winc's verdict leads, then relevance tiers (title-phrase/multi-keyword
  first), then fit/prescreen — stale "Strong signals" chips alone no longer buy a top spot.
- **A set salary target now has teeth**: stated pay ≥25% under an explicit target screens the role
  with the numbers quoted ("$26.41/hr stated — your target is $80k") — reversible, never silent;
  unstated pay never gates (absence of a number proves nothing). The old pay-never-screens rule
  survives for users with no target.
- **Target salary is free text** ("80k", "$80,000", 80 ⇒ $80k) with a live parsed echo — the preset
  chips were needlessly restrictive. `parseSalaryText` in the engine, EN/ES strings.

### Fixed

- Search-terms race: a fast "Find matching roles" right after "Continue as" could run before the
  résumé loaded — terms now re-derive at triage time.

151→155 tests green across the pass; every round re-verified in the packaged desktop app.

## [1.58.0] — 2026-08-28

**A new résumé rebuilds the search — visibly.** App 1.22.0 · desktop 0.2.3. Answers three product
questions: does re-uploading a résumé refresh the profile (mostly yes, now completely and visibly),
does the app help set preferences (now it asks), and how does anyone know what to type for a good
search (now it shows them).

### Changed

- **Uploading a different résumé clears the stale fit scores.** Verdicts judged against the OLD
  résumé are dropped (in-memory verdicts, thumb highlights, tailored drafts) with an honest note —
  "{n} previous score(s) were for your old résumé and were cleared — re-score in Apply." Keeping them
  would be exactly the false confidence the evaluator work exists to prevent. (Profile seeding
  already existed: name always; region/level from the résumé only where the user hasn't chosen
  manually — explicit picks still win, and that precedence is now SAID out loud.)
- **After an upload the app shows what it detected and asks for confirmation**: "From your résumé:
  Jordan Reyes · Columbus, OH · entry level. Check your preferences below — your own picks always
  win," and the preferences fold opens itself for review. A résumé with no detectable identity gets
  the honest fallback prompt instead.
- **The intent box teaches what a good ask looks like**: a one-line recipe ("the kind of work +
  level + where + any must-haves") plus three tappable real examples that fill the box — verified
  live: tap → filled → Discover unlocks. All EN/ES.

## [1.57.2] — 2026-08-28

### Fixed

- **Spotlight really does show one Jobdar now.** Desktop 0.2.2. 1.57.1 kept the unpacked
  `mac-arm64` bundle in `dist-build/` for smoke-driving — and Spotlight indexes any `.app` on disk
  regardless of LaunchServices, so the duplicate persisted. `dist-build/` now holds **zero** unpacked
  bundles (distributables only): packaged smoke-testing moved to **`npm run smoke:packed`** (unzips
  the native zip into the temp dir, which Spotlight doesn't index, runs `--smoke`, cleans up), and
  `install:mac` extracts from the zip the same way. Verified: `mdfind` lists exactly
  `/Applications/Jobdar.app`.
- **The grayed-out "Discover more companies (winc)" now explains itself** (app 1.21.1): it's
  disabled until you describe what you want in the intent box (discovery hunts using your words) —
  a dim hint under the button says so, EN/ES, instead of leaving a silent dead control.

## [1.57.1] — 2026-08-28

### Fixed

- **"The app no longer opens" / "there are two of them."** Desktop 0.2.1. Packaging left multiple
  UNPACKED `Jobdar.app` bundles in `dist-build/` (native + Intel + Windows dirs), so Spotlight and
  Launchpad listed duplicates — and `dist:all`'s clean rebuild deletes/recreates them, stranding
  stale LaunchServices entries that look like the app but won't launch. Now: `dist:all` prunes every
  unpacked bundle except the native `mac-arm64` one (kept for local smoke-driving; the zips/exes are
  the distributables), and a new **`npm run install:mac`** installs the canonical copy to
  `/Applications/Jobdar.app` and fixes the LaunchServices registrations — one Jobdar, always
  openable. Applied on this machine.

## [1.57.0] — 2026-08-28

**The calm-down: progressive disclosure + a portable, idempotent desktop build.** App 1.21.0 ·
desktop 0.2.0. Driven by a structured design critique of the drive-test screenshots — the Apply tab
led with three identical full-width primary buttons, and every verdict card rendered its full
five-criterion evidence (~120 words), a steer field, and a tailor button unconditionally, burying
the one thing a tester must do (answer "Would you apply?").

### Changed

- **Apply tab, one action hierarchy**: batch scoring stays the single primary button; Re-check and
  Export are quiet ghost buttons sharing one row.
- **Verdict cards collapse by default**: band pill + score + pay + the "Would you apply?" thumbs
  (promoted to sit directly under the verdict), then a **"Why this score ▾"** toggle that expands
  the five-criterion evidence and the tailor tools (steer + button + output). A card with tailored
  output stays open. A **band-colored edge stripe** lets Apply/Research/Don't scan by color.
- **Search tab scope chips fold behind a live summary line** ("Midwest — Entry — Any · Adjust ▾")
  that always shows the CURRENT selections — nothing hidden, three chip rows less noise. EN/ES.
- **Desktop build is idempotent + portable (0.2.0)**: the vendored engine tarball now has the
  STABLE name `vendor/jobdar-engine.tgz`, so the committed dependency string survives every engine
  version bump and a fresh clone bootstraps with one command (`node prepare-engine.mjs`); re-running
  converges. New `npm run dist:all` = clean → vendor → GUI → all six installers. Launch-anywhere
  verified: the packed .app smoke-passes from a foreign directory (no baked paths; data home stays
  `~/.jobdar`); upgrades keep state (stable port → stable origin, userData + data home survive).

### Housekeeping (this machine, not the repo)

- Swept 7.9GB of stale Xcode DerivedData, including the last pre-July-rename **jobdar** simulator build —
  zero `Jobdar.app`/stale `Jobfaro.app` bundles remain outside `dist-build/`.

## [1.56.1] — 2026-08-28

### Fixed

- **A fresh home's first scan no longer scans nothing.** serve's `/scan` read `portals.yml`, got an
  empty list on a brand-new machine, and silently "found" zero roles — the native app has seeded
  zero-config from the region employer catalog since Phase 10, but serve (and therefore the web GUI
  and the new desktop app) never got the parity. Caught driving the packed desktop app as a fresh
  tester. `/scan` now seeds `defaultPortalsForRegions()` (exactly what `jobdar seed --region <r>
  --write` materializes) and persists it, so the tester's first "Find matching roles" hits real boards.
- **Desktop 0.1.1/0.1.2 + app 1.20.1 — three more live-drive catches** (found running the packed app
  end-to-end as a fresh tester, with the human watching):
  - The "Export beta report" download opened a native save dialog and stranded the bytes as a hidden
    temp file — the shell now sets the save path itself (straight to Downloads, no dialog) and
    reveals the finished report in Finder/Explorer.
  - A random engine port per launch made every restart look like a first run (localStorage is
    origin-scoped) — the shell now prefers a stable port (43210, free-port fallback), so onboarding,
    verdicts, and thumbs survive restarts.
  - The export button was gated on in-memory verdicts, so a restarted session with scored roles in
    the pipeline couldn't export — it's now always offered on serve-backed surfaces (a zero-rating
    report states its funnel honestly).
  Verified live in the packed app: fresh onboard → 404 roles found zero-config → winc scoring
  (deterministic 4.4 across rebuilds) → 👍/👎 with correct derived agreement in the ledger →
  re-check → restart with state intact → one-click report export.

## [1.56.0] — 2026-08-28

**Jobdar Desktop (beta 0.1.0) — Mac + Windows.** One double-clickable app for beta testers: the
real `jobdar serve` engine runs **in-process** on a free loopback port (the same code the CLI
runs, vendored via `npm pack` — nothing forked) and hosts the exported Expo web app from the
**same origin**, so there's no CORS, no token, and the GUI is byte-identical to the phone app.
Tester data lives in their `~/.jobdar`; job links open in their real browser; the packed app is
read-only and ships no personal data. 151 tests green.

### Added

- **`apps/desktop/`** — Electron shell (`main.cjs`), GUI build (`build-gui.mjs` → Expo web export),
  engine vendoring (`prepare-engine.mjs` → `npm pack` of the repo), and electron-builder packaging:
  Mac zips (arm64 + x64, unsigned beta) and Windows NSIS + zip (x64 + arm64). `--smoke` is a
  headless self-test — boots the engine, loads the GUI, probes the API through the same port,
  clicks through onboarding to the Apply tab, and captures real screenshots; verified against both
  the dev tree and the **packed** .app.
- **`jobdar serve --gui <dir>`** — serve also hosts a static web-app bundle from the API's own
  origin (GET-only, path-confined, API routes win; unknown routes fall back to `index.html`).
  Works standalone too: export the app for web, point `--gui` at it, open the printed URL.
- **Cold-start restore on serve-backed surfaces**: the app's Apply queue now rehydrates from the
  pipeline file in serve mode as well (previously native-only) — a desktop tester's scored roles
  survive an app restart, same as on the phone.
- An explicit `?serve=<base>` URL now **pins** the app's backend for that load (mode included) —
  a stale persisted Settings entry can no longer point the desktop shell at a dead port.
- **[docs/desktop-beta.md](docs/desktop-beta.md)** — the tester guide: install per-OS (unsigned-build
  caveats), the one-time winc setup, the 30–60-minute session script, and exactly what the report
  does and doesn't contain.

## [1.55.0] — 2026-08-28

**The beta loop: "Would you apply?" + the shareable report.** The thumbs question was reframed from
rating the verdict (which requires understanding bands) to rating the ROLE — the question any
tester can answer — and the session now exports as an analyzable, PII-free artifact. 151 tests green.

### Changed

- **The app's thumbs now ask "Would you apply to this role?"** (👍 I'd apply / 👎 Not for me, EN/ES).
  The backend derives verdict-agreement from the answer per band — an Apply the tester would apply
  to = the eval was right; a Don't they'd apply to anyway = wrong; **Research answers are recorded
  but never scored as agreement** ("I'd apply" doesn't contradict "look closer first"). The raw
  answer and the derived thumb are both kept (`would_apply` column, ledger stays back-compatible),
  so `calibrate --feedback` and the report each get their axis. `POST /eval/feedback` accepts both
  shapes on serve and the on-device backend; the CLI's `jobdar feedback --good|--bad` keeps its
  direct verdict-agreement meaning.

### Added

- **`jobdar report`** — writes the beta report to `data/reports/beta-report-<date>.md` + `.json`:
  funnel aggregates (scanned/prescreened/scored, band distribution, liveness, provenance), the
  would-apply answers per role, the derived agreement rate per band, and an honest-limits footer.
  **No personal data**: no résumé content, no name — only region/level/tuning settings (tested).
- **`GET /report`** on serve (`?format=md` for markdown) + an **"📄 Export beta report"** button on
  the app's Apply tab (web/desktop) that downloads the markdown.

## [1.54.1] — 2026-08-28

### Fixed

- **Eval replies can no longer truncate mid-JSON.** The v2 prompt's per-criterion definitions elicit
  slightly longer evidence text, and the 700-token reply cap cut one real long-JD eval off mid-object
  (`finish_reason: length` → an honest "didn't parse" skip, deterministic under greedy decoding).
  `evalRole` and the Batches path now allow 1024 tokens — matching the native app — so the same
  content arrives uncut. Verified live: the affected role re-scored cleanly.

## [1.54.0] — 2026-08-28

**The feedback funnel opens to the CLI.** The evaluator's calibration path has depended on real
👍/👎 labels since 1.43 — and the ledger sat at zero, because CLI-first users had no way to label a
verdict. 148 tests green.

### Added

- **`jobdar feedback <url | company-or-role> --good|--bad`** — rate a recorded verdict from the
  terminal. Labels land in the local `data/eval_feedback.tsv` (never leaves the machine), each save
  prints the running agreement tally, and at 10+ labels it points at `jobdar calibrate --feedback`.
  Ambiguous text targets list the candidates instead of guessing; unevaluated roles are refused
  honestly (a label describes a verdict, so the verdict must exist). EN/ES.
- **`jobdar calibrate` is finally runnable out of the box.** It fell back to exit 1 forever because
  no calibration fixture ever shipped. Now: `--file` wins, else your own `data/calibration.json`,
  else a **bundled 12-item synthetic starter set** (`test/fixtures/calibration-set.json` — self-
  contained JD+CV pairs covering seniority traps, license gates, transferable bridges, the
  generic-competence trap, and a logistics mismatch), announced honestly as the smoke-check it is.
- **App: a "Re-check listings" button** on the Apply tab (runs 1.53.0's liveness re-check and
  rehydrates, so "no longer posted" pills reflect what the boards actually said).

## [1.53.0] — 2026-08-28

**Dead listings can no longer wear an Apply badge.** The 2026-08-28 audit live-checked all 32
Apply-band rows in the real pipeline: **8 were no longer posted** — including both oldest ones,
carried as green "Apply" for ~80 days. Evaluated rows were never re-checked anywhere. 147 tests
green at this cut.

### Added

- **`jobdar recheck`** — re-verifies that scored listings are still on their boards. Default scope:
  evaluated, un-tracked Apply/Research rows (the ones you act on); `--all` for every scored row,
  `--url` for one. Powered by the provider contract itself: a real JD fetch = **live**; a provider
  HTTP 403/404/410 = **gone** (Workday's CXS API 403s unposted jobs, Greenhouse/iCIMS 404 closed
  ones — verified against 32 real URLs); anything else = **unknown, recorded as nothing** — an
  unreachable board proves nothing (honest-UI rule). Gone rows keep their score and history —
  nothing is deleted — but leave the eval queue and render honestly everywhere: dimmed "gone ✗" in
  the TUI, a "no longer posted" pill in the app (which also stops offering to score them), and a
  yellow summary line. EN/ES, radar progress, `POST /recheck` on serve + the on-device backend.
- **Scan-side liveness for free.** A `jobdar scan` already sees each visited board's full posting
  list — so evaluated/tracked rows on scanned hosts now get a live/gone stamp as a by-product.
  Host-scoped (rows on unvisited boards are untouched, so `--company` scans are safe) and computed
  from the **pre-filter** board list, so a still-posted role your level/region toggles exclude can
  never be marked gone.
- Pipeline columns `listing_state` + `checked` (header-named, older files read fine).

## [1.52.0] — 2026-08-28

**Eval integrity: the measured anti-inflation pass.** A full audit of the real pipeline found the
evaluator handing out false confidence: the 2026-08-19 run put **54% of scored roles in Apply** with
a **17-way tie at 4.8** spanning an email-marketing internship, eight identical admin-support
postings, and a platform-SWE role — against the same technical-PM résumé — while the calibration
loop had **zero labels ever collected**. Every change below was A/B-measured on 50 live real-pipeline
JDs, hand-banded, before shipping (old prompt byte-replicated as the control; full write-up in
[docs/eval-tuning-research.md §8](docs/eval-tuning-research.md)). 148 tests green.

### Changed

- **Eval prompt v2** (a deliberate recalibration event): defines all five criteria (v1 never told
  the model what `logistics`/`education` meant), reserves `"strong"` as strictly as `"none"` (v1's
  one-sided caution let the model rate `strong` reflexively — logistics was `strong` on 46/50 real
  JDs *while being shown no location at all*), shows each rating level exactly once in the JSON
  template (v1's template anchored high with 3× `"strong"`), and floors the transferable-skills
  bridge rule: generic professional strengths are NOT bridges, and never-having-done the role's
  core work caps `experience` at `partial`. Still no few-shot anchors (8a.4b's rejection stands).
  **Measured: bands went 22 Apply / 0 Research / 28 Don't → 5 / 11 / 34 against hand labels of
  5 / 9 / 36; core-label agreement 87% → 90%; the Research band is alive for the first time; the
  genuine matches ROSE (the real PM fits now score 4.4–5.0).** Band thresholds stay 4.0/3.5 — the
  sweep's best alternative wins by one item on 30 labels, inside noise; thresholds move on N≥50–100
  real labels only.
- **The job's location now reaches the model** (pipeline row → provider fallback), wired through
  every entry point (CLI live + batch, serve, app on-device, calibrate) — closing the
  logistics-rated-blind hole.
- **Temperature 0 pinned in code** for eval + pre-confirm on every backend (it was only guaranteed
  by winc's `--eval` serve profile; ollama/llamafile/api evals weren't reproducible).
- **`backend --check` now canaries the REAL eval path** (decomposed engine, gates + clamp +
  grammar-JSON). It used to exercise a separate legacy prompt that could pass while the actual
  eval was broken.

### Removed

- **The legacy holistic eval path** (`parseVerdict`/`EVAL_SYSTEM`/`evaluate` in `lib/inference.mjs`):
  it let the model emit the 0–5 number directly — no gates, no clamp, no PII strip, and a CV that
  defaulted to `'(none provided)'`. A regression test keeps it from coming back.

### Fixed

- **A recorded band can no longer contradict its score.** `eval --save --score 1.0 --band apply`
  used to persist as-is and render identically to an engine verdict. The band now always derives
  from the score; a contradicting explicit band is refused (CLI, serve `/eval/save`, and the
  on-device backend — one shared `bandConflict` rule).
- **The CLI auto-eval was the one entry point that would score with no résumé on file** (the model
  fabricates one and returns a confident, meaningless verdict — serve and the app already refused).
  It now refuses honestly, EN/ES.
- **Verdict provenance**: new `eval_source` pipeline column — `engine` (gated decomposed engine) vs
  `manual` (`--save`, no gates ran) — so a hand-recorded score can't masquerade as an engine verdict.

### Added

- **An honest-distribution warning**: an auto-eval run of 8+ verdicts with ≥60% Apply prints a
  running-hot note pointing at the feedback loop, instead of celebrating silently.
- **A scope line on every eval report footer** (and the app's Apply tab): scores judge the *listing
  text* against your résumé — the employer itself isn't verified.

## [1.51.0] — 2026-08-19

### Changed

- **`jobdar prescreen` runs batched by default.** JD fetches now group into per-host queues:
  within a host, requests stay sequential with the same 800 ms politeness spacing as before, but
  up to 8 host queues run concurrently — a 50-portal sweep finishes roughly an order of magnitude
  faster with identical per-host manners. `--lanes N` tunes the concurrency; `--serial` restores
  the old one-at-a-time sweep. Verdicts also flush to `pipeline.tsv` every 25 completions (via the
  existing batched upsert), so a long sweep populates results while it runs instead of only at the
  end.

## [1.50.0] — 2026-07-16

**Rename-resilience: a moved/renamed checkout now diagnoses and heals itself.** 141 tests green.
Motivated by the Jobdar→Jobfaro folder rename (reverted in 1.63.0), which silently broke the global `jobfaro`/`jf`
commands (the `npm link` symlinks bake the absolute path — as do CocoaPods xcconfigs and
expo-modules-jsi's package-local `.DerivedData`).

- **`jobfaro doctor` checks the global command wiring** (POSIX; npm's Windows shims aren't
  symlinks): finds `jobfaro`/`jf` on PATH and verifies they resolve into *this* checkout.
  Four honest states — ok, not installed (optional, with the `npm link` tip), **broken link**
  (names the stale target + the fix), and points-at-a-different-install. Warn-only, never fails
  the check. EN/ES. Verified live by re-breaking the link the way the rename did.
- **`scripts/after-move.sh`** — one command that refreshes everything baking the old path:
  re-runs `npm link` (after dropping stale `jobfaro`/`jobdar` globals), purges `.DerivedData`
  caches under the package trees, removes `Pods/` + `Podfile.lock` and re-runs
  `LANG=en_US.UTF-8 pod install` (with honest skips when CocoaPods or `node_modules` are
  absent), then finishes with `doctor`. Verified live end-to-end, including the pods rebuild.
- docs: troubleshooting table covers the after-a-move symptom + fix.

## [1.49.2] — 2026-07-16

**TestFlight build prep — everything short of Sam's logins.** 140 tests green.

- **install.sh:** plain `DIR=` now overrides the target too (`JOBFARO_DIR` still wins; found live when
  the E2E test's `DIR=` was silently ignored) — override verified live; usage documented in the header.
- **Real icon set** (replacing the Expo template defaults): a radar-beacon "faro" in the app's own
  palette — navy field, cyan rings, bright sweep with fading trail, green blip — generated for all
  surfaces (App Store 1024, splash, Android adaptive fg/bg/monochrome, favicon). Splash background
  switched `#ffffff` → `#0b1220` to match. Placeholder-quality by design; swap anytime.
- **Release configuration verified locally** before any EAS spend: `expo run:ios --configuration
  Release` compiles, embeds the Hermes bundle, installs, and boots in the sim — with prior user state
  restored across the Debug→Release binary swap (and a real on-device `.docx` résumé parse in it).
- Fixed en route: the local directory rename (~/Claude/Jobdar → ~/Claude/Jobfaro) had left stale
  absolute paths baked into CocoaPods' generated xcconfigs/Local Podspecs → Release's hermesc step
  pointed at the dead path. Full `Pods/` regen fixed it (same class of bug as the expo-modules-jsi
  package-local cache — generated-file absolute paths don't survive directory moves).
- `eas-cli` installed globally; RELEASING.md gained the exact four-command TestFlight sequence
  (`eas login` → `eas init` → `eas build -p ios --profile production` → `eas submit -p ios --latest`).

## [1.49.1] — 2026-07-16

**Docs-flush patch after the rename.** Getting-started (EN/ES) now teaches the `jf` alias right after
install; `install.sh`'s closing tip mentions both commands; RELEASING's npm-availability claim now
carries the date it was actually verified for *jobfaro* (2026-07-16 — the old date belonged to the old
name); ROADMAP L6 lists `eas init` (the pre-rename EAS projectId was removed). GitHub repo metadata
refreshed: description (Jobfaro wording, `jf` mention, fully-local iOS) + 9 topics.

## [1.49.0] — 2026-07-16

**RENAMED: Jobdar → Jobfaro** ("faro" = lighthouse — a fitting beacon for a bilingual job radar; all
domains available). Pre-TestFlight timing on purpose: nothing was published under the old name, so this
is a clean break with zero user migration. App `@jobfaro/app` **1.18.0**; 140 tests green.
**Reverted in 1.63.0 (2026-09-25)** — every identifier below went back to `jobdar`; see that entry.

- Everything user-visible and every identifier: package `jobfaro` (npm name verified available), bin
  `bin/jobfaro`, **NEW `jf` alias** (`jf scan`, `jf eval …` — same binary), slash command `/jobfaro`,
  packages `@jobfaro/engine` + `@jobfaro/app`, app name/slug/scheme `jobfaro` (deep links `jobfaro://`),
  **bundle ID `com.jobfaro.app`** (iOS + Android), data home `~/.jobfaro`, env vars `JOBFARO_*`,
  storage keys `jobfaro-*`, GitHub repo **samdotson61/jobfaro-app** (old URLs redirect).
- Deliberately unchanged: the `winc-jobdar` branch name in winc.cpp (an internal dev-dependency label,
  not user-facing) and `USAJOBS_*` keys (the provider's name). Git history keeps the old name.
- The stale Expo/EAS projectId (bound to the old slug) was removed — run `eas init` once to mint the
  Jobfaro project before the first TestFlight build.

## [1.48.1] — 2026-07-10

**Fix: a dead job link no longer dumps a stack trace.** Boards expire postings fast (two of this
week's pipeline URLs died within hours of each other), and `jobdar tailor <query>` hitting one crashed
with a raw `Error: HTTP 404` + stack — the opposite of honest, friendly failure. **140 tests** (+1).

- New shared `lib/commands/_jd.mjs` `resolveJdSafe()` — tailor and outreach `--draft` (URL, pipeline
  row, and local-file paths all) now print one clean bilingual line instead: *"Couldn't fetch that
  posting (HTTP 404) — the listing may have closed. Open {url} in a browser to check."* — and exit
  nonzero without a stack. (`bin/jobdar`'s global handler still stack-dumps genuinely unexpected
  errors; a closed listing just isn't one.)
- **Tailor now hands you a way forward:** the matcher keeps *every* row your query hit
  (`findRoleMatches`, exported + tested), so when the first match's posting is gone it lists up to
  three other matching roles with ready-to-run `jobdar tailor --url …` lines.
- `eval` was already safe (its guidance/auto paths catch fetch errors) — verified, unchanged.
- Bonus fix caught by the verification: **`outreach --draft <url|company>` (the documented form) never
  worked** — the value-less `--draft` flag ate the target as its value, so the command answered "name
  a role" no matter what you passed. It now honors a string-valued `--draft` as the target, the same
  pattern `eval --auto <url>` uses.

## [1.48.0] — 2026-07-09

**The radar sweep everywhere + batch eval — Jobdar should feel fun, not like a chore.** Every
long-running CLI verb now animates the 📡 radar; `jobdar eval --next N` batch-scores the queue; and
every eval ends by saying where your jobs report is. CLI-only (app untouched at `1.17.0`); **139
tests** (+4). Fun is now a written product principle (ROADMAP Phase 10) that the app inherits:
delight from motion and personality, never from claiming progress that didn't happen.

- **📡 Radar on every long verb** — `scan` (tick per portal, tally = "{n} on the radar"), `prescreen`
  (previously a silent multi-minute loop — now ranked/screened counts live), `eval` live + Batches
  prep, `calibrate` (✓/≠ agreement as it lands). Open-ended waits — `tailor`, `outreach --draft`,
  Batches polling, the Playwright PDF render — get the **indeterminate sweep**: a bouncing blip with
  true elapsed time, because a percent nobody measured would be a lie.

- **`jobdar eval --next 5 | 10 | 15`** — a numeric `--next` auto-scores that many roles off the
  prescreen-ranked pending queue (any number works, hard-**capped at 50** per run with an honest
  capping note: "Capping this run at 50 roles (you asked for {n})"). Bare `--next` (no number) keeps
  its exact guidance meaning — the AI-CLI model loop in `modes/eval.md` is untouched. Composes with
  the existing auto flags (`--confirm`, `--escalate`, `--include-screened`, `--limit`, `--transferable`).
- **The engine: `lib/progress.mjs`** (zero dependencies) — one controller, two honest modes:
  determinate bars (caller-defined tallies that appear only once their count is > 0, an ETA measured
  from the real pace, the item in flight) and the indeterminate sweep (elapsed only). Hard width
  budget — segments append only when they fit whole; only the label truncates (verified ≤80 cols under
  a live PTY). TTY-only by construction: pipes/CI keep the plain per-item lines. Persistent ✓ lines
  print above the live bar via `radar.log`.
- **The report footer — after every eval, both languages:** where the jobs report lives
  (`data/pipeline.tsv` in the active jobdar home), how to view it (`jobdar tracker` · `jobdar tui` ·
  `jobdar dashboard`), and — only while roles remain pending — the quick batch sizes
  (`--next 5 · 10 · 15`, up to 50) with the real pending count. Printed on the model `--save` path,
  the live auto loop, and the Batches path alike.
- Backend-down guidance now also offers `jobdar backend --install` (not just `--check`) — the
  first-time user's actual next step.
- Live-verified against winc/qwen3.5-4b on a sandboxed `JOBDAR_HOME` (real 5,036-row pipeline copy):
  real verdicts with pay bands, honest ✗ ticks on dead June-era JD links, the `--next 99` capping
  note, and Spanish footer parity.

## [1.47.1] — 2026-07-09

**Docs + install truth pass — a layman can now actually install it.** No runtime behavior change (one
string: the scanner User-Agent). Full-state audit first: local == `origin/main` == `987487f`, 135/135
tests green, version lockstep verified across all manifests.

- **Every install path pointed at a GitHub org that doesn't exist.** `getjobdar` (the ROADMAP Step 0.2
  placeholder) was never created, so the one-command installers (`install.sh` / `install.ps1`), the
  getting-started guides (EN/ES), `package.json` repository/homepage/bugs, the plugin + marketplace
  manifests, and the scanner User-Agent all 404'd. Everything now points at the real public repo,
  **`samdotson61/jobdar-app`** — cloneable today. The branded-org call for 1.0 stays Sam's (RELEASING.md
  now carries a "GitHub home" decision note with the one-pass URL-sweep grep).
- **README (EN/ES) no longer leads with an install that 404s.** `npm i -g jobdar` isn't published yet —
  the README now leads with the working installer one-liner + clone path and marks npm as arriving with
  the 1.0 publish.
- **README (EN/ES): "Two surfaces" → "Three surfaces."** The iPhone app — fully on-device since 1.47,
  **TestFlight beta next, the easiest way to try Jobdar** — now sits between the CLI (available now) and
  the web app (later, jobdar.ai). The stale pre-1.0 "Next steps" section (it still described the Phase
  0–6 MVP cut line) is replaced with the real remaining list: TestFlight L6 → npm publish + closed beta →
  feedback recalibration → jobdar.ai + Android.
- **Getting-started (EN/ES) now answers "where does the model come from?"** New model-paths block under
  the eval step — `jobdar backend --install` (free, private, on-device; `--check` verifies) or your AI
  CLI's `/jobdar` slash commands — plus the app-beta pointer up top; troubleshooting gains a
  model-missing row.
- **Stale claims corrected to v1.47 truth:** ROADMAP banner (said "Next build phase: Phase 8d", was
  dated 2026-06-12, and overclaimed "seven providers, all live-verified" — it's six live-verified + the
  opt-in USAJobs pending a key) and known-gaps (a phone no longer needs a reachable serve; native
  persists via the file store, not AsyncStorage); `apps/README.md` (claimed "no on-device model yet" and
  blamed Expo Go on SDK version — the real constraint is llama.rn needs a dev build);
  `docs/phase9-architecture.md` known-gaps (native off serve since 1.47);
  `docs/troubleshooting.md` ("no server-side profile write yet" — `POST /profile` shipped 1.41);
  RELEASING.md non-blockers (onboarding + persistence long shipped). CLAUDE.md status line now carries
  Phase 10 L0–L5 + app `1.17.0`.

## [1.47.0] — 2026-07-08

**Phase 10 L1–L5: the app runs FULLY LOCAL on the phone — no Mac, no serve.** App `@jobdar/app`
**1.17.0**; CLI tests **135**. Native now defaults to the ON-DEVICE backend; web stays serve-backed;
a Settings screen flips either way (persisted).

- **L1 — local backend.** `src/local/backend.ts` implements the serve endpoint surface (health, profile,
  cv, import/upload, scan, prescreen, search/parse, evaluate, eval/save, eval/feedback, tailor,
  outreach/draft, outreach/log) with the SAME response shapes, so `store.ts` is untouched; `src/serve.ts`
  routes by backend mode. Storage (`src/local/files.ts`) uses CLI-identical formats (pipeline/feedback/
  outreach TSV, cv.md, profile JSON) — a future phone⇄Mac export is a file copy.
- **CLI-side pure splits (no behavior change, tests green):** `lib/pipeline_pure.mjs` +
  `lib/outreach_pure.mjs` (fs shells re-export), `providers/_creds.mjs` (usajobs reads creds through an
  injectable seam — provider graph is now fs-free; bin/jobdar + scan.mjs wire the config source),
  `packages/engine` exports pipeline logic, outreach rules/drafting, providers, and a generated
  `seed.mjs` employer catalog (`scripts/gen-seed.mjs`, parity-tested).
- **L2 — native scanning/prescreen:** engine providers fetch boards directly (no CORS on native),
  seed portals by region, pool 4 (phone radios), same level/region filters + gates + expired-JD flooring.
- **L3 — model manager (Settings):** confirm-gated resumable GGUF download from the same unsloth/HF
  registry winc uses; RAM-tiered recommendation (4b ≥7GB RAM, 2b below); delete; backend chooser with
  the Mac-serve connect fields (URL + bearer token — the TestFlight companion mode).
- **L4 — model verbs on-device:** evaluate/tailor/outreach-draft via llama.rn with the winc eval profile
  (greedy + grammar-JSON); model-missing → honest banner linking Settings (search still works). Honest
  limits: intent parse falls back to deterministic keywords on-device (model parse is a later slice);
  `/discover` returns an honest not-available; the on-device calibration matrix re-run needs real
  hardware (TestFlight).
- **L5 — résumé parsing on-device:** docx via fflate + txt/md direct; PDF gets the honest "export as
  .docx/.txt" error (no pdftotext on iOS).
- Metro: playwright (the CLI-only iCIMS `--playwright` fallback) stubbed to an empty module; llama.rn
  is kept out of the WEB bundle via platform-split `llm.native.ts`/`llm.web.ts` (verified: no initLlama
  in the exported web JS).
- TestFlight: eas.json profiles already present; remaining steps are account-bound (App Store Connect
  record, `eas login`, icon) — see ROADMAP Phase 10 L6 + ~/Documents/Jobdar-Beta.md.

## [1.46.0] — 2026-07-08

**Phase 10 kickoff: fully-local iPhone — L0 spike PASSED (GO).** Direction locked by Sam: fully-local
iOS first (no Mac, no serve), then the web app / jobdar.ai, then Android via the same stack. App
`@jobdar/app` **1.16.0**; CLI unchanged at runtime (version lockstep only). Plan: `~/Documents/Jobdar-Beta.md`
+ ROADMAP Phase 10.

- **L0 spike (go/no-go): PASSED.** llama.rn 0.12.5 (config plugin + expo-build-properties) in a dev
  build on the iPhone 14 sim, loading the **same `Qwen3.5-4B-Q4_K_M.gguf` winc serves**, running the
  REAL engine eval (`prepEval` prompt + `EVAL_JSON_SCHEMA` via `response_format: json_schema` + greedy +
  `buildVerdict`): **on-device `apply · 4.1/5 · clamped:false` vs winc reference `apply · 4.5/5`** —
  same band, same clamp; the 0.4 delta is one sub-rating step from chat-template/llama.cpp-build
  differences (both greedy → systematic, not noise). Init 8.7s for the 2.4GB model; generation 63.7s
  on **simulator CPU** (no Metal in the sim — device numbers TBD on hardware).
- New dev-only spike route `app/spike.tsx` (`jobdar://spike`, not linked from tabs) — reusable for
  on-device parity checks on real hardware.
- Native scaffolding: `ios/`/`android/` gitignored (Expo CNG — regenerated by prebuild); llama.rn ships
  a prebuilt xcframework (no llama.cpp source builds). ExternalLink typed-routes cast fixed.
- Next slices (ROADMAP Phase 10): L1 local backend dispatcher + Store port → L2 native scanning →
  L3 model manager (download UX, RAM-tiered 4b/2b) → L4 model verbs + on-device calibration →
  L5 JS docparse → TestFlight.

## [1.45.0] — 2026-07-06

**Web–native parity + gap-plugging** — the web app and the native app now behave identically, and the
documented known-gaps list is brought up to what's actually true. App `@jobdar/app` **1.15.0**.

- **Native persistence (AsyncStorage).** State now persists on BOTH platforms: web keeps synchronous
  `localStorage` (same key — existing users keep their state, no hydration flash), native uses
  `@react-native-async-storage/async-storage` (was a no-op → native lost everything on restart). Same
  blank-first-boot / saved-after-first-use contract everywhere.
- **Native résumé upload.** The picked file's bytes are read per-platform — web: `fetch(blob:)` →
  `btoa` (unchanged); native: the SDK-56 `expo-file-system` `File.base64()` API (`fetch(file://)` is
  unreliable on native). Same `POST /import/upload` path and behavior on both.
- **Backend-down banner.** When `jobdar serve` is unreachable the Search tab (and onboarding) show an
  honest banner with the command to run and a one-tap **Retry** — a browser/native app cannot start a
  local process itself, so it says so instead of failing silently.
- **List pagination.** The Search list renders in pages of 30 with "Show more (N remaining)" — a
  several-hundred-row pipeline no longer renders in one go; any query/sort/filter change resets to page 1.
- **Honest signal labels.** Prescreen chips renamed from verdict-language to signal-language:
  "Likely fit" → **"Strong signals"**, "Worth a look" → **"Some signals"** (ES: "Señales fuertes" /
  "Algunas señales") — prescreen is keyword overlap + freshness; "fit" is the eval's word.
- **Known-gaps docs made true.** ROADMAP + phase9-architecture gap lists updated: onboarding /
  `POST /profile` / doctor-poppler / USAJobs / native persistence marked shipped; remaining honest gaps
  (per-device state, physical-phone serve URL, poppler host dep, keyless discovery scope, bimodal
  evaluator pending labeled data, 1.0 human decisions) restated as of 1.45.

## [1.44.0] — 2026-07-02

**Immigration-sponsorship toggle** — for the users Jobdar is built for (international students, new
Americans, workforce entrants). App `@jobdar/app` **1.14.0**; `test-all.mjs` **133**.

- **"Need visa sponsorship" toggle** (Search tab + onboarding, EN/ES). A personal status only the user
  can assert — never inferred from a résumé. Honest three-stance design because **most JDs are silent**:
  - toggle ON + JD explicitly refuses ("without sponsorship now or in the future", "unable to sponsor",
    "must be a U.S. citizen") → **screened out with the JD line quoted** (kind: `sponsorship`), same
    honesty contract as years/clearance/credential gates; the eval clamp hard-gates it too;
  - JD explicitly **offers** ("visa sponsorship available", "we sponsor H-1B") → a green **"✓ Sponsors
    visa"** indicator on the role card (positive channel — never a point-costing flag);
  - JD silent → untouched, no stance claimed either way.
  Toggle OFF keeps the old behavior (an explicit "no" is a soft flag — Jobdar can't know your status).
- **Engine:** `extractSponsorship` now three-stance (`no`/`sponsors`/`unknown`, negative wins, `flagged`
  kept for back-compat); `screenDecision` gates on `needs_sponsorship`; new profile default
  `needs_sponsorship: false`; serve `/prescreen` + `/evaluate` accept `needsSponsorship`; `POST/GET
  /profile` persist/return it; new pipeline column **`notes`** (positive JD-stated indicators, currently
  `sponsors-visa`; display-only, never a screen input; legacy files parse fine).
- **Fix:** CLI `jobdar prescreen` now passes the role **title** into the gate (`prescreenRole`), so the
  hard-identity field gate (accountant/nurse/attorney titles) fires on the CLI path like it already did
  via serve — it silently never fired on the CLI before.

## [1.43.0] — 2026-07-02

**Recommendations delivery** — closing out the eval-evaluation work: a real feedback loop, batch scoring,
a new coverage provider, and npm ship-prep. App `@jobdar/app` **1.13.0**; `test-all.mjs` **130** (+ a
`feedbackStats` unit test, a USAJobs fixture test, and a serve `/eval/feedback` round-trip in the
subprocess test).

- **Eval-feedback loop → labeled set → recalibration.** A 👍/👎 on any Apply verdict is a human label:
  the app persists it and `POST /eval/feedback` appends `(url, company, role, score, band, thumb, date)`
  to the local, gitignored `data/eval_feedback.tsv` (de-duped by url — you can change your mind). New
  `jobdar calibrate --feedback` reports the evaluator's real agreement rate + the list of roles it got
  wrong, **with no backend needed**. This is the data path to recalibrating the bimodal band thresholds
  *from evidence* instead of guessing them. New `lib/feedback.mjs`; serve `POST`/`GET /eval/feedback`.
- **Batch Apply scoring.** A "⚡ Score top N matches" button in the Apply tab evaluates the top relevant
  unscored roles with a bounded concurrency pool (3) so winc stays responsive; results land as they
  finish. Store `scoreTopN(n)` + a `scoring` flag. No more tapping every card.
- **USAJobs provider (opt-in, BYO free key).** A seventh scanner — the U.S. federal jobs aggregator, a
  large, public, entry-friendly source covering thousands of agencies in one endpoint. Needs a **free**
  key from developer.usajobs.gov + the registered email (User-Agent), both in the gitignored
  `data/credentials.env`; **dormant without a key** so it never breaks a scan. A "portal" is a saved
  search (`data.usajobs.gov/api/search?Keyword=…&LocationName=…`). New `providers/usajobs.mjs`,
  `loadUsaJobsCreds()` / `loadCredential()` in `lib/config.mjs`. **Not live-verified in-repo** (requires a
  real key) — the pure parse/map/assemble helpers are fixture-tested; the network path needs a live key.
- **npm ship-prep.** `prepublishOnly` gates publish on a green suite; `npm pack --dry-run` audited clean
  (95 files, no personal data — `eval_feedback.tsv` / `credentials.env` are under the ignored `data/*`).
  New `RELEASING.md` checklist. Confirmed the unscoped npm name `jobdar` is **available**. Flagged the
  human-only calls (claim-name-vs-scope, closed-beta timing, license) for Sam.

## [1.42.0] — 2026-06-16

**Eval-calibration pass** — from an honest evaluation of the scorer against a cross-persona matrix (PM /
SWE / analyst résumés × PM / ML-eng / marketing / VP roles). App `@jobdar/app` **1.12.0**; `test-all.mjs`
**128** (clamp/granularity tests updated).
- **5-level ratings** (`strong/good/partial/weak/none` = 1/.75/.5/.25/0, was 3-level). The extra steps
  smooth the score lattice so a genuine early-career fit can land in the **Research band (3.5–3.9)** instead
  of clustering at Apply/Don't. Back-compat: strong/partial/none keep their old values.
- **The clamp no longer cliffs on years.** A "X+ years" shortfall shapes the score (via the experience
  sub-criterion) but never force-clamps to Don't — transferable or not — since the prescreen ceiling already
  screens egregious over-reach. Genuine hard blockers (license / cert / clearance / excluded-degree /
  hard-identity field) still clamp. (Verified live: a 2-yr engineer vs a 3–6-yr role is now `clamped:false`,
  not force-zeroed.)
- **Prompt reserves `none`** for zero relevant signal (not merely below-target).
- **App defaults transferable-skills ON** — the users (new grads / career-changers) are exactly who need
  adjacent-skill credit.
- **`/evaluate` guards an empty JD** (added earlier this cycle) — an unfetchable listing returns an honest
  "couldn't assess" instead of a résumé-blind false Apply.
- **`jobdar calibrate` gained a score-distribution report** (Apply/Research/Don't population — surfaces a
  bimodal evaluator at a glance) and **per-item `cv`** so one calibration set can cover multiple personas.

  *Honest finding:* these fix the code-side calibration (the lattice can now reach Research, the clamp
  doesn't cliff), and discrimination is correct (right persona → right role; over-level rejected). But on a
  small live matrix the distribution is still bimodal — the model (qwen3.5-4b) still rates confidently at the
  extremes and over-uses `none`. Truly reviving the Research band needs a **labeled calibration set** (the
  `calibrate` distribution report + per-item cv + a future thumbs-up/down feedback loop are the enablers) —
  it can't be fixed by guessing thresholds.

## [1.41.0] — 2026-06-16

**Onboarding + profile persistence + a doctor check** (closes three documented gaps). App `@jobdar/app`
**1.11.0**; `test-all.mjs` **128** (+ POST /profile + doctor coverage).
- **First-run onboarding screen.** On a true first boot the app shows a welcome → upload-résumé (or set
  region/level/salary manually, or "continue as <name>" if a saved CLI profile exists) → start searching.
  Persisted `onboarded` flag so it shows once; the blank Search tab is no longer the bare entry point.
- **`POST /profile`** (serve) — saves the chosen identity (name, target_regions/levels/salary,
  transferable, language) to `config/profile.yml` (merge + atomic-write; **never** the API key or
  inference_url). The app calls it after a résumé upload, so an uploaded identity is durable across
  devices/cleared browser storage, and onboarding can offer "continue as <name>".
- **`jobdar doctor` now checks résumé-import tools** — detects `unzip` (.docx) and `pdftotext`/poppler
  (.pdf) and prints the exact install command when poppler is missing (the previously-undetected PDF-upload
  prerequisite).
- **`/evaluate` guards an empty JD** — a role whose description can't be fetched (expired / JS-rendered) no
  longer gets a confident résumé-blind score; it returns an honest "couldn't assess" (mirrors prescreen
  flooring expired listings). Found during a cross-persona matching validation (PM / SWE / analyst résumés
  vs PM / ML-eng / marketing / VP roles): the engine correctly tops each persona's appropriate role and
  rejects mismatches + the over-level VP role — but an unfetchable role's empty JD had scored a false Apply.

## [1.40.1] — 2026-06-16

**Docs — known gaps & limitations documented.** Marked and elaborated the current known gaps so they aren't
mistaken for bugs: a consolidated **"Known gaps & current limitations"** section in `ROADMAP.md` (and an
elaborated app-side version in `docs/phase9-architecture.md`), the **poppler/`pdftotext` prerequisite** for
PDF résumé upload/import in `docs/getting-started.md` + `docs/troubleshooting.md`, plus troubleshooting rows
for "couldn't read that file" and the blank-on-first-boot/browser-local-persistence behavior. Covers: no
onboarding screen yet; app profile persistence is browser-local (no `POST /profile`); PDF needs poppler;
discovery is keyless ATS-probing (aggregator/USAJobs = future Pro); 1.0 ship items (npm publish + closed
beta) still open. Docs only — no code change. (CLI banner also caught up from a 1.39.0→1.40.0 drift.)

## [1.40.0] — 2026-06-16

**State persists after first use (still blank on a true first boot).** The blank-start app was session-only
— a reload always returned to empty. Now the app's own state (profile, résumé text + file name, salary,
region/level choices, intent, results, verdicts, drafts, outreach ledger) is persisted to the browser via
zustand's `persist` middleware. A genuine **first boot has no stored key → blank**; once the user uploads a
résumé or makes a selection, it's saved and **restored on the next load**. Only durable user state is
persisted — transient runtime flags (serve-up, busy, progress) are not. App `@jobdar/app` **1.10.0**.

## [1.39.0] — 2026-06-16

**Blank-start app + target-salary selector.** App `@jobdar/app` **1.9.0**; `test-all.mjs` **128**.
- **The app no longer seeds any user identity on load.** It previously hydrated the local `config/profile.yml`
  (name/region/level) and `data/cv.md`, so it opened as "Sam Dotson." Now it starts **blank** — no name, no
  region/level selected, no résumé, no roles — and `hydrate()` only checks that serve is reachable. The
  profile is filled solely by an uploaded résumé or the user's own choices. (A real onboarding screen comes
  before any public release; this is the interim blank slate.)
- **The app holds its own state and sends it to serve.** Prescreen/evaluate now receive the app's résumé and
  target salary, so results reflect the user — not the server's saved `cv.md`/config. A blank search defaults
  to nationwide / all-levels rather than the saved config.
- **Target-salary selector** (Any / $40k / $60k / $80k / $100k / $120k) — a new `salary` profile field threaded
  into prescreen + evaluate (nudges rank + the pay band via the existing `target_salary` weighting).
- Empty Search list now shows a prompt instead of "—".

## [1.38.0] — 2026-06-16

**Uploading a résumé now updates the profile, not just the cv.** Previously an upload set the résumé text
but left the displayed identity unchanged — so after uploading "Alex Rivera" the app still showed jobs for
"Sam Dotson." Now `POST /import/upload` also extracts identity fields (name, location, level) via the
backend and returns them, and the app **seeds the profile from the résumé**: the name always updates; the
**region** (derived from the résumé's location via new `regionForLocation`) and **level** update too — but
only when the user hasn't manually chosen them, so a chip the user toggled always wins. If the résumé moves
the region/level, the search re-scans for the new scope; either way the roles are re-fit to the new résumé.
App `@jobdar/app` **1.8.0**; `test-all.mjs` **128**. (Profile changes are session-scoped — a reload re-reads
the saved `config/profile.yml`; persisting an uploaded identity back to config is a future option.)

## [1.37.0] — 2026-06-16

**Résumé upload actually handles .docx and .pdf.** The app previously read uploads as text and rejected
anything binary ("Paste your text or use a .txt"). Now the GUI reads the picked file's bytes and serve
parses them with the real `docparse` extractor. App `@jobdar/app` **1.7.0**.
- **New serve `POST /import/upload {name, base64}`** — writes the bytes to the confined `data/uploads/` dir
  (sanitized name), runs `importDocument` (docx via `unzip`, pdf via `pdftotext`, txt/md direct), persists
  the extracted text as the active résumé, and returns it. A file it can't read returns an honest error
  (e.g. a scanned/image PDF → "couldn't read that file").
- **App upload rewired:** the Search tab's Upload button now reads the file → base64 → `/import/upload` →
  shows "✓ <filename>" green and re-ranks the list against the new résumé. (PDF needs `pdftotext`/poppler on
  the serve host; `.docx` needs `unzip` — both standard.)

## [1.36.1] — 2026-06-16

**Honest résumé status (no fake "loaded").** The Search tab showed a green "✓ Résumé loaded" whenever any
résumé existed on disk — even if the user hadn't loaded one this session. Now the green ✓ + file name shows
**only for a résumé the user actually uploaded this session**; a pre-existing saved résumé is disclosed
neutrally ("Using your saved résumé"); and when there's genuinely none it prompts to upload. App **1.6.1**.

## [1.36.0] — 2026-06-16

**Search-tab refinements.** App `@jobdar/app` **1.6.0**; `test-all.mjs` **127** (+1 regionPriority test).
- **The 0–100 score is gone from the Search tab** — each role shows only its **fit indicator** (Likely
  fit / Worth a look / Skip). The numeric score is reserved for the evaluation (Apply) stage; the prescreen
  score is still computed internally (it drives the fit tier + a hidden ranking tiebreak). The "Score" sort
  is relabeled **"Best match."**
- **Region selection now changes priority by timezone.** New `regionPriority` (engine) ranks roles
  physically in the selected region first, then timezone-aligned roles, and **deprioritizes remote roles
  anchored outside the region's timezone** — e.g. a "Columbus, OH (remote)" Machine-Learning role no longer
  floats to the top when **West** is selected. (It's a re-rank, not a cut — remote roles stay reachable.)
- **The uploaded résumé file name is shown in green** under the Upload button (e.g. "✓ Jen_Doe_Resume.pdf")
  instead of the previous uninformative "Résumé loaded" text. `loadResume` now records the file name (it no
  longer mis-assigns it to the candidate's profile name).

## [1.35.1] — 2026-06-16

**Search speed.** Finding jobs was slow; the dominant cost was the scan re-fetching every company board.
- **`/prescreen` fetches JDs concurrently** (pool of 8) and writes the pipeline **once** per batch
  (`upsertPrescreenMany`) instead of a 200 ms-paced one-at-a-time fetch + a full-file rewrite per row — a
  batch dropped from ~7 s to ~1 s.
- **`/scan` parallelism 4→12 + a 12 s per-portal timeout** so one slow board can't stall a wave — a 50-board
  scan dropped from ~58 s to ~15 s.
- **Refining the search no longer re-scans.** The scan (the slow part) now runs only when the **scope**
  (region/level) changes or the pipeline is empty; editing the intent just re-ranks + prescreens the
  already-discovered roles. Scan results also render immediately (relevance-ranked) before prescreen enriches.
- **Smoother progress.** The "Find matching roles" bar now advances continuously (a 250 ms ticker, monotonic)
  between server round-trips instead of jumping per batch. App `@jobdar/app` **1.5.1**.

## [1.35.0] — 2026-06-16

**Phases 9.3+/9.4 — tunable search, BM25-lite relevance, and intelligent company discovery.** Builds on
the LinkedIn/Indeed retrieve-then-rank methodology, adapted to local-first + winc. Lands as `@jobdar/app`
**1.5.0**; `test-all.mjs` **126** (+2 discovery tests).

### Tunable controls (Search tab)
- **Selectable regions** (Midwest/Northeast/Southeast/Southwest/West/Nationwide) and **adjustable level**
  (entry/mid/senior) as multi-select chips. They filter the visible list **live** (same `levelDecision` +
  `locationMatches` the scan uses) and the next "Find matching roles" **re-scans** the new scope.
- **Résumé re-upload now changes results:** the upload re-prescreens the relevant roles against the new
  résumé (new `rescore` path; serve `/prescreen {rescore:true}` re-scores already-scored rows).

### Relevance tuning
- `relevanceScore` is now **BM25-lite**: a title-phrase match dominates, keyword hits weigh by specificity
  (longer ≈ rarer, a cheap IDF proxy), and matching multiple distinct intent terms earns a coverage bonus —
  so a real "Product Manager" clearly outranks a generic "Manager, Workforce Management."

### Intelligent discovery — `lib/discover.mjs` + serve `POST /discover`
- The local model **suggests real employers** for the intent + region; Jobdar deterministically probes their
  **Greenhouse/Lever/Ashby** slug patterns and keeps **only boards that actually return jobs** (live-verified
  via the real provider fetch — a hallucinated company simply never resolves). Verified boards are added to
  the portal seed (`savePortals`) and scanned. Keyless, local, privacy-preserving — no crawler, no API key.
- App: a **"Discover more companies (winc)"** button runs discovery + ranks the newcomers, with the same
  progress bar. (An opt-in aggregator/USAJobs provider can plug into this same seam later as a Pro feature.)

## [1.34.0] — 2026-06-16

**Phase 9.3 — intent-driven search.** The Search tab now leads with *"Tell us what you're looking for"*
instead of a résumé box, and uses winc + the scanner to find and rank matching roles. Lands as
`@jobdar/app` **1.4.0**; `test-all.mjs` **124** (+2 search tests; serve test covers `/search/parse`).

- **New `lib/search.mjs`** (re-exported via `@jobdar/engine`): `parseIntent` turns the free-text request
  into `{titles, keywords, exclude, level?, regions?}` with **one winc call** (expands "PM" → product
  manager / product owner / program manager / associate PM …), degrading to a deterministic keyword parse
  when winc is down — search never 503s. `relevanceScore`/`expandQueryTerms` are pure + instant.
- **`serve`:** new `POST /search/parse {intent}`; `POST /prescreen` accepts parsed `terms` and spends its
  limited budget on the **intent-relevant** roles first (and skips roles the intent excludes).
- **App (`apps/jobdar`):**
  - The top of Search is now a *"Tell us what you're looking for…"* field + an **Upload résumé** button
    (the editable résumé box and the **Refresh** button are removed).
  - **Progress on "Find matching roles":** the button fills 0→100% as the staged search runs (parse intent
    → scan → prescreen in batches). It **validates incrementally** — re-running the same intent skips the
    scan and only prescreens what's left, and a changed intent re-ranks the list instantly client-side.
  - **More relevant, fewer irrelevant:** the list is ranked by relevance to the intent and roles that don't
    match it are cut from the Search tab (an explicit "Likely fit" is always kept); the uploaded résumé is
    persisted to serve so it sharpens ranking and enables scoring.

## [1.33.0] — 2026-06-16

**Security + correctness hardening pass** (from a full multi-agent bug audit of the 9.x surface). The
`serve` HTTP façade and a handful of pure-logic gates got fixed; `test-all.mjs` **122** (+6 regression
tests; the serve subprocess test now also covers the security fixes). App lands as **`@jobdar/app` 1.3.0**.

### Security — `lib/commands/serve.mjs`
- **`POST /import` is now path-confined.** It passed the request-body `file` straight to `readFileSync`,
  so any reachable local file (`~/.ssh/id_rsa`, `~/.aws/credentials`, …) could be read over HTTP. It now
  rejects (403) any path outside the jobdar data home.
- **CORS no longer reflects arbitrary Origins.** The Origin is echoed only for private/loopback/LAN hosts,
  so a public website the user has open can't read `/cv·/profile·/pipeline` cross-origin on the default
  loopback bind. (The header comment claimed this was already the case — now it actually is.)
- **`POST /tracker/set` validates the status** through `resolveState` (mirrors the CLI). An arbitrary
  status could demote a row to `scanned` → eligible for prune **deletion** of an applied/interviewing role.
- **`POST /eval/save` requires a finite numeric score**, and `readBody` caps the body (2 MB) + settles on
  a mid-stream abort (no OOM / hung request).
- **New `POST /cv`** persists the GUI's résumé to `data/cv.md`, and `/tailor`·`/outreach/draft` accept an
  in-band `cv` — so scan/prescreen/eval all judge against the résumé the user actually uploaded.
- SSRF: `assertAllowedUrl` (`lib/http.mjs`) now refuses IP-literal loopback/private/link-local + cloud
  metadata hosts even when a provider's allowlist matches (closes the JSON-LD same-host SSRF).

### Correctness
- **prescreen:** a "N years experience **preferred**/a plus/ideally" ask no longer hard-screens an
  applicable entry/mid role (soft-context aware, like the credential gate); bare "Controller" titles
  (Quality/Document/Air-Traffic) are no longer mis-gated as accounting (now `financial controller`/
  `comptroller`); a leading "CPA preferred" no longer masks a later "active CPA license **required**".
- **regions:** "Washington, DC" files to the Northeast (was Washington-state/West); two-letter words that
  double as state codes (`ONSITE OR HYBRID`, `IN-PERSON`) aren't misread as Oregon/Indiana;
  `canonicalLocation` is state-qualified so same-named cities (Columbus OH vs GA) don't collapse in dedup.
- **pipeline:** alias URLs are space-delimited (a URL with a comma — `?locations=us,ca` — no longer
  fragments dedup/lookups); `recordEval` never writes a literal `NaN` score / wrongly-`evaluated` row.
- **outreach:** `businessDaysBetween` steps in UTC (a follow-up no longer fires a day early across the
  spring-forward DST week); `lintDraft` also catches leftover `[email]`/`[phone]`/`[url]` PII sentinels.
- **docparse:** entity decode reuses the single-pass, codepoint-guarded `decodeEntities` (a `.docx` with a
  numeric entity > U+10FFFF no longer throws `RangeError`; literal entities aren't double-decoded).
- **ReDoS:** bounded the salary comma-group, the iCIMS location, and the `parseVerdict` regexes.
- **app:** the uploaded résumé reaches serve; a failed scan no longer blanks the list; the per-op spinner
  no longer clears for a still-running action; a server-rejected outreach log reverts the optimistic entry.
- **CLI:** `jobdar init --transferable=no` is honored (was coerced to `true`).
- **`apps/server`** `/scan` calls the provider correctly (`resolveProvider` returns `{provider, match}`).
- Docs: ROADMAP status banner corrected to the real CLI version (was drifted at 1.31.0).

## [Unreleased]

### Phase 9.0 — the apps now run the REAL engine (no mirror) — `@jobdar/app` 1.1.0

The repo is now a **pnpm workspace**. A new private **`@jobdar/engine`** package re-exports the pure
(fs-free) `lib/` modules, and the Expo app (`apps/jobdar`) imports it — so the web/native app is driven by
the **exact** level filter, prescreen gates, decomposed-rubric weights, 0–5 score math, band thresholds,
clamp, and pay resolution the CLI runs. The app's hand-written engine *mirror* is **deleted**; `src/engine.ts`
is now a thin adapter over `@jobdar/engine`. A rule fixed in `lib/` is inherited by the app for free.

- **Fixes the level mismatch** an entry/mid candidate was shown senior/director roles. The app's Search
  now calls the real `filterByLevel` → "Director Data Science", "Senior Director, FP&A", "Sr. Applied
  AI/ML Scientist", etc. are dropped (6 of 21 seeded roles); the app defaults to `levels: ['entry','mid']`
  (mid is first-class per scope) so "Specialist"/"Analyst" roles stay while senior/exec are excluded.
- **Hard gates are single-source.** Credential (CPA/RN/PE/bar/CDL) + hard-identity field (accounting/
  nursing/legal) gates now come from the real `prescreenRole`/`screenDecision`/`clampVerdict` — never
  bypassed by the transferable toggle. The duplicated gate maps in the app are gone.
- **Apply scoring uses the real math.** `prepEval` + `buildVerdict` (real `scoreFromJudgments` + clamp +
  band + `paySummary`); only the rubric "judge" remains a transparent keyword stand-in until on-device
  WebLLM (9.3). Nothing fabricates; the gates can't be bypassed.
- CLI runtime unchanged — `lib/`, `bin/`, `commands/` byte-identical; `test-all.mjs` green (**115**).
  CLI semver stays **1.31.0** (no CLI runtime change); the change lands as `@jobdar/app` **1.1.0**.
- Infra: `pnpm-workspace.yaml`, `packages/engine/`, `apps/jobdar/metro.config.js` (workspace-aware Metro),
  `apps/jobdar/types/jobdar-engine.d.ts`. Config/fs-coupled modules (pipeline/outreach stores) stay in
  `lib/` and are reached through the app's own Store adapter — they are not part of the engine surface yet.

## [1.32.0] — 2026-06-15

**Phase 9.1 — `jobdar serve` becomes the full pipeline façade (the GUI backend), + LAN access.** The
locked Phase 9 architecture: all surfaces (web, desktop, mobile) are thin GUIs that point **by default at
the local jobdar CLI + winc engine as the entire full stack** — the model is always server-side; cloud
model API keys become a pluggable **Pro-tier** upgrade later (see ROADMAP). `serve` (the HTTP façade over
`lib/engine.mjs`) grew from 3 endpoints to the whole pipeline so the apps just call it:

- **New endpoints** (all JSON, reusing the real engine verbs + pipeline.tsv): `GET /pipeline`
  (`?status=`/`?pending=true`), `GET /profile` (secrets redacted — never the API key or `inference_url`),
  `GET /cv`, `GET /outreach/due`; `POST /scan` (live discovery → `upsertScanned`), `POST /prescreen`
  (zero-token gate + rank via `prescreenRole`/`upsertPrescreen`, polite paced JD fetches), `POST /eval/next`
  + `POST /eval/save` (`pendingQueue` → real-model score → `upsertEval`, status→evaluated), `POST
  /tracker/set` (`updateStatusByUrl`), `POST /outreach/log` (cadence-checked `canContact`/`canFollowup` →
  `appendOutreach`). Existing `/health`, `/evaluate`, `/import` unchanged.
- **LAN access for the phone:** `jobdar serve --host 0.0.0.0` flips on a **required bearer token**
  (auto-minted and printed, or `--token <x>`); CORS reflects the caller's Origin and allows `Authorization`.
  Default stays **loopback 127.0.0.1** (open, localhost-pinned) — opening the LAN is a deliberate, gated act.
  Prints the Mac's LAN URL so the iPhone on the same Wi-Fi can drive it.
- **Tests:** `test-all.mjs` **116** (+1: a subprocess, `JOBDAR_HOME`-isolated serve integration test —
  auth gate 401/200, pipeline/profile/cv reads, a real `pipeline.tsv` status mutation, 404; no external net).
- **Model-generation endpoints added** (`POST /tailor`, `POST /outreach/draft`) — real-model grounded CV/
  cover + outreach note, `503 {reason}` when winc is down. CORS now reflects the caller's Origin (the GUI is
  served from a different port than serve) so the app can actually reach it.
- **App repointed onto serve (`@jobdar/app` 1.2.0):** `apps/jobdar/src/serve.ts` (typed client) + `store.ts`
  rewired so every action calls serve — Search hydrates from `/pipeline·/profile·/cv`, scan→`/scan`+`/prescreen`,
  score→`/evaluate`+`/eval/save`, tailor→`/tailor`, draft→`/outreach/draft`, log→`/outreach/log`. Verified in
  the iPhone 14 simulator: Search renders the **746 real pipeline roles** + the real profile/résumé from serve.
  `@jobdar/engine` is now used only for derived UI. Then cleaned up: **deleted the dead stand-ins**
  (`engine.ts` trimmed to types + band + cadence + i18n; `data.ts`/`SAMPLE_*` removed), fixed the stale
  "demo data" banner, and gave the Search tab a **search bar + sort (Score default / Newest / A–Z) +
  filter chips (All/Fit/Maybe/Skip)** — auto-sorts by score, stays searchable/filterable.

## [1.31.0] — 2026-06-15

**Hard entry-requirement gating + real-job seeding** (fixes "an IT-support résumé got recommended a Junior
Accountant role"). Engine + app; CLI `test-all.mjs` green (**115**, +4).

Engine (`lib/prescreen.mjs` — deterministic, code-owned, NEVER bridged by the `transferable_skills` toggle):
- **Credential gate** (`extractCredential`) — a named license/cert in *required*-context (CPA / RN / PE /
  bar / CDL / series / DEA / medical) that's absent from the résumé → **screened**. "preferred" / "a plus"
  / "ability to obtain" never gates.
- **Field gate** (`extractField` + `cvHasField`) — a hard-identity occupation by TITLE (Accountant /
  Auditor / Controller; Nurse / RN; Attorney / Paralegal) where the résumé shows **<2 distinct field
  signals** → screened. Software / data / marketing / sales / ops are deliberately NOT hard-identity, so
  genuine transferable fits stay open. The ≥2-signal threshold stops one stray "Excel" from faking
  accounting.
- Reasons flow through the existing `clampVerdict` → forced to "dont"; `prepEval` now threads the
  job title + résumé so the eval path gates identically. `extractGates(jd, title)` / `prescreenRole({…,
  title})` gain an optional title (additive — `ENGINE_VERSION` unchanged).
- **+4 tests** including a NEGATIVE (a real accountant still passes a plain accountant role — no
  over-gating) and "transferable cannot bypass a required CPA".

App (`apps/jobdar`):
- Mirrors the same hard gate in `src/engine.ts` (prescreen + the evaluate clamp).
- **Seeds real jobs**: `SAMPLE_JOBS` is now **20 real public postings** (from the validated salary corpus —
  Relativity, Enova, Sprout Social, 84.51°, Carvana, Censys… spanning finance / IT / engineering / data /
  sales / marketing, entry→senior) **+ one CPA-required role**, replacing the handful of fakes. Live scan
  via the proxy remains the 9.1/9.2 path.

## [1.30.0] — 2026-06-15

**Phase 9.0 — engine decoupled (extraction foundation) + native dev-build setup.**

Engine (CLI behavior-neutral — `test-all.mjs` green, 111):
- The scoring path is now **config-free**. Band thresholds extracted to a new pure
  [`lib/bands.mjs`](lib/bands.mjs); [`lib/inference.mjs`](lib/inference.mjs) no longer imports `config.mjs`
  (the API key reads from env; `bin/jobdar` seeds it from the gitignored `data/credentials.env` at startup
  so `jobdar init`'s saved key still works); `eval_engine` imports `band`/`BANDS` from `bands.mjs`;
  `evaluations.mjs` re-exports them for back-compat. Result: `eval_engine` / `prescreen` / `salary` /
  `dates` / `tailor` / `inference` import **zero** config — the whole scoring closure is now
  **browser-bundle-ready**. This is the unblock for the apps to run the *real* engine; the remaining wiring
  needs the pnpm-workspace packaging (Metro blocks relative-escape imports), so the app currently mirrors
  the engine contracts 1:1 (identical band thresholds + rubric keys/weights).

App (`apps/jobdar`):
- **Native development build** configured: `expo-dev-client` + `eas.json` (development /
  development-simulator / preview / production profiles) + iOS/Android bundle id `com.jobdar.app`. Build on
  a real iPhone via EAS (cloud, no local Xcode) — guide in [`apps/README.md`](apps/README.md); works around
  the Expo Go SDK mismatch. Web output switched to a client-rendered SPA (`single`) — right for a PWA.

`ENGINE_VERSION` unchanged (1.0 — verb signatures/shapes unchanged; internal refactor only).

## [1.29.1] — 2026-06-15

**Phase 9 app — UX (increment 1 follow-up).** App-only; CLI unchanged (`test-all.mjs` green, 111).

- `apps/jobdar`: NEW **Upload résumé** button (`expo-document-picker`) — reads `.txt`/`.md` résumés on web
  and loads them into the pipeline. PDF/DOCX (binary) files are detected and the user is told the
  deterministic parse (unpdf/mammoth) arrives in Milestone 9.2 — paste text or use a `.txt` for now.
- **Load a sample** now **cycles through 5 distinct personas** (data / marketing / customer-success /
  finance / IT) on each click — so you can see how scoring shifts across backgrounds.
- Loading a new résumé (upload or sample) **clears stale scores**; the loaded persona's name is shown. The
  job set grew to 6 (added a Junior Accountant role) for more variety across personas.

## [1.29.0] — 2026-06-15

**Phase 9 — apps, increment 1.** The web + mobile app surfaces enter the repo. (CLI code unchanged; this
minor marks Phase 9 execution starting.)

- New **`apps/jobdar`** — an Expo (React Native + react-native-web) three-tab app (**Search → Apply →
  Follow-up**), one codebase for web PWA + native iOS/Android. Runs on Mac (`pnpm web`) and iPhone
  (`pnpm start` → Expo Go). Increment 1 uses a faithful TypeScript port of the **deterministic contracts** —
  band thresholds (Apply ≥4.0 / Research ≥3.5), the decomposed-rubric weights, prescreen gates, cadence
  rules, grounded tailoring — over **bundled sample data**, so the whole UX is clickable with no model and
  no network. EN/ES toggle, dark UI. Compiles + exports cleanly (`expo export -p web`).
- New **`apps/server`** — the PII-free scanner-proxy (Phase 9.1, local form): a zero-dependency Node
  service reusing `providers/*.mjs` **unchanged**; `GET /health` lists the live providers, `POST /fetch-jd`
  + `POST /scan` carry **no résumé/score field** (privacy by structure). Deploys to Fly/Render in prod.
- Run guide: [`apps/README.md`](apps/README.md); architecture: [`docs/phase9-architecture.md`](docs/phase9-architecture.md).
- **Remaining (next milestones):** the `@jobdar/engine` fs-extraction so the apps share the *real* engine
  (9.0), WebLLM/WebGPU + `llama.rn` on-device inference (9.3/9.4), live scan wiring + résumé upload→parse,
  EAS native builds + push (9.5). CLI `test-all.mjs` still green (111).

## [1.28.2] — 2026-06-15

**Docs (Phase 9 plan):** persist the finalized web + mobile app build plan as the canonical spec — no code change.

- New [`docs/phase9-architecture.md`](docs/phase9-architecture.md): the full Phase 9 architecture — one
  shared `@jobdar/engine` package (CLI + apps), one **Expo** codebase (React Native + react-native-web → web
  PWA + native iOS/Android), the PII-free scanner as an **always-on Node service (Fly/Render)**, the additive
  `kind:'local-embedded'` inference backend (WebLLM/WebGPU on web, `llama.rn`/MLC on native) that resolves
  the loopback-URL guard, the three-tab UX mapped 1:1 to engine verbs, the `Store`/`DocExtract` ports, and
  the 9.0→9.7 milestone ladder + verification gates. Privacy stays structural: the résumé and every score
  never leave the device; the proxy's request schema has no résumé field.
- [`ROADMAP.md`](ROADMAP.md) Phase 9 updated to the finalized ladder (replaces the older Capacitor/PWA-first
  sketch) and points at the spec. Decisions locked with Sam: **web + native together** in v1, **always-on
  Fly/Render** host, **per-platform quant** (accuracy measured per surface), native runtime → `llama.rn`
  (confirmed in the 9.0 spike). Engine extraction (the gating task) is **Milestone 9.0**.

Docs-only; 111 tests green. **Phase 9 execution awaiting go.**

## [1.28.1] — 2026-06-15

**Fix (tailor/outreach — placeholder sign-off):** `jobdar tailor` could emit a cover letter that signed off
with the literal `[name]` placeholder instead of the candidate's name (observed live 2026-06-15:
`"Sincerely,\n[name]"`). Root cause: the résumé is run through `stripPII` for eval fairness, which replaces
the candidate's name with the sentinel token `[name]`, so a small model copies that token into the sign-off
rather than inventing a name. This was a send-blocking UX bug, **not** a groundedness failure.

- **New pure helper `fillSignature(text, name)`** ([`lib/tailor.mjs`](lib/tailor.mjs)) deterministically
  restores the candidate's name into any leftover `[name]`-style placeholder (the stripPII sentinel + the
  `[Your Name]`/`[Full Name]`/`[Candidate's Name]` variants small models emit). For **tailoring** the
  candidate's own name is not a fairness concern (unlike eval scoring), so supplying it is safe.
- **`tailorRole`** now fills the sign-off before returning, so the engine seam (`engineTailor`) yields a
  clean cover letter for **every** caller (CLI + the Phase 9 web/mobile apps) — not just the CLI command.
- **`draftOutreach`** applies the same fill before `lintDraft`, so a slipped sender signature isn't
  false-flagged as a placeholder; the recipient name and company/role come from the prompt, so any leftover
  `[name]` is the sender's. `lintDraft` still catches `[company]`/`[role]` and a missing recipient name.
- One new offline test (111 total, 0 fail/skip).

## [1.28.0] — 2026-06-15

**Feature (Phase 8f.2 — model-drafted outreach):** `jobdar outreach --draft` generates a **grounded,
steerable** networking note via the same engine as `tailor`, completing Phase 8f. Outreach previously had
no model draft — only people-finder links, a `lintDraft` validator, and the AI-CLI brain prompt.

- **`jobdar outreach --draft <company|url|--jd file> --person "Name" [--channel linkedin|email]`** — a new
  grounded `draftOutreach` engine verb ([`lib/outreach.mjs`](lib/outreach.mjs)) mirrors `tailorRole`:
  guaranteed-JSON on capable local backends, ONE real fit reason drawn from the résumé + ONE low-pressure
  ask, addresses the recipient by first name, at `temperature: 0`.
- **`--instruct "<directive>"`** steers it (warmer/casual/shorter), layered per role like `tailor`; writes
  versioned `…-outreach-vN.md`; idempotent (unchanged résumé + JD + directives + recipient/channel = a
  no-op). Directives + variant persist under the `outreach` artifact in `data/customize.yml`.
- **Gated through the existing `lintDraft`** — one firmer retry on a length/placeholder/missing-name
  failure, and any remaining problems are surfaced (never a silent "looks good"). Cadence (`canContact`)
  **warns** when the role's contact cap is used but never blocks: **drafting ≠ sending**, so `--draft`
  never touches the cadence ledger (you still send it yourself and `jobdar outreach --log`).
- `contentHash` gains an optional `extra` arg (folds recipient + channel into the outreach hash; tailor
  hashes unchanged). `draftOutreach` is exported on the engine contract (additive — engine stays 1.0).
- **Tests:** +2 (grounded prompt + JSON message + lint gate via a mock backend; `contentHash` extra
  distinguishes recipient/channel). **110 passing, 0 failing.** Verified end-to-end against a mock backend
  (draft → no-op re-run → `--instruct` new variant); a live-model groundedness check is pending a backend.

_Phase 8f complete (8f.1 + 8f.2). Next: Phase 9 (the three-tab app) over the 8e engine + these verbs._

## [1.27.0] — 2026-06-14

**Feature (Phase 8f.1 — steerable customization):** `jobdar tailor` is now **re-runnable and steerable
with natural-language directives**, at low temperature so re-running is deterministic.

- **`--instruct "<directive>"`** — shape tone, emphasis, length, or structure ("warmer," "one paragraph
  shorter," "lead with my data work"). Directives **accumulate per role** and each run **re-derives from
  the résumé + JD + the full directive stack** — the draft is never fed back, so grounding can't erode.
- **Grounded by construction.** Directives are appended *after* the grounding rules with a fixed clause:
  they may only shape the writing, never add employers/titles/dates/degrees/skills/metrics absent from the
  résumé (`directiveBlock` in [`lib/tailor.mjs`](lib/tailor.mjs)).
- **Low temperature.** The tailor path now pins `temperature: 0` across **all** backends — Jobdar
  previously sent no sampling param, so ollama/llamafile/API ran at provider defaults. New `temperature`
  passthrough in `callMessages`/`callOpenAI` ([`lib/inference.mjs`](lib/inference.mjs)); normal eval/agent
  calls are unchanged.
- **Versioned variants + idempotency.** Each meaningfully-changed run writes `…-cv-vN.md` /
  `…-cover-letter-vN.md`; an unchanged `(résumé + JD + directives)` hash is a **no-op** (prints "no change
  — vN is current"), so a re-run only produces a new variant when you actually steer it. Directives + the
  latest variant persist per role/artifact in the gitignored `data/customize.yml` (new
  [`lib/customize_store.mjs`](lib/customize_store.mjs), crash-safe via `atomicWrite`).
- **New flags:** `--instruct`, `--list` (show stored directives + current variant), `--reset` (clear and
  start clean), `--revise` (re-emit the current variant). No flags ⇒ today's behavior — **backward
  compatible** (directives `[]`, v1). EN/ES strings at parity; engine `tailor` gains an optional
  `directives` param (additive — engine contract stays 1.0).
- **Tests:** +3 (directive layering / deterministic hash / per-artifact variant bump; grounding stays
  authoritative over directives in the assembled prompt; the low-temp path forwards `temperature` into
  both request bodies). **108 passing, 0 failing.** Verified end-to-end against a mock backend (layer →
  no-op re-run → new variant → `--list`); a live-model adversarial-groundedness check is pending a
  running backend.

_Next: Phase 8f.2 (`1.28.0`) — a grounded `draftOutreach` verb behind `jobdar outreach --draft`._

## [1.26.2] — 2026-06-14

**Fix (durability + robustness):** make every persistent write crash-safe and stop a malformed
`profile.yml` from taking down the CLI.

- **Atomic writes.** New `atomicWrite(file, data, opts)` in [`lib/config.mjs`](lib/config.mjs) renders to a
  sibling `<file>.<pid>.tmp` and `rename`s it over the target, so a crash mid-write leaves the previous
  file intact (worst case, an orphan `.tmp`) instead of truncating it. Every store/config writer now uses
  it: the pipeline store ([`lib/evaluations.mjs`](lib/evaluations.mjs)), the outreach ledger
  ([`lib/outreach.mjs`](lib/outreach.mjs)), and the `profile.yml` / `portals.yml` / `cv.md` /
  `credentials.env` writers in [`init`](lib/commands/init.mjs), [`import`](lib/commands/import.mjs),
  [`seed`](lib/commands/seed.mjs), and [`resume`](lib/resume.mjs). The pid in the temp name keeps
  concurrent sessions (this repo is shared) from clobbering each other's temp file. Regenerable render
  outputs (`pdf`, `tailor`) are left as-is by design.
- **Friendly invalid-YAML error.** `readYaml` ([`lib/config.mjs`](lib/config.mjs)) now wraps `yaml.load`
  and throws a `userFacing` error (`<file> is not valid YAML — <reason>. … re-run \`jobdar init\``); the
  top-level handler in [`bin/jobdar`](bin/jobdar) prints `userFacing` messages as a clean one-liner
  instead of a raw `YAMLException` stack trace. Previously a single typo in `profile.yml` crashed every
  command with a stack trace.
- **Tests:** +2 (`atomicWrite` overwrites in place / leaves no orphan `.tmp`; a malformed `profile.yml`
  raises a clean `userFacing` error, not a `YAMLException`). **105 passing, 0 failing.**

No behavior change to the data plane — `import`/`scan`/`prescreen`/`eval` remain idempotent (upsert by
stable URL key through the alias map); this hardens *how* the bytes hit disk.

## [1.26.1] — 2026-06-14

**Docs:** an adversarial cross-repo doc audit found the Getting Started guides still omitted the new
`jobdar tailor` command (shipped 1.26.0). Step 7 of [`docs/getting-started.md`](docs/getting-started.md)
and [`.es.md`](docs/getting-started.es.md) now cover `jobdar tailor` (AI summary + cover letter) → `jobdar
pdf` (render), EN/ES at parity. Everything else (version lockstep, engine/eval/tailor docs, READMEs,
CHANGELOG, ROADMAP, and winc-jobdar docs) audited current.

## [1.26.0] — 2026-06-14

**Apply-stage tailoring + web-app-readiness tweaks.** Found while driving the full 3-stage stack on a new
grad's résumé across all three local tiers: the CV/cover-letter tailoring had no driver, imported `cv.md`
rendered flat, and the 4B sometimes truncated its cover letter. All three fixed.

### Added
- **`tailor` engine verb + `jobdar tailor` command** — the Apply-stage "Customize" model step (previously
  only an AI-CLI prompt with no driver). Produces a grounded, role-targeted CV summary + a complete cover
  letter + truthful keywords via the guaranteed-JSON path, so even the 2B stays GROUNDED (selects/
  summarizes from the résumé — never fabricates; verified 0 fabrications across 2b/e2b/4b). Returns
  `tailoredCv` (summary led in). `lib/tailor.mjs`; engine verb in `docs/engine.md`; i18n EN+ES.
- **Cover-letter completeness guard** — `coverIsComplete` + one firmer retry when a model returns a
  truncated letter (the 4B was stopping early at ~96 words / no sign-off); flags `coverComplete:false` if
  still short rather than shipping a stub.

### Changed
- **`import` now lightly markdown-structures `cv.md`** (`structureCv`: name → `#`, recognized sections →
  `##`, bullets → `-`) — deterministic, no model rewrite, no words changed. Fixes flat rendering and lets
  the tailored summary lead the CV instead of landing at the bottom.

### Tests
- New offline assertions for `structureCv`, `coverIsComplete`, `assembleTailoredCv`, and the tailor
  schema/verb export (103 tests, all green). EN/ES i18n parity maintained.

## [1.25.0] — 2026-06-14

**Guaranteed-JSON evals on local backends** — the Jobdar half of the low-end tuning win (pairs with
winc `1.21.4-jobdar.4`'s greedy eval profile).

### Changed
- Local eval backends (winc / ollama / llamafile — `active.jsonEval`) now run evals through the
  **guaranteed-JSON endpoint** (`response_format=json_schema` on `/v1/chat/completions`) **by default**,
  eliminating parse failures. `callBackend` routes any `responseFormat` call to `callOpenAI` (so winc's
  Messages-protocol backend still reaches its JSON endpoint); `evalRole` auto-selects it with a graceful
  fallback to `/v1/messages` on error. The Anthropic api stays on Messages (no `/v1/chat/completions`).
  Opt out with `eval_grammar: false`. Centralized in `evalRole`, so the CLI, `jobdar serve`, and the
  engine contract all benefit. No engine-contract signature change (`ENGINE_VERSION` stays 1.0).
- New `eval_grammar` profile default (`true`); `active.jsonEval` capability on backends.

### Verified on-device (end-to-end through Jobdar's real pipeline, N=3)
With winc's greedy eval profile, **qwen3.5-2b-Q4: 100% / 0 parse-fails / 0 dangerous** (24 evals, was
65% / 4-fails) — at **half the e2b footprint** (1.6 vs 3.1 GiB); **e2b + 4B held 100% / 0-fails** (no
regression); greedy confirmed (`--temp 0 --top-k 1`) on the server. **Caveat (per adversarial review):**
this is one 8-JD set (24 evals) — promising, not production-proof. Before making the 2B-Q4 the eval floor,
validate on a larger diverse JD set + human spot-check + a temp>0 comparison (see
[`docs/eval-tuning-research.md`](docs/eval-tuning-research.md) §6).

### Added
- New offline assertions in the existing inference tests (101 tests, all green): `jsonEval` capability
  (local true / api false), `callBackend` routes `responseFormat` to `/v1/chat/completions` even on a
  Messages backend, and the `eval_grammar` default.

## [1.24.4] — 2026-06-14

**Docs:** persist the full nano-model benchmark + the low-end tuning study. No code change.

### Documentation
- [`docs/eval-tuning-research.md`](docs/eval-tuning-research.md) §6: the 6-model nano sweep
  (disk / resident footprint / accuracy / parse-fail / dangerous-accepts / speed) and the
  **low-end tuning study** — `temp-0 + guaranteed-JSON` takes qwen3.5-2b-Q4 to a stable
  **100% / 0 parse-fails / 0 dangerous** at **half the e2b footprint** (1.6 vs 3.1 GiB), which
  would drop the trustworthy-eval floor to a 2 GB-class machine. Records that neither lever works
  alone and that shipping needs a coordinated winc temp-0 pin + Jobdar JSON-schema routing.
- (winc side, separately: `winc-jobdar` 1.21.4-jobdar.3 corrected two stale eval-picker claims —
  e2b is not "half the VRAM" of the 4B, and 2B-Q8 is not less accurate than Q4.)

## [1.24.3] — 2026-06-14

**Low-end verification:** confirmed the transferable toggle stays consistent on the lowest-tier default
model. No code change — a verification pass + the resulting doc note.

### Verified on-device — `gemma4-e2b` (Gemma Effective-2B, the nano tier)
Doubled JD set (12 roles × OFF/ON × N = 5 = **120 evals** on the 2B). The toggle is directionally
correct at the very low end:
- **Direct fits** — neutral, 3/3 stay in-band (meanΔ +0.06).
- **Clean-gate adjacent** — lift-or-hold, **5/5 reach Research/Apply when ON** (meanΔ +0.12). The 1.24.1
  anti-inversion fix holds on 2B — no demotion of strong adjacent fits.
- **Years-clamped adjacent** — 2/2 not demoted (the transferable-aware clamp works on 2B).
- **Stretches** — **10/10 ON runs stayed Don't** (no inflation; meanΔ −0.52, more decisive refusal).

Two low-end caveats (now documented in [`docs/eval-tuning-research.md`](docs/eval-tuning-research.md)):
a **~1.7% parse-failure rate** (2/120 — the 2B occasionally emits invalid JSON; the pipeline drops that
run via `ok:false`, never recording a wrong score), and the 2B runs **slightly more generous** + noisy
near band edges, so the same N ≥ 5 averaging applies. Net: e2b is a viable lowest default for the toggle;
production should retry/skip on a parse miss and prefer a ≥ 4B backend where accuracy matters.

## [1.24.2] — 2026-06-14

**Docs:** bring the whole doc set in line with the transferable-skills toggle (1.24.0/1.24.1) — no code change.

### Documentation
- **Engine contract** (`docs/engine.md`): documented the additive `transferable?` param on `evaluate`,
  `preConfirm`, and the `POST /evaluate` body (no `ENGINE_VERSION` bump — backward-compatible).
- **README** (EN + ES): added a "Transferable-skills toggle" feature bullet.
- **Getting Started** (EN + ES): added a "switching fields / fresh out of school?" note under *Evaluate*.
- **Eval-tuning research** (`docs/eval-tuning-research.md`): dated banner correcting the as-shipped bands
  (Apply ≥ 4.0 · Research ≥ 3.5 · Don't < 3.5) and verdict schema, plus the two on-device findings —
  transferable mode and the **measured ~±1-pt 4B variance** (judge transferable behavior on the mean of
  N ≥ 5 runs; treat sample-ensembling as load-bearing on a 4B local backend).
- **AGENTS.md**: noted `transferable_skills` in the profile read; refreshed a stale "Next up: Phase 8c"
  status line (8a/8b/8c/8d/8e all shipped → next is Phase 9).
- `modes/_shared.md` (EN + ES) wording was aligned with the 1.24.1 credit-forward rubric in that release.

## [1.24.1] — 2026-06-14

**Make the transferable toggle actually deliver** — two fixes found by an on-device, multi-run audit of
1.24.0. The toggle steered the prompts but its effect was being erased downstream, and on the strongest
adjacent fit it was *lowering* the score. Both are corrected; the bar is unchanged.

### Fixed
- **The clamp is now transferable-aware.** The deterministic clamp (forces Don't on an unmet HARD
  requirement) was the real gatekeeper and ignored the toggle — it floored career-changers to Don't on
  `"X+ years in [field]"` even with strong adjacent experience (it clamped an HR candidate on *his own
  field*). Now, when transferable mode is on, a years-in-field shortfall **no longer drives the clamp**
  (exact parity with how `no_degree` already exempts the degree gate). Genuine hard credentials — an
  active license, certification, or clearance — still gate, even when the note mentions a year count.
  Threaded `transferable` through `clampVerdict` ← `buildVerdict` ← `evalRole` + the batch path.
- **Reworked the eval prompt so it lifts instead of caps.** The 1.24.0 wording (*"a transferable skill
  is at most 'partial'"*) made the local 4B model down-rate legitimately strong bridges — on-device it
  *demoted* a genuine fit (Sam's PM résumé vs an entry BI Analyst role: OFF mean 4.02 → ON 3.36, Δ −0.66
  over 5 runs). The note now rates each skill on the **strength of the bridge** (a clear, evidenced
  adjacent skill earns the same rating a direct one would; no genuine bridge → "none"). Anti-inflation
  intent preserved ("never invent a bridge", "quality over quantity").

### Verified on-device (winc / Qwen3.5-4B, N=5 means)
- Sam/BI Analyst (strong adjacent): OFF 3.82 → **ON 4.06** (+0.24) — the −0.66 demotion is gone.
- Jacob/Customer Success (adjacent): OFF 2.36 → **ON 2.98** (+0.62 lift; 1/5 ON runs promoted to Research).
- Sam/Consumer Insights (genuine non-fit): flat (~−0.04), stays Don't — correctly not forced.
- Stretch guard intact: Data Scientist roles stay firmly Don't ON (0.3–0.8), no inflation.
- **Caveat:** the 4B model is noisy (±~1 pt run-to-run); the *mean* behavior is now correct, but any
  single eval is unreliable near a band edge — a calibration note for the local-AI-default architecture.

### Added
- 1 new offline test (101 total) covering the transferable-aware clamp end-to-end through `buildVerdict`.

## [1.24.0] — 2026-06-14

**Transferable-skills toggle** — strongly-targeted cross-field matching for new grads & career changers.

### Added
- **`transferable_skills` profile toggle** (+ `eval --auto --transferable`; `jobdar init` defaults it ON
  for the `career_changer` / `no_degree` profiles). When on, BOTH AI layers credit transferable/adjacent
  skills that genuinely map to a role — the Search **pre-confirm** (passes real cross-field bridges, still
  skips stretches) and the **eval rubric** (skills/experience sub-judgments cite the résumé item and the
  requirement it bridges). Threaded through `lib/engine.mjs evaluate` + the `jobdar serve /evaluate` body;
  exposed as the Phase 9 Search-tab toggle.
- **It does NOT lower the bar** — it changes WHAT counts as a fit, not how many roles pass: a transferable
  (not direct) skill is at most a partial match, aspirational stretches are still skipped, "quality over
  quantity" is in both prompts. Documented in `modes/_shared.md` (EN + ES).
- 1 new offline test (100 total); EN/ES + modes parity maintained.

### Verified on-device
Jacob's HR résumé vs a Collections Support Specialist role on winc (Qwen3.5-4B): transferable OFF →
2.1 Don't (clamped); ON → 3.3 Don't — the transfer (conflict-resolution, communication) earns a real
score lift, yet it stays below the Research band (selective, not inflated to a false Apply).

## [1.23.0] — 2026-06-14

**Phase 8d (core) — the keyless pay resolver + offer rubric.** The de-skew engine: a role's pay is never
blank and never model-produced.

### Added
- **`lib/pay.mjs` `resolvePay` (8d.2a):** three layers, highest-confidence first — STATED (from the JD) →
  COMPARABLE (median of same-SOC/metro in-scan roles, n ≥ 3) → BLS (wage-cache percentile by seniority:
  entry→p25 / mid→median / senior→p75). Always returns `{ annualMin, annualMax, source, confidence, band,
  label }` with a mandatory source label; never blank. `socForTitle` is the deterministic title→SOC router.
- **National wage seed floor** `data/seed/wages-national.yml` + `data/seed/soc-map.yml` — keeps pay fully
  offline; the model routes SOC + seniority, software owns every number.
- **`modes/offer.md` (8d.3, EN + ES):** the offer rubric — comp-vs-market (cite the source label),
  benefits, growth, entry-level factors → strong/fair/below + negotiation levers + questions; the model
  never invents pay. `resolvePay` is exposed on the engine contract.
- 2 new offline tests (97 → 99). EN/ES + modes parity maintained.

Deferred (Phase 8d remainder): `jobdar offer` interactive capture (8d.1), the live BLS bulk-download
(`lib/bls.mjs`, 8d.2b — the seed floor substitutes offline), and multi-offer `--compare` (8d.4).

## [1.22.0] — 2026-06-14

**Phase 8e — the engine contract — + 8a.9 escalation ladder.** Freezes the headless pipeline behind one
programmatic seam so the CLI, web, and mobile are thin callers — readying Phase 9.

### Added
- **`lib/engine.mjs` (8e.1) — the engine contract:** import → scan → evaluate → track → build as
  no-console-I/O functions (structured returns + `onProgress`). `importDocument`, `scan`, `evaluate`
  (with optional pre-confirm + escalate), `preConfirm`, track verbs (`recordVerdict` / `advanceStatus` /
  `prune`), `buildCv`, backend selection. `jobdar import` is now a thin caller over it (extract, not rewrite).
- **`jobdar serve` (8e.2):** the verbs as JSON over localhost (default `127.0.0.1:4320`; CORS localhost) —
  `GET /health`, `POST /evaluate`, `POST /import`. The one socket the web/mobile front-ends talk to.
- **`docs/engine.md` (8e.3):** the versioned contract — verb signatures + the Job/Verdict/Import shapes;
  `ENGINE_VERSION` bumps on a breaking change. Phase 9 builds against this doc, never internals.
- **Conformance test (8e.4):** a full pipeline (import → evaluate → record → track → build) driven through
  `lib/engine.mjs` only — no CLI — asserting every shape.
- **8a.9 escalation ladder (`eval --auto --escalate`):** re-scores a borderline local verdict on the api
  backend (the accuracy upgrade); `isBorderline` flags near-band, never-clamped verdicts; api-key gated.
- 3 new offline tests (95 → 97). EN/ES parity maintained.

Remaining Phase 8: 8d (offer evaluation + keyless BLS pay resolver) — the offer-stage feature.

## [1.21.0] — 2026-06-14

**Phase 8c — document understanding — + the light AI pre-confirm (the Search-tab queue thinner).**
Verified end-to-end on-device (winc / Qwen3.5-4B) with two real résumés.

### Added
- **`lib/docparse.mjs` (8c.1):** deterministic text extraction — DOCX via the system `unzip`
  (word/document.xml, macOS `textutil` fallback), PDF via `pdftotext` when present (else an honest
  DOCX/text hint), `.txt`/`.md` passthrough; near-empty/image PDFs fail honestly (8c.4). No new npm
  deps; the web/serverless path swaps unpdf/mammoth in behind `extractText()`.
- **`jobdar import <file>` (8c.2):** extract locally → the inference backend structures the PROFILE
  (name / metro / level / skills) → writes `data/cv.md` (the real extracted text — the model NEVER
  rewrites the résumé) + a prefilled `config/profile.yml`; confirm summary, saves on `--write`. Falls
  back to a deterministic heuristic with no backend. `jobdar eval <file.pdf|docx>` (8c.3) reads a local JD too.
- **Light AI pre-confirm (`eval --auto --confirm`):** a cheap on-device yes/maybe/no triage between the
  zero-token `prescreen` and the heavy decomposed `eval` — skips clearly-wrong roles (with a quoted
  reason, never silently) to cut full-eval passes. This is the Phase 9 Search-tab thinner, shared by CLI + app.
- 4 new offline tests (91 → 95). EN/ES parity maintained.

### Verified on-device
Imported `Dotson_Samuel_Project_Manager.docx` and `Jacob_Homer_HR_Resume.docx` on winc — each parsed to a
distinct structured profile. On a Creative & Design Operations Lead role: Sam's PM résumé scored 2.1
(Don't); Jacob's HR résumé was pre-confirm-skipped ("HR vs Ops/Design mismatch") with no wasted eval —
the queue-thinning working as designed. Zero external network on the eval path.

Remaining Phase 8: 8a.9 (escalation, optional), 8d (offer + keyless BLS pay), 8e (engine contract).

## [1.20.0] — 2026-06-14

**Phase 8a — automated evaluation (the daily-use unlock); Phase 8 is now feature-complete (8a + 8b).**
Jobdar scores roles itself: the MODEL judges fit on a decomposed rubric while CODE owns the number and
the gates. Live-verified against `winc serve --eval` (Qwen3.5-4B) — the model returned conformant
decomposed JSON and the §3 pipeline clamped a non-matching role to Don't.

### Added
- **`lib/eval_engine.mjs` — the §3 eval pipeline:** normalizeDates → extract (prescreen) → gate (screen)
  → judge (model, fit-only) → clamp (+merge pay) → verdict. The model rates 5 weighted sub-criteria
  (skills 35 / experience 25 / level-fit 20 / logistics 10 / education 10) strong/partial/none with quoted
  evidence and fills a requirements-check block FIRST (8a.4b) against facts prescreen already extracted;
  CODE computes the 0–5 (`scoreFromJudgments`) and applies the shipped band thresholds (8a.4). A hard gate
  or unmet requirement clamps to Don't — reusing `prescreen` + `levels` (no new `gate.mjs`); the eval JSON
  never contains a salary number — pay is merged post-model from `lib/salary.mjs`. Robust JSON parse with
  optional `response_format` guaranteed-JSON (8a.4a). Fairness (8a.6): the CV slice is PII-stripped and a
  degree requirement never auto-zeros under `no_degree`.
- **`jobdar eval --auto [<url> | --next | --all-pending]` (8a.1–8a.3)** — scores roles against the
  configured backend and records each verdict via the existing `--save` path; walks the prescreen-ranked
  queue, one JD per request; minimal-slice (JD + PII-stripped CV excerpt only).
- **`jobdar calibrate` (8a.5)** — opt-in live scorer over a hand-banded set (`data/calibration.json`),
  reporting per-tier band agreement; every clamp override is logged to a gitignored `data/clamp-log.jsonl`
  (no CV text). The pure agreement/scoring functions are unit-tested; the live scorer is a command, never `npm test`.
- **Batch economics (8a.7) + prompt caching (8a.8):** `eval --auto --all-pending --batch` submits one
  Message Batches job on the api backend (50% price) instead of N live calls; the byte-stable rubric prefix
  is marked `cache_control` on the api path. (`lib/eval_ops.mjs` + `inference.submitBatch`.)
- 19 new offline tests (74 → 93) via loopback mocks — scorer, clamp/gate, pay-merge, no-degree fairness,
  JSON parse, batch wire-format, agreement. Still fully offline; EN/ES parity maintained.

### Fixed
- Hardening from an adversarial review (15 findings triaged): the CV PII-strip no longer eats résumé date
  ranges like `2019-2023` (it matched them as phone numbers, corrupting the experience/level-fit signal);
  `eval --auto <url>` now scores the named URL (the value-less flag had swallowed it into `flags.auto`);
  `clampVerdict`/`buildEvalUser` are null-safe on partial gate objects and `clampVerdict` accepts stringy
  negatives; `parseEvalJson` falls back to a balanced-brace scan past trailing prose; the batch path counts
  JD-fetch failures and attributes the model; `submitBatch` checks every HTTP status; `bandAgreement`
  ignores out-of-tier expected bands; and stale "next: Phase 8a" framing was cleared from AGENTS.md + the
  ROADMAP banner.

Deferred: 8a.9 (targeted escalation ladder) — the roadmap marks it optional; a follow-up. The grammar-JSON
path (8a.4a) is wired but defaults to robust prompt-parse on backends without `response_format` (this
machine's winc.cpp jobdar.3).

## [1.19.0] — 2026-06-13

**Phase 8b — on-device inference via winc.cpp (the new default backend).** The model becomes a swappable
backend: the same evaluation brain runs against a fully local model with no key and no cost. Verified
end-to-end on macOS against a live `winc serve --eval` (Qwen3.5-4B) — `/health` + a real eval round-trip
scoring a canary role, zero external network.

### Added
- **`lib/inference.mjs` — one Messages-API client for both backends.** winc.cpp serves `/v1/messages`
  natively on localhost, so a single tiny client covers local and api (BYO key) — only the base URL and
  auth header differ. `resolveBackend`/`selectActive` resolve `inference: local | api | auto` (auto =
  local when winc is up, else api when a key exists); `backendHealth` probes `GET /health`; `evaluate`
  runs one role and `parseVerdict` reads the modes/eval.md score/band/recommendation; the Messages-API
  `usage` block is captured for per-eval token transparency. Loopback-only for the no-TLS local path;
  HTTPS + key enforced for api.
- **`jobdar backend` command (EN/ES)** — `backend` (status: backend, URL, live-or-not), `backend --check`
  (the verification gate: `/health` + one real eval round-trip, printing score/band/model/tokens), and
  `backend --install` (delegates the model pull + serve to winc; jobdar orchestrates + verifies, and
  prints the exact install path when winc is absent).
- **8b.3 — alternate local runtimes (Ollama / llamafile).** `inference_runtime: winc | ollama | llamafile`
  behind the same interface: winc speaks the Messages API; Ollama/llamafile speak OpenAI chat-completions,
  so a `callOpenAI` shim (with the usage block mapped back to the Messages shape) covers them. Per-runtime
  default URL + liveness path (Ollama has no `/health` → `/api/tags`); new `local_model` field for the
  runtimes that need a model id (winc `--eval` auto-picks). winc stays the documented happy path. 10 new
  offline tests via loopback mock servers (74 → 85 passing, still no network).

### Changed
- **Default backend flipped to `local` (winc.cpp)** in `PROFILE_DEFAULTS` and the `jobdar init` wizard
  (local is now listed first and is the default; api is the opt-in accuracy upgrade) — private, no key,
  no cost out of the box. New `inference_url` profile field (blank → winc default `http://127.0.0.1:8080`).

### Fixed
- Hardening from an adversarial review (21 findings triaged): `parseVerdict` now reads the band from the
  score line's tag only (preamble prose like "don't rule it out…" can't hijack it) and rejects
  off-rubric numbers (a `10`/`50` from a drifting model is unparsed, not a truncated wrong score);
  `resolveBackend` threads the injected env to the API key (true pure function); `callMessages` never
  stringifies an odd content shape to `[object Object]`; the `--check` canary points at `winc serve
  --eval` when a healthy server replies empty (the bare-`winc serve` trap); and stale "Phase 8 / arrives
  in Phase 8" framing was cleared from `init`, `AGENTS.md`, `SECURITY.md`, `docs/legal.md`, and ROADMAP 6.4.

Scope notes: 8b.5 (confidential-cloud) remains future (documented-only); the full
`eval --auto` batch UX is Phase 8a, which reuses this exact client with a different base URL. winc.cpp
itself ships from its own repo (the `winc-jobdar` branch) — these are the Jobdar-side integration pieces.

## [1.18.1] — 2026-06-13

Patch: harden Phase 7.8 against 7 findings from an adversarial multi-agent self-review — all latent at
shipped defaults (none broke the 1.18.0 tests), now covered by new regression assertions.

### Fixed
- **`lib/html.mjs decodeEntities` is single-pass** — no double-decode of `&amp;#x…;` (stays `&#x…;`),
  and capital-`X` hex entities (`&#X2014;`) decode correctly.
- **`lib/dates.mjs normalizeResumeDates` fires only in a true range context** (right after a dash, or a
  4-digit year + connector), so résumé prose like "promoted to present role", "to current standards",
  or "present-day" is no longer rewritten to a date. `monthYear` rejects an out-of-range month (`2026-13`)
  instead of clamping it.
- **`lib/prescreen.mjs blendSalary` floors the blend at 1** — a high `score_weights.salary` can no longer
  push a non-screened, below-target role to score 0 (where 0 means "screened"). The 4.5-honesty
  invariant — pay nudges rank but never screens a role out — now holds at any weight.

## [1.18.0] — 2026-06-13

**Phase 7.8 — deterministic data quality (salary, dates, dedup).** The zero-token cleanup pass before
the Phase 8 inference work: it makes the pipeline's pay, dates, and rows trustworthy without a model.
Validated against a 100-JD corpus fetched live from 17 Greenhouse boards on macOS (committed as the
acceptance set), then adversarially verified — 95% extraction precision after the fixes below.

### Added
- **`lib/salary.mjs` — deterministic STATED-pay extraction (7.8.1, rec-spec §1).** `extractPay(jd)`
  reads pay via five ordered rules (hourly range ×2080, single hourly, annual range with K-suffix +
  20k–600k sanity bound, single annual, location-tiered non-HCOL selection for a Midwest/SE
  candidate); the model never produces a number. `bandVsTarget(pay, target)` scores fit against
  `target_salary` with a **lenient `near` band** — a role whose top pay is within `SALARY_TOLERANCE`
  (5%) under target is caught (not rejected) at a slightly reduced score, ramping linearly to 0 at
  `SALARY_FLOOR` (15%) under. Bands: **above / within / near / below**. Wires the previously-dormant
  `target_salary` + `score_weights.salary`. **Never a gate** — pay only nudges the prescreen rank.
- **`lib/dates.mjs` — résumé date normalization (7.8.2, rec-spec §3a).** `normalizeResumeDates(text,
  today)` resolves an open-ended "Present"/"Current" in a date range to today's month-year (prose
  untouched), so an eval can't misread "Mar 2025 – Present" as future employment. `jobdar eval` now
  prints the current date; `modes/eval.md` instructs the model to use it.
- **Near-duplicate dedup (7.8.3, rec-spec §5).** `mergeScanned` now collapses a second posting of the
  same role (normalized company + title + canonical metro, via the new `regions.mjs canonicalLocation`)
  into an **alias on the survivor** (tracked > evaluated > earliest first-seen) instead of a duplicate
  row; `recordEval`/`recordPrescreen`/`setStatus` resolve an alias URL to its survivor before writing,
  and `prune` keeps a survivor whose alias is still live. New `pay` + `aliases` pipeline columns.
- **Committed salary acceptance corpus** at `test/fixtures/salary-corpus.json` (100 live JDs) + 13 new
  offline tests covering the five rules, leniency, false-positive guards, entity/USD ranges, dedup,
  dates, and `canonicalLocation`. `npm test`: 74 passing, 0 failing, still fully offline.

### Fixed
- **`lib/html.mjs decodeEntities` now decodes `&mdash;`/`&ndash;` (and `&rsquo;`/`&ldquo;`/`&rdquo;`/
  `&hellip;`/`&bull;`/`&deg;`/… + hex `&#x…;`).** Greenhouse encodes salary ranges as
  `$73,125&mdash;$117,000`; leaving the dash entity undecoded made a range parse as its floor only —
  it silently truncated 34% of extractions in testing. The fix helps every JD consumer, not just pay.
- Salary extraction is robust to a `USD`/`US$` suffix between a figure and the separator
  (`$143,000 USD - $177,000 USD`), rejects OTE/on-target-earnings ranges as base pay, rejects bare
  numeric ranges (percentages, year-counts, headcounts), and skips foreign-currency figures.

### Changed
- **`modes/_shared.md` (+ Spanish peer): removed the stale `lib/scoring.mjs` pre-score reference
  (7.8.4)** — that module was already deleted; over-experience screening is the zero-token prescreen
  (`YEARS_CEILING`), and the model does the nuanced read. Documented the new STATED-pay band there and
  in `modes/eval.md`. `target_salary`/`score_weights.salary` are now live (no longer dead config).

## [1.17.1] — 2026-06-13

Roadmap: resolve the two open build-blocking decisions so Phase 7.8/8 implementation starts unblocked.
Planning only — no code.

### Changed
- **Eval bands DECIDED:** the eval verdict uses the **shipped** `lib/evaluations.mjs` `BANDS`
  (Apply ≥ 4.0 / Research ≥ 3.5 / else Don't). The 8a.4 draft's ≥3.5/≥2.0 is dropped; the reconcile
  warning is removed.
- **BLS data source DECIDED — keyless OEWS bulk download, no key, no account.** Verified that the BLS
  v2 API requires per-user registration (not out-of-the-box) and keyless v1 caps at ~10 requests/day,
  while OEWS data is a keyless direct download (XLSX/TXT at `download.bls.gov` / `bls.gov/oes`). So 8d.2
  ships a national-by-SOC seed floor + grows `data/cache/wages.yml` from keyless bulk downloads sliced
  locally; 8d.2b's `lib/bls.mjs` drops all API-key/registration logic; SECURITY.md outbound hosts become
  `download.bls.gov` / `www.bls.gov`. Open Decision #8 resolved; the 8d Risk row narrows to bulk-file
  size/format/cadence.
- **New governing principle — "out of the box with winc":** no feature may require an external account
  or manual key generation to work; prefer the keyless path even at the cost of more code. Operationalized
  by 8b.0 (auto-install), 8b.4 (local inference default), and 8d.2 (keyless wages).

## [1.17.0] — 2026-06-13

Roadmap: reconcile with the updated `rec-spec.md` + winc-jobdar `1.21.3-jobdar.4`. Planning only — no
code. Brings the measured §3 eval-pipeline refinements (a 72-eval A/B/C/D study) and the now-shipped
winc grammar path into the Phase 8 plan so implementation can begin against a flush roadmap.

### Added
- **8a.4a — grammar-constrained structured output:** the eval call uses winc's
  `POST /v1/chat/completions` with `response_format=json_schema` (the 8a.4 schema) for guaranteed valid
  JSON. **Winc side is already shipped** (winc-jobdar 1.21.3-jobdar.4: the eval profile advertises the
  endpoint on ready; the router preserves `response_format` across both paths, regression-tested). Other
  jobdar calls stay on `/v1/messages`.
- **8a.4b — in-band requirements-check (measured win):** the eval schema adds a `required` block
  (`{min_years, certs[], degree, candidate_meets_all}`) filled FIRST; best form passes prescreen's
  quote-backed requirements into the prompt and has the model fill only `candidate_meets_all`. Measured
  +reqcheck: Qwen-4B 4/6→6/6, gemma 2/3→3/3, Qwen-2B 1/3→2/3 gating (~+90 tokens). Few-shot examples
  **rejected** (backfired — leniency + JSON corruption 6/6→4/6).
- **8a.9 — targeted escalation ladder (optional):** run gemma on every role, re-score only borderline/
  negative verdicts on Qwen-4B — recovers the small model's over-strict misses without paying 4B latency
  everywhere.
- **8a.4 cert gate:** extend `lib/prescreen.mjs extractLicense` to promote a stated-**required** cert
  (e.g. "PMP required") from flag → hard gate for users who lack it.

### Changed
- **winc dependency pinned to `1.21.3-jobdar.4`** (was jobdar.3) and the 8b contract note now documents
  **two surfaces** — `/v1/messages` (general) + the guaranteed-JSON `/v1/chat/completions` eval path.
- Milestone-table eval-tuning range widened `8a.4–8a.8` → `8a.4–8a.9`.
- `rec-spec.md` now carries a STATUS header marking it absorbed into the roadmap (roadmap is
  authoritative; the doc remains the measured evidence + the winc-side contract).

## [1.16.0] — 2026-06-13

Roadmap: fold in the 2026-06-13 eval + pay-data study (`rec-spec.md`) and pin the winc dependency to
the `winc-jobdar` branch. Planning only — no code yet; every item is a roadmap step for the phases
below. Verified against the live code + the newest winc-jobdar (`1.21.3-jobdar.3`) by a 7-track
cross-analysis.

### Added
- **NEW Phase 7.8 — Deterministic eval-precision primitives (zero-token, NEXT BUILD, before Phase 8):**
  `lib/salary.mjs` (deterministic pay extraction + `bandVsTarget`; the model never produces a number),
  `lib/dates.mjs` (résumé date normalization — fixes the "Mar 2025–Present read as future" defect),
  near-duplicate dedup in `mergeScanned` (company+title+canonical-location, alias-on-survivor), a
  config/rubric cleanup of the removed-`lib/scoring.mjs` residue, and the Windows test-fixture
  migration. Drawn from the study's measured defects; reuses the shipped prescreen conventions.
- **Phase 8b — new step 8b.0:** `jobdar backend --install` one-command bootstrap (winc setup → tiered
  model pull → `winc serve --eval` → `/health` canary), target fully-featured < 10 min; the Phase 9
  first-run prototype. Plus the cross-repo ask for prebuilt `-jobdar.N` releases.
- **Phase 8d — new sub-steps 8d.2a/8d.2b:** `lib/pay.mjs` three-layer `resolvePay` (stated → comparable
  → BLS, mandatory source label) and `lib/bls.mjs` on-demand fetcher with a national-adjusted fallback;
  the §2c hard split (model routes SOC/seniority, software owns every number).
- **New Open Decision (#8):** BLS API-key model (recommend ship-no-key + national seed floor +
  user-paste on init). **New Risk row:** BLS live-API-vs-annual-bulk + rate-limit + new outbound host.

### Changed
- **Phase 8 reordered earlier still:** Phase 7.8 (zero-token) now precedes the 8b winc build; the
  milestone table renumbers around it.
- **8b dependency pinned to the `winc-jobdar` branch** (`1.21.3-jobdar.3`) + `winc serve --eval`; the
  stale "origin/master v1.4.5 / `winc serve`" note is replaced (master is now v1.21.2, and bare `serve`
  runs reasoning ON → empty content). 8b.2 liveness = `GET /health`; model choice delegated to winc's
  tiering (gemma4-e2b < 5 GiB / qwen3.5-4b ≥ 5 GiB; qwen3.5-2b floor-only). 8b.1 surfaces Messages-API
  `usage` as a per-eval cost; 8b.4 flips `PROFILE_DEFAULTS.inference` `api`→`local` (Open Decision 2).
- **REVISE 8a.4:** lock the eval JSON to exclude `salary_fit` (band merged post-model); the requirement
  gate/clamp **reuses the shipped `lib/prescreen.mjs` extractors — no new `lib/gate.mjs`**; reconcile the
  draft band thresholds (Apply ≥3.5) against the shipped scale (`BANDS`: Apply ≥4.0 / Research ≥3.5).
- **REVISE 8a.5:** add the clamp-override log + per-tier agreement; move the live-backend scorer out of
  `npm test` into an opt-in `jobdar calibrate` (preserves the offline-test invariant).
- **REWRITE 8d.2:** from a static shipped `data/seed/wages.yml` to an on-demand growing
  `data/cache/wages.yml` (+ a small national-by-SOC seed floor); preserve the metro COL index 8d.3/8d.4
  depend on.

## [1.15.0] — 2026-06-12

Phase 7.7 — apply-likelihood. Stop evaluating jobs you were never going to get; start warming up
the ones you might. Built from real beta pain (evals wasted on hard-gated roles).

### Added
- **`jobdar prescreen`** (`lib/prescreen.mjs`, `lib/commands/prescreen.mjs`) — the zero-token gate
  between scan and eval. Fetches each pending role's JD politely (sequential, 800 ms pacing) and:
  - **screens hard gates with a QUOTED reason** — years-required vs your level(s) (entry >2 /
    mid >5 / senior >10; the lowest stated floor counts; "10 years of innovation" never matches),
    an ACTIVE security clearance (TS/SCI etc.), and degree gates (`yes/no/unclear`, with
    "or equivalent experience" downgrading to unclear). Under `no_degree` a degree ask flags a
    stretch and **never** screens (the 4.5 rule); `include_degree_required_roles: false` makes it
    a screen. Soft signals (obtainable clearance, no-sponsorship, license/cert) only flag.
  - **ranks the rest 0–100** by skill overlap (cv.md ∩ JD vocabulary, identical extraction on both
    sides) + posting freshness (`posted`/`first_seen`) + headroom minus soft flags. An unreachable
    JD scores neutral and is never screened.
  - Nothing is hidden silently: screened rows keep `screen_reason` on the pipeline (new
    `prescreen` + `screen_reason` columns; old pipeline files read fine), print with their quoted
    reason, and `eval --next --include-screened` re-admits them.
- **`eval --next` now serves the prescreen-ranked queue** (likelihood desc, then freshness) and
  skips screened + human-tracked rows by default; tells you how many are screened out and why.
- **`jobdar outreach`** (`lib/outreach.mjs`, `lib/commands/outreach.mjs`) — the referral lever,
  polite by construction:
  - **people-finder**: deterministic LinkedIn people-search LINKS (recruiters/TA; likely hiring
    manager via a level-stripped role title; company people). The user browses and picks —
    **Jobdar never scrapes LinkedIn and never sends a message.**
  - **cadence enforced in code**: a gitignored ledger (`data/outreach.tsv` — name/title/channel/
    date only) caps contacts at 2 per role, one thread per person, ONE follow-up ripe after ≥5
    business days (`--due` says when), hard stop after — no override flag exists for the stop.
  - **draft lint** (`--lint <file|->`): rejects >300-char LinkedIn notes, leftover
    `{placeholders}`, and drafts missing the recipient's name. Refusals exit non-zero.
- **modes/outreach.md + modes/es/outreach.md** — full paste-to-personalize flow: the user pastes a
  person's public headline; it feeds ONE draft and is never written to disk (on the winc.cpp
  default backend it never leaves the device at all). Cadence + lint steps spelled out for the
  model; EN/ES parity maintained, 47 new i18n strings per language.
- 11 new tests (62 total): gate extraction, screen decisions, scoring, queue ordering, pipeline
  columns, people-finder links, business-day math, cadence enforcement, draft lint.

### Changed
- **ROADMAP restructured: Phase 8b (winc.cpp on-device inference) is now the NEXT build**, ahead
  of 8a — it's the default backend everywhere and the engine the Phase 9 web + iOS/Android apps
  embed. 8a follows as the opt-in accuracy upgrade and gains two steps: **8a.7** bulk evals via
  the Message Batches API (one role per request — never multi-JD prompts — at 50% price) and
  **8a.8** prompt-caching the byte-stable rubric+CV prefix. New Phase 7.7 section records this
  release.

### Fixed
- `bin/jobdar` now respects a command's `process.exitCode` — refusals (outreach cadence, tracker
  `--set` misuse) previously printed an error but exited 0.

## [1.14.1] — 2026-06-10

Docs: the roadmap now shows at a glance what's shipped — plus the pending portability-test fix.

### Changed
- **ROADMAP completion marks** — every phase now carries an explicit status line (✅ shipped /
  🔶 partial / ⬜ not started), and the two mixed phases mark per step: 0.2 is 🔶 (name locked;
  the trademark/domain/GitHub-org externals stay open — the sole 7.5 blocker), and Phase 7 reads
  7.1–7.4 ✅ / 7.5 🔶 blocked / 7.6 ⬜ ready-to-start. Not-yet-started phases (8a–8e, 9) point at
  their milestone row in the build-order guide. No code changes.

### Fixed
- **Portability test no longer assumes a personal `config/profile.yml` exists** — that file is
  gitignored, so on a fresh clone (and CI) the 1.14.0 test failed even though the code was correct.
  The test now asserts the resolution *rule*: profile present → repo-local home; absent → `~/.jobdar`.

## [1.14.0] — 2026-06-10

Portability: one relocatable user-data home; no path coupling to the install dir.

### Added
- **`JOBDAR_HOME`** — one variable relocates ALL user data (config + data + output). Resolution:
  `JOBDAR_HOME` → repo-local mode (a checkout with its own `config/profile.yml` stays a self-contained,
  movable unit) → **`~/.jobdar`** (the default for global installs, so user data never lives inside
  `node_modules` where an update would wipe it). Per-dir `JOBDAR_CONFIG_DIR`/`JOBDAR_DATA_DIR`/
  `JOBDAR_OUTPUT_DIR` overrides still win. Moving devices = copying one folder — verified end-to-end
  (fresh init → scan → copy home → doctor/tui read everything on the "new device").
- `jobdar doctor` now prints the active user-data home.

### Fixed
- **i18n tables decoupled from the user config dir** — they're a package asset and now always load from
  the install root. Previously, pointing `JOBDAR_CONFIG_DIR` (or running with a fresh home) degraded
  every UI string to its raw key (`cli.usage`). Regression-tested via subprocess.
- `jobdar init` / `jobdar seed --write` create the config dir if missing (first run against a fresh
  `JOBDAR_HOME` / `~/.jobdar` no longer assumes the repo's `config/` exists).
- `jobdar pdf` prints output paths relative to your cwd instead of the install dir.
- Version lockstep: `.claude-plugin/plugin.json` and the doc banners caught up (the 1.13.0 release bumped
  `package.json` only).

### Notes
- Audit found **zero hardcoded absolute paths/usernames** in code or installers; ports are
  flag-overridable. The flaws were all *install-dir coupling*, now removed.

## [1.13.0] — 2026-06-10

The build-order implementation guide: every remaining phase mapped step-by-step, eval-tuning
research in hand, and a slightly faster scan.

### Changed
- **Scan concurrency pool raised 3 → 4** (`scan.mjs`) — one more employer board overlapped per scan;
  per-provider politeness pacing is unchanged.
- **Default inference backend decided: local via winc.cpp, everywhere** (ROADMAP 8b.4; Open Decision 2
  resolved) — private, free, no key. BYO-key API becomes the opt-in accuracy upgrade.

### Added
- **ROADMAP: build-order implementation guide** covering everything unfinished — closed beta (7.6) →
  8a automated eval (+ new 8a.5 calibration set, 8a.6 fairness guards) → 8b winc.cpp-default backend →
  **new Phase 8c** (PDF résumé/JD understanding via deterministic extraction + model structuring),
  **new Phase 8d** (offer evaluation with shipped BLS wage context, `jobdar offer`), **new Phase 8e**
  (the headless engine contract — `lib/engine.mjs` + `jobdar serve` — that the web **and mobile** apps
  plug into) → 7.5 npm publish → Phase 9 (retitled web **and mobile** apps, new step 9.8).
- **Eval-tuning research notes** (`docs/eval-tuning-research.md`) — decomposed rubric design with
  weights and band thresholds, calibration-set practice, fairness guards for the no-degree path,
  offer-evaluation data sources, and the PDF-extraction library survey backing 8c.

## [1.12.1] — 2026-06-09

Privacy hotfix: personal config must never reach git or npm.

### Security
- **`config/profile.yml` and `config/portals.yml` are now gitignored and untracked** (plus any
  `profile.yml.*` backups). The profile carries PII — name, metro, target salary — and the portal list
  reveals your job-search targets; both are created locally by `jobdar init` (from your answers or an
  uploaded résumé) and stay on your machine. The repo ships PII-free **`config/profile.example.yml` /
  `config/portals.example.yml`** templates instead.
- **npm `files` no longer packs `config/` wholesale** — only `config/i18n/` + the two example templates
  ship, so a published tarball can never include a real profile.
- **Git history scrubbed**: all past commits of `config/profile.yml`, `config/portals.yml`, and a tracked
  profile backup were removed from history and the remote was force-updated — previously, real names,
  metros, and a salary target were visible on GitHub.
- Added a privacy regression test (gitignore coverage + npm whitelist + templates present).

## [1.12.0] — 2026-06-09

Phase 5.5 — provider expansion. Six scanner providers, one contract.

### Added
- **Lever provider** (`providers/lever.mjs`) — unauthenticated `api.lever.co` postings list + per-role
  detail (`descriptionPlain`) for eval; detects `jobs.lever.co/{site}` (and `jobs.eu.lever.co`).
  Live-verified: Spotify (147), Zoox (220), Octopus Energy (163), with JD text flowing.
- **Ashby provider** (`providers/ashby.mjs`) — unauthenticated `api.ashbyhq.com/posting-api/job-board/{org}`;
  detects `jobs.ashbyhq.com/{org}`; JD from the board's `descriptionHtml`. Live-verified: Ramp (110, 4.2k-char
  JD), Replo. Covers the small/midsize startup long tail alongside Lever.
- **Generic JSON-LD provider** (`providers/jsonld.mjs`, **explicit opt-in** via `provider: jsonld`) — reads
  schema.org JobPosting/ItemList embedded in any careers page, SSRF-pinned to that page's own host. The
  escape hatch for Phenom/SmashFly-style portals that server-render JSON-LD. (Tested: TriHealth's SmashFly
  listing is JS-only — no SSR JSON-LD — so the big Cincinnati systems still need a dedicated reader; see
  ROADMAP 5.5.5.)

### Notes
- Workday quirk tenants diagnosed: `allina`/`methodisthealthsystem` (HTTP 500) and `hca` (HTTP 422) reject
  the standard CXS POST **even with a browser User-Agent** — not UA-gating; needs deeper request
  replication. Tracked as ROADMAP 5.5.4; those portals fail visibly per-portal in a scan, nothing silent.
- ROADMAP restructured per review: new **Phase 5.5** (this release), **Phase 8 split into 8a** (BYO-key
  automated eval — the key `init` stores finally gets used) **and 8b** (on-device via
  **[winc.cpp](https://github.com/samdotson61/winc.cpp)** as the PRIMARY local backend — its
  `llama-server` speaks the Anthropic Messages API natively on localhost, so 8a's client serves both;
  planning tracks the **GitHub repo**, verified against origin/master v1.4.5); 7.5 marked blocked on
  Step 0.2 only; 7.6 beta can start pre-npm.

## [1.11.0] — 2026-06-09

The TUI becomes a workspace, the tracker becomes real, and the pipeline learns freshness.

### Added
- **TUI scrolling overhaul** — mouse-wheel support (alternate-scroll mode `?1007h`), PgUp/PgDn,
  Home/End, `g`/`G`, a **cursor row** (inverse-video) with **⏎/`o` = open the posting in your browser**
  and **`a` = mark applied**, plus a `from–to of N` position indicator. Scroll/cursor clamp against the
  *filtered* view (no more scrolling into blank space under a band filter).
- **Tracker unified with the pipeline** — `applied` (and any canonical state: interviewing, offer, …) is
  now a pipeline **status**: set it from the TUI (`a`) or `jobdar tracker --set <url> <state>` (ES aliases
  accepted). `jobdar tracker` and the dashboard's tracker card + funnel "Applied" stage read straight from
  the pipeline — the dead never-written `tracker.tsv` is gone, and an eval refresh never demotes a
  human-tracked status.
- **Freshness** — the pipeline persists each role's **`posted`** (board date) and **`first_seen`** (when
  scan found it); `scan --prune` drops stale `scanned` rows that left every board (your evaluated/applied
  rows are never pruned; ignored under `--company` scans where it would over-prune).
- **`jobdar eval --next`** — pops the freshest pending role (posted desc, then first_seen) and prints its
  JD, so the model loop is "next → score → save" with no URL copying.
- **Dashboard**: each pipeline row's role now links to the live posting.

### Changed
- `scan` runs portals through a polite ×3 concurrency pool (per-provider page pacing unchanged) — a
  38-board healthcare scan no longer crawls one employer at a time.
- Pipeline columns: + `posted`, `first_seen` (header-based reads keep old files compatible; the next scan
  rewrites the file in the new shape).

## [1.10.0] — 2026-06-05

Dashboard polish: sortable columns + sector & location breakdowns.

### Added
- **Click-to-sort columns** on the dashboard pipeline table (score · band · role · company · location) —
  a tiny inline vanilla-JS sorter (no libraries), with a ▲/▼ indicator, persisted in `sessionStorage` so
  the sort survives the page's auto-refresh. Score sorts numerically, band by rank, the rest alphabetically.
- **Two analytics charts** — **By sector** (joins pipeline companies to the seed catalog's sector metadata)
  and **By location** (buckets each role's location into state / Remote / Intl / Other). Both stacked by
  band, server-rendered inline SVG like the rest — still no JS libraries, nothing leaves your machine.

### Changed
- `analyze()` / `renderDashboard()` accept the employer `catalog` to power the sector breakdown;
  `runDashboard` passes `loadEmployers()`.

## [1.9.0] — 2026-06-05

`jobdar dashboard` now mirrors the TUI and adds an analytics section with charts.

### Added
- The web dashboard surfaces the **scored pipeline** (TUI parity): every role with its fit score, band,
  role, company, and location; **Apply / Research / Don't / Pending count cards** that double as band
  filters (click → `?band=…`, refresh-safe); pending roles read "pending eval" until the model scores them.
- An **Analytics** section with four server-rendered **inline-SVG charts** — no JS libraries, no CDN,
  nothing leaves your machine: **band distribution**, **score histogram** (0–5), **top companies** stacked
  by band, and a discover → evaluate → apply-tier → applied **funnel** — plus an "X of Y evaluated · avg
  fit Z" summary.

### Changed
- `renderDashboard` now takes `{ pipeline, tracker, view }` (was a single `rows` = tracker). The
  application-tracker and portals cards remain; the page still auto-refreshes and never phones home.

## [1.8.0] — 2026-06-05

Real Midwest & Southern employers via Workday + iCIMS. Greenhouse skews startup/tech, so the regional
economy — especially **healthcare** — was missing. Added 35 live-verified health systems & large employers.

### Added
- **35 live-verified employers** in `data/seed/employers.yml`, on Workday + iCIMS (the ATSs that run
  hospitals, insurers, manufacturers, retail):
  - **Midwest +21** (catalog 17 → 38): Cleveland Clinic, OhioHealth, Nationwide Children's, Bon Secours
    Mercy (Cincinnati), Corewell, Trinity, Advocate, Sanford, Gundersen, ThedaCare, Kettering, Carle, OSU
    Physicians, The Methodist Hospitals, Children's Mercy KC, Ascension WI, Aspire Indiana, Benedictine +
    Nationwide (insurance), Caterpillar (manufacturing), Kohl's (retail).
  - **Southeast (new region coverage) +11**: Vanderbilt UMC, Ochsner, Baptist Health (KY / Jacksonville /
    Montgomery), AdventHealth, Methodist Le Bonheur, Prisma, Piedmont, Bayfront + Lowe's.
  - **Southwest +3**: Cook Children's, USAA, Banner Health.
- Each was verified live **against Jobdar's own Workday/iCIMS providers** (not just curl) and its identity
  confirmed by job location — excluding token traps (e.g. an HCA tenant serving only UK roles, Aurora-NJ
  vs Aurora-WI) and JS-only/empty boards the zero-token path can't read.

### Fixed
- **`jobdar seed` curation filters**: `--sector` is now honored, and `--metro` matches case-insensitively as
  a *contains* (so `--metro Cincinnati` finds "Cincinnati, OH"), with `;` separating multiple metros
  (a metro is itself "City, ST", so the old comma-split was wrong).

### Notes
- These are large employers — a full multi-region scan now fetches a lot. Curate with
  `jobdar seed --region <r> [--sector healthcare] [--metro "Cincinnati"] --write`, or scan one via
  `jobdar scan --company "<name>"`. Some systems run Taleo/Phenom/Oracle (not Workday/iCIMS) and were
  excluded; a couple of iCIMS tenants are JS-only and need `--playwright`.

## [1.7.0] — 2026-06-05

Expanded the Midwest seed catalog with smaller & midsize employers — markets where applicant
competition is lighter (the career-ops "apply local/smaller first" strategy).

### Added
- **12 live-verified Midwest employers** in `data/seed/employers.yml` (catalog goes from 5 → 17):
  **84.51°** (Cincinnati), **Path Robotics** (Columbus), **May Mobility / Censys / Workit Health**
  (Ann Arbor), **Greenlight Guru** (Indianapolis), and **SpotHero / Amount / Sprout Social /
  Civis Analytics / Cameo / Kalderos** (Chicago).
- Each was verified live against the Greenhouse API and its identity confirmed by job location, so token
  collisions (e.g. `relativity` → Relativity **Space** in California) and offshore-only boards (Sezzle,
  Nerdy) were excluded rather than added blind.

### Notes
- `jobdar seed --region midwest --write` materializes all 17 into `config/portals.yml`. A live scan
  discovered **~120** entry/mid Midwest + remote-US roles across them (up from ~48) — much of the new
  volume from less-fierce metros (Columbus, Ann Arbor, Indianapolis).

## [1.6.0] — 2026-06-05

Provider parity: Greenhouse, Workday, and iCIMS now share one contract — uniform discovery + an
eval-time JD fetch — so evaluation works the same regardless of which ATS a role came from.

### Added
- **`fetchJob(url)` on every provider** — pulls one role's full job description for the model's `eval`:
  Greenhouse via the board detail API, Workday via the CXS `…/job{externalPath}` detail endpoint, iCIMS
  via the role page's JSON-LD (in the `?in_iframe=1` view, where the JobPosting actually lives). A new
  `fetchJobDescription(url)` registry helper routes any job URL to the right provider.
- **`jobdar eval <url>` now fetches the JD for you** and prints it, so the model can score it without its
  own fetch tool (and the API / on-device backends in Phase 8 get the JD uniformly). Verified live:
  Greenhouse ~5.5k, Workday (Salesforce) ~7.5k, iCIMS (Covenant Health) ~4.1k chars.

### Changed
- **Discovery is now uniform across all three providers** — `fetch()` returns the same lightweight shape
  (`title · url · company · location · postedOn`, no JD). Greenhouse no longer pulls full descriptions in
  its bulk list (dropped `?content=true`), so scans are lighter; the JD is fetched per-role at eval time.
- `decodeEntities` now also handles `&nbsp;`, so stripped JD text reads cleanly.

### Notes
- iCIMS JD coverage is best-effort (JSON-LD in the iframe view); JS-only tenants still need `--playwright`.
  Workday and Greenhouse JDs come straight from their JSON endpoints.

## [1.5.0] — 2026-06-05

Scan-vs-score split (career-ops architecture): the deterministic tool only **discovers** roles — the
**model** scores them. No score appears anywhere until an actual `eval` has run.

### Changed
- **`scan` no longer scores.** It discovers + filters roles (by level — including the executive drop — and
  region) and writes them to the pipeline as `status: scanned` with **no fit score**. The old
  "Scored N → Apply/Research/Don't" summary is gone; scan now points you to `eval`.
- **`jobdar tui` shows discovered roles as "pending eval"** — no band/score until the model has scored
  them. Evaluated roles show the model's score + Apply/Research/Don't band, color-coded; a new `p` key
  filters to pending. (The web `dashboard` only ever showed the application tracker — unchanged.)
- The eval rubric (`modes/_shared.md` + `modes/eval.md`, EN + ES) now scores on the **0.0–5.0** scale with
  **Apply / Research / Don't** bands (was 0–100 / Strong-Good-Stretch-Skip), matching the pipeline + TUI.

### Added
- **`jobdar eval` is no longer a stub.** Evaluation is model-backed (run it via your AI CLI); the model
  records its verdict with **`jobdar eval --save --url <u> --score <0.0–5.0> [--band …] [--company …]
  [--role …] [--note …]`**, flipping the row to `status: evaluated`. Discovery stays authoritative for
  company/role/location, and a re-scan never clobbers a recorded verdict.
- Pipeline store reshaped to `company · role · url · location · score · band · recommendation · status ·
  updated`, read by header name (tolerant of older files).

### Removed
- The **deterministic fit scorer** (`lib/scoring.mjs`) and its résumé/location/salary/seniority composite.
  Level-fit is still enforced as a **filter** (executive / above-target titles are dropped during `scan`),
  but judging fit is the model's job now. Recoverable from git if a deterministic pre-rank is wanted later.

### Notes
- Delete or re-scan `data/pipeline.tsv` to move to the new shape; `scan` regenerates it.

## [1.4.0] — 2026-06-05

Scoring tuning — surface only the roles your résumé could realistically land. Fixes a case where a
**Vice President, Product** role scored **4.1 (Apply)** under an entry/mid target, and where a broad
résumé matched almost every role equally.

### Added
- **Executive tier in level classification** (`lib/levels.mjs`): VP / SVP / EVP / "Vice President" /
  President / Chief / C-suite / "Head of" / Director / GM / Founder now read as `exec` — always above the
  highest selectable level, so they're filtered out of an entry/mid (or even senior) scan. The old
  `SENIOR` rule only matched the abbreviation `vp`, so a spelled-out "Vice President" slipped through as
  "unclear" and could ride a keyword match into Apply.
- **Level-fit gate in scoring** (`lib/scoring.mjs` → `levelCap`): a role above your top selected level is
  hard-capped into the **Don't** band (one level over → 2.5; two+ → 1.0), so seniority is a real gate —
  not one weighted term a high keyword overlap can outvote.

### Changed
- **Résumé fit now drives the score and actually discriminates.** Greenhouse postings carry the full JD
  through to scoring — the provider requested `?content=true` but was *dropping* `content`, so fit was
  computed on the **title alone** and saturated at 5.0 for every role. The fit score is now
  **title-dominant and de-boilerplated** (generic JD language like "stakeholder / cross-functional /
  strategy" no longer inflates a match), with lenient stem matching so "architect" lines up with
  "architected". Default `score_weights` rebalanced to **résumé 0.7 / location 0.15 / seniority 0.1 /
  salary 0.05** — after the level + region filters run, location and seniority are near-constant, so fit
  should lead the ranking.
- **Unknown salary drops out** of the composite (renormalized) instead of injecting a flat 3.0 that
  inflated every score; the above-target seniority penalty is steeper; an unclear title scores a cautious
  3.0 (was a near-pass 3.5).

### Notes
- The deterministic fit score is a **coarse first-pass filter**, not the final word: it ranks true fits to
  the top (product / data / engineering) and sinks off-domain roles (marketing / legal / sales / finance),
  but a few keyword coincidences can still reach Apply. Run **`jobdar eval <url>`** for the model's
  semantic fit — the real "would this résumé land it?" read (on-device model arrives in Phase 8).
- Re-run `jobdar scan` to re-score your pipeline under the new tuning.

## [1.3.1] — 2026-06-05

### Fixed
- Stale **"Status:" banners** at the tops of `README.md`, `README.es.md`, `AGENTS.md`, `CLAUDE.md`,
  `commands/jobdar.md`, and `.agents/skills/README.md` still read "Phase 0 scaffold" / "Phase 1" — they
  now reflect **Phases 0–7 complete (1.3.x)**. Notably, `commands/jobdar.md` no longer claims the `modes/`
  brain is "skeletons until Phase 1"; it's fully authored (EN + ES). Docs-only — no code change.

## [1.3.0] — 2026-06-05

Résumé build (career-ops "Customize" stage) — completes the pipeline shape: **scan → score → build**.

### Added
- **`jobdar pdf [company]`** — renders your `cv.md` into a clean, **ATS-friendly HTML résumé** (single
  column, standard fonts, semantic headings, no tables/images) under `output/`, tailored/flagged to a
  pipeline role (`--company` / `--url` / positional). Renders to **PDF when Playwright is installed**
  (lazy-imported, opt-in — the heavy dep stays optional); otherwise writes the HTML to print yourself.
- `lib/cv_render.mjs` (zero-dependency markdown → ATS-HTML + role keyword matching). Deep content
  tailoring stays the model's job (the `apply` mode); this stage renders it. `jobdar pdf` is no longer
  a stub.

## [1.2.0] — 2026-06-05

Scan → **score** pipeline (career-ops method): scanned roles are scored 0.0–5.0 and surfaced in the TUI.

### Added
- **Scoring engine** (`lib/scoring.mjs`): a 0.0–5.0 weighted composite from four dimensions — résumé,
  location, salary, seniority — mapped to **Apply (≥4.0) / Research (3.5–3.9) / Don't (<3.5)** bands,
  used as a filter. Location/seniority/salary are deterministic; the résumé dimension is a keyword
  *estimate* (flagged) until a model eval replaces it. Weights are editable in `profile.yml`.
- **Salary** in `jobdar init` + `profile.yml` (`target_salary`, `score_weights`).
- **Scored pipeline store** (`lib/evaluations.mjs` → `data/pipeline.tsv`): one row per job (url · 4
  sub-scores · composite · band · status), deduped by URL, status preserved on re-scan.
- `jobdar scan` now scores every kept role and writes the pipeline, reporting Apply/Research/Don't counts.
- `jobdar tui` now surfaces the scored pipeline: color-coded by band, sort (score / company / band) and
  filters (1/2/3 band · 0 all · c company), with band counts.

### Notes
- Without a `cv.md` and a `target_salary`, those two dimensions read neutral (3.0), so roles cap around
  3.9 (Research) — add them (or run a model eval) to surface Apply-tier roles.

## [1.1.0] — 2026-06-05

### Added
- **`jobdar tui`** — an interactive, zero-dependency terminal dashboard: region/level/language, a
  scrollable application tracker, and the configured portals. Keys: `r` refresh, `q` quit, ↑/↓ scroll.
- The **web dashboard** now lists each portal (company · provider · clickable career link), shows a
  name pill, and auto-refreshes.
- The dashboard link is surfaced everywhere — after `init`/`scan` and in the agent layer (AGENTS.md +
  scan mode): `jobdar tui` or `jobdar dashboard` (http://localhost:4319).

### Fixed
- `jobdar init` no longer skips prompts at a real terminal (stray type-ahead was consumed by the next
  question, blanking the name). Selecting "My own API key" now prompts for the key and stores it in a
  **gitignored** `data/credentials.env` — never in the tracked `profile.yml`.

## [1.0.0] — 2026-06-05

Phase 7 — quality, dashboard, and the 1.0 CLI. **First stable release of the Jobdar CLI.**

### Added
- **`jobdar dashboard`** — a zero-dependency localhost web view (bilingual) of your pipeline: active
  region + level(s) + language, the application tracker, and configured portals. Read-only; never
  phones home.
- **Security policy** (`SECURITY.md`) and a **legal / privacy / responsible-use** page (`docs/legal.md`).
- Security + dashboard tests; CI runs `doctor` + tests + a dry-run scan.

### Security
- Reviewed every provider: per-host SSRF allowlists (Greenhouse / Workday / iCIMS), HTTPS-only,
  `redirect:'error'`, no embedded credentials, per-request timeouts, polite sequential pacing.
  **Zero telemetry** — the only outbound requests are to the public job boards you configure.

### Release notes (EN)
Jobdar 1.0 is a bilingual (English / Español) US job-search CLI for new grads and people entering the
workforce — including no-degree paths. It scans Workday, iCIMS, and Greenhouse employers (live-verified),
filters by your level and region (Midwest by default), tracks applications, and onboards you in minutes
with `jobdar init`. Your résumé stays on your machine.

### Notas de la versión (ES)
Jobdar 1.0 es una CLI bilingüe (inglés / español) de búsqueda de empleo en EE. UU. para recién
graduados y personas que se incorporan al mundo laboral — incluida la vía sin título. Escanea
empleadores de Workday, iCIMS y Greenhouse (verificados en vivo), filtra por tu nivel y región (Medio
Oeste por defecto), registra solicitudes y te configura en minutos con `jobdar init`. Tu currículum se
queda en tu máquina.

### Pending (external)
- npm publish + Claude Code marketplace submission (needs the org from Step 0.2).
- Closed beta (Phase 7.6) with a new grad, a no-degree candidate, a career-changer, and a
  Spanish-preferring user.

## [0.7.0] — 2026-06-05

Phase 6 — effortless install & onboarding. Completes the MVP cut line.

### Added
- **`jobdar init`** — a bilingual interactive setup wizard (`lib/commands/init.mjs` + a zero-dep
  prompt helper that buffers piped input so it's scriptable). Asks language / metro / region / level /
  tuning / inference, then writes `profile.yml` AND materializes `portals.yml` from the region seed
  catalog — no YAML editing. Non-interactive `--defaults`/`--yes` + flag overrides (`--region`,
  `--levels`, `--name`, …) for installers and the agent layer.
- **Zero-config first scan:** after `init`, `jobdar scan` works immediately (seeded portals;
  Playwright/PDF stay optional).
- **One-command install:** `install.sh` (macOS/Linux), `install.ps1` (Windows), and a `.devcontainer/`.
- **Résumé bootstrap** (`lib/resume.mjs`): a pasted/text résumé → `data/cv.md` + prefilled name/metro
  (never invents); PDF/DOCX deferred to the agent layer.
- **Onboard mode** (`modes/onboard.md`, EN + ES) — conversational guided first run.
- **Getting Started** docs (EN + ES) + a troubleshooting page under `docs/`.

### Verified
- The wizard ran end-to-end via scripted input in **both languages** → wrote a valid profile and 5
  seeded Midwest portals, and `jobdar scan` worked immediately. No YAML editing on the non-dev path.

## [0.6.0] — 2026-06-05

Phase 5 — region toggle (Midwest default) + region-aware employer seeds + geo location filtering.

### Added
- `lib/regions.mjs`: US region taxonomy (midwest default; northeast, southeast, southwest, west,
  nationwide, custom) → states + metros, and a deterministic **location filter** that keeps roles in
  the selected region(s) plus remote-US and drops out-of-region / offshore roles (coarse; ambiguous
  locations pass through). `scan` applies it; `scan --regions southwest` overrides per run.
- `data/seed/employers.yml`: a region-tagged employer catalog, **Midwest seeded first** (Enova,
  project44, Hudl, StockX, Jamf — Chicago / Lincoln / Detroit / Minneapolis) plus a partial Southwest
  set — all live-verified to return public postings.
- `jobdar seed [--region <r>] [--metro <m>] [--write]` (`lib/seed.mjs` + `lib/commands/seed.mjs`):
  previews or materializes matching employers into `config/portals.yml` — no hand-editing.
- Region + seed tests covering the gate (Phoenix→AZ, Columbus→OH, offshore blocked, remote-US kept,
  nationwide, midwest↔southwest swap).

### Verified
- Live: `seed --region midwest --write` → scanning the five real Greenhouse boards kept 78 Midwest +
  remote-US roles and filtered out 87 out-of-region/offshore roles. Toggling to `southwest` swaps to
  Carvana / Axon / Self Financial.
- The location filter was checked against **every provider's** real format (Greenhouse, Workday, iCIMS).

### Fixed
- Cross-provider location parsing so region filtering works regardless of which ATS a role came from:
  Workday country-first ("US, Texas, Austin"), Greenhouse bare metros ("Chicago" → IL) plus a broader
  offshore list (e.g. Czechia), and iCIMS `US-{ST}-{City}` — previously empty, so iCIMS roles bypassed
  the region filter; now 50/50 live iCIMS rows resolve a location.

### Changed
- `.gitignore` now ships `data/seed/` while still ignoring runtime `data/`.

## [0.5.0] — 2026-06-05

Phase 4 — level toggle (entry default, mid first-class, senior opt-in) + no-degree tuning.

### Added
- `lib/levels.mjs`: a coarse, deterministic **title pre-filter** derived from `target_levels`.
  Classifies a title (entry / mid / senior / unclear), drops clear out-of-band titles, and passes
  ambiguous titles through to the rubric. `scan` now filters by level and reports what it dropped;
  `scan --levels entry,mid` overrides per run.
- Rubric (modes/_shared.md, EN + ES): level-fit ranking (selected levels rank on merit; only
  above-target leakage is flagged, never hidden), **level archetypes & strategy** (entry/mid/senior,
  incl. skilled-trades/apprentice for no-degree & career-changers), **candidate tuning profiles**
  (new_grad / early_career / no_degree / career_changer), the **no-degree variant** (degree as a soft
  signal; surface "or equivalent experience"; never hide degree-gated roles), and **compensation**
  tuned per level + regional cost of living.
- Eval report now emits `degree_required: yes | no | unclear`; `include_degree_required_roles`
  (default on) keeps degree-gated roles visible (flagged).
- Level tests covering the gate: entry excludes "Senior Engineer" and surfaces "Analyst I",
  `[entry,mid]` admits "Engineer II", `senior` ranks on merit, only above-top is out-of-band.

### Fixed
- **Workday job URLs** were missing the required `/{site}` segment and returned 404. They now build
  `{base}/{site}{externalPath}`. Caught by full live testing and verified against real tenants
  (Intel, Cadence, NVIDIA). `fetch()` also gained an optional `maxPages` bound.

## [0.4.0] — 2026-06-05

Phase 3 — iCIMS provider. Covers the second big US enterprise ATS (health systems, insurers,
manufacturers). iCIMS has no public JSON API, so the default path parses public career pages.

### Added
- `providers/icims.mjs` (`{ id, detect, fetch }`): detects `*.icims.com`, fetches the public
  `/jobs/search` HTML and parses **JobPosting JSON-LD first**, with a DOM job-card fallback that
  parses real iCIMS `iCIMS_JobCardItem` rows (h3 title, query-stripped URLs); paginates via `pr`,
  dedupes by URL, resolves relative URLs, decodes entities.
  SSRF-guarded (`*.icims.com`, HTTPS) and politely paced.
- Opt-in **Playwright** render path for JS-rendered iCIMS widgets (`jobdar scan --playwright` or
  `JOBDAR_PLAYWRIGHT=1`), sequential and lazy-imported so the default install stays light.
- Documented (off-by-default) OAuth2 Job Portal API stub for users with employer credentials.
- `lib/html.mjs` (JSON-LD extraction, entity decode, tag strip) + iCIMS fixture tests.

### Verified
- Live against three real iCIMS hospital tenants (Covenant Health, Prime Healthcare, Northside
  Hospital): 20–50 postings each parsed, normalized, and deduped from server-rendered HTML.

### Notes
- iCIMS is best-effort by nature; coverage varies per employer. In practice the iframe search
  pages are server-rendered HTML (the DOM job-card path handles them, zero-token); JSON-LD tends
  to live on detail pages. Truly JS-rendered tenants need `--playwright` (implemented, not yet
  live-exercised). Location is best-effort and often absent in iCIMS search rows.

## [0.3.0] — 2026-06-05

Phase 2 — Workday provider. Jobdar can now scan the single most common US enterprise ATS,
zero-token, through the public Workday CXS API.

### Added
- `providers/workday.mjs` (`{ id, detect, fetch }`): detects `*.wd{N}.myworkdayjobs.com`, parses
  tenant/shard/site (explicit `site:` wins, else probes common names), POST-paginates
  `/wday/cxs/{tenant}/{site}/jobs`, and normalizes postings to the shared Job shape with absolute
  URLs. SSRF-guarded (HTTPS, host allowlist, `redirect:'error'`) and politely paced between pages.
- `scan --company <name>` filter to scan a single configured employer.
- Workday fixture tests (detect, SSRF host-allowlist rejection, POST pagination + normalize) and
  a documented Workday portal format in `config/portals.yml` (`provider: workday`, `site:`).

### Verified
- Live smoke test against a real public Workday tenant (NVIDIA) returned postings. (A job-URL bug —
  the missing `/{site}` segment — was later caught and fixed via fuller live testing; see Unreleased.)

## [0.2.0] — 2026-06-05

Phase 1 — American-English-first bilingual core. English is canonical; Spanish is a full,
first-class peer; no display strings are hardcoded in code.

### Added
- Authored the agent **brain**: `modes/_shared.md` (rubric, 0–100 scoring bands, level-fit and
  no-degree principles, the rules that never bend) plus `scan`, `eval`, `apply`, `outreach`, and
  `pipeline` modes — in canonical American English.
- **Full Spanish parity** for every base mode under `modes/es/` (natural US Spanish, localized
  output section headers), enforced by a modes-parity test.
- Canonical application **state IDs** in English with Spanish + variant input aliases
  (`lib/states.mjs` + `templates/states.yml`); the tracker now stores IDs and shows localized labels.
- Bilingual docs: `README.es.md` (full parity) + a 🇺🇸/🇲🇽 language switcher on both READMEs.

### Changed
- Bumped to 0.2.0; the AGENTS.md mode table reflects the authored modes.

### Notes
- Generated artifacts (cover letters, outreach, reports) follow the user's `language` via the
  parallel EN/ES mode files. The prose itself is produced by the configured inference backend
  (your AI CLI/API today; the on-device model lands in Phase 8).

## [0.1.0] — 2026-06-05

Phase 0 — Foundation & branding. The repo installs, passes `doctor`, and runs a dry-run
scan; Jobdar-branded throughout; scope locked to EN/ES with a Midwest-default region and an
entry-default level.

### Added
- Two-layer scaffold: a deterministic Node.js layer (`scan.mjs` + `providers/`, `doctor.mjs`,
  tracker) and the Markdown agent brain (`AGENTS.md`, `CLAUDE.md`, `modes/`).
- `jobdar` CLI entrypoint (`bin/jobdar`) with a subcommand router; `scan`, `doctor`, and
  `tracker` implemented; `init`/`eval`/`pipeline`/`pdf`/`dashboard`/`update` are honest stubs
  that name the phase delivering them.
- Greenhouse scanner provider (reference implementation), the `{ id, detect, fetch }`
  provider contract + registry, and an SSRF-guarded HTTP helper (`lib/http.mjs`).
- Bilingual i18n string tables (`config/i18n/{en,es}.yml`) — no hardcoded display strings;
  a test enforces EN/ES key parity.
- Default config: `config/profile.yml` (Midwest region, entry level, English; no PII) and a
  stub `config/portals.yml`; canonical application states in `templates/states.yml`.
- `doctor` treats PDF and Playwright as **optional** (warn, never fail).
- Claude Code plugin manifest (`.claude-plugin/`), the `/jobdar` slash command, and the
  `.agents/skills/` placeholder.
- Repo hygiene: Apache-2.0 `LICENSE` + `NOTICE`, `.gitignore`, a GitHub CI workflow, and
  issue/PR templates. Zero-dependency test runner (`test-all.mjs`).

### Notes
- The GitHub org/repo (`getjobdar/jobdar`) and the npm name are placeholders pending Step 0.2
  (formal trademark search + domain/org grab).
- The plugin manifest should be validated against the current Claude Code plugin spec before
  publishing (Phase 7.5).
