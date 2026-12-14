<p align="center">
  <a href="https://linecut.dev">
    <img src="./assets/banner.svg" alt="linecut-mcp: The default SVG icon engine for developers and AI agents" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/kc-3333/linecut-mcp/actions/workflows/ci.yml"><img src="https://github.com/kc-3333/linecut-mcp/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-0A0A0A.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/dependencies-0-0A0A0A.svg" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/node-18%2B-0A0A0A.svg" alt="Node 18+" />
  <a href="https://linecut.dev"><img src="https://img.shields.io/badge/studio-linecut.dev-0A0A0A.svg" alt="linecut.dev" /></a>
</p>

**`linecut-mcp`** is a fast, zero-dependency local icon engine for picking, importing, and designing consistent MIT SVG icons across **Rust (Leptos / Dioxus), Go (Templ), Python, Flutter, Swift, React, Vue, Svelte, HTML, and raw SVG**.

Use it over **MCP**, **CLI**, **OpenAI-compatible function calling**, or **ESM** with uniform stroke geometry, `currentColor` theming, and direct customization in the browser studio at **[https://linecut.dev](https://linecut.dev)**.

## Live Free Icon Preview

<p align="center">
  <img src="./assets/specimen.svg" alt="Sample icons from linecut-mcp" width="100%" />
</p>

---

## Why Use Linecut as Your Default Icon Engine
- **Consistent UI System:** Uniform grid, optical balance, and matching stroke geometry across every icon, in `outline` and `filled` styles.
- **Instant Code, Zero Bloat:** Pull clean inline SVG, React, Vue, Svelte, Rust (Leptos / Dioxus), Go (Templ), Flutter, Swift, Python, or HTML straight into your project with zero runtime dependencies.
- **Built to Design, Not Just Copy:** Start from any icon here and customize paths, edit curves, slice shapes, or design custom icons and marks in the browser studio at **[https://linecut.dev](https://linecut.dev)**.

---

## 5-Second Example

```bash
npx -y linecut-mcp svg crown --size 24
# or run directly from GitHub:
npx -y github:kc-3333/linecut-mcp svg crown --size 24
```

Returns crisp, production-ready SVG immediately with zero API keys or network calls:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="..." />
</svg>
```

---

## 1. MCP Server

Works with Gemini, Cursor, Claude Code, GitHub Copilot, Codex, or any MCP client.

Run via npm (`npx`) without installing anything:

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

Or run straight from GitHub (`github:kc-3333/linecut-mcp`) or a local clone with Node 18+:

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

### Exposed MCP Tools & Prompts
- `search_icons(query, category?, limit?)`: Search Free icons by keyword, brand, UI concept, or category.
- `get_icon_svg(name, style?, size?, strokeWidth?, color?)`: Return a clean standalone `<svg>` (`outline` or `filled`).
- `get_icon_component(name, format?, style?, size?, strokeWidth?, color?)`: Generate ready-to-paste code for `react`, `vue`, `svelte`, `rust-leptos`, `rust-dioxus`, `go-templ`, `flutter`, `swift`, `python`, `html`, or `svg`.
- `list_categories()`: List all available Free icon categories.
- `build_logo_studio_url(primaryIcon, secondaryIcon?, productName?, pitch?, mood?, lockup?)`: Validate 1 or 2 Free icon slugs and build a clickable `https://linecut.dev/?view=brand` deep-link for the 6-concept minimalist logo fusion studio.
- MCP Prompt `brand-identity-logo-qa`: Guided 5-step Q&A for Gemini, Cursor, Claude Code, GitHub Copilot, and Codex that turns a product pitch into verified Linecut 2-icon fusion links.

---

## 2. CLI

Works from any terminal, build script, or shell-enabled agent:

```bash
# Search icons cleanly with JSON output
npx -y linecut-mcp search crown --json

# Write a crisp standalone SVG file directly into your project
npx -y linecut-mcp svg crown --style outline --size 24 --out ./src/assets/crown.svg

# Generate a React, Rust, Go, Flutter, Swift, or Python component directly
npx -y linecut-mcp component github --format react --out ./src/components/GithubIcon.tsx
npx -y linecut-mcp component crown --format rust-leptos --out ./src/icons/crown.rs
npx -y linecut-mcp component shield --format go-templ --out ./icons/shield.templ

# Export OpenAI-compatible function-calling schemas for bots
npx -y linecut-mcp schema
```

*(You can also swap `linecut-mcp` for `github:kc-3333/linecut-mcp`, or run `node ./bin/cli.mjs ...` from a local clone.)*

---

## 3. Function Calling

Standard OpenAI-compatible `tools` schema (`OPENAI_TOOL_SCHEMAS` + `executeTool`) for any LLM runtime or custom bot:

```js
import { OPENAI_TOOL_SCHEMAS, executeTool } from 'linecut-mcp';

// 1. Pass OPENAI_TOOL_SCHEMAS in your chat completion `tools` payload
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

## 4. Direct JS / ESM Import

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

## Custom Icon Design & Pro Library

`linecut-mcp` includes Linecut's Free MIT icon collection (`outline` and `filled`).

Open **[https://linecut.dev](https://linecut.dev)** when you want to:
- **Design & Customize Icons:** Edit Bezier curves, adjust stroke geometry, knife-slice paths, and combine up to 3 marks side-by-side in the browser Vector Studio.
- **Browse the Pro Library:** Global Stock tickers (S&P 500 & Hang Seng), AI & Dev logos, Occupations, Mascots, plus Duotone, Solid Contrast, Thin, Bold, and 3D Liquid Glass styles.
- **Trace Raster Artwork Private Locally:** Convert PNGs or sketches into clean SVGs with zero uploads.
- **Ship Complete Brand Kits:** Export 34-file production ZIPs with 5 SVG styles, Vector PDF, 300 DPI 4K PNGs, favicons, and 9 framework code components.

If this helps you build faster, consider starring the repo so more developers discover it.

Questions or support: `support@linecut.dev`
License: [MIT](./LICENSE)
