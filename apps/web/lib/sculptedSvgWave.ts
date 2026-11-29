export type HorizontalWaveVariant = "hero" | "intro" | "how" | "features" | "cta";

export interface HorizontalWavePreset {
  variant: HorizontalWaveVariant;
  direction: "ltr" | "rtl";
  keyframes: WavePoint[];
  thicknessBoost: number;
  accentAmp: number;
  accentCycles: number;
}

export interface WavePoint {
  x: number;
  y: number;
}

export interface HorizontalWavePaths {
  outerShadowPath: string;
  innerShadowPath: string;
  bevelBasePath: string;
  bodyPath: string;
  troughShadePath: string;
  innerContourPath: string;
  crestHighlightPath: string;
  specularHairlinePath: string;
  accentShadowPath: string;
  accentBevelPath: string;
  accentBodyPath: string;
  accentHairlinePath: string;
  braidSplitX: number;
  direction: "ltr" | "rtl";
}

interface SpineSample {
  x: number;
  y: number;
  nx: number;
  ny: number;
  t: number;
  /** 0 at wave trough, 1 at high rising crest apex */
  crestRatio: number;
}

const VIEWBOX_WIDTH = 1440;

const WAVE_VARIANT_PRESETS: Record<HorizontalWaveVariant, HorizontalWavePreset> = {
  // 1. Hero (Sky): Left -> Right sweeping curve framing headline
  hero: {
    variant: "hero",
    direction: "ltr",
    keyframes: [
      { x: -80, y: 232 },
      { x: 280, y: 102 },
      { x: 700, y: 248 },
      { x: 1120, y: 94 },
      { x: 1520, y: 186 },
    ],
    thicknessBoost: 1.04,
    accentAmp: 28,
    accentCycles: 2.25,
  },
  // 2. Product Intro (White): Right -> Left opposing flow
  intro: {
    variant: "intro",
    direction: "rtl",
    keyframes: [
      { x: 1520, y: 102 },
      { x: 1110, y: 238 },
      { x: 690, y: 112 },
      { x: 300, y: 232 },
      { x: -80, y: 148 },
    ],
    thicknessBoost: 0.94,
    accentAmp: 25,
    accentCycles: 2.4,
  },
  // 3. How It Works (Concrete Gray): Left -> Right sweeping arch
  how: {
    variant: "how",
    direction: "ltr",
    keyframes: [
      { x: -80, y: 168 },
      { x: 330, y: 242 },
      { x: 740, y: 84 },
      { x: 1160, y: 222 },
      { x: 1520, y: 122 },
    ],
    thicknessBoost: 0.98,
    accentAmp: 26,
    accentCycles: 2.1,
  },
  // 4. Features (White): Right -> Left double swell behind feature cards
  features: {
    variant: "features",
    direction: "rtl",
    keyframes: [
      { x: 1520, y: 202 },
      { x: 1080, y: 92 },
      { x: 660, y: 236 },
      { x: 270, y: 120 },
      { x: -80, y: 210 },
    ],
    thicknessBoost: 0.92,
    accentAmp: 24,
    accentCycles: 2.45,
  },
  // 5. Final CTA (Sky): Left -> Right closing arc
  cta: {
    variant: "cta",
    direction: "ltr",
    keyframes: [
      { x: -80, y: 146 },
      { x: 360, y: 238 },
      { x: 780, y: 98 },
      { x: 1170, y: 196 },
      { x: 1520, y: 128 },
    ],
    thicknessBoost: 0.96,
    accentAmp: 25,
    accentCycles: 2.2,
  },
};

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleCatmullSpline(waypoints: WavePoint[], totalSamples: number): SpineSample[] {
  const n = waypoints.length;
  const raw: WavePoint[] = [];

  for (let i = 0; i <= totalSamples; i++) {
    const u = i / totalSamples;
    const scaled = u * (n - 1);
    const seg = Math.min(Math.floor(scaled), n - 2);
    const localT = scaled - seg;

    const p0 = waypoints[Math.max(seg - 1, 0)]!;
    const p1 = waypoints[seg]!;
    const p2 = waypoints[Math.min(seg + 1, n - 1)]!;
    const p3 = waypoints[Math.min(seg + 2, n - 1)]!;

    raw.push({
      x: catmullRom(p0.x, p1.x, p2.x, p3.x, localT),
      y: catmullRom(p0.y, p1.y, p2.y, p3.y, localT),
    });
  }

  let minY = Infinity;
  let maxY = -Infinity;
  for (const pt of raw) {
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }
  const ySpan = Math.max(maxY - minY, 1);

  return raw.map((pt, idx) => {
    const prev = raw[Math.max(idx - 1, 0)]!;
    const next = raw[Math.min(idx + 1, raw.length - 1)]!;
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len;
    let ny = dx / len;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const crestRatio = Math.min(Math.max((maxY - pt.y) / ySpan, 0), 1);
    return {
      x: pt.x,
      y: pt.y,
      nx,
      ny,
      t: idx / totalSamples,
      crestRatio,
    };
  });
}

