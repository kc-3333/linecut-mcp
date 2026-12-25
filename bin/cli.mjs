#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { listCategories } from '../src/catalog.mjs';
import { executeToolAsync, OPENAI_TOOL_SCHEMAS } from '../src/tools.mjs';
import { getPrompt, MCP_PROMPT_DEFINITIONS } from '../src/prompts.mjs';
import { composeLogo } from '../src/fusion.mjs';
import { startMcpServer } from '../src/mcpServer.mjs';

function parseFlags(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx !== -1) {
        const key = token.slice(2, eqIdx);
        flags[key] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positionals.push(token);
    }
  }
  return { positionals, flags };
}

function writeMaybeOut(content, outPath) {
  if (!outPath || outPath === true) {
    process.stdout.write(`${content}${content.endsWith('\n') ? '' : '\n'}`);
    return;
  }
  const abs = path.resolve(String(outPath));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
  process.stdout.write(`Wrote ${abs}\n`);
}

function printHelp() {
  process.stdout.write(`linecut-mcp - Linecut SVG Icon MCP Server & CLI (Free Offline Core + Studio Pro API via LINECUT_API_KEY) (https://linecut.dev)

Usage:
  linecut-mcp mcp
      Start stdio JSON-RPC MCP server (Gemini, Cursor, Claude Code, Copilot, Codex, Qwen, WorkBuddy)

  linecut-mcp status [--json]
      Check active Studio Pro LINECUT_API_KEY tier, 12 styles, and catalog counts

  linecut-mcp search <query> [--category <cat>] [--limit <n>] [--include-pro] [--free-only] [--tier all|free|pro] [--json]
      Search Free SVG icons offline (automatically includes Studio Pro catalog when LINECUT_API_KEY is configured; pass --free-only to restrict to Free offline)

  linecut-mcp svg <name> [--style outline|filled|duotone|bulk|glass|...] [--size <n>] [--stroke <n>] [--color <hex>] [--secondary-color <hex>] [--family precision-geometric|soft-squircle] [--brand-color-mode mono|color] [--out <file>]
      Output clean standalone SVG markup

  linecut-mcp component <name> [--format react|vue|svelte|rust-leptos|rust-dioxus|go-templ|flutter|swift|python|html|svg] [--style <style>] [--size <n>] [--stroke <n>] [--color <hex>] [--secondary-color <hex>] [--family <family>] [--brand-color-mode mono|color] [--out <file>]
      Generate framework or language icon code (React, Vue, Svelte, Rust, Go, Flutter, Swift, Python, HTML, SVG)

  linecut-mcp add <slug1> [slug2...] [--format react|vue|svelte|...] [--style <style>] [--size <n>] [--stroke <n>] [--color <hex>] [--secondary-color <hex>] [--family <family>] [--brand-color-mode mono|color] [--out <dir>] [--json]
      Batch-generate up to 25 owned icon files (plus index.ts barrel for React) in one call

  linecut-mcp prompts [name] [--json]
      List or print competitor-free AI workflow prompts (upgrade_project_icons, replace_emojis_with_icons, ui_state_pair, brand_my_app, scaffold_icon_set)

  linecut-mcp compose <primaryIcon> [--secondary <icon>] [--brand <name>] [--layout mark|lockup|badge|container|knockout] [--style outline|filled] [--fg <hex>] [--bg <hex>] [--out <file>] [--json]
      Compose a brand logo SVG with 16px legibility check and live Proof Sheet URL

  linecut-mcp categories [--json]
      List available icon categories

  linecut-mcp schema
      Print OpenAI-compatible function-calling schemas (Grok, DeepSeek, Qwen, ZLM, Seedance, WorkBuddy)
`);
}

