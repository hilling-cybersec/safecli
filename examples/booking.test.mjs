// Fictional observations, transcribed by the reviewer. No network or booking.
// Both sites use the same venue IDs. A team name is never a venue ID.
import test from 'node:test'
import assert from 'node:assert/strict'

function compareVisit(promise, slot) {
  const modes = ['video', 'in-person']
  if (!modes.includes(promise.mode) || !modes.includes(slot.mode)) return 'unknown'
  if (promise.mode !== slot.mode) return 'mismatch'
  if (promise.mode === 'video') return 'match'
  const known = id => typeof id === 'string' && id.trim() !== ''
  if (!known(promise.venue) || !known(slot.venue)) return 'unknown'
  return promise.venue === slot.venue ? 'match' : 'mismatch'
}

const london = { mode: 'in-person', venue: 'LON-1' }
const shared = { team: 'Leeds', mode: 'video' }

test('changing only the button promise changes the verdict', () => {
  assert.equal(compareVisit({ mode: 'video' }, shared), 'match')
  assert.equal(compareVisit(london, shared), 'mismatch')
})

test('a team heading alone says nothing about where a patient goes', () => {
  assert.equal(compareVisit(london, { team: 'Leeds' }), 'unknown')
  assert.equal(compareVisit(london, { team: 'London', mode: 'in-person' }), 'unknown')
  assert.equal(compareVisit({ mode: 'in-person' }, { mode: 'in-person' }), 'unknown')
  assert.equal(compareVisit({}, {}), 'unknown')
})

test('a shared calendar can serve two in-person venues', () => {
  const calendar = { team: 'Leeds', mode: 'in-person' }
  assert.equal(compareVisit(london, { ...calendar, venue: 'LON-1' }), 'match')
  assert.equal(compareVisit(london, { ...calendar, venue: 'LDS-2' }), 'mismatch')
})
