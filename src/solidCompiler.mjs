/**
 * LineCut v9 Solid Style Compiler (zero-dependency ESM port)
 *
 * Compiles stroke-native 24x24 icons without native `f` nodes into crisp
 * 100% solid silhouettes with SVG <mask> negative-space cutouts, or bold
 * 100% solid strokes for open-stroke icons (arrows, code, lines).
 */

function round2(n) {
  return Number(n.toFixed(2));
}

function analyzePathSubpaths(d, baseAttrs) {
  const tokenRe = /[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;
  const tokens = d.match(tokenRe);
  if (!tokens || tokens.length === 0) return [];

  const isCmd = (t) => /^[a-zA-Z]$/.test(t);
  const results = [];

  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let cur = null;

  const includePt = (x, y) => {
    if (!cur || !Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < cur.minX) cur.minX = x;
    if (y < cur.minY) cur.minY = y;
    if (x > cur.maxX) cur.maxX = x;
    if (y > cur.maxY) cur.maxY = y;
  };

  const finishCur = () => {
    if (!cur) return;
    const width = Math.max(0, cur.maxX - cur.minX);
    const height = Math.max(0, cur.maxY - cur.minY);
    const dist = Math.hypot(cx - cur.startX, cy - cur.startY);
    const isClosed = (cur.closedFlag || dist <= 0.65) && width >= 4.0 && height >= 4.0;
    const subD = cur.parts.join(' ').trim();
    if (subD.length > 1) {
      results.push({
        node: ['path', { ...baseAttrs, d: subD }],
        minX: cur.minX,
        minY: cur.minY,
        maxX: cur.maxX,
        maxY: cur.maxY,
        area: width * height,
        isClosed,
      });
    }
    cur = null;
  };

  const nextNum = () => {
    if (i >= tokens.length || isCmd(tokens[i])) return 0;
    const n = Number(tokens[i++]);
    return Number.isFinite(n) ? n : 0;
  };
  const hasNum = () => i < tokens.length && !isCmd(tokens[i]);

  while (i < tokens.length) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i++];
    }

    if (cmd === 'M' || cmd === 'm') {
      const rel = cmd === 'm';
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);
      finishCur();
      cx = x;
      cy = y;
      sx = x;
      sy = y;
      cur = {
        startX: x,
        startY: y,
        minX: x,
        minY: y,
        maxX: x,
        maxY: y,
        closedFlag: false,
        parts: [`M${round2(x)} ${round2(y)}`],
      };
      while (hasNum()) {
        const lx = nextNum() + (rel ? cx : 0);
        const ly = nextNum() + (rel ? cy : 0);
        cx = lx;
        cy = ly;
        includePt(cx, cy);
        cur.parts.push(`L${round2(cx)} ${round2(cy)}`);
      }
      cmd = rel ? 'l' : 'L';
      continue;
    }

    if (!cur) {
      cur = {
        startX: cx,
        startY: cy,
        minX: cx,
        minY: cy,
        maxX: cx,
        maxY: cy,
        closedFlag: false,
        parts: [`M${round2(cx)} ${round2(cy)}`],
      };
    }

    if (cmd === 'Z' || cmd === 'z') {
      cur.closedFlag = true;
      cur.parts.push('Z');
      cx = sx;
      cy = sy;
      continue;
    }

    if (cmd === 'L' || cmd === 'l') {
      const rel = cmd === 'l';
      do {
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        cx = x;
        cy = y;
        includePt(cx, cy);
        cur.parts.push(`L${round2(cx)} ${round2(cy)}`);
      } while (hasNum());
    } else if (cmd === 'H' || cmd === 'h') {
      const rel = cmd === 'h';
      do {
        const x = nextNum() + (rel ? cx : 0);
        cx = x;
        includePt(cx, cy);
        cur.parts.push(`H${round2(cx)}`);
      } while (hasNum());
    } else if (cmd === 'V' || cmd === 'v') {
      const rel = cmd === 'v';
      do {
        const y = nextNum() + (rel ? cy : 0);
        cy = y;
        includePt(cx, cy);
        cur.parts.push(`V${round2(cy)}`);
      } while (hasNum());
    } else if (cmd === 'C' || cmd === 'c') {
      const rel = cmd === 'c';
      do {
        const x1 = nextNum() + (rel ? cx : 0);
        const y1 = nextNum() + (rel ? cy : 0);
        const x2 = nextNum() + (rel ? cx : 0);
        const y2 = nextNum() + (rel ? cy : 0);
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        includePt(x1, y1);
        includePt(x2, y2);
        cx = x;
        cy = y;
        includePt(cx, cy);
        cur.parts.push(
          `C${round2(x1)} ${round2(y1)} ${round2(x2)} ${round2(y2)} ${round2(cx)} ${round2(cy)}`
        );
      } while (hasNum());
    } else if (cmd === 'S' || cmd === 's' || cmd === 'Q' || cmd === 'q') {
      const rel = cmd === 's' || cmd === 'q';
      const op = cmd === 's' || cmd === 'S' ? 'S' : 'Q';
      do {
        const x1 = nextNum() + (rel ? cx : 0);
        const y1 = nextNum() + (rel ? cy : 0);
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        includePt(x1, y1);
        cx = x;
        cy = y;
        includePt(cx, cy);
        cur.parts.push(`${op}${round2(x1)} ${round2(y1)} ${round2(cx)} ${round2(cy)}`);
      } while (hasNum());
    } else if (cmd === 'T' || cmd === 't') {
      const rel = cmd === 't';
      do {
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        cx = x;
        cy = y;
        includePt(cx, cy);
        cur.parts.push(`T${round2(cx)} ${round2(cy)}`);
      } while (hasNum());
    } else if (cmd === 'A' || cmd === 'a') {
      const rel = cmd === 'a';
      do {
        const rxRaw = Math.abs(nextNum());
        const ryRaw = Math.abs(nextNum());
        const rotDeg = nextNum();
        const laf = nextNum() ? 1 : 0;
        const sf = nextNum() ? 1 : 0;
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        if (rxRaw > 0 && ryRaw > 0 && (cx !== x || cy !== y)) {
          const phi = (rotDeg * Math.PI) / 180;
          const cosPhi = Math.cos(phi);
          const sinPhi = Math.sin(phi);
          const dx2 = (cx - x) / 2;
          const dy2 = (cy - y) / 2;
          const x1p = cosPhi * dx2 + sinPhi * dy2;
          const y1p = -sinPhi * dx2 + cosPhi * dy2;
          let rx = rxRaw;
          let ry = ryRaw;
          const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
          if (lambda > 1) {
            const s = Math.sqrt(lambda);
            rx *= s;
            ry *= s;
          }
          const rx2 = rx * rx;
          const ry2 = ry * ry;
          const x1p2 = x1p * x1p;
          const y1p2 = y1p * y1p;
          const num = Math.max(0, rx2 * ry2 - rx2 * y1p2 - ry2 * x1p2);
          const den = rx2 * y1p2 + ry2 * x1p2;
          const factor = den > 1e-9 ? (laf === sf ? -1 : 1) * Math.sqrt(num / den) : 0;
          const cxp = factor * ((rx * y1p) / ry);
          const cyp = factor * (-(ry * x1p) / rx);
          const arcCx = cosPhi * cxp - sinPhi * cyp + (cx + x) / 2;
          const arcCy = sinPhi * cxp + cosPhi * cyp + (cy + y) / 2;
          const vecAng = (ux, uy, vx, vy) => {
            const dot = ux * vx + uy * vy;
            const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
            const c = len > 1e-9 ? Math.max(-1, Math.min(1, dot / len)) : 1;
            return (ux * vy - uy * vx < 0 ? -1 : 1) * Math.acos(c);
          };
          const theta1 = vecAng(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
          let dTheta = vecAng(
            (x1p - cxp) / rx,
            (y1p - cyp) / ry,
            (-x1p - cxp) / rx,
            (-y1p - cyp) / ry
          );
          if (!sf && dTheta > 0) dTheta -= 2 * Math.PI;
          if (sf && dTheta < 0) dTheta += 2 * Math.PI;
          for (let step = 1; step <= 8; step++) {
            const t = theta1 + (dTheta * step) / 8;
            const px = arcCx + cosPhi * rx * Math.cos(t) - sinPhi * ry * Math.sin(t);
            const py = arcCy + sinPhi * rx * Math.cos(t) + cosPhi * ry * Math.sin(t);
            includePt(px, py);
          }
        }
        cx = x;
        cy = y;
        includePt(cx, cy);
        cur.parts.push(
          `A${round2(rxRaw)} ${round2(ryRaw)} ${rotDeg} ${laf} ${sf} ${round2(cx)} ${round2(cy)}`
        );
      } while (hasNum());
    } else {
      break;
    }
  }
  finishCur();
  return results;
}

