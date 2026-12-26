/**
 * AOSP MCU Pixel Quantization & Scoring Engine (QuantizerWsmeans + Score.java).
 * Extracts top perceptual seed colors from raw RGBA image pixel buffers.
 */

import {
  argbFromLab,
  argbFromRgb,
  clampInt,
  differenceDegrees,
  hexFromArgb,
  labFromArgb,
  sanitizeDegreesInt,
} from './colorUtils';
import { Hct } from './hct';

export interface ScoredSeed {
  hex: string;
  argb: number;
  score: number;
  proportion: number;
  hct: { hue: number; chroma: number; tone: number };
}

function quantizeWsmeans(inputPixels: number[], maxColors = 128): Map<number, number> {
  const pixelToCount = new Map<number, number>();
  const points: [number, number, number][] = [];
  const pixels: number[] = [];

  for (let i = 0; i < inputPixels.length; i++) {
    const pixel = inputPixels[i] >>> 0;
    const existing = pixelToCount.get(pixel);
    if (existing === undefined) {
      points.push(labFromArgb(pixel));
      pixels.push(pixel);
      pixelToCount.set(pixel, 1);
    } else {
      pixelToCount.set(pixel, existing + 1);
    }
  }

  const pointCount = points.length;
  if (pointCount === 0) {
    return new Map([[0xff5aa4ae, 1]]);
  }

  const counts = pixels.map((p) => pixelToCount.get(p) ?? 1);
  const clusterCount = Math.min(maxColors, pointCount);
  const clusters: [number, number, number][] = [];
  const stride = Math.max(1, Math.floor(pointCount / clusterCount));
  for (let i = 0; i < clusterCount; i++) {
    const p = points[Math.min(i * stride, pointCount - 1)];
    clusters.push([p[0], p[1], p[2]]);
  }

  let seed = 272008;
  const clusterIndices = new Int32Array(pointCount);
  for (let i = 0; i < pointCount; i++) {
    seed = (Math.imul(seed, 1664525) + 0x3c6ef35f) >>> 0;
    clusterIndices[i] = seed % clusterCount;
  }

  const distSq = (a: [number, number, number], b: [number, number, number]): number => {
    const dl = a[0] - b[0];
    const da = a[1] - b[1];
    const db = a[2] - b[2];
    return dl * dl + da * da + db * db;
  };

  const distanceMatrix = Array.from({ length: clusterCount }, () =>
    Array.from({ length: clusterCount }, () => ({ index: 0, distance: 0 }))
  );
  const pixelCountSums = new Int32Array(clusterCount);

  for (let iteration = 0; iteration < 10; iteration++) {
    for (let i = 0; i < clusterCount; i++) {
      for (let j = i + 1; j < clusterCount; j++) {
        const d = distSq(clusters[i], clusters[j]);
        distanceMatrix[i][j].index = j;
        distanceMatrix[i][j].distance = d;
        distanceMatrix[j][i].index = i;
        distanceMatrix[j][i].distance = d;
      }
      distanceMatrix[i][i].index = i;
      distanceMatrix[i][i].distance = 0;
      distanceMatrix[i].sort((a, b) => a.distance - b.distance);
    }

    let pointsMoved = 0;
    for (let i = 0; i < pointCount; i++) {
      const point = points[i];
      const prevClusterIdx = clusterIndices[i];
      const prevDistance = distSq(point, clusters[prevClusterIdx]);
      let minDist = prevDistance;
      let newClusterIdx = -1;

      for (let j = 0; j < clusterCount; j++) {
        if (distanceMatrix[prevClusterIdx][j].distance >= 4 * prevDistance) continue;
        const d = distSq(point, clusters[j]);
        if (d < minDist) {
          minDist = d;
          newClusterIdx = j;
        }
      }

      if (newClusterIdx !== -1 && Math.abs(Math.sqrt(minDist) - Math.sqrt(prevDistance)) > 3.0) {
        pointsMoved++;
        clusterIndices[i] = newClusterIdx;
      }
    }

    if (pointsMoved === 0 && iteration !== 0) break;

    const lSum = new Float64Array(clusterCount);
    const aSum = new Float64Array(clusterCount);
    const bSum = new Float64Array(clusterCount);
    pixelCountSums.fill(0);

    for (let i = 0; i < pointCount; i++) {
      const cIdx = clusterIndices[i];
      const count = counts[i];
      pixelCountSums[cIdx] += count;
      lSum[cIdx] += points[i][0] * count;
      aSum[cIdx] += points[i][1] * count;
      bSum[cIdx] += points[i][2] * count;
    }

    for (let i = 0; i < clusterCount; i++) {
      const sum = pixelCountSums[i];
      if (sum === 0) {
        clusters[i] = [0, 0, 0];
      } else {
        clusters[i] = [lSum[i] / sum, aSum[i] / sum, bSum[i] / sum];
      }
    }
  }

  const out = new Map<number, number>();
  for (let i = 0; i < clusterCount; i++) {
    const count = pixelCountSums[i];
    if (count === 0) continue;
    const argb = argbFromLab(clusters[i][0], clusters[i][1], clusters[i][2]);
    if (!out.has(argb)) out.set(argb, count);
  }
  return out;
}

