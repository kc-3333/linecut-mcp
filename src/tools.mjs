import {
  getIconByName,
  listCategories,
  renderIconComponent,
  renderIconSvg,
  searchIcons,
  SUPPORTED_COMPONENT_FORMATS,
} from './catalog.mjs';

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
          description: 'Optional category filter (e.g. "Brands", "Flags", "Development", "Security").',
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

  return {
    ok: false,
    error: `Unknown tool "${name}". Available tools: search_icons, get_icon_svg, get_icon_component, list_categories.`,
  };
}
