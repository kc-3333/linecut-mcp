import {
  getIconByName,
  listCategories,
  renderIconComponent,
  renderIconSvg,
  searchIcons,
  suggestIconSlugs,
  SUPPORTED_COMPONENT_FORMATS,
  toPascalComponentName,
  toSnakeName,
  wrapSvgAsComponent,
} from './catalog.mjs';
import { composeLogo, SUPPORTED_LOGO_LAYOUTS } from './fusion.mjs';
import {
  ALL_ICON_STYLES,
  getProStatus,
  hasProApiKey,
  isProStyle,
  renderProIcons,
  searchProIcons,
} from './proClient.mjs';

const STYLE_SET = new Set(ALL_ICON_STYLES);
const STYLE_ALIASES = {
  line: 'outline',
  rounded: 'outline',
  regular: 'outline',
  default: 'outline',
  fill: 'filled',
  'ios-glass': 'glass',
  'liquid-glass': 'glass',
  'two-tone': 'twotone',
  contrast: 'solid',
};

const FORMAT_SET = new Set(SUPPORTED_COMPONENT_FORMATS);
const FORMAT_ALIASES = {
  tsx: 'react',
  jsx: 'react',
  reactjs: 'react',
  next: 'react',
  nextjs: 'react',
  vuejs: 'vue',
  sveltekit: 'svelte',
  leptos: 'rust-leptos',
  rust: 'rust-leptos',
  dioxus: 'rust-dioxus',
  go: 'go-templ',
  templ: 'go-templ',
  golang: 'go-templ',
  dart: 'flutter',
  swiftui: 'swift',
  ios: 'swift',
  py: 'python',
};

export function normalizeStyle(rawStyle) {
  if (rawStyle === undefined || rawStyle === null || String(rawStyle).trim() === '') {
    return 'outline';
  }
  const s = String(rawStyle).trim().toLowerCase();
  const canonical = STYLE_ALIASES[s] ?? s;
  return STYLE_SET.has(canonical) ? canonical : null;
}

export function normalizeFormat(rawFormat) {
  if (rawFormat === undefined || rawFormat === null || String(rawFormat).trim() === '') {
    return 'react';
  }
  const f = String(rawFormat).trim().toLowerCase();
  const canonical = FORMAT_ALIASES[f] ?? f;
  return FORMAT_SET.has(canonical) ? canonical : null;
}

