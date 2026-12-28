import {
  getRelativeLuminance,
  hslToHsv,
  hsvToHsl,
  hsvToRgb,
  oklchToRgb,
  parseColor,
  type Rgba,
  rgbaToHex,
  rgbToHsv,
  rgbToOklch,
} from "./convert";

type RgbInput = string | Pick<Rgba, "r" | "g" | "b">;

const toRgb = (color: RgbInput) => (typeof color === "string" ? parseColor(color) : color);

// ---------------------------------------------------------------------------
// APCA (WCAG 3.0 draft, SA98G constants)
// ---------------------------------------------------------------------------

export type ApcaLevel = "Preferred" | "Body" | "Large" | "Spot" | "Fail";

export interface ApcaReport {
  lc: number;
  absLc: number;
  level: ApcaLevel;
}

function apcaLuminance({ r, g, b }: Pick<Rgba, "r" | "g" | "b">): number {
  const channel = (c: number) => (Math.min(255, Math.max(0, Number.isFinite(c) ? c : 0)) / 255) ** 2.4;
  const y = 0.2126729 * channel(r) + 0.7151522 * channel(g) + 0.072175 * channel(b);
  // Soft clamp near black to model flare (APCA SA98G blkClmp = 1.414).
  // biome-ignore lint/suspicious/noApproximativeNumericConstant: APCA SA98G specification constant 1.414
  return y < 0.022 ? y + (0.022 - y) ** 1.414 : y;
}

/**
 * APCA lightness contrast (Lc). Positive for dark text on a light background,
 * negative for light text on a dark background. Alpha is ignored.
 */
export function getApcaContrast(foreground: RgbInput, background: RgbInput): number | null {
  const fg = toRgb(foreground);
  const bg = toRgb(background);
  if (!fg || !bg) return null;
  const text = apcaLuminance(fg);
  const back = apcaLuminance(bg);
  if (Math.abs(back - text) < 0.0005) return 0;

  let output: number;
  if (back > text) {
    const contrast = (back ** 0.56 - text ** 0.57) * 1.14;
    output = contrast < 0.1 ? 0 : contrast - 0.027;
  } else {
    const contrast = (back ** 0.65 - text ** 0.62) * 1.14;
    output = contrast > -0.1 ? 0 : contrast + 0.027;
  }
  return Math.round(output * 10000) / 100;
}

export function getApcaReport(foreground: RgbInput, background: RgbInput): ApcaReport | null {
  const lc = getApcaContrast(foreground, background);
  if (lc === null) return null;
  const absLc = Math.abs(lc);
  const level: ApcaLevel =
    absLc >= 90 ? "Preferred" : absLc >= 75 ? "Body" : absLc >= 60 ? "Large" : absLc >= 45 ? "Spot" : "Fail";
  return { lc, absLc, level };
}

// ---------------------------------------------------------------------------
// WCAG contrast curve for the SV area
// ---------------------------------------------------------------------------

export interface ContrastCurvePoint {
  s: number;
  v: number;
}

/**
 * Points on the SV area where a color of `hue` crosses `targetRatio` against `background`.
 * Each returned point sits on the passing side of the boundary. Columns without a crossing are skipped.
 */
