<p align="center">
  <a href="https://linecut.dev">
    <img src="./assets/banner.svg" alt="linecut-mcp: Free MIT SVG icons for AI agents, bots, and developers" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/kc-3333/linecut-mcp/actions/workflows/ci.yml"><img src="https://github.com/kc-3333/linecut-mcp/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-0A0A0A.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/dependencies-0-0A0A0A.svg" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/node-18%2B-0A0A0A.svg" alt="Node 18+" />
  <a href="https://linecut.dev"><img src="https://img.shields.io/badge/studio-linecut.dev-0A0A0A.svg" alt="linecut.dev" /></a>
</p>

Stop fixing broken AI-generated SVGs. Pull crisp MIT icons locally via **MCP**, **CLI**, **ESM**, or **OpenAI-compatible function calling** for **Gemini, Cursor, Claude Code, GitHub Copilot, Codex, Grok, WorkBuddy, Qwen, DeepSeek, ZLM, and Seedance**.

## Live Free Icon Preview

<p align="center">
  <img src="./assets/specimen.svg" alt="Sample icons from linecut-mcp" width="100%" />
</p>

---

## Why Developers Star This
- **Zero runtime dependencies:** `package.json` ships with `{}` dependencies and boots instantly on Node 18+.
- **Works with non-MCP bots too:** Includes standard `OPENAI_TOOL_SCHEMAS` and `executeTool()` for **Grok, WorkBuddy, Qwen, DeepSeek, ZLM, Seedance**, and custom bots, plus direct shell commands.
- **No hallucinated SVG paths:** Search real verified slugs (`crown`, `github`, `shield`, `terminal`) and output clean `outline` or `filled` vectors.
- **Local & MIT licensed:** Everything runs locally with zero network calls and clean attribution under MIT.

---

## 1. Use via MCP (Gemini, Cursor, Claude Code, Copilot, Codex, Qwen, WorkBuddy)

Run directly from GitHub right now without installing anything:

```json
{
  "mcpServers": {
    "linecut": {
      "command": "npx",
      "args": ["-y", "github:kc-3333/linecut-mcp"]
    }
  }
}
```

Or run straight from a cloned repo with Node 18+:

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

Any agent or script that can invoke a shell command can import icons cleanly:

```bash
# Search icons cleanly with JSON output
npx -y github:kc-3333/linecut-mcp search crown --json

# Write a crisp standalone SVG file directly into your project
npx -y github:kc-3333/linecut-mcp svg crown --style outline --size 24 --out ./src/assets/crown.svg

# Generate a ready-to-paste React, Vue, or Svelte component
npx -y github:kc-3333/linecut-mcp component github --format react --out ./src/components/GithubIcon.tsx

# Export OpenAI-compatible function-calling schemas for custom AI bots
npx -y github:kc-3333/linecut-mcp schema
```

*(When working from a local clone, you can also run `node ./bin/cli.mjs ...` directly.)*

---

## 3. Use via Function Calling (Grok, DeepSeek, Qwen, ZLM, Seedance, WorkBuddy)

If your bot uses OpenAI-compatible `tools` payloads instead of MCP, import `OPENAI_TOOL_SCHEMAS` and `executeTool` directly:

```js
import { OPENAI_TOOL_SCHEMAS, executeTool } from 'linecut-mcp';

// 1. Pass OPENAI_TOOL_SCHEMAS as `tools` to Grok, DeepSeek, Qwen, ZLM, or WorkBuddy
// 2. Execute returned tool calls locally in milliseconds:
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

Or import the MIT JSON catalog directly from `./data/free-icons.json`.

---

## Need the Full Pro Library & Browser Vector Studio?

`linecut-mcp` includes Linecut's Free MIT icon collection (`outline` and `filled`).

Visit **[https://linecut.dev](https://linecut.dev)** when you need:
- **Full Pro Exclusive Icons:** Global Stock tickers (S&P 500 & Hang Seng), AI & Dev tools, Occupations, Mascots, plus Duotone, Solid Contrast, Thin, Bold, and 3D Liquid Glass styles
- **Minimalist Logo Studio:** Edit Bezier curves, knife-slice paths, cross-edit up to 3 logos, and preview live business cards and favicons
- **Private PNG-to-SVG Tracer:** Strip white boxes and trace blurry PNGs locally inside your browser
- **34-File Brand Kit ZIP:** Export all SVG variants, Vector PDF, 300 DPI 4K PNGs, favicons, and 9 framework code components

If this saves your team time, consider giving the repo a star so more developers find it!

Questions or support: `support@linecut.dev`
License: [MIT](./LICENSE)