export function buildComponentFilename(slug, format = 'react') {
  const safeSlug = String(slug ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'icon';
  const fmt = normalizeFormat(format) ?? 'react';
  const pascal = toPascalComponentName(safeSlug);
  const snake = toSnakeName(safeSlug);

  switch (fmt) {
    case 'react':
      return `${pascal}.tsx`;
    case 'vue':
      return `${pascal}.vue`;
    case 'svelte':
      return `${pascal}.svelte`;
    case 'rust-leptos':
    case 'rust-dioxus':
      return `${snake}.rs`;
    case 'go-templ':
      return `${snake}.templ`;
    case 'flutter':
      return `${snake}.dart`;
    case 'swift':
      return `${pascal}.swift`;
    case 'python':
      return `${snake}.py`;
    case 'html':
      return `${safeSlug}.html`;
    case 'svg':
    default:
      return `${safeSlug}.svg`;
  }
}

const RAW_TOOLS = [
  {
    name: 'search_icons',
    description:
      'Search Linecut SVG icons by keyword, emoji, ticker, brand name, UI concept, or category (offline Free catalog when no key is set; automatically searches the full Free + Studio Pro catalog including US S&P 500 & HK Hang Seng stocks, AI & Dev, Trading & Charting, Global Signature Foods, Occupations, and Mascots whenever LINECUT_API_KEY is configured).',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search keyword, alias, emoji, or stock ticker, e.g. "crown", "api key", "github", "NVDA".',
        },
        category: {
          type: 'string',
          description: 'Optional category filter (e.g. "Brands", "Flags", "Development", "Security", "US Stocks").',
        },
        includePro: {
          type: 'boolean',
          description: 'Include Studio Pro icons and stock logos. Defaults to true automatically when LINECUT_API_KEY is configured (false when unset). Set false to search only offline Free icons.',
        },
        tier: {
          type: 'string',
          enum: ['all', 'free', 'pro'],
          default: 'all',
          description: 'Filter tier when searching via Pro API.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 50,
          default: 20,
          description: 'Maximum results to return (1-50).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_icon_svg',
    description:
      'Return a clean standalone SVG string for any Free or Studio Pro Linecut icon across all 12 styles (outline & filled offline; Pro-only icons and all 12 styles via LINECUT_API_KEY).',
    parameters: {
      type: 'object',
      required: ['name'],
      properties: {
        name: {
          type: 'string',
          description: 'Icon slug (or camelCase/alias), e.g. "crown", "arrowRight", "github", "nvda".',
        },
        style: {
          type: 'string',
          enum: ALL_ICON_STYLES,
          default: 'outline',
          description: 'Vector style mode (outline/filled free locally; 10 additional craft styles with LINECUT_API_KEY).',
        },
        size: {
          type: 'integer',
          minimum: 8,
          maximum: 512,
          default: 24,
          description: 'Width and height in pixels.',
        },
        strokeWidth: {
          type: 'number',
          minimum: 0.5,
          maximum: 4,
          default: 1.5,
          description: 'Stroke weight for outline icons (default 1.5).',
        },
        color: {
          type: 'string',
          default: 'currentColor',
          description: 'CSS color or hex value (default "currentColor").',
        },
        secondaryColor: {
          type: 'string',
          description: 'Optional secondary accent hex color for dual-color Studio Pro styles.',
        },
        brandColorMode: {
          type: 'string',
          enum: ['mono', 'color'],
          default: 'mono',
          description: 'Brand icon palette mode: monochrome "mono" (default) or official flat "color" when available.',
        },
        family: {
          type: 'string',
          enum: ['precision-geometric', 'soft-squircle'],
          default: 'precision-geometric',
          description: 'Optical corner radius DNA family (requires LINECUT_API_KEY for soft-squircle).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_icon_component',
    description:
      'Generate ready-to-paste icon code for Free or Studio Pro Linecut icons across all 12 styles (outline & filled offline; Pro-only icons and all 12 styles via LINECUT_API_KEY) in React, Vue, Svelte, Rust (Leptos/Dioxus), Go (Templ), Flutter, Swift, Python, HTML, or raw SVG.',
    parameters: {
      type: 'object',
      required: ['name'],
      properties: {
        name: {
          type: 'string',
          description: 'Icon slug from search_icons.',
        },
        format: {
          type: 'string',
          enum: SUPPORTED_COMPONENT_FORMATS,
          default: 'react',
          description: 'Output component or markup format.',
        },
        style: {
          type: 'string',
          enum: ALL_ICON_STYLES,
          default: 'outline',
        },
        size: {
          type: 'integer',
          minimum: 8,
          maximum: 512,
          default: 24,
        },
        strokeWidth: {
          type: 'number',
          minimum: 0.5,
          maximum: 4,
          default: 1.5,
        },
        color: {
          type: 'string',
          default: 'currentColor',
        },
        secondaryColor: {
          type: 'string',
          description: 'Optional secondary accent hex color for dual-color Studio Pro styles.',
        },
        brandColorMode: {
          type: 'string',
          enum: ['mono', 'color'],
          default: 'mono',
          description: 'Brand icon palette mode: monochrome "mono" (default) or official flat "color" when available.',
        },
        family: {
          type: 'string',
          enum: ['precision-geometric', 'soft-squircle'],
          default: 'precision-geometric',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'batch_get_icons',
    description:
      'Generate ready-to-paste icon code for up to 25 Free or Studio Pro Linecut icons in one batch (handles mixed Free offline + Studio Pro API retrieval across all 12 styles via LINECUT_API_KEY) across React, Vue, Svelte, Rust, Go, Flutter, Swift, Python, HTML, or raw SVG.',
    parameters: {
      type: 'object',
      required: ['names'],
      properties: {
        names: {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          maxItems: 25,
          description: 'Array of 1 to 25 verified icon slugs from search_icons.',
        },
        format: {
          type: 'string',
          enum: SUPPORTED_COMPONENT_FORMATS,
          default: 'react',
          description: 'Output component or markup format.',
        },
        style: {
          type: 'string',
          enum: ALL_ICON_STYLES,
          default: 'outline',
        },
        size: {
          type: 'integer',
          minimum: 8,
          maximum: 512,
          default: 24,
        },
        strokeWidth: {
          type: 'number',
          minimum: 0.5,
          maximum: 4,
          default: 1.5,
        },
        color: {
          type: 'string',
          default: 'currentColor',
        },
        secondaryColor: {
          type: 'string',
          description: 'Optional secondary accent hex color for dual-color Studio Pro styles.',
        },
        brandColorMode: {
          type: 'string',
          enum: ['mono', 'color'],
          default: 'mono',
          description: 'Brand icon palette mode: monochrome "mono" (default) or official flat "color" when available.',
        },
        family: {
          type: 'string',
          enum: ['precision-geometric', 'soft-squircle'],
          default: 'precision-geometric',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'list_categories',
    description:
      'List all available Free offline icon categories in linecut-mcp (use search_icons with includePro: true and LINECUT_API_KEY to query Pro-only packs: US Stocks, HK Stocks, AI & Dev, Trading & Charting, Global Signature Foods, Occupations, and Mascots).',
    parameters: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'compose_logo',
    description:
      'Compose 1 or 2 Free Linecut icons and an optional brand name into a clean SVG logo with a 16px legibility score and a live linecut.dev Proof Sheet link (?src=mcp).',
    parameters: {
      type: 'object',
      required: ['primaryIcon'],
      properties: {
        primaryIcon: {
          type: 'string',
          description: 'Primary icon slug from search_icons (e.g. "droplet", "crown", "shield").',
        },
        secondaryIcon: {
          type: 'string',
          description: 'Optional secondary icon slug to fuse as a corner badge (e.g. "sparkles", "bolt").',
        },
        brandName: {
          type: 'string',
          description: 'Optional brand or app name for lockup and Proof Sheet preview.',
        },
        layout: {
          type: 'string',
          enum: SUPPORTED_LOGO_LAYOUTS,
          description: 'Composition layout: mark, lockup, badge, container, or knockout.',
        },
        style: {
          type: 'string',
          enum: ['outline', 'filled'],
          default: 'outline',
        },
        fgColor: {
          type: 'string',
          default: '#0A0A0A',
          description: 'Foreground or wordmark hex/CSS color.',
        },
        bgColor: {
          type: 'string',
          description: 'Container or badge background hex/CSS color.',
        },
        accentColor: {
          type: 'string',
          description: 'Optional accent color for the secondary icon.',
        },
        size: {
          type: 'integer',
          minimum: 16,
          maximum: 512,
          default: 128,
        },
        strokeWidth: {
          type: 'number',
          minimum: 0.5,
          maximum: 4,
          default: 1.5,
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'pro_status',
    description:
      'Check active Studio Pro API entitlement tier, all 12 supported styles, and catalog counts when LINECUT_API_KEY is configured.',
    parameters: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
];

export const MCP_TOOL_DEFINITIONS = RAW_TOOLS.map((tool) => ({
  name: tool.name,
  description: tool.description,
  inputSchema: tool.parameters,
}));

export const OPENAI_TOOL_SCHEMAS = RAW_TOOLS.map((tool) => ({
  type: 'function',
  function: {
    name: tool.name,
    description: tool.description,
    parameters: tool.parameters,
  },
}));

function buildProUpgradeError(detail) {
  return `${detail} Set LINECUT_API_KEY in your MCP environment using your Studio Pro license key from https://linecut.dev/?view=icons`;
}

function formatMissingIconError(iconName, { proHint = false } = {}) {
  const suggestions = suggestIconSlugs(iconName, 5);
  const suggestionNote = suggestions.length > 0 ? ` Did you mean: ${suggestions.join(', ')}?` : '';
  if (proHint) {
    return buildProUpgradeError(
      `Icon "${iconName}" was not found in Free icons.${suggestionNote}`
    );
  }
  return `Icon "${iconName}" was not found in Free icons.${suggestionNote} Try search_icons or browse https://linecut.dev/?view=icons`;
}

function requiresProApi(args, style, localIcon = undefined) {
  return (
    isProStyle(style) ||
    localIcon === null ||
    Boolean(args.secondaryColor) ||
    args.family === 'soft-squircle'
  );
}

function validateRenderOptions(args, { requireFormat = false } = {}) {
  const style = normalizeStyle(args.style);
  if (!style) {
    return {
      ok: false,
      error: `Unsupported style "${args.style}". Allowed: ${ALL_ICON_STYLES.join(', ')}.`,
    };
  }
  let format = 'svg';
  if (requireFormat) {
    format = normalizeFormat(args.format);
    if (!format) {
      return {
        ok: false,
        error: `Unsupported format "${args.format}". Allowed: ${SUPPORTED_COMPONENT_FORMATS.join(', ')}.`,
      };
    }
  }
  return { ok: true, style, format };
}

function dedupeSlugs(rawNames) {
  const seen = new Set();
  const uniqueNames = [];
  for (const raw of rawNames) {
    const trimmed = String(raw ?? '').trim();
    const dedupeKey = trimmed.toLowerCase();
    if (!dedupeKey || seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    uniqueNames.push(trimmed);
  }
  return uniqueNames;
}

function buildProRenderItem(slug, args, style) {
  return {
    name: slug,
    style,
    size: args.size,
    strokeWidth: args.strokeWidth,
    color: args.color,
    secondaryColor: args.secondaryColor,
    brandColorMode: args.brandColorMode,
    family: args.family,
  };
}

function renderLocalComponentRecord(icon, format, style, args) {
  const code = renderIconComponent(icon, {
    format,
    style,
    size: args.size,
    strokeWidth: args.strokeWidth,
    color: args.color,
    brandColorMode: args.brandColorMode,
  });
  return {
    name: icon.n,
    category: icon.c,
    componentName: toPascalComponentName(icon.n),
    filename: buildComponentFilename(icon.n, format),
    code,
  };
}

export function executeTool(name, rawArgs = {}) {
  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};

  if (name === 'list_categories') {
    return {
      ok: true,
      data: {
        categories: listCategories(),
        fullStudioUrl: 'https://linecut.dev/?view=icons',
      },
    };
  }

  if (name === 'search_icons') {
    return {
      ok: true,
      data: searchIcons({
        query: args.query ?? '',
        category: args.category ?? '',
        limit: args.limit ?? 20,
      }),
    };
  }

  if (name === 'get_icon_svg' || name === 'get_icon_component') {
    const isComponent = name === 'get_icon_component';
    const iconName = String(args.name ?? '').trim();
    const opts = validateRenderOptions(args, { requireFormat: isComponent });
    if (!opts.ok) return opts;

    const { style, format } = opts;
    if (requiresProApi(args, style)) {
      return {
        ok: false,
        error: buildProUpgradeError(
          `Style "${style}" requires Studio Pro (or executeToolAsync with LINECUT_API_KEY).`
        ),
      };
    }

    const icon = getIconByName(iconName);
    if (!icon) {
      return { ok: false, error: formatMissingIconError(iconName) };
    }

    if (!isComponent) {
      return {
        ok: true,
        data: {
          name: icon.n,
          category: icon.c,
          style,
          brandColorMode: args.brandColorMode === 'color' ? 'color' : 'mono',
          svg: renderIconSvg(icon, {
            style,
            size: args.size,
            strokeWidth: args.strokeWidth,
            color: args.color,
            brandColorMode: args.brandColorMode,
          }),
          editInStudioUrl: 'https://linecut.dev/?view=icons',
        },
      };
    }

    return {
      ok: true,
      data: {
        name: icon.n,
        category: icon.c,
        format,
        code: renderIconComponent(icon, {
          format,
          style,
          size: args.size,
          strokeWidth: args.strokeWidth,
          color: args.color,
          brandColorMode: args.brandColorMode,
        }),
      },
    };
  }

  if (name === 'batch_get_icons') {
    const uniqueNames = dedupeSlugs(Array.isArray(args.names) ? args.names : []);
    if (uniqueNames.length === 0) {
      return {
        ok: false,
        error: 'Provide a non-empty "names" array of icon slugs (up to 25 per call).',
      };
    }
    if (uniqueNames.length > 25) {
      return {
        ok: false,
        error: `batch_get_icons accepts at most 25 unique icon names per call (received ${uniqueNames.length}). Split into multiple calls.`,
      };
    }

    const opts = validateRenderOptions(args, { requireFormat: true });
    if (!opts.ok) return opts;
    const { style, format } = opts;

    if (requiresProApi(args, style)) {
      return {
        ok: false,
        error: buildProUpgradeError(
          `Style "${style}" requires Studio Pro (or executeToolAsync with LINECUT_API_KEY).`
        ),
      };
    }

    const icons = [];
    const missing = [];
    const suggestions = {};
    for (const slug of uniqueNames) {
      const icon = getIconByName(slug);
      if (!icon) {
        const missingKey = slug.toLowerCase();
        missing.push(missingKey);
        const hint = suggestIconSlugs(slug, 3);
        if (hint.length > 0) suggestions[missingKey] = hint;
        continue;
      }
      icons.push(renderLocalComponentRecord(icon, format, style, args));
    }

    return {
      ok: true,
      data: {
        format,
        style,
        count: icons.length,
        icons,
        missing,
        ...(Object.keys(suggestions).length > 0 ? { suggestions } : {}),
        fullStudioUrl: 'https://linecut.dev/?view=icons',
      },
    };
  }

  if (name === 'compose_logo') {
    return composeLogo({
      primaryIcon: args.primaryIcon,
      secondaryIcon: args.secondaryIcon,
      brandName: args.brandName,
      layout: args.layout,
      style: args.style,
      fgColor: args.fgColor,
      bgColor: args.bgColor,
      accentColor: args.accentColor,
      size: args.size,
      strokeWidth: args.strokeWidth,
    });
  }

  if (name === 'pro_status') {
    return {
      ok: false,
      error: buildProUpgradeError('pro_status checks live Studio Pro keys via executeToolAsync.'),
    };
  }

  return {
    ok: false,
    error: `Unknown tool "${name}". Available tools: search_icons, get_icon_svg, get_icon_component, batch_get_icons, list_categories, compose_logo, pro_status.`,
  };
}

export async function executeToolAsync(name, rawArgs = {}) {
  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};

  if (name === 'pro_status') {
    try {
      const status = await getProStatus();
      return { ok: true, data: status };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  if (name === 'search_icons') {
    const wantsPro =
      args.tier === 'pro' ||
      args.includePro === true ||
      (hasProApiKey() && args.includePro !== false && args.tier !== 'free');
    if (wantsPro && hasProApiKey()) {
      try {
        const res = await searchProIcons({
          query: args.query ?? '',
          category: args.category ?? '',
          tier: args.tier ?? 'all',
          limit: args.limit ?? 20,
        });
        return {
          ok: true,
          data: {
            totalMatches: res.totalMatches ?? 0,
            icons: res.items ?? [],
            source: 'pro-api',
            more: 'https://linecut.dev/?view=icons',
          },
        };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) };
      }
    }
    if (args.tier === 'pro' && !hasProApiKey()) {
      return {
        ok: false,
        error: buildProUpgradeError('Pro catalog search requires LINECUT_API_KEY.'),
      };
    }
    return executeTool('search_icons', args);
  }

  if (name === 'get_icon_svg' || name === 'get_icon_component') {
    const isComponent = name === 'get_icon_component';
    const iconName = String(args.name ?? '').trim();
    const opts = validateRenderOptions(args, { requireFormat: isComponent });
    if (!opts.ok) return opts;

    const { style, format } = opts;
    const localIcon = getIconByName(iconName);
    const needsRemote = requiresProApi(args, style, localIcon);

    if (!needsRemote && localIcon) {
      return executeTool(name, args);
    }

    if (!hasProApiKey()) {
      return {
        ok: false,
        error: localIcon
          ? buildProUpgradeError(`Style "${style}" requires Studio Pro.`)
          : formatMissingIconError(iconName, { proHint: true }),
      };
    }

    try {
      const apiRes = await renderProIcons([
        buildProRenderItem(localIcon?.n || iconName, args, style),
      ]);
      const rendered = apiRes.results[0];
      if (!rendered) {
        const hints = suggestIconSlugs(iconName, 5);
        const hintNote = hints.length > 0 ? ` Try Free matches: ${hints.join(', ')}.` : '';
        return {
          ok: false,
          error: `Icon "${iconName}" was not found in Free or Studio Pro catalogs.${hintNote}`,
        };
      }
      if (!isComponent) {
        return {
          ok: true,
          data: {
            name: rendered.name,
            category: rendered.category,
            tier: rendered.tier,
            style: rendered.style,
            brandColorMode: args.brandColorMode === 'color' ? 'color' : 'mono',
            svg: rendered.svg,
            editInStudioUrl: 'https://linecut.dev/?view=icons',
          },
        };
      }
      return {
        ok: true,
        data: {
          name: rendered.name,
          category: rendered.category,
          tier: rendered.tier,
          style: rendered.style,
          format,
          code: wrapSvgAsComponent(rendered.svg, {
            name: rendered.name,
            format,
            size: rendered.size ?? args.size,
          }),
        },
      };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  if (name === 'batch_get_icons') {
    const uniqueNames = dedupeSlugs(Array.isArray(args.names) ? args.names : []);
    if (uniqueNames.length === 0) {
      return {
        ok: false,
        error: 'Provide a non-empty "names" array of icon slugs (up to 25 per call).',
      };
    }
    if (uniqueNames.length > 25) {
      return {
        ok: false,
        error: `batch_get_icons accepts at most 25 unique icon names per call (received ${uniqueNames.length}). Split into multiple calls.`,
      };
    }

    const opts = validateRenderOptions(args, { requireFormat: true });
    if (!opts.ok) return opts;
    const { style, format } = opts;

    const forceRemoteAll = requiresProApi(args, style);
    if (forceRemoteAll && !hasProApiKey()) {
      return {
        ok: false,
        error: buildProUpgradeError(`Style "${style}" requires Studio Pro.`),
      };
    }

    const resolvedMap = new Map();
    const remoteQueue = [];

    for (const rawSlug of uniqueNames) {
      const localIcon = getIconByName(rawSlug);
      if (localIcon && !forceRemoteAll) {
        resolvedMap.set(rawSlug, renderLocalComponentRecord(localIcon, format, style, args));
      } else {
        remoteQueue.push({
          rawSlug,
          requestName: localIcon?.n || rawSlug.toLowerCase(),
        });
      }
    }

    const missing = [];
    const suggestions = {};
    if (remoteQueue.length > 0) {
      if (hasProApiKey()) {
        try {
          const apiRes = await renderProIcons(
            remoteQueue.map((entry) => buildProRenderItem(entry.requestName, args, style))
          );
          const renderedByName = new Map();
          for (const item of apiRes.results) {
            renderedByName.set(String(item.name).toLowerCase(), item);
          }
          for (const entry of remoteQueue) {
            const rendered = renderedByName.get(entry.requestName);
            if (!rendered) {
              const missingKey = entry.rawSlug.toLowerCase();
              missing.push(missingKey);
              const hint = suggestIconSlugs(entry.rawSlug, 3);
              if (hint.length > 0) suggestions[missingKey] = hint;
              continue;
            }
            resolvedMap.set(entry.rawSlug, {
              name: rendered.name,
              category: rendered.category,
              tier: rendered.tier,
              componentName: toPascalComponentName(rendered.name),
              filename: buildComponentFilename(rendered.name, format),
              code: wrapSvgAsComponent(rendered.svg, {
                name: rendered.name,
                format,
                size: rendered.size ?? args.size,
              }),
            });
          }
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : String(err) };
        }
      } else {
        for (const entry of remoteQueue) {
          const missingKey = entry.rawSlug.toLowerCase();
          missing.push(missingKey);
          const hint = suggestIconSlugs(entry.rawSlug, 3);
          if (hint.length > 0) suggestions[missingKey] = hint;
        }
      }
    }

    const icons = [];
    for (const slug of uniqueNames) {
      const resolved = resolvedMap.get(slug);
      if (resolved) icons.push(resolved);
    }

    return {
      ok: true,
      data: {
        format,
        style,
        count: icons.length,
        icons,
        missing,
        ...(Object.keys(suggestions).length > 0 ? { suggestions } : {}),
        fullStudioUrl: 'https://linecut.dev/?view=icons',
      },
    };
  }

  return executeTool(name, args);
}
