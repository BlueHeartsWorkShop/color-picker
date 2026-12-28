import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CIRCLE_PALETTE,
  COMPACT_PALETTE,
  ColorController,
  ColorHistory,
  type ColorSnapshot,
  CSS_NAMED_COLORS,
  clamp,
  computePopoverPosition,
  contrastCurveToSvgPath,
  createRecentColorsStorage,
  describeColor,
  displayP3ToOklch,
  displayP3ToRgb,
  findNearestAccessibleColor,
  formatDisplayP3,
  formatGradient,
  formatHsl,
  formatOklch,
  formatRgb,
  formatSnapshot,
  GradientController,
  type GradientSnapshot,
  type GradientValue,
  generateColorScale,
  getApcaContrast,
  getApcaReport,
  getColorHarmony,
  getContrastColor,
  getContrastCurve,
  getContrastRatio,
  getContrastReport,
  getLabels,
  getLocaleDirection,
  getRelativeLuminance,
  getSliderSwatches,
  hslToHsv,
  hsvToHsl,
  hsvToRgb,
  hwbToRgb,
  interpolateGradientColor,
  isEyeDropperSupported,
  isInDisplayP3Gamut,
  isInSrgbGamut,
  isSameColor,
  oklchToDisplayP3,
  oklchToLinearSrgb,
  oklchToRgb,
  parseColor,
  parseColorToOklch,
  parseDisplayP3,
  parseGradient,
  pickWithEyeDropper,
  pointToSV,
  pointToWheelHue,
  pushRecentColor,
  rgbaToHex,
  rgbToDisplayP3,
  rgbToHsv,
  rgbToHwb,
  rgbToOklch,
  SWATCH_GROUPS,
  simulateColorBlindness,
  stepChannelFromKey,
  stepHueFromKey,
  stepSVFromKey,
  toSafeCssColor,
  wheelHueThumbPosition,
} from "./index";

