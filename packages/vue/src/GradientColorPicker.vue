<script setup lang="ts">
import {
  type ColorPickerDirection,
  type ColorPickerLabels,
  type ColorPickerLocale,
  type ColorPickerTheme,
  clamp,
  formatGradient,
  GradientController,
  type GradientSnapshot,
  type GradientType,
  getLabels,
  getLocaleDirection,
  parseColor,
  rgbaToHex,
  toSafeCssColor,
} from "@blueheartsworkshop/color-picker-core";
import { computed, onBeforeUnmount, ref, shallowRef, watch } from "vue";
import ColorPicker from "./ColorPicker.vue";

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    defaultValue?: string;
    enableAlpha?: boolean;
    disabled?: boolean;
    theme?: ColorPickerTheme;
    locale?: ColorPickerLocale;
    dir?: ColorPickerDirection;
    labels?: Partial<ColorPickerLabels>;
  }>(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    enableAlpha: false,
    disabled: false,
    theme: "neutral",
    locale: "en",
    dir: undefined,
    labels: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [css: string];
  change: [css: string];
  changeEnd: [css: string, snapshot: GradientSnapshot];
}>();

const TYPES: readonly { type: GradientType; label: string }[] = [
  { type: "linear", label: "Linear" },
  { type: "radial", label: "Radial" },
  { type: "conic", label: "Conic" },
];

const l = computed(() => getLabels(props.locale, props.labels));
const resolvedDir = computed(() => props.dir ?? (getLocaleDirection(props.locale) === "rtl" ? "rtl" : undefined));

const controller = new GradientController(props.modelValue ?? props.defaultValue);
const snap = shallowRef<GradientSnapshot>(controller.snapshot);
// Bumped on external changes so that the embedded picker is recreated with the new stop color.
const revision = ref(0);
let emitted = controller.toCss();
let draggingId: string | null = null;
let dragged = false;

const off = controller.subscribe((s) => {
  snap.value = s;
});
onBeforeUnmount(off);

watch(
  () => props.modelValue,
  (v) => {
    if (v === undefined || v === emitted || !controller.setGradient(v)) return;
    emitted = v;
    revision.value++;
  },
);

// The bar always runs left to right, independent of the gradient type and text direction.
const barGradient = computed(() => formatGradient({ type: "linear", angle: 90, stops: snap.value.value.stops }));
const canRemove = computed(() => !props.disabled && snap.value.value.stops.length > 2);

function push() {
  emitted = controller.toCss();
  emit("update:modelValue", emitted);
  emit("change", emitted);
}

function commit() {
  emit("changeEnd", controller.toCss(), controller.snapshot);
}

function update() {
  push();
  commit();
}

function positionFromEvent(e: MouseEvent, bar: HTMLElement | null): number | null {
  const rect = bar?.getBoundingClientRect();
  if (!rect || rect.width <= 0) return null;
  return Math.round(clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100));
}

function onBarClick(e: MouseEvent) {
  if (props.disabled) return;
  const position = positionFromEvent(e, e.currentTarget as HTMLElement);
  if (position === null) return;
  controller.addStop(position);
  update();
}

function onStopPointerDown(id: string, e: PointerEvent) {
  if (props.disabled || e.button > 0) return;
  const stop = e.currentTarget as HTMLElement;
  draggingId = id;
  dragged = false;
  stop.focus();
  try {
    stop.setPointerCapture?.(e.pointerId);
  } catch {
    // Synthetic or already-released pointer events may throw NotFoundError.
  }
  controller.selectStop(id);
}

function onStopPointerMove(id: string, e: PointerEvent) {
  if (props.disabled || draggingId !== id) return;
  const position = positionFromEvent(e, (e.currentTarget as HTMLElement).parentElement);
  if (position === null) return;
  dragged = true;
  controller.setStopPosition(id, position);
  push();
}

function onStopPointerEnd() {
  if (draggingId === null) return;
  draggingId = null;
  if (dragged) commit();
}

function stepPosition(key: string, current: number, shift: boolean): number | null {
  const step = shift ? 10 : 1;
  switch (key) {
    case "ArrowLeft":
    case "ArrowDown":
      return current - step;
    case "ArrowRight":
    case "ArrowUp":
      return current + step;
    case "PageDown":
      return current - 10;
    case "PageUp":
      return current + 10;
    case "Home":
      return 0;
    case "End":
      return 100;
    default:
      return null;
  }
}

function removeStop(id: string) {
  if (props.disabled || !controller.removeStop(id)) return;
  update();
}

