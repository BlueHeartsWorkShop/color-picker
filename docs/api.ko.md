# API 레퍼런스

[English](./api.md)

**20종 컴포넌트**(프리셋 7종, 그라디언트 편집기 1종, 컴파운드/헤드리스 2종, 폼·트리거 2종, 프리미티브 8종)가 `@blueheartsworkshop/color-picker-react`, `@blueheartsworkshop/color-picker-vue`, `@blueheartsworkshop/color-picker-svelte` 3개 패키지에서 동일한 이름으로 export됩니다. `@blueheartsworkshop/color-picker-wc`는 **Form-Associated Web Components 3종**을 제공합니다.

## 공통 Props 및 이벤트

| Prop / 이벤트                     | 타입                                                           | 설명                                                                                                                                                                                                     |
| --------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value` / `defaultValue`          | `string`                                                       | 제어/비제어 색상 값. Vue는 `v-model`, Svelte는 `bind:value`를 사용합니다.                                                                                                                                |
| `outputFormat`                    | `"hex" │ "rgb" │ "hsl" │ "oklch" │ "p3"`                       | 출력 값(`onChange`, `onChangeEnd`/`changeEnd`, `v-model`, `bind:value`)의 형식입니다. 기본값 `"hex"`. Vue에서는 `output-format` prop을 사용합니다.                                                       |
| `enableAlpha`                     | `boolean`                                                      | 편집·슬라이더·출력 값에 알파를 포함합니다.                                                                                                                                                               |
| `onChangeEnd` / `changeEnd`       | `(value: string, snapshot: ColorSnapshot) => void`             | 포인터 업, 키보드 커밋, Enter/blur, 프리셋 클릭 등 상호작용이 확정될 때 한 번 호출되며 형식화된 값과 전체 스냅샷을 전달합니다. React/Svelte는 `onChangeEnd` prop, Vue/Svelte는 `changeEnd` 이벤트입니다. |
| `locale`                          | `"en" │ "ko" │ "ja" │ "zh" │ "ar" │ "es" │ "fr" │ "de" │ "pt"` | 9개 내장 UI 및 스크린리더 로케일(모든 숫자 채널 포함)입니다. `"ar"` 지정 시 자동으로 RTL이 적용됩니다. 기본값 `"en"`.                                                                                    |
| `dir`                             | `"ltr" │ "rtl"`                                                | 레이아웃/텍스트 방향을 명시적으로 재정의합니다. 미지정 시 `locale="ar"`이면 `"rtl"`, 그 외에는 상위 DOM 방향을 상속합니다.                                                                               |
| `labels`                          | `Partial<ColorPickerLabels>`                                   | 임의 언어 지원을 위해 `getLabels(locale)` 결과에 덮어쓸 라벨 오버라이드(`describeColor` 포함)입니다.                                                                                                     |
| `contrastAgainst`                 | `string`                                                       | 배경색(`parseColor` 지원 형식). `ColorPicker`, `ChromeColorPicker`, `WheelColorPicker`, `ColorPickerPopover`, `ColorInput`에서 실시간 대비 배지를 렌더링하고 `ColorArea`의 대비 커브를 활성화합니다.     |
| `showContrastCurve`               | `boolean`                                                      | `ColorPicker` 및 `ColorArea`: SV 영역 위에 WCAG AA(4.5) / AAA(7.0) 경계 커브를 그립니다. `contrastAgainst`가 필요합니다.                                                                                 |
| `contrastAlgorithm`               | `"wcag" │ "apca"`                                              | `ColorPicker`(`ContrastBadge`에서는 `algorithm`): WCAG 2.1 대비율 또는 APCA 명도 대비(`Lc`)를 선택합니다. 기본값 `"wcag"`.                                                                               |
| `compareColor`                    | `string`                                                       | `ColorPicker` 전용: 현재 색상 옆에 이전/현재 분할 스와치를 표시하며, 이전 영역을 클릭·활성화하면 `compareColor`로 복원됩니다.                                                                            |
| `name`                            | `string`                                                       | 폼 제출용 숨김 `<input name>`을 렌더링합니다(`ColorPicker`, `ColorInput`).                                                                                                                               |
| `readOnly`, `required`, `invalid` | `boolean`                                                      | `ColorInput` 전용: 읽기 전용/필수 상태 및 `aria-invalid` 오류 스타일. React에서는 내부 `<input>`으로 `ref`가 전달됩니다.                                                                                 |
| `aria-describedby`                | `string`                                                       | `ColorInput` 전용(Vue에서는 `ariaDescribedby`): 안내·오류 메시지를 입력 필드에 연결합니다.                                                                                                               |
| `clearable`, `copyable`           | `boolean`                                                      | `ColorInput` 전용: 값 지우기 및 복사 버튼을 표시합니다.                                                                                                                                                  |
| `allowEmpty`                      | `boolean`                                                      | `ColorInput` 전용: 잘못된 입력을 되돌리지 않고 빈 문자열 값을 허용합니다.                                                                                                                                |
| `side`, `align`                   | `PopoverSide`, `PopoverAlign`                                  | 팝오버 배치 방향(`"top" │ "bottom" │ "left" │ "right"` 및 `"start" │ "center" │ "end"`).                                                                                                                 |
| `sideOffset`, `collisionPadding`  | `number`                                                       | 트리거-팝오버 간격(기본 `6`) 및 뷰포트 충돌 여백(기본 `8`).                                                                                                                                              |
| `disabled`, `theme`               | `boolean`, `ColorPickerTheme`                                  | 상호작용을 비활성화하고 내장 테마(`neutral`, `ocean`, `emerald`, `amber`, `rose`)를 선택합니다.                                                                                                          |

## 프리셋 (7종)

| 컴포넌트              | 설명                                                                                                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ColorPicker`         | Sketch형 올라운더: 2D SV 영역(선택적 `showContrastCurve`), Hue/Alpha 슬라이더, 스포이드, `compareColor` 스와치, HEX + RGB/A% 입력, 최근 색상, 자동 수정 지원 WCAG/APCA 대비 배지. |
| `ChromeColorPicker`   | 압축형 인스펙터: 풀블리드 SV 영역, 원형 스와치 + 2단 Hue/Alpha 슬라이더, `HEX ↔ RGB ↔ HSL ↔ OKLCH` 형식 전환, 선택적 대비 배지.                                                   |
| `WheelColorPicker`    | 원형 Hue 휠과 내장 2D SV 영역, 선택적 Alpha 슬라이더, `HEX ↔ RGB ↔ HSL ↔ OKLCH` 형식 입력, 선택적 대비 배지.                                                                      |
| `CompactColorPicker`  | 24색 사각 팔레트 그리드 + 하단 `#HEX` 입력.                                                                                                                                       |
| `CircleColorPicker`   | 14색 원형 스와치 그리드 + 자동 WCAG 대비 체크 표시.                                                                                                                               |
| `SwatchesColorPicker` | 8개 색상군 × 5단계 명도 매트릭스 (`groups` 커스텀 가능).                                                                                                                          |
| `SliderColorPicker`   | 초슬림 Hue 슬라이더 + 현재 Hue 기반 6단계 명도/채도 칩.                                                                                                                           |