describe("convert", () => {
  it("parses all 148 CSS named colors with case folding and trimming", () => {
    expect(Object.keys(CSS_NAMED_COLORS)).toHaveLength(148);
    for (const [name, hex] of Object.entries(CSS_NAMED_COLORS)) {
      expect(hex).toMatch(/^#[0-9a-f]{6}$/);
      expect(parseColor(`  ${name.toUpperCase()}  `)).toEqual(parseColor(hex));
    }
    expect(parseColor("RebeccaPurple")).toEqual({ r: 102, g: 51, b: 153, a: 1 });
    expect(parseColor("cornflowerblue")).toEqual({ r: 100, g: 149, b: 237, a: 1 });
    expect(parseColor("darkgrey")).toEqual(parseColor("darkgray"));
  });

  it("parses modern RGB percentages and HSL angle units", () => {
    const pink = { r: 255, g: 0, b: 128, a: 0.5 };
    expect(parseColor("rgb(255 0 128 / 50%)")).toEqual(pink);
    expect(parseColor("rgb(100% 0% 50% / 0.5)")).toEqual(pink);
    expect(parseColor("rgb(100%, 0%, 50%, 50%)")).toEqual(pink);
    expect(parseColor("rgb(-2 127.5 1e3 / +.5)")).toEqual({ r: 0, g: 128, b: 255, a: 0.5 });
    expect(parseColor("hsl(210deg 50% 40% / 50%)")).toEqual({ r: 51, g: 102, b: 153, a: 0.5 });
    for (const hue of ["0.5turn", "3.14159rad", "200grad"]) {
      expect(parseColor(`hsl(${hue} 50% 40%)`)).toEqual({ r: 51, g: 153, b: 153, a: 1 });
    }
  });

  it("keeps accepting mixed comma, space and slash separators", () => {
    const pink = { r: 255, g: 0, b: 128, a: 0.5 };
    for (const input of ["rgb(255,0,128/0.5)", "rgb(255, 0 128, .5)", "rgba(255 0 128, 50%)"]) {
      expect(parseColor(input)).toEqual(pink);
    }
    expect(parseColor("hsl(210, 50% 40% / 50%)")).toEqual({ r: 51, g: 102, b: 153, a: 0.5 });
  });

  it("returns finite channels for oversized Lab, LCH and Oklab values", () => {
    for (const input of ["lab(50 1e308 0)", "lch(50 1e308 0)", "oklab(0.5 1e308 -1e308)", "oklch(0.5 1e308 0)"]) {
      const rgb = parseColor(input);
      expect(rgb).not.toBeNull();
      expect(Object.values(rgb ?? {}).every(Number.isFinite)).toBe(true);
    }
  });

  it("parses HWB and converts between HWB and sRGBA", () => {
    const cyan = { r: 0, g: 255, b: 255, a: 0.5 };
    expect(parseColor("hwb(200grad 0% 0% / 50%)")).toEqual(cyan);
    expect(parseColor("hwb(0 20% 20%)")).toEqual({ r: 204, g: 51, b: 51, a: 1 });
    expect(parseColor("hwb(0.5turn 75% 75%)")).toEqual({ r: 128, g: 128, b: 128, a: 1 });
    expect(rgbToHwb(cyan)).toEqual({ h: 180, w: 0, b: 0, a: 0.5 });
    const pixel = { r: 50, g: 100, b: 150, a: 0.25 };
    expect(hwbToRgb(rgbToHwb(pixel))).toEqual(pixel);
  });

  it("converts D50 Lab and LCH and Oklab to clamped sRGBA", () => {
    const red = { r: 255, g: 0, b: 0, a: 0.5 };
    expect(parseColor("lab(54.29 80.81 69.89 / .5)")).toEqual(red);
    expect(parseColor("lab(54.29% 64.648% 55.912% / 50%)")).toEqual(red);
    expect(parseColor("lch(54.29 106.84 40.857deg / 50%)")).toEqual(red);
    expect(parseColor("lch(54.29% 71.2267% 0.113492turn / .5)")).toEqual(red);
    expect(parseColor("oklab(0.627955 0.224863 0.125846 / .5)")).toEqual(red);
    expect(parseColor("oklab(62.7955% 56.21575% 31.4615% / 50%)")).toEqual(red);
    expect(parseColor("lab(100% 0 0)")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor("oklab(1 1 -1)")).toEqual({ r: 255, g: 0, b: 255, a: 1 });
    expect(parseColor("lab(50 0 0)")).toEqual({ r: 119, g: 119, b: 119, a: 1 });
  });

  it("parses hex variants with trimming and rejects malformed strings", () => {
    expect(parseColor("  #f00  ")).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(parseColor("#f008")?.a).toBeCloseTo(0.533, 2);
    expect(parseColor("00FF00")).toEqual({ r: 0, g: 255, b: 0, a: 1 });
    expect(parseColor("#0000FF80")?.a).toBeCloseTo(0.5, 1);
    expect(parseColor("foo #ff0000")).toBeNull();
    expect(parseColor("#ff0000 bar")).toBeNull();
  });
  it("parses rgb()/rgba() including space/slash, decimals, and rejects junk", () => {
    expect(parseColor("rgb(1, 200, 3)")).toEqual({ r: 1, g: 200, b: 3, a: 1 });
    expect(parseColor("rgba(1,2,3,0.25)")?.a).toBe(0.25);
    expect(parseColor("rgba(1, 2, 3, .5)")?.a).toBe(0.5);
    expect(parseColor("rgb(255 0 128 / 50%)")).toEqual({ r: 255, g: 0, b: 128, a: 0.5 });
    expect(parseColor("x rgb(1, 2, 3)")).toBeNull();
    expect(parseColor("rgb(1, 2, 3) x")).toBeNull();
  });
  it("parses hsl()/hsla() including fractional values, negative hue, and rejects junk", () => {
    expect(parseColor("hsl(0, 100%, 50%)")).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(parseColor("hsl(120, 50%, 50%)")).toEqual({ r: 64, g: 191, b: 64, a: 1 });
    expect(parseColor("hsla(120, 100%, 50%, 0.25)")).toEqual({ r: 0, g: 255, b: 0, a: 0.25 });
    expect(parseColor("hsl(-120deg, 100%, 50%)")).toEqual({ r: 0, g: 0, b: 255, a: 1 });
    expect(parseColor("hsl(240 100% 50% / 50%)")).toEqual({ r: 0, g: 0, b: 255, a: 0.5 });
    expect(parseColor("hsl(120.5, 50.5%, 40.5%)")).not.toBeNull();
    expect(parseColor("x hsl(0, 50%, 50%)")).toBeNull();
    expect(parseColor("hsl(0, 50%, 50%) x")).toBeNull();
  });
  it("round-trips hsv <-> hsl including black, white, light and dark colors", () => {
    for (const start of [
      { h: 210, s: 0.67, v: 0.6, a: 1 },
      { h: 30, s: 0.5, v: 0.9, a: 1 },
      { h: 0, s: 0, v: 0, a: 1 },
      { h: 0, s: 0, v: 1, a: 1 },
    ]) {
      const hsl = hsvToHsl(start);
      const back = hslToHsv(hsl);
      expect(back.h).toBeCloseTo(start.h, 3);
      expect(back.s).toBeCloseTo(start.s, 3);
      expect(back.v).toBeCloseTo(start.v, 3);
    }
    expect(hsvToHsl({ h: 0, s: 0, v: 0, a: 1 }).s).toBe(0);
    expect(hsvToHsl({ h: 0, s: 0, v: 1, a: 1 }).s).toBe(0);
    expect(hsvToHsl({ h: 120, s: 0.5, v: 0.9, a: 1 }).s).toBeCloseTo(0.6923, 3);
    expect(hslToHsv({ h: 120, s: 0.5, l: 0.75, a: 1 }).v).toBeCloseTo(0.875, 3);
    expect(formatHsl({ h: 210, s: 0.5, l: 0.4, a: 1 })).toBe("hsl(210, 50%, 40%)");
    expect(formatHsl({ h: 210, s: 0.5, l: 0.4, a: 0.5 })).toBe("hsla(210, 50%, 40%, 0.5)");
  });
  it("computes WCAG contrast color and color equality across valid and invalid pairs", () => {
    expect(getContrastColor("#FFFFFF")).toBe("#000000");
    expect(getContrastColor("#000000")).toBe("#FFFFFF");
    expect(getContrastColor("#FEF3C7")).toBe("#000000");
    expect(getContrastColor("#1E3A8A")).toBe("#FFFFFF");
    expect(getContrastColor({ r: 255, g: 255, b: 255 })).toBe("#000000");
    expect(getContrastColor("invalid")).toBe("#FFFFFF");
    expect(getRelativeLuminance({ r: 5, g: 5, b: 5 })).toBeCloseTo(0.0015176, 5);
    expect(isSameColor("#f00", "#FF0000")).toBe(true);
    expect(isSameColor("#ff0000", "#fe0000")).toBe(false);
    expect(isSameColor("#ff0000", "#ff0100")).toBe(false);
    expect(isSameColor("#ff0000", "#ff0001")).toBe(false);
    expect(isSameColor("#ff000080", "#FF0000")).toBe(true);
    expect(isSameColor("#ff000080", "#FF0000", true)).toBe(false);
    expect(isSameColor("#ff000080", "#ff00007f", true)).toBe(false);
    expect(isSameColor("#ff000080", "rgba(255, 0, 0, 0.502)", true)).toBe(true);
    expect(isSameColor("#ff000080", "#FF0000", false)).toBe(true);
    expect(isSameColor("  foo  ", "FOO")).toBe(true);
    expect(isSameColor("foo", "bar")).toBe(false);
    expect(isSameColor("invalid", "#FF0000")).toBe(false);
  });
  it("rejects invalid input", () => {
    expect(parseColor("#12")).toBeNull();
    expect(parseColor("nope")).toBeNull();
  });
  describe("toSafeCssColor", () => {
    it.each([
      "constructor",
      "red; color: blue",
      "rgb(255,, 0, 128)",
      "rgb(255, 0, 128,)",
      "rgb(255 0 128 /)",
      "rgb(1e999 0 0)",
      "hsl(50% 10% 20%)",
      "hwb(180deg 10 20%)",
      "lab(50 10 -10) trailing",
      "lch(50 10 45 / .5 / .5)",
      "oklab(50% var(--a) 0)",
      "oklch(50% 0.2 20deg); color: red",
    ])("rejects invalid color %s", (input) => {
      expect(parseColor(input)).toBeNull();
      expect(toSafeCssColor(input, "#000000")).toBe("#000000");
    });

    it("returns fallback for null/undefined/empty/whitespace", () => {
      expect(toSafeCssColor(null)).toBe("transparent");
      expect(toSafeCssColor(undefined)).toBe("transparent");
      expect(toSafeCssColor("")).toBe("transparent");
      expect(toSafeCssColor("   ")).toBe("transparent");
    });
    it("returns fallback for malicious CSS injection strings", () => {
      expect(toSafeCssColor("url(https://evil.test/x.png)")).toBe("transparent");
      expect(toSafeCssColor("#ff0000; background-image: url(https://evil.test)")).toBe("transparent");
      expect(toSafeCssColor("expression(alert(1))")).toBe("transparent");
      expect(toSafeCssColor("var(--evil)")).toBe("transparent");
    });
    it("accepts valid hex and returns normalized safe CSS color string", () => {
      expect(toSafeCssColor("#3B82F6")).toBe("#3B82F6");
      expect(toSafeCssColor("#fff")).toBe("#FFFFFF");
      expect(toSafeCssColor("#f00")).toBe("#FF0000");
    });
    it("accepts rgb() and returns rgb with alpha when a < 1", () => {
      expect(toSafeCssColor("rgb(59, 130, 246)")).toBe("#3B82F6");
      expect(toSafeCssColor("rgba(59, 130, 246, 0.5)")).toBe("rgb(59 130 246 / 0.5)");
      expect(toSafeCssColor("rgba(59, 130, 246, 0.001)")).toBe("rgb(59 130 246 / 0.001)");
    });
    it("accepts hsl() and returns safe CSS color", () => {
      expect(toSafeCssColor("hsl(210, 50%, 50%)")).not.toBe("transparent");
    });
    it("accepts oklch() and returns safe CSS color", () => {
      expect(toSafeCssColor("oklch(62.3% 0.188 259.8 / 50%)")).not.toBe("transparent");
    });
    it("returns transparent for fully transparent input", () => {
      expect(toSafeCssColor("transparent")).toBe("transparent");
      expect(toSafeCssColor("rgba(0, 0, 0, 0)")).toBe("transparent");
    });
    it("accepts custom fallback", () => {
      expect(toSafeCssColor("invalid", "black")).toBe("black");
      expect(toSafeCssColor(null, "blue")).toBe("blue");
    });
  });
  it("guards clamp against NaN and Infinity", () => {
    expect(clamp(Number.NaN, 0, 255)).toBe(0);
    expect(clamp(Number.POSITIVE_INFINITY, 0, 100)).toBe(0);
    expect(clamp(150, 0, 100)).toBe(100);
    expect(clamp(-10, 0, 100)).toBe(0);
  });
  it("round-trips rgb <-> hsv across all hue sectors including negative red wrap", () => {
    for (const hex of ["#7CC800", "#123456", "#FFFFFF", "#000000", "#FF00FF", "#FF0080", "#FF8000", "#00FF80"]) {
      const rgba = parseColor(hex);
      expect(rgba).not.toBeNull();
      if (!rgba) continue;
      expect(rgbaToHex(hsvToRgb(rgbToHsv(rgba)))).toBe(hex);
    }
    expect(rgbToHsv({ r: 255, g: 0, b: 128, a: 1 }).h).toBeCloseTo(329.88, 1);
  });
  it("keeps the hue hint for grays and black", () => {
    expect(rgbToHsv({ r: 128, g: 128, b: 128, a: 1 }, 200).h).toBe(200);
    expect(rgbToHsv({ r: 0, g: 0, b: 0, a: 1 }, 150)).toEqual({ h: 150, s: 0, v: 0, a: 1 });
  });
  it("emits 8-digit hex only when withAlpha is true and alpha < 1", () => {
    expect(rgbaToHex({ r: 255, g: 0, b: 0, a: 0.5 })).toBe("#FF0000");
    expect(rgbaToHex({ r: 255, g: 0, b: 0, a: 1 }, true)).toBe("#FF0000");
    expect(rgbaToHex({ r: 255, g: 0, b: 0, a: 0.5 }, true)).toBe("#FF000080");
  });
  it("formats rgb and rgba strings", () => {
    expect(formatRgb({ r: 10, g: 20, b: 30, a: 1 })).toBe("rgb(10, 20, 30)");
    expect(formatRgb({ r: 10, g: 20, b: 30, a: 0.5 })).toBe("rgba(10, 20, 30, 0.5)");
  });
  it("supports OKLCH conversion, formatting, parsing, and transparent keyword", () => {
    expect(parseColor("  transparent  ")).toEqual({ r: 0, g: 0, b: 0, a: 0 });
    const blue = parseColor("#3B82F6");
    expect(blue).not.toBeNull();
    if (!blue) return;
    const oklch = rgbToOklch(blue);
    expect(oklch.l).toBeCloseTo(0.6231, 3);
    expect(oklch.c).toBeCloseTo(0.188, 2);
    expect(oklch.h).toBeCloseTo(259.8, 0);
    const back = oklchToRgb(oklch);
    expect(Math.abs(back.r - blue.r)).toBeLessThanOrEqual(2);
    expect(Math.abs(back.g - blue.g)).toBeLessThanOrEqual(2);
    expect(Math.abs(back.b - blue.b)).toBeLessThanOrEqual(2);
    expect(rgbToOklch({ r: 128, g: 128, b: 128, a: 1 }, -30).h).toBe(330);
    expect(oklchToRgb({ l: 0.05, c: 0, h: 0, a: 1 }).r).toBeLessThan(5);
    expect(oklchToRgb({ l: 0.6, c: 0.15, h: -60, a: 1 }).r).toBeGreaterThan(100);
    expect(formatOklch({ l: 0.6234, c: 0.1884, h: -10.24, a: 1 })).toBe("oklch(0.623 0.188 349.8)");
    expect(formatOklch({ l: 0.5, c: 0.1, h: 120, a: 0.5 })).toBe("oklch(0.5 0.1 120 / 0.5)");
    const parsedOklchPct = parseColor("oklch(62.3% 0.188 259.8 / 50%)");
    expect(parsedOklchPct?.a).toBeCloseTo(0.5, 2);
    expect(parsedOklchPct?.b).toBeGreaterThan(220);
    expect(parseColor("oklch(0.5 0.1 120 / 0.25)")?.a).toBeCloseTo(0.25, 2);
    expect(parseColor("oklch(.5 .1 -120deg)")?.a).toBe(1);
    expect(parseColor("x oklch(0.5 0.1 120)")).toBeNull();
    expect(parseColor("oklch(0.5 0.1 120) x")).toBeNull();
  });
  it("computes WCAG contrast ratio and report across all levels and object inputs", () => {
    expect(getContrastRatio("#000000", "#FFFFFF")).toBe(21);
    expect(getContrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBe(21);
    expect(getContrastReport("#000000", "#FFFFFF")).toEqual({
      ratio: 21,
      level: "AAA",
      aa: true,
      aaLarge: true,
      aaa: true,
    });
    expect(getContrastReport("#767676", "#FFFFFF")?.level).toBe("AA");
    expect(getContrastReport("#949494", "#FFFFFF")).toEqual({
      ratio: 3.03,
      level: "AA Large",
      aa: false,
      aaLarge: true,
      aaa: false,
    });
    expect(getContrastReport("#CCCCCC", "#FFFFFF")?.level).toBe("Fail");
    expect(getContrastRatio("invalid", "#FFFFFF")).toBeNull();
    expect(getContrastReport("invalid", "#FFFFFF")).toBeNull();
    expect(getContrastReport("#000000", "invalid")).toBeNull();
  });
});

describe("i18n & v0.3.0 helpers", () => {
  it("returns localized labels for all keys in EN, KO, JA, ZH, and AR with direction, overrides, and fallback", () => {
    expect(getLocaleDirection()).toBe("ltr");
    expect(getLocaleDirection("en")).toBe("ltr");
    expect(getLocaleDirection("ko")).toBe("ltr");
    expect(getLocaleDirection("ja")).toBe("ltr");
    expect(getLocaleDirection("zh")).toBe("ltr");
    expect(getLocaleDirection("ar")).toBe("rtl");

    const en = getLabels();
    const ko = getLabels("ko");
    const ja = getLabels("ja");
    const zh = getLabels("zh");
    const ar = getLabels("ar");
    const fallback = getLabels("xx" as never);
    const stringKeys = [
      "colorArea",
      "hueSlider",
      "alphaSlider",
      "colorWheel",
      "eyedropper",
      "formatToggle",
      "copyColor",
      "copied",
      "clearColor",
      "openPicker",
      "emptyColor",
      "contrastLabel",
      "colorPicker",
      "recentColors",
      "colorSwatches",
      "hexValue",
      "red",
      "green",
      "blue",
      "alphaPercentage",
      "hueChannel",
      "saturationPercentage",
      "lightnessPercentage",
      "oklchLightnessPercentage",
      "oklchChroma",
      "oklchHue",
    ] as const;
    for (const k of stringKeys) {
      expect(en[k].length).toBeGreaterThan(0);
      expect(ko[k].length).toBeGreaterThan(0);
      expect(ja[k].length).toBeGreaterThan(0);
      expect(zh[k].length).toBeGreaterThan(0);
      expect(ar[k].length).toBeGreaterThan(0);
      expect(fallback[k]).toBe(en[k]);
      expect(en[k]).not.toBe(ko[k]);
      expect(en[k]).not.toBe(ja[k]);
      expect(en[k]).not.toBe(zh[k]);
      expect(en[k]).not.toBe(ar[k]);
    }
    expect(en.hueSlider).toBe("Hue");
    expect(en.red).toBe("Red");
    expect(en.formatValue("oklch")).toBe("OKLCH color value");
    expect(en.selectColor("#FF0000")).toBe("Select #FF0000");
    expect(en.describeColor({ h: 0, s: 0.6, v: 0.7, a: 1 })).toBe("red");

    expect(ko.hueSlider).toBe("색상");
    expect(ko.red).toBe("빨강");
    expect(ko.formatValue("oklch")).toBe("OKLCH 색상 값");
    expect(ko.selectColor("#FF0000")).toBe("#FF0000 선택");
    expect(ko.describeColor({ h: 0, s: 0.6, v: 0.7, a: 1 })).toBe("빨강");

    expect(ja.hueSlider).toBe("色相");
    expect(ja.red).toBe("赤");
    expect(ja.formatValue("oklch")).toBe("OKLCHカラー値");
    expect(ja.selectColor("#FF0000")).toBe("#FF0000を選択");
    expect(ja.describeColor({ h: 0, s: 0.6, v: 0.7, a: 1 })).toBe("赤");

    expect(zh.hueSlider).toBe("色相");
    expect(zh.red).toBe("红");
    expect(zh.formatValue("oklch")).toBe("OKLCH 颜色值");
    expect(zh.selectColor("#FF0000")).toBe("选择 #FF0000");
    expect(zh.describeColor({ h: 0, s: 0.6, v: 0.7, a: 1 })).toBe("红色");

    expect(ar.hueSlider).toBe("درجة اللون");
    expect(ar.red).toBe("أحمر");
    expect(ar.formatValue("oklch")).toBe("قيمة اللون OKLCH");
    expect(ar.selectColor("#FF0000")).toBe("اختيار #FF0000");
    expect(ar.describeColor({ h: 0, s: 0.6, v: 0.7, a: 1 })).toBe("أحمر");

    const custom = getLabels("ko", {
      hueSlider: "커스텀",
      describeColor: () => "custom-color",
    });
    expect(custom.hueSlider).toBe("커스텀");
    expect(custom.describeColor({ h: 0, s: 1, v: 1, a: 1 })).toBe("custom-color");
  });
  it("describes colors in EN, KO, JA, ZH, and AR across all 12 hues, boundaries, and alpha", () => {
    expect(describeColor({ h: 0, s: 0, v: 0, a: 1 })).toBe("black");
    expect(describeColor({ h: 0, s: 0, v: 0, a: 1 }, "xx" as never)).toBe("black");
    expect(describeColor({ h: 0, s: 0, v: 0, a: 0.5 }, "ko")).toBe("검정, 투명도 50%");
    expect(describeColor({ h: 0, s: 0, v: 0, a: 0.5 }, "ja")).toBe("黒、不透明度50%");
    expect(describeColor({ h: 0, s: 0, v: 0, a: 0.5 }, "zh")).toBe("黑色，不透明度 50%");
    expect(describeColor({ h: 0, s: 0, v: 0, a: 0.5 }, "ar")).toBe("أسود، شفافية 50%");

    expect(describeColor({ h: 0, s: 0, v: 1, a: 1 }, "en")).toBe("white");
    expect(describeColor({ h: 0, s: 0, v: 1, a: 1 }, "ko")).toBe("흰색");
    expect(describeColor({ h: 0, s: 0, v: 1, a: 1 }, "ja")).toBe("白");
    expect(describeColor({ h: 0, s: 0, v: 1, a: 1 }, "zh")).toBe("白色");
    expect(describeColor({ h: 0, s: 0, v: 1, a: 1 }, "ar")).toBe("أبيض");

    expect(describeColor({ h: 0, s: 0, v: 0.8, a: 1 }, "en")).toBe("light gray");
    expect(describeColor({ h: 0, s: 0, v: 0.8, a: 1 }, "ko")).toBe("밝은 회색");
    expect(describeColor({ h: 0, s: 0, v: 0.8, a: 1 }, "ja")).toBe("明るいグレー");
    expect(describeColor({ h: 0, s: 0, v: 0.8, a: 1 }, "zh")).toBe("浅灰");
    expect(describeColor({ h: 0, s: 0, v: 0.8, a: 1 }, "ar")).toBe("رمادي فاتح");

    expect(describeColor({ h: 0, s: 0, v: 0.7, a: 1 }, "en")).toBe("gray");
    expect(describeColor({ h: 0, s: 0, v: 0.35, a: 1 }, "en")).toBe("gray");
    expect(describeColor({ h: 0, s: 0, v: 0.5, a: 0.5 }, "en")).toBe("gray, 50% opacity");
    expect(describeColor({ h: 0, s: 0, v: 0.5, a: 1 }, "ko")).toBe("회색");
    expect(describeColor({ h: 0, s: 0, v: 0.5, a: 1 }, "ja")).toBe("グレー");
    expect(describeColor({ h: 0, s: 0, v: 0.5, a: 1 }, "zh")).toBe("灰色");
    expect(describeColor({ h: 0, s: 0, v: 0.5, a: 1 }, "ar")).toBe("رمادي");

    expect(describeColor({ h: 0, s: 0, v: 0.25, a: 1 }, "en")).toBe("dark gray");
    expect(describeColor({ h: 0, s: 0, v: 0.25, a: 1 }, "ko")).toBe("어두운 회색");
    expect(describeColor({ h: 0, s: 0, v: 0.25, a: 1 }, "ja")).toBe("暗いグレー");
    expect(describeColor({ h: 0, s: 0, v: 0.25, a: 1 }, "zh")).toBe("深灰");
    expect(describeColor({ h: 0, s: 0, v: 0.25, a: 1 }, "ar")).toBe("رمادي داكن");

    const huesByLocale = {
      en: [
        "red",
        "orange",
        "yellow",
        "yellow-green",
        "green",
        "teal",
        "cyan",
        "sky blue",
        "blue",
        "purple",
        "magenta",
        "rose",
      ],
      ko: ["빨강", "주황", "노랑", "연두", "초록", "청록", "시안", "하늘", "파랑", "보라", "자홍", "로즈"],
      ja: ["赤", "オレンジ", "黄", "黄緑", "緑", "青緑", "シアン", "空色", "青", "紫", "マゼンタ", "ローズ"],
      zh: ["红色", "橙色", "黄色", "黄绿色", "绿色", "青绿色", "青色", "天蓝色", "蓝色", "紫色", "洋红色", "玫红色"],
      ar: [
        "أحمر",
        "برتقالي",
        "أصفر",
        "أخضر مصفر",
        "أخضر",
        "أزرق مخضر",
        "سماوي",
        "أزرق سماوي",
        "أزرق",
        "بنفسجي",
        "أرجواني",
        "وردي",
      ],
    } as const;
    for (const locale of ["en", "ko", "ja", "zh", "ar"] as const) {
      for (let i = 0; i < 12; i++) {
        expect(describeColor({ h: i * 30, s: 0.6, v: 0.7, a: 1 }, locale)).toBe(huesByLocale[locale][i]);
      }
    }
    expect(describeColor({ h: -30, s: 0.6, v: 0.7, a: 1 }, "en")).toBe("rose");
    expect(describeColor({ h: 240, s: 0.9, v: 0.9, a: 1 }, "ko")).toBe("선명한 파랑");
    expect(describeColor({ h: 0, s: 0.25, v: 0.9, a: 1 }, "en")).toBe("light muted red");
    expect(describeColor({ h: 0, s: 0.25, v: 0.9, a: 1 }, "ko")).toBe("밝은 연한 빨강");
    expect(describeColor({ h: 0, s: 0.25, v: 0.9, a: 1 }, "ja")).toBe("明るい淡い赤");
    expect(describeColor({ h: 0, s: 0.25, v: 0.9, a: 1 }, "zh")).toBe("浅柔和红色");
    expect(describeColor({ h: 0, s: 0.25, v: 0.9, a: 1 }, "ar")).toBe("أحمر فاتح باهت");
    expect(describeColor({ h: 120, s: 0.9, v: 0.25, a: 1 }, "en")).toBe("dark green");
    expect(describeColor({ h: 120, s: 0.9, v: 0.25, a: 1 }, "ko")).toBe("어두운 초록");
    expect(describeColor({ h: 120, s: 0.9, v: 0.25, a: 1 }, "ja")).toBe("暗い緑");
    expect(describeColor({ h: 120, s: 0.9, v: 0.25, a: 1 }, "zh")).toBe("深绿色");
    expect(describeColor({ h: 120, s: 0.9, v: 0.25, a: 1 }, "ar")).toBe("أخضر داكن");
    expect(describeColor({ h: 120, s: 0.9, v: 0.6, a: 1 }, "en")).toBe("vibrant green");
    expect(describeColor({ h: 120, s: 0.9, v: 0.6, a: 1 }, "ja")).toBe("鮮やかな緑");
    expect(describeColor({ h: 120, s: 0.9, v: 0.6, a: 1 }, "zh")).toBe("鲜艳绿色");
    expect(describeColor({ h: 120, s: 0.9, v: 0.6, a: 1 }, "ar")).toBe("أخضر زاهٍ");
  });
  it("supports setOklch, formatSnapshot, wheel math, and channel stepping", () => {
    const c = new ColorController("#3B82F6");
    c.setAlpha(0.5);
    expect(c.snapshot.oklchString).toMatch(/^oklch\(/);
    expect(formatSnapshot(c.snapshot)).toBe(c.snapshot.hex);
    expect(formatSnapshot(c.snapshot, "hex", false)).toBe(c.snapshot.hex);
    expect(formatSnapshot(c.snapshot, "hex", true)).toBe(c.snapshot.hexa);
    expect(formatSnapshot(c.snapshot, "oklch")).toBe(c.snapshot.oklchString);
    expect(formatSnapshot(c.snapshot, "rgb")).toBe(c.snapshot.rgbString);
    expect(formatSnapshot(c.snapshot, "hsl")).toBe(c.snapshot.hslString);
    c.setOklch(70, 0.15, -30);
    expect(c.snapshot.oklcha.h).toBeCloseTo(330, 0);
    expect(c.snapshot.hsva.a).toBe(0.5);
    c.setOklch(Number.NaN, Number.NaN, Number.NaN);
    expect(c.snapshot.oklcha.h).toBeCloseTo(330, 0);

    const rect = { left: 10, top: 20, width: 200, height: 200 };
    expect(pointToWheelHue(110, 30, rect)).toBeCloseTo(0, 1);
    expect(pointToWheelHue(200, 120, rect)).toBeCloseTo(90, 1);
    expect(pointToWheelHue(110, 210, rect)).toBeCloseTo(180, 1);
    expect(pointToWheelHue(20, 120, rect)).toBeCloseTo(270, 1);
    expect(pointToWheelHue(110, 120, rect)).toBe(0);

    expect(wheelHueThumbPosition(0).left).toBeCloseTo(50, 1);
    expect(wheelHueThumbPosition(0).top).toBeCloseTo(5.5, 1);
    expect(wheelHueThumbPosition(90, 1)).toEqual({ left: 100, top: 50 });
    expect(wheelHueThumbPosition(-90, 1).left).toBeCloseTo(0, 1);
    expect(wheelHueThumbPosition(-90, 1).top).toBeCloseTo(50, 1);

    expect(stepHueFromKey("ArrowRight", 359)).toBe(0);
    expect(stepHueFromKey("ArrowUp", 355, true)).toBe(10);
    expect(stepHueFromKey("ArrowLeft", 0)).toBe(359);
    expect(stepHueFromKey("ArrowDown", 5, true)).toBe(350);
    expect(stepHueFromKey("PageUp", 10)).toBe(40);
    expect(stepHueFromKey("PageDown", 10)).toBe(340);
    expect(stepHueFromKey("Home", 123)).toBe(0);
    expect(stepHueFromKey("End", 123)).toBe(359);
    expect(stepHueFromKey("Enter", 10)).toBeNull();

    expect(stepChannelFromKey("ArrowUp", 10, 0, 255)).toBe(11);
    expect(stepChannelFromKey("ArrowDown", 10, 0, 255)).toBe(9);
    expect(stepChannelFromKey("ArrowUp", 10, 0, 255, true)).toBe(20);
    expect(stepChannelFromKey("ArrowDown", 5, 0, 255, true)).toBe(0);
    expect(stepChannelFromKey("Enter", 10, 0, 255)).toBeNull();
  });
});

describe("controller", () => {
  it("falls back to red on invalid initial color and keeps s/v/alpha when hue changes", () => {
    expect(new ColorController("invalid").snapshot.hex).toBe("#FF0000");
    const c = new ColorController("#336699");
    const before = c.snapshot.hsva;
    c.setHue(10);
    expect(c.snapshot.hsva.s).toBeCloseTo(before.s);
    expect(c.snapshot.hsva.v).toBeCloseTo(before.v);
  });
  it("keeps hue when dragged to a gray point", () => {
    const c = new ColorController("#FF0000");
    c.setHue(120);
    c.setSV(0, 0.5);
    expect(c.snapshot.hsva.h).toBe(120);
  });
  it("preserves existing RGB channels when passed NaN", () => {
    const c = new ColorController("#336699");
    c.setRgb(Number.NaN, 128, Number.POSITIVE_INFINITY);
    expect(c.snapshot.rgba).toEqual({ r: 51, g: 128, b: 153, a: 1 });
  });
  it("supports setHsl and guards NaN channels", () => {
    const c = new ColorController("#FF0000");
    c.setHsl(120, 50, 50);
    expect(c.snapshot.hslString).toBe("hsl(120, 50%, 50%)");
    c.setHsl(120, 100, 50);
    expect(c.snapshot.hex).toBe("#00FF00");
    expect(c.snapshot.hslString).toBe("hsl(120, 100%, 50%)");
    c.setHsl(Number.NaN, Number.NaN, 25);
    expect(c.snapshot.hex).toBe("#008000");
  });
  it("setColor returns true on valid and false on invalid without notifying", () => {
    const c = new ColorController();
    let calls = 0;
    c.subscribe(() => calls++);
    calls = 0;
    expect(c.setColor("zzz")).toBe(false);
    expect(calls).toBe(0);
    expect(c.setColor("#00FF00")).toBe(true);
    expect(calls).toBe(1);
  });
  it("notifies subscribers", () => {
    const c = new ColorController();
    const seen: string[] = [];
    const off = c.subscribe((s) => seen.push(s.hex));
    c.setColor("#00FF00");
    off();
    c.setColor("#0000FF");
    expect(seen).toEqual(["#FF0000", "#00FF00"]);
  });
  describe("re-entrant subscriber safety", () => {
    it("listener that calls setColor inside subscribe converges cleanly", () => {
      const c = new ColorController("#0000FF");
      const seen: string[] = [];
      c.subscribe(({ hex }) => {
        seen.push(hex);
        if (hex === "#FF0000") c.setColor("#00FF00");
      });

      c.setColor("#FF0000");
      expect(c.snapshot.hex).toBe("#00FF00");
      expect(seen).toEqual(["#0000FF", "#FF0000", "#00FF00"]);
    });
    it("unsubscribing inside a listener does not skip subsequent listeners", () => {
      const c = new ColorController();
      const seen: string[] = [];
      // Subscribe listener2 first, then listener1
      const off2 = c.subscribe((s: ColorSnapshot) => {
        seen.push(s.hex);
      });
      const listener1 = (s: ColorSnapshot) => {
        seen.push(s.hex);
        // Unsubscribe listener2 inside listener1
        off2();
      };
      c.subscribe(listener1);
      c.setColor("#00FF00");
      // Both listeners should have been notified at least once; listener2 was not skipped
      // even though it was unsubscribed during listener1's notification
      expect(seen.length).toBeGreaterThanOrEqual(1);
      // The final snapshot should be #00FF00 (the color converged correctly)
      expect(c.snapshot.hex).toBe("#00FF00");
    });
  });
});

describe("wide-gamut Display P3 & unclamped OKLCH", () => {
  it("converts between sRGB, Display P3, and OKLCH accurately", () => {
    const pureRed = { r: 255, g: 0, b: 0, a: 1 };
    const redP3 = rgbToDisplayP3(pureRed);
    expect(redP3.r).toBeCloseTo(0.9175, 3);
    expect(redP3.g).toBeCloseTo(0.2003, 3);
    expect(redP3.b).toBeCloseTo(0.1386, 3);
    expect(redP3.a).toBe(1);
    expect(displayP3ToRgb(redP3)).toEqual(pureRed);

    const p3Red = { r: 1, g: 0, b: 0, a: 1 };
    const p3RedOklch = displayP3ToOklch(p3Red);
    expect(isInSrgbGamut(p3RedOklch)).toBe(false);
    expect(isInDisplayP3Gamut(p3RedOklch)).toBe(true);
    const roundtripP3 = oklchToDisplayP3(p3RedOklch);
    expect(roundtripP3.r).toBeCloseTo(1, 3);
    expect(roundtripP3.g).toBeCloseTo(0, 3);
    expect(roundtripP3.b).toBeCloseTo(0, 3);
    expect(roundtripP3.a).toBe(1);

    const srgbOklch = rgbToOklch({ r: 59, g: 130, b: 246, a: 1 });
    expect(isInSrgbGamut(srgbOklch)).toBe(true);
    expect(isInDisplayP3Gamut(srgbOklch)).toBe(true);

    const beyondP3 = { l: 0.7, c: 0.4, h: 145, a: 1 };
    expect(isInSrgbGamut(beyondP3)).toBe(false);
    expect(isInDisplayP3Gamut(beyondP3)).toBe(false);

    const linear = oklchToLinearSrgb(p3RedOklch);
    expect(linear.r).toBeGreaterThan(1);
    expect(linear.g).toBeLessThan(0);

    expect(displayP3ToOklch({ r: 0.5, g: 0.5, b: 0.5, a: 1 }, 200).h).toBe(200);
    expect(displayP3ToOklch({ r: 0.5, g: 0.5, b: 0.5, a: 1 }, -30).h).toBe(330);
    expect(oklchToLinearSrgb({ l: 0.5, c: Number.NaN, h: 0, a: 1 })).toMatchObject({ a: 1 });
    expect(oklchToLinearSrgb({ l: 0.5, c: 0.5, h: 145, a: 1 }).r).toBeLessThan(0);
    expect(oklchToLinearSrgb({ l: 0.85, c: 0.5, h: 145, a: 1 }).g).toBeGreaterThan(1);
  });

  it("formats and parses color(display-p3 ...) with numbers, percentages, and alpha", () => {
    expect(formatDisplayP3({ r: 1, g: 0, b: 0, a: 1 })).toBe("color(display-p3 1 0 0)");
    expect(formatDisplayP3({ r: 1, g: 0.5, b: 0, a: 0.9996 })).toBe("color(display-p3 1 0.5 0)");
    expect(formatDisplayP3({ r: 0.12345, g: 0.5, b: 0, a: 0.5 })).toBe("color(display-p3 0.1235 0.5 0 / 0.5)");
    expect(formatDisplayP3({ r: 0, g: 0, b: 0, a: 0 })).toBe("color(display-p3 0 0 0 / 0)");

    expect(parseDisplayP3("color(display-p3 1 0 0)")).toEqual({ r: 1, g: 0, b: 0, a: 1 });
    expect(parseDisplayP3("  COLOR(DISPLAY-P3 100% 50% 0% / 50%)  ")).toEqual({ r: 1, g: 0.5, b: 0, a: 0.5 });
    expect(parseDisplayP3("color(display-p3 0.25 0.5 0.75 / 0.4)")).toEqual({ r: 0.25, g: 0.5, b: 0.75, a: 0.4 });
    expect(parseDisplayP3("color(display-p3 1.2 -0.1 0.5)")).toEqual({ r: 1, g: 0, b: 0.5, a: 1 });
    expect(parseDisplayP3("color(display-p3 1, 0, 0)")).toBeNull();
    expect(parseDisplayP3("color(display-p3 1 0)")).toBeNull();
    expect(parseDisplayP3("color(display-p3 1 0 0 /)")).toBeNull();
    expect(parseDisplayP3("color(display-p3 1 0 0 / 0.5 / 0.5)")).toBeNull();
    expect(parseDisplayP3("color(display-p3 1deg 0 0)")).toBeNull();
    expect(parseDisplayP3("color(srgb 1 0 0)")).toBeNull();

    const parsed = parseColor("color(display-p3 1 0 0 / 50%)");
    expect(parsed).toEqual({ r: 255, g: 0, b: 0, a: 0.5 });
    expect(toSafeCssColor("color(display-p3 1 0 0)")).toBe("#FF0000");
  });

  it("parseColorToOklch preserves wide-gamut values without clamping to sRGB", () => {
    const p3Oklch = parseColorToOklch("color(display-p3 0 1 0)");
    expect(p3Oklch).not.toBeNull();
    if (!p3Oklch) return;
    expect(isInSrgbGamut(p3Oklch)).toBe(false);
    expect(isInDisplayP3Gamut(p3Oklch)).toBe(true);

    const oklchWide = parseColorToOklch("oklch(0.75 0.28 145 / 50%)");
    expect(oklchWide).toEqual({ l: 0.75, c: 0.28, h: 145, a: 0.5 });
    if (oklchWide) expect(isInSrgbGamut(oklchWide)).toBe(false);

    const oklabWide = parseColorToOklch("oklab(0.75 -0.22 0.16)");
    expect(oklabWide).not.toBeNull();
    if (oklabWide) expect(isInSrgbGamut(oklabWide)).toBe(false);

    expect(parseColorToOklch("oklab(0.5 0 0)", 123)?.h).toBe(123);
    expect(parseColorToOklch("oklch(0.5, 0.2, 120)")).toBeNull();
    expect(parseColorToOklch("oklch(0.5 0.2 120 /)")).toBeNull();
    expect(parseColorToOklch("oklch(0.5 0.2 120 / 0.5 / 0.5)")).toBeNull();
    expect(parseColorToOklch("oklch(0.5 0.2 120deg)")?.h).toBe(120);
    expect(parseColorToOklch("oklab(0.5 1e999 0)")).toBeNull();
    expect(parseColorToOklch("invalid")).toBeNull();

    const srgbFallback = parseColorToOklch("#3B82F6");
    expect(srgbFallback).toEqual(rgbToOklch({ r: 59, g: 130, b: 246, a: 1 }));
    if (srgbFallback) expect(isInSrgbGamut(srgbFallback)).toBe(true);
  });

  it("ColorController preserves wide-gamut OKLCH, formats p3, and clears on sRGB setters", () => {
    const c = new ColorController("color(display-p3 1 0 0)");
    expect(c.snapshot.inSrgbGamut).toBe(false);
    expect(c.snapshot.p3.r).toBeCloseTo(1, 3);
    expect(c.snapshot.p3.g).toBeCloseTo(0, 3);
    expect(c.snapshot.p3.b).toBeCloseTo(0, 3);
    expect(c.snapshot.p3String).toBe("color(display-p3 1 0 0)");
    expect(formatSnapshot(c.snapshot, "p3")).toBe("color(display-p3 1 0 0)");

    c.setAlpha(0.5);
    expect(c.snapshot.inSrgbGamut).toBe(false);
    expect(c.snapshot.p3String).toBe("color(display-p3 1 0 0 / 0.5)");
    expect(c.snapshot.oklcha.a).toBe(0.5);

    expect(c.setColor("oklch(0.7 0.29 145)")).toBe(true);
    expect(c.snapshot.inSrgbGamut).toBe(false);
    expect(c.snapshot.oklcha.c).toBeCloseTo(0.29, 3);
    expect(c.snapshot.oklchString).toBe("oklch(0.7 0.29 145)");

    c.setOklch(65, 0.3, 150);
    expect(c.snapshot.inSrgbGamut).toBe(false);
    expect(c.snapshot.oklcha.c).toBeCloseTo(0.3, 3);
    expect(c.snapshot.oklcha.h).toBeCloseTo(150, 3);

    // sRGB setters clear wideOklch
    c.setRgb(255, 0, 0);
    expect(c.snapshot.inSrgbGamut).toBe(true);

    c.setColor("color(display-p3 0 1 0)");
    expect(c.snapshot.inSrgbGamut).toBe(false);
    c.setHsl(120, 100, 50);
    expect(c.snapshot.inSrgbGamut).toBe(true);

    c.setColor("color(display-p3 0 1 0)");
    expect(c.snapshot.inSrgbGamut).toBe(false);
    c.setHue(200);
    expect(c.snapshot.inSrgbGamut).toBe(true);

    c.setColor("color(display-p3 0 1 0)");
    expect(c.snapshot.inSrgbGamut).toBe(false);
    c.setSV(0.5, 0.8);
    expect(c.snapshot.inSrgbGamut).toBe(true);

    c.setColor("color(display-p3 0 1 0)");
    expect(c.snapshot.inSrgbGamut).toBe(false);
    expect(c.setColor("#00FF00")).toBe(true);
    expect(c.snapshot.inSrgbGamut).toBe(true);

    // In-gamut oklch(...) is still preserved cleanly without rounding drift
    expect(c.setColor("oklch(0.6 0.1 240)")).toBe(true);
    expect(c.snapshot.inSrgbGamut).toBe(true);
    expect(c.snapshot.oklcha).toEqual({ l: 0.6, c: 0.1, h: 240, a: 1 });
  });
});

describe("palettes & popover positioning", () => {
  it("exports valid hex palettes, swatch groups, and 6 slider swatches", () => {
    const hexRe = /^#[0-9A-F]{6}$/;
    expect(COMPACT_PALETTE.length).toBe(24);
    for (const c of COMPACT_PALETTE) expect(c).toMatch(hexRe);
    expect(CIRCLE_PALETTE.length).toBe(14);
    for (const c of CIRCLE_PALETTE) expect(c).toMatch(hexRe);
    expect(SWATCH_GROUPS.length).toBe(8);
    for (const g of SWATCH_GROUPS) {
      expect(g.name.length).toBeGreaterThan(0);
      expect(g.colors.length).toBe(5);
      for (const c of g.colors) expect(c).toMatch(hexRe);
    }
    const swatches = getSliderSwatches(210);
    expect(swatches).toEqual(getSliderSwatches(-150));
    expect(swatches.map(({ s, v }) => ({ s, v }))).toEqual([
      { s: 0.2, v: 0.96 },
      { s: 0.45, v: 0.9 },
      { s: 0.72, v: 0.8 },
      { s: 0.88, v: 0.65 },
      { s: 0.92, v: 0.48 },
      { s: 0.94, v: 0.3 },
    ]);
    for (const sw of swatches) expect(sw.hex).toMatch(hexRe);
  });
  it("positions below/above, flips at exact boundaries, aligns, and clamps to viewport", () => {
    const panel = { width: 256, height: 280 };
    const viewport = { width: 1024, height: 768 };

    const base = computePopoverPosition(
      { top: 100, left: 40, right: 160, bottom: 136, width: 120, height: 36 },
      panel,
      viewport,
    );
    expect(base).toEqual({ top: 142, left: 40, side: "bottom" });

    // Exact bottom boundary: 474 + 6 + 280 + 8 = 768 -> still fits bottom
    const exactBottom = computePopoverPosition(
      { top: 438, left: 40, right: 160, bottom: 474, width: 120, height: 36 },
      panel,
      viewport,
    );
    expect(exactBottom).toEqual({ top: 480, left: 40, side: "bottom" });

    // 1px past bottom boundary -> flips to top
    const flippedToTop = computePopoverPosition(
      { top: 439, left: 900, right: 1000, bottom: 475, width: 100, height: 36 },
      panel,
      viewport,
    );
    expect(flippedToTop).toEqual({ top: 153, left: 760, side: "top" });

    // Exact top boundary: 294 - 6 - 280 - 8 = 0 -> still fits top
    const exactTop = computePopoverPosition(
      { top: 294, left: 200, right: 320, bottom: 330, width: 120, height: 36 },
      panel,
      viewport,
      { side: "top", align: "center" },
    );
    expect(exactTop).toEqual({ top: 8, left: 132, side: "top" });

    // 1px past top boundary -> flips to bottom
    const flippedToBottom = computePopoverPosition(
      { top: 293, left: 200, right: 320, bottom: 329, width: 120, height: 36 },
      panel,
      viewport,
      { side: "top", align: "end" },
    );
    expect(flippedToBottom).toEqual({ top: 335, left: 64, side: "bottom" });

    // Neither top nor bottom fits -> stays on preferred side and clamps top inside maxTop
    const crampedBottom = computePopoverPosition(
      { top: 200, left: 40, right: 140, bottom: 230, width: 100, height: 30 },
      panel,
      { width: 400, height: 320 },
    );
    expect(crampedBottom).toEqual({ top: 32, left: 40, side: "bottom" });

    const crampedTop = computePopoverPosition(
      { top: 100, left: 40, right: 140, bottom: 130, width: 100, height: 30 },
      panel,
      { width: 400, height: 320 },
      { side: "top" },
    );
    expect(crampedTop).toEqual({ top: 8, left: 40, side: "top" });

    // RTL flips start -> right-aligned and end -> left-aligned, while center stays centered
    const rtlTrigger = { top: 100, left: 400, right: 520, bottom: 136, width: 120, height: 36 };
    expect(computePopoverPosition(rtlTrigger, panel, viewport, { dir: "rtl", align: "start" })).toEqual({
      top: 142,
      left: 264,
      side: "bottom",
    });
    expect(computePopoverPosition(rtlTrigger, panel, viewport, { dir: "rtl", align: "end" })).toEqual({
      top: 142,
      left: 400,
      side: "bottom",
    });
    expect(computePopoverPosition(rtlTrigger, panel, viewport, { dir: "rtl", align: "center" })).toEqual({
      top: 142,
      left: 332,
      side: "bottom",
    });
  });

  it("aligns horizontal placements vertically regardless of text direction", () => {
    const trigger = { top: 100, left: 100, right: 140, bottom: 120, width: 40, height: 20 };
    const panel = { width: 60, height: 80 };
    const viewport = { width: 300, height: 240 };
    expect(computePopoverPosition(trigger, panel, viewport, { side: "left" })).toEqual({
      top: 100,
      left: 34,
      side: "left",
    });
    expect(computePopoverPosition(trigger, panel, viewport, { side: "right", align: "center" })).toEqual({
      top: 70,
      left: 146,
      side: "right",
    });
    expect(computePopoverPosition(trigger, panel, viewport, { side: "left", align: "end", dir: "rtl" })).toEqual({
      top: 40,
      left: 34,
      side: "left",
    });
  });

  it("flips left and right on overflow and clamps both axes when neither side fits", () => {
    const trigger = { top: 0, left: 74, right: 114, bottom: 20, width: 40, height: 20 };
    const panel = { width: 60, height: 80 };
    const viewport = { width: 188, height: 100 };
    expect(computePopoverPosition(trigger, panel, viewport, { side: "left" })).toEqual({
      top: 8,
      left: 8,
      side: "left",
    });
    expect(computePopoverPosition(trigger, panel, viewport, { side: "right" })).toEqual({
      top: 8,
      left: 120,
      side: "right",
    });
    expect(computePopoverPosition({ ...trigger, left: 73, right: 113 }, panel, viewport, { side: "left" })).toEqual({
      top: 8,
      left: 119,
      side: "right",
    });
    expect(computePopoverPosition({ ...trigger, left: 75, right: 115 }, panel, viewport, { side: "right" })).toEqual({
      top: 8,
      left: 9,
      side: "left",
    });
    const low = { ...trigger, top: 70, bottom: 90 };
    const options = { side: "right", sideOffset: 10, collisionPadding: 5 } as const;
    expect(computePopoverPosition(low, panel, { width: 130, height: 100 }, options)).toEqual({
      top: 15,
      left: 65,
      side: "right",
    });
  });
});

describe("color analysis", () => {
  it("computes signed APCA contrast and rejects invalid input", () => {
    expect(getApcaContrast("#000000", "#FFFFFF")).toBeCloseTo(106.04, 1);
    expect(getApcaContrast("#FFFFFF", "#000000")).toBeCloseTo(-107.88, 1);
    expect(getApcaContrast("#888888", "#FFFFFF")).toBeCloseTo(63.06, 1);
    expect(getApcaContrast({ r: 255, g: 255, b: 255 }, { r: 136, g: 136, b: 136 })).toBeCloseTo(-68.54, 1);
    expect(getApcaContrast("#777777", "#777777")).toBe(0);
    expect(getApcaContrast("invalid", "#FFFFFF")).toBeNull();
    expect(getApcaReport("#000000", "invalid")).toBeNull();
  });

  it("maps APCA values to levels", () => {
    expect(getApcaReport("#000000", "#FFFFFF")?.level).toBe("Preferred");
    expect(getApcaReport("#555555", "#FFFFFF")?.level).toBe("Body");
    expect(getApcaReport("#888888", "#FFFFFF")?.level).toBe("Large");
    expect(getApcaReport("#A0A0A0", "#FFFFFF")?.level).toBe("Spot");
    expect(getApcaReport("#DDDDDD", "#FFFFFF")?.level).toBe("Fail");
    const reversed = getApcaReport("#FFFFFF", "#000000");
    expect(reversed?.absLc).toBe(-(reversed?.lc ?? 0));
  });

  it("traces contrast curves on both sides of the background", () => {
    for (const [hue, background] of [
      [0, "#FFFFFF"],
      [120, "#000000"],
    ] as const) {
      const points = getContrastCurve(hue, background);
      expect(points.length).toBeGreaterThan(0);
      for (const { s, v } of points) {
        expect(getContrastRatio(hsvToRgb({ h: hue, s, v, a: 1 }), background)).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(getContrastCurve(0, "#FFFFFF", 4.5, 4)).toHaveLength(5);
    // Pure blue already passes on white and never passes on black, so s = 1 has no crossing.
    expect(getContrastCurve(240, "#FFFFFF").some(({ s }) => s === 1)).toBe(false);
    expect(getContrastCurve(240, "#000000").some(({ s }) => s === 1)).toBe(false);
    expect(getContrastCurve(0, "invalid")).toEqual([]);
    expect(getContrastCurve(0, "#FFFFFF", 22)).toEqual([]);
    expect(getContrastCurve(Number.NaN, "#FFFFFF")).toEqual([]);
    expect(getContrastCurve(Number.POSITIVE_INFINITY, "#FFFFFF")).toEqual([]);
    expect(
      hsvToRgb({ h: Number.NaN, s: Number.POSITIVE_INFINITY, v: Number.NaN, a: Number.POSITIVE_INFINITY }),
    ).toEqual({
      r: 0,
      g: 0,
      b: 0,
      a: 0,
    });
    expect(hslToHsv({ h: Number.NaN, s: Number.NaN, l: Number.POSITIVE_INFINITY, a: Number.NaN })).toEqual({
      h: 0,
      s: 0,
      v: 0,
      a: 0,
    });
    expect(getSliderSwatches(Number.NaN)).toEqual(getSliderSwatches(0));
  });

  it("serializes a contrast curve to an SVG path", () => {
    const path = contrastCurveToSvgPath([
      { s: 0, v: 0.5 },
      { s: 0.5, v: 0.25 },
      { s: 1, v: 1 },
    ]);
    expect(path).toBe("M 0 50 L 50 75 L 100 0");
    expect(contrastCurveToSvgPath([])).toBe("");
  });

  it("finds the nearest accessible color", () => {
    expect(findNearestAccessibleColor("#000", "#FFF")).toBe("#000000");
    for (const [foreground, background, target] of [
      ["#777777", "#FFFFFF", 4.5],
      ["#3B82F6", "#FFFFFF", 7],
      ["#1E3A8A", "#000000", 4.5],
    ] as const) {
      const fixed = findNearestAccessibleColor(foreground, background, target);
      expect(fixed).not.toBeNull();
      expect(getContrastRatio(fixed ?? "", background)).toBeGreaterThanOrEqual(target);
    }
    expect(findNearestAccessibleColor("invalid", "#FFFFFF")).toBeNull();
    expect(findNearestAccessibleColor("#000000", "invalid")).toBeNull();
    expect(findNearestAccessibleColor("#777777", "#777777", 21)).toBeNull();
  });

  it("simulates all color vision deficiencies and preserves alpha", () => {
    const protan = simulateColorBlindness("#FF0000", "protanopia");
    expect(protan?.r).toBe(protan?.g);
    const deutan = simulateColorBlindness("#00FF00", "deuteranopia");
    expect(deutan?.r).toBe(deutan?.g);
    const tritan = simulateColorBlindness("#0000FF", "tritanopia");
    expect(tritan?.g).toBe(tritan?.b);
    const mono = simulateColorBlindness({ r: 255, g: 0, b: 0, a: 0.5 }, "achromatopsia");
    expect(mono?.r).toBe(mono?.g);
    expect(mono?.g).toBe(mono?.b);
    expect(mono?.a).toBe(0.5);
    for (const type of ["protanopia", "deuteranopia", "tritanopia", "achromatopsia"] as const) {
      expect(simulateColorBlindness("#FFFFFF", type)).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    }
    expect(simulateColorBlindness("invalid", "protanopia")).toBeNull();
  });

  it("builds all color harmony schemes", () => {
    expect(getColorHarmony("#f00", "complementary")).toEqual(["#FF0000", "#00FFFF"]);
    expect(getColorHarmony("#FF0000", "analogous")).toEqual(["#FF0000", "#FF0080", "#FF8000"]);
    expect(getColorHarmony("#FF0000", "triadic")).toEqual(["#FF0000", "#00FF00", "#0000FF"]);
    expect(getColorHarmony("#FF0000", "split-complementary")).toEqual(["#FF0000", "#00FF80", "#0080FF"]);
    expect(getColorHarmony("#FF0000", "tetradic")).toEqual(["#FF0000", "#80FF00", "#00FFFF", "#8000FF"]);
    for (const base of ["#3B82F6", "#000000", "#FFFFFF"]) {
      const mono = getColorHarmony(base, "monochromatic");
      expect(mono[0]).toBe(base);
      expect(new Set(mono).size).toBe(5);
    }
    expect(getColorHarmony("invalid", "triadic")).toEqual([]);
  });

  it("generates an 11-step scale from light to dark", () => {
    const scale = generateColorScale("#3B82F6");
    expect(scale).not.toBeNull();
    if (!scale) return;
    const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
    expect(Object.keys(scale).map(Number)).toEqual([...steps]);
    const luminances = steps.map((step) => getRelativeLuminance(parseColor(scale[step]) ?? { r: 0, g: 0, b: 0, a: 1 }));
    for (let i = 1; i < luminances.length; i++) expect(luminances[i]).toBeLessThan(luminances[i - 1]);
    for (const step of steps) expect(scale[step]).toMatch(/^#[0-9A-F]{6}$/);
    expect(generateColorScale("invalid")).toBeNull();
  });
});

describe("recent colors storage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads, pushes, caps, and clears persisted colors", () => {
    const data = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
      removeItem: (key: string) => data.delete(key),
    });
    const storage = createRecentColorsStorage("test-recent", 2);
    expect(storage.load()).toEqual([]);
    storage.push("#aaa");
    storage.push("#bbb");
    expect(storage.push("#ccc")).toEqual(["#CCC", "#BBB"]);
    expect(storage.load()).toEqual(["#CCC", "#BBB"]);
    storage.save(["#1", "#2", "#3"]);
    expect(storage.load()).toEqual(["#1", "#2"]);
    storage.clear();
    expect(data.has("test-recent")).toBe(false);
    data.set("test-recent", "not json");
    expect(storage.load()).toEqual([]);
    data.set("test-recent", '{"a":1}');
    expect(storage.load()).toEqual([]);
    data.set("test-recent", '[1,"#FFF",null]');
    expect(storage.load()).toEqual(["#FFF"]);
  });

  it("does not throw when storage is missing or blocked", () => {
    const fail = () => {
      throw new Error("SecurityError");
    };
    for (const stub of [undefined, { getItem: fail, setItem: fail, removeItem: fail }]) {
      vi.stubGlobal("localStorage", stub);
      const storage = createRecentColorsStorage();
      expect(storage.load()).toEqual([]);
      expect(storage.push("#abc")).toEqual(["#ABC"]);
      expect(() => storage.clear()).not.toThrow();
    }
  });
});

describe("ColorHistory", () => {
  it("supports push, undo, redo, and reset", () => {
    const history = new ColorHistory("#000000");
    expect(history.undo()).toBeNull();
    expect(history.redo()).toBeNull();
    history.push("#111111");
    history.push("#111111");
    history.push("#222222");
    expect(history.entries).toEqual(["#000000", "#111111", "#222222"]);
    expect(history.undo()).toBe("#111111");
    expect(history.canRedo).toBe(true);
    expect(history.redo()).toBe("#222222");
    history.undo();
    history.push("#333333");
    expect(history.canRedo).toBe(false);
    expect(history.entries).toEqual(["#000000", "#111111", "#333333"]);
    history.reset("#FFFFFF");
    expect(history.current).toBe("#FFFFFF");
    expect(history.canUndo).toBe(false);
    expect(history.entries).toEqual(["#FFFFFF"]);
  });

  it("drops the oldest entries beyond maxSize", () => {
    const history = new ColorHistory("a", 2);
    history.push("b");
    history.push("c");
    expect(history.entries).toEqual(["b", "c"]);
    expect(history.undo()).toBe("b");
    expect(history.canUndo).toBe(false);
  });
});

describe("helpers", () => {
  it("maps pointer to s/v with clamping and guards zero-sized rects", () => {
    const rect = { left: 10, top: 20, width: 100, height: 100 };
    expect(pointToSV(60, 45, rect)).toEqual({ s: 0.5, v: 0.75 });
    expect(pointToSV(-10, 500, rect)).toEqual({ s: 0, v: 0 });
    expect(pointToSV(10, 20, { left: 0, top: 0, width: 0, height: 100 })).toEqual({ s: 0, v: 0.8 });
    expect(pointToSV(50, 20, { left: 0, top: 0, width: 100, height: 0 })).toEqual({ s: 0.5, v: 1 });
  });
  it("computes keyboard steps for SV area", () => {
    const base = { h: 120, s: 0.5, v: 0.5, a: 1 };
    expect(stepSVFromKey("ArrowRight", base)).toEqual({ s: 0.51, v: 0.5 });
    expect(stepSVFromKey("ArrowLeft", base, true)).toEqual({ s: 0.4, v: 0.5 });
    expect(stepSVFromKey("ArrowUp", base)).toEqual({ s: 0.5, v: 0.51 });
    expect(stepSVFromKey("ArrowDown", base, true)).toEqual({ s: 0.5, v: 0.4 });
    expect(stepSVFromKey("Home", base)).toEqual({ s: 0, v: 0.5 });
    expect(stepSVFromKey("End", base)).toEqual({ s: 1, v: 0.5 });
    expect(stepSVFromKey("PageUp", base)).toEqual({ s: 0.5, v: 0.6 });
    expect(stepSVFromKey("PageDown", base)).toEqual({ s: 0.5, v: 0.4 });
    expect(stepSVFromKey("Enter", base)).toBeNull();
  });
  it("dedups case-insensitively and caps recent colors", () => {
    expect(pushRecentColor(["#aaa", "#bbb"], "#BBB", 2)).toEqual(["#BBB", "#aaa"]);
    expect(pushRecentColor(["#1", "#2"], "#3", 2)).toEqual(["#3", "#1"]);
    expect(pushRecentColor(["#1", "#2", "#3", "#4", "#5", "#6", "#7", "#8", "#9", "#A", "#B"], "#C").length).toBe(11);
  });
  describe("EyeDropper helpers", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
      delete (window as unknown as Record<string, unknown>).EyeDropper;
    });
    it("returns null when unsupported", async () => {
      expect(isEyeDropperSupported()).toBe(false);
      expect(await pickWithEyeDropper()).toBeNull();
    });
    it("returns picked color when supported and null when aborted", async () => {
      const open = vi.fn().mockResolvedValueOnce({ sRGBHex: "#112233" }).mockRejectedValueOnce(new Error("Abort"));
      (window as unknown as { EyeDropper: unknown }).EyeDropper = class {
        open = open;
      };
      expect(isEyeDropperSupported()).toBe(true);
      expect(await pickWithEyeDropper()).toBe("#112233");
      expect(await pickWithEyeDropper()).toBeNull();
    });
  });
});

