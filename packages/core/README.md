**English** | [한국어](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/packages/core/README.ko.md)

# @blueheartsworkshop/color-picker-core

[![npm](https://img.shields.io/npm/v/@blueheartsworkshop/color-picker-core?label=npm)](https://www.npmjs.com/package/@blueheartsworkshop/color-picker-core)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/LICENSE)

Framework-agnostic color picker logic with zero dependencies:

- **CSS Color 4 & Wide-Gamut**: 148 CSS named colors (`CSS_NAMED_COLORS`), space-separated syntax, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`, `color(display-p3 ...)` (`DisplayP3a`, `formatDisplayP3`, `parseDisplayP3`, `isInSrgbGamut`, `isInDisplayP3Gamut`, `parseColorToOklch`), `transparent`, and `toSafeCssColor` CSS sanitizer.
- **State & History**: `ColorController` (unclamped OKLCH preservation, `setOklch`, `p3`/`p3String`/`inSrgbGamut` on `ColorSnapshot`, re-entrant subscriber guard), `createRecentColorsStorage`, and `ColorHistory`.
- **Gradients**: `GradientController` (`linear`, `radial`, `conic`), `parseGradient`, `formatGradient`, and `interpolateGradientColor`.
- **Accessibility & Analysis**: WCAG 2.1 (`getContrastRatio`, `getContrastReport`, `getContrastColor`), APCA (`getApcaContrast`, `getApcaReport`), contrast curves (`getContrastCurve`, `contrastCurveToSvgPath`), `findNearestAccessibleColor`, CVD simulation (`simulateColorBlindness`), color harmonies (`getColorHarmony`), and OKLCH 50–950 tonal scale (`generateColorScale`).
- **i18n & RTL**: `getLabels`, `describeColor`, `getLocaleDirection` with 9 built-in locales (`en`, `ko`, `ja`, `zh`, `ar` auto-RTL, `es`, `fr`, `de`, `pt`).
- **Layout, Palettes & Helpers**: 4-direction `computePopoverPosition`, CSS Anchor Positioning helpers (`supportsCssAnchorPositioning`, `getPopoverAnchorPositionArea`, `getPopoverAnchorStyles`), wheel/SV/channel keyboard helpers, palettes, EyeDropper, and shared self-contained `@layer color-picker` `styles.css`.

Docs, live playground and Storybook: https://blueheartsworkshop.github.io/color-picker/

```sh
pnpm add @blueheartsworkshop/color-picker-core
```

```ts
import "@blueheartsworkshop/color-picker-core/styles.css";
import {
  ColorController,
  findNearestAccessibleColor,
  generateColorScale,
  getApcaReport,
  getColorHarmony,
  getContrastReport,
  getLabels,
  getLocaleDirection,
  GradientController,
  simulateColorBlindness,
} from "@blueheartsworkshop/color-picker-core";

const c = new ColorController("oklch(0.65 0.25 145)");
c.subscribe((s) => console.log(s.hex, s.oklchString, s.p3String, s.inSrgbGamut));
getContrastReport("#336699", "#FFFFFF");
getApcaReport("#336699", "#FFFFFF");
findNearestAccessibleColor("#999999", "#FFFFFF", 4.5);
simulateColorBlindness("#3B82F6", "deuteranopia");
getColorHarmony("#3B82F6", "triadic");
generateColorScale("#3B82F6");
getLabels("ar");
getLocaleDirection("ar"); // "rtl"

const g = new GradientController("linear-gradient(90deg, #3B82F6 0%, #EC4899 100%)");
console.log(g.toCss());
```

MIT