## 그라디언트 편집기 (1종)

| 컴포넌트              | 설명                                                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GradientColorPicker` | `linear`, `radial`, `conic` 타입, 각도 입력, 드래그 가능한 색상 스톱(추가/삭제/선택), 내장 `ColorPicker`를 갖춘 인터랙티브 CSS 그라디언트 편집기. |

## 컴파운드 및 헤드리스 컴포넌트 (2종)

단일 `ColorController` 상태를 공유하며 자유로운 레이아웃을 조합할 수 있습니다:

- `ColorPickerRoot`: 컨텍스트(`controller`, `snapshot`, `disabled`, `locale`, `emit`/`commit`)를 제공합니다. `unstyled` 모드로 내장 클래스를 제거해 처음부터 스타일링할 수 있습니다.
- `ColorPickerChannelSlider`: `"hue" | "alpha" | "red" | "green" | "blue" | "lightness" | "chroma"` 채널에 바인딩되는 접근성 `<input type="range">`입니다.
- 컨텍스트 헬퍼: `useColorPickerContext()`(React·Vue), `getColorPickerContext()`(Svelte), `COLOR_PICKER_CONTEXT_KEY`(Vue·Svelte).

## 폼·트리거 컴포넌트 (2종)

| 컴포넌트             | 설명                                                                                                                                                                                                                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ColorInput`         | 폼 친화적 색상 입력: 스와치 트리거 + 직접 입력 필드(CSS Color 4 파싱), `variant`(기본 `"chrome"`), 숨김 `name` 입력, `readOnly`/`required`/`invalid`/`aria-describedby`, React `ref` 전달, 네이티브 `<form>` `reset` 복원, `clearable`/`copyable`/`allowEmpty`, `ResizeObserver` 위치 갱신, 대비 배지, SSR 안전 ID. |
| `ColorPickerPopover` | `[■ #HEX]` 트리거 버튼 + 뷰포트 인식 팝오버(4방향 `top`/`bottom`/`left`/`right` 플립·클램프, `sideOffset`, `collisionPadding`, `ResizeObserver`). 지원 브라우저에서는 네이티브 CSS Anchor Positioning을 사용하고 자동으로 JS 폴백합니다. `Escape` 닫기·포커스 복원, 외부 클릭·`focusout` 닫기 지원.                 |

