import { CSS_NAMED_COLORS } from "./named-colors";

export interface Rgba {
  r: number; // 0-255
  g: number; // 0-255
  b: number; // 0-255
  a: number; // 0-1
}

export interface Hsva {
  h: number; // 0-360
  s: number; // 0-1
  v: number; // 0-1
  a: number; // 0-1
}

export interface Hsla {
  h: number; // 0-360
  s: number; // 0-1
  l: number; // 0-1
  a: number; // 0-1
}

export interface Hwba {
  h: number; // 0-360
  w: number; // 0-1
  b: number; // 0-1
  a: number; // 0-1
}

export interface Oklcha {
  l: number; // 0-1
  c: number; // 0-0.4
  h: number; // 0-360
  a: number; // 0-1
}

export interface DisplayP3a {
  r: number; // 0-1
  g: number; // 0-1
  b: number; // 0-1
  a: number; // 0-1
}

export type ContrastLevel = "AAA" | "AA" | "AA Large" | "Fail";

export interface ContrastReport {
  ratio: number;
  level: ContrastLevel;
  aa: boolean;
  aaLarge: boolean;
  aaa: boolean;
}

export type ColorPickerTheme = "neutral" | "ocean" | "emerald" | "amber" | "rose";
export type ColorFormat = "hex" | "rgb" | "hsl" | "oklch" | "p3";

export const clamp = (n: number, min: number, max: number) => {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
};

export function hsvToRgb({ h, s, v, a }: Hsva): Rgba {
  const safeH = Number.isFinite(h) ? ((h % 360) + 360) % 360 : 0;
  const safeS = clamp(s, 0, 1);
  const safeV = clamp(v, 0, 1);
  const safeA = clamp(a, 0, 1);
  const hh = (((safeH % 360) + 360) % 360) / 60;
  const i = Math.floor(hh);
  const f = hh - i;
  const p = safeV * (1 - safeS);
  const q = safeV * (1 - f * safeS);
  const t = safeV * (1 - (1 - f) * safeS);
  const [r, g, b] = (
    [
      [safeV, t, p],
      [q, safeV, p],
      [p, safeV, t],
      [p, q, safeV],
      [t, p, safeV],
      [safeV, p, q],
    ] as const
  )[i % 6];
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255), a: safeA };
}

/**
 * `hueHint` keeps the previous hue when the color is achromatic (s = 0 or v = 0),
 * so dragging to a gray point does not reset the hue slider.
 */
export function rgbToHsv({ r, g, b, a }: Rgba, hueHint = 0): Hsva {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = Number.isFinite(hueHint) ? ((hueHint % 360) + 360) % 360 : 0;
  if (d !== 0) {
    if (max === rn) h = 60 * (((gn - bn) / d) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / d + 2);
    else h = 60 * ((rn - gn) / d + 4);
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max, a: clamp(a, 0, 1) };
}

export function hsvToHsl({ h, s, v, a }: Hsva): Hsla {
  const safeH = Number.isFinite(h) ? ((h % 360) + 360) % 360 : 0;
  const safeS = clamp(s, 0, 1);
  const safeV = clamp(v, 0, 1);
  const safeA = clamp(a, 0, 1);
  const l = safeV * (1 - safeS / 2);
  const sl = l === 0 || l === 1 ? 0 : (safeV - l) / Math.min(l, 1 - l);
  return { h: safeH, s: sl, l, a: safeA };
}

export function hslToHsv({ h, s, l, a }: Hsla): Hsva {
  const safeH = Number.isFinite(h) ? ((h % 360) + 360) % 360 : 0;
  const safeS = clamp(s, 0, 1);
  const safeL = clamp(l, 0, 1);
  const safeA = clamp(a, 0, 1);
  const v = safeL + safeS * Math.min(safeL, 1 - safeL);
  const sv = v === 0 ? 0 : 2 * (1 - safeL / v);
  return { h: safeH, s: clamp(sv, 0, 1), v: clamp(v, 0, 1), a: safeA };
}

