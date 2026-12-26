'use strict'

const { appendFileSync } = require('node:fs')
const endpoint = 'https://safecli.org/api/v1/domain-journey'
const stages = [
  ['domain', 'Public DNS'],
  ['website', 'Website entry'],
  ['published-sign-in', 'Published sign-in route']
]
const owners = [
  'DNS administrator', 'Website administrator', 'Website hosting administrator',
  'Website TLS administrator', 'Sign-in service owner',
  'Website publisher and sign-in service owner', 'Sign-in service owner and TLS administrator'
]
const timingNotes = {
  before: 'The observation predates the deployment. Treat it as a baseline.',
  after: 'The observation follows the deployment. Confirm which revision served the page separately.',
  tied: 'Both timestamps fall in the same interval at the supplied precision. Order is uncertain.',
  unknown: 'Observation time missing or invalid. Deployment timing is inconclusive.',
  'not-compared': 'No deployment time supplied. This is a public observation only.'
}

class InputError extends Error {}

function hostname(raw) {
  const host = (raw || '').toLowerCase()
  const labels = host.split('.')
  const suffix = labels.at(-1)
  const reserved = ['localhost', 'local', 'localdomain', 'home', 'lan', 'internal',
    'invalid', 'example', 'test', 'onion', 'arpa', 'alt', 'corp', 'private', 'intranet']
  if (host.length > 253 || labels.length < 2 || /[^A-Za-z0-9.-]/.test(raw) ||
      !/^[a-z]{2,63}$/.test(suffix) || reserved.includes(suffix) ||
      labels.some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) {
    throw new InputError('Supply a public ASCII hostname you manage, without a URL, port or path.')
  }
  return host
}

// Reject missing time zones, calendar overflow and unknown offsets. Keep the
// stated precision so rounding the deployment time cannot manufacture an order.
function timestamp(value) {
  if (typeof value !== 'string' || value.length > 29) return null
  const match = /^([1-9]\d{3}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]))T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.(\d{1,3}))?(Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))$/.exec(value)
  if (!match || match[3] === '-00:00' || !new Date(match[1]).toISOString().startsWith(match[1])) return null
  const ms = Date.parse(value)
  if (!Number.isFinite(ms)) return null
  return { ms, iso: new Date(ms).toISOString(), precision: 10 ** (3 - (match[2]?.length || 0)) }
}

function compare(checked, deployed) {
  if (!checked) return 'unknown'
  if (!deployed) return 'not-compared'
  const interval = Math.max(checked.precision, deployed.precision)
  if (Math.floor(checked.ms / interval) === Math.floor(deployed.ms / interval)) return 'tied'
  return checked.ms < deployed.ms ? 'before' : 'after'
}

// Only fixed stage names and recognized roles reach the runner. Website text,
// API labels, evidence, URLs and instructions are never copied into outputs.
const known = (value, choices) => choices.includes(value) ? value : 'unknown'

function progress(rows) {
  let last = 'none'
  const result = (first, state) => ({
    'last-verified': last, 'first-open': first, 'first-open-state': state
  })
  if (!Array.isArray(rows) || !rows.length) return result('unknown', 'missing')
  for (const [index, [id, label]] of stages.entries()) {
    const row = rows[index]
    if (!row || row.id !== id) return result(label, 'missing')
    if (row.state !== 'verified') {
      return result(label, known(row.state, ['review', 'unconfirmed', 'action-needed', 'not-applicable']))
    }
    last = label
  }
  return rows.length === stages.length ? result('none', 'none') : result('unknown', 'unknown')
}

async function observe(request, body) {
  const response = await request(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(30_000),
    body: JSON.stringify(body)
  })
  if (response.status !== 200) {
    const retry = response.headers.get('retry-after')
    await response.body?.cancel()
    const hint = /^[1-9]\d{0,7}$/.test(retry) ? ' Wait at least ' + retry + ' seconds.' : ''
    throw new InputError('SafeCLI returned HTTP ' + response.status + '.' + hint)
  }
  if (!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) {
    await response.body?.cancel()
    throw new InputError('Expected a JSON report from SafeCLI.')
  }
  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > 512 * 1024) throw new InputError('The public report exceeded 512 KiB.')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function run(env, request = fetch, now = Date.now, append = appendFileSync) {
  const target = hostname(env.INPUT_HOSTNAME)
  const rawTime = env['INPUT_DEPLOYED-AT']
  const deployed = timestamp(rawTime)
  if (rawTime && (!deployed || deployed.ms > now())) {
    throw new InputError('Use a completed deployment time with seconds and a zone, such as 2026-12-26T14:35:00Z.')
  }
  const refresh = env.INPUT_REFRESH ?? 'false'
  if (!['true', 'false'].includes(refresh)) throw new InputError('refresh must be true or false.')
  if (!env.GITHUB_OUTPUT || !env.GITHUB_STEP_SUMMARY) throw new InputError('GitHub Actions output files are required.')

  const report = await observe(request, refresh === 'true' ? { target, refresh: true } : { target })
  if (report?.schemaVersion !== 1 || report.kind !== 'safecli-domain-journey' || report.host !== target) {
    throw new InputError('The report type, version or exact hostname did not match the request.')
  }
  const checked = timestamp(report.checkedAt)
  if (checked && checked.ms > now()) throw new InputError('Observation time is in the future. Check the runner clock.')
  const outputs = {
    timing: compare(checked, deployed),
    'checked-at': checked?.iso || 'unknown',
    source: known(report.history?.source, ['fresh', 'cache']),
    'recheck-after': timestamp(report.history?.recheckAfter)?.iso || 'unknown',
    status: known(report.status, ['reachable', 'action-needed', 'review', 'unconfirmed']),
    ...progress(report.stages),
    'next-owner': known(report.nextAction?.owner, owners)
  }

  const lines = Object.entries(outputs).map(([key, value]) => key + '=' + value)
  const open = outputs['first-open'] === 'none'
    ? 'All three public steps verified'
    : outputs['first-open'] + ' (' + outputs['first-open-state'] + ')'
  const summary = [
    '### Public website evidence for `' + target + '`', '',
    timingNotes[outputs.timing], '',
    '| Evidence | Result |', '| --- | --- |',
    '| Deployment (UTC) | ' + (deployed?.iso || 'Not supplied') + ' |',
    '| Observed (UTC) | ' + outputs['checked-at'] + ' |',
    '| Observation source | ' + outputs.source + ' |',
    '| Earliest recheck (UTC) | ' + outputs['recheck-after'] + ' |',
    '| Public status | ' + outputs.status + ' |',
    '| Last consecutive verified step | ' + outputs['last-verified'] + ' |',
    '| First open step | ' + open + ' |',
    '| Next owner | ' + outputs['next-owner'] + ' |', '',
    'A published sign-in route cannot establish account access. The release decision stays with the owner.', ''
  ]
  append(env.GITHUB_OUTPUT, lines.join('\n') + '\n', 'utf8')
  append(env.GITHUB_STEP_SUMMARY, summary.join('\n'), 'utf8')
}

function message(error) {
  if (error instanceof InputError) return error.message
  if (error?.name === 'TimeoutError') return 'SafeCLI did not complete within 30 seconds.'
  return 'Could not retrieve or record a valid public report. No automatic retry.'
}

if (require.main === module) {
  run(process.env).catch(error => {
    console.error(message(error))
    process.exitCode = 1
  })
}

module.exports = { run, message }
