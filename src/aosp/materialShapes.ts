/**
 * AOSP / androidx.graphics.shapes & MDC-Android 1.14.0 MaterialShapes.java port.
 * Generates normalized polygon paths with rounded corners and smooth cubic-Bezier morphing
 * for Material 3 Expressive LoadingIndicator.
 */

export interface ShapePoint {
  x: number;
  y: number;
}

interface CubicSegment {
  x0: number;
  y0: number;
  cx0: number;
  cy0: number;
  cx1: number;
  cy1: number;
  x1: number;
  y1: number;
}

export interface MaterialShapeDef {
  id: string;
  label: string;
  aospName: string;
  cubics: CubicSegment[];
}

function polarToCartesian(angleRad: number, radius: number, cx = 0.5, cy = 0.5): ShapePoint {
  return {
    x: cx + Math.cos(angleRad) * radius,
    y: cy + Math.sin(angleRad) * radius,
  };
}

function buildRoundedPolygonCubics(
  vertices: ShapePoint[],
  rounding: number[],
  targetCubicCount = 24
): CubicSegment[] {
  const n = vertices.length;
  const rawSegments: CubicSegment[] = [];

  for (let i = 0; i < n; i++) {
    const prev = vertices[(i - 1 + n) % n];
    const curr = vertices[i];
    const next = vertices[(i + 1) % n];

    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;

    const len1 = Math.hypot(v1x, v1y) || 1;
    const len2 = Math.hypot(v2x, v2y) || 1;
    const r = Math.min(rounding[i % rounding.length], len1 * 0.44, len2 * 0.44);

    const pStart: ShapePoint = {
      x: curr.x + (v1x / len1) * r,
      y: curr.y + (v1y / len1) * r,
    };
    const pEnd: ShapePoint = {
      x: curr.x + (v2x / len2) * r,
      y: curr.y + (v2y / len2) * r,
    };

    const k = 0.55228475;
    rawSegments.push({
      x0: pStart.x,
      y0: pStart.y,
      cx0: pStart.x + (curr.x - pStart.x) * k,
      cy0: pStart.y + (curr.y - pStart.y) * k,
      cx1: pEnd.x + (curr.x - pEnd.x) * k,
      cy1: pEnd.y + (curr.y - pEnd.y) * k,
      x1: pEnd.x,
      y1: pEnd.y,
    });

    const nextPrev = vertices[i];
    const nextCurr = vertices[(i + 1) % n];
    const nextNext = vertices[(i + 2) % n];
    const nv1x = nextPrev.x - nextCurr.x;
    const nv1y = nextPrev.y - nextCurr.y;
    const nv1Len = Math.hypot(nv1x, nv1y) || 1;
    const nv2Len = Math.hypot(nextNext.x - nextCurr.x, nextNext.y - nextCurr.y) || 1;
    const nr = Math.min(rounding[(i + 1) % rounding.length], nv1Len * 0.44, nv2Len * 0.44);
    const nextStart: ShapePoint = {
      x: nextCurr.x + (nv1x / nv1Len) * nr,
      y: nextCurr.y + (nv1y / nv1Len) * nr,
    };

    rawSegments.push({
      x0: pEnd.x,
      y0: pEnd.y,
      cx0: pEnd.x + (nextStart.x - pEnd.x) / 3,
      cy0: pEnd.y + (nextStart.y - pEnd.y) / 3,
      cx1: pEnd.x + ((nextStart.x - pEnd.x) * 2) / 3,
      cy1: pEnd.y + ((nextStart.y - pEnd.y) * 2) / 3,
      x1: nextStart.x,
      y1: nextStart.y,
    });
  }

  return resampleCubics(rawSegments, targetCubicCount);
}

function evalCubic(c: CubicSegment, t: number): ShapePoint {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * c.x0 + 3 * mt2 * t * c.cx0 + 3 * mt * t2 * c.cx1 + t2 * t * c.x1,
    y: mt2 * mt * c.y0 + 3 * mt2 * t * c.cy0 + 3 * mt * t2 * c.cy1 + t2 * t * c.y1,
  };
}

function resampleCubics(segments: CubicSegment[], targetCount: number): CubicSegment[] {
  const samplesPerSeg = 12;
  const poly: ShapePoint[] = [];
  for (const s of segments) {
    for (let i = 0; i < samplesPerSeg; i++) {
      poly.push(evalCubic(s, i / samplesPerSeg));
    }
  }
  const m = poly.length;
  const cumLen = new Float64Array(m + 1);
  for (let i = 0; i < m; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % m];
    cumLen[i + 1] = cumLen[i] + Math.hypot(b.x - a.x, b.y - a.y);
  }
  const totalLen = cumLen[m] || 1;

  const sampleAt = (u: number): ShapePoint => {
    const target = ((u % 1) + 1) % 1 * totalLen;
    let idx = 0;
    while (idx < m - 1 && cumLen[idx + 1] < target) idx++;
    const segLen = cumLen[idx + 1] - cumLen[idx] || 1;
    const localT = (target - cumLen[idx]) / segLen;
    const a = poly[idx];
    const b = poly[(idx + 1) % m];
    return {
      x: a.x + (b.x - a.x) * localT,
      y: a.y + (b.y - a.y) * localT,
    };
  };

  const out: CubicSegment[] = [];
  for (let i = 0; i < targetCount; i++) {
    const u0 = i / targetCount;
    const u1 = (i + 1 / 3) / targetCount;
    const u2 = (i + 2 / 3) / targetCount;
    const u3 = (i + 1) / targetCount;
    const p0 = sampleAt(u0);
    const p1 = sampleAt(u1);
    const p2 = sampleAt(u2);
    const p3 = sampleAt(u3);
    // Catmull-like cubic fit through p0, p1, p2, p3 at t = 0, 1/3, 2/3, 1
    const cx0 = (-5 * p0.x + 18 * p1.x - 9 * p2.x + 2 * p3.x) / 6;
    const cy0 = (-5 * p0.y + 18 * p1.y - 9 * p2.y + 2 * p3.y) / 6;
    const cx1 = (2 * p0.x - 9 * p1.x + 18 * p2.x - 5 * p3.x) / 6;
    const cy1 = (2 * p0.y - 9 * p1.y + 18 * p2.y - 5 * p3.y) / 6;
    out.push({ x0: p0.x, y0: p0.y, cx0, cy0, cx1, cy1, x1: p3.x, y1: p3.y });
  }
  return normalizeCubics(out);
}