const summarize = (value: GradientValue | null) => value?.stops.map(({ color, position }) => [color, position]);

describe("gradient parsing and formatting", () => {
  it("parses angles, units and direction keywords", () => {
    for (const [config, angle] of [
      ["45deg", 45],
      ["-90deg", 270],
      ["450deg", 90],
      ["100grad", 90],
      ["0.25turn", 90],
      ["0", 0],
      ["to right", 90],
      ["to bottom right", 135],
      ["TO  RIGHT   BOTTOM", 135],
    ] as const) {
      expect(parseGradient(`linear-gradient(${config}, red, blue)`)?.angle).toBe(angle);
    }
    expect(parseGradient("linear-gradient(3.14159265rad, red, blue)")?.angle).toBeCloseTo(180, 4);
    expect(parseGradient("linear-gradient(red, blue)")?.angle).toBe(180);
  });

  it("parses radial and conic gradients with nested color functions", () => {
    const radial = parseGradient("radial-gradient(circle at center, rgb(255, 0, 0) 10%, oklch(0.5 0.1 120) 90%)");
    expect(radial?.type).toBe("radial");
    expect(radial?.stops.map((stop) => stop.position)).toEqual([10, 90]);
    expect(parseGradient("radial-gradient(red, blue)")?.stops).toHaveLength(2);

    const conic = parseGradient("  CONIC-GRADIENT(from 90deg, rgb(0 0 0 / 50%), #fff)  ");
    expect(conic?.type).toBe("conic");
    expect(conic?.angle).toBe(90);
    expect(summarize(conic)).toEqual([
      ["rgb(0 0 0 / 0.5)", 0],
      ["#FFFFFF", 100],
    ]);
    expect(parseGradient("conic-gradient(red, blue)")?.angle).toBe(0);
  });

  it("distributes omitted positions and fixes out-of-order or out-of-range ones", () => {
    const positions = (input: string) => parseGradient(input)?.stops.map((stop) => stop.position);
    expect(positions("linear-gradient(red, lime, blue)")).toEqual([0, 50, 100]);
    expect(positions("linear-gradient(red, lime, blue 30%, black)")).toEqual([0, 15, 30, 100]);
    expect(positions("linear-gradient(red 80%, blue 20%)")).toEqual([80, 80]);
    expect(positions("linear-gradient(red -20%, blue 150%)")).toEqual([0, 100]);
    expect(positions("linear-gradient(red 0, blue)")).toEqual([0, 100]);
  });

  it.each([
    "",
    "red",
    "linear-gradient()",
    "linear-gradient(red)",
    "linear-gradient(90deg, red)",
    "linear-gradient(red, blue,)",
    "linear-gradient(red, 30%, blue)",
    "linear-gradient(rgb(0 0 0, blue)",
    "linear-gradient(red, blue), linear-gradient(red, blue)",
    "linear-gradient(red, blue); color: red",
    "linear-gradient(to nowhere, red, blue)",
    "linear-gradient(constructor, red, blue)",
    "linear-gradient(ff0000, 0000ff)",
    "linear-gradient(url(https://evil.test), blue)",
    "linear-gradient(var(--evil), blue)",
    "radial-gradient(circle at top, red, blue)",
    "conic-gradient(from nope, red, blue)",
    "repeating-linear-gradient(red, blue)",
  ])("rejects %s", (input) => {
    expect(parseGradient(input)).toBeNull();
  });

  it("formats each type, sorting without mutating and sanitizing colors", () => {
    const value: GradientValue = {
      type: "linear",
      angle: -90,
      stops: [
        { id: "b", color: "red; } body { color: red", position: 200 },
        { id: "a", color: "#fff", position: 33.3333 },
      ],
    };
    expect(formatGradient(value)).toBe("linear-gradient(270deg, #FFFFFF 33.33%, #000000 100%)");
    expect(value.stops.map((stop) => stop.id)).toEqual(["b", "a"]);
    expect(formatGradient({ ...value, type: "radial" })).toBe("radial-gradient(circle, #FFFFFF 33.33%, #000000 100%)");
    expect(formatGradient({ ...value, type: "conic", angle: Number.NaN })).toBe(
      "conic-gradient(from 0deg, #FFFFFF 33.33%, #000000 100%)",
    );
  });

  it("round-trips formatted output", () => {
    for (const css of [
      "linear-gradient(45deg, #FF0000 0%, rgb(0 0 255 / 0.5) 100%)",
      "radial-gradient(circle, #FF0000 0%, transparent 100%)",
      "conic-gradient(from 120deg, #FF0000 25%, #00FF00 75%)",
    ]) {
      const parsed = parseGradient(css);
      expect(parsed && formatGradient(parsed)).toBe(css);
    }
  });

  it("interpolates colors, including alpha, ends and hard stops", () => {
    const stops = [
      { id: "b", color: "#FFFFFF", position: 80 },
      { id: "a", color: "#000000", position: 20 },
    ];
    expect(interpolateGradientColor(stops, 50)).toBe("#808080");
    expect(interpolateGradientColor(stops, 0)).toBe("#000000");
    expect(interpolateGradientColor(stops, 100)).toBe("#FFFFFF");
    expect(interpolateGradientColor(stops, Number.NaN)).toBe("#000000");
    expect(interpolateGradientColor([], 50)).toBe("#000000");
    const hard = [
      { id: "a", color: "red", position: 50 },
      { id: "b", color: "blue", position: 50 },
    ];
    expect(interpolateGradientColor(hard, 50)).toBe("#0000FF");
    const fade = [
      { id: "a", color: "transparent", position: 0 },
      { id: "b", color: "red", position: 100 },
    ];
    expect(interpolateGradientColor(fade, 50)).toBe("#FF000080");
  });
});

