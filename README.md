# Jobdar

**🇺🇸 English** · [🇲🇽 Español](README.es.md)

A bilingual (American English / Español) US job-search command center for **new grads and people breaking
into the workforce** — including those **without a college degree**. **Region-adaptable** (Midwest by
default; toggle to South, Southwest, Northeast, West, or nationwide) and **entry-level by default** (toggle
to mid-level, and senior when you choose it).

Jobdar scans company career pages (with first-class support for **Workday** and **iCIMS**, the ATSs that
dominate US enterprise employers), evaluates each role against your résumé, tailors an ATS-friendly CV and
cover letter, and tracks every application.

**What Jobdar is for: finding the jobs you are likely to be interviewed for.** Every score is Jobdar's read
of how the person screening applications would see your résumé against that posting. **Apply** means an
interview is likely, **Research** means it's possible but there's a gap worth checking first, and **Don't**
means it's unlikely as things stand. A score doesn't measure how appealing a job is or whether you could
grow into it. It's about whether you'd get the interview.

> **Status:** Phases 0–7, 5.5, 7.7, 7.8, 8b, 8a, 8c, 8e + 8f **complete**, **Phase 10 L0–L5 shipped** —
> **Jobdar CLI `1.76.1`** + **app `1.37.1`** + **desktop `0.5.3`** — the desktop app now installs like any
> other app: download, open, and **one click sets up the free private AI (no terminal)**. Bilingual core; **nine live-verified
> scanner providers** (Workday, iCIMS, Greenhouse, Lever, Ashby, UKG, Workable, DirectEmployers microsites + opt-in JSON-LD and Jibe readers) plus an opt-in
> **USAJobs** federal aggregator (BYO free key); level + region
> toggles and the `jobdar init` wizard; the full **discover → prescreen → evaluate → track → build** pipeline —
> `scan` finds and filters roles (it never scores), `jobdar prescreen` **gates + ranks the queue zero-token**
> (hard gates screen with a quoted reason, never silently), the model's `jobdar eval` scores how likely an interview is (0–5 →
> Apply / Research / Don't) and records it — one role or **`--next N` batches** (5/10/15… capped at 50)
> behind a **radar progress bar**, every eval ending with **where your jobs report lives** — you advance
> status (`a` in the TUI or `jobdar tracker --set`),
> `jobdar outreach` finds the **warm contact** and keeps follow-ups polite by construction, and `jobdar pdf`
> builds the tailored ATS résumé; a scrollable cursor-driven `jobdar tui` workspace + a web dashboard with
> analytics; freshness tracking (`posted` / `first_seen`, `scan --prune`); and a daily scan of every
> catalog board that keeps a public history of when postings appear and disappear — the groundwork for
> employer hiring-pattern readings (ROADMAP Phase 7.9; nothing is shown in the apps yet). And the **iPhone app now runs
> the whole pipeline fully on the phone** — native scanning, on-device eval/tailor/outreach via llama.rn,
> an in-app model manager — **no Mac, no server. TestFlight has not started yet** (it waits on the App
> Store Connect record — Phase 10 L6). Remaining for the
> 1.0 CLI ship: npm publish + marketplace, then a closed beta. See **[ROADMAP.md](ROADMAP.md)** for the
> full build plan and **[CHANGELOG.md](CHANGELOG.md)** for what's shipped.

## The easiest way in: the desktop app (Mac + Windows, beta)

No terminal, no account, no API key. About 15 minutes the first time, most of it one download.

1. **Get the file for your computer** from your beta invite:

   | Your computer | File |
   |---|---|
   | Mac with Apple Silicon (M1 or later) | `Jobdar-beta-0.5.3-mac-arm64.zip` |
   | Mac with Intel | `Jobdar-beta-0.5.3-mac-x64.zip` |
   | Windows PC | `Jobdar-beta-0.5.3-win-x64.exe` |
   | Windows on ARM | `Jobdar-beta-0.5.3-win-arm64.exe` |

2. **Install it.**
   - **Mac:** double-click the zip, drag **Jobdar** into **Applications**, and open it. The beta isn't
     notarized by Apple yet, so the first time macOS says *"Apple could not verify 'Jobdar' is free of
     malware"* — click **Done**, then open **System Settings → Privacy & Security**, scroll down, click
     **Open Anyway** next to Jobdar, and confirm with your password. You only do this once. (On macOS 14
     or older: right-click Jobdar → **Open** → **Open**.)
   - **Windows:** run the `.exe`. If SmartScreen appears, click **More info → Run anyway**.
