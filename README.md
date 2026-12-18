<p align="center">
  <a href="https://linecut.dev">
    <img src="./assets/banner.svg" alt="linecut-mcp: One QA-verified icon system for apps and AI coding agents" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/kc-3333/linecut-mcp/actions/workflows/ci.yml"><img src="https://github.com/kc-3333/linecut-mcp/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-0A0A0A.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/dependencies-0-0A0A0A.svg" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/node-18%2B-0A0A0A.svg" alt="Node 18+" />
  <a href="https://linecut.dev/?view=icons"><img src="https://img.shields.io/badge/Explore_Icons-linecut.dev-FFFFFF.svg" alt="Explore Live Icon Library" /></a>
  <a href="https://linecut.dev/#pricing"><img src="https://img.shields.io/badge/Subscribe_Studio_Pro-%2460%2Fyr_%7C_%24100_Once-0A0A0A.svg" alt="Subscribe to Studio Pro" /></a>
</p>

**Stop letting AI coding agents guess broken `<svg>` paths or mix mismatched icon packs.**

`linecut-mcp` connects your app and coding agent directly to **Linecut**, a curated, QA-verified icon system normalized onto one `24x24` optical grid and exported across **11 languages and frameworks**: React TSX, Vue, Svelte, Rust (Leptos / Dioxus), Go (Templ), Flutter, Swift, Python, HTML, and standalone SVG.

---

## Before & After: Why Teams Switch to Linecut

Most projects end up with thin strokes on one screen, heavy blobs on another, broken cutouts in dark mode, and wasted engineering hours fixing paths AI models hallucinated. Linecut runs optical normalization and QA checks *before* any icon enters the catalog.

<p align="center">
  <img src="./assets/before-after.svg" alt="Before and after using linecut-mcp QA-verified icon system" width="100%" />
</p>

| What Changes After Switching | Before (Manual Search / AI Guesswork) | After (`linecut-mcp`) |
|---|---|---|
| **Visual Consistency** | Mixed grid padding & stroke weights | One `24x24` optical frame (`19.5/24` span, `1.5px` default weight) |
| **Dark / Surface Contrast** | White inner patches hide shapes | Real SVG `<mask>` negative-space cutouts in `filled` mode |
| **Engineering Time** | Copy, rename, type, and fix components one by one | `add` or `batch_get_icons` writes up to 25 typed files in seconds |
| **Code Portability** | Separate npm packages per framework | 11 native code outputs with **zero runtime dependencies** |
| **Brand Protection** | Accidental edits to trademarked company logos | Official Brands & Flags stay protected; custom marks build cleanly via `compose_logo` |

---

## What Linecut Produces Out of the Box

<p align="center">
  <img src="./assets/specimen.svg" alt="Specimen preview of Linecut normalized SVG icons" width="100%" />
</p>

