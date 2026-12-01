// Jobdar — test runner (zero dependencies). Run with `npm test`.
// Covers the foundation + bilingual core: i18n parity & interpolation, shipped defaults,
// the provider registry / Greenhouse detect(), EN<->ES modes parity, and state aliases.

import { strict as assert } from 'node:assert'
import { readdirSync, existsSync, readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync, symlinkSync, realpathSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync, spawnSync, spawn } from 'node:child_process'
import { tmpdir, homedir } from 'node:os'
import { EventEmitter } from 'node:events'
import { getStrings, listKeys, getT } from './lib/i18n.mjs'
import { globalCommandStatus } from './doctor.mjs'
import { PROFILE_DEFAULTS, SUPPORTED_LANGUAGES, paths, ROOT as PKG_ROOT, atomicWrite } from './lib/config.mjs'
import { resolveProvider, providerIds, capNewest, fetchJobDescription, fetchPageJob, parsePageJob, companyFromUrl } from './providers/_contract.mjs'
import workableProvider, { parseWorkableUrl, locationOf as workableLocationOf, descriptionOf as workableDescriptionOf } from './providers/workable.mjs'
import ultipro, { parseUltiProUrl, parseUltiProJobUrl } from './providers/ultipro.mjs'
import jibe, { jobFromJibe } from './providers/jibe.mjs'
import dejobs, { jobFromSitemapUrl, parseSitemapEntries } from './providers/dejobs.mjs'
import greenhouse, { parseJobUrl as parseGhJobUrl } from './providers/greenhouse.mjs'
import workday, { HOST_ALLOWLIST as WORKDAY_HOSTS, parseWorkdayUrl, parseWorkdayJobUrl, partitionCandidates, choosePartition, locationFromBullets, normalize as normalizeWorkday } from './providers/workday.mjs'
import icims, { HOST_ALLOWLIST as ICIMS_HOSTS, parseJobPostingsFromHtml } from './providers/icims.mjs'
import lever, { parseLeverJobUrl } from './providers/lever.mjs'
import ashby, { parseAshbyJobUrl } from './providers/ashby.mjs'
import jsonldProvider, { parseJsonLdJobs } from './providers/jsonld.mjs'
import { assertAllowedUrl } from './lib/http.mjs'
import { resolveState, stateLabel, allStates } from './lib/states.mjs'
import { classifyTitle, levelDecision, filterByLevel } from './lib/levels.mjs'
import { regionStateSet, locationMatches, filterByLocation, canonicalLocation, regionPriority, regionForLocation, parseLocation, placesIn, distanceKm, metroPenalty, metroPenaltyPoints, METRO_RADIUS_KM } from './lib/regions.mjs'
import { selectEmployers, toPortals, defaultPortalsForRegions } from './lib/seed.mjs'
import { parseResumeText } from './lib/resume.mjs'
import { renderDashboard, analyze } from './lib/commands/dashboard.mjs'
import { renderTui, pipelineView } from './lib/commands/tui.mjs'
import { mergeScanned, recordEval, serializePipeline, parsePipeline, band, bandConflict, isEvaluated, isTracked, setStatus, pruneScanned, PIPELINE_COLS, recordPrescreen, pendingQueue, roleKey, resolveAlias, recordListingChecks, markListingsFromScan, capScanned } from './lib/evaluations.mjs'
import { classifyFetchError, staleActionable, verifyBeforePresent } from './lib/liveness.mjs'
import { advanceLedger, observationStatus, postedDay, parseTsv, serializeTsv, mergeRuns, LEDGER_COLS, TRUNCATION_CAP, sitemapMatchesRecord } from './lib/board_ledger_pure.mjs'
import { portalsForScan, employersToPortals } from './lib/portals_pure.mjs'
import { employersNearMetros, withCatalogMetro } from './lib/portals_pure.mjs'
import { measuredLocation, nearestMetro, placeMetros, targetMetrosOf, upcaseStateCodes, commuteRadiusKm, commuteSentence } from './lib/regions.mjs'
import { jobLocations, titleFromSlug, locationFromSlug, jobFromWorkdayUrl, withSitemapJobs } from './providers/workday.mjs'
import { isHumanCheck } from './lib/http.mjs'
import { isVagueLocation } from './lib/pipeline_pure.mjs'
import { recheckTargets } from './lib/commands/recheck.mjs'
import { extractYearsRequired, extractDegreeGate, extractGates, screenDecision, prescreenRole, freshnessPoints, reasonLine, blendSalary, extractCredential, extractField, cvHasField, cvHasCredential, isHardIdentity, extractSponsorship, UNASSESSABLE_SCORE } from './lib/prescreen.mjs'
import { extractPay, bandVsTarget, formatPay, paySummary, parseSalaryText, SALARY_TOLERANCE, SALARY_FLOOR } from './lib/salary.mjs'
import { normalizeResumeDates, monthYear } from './lib/dates.mjs'
import { decodeEntities, stripTags, extractMicrodata } from './lib/html.mjs'
import { baseRoleTitle, peopleFinderLinks, businessDaysBetween, canContact, canFollowup, dueFollowups, lintDraft, draftOutreach, buildOutreachUser, OUTREACH_SYSTEM } from './lib/outreach.mjs'
import { trackerRowsFrom } from './lib/tracker.mjs'
import { cvToHtml, matchedKeywords } from './lib/cv_render.mjs'
import http from 'node:http'
import { resolveBackend, isLoopbackUrl, selectActive, backendHealth, callMessages, callOpenAI, callBackend, WINC_DEFAULT_URL, LOCAL_RUNTIMES } from './lib/inference.mjs'
import * as inferenceModule from './lib/inference.mjs'
import { scoreFromJudgments, parseEvalJson, stripPII, clampVerdict, namesDegree, buildEvalUser, evalRole, buildVerdict, prepEval } from './lib/eval_engine.mjs'
import { bandAgreement, buildBatchRequests, parseBatchResults, clampLogEntry } from './lib/eval_ops.mjs'
import { expandQueryTerms, relevanceScore, parseIntent, termsFromResume } from './lib/search.mjs'
import { feedbackStats, thumbFromWouldApply, FEEDBACK_COLS } from './lib/feedback.mjs'
import { buildBetaReport } from './lib/report_pure.mjs'
import usajobs, { parseUsaJobsSearchUrl, parseUsaJobsJobUrl, buildSearchUrl, mapSearchItems, assembleJd } from './providers/usajobs.mjs'
import { slugVariants, atsCandidates, discoverCompanies } from './lib/discover.mjs'
import { extractText, isExtractable, structureCv } from './lib/docparse.mjs'
import { importDocument, evaluate as engineEvaluate, recordVerdict, advanceStatus, buildCv, ENGINE_VERSION, tailor as engineTailor } from './lib/engine.mjs'
import { coverIsComplete, assembleTailoredCv, TAILOR_JSON_SCHEMA, buildTailorUser, directiveBlock, TAILOR_SYSTEM, fillSignature } from './lib/tailor.mjs'
import { effectiveDirectives, contentHash, recordVariant } from './lib/customize_store.mjs'
import { resumeJobs, fitResume, RESUME_CUT_MARK, jobsBlock, fieldMonths, toYears, formatMonths, isYearsOnly, buildFieldUser, yearsAskLine, parseFieldReply, FIELD_SYSTEM, FIELD_JSON_SCHEMA } from './lib/experience.mjs'
import { parsePreConfirm, isBorderline, evalSystemFor, preConfirmSystemFor, unparsedCause, researchCap, unmetRequirements, isDegreeOnly, degreeWaiverCheck, isSubstitutionLine, hardRequirementMissed, EVAL_JSON_SCHEMA, EVAL_SYSTEM, RESEARCH_CAP_MIN_UNMET } from './lib/eval_engine.mjs'
import { splitList, unknownTokens } from './lib/cli.mjs'
import { resolvePay, socForTitle, loadWages, loadSocMap } from './lib/pay.mjs'
import { parseNextCount, reportFooterLines, distributionWarning, markGoneIfDead, NEXT_MAX } from './lib/commands/eval.mjs'
import { findRoleMatches } from './lib/commands/tailor.mjs'
import { resolveJdSafe } from './lib/commands/_jd.mjs'
import { renderRadar, renderSweep, fmtEta, fmtElapsed, visibleLength, createRadar, SWEEP_FRAMES } from './lib/progress.mjs'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const tests = []
const test = (name, fn) => tests.push({ name, fn })

test('i18n: en and es expose the exact same key set', () => {
  const en = listKeys(getStrings('en')).sort()
  const es = listKeys(getStrings('es')).sort()
  const onlyEn = en.filter((k) => !es.includes(k))
  const onlyEs = es.filter((k) => !en.includes(k))
  assert.deepEqual(onlyEn, [], `keys missing from es: ${onlyEn.join(', ')}`)
  assert.deepEqual(onlyEs, [], `keys missing from en: ${onlyEs.join(', ')}`)
})

test('i18n: translator interpolates vars and falls back to the key', () => {
  const t = getT('en')
  assert.equal(t('scan.portals_count', { count: 3 }), 'Portals configured: 3')
  assert.equal(t('definitely.missing.key'), 'definitely.missing.key')
})

test('i18n: both supported languages load non-empty tables', () => {
  for (const l of SUPPORTED_LANGUAGES) assert.ok(Object.keys(getStrings(l)).length > 0, `empty: ${l}`)
})

test('defaults: Midwest region, entry level, English', () => {
  assert.deepEqual(PROFILE_DEFAULTS.target_regions, ['midwest'])
  assert.deepEqual(PROFILE_DEFAULTS.target_levels, ['entry'])
  assert.equal(PROFILE_DEFAULTS.language, 'en')
  assert.equal(PROFILE_DEFAULTS.eval_grammar, true) // guaranteed-JSON evals default-on for local backends
})

test('greenhouse: detect parses the board token from a careers_url', () => {
  assert.equal(greenhouse.detect({ company: 'Acme', careers_url: 'https://boards.greenhouse.io/acme' }).token, 'acme')
  assert.equal(greenhouse.detect({ careers_url: 'https://job-boards.greenhouse.io/globex' }).token, 'globex')
  assert.equal(greenhouse.detect({ careers_url: 'https://example.com/careers' }), null)
})

test('registry: resolveProvider routes Greenhouse URLs and rejects unknowns', () => {
  const hit = resolveProvider({ company: 'Acme', careers_url: 'https://boards.greenhouse.io/acme' })
  assert.ok(hit && hit.provider.id === 'greenhouse')
  assert.equal(resolveProvider({ company: 'X', careers_url: 'https://unknown.example/jobs' }), null)
})

test('registry: greenhouse and workday are registered', () => {
  assert.ok(providerIds().includes('greenhouse'))
  assert.ok(providerIds().includes('workday'))
})

test('workday: detect parses tenant/shard/site; explicit site wins; rejects non-Workday', () => {
  const m = workday.detect({ company: 'Acme', careers_url: 'https://acme.wd5.myworkdayjobs.com/en-US/External' })
  assert.equal(m.tenant, 'acme')
  assert.equal(m.shard, 'wd5')
  assert.equal(m.site, 'External') // locale segment "en-US" ignored
  assert.equal(parseWorkdayUrl('https://beta.wd101.myworkdayjobs.com').shard, 'wd101') // any shard
  const explicit = workday.detect({ company: 'B', careers_url: 'https://beta.wd1.myworkdayjobs.com', site: 'careers' })
  assert.equal(explicit.site, 'careers')
  assert.equal(workday.detect({ careers_url: 'https://boards.greenhouse.io/acme' }), null)
})

test('workday: SSRF guard allows Workday hosts, rejects others and non-HTTPS', () => {
  assert.ok(assertAllowedUrl('https://acme.wd5.myworkdayjobs.com/wday/cxs/acme/External/jobs', { hostAllowlist: WORKDAY_HOSTS }))
  assert.throws(() => assertAllowedUrl('https://evil.example.com/wday/cxs/x/y/jobs', { hostAllowlist: WORKDAY_HOSTS }))
  assert.throws(() => assertAllowedUrl('http://acme.wd5.myworkdayjobs.com/x', { hostAllowlist: WORKDAY_HOSTS }))
})

test('workday: POST pagination accumulates across pages and normalizes postings', async () => {
  const realFetch = globalThis.fetch
  const mkPage = (start, n, total) => ({
    total,
    jobPostings: Array.from({ length: n }, (_, i) => ({
      title: `Role ${start + i}`,
      externalPath: `/job/r${start + i}`,
      locationsText: 'Indianapolis, IN',
      postedOn: 'Posted Today',
    })),
  })
  const pages = { 0: mkPage(0, 20, 25), 20: mkPage(20, 5, 25) }
  globalThis.fetch = async (url, opts) => {
    const offset = JSON.parse(opts.body).offset
    return { ok: true, status: 200, json: async () => pages[offset] || { total: 25, jobPostings: [] } }
  }
  try {
    const match = workday.detect({ company: 'Acme', careers_url: 'https://acme.wd5.myworkdayjobs.com/en-US/External' })
    const jobs = await workday.fetch(match)
    assert.equal(jobs.length, 25) // 20 + 5, stopped at total
    assert.equal(jobs[0].title, 'Role 0')
    assert.equal(jobs[0].url, 'https://acme.wd5.myworkdayjobs.com/External/job/r0') // {base}/{site}{externalPath}
    assert.equal(jobs[0].location, 'Indianapolis, IN')
    assert.equal(jobs[0].company, 'Acme')
  } finally {
    globalThis.fetch = realFetch
  }
})

test('workday: a zero total after the first page does not end paging; a time budget returns what was gathered', async () => {
  const realFetch = globalThis.fetch
  const page = (start, n, total) => ({ total, jobPostings: Array.from({ length: n }, (_, i) => ({ title: `Role ${start + i}`, externalPath: `/job/r${start + i}` })) })
  // the tenant shape that capped scans at 40: total on page one, 0 afterwards
  globalThis.fetch = async (url, opts) => {
    const offset = JSON.parse(opts.body).offset
    await new Promise((r) => setTimeout(r, 5)) // a request takes time — the budget test needs the clock to move
    return { ok: true, status: 200, json: async () => (offset === 0 ? page(0, 20, 65) : offset < 60 ? page(offset, 20, 0) : page(offset, 5, 0)) }
  }
  try {
    const match = workday.detect({ company: 'Acme', careers_url: 'https://acme.wd5.myworkdayjobs.com/en-US/External' })
    assert.equal((await workday.fetch(match)).length, 65)
    // an already-spent budget still returns the first page rather than nothing
    assert.ok(!(await workday.fetch(match)).incomplete) // read to the end
    // a placeholder entry (no title, no path) is not a role
    const withBlank = globalThis.fetch
    globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ total: 3, jobPostings: [{ title: 'Real', externalPath: '/job/r1' }, { bulletFields: [] }, { title: '', externalPath: '' }] }) })
    const real = await workday.fetch(match)
    assert.deepEqual(real.map((j) => j.title), ['Real'])
    globalThis.fetch = withBlank
    const partial = await workday.fetch(match, { budgetMs: 1 })
    assert.equal(partial.length, 20)
    assert.equal(partial[0].title, 'Role 0')
    assert.equal(partial.incomplete, true)
    // a page that fails twice ends paging with the pages already read — the board is not lost
    let calls = 0
    globalThis.fetch = async (url, opts) => {
      const offset = JSON.parse(opts.body).offset
      if (offset === 40) { calls++; return { ok: false, status: 502, json: async () => ({}) } }
      return { ok: true, status: 200, json: async () => (offset === 0 ? page(0, 20, 65) : page(offset, 20, 0)) }
    }
    const cut = await workday.fetch(match)
    assert.equal(cut.length, 40)
    assert.equal(cut.incomplete, true)
    assert.equal(calls, 2) // tried, retried once
    // a size limit (the phone's) stops asking once it has that many
    let asked = 0
    globalThis.fetch = async (url, opts) => {
      asked++
      const offset = JSON.parse(opts.body).offset
      return { ok: true, status: 200, json: async () => page(offset, 20, offset === 0 ? 500 : 0) }
    }
    const capped = await workday.fetch(match, { maxPostings: 40 })
    assert.equal(capped.length, 40)
    assert.equal(asked, 2)
    assert.equal(capped.incomplete, true)
  } finally {
    globalThis.fetch = realFetch
  }
})

test('workday: a window-capped board (total reported as 2000, deep offsets wrap) stops at the wrap; the baseline reads it in facet partitions', async () => {
  const realFetch = globalThis.fetch
  // 50 roles; the tenant reports total=2000 and answers any offset >= 40 with page one again
  const ALL = Array.from({ length: 50 }, (_, i) => ({ title: `Role ${i}`, externalPath: `/job/r${i}`, state: i < 30 ? 'IA' : 'MI', shift: i % 2 ? 'day' : 'night' }))
  const facetsFor = (list) => [
    { facetParameter: 'Location_Region_State_Province', values: [{ id: 'ia', descriptor: 'Iowa', count: list.filter((p) => p.state === 'IA').length }, { id: 'mi', descriptor: 'Michigan', count: list.filter((p) => p.state === 'MI').length }] },
    { facetParameter: 'timeType', values: [{ id: 'd', descriptor: 'Day', count: list.filter((p) => p.shift === 'day').length }, { id: 'n', descriptor: 'Night', count: list.filter((p) => p.shift === 'night').length }] },
    { facetParameter: 'locationMainGroup', values: [{ facetParameter: 'locations', descriptor: 'State', values: [{ id: 'g1', descriptor: 'Iowa', count: 30 }, { id: 'g2', descriptor: 'Michigan', count: 20 }] }] },
  ]
  let calls = 0
  globalThis.fetch = async (url, opts) => {
    calls++
    const { offset, appliedFacets } = JSON.parse(opts.body)
    let list = ALL
    if (appliedFacets.Location_Region_State_Province) list = list.filter((p) => p.state === (appliedFacets.Location_Region_State_Province[0] === 'ia' ? 'IA' : 'MI'))
    if (appliedFacets.timeType) list = list.filter((p) => p.shift === (appliedFacets.timeType[0] === 'd' ? 'day' : 'night'))
    const window = Object.keys(appliedFacets).length ? list.length : 40 // unfiltered: only the first 40 are reachable
    const off = offset >= window ? 0 : offset
    return { ok: true, status: 200, json: async () => ({ total: Object.keys(appliedFacets).length ? list.length : 2000, facets: facetsFor(list), jobPostings: list.slice(off, off + 20) }) }
  }
  try {
    const match = workday.detect({ company: 'Acme', careers_url: 'https://acme.wd5.myworkdayjobs.com/External' })
    const plain = await workday.fetch(match, {})
    assert.equal(plain.length, 40) // the window, once — not 5,000 repeats
    assert.equal(plain.incomplete, true)
    assert.equal(plain.total, 2000)
    // the pure helpers: nested values without an id of their own contribute their children; the fewest-partition facet wins
    const cands = partitionCandidates(plain.facets)
    assert.deepEqual(cands.filter((c) => c.param === 'locations').map((c) => c.id), ['g1', 'g2']) // nested group → its own key
    assert.equal(cands.filter((c) => c.param === 'locationMainGroup').length, 0)
    assert.equal(choosePartition(plain.facets, 35).param, 'Location_Region_State_Province') // every facet fits a window of 35 with 2 values each → the first eligible one
    assert.equal(choosePartition(plain.facets, 28).param, 'timeType') // state and location have a 30-value; only timeType (25/25) fits
    const forced = choosePartition(plain.facets, 25) // every facet has a value of 25+ → the least-oversized one, flagged as not fitting
    assert.equal(forced.fits, false)
    assert.equal(forced.param, 'Location_Region_State_Province') // one oversized value (Iowa 30) — timeType has two (25, 25)
    // the baseline: partitioned read unions every role exactly once
    const whole = await workday.fetch(match, { partition: true, maxPages: 1250 })
    assert.equal(whole.length, 50)
    assert.ok(!whole.incomplete)
    assert.ok(whole.partitions >= 2)
    assert.equal(new Set(whole.map((j) => j.url)).size, 50)
  } finally {
    globalThis.fetch = realFetch
  }
})

test('workday: an HTTP 429 is retried with a pause instead of failing the board', async () => {
  const realFetch = globalThis.fetch
  const page = (start, n, total) => ({ total, jobPostings: Array.from({ length: n }, (_, i) => ({ title: `Role ${start + i}`, externalPath: `/job/r${start + i}` })) })
  let hits = 0
  let limited = 0
  globalThis.fetch = async (url, opts) => {
    hits++
    const offset = JSON.parse(opts.body).offset
    if (offset === 20 && limited < 1) { limited++; return { ok: false, status: 429, json: async () => ({}) } }
    return { ok: true, status: 200, json: async () => (offset === 0 ? page(0, 20, 25) : page(20, 5, 25)) }
  }
  try {
    const match = workday.detect({ company: 'Acme', careers_url: 'https://acme.wd5.myworkdayjobs.com/en-US/External' })
    // exercises the real path, including the first 5 s pause — the one slow test in the suite, on purpose
    const t0 = Date.now()
    const jobs = await workday.fetch(match)
    assert.equal(jobs.length, 25)
    assert.ok(!jobs.incomplete)
    assert.equal(limited, 1)
    assert.ok(Date.now() - t0 >= 4500, 'paused before retrying')
    assert.equal(hits, 3) // page 0, the 429, the retry
  } finally {
    globalThis.fetch = realFetch
  }
})

const ICIMS_JSONLD_HTML = `<!doctype html><html><head>
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"JobPosting","title":"Registered Nurse","datePosted":"2026-06-01","jobLocation":{"@type":"Place","address":{"@type":"PostalAddress","addressLocality":"Indianapolis","addressRegion":"IN"}},"url":"https://careers-acmehealth.icims.com/jobs/1001/registered-nurse/job"}
</script>
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"JobPosting","title":"Maintenance Technician &amp; HVAC","datePosted":"2026-06-02","jobLocation":{"address":{"addressLocality":"Columbus","addressRegion":"OH"}},"url":"/jobs/1002/maintenance-technician/job"}
</script>
</head><body>...</body></html>`

const ICIMS_DOM_HTML = `<div class="iCIMS_JobsTable">
<a class="iCIMS_Anchor" href="/jobs/2001/staff-accountant/job"><span>Staff Accountant</span></a>
<a class="iCIMS_Anchor" href="https://careers-acmemfg.icims.com/jobs/2002/warehouse-associate/job">Warehouse Associate</a>
</div>`

// Real-world iCIMS markup (modeled on a live hospital tenant): server-rendered job cards, title
// in an <h3> inside the anchor, sr-only labels, and an ?in_iframe=1 query after /job.
const ICIMS_CARD_HTML = `<ul class="container-fluid iCIMS_JobsTable">
<li class="iCIMS_JobCardItem"><div class="row">
<div class="col-xs-6 header left"><span class="sr-only field-label">Facility</span><span> Monroe Hospital</span></div>
<div class="col-xs-6 header right"><span class="sr-only field-label">Location</span><span>Indianapolis, IN</span></div>
<div class="col-xs-12 title"><a href="https://careers-primehealthcare.icims.com/jobs/265891/lvn-lpn/job?in_iframe=1" class="iCIMS_Anchor" title="265891 - LVN/LPN"><span class="sr-only field-label">Title</span><h3 >LVN/LPN</h3></a></div>
</div></li>
<li class="iCIMS_JobCardItem"><div class="row">
<div class="col-xs-12 title"><a href="/jobs/265889/student-extern/job?in_iframe=1" class="iCIMS_Anchor"><span class="sr-only field-label">Title</span><h3>Student Extern</h3></a></div>
</div></li>
</ul>`

test('icims: detect parses *.icims.com host; rejects non-iCIMS', () => {
  const m = icims.detect({ company: 'Acme Health', careers_url: 'https://careers-acmehealth.icims.com/jobs/search' })
  assert.equal(m.host, 'careers-acmehealth.icims.com')
  assert.equal(m.company, 'Acme Health')
  assert.equal(icims.detect({ careers_url: 'https://boards.greenhouse.io/acme' }), null)
})

test('icims: SSRF guard allows *.icims.com, rejects look-alike hosts', () => {
  assert.ok(assertAllowedUrl('https://careers-acme.icims.com/jobs/search', { hostAllowlist: ICIMS_HOSTS }))
  assert.throws(() => assertAllowedUrl('https://icims.com.evil.com/jobs', { hostAllowlist: ICIMS_HOSTS }))
})

test('icims: JSON-LD parse normalizes postings, decodes entities, resolves relative URLs', () => {
  const jobs = parseJobPostingsFromHtml(ICIMS_JSONLD_HTML, 'https://careers-acmehealth.icims.com', 'Acme Health')
  assert.equal(jobs.length, 2)
  assert.equal(jobs[0].title, 'Registered Nurse')
  assert.equal(jobs[0].location, 'Indianapolis, IN')
  assert.equal(jobs[1].title, 'Maintenance Technician & HVAC') // &amp; decoded
  assert.equal(jobs[1].url, 'https://careers-acmehealth.icims.com/jobs/1002/maintenance-technician/job') // relative resolved
})

test('icims: DOM fallback parses job-row anchors when no JSON-LD is present', () => {
  const jobs = parseJobPostingsFromHtml(ICIMS_DOM_HTML, 'https://careers-acmemfg.icims.com', 'Acme Mfg')
  assert.deepEqual(jobs.map((j) => j.title), ['Staff Accountant', 'Warehouse Associate'])
  assert.equal(jobs[0].url, 'https://careers-acmemfg.icims.com/jobs/2001/staff-accountant/job')
})

test('icims: parses real-world server-rendered job cards (h3 title, ?in_iframe stripped, location)', () => {
  const jobs = parseJobPostingsFromHtml(ICIMS_CARD_HTML, 'https://careers-primehealthcare.icims.com', 'Prime Healthcare')
  assert.equal(jobs.length, 2)
  assert.equal(jobs[0].title, 'LVN/LPN') // <h3> used; the sr-only "Title" label is dropped
  assert.equal(jobs[0].location, 'Indianapolis, IN') // best-effort City, ST from the card
  assert.equal(jobs[0].url, 'https://careers-primehealthcare.icims.com/jobs/265891/lvn-lpn/job') // query stripped
  assert.equal(jobs[1].title, 'Student Extern')
  assert.equal(jobs[1].url, 'https://careers-primehealthcare.icims.com/jobs/265889/student-extern/job') // relative resolved
})

test('icims: extracts the US-{ST}-{City} job location from a card (so region filtering works)', () => {
  const card = `<li class="iCIMS_JobCardItem"><div class="col-xs-12"><span class="sr-only field-label">Job Location</span><span>US-OH-Columbus</span></div><div class="col-xs-12 title"><a href="/jobs/9/nurse/job"><h3>Nurse</h3></a></div></li>`
  const jobs = parseJobPostingsFromHtml(card, 'https://careers-x.icims.com', 'X')
  assert.equal(jobs.length, 1)
  assert.equal(jobs[0].location, 'Columbus, OH')
})

test('icims: registered; HTML pagination dedupes and stops on an empty page', async () => {
  assert.ok(providerIds().includes('icims'))
  const realFetch = globalThis.fetch
  const pages = { 0: ICIMS_JSONLD_HTML, 1: '<html><body>no jobs</body></html>' }
  globalThis.fetch = async (url) => {
    const pr = Number(new URL(url).searchParams.get('pr'))
    return { ok: true, status: 200, text: async () => pages[pr] || '<html></html>' }
  }
  try {
    const jobs = await icims.fetch({ host: 'careers-acmehealth.icims.com', company: 'Acme Health' })
    assert.equal(jobs.length, 2)
    assert.ok(!jobs.incomplete) // an empty page = read to the end
    // a time budget hands back the pages read so far, marked incomplete (the desktop no longer drops a long board whole)
    const card = (n) => `<li class="iCIMS_JobCardItem"><div class="title"><a href="/jobs/${n}/role-${n}/job"><h3>Role ${n}</h3></a></div></li>`
    globalThis.fetch = async (url) => {
      const pr = Number(new URL(url).searchParams.get('pr'))
      await new Promise((r) => setTimeout(r, 5))
      return { ok: true, status: 200, text: async () => (pr < 5 ? `<html><body><ul>${card(pr * 2)}${card(pr * 2 + 1)}</ul></body></html>` : '<html></html>') }
    }
    const partial = await icims.fetch({ host: 'careers-acmehealth.icims.com', company: 'Acme Health' }, { budgetMs: 1 })
    assert.equal(partial.length, 2)
    assert.equal(partial.incomplete, true)
    const capped = await icims.fetch({ host: 'careers-acmehealth.icims.com', company: 'Acme Health' }, { maxPostings: 4 })
    assert.equal(capped.length, 4)
    assert.equal(capped.incomplete, true)
  } finally {
    globalThis.fetch = realFetch
  }
})

test('levels: classifyTitle reads seniority signals (exec > senior > mid > entry)', () => {
  assert.equal(classifyTitle('Vice President, Product'), 'exec') // spelled-out — the title that scored 4.1
  assert.equal(classifyTitle('VP of Engineering'), 'exec')
  assert.equal(classifyTitle('Director of Product'), 'exec')
  assert.equal(classifyTitle('Head of Data'), 'exec')
  assert.equal(classifyTitle('Chief Product Officer'), 'exec')
  assert.equal(classifyTitle('Senior Engineer'), 'senior')
  assert.equal(classifyTitle('Staff Data Scientist'), 'senior')
  assert.equal(classifyTitle('Engineer II'), 'mid')
  assert.equal(classifyTitle('Data Specialist'), 'mid')
  assert.equal(classifyTitle('Analyst I'), 'entry')
  assert.equal(classifyTitle('Associate Software Engineer'), 'entry')
  assert.equal(classifyTitle('Product Manager'), 'unclear') // a target role — must NOT read as exec/senior
  assert.equal(classifyTitle('Maintenance Technician'), 'unclear')
  assert.equal(classifyTitle('Software Engineer'), 'unclear')
})

test('levels: entry default excludes Senior, surfaces Analyst I, passes ambiguous', () => {
  assert.equal(levelDecision('Senior Engineer', ['entry']).include, false) // gate: excluded
  assert.equal(levelDecision('Analyst I', ['entry']).include, true) // gate: surfaces
  assert.equal(levelDecision('Maintenance Technician', ['entry']).include, true) // ambiguous -> rubric
})

test('levels: adding mid admits Engineer II; senior opt-in ranks on merit (no penalty)', () => {
  assert.equal(levelDecision('Engineer II', ['entry']).include, false) // mid is above entry
  assert.equal(levelDecision('Engineer II', ['entry', 'mid']).include, true) // gate: admitted
  const s = levelDecision('Senior Engineer', ['entry', 'mid', 'senior'])
  assert.equal(s.include, true)
  assert.equal(s.flagged, false) // selected level -> merit, no penalty
})

test('levels: only roles above the highest selected level are out-of-band', () => {
  assert.equal(levelDecision('Senior Engineer', ['entry', 'mid']).reason, 'above-target')
  assert.equal(levelDecision('Senior Engineer', ['senior']).reason, 'on-target')
})

test('levels: executive titles are always above-target and filtered out', () => {
  assert.equal(levelDecision('Vice President, Product', ['entry', 'mid']).include, false)
  assert.equal(levelDecision('Director of Product', ['entry', 'mid']).include, false)
  assert.equal(levelDecision('Head of Growth', ['senior']).include, false) // even a senior target won't admit exec
  const { kept, excluded } = filterByLevel([{ title: 'Vice President, Product' }, { title: 'Product Manager' }], ['entry', 'mid'])
  assert.equal(excluded, 1) // the VP is dropped…
  assert.equal(kept[0].title, 'Product Manager') // …the attainable role passes
})

test('levels: filterByLevel keeps in-band jobs and annotates them', () => {
  const jobs = [{ title: 'Analyst I' }, { title: 'Senior Manager' }, { title: 'Data Engineer' }]
  const { kept, excluded, total } = filterByLevel(jobs, ['entry'])
  assert.equal(total, 3)
  assert.equal(excluded, 1) // Senior Manager filtered
  assert.equal(kept.length, 2)
  assert.ok(kept.every((j) => 'level' in j && 'flagged' in j))
})

test('regions: regionStateSet maps presets; nationwide is ALL', () => {
  const mw = regionStateSet(['midwest'])
  assert.ok(mw.has('OH') && mw.has('IL') && !mw.has('AZ'))
  assert.equal(regionStateSet(['nationwide']), 'ALL')
})

test('regions: location filter keeps in-region + remote-US, drops out-of-region + offshore', () => {
  assert.equal(locationMatches('Tempe, AZ', ['southwest']), true) // gate: Phoenix user gets AZ
  assert.equal(locationMatches('Tempe, AZ', ['midwest']), false)
  assert.equal(locationMatches('Columbus, OH', ['midwest']), true) // gate: Columbus user gets OH
  assert.equal(locationMatches('Columbus, OH', ['southwest']), false)
  assert.equal(locationMatches('Phoenix, Arizona, United States', ['southwest']), true) // full state name
  assert.equal(locationMatches('Bengaluru, India', ['midwest']), false) // offshore blocked
  assert.equal(locationMatches('Remote, USA', ['midwest']), true) // remote-US allowed anywhere
})

test('regions: nationwide keeps US + remote, drops offshore-only', () => {
  assert.equal(locationMatches('Detroit, MI', ['nationwide']), true)
  assert.equal(locationMatches('Austin, TX', ['nationwide']), true)
  assert.equal(locationMatches('Bengaluru, India', ['nationwide']), false)
})

test('regions: filterByLocation counts kept/excluded', () => {
  const jobs = [{ location: 'Chicago, IL' }, { location: 'Bengaluru, India' }, { location: 'Remote, USA' }]
  const { kept, excluded } = filterByLocation(jobs, ['midwest'])
  assert.equal(kept.length, 2)
  assert.equal(excluded, 1)
})

test('regions: handles each provider format (Workday country-first, Greenhouse metro, iCIMS US-ST-City)', () => {
  // Workday "country, state, city"
  assert.equal(locationMatches('US, Texas, Austin', ['southwest']), true)
  assert.equal(locationMatches('US, California, Santa Clara', ['west']), true)
  assert.equal(locationMatches('US, California, Santa Clara', ['midwest']), false)
  // Greenhouse: a bare metro resolves to its region; offshore is blocked
  assert.equal(locationMatches('Chicago', ['midwest']), true)
  assert.equal(locationMatches('Chicago', ['southwest']), false)
  assert.equal(locationMatches('Brno, Czechia', ['nationwide']), false)
  // iCIMS "US-{ST}-{City}"
  assert.equal(locationMatches('US-NJ-Denville', ['northeast']), true)
  assert.equal(locationMatches('US-NJ-Denville', ['midwest']), false)
  assert.equal(locationMatches('US-OH-Columbus', ['midwest']), true)
})

test('seed: region selection returns that region and swaps cleanly (gate)', () => {
  const mw = selectEmployers({ regions: ['midwest'] }).map((e) => e.company)
  const sw = selectEmployers({ regions: ['southwest'] }).map((e) => e.company)
  assert.ok(mw.includes('Enova') && mw.includes('Jamf'))
  assert.ok(sw.includes('Carvana') && sw.includes('Axon'))
  assert.equal(mw.some((c) => sw.includes(c)), false) // disjoint -> toggle swaps employers
  assert.ok(toPortals(selectEmployers({ regions: ['midwest'] })).every((p) => p.company && p.careers_url))
  // 1.63.2: the README has advertised Northeast and West since June; the catalog now actually has them
  // (every entry live-verified 2026-09-25), so the toggle can't land a user on an empty scan.
  const ne = selectEmployers({ regions: ['northeast'] })
  const we = selectEmployers({ regions: ['west'] })
  assert.ok(ne.length >= 15 && we.length >= 15, `northeast ${ne.length} / west ${we.length}`)
  assert.ok(ne.some((e) => e.company === 'Datadog') && we.some((e) => e.company === 'Stripe'))
  assert.ok(ne.every((e) => e.region === 'northeast') && we.every((e) => e.region === 'west'))
  const all = selectEmployers({ regions: ['nationwide'] })
  assert.equal(new Set(all.map((e) => e.company)).size, all.length, 'no duplicate companies across regions')
  assert.equal(new Set(all.map((e) => e.careers_url)).size, all.length, 'no duplicate careers_url across regions')
})

test('portability: package assets resolve from ROOT; user dirs follow JOBDAR_HOME', () => {
  // package assets are never coupled to the user config dir
  assert.equal(paths.i18nDir, path.join(PKG_ROOT, 'config', 'i18n'))
  assert.equal(paths.states, path.join(PKG_ROOT, 'templates', 'states.yml'))
  // a checkout WITH config/profile.yml is repo-local (a self-contained unit); profile.yml is
  // gitignored, so a fresh clone (and CI) must fall back to ~/.jobdar — assert the rule, not
  // one machine's state
  // (and a shell that has already relocated its home with JOBDAR_HOME is honoured, not failed — 1.67.5)
  const expectedHome = process.env.JOBDAR_HOME
    ? path.resolve(process.env.JOBDAR_HOME)
    : existsSync(path.join(PKG_ROOT, 'config', 'profile.yml'))
      ? PKG_ROOT
      : path.join(homedir(), '.jobdar')
  assert.equal(paths.home, expectedHome)
  // JOBDAR_HOME relocates every user dir (subprocess: paths resolve at import time)
  const home = path.join(tmpdir(), 'jobdar-portability-test')
  const out = execFileSync(process.execPath, ['-e', "import('./lib/config.mjs').then(m => console.log(JSON.stringify(m.paths)))"], {
    cwd: ROOT,
    env: { ...process.env, JOBDAR_HOME: home, JOBDAR_CONFIG_DIR: '', JOBDAR_DATA_DIR: '', JOBDAR_OUTPUT_DIR: '' },
    encoding: 'utf8',
  })
  const p = JSON.parse(out)
  assert.equal(p.home, home)
  assert.ok(p.configDir.startsWith(home) && p.dataDir.startsWith(home) && p.outputDir.startsWith(home))
  assert.ok(p.i18nDir.startsWith(PKG_ROOT)) // language tables stay with the package
})

test('portability: i18n renders real strings even when the user config dir is elsewhere', () => {
  // Regression: i18n used to load from CONFIG_DIR, so JOBDAR_CONFIG_DIR=<empty> degraded every
  // string to its raw key ("cli.usage"). Tables are a package asset now.
  const out = execFileSync(process.execPath, ['bin/jobdar', '--help'], {
    cwd: ROOT,
    env: { ...process.env, JOBDAR_HOME: path.join(tmpdir(), 'jobdar-empty-home-test') },
    encoding: 'utf8',
  })
  assert.ok(out.includes('Usage: jobdar <command>'), 'help must render real strings')
  assert.ok(!out.includes('cli.usage'), 'raw i18n keys must not leak')
})

test('safety: atomicWrite writes, overwrites in place, and leaves no orphan .tmp on success', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'jobdar-atomic-'))
  const f = path.join(dir, 'store.tsv')
  atomicWrite(f, 'one\n')
  assert.equal(readFileSync(f, 'utf8'), 'one\n')
  atomicWrite(f, 'two\n') // overwrite an existing store — the crash-safe path must replace, not append
  assert.equal(readFileSync(f, 'utf8'), 'two\n')
  // crash-safety contract: the temp file is renamed onto the target, never left behind on a clean write
  assert.ok(!readdirSync(dir).some((n) => n.endsWith('.tmp')), 'no orphan .tmp after a successful write')
  rmSync(dir, { recursive: true, force: true })
})

test('safety: a malformed profile.yml raises a clean userFacing error, not a raw YAMLException', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'jobdar-badyaml-'))
  writeFileSync(path.join(dir, 'profile.yml'), 'name: ok\nname: dup\n') // duplicate mapping key → invalid YAML
  const out = execFileSync(
    process.execPath,
    ['-e', "import('./lib/config.mjs').then((m) => { try { m.loadProfile(); console.log('NO_THROW') } catch (e) { console.log(JSON.stringify({ userFacing: !!e.userFacing, msg: e.message })) } })"],
    { cwd: ROOT, env: { ...process.env, JOBDAR_CONFIG_DIR: dir }, encoding: 'utf8' },
  )
  const r = JSON.parse(out.trim())
  assert.equal(r.userFacing, true, 'malformed YAML must be flagged userFacing so the CLI prints a clean message')
  assert.ok(/not valid YAML/.test(r.msg), 'the message must explain the profile is invalid')
  assert.ok(!/YAMLException/.test(r.msg), 'the user message must not leak the raw exception class')
  rmSync(dir, { recursive: true, force: true })
})

test('privacy: personal config is gitignored and never shipped to npm', () => {
  const gi = readFileSync(path.join(ROOT, '.gitignore'), 'utf8')
  for (const p of ['config/profile.yml', 'config/portals.yml', 'data/*', '.env']) {
    assert.ok(gi.includes(p), `.gitignore must cover ${p}`)
  }
  const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
  assert.ok(!pkg.files.includes('config/'), 'npm files must not pack config/ wholesale (profile.yml has PII)')
  assert.ok(pkg.files.includes('config/i18n/'), 'i18n tables must still ship')
  assert.ok(existsSync(path.join(ROOT, 'config', 'profile.example.yml'))) // PII-free template ships instead
  assert.ok(existsSync(path.join(ROOT, 'config', 'portals.example.yml')))
})

test('seed: metro is a contains-match, sector filters, and the catalog spans all 3 providers', () => {
  const cincy = selectEmployers({ regions: ['nationwide'], metros: ['Cincinnati'] }).map((e) => e.company)
  assert.ok(cincy.includes('84.51°') && cincy.includes('Bon Secours Mercy Health')) // "Cincinnati" ⊂ "Cincinnati, OH"
  const mwHealth = selectEmployers({ regions: ['midwest'], sectors: ['healthcare'] })
  assert.ok(mwHealth.length >= 10 && mwHealth.every((e) => e.sector === 'healthcare'))
  const se = selectEmployers({ regions: ['southeast'] })
  assert.ok(se.length >= 10 && se.some((e) => e.company === 'Vanderbilt University Medical Center'))
  const urls = selectEmployers({ regions: ['nationwide'] }).map((e) => e.careers_url).join(' ')
  assert.ok(urls.includes('greenhouse.io') && urls.includes('myworkdayjobs.com') && urls.includes('icims.com'))
})

test('resume: parseResumeText pulls name/email/metro and invents nothing', () => {
  const r = parseResumeText('Jane Doe\njane.doe@example.com\nIndianapolis, IN\nSkills: JS, SQL')
  assert.equal(r.name, 'Jane Doe')
  assert.equal(r.email, 'jane.doe@example.com')
  assert.equal(r.location, 'Indianapolis, IN')
  const empty = parseResumeText('')
  assert.equal(empty.name, '')
  assert.equal(empty.email, '')
  assert.equal(empty.location, '')
})

test('security: http guard enforces HTTPS, no credentials, and the host allowlist', () => {
  const allow = [/^api\.example\.com$/]
  assert.ok(assertAllowedUrl('https://api.example.com/x', { hostAllowlist: allow }))
  assert.throws(() => assertAllowedUrl('http://api.example.com/x', { hostAllowlist: allow })) // non-HTTPS
  assert.throws(() => assertAllowedUrl('https://user:pass@api.example.com/x', { hostAllowlist: allow })) // credentials
  assert.throws(() => assertAllowedUrl('https://evil.example.org/x', { hostAllowlist: allow })) // off-allowlist
})

test('providers: all six share the contract (detect + fetch + fetchJob)', () => {
  for (const p of [greenhouse, workday, icims, lever, ashby, jsonldProvider]) {
    assert.equal(typeof p.detect, 'function')
    assert.equal(typeof p.fetch, 'function') // discovery (uniform shape, no JD)
    assert.equal(typeof p.fetchJob, 'function') // eval-time JD fetch — parity across all
  }
})

test('providers: lever/ashby detect their board URLs; jsonld is explicit opt-in only', () => {
  assert.equal(lever.detect({ careers_url: 'https://jobs.lever.co/acme' }).site, 'acme')
  assert.equal(lever.detect({ careers_url: 'https://job-boards.greenhouse.io/acme' }), null)
  assert.deepEqual(parseLeverJobUrl('https://jobs.lever.co/acme/123-abc'), { site: 'acme', id: '123-abc' })
  assert.equal(ashby.detect({ careers_url: 'https://jobs.ashbyhq.com/acme' }).org, 'acme')
  assert.deepEqual(parseAshbyJobUrl('https://jobs.ashbyhq.com/acme/uuid-1'), { org: 'acme', id: 'uuid-1' })
  // jsonld never auto-claims a portal — provider: jsonld is required
  assert.equal(jsonldProvider.detect({ careers_url: 'https://careers.example.org/search' }), null)
  assert.equal(jsonldProvider.detect({ careers_url: 'https://careers.example.org/search', provider: 'jsonld' }).host, 'careers.example.org')
  const html = '<script type="application/ld+json">{"@type":"ItemList","itemListElement":[{"item":{"@type":"JobPosting","title":"RN","url":"https://careers.example.org/j/1","jobLocation":{"address":{"addressLocality":"Cincinnati","addressRegion":"OH"}}}}]}</script>'
  const jobs = parseJsonLdJobs(html, 'X')
  assert.equal(jobs.length, 1)
  assert.equal(jobs[0].location, 'Cincinnati, OH')
})

test('ultipro: detects a UKG board, pages newest-first, and reads the JD the detail page embeds', async () => {
  const board = 'https://recruiting.ultipro.com/ACME1000ACME/JobBoard/8ee2a2dc-7b3b-419a-83f9-f26ded918f47'
  assert.equal(resolveProvider({ company: 'Acme', careers_url: board }).provider.id, 'ultipro')
  assert.equal(ultipro.detect({ careers_url: 'https://recruiting.ultipro.com.evil.example/ACME/JobBoard/8ee2a2dc-7b3b-419a-83f9-f26ded918f47' }), null)
  assert.equal(parseUltiProUrl('https://recruiting.ultipro.com/ACME1000ACME/JobBoard/not-a-board-id'), null)
  const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`
  const realFetch = globalThis.fetch
  const bodies = []
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes('LoadSearchResults')) {
      const skip = JSON.parse(opts.body).opportunitySearch.Skip
      bodies.push(skip)
      const n = skip === 0 ? 50 : 5
      return { ok: true, status: 200, json: async () => ({ totalCount: 55, opportunities: Array.from({ length: n }, (_, i) => ({ Id: id(skip + i), Title: `Role ${skip + i}`, PostedDate: '2026-10-01T12:00:00Z', Locations: [{ Address: { City: 'Nashville', State: { Code: 'TN', Name: 'Tennessee' } } }] })) }) }
    }
    return { ok: true, status: 200, text: async () => `<script>var x = new US.Opportunity.CandidateOpportunityDetail(${JSON.stringify({ Title: 'Role 0', Description: '<p>Stock &amp; sell shoes.</p>', Locations: [{ Address: { City: 'Nashville', State: { Code: 'TN' } } }] })});\n</script>` }
  }
  try {
    const match = ultipro.detect({ company: 'Acme', careers_url: board })
    const jobs = await ultipro.fetch(match)
    assert.equal(jobs.length, 55)
    assert.deepEqual(bodies, [0, 50])
    assert.ok(!jobs.incomplete)
    assert.equal(jobs[0].url, `${board}/OpportunityDetail?opportunityId=${id(0)}`)
    assert.equal(jobs[0].location, 'Nashville, TN')
    assert.equal((await ultipro.fetch(match, { maxPostings: 20 })).incomplete, true) // the phone's limit stops after one page
    const jd = await fetchJobDescription(jobs[0].url)
    assert.equal(jd.title, 'Role 0')
    assert.match(jd.description, /Stock & sell shoes\./)
    assert.equal(parseUltiProJobUrl(`${board}/OpportunityDetail?opportunityId=nope`), null)
  } finally {
    globalThis.fetch = realFetch
  }
})

test('jibe: explicit opt-in only; lists roles under the ATS URL the feed names so the JD has a route', async () => {
  assert.equal(jibe.detect({ careers_url: 'https://careers.example.com/jobs' }), null)
  const match = jibe.detect({ company: 'Acme', careers_url: 'https://careers.example.com/jobs', provider: 'jibe' })
  assert.equal(match.host, 'careers.example.com')
  const viaIcims = jobFromJibe({ data: { slug: '12023', req_id: '12023', title: 'Clinical Trial Manager', location_name: 'Cincinnati, OH', posted_date: '2026-10-05T17:29:00+0000', apply_url: 'https://uscareers-acme.icims.com/jobs/12023/login' } }, 'careers.example.com', 'Acme')
  assert.equal(viaIcims.url, 'https://uscareers-acme.icims.com/jobs/12023/job')
  assert.equal(resolveProvider({ careers_url: viaIcims.url }).provider.id, 'icims')
  assert.equal(viaIcims.location, 'Cincinnati, OH')
  // an apply link that is not a known ATS never becomes the role's URL
  assert.equal(jobFromJibe({ slug: 'abc', title: 'X', apply_url: 'https://icims.com.evil.example/jobs/1/login', req_id: '1' }, 'careers.example.com', 'Acme').url, 'https://careers.example.com/jobs/abc')
  const realFetch = globalThis.fetch
  const urls = []
  globalThis.fetch = async (url) => {
    urls.push(String(url))
    const page = Number(new URL(url).searchParams.get('page'))
    return { ok: true, status: 200, json: async () => ({ totalCount: 60, jobs: Array.from({ length: page === 1 ? 50 : 10 }, (_, i) => ({ data: { slug: `s${page}-${i}`, title: `Role ${page}-${i}`, city: 'Cincinnati', state: 'Ohio' } })) }) }
  }
  try {
    const jobs = await jibe.fetch(match)
    assert.equal(jobs.length, 60)
    assert.equal(urls.length, 2)
    assert.ok(urls.every((u) => u.startsWith('https://careers.example.com/api/jobs?') && u.includes('country=United%20States')))
    assert.equal((await jibe.fetch(match, { maxPostings: 10 })).incomplete, true)
  } finally {
    globalThis.fetch = realFetch
  }
})

test('dejobs: a DirectEmployers microsite is read from its job sitemap — title and City, ST from the slug, no dates claimed, the phone cap honoured, no JD claimed', async () => {
  assert.equal(resolveProvider({ company: 'HCA Healthcare', careers_url: 'https://hcahealthcare.dejobs.org/' }).provider.id, 'dejobs')
  assert.equal(dejobs.detect({ careers_url: 'https://dejobs.org.evil.example/' }), null)
  const j = jobFromSitemapUrl('https://hcahealthcare.dejobs.org/fort-walton-beach-fl/rn-med-surg-nights/2416D6506EA3/job/', '2026-10-05', 'HCA Healthcare')
  assert.deepEqual(j, { title: 'RN Med Surg Nights', url: 'https://hcahealthcare.dejobs.org/fort-walton-beach-fl/rn-med-surg-nights/2416D6506EA3/job/', company: 'HCA Healthcare', location: 'Fort Walton Beach, FL', postedOn: null }) // lastmod is the sitemap's date, never claimed as posting date
  assert.equal(jobFromSitemapUrl('https://hcahealthcare.dejobs.org/about/', '', 'X'), null)
  const xml = '<?xml version="1.0"?><urlset><url><loc>https://acme.dejobs.org/nashville-tn/cook/A1/job/</loc><lastmod>2026-10-01</lastmod></url><url><loc>https://acme.dejobs.org/austin-tx/nurse-icu/B2/job/</loc><lastmod>2026-10-04</lastmod></url><url><loc>https://acme.dejobs.org/austin-tx/nurse-icu/B2/job/</loc><lastmod>2026-10-04</lastmod></url></urlset>'
  assert.equal(parseSitemapEntries(xml).length, 3)
  const realFetch = globalThis.fetch
  globalThis.fetch = async (url) => ({ ok: true, status: 200, text: async () => (/sitemaps\/index\.xml$/.test(String(url)) ? '<sitemapindex><sitemap><loc>https://acme.dejobs.org/sitemaps/jobs_1.xml</loc></sitemap></sitemapindex>' : xml) })
  try {
    const match = dejobs.detect({ company: 'Acme', careers_url: 'https://acme.dejobs.org/' })
    const jobs = await dejobs.fetch(match)
    assert.deepEqual(jobs.map((x) => x.title), ['Cook', 'Nurse ICU']) // sitemap order, duplicate URL dropped
    assert.equal(jobs[1].location, 'Austin, TX')
    assert.ok(!jobs.incomplete)
    const capped = await dejobs.fetch(match, { maxPostings: 1 })
    assert.equal(capped.length, 1)
    assert.equal(capped.incomplete, true)
    assert.equal(await fetchJobDescription(jobs[0].url), null) // no description route — said honestly
  } finally {
    globalThis.fetch = realFetch
  }
})

test('providers: job-URL parsing for the eval-time JD fetch', () => {
  assert.deepEqual(parseGhJobUrl('https://job-boards.greenhouse.io/enova/jobs/7977401'), { token: 'enova', id: '7977401' })
  const w = parseWorkdayJobUrl('https://nvidia.wd5.myworkdayjobs.com/External/job/US-CA/Engineer_JR123')
  assert.equal(w.tenant, 'nvidia')
  assert.equal(w.shard, 'wd5')
  assert.equal(w.site, 'External')
  assert.equal(w.externalPath, '/job/US-CA/Engineer_JR123')
  assert.equal(parseGhJobUrl('https://job-boards.greenhouse.io/enova'), null) // careers URL, no job id
})

test('dashboard: renders config, pipeline (TUI parity), analytics charts + tracker', () => {
  const profile = { target_regions: ['midwest'], target_levels: ['entry'] }
  const portals = [{ company: 'Enova', careers_url: 'https://job-boards.greenhouse.io/enova' }]
  const pipeline = [
    { company: 'Enova', role: 'Data Analyst I', location: 'Chicago, IL', score: '4.6', band: 'apply', status: 'evaluated', url: 'https://job-boards.greenhouse.io/enova/jobs/1' },
    { company: 'Hudl', role: 'Product Manager', location: 'Lincoln, NE', score: '', band: '', status: 'scanned', url: 'https://job-boards.greenhouse.io/hudl/jobs/2' },
  ]
  const catalog = [{ company: 'Enova', sector: 'fintech' }, { company: 'Hudl', sector: 'sports-tech' }]
  const en = renderDashboard(getT('en'), { profile, portals, pipeline, tracker: [], catalog, lang: 'en' })
  assert.ok(en.includes('Jobdar dashboard') && en.includes('Midwest') && en.includes('Enova') && en.includes('greenhouse'))
  assert.ok(en.includes('Data Analyst I') && en.includes('4.6')) // pipeline row — TUI parity
  assert.ok(en.includes('href="https://job-boards.greenhouse.io/enova/jobs/1"')) // role links to the posting
  assert.ok(en.includes('Analytics') && en.includes('<svg') && en.includes('Top companies') && en.includes('Pipeline funnel'))
  assert.ok(en.includes('By sector') && en.includes('By location')) // sector/region breakdown charts
  assert.ok(en.includes('id="pipe"') && en.includes('sessionStorage')) // client-side sortable columns
  const es = renderDashboard(getT('es'), { profile, portals: [], pipeline, tracker: [], catalog, lang: 'es' })
  assert.ok(es.includes('Panel de Jobdar') && es.includes('Analíticas') && es.includes('<svg') && es.includes('Por sector'))
})

test('dashboard: analyze() computes counts, funnel, companies, sectors + locations', () => {
  const pipeline = [
    { company: 'A', location: 'Chicago, IL', score: '4.5', band: 'apply', status: 'evaluated' },
    { company: 'A', location: 'Chicago, IL', score: '3.6', band: 'research', status: 'evaluated' },
    { company: 'B', location: 'Remote, USA', score: '', band: '', status: 'scanned' },
  ]
  const catalog = [{ company: 'A', sector: 'fintech' }, { company: 'B', sector: 'healthcare' }]
  const a = analyze(pipeline, [{ company: 'A', role: 'x', state: 'applied' }], catalog)
  assert.equal(a.total, 3)
  assert.equal(a.evaluated, 2)
  assert.equal(a.counts.apply, 1)
  assert.equal(a.counts.pending, 1)
  assert.equal(a.topCompanies[0].name, 'A') // most roles
  assert.equal(a.funnel.find((s) => s.label === 'applied').value, 1)
  assert.equal(a.sectors.find((s) => s.name === 'fintech').total, 2) // company→sector join from catalog
  assert.ok(a.sectors.find((s) => s.name === 'healthcare'))
  assert.ok(a.locations.find((l) => l.name === 'IL')) // "Chicago, IL" → IL
  assert.ok(a.locations.find((l) => l.name === 'Remote')) // "Remote, USA" → Remote
})

test('tui: evaluated roles show score + band; scanned roles read "pending eval"', () => {
  const profile = { target_regions: ['midwest'], target_levels: ['entry', 'mid'] }
  const rows = [
    { company: 'Enova', role: 'Data Analyst I', location: 'Chicago, IL', score: '4.7', band: 'apply', status: 'evaluated', url: 'u1' },
    { company: 'Acme', role: 'Marketing Analyst', location: 'Austin, TX', score: '3.6', band: 'research', status: 'evaluated', url: 'u2' },
    { company: 'Globex', role: 'Software Engineer', location: 'Remote, USA', score: '', band: '', status: 'scanned', url: 'u3' },
  ]
  const out = renderTui(getT('en'), { profile, rows, lang: 'en', sort: 'score', filter: 'all', height: 24 })
  assert.ok(out.includes('Data Analyst I') && out.includes('4.7')) // evaluated shows its model score
  assert.ok(out.includes('Apply 1') && out.includes('Research 1') && out.includes('1 pending')) // counts incl pending
  assert.ok(out.includes('Software Engineer') && out.includes('pending')) // scanned role reads pending, not a score
  const pendingOnly = renderTui(getT('en'), { profile, rows, lang: 'en', filter: 'pending', height: 24 })
  assert.ok(pendingOnly.includes('Software Engineer') && !pendingOnly.includes('Data Analyst I')) // pending filter
  const applied = renderTui(getT('en'), { profile, rows, lang: 'en', filter: 'apply', height: 24 })
  assert.ok(applied.includes('Data Analyst I') && !applied.includes('Marketing Analyst')) // band filter
})

test('tui: position indicator, cursor highlight, and tracked-state rows', () => {
  const profile = { target_regions: ['midwest'], target_levels: ['entry'] }
  const rows = [
    { company: 'A', role: 'PM', location: 'Chicago, IL', score: '4.4', band: 'apply', status: 'applied', url: 'u1' },
    { company: 'B', role: 'Analyst', location: 'Columbus, OH', score: '', band: '', status: 'scanned', url: 'u2' },
  ]
  const out = renderTui(getT('en'), { profile, rows, lang: 'en', cursor: 0, height: 24 })
  assert.ok(out.includes('1–2 of 2')) // position indicator
  assert.ok(out.includes('\x1b[7m')) // cursor row is inverse-video highlighted
  assert.ok(out.includes('Applied')) // tracked status shows its state label, not a band
  const v = pipelineView(rows, { filter: 'pending' })
  assert.equal(v.length, 1) // shared view helper agrees with the filter
  assert.equal(v[0].url, 'u2')
})

test('pipeline: band maps a 0–5 model score to Apply / Research / Dont (empty → no band)', () => {
  assert.equal(band(4.2), 'apply')
  assert.equal(band(3.7), 'research')
  assert.equal(band(3.0), 'dont')
  assert.equal(band(''), '') // no score yet → no band (not "dont")
})

test('pipeline: scan writes DISCOVERED roles (status scanned, no score) — the tool does not score', () => {
  const discovered = [
    { company: 'Enova', title: 'Product Manager', url: 'u1', location: 'Chicago, IL', postedOn: '2026-06-01T08:00:00Z' },
    { company: 'Hudl', title: 'Data Analyst', url: 'u2', location: 'Lincoln, NE' },
  ]
  const rows = mergeScanned([], discovered, '2026-06-05')
  assert.equal(rows.length, 2)
  assert.equal(rows[0].status, 'scanned')
  assert.equal(rows[0].role, 'Product Manager')
  assert.equal(rows[0].score, '') // no score comes from scanning
  assert.equal(rows[0].band, '')
  assert.equal(rows[0].posted, '2026-06-01') // board posting date persisted (day precision)
  assert.equal(rows[0].first_seen, '2026-06-05') // when scan first found it
  assert.ok(!isEvaluated(rows[0]))
  // a later re-scan keeps the original first_seen
  const again = mergeScanned(rows, [{ company: 'Enova', title: 'Product Manager', url: 'u1', location: 'Chicago, IL' }], '2026-06-09')
  assert.equal(again.find((r) => r.url === 'u1').first_seen, '2026-06-05')
  assert.ok(serializePipeline(rows).startsWith('company\trole\turl'))
})

test('pipeline: status advances (applied), tracker derives from it, prune keeps your work', () => {
  let rows = mergeScanned([], [
    { company: 'A', title: 'PM', url: 'u1' },
    { company: 'B', title: 'Analyst', url: 'u2' },
    { company: 'C', title: 'Dev', url: 'u3' },
  ], '2026-06-05')
  rows = recordEval(rows, { url: 'u1', score: 4.4 }, '2026-06-06')
  rows = setStatus(rows, 'u1', 'applied', '2026-06-07')
  const u1 = rows.find((r) => r.url === 'u1')
  assert.equal(u1.status, 'applied')
  assert.ok(isTracked(u1))
  assert.equal(u1.score, 4.4) // score survives the status change
  // a later eval refresh must NOT demote the applied status
  rows = recordEval(rows, { url: 'u1', score: 4.6 }, '2026-06-08')
  assert.equal(rows.find((r) => r.url === 'u1').status, 'applied')
  // tracker = view over the pipeline
  const tracked = trackerRowsFrom(rows)
  assert.equal(tracked.length, 1)
  assert.equal(tracked[0].state, 'applied')
  // prune: u2 vanished from boards (scanned → dropped); u1 applied + u3 still listed → kept
  const { rows: kept, pruned } = pruneScanned(rows, new Set(['u3']))
  assert.equal(pruned, 1)
  assert.ok(kept.find((r) => r.url === 'u1') && kept.find((r) => r.url === 'u3'))
  assert.ok(!kept.find((r) => r.url === 'u2'))
  assert.equal(setStatus(rows, 'nope', 'applied', '2026-06-07'), null) // unknown URL → null
})

test('pipeline: eval records the model verdict (score + band), re-scan never clobbers it', () => {
  let rows = mergeScanned([], [{ company: 'Enova', title: 'Product Manager', url: 'u1', location: 'Chicago, IL' }], '2026-06-05')
  rows = recordEval(rows, { url: 'u1', score: 4.3, recommendation: 'strong PM fit' }, '2026-06-06')
  const u1 = rows.find((r) => r.url === 'u1')
  assert.equal(u1.status, 'evaluated')
  assert.equal(u1.score, 4.3)
  assert.equal(u1.band, 'apply') // derived from the score
  assert.equal(u1.recommendation, 'strong PM fit')
  assert.equal(u1.company, 'Enova') // discovery fields preserved
  assert.ok(isEvaluated(u1))
  // a later scan that re-discovers u1 must NOT wipe the model's verdict
  const after = mergeScanned(rows, [{ company: 'Enova', title: 'Product Manager', url: 'u1', location: 'Chicago, IL' }], '2026-06-07')
  const again = after.find((r) => r.url === 'u1')
  assert.equal(again.status, 'evaluated')
  assert.equal(again.score, 4.3)
})

test('pipeline: eval can score a URL that was never scanned (creates the row)', () => {
  const rows = recordEval([], { url: 'u9', company: 'X', role: 'PM', score: 3.6 }, '2026-06-06')
  assert.equal(rows.length, 1)
  assert.equal(rows[0].band, 'research')
  assert.equal(rows[0].status, 'evaluated')
})

test('résumé: cvToHtml renders ATS HTML (name, sections, bullets) + role tailoring flag', () => {
  const md = '# Jane Doe\nDeveloper · jane@x.com\n## Experience\n### Data Analyst\n- Built **SQL** dashboards\n## Skills\n- Python, SQL'
  const html = cvToHtml(md, { role: 'Data Analyst', company: 'Enova', matched: ['sql', 'python'] })
  assert.ok(html.includes('<h1>Jane Doe</h1>') && html.includes('<h2>Experience</h2>'))
  assert.ok(html.includes('<li>Built <strong>SQL</strong> dashboards</li>'))
  assert.ok(html.includes('Tailored for') && html.includes('Enova') && html.includes('Relevant: sql, python'))
  assert.ok(html.includes('@page') && !html.includes('<table')) // ATS-safe: print CSS, no tables
})

test('résumé: matchedKeywords finds role terms present in the cv', () => {
  assert.deepEqual(matchedKeywords('Data Analyst SQL', 'experienced data analyst with sql and python').sort(), ['analyst', 'data', 'sql'])
})

test('modes: every base mode has a Spanish parity file', () => {
  const modesDir = path.join(ROOT, 'modes')
  const base = readdirSync(modesDir).filter((f) => f.endsWith('.md'))
  assert.ok(base.length >= 6, `expected the base modes, found ${base.length}`)
  const missing = base.filter((f) => !existsSync(path.join(modesDir, 'es', f)))
  assert.deepEqual(missing, [], `Spanish modes missing: ${missing.join(', ')}`)
})

test('states: Spanish + variant aliases resolve to canonical English IDs', () => {
  assert.equal(resolveState('postulado'), 'applied')
  assert.equal(resolveState('Applied'), 'applied')
  assert.equal(resolveState('aplicar'), 'applied')
  assert.equal(resolveState('entrevistando'), 'interviewing')
  assert.equal(resolveState('rechazado'), 'rejected')
  assert.equal(resolveState('evaluated'), 'evaluated')
  assert.equal(resolveState('garbage-not-a-state'), null)
})

test('states: labels are localized; IDs are stable lowercase English', () => {
  assert.equal(stateLabel('applied', 'en'), 'Applied')
  assert.equal(stateLabel('applied', 'es'), 'Postulado')
  assert.equal(stateLabel('unknown', 'es'), 'unknown')
  assert.ok(allStates().every((s) => s.id === s.id.toLowerCase()))
})

// --- Prescreen (the apply-likelihood gate) ---

test('prescreen: years gate parses "N+ years experience" and screens above the selected level', () => {
  const jd = 'We need 5+ years of professional experience shipping data products. 10 years of innovation behind us.'
  const g = extractYearsRequired(jd)
  assert.equal(g.years, 5) // "10 years of innovation" must NOT match (no "experience")
  assert.ok(g.quote.includes('5+ years'))
  const entry = screenDecision(extractGates(jd), { target_levels: ['entry'] })
  assert.ok(entry.screened && entry.reasons[0].kind === 'years')
  const senior = screenDecision(extractGates(jd), { target_levels: ['entry', 'senior'] })
  assert.ok(!senior.screened) // senior ceiling (10) clears a 5-year ask
  // A years ask in a SOFT context ("preferred"/"a plus") is NOT a hard floor → it must not screen.
  assert.equal(extractYearsRequired('1-2 years of experience preferred; 7 years experience is a plus'), null)
  assert.equal(extractYearsRequired('Minimum 5 years of experience required.').years, 5) // a required ask still gates
  const softYears = screenDecision(extractGates('5 years experience preferred but not required.'), { target_levels: ['entry'] })
  assert.ok(!softYears.screened, 'a "preferred" years ask must not screen an entry candidate')
})

test('prescreen: degree gate is yes/no/unclear; no_degree flags a stretch but NEVER screens', () => {
  assert.equal(extractDegreeGate('Bachelor’s degree required in CS.').gate, 'yes')
  assert.equal(extractDegreeGate('Bachelor’s degree or equivalent experience.').gate, 'unclear')
  assert.equal(extractDegreeGate('Great attitude required.').gate, 'no')
  const jd = 'Bachelor’s degree required.'
  const noDegree = screenDecision(extractGates(jd), { tuning_profile: 'no_degree', include_degree_required_roles: true })
  assert.ok(!noDegree.screened, 'no_degree must never auto-screen a degree ask')
  assert.ok(noDegree.flags.some((f) => f.kind === 'degree_stretch'))
  const excluded = screenDecision(extractGates(jd), { include_degree_required_roles: false })
  assert.ok(excluded.screened && excluded.reasons[0].kind === 'degree')
})

test('prescreen: active clearance screens; "able to obtain" + sponsorship + license only flag', () => {
  const hard = screenDecision(extractGates('Must hold an active Top Secret clearance.'), {})
  assert.ok(hard.screened && hard.reasons[0].kind === 'clearance')
  const soft = screenDecision(extractGates('Ability to obtain a security clearance is a plus. No visa sponsorship available. CDL Class A required.'), {})
  assert.ok(!soft.screened)
  const kinds = soft.flags.map((f) => f.kind).sort()
  assert.deepEqual(kinds, ['clearance', 'license', 'sponsorship'])
})

test('prescreen: score blends skill overlap + freshness; flags subtract; screened scores 0', () => {
  const cv = 'Analyst with SQL, Python, Excel dashboards and reporting experience.'
  const jdGood = 'Analyst role: SQL, Python, Excel, dashboards, reporting.'
  const today = '2026-06-12'
  const fresh = prescreenRole({ jdText: jdGood, cvText: cv, posted: '2026-06-10', today, profile: {} })
  const stale = prescreenRole({ jdText: jdGood, cvText: cv, posted: '2026-03-01', today, profile: {} })
  assert.ok(fresh.score > stale.score, 'fresher posting must outrank the same JD stale')
  assert.equal(freshnessPoints('', '', today), 12) // unknown age → neutral
  const noJd = prescreenRole({ jdText: '', cvText: cv, posted: '2026-06-10', today, profile: {} })
  assert.ok(!noJd.screened && !noJd.jdAvailable && noJd.score > 0) // unreachable JD never screens
  assert.equal(noJd.score, UNASSESSABLE_SCORE) // …but it ranks last: a résumé-blind neutral 30 used to put it above readable roles (1.69.0)
  assert.ok(noJd.score < stale.score)
  const screened = prescreenRole({ jdText: 'Requires 9+ years of experience.', cvText: cv, today, profile: { target_levels: ['entry'] } })
  assert.equal(screened.score, 0)
  assert.ok(reasonLine(screened.reasons).includes('9+ years'), 'reason carries the quote')
})

test('prescreen: hard FIELD gate — an IT résumé is screened OUT of a hard-identity accounting role', () => {
  const itCv = 'A.S. Information Technology. Python, JavaScript, SQL, PowerShell, REST APIs, troubleshooting, asset tracking, imaging, dashboards.'
  const jd = 'Junior Accountant to support month-end close, reconcile accounts, and maintain budget trackers. Entry level welcome.'
  const r = prescreenRole({ jdText: jd, cvText: itCv, title: 'Junior Accountant', today: '2026-06-15', profile: { target_levels: ['entry'] } })
  assert.ok(r.screened && r.score === 0, 'an IT résumé must be screened out of an accounting role')
  assert.equal(r.reasons.find((x) => x.kind === 'field')?.detail, 'accounting')
  // field detection is TITLE-driven; non-hard-identity titles (software/data/ops) never field-gate
  assert.equal(extractField('Operations Analyst'), null)
  assert.equal(extractField('Junior Accountant').field, 'accounting')
  assert.ok(!isHardIdentity('software') && isHardIdentity('accounting'))
})

test('prescreen: hard CREDENTIAL gate — a required CPA/RN gates whoever lacks it; transferable can NOT bypass', () => {
  const itCv = 'A.S. Information Technology. Python, SQL, troubleshooting.'
  const acctCv = 'B.B.A. Accounting. Reconciled vendor accounts, month-end close, accounts payable, QuickBooks, budget tracker.'
  const cpaJd = 'Senior Accountant. CPA license required. Own the close and audits.'
  // A genuine accountant who lacks the CPA is still gated by the hard credential
  const sofia = prescreenRole({ jdText: cpaJd, cvText: acctCv, title: 'Senior Accountant', today: '2026-06-15', profile: { target_levels: ['mid'] } })
  assert.equal(sofia.reasons.find((x) => x.kind === 'credential')?.detail, 'CPA')
  // transferable_skills must NEVER bridge a hard credential
  const it = prescreenRole({ jdText: cpaJd, cvText: itCv, title: 'Senior Accountant', today: '2026-06-15', profile: { target_levels: ['mid'], transferable_skills: true } })
  assert.ok(it.screened && it.reasons.some((x) => x.kind === 'credential'), 'transferable cannot bypass a required CPA')
  // required-context conservatism: "preferred" / "ability to obtain" never gates
  assert.equal(extractCredential('Must hold an active RN license.').credential, 'RN')
  assert.equal(extractCredential('RN preferred but not required.').gate, 'none')
  assert.equal(extractCredential('Ability to obtain a CPA is a plus.').gate, 'none')
})

test('prescreen: NEGATIVE — a real accountant is NOT over-gated on a plain accountant role', () => {
  const acctCv = 'B.B.A. Accounting. Reconciled vendor accounts, month-end close, accounts payable, QuickBooks, budget tracker, Excel.'
  const jd = 'Junior Accountant to support month-end close, reconcile accounts, maintain budget trackers. QuickBooks a plus. Entry level.'
  const r = prescreenRole({ jdText: jd, cvText: acctCv, title: 'Junior Accountant', today: '2026-06-15', profile: { target_levels: ['entry'] } })
  assert.ok(!r.screened && r.score > 0, 'a genuine accountant must pass a plain accountant role (no over-gating)')
  // cvHasField needs >=2 distinct field signals — one stray keyword is not enough
  assert.equal(cvHasField('I once used Excel for a budget.', 'accounting'), false)
  assert.equal(cvHasField(acctCv, 'accounting'), true)
  assert.equal(cvHasCredential(acctCv, 'CPA'), false)
})

test('8a: clampVerdict forces Don\'t on a prescreen credential/field gate; transferable cannot lift it', () => {
  const cred = { screened: true, reasons: [{ kind: 'credential', detail: 'CPA', quote: 'CPA license required' }] }
  const v = clampVerdict({ score: 4.7, judgments: { required: { candidate_meets_all: true } }, decision: cred, profile: { transferable_skills: true }, transferable: true })
  assert.equal(v.band, 'dont'); assert.ok(v.clamped)
  const fld = { screened: true, reasons: [{ kind: 'field', detail: 'accounting', quote: 'Accountant' }] }
  assert.equal(clampVerdict({ score: 4.2, judgments: {}, decision: fld }).band, 'dont')
})

test('pipeline: prescreen columns persist, recordPrescreen annotates, old files read clean', () => {
  assert.ok(PIPELINE_COLS.includes('prescreen') && PIPELINE_COLS.includes('screen_reason'))
  const rows = mergeScanned([], [{ company: 'Acme', title: 'Analyst I', url: 'u1' }], '2026-06-12')
  const out = recordPrescreen(rows, 'u1', { score: 73, reason: '' }, '2026-06-12')
  assert.equal(out.find((r) => r.url === 'u1').prescreen, '73')
  assert.equal(recordPrescreen(rows, 'missing', { score: 1 }, '2026-06-12'), null) // never invents rows
  // an old pipeline file without the new columns reads with '' backfill (header-name reads)
  const serialized = serializePipeline(out)
  assert.ok(serialized.split('\n')[0].includes('screen_reason'))
})

test('pipeline: pendingQueue ranks by prescreen then freshness; screened excluded unless asked', () => {
  const rows = [
    { url: 'a', status: 'scanned', score: '', prescreen: '40', screen_reason: '', posted: '2026-06-01', first_seen: '' },
    { url: 'b', status: 'scanned', score: '', prescreen: '90', screen_reason: '', posted: '2026-05-01', first_seen: '' },
    { url: 'c', status: 'scanned', score: '', prescreen: '0', screen_reason: 'asks for more experience', posted: '2026-06-11', first_seen: '' },
    { url: 'd', status: 'scanned', score: '', prescreen: '', screen_reason: '', posted: '2026-06-11', first_seen: '' },
    { url: 'e', status: 'applied', score: '', prescreen: '99', screen_reason: '', posted: '', first_seen: '' }, // tracked → not pending
    { url: 'f', status: 'evaluated', score: '4.1', prescreen: '80', screen_reason: '', posted: '', first_seen: '' },
  ]
  const q = pendingQueue(rows)
  assert.deepEqual(q.map((r) => r.url), ['b', 'a', 'd']) // prescreen desc; unscored after scored; screened out
  const all = pendingQueue(rows, { includeScreened: true })
  assert.ok(all.map((r) => r.url).includes('c'))
})

// --- Outreach (the referral lever) ---

test('outreach: people-finder builds LinkedIn search links; manager search strips level tokens', () => {
  assert.equal(baseRoleTitle('Senior Data Analyst II'), 'Data Analyst')
  assert.equal(baseRoleTitle('Jr. Software Engineer'), 'Software Engineer')
  const links = peopleFinderLinks({ company: 'Acme Corp', role: 'Data Analyst I' })
  assert.equal(links.length, 3)
  assert.ok(links.every((l) => l.url.startsWith('https://www.linkedin.com/search/results/people/?keywords=')))
  assert.ok(decodeURIComponent(links[0].url).includes('"Acme Corp" recruiter'))
  assert.ok(decodeURIComponent(links[1].url).includes('"Data Analyst" manager'))
})

test('outreach: business days skip weekends', () => {
  assert.equal(businessDaysBetween('2026-06-05', '2026-06-08'), 1) // Fri → Mon
  assert.equal(businessDaysBetween('2026-06-08', '2026-06-12'), 4) // Mon → Fri same week
  assert.equal(businessDaysBetween('2026-06-12', '2026-06-12'), 0)
})

test('outreach: cadence — role cap of 2, one thread per person, follow-up ripe at 5 business days, then hard stop', () => {
  const ledger = [
    { url: 'u1', person: 'Ana Ruiz', kind: 'contact', date: '2026-06-01' },
    { url: 'u1', person: 'Bob Lee', kind: 'contact', date: '2026-06-02' },
  ]
  assert.equal(canContact(ledger, { url: 'u1', person: 'ana ruiz' }).reason, 'duplicate_person') // case-insensitive
  assert.equal(canContact(ledger, { url: 'u1', person: 'Cara Day' }).reason, 'role_cap')
  assert.ok(canContact(ledger, { url: 'u2', person: 'Cara Day' }).ok) // a different role is fine
  assert.equal(canFollowup(ledger, { url: 'u1', person: 'Nobody', today: '2026-06-12' }).reason, 'no_contact')
  assert.equal(canFollowup(ledger, { url: 'u1', person: 'Ana Ruiz', today: '2026-06-03' }).reason, 'too_soon')
  assert.ok(canFollowup(ledger, { url: 'u1', person: 'Ana Ruiz', today: '2026-06-12' }).ok) // ≥5 business days
  const after = [...ledger, { url: 'u1', person: 'Ana Ruiz', kind: 'followup', date: '2026-06-12' }]
  assert.equal(canFollowup(after, { url: 'u1', person: 'Ana Ruiz', today: '2026-07-01' }).reason, 'followed_up') // hard stop
  const { due, closed } = dueFollowups(after, '2026-06-12')
  assert.deepEqual(due.map((d) => d.person), ['Bob Lee'])
  assert.deepEqual(closed.map((c) => c.person), ['Ana Ruiz'])
})

test('outreach: draft lint catches empty, over-length, placeholders, and a missing recipient name', () => {
  assert.ok(lintDraft('Hi Ana — saw the Analyst I role at Acme. My SQL dashboards cut reporting time 40%. Open to a quick chat?', { channel: 'linkedin', person: 'Ana Ruiz' }).ok)
  assert.ok(lintDraft('', {}).problems.some((p) => p.kind === 'empty'))
  assert.ok(lintDraft('x'.repeat(301), { channel: 'linkedin' }).problems.some((p) => p.kind === 'too_long'))
  assert.ok(lintDraft('x'.repeat(301), { channel: 'email' }).ok) // email has no 300-char cap
  assert.ok(lintDraft('Hi {name}, about the role…', {}).problems.some((p) => p.kind === 'placeholder'))
  assert.ok(lintDraft('Hello! Great role at Acme.', { person: 'Ana Ruiz' }).problems.some((p) => p.kind === 'missing_name'))
})

// --- Phase 7.8: salary, dates, dedup, html entities ---

const CARLE = 'Project Manager. Compensation: the pay rate for this position is $37.64 per hour. 401(k) with match up to 5%.'
const CENSYS = 'Engineer. The budgeted annual salary range for this position is $103,000 - $130,000, plus equity. Tuition reimbursement of $5,250 per year.'
const CINCY_BSA = 'Business Systems Analyst. The salary range for this role is $56,800 - $72,500 per year. Relocation up to $10,000.'

test('salary: extractPay reads the 5 ordered rules (hourly/annual, single/range) with sane annualization', () => {
  const carle = extractPay(CARLE)
  assert.equal(carle.period, 'hourly')
  assert.equal(carle.annualMin, 78291) // $37.64 × 2080, single hourly
  assert.equal(carle.annualMax, 78291)
  const censys = extractPay(CENSYS)
  assert.deepEqual([censys.period, censys.annualMin, censys.annualMax], ['annual', 103000, 130000]) // annual range
  assert.ok(!/5250|5,250/.test(String(censys.annualMin) + censys.annualMax)) // tuition $5,250 not mistaken for pay
  const hourlyRange = extractPay('Pay range: $28.00 - $35.00 per hour.')
  assert.deepEqual([hourlyRange.annualMin, hourlyRange.annualMax], [58240, 72800]) // hourly range × 2080
  const kSuffix = extractPay('Salary 225-300k for this role.')
  assert.deepEqual([kSuffix.annualMin, kSuffix.annualMax], [225000, 300000]) // K-suffix, no $
})

test('salary: bandVsTarget is lenient near target (tolerance 0.05 / floor 0.15), never an unknown crash', () => {
  assert.equal(SALARY_TOLERANCE, 0.05)
  assert.equal(SALARY_FLOOR, 0.15)
  const carle = bandVsTarget(extractPay(CARLE), 80000)
  assert.equal(carle.band, 'near') // $78,291 vs $80k target → caught, not rejected
  assert.equal(carle.score, 0.858) // slightly reduced, not zero
  assert.equal(bandVsTarget(extractPay(CENSYS), 80000).band, 'above') // whole range clears target
  assert.equal(bandVsTarget(extractPay('Salary $75,000 - $95,000 a year.'), 80000).band, 'within') // target inside range
  assert.equal(bandVsTarget(extractPay(CINCY_BSA), 80000).band, 'below') // 9.4% under > 5% tolerance (tighter band)
  assert.equal(bandVsTarget(extractPay(CINCY_BSA), 80000).score, 0.375)
  assert.deepEqual(bandVsTarget(null, 80000), { band: 'unknown', score: null, shortfallPct: null })
  assert.equal(bandVsTarget(extractPay(CENSYS), 0).band, 'unknown') // no target set
})

test('salary: false-positive guards — bare numbers, OTE, and foreign currency are not base pay', () => {
  assert.equal(extractPay('Expect 15-20% travel and managing 8-10 engineers over 10-15 years.'), null) // %/counts/years
  assert.equal(extractPay('Our on-target earnings (OTE) range is $285,000 - $350,000.'), null) // OTE ≠ base
  assert.equal(extractPay('The salary range is CA$120,000 to CA$150,000 CAD.'), null) // foreign currency
  // but a base range stated alongside variable comp IS base pay
  const base = extractPay('Your base salary will be between $73,040 - $91,300 plus a variable compensation.')
  assert.deepEqual([base.annualMin, base.annualMax], [73040, 91300])
})

test('salary: entity- and USD-suffixed ranges parse fully (the production truncation bug)', () => {
  const ent = extractPay('Base Pay Range$73,125&mdash;$117,000 USD') // Greenhouse pay-transparency widget shape
  assert.deepEqual([ent.annualMin, ent.annualMax], [73125, 117000]) // not truncated to the floor
  const usd = extractPay('The salary range is $143,000 USD - $177,000 USD for this position.')
  assert.deepEqual([usd.annualMin, usd.annualMax], [143000, 177000])
  // location-tiered: pick the non-HCOL band for a Midwest/SE candidate
  const tiered = extractPay('For the SF Bay Area: $174,000 - $206,000. For all other US locations: $151,000 - $191,000.')
  assert.equal(tiered.location_tiered, true)
  assert.equal(tiered.annualMin, 151000) // the non-HCOL range
})

test('salary: formatPay / paySummary render compact human labels', () => {
  assert.equal(formatPay(extractPay(CENSYS)), '$103k–130k')
  assert.equal(formatPay(extractPay(CARLE)), '$37.64/hr')
  assert.equal(formatPay(null), '')
  assert.equal(paySummary(extractPay(CENSYS), 80000), '$103k–130k (above)')
  assert.equal(paySummary(null, 80000), '')
})

test('html: decodeEntities now resolves dash/quote entities so JD pay ranges survive', () => {
  assert.equal(decodeEntities('$73,125&mdash;$117,000'), '$73,125—$117,000')
  assert.equal(decodeEntities('a&ndash;b'), 'a–b')
  assert.equal(decodeEntities('Don&rsquo;t &amp; &lt;tag&gt;'), 'Don’t & <tag>')
  assert.equal(stripTags('<p>Pay: <span>$80,000&mdash;$104,000</span></p>'), 'Pay: $80,000—$104,000')
  assert.equal(decodeEntities('&#X2014;'), '—') // capital-X hex entity is valid HTML
  assert.equal(decodeEntities('&amp;#x2014;'), '&#x2014;') // single pass — no double-decode
})

test('dates: normalizeResumeDates resolves Present in ranges to today, leaves prose alone', () => {
  assert.equal(monthYear('2026-06-13'), 'Jun 2026')
  assert.equal(monthYear('nope'), '')
  assert.equal(normalizeResumeDates('Engineer, Mar 2025 – Present', '2026-06-13'), 'Engineer, Mar 2025 – Jun 2026')
  assert.equal(normalizeResumeDates('Analyst, Jan 2023 to current', '2026-06-13'), 'Analyst, Jan 2023 to Jun 2026')
  assert.equal(normalizeResumeDates('I will present my findings to the board.', '2026-06-13'), 'I will present my findings to the board.')
  assert.equal(monthYear('2026-13'), '') // out-of-range month rejected, not clamped (was Dec 2026)
  assert.equal(normalizeResumeDates('Dev, 2024-present', '2026-06-13'), 'Dev, 2024-Jun 2026') // dash range still resolves
  for (const prose of ['Promoted to present role in 2024.', 'Adapted to current standards.', 'Reported to now-retired lead.', 'A present-day example.']) {
    assert.equal(normalizeResumeDates(prose, '2026-06-13'), prose) // to/through + word in prose is NOT a date range
  }
})

test('regions: canonicalLocation collapses a metro to one key, keeps different metros distinct', () => {
  // Keys are state-qualified (metro|state) so same-named cities in different states don't collapse.
  assert.equal(canonicalLocation('Cincinnati, OH'), 'cincinnati|OH')
  assert.equal(canonicalLocation("Cincinnati Children's Hospital, Cincinnati, OH"), 'cincinnati|OH') // campus collapses
  assert.equal(canonicalLocation('Cleveland, OH'), 'cleveland|OH') // same state, different metro → distinct
  assert.equal(canonicalLocation('Remote - US'), 'remote')
  assert.notEqual(canonicalLocation('Chicago, IL'), canonicalLocation('Detroit, MI'))
  assert.notEqual(canonicalLocation('Columbus, OH'), canonicalLocation('Columbus, GA')) // same name, different state → distinct
})

test('regions: regionPriority ranks in-region first and deprioritizes out-of-timezone remote roles', () => {
  assert.equal(regionPriority('Denver, CO', ['west']), 2) // physically in West
  assert.equal(regionPriority('Phoenix, AZ', ['west']), 1) // Mountain tz overlaps West (not in-region)
  assert.equal(regionPriority('Columbus, Ohio or Remote', ['west']), 0) // Eastern remote → deprioritized for West
  assert.equal(regionPriority('Remote - US', ['west']), 1) // region-agnostic remote → neutral
  assert.equal(regionPriority('Columbus, OH', ['midwest']), 2) // in-region
  assert.equal(regionPriority('Anywhere', ['nationwide']), 2) // no region preference → neutral-high
})

test('regions: regionForLocation maps a résumé location to its region (to seed the search)', () => {
  assert.equal(regionForLocation('Cincinnati, OH'), 'midwest')
  assert.equal(regionForLocation('Denver, CO'), 'west')
  assert.equal(regionForLocation('Austin, TX'), 'southwest')
  assert.equal(regionForLocation('Remote'), '') // no resolvable US state → caller keeps the current region
})

test('pipeline: near-duplicate postings collapse into a survivor alias; writes resolve through it', () => {
  let rows = mergeScanned([], [
    { company: 'Kettering', title: 'PM Oper Excellence', url: 'k1', location: 'Dayton, OH' },
    { company: 'Kettering', title: 'PM Oper Excellence', url: 'k2', location: 'Dayton, OH' }, // dup
    { company: 'Kettering', title: 'Data Engineer', url: 'k3', location: 'Dayton, OH' }, // distinct role
  ], '2026-06-13')
  assert.equal(rows.length, 2) // k2 absorbed into k1; k3 stays
  assert.equal(roleKey('Kettering', 'PM Oper Excellence', 'Dayton, OH'), roleKey('Kettering', 'PM  Oper  Excellence', 'Dayton OH'))
  const survivor = rows.find((r) => r.url === 'k1')
  assert.ok(survivor.aliases.split(/\s+/).includes('k2'))
  assert.equal(resolveAlias(rows, 'k2'), 'k1') // a write to the dup lands on the survivor
  rows = recordEval(rows, { url: 'k2', score: 4.2 }, '2026-06-14')
  assert.equal(rows.length, 2) // no resurrected row
  assert.equal(rows.find((r) => r.url === 'k1').score, 4.2)
})

test('pipeline: prune keeps a survivor whose alias is still live; pay column persists', () => {
  const rows = mergeScanned([], [
    { company: 'Acme', title: 'Analyst', url: 'a1', location: 'Chicago, IL' },
    { company: 'Acme', title: 'Analyst', url: 'a2', location: 'Chicago, IL' }, // alias of a1
  ], '2026-06-13')
  assert.equal(pruneScanned(rows, new Set(['a2'])).pruned, 0) // a1 kept because alias a2 is on the board
  assert.equal(pruneScanned(rows, new Set(['gone'])).pruned, 1) // neither live → pruned
  assert.ok(PIPELINE_COLS.includes('pay') && PIPELINE_COLS.includes('aliases'))
  const out = recordPrescreen(rows, 'a1', { score: 80, reason: '', pay: '$103k–130k (above)' }, '2026-06-13')
  assert.equal(out.find((r) => r.url === 'a1').pay, '$103k–130k (above)')
})

test('prescreen: salary blends into rank; screens ONLY past the explicit-target 25% line (1.59.0)', () => {
  assert.equal(blendSalary(80, null, 0.05), 80) // no pay → unchanged
  assert.equal(blendSalary(80, 1, 0), 80) // weight 0 → unchanged
  assert.equal(blendSalary(80, 1, 0.05), 81) // above-target nudges up
  assert.equal(blendSalary(80, 0, 0.05), 76) // below-target dips but never to 0
  assert.ok(blendSalary(50, 0, 1) >= 1) // even at max weight + zero salary, a non-screened role stays > 0
  const cv = 'Analyst with SQL and Python skills.'
  const jd = 'Analyst role using SQL and Python. The annual salary range is $110,000 - $140,000.'
  const hi = prescreenRole({ jdText: jd, cvText: cv, posted: '2026-06-12', today: '2026-06-13', profile: { target_salary: 80000, score_weights: { salary: 0.05 } } })
  // $140k ceiling vs a $160k target = 12.5% short — inside the 25% line, so it ranks lower but stays.
  const lo = prescreenRole({ jdText: jd, cvText: cv, posted: '2026-06-12', today: '2026-06-13', profile: { target_salary: 160000, score_weights: { salary: 0.05 } } })
  assert.equal(hi.payBand.band, 'above')
  assert.equal(lo.payBand.band, 'below')
  assert.ok(hi.score > lo.score) // same JD, only the target differs → above-target ranks higher
  assert.ok(lo.score > 0) // pay never zeroes a non-screened role
})

test('salary: extractPay runs clean over the committed live corpus, mdash ranges intact (offline)', () => {
  const corpus = JSON.parse(readFileSync(path.join(ROOT, 'test', 'fixtures', 'salary-corpus.json'), 'utf8'))
  assert.ok(corpus.length >= 50, `expected a real corpus, got ${corpus.length}`)
  let extracted = 0
  for (const j of corpus) if (extractPay(j.description)) extracted++ // must never throw on real data
  assert.ok(extracted >= 40, `expected ≥40 extractions over real JDs, got ${extracted}`)
  const mdash = corpus.filter((j) => /\$[\d,]+&mdash;\$[\d,]+/.test(j.description))
  assert.ok(mdash.length >= 5, `expected mdash pay ranges in the corpus, got ${mdash.length}`)
  const fullRanges = mdash.map((j) => extractPay(j.description)).filter((p) => p && p.annualMin !== p.annualMax)
  assert.ok(fullRanges.length >= Math.floor(mdash.length * 0.6), `mdash ranges must parse as ranges not floors: ${fullRanges.length}/${mdash.length}`)
})

// --- Phase 8b: inference backend (winc.cpp local + api), all offline via a loopback mock server ---

// Spin a fake Messages-API server on 127.0.0.1 (loopback = no external network). Returns { url, close }.
function mockBackend({ reply = 'Fit score: 4.2 (Apply)\nRecommendation: strong SQL match' } = {}) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      if (req.url === '/health') { res.writeHead(200); res.end('ok'); return }
      if (req.method === 'POST' && req.url === '/v1/messages') {
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ model: 'mock-2b', content: [{ type: 'text', text: reply }], usage: { input_tokens: 40, output_tokens: 12 } }))
        return
      }
      res.writeHead(404); res.end()
    })
    server.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) }))
  })
}

test('inference: resolveBackend defaults to local winc, honors profile + env overrides', () => {
  const d = resolveBackend({}, {})
  assert.equal(d.mode, 'local')
  assert.equal(d.localUrl, WINC_DEFAULT_URL)
  assert.ok(d.apiModel && d.apiUrl.startsWith('https://'))
  assert.equal(resolveBackend({ inference: 'api' }, {}).mode, 'api')
  assert.equal(resolveBackend({ inference: 'bogus' }, {}).mode, 'local') // unknown → local
  assert.equal(resolveBackend({ inference_url: 'http://127.0.0.1:9000/' }, {}).localUrl, 'http://127.0.0.1:9000') // trailing slash trimmed
  assert.equal(resolveBackend({}, { JOBDAR_INFERENCE_URL: 'http://localhost:1234' }).localUrl, 'http://localhost:1234')
})

test('inference: isLoopbackUrl gates the no-TLS local path', () => {
  for (const u of ['http://127.0.0.1:8080', 'http://localhost:8080', 'http://[::1]:8080']) assert.ok(isLoopbackUrl(u), u)
  for (const u of ['https://api.anthropic.com', 'http://evil.example.com', 'not a url']) assert.ok(!isLoopbackUrl(u), u)
})

test('inference: the legacy holistic eval path stays removed (1.52.0)', () => {
  // parseVerdict/EVAL_SYSTEM/evaluate let the model emit the number directly — no gates, no clamp, no
  // PII strip, résumé defaulting to '(none provided)'. Every eval must go through lib/eval_engine.mjs;
  // this guard keeps the footgun from quietly coming back.
  assert.equal(inferenceModule.parseVerdict, undefined)
  assert.equal(inferenceModule.EVAL_SYSTEM, undefined)
  assert.equal(inferenceModule.evaluate, undefined)
})

test('inference: backendHealth — loopback up is true, closed port false, non-loopback false', async () => {
  const m = await mockBackend()
  assert.equal(await backendHealth(m.url), true)
  await m.close()
  assert.equal(await backendHealth(m.url, { timeoutMs: 500 }), false) // server closed
  assert.equal(await backendHealth('https://api.anthropic.com'), false) // not loopback → not probed
})

test('inference: selectActive resolves local/api/auto; auto falls back to api when winc is down', async () => {
  const m = await mockBackend()
  const localProfile = { inference: 'local', inference_url: m.url }
  const up = await selectActive(localProfile)
  assert.equal(up.kind, 'local')
  assert.equal(up.up, true)
  assert.equal(up.jsonEval, true) // local backends serve guaranteed-JSON evals
  const prevKey = process.env.JOBDAR_API_KEY
  process.env.JOBDAR_API_KEY = 'sk-test'
  try {
    const api = await selectActive({ inference: 'api' })
    assert.equal(api.kind, 'api')
    assert.equal(api.up, true)
    assert.equal(api.jsonEval, false) // Anthropic api is Messages-only (no /v1/chat/completions)
    const auto = await selectActive({ inference: 'auto', inference_url: m.url })
    assert.equal(auto.kind, 'local') // winc up → auto picks local
    await m.close()
    const autoDown = await selectActive({ inference: 'auto', inference_url: m.url })
    assert.equal(autoDown.kind, 'api') // winc down + key → auto picks api
  } finally {
    if (prevKey === undefined) delete process.env.JOBDAR_API_KEY
    else process.env.JOBDAR_API_KEY = prevKey
  }
})

test('inference: callMessages completes a round-trip against a mock backend', async () => {
  const m = await mockBackend()
  const active = { kind: 'local', baseUrl: m.url, key: '', model: '' }
  const r = await callMessages(active, { system: 'sys', user: 'hi', maxTokens: 64 })
  assert.ok(r.text.includes('Fit score'))
  assert.deepEqual(r.usage, { input_tokens: 40, output_tokens: 12 })
  await m.close()
})

// Mock an OpenAI chat-completions server (Ollama/llamafile shape) on loopback.
function mockOpenAI({ content = 'Fit score: 4.0 (Apply)\nRecommendation: solid' } = {}) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      if (req.url === '/api/tags') { res.writeHead(200); res.end('{}'); return }
      if (req.method === 'POST' && req.url === '/v1/chat/completions') {
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ model: 'ollama-qwen', choices: [{ message: { role: 'assistant', content } }], usage: { prompt_tokens: 30, completion_tokens: 9 } }))
        return
      }
      res.writeHead(404); res.end()
    })
    server.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) }))
  })
}

test('inference: 8b.3 runtime resolution — winc (Messages) default, ollama/llamafile (OpenAI) shims', () => {
  assert.deepEqual(LOCAL_RUNTIMES, ['winc', 'ollama', 'llamafile'])
  const w = resolveBackend({}, {})
  assert.equal(w.runtime, 'winc'); assert.equal(w.protocol, 'messages'); assert.equal(w.healthPath, '/health')
  const o = resolveBackend({ inference_runtime: 'ollama' }, {})
  assert.equal(o.protocol, 'openai'); assert.equal(o.localUrl, 'http://127.0.0.1:11434'); assert.equal(o.healthPath, '/api/tags')
  assert.equal(resolveBackend({ inference_runtime: 'llamafile' }, {}).localUrl, 'http://127.0.0.1:8080')
  assert.equal(resolveBackend({ inference_runtime: 'bogus' }, {}).runtime, 'winc') // unknown → winc
  assert.equal(resolveBackend({ local_model: 'qwen2.5' }, {}).localModel, 'qwen2.5')
})

test('inference: 8b.3 OpenAI-compat shim — health, selectActive, and an eval round-trip (mock ollama)', async () => {
  const m = await mockOpenAI()
  const profile = { inference: 'local', inference_runtime: 'ollama', inference_url: m.url, local_model: 'qwen2.5' }
  assert.equal(await backendHealth(m.url, { path: '/api/tags' }), true)
  const active = await selectActive(profile)
  assert.equal(active.protocol, 'openai'); assert.equal(active.up, true); assert.equal(active.model, 'qwen2.5')
  const r = await callOpenAI(active, { system: 's', user: 'u' })
  assert.ok(r.text.includes('Fit score'))
  assert.deepEqual(r.usage, { input_tokens: 30, output_tokens: 9 }) // OpenAI usage mapped to the Messages shape
  await m.close()
})

test('inference: 8b.3 callBackend routes by protocol; callOpenAI enforces the loopback guard', async () => {
  await assert.rejects(callOpenAI({ runtime: 'ollama', baseUrl: 'https://evil.example.com', key: 'k' }, { user: 'x' }), /loopback/)
  const mm = await mockBackend() // answers ONLY /v1/messages (+/health)
  const mo = await mockOpenAI() //  answers ONLY /v1/chat/completions (+/api/tags)
  const viaMessages = await callBackend({ kind: 'local', protocol: 'messages', baseUrl: mm.url }, { user: 'u' })
  assert.ok(viaMessages.text.includes('Fit score')) // routed to /v1/messages (would 404→throw if misrouted)
  const viaOpenAI = await callBackend({ kind: 'local', protocol: 'openai', runtime: 'ollama', baseUrl: mo.url, model: 'm' }, { user: 'u' })
  assert.ok(viaOpenAI.text.includes('Fit score')) // routed to /v1/chat/completions
  // low-end tuning: a responseFormat (guaranteed-JSON) call routes to /v1/chat/completions even on a
  // Messages backend (the winc JSON-eval path) — mo answers ONLY chat/completions, so a misroute 404→throws.
  const viaJson = await callBackend({ kind: 'local', protocol: 'messages', baseUrl: mo.url, model: 'm' }, { user: 'u', responseFormat: { type: 'json_schema', json_schema: { name: 'x', schema: {} } } })
  assert.ok(viaJson.text.includes('Fit score'))
  await mm.close(); await mo.close()
})

test('inference: selectActive marks an OpenAI runtime with no model NOT ready (ollama /api/tags 200s regardless)', async () => {
  const m = await mockOpenAI()
  const noModel = await selectActive({ inference: 'local', inference_runtime: 'ollama', inference_url: m.url }) // local_model blank
  assert.equal(noModel.up, false) // daemon up but no model → not ready
  assert.match(noModel.reason, /no model/)
  const withModel = await selectActive({ inference: 'local', inference_runtime: 'ollama', inference_url: m.url, local_model: 'qwen2.5' })
  assert.equal(withModel.up, true)
  await m.close()
})

test('inference: callMessages guards — api requires HTTPS + key; local requires loopback', async () => {
  await assert.rejects(callMessages({ kind: 'api', baseUrl: 'http://127.0.0.1:1', key: 'k' }, { user: 'x' }), /non-HTTPS/)
  await assert.rejects(callMessages({ kind: 'api', baseUrl: 'https://api.anthropic.com', key: '' }, { user: 'x' }), /No API key/)
  await assert.rejects(callMessages({ kind: 'local', baseUrl: 'http://evil.example.com', key: '' }, { user: 'x' }), /loopback/)
})

// --- Phase 8a: the automated eval engine (decomposed rubric, code-computed score, §3 gate/clamp) ---

const ALL = (r) => ({ skills: { rating: r }, experience: { rating: r }, level_fit: { rating: r }, logistics: { rating: r }, education: { rating: r } })

test('8a: scoreFromJudgments computes the weighted 0–5 (code owns the number, not the model)', () => {
  assert.equal(scoreFromJudgments(ALL('strong')), 5.0)
  assert.equal(scoreFromJudgments(ALL('none')), 0.0)
  // skills strong .35 + exp partial .125 + level strong .20 + logistics none 0 + edu partial .025 = .70 / .90 → 3.9 (1.62.0 half-weights)
  assert.equal(scoreFromJudgments({ skills: { rating: 'strong' }, experience: { rating: 'partial' }, level_fit: { rating: 'strong' }, logistics: { rating: 'none' }, education: { rating: 'partial' } }), 3.9)
  assert.equal(scoreFromJudgments({}), 0.0) // missing → none
  // 5-level granularity (1.41.x): good=.75, weak=.25 fill the middle so realistic fits reach the Research band
  assert.equal(scoreFromJudgments(ALL('good')), 3.8) // 0.75 * 5 = 3.75 → 3.8
  // skills good + exp weak + level strong + log strong + edu good = .6125 / .90 → 3.4 — a strong logistics rating no longer lifts a weak-experience fit into Research on its own (1.62.0)
  assert.equal(scoreFromJudgments({ skills: { rating: 'good' }, experience: { rating: 'weak' }, level_fit: { rating: 'strong' }, logistics: { rating: 'strong' }, education: { rating: 'good' } }), 3.4)
})

test('8a: parseEvalJson extracts the verdict object; stripPII scrubs the CV slice', () => {
  assert.deepEqual(parseEvalJson('reasoning… {"required":{"candidate_meets_all":true}} trailing'), { required: { candidate_meets_all: true } })
  assert.equal(parseEvalJson('no json here'), null)
  assert.equal(stripPII('Jane Roe — jane@x.com — 555-123-4567 — https://li.com/in/jane', { name: 'Jane Roe' }), '[name] — [email] — [phone] — [url]')
  assert.equal(stripPII('Acme 2019-2023; B.S. 2015-2019'), 'Acme 2019-2023; B.S. 2015-2019') // date ranges must survive (not eaten as phones)
  assert.deepEqual(parseEvalJson('{"a":1} then a stray } brace'), { a: 1 }) // balanced-brace fallback past trailing prose
})

test('8a/1.41.x: clampVerdict clamps HARD requirements/gates; a years shortfall shapes but does NOT gate; no_degree exempts the degree', () => {
  const meets = clampVerdict({ score: 4.6, judgments: { required: { candidate_meets_all: true } }, gates: {}, decision: { screened: false }, profile: {} })
  assert.deepEqual([meets.clamped, meets.band], [false, 'apply'])
  // a model requirements-fail with a HARD credential note clamps to Don't
  const unmet = clampVerdict({ score: 4.6, judgments: { required: { candidate_meets_all: false, note: 'needs an active PE license' } }, gates: {}, decision: { screened: false }, profile: {} })
  assert.equal(unmet.clamped, true); assert.equal(unmet.band, 'dont'); assert.ok(unmet.score <= 3.4)
  // a years-only requirements-fail no longer clamps (calibration 1.41.x — the experience sub-score reflects it)
  assert.equal(clampVerdict({ score: 4.2, judgments: { required: { candidate_meets_all: false, note: '5+ years of experience' } }, gates: {}, decision: { screened: false }, profile: {} }).clamped, false)
  // a prescreen YEARS gate no longer hard-clamps either — but a hard prescreen gate (credential) still does
  assert.equal(clampVerdict({ score: 4.6, judgments: { required: { candidate_meets_all: true } }, gates: {}, decision: { screened: true, reasons: [{ kind: 'years', quote: '8+ years' }] }, profile: {} }).clamped, false)
  assert.equal(clampVerdict({ score: 4.6, judgments: { required: { candidate_meets_all: true } }, gates: {}, decision: { screened: true, reasons: [{ kind: 'credential', detail: 'CPA', quote: 'active CPA required' }] }, profile: {} }).band, 'dont')
  // no_degree: a degree screen must NOT clamp (4.5 honesty — flag, never auto-zero)
  const degNoDegree = clampVerdict({ score: 4.2, judgments: { required: { candidate_meets_all: true } }, gates: {}, decision: { screened: true, reasons: [{ kind: 'degree', quote: "Bachelor's required" }] }, profile: { tuning_profile: 'no_degree' } })
  assert.equal(degNoDegree.clamped, false)
  assert.doesNotThrow(() => clampVerdict({ score: 4, judgments: {}, gates: {}, decision: { screened: true }, profile: {} })) // reasons missing → no crash
  // 1.76.0: a fail that names no degree, license, certification or clearance is not a hard gate — even unexplained
  assert.equal(clampVerdict({ score: 4.5, judgments: { required: { candidate_meets_all: 'no' } }, gates: {}, decision: { screened: false }, profile: {} }).band, 'apply')
  assert.equal(clampVerdict({ score: 4.5, judgments: { required: { candidate_meets_all: 'no', note: 'needs a CPA' } }, gates: {}, decision: { screened: false }, profile: {} }).band, 'dont') // stringy negative + credential → clamps
})

test('1.41.x: a years shortfall never hard-clamps (transferable or not); hard credentials + hard prescreen gates still do', () => {
  const J = (note) => ({ required: { candidate_meets_all: false, note } })
  // a "2+ years in [field]" shortfall does NOT clamp — transferable OFF or ON → 3.6 stays Research
  assert.equal(clampVerdict({ score: 3.6, judgments: J('2+ years HR generalist experience'), gates: {}, decision: { screened: false }, profile: { transferable_skills: false } }).clamped, false)
  assert.equal(clampVerdict({ score: 3.6, judgments: J('2+ years HR generalist experience'), gates: {}, decision: { screened: false }, profile: { transferable_skills: true } }).band, 'research')
  // a genuine hard credential still clamps even when the note mentions a year count
  const lic = clampVerdict({ score: 3.9, judgments: J('3+ years and an active RN license'), gates: {}, decision: { screened: false }, profile: {} })
  assert.equal(lic.clamped, true); assert.equal(lic.band, 'dont')
  // a hard prescreen gate (credential) still clamps; a prescreen years gate does not
  assert.equal(clampVerdict({ score: 4.6, judgments: { required: { candidate_meets_all: true } }, gates: {}, decision: { screened: true, reasons: [{ kind: 'credential', detail: 'RN', quote: 'active RN' }] }, profile: {} }).band, 'dont')
  assert.equal(clampVerdict({ score: 4.6, judgments: { required: { candidate_meets_all: true } }, gates: {}, decision: { screened: true, reasons: [{ kind: 'years', quote: '8+ years' }] }, profile: {} }).clamped, false)
  // buildVerdict threads it end-to-end (years shortfall → not clamped, strong sub-scores stand)
  const built = buildVerdict({ text: JSON.stringify({ required: { candidate_meets_all: false, note: '2+ years in analytics' }, skills: { rating: 'strong' }, experience: { rating: 'partial' }, level_fit: { rating: 'strong' }, logistics: { rating: 'strong' }, education: { rating: 'partial' }, recommendation: 'bridge' }), jd: 'Analytics role', gates: {}, decision: { screened: false }, profile: {} })
  assert.equal(built.ok, true); assert.equal(built.clamped, false)
})

test('8a: buildEvalUser injects the verified gate facts + today, and the JD/CV', () => {
  const gates = { years: { years: 5, quote: '5+ years' }, degree: { gate: 'yes' }, clearance: { gate: 'none' }, license: { flagged: false } }
  const u = buildEvalUser({ jd: 'Need SQL', cv: 'I know SQL', profile: { target_levels: ['entry'] }, gates, today: '2026-06-14' })
  assert.ok(u.includes("Today's date is 2026-06-14"))
  assert.ok(u.includes('Minimum years of experience required: 5'))
  assert.ok(u.includes('Need SQL') && u.includes('I know SQL'))
  assert.doesNotThrow(() => buildEvalUser({ jd: 'x', cv: 'y', profile: {}, gates: {}, today: '2026-06-14' })) // partial/empty gates are null-safe
  // 1.52.0: the logistics criterion is no longer rated blind — candidate location, target regions, and
  // the job's location all reach the model (the audit found logistics was 10% free points without them).
  const loc = buildEvalUser({ jd: 'x', cv: 'y', profile: { location: 'Cincinnati, OH', target_regions: ['midwest'] }, gates, today: '2026-06-14', location: 'Columbus, OH' })
  assert.ok(loc.includes('Candidate location: Cincinnati, OH') && loc.includes('Target region(s): midwest') && loc.includes('Job location: Columbus, OH'))
  assert.ok(buildEvalUser({ jd: 'x', cv: 'y', profile: {}, gates, today: '' }).includes('Job location: not stated')) // absent location stays honest
})

test('8a: evalRole runs the full pipeline against a backend (mock) — score, band, clamp, pay merge', async () => {
  const verdict = JSON.stringify({ required: { candidate_meets_all: true }, ...ALL('strong'), recommendation: 'strong match' })
  const m = await mockBackend({ reply: verdict })
  const active = { kind: 'local', protocol: 'messages', baseUrl: m.url }
  const jd = 'Data Analyst (entry). SQL, Excel. The annual salary range is $90,000 - $110,000.'
  const v = await evalRole({ active, jd, cv: 'Analyst with SQL and Excel.', profile: { target_salary: 80000 }, today: '2026-06-14' })
  assert.equal(v.ok, true); assert.equal(v.score, 5.0); assert.equal(v.band, 'apply'); assert.equal(v.clamped, false)
  assert.equal(v.recommendation, 'strong match')
  assert.ok(v.pay.includes('above')) // pay merged post-model (not in the score)
  await m.close()
  // a model that fails the requirements clamps to Don't regardless of strong sub-scores
  const m2 = await mockBackend({ reply: JSON.stringify({ required: { candidate_meets_all: false, note: 'needs PE license' }, ...ALL('strong'), recommendation: 'x' }) })
  const v2 = await evalRole({ active: { kind: 'local', protocol: 'messages', baseUrl: m2.url }, jd, cv: 'x', profile: {}, today: '2026-06-14' })
  assert.equal(v2.band, 'dont'); assert.equal(v2.clamped, true)
  await m2.close()
})

test('8a/1.41.x: prepEval + buildVerdict — a years gate shapes (no clamp) but a hard credential gate clamps despite strong scores', () => {
  const prep = prepEval({ jd: 'Need 5+ years experience. SQL.', cv: 'SQL analyst.', profile: { target_levels: ['entry'] }, today: '2026-06-14' })
  assert.equal(prep.gates.years.years, 5)
  assert.equal(prep.decision.screened, true) // 5 > entry ceiling (2)
  assert.ok(prep.user.includes('5'))
  // A years gate no longer hard-clamps (calibration 1.41.x) — the strong sub-scores stand.
  const v = buildVerdict({ text: JSON.stringify({ required: { candidate_meets_all: true }, ...ALL('strong'), recommendation: 'r' }), jd: 'SQL. Salary $90,000-$110,000.', gates: prep.gates, decision: prep.decision, profile: { target_salary: 80000 } })
  assert.equal(v.clamped, false); assert.equal(v.band, 'apply')
  assert.ok(v.pay.includes('above')) // pay still merged
  // But a HARD credential gate (from prescreen) still clamps despite strong scores.
  const prepCred = prepEval({ jd: 'Active CPA license required. Month-end close.', cv: 'Analyst, SQL, no license.', title: 'Staff Accountant', profile: { target_levels: ['entry', 'mid'] }, today: '2026-06-14' })
  const vCred = buildVerdict({ text: JSON.stringify({ required: { candidate_meets_all: true }, ...ALL('strong'), recommendation: 'r' }), jd: 'CPA role.', gates: prepCred.gates, decision: prepCred.decision, profile: {} })
  assert.equal(vCred.clamped, true); assert.equal(vCred.band, 'dont')
})

test('8a.5: bandAgreement computes overall + per-tier accuracy; clampLogEntry carries no CV text', () => {
  const a = bandAgreement([{ got: 'apply', expected: 'apply' }, { got: 'dont', expected: 'research' }, { got: 'dont', expected: 'dont' }, { got: 'research', expected: undefined }])
  assert.equal(a.n, 3) // the row with no expected band is ignored
  assert.equal(a.overall, 67) // 2 of 3
  assert.deepEqual(a.perTier.dont, { correct: 1, total: 1 })
  assert.deepEqual(a.perTier.research, { correct: 0, total: 1 })
  const e = clampLogEntry({ score: 3.0, rawScore: 4.6, band: 'dont', model: 'm', backend: 'local', recommendation: 'years' }, { url: 'u', company: 'C', role: 'R' })
  assert.deepEqual([e.url, e.raw_score, e.final_score, e.band], ['u', 4.6, 3.0, 'dont'])
  assert.ok(!('cv' in e) && !('resume' in e)) // privacy: never the résumé text
})

test('8a.7: buildBatchRequests + parseBatchResults shape the Batches wire format (cached prefix)', () => {
  const reqs = buildBatchRequests([{ custom_id: 'r0', user: 'u0' }, { user: 'u1' }], { model: 'm', system: 'SYS' })
  assert.equal(reqs.length, 2)
  assert.deepEqual([reqs[0].custom_id, reqs[1].custom_id], ['r0', 'role-1'])
  assert.equal(reqs[0].params.model, 'm')
  assert.equal(reqs[0].params.system[0].cache_control.type, 'ephemeral') // 8a.8 cache on the stable prefix
  assert.equal(reqs[0].params.messages[0].content, 'u0')
  const parsed = parseBatchResults([
    { custom_id: 'r0', result: { type: 'succeeded', message: { content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 5 } } } },
    { custom_id: 'r1', result: { type: 'errored' } },
  ])
  assert.equal(parsed.r0.text, 'ok'); assert.deepEqual(parsed.r0.usage, { input_tokens: 5 })
  assert.equal(parsed.r1.status, 'errored'); assert.equal(parsed.r1.text, '')
})

test('8c: extractText reads text, flags missing/unsupported; isExtractable gates file types', () => {
  const md = extractText(path.join(ROOT, 'CLAUDE.md'))
  assert.ok(md.text.length > 50)
  assert.equal(md.error, undefined)
  assert.equal(extractText('/no/such/file.docx').error, 'not-found')
  assert.equal(extractText(path.join(ROOT, 'package.json')).error, 'unsupported') // .json not a doc type
  assert.ok(isExtractable('resume.docx') && isExtractable('jd.pdf') && isExtractable('notes.txt'))
  assert.ok(!isExtractable('photo.png') && !isExtractable('data.csv'))
})

test('1.26.0: structureCv adds markdown markers (name #, sections ##, bullets -) without changing words', () => {
  const raw = 'Jen Doe\nColumbus, OH\n\nEDUCATION\nB.S. Business Administration\n\nEXPERIENCE\n• Built dashboards\nSKILLS\nExcel, SQL'
  const s = structureCv(raw)
  assert.ok(s.startsWith('# Jen Doe')) // name → H1
  assert.ok(s.includes('## EDUCATION') && s.includes('## EXPERIENCE') && s.includes('## SKILLS')) // sections → H2
  assert.ok(s.includes('- Built dashboards')) // bullet → markdown
  assert.ok(s.includes('B.S. Business Administration')) // body words unchanged
  assert.ok(!structureCv('Plain line\nanother line').includes('## ')) // no false section headings
})

test('1.26.0: tailor — completeness guard + grounded assembly (pure pieces)', () => {
  // coverIsComplete: a real letter with a sign-off passes; a short truncated one fails (the 4B case)
  const full = Array(140).fill('word').join(' ') + '\n\nSincerely,\nJen Doe' // ≥130 words + sign-off
  assert.equal(coverIsComplete(full), true)
  assert.equal(coverIsComplete('I am excited about this role and my dashboard experience fits well.'), false) // short, no sign-off
  // assembleTailoredCv inserts a Summary section AFTER the name, BEFORE the first section heading
  const cv = '# Jen Doe\nColumbus, OH\n\n## Education\nB.S.\n\n## Experience\nIntern'
  const out = assembleTailoredCv(cv, 'Marketing grad with dashboard + A/B testing experience.')
  assert.ok(out.indexOf('## Summary') < out.indexOf('## Education')) // summary leads the body
  assert.ok(out.indexOf('# Jen Doe') < out.indexOf('## Summary')) // name still first
  assert.equal(assembleTailoredCv(cv, ''), cv) // empty summary → unchanged
  // schema + prompt shape
  assert.deepEqual(TAILOR_JSON_SCHEMA.schema.required, ['summary', 'cover_letter', 'keywords'])
  assert.ok(buildTailorUser({ jd: 'JD', cv: 'CV', role: 'X', company: 'Y' }).includes('X @ Y'))
  assert.equal(typeof engineTailor, 'function') // engine verb exported
})

test('1.28.1: fillSignature restores the candidate name into a "[name]" sign-off (stripPII sentinel)', async () => {
  // pure: the bug case + the common variants small models emit; no-op without a name or a placeholder
  assert.equal(fillSignature('Sincerely,\n[name]', 'Jane Doe'), 'Sincerely,\nJane Doe')
  assert.equal(fillSignature('Best,\n[Your Name]', 'Jane Doe'), 'Best,\nJane Doe')
  assert.equal(fillSignature('Regards,\n[Full Name]', 'Jane Doe'), 'Regards,\nJane Doe')
  assert.equal(fillSignature("Sincerely,\n[Candidate's Name]", 'Jane Doe'), 'Sincerely,\nJane Doe')
  assert.equal(fillSignature('Sincerely,\n[name]', ''), 'Sincerely,\n[name]') // no name → cannot fill (left as-is)
  assert.equal(fillSignature('Sincerely,\nJane Doe', 'Jane Doe'), 'Sincerely,\nJane Doe') // already signed → unchanged
  // integration: a tailored cover letter that signs with the stripPII sentinel gets the real name filled
  const cover = Array(140).fill('word').join(' ') + '\n\nSincerely,\n[name]' // ≥130 words + a "[name]" sign-off
  const m = await mockOpenAI({ content: JSON.stringify({ summary: 'Targeted summary.', cover_letter: cover, keywords: ['sql'] }) })
  const active = { kind: 'local', protocol: 'openai', runtime: 'ollama', baseUrl: m.url, model: 'm', jsonEval: true }
  const r = await engineTailor({ active, jd: 'Data Analyst — SQL', cv: '# Jane Doe\nColumbus, OH\n\n## Experience\nIntern', profile: { name: 'Jane Doe' }, role: 'Data Analyst', company: 'Acme' })
  assert.equal(r.ok, true)
  assert.ok(r.coverLetter.includes('Sincerely,\nJane Doe')) // name filled into the sign-off
  assert.ok(!/\[name\]/i.test(r.coverLetter)) // no placeholder survives
  await m.close()
})

test('8f: customize — directives layer, hash is deterministic, variants bump per artifact (pure)', () => {
  // effectiveDirectives: layering + reset + skip-exact-repeat-of-last + plain re-run reuses
  assert.deepEqual(effectiveDirectives(null, { directive: 'warmer' }), ['warmer'])
  assert.deepEqual(effectiveDirectives({ directives: ['warmer'] }, { directive: 'shorter' }), ['warmer', 'shorter'])
  assert.deepEqual(effectiveDirectives({ directives: ['warmer'] }, { directive: 'warmer' }), ['warmer']) // no dup of the last
  assert.deepEqual(effectiveDirectives({ directives: ['warmer'] }, { directive: 'shorter', reset: true }), ['shorter']) // reset clears first
  assert.deepEqual(effectiveDirectives({ directives: ['warmer'] }, {}), ['warmer']) // plain re-run reuses stored
  // contentHash: same inputs → same hash (idempotent re-run); any input change → different hash (new variant)
  const h1 = contentHash('CV', 'JD', ['warmer'])
  assert.equal(h1, contentHash('CV', 'JD', ['warmer']))
  assert.notEqual(h1, contentHash('CV', 'JD', ['warmer', 'shorter'])) // directive changed
  assert.notEqual(h1, contentHash('CV2', 'JD', ['warmer'])) // résumé changed
  // recordVariant: bumps from prev, preserves role + sibling artifacts
  const r1 = recordVariant({}, { key: 'k', role: 'R', company: 'C', artifact: 'tailor', directives: ['warmer'], hash: h1, dateStr: '2026-06-15' })
  assert.equal(r1.variant, 1)
  const r2 = recordVariant(r1.store, { key: 'k', artifact: 'tailor', directives: ['warmer', 'shorter'], hash: 'h2', dateStr: '2026-06-15' })
  assert.equal(r2.variant, 2)
  assert.equal(r2.store.k.role, 'R') // role survives the bump
  const r3 = recordVariant(r2.store, { key: 'k', artifact: 'outreach', directives: [], hash: 'h3', dateStr: '2026-06-15' })
  assert.equal(r3.variant, 1) // outreach has its own counter
  assert.equal(r3.store.k.artifacts.tailor.variant, 2) // tailor untouched
})

test('8f: customize — user directives steer output but stay subordinate to grounding (prompt order)', () => {
  assert.equal(directiveBlock([]), '') // no directives → no block (backward compatible)
  const b = directiveBlock(['warmer tone', 'one paragraph shorter'])
  assert.ok(b.includes('MUST NOT add or change')) // the grounding-guard clause is present
  assert.ok(b.includes('1. warmer tone') && b.includes('2. one paragraph shorter')) // applied in order
  const system = TAILOR_SYSTEM + b
  assert.ok(system.indexOf('NEVER invent') < system.indexOf('USER DIRECTIVES')) // base grounding precedes directives
})

test('8f: customize — the low-temp path forwards temperature into the request body (both protocols)', async () => {
  let captured = null
  const srv = await new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      let buf = ''
      req.on('data', (c) => (buf += c))
      req.on('end', () => {
        captured = JSON.parse(buf || '{}')
        const json = req.url === '/v1/chat/completions'
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify(json ? { model: 'm', choices: [{ message: { content: '{}' } }], usage: {} } : { content: [{ type: 'text', text: '{}' }], usage: {} }))
      })
    })
    s.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${s.address().port}`, close: () => new Promise((r) => s.close(r)) }))
  })
  await callBackend({ kind: 'local', protocol: 'openai', runtime: 'ollama', baseUrl: srv.url, model: 'm' }, { user: 'u', temperature: 0 })
  assert.equal(captured.temperature, 0) // OpenAI-compat path (ollama/llamafile)
  await callBackend({ kind: 'local', protocol: 'messages', baseUrl: srv.url }, { user: 'u', temperature: 0 })
  assert.equal(captured.temperature, 0) // Messages path (winc/api)
  await callBackend({ kind: 'local', protocol: 'openai', runtime: 'ollama', baseUrl: srv.url, model: 'm' }, { user: 'u' })
  assert.equal('temperature' in captured, false) // omitted by default — normal eval/agent calls are untouched
  await srv.close()
})

test('8f.2: draftOutreach — grounded prompt, JSON message, lint gate (mock backend)', async () => {
  // prompt assembly: recipient + role + company present; base grounding precedes any user directives
  const u = buildOutreachUser({ jd: 'JD', cv: 'CV', role: 'Data Analyst', company: 'Acme', person: 'Alex Kim', channel: 'linkedin' })
  assert.ok(u.includes('Alex Kim') && u.includes('Data Analyst') && u.includes('Acme'))
  const sys = OUTREACH_SYSTEM + directiveBlock(['casual'])
  assert.ok(sys.indexOf('NEVER invent') < sys.indexOf('USER DIRECTIVES'))
  // a good JSON message → ok + lint passes
  const good = await mockOpenAI({ content: JSON.stringify({ message: 'Hi Alex, I admire Acme data work. As an analyst with SQL and dashboards, I would value a brief chat — could you point me to the right person?' }) })
  const active = { kind: 'local', protocol: 'openai', runtime: 'ollama', baseUrl: good.url, model: 'm', jsonEval: true }
  const r = await draftOutreach({ active, jd: 'Data Analyst — SQL', cv: 'Analyst with SQL + dashboards.', role: 'Data Analyst', company: 'Acme', person: 'Alex Kim' })
  assert.equal(r.ok, true); assert.ok(r.message.includes('Alex')); assert.equal(r.lint.ok, true)
  await good.close()
  // a too-long message → still ok:true, but the lint gate SURFACES too_long (the note is never silently "good")
  const bad = await mockOpenAI({ content: JSON.stringify({ message: 'Hi Alex, ' + 'x'.repeat(400) }) })
  const r2 = await draftOutreach({ active: { ...active, baseUrl: bad.url }, jd: 'JD', cv: 'CV', role: 'R', company: 'C', person: 'Alex Kim' })
  assert.equal(r2.ok, true); assert.equal(r2.lint.ok, false)
  assert.ok(r2.lint.problems.some((p) => p.kind === 'too_long'))
  await bad.close()
})

test('8f.2: contentHash extra — outreach recipient/channel change the hash; tailor hashes unchanged', () => {
  const h = contentHash('CV', 'JD', ['warm'])
  assert.equal(h, contentHash('CV', 'JD', ['warm'], '')) // empty extra ≡ no extra → tailor hashes stay stable across the upgrade
  assert.notEqual(contentHash('CV', 'JD', ['warm'], 'linkedin|Alex'), contentHash('CV', 'JD', ['warm'], 'linkedin|Sam')) // recipient matters
  assert.notEqual(contentHash('CV', 'JD', ['warm'], 'linkedin|Alex'), contentHash('CV', 'JD', ['warm'], 'email|Alex')) // channel matters
})

test('8c/pre-confirm: parsePreConfirm reads the triage verdict; unknown → maybe (never drops a role)', () => {
  assert.equal(parsePreConfirm('{"verdict":"skip","reason":"wrong field"}').verdict, 'skip')
  assert.equal(parsePreConfirm('reasoning… {"verdict":"fit"}').verdict, 'fit')
  assert.equal(parsePreConfirm('garbage, no json').verdict, 'maybe')
  assert.equal(parsePreConfirm('{"verdict":"weird"}').verdict, 'maybe')
  assert.equal(parsePreConfirm('{"verdict":"skip","reason":"x"}').reason, 'x')
})

test('8a.9: isBorderline flags near-band verdicts for escalation, never clamped/clear ones', () => {
  assert.equal(isBorderline({ ok: true, score: 3.6 }), true) // near Research (3.5)
  assert.equal(isBorderline({ ok: true, score: 3.9 }), true) // near Apply (4.0)
  assert.equal(isBorderline({ ok: true, score: 4.8 }), false) // clearly Apply
  assert.equal(isBorderline({ ok: true, score: 1.5 }), false) // clearly Don't
  assert.equal(isBorderline({ ok: true, score: 3.5, clamped: true }), false) // clamps are deterministic — don't escalate
  assert.equal(isBorderline({ ok: false }), false)
})

test('8e: engine contract drives import → evaluate → record → track with NO CLI; shapes hold', async () => {
  assert.ok(ENGINE_VERSION)
  // import (heuristic, no backend) over a real text file
  const imp = await importDocument(path.join(ROOT, 'CLAUDE.md'), { active: null })
  assert.equal(imp.ok, true)
  assert.ok(imp.cv.length > 50 && imp.fields && Array.isArray(imp.fields.skills))
  assert.equal(imp.structuredBy, 'heuristic')
  // evaluate via the engine over a mock backend (the §3 pipeline)
  const m = await mockBackend({ reply: JSON.stringify({ required: { candidate_meets_all: true }, ...ALL('strong'), recommendation: 'fit' }) })
  const v = await engineEvaluate({ active: { kind: 'local', protocol: 'messages', baseUrl: m.url }, jd: 'Analyst. SQL. Salary $90,000-$110,000.', cv: 'SQL analyst', profile: { target_salary: 80000 }, today: '2026-06-14' })
  assert.equal(v.ok, true)
  assert.equal(v.band, 'apply')
  assert.ok('pay' in v)
  // pre-confirm gate routes through the engine too
  const mSkip = await mockBackend({ reply: '{"verdict":"skip","reason":"x"}' })
  const sk = await engineEvaluate({ active: { kind: 'local', protocol: 'messages', baseUrl: mSkip.url }, jd: 'x', cv: 'y', profile: {}, confirm: true })
  assert.equal(sk.skipped, true)
  await m.close(); await mSkip.close()
  // record + track (pure rows in/out)
  let rows = recordVerdict([], { url: 'u1', score: v.score, band: v.band, company: 'C', role: 'R' }, '2026-06-14')
  assert.equal(rows.find((r) => r.url === 'u1').band, 'apply')
  rows = advanceStatus(rows, 'u1', 'applied', '2026-06-15')
  assert.equal(rows.find((r) => r.url === 'u1').status, 'applied')
  // build
  assert.ok(buildCv('# Jane Doe\n## Skills\n- SQL').includes('<h1>Jane Doe</h1>'))
})

test('8d: resolvePay — three layers (stated → comparable → BLS), source label mandatory, never blank', () => {
  const wages = loadWages()
  const socMap = loadSocMap()
  const stated = resolvePay('The salary range is $90,000 - $110,000 per year.', { target: 80000 })
  assert.equal(stated.source, 'stated'); assert.equal(stated.band, 'above'); assert.ok(stated.label.startsWith('stated'))
  const comp = resolvePay('No pay listed here.', { target: 80000, comps: [{ annualMin: 80000, annualMax: 100000 }, { annualMin: 90000, annualMax: 110000 }, { annualMin: 85000, annualMax: 105000 }] })
  assert.equal(comp.source, 'comparable'); assert.ok(comp.label.includes('3 comparable'))
  const soc = socForTitle('Project Coordinator', socMap)
  assert.equal(soc, '13-1082')
  const bls = resolvePay('No pay.', { target: 80000, seniority: 'mid', wages, soc, occ: wages[soc].occ })
  assert.equal(bls.source, 'bls'); assert.ok(bls.label.includes('median') && bls.annualMin > 0)
  assert.equal(resolvePay('No pay.', { target: 80000 }).label, 'pay not stated') // never blank
})

test('8d: socForTitle routes titles to SOC — specific occupations before the generic catch-all', () => {
  const m = loadSocMap()
  assert.equal(socForTitle('Business Systems Analyst', m), '15-1211')
  assert.equal(socForTitle('Senior Software Engineer', m), '15-1252')
  assert.equal(socForTitle('Recruiting Coordinator', m), '13-1071') // HR wins over the coordinator catch-all
  assert.equal(socForTitle('Marketing Coordinator', m), '43-9061')
  assert.equal(socForTitle('Astronaut', m), null)
})

test('transferable-skills toggle: off by default, steers both AI prompts when on, stays strict', () => {
  assert.equal(PROFILE_DEFAULTS.transferable_skills, false)
  assert.ok(!evalSystemFor(false).includes('TRANSFERABLE-SKILLS MODE'))
  assert.ok(evalSystemFor(true).includes('TRANSFERABLE-SKILLS MODE'))
  assert.ok(evalSystemFor(true).includes('Do NOT inflate')) // crediting transfer ≠ lowering the bar
  assert.ok(evalSystemFor(true).includes('quality over quantity'))
  assert.ok(!preConfirmSystemFor(false).includes('TRANSFERABLE-SKILLS'))
  assert.ok(preConfirmSystemFor(true).includes('stay strict')) // pre-confirm still skips aspirational stretches
})

test('serve: HTTP façade — auth gate, pipeline/profile/cv reads, tracker write, 404 (subprocess, env-isolated, no external net)', async () => {
  const { spawn } = await import('node:child_process')
  const home = mkdtempSync(path.join(tmpdir(), 'jobdar-serve-'))
  const dataDir = path.join(home, 'data')
  const cfgDir = path.join(home, 'config')
  mkdirSync(dataDir, { recursive: true })
  mkdirSync(cfgDir, { recursive: true })
  writeFileSync(path.join(cfgDir, 'profile.yml'), 'name: Test User\ntarget_levels:\n  - entry\n  - mid\ntarget_regions:\n  - midwest\ninference: local\ninference_url: http://127.0.0.1:8080\n')
  const row = { company: 'Acme', role: 'Junior Analyst', url: 'https://acme.test/j/1', location: 'Chicago, IL', score: '', band: '', recommendation: '', status: 'scanned', posted: '2026-06-10', first_seen: '2026-06-12', updated: '2026-06-12', prescreen: '', screen_reason: '', pay: '', aliases: '' }
  writeFileSync(path.join(dataDir, 'pipeline.tsv'), serializePipeline([row]))
  writeFileSync(path.join(dataDir, 'cv.md'), '# Test User\n\nIT support specialist. Help desk, ticketing.\n')
  const PORT = 40000 + (process.pid % 20000)
  const TOKEN = 'test-tok-123'
  const base = `http://127.0.0.1:${PORT}`
  // 1.63.1: auth is Bearer-only — every call sends the header; a query-string token must be refused.
  const H = { authorization: `Bearer ${TOKEN}` }
  const f = (p, init = {}) => fetch(`${base}${p}`, { ...init, headers: { ...H, ...(init.headers || {}) } })
  const child = spawn(process.execPath, [path.join(PKG_ROOT, 'bin', 'jobdar'), 'serve', '--port', String(PORT), '--token', TOKEN], { env: { ...process.env, JOBDAR_HOME: home }, stdio: 'ignore' })
  try {
    let up = false
    for (let i = 0; i < 60 && !up; i++) {
      try {
        if ((await f(`/profile`)).status === 200) up = true
      } catch {
        /* not listening yet */
      }
      if (!up) await new Promise((r) => setTimeout(r, 150))
    }
    assert.ok(up, 'serve did not come up')
    assert.equal((await fetch(`${base}/pipeline`)).status, 401) // token required, none sent
    assert.equal((await fetch(`${base}/pipeline?token=${TOKEN}`)).status, 401) // 1.63.1: ?token= no longer accepted (it leaks into logs/history)
    // 1.63.1 DNS-rebinding guard: a loopback bind answers loopback Host values only (CORS can't stop a
    // same-origin-after-rebind page, but its requests carry the attacker's hostname).
    const { request } = await import('node:http')
    const rawStatus = (hostHeader) => new Promise((resolve, reject) => {
      const rq = request({ host: '127.0.0.1', port: PORT, path: '/pipeline', headers: { host: hostHeader, ...H } }, (rs) => { rs.resume(); resolve(rs.statusCode) })
      rq.on('error', reject)
      rq.end()
    })
    assert.equal(await rawStatus('evil.example'), 421)
    assert.equal(await rawStatus('evil.example:' + PORT), 421)
    assert.equal(await rawStatus('localhost:' + PORT), 200)
    assert.equal(await rawStatus('[::1]:' + PORT), 200)
    const pj = await (await f(`/pipeline`)).json()
    assert.equal(pj.count, 1)
    assert.equal(pj.rows[0].url, 'https://acme.test/j/1')
    assert.equal(pj.rows[0].status, 'scanned')
    const prof = await (await f(`/profile`)).json()
    assert.deepEqual(prof.target_levels, ['entry', 'mid'])
    assert.equal(prof.inference_url, undefined) // secrets/impl details never leave
    // POST /profile persists whitelisted identity fields; secrets in the body are ignored, not written
    const profPost = await (await f(`/profile`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Alex Rivera', target_regions: ['west'], target_levels: ['mid'], target_salary: 90000, needs_sponsorship: true, inference_url: 'http://evil', api_key: 'sekret' }) })).json()
    assert.equal(profPost.ok, true)
    const prof2 = await (await f(`/profile`)).json()
    assert.equal(prof2.name, 'Alex Rivera')
    assert.deepEqual(prof2.target_levels, ['mid'])
    assert.equal(prof2.target_salary, 90000)
    assert.equal(prof2.needs_sponsorship, true) // the sponsorship toggle persists like the other identity fields
    assert.equal(prof2.inference_url, undefined) // the inference_url in the POST body was NOT accepted/returned
    const cvj = await (await f(`/cv`)).json()
    assert.ok(cvj.loaded && cvj.content.includes('IT support'))
    const ts = await (await f(`/tracker/set`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://acme.test/j/1', status: 'applied' }) })).json()
    assert.equal(ts.ok, true)
    const after = await (await f(`/pipeline`)).json()
    assert.equal(after.rows[0].status, 'applied') // real pipeline.tsv mutation persisted
    // security: /import refuses a path outside the jobdar home (arbitrary-file-read fix)
    assert.equal((await f(`/import`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ file: '/etc/passwd' }) })).status, 403)
    // security: CORS is NOT reflected for a public origin, but IS for a localhost origin (reflective-CORS fix)
    assert.equal((await f(`/pipeline`, { headers: { origin: 'https://evil.example.com' } })).headers.get('access-control-allow-origin'), null)
    assert.equal((await f(`/pipeline`, { headers: { origin: 'http://localhost:8799' } })).headers.get('access-control-allow-origin'), 'http://localhost:8799')
    // /tracker/set rejects an unknown status (taxonomy validation → no demote-to-scanned data loss)
    assert.equal((await f(`/tracker/set`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://acme.test/j/1', status: 'not-a-real-status' }) })).status, 400)
    // POST /cv persists the GUI's résumé so scan/prescreen/eval judge against the same text
    assert.equal((await (await f(`/cv`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content: '# New CV\n\nMarketing coordinator, campaigns and analytics.' }) })).json()).ok, true)
    assert.ok((await (await f(`/cv`)).json()).content.includes('Marketing coordinator'))
    // /search/parse works without a backend (deterministic keyword fallback) — search must never 503
    const sp = await (await f(`/search/parse`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ intent: 'junior data analyst, midwest' }) })).json()
    assert.equal(sp.ok, true)
    assert.ok(Array.isArray(sp.keywords) && sp.keywords.includes('analyst'))
    // /import/upload parses uploaded bytes, sanitizes the name (no path traversal), and persists the text
    const upRes = await (await f(`/import/upload`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: '../../evil name.txt', base64: Buffer.from('# Uploaded Person\n\nMarketing analyst with SQL and dashboards.').toString('base64') }) })).json()
    assert.equal(upRes.ok, true)
    assert.ok(upRes.name && !upRes.name.includes('/') && !upRes.name.includes('..')) // file name sanitized
    assert.ok(upRes.text.includes('Marketing analyst'))
    assert.ok(upRes.fields && typeof upRes.fields === 'object') // identity fields returned so the app can seed the profile
    assert.ok((await (await f(`/cv`)).json()).content.includes('Marketing analyst')) // persisted as the active résumé
    // POST /eval/feedback records a thumbs verdict-rating; GET reports the agreement the calibrator reads
    assert.equal((await f(`/eval/feedback`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://acme.test/j/1', thumb: 'bogus' }) })).status, 400) // thumb must be up|down
    assert.equal((await (await f(`/eval/feedback`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://acme.test/j/1', thumb: 'up', band: 'apply', score: 4.4, role: 'Junior Analyst' }) })).json()).ok, true)
    await f(`/eval/feedback`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://acme.test/j/2', thumb: 'down', band: 'dont', score: 2.1 }) })
    const fb = await (await f(`/eval/feedback`)).json()
    assert.equal(fb.n, 2); assert.equal(fb.up, 1); assert.equal(fb.down, 1); assert.equal(fb.agreement, 50)
    await f(`/eval/feedback`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://acme.test/j/1', thumb: 'down' }) }) // change of mind → de-dup by url, not a new row
    const fb2 = await (await f(`/eval/feedback`)).json()
    assert.equal(fb2.n, 2); assert.equal(fb2.down, 2) // still 2 rows, the flipped one replaced
    assert.equal((await f(`/nope`)).status, 404)
  } finally {
    child.kill('SIGKILL')
    rmSync(home, { recursive: true, force: true })
  }
})

test('fix: prescreen — "controller" alone is not accounting; a soft-then-required credential still gates', () => {
  assert.equal(extractField('Quality Controller'), null) // not a hard-identity accounting role
  assert.equal(extractField('Air Traffic Controller'), null)
  assert.equal(extractField('Financial Controller').field, 'accounting') // genuine accounting still gated
  assert.equal(extractField('Comptroller').field, 'accounting')
  // first-mention "preferred" must NOT mask a later "required" credential ask
  assert.equal(extractCredential('CPA preferred but not necessary. An active CPA license is required for this role.').gate, 'required')
  assert.equal(extractCredential('CPA is a plus.').gate, 'none') // soft-only never gates
})

test('fix: regions — Washington DC is Northeast not West; ambiguous OR/IN aren\'t misread as states', () => {
  assert.equal(locationMatches('Washington, DC', ['northeast']), true)
  assert.equal(locationMatches('Washington, DC', ['west']), false) // not Washington state
  assert.equal(locationMatches('ONSITE OR HYBRID, Dallas', ['southwest']), true) // OR≠Oregon; Dallas→TX
  assert.equal(locationMatches('IN-PERSON role, Phoenix', ['southwest']), true) // IN≠Indiana; Phoenix→AZ
  assert.equal(locationMatches('IN-PERSON role, Phoenix', ['midwest']), false) // proves IN wasn't read as Indiana
})

test('fix: outreach — businessDaysBetween is DST-immune (UTC); lintDraft catches [email] sentinel', () => {
  assert.equal(businessDaysBetween('2026-03-05', '2026-03-11'), 4) // spring-forward week: Fri,Mon,Tue,Wed = 4 (was 5)
  assert.equal(businessDaysBetween('2026-06-01', '2026-06-08'), 5) // a normal Mon→Mon week
  assert.equal(lintDraft('Hi Ana, reach me at [email] to chat.', { person: 'Ana' }).ok, false)
})

test('fix: http — assertAllowedUrl refuses private/loopback/metadata hosts even if the allowlist matches', () => {
  assert.throws(() => assertAllowedUrl('https://169.254.169.254/latest/meta-data/', { hostAllowlist: [/^169\.254\.169\.254$/] }))
  assert.throws(() => assertAllowedUrl('https://127.0.0.1/x', { hostAllowlist: [/^127\.0\.0\.1$/] }))
  assert.throws(() => assertAllowedUrl('https://10.0.0.5/x', { hostAllowlist: [/.*/] }))
  assert.ok(assertAllowedUrl('https://boards.greenhouse.io/acme', { hostAllowlist: [/greenhouse\.io$/] })) // public host still allowed
})

test('fix: pipeline — comma-containing alias URLs resolve; recordEval guards a non-numeric score', () => {
  const rows = mergeScanned([], [
    { company: 'Acme', title: 'Analyst', url: 'https://x.test/clean', location: 'Chicago, IL' },
    { company: 'Acme', title: 'Analyst', url: 'https://x.test/j?loc=us,ca,tx', location: 'Chicago, IL' }, // alias w/ commas
  ], '2026-06-16')
  const survivor = rows.find((r) => r.url === 'https://x.test/clean')
  assert.equal(survivor.aliases, 'https://x.test/j?loc=us,ca,tx') // stored intact (space delimiter, not split on comma)
  assert.equal(resolveAlias(rows, 'https://x.test/j?loc=us,ca,tx'), 'https://x.test/clean') // resolves despite commas
  const base = [{ url: 'u1', company: 'A', role: 'R', location: '', status: 'scanned', score: '', band: '', recommendation: '', first_seen: '2026-06-16' }]
  const bad = recordEval(base, { url: 'u1', score: undefined }, '2026-06-16').find((r) => r.url === 'u1')
  assert.equal(bad.score, '') // never the literal "NaN"
  assert.notEqual(bad.status, 'evaluated') // an invalid score leaves the row un-evaluated
  const good = recordEval(base, { url: 'u1', score: 4.2 }, '2026-06-16').find((r) => r.url === 'u1')
  assert.equal(good.score, 4.2)
  assert.equal(good.status, 'evaluated')
})

test('1.52.0 honesty: bandConflict — an explicit band may only agree with its score', () => {
  assert.deepEqual(bandConflict(4.2, 'apply'), { derived: 'apply', conflict: false })
  assert.deepEqual(bandConflict(1.0, 'apply'), { derived: 'dont', conflict: true }) // the false-confidence combo
  assert.deepEqual(bandConflict(3.7, 'dont'), { derived: 'research', conflict: true })
  assert.deepEqual(bandConflict(3.7, ''), { derived: 'research', conflict: false }) // no explicit band → derive
  assert.deepEqual(bandConflict(3.7, 'bogus'), { derived: 'research', conflict: false }) // non-band strings never block
})

test('1.52.0 provenance: recordEval persists eval_source; blank keeps the prior value', () => {
  const base = [{ url: 'u1', company: 'A', role: 'R', location: '', status: 'scanned', score: '', band: '', recommendation: '', first_seen: '2026-08-28', eval_source: '' }]
  const manual = recordEval(base, { url: 'u1', score: 4.2, source: 'manual' }, '2026-08-28').find((r) => r.url === 'u1')
  assert.equal(manual.eval_source, 'manual')
  const engine = recordEval([manual], { url: 'u1', score: 4.4, source: 'engine' }, '2026-08-28').find((r) => r.url === 'u1')
  assert.equal(engine.eval_source, 'engine') // a re-eval refreshes provenance
  const keep = recordEval([engine], { url: 'u1', score: 4.5 }, '2026-08-28').find((r) => r.url === 'u1')
  assert.equal(keep.eval_source, 'engine') // no source stated → keep what the row had
  // Older pipeline files (no eval_source column) read as '' and round-trip without corruption.
  const parsed = parsePipeline('company\trole\turl\tscore\nA\tR\tu1\t4.2\n')
  assert.equal(parsed[0].eval_source, '')
})

test('1.53.0 liveness: classifyFetchError — only a positive 403/404/410 board answer means gone', () => {
  assert.equal(classifyFetchError('HTTP 404 for https://x.test/j'), 'gone')
  assert.equal(classifyFetchError('HTTP 403 for https://x.wd5.myworkdayjobs.com/x'), 'gone') // Workday CXS unposted
  assert.equal(classifyFetchError('HTTP 410 for https://x.test/j'), 'gone')
  assert.equal(classifyFetchError('HTTP 500 for https://x.test/j'), 'unknown') // a broken board proves nothing
  assert.equal(classifyFetchError('fetch failed: ECONNREFUSED'), 'unknown')
  assert.equal(classifyFetchError(''), 'unknown')
})

test('1.60.0 verify-before-present: staleActionable picks only actionable rows without a same-day check', () => {
  const today = '2026-08-31'
  const base = { url: 'u', score: '4.4', band: 'apply', status: 'evaluated' }
  const rows = [
    { ...base, url: 'a' }, // never checked → stale
    { ...base, url: 'b', checked: '2026-08-30' }, // yesterday → stale (fresh = same-day)
    { ...base, url: 'c', checked: '2026-08-31' }, // today → fresh
    { ...base, url: 'd', checked: 'garbage' }, // unparsable → stale
    { ...base, url: 'e', band: 'research' }, // research is actionable too → stale
    { ...base, url: 'f', band: 'dont' }, // not actionable
    { ...base, url: 'g', listing_state: 'gone' }, // already gone → nothing to verify
    { ...base, url: 'h', status: 'applied' }, // tracked → user already acted
    { ...base, url: 'i', score: '', status: 'scanned' }, // not evaluated
  ]
  assert.deepEqual(staleActionable(rows, today).map((r) => r.url), ['a', 'b', 'd', 'e'])
  // Widening the window keeps yesterday's check fresh.
  assert.deepEqual(staleActionable(rows, today, 2).map((r) => r.url), ['a', 'd', 'e'])
})

test('1.60.0 verify-before-present: probes stale rows, persists only positive verdicts, unknown proves nothing', async () => {
  const rows = [
    { url: 'live1', score: '4.4', band: 'apply', status: 'evaluated' },
    { url: 'dead1', score: '4.8', band: 'apply', status: 'evaluated' },
    { url: 'down1', score: '4.1', band: 'research', status: 'evaluated' },
    { url: 'fresh1', score: '4.4', band: 'apply', status: 'evaluated', checked: '2026-08-31' },
  ]
  const states = { live1: { state: 'live' }, dead1: { state: 'gone' }, down1: { state: 'unknown', error: 'ECONNREFUSED' } }
  const persisted = []
  const s = await verifyBeforePresent({
    rows,
    todayStr: '2026-08-31',
    delayMs: 0,
    probe: async (url) => states[url],
    persist: (checks, date) => persisted.push({ checks, date }),
  })
  assert.equal(s.probed, 3) // fresh1 untouched
  assert.equal(s.gone, 1)
  assert.equal(s.live, 1)
  assert.equal(s.unknown, 1)
  assert.deepEqual(s.goneRoles.map((r) => r.url), ['dead1'])
  assert.deepEqual(persisted, [{ checks: [{ url: 'live1', state: 'live' }, { url: 'dead1', state: 'gone' }], date: '2026-08-31' }])
  // Nothing stale → zero probes, zero writes.
  const s2 = await verifyBeforePresent({ rows: [rows[3]], todayStr: '2026-08-31', probe: async () => ({ state: 'gone' }), persist: () => assert.fail('no write expected') })
  assert.equal(s2.probed, 0)
})

test('1.59.1 fix: auto-eval marks dead-board fetch failures gone (queue stops re-serving corpses)', () => {
  const t = getT('en')
  const writes = []
  const lines = []
  const persist = (checks, date) => writes.push({ checks, date })
  const say = (l) => lines.push(l)
  const row = { url: 'https://x.wd5.myworkdayjobs.com/S/job/City/Role_R-1', company: 'Acme', role: 'Analyst' }
  // A positive board 403/404/410 → marked gone, honest line printed.
  assert.equal(markGoneIfDead(new Error('HTTP 403 for https://x.wd5.myworkdayjobs.com/...'), row, '2026-08-31', t, say, persist), true)
  assert.deepEqual(writes, [{ checks: [{ url: row.url, state: 'gone' }], date: '2026-08-31' }])
  assert.ok(lines[0].includes('no longer posted') && lines[0].includes('Acme'))
  // A broken board/network proves nothing → no write, ordinary skip path.
  assert.equal(markGoneIfDead(new Error('fetch failed: ECONNREFUSED'), row, '2026-08-31', t, say, persist), false)
  assert.equal(markGoneIfDead(new Error('HTTP 500 for https://x.test/j'), row, '2026-08-31', t, say, persist), false)
  assert.equal(writes.length, 1)
})

test('1.53.0 liveness: recordListingChecks stamps live/gone + date; unknown is never recorded; aliases resolve', () => {
  const rows = [
    { url: 'u1', status: 'evaluated', score: 4.5, band: 'apply', aliases: '', listing_state: '', checked: '' },
    { url: 'u2', status: 'evaluated', score: 4.1, band: 'apply', aliases: 'u2b', listing_state: '', checked: '' },
    { url: 'u3', status: 'evaluated', score: 3.7, band: 'research', aliases: '', listing_state: 'live', checked: '2026-08-01' },
  ]
  const { rows: out, applied } = recordListingChecks(rows, [
    { url: 'u1', state: 'gone' },
    { url: 'u2b', state: 'live' }, // check on an absorbed alias lands on the survivor
    { url: 'u3', state: 'unknown' }, // must be ignored even if a caller passes it
  ], '2026-08-28')
  assert.equal(applied, 2)
  assert.deepEqual(out.map((r) => [r.listing_state, r.checked]), [['gone', '2026-08-28'], ['live', '2026-08-28'], ['live', '2026-08-01']])
})

test('1.53.0 liveness: markListingsFromScan is host-scoped — full board in, filtered-out roles stay live', () => {
  const rows = [
    { url: 'https://boards.a.test/j/1', status: 'evaluated', band: 'apply', aliases: '', listing_state: '', checked: '' }, // still on board
    { url: 'https://boards.a.test/j/2', status: 'evaluated', band: 'apply', aliases: '', listing_state: '', checked: '' }, // vanished from board
    { url: 'https://boards.b.test/j/9', status: 'applied', aliases: '', listing_state: '', checked: '' }, // host NOT scanned → untouched
    { url: 'https://boards.a.test/j/3', status: 'scanned', aliases: '', listing_state: '', checked: '' }, // scanned rows are prune's job
  ]
  // The active set is the PRE-FILTER board list: j/1 is on it even if level/region toggles filtered it
  // from this scan's kept list — that's why scan.mjs passes allSeen, not allKept (a filtered-but-posted
  // role must never be marked gone).
  const active = new Set(['https://boards.a.test/j/1', 'https://boards.a.test/j/77'])
  const { rows: out, live, gone } = markListingsFromScan(rows, active, '2026-08-28')
  assert.equal(live, 1)
  assert.equal(gone, 1)
  assert.deepEqual(out.map((r) => r.listing_state), ['live', 'gone', '', ''])
  assert.equal(out[1].checked, '2026-08-28')
})

test('1.56.1 zero-config scan: defaultPortalsForRegions seeds real boards for a fresh home', () => {
  const midwest = defaultPortalsForRegions(['midwest'])
  assert.ok(midwest.length > 5, `midwest catalog seeds portals (got ${midwest.length})`)
  assert.ok(midwest.every((p) => p.company && p.careers_url), 'every portal is scannable (company + careers_url)')
  const everywhere = defaultPortalsForRegions(['nationwide'])
  assert.ok(everywhere.length >= midwest.length, 'nationwide covers at least the region slice')
  // An empty/unknown selection still returns the full catalog — a fresh tester must never scan nothing.
  assert.ok(defaultPortalsForRegions([]).length > 0)
})

test('1.59.0 targeting: termsFromResume turns an infra-IT résumé into terms that rank IT over customer service', () => {
  const cv = [
    '# Alex Doe', 'Columbus, OH · alex@example.com', '',
    'Infrastructure IT professional — systems, cloud, and networks.', '',
    '## Experience', '### Systems Administrator — Initech · 2022–2025',
    '- Administered Windows Server, Active Directory, VMware; 99.9% uptime',
    '### IT Support Specialist — Acme · 2020–2022',
    '- Tier 1/2 support for 500 users; imaging; ticket queue', '',
    '## Skills', '- Azure · Intune · Networking · PowerShell · Windows Server · VMware',
  ].join('\n')
  const terms = termsFromResume(cv)
  assert.ok(terms.titles.includes('systems administrator'), JSON.stringify(terms.titles))
  assert.ok(terms.keywords.includes('azure') && terms.keywords.includes('networking'))
  assert.ok(!terms.keywords.includes('present') && !terms.keywords.includes('experience'), 'résumé furniture filtered')
  // Contact-line city/state must NOT become keywords — a location token hands every local role a
  // relevance hit ("Medical Assistant, Columbus" ranking for an infra résumé, caught live).
  assert.ok(!terms.keywords.includes('columbus') && !terms.keywords.includes('example'), 'contact line filtered: ' + terms.keywords.join(','))
  assert.ok(!terms.keywords.includes('support') && !terms.keywords.includes('administrator'), 'bare role nouns dropped (title phrases carry them): ' + terms.keywords.join(','))
  // The complaint scenario: with these terms, IT titles must clearly outrank customer-service titles.
  const it = relevanceScore('Systems Administrator Kettering Health Dayton, OH', terms)
  const helpdesk = relevanceScore('IT Support Specialist Cleveland Clinic Cleveland, OH', terms)
  const cs = relevanceScore('Customer Service Associate Kroger Columbus, OH', terms)
  assert.ok(it > cs && helpdesk > cs, `it=${it} helpdesk=${helpdesk} cs=${cs}`)
  assert.deepEqual(termsFromResume(''), { keywords: [], titles: [], exclude: [] })
})

test('1.59.0 pay screen: an explicit target screens far-below-target STATED pay — quoted, never silent', () => {
  const jd = 'Customer Service Associate. Pay range: $17.00 – $19.00 per hour. Requirements: friendly attitude.'
  const cvText = 'Systems administrator with Azure and networking experience.'
  // $19/hr tops out ≈ $39.5k — 51% under an $80k target → screened WITH the numbers quoted.
  const withTarget = prescreenRole({ jdText: jd, cvText, today: '2026-08-28', profile: { target_salary: 80000, target_levels: ['entry', 'mid'] } })
  assert.equal(withTarget.screened, true)
  const payReason = withTarget.reasons.find((r) => r.kind === 'pay')
  assert.ok(payReason && /\$8?0k/.test(payReason.quote) && /hr|\$/.test(payReason.quote), JSON.stringify(payReason))
  // No target set → pay never screens (unchanged honesty).
  const noTarget = prescreenRole({ jdText: jd, cvText, today: '2026-08-28', profile: { target_levels: ['entry', 'mid'] } })
  assert.equal(noTarget.screened, false)
  // Near-target (inside 25%) → not screened; ranking handles it.
  const near = prescreenRole({ jdText: 'Analyst. Salary: $70,000 - $75,000 per year.', cvText, today: '2026-08-28', profile: { target_salary: 80000, target_levels: ['entry', 'mid'] } })
  assert.equal(near.screened, false)
  // Unstated pay + target → untouched (absence of a number proves nothing).
  const silent = prescreenRole({ jdText: 'Analyst role. Great team.', cvText, today: '2026-08-28', profile: { target_salary: 80000, target_levels: ['entry', 'mid'] } })
  assert.equal(silent.screened, false)
})

test('1.59.0 salary input: parseSalaryText reads human salary text honestly', () => {
  assert.equal(parseSalaryText('80k'), 80000)
  assert.equal(parseSalaryText('$80,000'), 80000)
  assert.equal(parseSalaryText('80000'), 80000)
  assert.equal(parseSalaryText('$80k+'), 80000)
  assert.equal(parseSalaryText('80'), 80000) // bare "80" means $80k, not $80
  assert.equal(parseSalaryText('62.5k'), 62500)
  assert.equal(parseSalaryText(''), 0) // blank = any
  assert.equal(parseSalaryText('any'), 0)
  assert.equal(parseSalaryText('eighty'), null) // unreadable → null, the UI says so
  assert.equal(parseSalaryText('9999999'), null) // outside sane bounds
})

test('1.55.0 would-apply: thumbFromWouldApply derives agreement per band; Research is never scored', () => {
  assert.equal(thumbFromWouldApply('apply', true), 'up') // eval said Apply, human would apply → right
  assert.equal(thumbFromWouldApply('apply', false), 'down') // eval said Apply, human wouldn't → wrong
  assert.equal(thumbFromWouldApply('dont', true), 'down') // eval said Don't, human WOULD apply → wrong (hidden opportunity)
  assert.equal(thumbFromWouldApply('dont', false), 'up')
  assert.equal(thumbFromWouldApply('research', true), '') // "I'd apply" doesn't contradict "look closer first"
  assert.equal(thumbFromWouldApply('research', false), '')
  assert.equal(thumbFromWouldApply('', true), '') // unknown band → never scored
})

test('1.55.0 beta report: counts are honest, Research stays unscored, and NO personal data leaks', () => {
  const rows = [
    { url: 'u1', status: 'scanned', prescreen: '70', score: '', band: '' },
    { url: 'u2', status: 'scanned', prescreen: '', score: '', band: '' },
    { url: 'u3', status: 'evaluated', score: 4.5, band: 'apply', eval_source: 'engine', listing_state: '' },
    { url: 'u4', status: 'evaluated', score: 3.7, band: 'research', eval_source: 'engine', listing_state: '' },
    { url: 'u5', status: 'evaluated', score: 1.2, band: 'dont', eval_source: 'manual', listing_state: 'gone' },
    { url: 'u6', status: 'applied', score: 4.8, band: 'apply', eval_source: 'engine', listing_state: '' },
  ]
  const feedback = [
    { url: 'u3', company: 'A', role: 'PM', score: 4.5, band: 'apply', thumb: 'up', would_apply: 'yes', date: '2026-08-28' },
    { url: 'u4', company: 'B', role: 'Coord', score: 3.7, band: 'research', thumb: '', would_apply: 'yes', date: '2026-08-28' },
    { url: 'u5', company: 'C', role: 'RN', score: 1.2, band: 'dont', thumb: 'up', would_apply: 'no', date: '2026-08-28' },
  ]
  const profile = { name: 'Sam Dotson', location: 'Cincinnati, OH', target_regions: ['midwest'], target_levels: ['entry', 'mid'], tuning_profile: 'career_changer', transferable_skills: true }
  const { data, md } = buildBetaReport({ rows, feedback, meta: { date: '2026-08-28', cliVersion: '1.55.0', platform: 'darwin arm64', backend: 'winc (local)', profile } })
  assert.equal(data.funnel.scanned, 2)
  assert.equal(data.funnel.prescreened, 1)
  assert.equal(data.funnel.evaluated, 4) // u3,u4,u5 + tracked u6 (tracked rows carry a verdict too)
  assert.equal(data.funnel.listingsGone, 1)
  assert.deepEqual(data.funnel.bands, { apply: 2, research: 1, dont: 0 }) // alive only; the gone dont is excluded
  assert.equal(data.ratings.n, 3)
  assert.equal(data.ratings.wouldApply, 2)
  assert.equal(data.ratings.agreementScored, 2) // the research answer is recorded but never scored
  assert.equal(data.ratings.agreementPct, 100)
  assert.equal(data.ratings.perBand.research.rated, 1)
  // PII guard: the report must not carry the tester's name, city, or any résumé text.
  const all = JSON.stringify(data) + md
  assert.ok(!all.includes('Sam Dotson') && !all.includes('Cincinnati'), 'no personal data in the report')
  assert.ok(md.includes('Would you apply?') && md.includes('no résumé content'), 'human sections present')
})

test('1.55.0 ledger back-compat: an old eval_feedback.tsv without would_apply reads as empty strings', () => {
  // readFeedback is fs-coupled; the parse contract it shares is header-name-driven like the pipeline —
  // simulate via FEEDBACK_COLS fill: an entry missing would_apply must serialize/read as ''.
  assert.ok(FEEDBACK_COLS.includes('would_apply'))
  assert.equal(FEEDBACK_COLS[FEEDBACK_COLS.length - 1], 'date') // date stays last (append-friendly diffing)
})

test('1.53.0 liveness: pendingQueue excludes gone listings; recheckTargets picks the actionable band rows', () => {
  const rows = [
    { url: 'u1', status: 'scanned', score: '', band: '', prescreen: '90', screen_reason: '', listing_state: '' },
    { url: 'u2', status: 'scanned', score: '', band: '', prescreen: '95', screen_reason: '', listing_state: 'gone' }, // dead → never queued for eval
    { url: 'u3', status: 'evaluated', score: 4.5, band: 'apply', screen_reason: '', listing_state: '' },
    { url: 'u4', status: 'evaluated', score: 3.7, band: 'research', screen_reason: '', listing_state: '' },
    { url: 'u5', status: 'evaluated', score: 1.2, band: 'dont', screen_reason: '', listing_state: '' },
    { url: 'u6', status: 'applied', score: 4.5, band: 'apply', screen_reason: '', listing_state: '' }, // tracked → default recheck skips
  ]
  assert.deepEqual(pendingQueue(rows).map((r) => r.url), ['u1'])
  assert.deepEqual(recheckTargets(rows).map((r) => r.url), ['u3', 'u4']) // default: un-tracked apply/research
  assert.deepEqual(recheckTargets(rows, { all: true }).map((r) => r.url), ['u3', 'u4', 'u5', 'u6'])
  assert.deepEqual(recheckTargets(rows, { url: 'u5' }).map((r) => r.url), ['u5'])
})

test('search: expandQueryTerms drops stopwords; relevanceScore ranks + cuts by intent', () => {
  const terms = expandQueryTerms('entry-level product manager roles, remote')
  assert.ok(terms.keywords.includes('product') && terms.keywords.includes('manager'))
  assert.ok(!terms.keywords.includes('entry') && !terms.keywords.includes('remote') && !terms.keywords.includes('roles')) // stopwords gone
  const t2 = { keywords: ['product', 'manager'], titles: ['product manager'], exclude: ['electrical'] }
  assert.ok(relevanceScore('Product Manager', t2) > relevanceScore('Product Marketing Specialist', t2)) // title phrase + both keywords wins
  assert.ok(relevanceScore('Product Marketing Specialist', t2) > 0) // partial keyword match is still relevant
  assert.equal(relevanceScore('Software Engineer', t2), 0) // no overlap → cut from the intent view
  assert.ok(relevanceScore('Electrical Hardware Engineer', t2) < 0) // an exclude hit → hard cut
})

test('discover: slugVariants + atsCandidates build the right ATS probe URLs', () => {
  assert.deepEqual(slugVariants('May Mobility'), ['maymobility', 'may-mobility'])
  assert.ok(slugVariants('AT&T').includes('at-and-t')) // & → and
  const cands = atsCandidates('Stripe')
  assert.ok(cands.some((c) => c.careers_url === 'https://boards.greenhouse.io/stripe'))
  assert.ok(cands.some((c) => c.careers_url === 'https://jobs.lever.co/stripe'))
  assert.ok(cands.some((c) => c.careers_url === 'https://jobs.ashbyhq.com/stripe'))
})

test('discover: discoverCompanies is a no-op when winc is down or the intent is empty (never throws)', async () => {
  assert.deepEqual(await discoverCompanies({ active: { up: false }, intent: 'product manager' }), { suggested: 0, portals: [], jobs: [] })
  assert.deepEqual(await discoverCompanies({ active: { up: true, jsonEval: false }, intent: '' }), { suggested: 0, portals: [], jobs: [] })
})

test('search: parseIntent falls back to keywords when the backend is down (never throws)', async () => {
  const r = await parseIntent({ active: { up: false }, intent: 'data analyst jobs' })
  assert.equal(r.source, 'keywords')
  assert.ok(r.keywords.includes('data') && r.keywords.includes('analyst'))
  assert.deepEqual((await parseIntent({ active: { up: false }, intent: '' })).keywords, []) // empty intent → empty terms
})

test('usajobs: registered, opt-in detect, and pure parse/map/assemble over a captured-shape fixture', () => {
  // Registered in the provider registry
  assert.ok(providerIds().includes('usajobs'))
  // detect() is opt-in: only usajobs hosts, and it reads the saved-search query into params
  assert.equal(usajobs.detect({ company: 'Acme', careers_url: 'https://boards.greenhouse.io/acme' }), null)
  const m = usajobs.detect({ company: 'USAJobs', careers_url: 'https://data.usajobs.gov/api/search?Keyword=data+analyst&LocationName=Ohio&evil=1' })
  assert.deepEqual(m.params, { Keyword: 'data analyst', LocationName: 'Ohio' }) // 'evil' dropped (param allowlist)
  // parseUsaJobsJobUrl pulls the control number; buildSearchUrl forces public + capped ResultsPerPage
  assert.deepEqual(parseUsaJobsJobUrl('https://www.usajobs.gov/job/838012000'), { id: '838012000' })
  assert.equal(parseUsaJobsJobUrl('https://example.com/job/1'), null)
  const su = new URL(buildSearchUrl({ Keyword: 'nurse', ResultsPerPage: 9999, bogus: 'x' }))
  assert.equal(su.searchParams.get('HiringPath'), 'public')
  assert.equal(su.searchParams.get('ResultsPerPage'), '25') // capped at MAX_RESULTS
  assert.equal(su.searchParams.get('bogus'), null) // not forwarded
  // mapSearchItems + assembleJd over a minimal captured-shape response
  const fixture = {
    SearchResult: { SearchResultItems: [
      { MatchedObjectId: '838012000', MatchedObjectDescriptor: {
        PositionTitle: 'Data Analyst', PositionURI: 'https://www.usajobs.gov:443/job/838012000',
        OrganizationName: 'Dept of Data', PositionLocationDisplay: 'Columbus, Ohio',
        PublicationStartDate: '2026-06-01', QualificationSummary: 'Bachelor + SQL.',
        UserArea: { Details: { JobSummary: 'Analyze datasets.', MajorDutiesList: ['Build reports', 'Clean data'], Requirements: 'US citizenship.' } },
      } },
      { MatchedObjectDescriptor: null }, // malformed item is skipped, not thrown
    ] },
  }
  const jobs = mapSearchItems(fixture, 'USAJobs')
  assert.equal(jobs.length, 1)
  assert.equal(jobs[0].title, 'Data Analyst')
  assert.equal(jobs[0].url, 'https://www.usajobs.gov/job/838012000') // :443 stripped
  assert.equal(jobs[0].company, 'Dept of Data')
  assert.equal(jobs[0].location, 'Columbus, Ohio')
  const jd = assembleJd(fixture.SearchResult.SearchResultItems[0].MatchedObjectDescriptor)
  assert.ok(jd.description.includes('Analyze datasets') && jd.description.includes('Build reports') && jd.description.includes('US citizenship'))
  assert.equal(parseUsaJobsSearchUrl('not a url'), null) // never throws on junk
})

test('sponsorship: three stances — explicit no, explicit sponsors, silent unknown; negative wins', () => {
  // The single most common negative phrasing: "authorized to work … without sponsorship"
  assert.equal(extractSponsorship('Must be authorized to work in the US without the need for visa sponsorship now or in the future.').stance, 'no')
  assert.equal(extractSponsorship('We are unable to sponsor visas at this time.').stance, 'no')
  assert.equal(extractSponsorship('This position does not offer sponsorship.').stance, 'no')
  assert.equal(extractSponsorship('Applicants must be a U.S. citizen (federal contract).').stance, 'no')
  assert.equal(extractSponsorship('Visa sponsorship is available for this role.').stance, 'sponsors')
  assert.equal(extractSponsorship('We sponsor H-1B visas for exceptional candidates.').stance, 'sponsors')
  assert.equal(extractSponsorship('We are willing to sponsor the right candidate.').stance, 'sponsors')
  assert.equal(extractSponsorship('Great benefits: dental, vision, 401k.').stance, 'unknown') // silent = MOST JDs
  assert.equal(extractSponsorship('No visa sponsorship. We value diversity.').stance, 'no') // restriction beats marketing
  assert.equal(extractSponsorship('').stance, 'unknown')
  // back-compat: `flagged` still means "an explicit no was found"
  assert.equal(extractSponsorship('no sponsorship').flagged, true)
  assert.equal(extractSponsorship('sponsorship available').flagged, false)
})

test('sponsorship: the needs_sponsorship toggle turns an explicit "no" into a QUOTED gate; off = flag only', () => {
  const noJd = 'Senior analyst role. Candidates must be authorized to work without sponsorship now or in the future.'
  const gates = extractGates(noJd)
  const on = screenDecision(gates, { needs_sponsorship: true })
  assert.equal(on.screened, true)
  assert.equal(on.reasons[0].kind, 'sponsorship')
  assert.ok(on.reasons[0].quote.includes('without sponsorship')) // the JD line is quoted — never silent
  const off = screenDecision(gates, {})
  assert.equal(off.screened, false) // without the toggle Jobdar can't know the user's status → flag only
  assert.deepEqual(off.flags.map((f) => f.kind), ['sponsorship'])
  // An explicit OFFER is a positive indicator — never a screen, never a point-costing flag
  const yes = screenDecision(extractGates('Visa sponsorship is available. Join us!'), { needs_sponsorship: true })
  assert.equal(yes.screened, false)
  assert.equal(yes.sponsors, true)
  assert.ok(!yes.flags.some((f) => f.kind === 'sponsorship'))
  // prescreenRole surfaces both: screened w/ zero score on a "no", sponsors=true on an offer
  const v = prescreenRole({ jdText: noJd, cvText: 'analyst sql', profile: { needs_sponsorship: true } })
  assert.equal(v.screened, true)
  assert.equal(v.score, 0)
  const v2 = prescreenRole({ jdText: 'Analyst role. Visa sponsorship offered.', cvText: 'analyst sql', profile: { needs_sponsorship: true } })
  assert.equal(v2.sponsors, true)
})

test('sponsorship: recordPrescreen notes — set, explicit-clear, and preserve-on-undefined', () => {
  const rows = [{ url: 'https://a.test/1', prescreen: '', screen_reason: '', pay: '', notes: '', aliases: '' }]
  const set1 = recordPrescreen(rows, 'https://a.test/1', { score: 70, reason: '', pay: '', notes: 'sponsors-visa' }, '2026-07-02')
  assert.equal(set1[0].notes, 'sponsors-visa')
  const kept = recordPrescreen(set1, 'https://a.test/1', { score: 71, reason: '', pay: '' }, '2026-07-03') // notes undefined → keep
  assert.equal(kept[0].notes, 'sponsors-visa')
  const cleared = recordPrescreen(kept, 'https://a.test/1', { score: 72, reason: '', pay: '', notes: '' }, '2026-07-04') // '' → honest clear
  assert.equal(cleared[0].notes, '')
  // pipeline round-trip carries the new column; a legacy file without it parses to ''
  const tsv = serializePipeline(set1)
  assert.ok(tsv.split('\n')[0].endsWith('\tnotes\teval_source\tlisting_state\tchecked\tmetro')) // metro: 1.71.0
})

test('phase10: engine seed.mjs is in lockstep with data/seed/employers.yml (regen: node scripts/gen-seed.mjs)', async () => {
  const yaml = (await import('js-yaml')).default
  const yml = yaml.load(readFileSync(path.join(PKG_ROOT, 'data', 'seed', 'employers.yml'), 'utf8'))
  const { SEED_EMPLOYERS } = await import('./packages/engine/seed.mjs')
  assert.deepEqual(SEED_EMPLOYERS, yml.employers) // generated module must mirror the source catalog
})

test('phase10: pure pipeline + outreach splits — parsePipeline round-trips; fs shells re-export unchanged', async () => {
  const pure = await import('./lib/pipeline_pure.mjs')
  const rows = [{ company: 'A', role: 'R', url: 'https://a.test/1', location: 'X', score: '', band: '', recommendation: '', status: 'scanned', posted: '', first_seen: '2026-07-08', updated: '2026-07-08', prescreen: '', screen_reason: '', pay: '', aliases: '', notes: '', eval_source: '', listing_state: '', checked: '', metro: '' }]
  assert.deepEqual(pure.parsePipeline(pure.serializePipeline(rows)), rows) // pure round-trip
  // legacy text without the notes column parses with notes ''
  const legacy = 'company\trole\turl\nA\tR\thttps://a.test/1'
  assert.equal(pure.parsePipeline(legacy)[0].notes, '')
  // the fs shells re-export the same functions (identity, not forks)
  const evals = await import('./lib/evaluations.mjs')
  assert.equal(evals.mergeScanned, pure.mergeScanned)
  const opure = await import('./lib/outreach_pure.mjs')
  const outreach = await import('./lib/outreach.mjs')
  assert.equal(outreach.lintDraft, opure.lintDraft)
  assert.equal(outreach.draftOutreach, opure.draftOutreach)
  // usajobs creds seam: default dormant, settable, resilient to a throwing source
  const creds = await import('./providers/_creds.mjs')
  assert.deepEqual(creds.getUsaJobsCreds(), { key: '', email: '' })
  creds.setUsaJobsCredsSource(() => ({ key: 'k', email: 'e@x.com' }))
  assert.deepEqual(creds.getUsaJobsCreds(), { key: 'k', email: 'e@x.com' })
  creds.setUsaJobsCredsSource(() => { throw new Error('boom') })
  assert.deepEqual(creds.getUsaJobsCreds(), { key: '', email: '' })
  creds.setUsaJobsCredsSource(() => ({ key: '', email: '' })) // restore dormant for other tests
})

test('backend: compareWincVersion compares by base X.Y.Z (branch/prerelease suffix ignored); unparseable → null', async () => {
  const { compareWincVersion, MIN_WINC } = await import('./lib/commands/backend.mjs')
  assert.equal(MIN_WINC, '1.40.0')
  assert.equal(compareWincVersion('1.41.0-jobdar.1', '1.40.0'), 1)   // current branch build clears the floor
  assert.equal(compareWincVersion('1.21.4-jobdar.4', '1.40.0'), -1)  // the old pin is below it
  assert.equal(compareWincVersion('1.40.0', '1.40.0'), 0)
  assert.equal(compareWincVersion('1.40.0-jobdar.9', '1.40.0'), 0)   // suffix never tips the comparison
  assert.equal(compareWincVersion('1.9.9', '1.40.0'), -1)            // numeric, not lexical (9 < 40)
  assert.equal(compareWincVersion('(unknown)', '1.40.0'), null)      // unknown build → neither old nor new
  assert.equal(compareWincVersion('', '1.40.0'), null)
})

test('feedback: feedbackStats — agreement% from thumbs, disagreements are the down-rated roles', () => {
  const rows = [
    { url: 'a', thumb: 'up', band: 'apply', score: '4.4', role: 'PM' },
    { url: 'b', thumb: 'down', band: 'apply', score: '4.1', role: 'VP over-level' },
    { url: 'c', thumb: 'up', band: 'dont', score: '1.9', role: 'analyst' },
    { url: 'd', thumb: '', band: '', score: '', role: 'unrated' }, // no thumb → not counted
  ]
  const s = feedbackStats(rows)
  assert.equal(s.n, 3) // only the two up + one down count; the blank thumb is ignored
  assert.equal(s.up, 2)
  assert.equal(s.down, 1)
  assert.equal(s.agreement, 67) // round(2/3*100)
  assert.deepEqual(s.disagreements.map((r) => r.role), ['VP over-level']) // the eval-was-wrong list
  assert.equal(feedbackStats([]).agreement, 0) // empty → 0, no divide-by-zero
})

test('fix: salary — extractPay is bounded against a degenerate comma run (no quadratic hang)', () => {
  const t0 = Date.now()
  extractPay('Compensation: $1' + ',000'.repeat(20000) + ' and benefits.')
  assert.ok(Date.now() - t0 < 1000, 'extractPay must not backtrack super-linearly on a hostile money run')
})

test('eval --next N: parseNextCount — bare/invalid stay guidance, numbers batch, 50 is the ceiling', () => {
  assert.equal(parseNextCount(true), null) // bare --next = the AI-CLI guidance loop, unchanged
  assert.equal(parseNextCount(undefined), null)
  assert.equal(parseNextCount('abc'), null)
  assert.equal(parseNextCount('0'), null)
  assert.equal(parseNextCount('-3'), null)
  assert.deepEqual(parseNextCount('1'), { n: 1, asked: 1, capped: false })
  assert.deepEqual(parseNextCount('15'), { n: 15, asked: 15, capped: false })
  assert.deepEqual(parseNextCount('50'), { n: 50, asked: 50, capped: false })
  assert.deepEqual(parseNextCount('99'), { n: NEXT_MAX, asked: 99, capped: true })
})

test('radar bar: renderRadar is honest — real counts, sweep only mid-run, ETA, fits the width', () => {
  const mid = renderRadar({ done: 3, total: 10, frame: 1, tallyText: '2 Apply · 1 Research', label: 'Cardinal Health — Data Analyst I', width: 110, etaMs: 120000 })
  assert.ok(mid.includes('3/10') && mid.includes('30%'), 'shows the true count and percent')
  assert.ok(mid.includes(SWEEP_FRAMES[1]), 'the sweep head animates by frame')
  assert.ok(mid.includes('~2m') && mid.includes('Cardinal Health'), 'shows the measured ETA and the role in flight')
  const finished = renderRadar({ done: 10, total: 10, frame: 3, tallyText: '', label: '', width: 80 })
  assert.ok(finished.includes('10/10') && finished.includes('100%'))
  for (const f of SWEEP_FRAMES) assert.ok(!finished.includes(f), 'no sweep once complete')
  const narrow = renderRadar({ done: 1, total: 9, frame: 0, tallyText: '', label: 'x'.repeat(300), width: 60 })
  assert.ok(visibleLength(narrow) <= 60, `must fit the terminal: ${visibleLength(narrow)} > 60`)
  const crowded = renderRadar({ done: 4, total: 9, frame: 2, tallyText: "1 Apply · 1 Research · 2 Don't · ✗ 2", label: 'Very Long Company Name — A Very Long Role Title Indeed', width: 80, etaMs: 600000 })
  assert.ok(visibleLength(crowded) <= 80, `tally/ETA/label must never overflow the width: ${visibleLength(crowded)} > 80`)
  assert.equal(fmtEta(45_000), '~45s')
  assert.equal(fmtEta(240_000), '~4m')
  assert.equal(fmtEta(0), '')
})

test('radar sweep (indeterminate): the blip bounces, elapsed is true, tick(key, n) tallies honestly', () => {
  const a = renderSweep({ frame: 0, label: 'tailoring Data Analyst I', width: 90, elapsedMs: 42000 })
  assert.ok(a.includes('42s') && a.includes('tailoring') && !a.includes('%'), 'sweep shows elapsed + label, never a percent')
  // the blip bounces: frame 0 → left edge, frame 23 → right edge, frame 46 → back at the left
  const blipAt = (frame) => {
    const line = renderSweep({ frame, width: 80 })
    const track = line.slice(line.indexOf('[') + 1, line.indexOf(']'))
    return track.search(/[◐◓◑◒]/)
  }
  assert.equal(blipAt(0), 0)
  assert.equal(blipAt(23), 23)
  assert.equal(blipAt(46), 0)
  assert.ok(visibleLength(renderSweep({ frame: 5, label: 'y'.repeat(200), width: 60, elapsedMs: 1000 })) <= 60, 'sweep fits the terminal')
  assert.equal(fmtElapsed(42_000), '42s')
  assert.equal(fmtElapsed(190_000), '3m 10s')
  // controller: caller-defined tallies; tick(key, n) advances one unit and adds n to that tally
  // (scan ticks one portal with however many roles it kept — including zero).
  const writes = []
  const fake = { isTTY: true, columns: 100, write: (s) => writes.push(s) }
  const r = createRadar({ total: 3, stream: fake, tallies: [{ key: 'roles', fmt: (n) => `${n} on the radar` }, { key: 'failed', fmt: (n) => `x${n}` }] })
  r.start('Cardinal')
  r.tick('roles', 5)
  r.tick('roles', 0)
  r.tick('failed')
  const last = writes[writes.length - 1]
  assert.ok(last.includes('3/3') && last.includes('5 on the radar') && last.includes('x1'), `tallies accumulate per unit: ${last}`)
  r.stop()
})

test('eval report footer: always names the report + views; offers --next 5/10/15 only while pending', () => {
  const t = getT('en')
  const withPending = reportFooterLines(t, { file: '/tmp/home/data/pipeline.tsv', pending: 12 }).join('\n')
  assert.ok(withPending.includes('/tmp/home/data/pipeline.tsv'), 'says where the report file lives')
  assert.ok(withPending.includes('jobdar tracker') && withPending.includes('jobdar tui') && withPending.includes('jobdar dashboard'))
  assert.ok(withPending.includes('--next 5') && withPending.includes('12'), 'offers the quick batch sizes with the real pending count')
  const drained = reportFooterLines(t, { file: '/tmp/p.tsv', pending: 0 }).join('\n')
  assert.ok(!drained.includes('--next'), 'no evaluate-more nudge when nothing is pending')
  const es = reportFooterLines(getT('es'), { file: '/x.tsv', pending: 3 }).join('\n')
  assert.ok(es.includes('informe de empleos') && es.includes('--next 5'), 'Spanish footer holds parity')
  // 1.52.0 scope line: every footer states that the employer itself isn't verified.
  assert.ok(withPending.includes("employer itself isn't verified"), 'EN scope disclosure present')
  assert.ok(es.includes('el empleador en sí no se verifica'), 'ES scope disclosure present')
})

test('1.52.0 honesty: distributionWarning fires only on a big, Apply-heavy run', () => {
  const t = getT('en')
  assert.equal(distributionWarning(t, { evaluated: 5, applyCount: 5 }), '') // too small to call a pattern
  assert.equal(distributionWarning(t, { evaluated: 20, applyCount: 8 }), '') // 40% — healthy
  const warn = distributionWarning(t, { evaluated: 20, applyCount: 15 })
  assert.ok(warn.includes('15 of 20') && warn.includes('75%'), warn)
  assert.ok(distributionWarning(getT('es'), { evaluated: 10, applyCount: 9 }).includes('Postúlate'), 'ES parity')
})

test('fix: dead JD links — findRoleMatches keeps every match; resolveJdSafe never escapes as a stack', async () => {
  const rows = [
    { url: 'u1', company: "Cincinnati Children's", role: 'EMR Analyst I - Epic Trainer' },
    { url: 'u2', company: "Cincinnati Children's", role: 'EMR Analyst I - Epic Patient Access' },
    { url: 'u3', company: 'Enova', role: 'Data Analyst' },
  ]
  assert.deepEqual(findRoleMatches(rows, { url: 'u2' }).map((r) => r.url), ['u2']) // exact --url wins, single
  assert.deepEqual(findRoleMatches(rows, { query: 'emr' }).map((r) => r.url), ['u1', 'u2']) // ALL matches, stored order — the tail becomes suggestions
  assert.deepEqual(findRoleMatches(rows, { query: 'enova' }).map((r) => r.url), ['u3']) // company matches too
  assert.deepEqual(findRoleMatches(rows, { query: 'zzz' }), [])
  assert.deepEqual(findRoleMatches(rows, { query: '' }), [])
  // A dead posting (provider matched, HTTP fetch failed) must resolve ok:false with the friendly
  // line printed — never throw to the global stack-dumping handler. Injected thrower = no network.
  const t = getT('en')
  const dead = await resolveJdSafe('https://acme.wd5.example/dead-posting', t, async () => {
    throw new Error('HTTP 404')
  })
  assert.equal(dead.ok, false)
  assert.equal(dead.description, '')
  // Garbage/unmatched refs RESOLVE empty (ok:true) — that's the caller's no-JD path, not an error.
  const garbage = await resolveJdSafe('https://[malformed', t)
  assert.equal(garbage.ok, true)
  assert.equal(garbage.description, '')
  // Local text files still extract on-device.
  const dir = mkdtempSync(path.join(tmpdir(), 'jobdar-jd-'))
  const file = path.join(dir, 'jd.txt')
  writeFileSync(file, 'Junior Analyst — writes SQL.')
  const local = await resolveJdSafe(file, t)
  assert.equal(local.ok, true)
  assert.ok(local.description.includes('Junior Analyst'))
  rmSync(dir, { recursive: true, force: true })
})

test('1.64.0: the Jobfaro-era compat shims are gone — JOBFARO_* env, JOBFARO_API_KEY=, ~/.jobfaro are all ignored (as announced in 1.63)', () => {
  const fakeHome = mkdtempSync(path.join(tmpdir(), 'jobdar-fake-home-'))
  const env = { ...process.env, HOME: fakeHome, USERPROFILE: fakeHome, JOBFARO_HOME: path.join(fakeHome, 'old') } // os.homedir() reads USERPROFILE on Windows
  delete env.JOBDAR_HOME; delete env.JOBDAR_DATA_DIR; delete env.JOBDAR_CONFIG_DIR
  mkdirSync(path.join(fakeHome, '.jobfaro'))
  const r = spawnSync(process.execPath, ['-e', "import('./lib/config.mjs').then(m => console.log(JSON.stringify({ home: m.paths.home, keys: Object.keys(m).filter((k) => /legacy/i.test(k)) })))"], {
    cwd: PKG_ROOT, env, encoding: 'utf8',
  })
  assert.equal(r.status, 0, r.stderr)
  const out = JSON.parse(r.stdout.trim())
  assert.ok(!r.stderr.includes('legacy env honored'), 'no JOBFARO_* mirroring any more')
  assert.deepEqual(out.keys, [], 'config.mjs exports no legacy shim state')
  // repo-local mode (a checkout with config/profile.yml) wins; otherwise the home is ~/.jobdar even though ~/.jobfaro exists
  assert.equal(out.home, existsSync(path.join(PKG_ROOT, 'config', 'profile.yml')) ? PKG_ROOT : path.join(fakeHome, '.jobdar'))
  const data = path.join(fakeHome, 'data')
  mkdirSync(data)
  const read = () => execFileSync(process.execPath, ['-e', "import('./lib/config.mjs').then(m => console.log(m.loadApiKey({})))"], {
    cwd: PKG_ROOT, env: { ...process.env, JOBDAR_HOME: fakeHome, JOBDAR_DATA_DIR: data }, encoding: 'utf8',
  }).trim()
  writeFileSync(path.join(data, 'credentials.env'), 'JOBFARO_API_KEY=legacy-key-123\n')
  assert.equal(read(), '', 'the 1.49–1.62 key spelling is no longer read')
  writeFileSync(path.join(data, 'credentials.env'), 'JOBDAR_API_KEY=new-key-456\n')
  assert.equal(read(), 'new-key-456')
  const t = getT('en')
  assert.equal(t('doctor.home_legacy'), 'doctor.home_legacy', 'the doctor migration lines are retired with the shims')
  rmSync(fakeHome, { recursive: true, force: true })
})

test('1.64.0: the package is jobdar with bins jobdar + jd only (jf retired), and no user-facing string says jobfaro', () => {
  const pkg = JSON.parse(readFileSync(path.join(PKG_ROOT, 'package.json'), 'utf8'))
  assert.equal(pkg.name, 'jobdar')
  assert.deepEqual(Object.keys(pkg.bin).sort(), ['jd', 'jobdar'])
  assert.ok(Object.values(pkg.bin).every((b) => b === 'bin/jobdar'))
  for (const lang of SUPPORTED_LANGUAGES) {
    const strings = JSON.stringify(getStrings(lang))
    // the one remaining mention is the broken-link repair hint that also clears a stale Jobfaro-era global link
    const stray = (strings.match(/jobfaro/gi) || []).length
    const allowed = (strings.match(/npm rm -g jobdar jobfaro/g) || []).length
    assert.equal(stray, allowed, `${lang}: "jobfaro" may only appear in the stale-link cleanup hint`)
  }
  for (const f of ['install.sh', 'install.ps1', 'apps/server/index.mjs', 'apps/desktop/main.cjs', 'apps/jobdar/src/serve.ts', 'apps/jobdar/src/store.ts']) {
    const src = readFileSync(path.join(PKG_ROOT, f), 'utf8')
    assert.ok(!/JOBFARO_|'jobfaro-/.test(src), `${f} still carries a Jobfaro-era shim`)
  }
})

test('1.63.1 SSRF: CGNAT + hex IPv4-mapped literals are blocked, and a hostname that resolves private is refused through the resolver seam', async () => {
  const { isBlockedHost, setHostResolver, assertResolvesPublic, fetchJson } = await import('./lib/http.mjs')
  for (const h of ['100.64.0.1', '100.127.255.255', '::ffff:7f00:1', '::ffff:a00:1', '::ffff:127.0.0.1', '169.254.169.254', '[::1]']) assert.equal(isBlockedHost(h), true, h)
  for (const h of ['100.128.0.1', '100.63.255.255', '::ffff:808:808', '8.8.8.8', 'boards-api.greenhouse.io']) assert.equal(isBlockedHost(h), false, h)
  // No resolver installed (the native app's situation): the name-level guard alone applies.
  setHostResolver(null)
  assert.equal(await assertResolvesPublic('boards-api.greenhouse.io'), null)
  try {
    // A resolver that says the allowed name points at loopback → refused BEFORE any request is sent.
    setHostResolver(async () => ['127.0.0.1'])
    await assert.rejects(() => assertResolvesPublic('boards-api.greenhouse.io'), /private\/loopback address \(127\.0\.0\.1\)/)
    await assert.rejects(() => fetchJson('https://boards-api.greenhouse.io/v1/boards/acme/jobs', { hostAllowlist: [/(^|\.)greenhouse\.io$/] }), /private\/loopback/)
    setHostResolver(async () => ['3.3.3.3', '::ffff:a00:1']) // one public, one private → still refused
    await assert.rejects(() => assertResolvesPublic('x.example'), /private\/loopback/)
    setHostResolver(async () => ['3.3.3.3'])
    assert.deepEqual(await assertResolvesPublic('x.example'), ['3.3.3.3'])
    setHostResolver(async () => { const e = new Error('nope'); e.code = 'ENOTFOUND'; throw e })
    await assert.rejects(() => assertResolvesPublic('x.example'), /Could not resolve x\.example: ENOTFOUND/)
  } finally {
    setHostResolver(null)
  }
  // The Node wiring module installs a real resolver (lib/http_node.mjs) — localhost resolves private.
  await import('./lib/http_node.mjs')
  await assert.rejects(() => assertResolvesPublic('localhost'), /private\/loopback/)
  setHostResolver(null)
})

test('doctor: globalCommandStatus classifies PATH entries — ok / broken (moved checkout) / elsewhere / missing', () => {
  const bin = mkdtempSync(path.join(tmpdir(), 'jobdar-bin-'))
  const repo = mkdtempSync(path.join(tmpdir(), 'jobdar-repo-'))
  mkdirSync(path.join(repo, 'bin'))
  writeFileSync(path.join(repo, 'bin', 'jobdar'), '#!/usr/bin/env node\n')
  const opts = { pathDirs: ['', bin], repoRoot: repo } // empty PATH entries are skipped, not treated as cwd

  assert.deepEqual(globalCommandStatus('jobdar', opts), { status: 'missing', target: null })

  // npm link's symlink chain resolves into the checkout → ok.
  symlinkSync(path.join(repo, 'bin', 'jobdar'), path.join(bin, 'jobdar'))
  assert.equal(globalCommandStatus('jobdar', opts).status, 'ok')

  // The checkout was renamed → the link dangles → broken, and the stale target is reported.
  const gone = path.join(repo, 'old-name', 'bin', 'jobdar')
  symlinkSync(gone, path.join(bin, 'jd'))
  const broken = globalCommandStatus('jd', opts)
  assert.equal(broken.status, 'broken')
  assert.equal(broken.target, gone)

  // A real command that lives outside the checkout (another copy, an npm -g release) → elsewhere.
  const other = mkdtempSync(path.join(tmpdir(), 'jobdar-other-'))
  writeFileSync(path.join(other, 'stray'), '')
  symlinkSync(path.join(other, 'stray'), path.join(bin, 'stray'))
  const elsewhere = globalCommandStatus('stray', opts)
  assert.equal(elsewhere.status, 'elsewhere')
  assert.equal(elsewhere.target, realpathSync(path.join(other, 'stray')))

  // First PATH hit wins, like the shell: a broken link in an earlier dir shadows a good later one.
  const bin2 = mkdtempSync(path.join(tmpdir(), 'jobdar-bin2-'))
  symlinkSync(path.join(repo, 'bin', 'jobdar'), path.join(bin2, 'jd'))
  assert.equal(globalCommandStatus('jd', { pathDirs: [bin, bin2], repoRoot: repo }).status, 'broken')
  assert.equal(globalCommandStatus('jd', { pathDirs: [bin2, bin], repoRoot: repo }).status, 'ok')

  for (const d of [bin, bin2, repo, other]) rmSync(d, { recursive: true, force: true })
})

// ── 1.64.0: the managed local AI (desktop one-click setup) ────────────────────────────────────────────
test('winc manager: config is opt-in via JOBDAR_WINC_BIN; port/home defaults and overrides', async () => {
  const { managedWincConfig, DEFAULT_MANAGED_PORT } = await import('./lib/winc_manager.mjs')
  assert.equal(managedWincConfig({}, '/h'), null) // plain `jobdar serve` manages nothing
  const d = managedWincConfig({ JOBDAR_WINC_BIN: '/app/winc' }, '/h')
  assert.equal(d.port, DEFAULT_MANAGED_PORT)
  assert.equal(d.home, path.join('/h', 'ai'))
  assert.equal(d.url, `http://127.0.0.1:${DEFAULT_MANAGED_PORT}`)
  const o = managedWincConfig({ JOBDAR_WINC_BIN: '/app/winc', JOBDAR_WINC_PORT: '5555', JOBDAR_WINC_HOME: '/x/ai' }, '/h')
  assert.equal(o.port, 5555)
  assert.equal(o.home, path.resolve('/x/ai'))
})

test('winc manager: parses winc download bars (known + unknown size, ANSI) and winc.toml [general] port', async () => {
  const { parseWincProgress, wincTomlPort } = await import('./lib/winc_manager.mjs')
  const p = parseWincProgress('\x1b[1m  [############----------------]  42%  1.15/2.74 GB  38.2 MB/s  ETA 01:41   ')
  assert.deepEqual(p, { pct: 42, doneGB: 1.15, totalGB: 2.74, mbps: 38.2, etaSec: 101 })
  assert.deepEqual(parseWincProgress('  0.12 GB  38.2 MB/s   '), { pct: null, doneGB: 0.12, totalGB: null, mbps: 38.2, etaSec: null })
  assert.equal(parseWincProgress('fetching llama.cpp (metal backend)...'), null)
  assert.equal(wincTomlPort('[general]\ndefault_app = "claude"\nhost = "127.0.0.1"\nport = 8080\n\n[multi]\nport = 9999\n'), 8080)
  assert.equal(wincTomlPort('# x\n[general]\nport = 43211\n'), 43211)
  assert.equal(wincTomlPort('[multi]\nport = 9999\n'), null)
})

// A fake winc: records spawns, lets the test drive stdout lines and exits.
function fakeWinc(home, { onDownload, onServe } = {}) {
  const calls = []
  const spawn = (bin, args, opts) => {
    const proc = new EventEmitter()
    proc.stdout = new EventEmitter()
    proc.stderr = new EventEmitter()
    proc.killed = null
    proc.kill = (sig) => { proc.killed = sig || 'SIGTERM'; setImmediate(() => proc.emit('exit', 0)) }
    proc.once = proc.once.bind(proc)
    calls.push({ bin, args, env: opts.env, proc })
    const say = (l) => proc.stdout.emit('data', Buffer.from(l))
    setImmediate(() => (args[0] === '-d' ? onDownload : onServe)?.(say, proc))
    return proc
  }
  return { spawn, calls }
}

test('winc manager: download needs an explicit yes, reports real progress, then serves until ready; stop() uses SIGINT', async () => {
  const { createWincManager, MANAGED_MODEL_FILE } = await import('./lib/winc_manager.mjs')
  const home = mkdtempSync(path.join(tmpdir(), 'jobdar-ai-'))
  let up = false
  const seen = []
  const { spawn, calls } = fakeWinc(home, {
    onDownload: (say, proc) => {
      say('  [######------]  50%  1.37/2.74 GB  40.0 MB/s  ETA 00:34   \r')
      setTimeout(() => {
        mkdirSync(path.join(home, 'models'), { recursive: true })
        writeFileSync(path.join(home, 'models', MANAGED_MODEL_FILE), 'gguf')
        proc.emit('exit', 0)
      }, 30)
    },
    onServe: (say) => {
      say('fetching llama.cpp (metal backend)...\n')
      say('  [###-----]  30%  0.01/0.03 GB  5.0 MB/s  ETA 00:04   \r')
      setTimeout(() => { say('llama.cpp ready (metal backend)\n'); up = true }, 30)
    },
  })
  const mgr = createWincManager({ bin: '/app/winc', home, port: 43299, url: 'http://127.0.0.1:43299' }, { spawn, health: async () => up, statfs: () => ({ bavail: 100e9, bsize: 1 }), platform: 'linux' }) // the SIGINT path; win32 hard-kills
  const gate = mgr.setup()
  assert.equal(gate.needsConfirm, true) // never a multi-GB download without a yes
  assert.equal(calls.length, 0)
  mgr.setup({ confirm: true })
  const t0 = Date.now()
  while (mgr.status().phase !== 'ready' && Date.now() - t0 < 8000) {
    seen.push(JSON.stringify([mgr.status().phase, mgr.status().pct]))
    await new Promise((r) => setTimeout(r, 5))
  }
  assert.equal(mgr.status().phase, 'ready')
  assert.ok(seen.includes(JSON.stringify(['downloading', 50])), 'download progress surfaced')
  assert.ok(seen.includes(JSON.stringify(['engine', 30])), 'engine fetch surfaced')
  // --eval: the model only, no heads/projector (1.64.2)
  assert.deepEqual(calls.map((c) => c.args.join(' ')), ['-d qwen3.5-4b --eval', 'serve --eval qwen3.5-4b'])
  assert.equal(calls[0].env.WINC_HOME, home)
  assert.match(readFileSync(path.join(home, 'winc.toml'), 'utf8'), /\[general\][\s\S]*port = 43299/)
  await mgr.stop()
  assert.equal(calls[1].proc.killed, 'SIGINT') // winc's Ctrl-C path stops llama-server too
  assert.equal(mgr.status().phase, 'idle')
  rmSync(home, { recursive: true, force: true })
})

test('winc manager: refuses to start a download on a nearly-full disk (honest error, no spawn); adopts an already-running server', async () => {
  const { createWincManager, MANAGED_MODEL_FILE } = await import('./lib/winc_manager.mjs')
  const home = mkdtempSync(path.join(tmpdir(), 'jobdar-ai-'))
  const { spawn, calls } = fakeWinc(home)
  const full = createWincManager({ bin: '/app/winc', home, port: 43298, url: 'http://127.0.0.1:43298' }, { spawn, health: async () => false, statfs: () => ({ bavail: 1e9, bsize: 1 }) })
  full.setup({ confirm: true })
  for (let i = 0; i < 100 && full.status().phase !== 'error'; i++) await new Promise((r) => setTimeout(r, 5))
  assert.equal(full.status().phase, 'error')
  assert.equal(full.status().code, 'disk')
  assert.match(full.status().error, /1\.0 GB free/)
  assert.equal(calls.length, 0)
  // Model on disk + something already healthy on our port → adopt, spawn nothing, and stop() leaves it be.
  mkdirSync(path.join(home, 'models'), { recursive: true })
  writeFileSync(path.join(home, 'models', MANAGED_MODEL_FILE), 'gguf')
  const live = createWincManager({ bin: '/app/winc', home, port: 43298, url: 'http://127.0.0.1:43298' }, { spawn, health: async () => true })
  assert.equal(live.setup().needsConfirm, undefined) // no download needed → no confirm gate
  for (let i = 0; i < 100 && live.status().phase !== 'ready'; i++) await new Promise((r) => setTimeout(r, 5))
  assert.equal(live.status().phase, 'ready')
  assert.equal(calls.length, 0)
  await live.stop()
  rmSync(home, { recursive: true, force: true })
})

test('winc manager: an unexpected server exit becomes an error with winc\'s own words', async () => {
  const { createWincManager, MANAGED_MODEL_FILE } = await import('./lib/winc_manager.mjs')
  const home = mkdtempSync(path.join(tmpdir(), 'jobdar-ai-'))
  mkdirSync(path.join(home, 'models'), { recursive: true })
  writeFileSync(path.join(home, 'models', MANAGED_MODEL_FILE), 'gguf')
  const { spawn } = fakeWinc(home, { onServe: (say, proc) => { say('could not start the engine; see llama-server.log\n'); proc.emit('exit', 1) } })
  const mgr = createWincManager({ bin: '/app/winc', home, port: 43297, url: 'http://127.0.0.1:43297' }, { spawn, health: async () => false })
  mgr.setup()
  for (let i = 0; i < 200 && mgr.status().phase !== 'error'; i++) await new Promise((r) => setTimeout(r, 5))
  assert.equal(mgr.status().phase, 'error')
  assert.match(mgr.status().error, /could not start the engine/)
  rmSync(home, { recursive: true, force: true })
})

test('prescreen: every screen reason and flag kind the gates emit has an EN + ES label (1.64.0 — two showed raw keys in the app)', () => {
  const src = readFileSync(path.join(PKG_ROOT, 'lib', 'prescreen.mjs'), 'utf8')
  const reasonKinds = [...src.matchAll(/reasons\.push\(\{ kind: '([a-z_]+)'/g)].map((m) => m[1])
  const flagKinds = [...src.matchAll(/flags\.push\(\{ kind: '([a-z_]+)'/g)].map((m) => m[1])
  assert.ok(reasonKinds.length >= 5 && flagKinds.length >= 3, 'the scan found the gate kinds')
  for (const lang of SUPPORTED_LANGUAGES) {
    const t = getT(lang)
    for (const k of new Set(reasonKinds)) assert.notEqual(t(`prescreen.reason_${k}`), `prescreen.reason_${k}`, `${lang}: prescreen.reason_${k} missing`)
    for (const k of new Set(flagKinds)) assert.notEqual(t(`prescreen.flag_${k}`), `prescreen.flag_${k}`, `${lang}: prescreen.flag_${k} missing`)
  }
})

test('resume: noCollegeDegree — explicit statement or diploma/GED-only → true; any named degree → false; unsure → null', async () => {
  const { noCollegeDegree } = await import('./lib/resume.mjs')
  assert.equal(noCollegeDegree('Forklift certified. No college degree — I learn fast on the job.\nReynoldsburg High School — High School Diploma, 2019'), true)
  assert.equal(noCollegeDegree('Education: GED, 2015'), true)
  assert.equal(noCollegeDegree('Columbus High School — High School Diploma, 2020'), true)
  for (const deg of ['University of Cincinnati — B.B.A. in Marketing, May 2026', 'B.S. in Biology, Ohio State', 'B.A., English', 'Bachelor of Science in Nursing', 'MBA, 2019', 'Associate of Applied Science; High School Diploma', 'BSN, RN', 'Ph.D. Chemistry']) {
    assert.equal(noCollegeDegree(deg), false, deg)
  }
  assert.equal(noCollegeDegree('Some college coursework in accounting'), null) // unsure → leave the profile alone
  assert.equal(noCollegeDegree('Shift lead at Kroger. BA Airlines lounge attendant.'), null) // "BA" without dots is not a degree
})

test('serve: POST /profile persists levels + tuning_profile and rejects unknown tunings (1.64.0; the handler then reloads the in-memory profile the evaluator reads)', async () => {
  const home = mkdtempSync(path.join(tmpdir(), 'jobdar-serve-profile-'))
  const port = 43000 + Math.floor(Math.random() * 500)
  const child = spawn(process.execPath, ['bin/jobdar', 'serve', '--port', String(port)], { cwd: PKG_ROOT, env: { ...process.env, JOBDAR_HOME: home, JOBDAR_INFERENCE_URL: 'http://127.0.0.1:9' }, stdio: 'ignore' })
  try {
    let up = false
    for (let i = 0; i < 100 && !up; i++) { try { up = (await fetch(`http://127.0.0.1:${port}/health`)).ok } catch { await new Promise((r) => setTimeout(r, 100)) } }
    assert.ok(up, 'serve came up')
    const post = (body) => fetch(`http://127.0.0.1:${port}/profile`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json())
    const r = await post({ target_levels: ['entry', 'mid'], tuning_profile: 'no_degree' })
    assert.equal(r.saved.tuning_profile, 'no_degree')
    assert.deepEqual(r.saved.target_levels, ['entry', 'mid'])
    const bad = await post({ tuning_profile: 'wizard' })
    assert.equal(bad.saved.tuning_profile, 'no_degree', 'unknown tuning values are ignored')
    const g = await (await fetch(`http://127.0.0.1:${port}/profile`)).json()
    assert.equal(g.tuning_profile, 'no_degree')
    assert.deepEqual(g.target_levels, ['entry', 'mid'])
  } finally {
    child.kill()
    rmSync(home, { recursive: true, force: true })
  }
})

test('outreach: a draft that greets the SENDER by name fails lint, and a nameless draft is told to open with "Hi there," (1.64.0)', async () => {
  const { lintDraft, buildOutreachUser } = await import('./lib/outreach_pure.mjs')
  assert.deepEqual(lintDraft('Hi Derek, I am applying for the Seasonal Operations role at StockX.', { sender: 'Derek Wallace' }).problems.map((p) => p.kind), ['self_greeting'])
  assert.equal(lintDraft('Hi there, I am applying for the Seasonal Operations role at StockX.', { sender: 'Derek Wallace' }).ok, true)
  assert.equal(lintDraft('Hi Jamie, I am applying for the role. — Derek', { person: 'Jamie Ruiz', sender: 'Derek Wallace' }).ok, true) // signing your own name is fine
  assert.equal(lintDraft('Dear Derek, …', { person: 'Derek Hill', sender: 'Derek Wallace' }).ok, true) // same first name as the recipient is not a self-greeting
  assert.match(buildOutreachUser({ role: 'X' }), /RECIPIENT: not named — open with "Hi there,"/)
  assert.match(buildOutreachUser({ role: 'X', person: 'Jamie Ruiz' }), /RECIPIENT: Jamie Ruiz\n/)
})

test('search: intent keywords drop place names and requirement filler — WHERE is the region filter\'s job (1.64.0)', async () => {
  const { expandQueryTerms, relevanceScore } = await import('./lib/search.mjs')
  const k = expandQueryTerms('warehouse lead, inventory control or logistics coordinator, no degree required, Columbus Ohio area').keywords
  for (const noise of ['columbus', 'ohio', 'no', 'degree', 'required']) assert.ok(!k.includes(noise), `${noise} leaked into keywords`)
  for (const kept of ['warehouse', 'inventory', 'logistics', 'coordinator']) assert.ok(k.includes(kept), `${kept} missing`)
  const terms = { keywords: k, titles: [], exclude: [] }
  assert.equal(relevanceScore('Mechanical Engineer Path Robotics Columbus, Ohio', terms), 0, 'a Columbus location alone is not relevance')
  assert.ok(relevanceScore('Warehouse Associate Acme Columbus, Ohio', terms) > 0)
})

test('docparse: .docx is read with a built-in zip reader (no `unzip` binary — Windows has none); stored + deflated members (1.64.0)', async () => {
  const { zipEntry, extractTextAsync } = await import('./lib/docparse.mjs')
  const { deflateRawSync, crc32 } = await import('node:zlib')
  // Minimal zip writer: one local header + data per entry, a central directory, and the EOCD record.
  const zip = (entries) => {
    const locals = [], centrals = []
    let off = 0
    for (const { name, data, method } of entries) {
      const body = method === 8 ? deflateRawSync(data) : data
      const n = Buffer.from(name)
      const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(method, 8); lh.writeUInt32LE(crc32(data), 14); lh.writeUInt32LE(body.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(n.length, 26)
      const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(method, 10); ch.writeUInt32LE(crc32(data), 16); ch.writeUInt32LE(body.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(n.length, 28); ch.writeUInt32LE(off, 42)
      locals.push(lh, n, body); centrals.push(ch, n)
      off += 30 + n.length + body.length
    }
    const cd = Buffer.concat(centrals)
    const eocd = Buffer.alloc(22); eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(entries.length, 8); eocd.writeUInt16LE(entries.length, 10); eocd.writeUInt32LE(cd.length, 12); eocd.writeUInt32LE(off, 16)
    return Buffer.concat([...locals, cd, eocd])
  }
  const xml = '<w:document><w:body><w:p><w:r><w:t>Derek Wallace</w:t></w:r></w:p><w:p><w:r><w:t>Shift Lead &amp; forklift certified — Columbus, OH</w:t></w:r></w:p></w:body></w:document>'
  const buf = zip([{ name: '[Content_Types].xml', data: Buffer.from('<Types/>'), method: 0 }, { name: 'word/document.xml', data: Buffer.from(xml), method: 8 }])
  assert.equal(zipEntry(buf, 'word/document.xml').toString('utf8'), xml)
  assert.equal(zipEntry(buf, '[Content_Types].xml').toString('utf8'), '<Types/>')
  assert.equal(zipEntry(buf, 'missing.xml'), null)
  assert.equal(zipEntry(Buffer.from('not a zip at all'), 'word/document.xml'), null)
  const dir = mkdtempSync(path.join(tmpdir(), 'jobdar-docx-'))
  writeFileSync(path.join(dir, 'r.docx'), buf)
  const r = await extractTextAsync(path.join(dir, 'r.docx'))
  assert.equal(r.error, undefined)
  assert.equal(r.text, 'Derek Wallace\nShift Lead & forklift certified — Columbus, OH')
  rmSync(dir, { recursive: true, force: true })
})

test('winc manager: quitting mid-download stops the download (SIGINT, .part resumes later) and never starts the server', async () => {
  const { createWincManager } = await import('./lib/winc_manager.mjs')
  const home = mkdtempSync(path.join(tmpdir(), 'jobdar-ai-'))
  const { spawn, calls } = fakeWinc(home, { onDownload: (say) => say('  [##----]  12%  0.33/2.74 GB  20.0 MB/s  ETA 02:00   \r') })
  const mgr = createWincManager({ bin: '/app/winc', home, port: 43296, url: 'http://127.0.0.1:43296' }, { spawn, health: async () => false, statfs: () => ({ bavail: 100e9, bsize: 1 }), platform: 'linux' }) // the SIGINT path; win32 hard-kills
  mgr.setup({ confirm: true })
  for (let i = 0; i < 200 && mgr.status().pct !== 12; i++) await new Promise((r) => setTimeout(r, 5))
  assert.equal(mgr.running, true, 'an in-flight download counts as running, so the app waits for it on quit')
  await mgr.stop()
  await new Promise((r) => setTimeout(r, 30))
  assert.equal(calls[0].proc.killed, 'SIGINT')
  assert.equal(calls.length, 1, 'no serve after an interrupted download')
  assert.equal(mgr.running, false)
  assert.notEqual(mgr.status().phase, 'error', 'quitting is not an error')
  rmSync(home, { recursive: true, force: true })
})

// ── 1.64.3: fixes from the first Windows drive-test ──────────────────────────────────────────────────
// Uploaded résumés (docparse output) carry roles as PLAIN lines under "## Experience" and state their
// target in prose — the two personas below are the drive-test résumés, as the upload path structures them.
const MAYA_CV = `# Maya Torres
Cincinnati, OH · maya.torres.example@example.com · (513) 555-0142
## Summary
Recent marketing graduate who turns data into campaigns. Comfortable with Excel, Google Analytics and social media scheduling tools; bilingual English/Spanish. Looking for an entry-level marketing coordinator or marketing analyst role.
## Education
University of Cincinnati — B.B.A. in Marketing, minor in Business Analytics, May 2026 · GPA 3.5
## Experience
Marketing Intern — Cincinnati Food Bank Network, Cincinnati, OH · Jan 2026 – May 2026
Planned and scheduled 60+ social posts across Instagram, Facebook and LinkedIn.
Barista — Coffee Emporium, Cincinnati, OH · Jun 2022 – Aug 2024
## Skills
Excel (pivot tables, VLOOKUP), Canva, Hootsuite, Mailchimp, Tableau`
const DEREK_CV = `# Derek Wallace
Columbus, OH · derek.wallace.example@example.com · (614) 555-0187
## Summary
Dependable warehouse and retail team lead with six years of hands-on experience in shipping, receiving and inventory. Forklift certified, OSHA 10. No college degree — I learn fast on the job. Looking for a warehouse lead, inventory control, or logistics coordinator role, or a paid apprenticeship.
## Experience
Shift Lead — Kroger, Columbus, OH · Mar 2023 – Present
- Lead a crew of 8 on the overnight stocking shift.
Warehouse Associate — Amazon Fulfillment Center, Etna, OH · Jun 2019 – Feb 2023
## Skills
Inventory control, shipping and receiving, forklift and pallet jack, RF scanners, scheduling`

test('1.64.3 targeting: an UPLOADED résumé yields title phrases — its stated target roles first, then plain-line experience titles', async () => {
  const { targetRolesFromResume } = await import('./lib/search.mjs')
  assert.deepEqual(targetRolesFromResume(MAYA_CV), ['marketing coordinator', 'marketing analyst'])
  assert.deepEqual(targetRolesFromResume(DEREK_CV), ['warehouse lead', 'inventory control', 'logistics coordinator', 'apprenticeship'])
  const m = termsFromResume(MAYA_CV)
  assert.deepEqual(m.titles.slice(0, 4), ['marketing coordinator', 'marketing analyst', 'marketing intern', 'barista'])
  const d = termsFromResume(DEREK_CV)
  assert.ok(d.titles.includes('shift lead') && d.titles.includes('warehouse associate'), d.titles.join('|'))
  assert.ok(!d.titles.some((t) => /lead a crew/.test(t)), 'bullets are accomplishments, not roles')
  // identity + school never become domain keywords (the name heading, the Education line's city)
  for (const w of ['maya', 'torres', 'university', 'cincinnati', 'paid']) assert.ok(!m.keywords.includes(w) && !d.keywords.includes(w), `keyword leak: ${w}`)
})

test('1.64.3 relevance tiers: each persona ranks their own lane — the other person\'s roles and generic ones are tier 0; never the location', async () => {
  const { relevanceTier, relevanceText } = await import('./lib/search.mjs')
  const maya = { ...termsFromResume(MAYA_CV), fromResume: true }
  const derek = { ...termsFromResume(DEREK_CV), fromResume: true }
  const tier = (role, terms, company = 'Fifth Third Bank', location = 'Cincinnati, OH') => relevanceTier(relevanceText({ role, company, location }, terms), terms)
  assert.equal(tier('Marketing Coordinator', maya), 2)
  assert.equal(tier('Social Media Coordinator', maya), 1)
  for (const r of ['Machine Operator', 'Vault Teller I M-F 11am-4pm', 'Securities Analyst I - Ops', 'Warehouse Lead - 2nd Shift', 'FC Cincinnati Ticketing Sales & Service']) assert.equal(tier(r, maya), 0, r)
  assert.equal(tier('Enterprise Logistics Coordinator', derek), 2)
  assert.equal(tier('Warehouse Lead - 2nd Shift', derek), 2)
  assert.equal(tier('Forklift Operator', derek), 1, 'one SPECIFIC keyword (8+ letters) is a real match')
  for (const r of ['Social Media Coordinator', 'Marketing Analyst', 'Machine Operator', 'Product Manager- Data Domain (P4410)', 'Certified Nursing Assistant', 'Scheduling Specialist', 'Certified Medical Assistant in Training']) assert.equal(tier(r, derek), 0, r) // "Forklift certified" ≠ a CNA lane
  // résumé mode judges the title only; a typed intent may name an employer; the location never counts
  assert.equal(relevanceText({ role: 'Teller', company: 'Fifth Third Bank', location: 'Columbus, OH' }, maya), 'Teller')
  assert.equal(relevanceText({ role: 'Teller', company: 'Fifth Third Bank', location: 'Columbus, OH' }, { keywords: ['bank'] }), 'Teller Fifth Third Bank')
  assert.equal(relevanceTier('Teller Fifth Third Bank', { keywords: ['bank'], titles: [], exclude: [] }), 1, 'a typed one-word intent: one hit counts')
  // relevanceScore is unchanged (the Search tab's within-tier order)
  assert.equal(relevanceScore('Marketing Coordinator', maya) > relevanceScore('Social Media Coordinator', maya), true)
})

test('1.64.3 AI download ETA: withheld until the transfer has run 8 s AND moved 1% (no "about 2195 min left" at 0%)', async () => {
  const { settledEta } = await import('./lib/winc_manager.mjs')
  assert.equal(settledEta(131700, 0, 1000), null)
  assert.equal(settledEta(131700, 0, 20000), null, '0% is never settled')
  assert.equal(settledEta(90, 5, 3000), null, 'too early')
  assert.equal(settledEta(90, 5, 9000), 90)
  assert.equal(settledEta(null, 50, 60000), null)
})

test('1.64.3 AI files: unused DFlash head + projector are reclaimed ONLY from an AI home this app created', async () => {
  const { removeUnusedAiFiles, MANAGED_UNUSED_FILES, MANAGED_MODEL_FILE } = await import('./lib/winc_manager.mjs')
  const mk = (toml) => {
    const home = mkdtempSync(path.join(tmpdir(), 'jobdar-ai-'))
    mkdirSync(path.join(home, 'models'))
    for (const f of [MANAGED_MODEL_FILE, ...MANAGED_UNUSED_FILES, `${MANAGED_UNUSED_FILES[1]}.part`]) writeFileSync(path.join(home, 'models', f), 'x')
    if (toml != null) writeFileSync(path.join(home, 'winc.toml'), toml)
    return home
  }
  const own = mk('# Written by Jobdar Desktop — the app\'s private AI server.\n[general]\nport = 43211\n')
  assert.deepEqual(removeUnusedAiFiles(own).sort(), [...MANAGED_UNUSED_FILES, `${MANAGED_UNUSED_FILES[1]}.part`].sort())
  assert.deepEqual(readdirSync(path.join(own, 'models')), [MANAGED_MODEL_FILE], 'the model itself stays')
  const theirs = mk('[general]\nport = 8080\n') // someone's own winc home (JOBDAR_WINC_HOME) — vision wanted there
  assert.deepEqual(removeUnusedAiFiles(theirs), [])
  const none = mk(null)
  assert.deepEqual(removeUnusedAiFiles(none), [])
  assert.equal(readdirSync(path.join(theirs, 'models')).length, 4)
  for (const h of [own, theirs, none]) rmSync(h, { recursive: true, force: true })
})

test('1.64.3 AI relaunch: setup() reports "starting" synchronously when the model is on disk (a GUI loading during the adopt probe follows it)', async () => {
  const { createWincManager, MANAGED_MODEL_FILE } = await import('./lib/winc_manager.mjs')
  const home = mkdtempSync(path.join(tmpdir(), 'jobdar-ai-'))
  mkdirSync(path.join(home, 'models'))
  writeFileSync(path.join(home, 'models', MANAGED_MODEL_FILE), 'x')
  let release
  const slow = new Promise((r) => { release = r })
  const mgr = createWincManager({ bin: '/app/winc', home, port: 43295, url: 'http://127.0.0.1:43295' }, { spawn: () => { throw new Error('not reached') }, health: async () => { await slow; return true } })
  assert.equal(mgr.setup().phase, 'starting', 'in flight before the adopt probe resolves')
  release()
  for (let i = 0; i < 200 && mgr.status().phase !== 'ready'; i++) await new Promise((r) => setTimeout(r, 5))
  assert.equal(mgr.status().phase, 'ready', 'adopted the already-running server')
  rmSync(home, { recursive: true, force: true })
})

test('levels: entry-level roles are never filtered out — mid/senior selections ADD roles (1.65.0)', () => {
  const d = levelDecision('Logistics Coordinator I', ['mid'])
  assert.equal(d.include, true, 'an auto-detected Mid must not hide entry roles (the résumé\'s own stated target)')
  assert.equal(levelDecision('Entry Level Marketing Coordinator', ['senior']).include, true)
  assert.equal(filterByLevel([{ title: 'Junior Analyst' }, { title: 'Senior Staff Engineer' }], ['mid']).kept.map((j) => j.title).join(), 'Junior Analyst')
  assert.equal(levelDecision('Senior Staff Engineer', ['entry']).include, false, 'senior stays opt-in')
})

test('regions: the offline place table places towns the state/metro rules miss, marks foreign ones, never drops a US match on a guess (1.65.0)', async () => {
  const { parseLocation, locationMatches, regionForLocation } = await import('./lib/regions.mjs')
  assert.deepEqual(parseLocation('Beavercreek').usStates, ['OH'])
  assert.equal(parseLocation('Beavercreek').placed, true)
  assert.equal(regionForLocation('Greater Cincinnati Area'), 'midwest')
  for (const f of ['Sosnowiec, Silesian', 'Munich, Bavarian', 'Hamburg, Germany', 'London', 'Paris']) {
    assert.equal(parseLocation(f).foreign, true, f)
    assert.equal(locationMatches(f, ['midwest']), false, f)
  }
  // shared US names: every candidate state is kept, so a role matches if ANY is in the region
  assert.ok(parseLocation('Springfield').usStates.includes('IL'))
  assert.equal(locationMatches('Dayton', ['midwest']), true)
  assert.equal(locationMatches('Newport', ['northeast']), true) // RI
  // US-state evidence still wins, and truly unknown strings are still kept
  assert.deepEqual(parseLocation('London, KY').usStates, ['KY'])
  // a named COUNTRY is never a same-named US town (the audit's São Paulo → IN, Mexico City → MO)
  for (const f of ['São Paulo, São Paulo, Brazil', 'Mexico City, Mexico', 'UK', 'Remote in APJ Region']) {
    assert.deepEqual(parseLocation(f).usStates, [], f)
    assert.equal(parseLocation(f).foreign, true, f)
  }
  assert.deepEqual(parseLocation('Brazil, IN').usStates, ['IN'])
  assert.deepEqual(parseLocation('DMV Area').usStates, ['DC'])
  assert.equal(locationMatches('Remote', ['midwest']), true)
  assert.equal(locationMatches('2 Locations', ['midwest']), true)
})

test('1.65.1 AI triage filler: laneScore ignores generic words — "Forklift certified" no longer buys "Certified Nursing Assistant" an AI read', async () => {
  const { laneScore, relevanceScore } = await import('./lib/search.mjs')
  const derek = { ...termsFromResume(DEREK_CV), fromResume: true }
  for (const r of ['Certified Nursing Assistant - Night Shifts', 'Certified Medical Assistant (CMA/RMA)', 'Certified Surgical Tech']) {
    assert.ok(relevanceScore(r, derek) > 0, `precondition: the old filler score liked ${r}`)
    assert.equal(laneScore(r, derek), 0, r)
  }
  for (const r of ['Warehouse Lead', 'Inventory Technician', 'Shipping & Receiving Clerk', 'Pharmacy Warehouse Technician']) assert.ok(laneScore(r, derek) > 0, r)
  // a typed intent is the user's own words — nothing discounted
  assert.ok(laneScore('Certified Nursing Assistant', { keywords: ['certified', 'nursing'], titles: [], exclude: [] }) > 0)
  assert.equal(laneScore('anything', null), 0)
})

test('1.65.1 desktop build: Windows installers are refused off Windows (Mac-built NSIS uninstaller fails its integrity check); the upgrade hook is wired', async () => {
  const require = (await import('node:module')).createRequire(import.meta.url)
  const afterPack = require('./apps/desktop/after-pack.cjs').default
  const real = Object.getOwnPropertyDescriptor(process, 'platform')
  try {
    Object.defineProperty(process, 'platform', { value: 'darwin' })
    await assert.rejects(afterPack({ electronPlatformName: 'win32' }), /must be built on Windows/)
    Object.defineProperty(process, 'platform', { value: 'win32' })
    assert.equal(await afterPack({ electronPlatformName: 'win32' }), undefined, 'on Windows the Windows build proceeds')
  } finally {
    Object.defineProperty(process, 'platform', real)
  }
  const pkg = JSON.parse(readFileSync(path.join(PKG_ROOT, 'apps/desktop/package.json'), 'utf8'))
  assert.equal(pkg.build.nsis.include, 'installer.nsh')
  const nsh = readFileSync(path.join(PKG_ROOT, 'apps/desktop/installer.nsh'), 'utf8')
  assert.match(nsh, /!macro customUnInstallCheckCurrentUser/)
  assert.match(nsh, /!macro customUnInstallCheck\b/)
  for (const s of ['dist', 'dist:win', 'dist:mac']) assert.equal(pkg.scripts[s], 'node dist-native.mjs', s)
  assert.match(pkg.scripts['dist:all'], /dist-native\.mjs/)
  assert.ok(!/--win/.test(pkg.scripts['dist:all']), 'dist:all never cross-builds Windows')
})

test('greenhouse: a posting is dated by first_published, not by its last edit', async () => {
  const realFetch = globalThis.fetch
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ jobs: [
    { title: 'A', absolute_url: 'https://job-boards.greenhouse.io/acme/jobs/1', location: { name: 'Omaha, NE' }, first_published: '2025-05-01T10:00:00-04:00', updated_at: '2026-10-01T10:00:00-04:00' },
    { title: 'B', absolute_url: 'https://job-boards.greenhouse.io/acme/jobs/2', location: { name: 'Omaha, NE' }, updated_at: '2026-09-20T10:00:00-04:00' },
  ] }) })
  try {
    const jobs = await greenhouse.fetch(greenhouse.detect({ company: 'Acme', careers_url: 'https://job-boards.greenhouse.io/acme' }))
    assert.equal(jobs[0].postedOn.slice(0, 10), '2025-05-01')
    assert.equal(jobs[1].postedOn.slice(0, 10), '2026-09-20') // no first_published → the edit date is all there is
    // a role published under the employer's own site is listed under Greenhouse's job URL, so its JD has a route
    globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ jobs: [{ id: 6093747004, title: 'C', absolute_url: 'https://www.acme.com/careers/jobs/?gh_jid=6093747004', location: { name: 'Omaha, NE' } }] }) })
    const custom = await greenhouse.fetch(greenhouse.detect({ company: 'Acme', careers_url: 'https://job-boards.greenhouse.io/acme' }))
    assert.equal(custom[0].url, 'https://job-boards.greenhouse.io/acme/jobs/6093747004')
    assert.deepEqual(parseGhJobUrl(custom[0].url), { token: 'acme', id: '6093747004' })
  } finally {
    globalThis.fetch = realFetch
  }
})

test('capNewest: a board over the size limit keeps its newest postings and is marked incomplete', () => {
  const dated = [{ url: 'a', postedOn: '2026-01-01' }, { url: 'b', postedOn: '2026-10-01T08:00:00Z' }, { url: 'c', postedOn: '2026-06-01' }]
  const out = capNewest(dated, 2)
  assert.deepEqual(out.map((j) => j.url), ['b', 'c'])
  assert.equal(out.incomplete, true)
  assert.equal(capNewest(dated, 5), dated) // under the limit → untouched
  const undated = [{ url: 'x', postedOn: 'Posted Today' }, { url: 'y', postedOn: 'Posted 3 Days Ago' }, { url: 'z' }]
  assert.deepEqual(capNewest(undated, 2).map((j) => j.url), ['x', 'y']) // no real dates → the board's own order
})

test('capScanned: the saved list is bounded — unseen roles go first, then an even share per employer; your work is never dropped', () => {
  const row = (company, n, extra = {}) => ({ company, role: `R${n}`, url: `https://x/${company}/${n}`, status: 'scanned', score: '', first_seen: '2026-10-01', prescreen: '', screen_reason: '', aliases: '', ...extra })
  const acme = Array.from({ length: 6 }, (_, i) => row('Acme', i))
  const bolt = Array.from({ length: 2 }, (_, i) => row('Bolt', i))
  const old = row('Gone', 0, { first_seen: '2026-08-01' })
  const mine = [row('Gone', 1, { status: 'evaluated', score: '4.2' }), row('Gone', 2, { status: 'applied', score: '4.5' })]
  const all = [...acme, ...bolt, old, ...mine]
  assert.equal(capScanned(all, 9).dropped, 0) // 9 untouched → at the limit, nothing goes
  const active = new Set([...acme, ...bolt].map((r) => r.url))
  // one over: the role no board showed this scan is the one to go
  const a = capScanned(all, 8, active)
  assert.equal(a.dropped, 1)
  assert.ok(!a.rows.includes(old))
  // boards alone exceed the limit: each employer keeps an even share, a prescreen fit first, a screened role last
  acme[5].prescreen = '82'
  acme[0].prescreen = '0'
  acme[0].screen_reason = 'years: "7+ years"'
  const b = capScanned(all, 4, active)
  const kept = b.rows.filter((r) => r.status === 'scanned').map((r) => `${r.company}${r.role}`)
  assert.deepEqual(kept.sort(), ['AcmeR1', 'AcmeR5', 'BoltR0', 'BoltR1'])
  assert.equal(b.rows.filter((r) => r.status !== 'scanned').length, 2) // evaluated + applied untouched
  // stable: the kept rows survive a later scan that re-finds the dropped ones as new
  const again = capScanned([...b.rows, row('Acme', 2, { first_seen: '2026-10-02' }), row('Acme', 3, { first_seen: '2026-10-02' })], 4, active)
  assert.deepEqual(again.rows.filter((r) => r.status === 'scanned').map((r) => `${r.company}${r.role}`).sort(), ['AcmeR1', 'AcmeR5', 'BoltR0', 'BoltR1'])
})

test('portalsForScan: every scan reads the catalog for the regions ASKED FOR plus the person’s own boards (region switch, 1.67.4)', () => {
  const employers = [
    { company: 'Hudl', careers_url: 'https://job-boards.greenhouse.io/hudl', region: 'midwest' },
    { company: 'Medpace', careers_url: 'https://careers.medpace.com/jobs', provider: 'jibe', region: 'midwest' },
    { company: 'Salesforce', careers_url: 'https://salesforce.wd12.myworkdayjobs.com/External_Career_Site', region: 'west' },
  ]
  const own = { company: 'Local Shop', careers_url: 'https://jobs.lever.co/localshop' }
  // first scan: West → the West catalog; saved as-is (zero-config parity)
  const first = portalsForScan([], employers, ['west'])
  assert.deepEqual(first.map((p) => p.company), ['Salesforce'])
  // the person switches to the Midwest: the Midwest catalog is read, not the saved West list
  const saved = [...first, own]
  const second = portalsForScan(saved, employers, ['midwest'])
  assert.deepEqual(second.map((p) => p.company), ['Hudl', 'Medpace', 'Local Shop'])
  assert.equal(second[1].provider, 'jibe') // catalog provider/site fields carry over
  // nationwide (or no region) = the whole catalog + own; nothing duplicated
  assert.deepEqual(portalsForScan(saved, employers, ['nationwide']).map((p) => p.company), ['Hudl', 'Medpace', 'Salesforce', 'Local Shop'])
  assert.equal(portalsForScan([...saved, { company: 'dup', careers_url: 'HTTPS://JOBS.LEVER.CO/localshop' }], employers, []).filter((p) => /localshop/i.test(p.careers_url)).length, 1)
  assert.deepEqual(employersToPortals(employers)[1], { company: 'Medpace', careers_url: 'https://careers.medpace.com/jobs', provider: 'jibe' })
})

// ——— Board ledger (the baseline scan's memory of every employer board) ———
const ledgerObs = (jobs, extra = {}) => ({ board: 'https://b.example/acme', employer: 'Acme', provider: 'greenhouse', ok: true, jobs, ...extra })
const ledgerJobs = (n, from = 0) => Array.from({ length: n }, (_, i) => ({ url: `https://b.example/acme/${from + i}`, title: `Role ${from + i}`, location: 'Dayton, OH' }))

test('board ledger: a posting closes only on a complete look, dated between the two looks', () => {
  let s = advanceLedger({ rows: [], boards: [] }, [ledgerObs(ledgerJobs(3))], '2026-10-01')
  assert.equal(s.totals.added, 3)
  assert.equal(s.rows.every((r) => r.first_seen === '2026-10-01' && !r.gone_on && !r.last_seen), true)
  // a failed look closes nothing
  s = advanceLedger(s, [ledgerObs([], { ok: false, error: 'HTTP 503 ' })], '2026-10-02')
  assert.equal(s.totals.closed, 0)
  assert.equal(s.runs[0].status, 'failed')
  // role 0 is absent from the next complete look → closed, last seen at the previous complete look
  s = advanceLedger(s, [ledgerObs(ledgerJobs(2, 1))], '2026-10-03')
  const gone = s.rows.find((r) => r.url.endsWith('/0'))
  assert.equal(gone.gone_on, '2026-10-03')
  assert.equal(gone.last_seen, '2026-10-01')
  assert.equal(s.boards[0].last_ok, '2026-10-03')
})

test('board ledger: a returning posting is reopened and counted, never re-added', () => {
  let s = advanceLedger({ rows: [], boards: [] }, [ledgerObs(ledgerJobs(2))], '2026-10-01')
  s = advanceLedger(s, [ledgerObs(ledgerJobs(1))], '2026-10-02')
  s = advanceLedger(s, [ledgerObs(ledgerJobs(1))], '2026-10-03') // still absent on a second look → a real closure
  s = advanceLedger(s, [ledgerObs(ledgerJobs(2))], '2026-10-09')
  assert.equal(s.rows.length, 2)
  const back = s.rows.find((r) => r.url.endsWith('/1'))
  assert.equal(back.gone_on, '')
  assert.equal(back.reopens, '1')
  assert.equal(back.first_seen, '2026-10-01')
})

test('board ledger: missing from ONE look is a paging blip — restored, not counted as a repost', () => {
  let s = advanceLedger({ rows: [], boards: [] }, [ledgerObs(ledgerJobs(2))], '2026-10-01')
  s = advanceLedger(s, [ledgerObs(ledgerJobs(1))], '2026-10-02')
  assert.equal(s.rows.find((r) => r.url.endsWith('/1')).gone_on, '2026-10-02') // provisional
  s = advanceLedger(s, [ledgerObs(ledgerJobs(2))], '2026-10-03')
  const back = s.rows.find((r) => r.url.endsWith('/1'))
  assert.equal(back.gone_on, '')
  assert.equal(back.reopens, '')
  assert.equal(s.totals.reopened, 0)
})

test('board ledger: a truncated or suspiciously short listing never closes anything', () => {
  assert.equal(observationStatus({ ok: true, count: 2000, cap: 2000 }), 'partial') // only with a caller-supplied ceiling
  assert.equal(observationStatus({ ok: true, count: 12661 }), 'ok') // a whole-board read is complete however big
  assert.equal(TRUNCATION_CAP, Infinity)
  assert.equal(observationStatus({ ok: true, count: 4, prevCount: 40 }), 'partial')
  assert.equal(observationStatus({ ok: true, count: 30, prevCount: 40 }), 'ok')
  assert.equal(observationStatus({ ok: false, count: 0 }), 'failed')
  assert.equal(observationStatus({ ok: true, count: 30, prevCount: 30, incomplete: true }), 'partial')
  let s = advanceLedger({ rows: [], boards: [] }, [ledgerObs(ledgerJobs(20))], '2026-10-01')
  s = advanceLedger(s, [ledgerObs([...ledgerJobs(3), ...ledgerJobs(1, 99)])], '2026-10-02')
  assert.equal(s.runs[0].status, 'partial') // 4 after 20 = a suspiciously short read
  assert.equal(s.totals.closed, 0)
  assert.equal(s.totals.added, 1) // what a partial look DID see still counts
  assert.equal(s.boards[0].last_ok, '2026-10-01')
  // …but a second look that is just as short is believed: the board really shrank
  s = advanceLedger(s, [ledgerObs([...ledgerJobs(3), ...ledgerJobs(1, 99)])], '2026-10-03')
  assert.equal(s.runs[0].status, 'ok')
  assert.equal(s.totals.closed, 17)
  assert.equal(s.rows.find((r) => r.url.endsWith('/5')).last_seen, '2026-10-01')
})

test('board ledger: posting dates — ISO passes through, Workday text resolves, "30+" stays a bound', () => {
  assert.equal(postedDay('2026-06-01T08:00:00Z', '2026-10-05'), '2026-06-01')
  assert.equal(postedDay('Posted Today', '2026-10-05'), '2026-10-05')
  assert.equal(postedDay('Posted Yesterday', '2026-10-05'), '2026-10-04')
  assert.equal(postedDay('Posted 6 Days Ago', '2026-10-05'), '2026-09-29')
  assert.equal(postedDay('Posted 30+ Days Ago', '2026-10-05'), '<2026-09-05')
  assert.equal(postedDay(null, '2026-10-05'), '')
  // a later exact date replaces a bound; a bound never replaces an exact date
  let s = advanceLedger({ rows: [], boards: [] }, [ledgerObs([{ url: 'u1', title: 'A', postedOn: 'Posted 30+ Days Ago' }, { url: 'u2', title: 'B', postedOn: '2026-08-01' }])], '2026-10-05')
  s = advanceLedger(s, [ledgerObs([{ url: 'u1', title: 'A', postedOn: '2026-07-04' }, { url: 'u2', title: 'B', postedOn: 'Posted 30+ Days Ago' }])], '2026-10-06')
  assert.equal(s.rows.find((r) => r.url === 'u1').posted, '2026-07-04')
  assert.equal(s.rows.find((r) => r.url === 'u2').posted, '2026-08-01')
  // between two exact dates the earlier stands (a refreshed posting is not a newer one)
  s = advanceLedger(s, [ledgerObs([{ url: 'u1', title: 'A', postedOn: '2026-09-30' }, { url: 'u2', title: 'B', postedOn: '2025-12-01' }])], '2026-10-07')
  assert.equal(s.rows.find((r) => r.url === 'u1').posted, '2026-07-04')
  assert.equal(s.rows.find((r) => r.url === 'u2').posted, '2025-12-01')
})

test('board ledger: TSV round-trips and a same-day re-run replaces its own log lines', () => {
  const s = advanceLedger({ rows: [], boards: [] }, [ledgerObs([{ url: 'u1', title: 'Tab\there', location: 'X' }])], '2026-10-01')
  const back = parseTsv(serializeTsv(s.rows, LEDGER_COLS), LEDGER_COLS)
  assert.equal(back.length, 1)
  assert.equal(back[0].title, 'Tab here')
  const merged = mergeRuns(mergeRuns([], s.runs), s.runs)
  assert.equal(merged.length, 1)
})

// --- 1.70.0: the metro penalty — code's slight preference for the person's own city ---

test('regions: the place table carries coordinates — placesIn names every place a location points at (1.70.0)', () => {
  const one = (s) => placesIn(s).map((p) => `${p.name}/${p.st}`)
  assert.deepEqual(one('Cincinnati, OH'), ['cincinnati/OH'])
  assert.deepEqual(one("Cincinnati Children's, Cincinnati OH"), ['cincinnati/OH']) // a bare trailing code names the state
  assert.deepEqual(one('Main Campus, Columbus, OH'), ['columbus/OH']) // "Main Campus" places nothing
  assert.deepEqual(one('Main Campus Columbus OH'), ['columbus/OH']) // a name inside a segment, trusted beside its state
  assert.deepEqual(one('Columbus, GA'), ['columbus/GA']) // the named state picks the entry
  assert.deepEqual(one('Columbus'), ['columbus/OH']) // no state → the most populous
  assert.deepEqual(one('US-OH-Cincinnati'), ['cincinnati/OH']) // iCIMS form
  assert.deepEqual(one('Cincinnati, OH; Grand Rapids, MI'), ['cincinnati/OH', 'grand rapids/MI'])
  for (const none of ['', '2 Locations', '8 Locations', 'Remote', 'Ohio', 'OH', 'Main Campus']) assert.deepEqual(one(none), [], JSON.stringify(none))
  const [cin] = placesIn('Cincinnati, OH')
  assert.ok(Math.abs(cin.lat - 39.13) < 0.01 && Math.abs(cin.lon + 84.51) < 0.01)
  const km = (a, b) => distanceKm(placesIn(a)[0], placesIn(b)[0])
  assert.ok(km('Cincinnati, OH', 'Mason, OH') < METRO_RADIUS_KM) // a suburb sits inside the metro circle
  assert.ok(km('Cincinnati, OH', 'Florence, KY') < METRO_RADIUS_KM) // across the river too
  assert.ok(km('Cincinnati, OH', 'Dayton, OH') > METRO_RADIUS_KM) // a neighbouring metro sits outside it
  assert.ok(km('Cincinnati, OH', 'Columbus, OH') > 150 && km('Cincinnati, OH', 'Columbus, OH') < 170)
  // The 1.65.0 placing still reads the same table
  assert.deepEqual(parseLocation('Beavercreek').usStates, ['OH'])
})

test('regions: metroPenalty — nothing in the metro, a fixed few tenths outside it, nothing for remote/unplaced/blank-profile/weight-0 (1.70.0)', () => {
  const profile = { location: 'Cincinnati, OH', score_weights: { resume: 0.7, location: 0.15, seniority: 0.1, salary: 0.05 } }
  const pen = (location, p = profile) => metroPenalty({ location, profile: p })
  // same metro: the city, a suburb the table places near it, the other side of the river
  for (const home of ['Cincinnati, OH', 'Cincinnati', "Cincinnati Children's, Cincinnati OH", 'Mason, OH', 'Blue Ash, OH', 'Covington, KY', 'Florence, KY', 'US-OH-Cincinnati']) assert.deepEqual(pen(home), { points: 0, note: '', tier: 'home' }, home)
  // elsewhere in the state, a neighbouring metro, another state: the same small fixed amount, with the why
  assert.deepEqual(pen('Columbus, OH'), { points: 0.3, note: '0.3 off for Columbus vs Cincinnati', tier: 'away' })
  assert.deepEqual(pen('Main Campus, Columbus, OH'), { points: 0.3, note: '0.3 off for Columbus vs Cincinnati', tier: 'away' })
  assert.equal(pen('Dayton, OH').points, 0.3)
  assert.deepEqual(pen('Grand Rapids, MI'), { points: 0.3, note: '0.3 off for Grand Rapids vs Cincinnati', tier: 'away' })
  assert.equal(pen('Carmel, IN').note, '0.3 off for Carmel vs Cincinnati')
  assert.equal(pen('Chicago, IL').points, 0.3)
  // a multi-site role is measured at its nearest site
  assert.equal(pen('Columbus, OH; Cincinnati, OH').tier, 'home')
  // remote loses nothing, even when anchored elsewhere
  for (const r of ['Remote', 'Remote - Columbus, OH', 'Remote in Ohio']) assert.deepEqual(pen(r), { points: 0, note: '', tier: 'remote' }, r)
  // nothing to measure → nothing comes off
  for (const u of ['', '2 Locations', '8 Locations', 'Ohio', 'OH', 'West Chester, OH']) assert.deepEqual(pen(u), { points: 0, note: '', tier: 'unplaced' }, JSON.stringify(u))
  // a profile with no placeable location
  assert.deepEqual(pen('Columbus, OH', { location: '' }), { points: 0, note: '', tier: 'unplaced' })
  assert.deepEqual(pen('Columbus, OH', { location: 'Midwest' }), { points: 0, note: '', tier: 'unplaced' })
  // the size comes from the location weight: 0.15 → 0.3 (also the default), 0.2 → 0.4, capped at 0.5, 0 → off
  assert.equal(metroPenaltyPoints({}), 0.3)
  assert.equal(metroPenaltyPoints({ score_weights: { location: 0.2 } }), 0.4)
  assert.equal(metroPenaltyPoints({ score_weights: { location: 0.1 } }), 0.2)
  assert.equal(metroPenaltyPoints({ score_weights: { location: 0.9 } }), 0.5)
  assert.equal(metroPenaltyPoints({ score_weights: { location: 0 } }), 0)
  assert.deepEqual(pen('Columbus, OH', { location: 'Cincinnati, OH', score_weights: { location: 0 } }), { points: 0, note: '', tier: 'off' })
  assert.equal(pen('Columbus, OH', { location: 'Mason, OH', score_weights: { location: 0.2 } }).note, '0.4 off for Columbus vs Mason')
})

test('8a/1.70.0: buildVerdict takes the metro penalty off BEFORE the band is read — the saved band follows, the note says why, rawScore stays the model number', () => {
  const profile = { location: 'Cincinnati, OH', score_weights: { location: 0.15 } }
  const reply = (r) => JSON.stringify({ required: { candidate_meets_all: true }, ...ALL(r), recommendation: 'Strong hire.' })
  const run = (text, location) => buildVerdict({ text, jd: '', gates: {}, decision: { screened: false }, profile, location })
  const home = run(reply('strong'), 'Cincinnati, OH')
  assert.deepEqual([home.score, home.band, home.rawScore, home.metroPenalty, home.recommendation], [5, 'apply', 5, 0, 'Strong hire.'])
  const away = run(reply('strong'), 'Main Campus, Columbus, OH')
  assert.deepEqual([away.score, away.band, away.rawScore, away.metroPenalty], [4.7, 'apply', 5, 0.3]) // a strong Apply stays an Apply
  assert.equal(away.recommendation, '0.3 off for Columbus vs Cincinnati. Strong hire.')
  assert.equal(away.metroNote, '0.3 off for Columbus vs Cincinnati')
  // a borderline Apply becomes Research — in the band, not just the number
  const edge = JSON.stringify({ required: { candidate_meets_all: true }, skills: { rating: 'strong' }, experience: { rating: 'good' }, level_fit: { rating: 'good' }, logistics: { rating: 'good' }, education: { rating: 'good' }, recommendation: 'ok' }) // 0.7625/0.9 × 5 = 4.24 → 4.2
  assert.deepEqual([run(edge, 'Cincinnati, OH').score, run(edge, 'Cincinnati, OH').band], [4.2, 'apply'])
  assert.deepEqual([run(edge, 'Grand Rapids, MI').score, run(edge, 'Grand Rapids, MI').band], [3.9, 'research'])
  // remote, unplaced and a missing location lose nothing; a clamp keeps its own reason
  for (const loc of ['Remote', '2 Locations', '', undefined]) assert.deepEqual([run(reply('strong'), loc).score, run(reply('strong'), loc).metroPenalty], [5, 0], String(loc))
  const clamped = buildVerdict({ text: JSON.stringify({ required: { candidate_meets_all: false, note: 'active PE license required' }, ...ALL('strong'), recommendation: 'x' }), jd: '', gates: {}, decision: { screened: false }, profile, location: 'Columbus, OH' })
  assert.equal(clamped.band, 'dont')
  assert.ok(!clamped.recommendation.includes('off for'))
  // the pipeline row records the adjusted score and band
  const rows = recordEval([], { url: 'u', score: away.score, band: away.band, recommendation: away.recommendation, source: 'engine' }, '2026-10-15')
  assert.deepEqual([rows[0].score, rows[0].band], [4.7, 'apply'])
})

test('workday: a posting with no locationsText reads its "City, ST" from bulletFields — never a req id or a label (1.70.0)', () => {
  assert.equal(locationFromBullets(['R225927', 'Scheduled Weekly Hours', 'Grand Rapids, MI']), 'Grand Rapids, MI')
  assert.equal(locationFromBullets(['JR-12345', 'Full time']), '')
  assert.equal(locationFromBullets(['2 Locations', 'R1']), '2 Locations')
  assert.equal(locationFromBullets(['Remote', 'R1']), 'Remote')
  assert.equal(locationFromBullets(undefined), '')
  const corewell = normalizeWorkday({ title: 'Agile Product Owner', externalPath: '/job/Grand-Rapids-MI/Agile-Product-Owner_R225927', bulletFields: ['Grand Rapids, MI', 'R225927', 'Scheduled Weekly Hours'] }, 'https://spectrumhealth.wd5.myworkdayjobs.com', 'CorewellHealthCareers', 'Corewell')
  assert.equal(corewell.location, 'Grand Rapids, MI')
  assert.equal(normalizeWorkday({ title: 'x', externalPath: '/job/a', locationsText: 'Indianapolis, IN', bulletFields: ['Columbus, OH'] }, 'https://a.wd5.myworkdayjobs.com', 'S', 'A').location, 'Indianapolis, IN') // locationsText still wins
})

test('1.71.0 eval keeps pay: a role scored with no prior prescreen gets its pay band; a blank pay never erases one', () => {
  const v = buildVerdict({ text: JSON.stringify({ required: { candidate_meets_all: true }, skills: { rating: 'strong' }, experience: { rating: 'good' }, level_fit: { rating: 'good' }, logistics: { rating: 'good' }, education: { rating: 'good' }, recommendation: 'Fits.' }), jd: 'The base salary range for this role is $140,000 - $166,000.', profile: { target_salary: 100000 } })
  assert.ok(v.ok && v.pay, 'buildVerdict computes pay')
  let rows = recordEval([], { url: 'u', score: v.score, band: v.band, recommendation: v.recommendation, pay: v.pay, source: 'engine' }, '2026-11-16')
  assert.equal(rows[0].pay, v.pay)
  rows = recordEval(rows, { url: 'u', score: v.score, band: v.band, recommendation: v.recommendation, pay: '', source: 'engine' }, '2026-11-17')
  assert.equal(rows[0].pay, v.pay, 're-eval with no pay keeps the stored band')
  assert.equal(parsePipeline(serializePipeline(rows))[0].pay, v.pay, 'round-trips through the TSV')
})

test('1.71.0 eval note is stored whole (up to 1,000 chars, whitespace flattened) — no more mid-word cut at 200', () => {
  const long = 'The candidate is a strong match on delivery and stakeholder work. '.repeat(5) + 'The primary barrier is the required 8+ years of PM tenure.\n\tApply only if that is flexible.'
  const v = buildVerdict({ text: JSON.stringify({ required: { candidate_meets_all: true }, skills: { rating: 'good' }, experience: { rating: 'good' }, level_fit: { rating: 'good' }, logistics: { rating: 'good' }, education: { rating: 'good' }, recommendation: long }), jd: 'x' })
  assert.ok(v.recommendation.endsWith('Apply only if that is flexible.'), v.recommendation.slice(-60))
  assert.ok(!/[\t\n]/.test(v.recommendation))
  const huge = buildVerdict({ text: JSON.stringify({ required: { candidate_meets_all: true }, recommendation: 'a'.repeat(5000) }), jd: 'x' })
  assert.equal(huge.recommendation.length, 1000)
})

test('1.71.0 an unparsed eval says why — empty, truncated at the cap, grammar call failed, or not JSON', () => {
  const cut = buildVerdict({ text: '{"required":{"candidate_meets_all":true},"skills":{"rating":"go', stop: 'length', jd: 'x' })
  assert.equal(cut.ok, false)
  assert.equal(cut.cause.kind, 'truncated')
  assert.equal(buildVerdict({ text: '', stop: 'stop', jd: 'x' }).cause.kind, 'empty')
  assert.equal(buildVerdict({ text: 'I think this candidate is great', stop: 'end_turn', jd: 'x' }).cause.kind, 'not_json')
  const g = unparsedCause({ text: 'prose', stop: 'stop', grammarError: 'local backend HTTP 400 — the request exceeds the available context size' })
  assert.deepEqual([g.kind, /context size/.test(g.detail)], ['no_grammar', true])
  assert.equal(unparsedCause({ text: '{"a":', stop: 'max_tokens' }).kind, 'truncated')
  for (const lang of ['en', 'es']) for (const k of ['empty', 'truncated', 'no_grammar', 'not_json']) assert.ok(getStrings(lang).eval.unparsed_cause[k], `${lang} eval.unparsed_cause.${k}`)
})

test('1.71.0 list flags split on commas AND spaces (PowerShell re-joins `entry,mid` as "entry mid"); --metro splits on ;', () => {
  assert.deepEqual(splitList('entry,mid'), ['entry', 'mid'])
  assert.deepEqual(splitList('entry mid'), ['entry', 'mid'])
  assert.deepEqual(splitList(' Midwest , northeast  west'), ['midwest', 'northeast', 'west'])
  assert.deepEqual(splitList(['entry', 'mid']), ['entry', 'mid'])
  assert.deepEqual(splitList(true), [])
  assert.deepEqual(splitList('Cincinnati, OH; Chicago, IL;New York, NY', { sep: ';', keepCase: true }), ['Cincinnati, OH', 'Chicago, IL', 'New York, NY'])
  assert.deepEqual(unknownTokens(['entry', 'bogus', 'MID'], ['entry', 'mid', 'senior']), ['bogus'])
})

test('1.71.0 init: unquoted `--levels entry mid` writes two levels; `--levels bogus` exits non-zero naming it and writes nothing', () => {
  const home = mkdtempSync(path.join(tmpdir(), 'jobdar-lvl-'))
  try {
    const env = { ...process.env, JOBDAR_HOME: home }
    const ok = spawnSync(process.execPath, [path.join(PKG_ROOT, 'bin', 'jobdar'), 'init', '--yes', '--levels', 'entry mid', '--region', 'midwest', '--inference', 'local'], { env, encoding: 'utf8' })
    assert.equal(ok.status, 0, ok.stderr)
    const prof = readFileSync(path.join(home, 'config', 'profile.yml'), 'utf8')
    assert.match(prof, /target_levels:\s*\n\s*- entry\n\s*- mid\n/)
    rmSync(path.join(home, 'config', 'profile.yml'))
    const bad = spawnSync(process.execPath, [path.join(PKG_ROOT, 'bin', 'jobdar'), 'init', '--yes', '--levels', 'bogus', '--region', 'midwest', '--inference', 'local'], { env, encoding: 'utf8' })
    assert.notEqual(bad.status, 0)
    assert.match(bad.stderr, /bogus/)
    assert.ok(!existsSync(path.join(home, 'config', 'profile.yml')), 'nothing written')
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})

test('1.71.0 degree gate reads the waiver to the end of the clause — a long field list no longer hides "(or equivalent experience)"', () => {
  const medpace = "We improve future project delivery. Qualifications Required: Bachelor's degree in Information Technology, Computer Science, Business Administration, or related field (or equivalent experience); 3+ years of experience managing IT or software development projects;"
  assert.equal(extractDegreeGate(medpace).gate, 'unclear')
  assert.equal(extractDegreeGate("Required: Bachelor's degree in Nursing. Equivalent experience is not accepted for licensure reasons and this sentence is long.").gate, 'yes', 'a waiver in a LATER sentence does not soften a hard requirement')
  assert.equal(extractDegreeGate("Bachelor's degree required; 5 years of experience. Equivalent experience considered for the travel requirement").gate, 'yes', 'clause ends at the semicolon')
  assert.equal(extractDegreeGate("Bachelor's degree or equivalent experience required").gate, 'unclear')
})

test('1.71.0 import keeps the levels the person saved — the résumé guess only fills an empty choice (entry+mid stayed "mid")', async () => {
  const home = mkdtempSync(path.join(tmpdir(), 'jobdar-imp-'))
  try {
    mkdirSync(path.join(home, 'config'), { recursive: true })
    writeFileSync(path.join(home, 'config', 'profile.yml'), 'language: en\ntarget_levels:\n  - entry\n  - mid\ninference: local\ninference_url: http://127.0.0.1:9\n')
    const cv = path.join(home, 'cv.txt')
    writeFileSync(cv, 'Pat Example\nCincinnati, OH\nSenior Program Manager, Acme, 2015 – Present\nLed delivery for 12 years.\n')
    const env = { ...process.env, JOBDAR_HOME: home }
    const run = () => spawnSync(process.execPath, [path.join(PKG_ROOT, 'bin', 'jobdar'), 'import', cv, '--write'], { env, encoding: 'utf8' })
    const r1 = run()
    assert.equal(r1.status, 0, r1.stderr + r1.stdout)
    const after1 = readFileSync(path.join(home, 'config', 'profile.yml'), 'utf8')
    assert.match(after1, /target_levels:\s*\n\s*- entry\n\s*- mid\n/)
    run()
    assert.equal(readFileSync(path.join(home, 'config', 'profile.yml'), 'utf8'), after1, 'second import changes nothing')
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})

test('1.71.0 "New York, NY" places (the table only knew "New York City"); "Rochester, New York" stays Rochester', () => {
  assert.deepEqual(placesIn('New York, NY').map((p) => p.st), ['NY'])
  assert.ok(nearestMetro('New York, NY', ['New York, NY']).km < 1)
  assert.equal(nearestMetro('NYC', ['New York, NY']).tier, 'near')
  assert.deepEqual(placesIn('Rochester, New York').map((p) => p.name), ['rochester'])
  assert.equal(nearestMetro('Rochester, New York', ['New York, NY']).tier, 'far')
  // each `;`-separated location has its own city slot (Datadog, Ramp: three-city run roles dropped before)
  assert.deepEqual(placesIn('Boston, Massachusetts, USA; New York, New York, USA').map((p) => p.name), ['boston', 'new york city'])
  assert.ok(locationMatches('Remote (US); Remote (Canada); San Francisco, CA; New York, NY (HQ); Toronto, ON', ['midwest'], { targetMetros: ['New York, NY'] }))
  assert.deepEqual(placesIn('Albany | New York').map((p) => p.name), ['albany'], '`|` does not open a new city slot')
  assert.equal(placeMetros(['Cincinnati, OH', 'Chicago, IL', 'New York, NY']).length, 3)
})

test('1.71.0 campus-only locations measure as the board\'s catalog metro; remote and real cities are left alone', () => {
  assert.equal(measuredLocation('Burnet Campus', 'Cincinnati, OH'), 'Cincinnati, OH (Burnet Campus)')
  assert.equal(measuredLocation('MOB - 3430 Burnet', 'Cincinnati, OH'), 'Cincinnati, OH (MOB - 3430 Burnet)')
  assert.equal(measuredLocation('NYP/Weill Cornell Medical Center', 'New York, NY'), 'New York, NY (NYP/Weill Cornell Medical Center)')
  assert.equal(measuredLocation('', 'Cincinnati, OH'), 'Cincinnati, OH')
  assert.equal(measuredLocation('Remote', 'Cincinnati, OH'), 'Remote')
  assert.equal(measuredLocation('Columbus, OH', 'Cincinnati, OH'), 'Columbus, OH', 'a real city keeps that city')
  assert.equal(measuredLocation('4 Locations', 'Cincinnati, OH'), '4 Locations', 'a multi-site posting is not "at" the home metro')
  assert.equal(measuredLocation('Burnet Campus', ''), 'Burnet Campus', 'own boards have no catalog metro')
  // the metro penalty: Burnet resolves to Cincinnati (home for a Cincinnati profile; away for Columbus); Remote never docked
  const cin = { location: 'Cincinnati, OH' }
  const cbus = { location: 'Columbus, OH' }
  assert.equal(metroPenalty({ location: measuredLocation('Burnet Campus', 'Cincinnati, OH'), profile: cin }).tier, 'home')
  assert.equal(metroPenalty({ location: measuredLocation('Burnet Campus', 'Cincinnati, OH'), profile: cbus }).tier, 'away')
  assert.equal(metroPenalty({ location: measuredLocation('Remote', 'Cincinnati, OH'), profile: cbus }).tier, 'remote')
  // filterByLocation stamps the board metro onto kept jobs and measures with it
  const f = filterByLocation([{ location: 'Liberty Campus', url: 'a' }, { location: 'Dallas, TX', url: 'b' }], ['midwest'], { fallbackMetro: 'Cincinnati, OH', targetMetros: ['Cincinnati, OH'] })
  assert.deepEqual(f.kept.map((j) => [j.url, j.metro, j.location]), [['a', 'Cincinnati, OH', 'Liberty Campus']])
  // scanned rows carry the metro column; legacy portals pick it up from the catalog by URL
  const rows = mergeScanned([], f.kept.map((j) => ({ ...j, company: 'CCHMC', title: 'PM' })), '2026-11-16')
  assert.equal(rows[0].metro, 'Cincinnati, OH')
  assert.deepEqual(withCatalogMetro([{ careers_url: 'https://X/a' }, { careers_url: 'https://y', metro: 'Mine, OH' }], [{ careers_url: 'https://x/a', metro: 'Cincinnati, OH' }]).map((p) => p.metro), ['Cincinnati, OH', 'Mine, OH'])
})

test('1.71.0 "N Locations" gives way to the job page\'s real list; a Chicago target takes no penalty on a multi-site role', () => {
  assert.equal(jobLocations({ location: 'Pittsburgh, PA', additionalLocations: ['Chicago, IL', 'Phoenix, AZ', { descriptor: 'Tampa, FL' }, 'Chicago, IL'] }), 'Pittsburgh, PA; Chicago, IL; Phoenix, AZ; Tampa, FL')
  assert.equal(jobLocations({ location: 'Cincinnati, OH' }), 'Cincinnati, OH')
  assert.ok(isVagueLocation('4 Locations') && isVagueLocation('') && !isVagueLocation('Chicago, IL'))
  let rows = mergeScanned([], [{ company: 'PNC', title: 'Program Manager III', url: 'u', location: '4 Locations' }], '2026-11-16')
  rows = recordEval(rows, { url: 'u', score: 4, band: 'apply', location: 'Pittsburgh, PA; Chicago, IL; Phoenix, AZ; Tampa, FL', source: 'engine' }, '2026-11-16')
  assert.equal(rows[0].location, 'Pittsburgh, PA; Chicago, IL; Phoenix, AZ; Tampa, FL')
  rows = recordEval(rows, { url: 'u', score: 4, band: 'apply', location: 'Somewhere Else, TX', source: 'engine' }, '2026-11-17')
  assert.equal(rows[0].location, 'Pittsburgh, PA; Chicago, IL; Phoenix, AZ; Tampa, FL', 'a placed location is never replaced')
  assert.equal(metroPenalty({ location: rows[0].location, profile: { location: 'Chicago, IL' } }).tier, 'home')
})

test('1.71.0 target_metros: boards near any target across regions, roles within 60 km of any target, nearest target for the penalty; empty = 1.70.0', () => {
  const T = ['Cincinnati, OH', 'Chicago, IL', 'New York, NY']
  const cat = [
    { company: 'Cin', careers_url: 'https://c', region: 'midwest', metro: 'Cincinnati, OH' },
    { company: 'Chi', careers_url: 'https://h', region: 'midwest', metro: 'Chicago, IL' },
    { company: 'Nyc', careers_url: 'https://n', region: 'northeast', metro: 'New York, NY' },
    { company: 'Cle', careers_url: 'https://l', region: 'midwest', metro: 'Cleveland, OH' },
    { company: 'Bos', careers_url: 'https://b', region: 'northeast', metro: 'Boston, MA' },
  ]
  assert.deepEqual(employersNearMetros(cat, T).map((e) => e.company), ['Cin', 'Chi', 'Nyc'])
  assert.deepEqual(portalsForScan([], cat, ['midwest'], T).map((p) => p.company), ['Cin', 'Chi', 'Nyc'])
  assert.deepEqual(portalsForScan([], cat, ['midwest'], []).map((p) => p.company), ['Cin', 'Chi', 'Cle'], 'empty metros = region selection exactly')
  assert.deepEqual(portalsForScan([], cat, ['midwest']), portalsForScan([], cat, ['midwest'], []))
  assert.equal(portalsForScan([], cat, ['midwest'], T)[0].metro, 'Cincinnati, OH', 'portals carry the catalog metro')
  const keep = (loc) => locationMatches(loc, ['midwest'], { targetMetros: T })
  assert.ok(keep('Jersey City, NJ') && keep('Evanston, IL') && keep('Covington, KY') && keep('Remote') && keep('4 Locations'))
  assert.ok(!keep('Cleveland, OH') && !keep('Boston, MA') && !keep('Rochester, New York'))
  assert.ok(keep('Pittsburgh, PA; Chicago, IL'), 'any listed city near any target')
  assert.ok(keep('Illinois') && !keep('Texas'), 'a bare state only if it holds a target')
  assert.ok(locationMatches('Boston, MA', ['northeast'], { targetMetros: [] }), 'empty targets fall back to regions')
  const prof = { location: 'Cincinnati, OH', target_metros: T }
  assert.equal(metroPenalty({ location: 'Chicago, IL', profile: prof }).tier, 'home')
  assert.equal(metroPenalty({ location: 'Brooklyn, NY', profile: prof }).tier, 'home')
  assert.equal(metroPenalty({ location: 'Cleveland, OH', profile: prof }).note, '0.3 off for Cleveland vs Cincinnati')
  assert.equal(metroPenalty({ location: 'Chicago, IL', profile: { location: 'Cincinnati, OH' } }).tier, 'away', 'no targets = 1.70.0')
  assert.deepEqual(targetMetrosOf({ target_metros: 'Cincinnati, OH; Chicago, IL' }), ['Cincinnati, OH', 'Chicago, IL'])
  assert.deepEqual(targetMetrosOf({}), [])
})

test('1.71.0 init --metros writes target_metros and seeds the boards near them; an unplaceable city is refused by name', () => {
  const home = mkdtempSync(path.join(tmpdir(), 'jobdar-metro-'))
  try {
    const env = { ...process.env, JOBDAR_HOME: home }
    const run = (metros) => spawnSync(process.execPath, [path.join(PKG_ROOT, 'bin', 'jobdar'), 'init', '--yes', '--levels', 'entry,mid', '--region', 'midwest', '--inference', 'local', '--metros', metros], { env, encoding: 'utf8' })
    const ok = run('Cincinnati, OH; Chicago, IL; New York, NY')
    assert.equal(ok.status, 0, ok.stderr)
    const prof = readFileSync(path.join(home, 'config', 'profile.yml'), 'utf8')
    assert.match(prof, /target_metros:\s*\n\s*- Cincinnati, OH\n\s*- Chicago, IL\n\s*- New York, NY\n/)
    const portals = readFileSync(path.join(home, 'config', 'portals.yml'), 'utf8')
    assert.match(portals, /metro: New York, NY/)
    assert.match(portals, /metro: Chicago, IL/)
    assert.doesNotMatch(portals, /metro: Cleveland, OH/)
    const bad = run('Cincinnati, OH; Atlantis, ZZ')
    assert.notEqual(bad.status, 0)
    assert.match(bad.stderr, /Atlantis/)
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})

test('1.71.0 workday fetchJob: a 429 on the job page is retried (5 s) and the job page lists every location', async () => {
  const realFetch = globalThis.fetch
  let calls = 0
  globalThis.fetch = async () => {
    calls++
    if (calls === 1) return { ok: false, status: 429, json: async () => ({}), text: async () => '' }
    return { ok: true, status: 200, json: async () => ({ jobPostingInfo: { title: 'Project Manager III, Linga', location: 'FL - Naples (34103)', additionalLocations: ['PA - Pittsburgh', 'TX - Dallas'], jobDescription: '<p>Lead projects.</p>' } }) }
  }
  try {
    const d = await workday.fetchJob('https://pnc.wd5.myworkdayjobs.com/External/job/FL---Naples-34103/Project-Manager-III--Linga_R233337-1')
    assert.equal(calls, 2)
    assert.equal(d.location, 'FL - Naples (34103); PA - Pittsburgh; TX - Dallas')
    assert.match(d.description, /Lead projects/)
  } finally {
    globalThis.fetch = realFetch
  }
})

test('1.71.0 Research cap: an Apply naming TWO or more unmet requirements is held at Research (note leads with them); one miss stays Apply', () => {
  // as real replies do, the note quotes the missed requirement (a years count never hard-clamps — 1.41.x)
  const j = (unmet, meets = !unmet.length) => JSON.stringify({ required: { candidate_meets_all: meets, unmet, note: unmet.join('; ') }, skills: { rating: 'strong' }, experience: { rating: 'strong' }, level_fit: { rating: 'strong' }, logistics: { rating: 'strong' }, education: { rating: 'strong' }, recommendation: 'Strong overlap with the delivery work.' })
  const none = buildVerdict({ text: j([]), jd: 'x' })
  assert.equal(none.band, 'apply')
  const one = buildVerdict({ text: j(['5–8 years of relevant business experience']), jd: 'x' })
  assert.deepEqual([one.band, one.capped], ['apply', false], 'one miss is fine')
  const two = buildVerdict({ text: j(['8+ years of PM tenure', 'payments industry experience']), jd: 'x' })
  assert.deepEqual([two.band, two.capped, two.score], ['research', true, 3.9])
  assert.match(two.recommendation, /^Research, not Apply — misses 2 stated requirements: “8\+ years of PM tenure”; “payments industry experience”\. Strong overlap/)
  assert.equal(two.rawScore, 5, 'rawScore stays the model number')
  // duplicates and blanks don't count; a missing list counts as none (never guessed from prose)
  assert.deepEqual(unmetRequirements({ required: { unmet: ['A', ' a ', '', null, 'B'] } }), ['A', 'B'])
  assert.deepEqual(unmetRequirements({ required: { candidate_meets_all: false, note: 'misses X and Y' } }), [])
  // never touches Research/Don't or a hard clamp
  assert.equal(researchCap({ score: 3.7, band: 'research', clamped: false, judgments: { required: { unmet: ['a', 'b', 'c'] } } }).band, 'research')
  assert.equal(researchCap({ score: 3.4, band: 'dont', clamped: true, judgments: { required: { unmet: ['a', 'b'] } } }).band, 'dont')
  // the schema REQUIRES the list (so grammar-constrained replies always carry it) and the prompt asks for it
  assert.deepEqual(EVAL_JSON_SCHEMA.schema.properties.required.required, ['candidate_meets_all', 'unmet'])
  assert.match(EVAL_SYSTEM, /"unmet":\[\]/)
  assert.ok(getStrings('en').eval.auto_capped && getStrings('es').eval.auto_capped)
})

// ── 1.72.0: Workday's human check, Workday's own job sitemap, the National Labor Exchange fallback ──
const humanCheck = (status = 429) => ({ ok: false, status, headers: { get: (k) => (String(k).toLowerCase() === 'cf-mitigated' ? 'challenge' : null) }, json: async () => ({}), text: async () => '<!DOCTYPE html><html>verify you are human</html>' })
const okJson = (body) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) })
const okText = (text) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => JSON.parse(text), text: async () => text })
const wdPage = (n, from = 0, total = n, facets) => ({ total, facets, jobPostings: Array.from({ length: n }, (_, i) => ({ title: `Role ${from + i}`, externalPath: `/job/Cincinnati-OH/Role-${from + i}_R${1000 + from + i}`, locationsText: 'Cincinnati, OH' })) })
const withFetch = async (impl, fn) => {
  const real = globalThis.fetch
  globalThis.fetch = impl
  try {
    return await fn()
  } finally {
    globalThis.fetch = real
  }
}
const rejection = (p) => p.then(() => null, (e) => e)

test('1.72.0 a Cloudflare human check is marked on the error and never retried; a plain 429 is not one', async () => {
  let calls = 0
  await withFetch(async () => { calls++; return humanCheck() }, async () => {
    const err = await rejection(workday.fetchJob('https://pnc.wd5.myworkdayjobs.com/External/job/PA---Pittsburgh/Project-Manager_R1'))
    assert.ok(isHumanCheck(err), 'marked')
    assert.equal(err.status, 429)
    assert.match(err.message, /^HTTP 429 for https:\/\/pnc\.wd5\.myworkdayjobs\.com\/.* \(the site asked for a human check\)$/)
    assert.equal(calls, 1, 'no back-off: waiting does not lift a human check')
  })
  assert.equal(isHumanCheck(new Error('HTTP 429 for https://x.wd5.myworkdayjobs.com/a')), false)
  // the scan says it in words, EN + ES
  assert.match(getT('en')('scan.human_check'), /human check/)
  assert.match(getT('es')('scan.human_check'), /verificación/)
  assert.ok(getT('en')('scan.via_nlx') && getT('es')('scan.via_nlx') && getT('en')('scan.blocked_partway') && getT('es')('scan.blocked_partway'))
})

test("1.72.0 a Workday board that asks for a human check: a person's scan reads the employer's Labor Exchange listing; the baseline never does", async () => {
  const portal = { company: 'OhioHealth', careers_url: 'https://ohiohealth.wd5.myworkdayjobs.com/OhioHealthJobs', nlx: 'https://ohiohealth.dejobs.org/' }
  const hit = resolveProvider(portal)
  assert.equal(hit.provider.id, 'workday')
  assert.equal(hit.match.nlx, portal.nlx)
  const seen = []
  const impl = async (url) => {
    seen.push(String(url))
    if (/myworkdayjobs\.com/.test(url)) return humanCheck()
    if (/\/sitemaps\/index\.xml$/.test(url)) return okText('<sitemapindex><sitemap><loc>https://ohiohealth.dejobs.org/sitemaps/jobs_1.xml</loc></sitemap></sitemapindex>')
    if (/\/sitemaps\/jobs_1\.xml$/.test(url)) return okText('<urlset><url><loc>https://ohiohealth.dejobs.org/columbus-oh/staff-rn-emergency-department/7D9077E7046746BF8416A75B8427450B/job/</loc></url></urlset>')
    throw new Error('unexpected request ' + url)
  }
  await withFetch(impl, async () => {
    const jobs = await workday.fetch(hit.match, {})
    assert.equal(jobs.via, 'nlx')
    assert.deepEqual(jobs.map((j) => [j.location, j.company]), [['Columbus, OH', 'OhioHealth']])
    assert.match(jobs[0].url, /^https:\/\/ohiohealth\.dejobs\.org\//)
    assert.equal(seen.filter((u) => /myworkdayjobs/.test(u)).length, 1, 'one Workday request, then the Exchange')
  })
  seen.length = 0
  await withFetch(impl, async () => {
    assert.ok(isHumanCheck(await rejection(workday.fetch(hit.match, { baseline: true }))), 'the public baseline never reads the Exchange')
    assert.equal(seen.length, 1)
  })
  await withFetch(impl, async () => {
    assert.ok(isHumanCheck(await rejection(workday.fetch({ ...hit.match, nlx: null }, {}))), 'no listing named: the human check is the answer')
  })
})

test('1.72.0 a human check part-way through a Workday listing keeps what was read and asks nothing more', async () => {
  const { match } = resolveProvider({ company: 'Fifth Third Bank', careers_url: 'https://fifththird.wd5.myworkdayjobs.com/53careers' })
  let calls = 0
  await withFetch(async () => { calls++; return calls === 1 ? okJson(wdPage(20, 0, 60)) : humanCheck() }, async () => {
    const jobs = await workday.fetch(match, {})
    assert.equal(jobs.length, 20)
    assert.equal(jobs.incomplete, true, 'absence proves nothing')
    assert.equal(jobs.blocked, true)
    assert.equal(calls, 2, 'no retry of the refused page')
  })
  // refused part-way with a Labor Exchange listing named: a person's scan takes the longer list (never both)
  const nlxMap = (n) => '<urlset>' + Array.from({ length: n }, (_, i) => `<url><loc>https://fifththird.dejobs.org/cincinnati-oh/banker-${i}/${String(i).padStart(32, 'A')}/job/</loc></url>`).join('') + '</urlset>'
  for (const [n, via, len] of [[25, 'nlx', 25], [3, undefined, 20]]) {
    let wd = 0
    const jobs = await withFetch(async (url) => {
      if (/myworkdayjobs/.test(url)) return ++wd === 1 ? okJson(wdPage(20, 0, 60)) : humanCheck()
      if (/index\.xml$/.test(url)) return okText('<sitemapindex><sitemap><loc>https://fifththird.dejobs.org/sitemaps/jobs_1.xml</loc></sitemap></sitemapindex>')
      return okText(nlxMap(n))
    }, () => workday.fetch({ ...match, nlx: 'https://fifththird.dejobs.org/' }, {}))
    assert.deepEqual([jobs.via, jobs.length], [via, len])
  }
  // a board read in partitions stops every partition still waiting at the first human check
  calls = 0
  const facets = [{ facetParameter: 'locations', values: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, count: 400, descriptor: id })) }]
  await withFetch(async () => { calls++; return calls <= 2 ? okJson(wdPage(20, 0, 2000, facets)) : humanCheck() }, async () => {
    const jobs = await workday.fetch(match, { partition: true, maxPages: 1250 })
    assert.equal(jobs.blocked, true)
    assert.equal(jobs.incomplete, true)
    assert.equal(jobs.length, 20)
    assert.ok(calls <= 4, `stopped at the first refusals (${calls} requests, 6 partitions)`)
  })
})

test("1.72.0 the baseline reads a Workday board from Workday's own job sitemap when it is the whole board — never trusts a short one", async () => {
  const { match } = resolveProvider({ company: "Lowe's", careers_url: 'https://lowes.wd5.myworkdayjobs.com/LWS_External_CS' })
  const map = '<?xml version="1.0"?><urlset>' +
    '<url><loc>https://lowes.wd5.myworkdayjobs.com/lws_external_cs/job/Hutto-TX-2670/Full-Time---Sales-Associate---Plumbing_JR-02709393</loc><xhtml:link rel="alternate" hreflang="en-US" href="https://lowes.wd5.myworkdayjobs.com/en-US/LWS_External_CS/job/x"/></url>' +
    '<url><loc>https://lowes.wd5.myworkdayjobs.com/LWS_External_CS/job/US-OH-Cincinnati/Store-Manager_JR-1</loc></url>' +
    '<url><loc>https://lowes.wd5.myworkdayjobs.com/LWS_External_CS/job/Remote/Data-Analyst--Pricing_JR-2</loc></url>' +
    '<url><loc>https://lowes.wd5.myworkdayjobs.com/LWS_External_CS/introduceYourself</loc></url></urlset>'
  const seen = []
  const run = (impl, ctx) => withFetch(async (url) => { seen.push(String(url)); return impl(String(url)) }, () => workday.fetch(match, { partition: true, sitemap: true, baseline: true, ...ctx }))
  const sitemapOk = (url) => (/siteMap\.xml$/.test(url) ? okText(map) : null)
  // the whole board in one request
  let jobs = await run((u) => sitemapOk(u) || humanCheck(), { expectCount: 3 })
  assert.equal(seen.length, 1)
  assert.equal(seen[0], 'https://lowes.wd5.myworkdayjobs.com/LWS_External_CS/siteMap.xml')
  assert.equal(jobs.fromSitemap, true)
  assert.equal(jobs.incomplete, undefined, 'a complete read — it may close postings')
  assert.deepEqual(jobs.map((j) => [j.title, j.location]), [['Full Time - Sales Associate - Plumbing', 'Hutto, TX 2670'], ['Store Manager', 'Cincinnati, OH'], ['Data Analyst Pricing', 'Remote']])
  assert.equal(jobs[0].url, 'https://lowes.wd5.myworkdayjobs.com/LWS_External_CS/job/Hutto-TX-2670/Full-Time---Sales-Associate---Plumbing_JR-02709393', "rebuilt with the catalog's site spelling = the listing's url")
  assert.equal(jobs[0].url, normalizeWorkday({ title: 'x', externalPath: '/job/Hutto-TX-2670/Full-Time---Sales-Associate---Plumbing_JR-02709393' }, 'https://lowes.wd5.myworkdayjobs.com', 'LWS_External_CS', "Lowe's").url)
  // a short sitemap (Trinity: 100 of ~6,700) → the listing is read; a complete listing wins outright
  seen.length = 0
  jobs = await run((u) => sitemapOk(u) || okJson(wdPage(2)), { expectCount: 6700 })
  assert.equal(seen.length, 2)
  assert.deepEqual(jobs.map((j) => j.title), ['Role 0', 'Role 1'])
  // …and when the listing asks for a human check, the short sitemap only ADDS (incomplete: closes nothing)
  jobs = await run((u) => sitemapOk(u) || humanCheck(), { expectCount: 6700 })
  assert.equal(jobs.length, 3)
  assert.deepEqual([jobs.incomplete, jobs.blocked, jobs.fromSitemap], [true, true, true])
  // no previous complete read to compare with → never taken as the whole board
  jobs = await run((u) => sitemapOk(u) || humanCheck(), { expectCount: 0 })
  assert.equal(jobs.incomplete, true)
  // a human check on the sitemap itself ends the board for the day: no listing request after it
  seen.length = 0
  assert.ok(isHumanCheck(await rejection(run(() => humanCheck(), { expectCount: 3 }))))
  assert.equal(seen.length, 1)
  // no sitemap (404) → the listing, as before
  seen.length = 0
  jobs = await run((u) => (/siteMap\.xml$/.test(u) ? { ok: false, status: 404, headers: { get: () => null }, text: async () => '' } : okJson(wdPage(1))), { expectCount: 3 })
  assert.deepEqual([seen.length, jobs.length, jobs.fromSitemap], [2, 1, undefined])
  // a person's scan (no ctx.sitemap) never asks for the sitemap
  seen.length = 0
  await withFetch(async (url) => { seen.push(String(url)); return okJson(wdPage(1)) }, () => workday.fetch(match, {}))
  assert.equal(seen.some((u) => /siteMap/.test(u)), false)
})

test('1.72.0 Workday sitemap slugs read back as titles and places; a listing read is topped up only when it stopped short', () => {
  assert.equal(titleFromSlug('Part-Time---Receiver-Stocker---Flexible_JR-02662339'), 'Part Time - Receiver Stocker - Flexible')
  assert.equal(titleFromSlug('Registered-Nurse%2C-ICU_R12345'), 'Registered Nurse, ICU')
  assert.equal(titleFromSlug('Data_Analyst'), 'Data_Analyst', 'an underscore word with no digits is not a requisition id')
  assert.equal(locationFromSlug('Hutto-TX-2670'), 'Hutto, TX 2670')
  assert.equal(locationFromSlug('Fort-Wayne-IN'), 'Fort Wayne, IN')
  assert.equal(locationFromSlug('US-OH-Cincinnati'), 'Cincinnati, OH')
  assert.equal(locationFromSlug('Alexandria-LA-XDT-3510'), 'Alexandria, LA XDT 3510')
  assert.equal(locationFromSlug('Remote'), 'Remote')
  assert.deepEqual(parseLocation(locationFromSlug('Hutto-TX-2670')).usStates, ['TX'])
  assert.equal(jobFromWorkdayUrl('https://x.wd5.myworkdayjobs.com/Other/job/A/B_R1', 'https://x.wd5.myworkdayjobs.com', 'Site', 'X'), null, "another site's job is not this board's")
  const full = [{ url: 'a' }, { url: 'b' }]
  assert.equal(withSitemapJobs(full, [{ url: 'c' }]), full, 'a complete listing read is the truth')
  const short = Object.assign([{ url: 'a' }], { incomplete: true, blocked: true, total: 2000 })
  const topped = withSitemapJobs(short, [{ url: 'a' }, { url: 'c' }])
  assert.deepEqual([topped.map((j) => j.url), topped.incomplete, topped.blocked, topped.total], [['a', 'c'], true, true, 2000])
  // a sitemap may close postings only when it lists the ones on record by the same URLs (75%+)
  const onRecord = new Set(['u1', 'u2', 'u3', 'u4'])
  assert.equal(sitemapMatchesRecord([{ url: 'u1' }, { url: 'u2' }, { url: 'u3' }, { url: 'new' }], onRecord), true)
  assert.equal(sitemapMatchesRecord([{ url: 'U1' }, { url: 'U2' }, { url: 'U3' }, { url: 'U4' }], onRecord), false, 'another URL spelling would close everything on record')
  assert.equal(sitemapMatchesRecord([{ url: 'u1' }], new Set()), false, 'nothing on record: nothing to vouch for it')
})

test('1.72.0 the catalog names a Labor Exchange listing for seven Workday employers, and it travels to every scan surface', () => {
  const withNlx = selectEmployers({ regions: ['nationwide'] }).filter((e) => e.nlx)
  assert.deepEqual(withNlx.map((e) => e.company).sort(), ['Banner Health', 'Highmark Health', 'M&T Bank', 'Mastercard', 'Ochsner Health', 'OhioHealth', 'Pfizer'])
  for (const e of withNlx) {
    assert.ok(parseWorkdayUrl(e.careers_url), `${e.company} is a Workday board`)
    assert.ok(dejobs.detect({ careers_url: e.nlx }), `${e.company} nlx is a Labor Exchange microsite`)
    assert.notEqual(e.baseline, false, 'the Workday board itself stays in the baseline')
    assert.equal(toPortals([e])[0].nlx, e.nlx)
    assert.equal(employersToPortals([e])[0].nlx, e.nlx)
  }
  // a portals.yml written before 1.72.0 gets the listing from the catalog by URL; a saved one is never overwritten
  const [old, mine] = withCatalogMetro([{ careers_url: 'https://ohiohealth.wd5.myworkdayjobs.com/OhioHealthJobs' }, { careers_url: 'https://y.wd1.myworkdayjobs.com/s', nlx: 'https://mine.dejobs.org/' }], [{ careers_url: 'https://ohiohealth.wd5.myworkdayjobs.com/OhioHealthJobs', nlx: 'https://ohiohealth.dejobs.org/', metro: 'Columbus, OH' }, { careers_url: 'https://y.wd1.myworkdayjobs.com/s', nlx: 'https://other.dejobs.org/' }])
  assert.deepEqual([old.nlx, old.metro, mine.nlx], ['https://ohiohealth.dejobs.org/', 'Columbus, OH', 'https://mine.dejobs.org/'])
})

// ── 1.73.0: years IN THE FIELD — code measures each résumé job, a separate question names which count ──
const CV173 = [
  '# Pat Doe',
  'IT administrator with more than five years in enterprise environments.',
  '## PROFESSIONAL EXPERIENCE',
  'IT Services Administrator | Hy-Tek  |  Apr 2025 – Present',
  'Led the Windows 11 migration across nine sites.',
  'Served as product owner for a .NET service.',
  'Systems Administrator | Matthews  |  May 2022 – Nov 2024',
  'Promoted from IT Service Technician',
  'Administered Windows Server and Active Directory.',
  'L1/L2 Site Support Specialist | P&G  |  Apr 2021 – May 2022',
  'Wrote troubleshooting procedures for 500+ users.',
  'PRODUCT & ENGINEERING PROJECTS',
  'Jobdar — job-search tool  |  2026 – Present',
  'EDUCATION & CERTIFICATIONS',
  'Computer Science Coursework — NKU, 2019 – 2021',
].join('\n')

test('1.73.0 résumé jobs are measured from their own dates, with their own lines; projects and education never count', () => {
  const jobs = resumeJobs(CV173, '2026-11-24')
  assert.deepEqual(jobs.map((j) => [j.n, j.title, formatMonths(j.months)]), [
    [1, 'IT Services Administrator | Hy-Tek', '1 yr 8 mo'],
    [2, 'Systems Administrator | Matthews', '2 yrs 7 mo'],
    [3, 'L1/L2 Site Support Specialist | P&G', '1 yr 2 mo'],
  ])
  assert.equal(jobs[0].details, 'Led the Windows 11 migration across nine sites. Served as product owner for a .NET service.')
  assert.equal(jobs[2].details, 'Wrote troubleshooting procedures for 500+ users.', 'a job’s lines stop at the next heading')
  assert.match(jobsBlock(jobs), /^1\. IT Services Administrator \| Hy-Tek — Apr 2025 to Nov 2026 \(1 yr 8 mo\)$/m)
  // overlaps merge (May 2022 is in both jobs 2 and 3), so a promotion or a hand-off month counts once
  assert.equal(fieldMonths(jobs, [2, 3]), 31 + 14 - 1)
  assert.equal(toYears(fieldMonths(jobs, [1])), 1.6)
  assert.deepEqual([toYears(36), toYears(35), toYears(0)], [3, 2.9, 0], 'rounded DOWN — never credited past the dates')
  // no work heading → every dated line outside projects/education; dates on their own line take the line above
  assert.deepEqual(resumeJobs('Analyst, Acme\nJan 2020 - Mar 2021\nEDUCATION\nBS, 2016 – 2020', '2026-11-24').map((j) => [j.title, j.months]), [['Analyst, Acme', 15]])
  // Spanish résumés: month names, "actualidad", the EXPERIENCIA heading; year-only ranges take mid-year
  assert.deepEqual(resumeJobs('EXPERIENCIA\nAnalista | Acme | ene 2020 – actualidad\nAuxiliar | Beta | 2017 - 2019', '2026-11-24').map((j) => j.months), [83, 24])
  // prose with years and numbers is not a job
  assert.deepEqual(resumeJobs('## EXPERIENCE\nCut install time 75% across 2019 users in Windows 10 to 11.', '2026-11-24'), [])
  assert.equal(jobsBlock([]), '')
})

test('1.73.0 the field question: the requirement line, the role, and each job with what was done there — asked only when it applies', () => {
  const jd = 'IT Project Manager\nLead projects across sites.\nRequirements:\n3+ years of experience managing IT or software development projects.\nBachelor’s degree.'
  const gates = { years: { years: 3, quote: '3+ years of experience' } }
  const jobs = resumeJobs(CV173, '2026-11-24')
  const u = buildFieldUser({ jd, gates, jobs })
  assert.match(u, /^REQUIREMENT: 3\+ years of experience managing IT or software development projects\n/)
  assert.match(u, /THE ROLE \(start of the posting\):\nIT Project Manager Lead projects/)
  assert.match(u, /1\. IT Services Administrator \| Hy-Tek — Apr 2025 to Nov 2026 \(1 yr 8 mo\)\n {3}What they did: Led the Windows 11 migration/)
  assert.doesNotMatch(u, /Jobdar — job-search tool|NKU/, 'projects and school are not offered as jobs')
  assert.equal(buildFieldUser({ jd, gates: {}, jobs }), null, 'no years ask → no question')
  assert.equal(buildFieldUser({ jd, gates, jobs: [] }), null, 'no dated jobs → no question')
  // the requirement line: from the ask to its line end, or to the next years ask on boards that flatten bullets
  assert.equal(yearsAskLine('Bachelor in X 5+ years of experience in IT 3+ years of experience in Azure', '5+ years of experience'), '5+ years of experience in IT')
  assert.equal(yearsAskLine('nothing here', '4 years experience'), '4 years experience')
  // the reply: work first, then numbers; junk numbers dropped; not-JSON → null (never read as "none count")
  assert.deepEqual(parseFieldReply('{"work":"managing IT projects","field_jobs":[1, "2", 9, 0]}', jobs), [1, 2])
  assert.deepEqual(parseFieldReply('{"work":"x","field_jobs":[]}', jobs), [])
  assert.equal(parseFieldReply('I think job 1', jobs), null)
  assert.equal(parseFieldReply('{"work":"x"}', jobs), null)
  assert.deepEqual(FIELD_JSON_SCHEMA.schema.required, ['work', 'field_jobs'])
  assert.match(FIELD_SYSTEM, /Projects and school are not jobs and never count/)
})

test('1.73.0 code sums the chosen jobs and holds experience to what the dates support — at most partial, never a cliff', () => {
  const jobs = resumeJobs(CV173, '2026-11-24')
  const gates = { years: { years: 3, quote: '3+ years of experience' } }
  const reply = (unmet = [], experience = 'strong') => JSON.stringify({ required: { candidate_meets_all: !unmet.length, unmet, note: unmet.join('; ') }, skills: { rating: 'strong' }, experience: { rating: experience }, level_fit: { rating: 'strong' }, logistics: { rating: 'strong' }, education: { rating: 'strong' }, recommendation: 'Led a nine-site migration.' })
  // the résumé claims "more than five years"; only job 1 was project work → 1.6 yrs vs 3+ → experience capped at partial
  const short = buildVerdict({ text: reply(), jd: 'x', gates, jobs, fieldJobs: [1] })
  assert.deepEqual(short.fieldYears, { years: 1.6, months: 20, asked: 3, short: true, jobs: [1] })
  assert.equal(short.judgments.experience.rating, 'partial')
  assert.equal(short.rawScore, 5, 'rawScore stays the model-only number')
  assert.equal(short.score, 4.3)
  assert.match(short.recommendation, /^1 yr 8 mo of this kind of work on the résumé vs 3\+ years asked\. Led a nine-site/)
  assert.deepEqual(short.unmet, ['3+ years of this kind of work (the résumé shows 1 yr 8 mo)'], 'code adds the years miss the model left out')
  // no job counts → still partial at most (the field question can be wrong; a years gap never cliffs a role)
  const zero = buildVerdict({ text: reply(), jd: 'x', gates, jobs, fieldJobs: [] })
  // 1.76.0: …but under half the years asked holds an Apply at Research (1.6 of 3 above is over half → Apply)
  assert.deepEqual([zero.fieldYears.years, zero.judgments.experience.rating, zero.score, zero.band, zero.capReason], [0, 'partial', 3.9, 'research', 'years'])
  assert.match(zero.recommendation, /^Research, not Apply — under half the years asked \(none of this kind of work on the résumé vs 3\+ years asked\)\. Led a nine-site/)
  assert.equal(buildVerdict({ text: reply([], 'weak'), jd: 'x', gates, jobs, fieldJobs: [1] }).judgments.experience.rating, 'weak', 'a lower model rating is never raised')
  // the model's own line for this ask is kept (not duplicated); a second miss → the Research cap
  const two = buildVerdict({ text: reply(['3+ years managing IT projects', 'payments industry experience']), jd: 'x', gates, jobs, fieldJobs: [1] })
  assert.deepEqual([two.band, two.capped, two.unmet], ['research', true, ['3+ years managing IT projects', 'payments industry experience']])
  // enough field years → the model's own miss for THIS ask is dropped (code owns the count); other misses,
  // and a different years ask ("7+ years of support"), stay
  const met = buildVerdict({ text: reply(['3+ years managing IT projects', '7+ years of user support', 'payments industry experience']), jd: 'x', gates, jobs, fieldJobs: [1, 2, 3] })
  assert.deepEqual([met.fieldYears.short, met.unmet, met.judgments.experience.rating], [false, ['7+ years of user support', 'payments industry experience'], 'strong'])
  assert.match(met.recommendation, /misses 2 stated requirements: “7\+ years of user support”; “payments industry experience”\. 5 yrs 4 mo of this kind of work on the résumé vs 3\+ years asked\./)
  assert.deepEqual([isYearsOnly('3+ years of PM experience'), isYearsOnly('2 years as a licensed RN'), isYearsOnly('PMP certification')], [true, false, false])
  // a hard clamp keeps its reason first and the measured figure rides after it
  const clamped = buildVerdict({ text: reply(['Bachelor’s degree in IT or Business']), jd: 'x', gates, jobs, fieldJobs: [1] })
  assert.equal(clamped.clamped, true)
  assert.match(clamped.recommendation, /^requirements: “Bachelor’s degree in IT or Business”\. 1 yr 8 mo of this kind of work on the résumé vs 3\+ years asked$/)
})

test('1.73.0 the field check stays out of the way: no years ask, no dated jobs, or no answer — and the eval prompt is unchanged', () => {
  const jobs = resumeJobs(CV173, '2026-11-24')
  const text = JSON.stringify({ required: { candidate_meets_all: true, unmet: [], note: '' }, skills: { rating: 'strong' }, experience: { rating: 'strong' }, level_fit: { rating: 'strong' }, logistics: { rating: 'strong' }, education: { rating: 'strong' }, recommendation: 'Fit.' })
  for (const [gates, js, picked] of [[{}, jobs, [1]], [{ years: { years: 3 } }, jobs, null], [{ years: { years: 3 } }, [], [1]]]) {
    const v = buildVerdict({ text, jd: 'x', gates, jobs: js, fieldJobs: picked })
    assert.deepEqual([v.fieldYears, v.score, v.recommendation], [null, 5, 'Fit.'])
  }
  // the benched eval prompt carries no trace of the field question (it is its own call)
  const { user, jobs: pj, fieldUser } = prepEval({ jd: 'Requires 3+ years of experience managing IT projects.', cv: CV173, profile: {}, today: '2026-11-24' })
  assert.equal(pj.length, 3)
  assert.match(fieldUser, /^REQUIREMENT: 3\+ years of experience managing IT projects/)
  assert.doesNotMatch(user + EVAL_SYSTEM + JSON.stringify(EVAL_JSON_SCHEMA), /field_jobs|RÉSUMÉ JOBS|What they did/)
})

test('1.73.0 evalRole asks the field question as its own call; a failed or garbled answer leaves the verdict as before and says so', async () => {
  const evalReply = JSON.stringify({ required: { candidate_meets_all: true, unmet: [], note: '' }, ...ALL('strong'), recommendation: 'strong match' })
  const serve = (fieldReply, { failField = false } = {}) => new Promise((resolve) => {
    const seen = []
    const server = http.createServer((req, res) => {
      let body = ''
      req.on('data', (c) => (body += c))
      req.on('end', () => {
        const j = JSON.parse(body || '{}')
        const isField = String(j.system || '').includes('checking a candidate’s work history')
        seen.push(isField ? 'field' : 'eval')
        if (isField && failField) { res.writeHead(500); res.end('boom'); return }
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ model: 'mock', content: [{ type: 'text', text: isField ? fieldReply : evalReply }], usage: { input_tokens: 10, output_tokens: 5 } }))
      })
    })
    server.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}`, seen, close: () => new Promise((r) => server.close(r)) }))
  })
  const jd = 'IT Project Manager. Requires 3+ years of experience managing IT projects.'
  const m = await serve('{"work":"managing IT projects","field_jobs":[1]}')
  const v = await evalRole({ active: { kind: 'local', protocol: 'messages', baseUrl: m.url }, jd, cv: CV173, profile: {}, today: '2026-11-24' })
  assert.deepEqual(m.seen, ['eval', 'field'])
  assert.deepEqual([v.score, v.fieldYears.years, v.judgments.experience.rating, v.fieldError], [4.3, 1.6, 'partial', undefined])
  await m.close()
  const bad = await serve('job one, I think')
  const vb = await evalRole({ active: { kind: 'local', protocol: 'messages', baseUrl: bad.url }, jd, cv: CV173, profile: {}, today: '2026-11-24' })
  assert.deepEqual([vb.score, vb.fieldYears], [5, null])
  assert.match(vb.fieldError, /^field question: reply was not the expected JSON/)
  await bad.close()
  const down = await serve('', { failField: true })
  const vd = await evalRole({ active: { kind: 'local', protocol: 'messages', baseUrl: down.url }, jd, cv: CV173, profile: {}, today: '2026-11-24' })
  assert.deepEqual([vd.ok, vd.score, vd.fieldYears], [true, 5, null])
  assert.match(vd.fieldError, /^field question: /)
  await down.close()
  // no years ask → one call only
  const one = await serve('{"work":"x","field_jobs":[]}')
  await evalRole({ active: { kind: 'local', protocol: 'messages', baseUrl: one.url }, jd: 'IT Project Manager. Lead projects.', cv: CV173, profile: {}, today: '2026-11-24' })
  assert.deepEqual(one.seen, ['eval'])
  await one.close()
})

// 1.74.0 — a degree ask the JD itself waives ("or equivalent experience") is not a missed requirement.
const JD174 = "Software Project Manager. Qualifications Required: Bachelor's degree in Information Technology, Computer Science, Business Administration, or related field (or equivalent experience); 3+ years of experience managing IT or software development projects; Strong understanding of SDLC."
const reply174 = (required) => JSON.stringify({
  required,
  skills: { rating: 'good', evidence: '' }, experience: { rating: 'partial', evidence: '' }, level_fit: { rating: 'good', evidence: '' },
  logistics: { rating: 'strong', evidence: '' }, education: { rating: 'partial', evidence: '' }, recommendation: 'Worth a look.',
})
test('1.74.0 prescreen marks a waived degree ask; a hard or unread one is not marked', () => {
  const g = extractDegreeGate(JD174)
  assert.deepEqual([g.gate, g.waived], ['unclear', true])
  assert.equal(extractDegreeGate('Bachelor’s degree required in CS.').waived, undefined)
  assert.equal(extractDegreeGate("Required: Bachelor's degree in Nursing. Equivalent experience is not accepted for licensure reasons and this sentence is long.").waived, undefined)
  assert.equal(extractDegreeGate('Bachelor’s degree in a related field preferred.').waived, undefined)
})
test('1.74.0 degree-only lines: the major, the BA, the waiver text — but not a line that also names experience or a license', () => {
  assert.equal(isDegreeOnly("Bachelor's degree in Information Technology, Computer Science, Business Administration, or related field"), true)
  assert.equal(isDegreeOnly('Candidate has a BA in Anthropology and CS coursework, but lacks the specific major required by the JD.'), true)
  assert.equal(isDegreeOnly('Bachelor of Science in Nursing (or equivalent experience)'), true)
  assert.equal(isDegreeOnly("Bachelor's degree and prior eClinical experience"), false)
  assert.equal(isDegreeOnly('Active RN license and a BSN'), false)
  assert.equal(isDegreeOnly('3+ years managing IT projects'), false)
  assert.equal(isDegreeOnly('Basic understanding of databases'), false)
})
test('1.74.0 a waived degree ask no longer clamps to Don’t; any other miss still does, and a hard degree ask is untouched', () => {
  const gates = extractGates(JD174)
  const failing = { candidate_meets_all: false, note: 'Candidate has a BA in Anthropology and CS coursework, but lacks the specific major required by the JD.' }
  // the Medpace shape: degree + years listed, model says fails → was Don't (3.4c); now unclamped, degree line gone
  const v = buildVerdict({ text: reply174({ ...failing, unmet: ["Bachelor's degree in Information Technology, Computer Science, Business Administration, or related field", '3+ years of experience managing IT or software development projects'] }), jd: JD174, gates })
  assert.equal(v.clamped, false)
  assert.equal(v.degreeWaived, true)
  assert.deepEqual(v.unmet, ['3+ years of experience managing IT or software development projects'])
  assert.match(v.recommendation, /^the posting accepts equivalent experience in place of its degree ask\. Worth a look\./)
  // no unmet list, a degree-only note → passes too
  const n = buildVerdict({ text: reply174({ ...failing, unmet: [] }), jd: JD174, gates })
  assert.equal(n.clamped, false)
  // another real miss alongside the degree → the degree line still drops; 1.76.0: a domain miss is one unmet
  // requirement, not a hard gate (only degree/license/cert/clearance clamp) — so no clamp, one miss stays put
  const o = buildVerdict({ text: reply174({ candidate_meets_all: false, note: 'Lacks eClinical/eCOA experience.', unmet: ["Bachelor's degree in IT or related field", 'prior eClinical/eCOA project experience'] }), jd: JD174, gates })
  assert.equal(o.clamped, false)
  assert.equal(o.capped, false)
  assert.deepEqual(o.unmet, ['prior eClinical/eCOA project experience'])
  // a hard degree ask (no waiver) → exactly as before
  const hardJd = "Required: Bachelor's degree in Nursing. Equivalent experience is not accepted for licensure reasons and this sentence is long."
  const h = buildVerdict({ text: reply174({ ...failing, unmet: ["Bachelor's degree in Nursing"] }), jd: hardJd, gates: extractGates(hardJd) })
  assert.deepEqual([h.clamped, h.degreeWaived, h.unmet], [true, false, ["Bachelor's degree in Nursing"]])
  // a model that already says the candidate meets everything → nothing to change
  const ok = degreeWaiverCheck({ judgments: JSON.parse(reply174({ candidate_meets_all: true, note: '', unmet: [] })), gates })
  assert.equal(ok.applied, false)
})

// ── 1.75.0: Jobdar's purpose is the jobs a person is likely to be interviewed for ──
test('1.75.0 the eval prompt asks how likely an interview is, read as the screener would; the note says so; "fit" framing is gone', () => {
  assert.match(EVAL_SYSTEM, /^You are Jobdar, judging how likely a candidate .* is to be invited to interview for ONE job: read the résumé against the JD the way the employer’s screener would\./)
  assert.match(EVAL_SYSTEM, /In "recommendation", say in one or two sentences whether an interview is likely and what decides it\. Reply with ONLY this JSON object/)
  assert.doesNotMatch(EVAL_SYSTEM, /how well ONE job fits|Judge ONLY fit/)
  // the rest of the benched prompt is untouched: criteria, strictness, requirements list, template
  for (const kept of ['"level_fit" = the role’s seniority', 'Be strict at BOTH ends', 'never ones it calls preferred', '"recommendation":""}\nNever invent experience']) assert.ok(EVAL_SYSTEM.includes(kept), kept)
  assert.ok(evalSystemFor(true).startsWith(EVAL_SYSTEM) && evalSystemFor(true).includes('TRANSFERABLE-SKILLS MODE'))
})

test('1.75.0 the unmet list is capped at 6 in the grammar (a repeating list can no longer run a reply past the token cap)', () => {
  const unmet = EVAL_JSON_SCHEMA.schema.properties.required.properties.unmet
  assert.deepEqual(unmet, { type: 'array', items: { type: 'string' }, maxItems: 6 })
  assert.ok(unmet.maxItems >= RESEARCH_CAP_MIN_UNMET, 'the cap can never hide the misses the Research cap counts')
  // a parsed reply that somehow carries more (a backend without the grammar) is still read whole
  assert.equal(unmetRequirements({ required: { unmet: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] } }).length, 7)
})

// ── 1.76.0: five defects from a live Covington search + three scoring calls (Sam, 2026-11-30) ──
const JD176 = "Required Education Bachelor's Degree. Nine (9) years of relevant work experience and/or other specialized training can be used in lieu of education requirements. Required Experience Five (5) years of relevant experience."
test('1.76.0 a waiver in the NEXT sentence ("…can be used in lieu of education requirements") marks the degree ask waived; a negated one does not', () => {
  const g = extractDegreeGate(JD176)
  assert.deepEqual([g.gate, g.waived], ['unclear', true])
  assert.match(g.quote, /Bachelor.s Degree\. Nine \(9\) years/)
  assert.equal(extractDegreeGate("Bachelor's Degree in Computer Science. Eight (8) years of relevant work experience may substitute for the degree requirement.").waived, true)
  assert.equal(extractDegreeGate("Bachelor's degree in Nursing required. Experience cannot be used in lieu of the degree.").waived, undefined)
  assert.equal(extractDegreeGate("Bachelor's degree in Nursing required. Equivalent experience is not accepted.").waived, undefined)
  // a following sentence about something else never softens it
  assert.equal(extractDegreeGate("Bachelor's degree required. Training is provided in lieu of a signing bonus.").gate, 'yes')
  // the prompt's degree line is unchanged (a louder waiver wording was benched live on both UC roles and moved nothing)
  assert.match(buildEvalUser({ jd: JD176, cv: 'x', gates: extractGates(JD176) }), /- Degree requirement: unclear\n/)
})

test('1.76.0 the substitution line is never an unmet requirement — the UC shape no longer counts it against a degree holder', () => {
  assert.equal(isSubstitutionLine('Nine (9) years of relevant work experience and/or other specialized training can be used in lieu of education requirements'), true)
  assert.equal(isSubstitutionLine('Five (5) years of relevant experience'), false)
  const text = JSON.stringify({ required: { candidate_meets_all: false, note: 'Lacks the nine years.', unmet: ['Nine (9) years of relevant work experience and/or other specialized training can be used in lieu of education requirements', 'Five (5) years of relevant experience'] }, skills: { rating: 'good' }, experience: { rating: 'partial' }, level_fit: { rating: 'good' }, logistics: { rating: 'strong' }, education: { rating: 'strong' }, recommendation: 'Possible.' })
  const v = buildVerdict({ text, jd: JD176, gates: extractGates(JD176) })
  assert.deepEqual(v.unmet, ['Five (5) years of relevant experience'])
  assert.equal(v.clamped, false)
})

test('1.76.0 only a missing degree, license, certification or clearance forces Don’t — a tool or domain miss is one unmet requirement', () => {
  const J = (unmet, note = '') => ({ required: { candidate_meets_all: false, unmet, note } })
  assert.equal(hardRequirementMissed({ judgments: J(['Experience with Slate CRM']) }), false)
  assert.equal(hardRequirementMissed({ judgments: J(['Active Secret clearance']) }), true)
  assert.equal(hardRequirementMissed({ judgments: J(['PMP certification']) }), true)
  assert.equal(hardRequirementMissed({ judgments: J(["Bachelor's degree in Accounting"]) }), true)
  assert.equal(hardRequirementMissed({ judgments: J(["Bachelor's degree in Accounting"]), profile: { tuning_profile: 'no_degree' } }), false)
  // the note mentions what the candidate HOLDS — read only when there's no list
  assert.equal(hardRequirementMissed({ judgments: J(['Salesforce administration'], 'Has a bachelor’s degree but lacks Salesforce.') }), false)
  // NKU's shape: one tool → no clamp, stays Apply; two misses → Research
  const reply = (unmet) => JSON.stringify({ required: { candidate_meets_all: false, unmet, note: unmet.join('; ') }, skills: { rating: 'strong' }, experience: { rating: 'strong' }, level_fit: { rating: 'strong' }, logistics: { rating: 'strong' }, education: { rating: 'strong' }, recommendation: 'Likely.' })
  const one = buildVerdict({ text: reply(['Experience with Slate CRM']), jd: 'x', gates: {} })
  assert.deepEqual([one.clamped, one.band], [false, 'apply'])
  const two = buildVerdict({ text: reply(['Experience with Slate CRM', 'Bilingual Spanish']), jd: 'x', gates: {} })
  assert.deepEqual([two.clamped, two.band, two.capReason], [false, 'research', 'unmet'])
  const lic = buildVerdict({ text: reply(['Kentucky teaching license']), jd: 'x', gates: {} })
  assert.deepEqual([lic.clamped, lic.band], [true, 'dont'])
})

test('1.76.0 under half the years asked holds an Apply at Research; half or more stays Apply; a Research or clamped verdict is untouched', () => {
  const j = { required: { unmet: [] } }
  const cap = (years, asked, score = 4.3, b = 'apply', clamped = false) => researchCap({ score, band: b, clamped, judgments: j, field: { applied: true, years, asked } })
  assert.deepEqual([cap(0, 2).band, cap(0, 2).score, cap(0, 2).reason], ['research', 3.9, 'years'])
  assert.equal(cap(0.9, 2).band, 'research')
  assert.equal(cap(1, 2).band, 'apply') // exactly half → Apply
  assert.equal(cap(0, 2, 3.7, 'research').capped, false)
  assert.equal(cap(0, 2, 3.0, 'dont', true).capped, false)
  assert.equal(researchCap({ score: 4.3, band: 'apply', clamped: false, judgments: j, field: null }).capped, false) // no measured years → no cap
})

test('1.76.0 "Highland Heights, Ky" is Kentucky (title-case state codes in the state slot), not Ohio near Cleveland', () => {
  assert.equal(upcaseStateCodes('Highland Heights, Ky'), 'Highland Heights, KY')
  assert.equal(upcaseStateCodes('Cincinnati, Oh 45221'), 'Cincinnati, OH 45221')
  assert.equal(upcaseStateCodes('Hybrid, In office'), 'Hybrid, In office') // not ending the segment → left alone
  assert.equal(upcaseStateCodes('Remote, Xy'), 'Remote, Xy') // not a state
  assert.deepEqual(parseLocation('Highland Heights, Ky').usStates, ['KY'])
  assert.deepEqual(placesIn('Highland Heights, Ky').map((p) => p.st), ['KY'])
  assert.equal(metroPenalty({ location: 'Highland Heights, Ky', profile: { location: 'Covington, KY' } }).points, 0)
})

test('1.76.0 commute_km: the person’s own city is measured with their commute limit; unset = the 60 km metro radius', () => {
  const p = { location: 'Covington, KY' }
  assert.equal(commuteRadiusKm(p), METRO_RADIUS_KM)
  assert.equal(commuteRadiusKm({ commute_km: 25 }), 25)
  assert.equal(commuteRadiusKm({ commute_km: 'x' }), METRO_RADIUS_KM)
  assert.equal(metroPenalty({ location: 'Mason, OH', profile: p }).points, 0) // 36 km — inside 60
  const m = metroPenalty({ location: 'Mason, OH', profile: { ...p, commute_km: 25 } })
  assert.equal(m.points, 0.3)
  assert.match(m.note, /^0\.3 off for Mason vs Covington — 36 km, past the 25 km commute limit$/)
  assert.equal(metroPenalty({ location: 'Fort Wright, KY', profile: { ...p, commute_km: 25 } }).points, 0)
  // a target metro keeps the metro radius (a place the person would work anywhere in)
  assert.equal(metroPenalty({ location: 'Mason, OH', profile: { ...p, commute_km: 25, target_metros: ['Cincinnati, OH'] } }).points, 0)
})

test('1.76.0 the eval prompt carries the measured distance — "same metro, no relocation" for Fort Wright; nothing for remote/unplaced', () => {
  const p = { location: 'Covington, KY' }
  assert.match(commuteSentence({ location: 'Fort Wright, KY', profile: p }), /^ The job is about 2 miles \(4 km\) from the candidate’s home, in the same metro area — a commute, no relocation needed\.$/)
  assert.match(commuteSentence({ location: 'Columbus, OH', profile: p }), /about 10\d miles .* outside the candidate’s metro area\./)
  assert.match(commuteSentence({ location: 'Mason, OH', profile: { ...p, commute_km: 25 } }), /beyond the candidate’s 16-mile commute limit/)
  assert.equal(commuteSentence({ location: 'Remote', profile: p }), '')
  assert.equal(commuteSentence({ location: '3 Locations', profile: p }), '')
  assert.equal(commuteSentence({ location: 'Fort Wright, KY', profile: {} }), '')
  assert.match(buildEvalUser({ jd: 'x', cv: 'y', profile: p, location: 'Fort Wright, KY' }), /Job location: Fort Wright, KY\. The job is about 2 miles/)
})

test('1.76.0 Workable: board + job URLs parse, the listing pages through nextPage, the JD joins description/requirements/benefits', async () => {
  assert.deepEqual(parseWorkableUrl('https://apply.workable.com/dean-dorton/j/6220b160fd/'), { account: 'dean-dorton', shortcode: '6220B160FD' })
  assert.deepEqual(parseWorkableUrl('https://apply.workable.com/dean-dorton/'), { account: 'dean-dorton', shortcode: null })
  assert.deepEqual(parseWorkableUrl('https://acme.workable.com/j/ABC123'), { account: 'acme', shortcode: 'ABC123' })
  assert.equal(parseWorkableUrl('https://apply.workable.com/api/v3/accounts/x/jobs'), null)
  assert.equal(parseWorkableUrl('https://example.com/j/1'), null)
  assert.ok(providerIds().includes('workable'))
  assert.equal(resolveProvider({ careers_url: 'https://apply.workable.com/dean-dorton/' }).provider.id, 'workable')
  assert.equal(workableLocationOf({ locations: [{ city: 'Fort Wright', region: 'Kentucky' }, { city: 'X', region: 'Y', hidden: true }] }), 'Fort Wright, Kentucky')
  assert.equal(workableLocationOf({ location: { city: 'Lexington', region: 'Kentucky' }, remote: true }), 'Remote — Lexington, Kentucky')
  assert.match(workableDescriptionOf({ description: '<p>Do things.</p>', requirements: '<ul><li>Excel</li></ul>', benefits: '<p>401k</p>' }), /^Do things\.\n\nRequirements: Excel\n\nBenefits: 401k$/)
  // pagination against a mock: two pages, then no token
  const realFetch = globalThis.fetch
  const bodies = []
  globalThis.fetch = async (url, init) => {
    bodies.push(JSON.parse(init.body))
    const page = bodies.length
    const results = page === 1 ? [{ shortcode: 'A1', title: 'One', location: { city: 'Fort Wright', region: 'Kentucky' }, published: '2026-11-20' }] : [{ shortcode: 'B2', title: 'Two', isInternal: false }, { shortcode: 'C3', title: 'Internal', isInternal: true }]
    return new Response(JSON.stringify({ results, nextPage: page === 1 ? 'tok' : null }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    const jobs = await workableProvider.fetch({ account: 'dean-dorton', company: 'Dean Dorton' })
    assert.deepEqual(jobs.map((j) => [j.title, j.url]), [['One', 'https://apply.workable.com/dean-dorton/j/A1/'], ['Two', 'https://apply.workable.com/dean-dorton/j/B2/']])
    assert.deepEqual(bodies, [{ query: '' }, { query: '', token: 'tok' }])
  } finally {
    globalThis.fetch = realFetch
  }
})

test('1.76.0 a link no provider owns is read from the page’s own JSON-LD, then microdata (UC’s SuccessFactors pages); chrome alone → null', async () => {
  const body = 'Serve as the systems liaison between the university and Digital Technology Solutions. '.repeat(4)
  const micro = `<html><body><nav>Sign in</nav><span itemprop="title">Business Systems Analyst Sr</span><span itemprop="description"><span><b>Job Overview</b></span> <p>${body}</p></span></body></html>`
  const d = parsePageJob(micro)
  assert.equal(d.title, 'Business Systems Analyst Sr')
  assert.match(d.description, /^Job Overview Serve as the systems liaison/)
  assert.doesNotMatch(d.description, /Sign in/)
  const ld = `<script type="application/ld+json">${JSON.stringify({ '@type': 'JobPosting', title: 'Analyst', description: '<p>Do the work.</p>', hiringOrganization: { name: 'Acme' }, jobLocation: { address: { addressLocality: 'Covington', addressRegion: 'KY' } } })}</script>`
  assert.deepEqual(parsePageJob(ld), { title: 'Analyst', location: 'Covington, KY', description: 'Do the work.', company: 'Acme' })
  assert.equal(parsePageJob('<html><meta itemprop="description" content="short"></html>'), null)
  // nested same-name tags close at the right place
  assert.deepEqual(extractMicrodata('<div itemprop="description"><div>a</div><div>b</div></div><div>after</div>', 'description'), ['<div>a</div><div>b</div>'])
  // the fetch: HTTPS only, pinned to the page's own host
  let seen
  const page = await fetchPageJob('https://jobs.uc.edu/job/x/104673-en_US', async (url, opts) => { seen = opts.hostAllowlist; return micro })
  assert.equal(page.title, 'Business Systems Analyst Sr')
  assert.ok(seen[0].test('jobs.uc.edu') && !seen[0].test('evil.example'))
  assert.equal(await fetchPageJob('http://jobs.uc.edu/job/x', async () => micro), null)
})

test('1.76.0 a job scored straight from its link gets a company — from the page, else from the link', () => {
  assert.equal(companyFromUrl('https://nku.wd1.myworkdayjobs.com/en-US/NKU/job/x'), 'nku')
  assert.equal(companyFromUrl('https://apply.workable.com/dean-dorton/j/ABC/'), 'dean-dorton')
  assert.equal(companyFromUrl('https://careers-medpace.icims.com/jobs/1/x'), 'medpace')
  assert.equal(companyFromUrl("https://uscareers-medpace.icims.com/jobs/13124/job"), "medpace")
  assert.equal(companyFromUrl('https://jobs.uc.edu/job/x'), 'uc')
  assert.equal(companyFromUrl('https://www.deandorton.com/careers'), 'deandorton')
  assert.equal(companyFromUrl('not a url'), '')
  const src = readFileSync(path.join(PKG_ROOT, 'lib/commands/eval.mjs'), 'utf8')
  assert.equal((src.match(/if \(!row\.role && d && d\.title\) row\.role = d\.title/g) || []).length, 2, 'both eval paths (live + batch) backfill the role')
  assert.equal((src.match(/row\.company = \(d && d\.company\) \|\| companyFromUrl\(row\.url\)/g) || []).length, 2, 'both eval paths backfill the company')
})

// 1.76.1: a résumé over a prompt's cap kept its first N characters, and Education comes last — the model
// was never shown the degree, said so, and 1.76.0's degree clamp forced Don't on a labeled-Apply role.
const LONG_CV = [
  '# Pat Example', '', '## Summary', 'Project lead with infrastructure ownership.', '',
  '## Experience', ...Array.from({ length: 80 }, (_, i) => `- Delivered rollout ${i + 1} across nine sites with vendors and stakeholders on schedule.`), '',
  '## Projects', '- Built a local LLM stack.', '',
  '## Education & Certifications', '- **Bachelor of Science in Biology** — State University · 2016 – 2020', '- Microsoft Azure Fundamentals (AZ-900)', '',
  '## Skills', 'Jira, Azure, Python',
].join('\n')

test('1.76.1 fitResume: a résumé over the cap keeps its Education section whole, in place, and stays under the cap', () => {
  assert.ok(LONG_CV.length > 6000)
  assert.ok(LONG_CV.indexOf('Bachelor of Science') > 6000, 'the fixture puts the degree past the old cut')
  const out = fitResume(LONG_CV, 6000)
  assert.ok(out.length <= 6000)
  assert.match(out, /Bachelor of Science in Biology/)
  assert.match(out, /AZ-900/)
  assert.ok(out.includes(RESUME_CUT_MARK), 'the cut is marked')
  assert.ok(out.indexOf(RESUME_CUT_MARK) < out.indexOf('## Education'), 'the cut falls in the experience, before Education')
  assert.ok(out.startsWith('# Pat Example\n\n## Summary'), 'the top of the résumé is untouched')
  // The triage's 1,500-character excerpt keeps it too.
  const small = fitResume(LONG_CV, 1500)
  assert.ok(small.length <= 1500)
  assert.match(small, /Bachelor of Science/)
})

test('1.76.1 fitResume: under the cap is byte-identical; no credential heading = the plain cut; ALL-CAPS and Spanish headings count', () => {
  const short = '# A\n\n## Education\n- BS Biology'
  assert.equal(fitResume(short, 6000), short)
  const noEdu = 'x'.repeat(7000)
  assert.equal(fitResume(noEdu, 6000), noEdu.slice(0, 6000))
  const caps = ['PROFESSIONAL EXPERIENCE', ...Array.from({ length: 60 }, () => '- ' + 'y'.repeat(120)), 'CERTIFICATIONS', '- CompTIA A+'].join('\n')
  assert.match(fitResume(caps, 4000), /CompTIA A\+/)
  const es = ['## Experiencia', ...Array.from({ length: 60 }, () => '- ' + 'z'.repeat(120)), '## Formación', '- Licenciatura en Administración'].join('\n')
  assert.match(fitResume(es, 4000), /Licenciatura en Administración/)
})

test('1.76.1 every prompt that carries the résumé fits it with fitResume (eval, triage, tailor, outreach) — no bare slice left', () => {
  const user = buildEvalUser({ jd: "Bachelor's degree required.", cv: LONG_CV, profile: {}, gates: {} })
  assert.match(user, /Bachelor of Science in Biology/)
  for (const [file, n] of [['lib/eval_engine.mjs', 2], ['lib/tailor.mjs', 1], ['lib/outreach_pure.mjs', 1]]) {
    const src = readFileSync(path.join(PKG_ROOT, file), 'utf8')
    assert.equal((src.match(/fitResume\(stripPII\(/g) || []).length, n, `${file} fits the résumé`)
    assert.ok(!/stripPII\(String\(cv[^)]*\), profile\)\.slice\(0,/.test(src) && !/String\(cv[^)]*\)\.slice\(0,/.test(src), `${file} has no bare résumé slice`)
  }
})

test('1.76.1 a years ask ending "in technology or related field" is a years count, not a missing degree — it never forces Don’t', () => {
  const unmet = ['Six or more years of experience in technology or related field.', 'Three years demonstrated proficiency in delivering outcomes/projects.']
  assert.equal(hardRequirementMissed({ judgments: { required: { candidate_meets_all: false, unmet } }, gates: {}, profile: {} }), false)
  const c = clampVerdict({ score: 4.3, judgments: { required: { candidate_meets_all: false, unmet, note: 'lacks the 6-year threshold' } }, gates: {}, profile: {} })
  assert.equal(c.clamped, false)
  // A degree still clamps, field words still count when the line is about the degree.
  assert.equal(namesDegree("Bachelor's degree in a related field"), true)
  assert.equal(namesDegree('Major in Life Sciences or a related field'), true)
  assert.equal(namesDegree('3+ years in a related field'), false)
  assert.equal(namesDegree('Bachelor’s degree and 3 years of experience'), true)
  assert.equal(hardRequirementMissed({ judgments: { required: { candidate_meets_all: false, unmet: ["Bachelor's degree in a related field"] } }, gates: {}, profile: {} }), true)
  assert.equal(hardRequirementMissed({ judgments: { required: { candidate_meets_all: false, unmet: ["Bachelor's degree in a related field"] } }, gates: {}, profile: { tuning_profile: 'no_degree' } }), false)
})

let passed = 0
let failed = 0
for (const { name, fn } of tests) {
  try {
    await fn()
    passed++
    console.log(`ok   ${name}`)
  } catch (err) {
    failed++
    console.log(`FAIL ${name}\n     ${err.message}`)
  }
}
console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed > 0 ? 1 : 0)
