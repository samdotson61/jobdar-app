# Getting started with Jobdar

[🇺🇸 English](getting-started.md) · [🇲🇽 Español](getting-started.es.md)

Jobdar finds entry-level US jobs that fit you, keeps your data on your machine, and works in English
or Spanish. Here's the 5-minute path from zero to your first scan.

> **Prefer an app? Not a terminal person?** Use the **[desktop app](desktop-beta.md)** for Mac and
> Windows instead of this guide — download, open, and one click sets up the private AI; no terminal at
> any step (steps in the [README](../README.md#the-easiest-way-in-the-desktop-app-mac--windows-beta)).
> The iPhone app is built but **not on TestFlight yet**. The rest of this page is the CLI.

## 1. Install (one command)

**macOS / Linux**
```bash
curl -fsSL https://raw.githubusercontent.com/samdotson61/jobdar-app/main/install.sh | bash
```

Once `npm link` has put `jobdar` on your PATH, its short alias `jd` works too (`jd scan` ≡ `jobdar scan`); until then, `node bin/jobdar <command>` from the checkout does the same thing.

**Windows (PowerShell)**
```powershell
irm https://raw.githubusercontent.com/samdotson61/jobdar-app/main/install.ps1 | iex
```
No installer? You just need [Node.js 20+](https://nodejs.org), then:
```bash
git clone https://github.com/samdotson61/jobdar-app && cd jobdar-app && npm install && node bin/jobdar init
```

**Optional tools** (Jobdar tells you when a feature needs one — run `node bin/jobdar doctor`):
- **Résumé import/upload:** `.docx` needs nothing; `.pdf` works out of the box on a Mac (built-in PDF
  reader). On Linux/Windows the CLI needs **`pdftotext` from poppler** for PDFs (`apt-get install
  poppler-utils`) — without it, a PDF upload returns an honest "no PDF reader." Scanned/image-only PDFs have
  no embedded text and can't be parsed — export a text PDF or use `.docx`/`.txt`.
- **PDF résumé export** (`jobdar pdf`) and some JS-rendered iCIMS sites: `npm i playwright`.

## 2. Set up (the wizard)

```bash
node bin/jobdar init      # or: jobdar init
```
It asks a few questions — language, your metro, region (Midwest by default), level (entry by default),
and how you want roles evaluated — then writes your config and seeds real employers for your region.
**No file editing.** Press Enter to accept any default.

## 3. Scan

```bash
node bin/jobdar scan
```
Watch the 📡 radar sweep as boards report in — the tally counts the roles that actually land. You'll
see fresh roles from your region's employers, filtered to your level and area. Add or change
employers any time with `jobdar seed --region <region> --write`.

Looking in more than one city? Give them to `init` instead of a region — each as "City, ST",
separated by `;`:

```bash
node bin/jobdar init --metros "Cincinnati, OH; Chicago, IL; New York, NY"
```
Jobdar then scans the catalog employers near any of those cities and keeps roles within about 37 miles
of any of them (remote roles too).

A full scan reads every page of every board, so it takes a few minutes (about four for the Midwest
list). To add an employer yourself, put its careers address in `config/portals.yml` — Workday, iCIMS,
Greenhouse, Lever, Ashby, UKG, Workable and DirectEmployers (`*.dejobs.org`) boards are recognized from the address alone. (A Workday
entry may also carry `nlx: https://{employer}.dejobs.org/` — the employer's National Labor Exchange listing, read when the
Workday board asks for a human check.) Two kinds of site live
on the employer's own web address and need one extra line saying what they are:

```yaml
- company: Medpace
  careers_url: https://careers.medpace.com/jobs
  provider: jibe        # or: jsonld
```

### Optional: add USAJobs (federal jobs)

USAJobs is the U.S. government's official jobs site — a large, public, entry-friendly source (many roles
open to the public with clear grade/pay bands). It's **opt-in** and needs a **free** API key:

1. Request a key at <https://developer.usajobs.gov/apirequest/> (instant, free).
2. Put the key and the email you registered it under in `data/credentials.env` (gitignored, never
   committed, never sent anywhere but `data.usajobs.gov`):
   ```
   USAJOBS_API_KEY=your-key-here
   USAJOBS_EMAIL=you@example.com
   ```
3. Add a saved search to `config/portals.yml` — the query string *is* the search:
   ```yaml
   - company: USAJobs
     provider: usajobs
     careers_url: https://data.usajobs.gov/api/search?Keyword=data+analyst&LocationName=Ohio
   ```

Without a key the provider stays dormant, so scans keep working for everyone else.

## 4. Prescreen (skip the jobs you can't get)

```bash
node bin/jobdar prescreen
```
Zero-token and fast: roles with a hard gate you can't clear (years required, an active security
clearance, a degree you excluded, or — if you set `needs_sponsorship: true` in your profile or flip
the app's "Need visa sponsorship" toggle — a JD that explicitly refuses visa sponsorship) are
screened out **with the JD line quoted as the reason** — never silently — and the rest are ranked
by skill match + freshness so you evaluate the most winnable role first. Roles that explicitly
*offer* sponsorship get a "sponsors visa" note; JDs that don't mention it are left alone (most
don't — Jobdar never claims a stance the employer didn't state). It also reads the JD's **stated pay** and bands it against your `target_salary`
(above / within / near / below) — shown next to each role; a role that pays slightly under target is
a "near" match, nudged down a little, never screened out.

## 5. Evaluate a role

```bash
node bin/jobdar eval <job-url>    # score one role on your local model (or: eval --next for the best pending)
node bin/jobdar eval --next 10    # auto-score the next 10 (5, 10, 15 … any number up to 50) — radar bar included
```

Every eval — single or batch — ends by telling you **where your jobs report lives** (`data/pipeline.tsv`
in your jobdar home) and how to view it: `jobdar tracker` (table), `jobdar tui` (interactive),
`jobdar dashboard` (web) — plus the honest scope line: scores judge the **listing text** against your
résumé; the employer itself isn't verified.

**Years of experience are counted in the field, not overall.** When a posting asks for "3+ years
managing IT projects", Jobdar measures each job on your résumé from its own dates, asks the model which
of those jobs did that kind of work, and adds up only those — projects and school never count. If you
come up short, the experience part of the score is held at *partial* and the note says so first, e.g.
"1 yr 8 mo of this kind of work on the résumé vs 3+ years asked". Put clear dates on every job
("Apr 2021 – May 2022") so Jobdar can measure it.

Two follow-ups keep the verdicts honest over time:

```bash
node bin/jobdar recheck                      # re-verify scored listings are still posted (no model)
node bin/jobdar feedback "<role>" --good     # rate a verdict 👍 (--bad for 👎) — builds your local
                                              # label set; `jobdar calibrate --feedback` reads it
```

**Where does the model come from?** `eval`, `tailor`, and outreach drafts need one — everything above
runs without any. Two easy paths:

- **Private on-device model (the default):** `node bin/jobdar backend --install` walks you through the
  free local setup (winc.cpp — no account, no API key, nothing leaves your machine), and
  `node bin/jobdar backend --check` verifies it end to end. `node bin/jobdar backend` shows the status
  any time.
- **Your AI CLI:** inside Claude Code (or similar), the same actions are slash commands — `/jobdar scan`,
  `/jobdar eval`, and a guided `/jobdar` onboarding — using that CLI's model, no extra setup. (`jobdar eval
  <url> --guide` prints the job description and the save command for that path.)

**Switching fields or fresh out of school?** Turn on transferable-skills matching — `jobdar init` offers
it (on by default for career-changer / no-degree profiles), or add `--transferable` to any `eval`. It
credits genuine adjacent skills from your résumé toward a role's requirements, and treats an "X+ years in
[field]" ask as something your adjacent experience can bridge rather than a hard wall — without lowering
the bar: strongly-targeted fits, not a flood.

## 6. Reach out (a warm contact beats a cold application)

```bash
node bin/jobdar outreach <job-url>
node bin/jobdar outreach --draft <job-url> --person "Alex Kim" --instruct "keep it casual"
```
You get LinkedIn search links for recruiters and likely hiring managers — you browse and pick the
person; Jobdar never scrapes or sends anything. **`--draft`** writes a grounded starting note for that
person (one real fit reason from your résumé + one ask), steerable with `--instruct` and checked against
the LinkedIn length/placeholder/name rules — review it, then **you** send it. Log what you send (`--log`),
and `--due` tells you when the one polite follow-up is ripe (5+ business days; then the thread closes).

## 7. Tailor & build your résumé

```bash
node bin/jobdar tailor Enova  # AI: a role-targeted CV summary + cover letter (grounded in your résumé)
node bin/jobdar tailor Enova --instruct "warmer tone, one paragraph shorter"  # steer it; re-run to refine
node bin/jobdar pdf Enova     # render an ATS-friendly résumé → output/*.html
```
`jobdar tailor` uses your local model to write a grounded, role-specific summary + cover letter into
`output/` — it reorders and emphasizes your **real** experience and never invents anything. Add your
résumé first with `jobdar init --resume <file>`.

**Steer it (`--instruct`).** Pass a directive — `"warmer tone"`, `"lead with my data work"`, `"one
paragraph shorter"` — to shape tone, emphasis, and length (never the facts). Directives **stack** per
role and run at low temperature, so re-running with the same directive reproduces the same letter, and a
new directive writes the next variant (`…-cv-v2.md`). `--list` shows your stored directives, `--reset`
clears them. Then `jobdar pdf` renders the ATS-friendly HTML; install Playwright (`npm i playwright`) for
an automatic PDF, or open the HTML and Print → Save as PDF.

## Your data stays local

Your résumé and history live on your machine. Jobdar's scanner only reads **public** job listings — it
never uploads your résumé. See the [README](../README.md) for the full privacy design.

## Stuck?

See [troubleshooting](troubleshooting.md), or run `node bin/jobdar doctor` to check your setup.
