# Jobdar engine contract (Phase 8e)

`lib/engine.mjs` is the **one programmatic seam** for the whole pipeline — import → scan → evaluate →
track → build. It has **no console I/O**: every verb returns a structured value and takes an optional
`onProgress(event)` callback. The CLI subcommands, the web app, and the mobile app are all thin callers.
**Build against this document, never against internals.** `ENGINE_VERSION` bumps on any breaking change
to a signature or a returned shape.

The same verbs are exposed as JSON over localhost by `jobdar serve` (default `http://127.0.0.1:4320`,
CORS locked to localhost): `GET /health`, `POST /evaluate {jd, cv?, confirm?, transferable?}`, `POST /import {file}`.

## Verbs

### `importDocument(file, { active?, onProgress? }) → ImportResult`
Extract a résumé/JD deterministically (`lib/docparse`), then — if an `active` backend is passed — let it
structure the profile fields. `cv` is the **extracted text**, never a model rewrite.
- `ImportResult` = `{ ok: true, ext, cv: string, fields: { name, location, level, skills[] }, structuredBy }`
  or `{ ok: false, error }` (`error` ∈ `not-found | empty | image-pdf | pdf-no-extractor | unsupported`).

### `scan({ portals, existing, discover, dateStr, onProgress? }) → { rows, found }`
`discover(portal) → Job[]` is injected (the CLI passes the provider fetch). Merges discovered roles into
`existing` pipeline rows (URL + near-duplicate dedup). `Job` = `{ title, url, company, location, postedOn? }`.

### `evaluate({ active, jd, cv?, profile?, today?, location?, confirm?, escalate?, transferable? }) → Verdict`
The §3 pipeline: normalizeDates → extract → gate → judge (decomposed rubric, code-computed 0–5) →
metro penalty → clamp (+merge pay). `location` is the job's location line: a role placed outside the
person's own metro (`profile.location`, within 60 km — or `profile.commute_km` when set, 1.76.0) loses a code-owned few tenths — `score_weights.location`
doubled, 0.3 by default, 0 = off — before the band is read; remote, unplaceable and blank locations lose
nothing, and the note leads with why ("0.3 off for Columbus vs Cincinnati"). `confirm: true` runs the cheap pre-confirm triage first (returns
`{ ok: true, skipped: true, preConfirm }` if it drops the role). `escalate` is a second active backend
used to re-score a borderline verdict. `transferable` (defaults to `profile.transferable_skills`)
turns on transferable-skills mode: both the judge and the pre-confirm credit genuine adjacent/foundational
skills, and the clamp stops treating an unmet "X+ years in [field]" requirement as a hard gate (hard
credentials — license/cert/clearance — still gate). It changes *what* counts as a fit, not the bar.
1.76.0: the model's requirements fail clamps only when what's missing is a degree (unless waived or `no_degree`), license,
certification or clearance; anything else is an `unmet` item for the Research cap. An Apply is also held at Research when
the field-years check measures under half the years asked (`capReason: 'years'`, vs `'unmet'`). The user message carries a
code-measured distance sentence (`commuteSentence`, regions.mjs) when both ends place.
1.76.1: every prompt that carries the résumé (eval 6,000 characters, triage 1,500, tailor 6,000, outreach 4,000) fits it with
`fitResume` (experience.mjs): under the cap it is untouched; over it, Education / Certification / License sections stay whole and
in place and the cut comes from the other sections, marked `[…]` — a plain cut used to drop the degree a résumé lists last.
- `Verdict` = `{ ok: true, score: 0–5, band: 'apply'|'research'|'dont', recommendation, clamped, rawScore, metroPenalty, metroNote,
  judgments, pay, payBand, usage, model, backend, capped, capReason, unmet }` (`capped`: an Apply held at Research for two or more `unmet` requirements, 1.71.0) — or `{ ok: false, raw, cause }` when the reply didn't parse (`cause.kind`: `empty` | `truncated` | `no_grammar` | `not_json`, 1.71.0).
