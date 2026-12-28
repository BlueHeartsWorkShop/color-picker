# color-picker

[![npm](https://img.shields.io/npm/v/@blueheartsworkshop/color-picker-core?label=npm)](https://www.npmjs.com/package/@blueheartsworkshop/color-picker-core)
[![npm downloads](https://img.shields.io/npm/dm/@blueheartsworkshop/color-picker-core?label=downloads)](https://www.npmjs.com/package/@blueheartsworkshop/color-picker-core)
[![CI](https://github.com/BlueHeartsWorkShop/color-picker/actions/workflows/ci.yml/badge.svg)](https://github.com/BlueHeartsWorkShop/color-picker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/LICENSE)

[English](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/README.md) · [문서 & 플레이그라운드](https://blueheartsworkshop.github.io/color-picker/?lang=ko) · Storybook: [React](https://blueheartsworkshop.github.io/color-picker/storybook/react/) · [Vue](https://blueheartsworkshop.github.io/color-picker/storybook/vue/) · [Svelte](https://blueheartsworkshop.github.io/color-picker/storybook/svelte/)

프레임워크 무관한 단일 코어 위에 **React**, **Vue 3**, **Svelte**, **Web Components** 얇은 래퍼를 올린 [shadcn/ui](https://ui.shadcn.com) 스타일 컬러 피커입니다.

| 패키지                                                                                                                    | 설명                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@blueheartsworkshop/color-picker-core`](https://github.com/BlueHeartsWorkShop/color-picker/tree/main/packages/core)     | CSS Color 4(148개 named colors, `hwb`, `lab`, `lch`, `oklab`, `oklch`, `color(display-p3 ...)`), `ColorController`, `GradientController`, WCAG/APCA 대비, CVD, 하모니, 50–950 스케일, 9개 로케일·RTL |
| [`@blueheartsworkshop/color-picker-react`](https://github.com/BlueHeartsWorkShop/color-picker/tree/main/packages/react)   | React용 shadcn/ui 스타일 20종 컴포넌트 (peer: React 18 / 19)                                                                                                                                         |
| [`@blueheartsworkshop/color-picker-vue`](https://github.com/BlueHeartsWorkShop/color-picker/tree/main/packages/vue)       | Vue 3용 shadcn/ui 스타일 20종 컴포넌트 (peer: Vue ^3.4)                                                                                                                                              |
| [`@blueheartsworkshop/color-picker-svelte`](https://github.com/BlueHeartsWorkShop/color-picker/tree/main/packages/svelte) | Svelte용 shadcn/ui 스타일 20종 컴포넌트 (peer: Svelte 4 / 5)                                                                                                                                         |
| [`@blueheartsworkshop/color-picker-wc`](https://github.com/BlueHeartsWorkShop/color-picker/tree/main/packages/wc)         | Shadow DOM·`::part(...)` 훅을 갖춘 Form-Associated Web Components 3종 (`<cp-color-picker>`, `<cp-color-input>`, `<cp-gradient-picker>`)                                                              |

## 컴포넌트

3개 프레임워크 패키지(`react`, `vue`, `svelte`) 모두 **20종 컴포넌트**를 동일하게 제공합니다:

- **프리셋 (7종)**: `ColorPicker` (`compareColor`, `showContrastCurve`, `contrastAlgorithm` 지원), `ChromeColorPicker` (`HEX ↔ RGB ↔ HSL ↔ OKLCH`), `WheelColorPicker` (Hue 휠 + 2D SV 영역), `CompactColorPicker`, `CircleColorPicker`, `SwatchesColorPicker`, `SliderColorPicker`
- **그라디언트 (1종)**: `GradientColorPicker` (드래그 가능한 스톱을 갖춘 Linear / Radial / Conic CSS 그라디언트 편집기)
- **컴파운드 / 헤드리스 (2종)**: `ColorPickerRoot` (`unstyled` 모드) 및 `ColorPickerChannelSlider` (`hue`, `alpha`, `red`, `green`, `blue`, `lightness`, `chroma`) + 컨텍스트 훅 (`useColorPickerContext` / `getColorPickerContext`)
- **폼·트리거 (2종)**: `ColorInput` (기본 `variant="chrome"`, `name`, `readOnly`, `required`, `invalid`, `aria-describedby`, ref 전달, `<form>` 리셋, `copyable`, `clearable`, `allowEmpty`, SSR 안전 ID), `ColorPickerPopover` (4방향 `top`/`bottom`/`left`/`right` 자동 플립/클램프, `sideOffset`, `collisionPadding`, `ResizeObserver`, 네이티브 CSS Anchor Positioning + JS 폴백)
- **프리미티브 (8종)**: `ColorArea` (선택적 WCAG AA/AAA `showContrastCurve`), `HueSlider`, `AlphaSlider`, `ColorWheel`, `ColorSwatch`, `SwatchGrid`, `ColorFormatInput`, `ContrastBadge` (WCAG/APCA + 자동 수정)

Web Components 패키지(`@blueheartsworkshop/color-picker-wc`)는 **Form-Associated Custom Elements 3종**(`<cp-color-picker>`, `<cp-color-input>`, `<cp-gradient-picker>`)과 SSR 안전한 `registerColorPickerElements`를 제공합니다.

CSS Color 4 파싱(`hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`, 공백 구분 구문, 148개 named colors), 광색역 `color(display-p3 ...)`(`outputFormat="p3"`, `ColorController`의 비클램핑 OKLCH 보존), 전체 `ColorSnapshot`(`p3`, `p3String`, `inSrgbGamut` 포함)을 전달하는 `onChangeEnd` 콜백, 안전한 CSS 색상 정규화(`toSafeCssColor`), 실시간 **WCAG 2.1 & APCA 대비**·커브 오버레이·`findNearestAccessibleColor` 자동 수정, 색상 분석 유틸리티(CVD 시뮬레이션, 하모니, OKLCH 50–950 톤 스케일, `createRecentColorsStorage`, `ColorHistory`), **9개 내장 로케일**(`en`, `ko`, `ja`, `zh`, 아랍어 자동 **RTL** `ar`, `es`, `fr`, `de`, `pt`)과 `dir`/`labels` 오버라이드를 지원합니다. 접근성으로는 Hue/Alpha/Wheel 슬라이더의 단위 형식 `aria-valuetext`(`°`, `%`), `ColorInput`의 `aria-live="polite"` 복사 확인, 대비·최근 색상·스와치 그룹의 `role="group"` 라벨, Windows 강제 색상 모드(`forced-colors: active`) 지원, `pointer: coarse` ≥24px 터치 타깃을 갖췄습니다.

## 빠른 시작

[shadcn CLI](https://ui.shadcn.com/docs/cli)로 React 컴포넌트를 설치할 수 있습니다:

```sh
npx shadcn@latest add https://blueheartsworkshop.github.io/color-picker/r/color-picker.json
```

또는 패키지를 직접 설치하세요. 모든 패키지는 자체 완결형 `styles.css`를 포함하며 shadcn/ui CSS 변수(`--popover`, `--background`, `--border`, `--input`, `--ring`, `--radius`)를 자동으로 이어받습니다. Tailwind `@source` 설정 없이도 바로 동작합니다.

```sh
pnpm add @blueheartsworkshop/color-picker-react   # 또는 -vue / -svelte / -wc
pnpm add @blueheartsworkshop/color-picker-core    # 로직 전용
```

```tsx
// React
import "@blueheartsworkshop/color-picker-react/styles.css";
import { ColorPicker } from "@blueheartsworkshop/color-picker-react";

<ColorPicker
  value={color}
  onChange={setColor}
  enableAlpha
  theme="ocean"
  locale="ko"
  recentColors={recent}
  onRecentColorsChange={setRecent}
/>;
```

```vue
<!-- Vue 3 -->
<script setup lang="ts">
import "@blueheartsworkshop/color-picker-vue/styles.css";
import { ColorPicker } from "@blueheartsworkshop/color-picker-vue";
</script>

<ColorPicker v-model="color" enable-alpha theme="ocean" locale="ko" v-model:recent-colors="recent" />
```

```svelte
<!-- Svelte -->
<script lang="ts">
  import "@blueheartsworkshop/color-picker-svelte/styles.css";
  import { ColorPicker } from "@blueheartsworkshop/color-picker-svelte";
</script>

<ColorPicker bind:value={color} enableAlpha theme="ocean" locale="ko" bind:recentColors={recent} />
```

## 문서

- [API 레퍼런스](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/docs/api.ko.md) ([English](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/docs/api.md))
- [테마 및 다크 모드](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/docs/theming.ko.md) ([English](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/docs/theming.md))
- [릴리스 가이드](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/docs/releasing.ko.md) ([English](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/docs/releasing.md))
- [변경 이력](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/CHANGELOG.ko.md) ([English](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/CHANGELOG.md))

## 개발

```sh
pnpm install
pnpm lint               # Biome (에러 0, 경고 0)
pnpm build              # 패키지 5종 + styles.css 빌드
pnpm typecheck          # 전체 타입체크
pnpm test:coverage      # Core + React + Vue + Svelte + WC + axe-core
pnpm test:bdd           # vitest-cucumber BDD 명세 (packages/core)
pnpm test:mutation      # Stryker 뮤테이션 테스트 (유닛)
pnpm test:mutation:bdd  # Stryker 뮤테이션 테스트 (BDD)
pnpm test:browser       # Playwright 실제 브라우저 검사
pnpm build:registry     # shadcn CLI 레지스트리 생성 (apps/site/public/r/*.json)
pnpm check:packages     # publint --strict + attw --profile esm-only
pnpm storybook          # React Storybook (:6006, Vue: storybook-vue, Svelte: storybook-svelte)
pnpm dev                # 인터랙티브 문서 & 플레이그라운드
```

## 엔지니어링 노트

설계 배경과 핵심 아키텍처 트레이드오프는 기술 블로그에서 자세히 다룹니다:

- [같은 밝기라는데 노랑은 눈부시고 파랑은 어두운 이유 — OKLCH 컬러 피커 만들기](https://blueheartsworkshop.github.io/notes/color-picker-oklch.html)

## 라이선스

[MIT](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/LICENSE)
