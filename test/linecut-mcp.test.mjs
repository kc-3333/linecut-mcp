import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import {
  ALL_ICON_STYLES,
  __clearProSessionCacheForTests,
  composeLogo,
  executeTool,
  executeToolAsync,
  getIconByName,
  getPrompt,
  listCategories,
  MCP_PROMPT_DEFINITIONS,
  MCP_TOOL_DEFINITIONS,
  OPENAI_TOOL_SCHEMAS,
  renderIconComponent,
  renderIconSvg,
  searchIcons,
  suggestIconSlugs,
  wrapSvgAsComponent,
} from '../src/index.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const CLI_PATH = path.join(ROOT_DIR, 'bin', 'cli.mjs');

test('free-icons.json strictly excludes Pro icons, Pro categories, and Pro duotone geometry', () => {
  const catalog = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, 'data', 'free-icons.json'), 'utf8')
  );
  assert.ok(Array.isArray(catalog.icons) && catalog.icons.length > 15000);
  assert.ok(Array.isArray(catalog.categories) && catalog.categories.length > 15);

  const forbiddenCategories = new Set([
    'US Stocks',
    'S&P 500',
    'HK Stocks',
    'Hang Seng Index',
    'Occupations',
    'Mascots',
    'Pixel',
    'Trading & Charting',
    'Global Signature Foods',
  ]);

  for (const cat of catalog.categories) {
    assert.equal(forbiddenCategories.has(cat.name), false, `Forbidden Pro category: ${cat.name}`);
  }

  const seenSlugs = new Set();
  for (const icon of catalog.icons) {
    assert.equal(seenSlugs.has(icon.n), false, `Duplicate slug detected: ${icon.n}`);
    seenSlugs.add(icon.n);
    assert.equal(icon.t, undefined, `Pro tier field leaked on ${icon.n}`);
    assert.equal(icon.d, undefined, `Pro duotone field leaked on ${icon.n}`);
    assert.equal(icon.tk, undefined, `Stock ticker field leaked on ${icon.n}`);
    assert.equal(forbiddenCategories.has(icon.c), false, `Pro item category leaked on ${icon.n}`);
    assert.ok(Array.isArray(icon.p) && icon.p.length > 0, `Empty geometry on ${icon.n}`);
    const serialized = JSON.stringify({ p: icon.p, f: icon.f, cp: icon.cp });
    assert.equal(serialized.includes('url(#'), false, `Broken url(# ref on ${icon.n}`);
  }
});