- **Free Core Engine Offline (`$0`, No Key Needed):** 17,300+ deduplicated UI icons, Flags, and Monochrome/Official-Color Brands in crisp `outline` and `<mask>` `filled` styles.
- **Deterministic Brand Composer (`compose_logo`):** Combine 1 or 2 Free UI/Flag icons into a `mark`, `lockup`, `badge`, `container`, or `knockout` SVG logo complete with a 16px legibility score and a live `?src=mcp` Proof Sheet on `https://linecut.dev`.
- **Browser Vector Studio & 34-File Brand Kits:** Tweak Bezier curves, knife-slice paths, vectorize PNGs locally with zero cloud uploads, and export complete production ZIP packs at **[https://linecut.dev](https://linecut.dev)**.

---

## Studio Pro: All 12 Styles & Exclusive Catalog Inside Your Agent

Need **Duotone depth**, **Apple iOS Liquid Glass**, **Sharp 90-degree mitered corners**, **Thin / Bold stroke weights**, **Pixel art**, or real vector logos for **S&P 500 & Hang Seng stocks**, **AI & Dev tools**, **244 Occupations**, and **120 Mascots**? Connect your `LINECUT_API_KEY` from **[https://linecut.dev/#pricing](https://linecut.dev/#pricing)**.

<p align="center">
  <a href="https://linecut.dev/#pricing">
    <img src="./assets/pro-showcase.svg" alt="Linecut Studio Pro 12 icon styles and exclusive packs - Subscribe at linecut.dev" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://linecut.dev/#pricing">
    <img src="https://img.shields.io/badge/Subscribe_to_Studio_Pro-%2460%2Fyr_or_%24100_Lifetime_%E2%86%92-0A0A0A?style=for-the-badge" alt="Subscribe to Studio Pro ($60/yr or $100 Lifetime)" />
  </a>
  &nbsp;
  <a href="https://linecut.dev/?view=icons">
    <img src="https://img.shields.io/badge/Preview_All_12_Styles_Live-%E2%86%92-FAFAF8?style=for-the-badge" alt="Preview All 12 Styles Live" />
  </a>
</p>

| Included Capabilities | Free Core (`$0`) | Studio Pro (`$60/yr` or `$100` Once) |
|---|---|---|
| **Offline MCP & CLI (`outline`, `filled`)** | Included (zero network calls) | Included (zero network calls) |
| **17,300+ Core UI, Monochrome & Color Brands, Flags** | Full access | Full access |
| **12 Coordinated Craft Styles** (`Utility`, `Sharp`, `Thin`, `Bold`, `Duotone`, `Bulk`, `Twotone`, `Contrast`, `iOS Glass`, `Pixel`) | Preview on web | **Full MCP + CLI rendering (`LINECUT_API_KEY`)** |
| **Pro Exclusive Library** (S&P 500 & Hang Seng Stocks, AI & Dev, 244 Occupations, 120 Mascots) | - | **Search & generate across all 11 frameworks** |
| **Commercial Rights & Multi-Project Seats** | MIT / open-source license sets | **Unlimited client apps & future Pro drops** |

### Activate Studio Pro in 10 Seconds

Add your license key (`LC-PRO-...` or `LC-LIFE-...`) to `LINECUT_API_KEY` in your MCP client config or shell environment:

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

Works natively with **Gemini, Cursor, Claude Code, GitHub Copilot, Codex, Qwen, DeepSeek, Grok, WorkBuddy, ZLM, Seedance**, or any stdio MCP client.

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

Or run directly from GitHub (`github:kc-3333/linecut-mcp`) or a local Node 18+ clone (`node /path/to/linecut-mcp/bin/cli.mjs mcp`).

### MCP Tools (7) & Native Workflow Prompts (5)
- `search_icons(query, category?, includePro?, tier?, limit?)`: Semantic & keyword search across Free + Pro catalogs (including stock tickers like `AAPL` or `0700.HK` when `LINECUT_API_KEY` is active).
- `get_icon_svg(name, style?, size?, strokeWidth?, color?, secondaryColor?, brandColorMode?, family?)`: Output standalone sanitized `<svg>` across `outline`, `filled`, or any of the 12 Pro styles.
- `get_icon_component(name, format?, style?, size?, strokeWidth?, color?, secondaryColor?, brandColorMode?, family?)`: Generate typed components for `react`, `vue`, `svelte`, `rust-leptos`, `rust-dioxus`, `go-templ`, `flutter`, `swift`, `python`, `html`, or `svg`.
- `batch_get_icons(names, format?, style?, size?, strokeWidth?, color?, secondaryColor?, brandColorMode?, family?)`: Fetch up to 25 owned components in one roundtrip with filenames and missing-slug validation.
- `pro_status()`: Confirm active `LINECUT_API_KEY` tier, supported styles, and live catalog totals.
- `list_categories()`: Return all Free icon categories cleanly.
- `compose_logo(primaryIcon, secondaryIcon?, brandName?, layout?, style?, fgColor?, bgColor?, accentColor?, size?, strokeWidth?)`: Generate a `mark`, `lockup`, `badge`, `container`, or `knockout` logo SVG with 16px favicon legibility telemetry and a live `linecut.dev` Proof Sheet URL (`?src=mcp`).
- **Native MCP Prompts (`prompts/list`, `prompts/get`):** `upgrade_project_icons`, `replace_emojis_with_icons`, `ui_state_pair`, `brand_my_app`, `scaffold_icon_set`.

---

## 2. CLI

```bash
# Search Free + Pro icons
npx -y linecut-mcp search crown --include-pro --json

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
