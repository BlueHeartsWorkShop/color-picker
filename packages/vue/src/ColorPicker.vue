<script setup lang="ts">
import {
  ColorController,
  type ColorFormat,
  type ColorPickerDirection,
  type ColorPickerLabels,
  type ColorPickerLocale,
  type ColorPickerTheme,
  type ColorSnapshot,
  clamp,
  formatSnapshot,
  getLabels,
  getLocaleDirection,
  isEyeDropperSupported,
  pickWithEyeDropper,
  pushRecentColor,
  stepChannelFromKey,
  toSafeCssColor,
} from "@blueheartsworkshop/color-picker-core";
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import ColorArea from "./ColorArea.vue";
import ContrastBadge from "./ContrastBadge.vue";

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    defaultValue?: string;
    enableAlpha?: boolean;
    outputFormat?: ColorFormat;
    disabled?: boolean;
    theme?: ColorPickerTheme;
    recentColors?: string[];
    locale?: ColorPickerLocale;
    dir?: ColorPickerDirection;
    labels?: Partial<ColorPickerLabels>;
    contrastAgainst?: string;
    name?: string;
    showContrastCurve?: boolean;
    contrastAlgorithm?: "wcag" | "apca";
    compareColor?: string;
  }>(),
  {
    modelValue: undefined,
    defaultValue: "#FF0000",
    enableAlpha: false,
    outputFormat: "hex",
    disabled: false,
    theme: "neutral",
    recentColors: () => [],
    locale: "en",
    dir: undefined,
    labels: undefined,
    contrastAgainst: undefined,
    name: undefined,
    showContrastCurve: false,
    contrastAlgorithm: "wcag",
    compareColor: undefined,
  },
);
const emit = defineEmits<{
  "update:modelValue": [value: string];
  "update:recentColors": [colors: string[]];
  change: [value: string];
  changeEnd: [value: string, snapshot: ColorSnapshot];
}>();

const l = computed(() => getLabels(props.locale, props.labels));
const resolvedDir = computed(() => props.dir ?? (getLocaleDirection(props.locale) === "rtl" ? "rtl" : undefined));
const controller = new ColorController(props.modelValue ?? props.defaultValue);
const snap = shallowRef<ColorSnapshot>(controller.snapshot);
const hexInput = ref("");
const eyeDropper = ref(false);
let hexFocused = false;
let emitted = "";

const out = (s: ColorSnapshot) => formatSnapshot(s, props.outputFormat, props.enableAlpha);
const currentOutput = computed(() => out(snap.value));

const off = controller.subscribe((s) => {
  snap.value = s;
  if (!hexFocused) hexInput.value = out(s);
});
onMounted(() => {
  eyeDropper.value = isEyeDropperSupported();
});
onBeforeUnmount(off);
emitted = out(snap.value);

watch(
  () => props.modelValue,
  (v) => {
    if (v !== undefined && v.toUpperCase() !== emitted.toUpperCase()) controller.setColor(v);
  },
);
watch(
  () => [props.enableAlpha, props.outputFormat],
  () => {
    if (!hexFocused) hexInput.value = out(controller.snapshot);
  },
);

const COMMIT_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);
const CHANNELS = ["r", "g", "b"] as const;
const channelLabel = (ch: "r" | "g" | "b") => (ch === "r" ? l.value.red : ch === "g" ? l.value.green : l.value.blue);

const hsva = computed(() => snap.value.hsva);
const rgba = computed(() => snap.value.rgba);
const alphaBg = computed(
  () =>
    `linear-gradient(var(--cp-gradient-dir, to right),transparent,rgb(${rgba.value.r} ${rgba.value.g} ${rgba.value.b}))`,
);

