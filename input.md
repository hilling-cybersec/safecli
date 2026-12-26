# The three-character test that passes at the wrong address

<img src="images/apartment.png" width="465" alt="An illustrated envelope with TYPED 12A on one label and SAVED 21A on the other.">

A fictional form starts up with an address field already on screen. You type `12A`. When the page finishes loading, the field reads `21A`. Both values have three characters. Both look like apartment numbers.

A test that checks only length passes twice.

[Replay the form in your browser](https://hilling-cybersec.github.io/safecli/forms/). Choose **Deliberate clear**, send 12A and empty the field before the reply. Compare what is visible with what each version would send next. The replay runs locally with fictional values.

## Compare the same action at two times

Use a test form you own, with invented data. Stop before submitting. Keep any real address or personal account information out of the example.

| Run | When to type | Expected at the next step |
| --- | --- | --- |
| Early | As soon as the field is editable | The value still reads `12A` once startup finishes |
| Late | After the page has settled | The value still reads `12A` after leaving the field |
| Control | Repeat the early run with `21A` | The form preserves the new value too |

Use a fresh test form for each run. Agree in advance on acceptable formatting. A space between the number and letter might be intentional. Swapping digits changes the unit.

If only the early run changes the value, record when it changed and which version you tried. That narrows the next investigation. It does not establish which part of the page caused it.

## An empty field can be a deliberate edit

[Run four offline tests](examples/input.test.mjs) with Node.js 20 or newer.

```sh
node --test examples/input.test.mjs
```

This example models one form and one incoming draft. To reproduce the problem, the first test lets a late draft overwrite what the user just typed. The next tests give the current edit priority. Timing is controlled by the order of the two events, so there is no sleep or live site involved.

The fourth case is easy to miss. A visitor enters an apartment, then deliberately clears the field. A check like `if (!value)` now restores the old apartment. Tracking whether the visitor edited this field preserves their decision, including a decision to clear it. In a multi-record form, keep that state per field and reset it when switching records.

This model exercises the rule in isolation. A browser test still has to trigger the real input event, let the startup request finish and read the displayed value before submission.

## Add an autosave and a second tab

A [DEV reader](https://dev.to/ongyeollab/comment/41oc3) suggested checking the outgoing save as well as the visible field. The [four additional tests](examples/draft-order.test.mjs) isolate the ordering problem. Run them with `node --test examples/draft-order.test.mjs`.

1. A request sends 12A against server revision 7. Acknowledgement 8 arrives. A late poll for revision 7 must leave 12A alone, even after someone edits another field.
2. Change one thing. Clear the unit before acknowledgement 8 arrives. The screen and the next save must both contain the empty string. The request in flight only knew about the earlier edit.
3. Two tabs can each call their first edit number 1. Those local counters cannot tell which value wins. When an accepted server snapshot conflicts with an unsaved local edit, show both values and pause the save. An unrelated field can still update.
4. A response for record B cannot change the state of record A.

These examples assume one active record, complete server snapshots with increasing revisions, and accepted writes with unchanged values. A real service must enforce the expected revision on writes. A browser test should also inspect the outgoing request after the draft arrives. The model omits transport and storage.

## A small release note

> On the test form, typing 12A before startup finished left 21A on screen. The same input after startup stayed 12A. We stopped before submission. The form owner can reproduce both runs and compare the field after startup.

This exercise checks what the form displays. Persistent storage, delivery and the effect on customers are separate questions. A public hostname check cannot answer them.

[SafeCLI.org guide to first actions and input preservation](https://safecli.org/docs/proactive-telemetry?utm_source=github&utm_medium=exercise&utm_campaign=right_door) · [Try three other cases](https://hilling-cybersec.github.io/safecli/)