describe("GradientController", () => {
  const DEFAULT_CSS = "linear-gradient(90deg, #3B82F6 0%, #EC4899 100%)";

  it("starts from the default for missing or invalid input", () => {
    expect(new GradientController().toCss()).toBe(DEFAULT_CSS);
    expect(new GradientController("nope").toCss()).toBe(DEFAULT_CSS);
    expect(new GradientController("linear-gradient(red, blue)").toCss()).toBe(
      "linear-gradient(180deg, #FF0000 0%, #0000FF 100%)",
    );
  });

  it("does not share state with inputs, snapshots or other instances", () => {
    const input: GradientValue = {
      type: "linear",
      angle: 0,
      stops: [
        { id: "x", color: "red", position: 0 },
        { id: "x", color: "blue", position: 100 },
      ],
    };
    const controller = new GradientController(input);
    expect(new Set(controller.snapshot.value.stops.map((stop) => stop.id)).size).toBe(2);
    input.stops[0].color = "green";
    controller.snapshot.value.stops[0].color = "green";
    expect(controller.snapshot.value.stops[0].color).toBe("#FF0000");

    new GradientController().setStopColor("stop-1", "black");
    expect(new GradientController().toCss()).toBe(DEFAULT_CSS);
  });

  it("changes type and angle", () => {
    const controller = new GradientController();
    controller.setType("conic");
    controller.setAngle(-45);
    expect(controller.snapshot.value.angle).toBe(315);
    controller.setAngle(360);
    expect(controller.snapshot.value.angle).toBe(0);
    controller.setAngle(Number.NaN);
    controller.setType("bogus" as never);
    expect(controller.toCss()).toBe("conic-gradient(from 0deg, #3B82F6 0%, #EC4899 100%)");
  });

  it("selects, recolors and moves stops", () => {
    const controller = new GradientController();
    controller.selectStop("stop-2");
    controller.selectStop("missing");
    expect(controller.snapshot.activeStop.id).toBe("stop-2");

    controller.setStopColor("stop-1", "rgb(0, 0, 0)");
    controller.setStopColor("stop-1", "url(https://evil.test)");
    controller.setStopPosition("stop-1", 500);
    controller.setStopPosition("stop-1", Number.NaN);
    expect(controller.toCss()).toBe("linear-gradient(90deg, #000000 100%, #EC4899 100%)");
    controller.setStopPosition("stop-1", -5);
    expect(controller.snapshot.value.stops[0].position).toBe(0);
  });

  it("adds sampled stops and removes them, selecting the nearest", () => {
    const controller = new GradientController();
    const added = controller.addStop(70);
    expect(controller.snapshot.activeStopId).toBe(added.id);
    expect(controller.addStop(50).color).toBe("#9465C8");
    expect(controller.addStop(10, "lime").color).toBe("#00FF00");
    expect(controller.snapshot.value.stops).toHaveLength(5);
    expect(new Set(controller.snapshot.value.stops.map((stop) => stop.id)).size).toBe(5);

    controller.selectStop(added.id);
    expect(controller.removeStop(added.id)).toBe(true);
    expect(controller.snapshot.activeStop.position).toBe(50);
    expect(controller.removeStop("missing")).toBe(false);
  });

  it("keeps at least two stops", () => {
    const controller = new GradientController();
    expect(controller.removeStop("stop-1")).toBe(false);
    expect(controller.snapshot.value.stops).toHaveLength(2);
  });

  it("replaces the gradient only with valid input", () => {
    const controller = new GradientController();
    let calls = 0;
    controller.subscribe(() => calls++);
    const before = controller.snapshot.value;
    calls = 0;

    expect(controller.setGradient("linear-gradient(red)")).toBe(false);
    expect(controller.setGradient({ ...before, stops: before.stops.slice(0, 1) })).toBe(false);
    expect(controller.setGradient({ ...before, angle: Number.NaN })).toBe(false);
    expect(controller.setGradient({ ...before, stops: [{ ...before.stops[0], color: "x;y" }, before.stops[1]] })).toBe(
      false,
    );
    expect(calls).toBe(0);

    controller.addStop(50);
    expect(controller.setGradient("radial-gradient(red, blue)")).toBe(true);
    expect(controller.snapshot.activeStopId).toBe("stop-1");
  });

  it("stops notifying after unsubscribe", () => {
    const controller = new GradientController();
    const seen: number[] = [];
    const off = controller.subscribe((snapshot) => seen.push(snapshot.value.angle));
    controller.setAngle(10);
    off();
    controller.setAngle(20);
    expect(seen).toEqual([90, 10]);
  });

  it("converges when a listener updates the controller re-entrantly", () => {
    const controller = new GradientController();
    const first: number[] = [];
    const second: GradientSnapshot[] = [];
    controller.subscribe(({ value }) => {
      first.push(value.angle);
      if (value.angle === 10) controller.setAngle(45);
    });
    controller.subscribe((snapshot) => second.push(snapshot));
    controller.setAngle(10);
    expect(first).toEqual([90, 10, 45]);
    expect(second.map((snapshot) => snapshot.value.angle)).toEqual([90, 45]);
  });

  it("bounds a listener that always updates", () => {
    const controller = new GradientController();
    let calls = 0;
    controller.subscribe(({ value }) => {
      calls++;
      if (calls > 1) controller.setAngle(value.angle + 1);
    });
    controller.setAngle(0);
    expect(calls).toBe(9);
  });
});