function push(): string {
  const next = out(controller.snapshot);
  emitted = next;
  emit("update:modelValue", next);
  emit("change", next);
  return next;
}
function commit() {
  const next = push();
  emit("changeEnd", next, controller.snapshot);
  emit("update:recentColors", pushRecentColor(props.recentColors, controller.snapshot.hex));
}
function onArea(s: number, v: number) {
  controller.setSV(s, v);
  push();
}
function onAutoFix(hex: string) {
  if (props.disabled) return;
  const { a } = controller.snapshot.hsva;
  if (!controller.setColor(hex)) return;
  controller.setAlpha(a);
  commit();
}
function restoreCompare() {
  if (props.disabled || !props.compareColor) return;
  if (controller.setColor(props.compareColor)) commit();
}
function onHue(e: Event) {
  controller.setHue(Number((e.target as HTMLInputElement).value));
  push();
}
function onAlpha(e: Event) {
  controller.setAlpha(Number((e.target as HTMLInputElement).value) / 100);
  push();
}
function onRangeKeyUp(e: KeyboardEvent) {
  if (COMMIT_KEYS.has(e.key)) commit();
}
function onHexFocus() {
  hexFocused = true;
}
function onHex(e: Event) {
  const v = (e.target as HTMLInputElement).value;
  hexInput.value = v;
  if (controller.setColor(v)) push();
}
function onHexBlur() {
  hexFocused = false;
  hexInput.value = out(controller.snapshot);
}
function onHexEnter() {
  hexFocused = false;
  hexInput.value = out(controller.snapshot);
  commit();
}
function onRgb(ch: "r" | "g" | "b", e: Event) {
  const raw = (e.target as HTMLInputElement).value;
  if (raw.trim() === "") return;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return;
  const n = { r: rgba.value.r, g: rgba.value.g, b: rgba.value.b, [ch]: parsed };
  controller.setRgb(n.r, n.g, n.b);
  push();
}
function onRgbKeyDown(ch: "r" | "g" | "b", e: KeyboardEvent) {
  const next = stepChannelFromKey(e.key, rgba.value[ch], 0, 255, e.shiftKey, 1);
  if (next === null) return;
  e.preventDefault();
  const n = { r: rgba.value.r, g: rgba.value.g, b: rgba.value.b, [ch]: next };
  controller.setRgb(n.r, n.g, n.b);
  commit();
}
function onAlphaInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value;
  if (raw.trim() === "") return;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return;
  controller.setAlpha(clamp(parsed, 0, 100) / 100);
  push();
}
function onAlphaKeyDown(e: KeyboardEvent) {
  const next = stepChannelFromKey(e.key, Math.round(hsva.value.a * 100), 0, 100, e.shiftKey, 1);
  if (next === null) return;
  e.preventDefault();
  controller.setAlpha(clamp(next, 0, 100) / 100);
  commit();
}
async function pick() {
  const picked = await pickWithEyeDropper();
  if (picked && controller.setColor(picked)) commit();
}
function useRecent(c: string) {
  controller.setColor(c);
  commit();
}
</script>

