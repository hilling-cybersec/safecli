// All requests, time and runner file writes are supplied by the fixture.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { run, message } from '../action/check.cjs'

const saved = JSON.parse(readFileSync(new URL('safecli.org.json', import.meta.url), 'utf8'))
const ids = ['domain', 'website', 'published-sign-in']
const report = {
  ...saved, schemaVersion: 1, kind: 'safecli-domain-journey', status: 'review',
  stages: saved.stages.map((step, i) => ({ ...step, id: ids[i] }))
}
const clock = () => Date.parse('2026-12-26T15:00:00Z')
const env = { INPUT_HOSTNAME: 'safecli.org', GITHUB_OUTPUT: 'outputs', GITHUB_STEP_SUMMARY: 'summary' }

async function example(changes = {}, inputs = {}) {
  const files = {}
  const calls = []
  await run({ ...env, ...inputs }, async (url, options) => {
    calls.push({ url, ...options })
    return Response.json({ ...report, ...changes })
  }, clock, (file, value) => { files[file] = (files[file] || '') + value })
  assert.equal(calls.length, 1)
  const values = Object.fromEntries(files.outputs.trimEnd().split('\n').map(pair => pair.split('=')))
  return { ...files, values, request: calls[0] }
}

test('one bounded public request, no credentials, redirects or deployment time in the payload', async () => {
  const { values, request, summary } = await example({}, {
    INPUT_HOSTNAME: 'SafeCLI.ORG', 'INPUT_DEPLOYED-AT': '2026-12-26T14:35:00Z'
  })
  assert.equal(request.url, 'https://safecli.org/api/v1/domain-journey')
  assert.equal(request.method, 'POST')
  assert.equal(request.redirect, 'error')
  assert.ok(request.signal instanceof AbortSignal)
  assert.deepEqual(request.headers, { 'Content-Type': 'application/json', Accept: 'application/json' })
  assert.deepEqual(JSON.parse(request.body), { target: 'safecli.org' })
  assert.deepEqual(values, {
    timing: 'before', 'checked-at': saved.checkedAt, status: 'review',
    source: 'unknown', 'recheck-after': 'unknown', 'last-verified': 'Website entry',
    'first-open': 'Published sign-in route', 'first-open-state': 'review',
    'next-owner': 'Sign-in service owner'
  })
  assert.match(summary, /predates the deployment/)
})

test('refresh is a boolean request and a cached result retains its own timestamp', async () => {
  const history = { source: 'cache', recheckAfter: '2026-12-26T14:30:49.597Z' }
  const { request, values } = await example({ history }, { INPUT_REFRESH: 'true' })
  assert.deepEqual(JSON.parse(request.body), { target: 'safecli.org', refresh: true })
  assert.equal(values.source, 'cache')
  assert.equal(values['checked-at'], report.checkedAt)
  assert.equal(values['recheck-after'], history.recheckAfter)
  assert.equal(values.timing, 'not-compared')
})

test('compare instants with offsets and treat ties at the coarser precision as uncertain', async () => {
  for (const [deployed, timing] of [
    ['2026-12-26T09:20:00-05:00', 'after'],
    ['2026-12-26T15:29:49+01:00', 'tied'],
    ['2026-12-26T14:29:49.5Z', 'tied'],
    ['2026-12-26T14:29:49.597Z', 'tied'],
    ['2026-12-26T14:29:49.598Z', 'before']
  ]) {
    const { values } = await example({}, { 'INPUT_DEPLOYED-AT': deployed })
    assert.equal(values.timing, timing)
  }
})

test('absent or invalid observation times cannot establish release timing', async () => {
  for (const checkedAt of [undefined, null, {}, '2026-02-30T14:29:49Z', '2026-12-26T14:29:49']) {
    const { values } = await example({ checkedAt }, { 'INPUT_DEPLOYED-AT': '2026-12-26T14:20:00Z' })
    assert.equal(values.timing, 'unknown')
    assert.equal(values['checked-at'], 'unknown')
  }
})

