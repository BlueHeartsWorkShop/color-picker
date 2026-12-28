**English** | [한국어](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/packages/wc/README.ko.md)

# @blueheartsworkshop/color-picker-wc

[![npm](https://img.shields.io/npm/v/@blueheartsworkshop/color-picker-wc?label=npm)](https://www.npmjs.com/package/@blueheartsworkshop/color-picker-wc)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/LICENSE)

Framework-agnostic Web Components powered by `@blueheartsworkshop/color-picker-core`. Ships Form-Associated Custom Elements with Shadow DOM `::part(...)` styling hooks, `adoptedStyleSheets` (falling back to `<style>` when unavailable), and SSR-safe imports (`registerColorPickerElements`).

Docs, live playground and Storybook: https://blueheartsworkshop.github.io/color-picker/

## Installation

```sh
pnpm add @blueheartsworkshop/color-picker-wc
```

## Elements

| Element                | Description                                                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `<cp-color-picker>`    | HSV area, hue slider, optional alpha slider, hex input, copy button, and live swatch.                                      |
| `<cp-color-input>`     | Color swatch trigger, text input, optional clear button, and toggleable popover containing `<cp-color-picker>`.            |
| `<cp-gradient-picker>` | Linear, radial, and conic CSS gradient editor with draggable stop handles, type/angle controls, and embedded color picker. |

## Usage

```ts
import "@blueheartsworkshop/color-picker-wc";
// Or register explicitly (SSR-safe, optional custom registry):
// import { registerColorPickerElements } from "@blueheartsworkshop/color-picker-wc";
// registerColorPickerElements();
```

```html
<cp-color-picker name="accent" value="#3B82F6" enable-alpha output-format="oklch" locale="en" theme="ocean"></cp-color-picker>
<cp-color-input name="brand" value="#3B82F6" clearable required placeholder="#HEX"></cp-color-input>
<cp-gradient-picker name="bg" value="linear-gradient(90deg, #3B82F6 0%, #EC4899 100%)"></cp-gradient-picker>
```

## Attributes & Events

- **`<cp-color-picker>`**: `value`, `output-format` (`hex` | `rgb` | `hsl` | `oklch` | `p3`), `enable-alpha`, `disabled`, `theme`, `locale` (9 built-in locales, `"ar"` auto-RTL), `dir`, `name`.
- **`<cp-color-input>`**: `value`, `output-format`, `enable-alpha`, `disabled`, `readonly`, `required`, `invalid`, `placeholder`, `clearable`, `theme`, `locale`, `dir`, `name`.
- **`<cp-gradient-picker>`**: `value`, `disabled`, `theme`, `locale`, `dir`, `name`.
- **Events**: dispatches bubbling, composed `input` (with `InputEvent.data`) and `change` events.
- **Form association**: supports `formResetCallback`, `validity`, `validationMessage`, `checkValidity()`, and `reportValidity()`.

## Shadow DOM `::part(...)` Hooks

- **`<cp-color-picker>`**: `root`, `area`, `area-thumb`, `hue`, `alpha`, `row`, `swatch`, `swatch-fill`, `input`, `copy-button`.
- **`<cp-color-input>`**: `root`, `group`, `trigger`, `swatch`, `swatch-fill`, `input`, `clear-button`, `popover`, `picker`.
- **`<cp-gradient-picker>`**: `root`, `preview`, `bar`, `stop`, `controls`, `type-select`, `angle-input`, `add-stop`, `remove-stop`, `picker`.

MIT