3. **In the app:** upload your résumé (PDF or Word — or just pick your region and level), then click
   **Set up the AI (2.7 GB, one time)**. That downloads the small AI that scores jobs **on your computer**;
   you can search while it downloads, and after that it starts by itself whenever you open Jobdar.
4. **Search → Apply → Score.** Every scored role says *why* (Apply / Research / Don't), and you can tailor
   your résumé or draft a polite note to someone at the company.

Everything — your résumé, results, and the AI — stays in one folder on your computer, `~/.jobdar` (the AI
lives in `~/.jobdar/ai`). To uninstall, delete the app and that folder. The full tester guide, including
troubleshooting and what the beta report contains, is **[docs/desktop-beta.md](docs/desktop-beta.md)**.

## Your data stays local

Your résumé and history stay **on your device** (or in your browser, for the web app). The model that does
the thinking is **swappable**:

- **On-device model by default** — private, no API key, no cost (great for non-technical users).
- **API plugin (opt-in)** — bring your own key for higher accuracy; only the minimal slice is sent, with
  zero-retention.
- **Confidential-cloud** — a later option for cloud quality the operator can't read.

The scanner only ever touches **public** job listings — never your résumé — so **we host no personal data**.
That protects your privacy and limits our liability. See **[SECURITY.md](SECURITY.md)** and
**[Legal & responsible use](docs/legal.md)** for the full posture (zero telemetry, SSRF-guarded scanners).

**Your profile never reaches a repo.** `config/profile.yml` (name, metro, salary target — built by
`jobdar init` from your answers or uploaded résumé) and `config/portals.yml` (the employers you're
targeting) are **gitignored and excluded from the npm package**; the repo ships only PII-free
`*.example.yml` templates. Your résumé (`data/cv.md`), API key, and pipeline live under the gitignored
`data/` dir.

**Portable between devices.** All your data lives in one *user data home*: fresh installs (including
the one-command installer) use `~/.jobdar` — kept apart from the code, so updates can never wipe it —
while a checkout that already has `config/profile.yml` keeps everything inside that folder (a
self-contained, movable unit), and **`JOBDAR_HOME`** relocates it anywhere. Moving machines = copying
one folder; `jobdar doctor` shows the active home. Language tables and the employer catalog ship with
the code, so they work from any location.

## Three surfaces, one engine

- **CLI (available now — the backbone)** — local-first. Scanning, prescreening, and tracking need no
  model; `jobdar backend --install` adds the free private on-device model for eval/tailor, or bring your
  own AI CLI/API.
- **Desktop app (beta builds for Mac + Windows — the easiest way in, and the tester surface)** — the full
  engine + the same GUI as the phone app in one double-clickable window, running entirely on your
  machine. **It bundles the local AI runtime**: one click downloads the model (2.7 GB, once) with a real
  progress bar, and the AI then starts and stops with the app — no terminal at any step (0.4.0). Testers
  answer **"Would you apply?"** on each scored role and export a **PII-free beta report** we analyze to
  improve the evaluator. See [the steps above](#the-easiest-way-in-the-desktop-app-mac--windows-beta) and
  [docs/desktop-beta.md](docs/desktop-beta.md).
- **iPhone app (built and running fully on-device — not on TestFlight yet)** — the whole pipeline runs **on the phone**:
  scan → prescreen → evaluate → tailor → outreach, with the model downloaded in-app. No Mac, no server,
  no account; your résumé never leaves the device. **TestFlight is the next step and has not started**
  (account setup: App Store Connect record + `eas init`)
  ([Phase 10](ROADMAP.md#phase-10--fully-local-iphone-active-direction-locked-2026-07-08)); Android
  follows on the same stack.
- **Web app (later — [Phase 9](ROADMAP.md#phase-9--web-and-mobile-apps-future--post-10), jobdar.ai)** — a
  hosted, cross-platform, bilingual app for non-technical users: upload a résumé, get pointed toward
  fitting jobs with little effort. Evaluation stays **on your side** by default, so the résumé never
  leaves your device. Targets: **ease of use** and **accuracy**.

## Using the CLI

`jobdar` is one command with simple subcommands — and `jd` is its short alias (`jd scan` ≡ `jobdar scan`):

```bash
jobdar init           # bilingual setup wizard (region, level, profile)
jobdar scan           # scan portals for new roles (no model needed)
jobdar seed --region midwest --write   # add real employers for your region
jobdar init --metros "Cincinnati, OH; Chicago, IL"   # search several cities instead of a whole region
jobdar prescreen      # gate + rank pending roles by likelihood (no model needed)
jobdar eval <url>     # evaluate a role against your résumé
jobdar eval --next 10 # auto-score the 10 best pending (5, 10, 15 … up to 50) — radar bar included
jobdar recheck        # re-verify scored listings are still posted (dead ones say so — no model needed)
jobdar feedback <role> --good|--bad  # rate a verdict; builds the local set that calibrates the evaluator
jobdar report         # write the beta report (funnel + ratings + agreement, PII-free) to data/reports/
jobdar tailor [company] # AI: role-targeted CV summary + cover letter (grounded, local model)
jobdar pdf [company]  # tailored ATS résumé → output/ (HTML, +PDF with Playwright)
jobdar outreach <url> # find people to contact about a role; polite follow-ups, enforced
jobdar tracker        # view your applications
jobdar dashboard      # localhost web view of your pipeline
jobdar tui            # interactive terminal dashboard
jobdar doctor         # check your setup
```

**Install (works today):**

```bash
curl -fsSL https://raw.githubusercontent.com/samdotson61/jobdar-app/main/install.sh | bash
```

Windows (PowerShell): `irm https://raw.githubusercontent.com/samdotson61/jobdar-app/main/install.ps1 | iex`.
No installer? `git clone https://github.com/samdotson61/jobdar-app && cd jobdar-app && npm install &&
node bin/jobdar init`. (`npm i -g jobdar` / `npx jobdar` arrive with the 1.0 npm publish —
see [RELEASING.md](RELEASING.md).) Inside an AI CLI like Claude Code, the same actions are available as
the slash command `/jobdar scan`, `/jobdar eval`, and so on.

New here? The **[Getting Started guide](docs/getting-started.md)** is the 5-minute path from install to
your first scan — `jobdar init` walks you through it in English or Spanish, no YAML editing.

## Who Jobdar is for

1. **New grads** — college graduates in their 20s landing their first professional role.
2. **People breaking into the workforce** — including those without a degree, career-changers, and
   first-time job-seekers.

**Entry-level is the default**, but levels are **toggle-able**: include mid-level roles, or opt into senior
(which then ranks normally, no penalty).

## Why Jobdar is different

- **American English + Spanish**, full parity (English primary) — across the CLI and the apps.
- **Scanner for US enterprise** — Workday + iCIMS first, plus Greenhouse/Lever/Ashby/Workable. `jobdar eval <link>` also reads a job page no board covers when the page publishes its posting as structured data (JSON-LD or schema.org microdata — SuccessFactors sites such as jobs.uc.edu do), fetched over HTTPS from that page's own site only.
- **Discover → prescreen → evaluate pipeline** — `scan` finds and filters roles but **never scores them**; `jobdar prescreen` screens hard gates (years required, active clearance, degree gates) **with a quoted reason — never silently** — and ranks the rest by skill overlap + freshness; the model's `jobdar eval` scores **0–5** how likely your résumé is to get you an interview for that posting and records an **Apply / Research / Don't** band — an Apply that misses two or more stated requirements is held at Research, and its note names them; so is an Apply where your résumé shows less than half the years of that kind of work the posting asks for. Only a missing degree, license, certification or clearance sends a role to Don't on its own — a missing tool or domain counts as one unmet requirement like any other. When a role asks for **years of experience**, Jobdar counts only the years you spent doing *that kind of work*: it measures each job on your résumé from its own dates, asks the model which of those jobs did the work the requirement names, and adds up just those (projects and school never count) — so a summary line like "more than five years in IT" can't pass a "3+ years managing projects" ask. A shortfall holds the experience rating at *partial* (never lower, so a years gap never sinks a role on its own) and the note leads with the figure ("1 yr 8 mo of this kind of work on the résumé vs 3+ years asked"). A degree ask the posting itself waives ("Bachelor's in IT or a related field, or equivalent experience") is never counted as a missed requirement, so a degree in another field can't push a role to Don't; the education rating still reflects the match. The same holds when the waiver sits in the next sentence ("Nine years of experience can be used in lieu of education requirements"), and that substitution line is never counted as a requirement either. A role outside your own metro loses a few tenths (**0.3** by default — `score_weights.location` doubled; `0` turns it off), so a Columbus role never ties the same role in Cincinnati; remote and unplaceable locations lose nothing, and the note says why. Set `commute_km` (e.g. `20`) to measure your own city by your commute instead of the 60 km metro circle — a role past it loses the same few tenths, and the note gives the distance. The model is told how far each job is from you ("about 2 miles … a commute, no relocation needed"), so a job a few miles across a state line is never read as a move; state codes are read in any case ("Highland Heights, Ky"). Search **several cities at once** with `target_metros` (`init --metros "Cincinnati, OH; Chicago, IL"`, or the *Cities* field in the apps): boards near any of them are scanned across regions, roles within 60 km of any of them are kept, and no target city is docked. Eval saves the stated pay band and the model's whole note on the row. `jobdar tui` shows discovered roles as *pending eval* until the model has scored them. **Honest scope:** a score judges the *listing text* against your résumé — Jobdar doesn't verify the employer behind it, and every eval report says so; `jobdar recheck` re-verifies that scored listings are still posted (dead ones show "no longer posted" instead of a green Apply badge) — and since 1.60.0 the surfaces verify for themselves: `tui`, `dashboard`, and `report` auto-check any Apply/Research row without a same-day board check before showing it (`--no-verify` skips, e.g. offline), so a dead posting is never presented as an opportunity — and `jobdar feedback` collects your 👍/👎 so `calibrate --feedback` can measure — not guess — how often the evaluator is right.
- **A warm contact beats a cold application** — `jobdar outreach` builds LinkedIn people-search links (you browse and choose; Jobdar never scrapes or sends), drafts stay yours to send, and the polite cadence — 2 people per role, ONE follow-up after 5+ business days, then stop — is enforced in code.
- **Region toggle** — Midwest by default; switch to Northeast/Southeast/Southwest/West/nationwide and the seeds, location filters, and search adapt.
- **Level toggle** — entry by default; mid first-class; senior opt-in (ranks normally when chosen). Picking
  mid or senior **adds** roles — entry-level roles are never filtered out.
- **A dedicated no-degree path** — surfaces skills-based, apprenticeship, and "or equivalent experience" roles.
- **Transferable-skills toggle** — for career-changers and new grads: credits genuine adjacent skills toward a role's requirements and treats an "X+ years in [field]" ask as bridgeable, not a hard wall — without lowering the bar (`transferable_skills` / `eval --transferable`).
- **Private by design** — local data + on-device model by default; no résumé ever hosted by us.
- **Fun, never fake** — the 📡 radar sweep animates every long-running step (scan, prescreen, eval,
  tailor, outreach drafts, calibrate, PDF render): honest tallies that grow as results land, measured
  ETAs and true elapsed time — never an invented percent. The same radar language is headed into the app.
- **Easy for anyone** — a double-clickable desktop app with a one-click private AI (no terminal) and a
  guided, bilingual setup wizard for the CLI today; the fully-on-device iPhone app (TestFlight pending),
  then a friendly web app, for non-technical users.

## Next steps

The MVP cut line is long shipped (see the status above). What remains, in order: a **Developer ID–signed,
notarized Mac build and a public download page** for the desktop app (so the one-time "Open Anyway" step
disappears — needs the Apple Developer account), the **TestFlight beta**
of the iPhone app ([Phase 10 L6](ROADMAP.md#phase-10--fully-local-iphone-active-direction-locked-2026-07-08)
— account steps), the **npm publish + marketplace** listing and a **closed beta** of the CLI (name / org /
license calls tracked in [RELEASING.md](RELEASING.md)), evaluator recalibration from real 👍/👎 feedback
(`jobdar calibrate --feedback`, once N≥50–100 labels accumulate), then the **web app (jobdar.ai)** and
**Android** on the same stack.
