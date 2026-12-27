<script setup lang="ts">
import {
  type ColorFormat,
  type ColorPickerDirection,
  type ColorPickerLabels,
  type ColorPickerLocale,
  type ColorPickerTheme,
  type ColorSnapshot,
  getLabels,
  getLocaleDirection,
} from "@blueheartsworkshop/color-picker-core";
import { computed, provide } from "vue";
import { COLOR_PICKER_CONTEXT_KEY } from "./context";
import { useColorController } from "./useColorController";

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    defaultValue?: string;
    enableAlpha?: boolean;
    outputFormat?: ColorFormat;
    disabled?: boolean;
    theme?: ColorPickerTheme;
    locale?: ColorPickerLocale;
    dir?: ColorPickerDirection;
    labels?: Partial<ColorPickerLabels>;
    unstyled?: boolean;
  }>(),
  {
    modelValue: undefined,
    defaultValue: "#FF0000",
    enableAlpha: false,
    outputFormat: "hex",
    disabled: false,
    theme: "neutral",
    locale: "en",
    dir: undefined,
    labels: undefined,
    unstyled: false,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
  change: [value: string];
  changeEnd: [value: string, snapshot: ColorSnapshot];
}>();

const resolvedDir = computed(() => props.dir ?? (getLocaleDirection(props.locale) === "rtl" ? "rtl" : undefined));

const { controller, snap, emitColor, commitColor } = useColorController({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  enableAlpha: () => props.enableAlpha,
  outputFormat: () => props.outputFormat,
  onEmit: (value) => {
    emit("update:modelValue", value);
    emit("change", value);
  },
  onChangeEnd: (value, snapshot) => {
    emit("changeEnd", value, snapshot);
  },
});

provide(COLOR_PICKER_CONTEXT_KEY, {
  controller,
  snapshot: snap,
  disabled: computed(() => props.disabled),
  locale: computed(() => props.locale),
  labels: computed(() => getLabels(props.locale, props.labels)),
  emitColor,
  commitColor,
});
</script>

<template>
  <div
    data-slot="color-picker-root"
    :data-theme="theme"
    :data-unstyled="unstyled ? '' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
    :aria-disabled="disabled || undefined"
    :dir="resolvedDir"
    :class="unstyled ? undefined : 'cp-root'"
  >
    <slot :controller="controller" :snapshot="snap" />
  </div>
</template>
