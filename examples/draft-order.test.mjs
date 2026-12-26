// Offline examples for one record. Server revisions order complete snapshots.
// Save acknowledgements refer to an accepted request, with no server transforms.
// No network, autosave scheduler, cross-tab transport or persistence here.
import test from 'node:test'
import assert from 'node:assert/strict'

function form(initial) {
  let revision = initial.revision
  const base = { ...initial.fields }
  const local = { ...base }
  const changed = new Set()
  const conflicts = new Map()
  const edits = new Map()
  const version = field => edits.get(field) ?? 0

  return {
    type(field, value) {
      local[field] = value
      changed.add(field)
      if (conflicts.has(field)) {
        if (value === base[field]) conflicts.delete(field)
        else conflicts.set(field, { local: value, remote: base[field] })
      }
      edits.set(field, version(field) + 1)
    },
    value: field => local[field],
    conflict: field => conflicts.get(field),
    save() {
      if (conflicts.size) throw new Error('Resolve the field conflict before saving')
      return {
        ifRevision: revision,
        fields: Object.fromEntries([...changed].map(k => [k, local[k]])),
        versions: new Map(edits)
      }
    },
    receive(snapshot, acceptedRequest) {
      if (snapshot.id !== initial.id || snapshot.revision <= revision) return
      revision = snapshot.revision
      for (const [key, remote] of Object.entries(snapshot.fields)) {
        const ours = acceptedRequest && Object.hasOwn(acceptedRequest.fields, key)
        if (ours) {
          // A later local edit can be waiting while this request is in flight.
          if (acceptedRequest.versions.get(key) === version(key)) changed.delete(key)
          conflicts.delete(key)
        } else if (changed.has(key) && remote !== base[key] && local[key] !== remote) {
          conflicts.set(key, { local: local[key], remote })
        }
        if (!changed.has(key)) local[key] = remote
        if (local[key] === remote) conflicts.delete(key)
        base[key] = remote
      }
    }
  }
}

const start = { id: 'A', revision: 7, fields: { unit: '21A', color: 'red' } }

test('a stale poll cannot undo an accepted change after another field is edited', () => {
  const f = form(start)
  f.type('unit', '12A')
  const request = f.save()
  f.receive({ id: 'A', revision: 8, fields: { unit: '12A', color: 'red' } }, request)
  f.type('color', 'blue')
  f.receive(start)
  assert.equal(f.value('unit'), '12A')
  assert.deepEqual(f.save().fields, { color: 'blue' })
})

test('clearing the unit while the save is in flight survives its acknowledgement', () => {
  const f = form(start)
  f.type('unit', '12A')
  const request = f.save()
  f.type('unit', '')
  f.receive({ id: 'A', revision: 8, fields: { unit: '12A', color: 'red' } }, request)
  assert.equal(f.value('unit'), '')
  assert.equal(f.save().ifRevision, 8)
  assert.deepEqual(f.save().fields, { unit: '' })
})

test('two tabs can both call their edit number one', () => {
  const a = form(start)
  const b = form(start)
  a.type('unit', '12A')
  b.type('unit', '19B')
  assert.equal(a.save().versions.get('unit'), b.save().versions.get('unit'))
  // Tab B saves first. Its new server snapshot also changes an untouched field.
  a.receive({ id: 'A', revision: 8, fields: { unit: '19B', color: 'blue' } })
  assert.equal(a.value('unit'), '12A')
  assert.equal(a.value('color'), 'blue')
  assert.deepEqual(a.conflict('unit'), { local: '12A', remote: '19B' })
  assert.throws(() => a.save(), /conflict/)
  a.type('unit', '19B')
  assert.equal(a.conflict('unit'), undefined)
  assert.equal(a.save().fields.unit, '19B')
})

test('a late response for a different record cannot advance this record', () => {
  const f = form(start)
  f.receive({ id: 'B', revision: 99, fields: { unit: '33B', color: 'green' } })
  assert.equal(f.value('unit'), '21A')
  assert.equal(f.save().ifRevision, 7)
})
