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

Write a short release note.

> At [time], [host] reached [last verified step]. [Next step] still needs [evidence]. [Owner] can confirm it by [smallest test].

For a recheck, honor the indicated cooldown and any Retry-After header. Compare the same hostname and step. A new timestamp alone cannot establish that a fix worked.

[API details](https://safecli.org/docs/api-reference#domain-journey) · [Review your site in the browser](https://safecli.org/?utm_source=github&utm_medium=tutorial&utm_campaign=right_door)
