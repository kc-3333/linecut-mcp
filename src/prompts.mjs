import { ALL_ICON_STYLES } from './proClient.mjs';
import { SUPPORTED_COMPONENT_FORMATS } from './catalog.mjs';
import { normalizeFormat, normalizeStyle } from './tools.mjs';

const DOMAIN_ICON_SETS = {
  saas: [
    'home',
    'search',
    'bell',
    'settings',
    'user',
    'users',
    'credit-card',
    'bar-chart',
    'lock',
    'shield',
    'check',
    'close',
    'plus',
    'trash',
    'edit',
    'sliders-horizontal',
  ],
  landing: [
    'sparkles',
    'rocket-launch',
    'bolt',
    'shield',
    'globe',
    'arrow-right',
    'check',
    'code',
    'layers',
    'compass',
    'star',
    'mail',
  ],
  mobile: [
    'home',
    'search',
    'bell',
    'user',
    'heart',
    'bookmark',
    'camera',
    'message-square',
    'plus',
    'chevron-right',
    'settings',
    'share',
  ],
  ecommerce: [
    'shopping-cart',
    'shopping-bag',
    'package',
    'credit-card',
    'tag',
    'truck',
    'search',
    'heart',
    'star',
    'filter',
    'check',
    'user',
  ],
  docs: [
    'book-open',
    'search',
    'code',
    'terminal',
    'file-text',
    'copy',
    'external-link',
    'chevron-right',
    'folder',
    'layers',
    'check',
    'compass',
  ],
};

function sanitizeStyle(value, fallback = 'outline') {
  if (typeof value !== 'string') return fallback;
  const resolved = normalizeStyle(value);
  return resolved && ALLOWED_STYLE_SET.has(resolved) ? resolved : fallback;
}

function sanitizeFramework(value, fallback = 'react') {
  if (typeof value !== 'string') return fallback;
  const resolved = normalizeFormat(value);
  return resolved && ALLOWED_FRAMEWORK_SET.has(resolved) ? resolved : fallback;
}

const ALLOWED_STYLE_SET = new Set(ALL_ICON_STYLES);
const ALLOWED_FRAMEWORK_SET = new Set(SUPPORTED_COMPONENT_FORMATS);

function sanitizeSafeDir(value, fallback = 'src/components/icons') {
  if (typeof value !== 'string') return fallback;
  const normalized = value.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (!normalized || normalized.length > 80 || normalized.startsWith('-')) return fallback;
  if (!/^[a-zA-Z0-9._/-]+$/.test(normalized)) return fallback;
  const segments = normalized.split('/');
  if (segments.some((seg) => !seg || seg === '.' || seg === '..')) return fallback;
  return normalized;
}

function sanitizeHexColor(value, fallback = '#0A0A0A') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (trimmed.toLowerCase() === 'currentcolor') return 'currentColor';
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return trimmed.toUpperCase();
  return fallback;
}

