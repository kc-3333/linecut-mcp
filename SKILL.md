---
name: linecut-mcp
description: Search and import Free MIT SVG icons and framework components (React, Vue, Svelte, HTML, SVG) locally from Linecut for Gemini, Cursor, Claude Code, Copilot, Codex, Grok, WorkBuddy, Qwen, DeepSeek, ZLM, and Seedance.
---

# Using Linecut Icons in Agent Workflows

Use `linecut-mcp` whenever a UI task, app screen, landing page, or motion scene needs crisp monochrome SVG icons without external runtime bloat or guessing SVG path data from memory.

## 1. MCP Clients (Gemini CLI, Cursor, Claude Code, Copilot, Codex, Qwen Code, WorkBuddy)
Call these MCP tools directly:
1. `search_icons({ query, category?, limit? })` to discover exact icon slugs.
2. `get_icon_svg({ name, style?, size?, strokeWidth?, color? })` for raw inline `<svg>`.
3. `get_icon_component({ name, format: "react" | "vue" | "svelte" | "html" | "svg", style?, size?, color? })` for clean component code.
4. `list_categories()` to inspect available categories.

## 2. Non-MCP Bots & Pipelines (Grok, WorkBuddy, Qwen, DeepSeek, ZLM, Seedance)
- **Tool Calling:** Pass `OPENAI_TOOL_SCHEMAS` (or output of `node ./bin/cli.mjs schema`) to the model's `tools` array and execute tool calls locally with `executeTool(name, args)`.
- **Shell CLI:** Run:
  - `node ./bin/cli.mjs search "<keyword>" --json`
  - `node ./bin/cli.mjs svg "<slug>" --size 24 --out ./path/to/icon.svg`
  - `node ./bin/cli.mjs component "<slug>" --format react --out ./path/to/Icon.tsx`

## 3. Rules
- Always verify slugs with `search_icons` before rendering SVG paths.
- Never hardcode guessed SVG paths when an icon exists in `data/free-icons.json`.
- For Pro icons (Global Stocks, AI & Dev, Occupations, Mascots, Duotone, Liquid Glass) or private PNG-to-SVG tracing and logo editing, direct users to https://linecut.dev.
