<script setup lang="ts">
import { toSafeCssColor } from "@blueheartsworkshop/color-picker-core";
import { computed } from "vue";
import { useColorPickerContext } from "./context";

type Channel = "hue" | "alpha" | "red" | "green" | "blue" | "lightness" | "chroma";

const props = withDefaults(
  defineProps<{
    channel: Channel;
    disabled?: boolean;
  }>(),
  { disabled: false },
);

const { controller, snapshot, disabled: rootDisabled, labels, emitColor, commitColor } = useColorPickerContext();

const COMMIT_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

const gradient = (...colors: string[]) => `linear-gradient(var(--cp-gradient-dir, to right), ${colors.join(", ")})`;

const config = computed(() => {
  const { hsva, rgba, oklcha, rgbString } = snapshot.value;
  const l = labels.value;
  const thumb = toSafeCssColor(rgbString);
  const { r, g, b } = rgba;
  const lch = (lightness: number, chroma: number) => `oklch(${lightness} ${chroma} ${oklcha.h})`;

  switch (props.channel) {
    case "hue":
      return {
        label: l.hueSlider,
        max: 360,
        step: 1,
        value: Math.round(hsva.h),
        text: `${Math.round(hsva.h)}°`,
        style: { "--cp-thumb-color": toSafeCssColor(`hsl(${hsva.h} 100% 50%)`) },
      };
    case "alpha":
      return {
        label: l.alphaSlider,
        max: 100,
        step: 1,
        value: Math.round(hsva.a * 100),
        text: `${Math.round(hsva.a * 100)}%`,
        style: { "--cp-alpha-gradient": gradient("transparent", `rgb(${r} ${g} ${b})`), "--cp-thumb-color": thumb },
      };
    case "red":
      return {
        label: l.red,
        max: 255,
        step: 1,
        value: r,
        text: String(r),
        style: { backgroundImage: gradient(`rgb(0 ${g} ${b})`, `rgb(255 ${g} ${b})`), "--cp-thumb-color": thumb },
      };
    case "green":
      return {
        label: l.green,
        max: 255,
        step: 1,
        value: g,
        text: String(g),
        style: { backgroundImage: gradient(`rgb(${r} 0 ${b})`, `rgb(${r} 255 ${b})`), "--cp-thumb-color": thumb },
      };
    case "blue":
      return {
        label: l.blue,
        max: 255,
        step: 1,
        value: b,
        text: String(b),
        style: { backgroundImage: gradient(`rgb(${r} ${g} 0)`, `rgb(${r} ${g} 255)`), "--cp-thumb-color": thumb },
      };
    case "lightness": {
      const value = Math.round(oklcha.l * 100);
      return {
        label: l.oklchLightnessPercentage,
        max: 100,
        step: 1,
        value,
        text: `${value}%`,
        style: {
          backgroundImage: gradient(lch(0, oklcha.c), lch(0.5, oklcha.c), lch(1, oklcha.c)),
          "--cp-thumb-color": thumb,
        },
      };
    }
    default: {
      const value = Math.round(oklcha.c * 1000) / 1000;
      return {
        label: l.oklchChroma,
        max: 0.4,
        step: 0.001,
        value,
        text: String(value),
        style: { backgroundImage: gradient(lch(oklcha.l, 0), lch(oklcha.l, 0.4)), "--cp-thumb-color": thumb },
      };
    }
  }
});

const isDisabled = computed(() => props.disabled || rootDisabled.value);

function onInput(e: Event) {
  if (isDisabled.value) return;
  const value = Number((e.target as HTMLInputElement).value);
  // NaN keeps the other channels at their current values.
  switch (props.channel) {
    case "hue":
      controller.setHue(value);
      break;
    case "alpha":
      controller.setAlpha(value / 100);
      break;
    case "red":
      controller.setRgb(value, Number.NaN, Number.NaN);
      break;
    case "green":
      controller.setRgb(Number.NaN, value, Number.NaN);
      break;
    case "blue":
      controller.setRgb(Number.NaN, Number.NaN, value);
      break;
    case "lightness":
      controller.setOklch(value, Number.NaN, Number.NaN);
      break;
    default:
      controller.setOklch(Number.NaN, value, Number.NaN);
  }
  emitColor();
}

function commit() {
  if (!isDisabled.value) commitColor();
}

function onKeyUp(e: KeyboardEvent) {
  if (COMMIT_KEYS.has(e.key)) commit();
}
</script>

<template>
  <input
    type="range"
    :data-slot="`${channel}-slider`"
    :data-channel="channel"
    :aria-label="config.label"
    :aria-valuetext="config.text"
    min="0"
    :max="config.max"
    :step="config.step"
    :value="config.value"
    :disabled="isDisabled"
    class="cp-range"
    :class="{ 'cp-range-hue': channel === 'hue', 'cp-range-alpha': channel === 'alpha' }"
    :style="config.style"
    @input="onInput"
    @pointerup="commit"
    @keyup="onKeyUp"
  />
</template>