export function analyzeNodesToSubshapes(nodes) {
  const out = [];
  for (const [tag, attrs] of nodes) {
    if (tag === 'path' && typeof attrs.d === 'string') {
      const baseAttrs = {};
      for (const [k, v] of Object.entries(attrs)) {
        if (k !== 'd') baseAttrs[k] = v;
      }
      out.push(...analyzePathSubpaths(attrs.d, baseAttrs));
    } else if (tag === 'circle') {
      const cx = Number(attrs.cx ?? 0);
      const cy = Number(attrs.cy ?? 0);
      const r = Number(attrs.r ?? 0);
      out.push({
        node: [tag, { ...attrs }],
        minX: cx - r,
        minY: cy - r,
        maxX: cx + r,
        maxY: cy + r,
        area: 4 * r * r,
        isClosed: r >= 1.2,
      });
    } else if (tag === 'rect') {
      const x = Number(attrs.x ?? 0);
      const y = Number(attrs.y ?? 0);
      const w = Number(attrs.width ?? 0);
      const h = Number(attrs.height ?? 0);
      out.push({
        node: [tag, { ...attrs }],
        minX: x,
        minY: y,
        maxX: x + w,
        maxY: y + h,
        area: w * h,
        isClosed: w >= 2 && h >= 2,
      });
    } else if (tag === 'ellipse') {
      const cx = Number(attrs.cx ?? 0);
      const cy = Number(attrs.cy ?? 0);
      const rx = Number(attrs.rx ?? 0);
      const ry = Number(attrs.ry ?? 0);
      out.push({
        node: [tag, { ...attrs }],
        minX: cx - rx,
        minY: cy - ry,
        maxX: cx + rx,
        maxY: cy + ry,
        area: 4 * rx * ry,
        isClosed: rx >= 1.2 || ry >= 1.2,
      });
    } else if (tag === 'line') {
      const x1 = Number(attrs.x1 ?? 0);
      const y1 = Number(attrs.y1 ?? 0);
      const x2 = Number(attrs.x2 ?? 0);
      const y2 = Number(attrs.y2 ?? 0);
      out.push({
        node: [tag, { ...attrs }],
        minX: Math.min(x1, x2),
        minY: Math.min(y1, y2),
        maxX: Math.max(x1, x2),
        maxY: Math.max(y1, y2),
        area: Math.abs(x2 - x1) * Math.abs(y2 - y1),
        isClosed: false,
      });
    } else if (tag === 'polygon' || tag === 'polyline') {
      const pts = String(attrs.points ?? '')
        .trim()
        .split(/[\s,]+/)
        .map(Number)
        .filter(Number.isFinite);
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let idx = 0; idx + 1 < pts.length; idx += 2) {
        minX = Math.min(minX, pts[idx]);
        maxX = Math.max(maxX, pts[idx]);
        minY = Math.min(minY, pts[idx + 1]);
        maxY = Math.max(maxY, pts[idx + 1]);
      }
      if (Number.isFinite(minX)) {
        out.push({
          node: [tag, { ...attrs }],
          minX,
          minY,
          maxX,
          maxY,
          area: (maxX - minX) * (maxY - minY),
          isClosed: tag === 'polygon',
        });
      }
    }
  }
  return out;
}

