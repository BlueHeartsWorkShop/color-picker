[English](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/packages/wc/README.md) | **한국어**

# @blueheartsworkshop/color-picker-wc

[![npm](https://img.shields.io/npm/v/@blueheartsworkshop/color-picker-wc?label=npm)](https://www.npmjs.com/package/@blueheartsworkshop/color-picker-wc)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/LICENSE)

`@blueheartsworkshop/color-picker-core` 기반의 프레임워크 독립형 Web Components입니다. Shadow DOM `::part(...)` 스타일링 훅을 갖춘 폼 연동 커스텀 엘리먼트(Form-Associated Custom Elements), `adoptedStyleSheets`(사용할 수 없으면 `<style>`로 폴백), SSR에 안전한 임포트(`registerColorPickerElements`)를 제공합니다.

문서, 라이브 플레이그라운드 및 Storybook: https://blueheartsworkshop.github.io/color-picker/

## 설치

```sh
pnpm add @blueheartsworkshop/color-picker-wc
```

## 엘리먼트

| Element                | 설명                                                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `<cp-color-picker>`    | HSV 영역, 색조 슬라이더, 선택적 알파 슬라이더, hex 입력, 복사 버튼, 실시간 스와치.                       |
| `<cp-color-input>`     | 색상 스와치 트리거, 텍스트 입력, 선택적 지우기 버튼, 그리고 `<cp-color-picker>`를 담은 토글형 팝오버.    |
| `<cp-gradient-picker>` | 드래그 가능한 스톱 핸들, 타입/각도 컨트롤, 내장 컬러 피커를 갖춘 선형·원형·원뿔형 CSS 그라디언트 에디터. |

## 사용법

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

## 속성 및 이벤트

- **`<cp-color-picker>`**: `value`, `output-format`(`hex` | `rgb` | `hsl` | `oklch` | `p3`), `enable-alpha`, `disabled`, `theme`, `locale`(9개 내장 로케일, `"ar"`는 자동 RTL), `dir`, `name`.
- **`<cp-color-input>`**: `value`, `output-format`, `enable-alpha`, `disabled`, `readonly`, `required`, `invalid`, `placeholder`, `clearable`, `theme`, `locale`, `dir`, `name`.
- **`<cp-gradient-picker>`**: `value`, `disabled`, `theme`, `locale`, `dir`, `name`.
- **이벤트**: 버블링되고 composed 되는 `input`(`InputEvent.data` 포함) 및 `change` 이벤트를 발생시킵니다.
- **폼 연동**: `formResetCallback`, `validity`, `validationMessage`, `checkValidity()`, `reportValidity()`를 지원합니다.

## Shadow DOM `::part(...)` 훅

- **`<cp-color-picker>`**: `root`, `area`, `area-thumb`, `hue`, `alpha`, `row`, `swatch`, `swatch-fill`, `input`, `copy-button`.
- **`<cp-color-input>`**: `root`, `group`, `trigger`, `swatch`, `swatch-fill`, `input`, `clear-button`, `popover`, `picker`.
- **`<cp-gradient-picker>`**: `root`, `preview`, `bar`, `stop`, `controls`, `type-select`, `angle-input`, `add-stop`, `remove-stop`, `picker`.

MIT
