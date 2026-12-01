// Jobdar — the PURE outreach logic (Phase 10 split): cadence rules, people-finder links,
// business-day math, draft lint, and the grounded model-drafting verb. No fs — the ledger I/O
// (readOutreach/appendOutreach) stays in lib/outreach.mjs, which re-exports this whole surface.
// Exported to the native/web apps via @jobdar/engine so on-device outreach runs the identical rules.

import { callBackend } from './inference.mjs'
import { stripPII, parseEvalJson } from './eval_engine.mjs'
import { fitResume } from './experience.mjs'
import { directiveBlock, fillSignature } from './tailor.mjs'

export const CADENCE = {
  maxContactsPerRole: 2, // people contacted per role — beyond this reads as pestering the company
  followupAfterBusinessDays: 5,
  maxFollowupsPerPerson: 1, // one polite nudge, then stop. Hard rule — no override flag exists.
}

// --- People-finder links (deterministic; the human does the browsing and choosing) ---

export function linkedinPeopleSearchUrl(keywords) {
  return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(keywords)}`
}

// "Senior Data Analyst II" → "Data Analyst" — strip level tokens so the hiring-manager search targets
// the function, not the rung.
export function baseRoleTitle(title) {
  return String(title || '')
    .replace(/\b(senior|junior|staff|lead|principal|entry[- ]level|associate|trainee|apprentice|intern|graduate|new grad)\b/gi, ' ')
    .replace(/\b(sr|jr)\.?(?=\s|$)/gi, ' ') // lookahead consumes the abbreviation's dot too
    .replace(/\b(i{1,3}|iv|v)\b\.?$/i, ' ')
    .replace(/[,–-]\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function peopleFinderLinks({ company, role }) {
  const base = baseRoleTitle(role)
  const links = [
    { kind: 'recruiters', url: linkedinPeopleSearchUrl(`"${company}" recruiter OR "talent acquisition"`) },
    { kind: 'hiring_manager', url: linkedinPeopleSearchUrl(`"${company}" ${base ? `"${base}" ` : ''}manager`) },
    { kind: 'company_people', url: linkedinPeopleSearchUrl(`"${company}"`) },
  ]
  return links
}

// --- Business-day math (Mon–Fri; no holiday table — a day late is politer than a day early) ---

export function businessDaysBetween(fromIso, toIso) {
  // Step in UTC so a calendar day is exactly 24h regardless of the machine's DST transitions — stepping
  // in local time over-counted by one across spring-forward week and fired a follow-up a day early.
  const parse = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN }
  const from = parse(fromIso)
  const to = parse(toIso)
  if (!(from < to)) return 0
  const DAY = 24 * 60 * 60 * 1000
  let count = 0
  for (let t = from + DAY; t <= to; t += DAY) {
    const day = new Date(t).getUTCDay()
    if (day !== 0 && day !== 6) count++
  }
  return count
}

export const OUTREACH_COLS = ['company', 'url', 'person', 'title', 'channel', 'kind', 'date', 'note']

// --- Cadence rules (pure: ledger rows in, verdicts out) ---

const samePerson = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()

// May the user contact ONE MORE person about this role? (cap + duplicate check)
export function canContact(entries, { url, person }) {
  const forRole = (entries || []).filter((e) => e.url === url && e.kind === 'contact')
  if (forRole.some((e) => samePerson(e.person, person))) {
    return { ok: false, reason: 'duplicate_person' }
  }
  if (forRole.length >= CADENCE.maxContactsPerRole) {
    return { ok: false, reason: 'role_cap', count: forRole.length }
  }
  return { ok: true }
}

// May the user follow up with this person about this role today?
export function canFollowup(entries, { url, person, today }) {
  const mine = (entries || []).filter((e) => e.url === url && samePerson(e.person, person))
  const contact = mine.find((e) => e.kind === 'contact')
  if (!contact) return { ok: false, reason: 'no_contact' }
  const followups = mine.filter((e) => e.kind === 'followup')
  if (followups.length >= CADENCE.maxFollowupsPerPerson) return { ok: false, reason: 'followed_up' } // hard stop
  const elapsed = businessDaysBetween(contact.date, today)
  if (elapsed < CADENCE.followupAfterBusinessDays) {
    return { ok: false, reason: 'too_soon', elapsed, needed: CADENCE.followupAfterBusinessDays }
  }
  return { ok: true, elapsed }
}

// Contacts whose ONE polite follow-up is ripe today (≥5 business days, none sent yet), plus the
// closed list (follow-up already sent → the thread is done; stop).
export function dueFollowups(entries, today) {
  const due = []
  const closed = []
  const contacts = (entries || []).filter((e) => e.kind === 'contact')
  for (const c of contacts) {
    const verdict = canFollowup(entries, { url: c.url, person: c.person, today })
    if (verdict.ok) due.push({ ...c, elapsed: verdict.elapsed })
    else if (verdict.reason === 'followed_up') closed.push(c)
  }
  return { due, closed }
}

// --- Draft lint (deterministic checks before any draft reaches a recipient) ---

export const LINKEDIN_NOTE_MAX = 300

export function lintDraft(text, { channel = 'linkedin', person = '', sender = '' } = {}) {
  const problems = []
  const body = String(text || '').trim()
  if (!body) problems.push({ kind: 'empty' })
  if (channel === 'linkedin' && body.length > LINKEDIN_NOTE_MAX) {
    problems.push({ kind: 'too_long', length: body.length, max: LINKEDIN_NOTE_MAX })
  }
  // Also catch the stripPII sentinels ([email]/[phone]/[url]) a small model might echo from the résumé.
  const placeholder = body.match(/\{[a-z0-9_ ]+\}|\[(?:name|company|role|email|phone|url)[^\]]*\]/i)
  if (placeholder) problems.push({ kind: 'placeholder', quote: placeholder[0] })
  if (person) {
    const first = String(person).trim().split(/\s+/)[0]
    if (first && !body.toLowerCase().includes(first.toLowerCase())) {
      problems.push({ kind: 'missing_name', person: first })
    }
  }
  // 1.64.0 (desktop drive-test): with no recipient named, a small model greeted the CANDIDATE by their own
  // name ("Hi Derek," from Derek) — and the note passed every check. The opening must never be the sender.
  const self = String(sender || '').trim().split(/\s+/)[0]
  const personFirst = String(person || '').trim().split(/\s+/)[0]
  if (self && self.length > 1 && self.toLowerCase() !== personFirst.toLowerCase()) {
    const opening = body.split(/[,\n!—–-]/)[0]
    if (new RegExp(`^(?:hi|hello|hey|dear|good (?:morning|afternoon))\\s+${self.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(opening.trim())) {
      problems.push({ kind: 'self_greeting', person: self })
    }
  }
  return { ok: problems.length === 0, problems }
}

