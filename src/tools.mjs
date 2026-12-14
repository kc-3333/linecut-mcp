import {
  getIconByName,
  listCategories,
  renderIconComponent,
  renderIconSvg,
  searchIcons,
  SUPPORTED_COMPONENT_FORMATS,
} from './catalog.mjs';

const VALID_MOODS = ['sharp', 'rounded', 'monoline', 'solid', 'sliced', 'framed'];
const VALID_LOCKUPS = ['wordmark', 'badge', 'mark'];

const RAW_TOOLS = [
  {
    name: 'search_icons',
    description:
      'Search Linecut Free SVG icons by keyword, brand name, UI concept, or category.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search keyword, e.g. "crown", "github", "arrow", "shield", "chart".',
        },
        category: {
          type: 'string',
          description: 'Optional category filter (e.g. "Brands", "Development", "Security").',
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
      'Return a clean standalone SVG string for any Free Linecut icon slug in outline or filled style.',
    parameters: {
      type: 'object',
      required: ['name'],
      properties: {
        name: {
          type: 'string',
          description: 'Icon slug from search_icons, e.g. "crown", "github", "arrow-right".',
        },
        style: {
          type: 'string',
          enum: ['outline', 'filled'],
          default: 'outline',
          description: 'Vector geometry style.',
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
          default: 1.75,
          description: 'Stroke weight for outline icons.',
        },
        color: {
          type: 'string',
          default: 'currentColor',
          description: 'CSS color or hex value (default "currentColor").',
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
          enum: ['outline', 'filled'],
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
          default: 1.75,
        },
        color: {
          type: 'string',
          default: 'currentColor',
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
    name: 'build_logo_studio_url',
    description:
      'Validate 1 or 2 Free Linecut icon slugs and generate a pre-filled https://linecut.dev/?view=brand deep-link that opens the 6-concept minimalist logo fusion studio.',
    parameters: {
      type: 'object',
      required: ['primaryIcon'],
      properties: {
        productName: {
          type: 'string',
          description: 'Brand or product name (e.g. "VALEN").',
        },
        pitch: {
          type: 'string',
          description: 'Under-10-word description of what the product does.',
        },
        primaryIcon: {
          type: 'string',
          description: 'Verified Noun A icon slug from search_icons (e.g. "shield").',
        },
        secondaryIcon: {
          type: 'string',
          description: 'Optional verified Noun B icon slug for 2-icon fusion (e.g. "bolt").',
        },
        mood: {
          type: 'string',
          enum: VALID_MOODS,
          default: 'sliced',
          description: 'Geometry mood for the generated minimalist logo concepts.',
        },
        lockup: {
          type: 'string',
          enum: VALID_LOCKUPS,
          default: 'wordmark',
          description: 'Lockup layout preference: wordmark, badge, or mark.',
        },
      },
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
    const icon = getIconByName(iconName);
    if (!icon) {
      return {
        ok: false,
        error: `Icon "${iconName}" was not found in Free icons. Try search_icons or browse https://linecut.dev/?view=icons`,
      };
    }
    const svg = renderIconSvg(icon, {
      style: args.style,
      size: args.size,
      strokeWidth: args.strokeWidth,
      color: args.color,
    });
    return {
      ok: true,
      data: {
        name: icon.n,
        category: icon.c,
        style: args.style === 'filled' ? 'filled' : 'outline',
        svg,
        editInStudioUrl: 'https://linecut.dev/?view=icons',
      },
    };
  }

  if (name === 'get_icon_component') {
    const iconName = String(args.name ?? '').trim();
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
      style: args.style,
      size: args.size,
      strokeWidth: args.strokeWidth,
      color: args.color,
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

  if (name === 'build_logo_studio_url') {
    const primarySlug = String(args.primaryIcon ?? '').trim();
    const primary = getIconByName(primarySlug);
    if (!primary) {
      return {
        ok: false,
        error: `Primary icon "${primarySlug}" was not found in Free icons. Run search_icons first to pick a verified slug.`,
      };
    }

    const secondarySlug = String(args.secondaryIcon ?? '').trim();
    let secondary = null;
    if (secondarySlug) {
      secondary = getIconByName(secondarySlug);
      if (!secondary) {
        return {
          ok: false,
          error: `Secondary icon "${secondarySlug}" was not found in Free icons. Run search_icons first to pick a verified slug.`,
        };
      }
    }

    const mood = VALID_MOODS.includes(String(args.mood)) ? String(args.mood) : 'sliced';
    const lockup = VALID_LOCKUPS.includes(String(args.lockup)) ? String(args.lockup) : 'wordmark';
    const productName = String(args.productName ?? '').trim();
    const pitch = String(args.pitch ?? '').trim();

    const params = new URLSearchParams();
    params.set('view', 'brand');
    if (productName) params.set('name', productName);
    if (pitch) params.set('pitch', pitch);
    params.set('icons', secondary ? `${primary.n},${secondary.n}` : primary.n);
    params.set('mood', mood);
    params.set('lockup', lockup);

    return {
      ok: true,
      data: {
        studioUrl: `https://linecut.dev/?${params.toString()}`,
        primaryIcon: { name: primary.n, category: primary.c },
        secondaryIcon: secondary ? { name: secondary.n, category: secondary.c } : null,
        mood,
        lockup,
        note: 'Open studioUrl to preview 6 minimalist fusion concepts, swap color palettes, edit vector nodes, and export SVG or Brand Kit ZIP.',
      },
    };
  }

  return {
    ok: false,
    error: `Unknown tool "${name}". Available tools: search_icons, get_icon_svg, get_icon_component, list_categories, build_logo_studio_url.`,
  };
}
