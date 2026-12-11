import fs from 'node:fs';

let cachedCatalog = null;
let iconIndexByName = null;

function loadCatalogData() {
  if (!cachedCatalog) {
    const raw = fs.readFileSync(new URL('../data/free-icons.json', import.meta.url), 'utf8');
    cachedCatalog = JSON.parse(raw);
    iconIndexByName = new Map();
    for (const item of cachedCatalog.icons) {
      iconIndexByName.set(item.n, item);
    }
  }
  return cachedCatalog;
}

export function formatIconLabel(slug) {
  return String(slug)
    .replace(/^(brand|dev)-/, '')
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function toPascalComponentName(slug) {
  const cleaned = String(slug)
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  const base = cleaned || 'LinecutIcon';
  return /^[0-9]/.test(base) ? `Icon${base}` : `${base}Icon`;
}

export function toSnakeName(slug) {
  const cleaned = String(slug)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const base = cleaned || 'icon';
  return /^[0-9]/.test(base) ? `icon_${base}` : base;
}

export function toCamelVarName(slug) {
  const pascal = toPascalComponentName(slug);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

export const SUPPORTED_COMPONENT_FORMATS = [
  'svg',
  'html',
  'react',
  'vue',
  'svelte',
  'rust-leptos',
  'rust-dioxus',
  'go-templ',
  'flutter',
  'swift',
  'python',
];

export function escapeXmlAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sanitizeColor(color) {
  const cleaned = typeof color === 'string' ? color.trim() : '';
  if (!cleaned || cleaned.length > 64 || /[<>"]/.test(cleaned)) {
    return 'currentColor';
  }
  return cleaned;
}

function clampSize(size) {
  const n = Number(size);
  if (!Number.isFinite(n)) return 24;
  return Math.max(8, Math.min(512, Math.round(n)));
}

function clampStrokeWidth(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1.75;
  return Math.max(0.5, Math.min(4, Number(n.toFixed(2))));
}

function hasExplicitStrokeNode(nodes) {
  return Array.isArray(nodes) && nodes.some(([, attrs]) => typeof attrs?.stroke === 'string' && attrs.stroke !== 'none');
}

export function listCategories() {
  const data = loadCatalogData();
  return data.categories.map((c) => ({ name: c.name, count: c.count }));
}

export function getIconByName(name) {
  if (typeof name !== 'string' || !name.trim()) return null;
  loadCatalogData();
  const normalized = name.trim().toLowerCase();
  return (
    iconIndexByName.get(normalized) ??
    iconIndexByName.get(`brand-${normalized}`) ??
    null
  );
}

export function searchIcons({ query = '', category = '', limit = 20 } = {}) {
  const data = loadCatalogData();
  const q = typeof query === 'string' ? query.trim().toLowerCase() : '';
  const cat = typeof category === 'string' ? category.trim().toLowerCase() : '';
  const safeLimit = Math.max(1, Math.min(50, Number.isFinite(Number(limit)) ? Math.round(Number(limit)) : 20));

  const scored = [];
  for (const item of data.icons) {
    if (cat && cat !== 'all' && item.c.toLowerCase() !== cat) {
      continue;
    }
    if (!q) {
      scored.push({ item, score: 1 });
      continue;
    }

    const name = item.n.toLowerCase();
    const categoryLower = item.c.toLowerCase();
    const keywords = (item.k ?? '').toLowerCase();
    let score = 0;

    if (name === q || name === `brand-${q}`) {
      score = 100;
    } else if (name.startsWith(q)) {
      score = 70;
    } else if (name.includes(q)) {
      score = 45;
    } else if (keywords.includes(q)) {
      score = 25;
    } else if (categoryLower.includes(q)) {
      score = 15;
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.n.localeCompare(b.item.n);
  });

  const icons = scored.slice(0, safeLimit).map(({ item }) => ({
    name: item.n,
    label: formatIconLabel(item.n),
    category: item.c,
    styles: ['outline', 'filled'],
  }));

  return {
    totalMatches: scored.length,
    icons,
    more: 'https://linecut.dev/?view=icons',
  };
}

export function resolveFreeIconGeometry(icon, { style = 'outline', strokeWidth = 1.75 } = {}) {
  const safeStyle = style === 'filled' ? 'filled' : 'outline';
  const viewBoxSize = Number(icon.v) > 0 ? Number(icon.v) : 24;
  const isFillNativeBase = icon.m === 'f' || icon.s === 'brand';
  const swBase = clampStrokeWidth(strokeWidth);
  const swScale = viewBoxSize > 24 ? viewBoxSize / 40 : 1;
  const scaledSw = Number(Math.max(0.5, swBase * swScale).toFixed(2));

  if (icon.s === 'brand') {
    return {
      viewBoxSize,
      nodes: icon.f ?? icon.p,
      paintMode: 'fill',
      strokeWidth: 0,
      fallbackPrimaryFillOpacity: 0,
    };
  }

  if (isFillNativeBase) {
    return {
      viewBoxSize,
      nodes: safeStyle === 'filled' ? (icon.f ?? icon.p) : icon.p,
      paintMode: 'fill',
      strokeWidth: 0,
      fallbackPrimaryFillOpacity: 0,
    };
  }

  if (safeStyle === 'filled') {
    if (Array.isArray(icon.f) && icon.f.length > 0) {
      const strokeBased = hasExplicitStrokeNode(icon.f);
      return {
        viewBoxSize,
        nodes: icon.f,
        paintMode: strokeBased ? 'stroke' : 'fill',
        strokeWidth: strokeBased ? scaledSw : 0,
        fallbackPrimaryFillOpacity: 0,
      };
    }
    return {
      viewBoxSize,
      nodes: icon.p,
      paintMode: 'stroke',
      strokeWidth: scaledSw,
      fallbackPrimaryFillOpacity: 0.22,
    };
  }

  return {
    viewBoxSize,
    nodes: icon.p,
    paintMode: 'stroke',
    strokeWidth: scaledSw,
    fallbackPrimaryFillOpacity: 0,
  };
}

const ALLOWED_TAGS = new Set(['path', 'circle', 'rect', 'line', 'polygon', 'polyline', 'ellipse']);
const FILLABLE_TAGS = new Set(['path', 'circle', 'rect', 'polygon', 'ellipse']);

function toCamelAttr(name) {
  return name.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
}

function toSnakeAttr(name) {
  return name.replace(/-/g, '_');
}

function escapeStringLiteral(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function renderDioxusChildren(resolved, color, indent = '            ') {
  return resolved.nodes
    .filter(([tag]) => ALLOWED_TAGS.has(tag))
    .map(([tag, rawAttrs], idx) => {
      const attrs = { ...rawAttrs };
      const hasOwnFill = typeof attrs.fill === 'string';
      if (
        resolved.paintMode === 'stroke' &&
        resolved.fallbackPrimaryFillOpacity > 0 &&
        idx === 0 &&
        FILLABLE_TAGS.has(tag) &&
        !hasOwnFill
      ) {
        attrs.fill = color;
        attrs['fill-opacity'] = resolved.fallbackPrimaryFillOpacity;
      }
      const attrParts = Object.entries(attrs).map(
        ([k, v]) => `${toSnakeAttr(k)}: "${escapeStringLiteral(v)}"`
      );
      return `${indent}${tag} { ${attrParts.join(', ')} }`;
    })
    .join('\n');
}

function serializeAttrs(attrs, { jsx = false } = {}) {
  return Object.entries(attrs)
    .map(([k, v]) => {
      const key = jsx ? toCamelAttr(k) : k;
      if (jsx && typeof v === 'number') {
        return `${key}={${v}}`;
      }
      return `${key}="${escapeXmlAttr(v)}"`;
    })
    .join(' ');
}

function renderChildNodes(resolved, color, { jsx = false, indent = '  ' } = {}) {
  return resolved.nodes
    .filter(([tag]) => ALLOWED_TAGS.has(tag))
    .map(([tag, rawAttrs], idx) => {
      const attrs = { ...rawAttrs };
      const hasOwnFill = typeof attrs.fill === 'string';
      if (
        resolved.paintMode === 'stroke' &&
        resolved.fallbackPrimaryFillOpacity > 0 &&
        idx === 0 &&
        FILLABLE_TAGS.has(tag) &&
        !hasOwnFill
      ) {
        attrs.fill = color;
        attrs['fill-opacity'] = resolved.fallbackPrimaryFillOpacity;
      }
      const attrStr = serializeAttrs(attrs, { jsx });
      return `${indent}<${tag}${attrStr ? ` ${attrStr}` : ''} />`;
    })
    .join('\n');
}

export function renderIconSvg(
  icon,
  { style = 'outline', size = 24, strokeWidth = 1.75, color = 'currentColor' } = {}
) {
  const resolved = resolveFreeIconGeometry(icon, { style, strokeWidth });
  const safeSize = clampSize(size);
  const safeColor = sanitizeColor(color);
  const vb = `0 0 ${resolved.viewBoxSize} ${resolved.viewBoxSize}`;
  const children = renderChildNodes(resolved, safeColor, { jsx: false, indent: '  ' });

  if (resolved.paintMode === 'fill') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${safeSize}" height="${safeSize}" viewBox="${vb}" fill="${escapeXmlAttr(safeColor)}" aria-hidden="true">\n${children}\n</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${safeSize}" height="${safeSize}" viewBox="${vb}" fill="none" stroke="${escapeXmlAttr(safeColor)}" stroke-width="${resolved.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\n${children}\n</svg>`;
}

export function renderIconComponent(
  icon,
  {
    format = 'react',
    style = 'outline',
    size = 24,
    strokeWidth = 1.75,
    color = 'currentColor',
  } = {}
) {
  const safeFormat = typeof format === 'string' ? format.trim().toLowerCase() : 'react';
  if (safeFormat === 'svg' || safeFormat === 'html') {
    return renderIconSvg(icon, { style, size, strokeWidth, color });
  }

  const resolved = resolveFreeIconGeometry(icon, { style, strokeWidth });
  const safeSize = clampSize(size);
  const safeColor = sanitizeColor(color);
  const vb = `0 0 ${resolved.viewBoxSize} ${resolved.viewBoxSize}`;
  const compName = toPascalComponentName(icon.n);

  if (safeFormat === 'react') {
    const jsxChildren = renderChildNodes(resolved, safeColor, { jsx: true, indent: '      ' });
    if (resolved.paintMode === 'fill') {
      return `import React from 'react';

export function ${compName}({ size = ${safeSize}, color = '${safeColor}', ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="${vb}"
      fill={color}
      aria-hidden="true"
      {...props}
    >
${jsxChildren}
    </svg>
  );
}
`;
    }

    return `import React from 'react';

export function ${compName}({ size = ${safeSize}, color = '${safeColor}', strokeWidth = ${resolved.strokeWidth}, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="${vb}"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
${jsxChildren}
    </svg>
  );
}
`;
  }

  const svg = renderIconSvg(icon, { style, size: safeSize, strokeWidth, color: safeColor });

  if (safeFormat === 'vue') {
    const indented = svg
      .split('\n')
      .map((line) => `  ${line}`)
      .join('\n');
    return `<template>\n${indented}\n</template>\n`;
  }

  if (safeFormat === 'svelte') {
    return `${svg}\n`;
  }

  if (safeFormat === 'rust-leptos') {
    const leptosChildren = renderChildNodes(resolved, safeColor, { jsx: false, indent: '            ' });
    const paintAttrs =
      resolved.paintMode === 'fill'
        ? `fill=color\n            aria-hidden="true"`
        : `fill="none"\n            stroke=color\n            stroke-width=stroke_width\n            stroke-linecap="round"\n            stroke-linejoin="round"\n            aria-hidden="true"`;
    const extraProp =
      resolved.paintMode === 'fill'
        ? ''
        : `\n    #[prop(default = ${resolved.strokeWidth})] stroke_width: f32,`;
    return `use leptos::prelude::*;

#[component]
pub fn ${compName}(
    #[prop(default = ${safeSize})] size: u32,
    #[prop(default = "${escapeStringLiteral(safeColor)}".to_string())] color: String,${extraProp}
) -> impl IntoView {
    view! {
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width=size
            height=size
            viewBox="${vb}"
            ${paintAttrs}
        >
${leptosChildren}
        </svg>
    }
}
`;
  }

  if (safeFormat === 'rust-dioxus') {
    const dioxusChildren = renderDioxusChildren(resolved, safeColor);
    const svgAttrs =
      resolved.paintMode === 'fill'
        ? `fill: "{color}"`
        : `fill: "none",\n            stroke: "{color}",\n            stroke_width: "{stroke_width}",\n            stroke_linecap: "round",\n            stroke_linejoin: "round"`;
    const extraProp =
      resolved.paintMode === 'fill'
        ? ''
        : `\n    #[props(default = ${resolved.strokeWidth})] stroke_width: f32,`;
    return `use dioxus::prelude::*;

#[component]
pub fn ${compName}(
    #[props(default = ${safeSize})] size: u32,
    #[props(default = "${escapeStringLiteral(safeColor)}".to_string())] color: String,${extraProp}
) -> Element {
    rsx! {
        svg {
            xmlns: "http://www.w3.org/2000/svg",
            width: "{size}",
            height: "{size}",
            view_box: "${vb}",
            ${svgAttrs},
            aria_hidden: "true",
${dioxusChildren}
        }
    }
}
`;
  }

  if (safeFormat === 'go-templ') {
    const templChildren = renderChildNodes(resolved, safeColor, { jsx: false, indent: '\t\t' });
    const paintAttrs =
      resolved.paintMode === 'fill'
        ? `fill={ color }`
        : `fill="none" stroke={ color } stroke-width="${resolved.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"`;
    return `package icons

import "strconv"

templ ${compName}(size int, color string) {
\t<svg xmlns="http://www.w3.org/2000/svg" width={ strconv.Itoa(size) } height={ strconv.Itoa(size) } viewBox="${vb}" ${paintAttrs} aria-hidden="true">
${templChildren}
\t</svg>
}
`;
  }

  if (safeFormat === 'flutter') {
    const templateSvg = svg
      .replace(`width="${safeSize}"`, 'width="$size"')
      .replace(`height="${safeSize}"`, 'height="$size"')
      .replace(
        resolved.paintMode === 'fill'
          ? `fill="${escapeXmlAttr(safeColor)}"`
          : `stroke="${escapeXmlAttr(safeColor)}"`,
        resolved.paintMode === 'fill' ? 'fill="$colorHex"' : 'stroke="$colorHex"'
      );
    return `import 'package:flutter/widgets.dart';
import 'package:flutter_svg/flutter_svg.dart';

class ${compName} extends StatelessWidget {
  final double size;
  final Color color;

  const ${compName}({
    super.key,
    this.size = ${safeSize}.0,
    this.color = const Color(0xFF0A0A0A),
  });

  @override
  Widget build(BuildContext context) {
    final hex = color.toARGB32() & 0xFFFFFF;
    final colorHex = '#\${hex.toRadixString(16).padLeft(6, '0')}';
    final svgMarkup = '''
${templateSvg}
''';
    return SvgPicture.string(svgMarkup, width: size, height: size);
  }
}
`;
  }

  if (safeFormat === 'swift') {
    const swiftProp = toCamelVarName(icon.n);
    return `import Foundation

public enum LinecutIcons {
    public static let ${swiftProp}Svg: String = """
${svg}
"""
}
`;
  }

  if (safeFormat === 'python') {
    const fnName = `${toSnakeName(icon.n)}_svg`;
    const children = renderChildNodes(resolved, '{safe_color}', { jsx: false, indent: '        ' });
    const svgHeader =
      resolved.paintMode === 'fill'
        ? `<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="${vb}" fill="{safe_color}" aria-hidden="true">`
        : `<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="${vb}" fill="none" stroke="{safe_color}" stroke-width="${resolved.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`;
    return `from html import escape


def ${fnName}(size: int = ${safeSize}, color: str = "${escapeStringLiteral(safeColor)}") -> str:
    safe_color = escape(color, quote=True)
    return f"""${svgHeader}
${children}
    </svg>"""
`;
  }

  return svg;
}
