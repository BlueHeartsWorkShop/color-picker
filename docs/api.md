# API Reference

[한국어](./api.ko.md)

All **20 components** (7 presets, 1 gradient editor, 2 compound/headless components, 2 form/trigger components, and 8 primitives) are exported symmetrically from `@blueheartsworkshop/color-picker-react`, `@blueheartsworkshop/color-picker-vue`, and `@blueheartsworkshop/color-picker-svelte`. `@blueheartsworkshop/color-picker-wc` exports **3 Form-Associated Web Components**.

## Shared Props & Events

| Prop / Event                      | Type                                                           | Description                                                                                                                                                                                                              |
| --------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `value` / `defaultValue`          | `string`                                                       | Controlled / uncontrolled color value. Vue uses `v-model` and Svelte uses `bind:value`.                                                                                                                                  |
| `outputFormat`                    | `"hex" │ "rgb" │ "hsl" │ "oklch" │ "p3"`                       | Format of emitted values (`onChange`, `onChangeEnd`/`changeEnd`, `v-model`, `bind:value`). Default `"hex"`. Vue prop is `output-format`.                                                                                 |
| `enableAlpha`                     | `boolean`                                                      | Includes alpha in editing, sliders, and emitted values.                                                                                                                                                                  |
| `onChangeEnd` / `changeEnd`       | `(value: string, snapshot: ColorSnapshot) => void`             | Fires once per committed interaction (pointer up, key commit, Enter/blur, preset click) with the formatted value and full snapshot. React/Svelte prop `onChangeEnd`; Vue/Svelte `changeEnd` event.                       |
| `locale`                          | `"en" │ "ko" │ "ja" │ "zh" │ "ar" │ "es" │ "fr" │ "de" │ "pt"` | 9 built-in UI and screen-reader locales (including all numeric channels). `"ar"` automatically enables RTL. Default `"en"`.                                                                                              |
| `dir`                             | `"ltr" │ "rtl"`                                                | Optional layout/text direction override. Defaults to `"rtl"` when `locale="ar"`, otherwise inherits from the surrounding DOM.                                                                                            |
| `labels`                          | `Partial<ColorPickerLabels>`                                   | Per-key overrides (including custom `describeColor`) merged over `getLabels(locale)` for any language.                                                                                                                   |
| `contrastAgainst`                 | `string`                                                       | Background color (any `parseColor` format). Renders a live contrast badge on `ColorPicker`, `ChromeColorPicker`, `WheelColorPicker`, `ColorPickerPopover`, and `ColorInput`, and enables contrast curves on `ColorArea`. |
| `showContrastCurve`               | `boolean`                                                      | `ColorPicker` & `ColorArea`: renders WCAG AA (4.5) and AAA (7.0) boundary curves over the SV area. Requires `contrastAgainst`.                                                                                           |
| `contrastAlgorithm`               | `"wcag" │ "apca"`                                              | `ColorPicker` (and `algorithm` on `ContrastBadge`): chooses WCAG 2.1 ratio or APCA lightness contrast (`Lc`). Default `"wcag"`.                                                                                          |
| `compareColor`                    | `string`                                                       | `ColorPicker` only: displays a split before/after swatch beside the current color; activating the previous half restores `compareColor`.                                                                                 |
| `name`                            | `string`                                                       | Renders a hidden `<input name>` for form submission (`ColorPicker`, `ColorInput`).                                                                                                                                       |
| `readOnly`, `required`, `invalid` | `boolean`                                                      | `ColorInput` only: native read-only/required states and invalid styling with `aria-invalid`. React also forwards `ref` to the underlying `<input>`.                                                                      |
| `aria-describedby`                | `string`                                                       | `ColorInput` only (`ariaDescribedby` in Vue): connects help or error messages to the input.                                                                                                                              |
| `clearable`, `copyable`           | `boolean`                                                      | `ColorInput` only: shows clear and copy action buttons.                                                                                                                                                                  |
| `allowEmpty`                      | `boolean`                                                      | `ColorInput` only: allows an empty string value instead of reverting invalid input.                                                                                                                                      |
| `side`, `align`                   | `PopoverSide`, `PopoverAlign`                                  | Popover placement (`"top" │ "bottom" │ "left" │ "right"` and `"start" │ "center" │ "end"`).                                                                                                                              |
| `sideOffset`, `collisionPadding`  | `number`                                                       | Gap between trigger and popover (default `6`) and viewport collision margin (default `8`).                                                                                                                               |
| `disabled`, `theme`               | `boolean`, `ColorPickerTheme`                                  | Disables interaction and selects a built-in theme (`neutral`, `ocean`, `emerald`, `amber`, `rose`).                                                                                                                      |

## Presets (7)