function onStopKeyDown(id: string, position: number, e: KeyboardEvent) {
  if (props.disabled) return;
  if (e.key === "Delete" || e.key === "Backspace") {
    e.preventDefault();
    removeStop(id);
    return;
  }
  const next = stepPosition(e.key, position, e.shiftKey);
  if (next === null) return;
  e.preventDefault();
  controller.selectStop(id);
  controller.setStopPosition(id, next);
  update();
}

function setType(type: GradientType) {
  if (props.disabled || type === snap.value.value.type) return;
  controller.setType(type);
  update();
}

function onAngle(e: Event) {
  const raw = (e.target as HTMLInputElement).value;
  if (props.disabled || raw.trim() === "") return;
  controller.setAngle(Number(raw));
  update();
}

const activePickerColor = computed(() => {
  const parsed = parseColor(snap.value.activeStop.color);
  return parsed ? rgbaToHex(parsed, true) : snap.value.activeStop.color;
});

function onStopColor(color: string) {
  if (props.disabled) return;
  let nextColor = color;
  if (!props.enableAlpha) {
    const next = parseColor(color);
    const prev = parseColor(snap.value.activeStop.color);
    if (next && prev && prev.a < 1) {
      nextColor = rgbaToHex({ ...next, a: prev.a }, true);
    }
  }
  controller.setStopColor(snap.value.activeStopId, nextColor);
  push();
}
</script>

<template>
  <div
    data-slot="gradient-color-picker"
    :data-theme="theme"
    :data-disabled="disabled ? 'true' : undefined"
    :aria-disabled="disabled || undefined"
    :dir="resolvedDir"
    class="cp-root cp-gradient-root"
  >
    <div data-slot="gradient-preview" class="cp-gradient-preview" :style="{ '--cp-gradient': snap.css }" />

    <div
      data-slot="gradient-bar"
      class="cp-gradient-bar"
      :style="{ '--cp-gradient': barGradient }"
      @click.self="onBarClick"
    >
      <button
        v-for="stop in snap.value.stops"
        :key="stop.id"
        type="button"
        data-slot="gradient-stop"
        :data-active="stop.id === snap.activeStopId ? 'true' : undefined"
        :aria-pressed="stop.id === snap.activeStopId"
        :aria-label="`${l.selectColor(stop.color)} ${Math.round(stop.position)}%`"
        :disabled="disabled"
        class="cp-gradient-stop"
        :style="{ left: `${stop.position}%`, '--cp-stop-color': toSafeCssColor(stop.color) }"
        @click="controller.selectStop(stop.id)"
        @keydown="onStopKeyDown(stop.id, stop.position, $event)"
        @pointerdown="onStopPointerDown(stop.id, $event)"
        @pointermove="onStopPointerMove(stop.id, $event)"
        @pointerup="onStopPointerEnd"
        @pointercancel="onStopPointerEnd"
        @lostpointercapture="onStopPointerEnd"
      />
    </div>

    <div data-slot="gradient-controls" class="cp-gradient-controls">
      <div role="group" aria-label="Gradient type" class="cp-gradient-type-group">
        <button
          v-for="item in TYPES"
          :key="item.type"
          type="button"
          :data-slot="`gradient-type-${item.type}`"
          :data-active="snap.value.type === item.type ? 'true' : undefined"
          :aria-pressed="snap.value.type === item.type"
          :disabled="disabled"
          class="cp-gradient-type-btn"
          @click="setType(item.type)"
        >
          {{ item.label }}
        </button>
      </div>
      <input
        v-if="snap.value.type !== 'radial'"
        type="number"
        data-slot="gradient-angle"
        aria-label="Gradient angle"
        min="0"
        max="360"
        :disabled="disabled"
        :value="Math.round(snap.value.angle * 100) / 100"
        class="cp-gradient-angle-input"
        @change="onAngle"
      />
      <button
        type="button"
        data-slot="gradient-remove"
        aria-label="Remove color stop"
        :disabled="!canRemove"
        class="cp-gradient-remove-btn"
        @click="removeStop(snap.activeStopId)"
      >
        Remove
      </button>
    </div>

    <ColorPicker
      :key="`${revision}:${snap.activeStopId}`"
      :model-value="activePickerColor"
      :enable-alpha="enableAlpha"
      :disabled="disabled"
      :theme="theme"
      :locale="locale"
      :dir="dir"
      :labels="labels"
      :style="{ width: '100%', padding: 0, border: 0, boxShadow: 'none', background: 'transparent' }"
      @update:model-value="onStopColor"
      @change-end="commit"
    />
  </div>
</template>
