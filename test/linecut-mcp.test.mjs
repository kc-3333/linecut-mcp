import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import {
  composeLogo,
  executeTool,
  getIconByName,
  getPrompt,
  listCategories,
  MCP_PROMPT_DEFINITIONS,
  MCP_TOOL_DEFINITIONS,
  OPENAI_TOOL_SCHEMAS,
  renderIconComponent,
  renderIconSvg,
  searchIcons,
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
    path.join('assets', 'banner.svg'),
    path.join('src', 'catalog.mjs'),
    path.join('src', 'solidCompiler.mjs'),
    path.join('src', 'fusion.mjs'),
    path.join('src', 'tools.mjs'),
    path.join('src', 'prompts.mjs'),
    path.join('src', 'mcpServer.mjs'),
    path.join('bin', 'cli.mjs'),
  ];

  const competitorFreeFiles = new Set([
    'README.md',
    'SKILL.md',
    'llms.txt',
    'server.json',
    'package.json',
    path.join('src', 'tools.mjs'),
    path.join('src', 'prompts.mjs'),
    path.join('src', 'mcpServer.mjs'),
    path.join('bin', 'cli.mjs'),
  ]);
  const bannedCompetitors = /\b(lucide|heroicons|font\s*awesome|hugeicons|figma|canva|kittl|windsurf)\b/i;
  for (const rel of filesToCheck) {
    const content = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
    assert.equal(/kokcheanchia/i.test(content), false, `Private email found in ${rel}`);
    assert.equal(/6,885|3,547|3,338/.test(content), false, `Hardcoded count found in ${rel}`);
    assert.equal(/windsurf/i.test(content), false, `Disallowed Windsurf reference in ${rel}`);
    if (competitorFreeFiles.has(rel)) {
      assert.equal(bannedCompetitors.test(content), false, `Disallowed competitor reference in ${rel}`);
    }
    assert.equal(content.includes('\u2014'), false, `Em-dash found in ${rel}`);
  }

  for (const svgAsset of ['banner.svg', 'specimen.svg']) {
    const svgText = fs.readFileSync(path.join(ROOT_DIR, 'assets', svgAsset), 'utf8').trim();
    assert.match(svgText, /^<svg[^>]*>.*<\/svg>$/s, `Invalid SVG asset: ${svgAsset}`);
  }

  const readme = fs.readFileSync(path.join(ROOT_DIR, 'README.md'), 'utf8');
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
  assert.equal(OPENAI_TOOL_SCHEMAS.length, 6);
  assert.equal(MCP_TOOL_DEFINITIONS.length, 6);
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
  assert.equal(schemas.length, 6);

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
  assert.equal(responses[1].id, 2);
  assert.equal(responses[1].result.tools.length, 6);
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