function isInsideBody(inner, outer, pad = 0.85) {
  if (inner === outer) return false;
  if (inner.area >= outer.area * 0.92) return false;
  return (
    inner.minX >= outer.minX - pad &&
    inner.minY >= outer.minY - pad &&
    inner.maxX <= outer.maxX + pad &&
    inner.maxY <= outer.maxY + pad
  );
}

export function classifySolidSubpaths(nodes) {
  const shapes = analyzeNodesToSubshapes(nodes);
  if (shapes.length === 0) {
    return {
      solidBodies: [],
      cutoutFillNodes: [],
      cutoutRestoreNodes: [],
      cutoutStrokeNodes: [],
      cutoutDetails: [],
      exteriorStrokes: nodes,
    };
  }

  let totalMinX = Infinity;
  let totalMinY = Infinity;
  let totalMaxX = -Infinity;
  let totalMaxY = -Infinity;
  for (const s of shapes) {
    if (s.minX < totalMinX) totalMinX = s.minX;
    if (s.minY < totalMinY) totalMinY = s.minY;
    if (s.maxX > totalMaxX) totalMaxX = s.maxX;
    if (s.maxY > totalMaxY) totalMaxY = s.maxY;
  }
  const totalArea = Math.max(1, (totalMaxX - totalMinX) * (totalMaxY - totalMinY));

  const closedShapes = shapes.filter((s) => s.isClosed && s.area >= 24);
  const outerClosed = closedShapes.filter(
    (candidate) => !closedShapes.some((other) => other !== candidate && isInsideBody(candidate, other))
  );

  const sumOuterClosedArea = outerClosed.reduce((sum, s) => sum + s.area, 0);
  const maxOuterClosedArea = outerClosed.reduce((m, s) => Math.max(m, s.area), 0);
  const hasDominantOpenFrame = shapes.some(
    (s) => !s.isClosed && s.area >= totalArea * 0.55 && s.area > maxOuterClosedArea * 1.8
  );
  const hasLargeExteriorOpenFrame = shapes.some(
    (s) =>
      !s.isClosed &&
      s.area >= 64 &&
      maxOuterClosedArea > 0 &&
      s.area >= maxOuterClosedArea * 0.85 &&
      !outerClosed.some((outer) => isInsideBody(s, outer))
  );

  if (
    outerClosed.length === 0 ||
    maxOuterClosedArea < 36 ||
    sumOuterClosedArea < Math.max(64, totalArea * 0.35) ||
    hasDominantOpenFrame ||
    hasLargeExteriorOpenFrame
  ) {
    return {
      solidBodies: [],
      cutoutFillNodes: [],
      cutoutRestoreNodes: [],
      cutoutStrokeNodes: [],
      cutoutDetails: [],
      exteriorStrokes: nodes,
    };
  }

  const outerSet = new Set(outerClosed);
  const solidBodies = outerClosed.map((s) => s.node);
  const innerClosedShapes = [];
  const cutoutStrokeNodes = [];
  const exteriorStrokes = [];

  for (const s of shapes) {
    if (outerSet.has(s)) continue;
    if (outerClosed.some((outer) => isInsideBody(s, outer))) {
      if (s.isClosed) {
        innerClosedShapes.push(s);
      } else {
        cutoutStrokeNodes.push(s.node);
      }
    } else {
      exteriorStrokes.push(s.node);
    }
  }

  const cutoutFillNodes = [];
  const cutoutRestoreNodes = [];
  for (const inner of innerClosedShapes) {
    const insideAnotherInner = innerClosedShapes.some(
      (other) => other !== inner && isInsideBody(inner, other)
    );
    if (insideAnotherInner) {
      cutoutRestoreNodes.push(inner.node);
    } else {
      cutoutFillNodes.push(inner.node);
    }
  }

  const cutoutDetails = [
    ...cutoutFillNodes,
    ...cutoutRestoreNodes,
    ...cutoutStrokeNodes,
  ];

  return {
    solidBodies,
    cutoutFillNodes,
    cutoutRestoreNodes,
    cutoutStrokeNodes,
    cutoutDetails,
    exteriorStrokes,
  };
}

