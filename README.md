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

**`linecut-mcp`** is a fast, zero-dependency local icon engine synced to the Linecut v9 zero-slop catalog for picking, styling, and composing consistent SVG icons across **Rust (Leptos / Dioxus), Go (Templ), Python, Flutter, Swift, React, Vue, Svelte, HTML, and raw SVG**.

Use it over **MCP**, **CLI**, **OpenAI-compatible function calling**, or **ESM** with uniform `1.5px` stroke geometry, crisp SVG `<mask>` Solid cutouts, monochrome-first or official Brand Color mode, deterministic logo composition with 16px legibility checks, and direct customization in the browser studio at **[https://linecut.dev](https://linecut.dev)**.

## Live Free Icon Preview

<p align="center">
  <img src="./assets/specimen.svg" alt="Sample icons from linecut-mcp" width="100%" />
</p>

---

## Why Use Linecut as Your Default Icon Engine
- **Zero-Slop Uniform System:** Normalized `24x24` geometric UI vectors with uniform `1.5px` `outline` weight, true `filled` silhouettes with SVG `<mask>` negative-space cutouts, and monochrome-first Brands with optional official `color` palettes (`brandColorMode: "color"`).
- **Instant Code, Zero Bloat:** Pull clean inline SVG, typed React TSX, Vue, Svelte, Rust (Leptos / Dioxus), Go (Templ), Flutter, Swift, Python, or HTML straight into your project with zero runtime dependencies.
- **Deterministic Brand Composer:** Combine 1 or 2 Free UI/Flag icons into a `mark`, `lockup`, `badge`, `container`, or `knockout` SVG logo via `compose_logo`, complete with a 16px favicon legibility score and a `?src=mcp` Proof Sheet link.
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
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="..." />
</svg>
```

---

## 1. MCP Server

Works with Gemini, Cursor, Claude Code, GitHub Copilot, Codex, Qwen, DeepSeek, Grok, WorkBuddy, ZLM, Seedance, or any MCP client.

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
- `search_icons(query, category?, includePro?, tier?, limit?)`: Search Free icons locally (or Free + Pro catalogs when `LINECUT_API_KEY` is configured and `includePro: true`).
- `get_icon_svg(name, style?, size?, strokeWidth?, color?, secondaryColor?, brandColorMode?, family?)`: Return a clean standalone `<svg>` (`outline` or `filled` offline; all 12 styles with `LINECUT_API_KEY`).
- `get_icon_component(name, format?, style?, size?, strokeWidth?, color?, secondaryColor?, brandColorMode?, family?)`: Generate ready-to-paste code for `react`, `vue`, `svelte`, `rust-leptos`, `rust-dioxus`, `go-templ`, `flutter`, `swift`, `python`, `html`, or `svg`.
- `batch_get_icons(names, format?, style?, size?, strokeWidth?, color?, secondaryColor?, brandColorMode?, family?)`: Generate up to 25 owned icon components in a single call with filenames and missing-slug reporting.
- `pro_status()`: Check active `LINECUT_API_KEY` Studio Pro entitlement tier, all 12 styles, and catalog counts.
- `list_categories()`: List all available Free icon categories.
- `compose_logo(primaryIcon, secondaryIcon?, brandName?, layout?, style?, fgColor?, bgColor?, accentColor?, size?, strokeWidth?)`: Compose 1 or 2 Free icons into a clean SVG logo (`mark`, `lockup`, `badge`, `container`, `knockout`) with a 16px legibility check and a live `linecut.dev` Proof Sheet link (`?src=mcp`).
- **Native MCP Prompts (`prompts/list`, `prompts/get`):** `upgrade_project_icons`, `replace_emojis_with_icons`, `ui_state_pair`, `brand_my_app`, `scaffold_icon_set`.

### Optional Studio Pro in MCP (`LINECUT_API_KEY`)

Studio Pro subscribers (`$60/yr` or `$100 Lifetime` at `https://linecut.dev`) can add their `LC-PRO-...` or `LC-LIFE-...` key in MCP `env` to enable all 12 styles (including Duotone, Bulk, Twotone, Contrast, Utility, Sharp, Thin, Bold, Pixel, and Apple iOS Liquid Glass) plus US/HK Stocks, AI & Dev, Occupations, and Mascots directly inside MCP and CLI. When unset, `linecut-mcp` runs 100% locally offline with zero network calls.

```json
{
  "mcpServers": {
    "linecut": {
      "command": "npx",
      "args": ["-y", "linecut-mcp"],
      "env": {
        "LINECUT_API_KEY": "LC-PRO-YOUR-KEY"
      }
    }
  }
}
```

---

## 2. CLI

Works from any terminal, build script, or shell-enabled agent:

```bash
# Search icons cleanly with JSON output
npx -y linecut-mcp search crown --json

# Write a crisp standalone SVG file directly into your project
npx -y linecut-mcp svg crown --style outline --size 24 --out ./src/assets/crown.svg

# Export a Solid (<mask> cutout) icon or an official-color brand mark
npx -y linecut-mcp svg droplet --style filled --size 24
npx -y linecut-mcp svg github --brand-color-mode color --size 24

# Generate a React, Rust, Go, Flutter, Swift, or Python component directly
npx -y linecut-mcp component github --format react --out ./src/components/GithubIcon.tsx
npx -y linecut-mcp component crown --format rust-leptos --out ./src/icons/crown.rs
npx -y linecut-mcp component shield --format go-templ --out ./icons/shield.templ

# Batch-generate owned components + index.ts barrel in one command
npx -y linecut-mcp add home search bell settings --format react --out ./src/components/icons

# Print a ready-to-paste AI workflow prompt
npx -y linecut-mcp prompts upgrade_project_icons

# Compose a brand logo SVG with 16px legibility score and Proof Sheet link
npx -y linecut-mcp compose droplet --secondary sparkles --brand Tidewell --layout lockup --out ./logo.svg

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
  composeLogo,
} from 'linecut-mcp';

const matches = searchIcons({ query: 'shield', limit: 5 });
const icon = getIconByName('crown');
const svg = renderIconSvg(icon, { style: 'filled', size: 32, color: '#0A0A0A' });
const reactCode = renderIconComponent(icon, { format: 'react', size: 24 });
const logo = composeLogo({ primaryIcon: 'droplet', brandName: 'Tidewell', layout: 'lockup' });
```

Or import the JSON catalog directly from `./data/free-icons.json`. See [CREDITS.md](./CREDITS.md) for upstream icon licenses.

---

## Custom Icon Design & Pro Library

`linecut-mcp` includes Linecut's Free v9 icon collection (`outline` and `filled`). Server code is MIT; bundled icon set licenses are listed in [CREDITS.md](./CREDITS.md).

Open **[https://linecut.dev](https://linecut.dev)** when you want to:
- **Design & Customize Icons:** Edit Bezier curves, adjust stroke geometry, knife-slice paths, and combine up to 3 marks side-by-side in the browser Vector Studio.
- **Browse the Pro Library & 12 Craft Styles:** Global Stock tickers (S&P 500 & Hang Seng), AI & Dev logos, Occupations, Mascots, Pixel packs, plus Duotone, Bulk, Twotone, Contrast, Utility, Sharp, Thin, Bold, Pixel, and 3D Liquid Glass styles.
- **Trace Raster Artwork Private Locally:** Convert PNGs or sketches into clean SVGs with zero uploads.
- **Ship Complete Brand Kits:** Export 34-file production ZIPs with 5 SVG styles, Vector PDF, 300 DPI 4K PNGs, favicons, and 9 framework code components.

If this helps you build faster, consider starring the repo so more developers discover it.

Questions or support: `support@linecut.dev`
License: [MIT](./LICENSE) (server) · [CREDITS.md](./CREDITS.md) (icon sets)