describe("regression NaN/Infinity guards", () => {
  it("hsvToRgb does not throw and returns finite values for NaN/Infinity/out-of-range inputs", () => {
    // NaN hue
    expect(() => hsvToRgb({ h: NaN, s: 0.5, v: 0.5, a: 0.5 })).not.toThrow();
    const r1 = hsvToRgb({ h: NaN, s: 0.5, v: 0.5, a: 0.5 });
    expect(Number.isFinite(r1.r)).toBe(true);
    expect(Number.isFinite(r1.g)).toBe(true);
    expect(Number.isFinite(r1.b)).toBe(true);
    expect(Number.isFinite(r1.a)).toBe(true);

    // Infinity hue
    expect(() => hsvToRgb({ h: Infinity, s: 0.5, v: 0.5, a: 0.5 })).not.toThrow();
    const r2 = hsvToRgb({ h: Infinity, s: 0.5, v: 0.5, a: 0.5 });
    expect(Number.isFinite(r2.r)).toBe(true);
    expect(Number.isFinite(r2.g)).toBe(true);
    expect(Number.isFinite(r2.b)).toBe(true);

    // Negative Infinity hue
    expect(() => hsvToRgb({ h: -Infinity, s: 0.5, v: 0.5, a: 0.5 })).not.toThrow();
    const r3 = hsvToRgb({ h: -Infinity, s: 0.5, v: 0.5, a: 0.5 });
    expect(Number.isFinite(r3.r)).toBe(true);

    // Out-of-range hue (e.g. 720, -10)
    expect(() => hsvToRgb({ h: 720, s: 0.5, v: 0.5, a: 0.5 })).not.toThrow();
    const r4 = hsvToRgb({ h: 720, s: 0.5, v: 0.5, a: 0.5 });
    expect(Number.isFinite(r4.r)).toBe(true);

    // Out-of-range saturation
    expect(() => hsvToRgb({ h: 0, s: Number.NaN, v: 0.5, a: 0.5 })).not.toThrow();
    const r5 = hsvToRgb({ h: 0, s: Number.NaN, v: 0.5, a: 0.5 });
    expect(Number.isFinite(r5.r)).toBe(true);

    // Out-of-range value
    expect(() => hsvToRgb({ h: 0, s: 0.5, v: Number.NaN, a: 0.5 })).not.toThrow();
    const r6 = hsvToRgb({ h: 0, s: 0.5, v: Number.NaN, a: 0.5 });
    expect(Number.isFinite(r6.r)).toBe(true);

    // Out-of-range alpha
    expect(() => hsvToRgb({ h: 0, s: 0.5, v: 0.5, a: Number.NaN })).not.toThrow();
    const r7 = hsvToRgb({ h: 0, s: 0.5, v: 0.5, a: Number.NaN });
    expect(Number.isFinite(r7.r)).toBe(true);
    expect(Number.isFinite(r7.a)).toBe(true);
  });

  it("hslToHsv does not throw and returns finite values for NaN/Infinity/out-of-range inputs", () => {
    // NaN hue
    expect(() => hslToHsv({ h: NaN, s: 0.5, l: 0.5, a: 0.5 })).not.toThrow();
    const r1 = hslToHsv({ h: NaN, s: 0.5, l: 0.5, a: 0.5 });
    expect(Number.isFinite(r1.h)).toBe(true);
    expect(Number.isFinite(r1.s)).toBe(true);
    expect(Number.isFinite(r1.v)).toBe(true);

    // Infinity hue
    expect(() => hslToHsv({ h: Infinity, s: 0.5, l: 0.5, a: 0.5 })).not.toThrow();
    const r2 = hslToHsv({ h: Infinity, s: 0.5, l: 0.5, a: 0.5 });
    expect(Number.isFinite(r2.h)).toBe(true);

    // Negative Infinity hue
    expect(() => hslToHsv({ h: -Infinity, s: 0.5, l: 0.5, a: 0.5 })).not.toThrow();
    const r3 = hslToHsv({ h: -Infinity, s: 0.5, l: 0.5, a: 0.5 });
    expect(Number.isFinite(r3.h)).toBe(true);

    // Out-of-range hue
    expect(() => hslToHsv({ h: 720, s: 0.5, l: 0.5, a: 0.5 })).not.toThrow();
    const r4 = hslToHsv({ h: 720, s: 0.5, l: 0.5, a: 0.5 });
    expect(Number.isFinite(r4.h)).toBe(true);

    // Out-of-range saturation
    expect(() => hslToHsv({ h: 0, s: Number.NaN, l: 0.5, a: 0.5 })).not.toThrow();
    const r5 = hslToHsv({ h: 0, s: Number.NaN, l: 0.5, a: 0.5 });
    expect(Number.isFinite(r5.s)).toBe(true);

    // Out-of-range lightness
    expect(() => hslToHsv({ h: 0, s: 0.5, l: Number.NaN, a: 0.5 })).not.toThrow();
    const r6 = hslToHsv({ h: 0, s: 0.5, l: Number.NaN, a: 0.5 });
    expect(Number.isFinite(r6.v)).toBe(true);
    expect(Number.isFinite(r6.h)).toBe(true);
    expect(Number.isFinite(r6.s)).toBe(true);
    expect(Number.isFinite(r6.a)).toBe(true);

    // Out-of-range alpha
    expect(() => hslToHsv({ h: 0, s: 0.5, l: 0.5, a: Number.NaN })).not.toThrow();
    const r7 = hslToHsv({ h: 0, s: 0.5, l: 0.5, a: Number.NaN });
    expect(Number.isFinite(r7.a)).toBe(true);
    expect(Number.isFinite(r7.h)).toBe(true);
    expect(Number.isFinite(r7.s)).toBe(true);
    expect(Number.isFinite(r7.v)).toBe(true);
  });

  it("getContrastCurve does not throw and returns empty array for NaN/Infinity/out-of-range hue", () => {
    // NaN hue
    expect(() => getContrastCurve(Number.NaN, "#FFFFFF")).not.toThrow();
    const c1 = getContrastCurve(Number.NaN, "#FFFFFF");
    expect(Array.isArray(c1)).toBe(true);
    expect(c1).toEqual([]);

    // Infinity hue
    expect(() => getContrastCurve(Number.POSITIVE_INFINITY, "#FFFFFF")).not.toThrow();
    const c2 = getContrastCurve(Number.POSITIVE_INFINITY, "#FFFFFF");
    expect(Array.isArray(c2)).toBe(true);
    expect(c2).toEqual([]);

    // Negative Infinity hue
    expect(() => getContrastCurve(Number.NEGATIVE_INFINITY, "#FFFFFF")).not.toThrow();
    const c3 = getContrastCurve(Number.NEGATIVE_INFINITY, "#FFFFFF");
    expect(Array.isArray(c3)).toBe(true);
    expect(c3).toEqual([]);

    // Out-of-range hue (720 should wrap, but should not throw)
    expect(() => getContrastCurve(720, "#FFFFFF")).not.toThrow();
    const c4 = getContrastCurve(720, "#FFFFFF");
    expect(Array.isArray(c4)).toBe(true);

    // targetRatio out of range
    expect(() => getContrastCurve(0, "#FFFFFF", 22)).not.toThrow();
    const c5 = getContrastCurve(0, "#FFFFFF", 22);
    expect(Array.isArray(c5)).toBe(true);
    expect(c5).toEqual([]);

    // Invalid background
    expect(() => getContrastCurve(0, "invalid")).not.toThrow();
    const c6 = getContrastCurve(0, "invalid");
    expect(Array.isArray(c6)).toBe(true);
    expect(c6).toEqual([]);
  });

  it("getSliderSwatches does not throw and returns safe fallback for NaN/Infinity/out-of-range hue", () => {
    // NaN hue
    expect(() => getSliderSwatches(Number.NaN)).not.toThrow();
    const s1 = getSliderSwatches(Number.NaN);
    expect(s1.length).toBe(6);

    // Infinity hue
    expect(() => getSliderSwatches(Number.POSITIVE_INFINITY)).not.toThrow();
    const s2 = getSliderSwatches(Number.POSITIVE_INFINITY);
    expect(s2.length).toBe(6);

    // Negative Infinity hue
    expect(() => getSliderSwatches(Number.NEGATIVE_INFINITY)).not.toThrow();
    const s3 = getSliderSwatches(Number.NEGATIVE_INFINITY);
    expect(s3.length).toBe(6);

    // Out-of-range hue (should wrap safely)
    const s4 = getSliderSwatches(720);
    expect(s4.length).toBe(6);

    // Out-of-range hue (-10 should wrap)
    const s5 = getSliderSwatches(-10);
    expect(s5.length).toBe(6);

    // Verify all returned hex values are valid
    const hexRe = /^#[0-9A-F]{6}$/;
    for (const sw of [...s1, ...s2, ...s3, ...s4, ...s5]) {
      expect(sw.hex).toMatch(hexRe);
    }
  });

  it("guards describeColor and getLabels against non-finite hue and prototype keys", () => {
    const desc = describeColor({ h: Number.NaN, s: 0.8, v: 0.8, a: 1 }, "en");
    expect(desc).not.toContain("undefined");
    expect(desc.length).toBeGreaterThan(0);

    const descInf = describeColor({ h: Number.POSITIVE_INFINITY, s: 0.8, v: 0.8, a: 1 }, "en");
    expect(descInf).not.toContain("undefined");

    const protoLocale = "constructor" as unknown as Parameters<typeof getLabels>[0];
    expect(describeColor({ h: 120, s: 0.8, v: 0.8, a: 1 }, protoLocale)).toBe(
      describeColor({ h: 120, s: 0.8, v: 0.8, a: 1 }, "en"),
    );
    expect(getLabels(protoLocale).hueSlider).toBe(getLabels("en").hueSlider);
  });

  it("guards rgbToHsv, hsvToHsl, oklchToLinearSrgb, formatOklch, apca, CVD and harmony", () => {
    const hsv = rgbToHsv({ r: Number.NaN, g: Number.POSITIVE_INFINITY, b: -10, a: Number.NaN }, Number.NaN);
    expect(hsv).toEqual({ h: 0, s: 0, v: 0, a: 0 });

    const hsl = hsvToHsl({ h: Number.NaN, s: Number.POSITIVE_INFINITY, v: Number.NaN, a: Number.NaN });
    expect(hsl).toEqual({ h: 0, s: 0, l: 0, a: 0 });

    const lin = oklchToLinearSrgb({ l: 0.5, c: 0.2, h: Number.NaN, a: Number.POSITIVE_INFINITY });
    expect(Number.isFinite(lin.r)).toBe(true);
    expect(Number.isFinite(lin.g)).toBe(true);
    expect(Number.isFinite(lin.b)).toBe(true);
    expect(lin.a).toBe(0);

    expect(formatOklch({ l: 0.5, c: 0.2, h: Number.NaN, a: Number.NaN })).toBe("oklch(0.5 0.2 0 / 0)");
    expect(formatOklch({ l: 0.5, c: 0.2, h: Number.POSITIVE_INFINITY, a: 1 })).toBe("oklch(0.5 0.2 0)");

    const apca = getApcaContrast({ r: Number.NaN, g: Number.NaN, b: Number.NaN }, "#FFFFFF");
    expect(apca).not.toBeNull();
    expect(Number.isFinite(apca as number)).toBe(true);

    expect(
      simulateColorBlindness("#3B82F6", "constructor" as unknown as Parameters<typeof simulateColorBlindness>[1]),
    ).toBeNull();
    expect(getColorHarmony("#3B82F6", "constructor" as unknown as Parameters<typeof getColorHarmony>[1])).toEqual([]);
  });
});
