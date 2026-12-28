**English** | [한국어](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/packages/react/README.ko.md)

# @blueheartsworkshop/color-picker-react

[![npm](https://img.shields.io/npm/v/@blueheartsworkshop/color-picker-react?label=npm)](https://www.npmjs.com/package/@blueheartsworkshop/color-picker-react)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/LICENSE)

shadcn/ui-style React color picker (peer: React 18 / 19). Supports CSS Color 4 (`hwb`, `lab`, `lch`, `oklab`, `oklch`, 148 named colors, `color(display-p3 ...)`), `outputFormat` (`"hex" | "rgb" | "hsl" | "oklch" | "p3"`), WCAG 2.1 & APCA contrast (curves + auto-fix), `compareColor` before/after swatch, Linear/Radial/Conic gradients, headless `ColorPickerRoot` (`unstyled` mode), 9 built-in locales (`en`/`ko`/`ja`/`zh`/`ar` auto-RTL/`es`/`fr`/`de`/`pt`), `dir` and `labels` overrides, and `onChangeEnd` commit callbacks. Ships a self-contained `@layer color-picker` `styles.css` that automatically bridges shadcn/ui CSS variables (`--popover`, `--background`, `--border`, `--input`, `--ring`, `--radius`) — no Tailwind `@source` setup required.

Docs, live playground and Storybook: https://blueheartsworkshop.github.io/color-picker/

```sh
pnpm add @blueheartsworkshop/color-picker-react
```

```tsx
import "@blueheartsworkshop/color-picker-react/styles.css";
import { ColorPicker } from "@blueheartsworkshop/color-picker-react";

<ColorPicker
  value={color}
  onChange={setColor}
  enableAlpha
  theme="ocean"
  disabled={false}
  recentColors={recent}
  onRecentColorsChange={setRecent}
/>;
```

Exports **20 components**:

- **Presets (7)**: `ColorPicker` (supports `showContrastCurve`, `contrastAlgorithm`, `compareColor`), `ChromeColorPicker` (`HEX ↔ RGB ↔ HSL ↔ OKLCH`), `WheelColorPicker`, `CompactColorPicker`, `CircleColorPicker`, `SwatchesColorPicker`, `SliderColorPicker`
- **Gradient (1)**: `GradientColorPicker` (Linear / Radial / Conic)
- **Compound / headless (2)**: `ColorPickerRoot` (`unstyled` mode), `ColorPickerChannelSlider` (+ `useColorPickerContext`)
- **Form & trigger (2)**: `ColorInput` (ref forwarding, `readOnly`, `required`, `invalid`, `aria-describedby`, `<form>` reset), `ColorPickerPopover` (4-direction flip/clamp, `sideOffset`, `collisionPadding`, `ResizeObserver`, CSS Anchor Positioning with JS fallback)
- **Primitives (8)**: `ColorArea`, `HueSlider`, `AlphaSlider`, `ColorWheel`, `ColorSwatch`, `SwatchGrid`, `ColorFormatInput`, `ContrastBadge` (WCAG/APCA + `onAutoFix`)

Also re-exports all `@blueheartsworkshop/color-picker-core` utilities (including `getApcaContrast`, `getContrastCurve`, `findNearestAccessibleColor`, `simulateColorBlindness`, `getColorHarmony`, `generateColorScale`, `GradientController`, `createRecentColorsStorage`, `ColorHistory`, and CSS Anchor Positioning helpers).

MIT
