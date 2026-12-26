<p align="center"><a href="https://linecut.dev"><img src="./assets/hero-showcase.png" alt="Linecut MCP - Every icon in your app, drawn by one hand" width="100%" /></a></p>

<p align="center">
  <a href="https://github.com/kc-3333/linecut-mcp/actions/workflows/ci.yml">CI</a> ·
  <a href="./LICENSE">MIT Server</a> ·
  Zero Runtime Dependencies ·
  Node 18+ ·
  <a href="https://linecut.dev/?view=icons">Live Icon Library</a> ·
  <a href="https://linecut.dev/#pricing"><strong>Studio Pro ($60/yr or $100 Once)</strong></a>
</p>

<p align="center">
  <a href="https://glama.ai/mcp/servers/kc-3333/linecut-mcp"><img src="https://glama.ai/mcp/servers/kc-3333/linecut-mcp/badges/score.svg" alt="Linecut MCP server on Glama" /></a>
</p>

When coding agents generate UI from scratch or pull symbols from multiple icon sets, screens end up with mismatched stroke weights, crooked vertical alignment, broken cutouts in dark mode, and placeholder emojis mixed into buttons. Fixing those icons screen by screen wastes real engineering time.

**Linecut** solves the QA upfront. Every icon in `linecut-mcp` is verified against one locked `24x24` optical grid (`19.5/24` visual frame, `1.5px` default stroke weight) with genuine SVG `<mask>` cutouts, then exported directly as owned files with zero runtime dependencies across **11 languages and frameworks**: React TSX, Vue, Svelte, Rust (Leptos / Dioxus), Go (Templ), Flutter, Swift, Python, HTML, and SVG. It runs in **two modes**: an **offline Free core** (no key needed) and **direct Studio Pro API retrieval** (`LINECUT_API_KEY`) for all 12 coordinated styles and Pro-only collections.

---

## Real Surfaces, Not Isolated Icon Sheets

<p align="center"><img src="./assets/real-world-showcase.png" alt="Linecut icons in real iOS mobile apps, SaaS dashboards, dark command palettes, and 16px favicons" width="100%" /></p>

