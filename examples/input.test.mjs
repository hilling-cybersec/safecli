// Fictional form state. No browser, network requests or storage.
// Run with Node.js 20 or newer: node --test examples/input.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'

function unitField({ preserveEdits = true } = {}) {
  let value = ''
  let edited = false
  return {
    type(text) {
      edited = true
      value = text
    },
    draftArrived(savedUnit) {
      if (!preserveEdits || !edited) value = savedUnit
    },
    read() { return value }
  }
}

test('a length check misses the wrong apartment', () => {
  const field = unitField({ preserveEdits: false })
  field.type('12A')
  field.draftArrived('21A')
  assert.equal(field.read().length, '12A'.length)
  assert.equal(field.read(), '21A')
  assert.notEqual(field.read(), '12A')
})

test('early edit wins over a late draft', () => {
  const field = unitField()
  field.type('12A')
  field.draftArrived('21A')
  assert.equal(field.read(), '12A')
})

test('untouched fields can still restore a draft and accept a later edit', () => {
  const field = unitField()
  field.draftArrived('21A')
  assert.equal(field.read(), '21A')
  field.type('12A')
  assert.equal(field.read(), '12A')
})

test('an intentionally cleared field stays empty', () => {
  const field = unitField()
  field.type('12A')
  field.type('')
  field.draftArrived('21A')
  assert.equal(field.read(), '')
})