function fmt(value: number): string {
  return value.toFixed(1);
}

function pointsToSmoothOpenPath(pts: WavePoint[]): string {
  if (pts.length < 2) return "";
  const first = pts[0]!;
  let d = `M ${fmt(first.x)} ${fmt(first.y)}`;

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(i + 2, pts.length - 1)]!;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${fmt(cp1x)} ${fmt(cp1y)}, ${fmt(cp2x)} ${fmt(cp2y)}, ${fmt(p2.x)} ${fmt(p2.y)}`;
  }

  return d;
}

function buildOffsetRibbonPath(
  samples: SpineSample[],
  offsetUpper: (s: SpineSample) => number,
  offsetLower: (s: SpineSample) => number,
  shiftX = 0,
  shiftY = 0,
): string {
  const upperEdge: WavePoint[] = [];
  const lowerEdge: WavePoint[] = [];

  for (const s of samples) {
    const u = offsetUpper(s);
    const l = offsetLower(s);
    upperEdge.push({
      x: s.x + s.nx * u + shiftX,
      y: s.y + s.ny * u + shiftY,
    });
    lowerEdge.push({
      x: s.x + s.nx * l + shiftX,
      y: s.y + s.ny * l + shiftY,
    });
  }

  const upperPath = pointsToSmoothOpenPath(upperEdge);
  const reversedLower = [...lowerEdge].reverse();
  const lowerOpen = pointsToSmoothOpenPath(reversedLower);
  const firstLower = reversedLower[0]!;
  const rightBody = lowerOpen.replace(/^M [^ ]+ [^ ]+/, "");

  return `${upperPath} L ${fmt(firstLower.x)} ${fmt(firstLower.y)}${rightBody} Z`;
}

function buildOffsetHairline(
  samples: SpineSample[],
  offsetFn: (s: SpineSample) => number,
): string {
  const pts = samples.map((s) => {
    const o = offsetFn(s);
    return {
      x: s.x + s.nx * o,
      y: s.y + s.ny * o,
    };
  });
  return pointsToSmoothOpenPath(pts);
}

export function generateHorizontalWavePaths(
  variant: HorizontalWaveVariant,
): HorizontalWavePaths {
  const preset = WAVE_VARIANT_PRESETS[variant];
  const samples = sampleCatmullSpline(preset.keyframes, 76);

  // Asymmetric sculptural thickness: upper ridge swells gracefully at wave crests while inflections stay sleek
  const upperOffset = (s: SpineSample): number => {
    const crestBoost = 0.65 + 0.72 * Math.pow(s.crestRatio, 1.3);
    const endTaper = 0.72 + 0.28 * Math.sin(Math.min(Math.max(s.t, 0.04), 0.96) * Math.PI);
    return 14.5 * preset.thicknessBoost * crestBoost * endTaper;
  };

  const lowerOffset = (s: SpineSample): number => {
    const troughWeight = 0.74 + 0.36 * (1 - s.crestRatio);
    const endTaper = 0.72 + 0.28 * Math.sin(Math.min(Math.max(s.t, 0.04), 0.96) * Math.PI);
    return -10.5 * preset.thicknessBoost * troughWeight * endTaper;
  };

  const totalSpan = (s: SpineSample): number => upperOffset(s) - lowerOffset(s);

  const outerShadowPath = buildOffsetRibbonPath(
    samples,
    (s) => upperOffset(s) * 1.10,
    (s) => lowerOffset(s) * 1.24,
    preset.direction === "ltr" ? 3 : -3,
    11,
  );
  const innerShadowPath = buildOffsetRibbonPath(
    samples,
    (s) => upperOffset(s) * 1.04,
    (s) => lowerOffset(s) * 1.14,
    preset.direction === "ltr" ? 1.5 : -1.5,
    5.5,
  );
  const bevelBasePath = buildOffsetRibbonPath(
    samples,
    (s) => upperOffset(s) * 1.02,
    (s) => lowerOffset(s) * 1.12,
    preset.direction === "ltr" ? 1 : -1,
    3,
  );
  const bodyPath = buildOffsetRibbonPath(samples, upperOffset, lowerOffset);

  // Trough fold shade expands subtly inside lower bends and tapers cleanly to zero across crests
  const troughShadePath = buildOffsetRibbonPath(
    samples,
    (s) => lowerOffset(s) + totalSpan(s) * (0.04 + 0.42 * Math.pow(1 - s.crestRatio, 1.6)),
    (s) => lowerOffset(s) + totalSpan(s) * 0.02,
  );

  // Inner curved upper plane shading
  const innerContourPath = buildOffsetRibbonPath(
    samples,
    (s) => upperOffset(s) * 0.88,
    (s) => upperOffset(s) - totalSpan(s) * (0.36 + 0.18 * s.crestRatio),
  );

  // Crest-localized highlight lobe: swells along sunlit upper peaks and tapers cleanly at troughs
  const crestHighlightPath = buildOffsetRibbonPath(
    samples,
    (s) => upperOffset(s) * 0.84,
    (s) => upperOffset(s) * (0.82 - 0.34 * Math.pow(s.crestRatio, 1.4)),
  );

  const specularHairlinePath = buildOffsetHairline(
    samples,
    (s) => upperOffset(s) * 0.78,
  );

  // Companion slender overlapping strand weaving under -> over across the widest separation gap
  let bestSplitX = 720;
  let maxSeparation = -1;
  const accentSamples: SpineSample[] = samples.map((s) => {
    const phase = Math.sin(s.t * Math.PI * preset.accentCycles + 0.55);
    const offset = phase * preset.accentAmp;
    if (s.t >= 0.32 && s.t <= 0.68 && Math.abs(phase) > maxSeparation) {
      maxSeparation = Math.abs(phase);
      bestSplitX = s.x;
    }
    return {
      ...s,
      x: s.x + s.nx * offset,
      y: s.y + s.ny * offset,
    };
  });

  const accentUpper = (s: SpineSample): number => upperOffset(s) * 0.42;
  const accentLower = (s: SpineSample): number => lowerOffset(s) * 0.42;

  const accentShadowPath = buildOffsetRibbonPath(
    accentSamples,
    (s) => accentUpper(s) * 1.08,
    (s) => accentLower(s) * 1.18,
    1.5,
    4.5,
  );
  const accentBevelPath = buildOffsetRibbonPath(
    accentSamples,
    (s) => accentUpper(s) * 1.03,
    (s) => accentLower(s) * 1.10,
    0,
    2.2,
  );
  const accentBodyPath = buildOffsetRibbonPath(
    accentSamples,
    accentUpper,
    accentLower,
  );
  const accentHairlinePath = buildOffsetHairline(
    accentSamples,
    (s) => accentUpper(s) * 0.62,
  );

  return {
    outerShadowPath,
    innerShadowPath,
    bevelBasePath,
    bodyPath,
    troughShadePath,
    innerContourPath,
    crestHighlightPath,
    specularHairlinePath,
    accentShadowPath,
    accentBevelPath,
    accentBodyPath,
    accentHairlinePath,
    braidSplitX: bestSplitX,
    direction: preset.direction,
  };
}

export const WAVE_VIEWBOX_WIDTH = VIEWBOX_WIDTH;
export const WAVE_VIEWBOX_HEIGHT = 340;
