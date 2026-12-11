# linecut-mcp

Zero-dependency SVG icon library, stdio MCP server, universal CLI, and OpenAI-compatible function-calling tool pack from [Linecut](https://linecut.dev).

Built to work anywhere developers or AI agents write UI code:
- **MCP clients:** Gemini CLI, Cursor, Claude Code, GitHub Copilot, Codex, Qwen Code, WorkBuddy
- **Function-calling bots & agent pipelines:** Grok, WorkBuddy, Qwen, DeepSeek, ZLM (GLM), Seedance, and custom tool-calling runtimes
- **Shell & Node/ESM projects:** Direct CLI and zero-dependency JavaScript imports

---

## 1. Use via MCP (Gemini, Cursor, Claude Code, Copilot, Codex, Qwen, WorkBuddy)

Add `linecut-mcp` to your MCP client config:

```json
{
  "mcpServers": {
    "linecut": {
      "command": "npx",
      "args": ["-y", "linecut-mcp"]
    }
  }
}
```

Or run straight from a cloned repo with Node 18+ (`npm install` not required):

```json
{
  "mcpServers": {
    "linecut": {
      "command": "node",
      "args": ["/path/to/linecut-mcp/bin/cli.mjs", "mcp"]
    }
  }
}
```

### Exposed MCP Tools
- `search_icons(query, category?, limit?)`: Search Free icons by keyword, brand, UI concept, or category.
- `get_icon_svg(name, style?, size?, strokeWidth?, color?)`: Return a clean standalone `<svg>` (`outline` or `filled`).
- `get_icon_component(name, format?, style?, size?, strokeWidth?, color?)`: Generate ready-to-paste `react`, `vue`, `svelte`, `html`, or `svg` code.
- `list_categories()`: List all available Free icon categories.

---

## 2. Use via CLI (Grok Bot, WorkBuddy, Qwen, DeepSeek, ZLM, Seedance, Shell Agents)

Any agent or automation that can run shell commands can import clean SVGs or framework components in one command:

```bash
# Search icons (human table or --json for bots)
node ./bin/cli.mjs search crown --json

# Print or write a standalone SVG file
node ./bin/cli.mjs svg crown --style outline --size 24 --out ./src/assets/crown.svg

# Print or write a React / Vue / Svelte component
node ./bin/cli.mjs component github --format react --out ./src/components/GithubIcon.tsx

# Export OpenAI-compatible tool JSON schemas for bots
node ./bin/cli.mjs schema
```

*(Once installed globally or published to npm, replace `node ./bin/cli.mjs` with `linecut-mcp` or `npx linecut-mcp`.)*

---

## 3. Use via Function Calling (Grok, DeepSeek, Qwen, ZLM, Seedance, WorkBuddy)

If your bot uses OpenAI-compatible `tools` payloads instead of MCP, import `OPENAI_TOOL_SCHEMAS` and `executeTool` directly:

```js
import { OPENAI_TOOL_SCHEMAS, executeTool } from 'linecut-mcp';

// 1. Pass OPENAI_TOOL_SCHEMAS in your chat completion request (`tools`) to Grok, DeepSeek, Qwen, ZLM, or WorkBuddy
// 2. When the model returns a tool call:
const result = executeTool('get_icon_component', {
  name: 'arrow-right',
  format: 'react',
  style: 'outline',
  size: 20,
});

if (result.ok) {
  console.log(result.data.code);
}
```

---

## 4. Direct JavaScript / ESM Usage

```js
import {
  searchIcons,
  getIconByName,
  renderIconSvg,
  renderIconComponent,
} from 'linecut-mcp';

const matches = searchIcons({ query: 'shield', limit: 5 });
const icon = getIconByName('crown');
const svg = renderIconSvg(icon, { style: 'filled', size: 32, color: '#0A0A0A' });
const reactCode = renderIconComponent(icon, { format: 'react', size: 24 });
```

Or import the MIT-licensed JSON catalog directly from `./data/free-icons.json`.

---

## Need the Full Pro Library & Browser Vector Studio?

`linecut-mcp` includes Linecut's Free MIT icon collection (`outline` and `filled`).

Visit **[https://linecut.dev](https://linecut.dev)** when you need:
- **Full Pro Exclusive Icons:** Global Stock tickers (S&P 500 & Hang Seng), AI & Dev tools, Occupations, Mascots, plus Duotone, Solid Contrast, Thin, Bold, and 3D Liquid Glass styles
- **Minimalist Logo Studio:** Edit Bezier curves, knife-slice paths, cross-edit up to 3 logos, and preview live business cards and favicons
- **Private PNG-to-SVG Tracer:** Strip white boxes and trace blurry PNGs locally inside your browser
- **34-File Brand Kit ZIP:** Export all SVG variants, Vector PDF, 300 DPI 4K PNGs, favicons, and 9 framework code components

Questions or support: `support@linecut.dev`
License: [MIT](./LICENSE)