- **100% Free Core (`$0`, MIT, Zero API Key, Zero OAuth):** Offline `npx -y linecut-mcp` stdio MCP server & CLI with **17,600+ deduplicated icons** across **2 Free styles** (`outline` / `Outline` at `1.5px` stroke + true SVG `<mask>` `filled` / `Filled` with zero dark-mode cutout bugs), `compose_logo`, and 5 workflow prompts. Zero network calls when `LINECUT_API_KEY` is unset.
- **Unique Original Icons Included:** Ships **300 original Linecut Taut Squircle v10 master icons**, original **Road Signs & Speed Limits** (Neo-Grotesque vector typography), and original **Plant & Fungi Taxonomy** in the Free core, plus Pro-only original packs (`Trading & Charting`, `Global Signature Foods`, `Occupations`, `Cute Mascots`, `AI & Dev`, `US S&P 500 & HK Hang Seng Stocks`).
- **Zero Runtime Lock-In:** Writes plain, owned SVG and component source files directly into your repository across **11 languages and frameworks** (`react`, `vue`, `svelte`, `rust-leptos`, `rust-dioxus`, `go-templ`, `flutter`, `swift`, `python`, `html`, `svg`).
- **Direct Studio Pro Library & All 12 Styles (`LINECUT_API_KEY`):** Optional Studio Pro license key (`LC-PRO-...` or `LC-LIFE-...`) in `env.LINECUT_API_KEY` connects directly to the Linecut Pro API (`https://linecut.dev/api/pro/status`, `/api/pro/search`, `/api/pro/render`) for automatic Free + Pro searching (`search_icons`, pass `includePro: false` or `tier: "free"` for Free only) and all 12 coordinated styles (`outline`, `utility`, `sharp`, `thin`, `bold`, `filled`, `duotone`, `bulk`, `twotone`, `solid`, `glass` / Apple iOS Liquid Glass, `pixel`).
- **Zero Dark-Mode Cutout Bugs:** Filled active states carve true SVG `<mask>` cutouts instead of painting opaque light patches that turn into white boxes on dark sidebars and command palettes.
- **Deterministic Brand Composer (`compose_logo`):** Combine 1 or 2 Free symbols with a wordmark (`mark`, `lockup`, `badge`, `container`, or `knockout`), inspect its `16px` favicon legibility score, and open a live `?src=mcp` Proof Sheet on **[https://linecut.dev](https://linecut.dev)**.
- **Niche Guides:** [Fix Messy App Icons & Unify UI + Launcher Icons](https://linecut.dev/guides/unify-app-icons) · [Unique & Original SVG Icons](https://linecut.dev/guides/unique-svg-icons) · [Zero-Dependency SVG Icon MCP Server](https://linecut.dev/guides/svg-icon-mcp-server)

---

## Calibrated Geometry on One `24x24` Optical Grid

<p align="center"><img src="./assets/optical-craft-grid.png" alt="Zoomed-in 24x24 optical keyline grid comparing Soft Squircle, Precision Geometric, Sharp 90-degree corners, and Filled Mask Cutouts" width="100%" /></p>

Choose the corner language that fits your product: **Soft Squircle** for warm consumer apps, **Precision Geometric** for structured SaaS and developer tools, or **Sharp 90-degree** miters for architectural precision. Resting and active styles share the exact same optical bounding box so interactive tabs never jump on click.

---

## Fix an Existing App with One Prompt

<p align="center"><img src="./assets/one-prompt-before-after.png" alt="Before and after running one linecut-mcp prompt to unify mixed icons and replace UI emojis" width="100%" /></p>

Instead of hunting down inconsistent icons or replacing decorative emojis one component at a time, run one of Linecut's built-in MCP prompts (`upgrade_project_icons`, `replace_emojis_with_icons`, `ui_state_pair`, `brand_my_app`, or `scaffold_icon_set`). Your agent scans your project, fetches verified slugs in batches of up to 25 typed components, and writes clean local files directly into your repo.

---

## Studio Pro: All 12 Styles & Pro Collections

<p align="center"><a href="https://linecut.dev/#pricing"><img src="./assets/studio-pro-showcase.png" alt="Linecut Studio Pro showcase showing all 12 styles from Outline and Filled to Duotone, Bulk, iOS Glass, and Pixel" width="100%" /></a></p>

<p align="center">
  <a href="https://linecut.dev/#pricing"><strong>Subscribe to Studio Pro ($60/yr or $100 Lifetime) →</strong></a> ·
  <a href="https://linecut.dev/?view=icons">Preview All 12 Styles Live</a> ·
  <a href="https://linecut.dev">Open Browser Vector Studio</a>
</p>

Need **Duotone depth**, **Apple iOS Liquid Glass**, **Sharp 90-degree mitered corners**, **Thin / Utility / Bold stroke weights**, **Pixel art**, or vector logos for **S&P 500 & Hang Seng stocks**, **AI & Dev tools**, **164 Trading & Charting**, **104 Global Signature Foods**, **244 Occupations**, and **120 Mascots**? Connect your `LINECUT_API_KEY` from **[https://linecut.dev/#pricing](https://linecut.dev/#pricing)**.

| Included Capabilities | Free Core (`$0`) | Studio Pro (`$60/yr` or `$100` Lifetime) |
|---|---|---|
| **Offline MCP & CLI (`outline`, `filled`)** | Included (zero network calls) | Included (zero network calls) |
| **17,600+ Core UI, Monochrome & Color Brands, Flags** | Full access | Full access |
| **12 Coordinated Craft Styles** (`Outline`, `Utility`, `Sharp`, `Thin`, `Bold`, `Filled`, `Duotone`, `Bulk`, `Twotone`, `Contrast`, `iOS Glass`, `Pixel`) | `Outline` & `Filled` | **Full MCP + CLI rendering (`LINECUT_API_KEY`)** |
| **Pro Exclusive Packs** (S&P 500 & Hang Seng Stocks, AI & Dev, Trading & Charting, Global Signature Foods, 244 Occupations, 120 Mascots) | - | **Search & generate across all 11 frameworks** |
| **Commercial Rights & Unlimited Projects** | MIT / upstream licenses | **Unlimited client apps & future Pro drops** |

### Activate Studio Pro in 10 Seconds

Add your license key (`LC-PRO-...` or `LC-LIFE-...`) to `LINECUT_API_KEY` in your MCP config or shell environment:

```json
{
  "mcpServers": {
    "linecut": {
      "command": "npx",
      "args": ["-y", "linecut-mcp"],
      "env": {
        "LINECUT_API_KEY": "LC-PRO-XXXXXXXX-XXXXXXXX"
      }
    }
  }
}
```

Verify active Pro status anytime with `npx -y linecut-mcp status` or the `pro_status` MCP tool.

---

## 5-Second Test

```bash
# Instant standalone SVG (Free offline, zero auth)
npx -y linecut-mcp svg crown --style outline --size 24

# Batch-write typed React TSX icons + index barrel into your codebase
npx -y linecut-mcp add home search bell settings --format react --out ./src/components/icons

# Render iOS Liquid Glass or Duotone with Studio Pro (LINECUT_API_KEY)
npx -y linecut-mcp add crown shield rocket --style glass --format react --out ./src/icons
```

---

## 1. MCP Server

Works natively with **Gemini, Cursor, Claude Code, GitHub Copilot, Codex, Qwen, DeepSeek, Grok, WorkBuddy, ZLM, Seedance**, or any stdio MCP client:

Free offline core config (zero API key, zero network calls):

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

Studio Pro config (direct API access to Pro-only packs and all 12 styles via `LINECUT_API_KEY`):

```json
{
  "mcpServers": {
    "linecut": {
      "command": "npx",
      "args": ["-y", "linecut-mcp"],
      "env": {
        "LINECUT_API_KEY": "LC-PRO-XXXXXXXX-XXXXXXXX"
      }
    }
  }
}
```

`batch_get_icons` automatically handles mixed Free + Pro icon batches (keeping Free `outline`/`filled` icons offline and fetching only Pro icons or Pro styles through `/api/pro/render`).

Or run directly from GitHub (`github:kc-3333/linecut-mcp`) or a local Node 18+ clone (`node /path/to/linecut-mcp/bin/cli.mjs mcp`).

### MCP Tools (7) & Native Workflow Prompts (5)
- `search_icons(query, category?, includePro?, tier?, limit?)`: Intent, alias, emoji, and ticker search (offline Free catalog when unset; automatically searches Free + Studio Pro catalogs including S&P 500 & Hang Seng tickers when `LINECUT_API_KEY` is configured, unless `includePro: false` or `tier: "free"`).
- `get_icon_svg(name, style?, size?, strokeWidth?, color?, secondaryColor?, brandColorMode?, family?)`: Output standalone sanitized `<svg>` across `outline`, `filled`, or all 12 Pro styles.
- `get_icon_component(name, format?, style?, size?, strokeWidth?, color?, secondaryColor?, brandColorMode?, family?)`: Generate typed components for `react`, `vue`, `svelte`, `rust-leptos`, `rust-dioxus`, `go-templ`, `flutter`, `swift`, `python`, `html`, or `svg`.
- `batch_get_icons(names, format?, style?, size?, strokeWidth?, color?, secondaryColor?, brandColorMode?, family?)`: Fetch up to 25 owned components in one roundtrip with filenames and `Did you mean:` suggestions for typos.
- `pro_status()`: Confirm active `LINECUT_API_KEY` tier, supported styles, and live catalog totals.
- `list_categories()`: Return all Free icon categories cleanly.
- `compose_logo(primaryIcon, secondaryIcon?, brandName?, layout?, style?, fgColor?, bgColor?, accentColor?, size?, strokeWidth?)`: Generate a `mark`, `lockup`, `badge`, `container`, or `knockout` logo SVG with 16px favicon legibility telemetry and a live `linecut.dev` Proof Sheet URL (`?src=mcp`).
- **Native MCP Prompts (`prompts/list`, `prompts/get`):** `upgrade_project_icons`, `replace_emojis_with_icons`, `ui_state_pair`, `brand_my_app`, `scaffold_icon_set`.
- **Inspect before installing:** Browse tools, quality score, and test online via the [Glama MCP server listing](https://glama.ai/mcp/servers/kc-3333/linecut-mcp).

---

## 2. CLI

```bash
# Search Free + Pro icons (supports intent queries and camelCase/alias slugs)
npx -y linecut-mcp search "api key" --json
npx -y linecut-mcp search nvda --include-pro --json

# Export SVG (<mask> filled or official brand color palette)
npx -y linecut-mcp svg droplet --style filled --size 24 --out ./src/assets/droplet.svg
npx -y linecut-mcp svg github --brand-color-mode color --size 24

# Generate components for React, Rust (Leptos / Dioxus), Go, Flutter, Swift, Python
npx -y linecut-mcp component shield --format rust-leptos --out ./src/icons/shield.rs
npx -y linecut-mcp component shield --format go-templ --out ./icons/shield.templ

# Batch add up to 25 icons + React index.ts barrel
npx -y linecut-mcp add home search bell settings --format react --out ./src/components/icons

# Compose a brand mark & inspect AI workflow prompts
npx -y linecut-mcp compose droplet --secondary sparkles --brand Tidewell --layout lockup --out ./logo.svg
npx -y linecut-mcp prompts upgrade_project_icons
```

---

## 3. Function Calling

Standard OpenAI-compatible tool definitions (`OPENAI_TOOL_SCHEMAS`, `executeTool`, and async `executeToolAsync` for Pro styles) work with custom bots and multi-agent loops:

```js
import { OPENAI_TOOL_SCHEMAS, executeTool, executeToolAsync } from 'linecut-mcp';

// Pass OPENAI_TOOL_SCHEMAS in your LLM chat `tools` parameter, then run locally:
const reactIcon = executeTool('get_icon_component', {
  name: 'arrow-right',
  format: 'react',
  style: 'outline',
  size: 20,
});

// With LINECUT_API_KEY configured, executeToolAsync renders all 12 Pro styles & Pro packs:
const glassIcon = await executeToolAsync('get_icon_svg', {
  name: 'rocket',
  style: 'glass',
  size: 24,
});
```

---

## 4. Direct JS / ESM Import

```js
import {
  searchIcons,
  getIconByName,
  renderIconSvg,
  renderIconComponent,
  composeLogo,
} from 'linecut-mcp';

const matches = searchIcons({ query: 'shield', limit: 5 });
const icon = getIconByName('crown');
const svg = renderIconSvg(icon, { style: 'filled', size: 32, color: '#0A0A0A' });
const reactCode = renderIconComponent(icon, { format: 'react', size: 24 });
const logo = composeLogo({ primaryIcon: 'droplet', brandName: 'Tidewell', layout: 'lockup' });
```

---

<p align="center">
  <strong>Ready to ship cohesive icons across every screen and AI agent?</strong><br />
  <a href="https://linecut.dev/#pricing">Subscribe to Studio Pro ($60/yr or $100 Lifetime)</a> ·
  <a href="https://linecut.dev/?view=icons">Browse Free Library</a> ·
  <a href="https://linecut.dev">Open Browser Vector Studio</a>
</p>

Questions or support: `support@linecut.dev`
Server License: [MIT](./LICENSE) · Icon Attribution: [CREDITS.md](./CREDITS.md)
