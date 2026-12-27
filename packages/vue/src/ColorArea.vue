<script setup lang="ts">
import {
  type ColorPickerLabels,
  type ColorPickerLocale,
  contrastCurveToSvgPath,
  getContrastCurve,
  getLabels,
  type Hsva,
  pointToSV,
  stepSVFromKey,
  toSafeCssColor,
} from "@blueheartsworkshop/color-picker-core";
import { computed, ref } from "vue";

const props = withDefaults(
  defineProps<{
    hsva: Hsva;
    hex: string;
    disabled?: boolean;
    locale?: ColorPickerLocale;
    labels?: Partial<ColorPickerLabels>;
    contrastAgainst?: string;
    showContrastCurve?: boolean;
  }>(),
  {
    disabled: false,
    locale: "en",
    labels: undefined,
    contrastAgainst: undefined,
    showContrastCurve: false,
  },
);

const emit = defineEmits<{
  change: [s: number, v: number];
  commit: [];
}>();

const areaRef = ref<HTMLDivElement>();
const dragging = ref(false);

const l = computed(() => getLabels(props.locale, props.labels));
const valueText = computed(() => l.value.describeColor(props.hsva));

const areaBg = computed(
  () => `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(${props.hsva.h} 100% 50%))`,
);

// Separate computed so the curves are only retraced when the hue changes, not on every S/V drag.
const hue = computed(() => props.hsva.h);
const curves = computed(() => {
  const background = props.contrastAgainst;
  if (!props.showContrastCurve || !background) return null;
  const path = (ratio: number) => contrastCurveToSvgPath(getContrastCurve(hue.value, background, ratio));
  return { aa: path(4.5), aaa: path(7) };
});

function moveTo(e: PointerEvent) {
  const el = areaRef.value;
  if (!el) return;
  const { s, v } = pointToSV(e.clientX, e.clientY, el.getBoundingClientRect());
  emit("change", s, v);
}

function onPointerDown(e: PointerEvent) {
  if (props.disabled) return;
  dragging.value = true;
  const el = e.currentTarget as HTMLElement;
  if (typeof el.setPointerCapture === "function") {
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic or unsupported pointer capture.
    }
  }
  moveTo(e);
}

function onPointerMove(e: PointerEvent) {
  if (dragging.value && !props.disabled) moveTo(e);
}

function endDrag() {
  if (!dragging.value) return;
  dragging.value = false;
  emit("commit");
}

function cancelDrag() {
  dragging.value = false;
}

function onKeyDown(e: KeyboardEvent) {
  if (props.disabled) return;
  const next = stepSVFromKey(e.key, props.hsva, e.shiftKey);
  if (!next) return;
  e.preventDefault();
  emit("change", next.s, next.v);
  emit("commit");
}
</script>

<template>
  <div
    ref="areaRef"
    data-slot="area"
    :data-dragging="dragging ? 'true' : undefined"
    role="slider"
    :aria-label="l.colorArea"
    :aria-valuemin="0"
    :aria-valuemax="100"
    :aria-valuenow="Math.round(hsva.v * 100)"
    :aria-valuetext="valueText"
    :aria-disabled="disabled || undefined"
    :tabindex="disabled ? -1 : 0"
    class="cp-area"
    :style="{ backgroundImage: areaBg }"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="endDrag"
    @pointercancel="cancelDrag"
    @lostpointercapture="cancelDrag"
    @keydown="onKeyDown"
  >
    <svg
      v-if="curves"
      aria-hidden="true"
      class="cp-contrast-curve-svg"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      width="100%"
      height="100%"
      fill="none"
      stroke="#fff"
      pointer-events="none"
    >
      <path data-level="AA" :d="curves.aa" vector-effect="non-scaling-stroke" />
      <path data-level="AAA" :d="curves.aaa" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" />
    </svg>
    <span
      data-slot="sv-thumb"
      class="cp-sv-thumb"
      :style="{ left: `${hsva.s * 100}%`, top: `${(1 - hsva.v) * 100}%`, backgroundColor: toSafeCssColor(hex) }"
    />
  </div>
</template>
