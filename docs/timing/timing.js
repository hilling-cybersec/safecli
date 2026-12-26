(() => {
  'use strict'

  const $ = id => document.getElementById(id)
  // A fixed excerpt of examples/safecli.org.json keeps the page usable offline.
  const sample = {
    host: 'safecli.org',
    checkedAt: '2026-12-26T14:29:49.597Z',
    stages: [
      { label: 'Public DNS', state: 'verified' },
      { label: 'Website entry', state: 'verified' },
      { label: 'Published sign-in', state: 'review' }
    ]
  }
  const cases = {
    reset:   [131, 311, 'B', ''],
    cached:  [131, 551, 'B', ''],
    tie:     [0,   311, 'B', 'B'],
    unknown: [-109, 311, 'B', ''],
    wrong:   [-109, 311, 'B', 'A'],
    match:   [-109, 311, 'B', 'B']
  }
  let report = sample
  let cached = false
  const day = ms => new Date(ms).toISOString().slice(0, 10)
  const clock = ms => new Date(ms).toISOString().slice(11, 19)

  function duration(seconds) {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return [m && m + ' min', s && s + ' s'].filter(Boolean).join(' ') || '0 s'
  }

  function position(id, reference) {
    const slider = $(id)
    const offset = Number(slider.value)
    const moment = reference + offset * 1000
    const rollover = day(moment) !== day(reference)
    $(id + 'Clock').textContent = clock(moment) + (rollover ? (offset < 0 ? ' −1d' : ' +1d') : '')
    slider.setAttribute('aria-valuetext', day(moment) + ' ' + clock(moment) + ' UTC')
    slider.parentElement.style.setProperty('--distance', 'calc((50% - 12px) * ' + offset / 600 + ')')
    return rollover ? day(moment) + ' ' + clock(moment) : clock(moment)
  }

  // Never copy arbitrary stage labels, owner text or instructions into the handoff.
  function evidence(rows) {
    if (!rows?.length) return 'No public stage evidence supplied.'
    const names = ['Public DNS', 'Website entry', 'Published sign-in']
    const ids = ['domain', 'website', 'published-sign-in']
    const confirmed = ['', 'Public DNS was verified.', 'Public DNS and website entry were verified.',
      'Public DNS, website entry and the published sign-in route were verified. Account access remains untested.']
    for (const [i, name] of names.entries()) {
      const row = rows[i]
      const label = ['Public DNS', 'Website entry', 'The published sign-in route'][i]
      const prefix = confirmed[i] ? confirmed[i] + ' ' : ''
      if (!row || (row.id !== undefined ? row.id !== ids[i] : row.label !== name)) {
        return prefix + 'Evidence is missing for ' + ['public DNS', 'website entry', 'the published sign-in route'][i] + '.'
      }
      if (row.state === 'verified') continue
      if (row.state === 'review') return prefix + label + ' needed review.'
      if (row.state === 'not-applicable') return prefix + label + ' was marked not applicable.'
      if (row.state === 'action-needed') return prefix + label + ' needed action.'
      return prefix + label + ' was unconfirmed.'
    }
    return confirmed[3]
  }

  function result(delta, delay, expected, served) {
    if (delta > 0) {
      const reading = delay < delta ? 'The report was opened before the release too.'
        : cached ? 'The cached copy is ' + duration(delay) + ' old. Its timestamp still belongs to the original check.'
        : 'The observation was ' + duration(delay) + ' old when you opened the report. Only a new check can show what changed.'
      return ['before', 'Before deployment', duration(delta) + ' too early.', reading,
        'The check predates deployment. Ask the release owner to recheck after cooldown and record the serving build.']
    }
    if (delta === 0) {
      return ['tie', 'Same second', 'Order uncertain.',
        'Both clocks show the same second. Even matching build IDs cannot tell you which event came first.',
        'Use finer timestamps or a later check to establish the order.']
    }
    const tag = duration(-delta) + ' after deployment'
    if (!expected || !served) {
      return ['unknown', tag, 'Build unconfirmed.',
        'A later timestamp tells you when the check ran. It cannot identify which build served the request.',
        'Ask the release owner to compare the expected build with the one serving this hostname at observation time.']
    }
    if (expected !== served) {
      return ['wrong', tag, 'Different builds.',
        'The check followed deployment, but the supplied IDs differ. The intended build still needs a test.',
        'Ask the release owner to confirm the rollout on this host and retest the intended build.']
    }
    return ['match', tag, 'Build IDs match.',
      'The observation follows deployment and the supplied IDs agree. Only the recorded public steps are covered.',
      report === sample ? 'Ask the sign-in owner to test account access privately.'
        : 'Keep the build evidence with the report and request separate evidence for any unresolved steps.']
  }

  function render() {
    const at = Math.floor(Date.parse(report.checkedAt) / 1000) * 1000
    const deployment = position('deploy', at)
    const opened = position('open', at)
    $('host').textContent = report.host
    $('date').textContent = day(at) + ' · UTC'
    $('fixed').textContent = clock(at)
    $('copied').textContent = ''
    const ids = [$('expected'), $('served')]
    for (const input of ids) input.setAttribute('aria-invalid', String(!/^[a-zA-Z0-9._-]{0,24}$/.test(input.value)))
    const valid = ids.every(input => input.getAttribute('aria-invalid') === 'false')
    const [expected, served] = ids.map(input => input.value)
    const [state, tag, verdict, reason, next] = valid
      ? result(Number($('deploy').value), Number($('open').value), expected, served)
      : ['invalid', 'Check the build IDs', 'Invalid characters.', 'Use letters, digits, dots, hyphens or underscores. Leave unknown IDs blank.']
    document.querySelector('article').dataset.state = state
    $('tag').textContent = tag
    $('verdict').textContent = verdict
    $('reason').textContent = reason
    $('glance').textContent = tag + ' · ' + verdict
    $('copy').disabled = !valid
    const build = (expected ? 'Expected build ' + expected : 'No expected build supplied') +
      (served ? ', observed build ' + served + '.' : '. The observed build is unknown.')
    // The release decision must travel with a handoff copied out of this page.
    const boundary = {
      before: 'a release after ' + clock(at) + ' UTC or private account access',
      tie: 'which event came first or whether account access works',
      unknown: 'which build answered or whether account access works',
      wrong: 'whether build ' + expected + ' works or whether account access works',
      match: 'whether a test account can open its own protected page'
    }
    $('note').textContent = valid ? [
      (report === sample ? 'Example · ' : 'Draft · ') + report.host + ' · ' + day(at) + ' UTC',
      'Checked at ' + clock(at) + (cached ? ', cached copy opened at ' : ', report opened at ') + opened + '.',
      'Deployed at ' + deployment + '. ' + build,
      evidence(report.stages),
      'Cannot confirm — ' + boundary[state] + '.', next
    ].join('\n') : 'Correct the IDs to prepare the handoff.'
  }

  function select(id) {
    for (const key of Object.keys(cases)) $(key).setAttribute('aria-pressed', String(key === id))
  }

  function show(data, values, reuse) {
    report = data
    cached = reuse
    const imported = report !== sample
    $('exampleInfo').hidden = imported
    $('importInfo').hidden = !imported
    for (const id of Object.keys(cases)) $(id).hidden = imported && id !== 'reset'
    $('reset').textContent = imported ? 'Restore original example' : 'Original'
    const fields = ['deploy', 'open', 'expected', 'served']
    fields.forEach((id, i) => { $(id).value = values[i] })
    $('excerpt').value = ''
    $('importStatus').textContent = ''
    $('importer').open = false
    render()
  }

  function parseExcerpt(text) {
    if (text.length > 8192) return null
    let data
    try { data = JSON.parse(text) } catch { return null }
    if (!data || Object.keys(data).some(k => !['host', 'checkedAt', 'stages', 'nextAction', 'history'].includes(k))) return null
    const { host, checkedAt, stages } = data
    if (typeof host !== 'string' || host.length > 253 || /[^A-Za-z0-9.-]/.test(host) ||
        /\.(?:localhost|internal|local|test|invalid|example|onion|home|corp|private|lan|arpa)$/i.test(host) ||
        !/\.[a-z]{2,63}$/i.test(host) || host.split('.').some(part => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))) return null
    if (typeof checkedAt !== 'string' || checkedAt.endsWith('-00:00')) return null
    const date = /^(20\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]))T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))$/.exec(checkedAt)
    if (!date || day(Date.parse(date[1])) !== date[1] || !Number.isFinite(Date.parse(checkedAt))) return null
    if (stages !== undefined && (!Array.isArray(stages) || stages.length > 3)) return null
    return { host: host.toLowerCase(), checkedAt, stages, cached: data.history?.source === 'cache' }
  }

  for (const id of Object.keys(cases)) $(id).addEventListener('click', () => {
    select(id)
    show(sample, cases[id], id === 'cached')
  })
  for (const input of document.querySelectorAll('.console input')) input.addEventListener('input', () => {
    select(null)
    render()
  })
  $('load').addEventListener('click', () => {
    const data = parseExcerpt($('excerpt').value)
    if (!data) {
      $('importStatus').textContent = 'Use only host and checkedAt, plus optional stages, nextAction or history. Include seconds and Z or an offset. Years 2000–2099 only.'
      return
    }
    select(null)
    show(data, [0, 0, '', ''], data.cached)
    $('deploy').focus()
  })
  $('copy').addEventListener('click', async () => {
    const note = $('note').textContent
    try {
      await navigator.clipboard.writeText(note)
      if ($('note').textContent === note) $('copied').textContent = 'Handoff copied.'
    } catch {
      $('note').focus()
      window.getSelection().selectAllChildren($('note'))
      $('copied').textContent = 'Text selected. Use your device’s copy command.'
    }
  })
  show(sample, cases.reset, false)
  $('app').hidden = false
})()
