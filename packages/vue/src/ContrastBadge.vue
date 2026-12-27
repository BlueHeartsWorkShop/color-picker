<script setup lang="ts">
import {
  type ColorPickerDirection,
  type ColorPickerLabels,
  type ColorPickerLocale,
  findNearestAccessibleColor,
  getApcaReport,
  getContrastReport,
  getLabels,
  getLocaleDirection,
  parseColor,
  rgbaToHex,
  toSafeCssColor,
} from "@blueheartsworkshop/color-picker-core";
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    foreground: string;
    background: string;
    locale?: ColorPickerLocale;
    dir?: ColorPickerDirection;
    labels?: Partial<ColorPickerLabels>;
    algorithm?: "wcag" | "apca";
    autoFix?: boolean;
  }>(),
  {
    locale: "en",
    dir: undefined,
    labels: undefined,
    algorithm: "wcag",
    autoFix: false,
  },
);

const emit = defineEmits<{
  autoFix: [hex: string];
}>();

const l = computed(() => getLabels(props.locale, props.labels));
const resolvedDir = computed(() => props.dir ?? (getLocaleDirection(props.locale) === "rtl" ? "rtl" : undefined));
const result = computed(() => {
  if (props.algorithm === "apca") {
    const apca = getApcaReport(props.foreground, props.background);
    if (!apca) return null;
    return { value: `Lc ${apca.lc.toFixed(1)}`, level: apca.level, pass: apca.absLc >= 60 };
  }
  const wcag = getContrastReport(props.foreground, props.background);
  if (!wcag) return null;
  return { value: `${wcag.ratio.toFixed(2)}:1`, level: wcag.level, pass: wcag.aa };
});

const fixed = computed(() => {
  if (!props.autoFix || !result.value || result.value.pass) return null;
  const next = findNearestAccessibleColor(props.foreground, props.background, 4.5);
  const current = parseColor(props.foreground);
  // An APCA failure can already meet WCAG 4.5, which would make the button a no-op.
  if (!next || !current || next === rgbaToHex(current, true)) return null;
  return next;
});
</script>

<template>
  <div
    v-if="result"
    data-slot="contrast-badge"
    role="group"
    :dir="resolvedDir"
    class="cp-contrast-badge"
    :aria-label="`${l.contrastLabel}: ${result.value} (${result.level})`"
  >
    <span
      class="cp-contrast-sample"
      :style="{ color: toSafeCssColor(foreground), backgroundColor: toSafeCssColor(background) }"
      aria-hidden="true"
    >
      Aa
    </span>
    <span class="cp-contrast-ratio">{{ result.value }}</span>
    <span class="cp-contrast-pill" :data-pass="result.pass ? 'true' : 'false'">
      {{ result.level }}
    </span>
    <button v-if="fixed" type="button" class="cp-contrast-autofix" @click="emit('autoFix', fixed)">Fix</button>
  </div>
</template>