// --- Model-drafted outreach (Phase 8f.2) — grounded, steerable, low-temp, gated through lintDraft ---
// Mirrors lib/tailor.mjs tailorRole: guaranteed-JSON on capable local backends so even a 2B stays
// GROUNDED (one real fit reason from the résumé + one ask), `directives` steer tone/length (never facts),
// temperature 0 so the same inputs reproduce the same note, and a deterministic lint pass guards what a
// human would send. Drafting is NOT sending — the cadence ledger is only touched by `--log`.

export const OUTREACH_SYSTEM =
  'You draft ONE short, professional outreach note from a job-seeker to a specific person at a company ' +
  'about a specific role, using ONLY facts in the candidate’s résumé — NEVER invent employers, titles, ' +
  'dates, skills, or metrics. The note MUST: address the recipient by their FIRST name; name the role and ' +
  'company; give exactly ONE concrete, real reason the candidate fits (from the résumé); make ONE clear, ' +
  'low-pressure ask (a brief chat, or to be pointed to the right person); stay warm, specific, and concise. ' +
  'No [placeholders]. Reply ONLY with the JSON {"message": "..."}.'

function outreachSystem(channel) {
  return OUTREACH_SYSTEM + (channel === 'linkedin' ? ` Keep the message under ${LINKEDIN_NOTE_MAX} characters (a LinkedIn connection note).` : '')
}