test('public repo copy is clean: zero private email, zero hardcoded counts, zero em-dashes, includes all bots', () => {
  const filesToCheck = [
    'README.md',
    'SKILL.md',
    'llms.txt',
    'CONTRIBUTING.md',
    'SECURITY.md',
    'server.json',
    'package.json',
    path.join('assets', 'hero-showcase.png'),
    path.join('assets', 'real-world-showcase.png'),
    path.join('assets', 'optical-craft-grid.png'),
    path.join('assets', 'one-prompt-before-after.png'),
    path.join('assets', 'studio-pro-showcase.png'),
    path.join('src', 'catalog.mjs'),
    path.join('src', 'solidCompiler.mjs'),
    path.join('src', 'fusion.mjs'),
    path.join('src', 'index.d.ts'),
    path.join('src', 'tools.d.ts'),
    path.join('src', 'tools.mjs'),
    path.join('src', 'prompts.mjs'),
    path.join('src', 'proClient.mjs'),
    path.join('src', 'mcpServer.mjs'),
    path.join('bin', 'cli.mjs'),
  ];

  const competitorFreeFiles = new Set([
    'README.md',
    'SKILL.md',
    'llms.txt',
    'server.json',
    'package.json',
    path.join('src', 'index.d.ts'),
    path.join('src', 'tools.d.ts'),
    path.join('src', 'tools.mjs'),
    path.join('src', 'prompts.mjs'),
    path.join('src', 'proClient.mjs'),
    path.join('src', 'mcpServer.mjs'),
    path.join('bin', 'cli.mjs'),
  ]);
  const bannedCompetitors = /\b(lucide|heroicons|font\s*awesome|hugeicons|figma|canva|kittl|windsurf)\b/i;
  const bannedUnlock = /\bunlock(s|ed)?\b/i;
  const binaryExts = new Set(['.png']);
  for (const rel of filesToCheck) {
    const absPath = path.join(ROOT_DIR, rel);
    assert.ok(fs.existsSync(absPath), `Missing expected asset or source file: ${rel}`);
    if (binaryExts.has(path.extname(rel))) continue;
    const content = fs.readFileSync(absPath, 'utf8');
    assert.equal(/kokcheanchia/i.test(content), false, `Private email found in ${rel}`);
    assert.equal(/6,885|3,547|3,338/.test(content), false, `Hardcoded count found in ${rel}`);
    assert.equal(/windsurf/i.test(content), false, `Disallowed Windsurf reference in ${rel}`);
    if (competitorFreeFiles.has(rel)) {
      assert.equal(bannedCompetitors.test(content), false, `Disallowed competitor reference in ${rel}`);
      assert.equal(bannedUnlock.test(content), false, `Banned word "unlock" found in ${rel}`);
    }
    assert.equal(content.includes('\u2014'), false, `Em-dash found in ${rel}`);
  }

  const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const pngAsset of [
    'hero-showcase.png',
    'real-world-showcase.png',
    'optical-craft-grid.png',
    'one-prompt-before-after.png',
    'studio-pro-showcase.png',
  ]) {
    const buf = fs.readFileSync(path.join(ROOT_DIR, 'assets', pngAsset));
    assert.ok(buf.subarray(0, 8).equals(PNG_SIG), `Invalid PNG signature: ${pngAsset}`);
    assert.ok(buf.length > 20_000, `Unexpectedly tiny PNG showcase: ${pngAsset}`);
  }
  for (const oldSvg of ['banner.svg', 'before-after.svg', 'specimen.svg', 'pro-showcase.svg']) {
    assert.equal(fs.existsSync(path.join(ROOT_DIR, 'assets', oldSvg)), false, `Stale SVG should be removed: ${oldSvg}`);
  }

  const readme = fs.readFileSync(path.join(ROOT_DIR, 'README.md'), 'utf8');
  assert.equal(/img\.shields\.io|for-the-badge/i.test(readme), false, 'README must not use Shields.io CTA badges');
  assert.equal(/<a\b[^>]*>\s+<img\b/i.test(readme) || /<img\b[^>]*>\s+<\/a>/i.test(readme), false, 'README image links must not have inner whitespace that draws underline dots');
  assert.equal(/\.\/assets\/[^"'\s)]+\.svg(?:["'\s)]|$)/i.test(readme), false, 'README must reference new Retina PNG assets instead of deleted SVG banners');
  for (const section of [
    'MCP Server',
    'CLI',
    'Function Calling',
    'Direct JS / ESM Import',
    'https://linecut.dev',
  ]) {
    assert.ok(readme.includes(section), `README.md missing expected section: ${section}`);
  }
});

test('searchIcons, listCategories, renderIconSvg, and renderIconComponent generate valid SVG and components', () => {
  const cats = listCategories();
  assert.ok(cats.some((c) => c.name === 'Brands'));
  assert.ok(cats.some((c) => c.name === 'Flags' && c.count >= 351));

  const ukFlags = searchIcons({ query: 'uk', category: 'Flags', limit: 5 });
  assert.ok(ukFlags.icons.some((i) => i.name === 'united-kingdom'));
  const japanFlag = getIconByName('japan');
  assert.ok(japanFlag && japanFlag.c === 'Flags');
  const japanSvg = renderIconSvg(japanFlag, { size: 32 });
  assert.match(japanSvg, /viewBox="0 0 64 64"/);
  assert.match(japanSvg, /opacity="0\.22"/);

  const searchRes = searchIcons({ query: 'github', limit: 5 });
  assert.ok(searchRes.totalMatches >= 1);
  assert.ok(searchRes.icons.some((i) => i.name.includes('github')));

  for (const intentQuery of ['api key', 'deploy', 'billing', 'payment', 'auth', 'analytics']) {
    const intentRes = searchIcons({ query: intentQuery, limit: 5 });
    assert.ok(intentRes.totalMatches >= 1, `Expected results for "${intentQuery}"`);
  }
  const aiRes = searchIcons({ query: 'ai', limit: 5 });
  assert.ok(
    aiRes.icons.some(
      (i) =>
        i.category === 'AI & Dev' ||
        i.name === 'bot' ||
        i.name === 'brain' ||
        i.name.includes('sparkle') ||
        i.name.includes('ai')
    )
  );
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'CREDITS.md')), 'CREDITS.md must exist');

  const crown = getIconByName('crown');
  assert.ok(crown);

  const outlineSvg = renderIconSvg(crown, { style: 'outline', size: 32, strokeWidth: 2, color: '#0A0A0A' });
  assert.match(outlineSvg, /^<svg[^>]*width="32"[^>]*height="32"[^>]*fill="none"[^>]*stroke="#0A0A0A"/);
  assert.match(outlineSvg, /<\/svg>$/);

  const defaultOutlineSvg = renderIconSvg(crown);
  assert.match(defaultOutlineSvg, /stroke-width="1\.5"/);

  const filledSvg = renderIconSvg(crown, { style: 'filled', size: 24 });
  assert.match(filledSvg, /^<svg[^>]*width="24"[^>]*>.*<\/svg>$/s);
  assert.equal(filledSvg.includes('fill-opacity="0.22"'), false);

  const brandIcon = getIconByName('adidas');
  assert.ok(brandIcon);
  const brandSvg = renderIconSvg(brandIcon, { color: '#111111' });
  assert.match(brandSvg, /fill="#111111"/);

  const monsterBrand = getIconByName('brand-monster');
  assert.ok(monsterBrand && monsterBrand.s === 'brand');
  const monsterMonoSvg = renderIconSvg(monsterBrand, { brandColorMode: 'mono', color: '#0A0A0A' });
  assert.match(monsterMonoSvg, /fill="#0A0A0A"/);
  assert.equal(monsterMonoSvg.includes('#95D600'), false);
  const monsterColorSvg = renderIconSvg(monsterBrand, { brandColorMode: 'color' });
  assert.match(monsterColorSvg, /#95D600/);

  const githubBrand = getIconByName('github');
  assert.ok(githubBrand && githubBrand.s === 'brand');
  const githubColorReact = renderIconComponent(githubBrand, { format: 'react', brandColorMode: 'color' });
  assert.match(githubColorReact, /fill="#[0-9a-fA-F]{3,8}"/);

  const react = renderIconComponent(crown, { format: 'react', size: 20 });
  assert.match(react, /export interface CrownIconProps extends React\.SVGProps<SVGSVGElement>/);
  assert.match(react, /export function CrownIcon/);
  assert.match(react, /strokeWidth=\{strokeWidth\}/);

  const vue = renderIconComponent(crown, { format: 'vue' });
  assert.match(vue, /^<template>\n\s+<svg/);

  const svelte = renderIconComponent(crown, { format: 'svelte' });
  assert.match(svelte, /^<svg/);

  const leptos = renderIconComponent(crown, { format: 'rust-leptos', size: 24 });
  assert.match(leptos, /use leptos::prelude::\*;/);
  assert.match(leptos, /pub fn CrownIcon\(/);

  const dioxus = renderIconComponent(crown, { format: 'rust-dioxus', size: 24 });
  assert.match(dioxus, /use dioxus::prelude::\*;/);
  assert.match(dioxus, /rsx! \{/);
  assert.match(dioxus, /stroke_linecap: "round"/);

  const goTempl = renderIconComponent(crown, { format: 'go-templ', size: 20 });
  assert.match(goTempl, /package icons/);
  assert.match(goTempl, /templ CrownIcon\(size int, color string\)/);

  const flutter = renderIconComponent(crown, { format: 'flutter', size: 24 });
  assert.match(flutter, /class CrownIcon extends StatelessWidget/);
  assert.match(flutter, /SvgPicture\.string/);

  const swift = renderIconComponent(crown, { format: 'swift', size: 24 });
  assert.match(swift, /public enum LinecutIcons/);
  assert.match(swift, /crownIconSvg/);

  const python = renderIconComponent(crown, { format: 'python', size: 24 });
  assert.match(python, /def crown_svg\(size: int = 24/);
  assert.match(python, /from html import escape/);
  assert.equal(python.includes('{safe_color}') && !python.includes('.replace("{safe_color}"'), true);
});

test('OPENAI_TOOL_SCHEMAS and executeTool work cleanly for OpenAI-compatible bots', () => {
  assert.equal(OPENAI_TOOL_SCHEMAS.length, 7);
  assert.equal(MCP_TOOL_DEFINITIONS.length, 7);
  assert.equal(MCP_PROMPT_DEFINITIONS.length, 5);
  for (const schema of OPENAI_TOOL_SCHEMAS) {
    assert.equal(schema.type, 'function');
    assert.ok(schema.function.name);
    assert.equal(schema.function.parameters.type, 'object');
  }

  const out = executeTool('get_icon_component', { name: 'crown', format: 'react', size: 24 });
  assert.equal(out.ok, true);
  assert.match(out.data.code, /CrownIcon/);

  const batchOut = executeTool('batch_get_icons', {
    names: ['home', 'search', 'home', 'nonexistent-icon-xyz'],
    format: 'react',
    style: 'outline',
    size: 20,
  });
  assert.equal(batchOut.ok, true);
  assert.equal(batchOut.data.count, 2);
  assert.deepEqual(batchOut.data.missing, ['nonexistent-icon-xyz']);
  assert.equal(batchOut.data.icons[0].filename, 'HomeIcon.tsx');
  assert.equal(batchOut.data.icons[1].filename, 'SearchIcon.tsx');

  const emptyBatch = executeTool('batch_get_icons', { names: [] });
  assert.equal(emptyBatch.ok, false);

  const missing = executeTool('get_icon_svg', { name: 'nonexistent-icon-xyz' });
  assert.equal(missing.ok, false);
  assert.match(missing.error, /https:\/\/linecut\.dev/);
});

test('CLI subcommands execute cleanly via Node subprocess', () => {
  const searchStdout = execFileSync(process.execPath, [CLI_PATH, 'search', 'crown', '--json'], {
    encoding: 'utf8',
  });
  const searchJson = JSON.parse(searchStdout);
  assert.ok(searchJson.icons.some((i) => i.name === 'crown'));

  const svgStdout = execFileSync(process.execPath, [CLI_PATH, 'svg', 'crown', '--size', '28'], {
    encoding: 'utf8',
  });
  assert.match(svgStdout, /^<svg[^>]*width="28"/);

  const schemaStdout = execFileSync(process.execPath, [CLI_PATH, 'schema'], {
    encoding: 'utf8',
  });
  const schemas = JSON.parse(schemaStdout);
  assert.equal(schemas.length, 7);

  const rustStdout = execFileSync(
    process.execPath,
    [CLI_PATH, 'component', 'crown', '--format', 'rust-leptos'],
    { encoding: 'utf8' }
  );
  assert.match(rustStdout, /pub fn CrownIcon/);

  const promptsListStdout = execFileSync(process.execPath, [CLI_PATH, 'prompts', '--json'], {
    encoding: 'utf8',
  });
  const promptsParsed = JSON.parse(promptsListStdout);
  assert.equal(promptsParsed.prompts.length, 5);

  const promptText = execFileSync(
    process.execPath,
    [CLI_PATH, 'prompts', 'upgrade_project_icons', '--style', 'filled'],
    { encoding: 'utf8' }
  );
  assert.match(promptText, /batch_get_icons/);
  assert.match(promptText, /filled/);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'linecut-cli-add-'));
  try {
    execFileSync(
      process.execPath,
      [CLI_PATH, 'add', 'home', 'search', 'bell', '--format', 'react', '--out', tmpDir],
      { encoding: 'utf8' }
    );
    assert.ok(fs.existsSync(path.join(tmpDir, 'HomeIcon.tsx')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'SearchIcon.tsx')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'BellIcon.tsx')));
    const barrel = fs.readFileSync(path.join(tmpDir, 'index.ts'), 'utf8');
    assert.match(barrel, /export \{ HomeIcon \} from '\.\/HomeIcon';/);
    assert.match(barrel, /export \{ BellIcon \} from '\.\/BellIcon';/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('MCP stdio server responds cleanly to initialize, tools/list, and tools/call', async () => {
  const child = spawn(process.execPath, [CLI_PATH, 'mcp'], {
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    stdout += chunk;
  });
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
  });

  const requests = [
    {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } },
    },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
    {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'get_icon_svg', arguments: { name: 'crown', style: 'outline', size: 24 } },
    },
    { jsonrpc: '2.0', id: 4, method: 'prompts/list', params: {} },
    {
      jsonrpc: '2.0',
      id: 5,
      method: 'prompts/get',
      params: { name: 'upgrade_project_icons', arguments: { style: 'outline', framework: 'react' } },
    },
    {
      jsonrpc: '2.0',
      id: 6,
      method: 'prompts/get',
      params: { name: 'nonexistent_prompt_xyz' },
    },
  ];

  for (const msg of requests) {
    child.stdin.write(`${JSON.stringify(msg)}\n`);
  }
  child.stdin.end();

  await new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', (code) => {
      assert.equal(code, 0, `MCP exited with ${code}: ${stderr}`);
      resolve();
    });
  });

  const responses = stdout
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
  assert.equal(responses.length, 6);
  assert.equal(responses[0].id, 1);
  assert.equal(responses[0].result.serverInfo.name, 'linecut-mcp');
  assert.equal(responses[0].result.serverInfo.version, pkg.version);
  assert.ok(responses[0].result.capabilities.prompts);
  assert.match(responses[0].result.instructions, /LINECUT_API_KEY/);
  assert.match(responses[0].result.instructions, /Studio Pro/);
  assert.equal(responses[1].id, 2);
  assert.equal(responses[1].result.tools.length, 7);
  assert.equal(responses[2].id, 3);
  assert.equal(responses[2].result.isError, false);
  const payload = JSON.parse(responses[2].result.content[0].text);
  assert.equal(payload.name, 'crown');
  assert.match(payload.svg, /^<svg[^>]*width="24"/);
  assert.equal(responses[3].id, 4);
  assert.equal(responses[3].result.prompts.length, 5);
  assert.equal(responses[4].id, 5);
  assert.match(responses[4].result.messages[0].content.text, /upgrade|Standardize/i);
  assert.equal(responses[5].id, 6);
  assert.equal(responses[5].error.code, -32602);
});