function normalizeCubics(cubics: CubicSegment[]): CubicSegment[] {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of cubics) {
    for (let t = 0; t <= 1; t += 0.25) {
      const p = evalCubic(c, t);
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const span = Math.max(maxX - minX, maxY - minY, 0.001);
  const scale = 0.84 / span;
  return cubics.map((c) => ({
    x0: 0.5 + (c.x0 - cx) * scale,
    y0: 0.5 + (c.y0 - cy) * scale,
    cx0: 0.5 + (c.cx0 - cx) * scale,
    cy0: 0.5 + (c.cy0 - cy) * scale,
    cx1: 0.5 + (c.cx1 - cx) * scale,
    cy1: 0.5 + (c.cy1 - cy) * scale,
    x1: 0.5 + (c.x1 - cx) * scale,
    y1: 0.5 + (c.y1 - cy) * scale,
  }));
}

function starVertices(numPoints: number, outerR: number, innerR: number, rotateDeg = -90): ShapePoint[] {
  const verts: ShapePoint[] = [];
  const total = numPoints * 2;
  const rotRad = (rotateDeg * Math.PI) / 180;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = rotRad + (i * Math.PI * 2) / total;
    verts.push(polarToCartesian(angle, r));
  }
  return verts;
}

function regularPolygonVertices(sides: number, r = 0.42, rotateDeg = -90): ShapePoint[] {
  const verts: ShapePoint[] = [];
  const rotRad = (rotateDeg * Math.PI) / 180;
  for (let i = 0; i < sides; i++) {
    verts.push(polarToCartesian(rotRad + (i * Math.PI * 2) / sides, r));
  }
  return verts;
}

function pillVertices(): ShapePoint[] {
  return [
    { x: 0.12, y: 0.25 },
    { x: 0.88, y: 0.25 },
    { x: 0.88, y: 0.75 },
    { x: 0.12, y: 0.75 },
  ];
}

function ovalVertices(): ShapePoint[] {
  const verts: ShapePoint[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8 - Math.PI / 2;
    verts.push({ x: 0.5 + Math.cos(a) * 0.44, y: 0.5 + Math.sin(a) * 0.31 });
  }
  return verts;
}

export const EXPRESSIVE_LOADING_SHAPES: MaterialShapeDef[] = [
  {
    id: 'soft_burst',
    label: '柔光星芒',
    aospName: 'MaterialShapes.SOFT_BURST',
    cubics: buildRoundedPolygonCubics(starVertices(10, 0.44, 0.34), [0.09, 0.09]),
  },
  {
    id: 'cookie_9',
    label: '九瓣曲奇',
    aospName: 'MaterialShapes.COOKIE_9',
    cubics: buildRoundedPolygonCubics(starVertices(9, 0.44, 0.35), [0.11, 0.11]),
  },
  {
    id: 'pentagon',
    label: '圆角五边形',
    aospName: 'MaterialShapes.PENTAGON',
    cubics: buildRoundedPolygonCubics(regularPolygonVertices(5, 0.44), [0.14]),
  },
  {
    id: 'pill',
    label: '胶囊矩形',
    aospName: 'MaterialShapes.PILL',
    cubics: buildRoundedPolygonCubics(pillVertices(), [0.24]),
  },
  {
    id: 'sunny',
    label: '八角晴阳',
    aospName: 'MaterialShapes.SUNNY',
    cubics: buildRoundedPolygonCubics(starVertices(8, 0.44, 0.33), [0.07, 0.07]),
  },
  {
    id: 'cookie_4',
    label: '四瓣曲奇',
    aospName: 'MaterialShapes.COOKIE_4',
    cubics: buildRoundedPolygonCubics(starVertices(4, 0.45, 0.33, -45), [0.14, 0.14]),
  },
  {
    id: 'oval',
    label: '椭圆',
    aospName: 'MaterialShapes.OVAL',
    cubics: buildRoundedPolygonCubics(ovalVertices(), [0.16]),
  },
];

export function morphShapeToSvgPath(
  from: MaterialShapeDef,
  to: MaterialShapeDef,
  progress: number,
  size = 48
): string {
  const t = Math.max(0, Math.min(1, progress));
  const count = Math.min(from.cubics.length, to.cubics.length);
  const lerpVal = (a: number, b: number) => ((a + (b - a) * t) * size).toFixed(2);
  let d = '';
  for (let i = 0; i < count; i++) {
    const c1 = from.cubics[i];
    const c2 = to.cubics[i];
    if (i === 0) {
      d += `M ${lerpVal(c1.x0, c2.x0)} ${lerpVal(c1.y0, c2.y0)} `;
    }
    d += `C ${lerpVal(c1.cx0, c2.cx0)} ${lerpVal(c1.cy0, c2.cy0)}, ${lerpVal(c1.cx1, c2.cx1)} ${lerpVal(c1.cy1, c2.cy1)}, ${lerpVal(c1.x1, c2.x1)} ${lerpVal(c1.y1, c2.y1)} `;
  }
  return d + 'Z';
}
