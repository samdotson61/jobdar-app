// Jobdar — Workable provider (1.76.0). Workable boards publish an unauthenticated public API — the same
// one their own job pages call:
//   list:    POST https://apply.workable.com/api/v3/accounts/{account}/jobs   body {"query":"","token":<nextPage>}
//            → { results: [{ shortcode, title, location, locations, remote, published, … }], nextPage }
//   detail:  GET  https://apply.workable.com/api/v2/accounts/{account}/jobs/{shortcode}
//            → { title, location, description, requirements, benefits }  (HTML)
//   account: GET  https://apply.workable.com/api/v1/accounts/{account}  → { name }
// Job pages live at apply.workable.com/{account}/j/{shortcode}/ (older boards: {account}.workable.com/j/…).
// Dean Dorton (Fort Wright, KY) is on Workable; before 1.76.0 `jobdar eval` on its link returned nothing.

import { fetchJson, postJson } from '../lib/http.mjs'
import { stripTags } from '../lib/html.mjs'

const API_HOST_ALLOWLIST = [/^apply\.workable\.com$/]
const MAX_PAGES = 20 // 20 × ~10 roles — far past any one employer's board; a runaway token can't loop forever

// { account, shortcode? } from a Workable board or job URL; null if the URL isn't Workable's.
export function parseWorkableUrl(raw) {
  let u
  try {
    u = new URL(raw)
  } catch {
    return null
  }
  const host = u.hostname.toLowerCase()
  const parts = u.pathname.split('/').filter(Boolean)
  let account = null
  let rest = parts
  if (host === 'apply.workable.com') {
    if (!parts[0] || parts[0] === 'api') return null
    account = parts[0]
    rest = parts.slice(1)
  } else {
    const m = host.match(/^([a-z0-9-]+)\.workable\.com$/)
    if (!m || ['apply', 'www', 'jobs', 'help', 'resources'].includes(m[1])) return null
    account = m[1]
  }
  const j = rest.indexOf('j')
  const shortcode = j !== -1 && rest[j + 1] ? rest[j + 1].toUpperCase() : null
  return { account: account.toLowerCase(), shortcode }
}

// "Fort Wright, Kentucky" from Workable's { city, region } (region is the full state name).
function placeOf(loc) {
  if (!loc || typeof loc !== 'object') return ''
  return [loc.city, loc.region || loc.country].filter(Boolean).join(', ')
}
export function locationOf(job) {
  if (!job) return ''
  const all = Array.isArray(job.locations) ? job.locations.filter((l) => l && !l.hidden).map(placeOf).filter(Boolean) : []
  const list = all.length ? [...new Set(all)] : [placeOf(job.location)].filter(Boolean)
  const where = list.join('; ')
  return job.remote || job.workplace === 'remote' ? (where ? `Remote — ${where}` : 'Remote') : where
}

export const jobUrlFor = (account, shortcode) => `https://apply.workable.com/${encodeURIComponent(account)}/j/${encodeURIComponent(shortcode)}/`

// The detail reply → one plain-text JD (description + requirements + benefits, in the page's order).
export function descriptionOf(data) {
  if (!data) return ''
  return [data.description, data.requirements ? `Requirements: ${data.requirements}` : '', data.benefits ? `Benefits: ${data.benefits}` : '']
    .filter(Boolean)
    .map((h) => stripTags(String(h).replace(/<\/(p|li|h\d|div)>|<br\s*\/?>/gi, '$& ')))
    .join('\n\n')
}

const workable = {
  id: 'workable',

  detect(portal) {
    const p = portal && parseWorkableUrl(portal.careers_url)
    if (!p) return null
    return { account: p.account, company: portal.company || p.account }
  },

  async fetch(match) {
    const url = `https://apply.workable.com/api/v3/accounts/${encodeURIComponent(match.account)}/jobs`
    const out = []
    let token
    for (let page = 0; page < MAX_PAGES; page++) {
      const data = await postJson(url, token ? { query: '', token } : { query: '' }, { hostAllowlist: API_HOST_ALLOWLIST })
      const results = Array.isArray(data && data.results) ? data.results : []
      for (const j of results) {
        if (!j || !j.shortcode || j.isInternal) continue
        out.push({ title: j.title || '', url: jobUrlFor(match.account, j.shortcode), company: match.company, location: locationOf(j), postedOn: j.published || null })
      }
      token = data && data.nextPage
      if (!token || !results.length) break
    }
    return out
  },

  // Eval-time: one role's full JD. Also names the employer (Desc.company) so a role scored straight from
  // its link isn't saved with a blank company.
  async fetchJob(jobUrl) {
    const p = parseWorkableUrl(jobUrl)
    if (!p || !p.shortcode) return null
    const base = `https://apply.workable.com/api`
    const data = await fetchJson(`${base}/v2/accounts/${encodeURIComponent(p.account)}/jobs/${encodeURIComponent(p.shortcode)}`, { hostAllowlist: API_HOST_ALLOWLIST })
    let company = ''
    try {
      const acct = await fetchJson(`${base}/v1/accounts/${encodeURIComponent(p.account)}`, { hostAllowlist: API_HOST_ALLOWLIST })
      company = (acct && acct.name) || ''
    } catch {
      company = '' // the employer's name is a nicety; the JD above is what the eval needs
    }
    return { title: (data && data.title) || '', location: locationOf(data), description: descriptionOf(data), company }
  },
}

export default workable