export function getContrastCurve(
  hue: number,
  background: RgbInput,
  targetRatio = 4.5,
  steps = 32,
): ContrastCurvePoint[] {
  const bg = toRgb(background);
  if (!bg || !Number.isFinite(hue) || !Number.isFinite(targetRatio) || targetRatio < 1) return [];
  const safeHue = ((hue % 360) + 360) % 360;
  const count = Number.isFinite(steps) ? Math.max(1, Math.floor(steps)) : 32;
  const bgLum = getRelativeLuminance(bg);
  const luminanceAt = (s: number, v: number) => getRelativeLuminance(hsvToRgb({ h: safeHue, s, v, a: 1 }));

  // Luminance rises with v, so each side of the background has at most one crossing per column.
  const trace = (lighter: boolean): ContrastCurvePoint[] => {
    const limit = lighter ? targetRatio * (bgLum + 0.05) - 0.05 : (bgLum + 0.05) / targetRatio - 0.05;
    const points: ContrastCurvePoint[] = [];
    if (limit < 0) return points;
    const isAbove = (lum: number) => (lighter ? lum >= limit : lum > limit);

    for (let i = 0; i <= count; i++) {
      const s = i / count;
      if (isAbove(luminanceAt(s, 0)) || !isAbove(luminanceAt(s, 1))) continue;
      let low = 0;
      let high = 1;
      for (let n = 0; n < 20; n++) {
        const mid = (low + high) / 2;
        if (isAbove(luminanceAt(s, mid))) high = mid;
        else low = mid;
      }
      points.push({ s, v: lighter ? high : low });
    }
    return points;
  };

  // Trace one side for the whole curve so the path never jumps between the two boundaries.
  const preferLighter = 1.05 / (bgLum + 0.05) < (bgLum + 0.05) / 0.05;
  const preferred = trace(preferLighter);
  return preferred.length > 0 ? preferred : trace(!preferLighter);
}

/** SVG path for a contrast curve in a `0 0 100 100` viewBox. Returns an empty string for no points. */
export function contrastCurveToSvgPath(points: readonly ContrastCurvePoint[]): string {
  const round = (n: number) => Math.round(n * 100) / 100;
  return points.map(({ s, v }, i) => `${i === 0 ? "M" : "L"} ${round(s * 100)} ${round((1 - v) * 100)}`).join(" ");
}

// ---------------------------------------------------------------------------
// Nearest accessible color
// ---------------------------------------------------------------------------

/**
 * Returns the foreground unchanged (as hex) if it already meets `targetRatio`; otherwise the passing
 * color with the closest OKLCH lightness, keeping hue and as much chroma as possible.
 */
export function findNearestAccessibleColor(foreground: string, background: string, targetRatio = 4.5): string | null {
  const fg = parseColor(foreground);
  const bg = parseColor(background);
  if (!fg || !bg || !Number.isFinite(targetRatio)) return null;

  const bgLum = getRelativeLuminance(bg);
  // Unrounded ratio, so a 4.495 color is not reported as passing 4.5.
  const passes = (color: Rgba) => {
    const lum = getRelativeLuminance(color);
    return (Math.max(lum, bgLum) + 0.05) / (Math.min(lum, bgLum) + 0.05) >= targetRatio;
  };
  if (passes(fg)) return rgbaToHex(fg, true);

  const { l, c, h, a } = rgbToOklch(fg);
  const search = (chroma: number, direction: 1 | -1) => {
    const end = direction === 1 ? 1 : 0;
    const distance = Math.abs(end - l);
    const count = Math.ceil(distance / 0.002);
    for (let i = 1; i <= count; i++) {
      const lightness = l + direction * Math.min(distance, i * 0.002);
      const color = oklchToRgb({ l: lightness, c: chroma, h, a });
      if (passes(color)) return { color, delta: Math.abs(lightness - l) };
    }
    return null;
  };

  for (const scale of [1, 0.75, 0.5, 0.25, 0]) {
    const up = search(c * scale, 1);
    const down = search(c * scale, -1);
    const best = up && down ? (up.delta < down.delta ? up : down) : (up ?? down);
    if (best) return rgbaToHex(best.color, true);
  }
  return null;
}

// ---------------------------------------------------------------------------
// Color vision deficiency simulation
// ---------------------------------------------------------------------------

export type ColorBlindnessType = "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";

type Row = readonly [number, number, number];

// Applied to linear sRGB. Protan/deutan follow Viénot 1999; tritan is a single-plane Brettel approximation.
const CVD_MATRICES: Record<ColorBlindnessType, readonly [Row, Row, Row]> = {
  protanopia: [
    [0.11238, 0.88762, 0],
    [0.11238, 0.88762, 0],
    [0.00401, -0.00401, 1],
  ],
  deuteranopia: [
    [0.29275, 0.70725, 0],
    [0.29275, 0.70725, 0],
    [-0.02234, 0.02234, 1],
  ],
  tritanopia: [
    [1, 0.1273989, -0.1273989],
    [0, 0.8739093, 0.1260907],
    [0, 0.8739093, 0.1260907],
  ],
  achromatopsia: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
};