test('missing, skipped, out-of-order and partial stages cannot extend the verified sequence', async () => {
  const [dns, site] = report.stages
  for (const [rows, last, first, state] of [
    [undefined, 'none', 'unknown', 'missing'],
    [[], 'none', 'unknown', 'missing'],
    [[dns], 'Public DNS', 'Website entry', 'missing'],
    [[site, dns], 'none', 'Public DNS', 'missing'],
    [[{ ...dns, state: 'unconfirmed' }, site], 'none', 'Public DNS', 'unconfirmed'],
    [[dns, { ...site, state: 'not-applicable' }], 'Public DNS', 'Website entry', 'not-applicable'],
    [[dns, { ...site, state: 'action-needed' }], 'Public DNS', 'Website entry', 'action-needed']
  ]) {
    const { values } = await example({ stages: rows, status: 'reachable' })
    assert.deepEqual([values['last-verified'], values['first-open'], values['first-open-state']], [last, first, state])
  }
})

test('a verified published link says nothing about successful authentication', async () => {
  const { values, summary } = await example({
    stages: report.stages.map(step => ({ ...step, state: 'verified' })), status: 'reachable'
  })
  assert.equal(values['last-verified'], 'Published sign-in route')
  assert.equal(values['first-open'], 'none')
  assert.match(summary, /cannot establish account access/)
})

test('untrusted labels, states, roles, history and website text are withheld from both files', async () => {
  const noise = 'untrusted\nextra=value\r\n::notice::example | [link](https://example.com)'
  const { values, summary, outputs } = await example({
    status: noise, nextAction: { owner: noise, detail: noise },
    history: { source: noise, recheckAfter: noise },
    stages: [{ id: 'domain', label: noise, detail: noise, state: noise }]
  })
  assert.equal(values['first-open-state'], 'unknown')
  assert.equal(values['next-owner'], 'unknown')
  assert.equal(outputs.trim().split('\n').length, 9)
  assert.doesNotMatch(summary + outputs, /untrusted|extra=|::notice::|example\.com/)
})

test('reject bad input before requesting data', async () => {
  const hosts = ['', 'localhost', 'example.internal', 'mail.local', 'demo.test', '127.0.0.1',
    '[::1]', 'https://safecli.org', 'a@safecli.org', 'safecli.org:443', 'safecli.org/path',
    'safecli.org?q=1', 'safecli.org#notes', 'safecli.org\n', '-abc.org', 'a..org', 'a'.repeat(64) + '.org']
  const dates = ['2026-12-26', '2026-12-26T14:00:00', '2026-12-26T16:00:00Z', '2026-02-29T12:00:00Z',
    '2026-12-26T14:00:00-00:00', '2026-12-26T14:00:00+25:00']
  let calls = 0
  for (const change of [...hosts.map(INPUT_HOSTNAME => ({ INPUT_HOSTNAME })),
    ...dates.map(date => ({ 'INPUT_DEPLOYED-AT': date })), { INPUT_REFRESH: '1' }]) {
    await assert.rejects(run({ ...env, ...change }, () => { calls++ }, clock), /Supply|Use a completed|refresh/)
  }
  assert.equal(calls, 0)
})

test('withhold outputs for another hostname, a future observation or an unsupported report', async () => {
  for (const change of [{ host: 'www.safecli.org' }, { schemaVersion: 2 }, { kind: undefined },
    { checkedAt: '2026-12-26T15:00:00.001Z' }]) {
    await assert.rejects(example(change), /did not match|future/)
  }
})

test('HTTP failures, redirects, timeouts, wrong types and oversize bodies do not retry or echo response text', async () => {
  for (const [reply, reason] of [
    [() => new Response('untrusted', { status: 429, headers: { 'Retry-After': '60' } }), /429.*60 seconds/],
    [() => new Response('untrusted', { status: 503, headers: { 'Retry-After': 'untrusted' } }), /503/],
    [() => new Response('', { status: 302 }), /302/],
    [() => new Response('untrusted'), /Expected a JSON/],
    [() => new Response('untrusted', { headers: { 'Content-Type': 'application/json' } }), /valid public report/],
    [() => Response.json('x'.repeat(512 * 1024)), /512 KiB/],
    [() => { throw new DOMException('untrusted', 'TimeoutError') }, /30 seconds/],
    [() => { throw new Error('untrusted') }, /valid public report/]
  ]) {
    let requests = 0
    let writes = 0
    await assert.rejects(run(env, () => { requests++; return reply() }, clock, () => { writes++ }), error => {
      assert.match(message(error), reason)
      assert.doesNotMatch(message(error), /untrusted/)
      return true
    })
    assert.equal(requests, 1)
    assert.equal(writes, 0)
  }
})