/** Converts HWB to sRGBA. Whiteness and blackness are fractions. */
export function hwbToRgb({ h, w, b, a }: Hwba): Rgba {
  const white = clamp(w, 0, 1);
  const black = clamp(b, 0, 1);
  const alpha = clamp(a, 0, 1);
  const total = white + black;
  if (total >= 1) {
    const gray = Math.round((white / total) * 255);
    return { r: gray, g: gray, b: gray, a: alpha };
  }

  const v = 1 - black;
  return hsvToRgb({ h: Number.isFinite(h) ? h : 0, s: (v - white) / v, v, a: alpha });
}

/** Converts sRGBA to HWB, preserving the hue hint for achromatic colors. */
export function rgbToHwb(rgb: Rgba, hueHint = 0): Hwba {
  const { h, s, v, a } = rgbToHsv(rgb, hueHint);
  return { h, w: v * (1 - s), b: 1 - v, a };
}

const hex2 = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");

export function rgbaToHex({ r, g, b, a }: Rgba, withAlpha = false): string {
  const base = `#${hex2(r)}${hex2(g)}${hex2(b)}`;
  return (withAlpha && a < 1 ? base + hex2(a * 255) : base).toUpperCase();
}

const HEX_RE = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const COLOR_FUNCTION_RE = /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(([^()]*)\)$/;
const COLOR_P3_RE = /^color\(\s*display-p3\s+([^()]*)\)$/i;
const COMPONENT_RE = /^([+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?)(%|deg|grad|rad|turn)?$/;

// Comma-style rgb()/hsl() keeps accepting the mixed separators that earlier releases allowed.
const LEGACY_ARGS_RE = /^\s*([^\s,/]+)(?:\s*,\s*|\s+)([^\s,/]+)(?:\s*,\s*|\s+)([^\s,/]+)(?:\s*[,/]\s*([^\s,/]+))?\s*$/;
// Keeps huge Lab/Oklab inputs from overflowing into NaN channels.
const AXIS_LIMIT = 1000;

interface ColorComponent {
  value: number;
  unit: string;
}

function parseComponent(token: string): ColorComponent | null {
  const match = COMPONENT_RE.exec(token);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? { value, unit: match[2] ?? "" } : null;
}

function numberOrPercent({ value, unit }: ColorComponent, percentScale: number): number {
  if (unit === "%") return (value / 100) * percentScale;
  return unit === "" ? value : NaN;
}

function angleInDegrees({ value, unit }: ColorComponent): number {
  switch (unit) {
    case "":
    case "deg":
      return value;
    case "grad":
      return (value % 400) * 0.9;
    case "rad":
      return ((value % (2 * Math.PI)) * 180) / Math.PI;
    case "turn":
      return (value % 1) * 360;
    default:
      return NaN;
  }
}

const srgbToLinear = (c: number) => {
  const v = clamp(c, 0, 255) / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

const srgbChannelToLinear = (v: number) => {
  const sign = v < 0 ? -1 : 1;
  const abs = Math.abs(v);
  return sign * (abs <= 0.04045 ? abs / 12.92 : ((abs + 0.055) / 1.055) ** 2.4);
};

const linearToSrgb = (v: number) => {
  const c = clamp(v, 0, 1);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
};

const linearSrgbToXyz = (lr: number, lg: number, lb: number) => ({
  x: 0.4123907992659595 * lr + 0.357584339383878 * lg + 0.1804807884018343 * lb,
  y: 0.2126390058715104 * lr + 0.715168678767756 * lg + 0.0721923153607337 * lb,
  z: 0.0193308187155918 * lr + 0.1191947797946259 * lg + 0.9505321522496607 * lb,
});

const xyzToLinearSrgb = (x: number, y: number, z: number) => ({
  r: 3.2409699419045226 * x - 1.537383177570094 * y - 0.4986107602930034 * z,
  g: -0.9692436362808796 * x + 1.8759675015077202 * y + 0.0415550574071756 * z,
  b: 0.0556300796969937 * x - 0.2039769588889765 * y + 1.0569715142428786 * z,
});

const xyzToLinearDisplayP3 = (x: number, y: number, z: number) => ({
  r: 2.493496911941425 * x - 0.9313836179191239 * y - 0.4027107844507168 * z,
  g: -0.8294889695615747 * x + 1.7626640603183463 * y + 0.0236246858419436 * z,
  b: 0.0358458302437845 * x - 0.0761723892680418 * y + 0.9568845240076872 * z,
});

const linearDisplayP3ToXyz = (pr: number, pg: number, pb: number) => ({
  x: 0.4865709486482162 * pr + 0.2656676931690931 * pg + 0.1982172852343625 * pb,
  y: 0.2289745640697488 * pr + 0.6917385218365064 * pg + 0.079286914093745 * pb,
  z: 0.0451133818589026 * pg + 1.043944368900976 * pb,
});

function linearSrgbToOklchUnclamped(lr: number, lg: number, lb: number, a: number, hueHint = 0): Oklcha {
  const safeLr = Number.isFinite(lr) ? lr : 0;
  const safeLg = Number.isFinite(lg) ? lg : 0;
  const safeLb = Number.isFinite(lb) ? lb : 0;
  const safeHint = Number.isFinite(hueHint) ? ((hueHint % 360) + 360) % 360 : 0;
  const l_ = 0.4122214708 * safeLr + 0.5363325363 * safeLg + 0.0514459929 * safeLb;
  const m_ = 0.2119034982 * safeLr + 0.6806995451 * safeLg + 0.1073969566 * safeLb;
  const s_ = 0.0883024619 * safeLr + 0.2817188376 * safeLg + 0.6299787005 * safeLb;

  const lRoot = Math.cbrt(l_);
  const mRoot = Math.cbrt(m_);
  const sRoot = Math.cbrt(s_);

  const L = 0.2104542553 * lRoot + 0.793617785 * mRoot - 0.0040720468 * sRoot;
  const labA = 1.9779984951 * lRoot - 2.428592205 * mRoot + 0.4505937099 * sRoot;
  const labB = 0.0259040371 * lRoot + 0.7827717662 * mRoot - 0.808675766 * sRoot;

  const C = Math.hypot(labA, labB);
  const H = C < 1e-6 ? safeHint : ((Math.atan2(labB, labA) * 180) / Math.PI + 360) % 360;

  return { l: clamp(L, 0, 1), c: Math.max(0, C), h: H, a: clamp(a, 0, 1) };
}

/** Converts sRGBA to OKLCH using Björn Ottosson's Oklab matrices. */
export function rgbToOklch({ r, g, b, a }: Rgba, hueHint = 0): Oklcha {
  const oklch = linearSrgbToOklchUnclamped(srgbToLinear(r), srgbToLinear(g), srgbToLinear(b), a, hueHint);
  return { ...oklch, c: clamp(oklch.c, 0, 0.4) };
}

function oklabToLinearSrgb(L: number, labA: number, labB: number): { r: number; g: number; b: number } {
  const l_ = L + 0.3963377774 * labA + 0.2158037573 * labB;
  const m_ = L - 0.1055613458 * labA - 0.0638541728 * labB;
  const s_ = L - 0.0894841775 * labA - 1.291485548 * labB;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  return {
    r: 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    g: -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    b: -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  };
}

/** Converts OKLCH to unclamped linear sRGB (CSS Color 4). */
export function oklchToLinearSrgb({ l, c, h, a }: Oklcha): { r: number; g: number; b: number; a: number } {
  const L = clamp(l, 0, 1);
  const C = Number.isFinite(c) ? Math.max(0, c) : 0;
  const safeH = Number.isFinite(h) ? ((h % 360) + 360) % 360 : 0;
  const rad = (safeH * Math.PI) / 180;
  const { r, g, b } = oklabToLinearSrgb(L, C * Math.cos(rad), C * Math.sin(rad));
  return { r, g, b, a: clamp(a, 0, 1) };
}

function oklchToLinearDisplayP3(oklch: Oklcha): { r: number; g: number; b: number; a: number } {
  const { r: lr, g: lg, b: lb, a } = oklchToLinearSrgb(oklch);
  const { x, y, z } = linearSrgbToXyz(lr, lg, lb);
  const { r, g, b } = xyzToLinearDisplayP3(x, y, z);
  return { r, g, b, a };
}

/** Returns true when an OKLCH color fits inside the sRGB gamut within `epsilon`. */
export function isInSrgbGamut(oklch: Oklcha, epsilon = 1e-4): boolean {
  const { r, g, b } = oklchToLinearSrgb(oklch);
  const min = -epsilon;
  const max = 1 + epsilon;
  return r >= min && r <= max && g >= min && g <= max && b >= min && b <= max;
}

/** Returns true when an OKLCH color fits inside the Display P3 gamut within `epsilon`. */
export function isInDisplayP3Gamut(oklch: Oklcha, epsilon = 1e-4): boolean {
  const { r, g, b } = oklchToLinearDisplayP3(oklch);
  const min = -epsilon;
  const max = 1 + epsilon;
  return r >= min && r <= max && g >= min && g <= max && b >= min && b <= max;
}

/** Converts OKLCH to Display P3 (CSS Color 4, clamped to [0, 1]). */
export function oklchToDisplayP3(oklch: Oklcha): DisplayP3a {
  const { r, g, b, a } = oklchToLinearDisplayP3(oklch);
  return {
    r: linearToSrgb(r),
    g: linearToSrgb(g),
    b: linearToSrgb(b),
    a,
  };
}

/** Converts Display P3 to OKLCH (CSS Color 4), preserving out-of-sRGB-gamut chroma. */
export function displayP3ToOklch({ r, g, b, a }: DisplayP3a, hueHint = 0): Oklcha {
  const pr = srgbChannelToLinear(clamp(r, 0, 1));
  const pg = srgbChannelToLinear(clamp(g, 0, 1));
  const pb = srgbChannelToLinear(clamp(b, 0, 1));
  const { x, y, z } = linearDisplayP3ToXyz(pr, pg, pb);
  const { r: lr, g: lg, b: lb } = xyzToLinearSrgb(x, y, z);
  return linearSrgbToOklchUnclamped(lr, lg, lb, a, hueHint);
}

/** Converts sRGBA (0..255) to Display P3 (0..1). */
export function rgbToDisplayP3({ r, g, b, a }: Rgba): DisplayP3a {
  const { x, y, z } = linearSrgbToXyz(srgbToLinear(r), srgbToLinear(g), srgbToLinear(b));
  const { r: pr, g: pg, b: pb } = xyzToLinearDisplayP3(x, y, z);
  return {
    r: linearToSrgb(pr),
    g: linearToSrgb(pg),
    b: linearToSrgb(pb),
    a: clamp(a, 0, 1),
  };
}

/** Converts Display P3 (0..1) to gamut-clamped sRGBA (0..255). */
export function displayP3ToRgb({ r, g, b, a }: DisplayP3a): Rgba {
  const pr = srgbChannelToLinear(clamp(r, 0, 1));
  const pg = srgbChannelToLinear(clamp(g, 0, 1));
  const pb = srgbChannelToLinear(clamp(b, 0, 1));
  const { x, y, z } = linearDisplayP3ToXyz(pr, pg, pb);
  const { r: lr, g: lg, b: lb } = xyzToLinearSrgb(x, y, z);
  return linearRgbToRgba(lr, lg, lb, a);
}

/** Converts OKLCH to sRGBA (gamut-clamped to sRGB). */
export function oklchToRgb({ l, c, h, a }: Oklcha): Rgba {
  const L = clamp(l, 0, 1);
  const C = clamp(c, 0, 0.4);
  const rad = ((((h % 360) + 360) % 360) * Math.PI) / 180;
  return oklabToRgb(L, C * Math.cos(rad), C * Math.sin(rad), a);
}

function oklabToRgb(L: number, labA: number, labB: number, a: number): Rgba {
  const { r, g, b } = oklabToLinearSrgb(L, labA, labB);
  return linearRgbToRgba(r, g, b, a);
}

function labToRgb(l: number, labA: number, labB: number, a: number): Rgba {
  const f = (l + 16) / 116;
  const toXyz = (value: number) => (value > 6 / 29 ? value ** 3 : (116 * value - 16) / (24389 / 27));
  // D50 reference white, followed by Bradford adaptation to D65.
  const x50 = (0.3457 / 0.3585) * toXyz(f + labA / 500);
  const y50 = toXyz(f);
  const z50 = ((1 - 0.3457 - 0.3585) / 0.3585) * toXyz(f - labB / 200);
  const x = 0.955473421488075 * x50 - 0.02309845494876471 * y50 + 0.06325924320057072 * z50;
  const y = -0.0283697093338637 * x50 + 1.0099953980813041 * y50 + 0.021041441191917323 * z50;
  const z = 0.012314014864481998 * x50 - 0.020507649298898964 * y50 + 1.330365926242124 * z50;

  return linearRgbToRgba(
    3.2409699419045226 * x - 1.537383177570094 * y - 0.4986107602930034 * z,
    -0.9692436362808796 * x + 1.8759675015077202 * y + 0.0415550574071756 * z,
    0.0556300796969937 * x - 0.2039769588889765 * y + 1.0569715142428786 * z,
    a,
  );
}

function linearRgbToRgba(lr: number, lg: number, lb: number, a: number): Rgba {
  return {
    r: Math.round(linearToSrgb(lr) * 255),
    g: Math.round(linearToSrgb(lg) * 255),
    b: Math.round(linearToSrgb(lb) * 255),
    a: clamp(a, 0, 1),
  };
}

/** Parses `color(display-p3 r g b)` and `color(display-p3 r g b / a)` (supports numbers and `%`). */
export function parseDisplayP3(input: string): DisplayP3a | null {
  const match = COLOR_P3_RE.exec(input.trim().toLowerCase());
  if (!match) return null;
  const parts = match[1].split("/");
  if (parts.length > 2) return null;
  const channels = parts[0].trim().split(/\s+/);
  const alphaToken = parts.length === 2 ? parts[1].trim() : undefined;
  if (channels.length !== 3 || (parts.length === 2 && !alphaToken)) return null;
  const [first, second, third] = channels.map(parseComponent);
  const opacity = parseComponent(alphaToken ?? "1");
  if (!first || !second || !third || !opacity) return null;
  const [r, g, b] = [first, second, third].map((ch) => numberOrPercent(ch, 1));
  const alpha = numberOrPercent(opacity, 1);
  if (![r, g, b, alpha].every(Number.isFinite)) return null;
  return {
    r: clamp(r, 0, 1),
    g: clamp(g, 0, 1),
    b: clamp(b, 0, 1),
    a: clamp(alpha, 0, 1),
  };
}

function parseOkFunction(name: "oklab" | "oklch", args: string, hueHint = 0): Oklcha | null {
  if (args.includes(",")) return null;
  const parts = args.split("/");
  if (parts.length > 2) return null;
  const channels = parts[0].trim().split(/\s+/);
  const alphaToken = parts.length === 2 ? parts[1].trim() : undefined;
  if (channels.length !== 3 || (parts.length === 2 && !alphaToken)) return null;
  const [first, second, third] = channels.map(parseComponent);
  const opacity = parseComponent(alphaToken ?? "1");
  if (!first || !second || !third || !opacity) return null;
  const alpha = numberOrPercent(opacity, 1);
  const lightness = numberOrPercent(first, 1);
  if (!Number.isFinite(alpha) || !Number.isFinite(lightness)) return null;
  const l = clamp(lightness, 0, 1);
  const a = clamp(alpha, 0, 1);

  if (name === "oklch") {
    const chroma = numberOrPercent(second, 0.4);
    const h = angleInDegrees(third);
    if (!Number.isFinite(chroma) || !Number.isFinite(h)) return null;
    return { l, c: clamp(chroma, 0, AXIS_LIMIT), h: ((h % 360) + 360) % 360, a };
  }

  const rawA = numberOrPercent(second, 0.4);
  const rawB = numberOrPercent(third, 0.4);
  if (!Number.isFinite(rawA) || !Number.isFinite(rawB)) return null;
  const labA = clamp(rawA, -AXIS_LIMIT, AXIS_LIMIT);
  const labB = clamp(rawB, -AXIS_LIMIT, AXIS_LIMIT);
  const c = Math.hypot(labA, labB);
  const h = c < 1e-6 ? ((hueHint % 360) + 360) % 360 : ((Math.atan2(labB, labA) * 180) / Math.PI + 360) % 360;
  return { l, c, h, a };
}

/**
 * Parses a CSS color string to OKLCH while preserving out-of-sRGB-gamut values for
 * `oklch(...)`, `oklab(...)`, and `color(display-p3 ...)`.
 */
export function parseColorToOklch(input: string, hueHint = 0): Oklcha | null {
  const p3 = parseDisplayP3(input);
  if (p3) return displayP3ToOklch(p3, hueHint);
  const match = COLOR_FUNCTION_RE.exec(input.trim().toLowerCase());
  if (match && (match[1] === "oklch" || match[1] === "oklab")) {
    return parseOkFunction(match[1], match[2], hueHint);
  }
  const rgba = parseColor(input);
  return rgba ? rgbToOklch(rgba, hueHint) : null;
}

/** Parses hex, CSS named colors, and supported CSS color functions into sRGBA. */
export function parseColor(input: string): Rgba | null {
  const str = input.trim().toLowerCase();
  if (str === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const named = CSS_NAMED_COLORS[str];
  const hex = HEX_RE.exec(typeof named === "string" ? named : str);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = h.replace(/./g, (c) => c + c);
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
  }

  const p3 = parseDisplayP3(str);
  if (p3) return displayP3ToRgb(p3);

  const match = COLOR_FUNCTION_RE.exec(str);
  if (!match) return null;
  const [, name, args] = match;
  const isRgb = name === "rgb" || name === "rgba";
  const isHsl = name === "hsl" || name === "hsla";
  const legacy = args.includes(",");
  let channels: string[];
  let alphaToken: string | undefined;

  if (legacy) {
    const parts = LEGACY_ARGS_RE.exec(args);
    if ((!isRgb && !isHsl) || !parts) return null;
    channels = parts.slice(1, 4);
    alphaToken = parts[4];
  } else {
    const parts = args.split("/");
    if (parts.length > 2) return null;
    channels = parts[0].trim().split(/\s+/);
    alphaToken = parts[1]?.trim();
  }

  if (channels.length !== 3) return null;
  const [first, second, third] = channels.map(parseComponent);
  const opacity = parseComponent(alphaToken ?? "1");
  if (!first || !second || !third || !opacity) return null;
  const alpha = numberOrPercent(opacity, 1);
  if (!Number.isFinite(alpha)) return null;
  const a = clamp(alpha, 0, 1);

  if (isRgb) {
    if (legacy && (first.unit !== second.unit || first.unit !== third.unit)) return null;
    const [r, g, b] = [first, second, third].map((channel) => numberOrPercent(channel, 255));
    if (![r, g, b].every(Number.isFinite)) return null;
    const toByte = (channel: number) => Math.round(clamp(channel, 0, 255));
    return { r: toByte(r), g: toByte(g), b: toByte(b), a };
  }

  if (isHsl || name === "hwb") {
    const h = angleInDegrees(first);
    if (!Number.isFinite(h) || second.unit !== "%" || third.unit !== "%") return null;
    const p = clamp(second.value / 100, 0, 1);
    const q = clamp(third.value / 100, 0, 1);
    return isHsl ? hsvToRgb(hslToHsv({ h, s: p, l: q, a })) : hwbToRgb({ h, w: p, b: q, a });
  }

  const isOk = name === "oklab" || name === "oklch";
  const lightnessMax = isOk ? 1 : 100;
  const lightness = numberOrPercent(first, lightnessMax);
  if (!Number.isFinite(lightness)) return null;
  const l = clamp(lightness, 0, lightnessMax);

  if (name === "lch" || name === "oklch") {
    const chroma = numberOrPercent(second, isOk ? 0.4 : 150);
    const h = angleInDegrees(third);
    if (!Number.isFinite(chroma) || !Number.isFinite(h)) return null;
    const c = clamp(chroma, 0, AXIS_LIMIT);
    if (isOk) return oklchToRgb({ l, c, h, a });
    const radians = ((h % 360) * Math.PI) / 180;
    return labToRgb(l, c * Math.cos(radians), c * Math.sin(radians), a);
  }

  const axisScale = isOk ? 0.4 : 125;
  const rawA = numberOrPercent(second, axisScale);
  const rawB = numberOrPercent(third, axisScale);
  if (!Number.isFinite(rawA) || !Number.isFinite(rawB)) return null;
  const labA = clamp(rawA, -AXIS_LIMIT, AXIS_LIMIT);
  const labB = clamp(rawB, -AXIS_LIMIT, AXIS_LIMIT);
  return isOk ? oklabToRgb(l, labA, labB, a) : labToRgb(l, labA, labB, a);
}

export function formatRgb({ r, g, b, a }: Rgba): string {
  return a < 1 ? `rgba(${r}, ${g}, ${b}, ${Math.round(a * 100) / 100})` : `rgb(${r}, ${g}, ${b})`;
}

export function formatHsl({ h, s, l, a }: Hsla): string {
  const hh = Math.round(h);
  const ss = Math.round(s * 100);
  const ll = Math.round(l * 100);
  return a < 1 ? `hsla(${hh}, ${ss}%, ${ll}%, ${Math.round(a * 100) / 100})` : `hsl(${hh}, ${ss}%, ${ll}%)`;
}

const formatUnit4 = (n: number) => {
  const v = Number(clamp(n, 0, 1).toFixed(4));
  return v === 0 ? "0" : String(v);
};

export function formatDisplayP3({ r, g, b, a }: DisplayP3a): string {
  const rr = formatUnit4(r);
  const gg = formatUnit4(g);
  const bb = formatUnit4(b);
  const alpha = clamp(a, 0, 1);
  return alpha >= 0.9995
    ? `color(display-p3 ${rr} ${gg} ${bb})`
    : `color(display-p3 ${rr} ${gg} ${bb} / ${formatUnit4(alpha)})`;
}

export function formatOklch({ l, c, h, a }: Oklcha): string {
  const ll = Math.round(clamp(l, 0, 1) * 1000) / 1000;
  const cc = Math.round(clamp(c, 0, 0.4) * 1000) / 1000;
  const safeH = Number.isFinite(h) ? ((h % 360) + 360) % 360 : 0;
  const hh = Math.round(safeH * 10) / 10;
  const safeA = clamp(a, 0, 1);
  return safeA < 1 ? `oklch(${ll} ${cc} ${hh} / ${Math.round(safeA * 100) / 100})` : `oklch(${ll} ${cc} ${hh})`;
}

/** WCAG 2.1 relative luminance for an sRGB color (0..1). */
export function getRelativeLuminance({ r, g, b }: Pick<Rgba, "r" | "g" | "b">): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

/** WCAG 2.1 contrast ratio between two colors (1..21). Returns null if either string is invalid. */
export function getContrastRatio(
  foreground: string | Pick<Rgba, "r" | "g" | "b">,
  background: string | Pick<Rgba, "r" | "g" | "b">,
): number | null {
  const fg = typeof foreground === "string" ? parseColor(foreground) : foreground;
  const bg = typeof background === "string" ? parseColor(background) : background;
  if (!fg || !bg) return null;
  const l1 = getRelativeLuminance(fg);
  const l2 = getRelativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

/** Evaluates WCAG 2.1 contrast compliance between foreground and background colors. */
export function getContrastReport(
  foreground: string | Pick<Rgba, "r" | "g" | "b">,
  background: string | Pick<Rgba, "r" | "g" | "b">,
): ContrastReport | null {
  const ratio = getContrastRatio(foreground, background);
  if (ratio === null) return null;
  const aaa = ratio >= 7;
  const aa = ratio >= 4.5;
  const aaLarge = ratio >= 3;
  const level: ContrastLevel = aaa ? "AAA" : aa ? "AA" : aaLarge ? "AA Large" : "Fail";
  return { ratio, level, aa, aaLarge, aaa };
}

/** Returns `#000000` or `#FFFFFF` for optimal readability against the given color. */
export function getContrastColor(color: string | Pick<Rgba, "r" | "g" | "b">): "#000000" | "#FFFFFF" {
  const rgb = typeof color === "string" ? parseColor(color) : color;
  if (!rgb) return "#FFFFFF";
  // Threshold tuned so vibrant mid-tones (e.g. #3B82F6, #10B981, #8B5CF6) get crisp white icons.
  return getRelativeLuminance(rgb) > 0.36 ? "#000000" : "#FFFFFF";
}

export function toSafeCssColor(input: string | null | undefined, fallback = "transparent"): string {
  if (input == null || input.trim() === "") return fallback;
  const parsed = parseColor(input);
  if (!parsed) return fallback;
  if (parsed.a === 0) return "transparent";
  if (parsed.a < 1) return `rgb(${parsed.r} ${parsed.g} ${parsed.b} / ${parsed.a})`;
  return rgbaToHex(parsed);
}

export function isSameColor(a: string, b: string, checkAlpha = false): boolean {
  const ra = parseColor(a);
  const rb = parseColor(b);
  if (!ra || !rb) return a.trim().toUpperCase() === b.trim().toUpperCase();
  if (ra.r !== rb.r || ra.g !== rb.g || ra.b !== rb.b) return false;
  return !checkAlpha || Math.round(ra.a * 255) === Math.round(rb.a * 255);
}