const toLinear = (c: number) => {
  const v = Math.min(255, Math.max(0, Number.isFinite(c) ? c : 0)) / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

const toByte = (v: number) => {
  const c = Math.min(1, Math.max(0, v));
  return Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255);
};

export function simulateColorBlindness(color: string | Rgba, type: ColorBlindnessType): Rgba | null {
  // biome-ignore lint/suspicious/noPrototypeBuiltins: package tsconfig targets ES2020 without Object.hasOwn
  if (!Object.prototype.hasOwnProperty.call(CVD_MATRICES, type)) return null;
  const rgb = typeof color === "string" ? parseColor(color) : color;
  if (!rgb) return null;
  const linear = [toLinear(rgb.r), toLinear(rgb.g), toLinear(rgb.b)] as const;
  const apply = (row: Row) => toByte(row[0] * linear[0] + row[1] * linear[1] + row[2] * linear[2]);
  const [red, green, blue] = CVD_MATRICES[type];
  return { r: apply(red), g: apply(green), b: apply(blue), a: rgb.a };
}

// ---------------------------------------------------------------------------
// Color harmony
// ---------------------------------------------------------------------------

export type ColorHarmonyScheme =
  "complementary" | "analogous" | "triadic" | "split-complementary" | "tetradic" | "monochromatic";

const HUE_OFFSETS: Record<Exclude<ColorHarmonyScheme, "monochromatic">, readonly number[]> = {
  complementary: [0, 180],
  analogous: [0, -30, 30],
  triadic: [0, 120, 240],
  "split-complementary": [0, 150, 210],
  tetradic: [0, 90, 180, 270],
};

/** Hex colors for a harmony scheme, base color first. Returns an empty array for invalid input. */
export function getColorHarmony(color: string, scheme: ColorHarmonyScheme): string[] {
  const rgb = parseColor(color);
  if (!rgb) return [];
  const hsv = rgbToHsv(rgb);

  if (scheme === "monochromatic") {
    const hsl = hsvToHsl(hsv);
    // Lightness wraps around, so the variations stay distinct even for black or white.
    const variations = [0.2, 0.4, 0.6, 0.8].map((offset) =>
      rgbaToHex(hsvToRgb(hslToHsv({ ...hsl, l: (hsl.l + offset) % 1 })), true),
    );
    return [rgbaToHex(rgb, true), ...variations];
  }

  // biome-ignore lint/suspicious/noPrototypeBuiltins: package tsconfig targets ES2020 without Object.hasOwn
  if (!Object.prototype.hasOwnProperty.call(HUE_OFFSETS, scheme)) return [];
  return HUE_OFFSETS[scheme].map((offset) => rgbaToHex(hsvToRgb({ ...hsv, h: hsv.h + offset }), true));
}

// ---------------------------------------------------------------------------
// OKLCH design token scale
// ---------------------------------------------------------------------------

export type ColorScaleStep = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950;

export type ColorScale = Record<ColorScaleStep, string>;

/** Builds an opaque 50-950 scale from the hue and chroma of `color`. */
export function generateColorScale(color: string): ColorScale | null {
  const rgb = parseColor(color);
  if (!rgb) return null;
  const { c, h } = rgbToOklch(rgb);
  const step = (l: number, chromaScale: number) => rgbaToHex(oklchToRgb({ l, c: c * chromaScale, h, a: 1 }));
  return {
    50: step(0.97, 0.25),
    100: step(0.93, 0.4),
    200: step(0.87, 0.6),
    300: step(0.8, 0.8),
    400: step(0.71, 0.95),
    500: step(0.62, 1),
    600: step(0.54, 1),
    700: step(0.46, 0.92),
    800: step(0.38, 0.82),
    900: step(0.29, 0.7),
    950: step(0.2, 0.55),
  };
}
