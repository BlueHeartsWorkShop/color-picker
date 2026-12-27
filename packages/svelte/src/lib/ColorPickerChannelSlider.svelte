<script lang="ts">
import { getLabels } from "@blueheartsworkshop/color-picker-core";
import { getColorPickerContext } from "./context.js";

export let channel: "hue" | "alpha" | "red" | "green" | "blue" | "lightness" | "chroma";
export let disabled = false;
let className = "";

export { className as class };

const { controller, snapshot, options, emit, commit } = getColorPickerContext();
const commitKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);
const DIR = "var(--cp-gradient-dir, to right)";

$: text = getLabels($options.locale, $options.labels);
$: ({ hsva, rgba, oklcha, rgbString } = $snapshot);
$: alphaGradient = `linear-gradient(${DIR},transparent,rgb(${rgba.r} ${rgba.g} ${rgba.b}))`;
$: config = {
  hue: {
    label: text.hueSlider,
    max: 360,
    step: 1,
    value: Math.round(hsva.h),
    valueText: `${Math.round(hsva.h)}°`,
    style: `--cp-thumb-color: hsl(${hsva.h} 100% 50%)`,
  },
  alpha: {
    label: text.alphaSlider,
    max: 100,
    step: 1,
    value: Math.round(hsva.a * 100),
    valueText: `${Math.round(hsva.a * 100)}%`,
    style: `--cp-alpha-gradient: ${alphaGradient}; --cp-thumb-color: ${rgbString}`,
  },
  red: {
    label: text.red,
    max: 255,
    step: 1,
    value: rgba.r,
    valueText: `${rgba.r}`,
    style: `background-image: linear-gradient(${DIR},rgb(0 ${rgba.g} ${rgba.b}),rgb(255 ${rgba.g} ${rgba.b})); --cp-thumb-color: ${rgbString}`,
  },
  green: {
    label: text.green,
    max: 255,
    step: 1,
    value: rgba.g,
    valueText: `${rgba.g}`,
    style: `background-image: linear-gradient(${DIR},rgb(${rgba.r} 0 ${rgba.b}),rgb(${rgba.r} 255 ${rgba.b})); --cp-thumb-color: ${rgbString}`,
  },
  blue: {
    label: text.blue,
    max: 255,
    step: 1,
    value: rgba.b,
    valueText: `${rgba.b}`,
    style: `background-image: linear-gradient(${DIR},rgb(${rgba.r} ${rgba.g} 0),rgb(${rgba.r} ${rgba.g} 255)); --cp-thumb-color: ${rgbString}`,
  },
  lightness: {
    label: text.oklchLightnessPercentage,
    max: 100,
    step: 1,
    value: Math.round(oklcha.l * 100),
    valueText: `${Math.round(oklcha.l * 100)}%`,
    style: `background-image: linear-gradient(${DIR},oklch(0 ${oklcha.c} ${oklcha.h}),oklch(1 ${oklcha.c} ${oklcha.h})); --cp-thumb-color: ${rgbString}`,
  },
  chroma: {
    label: text.oklchChroma,
    max: 0.4,
    step: 0.001,
    value: Number(oklcha.c.toFixed(3)),
    valueText: oklcha.c.toFixed(3),
    style: `background-image: linear-gradient(${DIR},oklch(${oklcha.l} 0 ${oklcha.h}),oklch(${oklcha.l} 0.4 ${oklcha.h})); --cp-thumb-color: ${rgbString}`,
  },
}[channel];
$: isDisabled = disabled || $options.disabled;

function onInput(e: Event) {
  if (isDisabled) return;
  const next = Number((e.target as HTMLInputElement).value);
  if (channel === "hue") controller.setHue(next);
  else if (channel === "alpha") controller.setAlpha(next / 100);
  else if (channel === "lightness") controller.setOklch(next, Number.NaN, Number.NaN);
  else if (channel === "chroma") controller.setOklch(Number.NaN, next, Number.NaN);
  else {
    const { r, g, b } = controller.snapshot.rgba;
    controller.setRgb(channel === "red" ? next : r, channel === "green" ? next : g, channel === "blue" ? next : b);
  }
  emit();
}

function onPointerUp() {
  if (!isDisabled) commit();
}

function onKeyUp(e: KeyboardEvent) {
  if (!isDisabled && commitKeys.has(e.key)) commit();
}
</script>

<input
  type="range"
  data-slot="channel-slider"
  data-channel={channel}
  aria-label={config.label}
  aria-valuetext={config.valueText}
  min="0"
  max={config.max}
  step={config.step}
  disabled={isDisabled}
  value={config.value}
  class="cp-range {channel === 'hue' || channel === 'alpha' ? `cp-range-${channel}` : ''} {className}"
  style={config.style}
  on:input={onInput}
  on:pointerup={onPointerUp}
  on:keyup={onKeyUp}
/>
