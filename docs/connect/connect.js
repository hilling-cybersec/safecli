'use strict'
const get = id => document.getElementById(id)
const endpoint = 'https://safecli.org/mcp'
const json = entry => JSON.stringify({ mcpServers: { safecli: entry } }, null, 2)
const clients = [
  ['Claude Code', get('where').textContent, get('config').textContent, get('ref').href, get('undo').textContent],
  ['Codex', 'Add this table to your active config.toml once. If safecli already exists, edit its URL instead.', '[mcp_servers.safecli]\nurl = "' + endpoint + '"', 'https://developers.openai.com/codex/mcp/', 'Remove only the safecli table to disconnect.'],
  ['Cursor', 'Merge the safecli entry into .cursor/mcp.json in your project. Keep your other servers.', json({url: endpoint}), 'https://cursor.com/docs/context/mcp', 'Remove just the safecli entry to disconnect.'],
  ['VS Code', 'For the Copilot harness, merge safecli into ~/.copilot/mcp-config.json or the mcp-config.json in your custom COPILOT_HOME. Keep your other servers.', json({type: 'http', url: endpoint}), 'https://code.visualstudio.com/docs/copilot/reference/mcp-configuration', 'Remove just the safecli entry to disconnect.'],
  ['Other', 'Choose a remote MCP server with Streamable HTTP. Enter this URL as the server address.', endpoint, 'https://safecli.org/docs/agents', 'Remove the server in your client to disconnect.']
]
const goals = [
  ['Check a site', get('notice').textContent, get('prompt').textContent, get('expect').textContent],
  ['Test connection', 'No hostname needed. This reads public plan information.', 'Call only SafeCLI get_pricing with empty arguments. Show the plan names returned. Do not start a checkout.', 'A returned plan list shows that this client could call a public tool. Your website and private monitoring status remain untested.'],
  ['Check link text', 'Replace YOUR_HOST with your public hostname. The comparison sends the name to SafeCLI and does not visit the destination.', 'Call SafeCLI review_domain for YOUR_HOST once using the free comparison. Show which renderer settings make the bare domain clickable. Leave destination availability unknown.', 'Check which settings showed a link. Test an explicit HTTPS link in the actual receiving app before publishing.']
]
let timer
function announce(text) {
  clearTimeout(timer)
  get('status').textContent = text
  timer = setTimeout(() => { get('status').textContent = '' }, 3500)
}
function selector(id, choices, select) {
  const group = get(id)
  choices.forEach((choice, i) => {
    const button = document.createElement('button')
    button.textContent = choice[0]
    button.setAttribute('aria-pressed', String(i === 0))
    button.addEventListener('click', () => {
      for (const sibling of group.children) sibling.setAttribute('aria-pressed', String(sibling === button))
      select(choice)
      get('status').textContent = ''
    })
    group.append(button)
  })
  group.hidden = false
}
selector('clients', clients, ([label, where, config, ref, undo]) => {
  get('where').textContent = where
  get('config').textContent = config
  get('ref').href = ref
  get('ref').textContent = (label === 'Other' ? 'SafeCLI' : label) + ' guide ↗'
  get('undo').textContent = undo
})
selector('goals', goals, ([label, notice, prompt, expect]) => {
  get('notice').textContent = notice
  get('prompt').textContent = prompt
  get('expect').textContent = expect
})
for (const button of document.querySelectorAll('[data-copy]')) {
  button.hidden = false
  button.addEventListener('click', async () => {
    const block = get(button.dataset.copy)
    const text = block.textContent
    try {
      await navigator.clipboard.writeText(text)
      announce(text.includes('YOUR_HOST') ? 'Copied. Replace YOUR_HOST before sending.' : 'Copied to clipboard.')
    } catch {
      const range = document.createRange()
      range.selectNodeContents(block)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      announce('Text selected. Use your device’s Copy command.')
    }
  })
}