<template>
  <div
    data-slot="color-picker"
    :data-theme="theme"
    :data-disabled="disabled ? 'true' : undefined"
    :aria-disabled="disabled || undefined"
    :dir="resolvedDir"
    class="cp-root"
  >
    <input v-if="name" type="hidden" :name="name" :value="currentOutput" />

    <ColorArea
      :hsva="hsva"
      :hex="snap.hex"
      :disabled="disabled"
      :locale="locale"
      :labels="labels"
      :show-contrast-curve="showContrastCurve"
      :contrast-against="contrastAgainst"
      @change="onArea"
      @commit="commit"
    />

    <input
      type="range"
      data-slot="hue-slider"
      :aria-label="l.hueSlider"
      min="0"
      max="360"
      :disabled="disabled"
      :value="Math.round(hsva.h)"
      class="cp-range cp-range-hue"
      :style="{ '--cp-thumb-color': toSafeCssColor(`hsl(${hsva.h} 100% 50%)`) }"
      @input="onHue"
      @pointerup="commit"
      @keyup="onRangeKeyUp"
    />

    <input
      v-if="enableAlpha"
      type="range"
      data-slot="alpha-slider"
      :aria-label="l.alphaSlider"
      min="0"
      max="100"
      :disabled="disabled"
      :value="Math.round(hsva.a * 100)"
      class="cp-range cp-range-alpha"
      :style="{ '--cp-alpha-gradient': alphaBg, '--cp-thumb-color': toSafeCssColor(snap.rgbString) }"
      @input="onAlpha"
      @pointerup="commit"
      @keyup="onRangeKeyUp"
    />

    <div data-slot="hex-row" class="cp-row">
      <button
        v-if="eyeDropper"
        type="button"
        data-slot="eyedropper"
        :aria-label="l.eyedropper"
        :disabled="disabled"
        class="cp-icon-btn"
        @click="pick"
      >
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m2 22 1-1h3l9-9" />
          <path d="M3 21v-3l9-9" />
          <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" />
        </svg>
      </button>
      <span v-if="compareColor" data-slot="compare-swatch" class="cp-swatch cp-compare-swatch">
        <button
          type="button"
          data-slot="compare-before"
          class="cp-swatch-fill"
          :aria-label="l.selectColor(compareColor)"
          :title="compareColor"
          :disabled="disabled"
          :style="{
            right: '50%',
            padding: 0,
            border: 0,
            borderRadius: 0,
            outlineOffset: '-2px',
            cursor: 'pointer',
            backgroundColor: toSafeCssColor(compareColor),
          }"
          @click="restoreCompare"
        />
        <span
          data-slot="compare-after"
          class="cp-swatch-fill"
          :style="{ left: '50%', borderRadius: 0, backgroundColor: toSafeCssColor(snap.rgbString) }"
        />
      </span>
      <span v-else data-slot="swatch" class="cp-swatch">
        <span class="cp-swatch-fill" :style="{ backgroundColor: toSafeCssColor(snap.rgbString) }" />
      </span>
      <input
        data-slot="hex-input"
        :aria-label="l.hexValue"
        :value="hexInput"
        :disabled="disabled"
        spellcheck="false"
        class="cp-hex-input"
        @focus="onHexFocus"
        @input="onHex"
        @blur="onHexBlur"
        @keydown.enter="onHexEnter"
      />
    </div>

    <div data-slot="channels" :data-alpha="enableAlpha ? 'true' : undefined" class="cp-channels">
      <label v-for="ch in CHANNELS" :key="ch" class="cp-channel">
        <input
          type="number"
          :data-slot="`channel-${ch}`"
          :aria-label="channelLabel(ch)"
          min="0"
          max="255"
          :disabled="disabled"
          :value="rgba[ch]"
          class="cp-number-input"
          @input="onRgb(ch, $event)"
          @keydown="onRgbKeyDown(ch, $event)"
          @blur="commit"
        />
        {{ ch }}
      </label>
      <label v-if="enableAlpha" class="cp-channel">
        <input
          type="number"
          data-slot="channel-a"
          :aria-label="l.alphaPercentage"
          min="0"
          max="100"
          :disabled="disabled"
          :value="Math.round(hsva.a * 100)"
          class="cp-number-input"
          @input="onAlphaInput"
          @keydown="onAlphaKeyDown"
          @blur="commit"
        />
        a%
      </label>
    </div>

    <ContrastBadge
      v-if="contrastAgainst"
      :foreground="snap.hex"
      :background="contrastAgainst"
      :locale="locale"
      :labels="labels"
      :algorithm="contrastAlgorithm"
      :auto-fix="!disabled"
      @auto-fix="onAutoFix"
    />

    <div
      v-if="recentColors.length"
      data-slot="recent"
      role="group"
      :aria-label="l.recentColors"
      class="cp-recent"
    >
      <button
        v-for="c in recentColors"
        :key="c"
        type="button"
        data-slot="recent-swatch"
        :title="c"
        :disabled="disabled"
        :aria-label="l.selectColor(c)"
        class="cp-recent-btn"
        :style="{ backgroundColor: toSafeCssColor(c) }"
        @click="useRecent(c)"
      />
    </div>
  </div>
</template>