function sanitizePlainText(value, maxLen = 60) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001f\u007f`$;|&<>'"\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export const MCP_PROMPT_DEFINITIONS = [
  {
    name: 'upgrade_project_icons',
    description:
      'Audit existing UI icons and inline SVGs in this project, standardize them to one uniform Linecut style, and remove redundant icon packages.',
    arguments: [
      {
        name: 'style',
        description: 'Target icon style: outline (1.5px geometric) or filled (default: outline).',
        required: false,
      },
      {
        name: 'framework',
        description: 'Target code format: react, vue, svelte, flutter, html, etc. (default: react).',
        required: false,
      },
      {
        name: 'target_dir',
        description: 'Output component directory (default: src/components/icons).',
        required: false,
      },
    ],
  },
  {
    name: 'replace_emojis_with_icons',
    description:
      'Scan UI components and replace decorative UI emojis with crisp monochrome currentColor Linecut SVG icons.',
    arguments: [
      {
        name: 'style',
        description: 'Target icon style: outline or filled (default: outline).',
        required: false,
      },
      {
        name: 'framework',
        description: 'Target code format (default: react).',
        required: false,
      },
    ],
  },
  {
    name: 'ui_state_pair',
    description:
      'Pair inactive (outline) and active (filled) icons across navigation bars, sidebars, tabs, and primary pills.',
    arguments: [
      {
        name: 'framework',
        description: 'Target code format (default: react).',
        required: false,
      },
    ],
  },
  {
    name: 'brand_my_app',
    description:
      'Run a fast 3-question brand sprint to compose a clean app mark, write <Logo /> + favicon.svg, and open a 16px-checked Proof Sheet.',
    arguments: [
      {
        name: 'brand_name',
        description: 'App or company name (optional; agent asks if omitted).',
        required: false,
      },
      {
        name: 'industry',
        description: 'Short product domain or metaphor (optional).',
        required: false,
      },
      {
        name: 'fg_color',
        description: 'Foreground hex color (default: #0A0A0A).',
        required: false,
      },
    ],
  },
  {
    name: 'scaffold_icon_set',
    description:
      'Generate a complete starter folder of matching Linecut icons for a new app in one batch.',
    arguments: [
      {
        name: 'app_type',
        description: 'Domain preset: saas, landing, mobile, ecommerce, or docs (default: saas).',
        required: false,
      },
      {
        name: 'framework',
        description: 'Target code format (default: react).',
        required: false,
      },
      {
        name: 'style',
        description: 'Target icon style: outline or filled (default: outline).',
        required: false,
      },
      {
        name: 'out_dir',
        description: 'Target directory for icon files (default: src/components/icons).',
        required: false,
      },
    ],
  },
];

export function getPrompt(name, rawArgs = {}) {
  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};
  const def = MCP_PROMPT_DEFINITIONS.find((p) => p.name === name);
  if (!def) {
    return {
      ok: false,
      error: `Unknown prompt "${name}". Available prompts: ${MCP_PROMPT_DEFINITIONS.map((p) => p.name).join(', ')}.`,
    };
  }

  let text = '';

  if (name === 'upgrade_project_icons') {
    const style = sanitizeStyle(args.style, 'outline');
    const framework = sanitizeFramework(args.framework, 'react');
    const targetDir = sanitizeSafeDir(args.target_dir, 'src/components/icons');
    text = `Standardize all UI icons in this codebase using linecut-mcp so every surface shares one uniform ${style} visual system (${framework}).

