# When a domain turns into plain text

<img src="images/link.png" width="460" alt="Markdown-it 15.1.1 default linkify comparison of plain text and a clickable HTTPS URL.">

A writer sees a clickable address in preview. A reader gets plain text. Before debugging the website, check how the message was rendered.

We passed `example.com` to the public `review_domain` tool on December 26, 2026. This local comparison does not visit the destination.

| Renderer setting | `example.com` | `https://example.com` |
| --- | --- | --- |
| Markdown-it 14.3.4, linkify | HTTP | HTTPS |
| Markdown-it 15.1.1, default linkify | Plain text | HTTPS |
| Markdown-it 15.1.1, bare-link opt-in | HTTP | HTTPS |
| LinkifyJS 4.4.0 | HTTP | HTTPS |
| Autolinker 4.1.5 | HTTP | HTTPS |

[Response excerpt](examples/renderer.json)

## Repeat the comparison

With [SafeCLI connected](https://safecli.org/docs/agents), ask your agent the following.

> Use review_domain on example.com without owner evidence. Show how each configuration renders the bare domain and the full HTTPS URL. Separate these local results from anything that would require sending a message.

In a customer-facing template, use the complete intended HTTPS URL. If the editor exposes a destination field, check it independently of the label. Send a test to a mailbox you control and inspect the received message. Record the destination and whether you can activate it.

These five settings say nothing about how many people saw a message or clicked through. For a live website check, switch to [check_website](https://safecli.org/docs/agents).
