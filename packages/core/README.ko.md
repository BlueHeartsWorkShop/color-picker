[English](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/packages/core/README.md) | **한국어**

# @blueheartsworkshop/color-picker-core

[![npm](https://img.shields.io/npm/v/@blueheartsworkshop/color-picker-core?label=npm)](https://www.npmjs.com/package/@blueheartsworkshop/color-picker-core)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/LICENSE)

의존성이 전혀 없는 프레임워크 독립형 컬러 피커 로직입니다.

- **CSS Color 4 및 와이드 감마**: 148개의 CSS 이름 색상(`CSS_NAMED_COLORS`), 공백 구분 구문, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`, `color(display-p3 ...)`(`DisplayP3a`, `formatDisplayP3`, `parseDisplayP3`, `isInSrgbGamut`, `isInDisplayP3Gamut`, `parseColorToOklch`), `transparent`, 그리고 CSS 새니타이저 `toSafeCssColor`.
- **상태 및 히스토리**: `ColorController`(클램프되지 않은 OKLCH 보존, `setOklch`, `ColorSnapshot`의 `p3`/`p3String`/`inSrgbGamut`, 재진입 구독자 가드), `createRecentColorsStorage`, `ColorHistory`.
- **그라디언트**: `GradientController`(`linear`, `radial`, `conic`), `parseGradient`, `formatGradient`, `interpolateGradientColor`.
- **접근성 및 분석**: WCAG 2.1(`getContrastRatio`, `getContrastReport`, `getContrastColor`), APCA(`getApcaContrast`, `getApcaReport`), 대비 곡선(`getContrastCurve`, `contrastCurveToSvgPath`), `findNearestAccessibleColor`, 색각 이상(CVD) 시뮬레이션(`simulateColorBlindness`), 색상 조화(`getColorHarmony`), OKLCH 50–950 톤 스케일(`generateColorScale`).
- **i18n 및 RTL**: `getLabels`, `describeColor`, `getLocaleDirection`과 9개의 내장 로케일(`en`, `ko`, `ja`, `zh`, `ar`(자동 RTL), `es`, `fr`, `de`, `pt`).
- **레이아웃, 팔레트 및 헬퍼**: 4방향 `computePopoverPosition`, CSS Anchor Positioning 헬퍼(`supportsCssAnchorPositioning`, `getPopoverAnchorPositionArea`, `getPopoverAnchorStyles`), 휠/SV/채널 키보드 헬퍼, 팔레트, EyeDropper, 그리고 공용 독립형 `@layer color-picker` `styles.css`.

문서, 라이브 플레이그라운드 및 Storybook: https://blueheartsworkshop.github.io/color-picker/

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