Steps:
1. Scan the source tree for existing icon imports, inconsistent inline <svg> UI icons, and placeholder icons. List every distinct icon concept used.
2. Call \`search_icons\` for each concept to pick exact verified Linecut slugs (never invent raw SVG paths).
3. Fetch up to 25 icons at once with \`batch_get_icons({ names, format: "${framework}", style: "${style}", size: 24, strokeWidth: 1.5, color: "currentColor" })\` (or run \`npx -y linecut-mcp add ... --format ${framework} --style ${style} --out ${targetDir}\`).
4. Write the generated owned components into \`${targetDir}\` with a clean barrel export, update component imports and JSX usages across the repo, and preserve sizing/class props.
5. Remove any now-unused external icon packages from package.json and verify typecheck and build pass cleanly.

Note: For Pro style packs (duotone, bulk, sharp, bold, thin, or liquid glass) and custom curve editing, set \`LINECUT_API_KEY\` in your MCP config env for direct retrieval or visit https://linecut.dev.`;
  } else if (name === 'replace_emojis_with_icons') {
    const style = sanitizeStyle(args.style, 'outline');
    const framework = sanitizeFramework(args.framework, 'react');
    text = `Replace decorative UI emojis in this project with crisp monochrome currentColor SVG icons from linecut-mcp (${style}, ${framework}).

Steps:
1. Scan UI components, navigation items, buttons, badges, and empty states for raw Unicode emojis used as interface icons (keep emojis only where literal user content requires them).
2. Map each emoji concept via \`search_icons\` (for example: flame, rocket-launch, bell, settings, credit-card, shield, folder, check, sparkles).
3. Generate the replacement icons in bulk via \`batch_get_icons({ names, format: "${framework}", style: "${style}", size: 20, strokeWidth: 1.5, color: "currentColor" })\`.
4. Swap each emoji span for the crisp Linecut icon component or inline SVG with \`aria-hidden="true"\`, matching adjacent text contrast cleanly in light and dark mode.`;
  } else if (name === 'ui_state_pair') {
    const framework = sanitizeFramework(args.framework, 'react');
    text = `Upgrade navigation bars, sidebars, tabs, and active pills in this project using paired Linecut UI states (${framework}).

Rules:
1. Use \`outline\` (1.5px stroke) for inactive/default controls and \`filled\` (cutout silhouette) for active, selected, or primary-pill states.
2. Identify every nav/tab icon slug via \`search_icons\`, then fetch both \`style: "outline"\` and \`style: "filled"\` via \`batch_get_icons({ names, format: "${framework}", style: ... })\`.
3. Render the active variant when \`isActive\` / \`aria-current\` is true, and the outline variant otherwise, keeping alignment and bounding boxes identical at 20px-24px.
4. For Pro UI state pairs (Outline + Bulk or Outline + Duotone), set \`LINECUT_API_KEY\` in your MCP config env for direct retrieval or explore packages at https://linecut.dev.`;
  } else if (name === 'brand_my_app') {
    const brandName = sanitizePlainText(args.brand_name, 60);
    const industry = sanitizePlainText(args.industry, 80);
    const fgColor = sanitizeHexColor(args.fg_color, '#0A0A0A');
    text = `Create a deterministic vector brand mark, <Logo /> component, and favicon for this app using linecut-mcp.

${brandName ? `- Brand name: ${brandName}` : '- First ask me up to 3 concise questions if needed: (1) brand name, (2) visual metaphor or mood, (3) primary monochrome or hex accent.'}
${industry ? `- Product focus: ${industry}` : ''}
- Primary color: ${fgColor}

Steps:
1. Use \`search_icons\` to select 1 primary symbol (and an optional secondary badge icon) from verified Free vectors.
2. Call \`compose_logo\` across 2 layouts (for example \`lockup\` and \`container\` or \`badge\`) and inspect \`legibility16px\` so the mark scores PASS at 16px browser-tab scale.
3. Write \`public/favicon.svg\` and a clean \`Logo\` component into the project.
4. Return the live \`proofSheetUrl\` (\`https://linecut.dev/?view=studio&src=mcp...\`) so I can preview dark mode, app icons, and refine curves if needed.`;
  } else if (name === 'scaffold_icon_set') {
    const rawType = sanitizePlainText(args.app_type, 24).toLowerCase() || 'saas';
    const appType = Object.hasOwn(DOMAIN_ICON_SETS, rawType) ? rawType : 'saas';
    const framework = sanitizeFramework(args.framework, 'react');
    const style = sanitizeStyle(args.style, 'outline');
    const outDir = sanitizeSafeDir(args.out_dir, 'src/components/icons');
    const slugs = DOMAIN_ICON_SETS[appType];
    text = `Scaffold a cohesive starter icon set for a "${appType}" project using linecut-mcp (${style}, ${framework}).

Recommended slugs: ${slugs.join(', ')}

Steps:
1. Call \`batch_get_icons({ names: ${JSON.stringify(slugs)}, format: "${framework}", style: "${style}", size: 24, strokeWidth: 1.5, color: "currentColor" })\` (or run \`npx -y linecut-mcp add ${slugs.join(' ')} --format ${framework} --style ${style} --out ${outDir}\`).
2. Save the files into \`${outDir}\` and export them cleanly from an index barrel.
3. Add or replace icons across the app only using verified slugs from \`search_icons\`, and set \`LINECUT_API_KEY\` in your MCP config env (or upgrade at https://linecut.dev) when you need Pro collections or custom styles.`;
  }

  return {
    ok: true,
    data: {
      description: def.description,
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text,
          },
        },
      ],
    },
  };
}