test('all 5 MCP prompt workflows exist and avoid competitor names or banned buzzwords', () => {
  const promptBanned = /\b(unleash|supercharge|game-changer|seamless|elevate|streamline|delve|tapestry|pivotal|paramount|holistic|multifaceted|cutting-edge|unlock|unlocks|unlocked|windsurf|lucide|heroicons|hugeicons|figma|canva|kittl)\b/i;
  for (const def of MCP_PROMPT_DEFINITIONS) {
    const res = getPrompt(def.name, {});
    assert.equal(res.ok, true);
    const txt = res.data.messages[0].content.text;
    assert.equal(txt.includes('\u2014'), false, `${def.name} has em-dash`);
    assert.equal(promptBanned.test(txt), false, `${def.name} contains banned term`);
  }
});

test('compose_logo generates deterministic SVG, 16px legibility score, and ?src=mcp Proof Sheet link', () => {
  const res = executeTool('compose_logo', {
    primaryIcon: 'droplet',
    secondaryIcon: 'sparkles',
    brandName: 'Tidewell',
    layout: 'lockup',
    fgColor: '#0A0A0A',
    accentColor: '#2563EB',
  });
  assert.equal(res.ok, true);
  assert.match(res.data.svg, /<svg[^>]*role="img"/);
  assert.match(res.data.svg, /Tidewell/);
  assert.equal(res.data.layout, 'lockup');
  assert.equal(typeof res.data.legibility16px.score, 'number');
  assert.equal(typeof res.data.legibility16px.pass, 'boolean');

  const parsedUrl = new URL(res.data.proofSheetUrl);
  assert.equal(parsedUrl.origin, 'https://linecut.dev');
  assert.equal(parsedUrl.searchParams.get('view'), 'studio');
  assert.equal(parsedUrl.searchParams.get('src'), 'mcp');
  assert.equal(parsedUrl.searchParams.get('icon'), 'droplet');
  assert.equal(parsedUrl.searchParams.get('icon2'), 'sparkles');
  assert.equal(parsedUrl.searchParams.get('brand'), 'Tidewell');

  const containerRes = composeLogo({ primaryIcon: 'shield', layout: 'container', bgColor: '#111827' });
  assert.equal(containerRes.ok, true);
  assert.match(containerRes.data.svg, /<rect x="8" y="8" width="112" height="112" rx="26" fill="#111827"/);

  const cliOut = execFileSync(
    process.execPath,
    [CLI_PATH, 'compose', 'crown', '--brand', 'Royal', '--layout', 'badge', '--json'],
    { encoding: 'utf8' }
  );
  const cliParsed = JSON.parse(cliOut);
  assert.match(cliParsed.proofSheetUrl, /view=studio&src=mcp/);
  assert.equal(cliParsed.layout, 'badge');
});

