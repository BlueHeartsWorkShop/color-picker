**English** | [한국어](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/packages/svelte/README.ko.md)

# @blueheartsworkshop/color-picker-svelte

[![npm](https://img.shields.io/npm/v/@blueheartsworkshop/color-picker-svelte?label=npm)](https://www.npmjs.com/package/@blueheartsworkshop/color-picker-svelte)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/LICENSE)

shadcn/ui-style Svelte color picker (peer: Svelte 4 / 5). Supports CSS Color 4 (`hwb`, `lab`, `lch`, `oklab`, `oklch`, 148 named colors, `color(display-p3 ...)`), `outputFormat` (`"hex" | "rgb" | "hsl" | "oklch" | "p3"`), WCAG 2.1 & APCA contrast (curves + auto-fix), `compareColor` before/after swatch, Linear/Radial/Conic gradients, headless `ColorPickerRoot` (`unstyled` mode), 9 built-in locales (`en`/`ko`/`ja`/`zh`/`ar` auto-RTL/`es`/`fr`/`de`/`pt`), `dir` and `labels` overrides, and `onChangeEnd`/`changeEnd` commit callbacks. Ships a self-contained `@layer color-picker` `styles.css` that automatically bridges shadcn/ui CSS variables (`--popover`, `--background`, `--border`, `--input`, `--ring`, `--radius`) — no Tailwind `@source` setup required.

Docs, live playground and Storybook: https://blueheartsworkshop.github.io/color-picker/

```sh
pnpm add @blueheartsworkshop/color-picker-svelte
```

```svelte
<script lang="ts">
  import "@blueheartsworkshop/color-picker-svelte/styles.css";
  import { ColorPicker } from "@blueheartsworkshop/color-picker-svelte";
</script>

<ColorPicker bind:value={color} enableAlpha theme="ocean" bind:recentColors={recent} />
```

Exports **20 components**:

- **Presets (7)**: `ColorPicker` (supports `showContrastCurve`, `contrastAlgorithm`, `compareColor`), `ChromeColorPicker` (`HEX ↔ RGB ↔ HSL ↔ OKLCH`), `WheelColorPicker`, `CompactColorPicker`, `CircleColorPicker`, `SwatchesColorPicker`, `SliderColorPicker`
- **Gradient (1)**: `GradientColorPicker` (Linear / Radial / Conic)
- **Compound / headless (2)**: `ColorPickerRoot` (`unstyled` mode), `ColorPickerChannelSlider` (+ `getColorPickerContext`, `COLOR_PICKER_CONTEXT_KEY`)
- **Form & trigger (2)**: `ColorInput` (`readOnly`, `required`, `invalid`, `aria-describedby`, `<form>` reset), `ColorPickerPopover` (4-direction flip/clamp, `sideOffset`, `collisionPadding`, `ResizeObserver`, CSS Anchor Positioning with JS fallback)
- **Primitives (8)**: `ColorArea`, `HueSlider`, `AlphaSlider`, `ColorWheel`, `ColorSwatch`, `SwatchGrid`, `ColorFormatInput`, `ContrastBadge` (WCAG/APCA + `onAutoFix`)

Also re-exports all `@blueheartsworkshop/color-picker-core` utilities.

MIT