| Component             | Description                                                                                                                                                                                  |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ColorPicker`         | Sketch-style editor: 2D SV area (optional `showContrastCurve`), Hue/Alpha sliders, EyeDropper, `compareColor` swatch, HEX + RGB/A% inputs, recent colors, and WCAG/APCA badge with auto-fix. |
| `ChromeColorPicker`   | Compact inspector: full-bleed SV area, circle swatch + stacked Hue/Alpha sliders, `HEX ↔ RGB ↔ HSL ↔ OKLCH` format toggle, and optional contrast badge.                                      |
| `WheelColorPicker`    | Circular hue wheel with embedded 2D SV area, optional Alpha slider, `HEX ↔ RGB ↔ HSL ↔ OKLCH` format input, and optional contrast badge.                                                     |
| `CompactColorPicker`  | 24-color square palette grid + inline `#HEX` footer.                                                                                                                                         |
| `CircleColorPicker`   | 14-color circular swatch grid with automatic WCAG contrast check marks.                                                                                                                      |
| `SwatchesColorPicker` | 8 color families × 5 shade levels matrix (`groups` customizable).                                                                                                                            |
| `SliderColorPicker`   | Ultra-slim Hue slider + 6 hue-derived tint/shade chips.                                                                                                                                      |

## Gradient Editor (1)

| Component             | Description                                                                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GradientColorPicker` | Interactive CSS gradient editor supporting `linear`, `radial`, and `conic` types, angle input, draggable color stops (add/remove/select), and an embedded `ColorPicker`. |

## Compound & Headless Components (2)

Build custom picker layouts while sharing a single `ColorController` instance:

- `ColorPickerRoot`: provides context (`controller`, `snapshot`, `disabled`, `locale`, `emit`/`commit`). Supports `unstyled` mode to omit built-in classes for custom styling.
- `ColorPickerChannelSlider`: accessible `<input type="range">` bound to `"hue" | "alpha" | "red" | "green" | "blue" | "lightness" | "chroma"` (inherits controller from `ColorPickerRoot` or accepts an explicit `controller` prop in React).
- Context helpers: `useColorPickerContext()` (React & Vue), `getColorPickerContext()` (Svelte), and `COLOR_PICKER_CONTEXT_KEY` (Vue & Svelte).

## Form & Trigger Components (2)

| Component            | Description                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ColorInput`         | Form-ready color input: swatch trigger + typed field (CSS Color 4 parsing) opening any preset via `variant` (default `"chrome"`), hidden `name` input, `readOnly`/`required`/`invalid`/`aria-describedby`, React `ref` forwarding, native `<form>` `reset` handling, `clearable`, `copyable`, `allowEmpty`, `ResizeObserver` repositioning, live contrast badge, and SSR-safe dialog IDs. |
| `ColorPickerPopover` | Trigger button (`[■ #HEX]`) opening any preset (`variant`) or custom children/slot in a viewport-aware popover (`top`/`bottom`/`left`/`right` flip/clamp, `sideOffset`, `collisionPadding`, `ResizeObserver`). Uses native CSS Anchor Positioning when supported with automatic JS fallback. `Escape` closes & restores focus; outside click & external `focusout` dismiss.               |

## Composable Primitives (8)

- `ColorArea`: 2D saturation/value board with pointer capture, keyboard navigation (`Arrow*`, `Home`, `End`, `PageUp`, `PageDown`), and optional WCAG AA/AAA `showContrastCurve` SVG overlay (requires `contrastAgainst`).
- `HueSlider`: single-element rainbow `<input type="range">` with solid thumb color preview.
- `AlphaSlider`: single-element checkerboard + gradient `<input type="range">`.
- `ColorWheel`: circular hue ring with pointer capture and keyboard navigation (`Arrow*`, `Shift + Arrow*` 15° steps, `PageUp`/`PageDown`, `Home`/`End`), with optional children rendered in the center.
- `ColorSwatch`: checkerboard-backed preview swatch (square or `circle`).
- `SwatchGrid`: square/circle swatch grid with automatic contrast check marks.
- `ColorFormatInput`: `HEX` / `RGB(A)` / `HSL(A)` / `OKLCH(A)` input bar with optional format switcher (`HEX ↔ RGB ↔ HSL ↔ OKLCH`).
- `ContrastBadge`: live contrast badge supporting `algorithm="wcag" | "apca"` and auto-fix via `findNearestAccessibleColor` (`onAutoFix` prop in React/Svelte; `autoFix` prop + `@auto-fix` event in Vue).

## Web Components (`@blueheartsworkshop/color-picker-wc`)

- `<cp-color-picker>`: HSV area, hue slider, optional alpha slider, hex input, copy button, and live swatch.
- `<cp-color-input>`: swatch trigger, text input, optional clear button, and toggleable popover containing `<cp-color-picker>`.
- `<cp-gradient-picker>`: linear/radial/conic CSS gradient editor with draggable stops and embedded picker.
- `registerColorPickerElements(registry?)`: SSR-safe explicit registration helper (also auto-registers when `customElements` is defined).
- All 3 elements are Form-Associated Custom Elements (`formResetCallback`, `validity`, `validationMessage`, `checkValidity`, `reportValidity`), dispatch bubbling/composed `input` and `change` events, use `adoptedStyleSheets` with `<style>` fallback, and expose Shadow DOM `::part(...)` hooks. See [`packages/wc/README.md`](../packages/wc/README.md) for the complete attribute and `::part` lists.