## 조합형 프리미티브 (8종)

- `ColorArea`: 포인터 캡처, 키보드 내비게이션(`Arrow*`, `Home`, `End`, `PageUp`, `PageDown`), 선택적 WCAG AA/AAA `showContrastCurve` SVG 오버레이(`contrastAgainst` 필요)를 갖춘 2D 채도/명도 보드.
- `HueSlider`: 솔리드 썸 색상 프리뷰가 있는 단일 엘리먼트 무지개 `<input type="range">`.
- `AlphaSlider`: 체커보드 + 그라디언트 단일 엘리먼트 `<input type="range">`.
- `ColorWheel`: 포인터 캡처 및 키보드 내비게이션(`Arrow*`, `Shift + Arrow*` 15° 스텝, `PageUp`/`PageDown`, `Home`/`End`)을 갖춘 원형 Hue 링. 중앙에 children 선택 가능.
- `ColorSwatch`: 체커보드 배경 프리뷰 스와치(사각형 또는 `circle`).
- `SwatchGrid`: 자동 대비 체크 표시가 있는 사각/원형 스와치 그리드.
- `ColorFormatInput`: 선택적 형식 전환 버튼(`HEX ↔ RGB ↔ HSL ↔ OKLCH`)이 있는 `HEX` / `RGB(A)` / `HSL(A)` / `OKLCH(A)` 입력 바.
- `ContrastBadge`: `algorithm="wcag" | "apca"` 및 `findNearestAccessibleColor` 기반 자동 수정(React/Svelte `onAutoFix` prop, Vue `autoFix` prop + `@auto-fix` 이벤트)을 지원하는 실시간 대비 배지.

## Web Components (`@blueheartsworkshop/color-picker-wc`)

- `<cp-color-picker>`: HSV 영역, Hue 슬라이더, 선택적 Alpha 슬라이더, HEX 입력, 복사 버튼, 실시간 스와치.
- `<cp-color-input>`: 스와치 트리거, 텍스트 입력, 선택적 지우기 버튼, `<cp-color-picker>` 내장 토글 팝오버.
- `<cp-gradient-picker>`: 드래그 가능한 스톱과 내장 피커를 갖춘 linear/radial/conic CSS 그라디언트 편집기.
- `registerColorPickerElements(registry?)`: SSR 안전한 명시적 등록 헬퍼(`customElements`가 있으면 자동 등록).
- 3종 모두 Form-Associated Custom Elements(`formResetCallback`, `validity`, `validationMessage`, `checkValidity`, `reportValidity`)이며, 버블링/composed `input`·`change` 이벤트를 발생시키고, `adoptedStyleSheets`(+ `<style>` 폴백) 및 Shadow DOM `::part(...)` 훅을 제공합니다. 전체 속성 및 `::part` 목록은 [`packages/wc/README.md`](../packages/wc/README.md)를 참고하세요.

## 접근성

- `HueSlider`, `AlphaSlider`, `ColorWheel`은 단위 형식의 `aria-valuetext`(`°`, `%`)를 노출합니다.
- `ColorInput`은 시각적으로 숨긴 `aria-live="polite"` 영역(`.cp-sr-only`)으로 복사 완료를 알립니다.
- `ContrastBadge`는 드래그 중 과도한 라이브 알림을 피하도록 `role="group"`과 `aria-label`을 사용합니다.
- 최근 색상(`.cp-recent`)과 스와치 컨테이너(`.cp-swatch-grid`, `.cp-swatches-matrix`, `.cp-slider-strip`)는 지역화된 `aria-label`(`recentColors` / `colorSwatches`)과 함께 `role="group"`을 사용합니다.
- `ColorPickerPopover`와 `ColorInput`은 열릴 때 첫 번째 포커스 가능한 컨트롤(없으면 다이얼로그 폴백)로 포커스를 이동하고, 외부 `focusout` 시 포커스를 뺏지 않고 닫히며, `Escape` 시 트리거로 포커스를 복원합니다.

