import {
  escapeXmlAttr,
  getIconByName,
  renderResolvedIconLayer,
  resolveFreeIconGeometry,
  sanitizeColor,
  suggestIconSlugs,
} from './catalog.mjs';

export const SUPPORTED_LOGO_LAYOUTS = ['mark', 'lockup', 'badge', 'container', 'knockout'];
const RESTRICTED_LOGO_CATEGORIES = new Set(['Brands', 'Flags']);

function clampLogoSize(size) {
  const n = Number(size);
  if (!Number.isFinite(n)) return 128;
  return Math.max(16, Math.min(512, Math.round(n)));
}

function countPathSegments(d) {
  if (typeof d !== 'string' || !d) return 0;
  const matches = d.match(/[MLCQAZmlcqaz]/g);
  return matches ? matches.length : 1;
}

function measureResolvedComplexity(resolved) {
  let nodeCount = 0;
  let segmentCount = 0;
  for (const [tag, attrs] of resolved.nodes) {
    nodeCount += 1;
    if (tag === 'path') {
      segmentCount += countPathSegments(attrs.d);
    } else if (tag === 'polygon' || tag === 'polyline') {
      const pts = String(attrs.points ?? '').trim().split(/\s+/).filter(Boolean);
      segmentCount += Math.max(1, Math.floor(pts.length / 2));
    } else {
      segmentCount += 2;
    }
  }
  return { nodeCount, segmentCount };
}

/**
 * Deterministic 16px legibility check for composed SVG marks.
 * Flags high path density or thin strokes that blur when rasterized at 16x16.
 */
export function assessLegibility16px(primaryResolved, secondaryResolved = null, layout = 'mark') {
  const p = measureResolvedComplexity(primaryResolved);
  const s = secondaryResolved ? measureResolvedComplexity(secondaryResolved) : { nodeCount: 0, segmentCount: 0 };

  const totalNodes = p.nodeCount + s.nodeCount;
  const totalSegments = p.segmentCount + s.segmentCount;
  const effectiveStroke16 =
    primaryResolved.paintMode === 'stroke'
      ? primaryResolved.strokeWidth * (16 / primaryResolved.viewBoxSize)
      : 1.5;

  let score = 100;
  const warnings = [];

  if (totalNodes > 12) {
    const penalty = Math.min(30, (totalNodes - 12) * 3);
    score -= penalty;
    warnings.push(`Contains ${totalNodes} vector primitives; simplify or use fewer nested details for 16px favicons.`);
  }

  if (totalSegments > 40) {
    const penalty = Math.min(35, Math.round((totalSegments - 40) * 0.6));
    score -= penalty;
    warnings.push(`High path complexity (${totalSegments} segments) may lose crispness at 16px.`);
  }

  if (primaryResolved.paintMode === 'stroke' && effectiveStroke16 < 0.9) {
    score -= 15;
    warnings.push(`Stroke weight (${effectiveStroke16.toFixed(2)}px at 16px) is thin; try strokeWidth >= 1.75 or filled style.`);
  }

  if (secondaryResolved && layout === 'knockout' && totalNodes > 10) {
    score -= 10;
    warnings.push('Dual-icon knockout has tight negative space at 16px; test container or badge layout if details merge.');
  }

  score = Math.max(0, Math.min(100, score));
  return {
    score,
    pass: score >= 65,
    totalNodes,
    totalSegments,
    warnings,
  };
}

/**
 * Builds the compact ?view=studio&src=mcp Proof Sheet URL for linecut.dev.
 */