function scoreColors(
  colorsToPopulation: Map<number, number>,
  desired = 4,
  fallbackArgb = 0xff5aa4ae
): ScoredSeed[] {
  const colorsHct: { hct: Hct; pop: number }[] = [];
  const huePopulation = new Float64Array(360);
  let populationSum = 0;

  for (const [argb, pop] of colorsToPopulation.entries()) {
    const hct = Hct.fromInt(argb);
    colorsHct.push({ hct, pop });
    const hue = clampInt(0, 359, Math.floor(hct.hue));
    huePopulation[hue] += pop;
    populationSum += pop;
  }

  if (populationSum <= 0) {
    const fb = Hct.fromInt(fallbackArgb);
    return [
      {
        hex: hexFromArgb(fallbackArgb),
        argb: fallbackArgb,
        score: 100,
        proportion: 1,
        hct: { hue: fb.hue, chroma: fb.chroma, tone: fb.tone },
      },
    ];
  }

  const hueExcitedProportions = new Float64Array(360);
  for (let hue = 0; hue < 360; hue++) {
    const proportion = huePopulation[hue] / populationSum;
    for (let i = hue - 14; i < hue + 16; i++) {
      hueExcitedProportions[sanitizeDegreesInt(i)] += proportion;
    }
  }

  const scored: { hct: Hct; score: number; excitedProportion: number }[] = [];
  for (const item of colorsHct) {
    const { hct } = item;
    const excitedProportion = hueExcitedProportions[sanitizeDegreesInt(Math.round(hct.hue))];
    if (hct.chroma < 5 || excitedProportion <= 0.01) continue;
    const proportionScore = excitedProportion * 100.0 * 0.7;
    const chromaWeight = hct.chroma < 48 ? 0.1 : 0.3;
    const chromaScore = (hct.chroma - 48) * chromaWeight;
    scored.push({
      hct,
      score: proportionScore + chromaScore,
      excitedProportion,
    });
  }

  scored.sort((a, b) => b.score - a.score);

  const chosen: typeof scored = [];
  for (let diffDeg = 90; diffDeg >= 15; diffDeg--) {
    chosen.length = 0;
    for (const candidate of scored) {
      if (!chosen.some((c) => differenceDegrees(candidate.hct.hue, c.hct.hue) < diffDeg)) {
        chosen.push(candidate);
      }
      if (chosen.length >= desired) break;
    }
    if (chosen.length >= desired) break;
  }

  if (chosen.length === 0) {
    const fb = Hct.fromInt(fallbackArgb);
    return [
      {
        hex: hexFromArgb(fallbackArgb),
        argb: fallbackArgb,
        score: 70,
        proportion: 1,
        hct: { hue: fb.hue, chroma: fb.chroma, tone: fb.tone },
      },
    ];
  }

  return chosen.map((c) => {
    const argb = c.hct.toInt();
    return {
      hex: hexFromArgb(argb),
      argb,
      score: c.score,
      proportion: c.excitedProportion,
      hct: { hue: c.hct.hue, chroma: c.hct.chroma, tone: c.hct.tone },
    };
  });
}

export function extractSeedsFromRgba(rgba: Uint8ClampedArray, desired = 4): ScoredSeed[] {
  const pixels: number[] = [];
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] < 255) continue;
    pixels.push(argbFromRgb(rgba[i], rgba[i + 1], rgba[i + 2]));
  }
  if (pixels.length === 0) {
    return scoreColors(new Map([[0xff5aa4ae, 1]]), desired);
  }
  const quantized = quantizeWsmeans(pixels, 64);
  return scoreColors(quantized, desired);
}