test('v9 Solid <mask> compiler renders negative-space cutouts across SVG, React, and Flutter without gray fill fallback', () => {
  const catalog = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, 'data', 'free-icons.json'), 'utf8')
  );
  let maskIcon = null;
  for (const ic of catalog.icons) {
    if (ic.m === 'f' || ic.s === 'brand' || (ic.f && ic.f.length > 0)) continue;
    const svg = renderIconSvg(ic, { style: 'filled', size: 24, color: '#111111' });
    if (svg.includes('<mask id="lc-cut-')) {
      maskIcon = ic;
      break;
    }
  }
  assert.ok(maskIcon, 'Expected at least one stroke-native icon to compile with SVG <mask> cutouts');

  const solidSvg = renderIconSvg(maskIcon, { style: 'filled', size: 24, color: '#111111' });
  assert.match(solidSvg, /<defs>\s*<mask id="lc-cut-/);
  assert.match(solidSvg, /<g fill="#111111" mask="url\(#lc-cut-/);
  assert.equal(solidSvg.includes('fill-opacity="0.22"'), false);

  const solidReact = renderIconComponent(maskIcon, { format: 'react', style: 'filled', size: 24 });
  assert.match(solidReact, /<mask id="lcCut/);
  assert.match(solidReact, /<g fill=\{color\} mask="url\(#lcCut/);

  const solidFlutter = renderIconComponent(maskIcon, { format: 'flutter', style: 'filled', size: 24 });
  assert.match(solidFlutter, /<mask id="lc-cut-/);
  assert.match(solidFlutter, /fill="\$colorHex"/);
});

test('getPrompt validates enums and sanitizes unsafe prompt arguments', () => {
  const crafted = getPrompt('upgrade_project_icons', {
    style: 'outline; rm -rf /',
    framework: '$(whoami)',
    target_dir: '../../etc; pwn',
  });
  assert.equal(crafted.ok, true);
  const txt = crafted.data.messages[0].content.text;
  assert.match(txt, /uniform outline visual system \(react\)/);
  assert.match(txt, /`src\/components\/icons`/);
  assert.equal(txt.includes('rm -rf'), false);
  assert.equal(txt.includes('$(whoami)'), false);
  assert.equal(txt.includes('../'), false);
  assert.equal(txt.includes('/etc'), false);

  const scaffold = getPrompt('scaffold_icon_set', {
    app_type: 'saas',
    framework: 'vue',
    style: 'filled',
    out_dir: 'src/icons && calc',
  });
  assert.equal(scaffold.ok, true);
  assert.match(scaffold.data.messages[0].content.text, /--out src\/components\/icons/);

  const branded = getPrompt('brand_my_app', {
    brand_name: 'Acme`id`;',
    fg_color: '" onclick="alert(1)',
  });
  assert.equal(branded.ok, true);
  assert.match(branded.data.messages[0].content.text, /- Brand name: Acme id/);
  assert.match(branded.data.messages[0].content.text, /- Primary color: #0A0A0A/);
});

test('batch_get_icons rejects requests exceeding 25 unique icon names instead of truncating silently', () => {
  const names = Array.from({ length: 26 }, (_, i) => `icon-${i}`);
  const res = executeTool('batch_get_icons', { names });
  assert.equal(res.ok, false);
  assert.match(res.error, /at most 25/i);
});

test('Free tools make zero network calls when LINECUT_API_KEY is unset and enforce https for remote bases', async () => {
  __clearProSessionCacheForTests();
  const prevKey = process.env.LINECUT_API_KEY;
  const prevBase = process.env.LINECUT_API_BASE;
  const origFetch = globalThis.fetch;
  delete process.env.LINECUT_API_KEY;
  delete process.env.LINECUT_API_BASE;

  let networkCalls = 0;
  globalThis.fetch = (async () => {
    networkCalls += 1;
    throw new Error('Unexpected network call in Free offline mode');
  });

  try {
    const svgOut = await executeToolAsync('get_icon_svg', { name: 'home', style: 'outline' });
    assert.equal(svgOut.ok, true);
    const compOut = await executeToolAsync('get_icon_component', { name: 'home', format: 'react', style: 'filled' });
    assert.equal(compOut.ok, true);
    const batchOut = await executeToolAsync('batch_get_icons', { names: ['home', 'search'], format: 'react' });
    assert.equal(batchOut.ok, true);
    assert.equal(networkCalls, 0);

    const glassNoKey = await executeToolAsync('get_icon_svg', { name: 'home', style: 'glass' });
    assert.equal(glassNoKey.ok, false);
    assert.match(glassNoKey.error, /LINECUT_API_KEY/);

    process.env.LINECUT_API_KEY = 'LC-PRO-TEST1234-ABCDEF12';
    process.env.LINECUT_API_BASE = 'http://insecure.example.com';
    const badProto = await executeToolAsync('pro_status', {});
    assert.equal(badProto.ok, false);
    assert.match(badProto.error, /https:\/\//);
  } finally {
    globalThis.fetch = origFetch;
    if (prevKey === undefined) delete process.env.LINECUT_API_KEY;
    else process.env.LINECUT_API_KEY = prevKey;
    if (prevBase === undefined) delete process.env.LINECUT_API_BASE;
    else process.env.LINECUT_API_BASE = prevBase;
  }
});

test('LINECUT_API_KEY enables pro_status, Pro search, 12 styles, mixed batches, session caching, and CLI status/add', async () => {
  __clearProSessionCacheForTests();
  let renderHits = 0;
  let lastRenderItems = [];

  const server = http.createServer((req, res) => {
    const auth = req.headers.authorization;
    if (auth !== 'Bearer LC-PRO-TEST1234-ABCDEF12') {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Unauthorized' }));
      return;
    }
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/api/pro/status' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          tier: 'pro-lifetime',
          styles: ALL_ICON_STYLES,
          catalog: { freeCount: 15327, proCount: 2237 },
        })
      );
      return;
    }
    if (url.pathname === '/api/pro/search' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          totalMatches: 1,
          count: 1,
          items: [
            {
              name: 'nvda',
              label: 'Nvidia',
              category: 'US Stocks',
              tier: 'pro',
              ticker: 'NVDA',
              styles: ALL_ICON_STYLES,
            },
          ],
        })
      );
      return;
    }
    if (url.pathname === '/api/pro/render' && req.method === 'POST') {
      renderHits += 1;
      let rawBody = '';
      req.setEncoding('utf8');
      req.on('data', (chunk) => {
        rawBody += chunk;
      });
      req.on('end', () => {
        const parsed = JSON.parse(rawBody);
        lastRenderItems = parsed.items;
        const results = parsed.items
          .filter((it) => it.name === 'nvda' || it.name === 'home')
          .map((it) => ({
            name: it.name,
            label: it.name === 'nvda' ? 'Nvidia' : 'Home',
            category: it.name === 'nvda' ? 'US Stocks' : 'Interface',
            tier: it.name === 'nvda' ? 'pro' : 'free',
            style: it.style || 'outline',
            size: it.size || 24,
            svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${it.size || 24}" height="${it.size || 24}" viewBox="0 0 24 24" fill="none"><path stroke="#0A0A0A" stroke-width="1.5" stroke-linecap="round" d="M4 4h16v16H4z" /></svg>`,
          }));
        const missing = parsed.items.filter((it) => it.name !== 'nvda' && it.name !== 'home').map((it) => it.name);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, tier: 'pro-lifetime', count: results.length, results, missing }));
      });
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const prevKey = process.env.LINECUT_API_KEY;
  const prevBase = process.env.LINECUT_API_BASE;
  process.env.LINECUT_API_KEY = 'LC-PRO-TEST1234-ABCDEF12';
  process.env.LINECUT_API_BASE = baseUrl;

  try {
    const statusRes = await executeToolAsync('pro_status', {});
    assert.equal(statusRes.ok, true);
    assert.equal(statusRes.data.tier, 'pro-lifetime');
    assert.equal(statusRes.data.styles.length, 12);

    const proSearch = await executeToolAsync('search_icons', { query: 'nvda', includePro: true });
    assert.equal(proSearch.ok, true);
    assert.equal(proSearch.data.icons[0].name, 'nvda');

    // When LINECUT_API_KEY is configured, search_icons searches Pro automatically without includePro
    const autoProSearch = await executeToolAsync('search_icons', { query: 'nvda' });
    assert.equal(autoProSearch.ok, true);
    assert.equal(autoProSearch.data.source, 'pro-api');
    assert.equal(autoProSearch.data.icons[0].name, 'nvda');

    // Explicit opt-out keeps search offline on the Free catalog
    const freeOnlyBool = await executeToolAsync('search_icons', { query: 'home', includePro: false });
    assert.equal(freeOnlyBool.ok, true);
    assert.notEqual(freeOnlyBool.data.source, 'pro-api');
    assert.ok(freeOnlyBool.data.icons.some((i) => i.name === 'home'));
    const freeOnlyTier = await executeToolAsync('search_icons', { query: 'home', tier: 'free' });
    assert.equal(freeOnlyTier.ok, true);
    assert.notEqual(freeOnlyTier.data.source, 'pro-api');
    assert.ok(freeOnlyTier.data.icons.some((i) => i.name === 'home'));

    const glassSvg = await executeToolAsync('get_icon_svg', { name: 'nvda', style: 'glass', size: 32 });
    assert.equal(glassSvg.ok, true);
    assert.equal(glassSvg.data.tier, 'pro');
    assert.equal(glassSvg.data.style, 'glass');
    assert.match(glassSvg.data.svg, /width="32"/);

    // Repeat identical call hits session cache without hitting mock server again
    const hitsAfterFirst = renderHits;
    const glassSvgCached = await executeToolAsync('get_icon_svg', { name: 'nvda', style: 'glass', size: 32 });
    assert.equal(glassSvgCached.ok, true);
    assert.equal(renderHits, hitsAfterFirst);

    const reactComp = await executeToolAsync('get_icon_component', {
      name: 'nvda',
      style: 'duotone',
      format: 'react',
      size: 24,
    });
    assert.equal(reactComp.ok, true);
    assert.match(reactComp.data.code, /export function NvdaIcon/);
    assert.match(reactComp.data.code, /strokeWidth="1\.5"/);

    const leptosComp = await executeToolAsync('get_icon_component', {
      name: 'nvda',
      style: 'duotone',
      format: 'rust-leptos',
      size: 24,
    });
    assert.equal(leptosComp.ok, true);
    assert.match(leptosComp.data.code, /pub fn NvdaIcon/);

    // Mixed batch in Free 'outline' style keeps 'home' offline and sends ONLY 'nvda' to Pro API
    const mixedBatch = await executeToolAsync('batch_get_icons', {
      names: ['home', 'nvda'],
      format: 'react',
      style: 'outline',
    });
    assert.equal(mixedBatch.ok, true);
    assert.equal(mixedBatch.data.count, 2);
    assert.deepEqual(lastRenderItems.map((i) => i.name), ['nvda']);

    // CLI status and add with --style glass (must use async spawn so in-process mock server stays unblocked)
    const runCli = (args) =>
      new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [CLI_PATH, ...args], {
          env: { ...process.env, LINECUT_API_KEY: 'LC-PRO-TEST1234-ABCDEF12', LINECUT_API_BASE: baseUrl },
          stdio: ['ignore', 'pipe', 'pipe'],
        });
        let out = '';
        let err = '';
        child.stdout.setEncoding('utf8');
        child.stderr.setEncoding('utf8');
        child.stdout.on('data', (c) => {
          out += c;
        });
        child.stderr.on('data', (c) => {
          err += c;
        });
        child.on('error', reject);
        child.on('close', (code) => {
          if (code !== 0) {
            reject(new Error(`CLI exited with ${code}: ${err}`));
            return;
          }
          resolve(out);
        });
      });

    const cliStatus = await runCli(['status', '--json']);
    assert.equal(JSON.parse(cliStatus).tier, 'pro-lifetime');

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'linecut-pro-add-'));
    try {
      await runCli(['add', 'home', 'nvda', '--style', 'glass', '--format', 'react', '--out', tmpDir]);
      assert.ok(fs.existsSync(path.join(tmpDir, 'HomeIcon.tsx')));
      assert.ok(fs.existsSync(path.join(tmpDir, 'NvdaIcon.tsx')));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  } finally {
    if (prevKey === undefined) delete process.env.LINECUT_API_KEY;
    else process.env.LINECUT_API_KEY = prevKey;
    if (prevBase === undefined) delete process.env.LINECUT_API_BASE;
    else process.env.LINECUT_API_BASE = prevBase;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('enhanced slug resolution, intent/emoji search, format/style aliases, Did-You-Mean hints, and Content-Length UTF-8 MCP framing', async () => {
  // CamelCase, snake_case, suffix stripping, emoji & alias resolution
  assert.equal(getIconByName('ArrowRight')?.n, 'arrow-right');
  assert.equal(getIconByName('shopping_cart')?.n, 'shopping-cart');
  assert.equal(getIconByName('HomeIcon')?.n, 'home');
  assert.equal(getIconByName('cog')?.n, 'cog');
  assert.equal(getIconByName('gear')?.n, 'settings');
  assert.equal(getIconByName('checkmark')?.n, 'check');
  assert.equal(getIconByName('preferences')?.n, 'settings');
  assert.equal(getIconByName('🔥')?.n, 'flame');
  assert.equal(getIconByName('🛡️')?.n, 'shield');

  // Multi-word & emoji search accuracy
  const cartSearch = searchIcons({ query: 'shopping cart', limit: 5 });
  assert.equal(cartSearch.icons[0]?.name, 'shopping-cart');
  const flameSearch = searchIcons({ query: '🔥', limit: 5 });
  assert.equal(flameSearch.icons[0]?.name, 'flame');
  assert.ok(suggestIconSlugs('setings', 5).includes('settings'));

  // Style & format aliases + explicit unknown-format rejection
  const tsxOut = executeTool('get_icon_component', { name: 'ArrowRight', format: 'tsx', style: 'line' });
  assert.equal(tsxOut.ok, true);
  assert.equal(tsxOut.data.name, 'arrow-right');
  assert.equal(tsxOut.data.format, 'react');
  assert.match(tsxOut.data.code, /export function ArrowRightIcon/);

  const badFormat = executeTool('get_icon_component', { name: 'home', format: 'brainfuck' });
  assert.equal(badFormat.ok, false);
  assert.match(badFormat.error, /Unsupported format/i);

  // Did-you-mean hints on typo
  const typoOut = executeTool('get_icon_svg', { name: 'crovn' });
  assert.equal(typoOut.ok, false);
  assert.match(typoOut.error, /Did you mean:.*crown/i);
  assert.match(typoOut.error, /https:\/\/linecut\.dev/);
  const batchTypo = executeTool('batch_get_icons', { names: ['home', 'setings'] });
  assert.equal(batchTypo.ok, true);
  assert.ok(batchTypo.data.suggestions?.setings?.includes('settings'));

  // Color attribute hardening & Glass JSX attr conversion
  const unsafeColor = executeTool('get_icon_component', { name: 'crown', color: "red'; alert(1)" });
  assert.equal(unsafeColor.ok, true);
  assert.equal(unsafeColor.data.code.includes("alert(1)"), false);

  const glassReact = wrapSvgAsComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"><g flood-color="#000" flood-opacity="0.3" shape-rendering="geometricPrecision"><path d="M4 4h16v16H4z"/></g></svg>',
    { name: 'glass-box', format: 'react', size: 24 }
  );
  assert.match(glassReact, /floodColor="/);
  assert.match(glassReact, /floodOpacity="/);
  assert.match(glassReact, /shapeRendering="/);

  // Prompts now permit valid Pro styles while still sanitizing shell payloads
  const duotonePrompt = getPrompt('upgrade_project_icons', { style: 'duotone', framework: 'tsx' });
  assert.equal(duotonePrompt.ok, true);
  assert.match(duotonePrompt.data.messages[0].content.text, /uniform duotone visual system \(react\)/);

  // CLI --key=value flags & --version
  const verOut = execFileSync(process.execPath, [CLI_PATH, '--version'], { encoding: 'utf8' }).trim();
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
  assert.equal(verOut, pkg.version);
  const eqFlagOut = execFileSync(
    process.execPath,
    [CLI_PATH, 'svg', 'HomeIcon', '--style=fill', '--size=30'],
    { encoding: 'utf8' }
  );
  assert.match(eqFlagOut, /^<svg[^>]*width="30"/);

  // Content-Length MCP framing with Content-Type before Content-Length and UTF-8 multi-byte emoji
  const child = spawn(process.execPath, [CLI_PATH, 'mcp'], { stdio: ['pipe', 'pipe', 'pipe'] });
  let framedStdout = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    framedStdout += chunk;
  });

  const rpcPayload = JSON.stringify({
    jsonrpc: '2.0',
    id: 99,
    method: 'tools/call',
    params: { name: 'search_icons', arguments: { query: '🔥', limit: 3 } },
  });
  const byteLen = Buffer.byteLength(rpcPayload, 'utf8');
  const framedMsg = `Content-Type: application/vscode-jsonrpc; charset=utf-8\r\nContent-Length: ${byteLen}\r\n\r\n${rpcPayload}`;
  child.stdin.write(framedMsg);
  child.stdin.end();

  await new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', (code) => {
      assert.equal(code, 0);
      resolve();
    });
  });

  assert.match(framedStdout, /^Content-Length: \d+\r\n\r\n/);
  const jsonStart = framedStdout.indexOf('{');
  const parsedReply = JSON.parse(framedStdout.slice(jsonStart));
  assert.equal(parsedReply.id, 99);
  assert.equal(parsedReply.result.isError, false);
  const resultObj = JSON.parse(parsedReply.result.content[0].text);
  assert.equal(resultObj.icons[0].name, 'flame');
});

