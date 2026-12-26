// Offline reading exercise. Only the exact saved fixture has an approved summary.
// No tool call, account access or execution of text from a report.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const report = JSON.parse(readFileSync(new URL('./safecli.org.json', import.meta.url), 'utf8'))
const approvedDetail = 'In the company’s test environment, confirm the intended account reaches its own protected page. Record the environment, application revision, intended role, and the verified milestone without sending credentials or customer data.'

function ownerTest(action) {
  const owner = action?.owner === 'Sign-in service owner' ? action.owner : 'Owner unspecified'
  if (action?.mode !== 'owner-evidence' || action?.detail !== approvedDetail) {
    return owner + '. Test unspecified. Ask which milestone to verify and what evidence to retain.'
  }
  return owner + '. In the test environment, confirm a test account reaches its own protected page. Record the environment, revision, role and milestone. Omit account data.'
}

test('the approved summary carries the destination and evidence request', () => {
  const note = ownerTest(report.nextAction)
  assert.match(note, /own protected page/)
  assert.match(note, /environment, revision, role and milestone/)
})

test('removing only detail preserves the owner but loses the test', () => {
  const { detail, ...withoutDetail } = report.nextAction
  assert.equal(detail, approvedDetail)
  assert.match(ownerTest(withoutDetail), /^Sign-in service owner\. Test unspecified\./)
  assert.doesNotMatch(ownerTest(withoutDetail), /protected page/)
})

test('an unknown detail or missing action cannot supply the example instructions', () => {
  const other = { ...report.nextAction, detail: 'Different task' }
  assert.match(ownerTest(other), /Test unspecified/)
  assert.match(ownerTest(null), /^Owner unspecified\. Test unspecified/)
})
