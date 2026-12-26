# Public release evidence in GitHub Actions

Was the website observed **after** the deployment? Which visitor step still needs a test?

The [saved SafeCLI.org report](../examples/safecli.org.json) is from 14:29:49 UTC on December 26, 2026. If a deployment finished at 14:35 that day, the action would report the following.

| Output | Value |
| --- | --- |
| `timing` | `before` |
| `last-verified` | Website entry |
| `first-open` | Published sign-in route |
| `first-open-state` | `review` |
| `next-owner` | Sign-in service owner |

Keep that observation as a baseline. Ask the sign-in owner to test access to the intended protected page privately. Even a verified sign-in link establishes only a public route.

## Try a manual check

Create a repository variable named `PUBLIC_WEBSITE_HOSTNAME` for one public hostname you manage. Save this as `.github/workflows/public-check.yml` on your default branch. Start it from **Actions → Check public website → Run workflow**. You can leave the deployment time blank.

```yaml
name: Check public website
on:
  workflow_dispatch:
    inputs:
      deployed_at:
        description: Optional UTC release time such as 2026-12-26T14:35:00Z
        type: string
        required: false
permissions: {}
jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 2
    steps:
      - uses: hilling-cybersec/safecli@27123c4c814b49554b310eb0b776f8b8a5e4092c
        with:
          hostname: ${{ vars.PUBLIC_WEBSITE_HOSTNAME }}
          deployed-at: ${{ inputs.deployed_at }}
```

Read the job summary. A check that predates the release gives you a baseline. If you need a fresh observation, check the earliest recheck time first. [See the project’s test run](https://github.com/hilling-cybersec/safecli/actions/runs/51984154900) on safecli.org with a hypothetical release time.

## Add a step to a trusted job

These examples pin the [tested revision](https://github.com/hilling-cybersec/safecli/tree/27123c4c814b49554b310eb0b776f8b8a5e4092c). Review it before installing. Set the repository variable `PUBLIC_WEBSITE_HOSTNAME` to one exact public hostname you manage. Keep it under the release owner’s control. Never take it from a pull request, branch name or user comment.

```yaml
- name: Record public website evidence
  id: website
  uses: hilling-cybersec/safecli@27123c4c814b49554b310eb0b776f8b8a5e4092c
  with:
    hostname: ${{ vars.PUBLIC_WEBSITE_HOSTNAME }}
    deployed-at: ${{ steps.deploy.outputs.completed_at }}
    refresh: 'true'
```

Supply the deployment step’s actual completion time. The example assumes a step named `deploy` with a `completed_at` output. Omit `deployed-at` to report a dated observation without comparing it to a deployment. The action needs no secrets, checkout or repository permissions in a consuming job. The [manual example](../.github/workflows/check-example.yml) uses read-only checkout because it tests the local action on SafeCLI’s own main branch.

## Inputs and information sent

- **hostname** is required. Supply a dotted ASCII hostname ending in a label of 2–63 letters. Leave out schemes, ports, paths, queries and IP addresses. The action lowercases the name, keeps `www` distinct and rejects common private suffixes. Syntax checks cannot prove ownership or public resolution.
- **deployed-at** stays in the runner’s report. Use a timestamp such as `2026-12-26T14:35:00Z` or `2026-12-26T09:35:00-05:00`. Seconds and a known time zone are required. Up to three fractional digits are accepted.
- **refresh** defaults to `'false'`. After a correction, `'true'` asks for a fresh observation. The service can still return a cached result during cooldown.

The action sends one JSON POST to `https://safecli.org/api/v1/domain-journey` with `target` and, if requested, `refresh: true`. SafeCLI can make public DNS and web requests and retain observation history. The hostname and selected results appear in the job summary, visible to anyone who can read the run. Read the [API contract](https://safecli.org/docs/api-reference#domain-journey) and [privacy guide](https://safecli.org/docs/privacy) before connecting.

## Read the result

A green step means a matching report was processed. A stale, incomplete or adverse observation can still produce a green step. Keep release approval with the responsible person.

- `timing` is `before`, `after`, `tied`, `unknown` for missing or invalid observation time, or `not-compared` without a deployment time. Times that coincide at the coarser precision are tied. A later observation cannot identify the deployed revision by itself.
- `checked-at` and `recheck-after` are UTC times when available. `source` is `cache`, `fresh` or `unknown`. Respect the earliest recheck time and any HTTP `Retry-After`.
- `status` is the scoped public result. `last-verified` stops at the first gap in DNS, website entry and published sign-in. `first-open` and `first-open-state` preserve missing, skipped or unresolved evidence. An empty stage list yields `none`, `unknown` and `missing` respectively. `next-owner` is a recognized role or `unknown`. Website text and free-form instructions are omitted.

The action fails on bad inputs, a future observation or deployment, a mismatched hostname, an unsupported report envelope, transport or HTTP errors, or an unreadable response. It follows no API redirects, makes no retries and limits the response to 512 KiB and 30 seconds.

## Test without a network

Run `node --test examples/action.test.mjs` from the repository root with Node 24. The tests add the v1 envelope and stage IDs to the saved excerpt, then supply a simulated response, clock and runner files. No package installation or live check is needed.