test('v1.6.0 catalog includes Road Signs, Plant & Fungi Taxonomy, and v10 originals', () => {
  const cats = listCategories();
  assert.ok(
    cats.some((c) => c.name === 'Road Signs & Speed Limits' && c.count === 238),
    'Expected Road Signs & Speed Limits category with 238 icons'
  );
  assert.ok(
    cats.some((c) => c.name === 'Plant & Fungi Taxonomy' && c.count === 120),
    'Expected Plant & Fungi Taxonomy category with 120 icons'
  );

  assert.ok(getIconByName('menu-alt'), 'Expected menu-alt v10 original');
  assert.ok(getIconByName('minus-circle'), 'Expected minus-circle canonical icon');

  for (const catName of ['Road Signs & Speed Limits', 'Plant & Fungi Taxonomy']) {
    const match = searchIcons({ category: catName, limit: 1 });
    assert.ok(match.icons.length >= 1, `Expected at least one icon in ${catName}`);
    const icon = getIconByName(match.icons[0].name);
    assert.ok(icon, `Expected icon ${match.icons[0].name} to resolve`);

    const outlineSvg = renderIconSvg(icon, { style: 'outline', size: 24 });
    assert.match(outlineSvg, /^<svg[^>]*width="24"[^>]*>.*<\/svg>$/s);
    const filledSvg = renderIconSvg(icon, { style: 'filled', size: 24 });
    assert.match(filledSvg, /^<svg[^>]*width="24"[^>]*>.*<\/svg>$/s);
    const reactCode = renderIconComponent(icon, { format: 'react', size: 24 });
    assert.match(reactCode, /export function [A-Za-z0-9_]+Icon\(/);
  }
});

test('TypeScript declarations exist, are wired in package.json, and match all runtime ESM exports', async () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
  assert.equal(pkg.types, './src/index.d.ts');
  assert.equal(pkg.exports['.'].types, './src/index.d.ts');
  assert.equal(pkg.exports['./tools'].types, './src/tools.d.ts');
  assert.ok(Array.isArray(pkg.files) && pkg.files.includes('src/'));

  const indexDts = fs.readFileSync(path.join(ROOT_DIR, 'src', 'index.d.ts'), 'utf8');
  const toolsDts = fs.readFileSync(path.join(ROOT_DIR, 'src', 'tools.d.ts'), 'utf8');

  const indexMod = await import('../src/index.mjs');
  for (const exportName of Object.keys(indexMod)) {
    const escaped = exportName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const declared =
      new RegExp(`\\bexport\\s+(?:declare\\s+)?(?:function|const|let|var|class|enum)\\s+${escaped}\\b`).test(indexDts) ||
      new RegExp(`export\\s*\\{[^}]*\\b${escaped}\\b[^}]*\\}`, 's').test(indexDts);
    assert.ok(declared, `src/index.d.ts is missing runtime export "${exportName}" from src/index.mjs`);
  }

  const toolsMod = await import('../src/tools.mjs');
  for (const exportName of Object.keys(toolsMod)) {
    const escaped = exportName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const declared =
      new RegExp(`\\bexport\\s+(?:declare\\s+)?(?:function|const|let|var|class|enum)\\s+${escaped}\\b`).test(toolsDts) ||
      new RegExp(`export\\s*\\{[^}]*\\b${escaped}\\b[^}]*\\}`, 's').test(toolsDts);
    assert.ok(declared, `src/tools.d.ts is missing runtime export "${exportName}" from src/tools.mjs`);
  }
});

