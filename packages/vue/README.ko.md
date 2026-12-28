[English](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/packages/vue/README.md) | **한국어**

# @blueheartsworkshop/color-picker-vue

[![npm](https://img.shields.io/npm/v/@blueheartsworkshop/color-picker-vue?label=npm)](https://www.npmjs.com/package/@blueheartsworkshop/color-picker-vue)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/color-picker/blob/main/LICENSE)

shadcn/ui 스타일의 Vue 3 컬러 피커입니다(peer: Vue ^3.4). CSS Color 4(`hwb`, `lab`, `lch`, `oklab`, `oklch`, 148개 이름 색상, `color(display-p3 ...)`), `output-format`(`"hex" | "rgb" | "hsl" | "oklch" | "p3"`), WCAG 2.1 및 APCA 대비(곡선 + 자동 보정), 변경 전/후 스와치를 보여주는 `compare-color`, 선형/원형/원뿔형 그라디언트, 헤드리스 `ColorPickerRoot`(`unstyled` 모드), 9개의 내장 로케일(`en`/`ko`/`ja`/`zh`/`ar`(자동 RTL)/`es`/`fr`/`de`/`pt`), `dir` 및 `labels` 오버라이드, 그리고 `changeEnd` 이벤트를 지원합니다. shadcn/ui CSS 변수(`--popover`, `--background`, `--border`, `--input`, `--ring`, `--radius`)를 자동으로 연결하는 독립형 `@layer color-picker` `styles.css`를 함께 제공하므로 Tailwind `@source` 설정이 필요 없습니다.

문서, 라이브 플레이그라운드 및 Storybook: https://blueheartsworkshop.github.io/color-picker/

```sh
pnpm add @blueheartsworkshop/color-picker-vue
```

```vue
<script setup lang="ts">
import "@blueheartsworkshop/color-picker-vue/styles.css";
import { ColorPicker } from "@blueheartsworkshop/color-picker-vue";
</script>

<ColorPicker v-model="color" enable-alpha theme="ocean" v-model:recent-colors="recent" />
```

**20개의 컴포넌트**를 내보냅니다.

- **프리셋 (7)**: `ColorPicker`(`show-contrast-curve`, `contrast-algorithm`, `compare-color` 지원), `ChromeColorPicker`(`HEX ↔ RGB ↔ HSL ↔ OKLCH`), `WheelColorPicker`, `CompactColorPicker`, `CircleColorPicker`, `SwatchesColorPicker`, `SliderColorPicker`
- **그라디언트 (1)**: `GradientColorPicker`(선형 / 원형 / 원뿔형)
- **컴파운드 / 헤드리스 (2)**: `ColorPickerRoot`(`unstyled` 모드), `ColorPickerChannelSlider`(+ `useColorPickerContext`, `COLOR_PICKER_CONTEXT_KEY`)
- **폼 및 트리거 (2)**: `ColorInput`(`readOnly`, `required`, `invalid`, `aria-describedby`, `<form>` 리셋), `ColorPickerPopover`(4방향 flip/clamp, `side-offset`, `collision-padding`, `ResizeObserver`, JS 폴백을 갖춘 CSS Anchor Positioning)
- **프리미티브 (8)**: `ColorArea`, `HueSlider`, `AlphaSlider`, `ColorWheel`, `ColorSwatch`, `SwatchGrid`, `ColorFormatInput`, `ContrastBadge`(WCAG/APCA + `auto-fix` / `@auto-fix`)

또한 `@blueheartsworkshop/color-picker-core`의 모든 유틸리티를 다시 내보냅니다.

MIT