## 코어 유틸리티 (`@blueheartsworkshop/color-picker-core`)

- `ColorController`: `setSV`, `setHue`, `setAlpha`, `setRgb`, `setHsl`, `setOklch`, `setColor`, `subscribe`, `snapshot` (`hex`, `hexa`, `rgbString`, `hslString`, `oklchString`, `p3String`, `hsva`, `rgba`, `hsla`, `oklcha`, `p3`, `inSrgbGamut`). `setOklch` 및 광색역 입력(`oklch(...)`, `oklab(...)`, `color(display-p3 ...)`)에서 sRGB 색역을 벗어난 비클램핑 OKLCH 값을 보존합니다.
- CSS Color 4 · Display P3 · 파싱: `CSS_NAMED_COLORS`(148개 named colors), `parseColor`(hex, named, 공백 구분 구문, `rgb`, `hsl`, `hwb`, `lab`, `lch`, `oklab`, `oklch`, `color(display-p3 ...)`, `transparent`), `parseColorToOklch`, `parseDisplayP3`, `toSafeCssColor`, `hsvToRgb`, `rgbToHsv`, `hsvToHsl`, `hslToHsv`, `hwbToRgb`, `rgbToHwb`, `rgbToOklch`, `oklchToRgb`, `oklchToLinearSrgb`, `oklchToDisplayP3`, `displayP3ToOklch`, `rgbToDisplayP3`, `displayP3ToRgb`, `isInSrgbGamut`, `isInDisplayP3Gamut`, `rgbaToHex`, `formatRgb`, `formatHsl`, `formatOklch`, `formatDisplayP3`, `formatSnapshot`, `snapshotFrom`, `clamp`.
- 그라디언트: `GradientController`(`setType`, `setAngle`, `selectStop`, `setStopColor`, `setStopPosition`, `addStop`, `removeStop`, `setGradient`, `toCss`, `subscribe`, `snapshot`), `parseGradient`, `formatGradient`, `interpolateGradientColor`.
- 대비·접근성·분석: `getRelativeLuminance`, `getContrastRatio`, `getContrastReport`, `getContrastColor`, `getApcaContrast`, `getApcaReport`, `getContrastCurve`, `contrastCurveToSvgPath`, `findNearestAccessibleColor`, `simulateColorBlindness`, `getColorHarmony`, `generateColorScale`, `isSameColor`.
- 다국어·RTL: `getLabels`, `describeColor`, `getLocaleDirection` (9개 내장 로케일: `en`, `ko`, `ja`, `zh`, `"ar"` 자동 RTL, `es`, `fr`, `de`, `pt`, 및 `labels.describeColor` 커스텀 훅).
- 팔레트·팝오버 배치: `COMPACT_PALETTE`, `CIRCLE_PALETTE`, `SWATCH_GROUPS`, `getSliderSwatches`, `computePopoverPosition`(4방향 `top`/`bottom`/`left`/`right`, `dir`, `sideOffset`, `collisionPadding`), `supportsCssAnchorPositioning`, `getPopoverAnchorPositionArea`, `getPopoverAnchorStyles`.
- 키보드·저장소·히스토리 헬퍼: `pointToSV`, `stepSVFromKey`, `pointToWheelHue`, `wheelHueThumbPosition`, `stepHueFromKey`, `stepChannelFromKey`, `isEyeDropperSupported`, `pickWithEyeDropper`, `pushRecentColor`, `createRecentColorsStorage`, `ColorHistory`.
- 타입: `ColorFormat`, `ColorPickerLocale`, `ColorPickerDirection`, `ColorPickerLabels`, `ColorSnapshot`, `ColorPickerTheme`, `ContrastLevel`, `ContrastReport`, `ApcaLevel`, `ApcaReport`, `ContrastCurvePoint`, `ColorBlindnessType`, `ColorHarmonyScheme`, `ColorScaleStep`, `ColorScale`, `Rgba`, `Hsva`, `Hsla`, `Hwba`, `Oklcha`, `DisplayP3a`, `GradientType`, `GradientStop`, `GradientValue`, `GradientSnapshot`, `GradientListener`, `PopoverSide`, `PopoverAlign`, `PopoverPositionOptions`, `RecentColorsStorage`, `SwatchGroup`.
