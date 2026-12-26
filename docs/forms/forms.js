'use strict'

;(() => {
  const $ = id => document.getElementById(id)
  const type = { edit: '12A', label: 'Type 12A', title: 'You type 12A.', why: 'Both forms show the same apartment. A local edit is waiting to be saved.' }
  const send = { send: true, label: 'Send 12A', title: 'Autosave sends 12A against revision 7.', why: 'The request is in flight. It describes the edit at the moment of sending. No reply has arrived.' }
  const ack = { unit: '12A', revision: 8, ack: true, label: 'Receive 8', title: 'The server acknowledges 12A at revision 8.', why: 'The save covers the edit you sent. A new draft poll can still return older data.' }
  const cases = [
    [type, { revision: 7, unit: '21A', label: 'Load draft', title: 'The first draft arrives with 21A.',
      why: 'The left form lost the edit. Both values are three characters long. Compare the exact apartment and the next outgoing value.' }],
    [type, send, { edit: '', label: 'Clear field', title: 'You clear the field before the reply.',
      why: 'An empty string is now the newest edit. The request already in flight still says 12A.' },
    { ...ack, why: 'The reply acknowledges 12A. It cannot acknowledge a deletion made later. The right form keeps an explicit empty string for the next save.' }],
    [type, send, ack, { revision: 7, unit: '21A', label: 'Receive 7', title: 'An older poll returns revision 7.',
      why: 'Revision 8 already confirmed 12A. Restoring revision 7 would undo an accepted change. The right form ignores it and has no pending apartment edit.' }],
    [type, { revision: 8, unit: '19B', label: 'Tab B saves', title: 'Another tab saves 19B first.',
      why: 'Both tabs can call their first edit number one. The right form keeps your 12A and pauses the save because the server now says 19B.' },
    { edit: '19B', label: 'Choose 19B', title: 'You explicitly choose the other tab’s 19B.',
      why: 'The two values agree after a deliberate choice. This model includes your selection in the next edit against revision 8.' }]
  ]

  function replay(events, index, loading) {
    let visible = loading ? '' : '21A'
    let raw = visible
    let revision = loading ? 0 : 7
    let remote = visible
    let edited = false
    let conflict = false
    let edit = 0
    let sent = null
    for (const event of events.slice(0, index + 1)) {
      if (Object.hasOwn(event, 'edit')) {
        raw = visible = event.edit
        edited = true
        edit++
        if (visible === remote) conflict = false
      } else if (event.send) {
        sent = edit
      } else {
        raw = event.unit
        if (event.revision <= revision) continue
        if (event.ack) {
          if (sent === edit) edited = false
          sent = null
        } else if (revision && edited && event.unit !== remote && event.unit !== visible) {
          conflict = true
        }
        remote = event.unit
        revision = event.revision
        if (!edited) visible = remote
      }
    }
    const left = 'Next value ' + JSON.stringify(raw)
    const right = conflict ? 'Paused · server ' + remote
      : !edited ? 'No edit'
        : sent === edit ? '12A in flight'
          : 'Next value ' + JSON.stringify(visible)
    return { raw, visible, left, right }
  }

  const buttons = [...document.querySelectorAll('nav button')]
  let selected = 0
  let index = 0
  function display() {
    const events = cases[selected]
    const event = events[index]
    const state = replay(events, index, selected === 0)
    const done = index === events.length - 1
    $('prev').disabled = index === 0
    $('next').textContent = done ? 'Replay ↺' : events[index + 1].label + ' →'
    $('step').textContent = 'Event ' + (index + 1) + ' of ' + events.length
    $('event').textContent = event.title
    $('reason').textContent = event.why
    for (const [id, value] of [['raw', state.raw], ['kept', state.visible]]) {
      $(id).textContent = value || 'Empty'
      $(id).dataset.empty = String(value === '')
    }
    $('rawSave').textContent = state.left
    $('keptSave').textContent = state.right
    $('result').classList.toggle('different', state.raw !== state.visible)
    $('result').classList.remove('reveal')
    void $('result').offsetWidth
    $('result').classList.add('reveal')
    $('track').replaceChildren(...events.map((e, i) => {
      const item = document.createElement('li')
      item.textContent = (i + 1) + ' · ' + e.label
      if (i === index) item.setAttribute('aria-current', 'step')
      return item
    }))
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === selected)))
  }
  buttons.forEach((b, i) => b.addEventListener('click', () => {
    selected = i
    index = 0
    display()
  }))
  $('prev').addEventListener('click', () => { index = Math.max(0, index - 1); display() })
  $('next').addEventListener('click', () => { index = (index + 1) % cases[selected].length; display() })
  $('lab').hidden = false
  display()
})()