export function buildProofSheetUrl({
  primaryIcon,
  secondaryIcon = '',
  brandName = '',
  layout = 'mark',
  style = 'outline',
  fgColor = '#0A0A0A',
  bgColor = '#FFFFFF',
  accentColor = '',
} = {}) {
  const params = new URLSearchParams();
  params.set('view', 'studio');
  params.set('src', 'mcp');
  if (primaryIcon) params.set('icon', primaryIcon);
  if (secondaryIcon) params.set('icon2', secondaryIcon);
  if (brandName) params.set('brand', brandName);
  if (layout && layout !== 'mark') params.set('layout', layout);
  if (style && style !== 'outline') params.set('style', style);
  if (fgColor && fgColor !== '#0A0A0A') params.set('fg', fgColor);
  if (bgColor && bgColor !== '#FFFFFF') params.set('bg', bgColor);
  if (accentColor) params.set('accent', accentColor);
  return `https://linecut.dev/?${params.toString()}`;
}

/**
 * Composes 1 or 2 Free catalog icons (plus optional wordmark and container) into a
 * deterministic brand SVG, 16px legibility report, and ?src=mcp Proof Sheet link.
 */
export function composeLogo({
  primaryIcon,
  secondaryIcon = '',
  brandName = '',
  layout = '',
  style = 'outline',
  fgColor = '#0A0A0A',
  bgColor = '',
  accentColor = '',
  size = 128,
  strokeWidth = 1.5,
} = {}) {
  const primaryName = String(primaryIcon ?? '').trim();
  if (!primaryName) {
    return {
      ok: false,
      error: 'primaryIcon is required. Use search_icons to find a Free icon slug first.',
    };
  }

  const primary = getIconByName(primaryName);
  if (!primary) {
    const hints = suggestIconSlugs(primaryName, 4);
    const hintText = hints.length > 0 ? ` Did you mean: ${hints.join(', ')}?` : '';
    return {
      ok: false,
      error: `Primary icon "${primaryName}" was not found in Free icons.${hintText} Try search_icons first.`,
    };
  }
  if (RESTRICTED_LOGO_CATEGORIES.has(primary.c)) {
    return {
      ok: false,
      error: `Primary icon "${primary.n}" belongs to "${primary.c}", which contains trademarked marks or official flags strictly for editorial UI and cannot be used as your own brand logo. Choose a generic symbol via search_icons.`,
    };
  }

  const secondaryName = String(secondaryIcon ?? '').trim();
  let secondary = null;
  if (secondaryName) {
    secondary = getIconByName(secondaryName);
    if (!secondary) {
      const hints = suggestIconSlugs(secondaryName, 4);
      const hintText = hints.length > 0 ? ` Did you mean: ${hints.join(', ')}?` : '';
      return {
        ok: false,
        error: `Secondary icon "${secondaryName}" was not found in Free icons.${hintText} Try search_icons first.`,
      };
    }
    if (RESTRICTED_LOGO_CATEGORIES.has(secondary.c)) {
      return {
        ok: false,
        error: `Secondary icon "${secondary.n}" belongs to "${secondary.c}", which contains trademarked marks or official flags strictly for editorial UI and cannot be used as your own brand logo. Choose a generic symbol via search_icons.`,
      };
    }
  }

  const cleanBrand = String(brandName ?? '').trim().slice(0, 64);
  const rawLayout = String(layout ?? '').trim().toLowerCase();
  const resolvedLayout = SUPPORTED_LOGO_LAYOUTS.includes(rawLayout)
    ? rawLayout
    : cleanBrand
      ? 'lockup'
      : 'mark';

  const safeStyle = style === 'filled' ? 'filled' : 'outline';
  const safeSize = clampLogoSize(size);
  const safeFg = sanitizeColor(fgColor || '#0A0A0A');
  const defaultBg =
    resolvedLayout === 'container' || resolvedLayout === 'badge' || resolvedLayout === 'knockout'
      ? '#0A0A0A'
      : '#FFFFFF';
  const safeBg = sanitizeColor(bgColor || defaultBg);
  const markInk =
    resolvedLayout === 'container' || resolvedLayout === 'badge' || resolvedLayout === 'knockout'
      ? fgColor && fgColor !== '#0A0A0A'
        ? safeFg
        : '#FFFFFF'
      : safeFg;
  const safeAccent = accentColor ? sanitizeColor(accentColor) : markInk;

  const primaryResolved = resolveFreeIconGeometry(primary, { style: safeStyle, strokeWidth });
  const secondaryResolved = secondary
    ? resolveFreeIconGeometry(secondary, { style: safeStyle, strokeWidth })
    : null;

  const legibility16px = assessLegibility16px(primaryResolved, secondaryResolved, resolvedLayout);

  // Compose on a deterministic 128x128 mark canvas (expanded horizontally for lockup)
  const markBox = 128;
  const defsBlocks = [];
  const layers = [];

  const pScale = (resolvedLayout === 'mark' || resolvedLayout === 'lockup' ? 88 : 64) / primaryResolved.viewBoxSize;
  const pTargetSize = primaryResolved.viewBoxSize * pScale;
  const pOffset = (markBox - pTargetSize) / 2;

  if (resolvedLayout === 'knockout') {
    const kDefs = [];
    const kCutouts = [];
    if (secondaryResolved) {
      const mainScale = 56 / primaryResolved.viewBoxSize;
      const mainTarget = primaryResolved.viewBoxSize * mainScale;
      const mainOffset = (markBox - mainTarget) / 2 - 4;
      const priLayer = renderResolvedIconLayer(primaryResolved, '#000000', {
        transform: `translate(${mainOffset.toFixed(2)} ${mainOffset.toFixed(2)}) scale(${mainScale.toFixed(4)})`,
        maskId: 'lc-compose-pri',
      });
      if (priLayer.defs) kDefs.push(priLayer.defs);
      kCutouts.push(priLayer.group);
      kCutouts.push('    <circle cx="92" cy="92" r="22" fill="#000000" />');
      const sScale = 28 / secondaryResolved.viewBoxSize;
      const sOffset = 92 - 14;
      const secLayer = renderResolvedIconLayer(secondaryResolved, safeAccent, {
        transform: `translate(${sOffset.toFixed(2)} ${sOffset.toFixed(2)}) scale(${sScale.toFixed(4)})`,
        maskId: 'lc-compose-sec',
      });
      if (secLayer.defs) defsBlocks.push(secLayer.defs);
      defsBlocks.push(
        ...kDefs,
        `  <mask id="lc-compose-knockout">\n    <rect x="0" y="0" width="${markBox}" height="${markBox}" fill="#FFFFFF" />\n${kCutouts.join('\n')}\n  </mask>`
      );
      layers.push(`  <rect x="8" y="8" width="112" height="112" rx="26" fill="${escapeXmlAttr(safeBg)}" mask="url(#lc-compose-knockout)" />`);
      layers.push(secLayer.group);
    } else {
      const priLayer = renderResolvedIconLayer(primaryResolved, '#000000', {
        transform: `translate(${pOffset.toFixed(2)} ${pOffset.toFixed(2)}) scale(${pScale.toFixed(4)})`,
        maskId: 'lc-compose-pri',
      });
      if (priLayer.defs) kDefs.push(priLayer.defs);
      defsBlocks.push(
        ...kDefs,
        `  <mask id="lc-compose-knockout">\n    <rect x="0" y="0" width="${markBox}" height="${markBox}" fill="#FFFFFF" />\n${priLayer.group}\n  </mask>`
      );
      layers.push(`  <rect x="8" y="8" width="112" height="112" rx="26" fill="${escapeXmlAttr(safeBg)}" mask="url(#lc-compose-knockout)" />`);
    }
  } else {
    if (resolvedLayout === 'container') {
      layers.push(`  <rect x="8" y="8" width="112" height="112" rx="26" fill="${escapeXmlAttr(safeBg)}" />`);
    } else if (resolvedLayout === 'badge') {
      layers.push(`  <circle cx="64" cy="64" r="56" fill="${escapeXmlAttr(safeBg)}" />`);
    }

    if (secondaryResolved) {
      const mainScale = (resolvedLayout === 'mark' || resolvedLayout === 'lockup' ? 76 : 56) / primaryResolved.viewBoxSize;
      const mainTarget = primaryResolved.viewBoxSize * mainScale;
      const mainOffset = (markBox - mainTarget) / 2 - 4;
      const priLayer = renderResolvedIconLayer(primaryResolved, markInk, {
        transform: `translate(${mainOffset.toFixed(2)} ${mainOffset.toFixed(2)}) scale(${mainScale.toFixed(4)})`,
        maskId: 'lc-compose-pri',
      });
      if (priLayer.defs) defsBlocks.push(priLayer.defs);
      defsBlocks.push(
        `  <mask id="lc-compose-sec-cut">\n    <rect x="0" y="0" width="${markBox}" height="${markBox}" fill="#FFFFFF" />\n    <circle cx="92" cy="92" r="22" fill="#000000" />\n  </mask>`
      );
      layers.push(`  <g mask="url(#lc-compose-sec-cut)">\n${priLayer.group}\n  </g>`);

      const sScale = 28 / secondaryResolved.viewBoxSize;
      const sOffset = 92 - 14;
      const secLayer = renderResolvedIconLayer(secondaryResolved, safeAccent, {
        transform: `translate(${sOffset.toFixed(2)} ${sOffset.toFixed(2)}) scale(${sScale.toFixed(4)})`,
        maskId: 'lc-compose-sec',
      });
      if (secLayer.defs) defsBlocks.push(secLayer.defs);
      layers.push(secLayer.group);
    } else {
      const priLayer = renderResolvedIconLayer(primaryResolved, markInk, {
        transform: `translate(${pOffset.toFixed(2)} ${pOffset.toFixed(2)}) scale(${pScale.toFixed(4)})`,
        maskId: 'lc-compose-pri',
      });
      if (priLayer.defs) defsBlocks.push(priLayer.defs);
      layers.push(priLayer.group);
    }
  }

  let vbWidth = markBox;
  let widthAttr = safeSize;
  if (resolvedLayout === 'lockup' && cleanBrand) {
    const textWidth = Math.max(120, Math.round(cleanBrand.length * 22 + 24));
    vbWidth = markBox + 16 + textWidth;
    widthAttr = Math.round((safeSize * vbWidth) / markBox);
    layers.push(
      `  <text x="140" y="78" fill="${escapeXmlAttr(safeFg)}" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="38" font-weight="700" letter-spacing="-0.02em">${escapeXmlAttr(cleanBrand)}</text>`
    );
  }

  const unwrapDefs = (block) => block.replace(/^\s*<defs>\s*|\s*<\/defs>\s*$/g, '');
  const defsTag = defsBlocks.length > 0 ? `  <defs>\n${defsBlocks.map(unwrapDefs).join('\n')}\n  </defs>` : '';
  const allChildren = [defsTag, ...layers].filter(Boolean).join('\n');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${widthAttr}" height="${safeSize}" viewBox="0 0 ${vbWidth} ${markBox}" role="img" aria-label="${escapeXmlAttr(cleanBrand || primary.n)}">\n${allChildren}\n</svg>`;

  const proofSheetUrl = buildProofSheetUrl({
    primaryIcon: primary.n,
    secondaryIcon: secondary ? secondary.n : '',
    brandName: cleanBrand,
    layout: resolvedLayout,
    style: safeStyle,
    fgColor: safeFg,
    bgColor: safeBg,
    accentColor: accentColor ? safeAccent : '',
  });

  const iconsUsed = [primary, secondary]
    .filter(Boolean)
    .map((ic) => ({ name: ic.n, category: ic.c, source: ic.s ?? 'linecut' }));

  return {
    ok: true,
    data: {
      svg,
      proofSheetUrl,
      layout: resolvedLayout,
      style: safeStyle,
      legibility16px,
      iconsUsed,
      attributionNotice: 'MIT server; see CREDITS.md for bundled icon licenses.',
    },
  };
}
