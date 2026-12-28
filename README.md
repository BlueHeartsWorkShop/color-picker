# color-picker

[![npm](https://img.shields.io/npm/v/@blueheartsworkshop/color-picker-core?label=npm)](https://www.npmjs.com/package/@blueheartsworkshop/color-picker-core)
[![npm downloads](https://img.shields.io/npm/dm/@blueheartsworkshop/color-picker-core?label=downloads)](https://www.npmjs.com/package/@blueheartsworkshop/color-picker-core)
[![CI](https://github.com/BlueHeartsWorkShop/color-picker/actions/workflows/ci.yml/badge.svg)](https://github.com/BlueHeartsWorkShop/color-picker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/LICENSE)

[한국어](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/README.ko.md) · [Docs & Playground](https://blueheartsworkshop.github.io/color-picker/) · Storybook: [React](https://blueheartsworkshop.github.io/color-picker/storybook/react/) · [Vue](https://blueheartsworkshop.github.io/color-picker/storybook/vue/) · [Svelte](https://blueheartsworkshop.github.io/color-picker/storybook/svelte/)

A [shadcn/ui](https://ui.shadcn.com)-style color picker built on a single framework-agnostic core, with thin wrappers for **React**, **Vue 3**, **Svelte**, and **Web Components**.

| Package                                                                                                                   | Description                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@blueheartsworkshop/color-picker-core`](https://github.com/BlueHeartsWorkShop/color-picker/tree/main/packages/core)     | CSS Color 4 (148 named colors, `hwb`, `lab`, `lch`, `oklab`, `oklch`, `color(display-p3 ...)`), `ColorController`, `GradientController`, WCAG/APCA contrast, CVD, harmony, 50–950 scale, 9 locales & RTL |
| [`@blueheartsworkshop/color-picker-react`](https://github.com/BlueHeartsWorkShop/color-picker/tree/main/packages/react)   | 20 shadcn/ui-style components for React (peer: React 18 / 19)                                                                                                                                            |
| [`@blueheartsworkshop/color-picker-vue`](https://github.com/BlueHeartsWorkShop/color-picker/tree/main/packages/vue)       | 20 shadcn/ui-style components for Vue 3 (peer: Vue ^3.4)                                                                                                                                                 |
| [`@blueheartsworkshop/color-picker-svelte`](https://github.com/BlueHeartsWorkShop/color-picker/tree/main/packages/svelte) | 20 shadcn/ui-style components for Svelte (peer: Svelte 4 / 5)                                                                                                                                            |
| [`@blueheartsworkshop/color-picker-wc`](https://github.com/BlueHeartsWorkShop/color-picker/tree/main/packages/wc)         | 3 Form-Associated Web Components (`<cp-color-picker>`, `<cp-color-input>`, `<cp-gradient-picker>`) with Shadow DOM & `::part(...)` hooks                                                                 |

## Why color-picker?

| Feature                  | Highlights                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| **1 core, 4 targets**    | 20 symmetric components for React 18/19, Vue 3, and Svelte 4/5 plus 3 Web Components from a zero-dep core           |
| **CSS Color 4 & P3**     | 148 named colors, space-separated syntax, `hwb`/`lab`/`lch`/`oklab`/`oklch`, wide-gamut `color(display-p3 ...)`     |
| **Gradients & compound** | `GradientController` + `GradientColorPicker` (Linear/Radial/Conic) and headless `ColorPickerRoot` (`unstyled` mode) |
| **Accessibility & i18n** | **WCAG 2.1 + APCA** contrast, curves & auto-fix, CVD, **9 locales** (`en/ko/ja/zh/ar/es/fr/de/pt`, auto-RTL)        |
| **Install your way**     | 1-line `npx shadcn@latest add` registry install or standalone npm package with `@layer color-picker` `styles.css`   |

## Components

Each framework package (`react`, `vue`, `svelte`) symmetrically exports **20 components**:

- **Presets (7)**: `ColorPicker` (with `compareColor`, `showContrastCurve`, `contrastAlgorithm`), `ChromeColorPicker` (`HEX ↔ RGB ↔ HSL ↔ OKLCH`), `WheelColorPicker` (hue wheel + 2D SV area), `CompactColorPicker`, `CircleColorPicker`, `SwatchesColorPicker`, `SliderColorPicker`
- **Gradient (1)**: `GradientColorPicker` (Linear / Radial / Conic CSS gradient editor with draggable stops)
- **Compound / headless (2)**: `ColorPickerRoot` (`unstyled` mode) and `ColorPickerChannelSlider` (`hue`, `alpha`, `red`, `green`, `blue`, `lightness`, `chroma`) with context hooks (`useColorPickerContext` / `getColorPickerContext`)
- **Form & trigger (2)**: `ColorInput` (form-ready with `variant="chrome"` default, `name`, `readOnly`, `required`, `invalid`, `aria-describedby`, ref forwarding, `<form>` reset, `copyable`, `clearable`, `allowEmpty`, SSR-safe IDs), `ColorPickerPopover` (4-direction `top`/`bottom`/`left`/`right` flip/clamp, `sideOffset`, `collisionPadding`, `ResizeObserver`, native CSS Anchor Positioning with JS fallback)
- **Primitives (8)**: `ColorArea` (optional WCAG AA/AAA `showContrastCurve`), `HueSlider`, `AlphaSlider`, `ColorWheel`, `ColorSwatch`, `SwatchGrid`, `ColorFormatInput`, `ContrastBadge` (WCAG/APCA + auto-fix)

The Web Components package (`@blueheartsworkshop/color-picker-wc`) exports **3 Form-Associated Custom Elements**: `<cp-color-picker>`, `<cp-color-input>`, and `<cp-gradient-picker>` (plus SSR-safe `registerColorPickerElements`).

Highlights include CSS Color 4 parsing (`hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`, space-separated syntax, 148 named colors), wide-gamut `color(display-p3 ...)` (`outputFormat="p3"`, unclamped OKLCH in `ColorController`), `onChangeEnd` commit callbacks with a full `ColorSnapshot` (including `p3`, `p3String`, `inSrgbGamut`), sanitized CSS rendering (`toSafeCssColor`), live **WCAG 2.1 & APCA contrast** with curve overlay and `findNearestAccessibleColor` auto-fix, color analysis utilities (CVD simulation, harmonies, OKLCH 50–950 tonal scale, `createRecentColorsStorage`, `ColorHistory`), and **9 built-in locales** (`en`, `ko`, `ja`, `zh`, `ar` with automatic **RTL**, `es`, `fr`, `de`, `pt`) plus `dir` and `labels` overrides. Accessibility includes unit-formatted `aria-valuetext` (`°`, `%`), polite `aria-live` copy confirmation in `ColorInput`, `role="group"` labels on contrast/recent/swatch groups, Windows Forced Colors (`forced-colors: active`) support, and `pointer: coarse` ≥24px touch targets.

## Quick start

Install the React components through the [shadcn CLI](https://ui.shadcn.com/docs/cli):

```sh
npx shadcn@latest add https://blueheartsworkshop.github.io/color-picker/r/color-picker.json
```

Or install a package directly. Every package ships a self-contained `styles.css` that automatically bridges shadcn/ui CSS variables (`--popover`, `--background`, `--border`, `--input`, `--ring`, `--radius`) and works standalone with no Tailwind `@source` setup.

```sh
pnpm add @blueheartsworkshop/color-picker-react   # or -vue / -svelte / -wc
pnpm add @blueheartsworkshop/color-picker-core    # logic only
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

<ColorPicker v-model="color" enable-alpha theme="ocean" v-model:recent-colors="recent" />
```

```svelte
<!-- Svelte -->
<script lang="ts">
  import "@blueheartsworkshop/color-picker-svelte/styles.css";
  import { ColorPicker } from "@blueheartsworkshop/color-picker-svelte";
</script>

<ColorPicker bind:value={color} enableAlpha theme="ocean" bind:recentColors={recent} />
```

## Documentation

- [API reference](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/docs/api.md) ([한국어](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/docs/api.ko.md))
- [Theming & dark mode](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/docs/theming.md) ([한국어](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/docs/theming.ko.md))
- [Releasing](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/docs/releasing.md) ([한국어](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/docs/releasing.ko.md))
- [Changelog](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/CHANGELOG.md) ([한국어](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/CHANGELOG.ko.md))

## Development

```sh
pnpm install
pnpm lint               # Biome (0 errors, 0 warnings)
pnpm build              # Build all 5 packages + styles.css
pnpm typecheck          # Type-check packages & apps
pnpm test:coverage      # Core + React + Vue + Svelte + WC + axe-core
pnpm test:bdd           # vitest-cucumber BDD specs (packages/core)
pnpm test:mutation      # Stryker mutation tests (unit)
pnpm test:mutation:bdd  # Stryker mutation tests (BDD)
pnpm test:browser       # Playwright real-browser checks
pnpm build:registry     # Generate shadcn CLI registry (apps/site/public/r/*.json)
pnpm check:packages     # publint --strict + attw --profile esm-only
pnpm storybook          # React Storybook on :6006 (vue: storybook-vue, svelte: storybook-svelte)
pnpm dev                # Interactive docs & playground site
```

## Engineering Note

Read the full architecture deep dive and design trade-offs on the engineering blog:

- [Why Yellow Looks Bright and Blue Looks Dark at the Same Lightness — Building an OKLCH Color Picker](https://blueheartsworkshop.github.io/notes/color-picker-oklch.html)

## License

[MIT](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/LICENSE)