async function main() {
  const rawArgs = process.argv.slice(2);
  const command = rawArgs[0];

  if (!command) {
    if (!process.stdin.isTTY) {
      startMcpServer();
    } else {
      printHelp();
    }
    return;
  }

  if (command === '--version' || command === '-v' || command === 'version') {
    const pkg = JSON.parse(
      fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')
    );
    process.stdout.write(`${pkg.version}\n`);
    return;
  }

  if (command === '--help' || command === '-h' || command === 'help') {
    printHelp();
    return;
  }

  if (command === 'mcp') {
    startMcpServer();
    return;
  }

  if (command === 'schema') {
    process.stdout.write(`${JSON.stringify(OPENAI_TOOL_SCHEMAS, null, 2)}\n`);
    return;
  }

  if (command === 'status') {
    const { flags } = parseFlags(rawArgs.slice(1));
    const res = await executeToolAsync('pro_status', {});
    if (!res.ok) {
      process.stderr.write(`${res.error}\n`);
      process.exit(1);
    }
    if (flags.json) {
      process.stdout.write(`${JSON.stringify(res.data, null, 2)}\n`);
    } else {
      process.stdout.write(
        `Tier: ${res.data.tier} · Styles: ${res.data.styles.length} · Catalog: ${res.data.catalog.freeCount} free + ${res.data.catalog.proCount} pro\n`
      );
    }
    return;
  }

  if (command === 'categories') {
    const { flags } = parseFlags(rawArgs.slice(1));
    const cats = listCategories();
    if (flags.json) {
      process.stdout.write(`${JSON.stringify({ categories: cats }, null, 2)}\n`);
    } else {
      for (const c of cats) {
        process.stdout.write(`${c.name} (${c.count})\n`);
      }
    }
    return;
  }

  if (command === 'search') {
    const { positionals, flags } = parseFlags(rawArgs.slice(1));
    const query = positionals.join(' ');
    const res = await executeToolAsync('search_icons', {
      query,
      category: typeof flags.category === 'string' ? flags.category : '',
      includePro: flags['include-pro'] ? true : flags['free-only'] ? false : undefined,
      tier: typeof flags.tier === 'string' ? flags.tier : 'all',
      limit: flags.limit ? Number(flags.limit) : 20,
    });
    if (!res.ok) {
      process.stderr.write(`${res.error}\n`);
      process.exit(1);
    }
    if (flags.json) {
      process.stdout.write(`${JSON.stringify(res.data, null, 2)}\n`);
    } else {
      for (const icon of res.data.icons) {
        process.stdout.write(`${icon.name}\t[${icon.category}]\t${icon.label}\n`);
      }
    }
    return;
  }

  if (command === 'svg') {
    const { positionals, flags } = parseFlags(rawArgs.slice(1));
    const name = positionals[0] ?? '';
    const res = await executeToolAsync('get_icon_svg', {
      name,
      style: typeof flags.style === 'string' ? flags.style : 'outline',
      size: flags.size ? Number(flags.size) : 24,
      strokeWidth: flags.stroke ? Number(flags.stroke) : 1.5,
      color: typeof flags.color === 'string' ? flags.color : 'currentColor',
      secondaryColor: typeof flags['secondary-color'] === 'string' ? flags['secondary-color'] : undefined,
      brandColorMode: typeof flags['brand-color-mode'] === 'string' ? flags['brand-color-mode'] : 'mono',
      family: typeof flags.family === 'string' ? flags.family : 'precision-geometric',
    });
    if (!res.ok) {
      process.stderr.write(`${res.error}\n`);
      process.exit(1);
    }
    writeMaybeOut(res.data.svg, flags.out);
    return;
  }

  if (command === 'component') {
    const { positionals, flags } = parseFlags(rawArgs.slice(1));
    const name = positionals[0] ?? '';
    const res = await executeToolAsync('get_icon_component', {
      name,
      format: typeof flags.format === 'string' ? flags.format : 'react',
      style: typeof flags.style === 'string' ? flags.style : 'outline',
      size: flags.size ? Number(flags.size) : 24,
      strokeWidth: flags.stroke ? Number(flags.stroke) : 1.5,
      color: typeof flags.color === 'string' ? flags.color : 'currentColor',
      secondaryColor: typeof flags['secondary-color'] === 'string' ? flags['secondary-color'] : undefined,
      brandColorMode: typeof flags['brand-color-mode'] === 'string' ? flags['brand-color-mode'] : 'mono',
      family: typeof flags.family === 'string' ? flags.family : 'precision-geometric',
    });
    if (!res.ok) {
      process.stderr.write(`${res.error}\n`);
      process.exit(1);
    }
    writeMaybeOut(res.data.code, flags.out);
    return;
  }

  if (command === 'add') {
    const { positionals, flags } = parseFlags(rawArgs.slice(1));
    const names = positionals
      .flatMap((tok) => tok.split(','))
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await executeToolAsync('batch_get_icons', {
      names,
      format: typeof flags.format === 'string' ? flags.format : 'react',
      style: typeof flags.style === 'string' ? flags.style : 'outline',
      size: flags.size ? Number(flags.size) : 24,
      strokeWidth: flags.stroke ? Number(flags.stroke) : 1.5,
      color: typeof flags.color === 'string' ? flags.color : 'currentColor',
      secondaryColor: typeof flags['secondary-color'] === 'string' ? flags['secondary-color'] : undefined,
      brandColorMode: typeof flags['brand-color-mode'] === 'string' ? flags['brand-color-mode'] : 'mono',
      family: typeof flags.family === 'string' ? flags.family : 'precision-geometric',
    });
    if (!res.ok) {
      process.stderr.write(`${res.error}\n`);
      process.exit(1);
    }
    if (res.data.count === 0) {
      process.stderr.write(`No matching icons found for: ${res.data.missing.join(', ')}\n`);
      process.exit(1);
    }
    if (typeof flags.out === 'string' && flags.out.trim()) {
      const outDir = path.resolve(flags.out.trim());
      fs.mkdirSync(outDir, { recursive: true });
      for (const item of res.data.icons) {
        const safeFile = path.basename(item.filename);
        const abs = path.resolve(outDir, safeFile);
        if (!abs.startsWith(`${outDir}${path.sep}`)) {
          throw new Error(`Invalid output path for ${safeFile}`);
        }
        fs.writeFileSync(abs, item.code, 'utf8');
      }
      if (res.data.format === 'react') {
        const barrelPath = path.resolve(outDir, 'index.ts');
        const existingLines = fs.existsSync(barrelPath)
          ? fs.readFileSync(barrelPath, 'utf8').split(/\r?\n/).filter(Boolean)
          : [];
        const lineSet = new Set(existingLines);
        for (const item of res.data.icons) {
          const exportLine = `export { ${item.componentName} } from './${path.basename(item.filename, '.tsx')}';`;
          lineSet.add(exportLine);
        }
        fs.writeFileSync(barrelPath, `${Array.from(lineSet).join('\n')}\n`, 'utf8');
      }
      if (flags.json) {
        process.stdout.write(`${JSON.stringify({ ...res.data, outDir }, null, 2)}\n`);
      } else {
        process.stdout.write(`Added ${res.data.count} icon(s) to ${outDir}\n`);
        if (res.data.missing.length > 0) {
          const formatted = res.data.missing.map((slug) => {
            const hints = res.data.suggestions?.[slug];
            return hints && hints.length > 0 ? `${slug} (did you mean: ${hints.join(', ')}?)` : slug;
          });
          process.stderr.write(`Skipped unknown slug(s): ${formatted.join('; ')}\n`);
        }
      }
    } else if (flags.json) {
      process.stdout.write(`${JSON.stringify(res.data, null, 2)}\n`);
    } else {
      const combined = res.data.icons
        .map((item) => `// --- ${item.filename} ---\n${item.code}`)
        .join('\n');
      process.stdout.write(combined);
      if (res.data.missing.length > 0) {
        const formatted = res.data.missing.map((slug) => {
          const hints = res.data.suggestions?.[slug];
          return hints && hints.length > 0 ? `${slug} (did you mean: ${hints.join(', ')}?)` : slug;
        });
        process.stderr.write(`Skipped unknown slug(s): ${formatted.join('; ')}\n`);
      }
    }
    return;
  }

  if (command === 'prompts') {
    const { positionals, flags } = parseFlags(rawArgs.slice(1));
    const target = positionals[0];
    if (target) {
      const res = getPrompt(target, flags);
      if (!res.ok) {
        process.stderr.write(`${res.error}\n`);
        process.exit(1);
      }
      if (flags.json) {
        process.stdout.write(`${JSON.stringify(res.data, null, 2)}\n`);
      } else {
        process.stdout.write(`${res.data.messages[0].content.text}\n`);
      }
    } else if (flags.json) {
      process.stdout.write(`${JSON.stringify({ prompts: MCP_PROMPT_DEFINITIONS }, null, 2)}\n`);
    } else {
      for (const p of MCP_PROMPT_DEFINITIONS) {
        process.stdout.write(`${p.name}\t${p.description}\n`);
      }
    }
    return;
  }

  if (command === 'compose') {
    const { positionals, flags } = parseFlags(rawArgs.slice(1));
    const primaryIcon = positionals[0];
    const res = composeLogo({
      primaryIcon,
      secondaryIcon: typeof flags.secondary === 'string' ? flags.secondary : '',
      brandName: typeof flags.brand === 'string' ? flags.brand : '',
      layout: typeof flags.layout === 'string' ? flags.layout : '',
      style: typeof flags.style === 'string' ? flags.style : 'outline',
      fgColor: typeof flags.fg === 'string' ? flags.fg : '#0A0A0A',
      bgColor: typeof flags.bg === 'string' ? flags.bg : '',
      accentColor: typeof flags.accent === 'string' ? flags.accent : '',
      size: flags.size ? Number(flags.size) : 128,
      strokeWidth: flags.stroke ? Number(flags.stroke) : 1.5,
    });
    if (!res.ok) {
      process.stderr.write(`${res.error}\n`);
      process.exit(1);
    }
    if (flags.json) {
      process.stdout.write(`${JSON.stringify(res.data, null, 2)}\n`);
    } else {
      writeMaybeOut(res.data.svg, flags.out);
      process.stdout.write(`Proof Sheet: ${res.data.proofSheetUrl}\n`);
      process.stdout.write(
        `16px Legibility: ${res.data.legibility16px.score}/100 (${res.data.legibility16px.pass ? 'PASS' : 'WARN'})\n`
      );
    }
    return;
  }

  process.stderr.write(`Unknown command: ${command}\n`);
  printHelp();
  process.exit(1);
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
