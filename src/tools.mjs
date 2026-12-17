import {
  getIconByName,
  listCategories,
  renderIconComponent,
  renderIconSvg,
  searchIcons,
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

function normalizeStyle(rawStyle) {
  if (rawStyle === undefined || rawStyle === null || String(rawStyle).trim() === '') {
    return 'outline';
  }
  const s = String(rawStyle).trim().toLowerCase();
  return STYLE_SET.has(s) ? s : null;
}

export function buildComponentFilename(slug, format = 'react') {
  const safeSlug = String(slug ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'icon';
  const fmt = String(format ?? 'react').toLowerCase();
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
      'Search Linecut SVG icons by keyword, ticker, brand name, UI concept, or category (includes Studio Pro icons when LINECUT_API_KEY is configured and includePro is true).',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search keyword or stock ticker, e.g. "crown", "github", "arrow", "shield", "NVDA".',
        },
        category: {
          type: 'string',
          description: 'Optional category filter (e.g. "Brands", "Flags", "Development", "Security", "US Stocks").',
        },
        includePro: {
          type: 'boolean',
          default: false,
          description: 'When true and LINECUT_API_KEY is configured, search Pro Exclusive icons and stock logos too.',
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
      'Return a clean standalone SVG string for any Linecut icon slug across 12 coordinated styles (outline & filled offline; all 12 styles + Pro catalog when LINECUT_API_KEY is set).',
    parameters: {
      type: 'object',
      required: ['name'],
      properties: {
        name: {
          type: 'string',
          description: 'Icon slug from search_icons, e.g. "crown", "github", "arrow-right", "nvda".',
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
      'Generate ready-to-paste icon code in React, Vue, Svelte, Rust (Leptos/Dioxus), Go (Templ), Flutter, Swift, Python, HTML, or raw SVG.',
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
      'Generate ready-to-paste icon code for up to 25 Linecut icons in one batch across React, Vue, Svelte, Rust, Go, Flutter, Swift, Python, HTML, or raw SVG.',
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
    description: 'List all available Free icon categories in linecut-mcp.',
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

function dedupeSlugs(rawNames) {
  const seen = new Set();
  const uniqueNames = [];
  for (const raw of rawNames) {
    const cleaned = String(raw ?? '').trim().toLowerCase();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    uniqueNames.push(cleaned);
  }
  return uniqueNames;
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

  if (name === 'get_icon_svg') {
    const iconName = String(args.name ?? '').trim();
    const style = normalizeStyle(args.style);
    if (!style) {
      return {
        ok: false,
        error: `Unsupported style "${args.style}". Allowed: ${ALL_ICON_STYLES.join(', ')}.`,
      };
    }
    if (isProStyle(style) || args.secondaryColor || args.family === 'soft-squircle') {
      return {
        ok: false,
        error: buildProUpgradeError(`Style "${style}" requires Studio Pro (or executeToolAsync with LINECUT_API_KEY).`),
      };
    }
    const icon = getIconByName(iconName);
    if (!icon) {
      return {
        ok: false,
        error: `Icon "${iconName}" was not found in Free icons. Try search_icons or browse https://linecut.dev/?view=icons`,
      };
    }
    const svg = renderIconSvg(icon, {
      style,
      size: args.size,
      strokeWidth: args.strokeWidth,
      color: args.color,
      brandColorMode: args.brandColorMode,
    });
    return {
      ok: true,
      data: {
        name: icon.n,
        category: icon.c,
        style,
        brandColorMode: args.brandColorMode === 'color' ? 'color' : 'mono',
        svg,
        editInStudioUrl: 'https://linecut.dev/?view=icons',
      },
    };
  }

  if (name === 'get_icon_component') {
    const iconName = String(args.name ?? '').trim();
    const style = normalizeStyle(args.style);
    if (!style) {
      return {
        ok: false,
        error: `Unsupported style "${args.style}". Allowed: ${ALL_ICON_STYLES.join(', ')}.`,
      };
    }
    if (isProStyle(style) || args.secondaryColor || args.family === 'soft-squircle') {
      return {
        ok: false,
        error: buildProUpgradeError(`Style "${style}" requires Studio Pro (or executeToolAsync with LINECUT_API_KEY).`),
      };
    }
    const icon = getIconByName(iconName);
    if (!icon) {
      return {
        ok: false,
        error: `Icon "${iconName}" was not found in Free icons. Try search_icons or browse https://linecut.dev/?view=icons`,
      };
    }
    const format = String(args.format ?? 'react').trim().toLowerCase();
    const code = renderIconComponent(icon, {
      format,
      style,
      size: args.size,
      strokeWidth: args.strokeWidth,
      color: args.color,
      brandColorMode: args.brandColorMode,
    });
    return {
      ok: true,
      data: {
        name: icon.n,
        category: icon.c,
        format,
        code,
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

    const rawFormat = String(args.format ?? 'react').trim().toLowerCase();
    const format = SUPPORTED_COMPONENT_FORMATS.includes(rawFormat) ? rawFormat : 'react';
    const style = normalizeStyle(args.style);
    if (!style) {
      return {
        ok: false,
        error: `Unsupported style "${args.style}". Allowed: ${ALL_ICON_STYLES.join(', ')}.`,
      };
    }
    if (isProStyle(style) || args.secondaryColor || args.family === 'soft-squircle') {
      return {
        ok: false,
        error: buildProUpgradeError(`Style "${style}" requires Studio Pro (or executeToolAsync with LINECUT_API_KEY).`),
      };
    }

    const icons = [];
    const missing = [];
    for (const slug of uniqueNames) {
      const icon = getIconByName(slug);
      if (!icon) {
        missing.push(slug);
        continue;
      }
      const code = renderIconComponent(icon, {
        format,
        style,
        size: args.size,
        strokeWidth: args.strokeWidth,
        color: args.color,
        brandColorMode: args.brandColorMode,
      });
      icons.push({
        name: icon.n,
        category: icon.c,
        componentName: toPascalComponentName(icon.n),
        filename: buildComponentFilename(icon.n, format),
        code,
      });
    }

    return {
      ok: true,
      data: {
        format,
        style,
        count: icons.length,
        icons,
        missing,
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
    const wantsPro = args.includePro === true || args.tier === 'pro';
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

  if (name === 'get_icon_svg') {
    const iconName = String(args.name ?? '').trim();
    const style = normalizeStyle(args.style);
    if (!style) {
      return {
        ok: false,
        error: `Unsupported style "${args.style}". Allowed: ${ALL_ICON_STYLES.join(', ')}.`,
      };
    }
    const localIcon = getIconByName(iconName);
    const needsRemote =
      isProStyle(style) ||
      !localIcon ||
      Boolean(args.secondaryColor) ||
      args.family === 'soft-squircle';

    if (!needsRemote && localIcon) {
      return executeTool('get_icon_svg', args);
    }

    if (!hasProApiKey()) {
      return {
        ok: false,
        error: localIcon
          ? buildProUpgradeError(`Style "${style}" requires Studio Pro.`)
          : buildProUpgradeError(`Icon "${iconName}" was not found in Free icons.`),
      };
    }

    try {
      const apiRes = await renderProIcons([
        {
          name: localIcon?.n || iconName,
          style,
          size: args.size,
          strokeWidth: args.strokeWidth,
          color: args.color,
          secondaryColor: args.secondaryColor,
          brandColorMode: args.brandColorMode,
          family: args.family,
        },
      ]);
      const rendered = apiRes.results[0];
      if (!rendered) {
        return {
          ok: false,
          error: `Icon "${iconName}" was not found in Free or Studio Pro catalogs.`,
        };
      }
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
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  if (name === 'get_icon_component') {
    const iconName = String(args.name ?? '').trim();
    const style = normalizeStyle(args.style);
    if (!style) {
      return {
        ok: false,
        error: `Unsupported style "${args.style}". Allowed: ${ALL_ICON_STYLES.join(', ')}.`,
      };
    }
    const rawFormat = String(args.format ?? 'react').trim().toLowerCase();
    const format = SUPPORTED_COMPONENT_FORMATS.includes(rawFormat) ? rawFormat : 'react';
    const localIcon = getIconByName(iconName);
    const needsRemote =
      isProStyle(style) ||
      !localIcon ||
      Boolean(args.secondaryColor) ||
      args.family === 'soft-squircle';

    if (!needsRemote && localIcon) {
      return executeTool('get_icon_component', args);
    }

    if (!hasProApiKey()) {
      return {
        ok: false,
        error: localIcon
          ? buildProUpgradeError(`Style "${style}" requires Studio Pro.`)
          : buildProUpgradeError(`Icon "${iconName}" was not found in Free icons.`),
      };
    }

    try {
      const apiRes = await renderProIcons([
        {
          name: localIcon?.n || iconName,
          style,
          size: args.size,
          strokeWidth: args.strokeWidth,
          color: args.color,
          secondaryColor: args.secondaryColor,
          brandColorMode: args.brandColorMode,
          family: args.family,
        },
      ]);
      const rendered = apiRes.results[0];
      if (!rendered) {
        return {
          ok: false,
          error: `Icon "${iconName}" was not found in Free or Studio Pro catalogs.`,
        };
      }
      const code = wrapSvgAsComponent(rendered.svg, {
        name: rendered.name,
        format,
        size: rendered.size ?? args.size,
      });
      return {
        ok: true,
        data: {
          name: rendered.name,
          category: rendered.category,
          tier: rendered.tier,
          style: rendered.style,
          format,
          code,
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

    const rawFormat = String(args.format ?? 'react').trim().toLowerCase();
    const format = SUPPORTED_COMPONENT_FORMATS.includes(rawFormat) ? rawFormat : 'react';
    const style = normalizeStyle(args.style);
    if (!style) {
      return {
        ok: false,
        error: `Unsupported style "${args.style}". Allowed: ${ALL_ICON_STYLES.join(', ')}.`,
      };
    }

    const forceRemoteAll =
      isProStyle(style) || Boolean(args.secondaryColor) || args.family === 'soft-squircle';
    if (forceRemoteAll && !hasProApiKey()) {
      return {
        ok: false,
        error: buildProUpgradeError(`Style "${style}" requires Studio Pro.`),
      };
    }

    const resolvedMap = new Map();
    const remoteQueue = [];

    for (const slug of uniqueNames) {
      const localIcon = forceRemoteAll ? null : getIconByName(slug);
      if (localIcon) {
        const code = renderIconComponent(localIcon, {
          format,
          style,
          size: args.size,
          strokeWidth: args.strokeWidth,
          color: args.color,
          brandColorMode: args.brandColorMode,
        });
        resolvedMap.set(slug, {
          name: localIcon.n,
          category: localIcon.c,
          componentName: toPascalComponentName(localIcon.n),
          filename: buildComponentFilename(localIcon.n, format),
          code,
        });
      } else {
        remoteQueue.push(slug);
      }
    }

    const missing = [];
    if (remoteQueue.length > 0) {
      if (hasProApiKey()) {
        try {
          const apiRes = await renderProIcons(
            remoteQueue.map((slug) => ({
              name: slug,
              style,
              size: args.size,
              strokeWidth: args.strokeWidth,
              color: args.color,
              secondaryColor: args.secondaryColor,
              brandColorMode: args.brandColorMode,
              family: args.family,
            }))
          );
          const renderedByName = new Map();
          for (const item of apiRes.results) {
            renderedByName.set(String(item.name).toLowerCase(), item);
          }
          for (const slug of remoteQueue) {
            const rendered = renderedByName.get(slug);
            if (!rendered) {
              missing.push(slug);
              continue;
            }
            const code = wrapSvgAsComponent(rendered.svg, {
              name: rendered.name,
              format,
              size: rendered.size ?? args.size,
            });
            resolvedMap.set(slug, {
              name: rendered.name,
              category: rendered.category,
              tier: rendered.tier,
              componentName: toPascalComponentName(rendered.name),
              filename: buildComponentFilename(rendered.name, format),
              code,
            });
          }
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : String(err) };
        }
      } else {
        missing.push(...remoteQueue);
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
        fullStudioUrl: 'https://linecut.dev/?view=icons',
      },
    };
  }

  return executeTool(name, args);
}