test('GEO & Studio Pro discoverability metadata explicitly documents LINECUT_API_KEY across all public surfaces', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
  assert.match(pkg.description, /LINECUT_API_KEY/);
  assert.match(pkg.description, /Studio Pro/);

  const serverJson = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'server.json'), 'utf8'));
  assert.equal(serverJson.$schema, 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json');
  assert.ok(serverJson.description.length <= 100, `server.json description exceeds 100 chars: ${serverJson.description.length}`);
  assert.match(serverJson.description, /LINECUT_API_KEY/);
  assert.match(serverJson.description, /Studio Pro/);
  assert.equal(serverJson.version, pkg.version);
  assert.equal(serverJson.packages[0].version, pkg.version);
  assert.ok(Array.isArray(pkg.files) && pkg.files.includes('glama.json'), 'package.json files must include glama.json');
  const glamaJson = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'glama.json'), 'utf8'));
  assert.ok(Array.isArray(glamaJson.maintainers) && glamaJson.maintainers.includes('kc-3333'), 'glama.json must list kc-3333 in maintainers');
  const apiKeyEnv = (serverJson.packages[0].environmentVariables || []).find((e) => e.name === 'LINECUT_API_KEY');
  assert.ok(apiKeyEnv, 'server.json must declare LINECUT_API_KEY in packages[0].environmentVariables');
  assert.equal(apiKeyEnv.isRequired, false);
  assert.equal(apiKeyEnv.isSecret, true);

  const readmeTop = fs.readFileSync(path.join(ROOT_DIR, 'README.md'), 'utf8').slice(0, 2500);
  assert.match(readmeTop, /LINECUT_API_KEY/);
  assert.match(readmeTop, /Studio Pro/);
  assert.match(readmeTop, /Pro-only|Pro packs/i);

  const skillText = fs.readFileSync(path.join(ROOT_DIR, 'SKILL.md'), 'utf8');
  const frontmatter = skillText.split('---')[1] || '';
  assert.match(frontmatter, /LINECUT_API_KEY/);
  assert.match(frontmatter, /Studio Pro/);

  const llmsTop = fs.readFileSync(path.join(ROOT_DIR, 'llms.txt'), 'utf8').slice(0, 500);
  assert.match(llmsTop, /LINECUT_API_KEY/);
  assert.match(llmsTop, /Studio Pro/);

  for (const toolName of [
    'search_icons',
    'get_icon_svg',
    'get_icon_component',
    'batch_get_icons',
    'pro_status',
    'list_categories',
  ]) {
    const def = MCP_TOOL_DEFINITIONS.find((t) => t.name === toolName);
    assert.ok(def, `Missing MCP tool definition: ${toolName}`);
    assert.match(def.description, /LINECUT_API_KEY/, `Tool ${toolName} description must mention LINECUT_API_KEY`);
  }
});

