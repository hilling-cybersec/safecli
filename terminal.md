# A release comment from a public hostname

<img src="images/login.png" width="460" alt="A SafeCLI.org website check verified DNS and website entry and left sign-in for review.">

Replace `example.com` with a public hostname you manage. This request sends the hostname to SafeCLI. Leave paths, credentials and private data out.

```sh
curl -fsS https://safecli.org/api/v1/domain-journey \
  -H 'Content-Type: application/json' \
  --data '{"target":"example.com"}'
```

1. Compare `checkedAt` with the time of the change. A cached answer may predate the deploy.
2. Read each entry in `stages`. An HTTP 200 from the API can still carry a partial report.
3. Use `nextAction` to name an owner and the test that would settle the open question.

## Can you approve this release?

A teammate asks at 14:36 UTC whether a change that finished at 14:35 fixed sign-in. You have this [saved response excerpt](examples/safecli.org.json) from our own domain. The hostname and report are real. The release time is hypothetical.

| Time on December 26 | Evidence | Decision |
| --- | --- | --- |
| 14:29 UTC | DNS and website entry verified, published sign-in needs review | Keep as the before picture |
| 14:35 UTC | Example release finished | The old observation is six minutes early |
| 14:36 UTC | Question arrives in chat | Request a fresh public observation when allowed |

You can try the handoff without calling a service. From a local copy of the repository, use [jq](https://jqlang.org/) to extract only what the report says.

```sh
jq -r '.host, .checkedAt, (.stages[] | [.label, .state] | @tsv), .nextAction.owner' examples/safecli.org.json
```

Here is the comment I would send.

> The last check of safecli.org at 14:29 UTC predates this release. DNS and website entry worked then. Please recheck the public route after the change. The sign-in service owner can use a test account to confirm access to the intended protected page in the test environment.

A status of `review` leaves a question open. If the next public report verifies entry again, the owner still has a private step to check. Keep any credentials and customer records out of both the request and the handoff.

## Which page returned 200?

In the saved example, each stage has only a label and a state. An agent working from that excerpt should write “Redirect and HTTP status not supplied.” The status of the API request belongs to the report. It cannot stand in for the status of a login page.

If a site owner supplies a shareable trace, attach each code to its own step. Here is a **fictional** example.

| Observed step | What a release note can say |
| --- | --- |
| Public entry returned 302 to login.example.com | Entry redirected to the expected public host |
| Login page returned 200 | The page responded |
| No account test was supplied | Access to the protected page is still unknown |

Use only approved public destinations. Leave query strings, fragments, tenant identifiers, sensitive paths and private hosts out of a shared note. Keep any exact private trace with the responsible owner.

## Compare two release notes

[Open the timeline](https://hilling-cybersec.github.io/safecli/timing/). Choose **Wrong build** and copy the text. Then change only the observed build from A to B. The clock stays still. Which claim changed? What would you still ask the sign-in owner to test?

To use a saved public HTTP report, extract just the observation and stage fields locally.

```sh
jq '{host, checkedAt, stages: [.stages[]? | {id, label, state} | with_entries(select(.value != null))]}' report.json
```

Review the excerpt for private information. In **Use a saved report**, paste only the public excerpt. The timeline works within ten minutes of the observation, using whole seconds. Enter the expected and observed build IDs from a separate release record. Leave an unknown build blank.

## Reuse the comment

> At [time], [host] reached [last verified step]. [Next step] still needs [evidence]. [Owner] can confirm it by [smallest test].

For a recheck, honor the indicated cooldown and any Retry-After header. Compare the same hostname and step. A new timestamp alone cannot establish that a fix worked.

[Try three examples](https://hilling-cybersec.github.io/safecli/) · [API details](https://safecli.org/docs/api-reference#domain-journey) · [Review your site in the browser](https://safecli.org/?utm_source=github&utm_medium=tutorial&utm_campaign=right_door#check)
