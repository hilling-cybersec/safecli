// Synthetic pickup IDs. Run locally with node --test examples/pickup.test.mjs.
// Both values must identify branches in the same catalog, not provider store IDs.
import test from 'node:test'
import assert from 'node:assert/strict'

function comparePickup(expected, shown) {
  const known = id => typeof id === 'string' && id.trim().length > 0
  if (!known(expected) || !known(shown)) return 'unknown'
  return expected === shown ? 'match' : 'review'
}

test('one page can have three working buttons and three different results', () => {
  const buttons = [
    { provider: 'A', http: 200, expected: 'GLD-1', shown: 'GLD-1' },
    { provider: 'B', http: 200, expected: 'GLD-1', shown: 'GLD-2' },
    { provider: 'C', http: 200, expected: 'GLD-1', shown: null }
  ]
  assert.equal(buttons.every(b => b.http === 200), true)
  assert.deepEqual(buttons.map(b => comparePickup(b.expected, b.shown)),
    ['match', 'review', 'unknown'])
})

test('two missing IDs never prove a match', () => {
  assert.equal(comparePickup(null, null), 'unknown')
  assert.equal(comparePickup('', ''), 'unknown')
  assert.equal(comparePickup('  ', '  '), 'unknown')
  assert.equal(comparePickup(undefined, 'GLD-1'), 'unknown')
})

test('the same destination can be right for the neighboring branch', () => {
  const sharedDestination = 'GLD-2'
  assert.equal(comparePickup('GLD-1', sharedDestination), 'review')
  assert.equal(comparePickup('GLD-2', sharedDestination), 'match')
})