test('composeLogo rejects trademarked Brands and Flags icons, and restored v10 masters resolve as UI icons', () => {
  for (const blocked of ['github', 'adidas', 'japan']) {
    const primaryRes = composeLogo({ primaryIcon: blocked, brandName: 'TestBrand' });
    assert.equal(primaryRes.ok, false, `composeLogo must reject primary icon ${blocked}`);
    assert.match(primaryRes.error, /trademarked|official flags/i);

    const secondaryRes = composeLogo({ primaryIcon: 'droplet', secondaryIcon: blocked, brandName: 'TestBrand' });
    assert.equal(secondaryRes.ok, false, `composeLogo must reject secondary icon ${blocked}`);
    assert.match(secondaryRes.error, /trademarked|official flags/i);
  }

  for (const uiSlug of ['x', 'rocket', 'box', 'target', 'eraser', 'bluetooth', 'radar', 'menu-alt']) {
    const icon = getIconByName(uiSlug);
    assert.ok(icon, `Expected restored v10 master icon: ${uiSlug}`);
    assert.notEqual(icon.c, 'Brands', `${uiSlug} should resolve as a UI icon, not Brands`);
    assert.notEqual(icon.c, 'Flags', `${uiSlug} should resolve as a UI icon, not Flags`);
  }

  const brandRocket = getIconByName('brand-rocket');
  if (brandRocket) {
    assert.equal(brandRocket.c, 'Brands');
  }
  const brandMonster = getIconByName('brand-monster');
  if (brandMonster) {
    assert.equal(brandMonster.c, 'Brands');
  }
});
