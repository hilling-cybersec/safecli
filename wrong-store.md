# HTTP 200. Wrong store.

<img width="460" src="images/field-receipt.png" alt="Illustrated receipt showing a 200 OK response, Glendale selected, and Gilroy opened.">

A visitor chose Glendale. The order button opened a real menu with prices and a familiar brand. The street address belonged to Gilroy.

The [SafeCLI.org field study](https://safecli.org/?utm_source=github&utm_medium=field_note&utm_campaign=right_door) on December 5, 2026 followed public links. All 279 location pages loaded after redirects. Five active marketplace links led to a different branch. A page can contain several links, so dividing five by 279 would give a misleading error rate.

No orders were placed. We did not measure lost sales. This is a historical observation, and the links may have changed.

## Run a two-minute check

Pick the location page your customers actually use. Before following the order button, write down the street address and the service promised by the button. Stop at the receiving menu.

| What you see | How to record it |
| --- | --- |
| Same service and street address | Destination matched. Fulfillment remains untested. |
| Same brand and a different address | Flag the difference. Ask whether the branches share a kitchen. |
| Only a delivery area | Mark the location unknown. Ask for a branch identifier. |
| A provider login screen | Record where the public check stopped. |

If two locations share one order link, compare both pages before editing either. A link can be correct for one of them. After an approved fix, reopen the original page and the neighboring one.

## Run a small regression test

In this fictional test all three menus return HTTP 200. A maps to the expected branch. B maps to the other branch in town. C shows no usable pickup identifier. What does the page-level check miss?

From a checkout, run the [offline fixture](examples/pickup.test.mjs) with Node.js 20 or later.

```sh
node --test examples/pickup.test.mjs
```

The test checks the three outcomes separately. It also catches an easy mistake in JavaScript. Two missing values compare equal with `null === null`, even though the test learned nothing about either location.

Only compare IDs from a shared branch catalog. If the provider uses a different naming system, ask for an approved mapping or compare the pickup address manually. Use a mismatch to open a review. A provider might route several storefronts through one kitchen.

## Give the result to a teammate

> Selected location ___ · Promised action ___ · Destination address ___ · Time ___ · Evidence still needed ___ · Owner ___

Use [SafeCLI.org](https://safecli.org/?utm_source=github&utm_medium=field_note&utm_campaign=right_door) to check the public website. The address comparison above is a separate manual check. The illustration represents the link handoff. It is not a purchase receipt.