- On local backends (`active.jsonEval`: winc/ollama/llamafile) the eval uses the **guaranteed-JSON**
  endpoint (`response_format=json_schema` on `/v1/chat/completions`) by default — `ok:false` is rare and
  it degrades to `/v1/messages` parse on error. Opt out with `profile.eval_grammar: false`. The Anthropic
  api stays on Messages. Pair with winc's greedy eval profile for deterministic local scoring.

### `preConfirm({ active, jd, cv?, profile?, transferable? }) → { verdict: 'fit'|'maybe'|'skip', reason }`
The fast triage that thins the queue before `evaluate` (the Search-tab pre-confirm). Unknown → `maybe`.
`transferable` (defaults to `profile.transferable_skills`) lets it pass genuine cross-field bridges while
still skipping aspirational stretches.

### `tailor({ active, jd, cv?, profile?, role?, company?, directives? }) → TailorResult`
The Apply-stage "Customize" model step. Returns `{ ok, summary, coverLetter, keywords[], coverComplete,
tailoredCv, model, usage }` — a role-targeted summary, a complete cover letter, truthful keywords, and
`tailoredCv` (the CV with the summary led in). Uses the guaranteed-JSON path on capable local backends so
even a 2B stays GROUNDED (selects/summarizes from the résumé — never fabricates); a **completeness guard**
retries once if the cover letter comes back truncated (sets `coverComplete:false` if still short). `{ ok:false }`
when the reply doesn't parse. Pair with `buildCv`/`jobdar pdf` to render `tailoredCv`.

`directives?` (Phase 8f) — an ordered array of user instructions that steer tone, emphasis, length, and
structure ONLY. They are appended **after** the grounding rules (a fixed clause forbids adding facts not in
the résumé) and the call runs at **`temperature: 0`**, so the same `(cv, jd, directives)` reproduce the same
letter. Additive + optional — the engine contract version is unchanged. (`jobdar tailor --instruct` layers
these per role and writes versioned `-vN` variants; see `data/customize.yml`.)

### `draftOutreach({ active, jd?, cv?, profile?, role?, company?, person?, channel?, directives? }) → OutreachResult`
The Apply/Follow-up-stage outreach drafter (Phase 8f.2). Returns `{ ok, message, lint, channel, person,
model, usage }` — ONE short, grounded note (one real fit reason from the résumé + one ask, addresses the
recipient by first name), using the guaranteed-JSON path so even a 2B stays grounded (never fabricates).
`directives?` steer tone/length the same way as `tailor` (and may not add facts); the call runs at
**`temperature: 0`**. The result is gated through `lintDraft` (one firmer retry on a length/placeholder/
missing-name failure); `lint` carries any remaining problems so the caller never treats an unchecked note
as send-ready. `{ ok:false }` when the reply doesn't parse. **Drafting is not sending** — this verb never
writes to the cadence ledger (`appendOutreach`/`jobdar outreach --log` remain the only way a contact is
recorded). Additive — engine contract version unchanged.

### Track (pure — rows in, rows out)
- `recordVerdict(rows, { url, score, band, company?, role?, location?, recommendation? }, dateStr) → rows`
- `recordPrescreenVerdict(rows, url, { score, reason, pay }, dateStr) → rows | null`
- `advanceStatus(rows, url, status, dateStr) → rows | null`
- `prune(rows, activeUrls) → { rows, pruned }`
- reads: `readPipeline()`, `pendingQueue(rows, { includeScreened? })`

### `buildCv(cvMarkdown, opts?) → htmlString`
Render a tailored ATS résumé as HTML (the PDF wrapper lives in `jobdar pdf`).

### Backend selection (re-exported from `lib/inference`)
`resolveBackend(profile, env)`, `selectActive(profile, env) → { kind, runtime, baseUrl, up, … }`,
`backendHealth(url, { path? })`. Backends: `local` (winc.cpp / Ollama / llamafile) or `api` (BYO key).

## Conformance
`test-all.mjs` runs one full pipeline — `importDocument → evaluate → recordVerdict → advanceStatus →
buildCv` — through `lib/engine.mjs` only (no CLI), asserting every shape above. That test is the seam's
guarantee; keep it green.