/**
 * Compiles true 100% solid silhouettes with SVG <mask> negative-space cutouts
 * or bold 100% solid strokes for open-stroke icons.
 */
export function compileSolidStyle(icon, baseStrokeWidth = 1.5) {
  const viewBoxSize = Number(icon.v) > 0 ? Number(icon.v) : 24;
  const swScale = viewBoxSize > 24 ? viewBoxSize / 40 : 1;
  const clampSw = (val, min, max) =>
    round2(Math.min(max * swScale, Math.max(min * swScale, val * swScale)));

  if (Array.isArray(icon.f) && icon.f.length > 0) {
    const strokeBased = icon.f.some(
      ([, attrs]) => typeof attrs?.stroke === 'string' && attrs.stroke !== 'none'
    );
    return {
      viewBoxSize,
      nodes: icon.f,
      paintMode: strokeBased ? 'stroke' : 'fill',
      strokeWidth: strokeBased ? clampSw(baseStrokeWidth + 0.35, 1.85, 2.5) : 0,
      isBrandColor: false,
    };
  }

  const {
    solidBodies,
    cutoutFillNodes,
    cutoutRestoreNodes,
    cutoutStrokeNodes,
    exteriorStrokes,
  } = classifySolidSubpaths(icon.p);

  if (solidBodies.length > 0) {
    return {
      viewBoxSize,
      nodes: solidBodies,
      paintMode: 'fill',
      strokeWidth: clampSw(baseStrokeWidth + 0.45, 1.9, 2.35),
      isBrandColor: false,
      solidMaskFillCutouts: cutoutFillNodes.length > 0 ? cutoutFillNodes : undefined,
      solidMaskRestoreFills: cutoutRestoreNodes.length > 0 ? cutoutRestoreNodes : undefined,
      solidMaskCutoutNodes: cutoutStrokeNodes.length > 0 ? cutoutStrokeNodes : undefined,
      solidExteriorNodes: exteriorStrokes.length > 0 ? exteriorStrokes : undefined,
      solidMaskStrokeWidth: clampSw(baseStrokeWidth + 0.15, 1.55, 1.85),
    };
  }

  return {
    viewBoxSize,
    nodes: icon.p,
    paintMode: 'stroke',
    strokeWidth: clampSw(baseStrokeWidth + 0.75, 2.25, 2.75),
    isBrandColor: false,
  };
}