export function buildOutreachUser({ jd = '', cv = '', profile = {}, role = '', company = '', person = '', channel = 'linkedin' }) {
  return (
    `CHANNEL: ${channel}\nRECIPIENT: ${person || 'not named — open with "Hi there," and do NOT greet anyone by a name from the résumé (that is the sender)'}\n` +
    `ROLE: ${role || 'the role'}${company ? ' @ ' + company : ''}\n\n` +
    `JOB DESCRIPTION:\n${String(jd || '').slice(0, 3000)}\n\n` +
    `CANDIDATE RÉSUMÉ:\n${fitResume(stripPII(String(cv || ''), profile), 4000)}`
  )
}

export const OUTREACH_JSON_SCHEMA = {
  name: 'jobdar_outreach',
  schema: { type: 'object', additionalProperties: false, required: ['message'], properties: { message: { type: 'string' } } },
}

// Draft one grounded note. Returns { ok, message, lint, channel, person, model, usage } | { ok:false, ... }.
export async function draftOutreach({ active, jd = '', cv = '', profile = {}, role = '', company = '', person = '', channel = 'linkedin', directives = [], maxTokens = 400, timeoutMs = 120000 }) {
  const useJson = active && active.jsonEval && profile.eval_grammar !== false
  const rf = useJson ? { type: 'json_schema', json_schema: OUTREACH_JSON_SCHEMA } : null
  const user = buildOutreachUser({ jd, cv, profile, role, company, person, channel })
  const sys = outreachSystem(channel) + directiveBlock(directives)
  const call = (extra = '') => callBackend(active, { system: sys + extra, user, maxTokens, timeoutMs, responseFormat: rf, temperature: 0 })

  let res
  try { res = await call() }
  catch (e) {
    if (!rf) return { ok: false, error: e.message }
    try { res = await callBackend(active, { system: sys, user, maxTokens, timeoutMs, responseFormat: null, temperature: 0 }) } // degrade to /v1/messages
    catch (e2) { return { ok: false, error: e2.message } }
  }
  // fillSignature: if a small model leaves the candidate's own "[name]" in a sign-off (stripPII removed it
  // from the résumé), restore it before lint so the sender signature isn't false-flagged as a placeholder —
  // the recipient name + company/role are given in the prompt, so any leftover [name] is the sender's.
  const pick = (txt) => { const j = parseEvalJson(txt); return fillSignature((j && typeof j.message === 'string' ? j.message : String(txt || '')).trim(), profile.name) }
  let message = pick(res.text)
  if (!message) return { ok: false, raw: res.text, model: res.model }

  // Lint gate: one firmer retry if a deterministic check fails (too long / placeholder / missing name).
  const sender = profile.name || ''
  let lint = lintDraft(message, { channel, person, sender })
  if (!lint.ok) {
    const first = person ? String(person).trim().split(/\s+/)[0] : 'the recipient (open with "Hi there," — the candidate is the SENDER)'
    const fix = `\n\nYOUR LAST note failed checks (${lint.problems.map((p) => p.kind).join(', ')}). Rewrite it: ` +
      `address ${first} by first name; NO [placeholders]; ${channel === 'linkedin' ? `UNDER ${LINKEDIN_NOTE_MAX} characters; ` : ''}` +
      'exactly one real fit reason; exactly one ask.'
    try {
      const res2 = await call(fix)
      const m2 = pick(res2.text)
      const lint2 = lintDraft(m2, { channel, person, sender })
      if (m2 && (lint2.ok || lint2.problems.length < lint.problems.length)) { message = m2; lint = lint2; res = res2 }
    } catch { /* keep the first attempt */ }
  }
  return { ok: true, message, lint, channel, person, model: res.model, usage: res.usage || null, backend: active.kind }
}