## Accessibility

- `HueSlider`, `AlphaSlider`, and `ColorWheel` expose unit-formatted `aria-valuetext` (`°`, `%`).
- `ColorInput` announces copy confirmation via a visually-hidden `aria-live="polite"` region (`.cp-sr-only`).
- `ContrastBadge` uses `role="group"` with `aria-label` (avoiding noisy live announcements while dragging).
- Recent colors (`.cp-recent`) and swatch containers (`.cp-swatch-grid`, `.cp-swatches-matrix`, `.cp-slider-strip`) use `role="group"` with localized `aria-label` (`recentColors` / `colorSwatches`).
- `ColorPickerPopover` and `ColorInput` move focus into the first focusable control (or dialog fallback) on open, dismiss on external `focusout` without stealing focus, and restore focus to the trigger on `Escape`.

## Core Exports (`@blueheartsworkshop/color-picker-core`)

- `ColorController`: `setSV`, `setHue`, `setAlpha`, `setRgb`, `setHsl`, `setOklch`, `setColor`, `subscribe`, `snapshot` (`hex`, `hexa`, `rgbString`, `hslString`, `oklchString`, `p3String`, `hsva`, `rgba`, `hsla`, `oklcha`, `p3`, `inSrgbGamut`). Preserves unclamped out-of-sRGB-gamut OKLCH values from `setOklch` and wide-gamut `oklch(...)`/`oklab(...)`/`color(display-p3 ...)` inputs.
- CSS Color 4, Display P3 & parsing: `CSS_NAMED_COLORS` (148 named colors), `parseColor` (hex, named, space-separated syntax, `rgb`, `hsl`, `hwb`, `lab`, `lch`, `oklab`, `oklch`, `color(display-p3 ...)`, `transparent`), `parseColorToOklch`, `parseDisplayP3`, `toSafeCssColor`, `hsvToRgb`, `rgbToHsv`, `hsvToHsl`, `hslToHsv`, `hwbToRgb`, `rgbToHwb`, `rgbToOklch`, `oklchToRgb`, `oklchToLinearSrgb`, `oklchToDisplayP3`, `displayP3ToOklch`, `rgbToDisplayP3`, `displayP3ToRgb`, `isInSrgbGamut`, `isInDisplayP3Gamut`, `rgbaToHex`, `formatRgb`, `formatHsl`, `formatOklch`, `formatDisplayP3`, `formatSnapshot`, `snapshotFrom`, `clamp`.
- Gradients: `GradientController` (`setType`, `setAngle`, `selectStop`, `setStopColor`, `setStopPosition`, `addStop`, `removeStop`, `setGradient`, `toCss`, `subscribe`, `snapshot`), `parseGradient`, `formatGradient`, `interpolateGradientColor`.
- Contrast, accessibility & analysis: `getRelativeLuminance`, `getContrastRatio`, `getContrastReport`, `getContrastColor`, `getApcaContrast`, `getApcaReport`, `getContrastCurve`, `contrastCurveToSvgPath`, `findNearestAccessibleColor`, `simulateColorBlindness`, `getColorHarmony`, `generateColorScale`, `isSameColor`.
- Localization & RTL: `getLabels`, `describeColor`, `getLocaleDirection` (9 built-in locales: `en`, `ko`, `ja`, `zh`, `ar` auto-RTL, `es`, `fr`, `de`, `pt`, plus `labels.describeColor` custom hook).
- Palettes & popover layout: `COMPACT_PALETTE`, `CIRCLE_PALETTE`, `SWATCH_GROUPS`, `getSliderSwatches`, `computePopoverPosition` (4-direction `top`/`bottom`/`left`/`right`, `dir`, `sideOffset`, `collisionPadding`), `supportsCssAnchorPositioning`, `getPopoverAnchorPositionArea`, `getPopoverAnchorStyles`.
- Interaction, storage & history helpers: `pointToSV`, `stepSVFromKey`, `pointToWheelHue`, `wheelHueThumbPosition`, `stepHueFromKey`, `stepChannelFromKey`, `isEyeDropperSupported`, `pickWithEyeDropper`, `pushRecentColor`, `createRecentColorsStorage`, `ColorHistory`.
- Types: `ColorFormat`, `ColorPickerLocale`, `ColorPickerDirection`, `ColorPickerLabels`, `ColorSnapshot`, `ColorPickerTheme`, `ContrastLevel`, `ContrastReport`, `ApcaLevel`, `ApcaReport`, `ContrastCurvePoint`, `ColorBlindnessType`, `ColorHarmonyScheme`, `ColorScaleStep`, `ColorScale`, `Rgba`, `Hsva`, `Hsla`, `Hwba`, `Oklcha`, `DisplayP3a`, `GradientType`, `GradientStop`, `GradientValue`, `GradientSnapshot`, `GradientListener`, `PopoverSide`, `PopoverAlign`, `PopoverPositionOptions`, `RecentColorsStorage`, `SwatchGroup`.
