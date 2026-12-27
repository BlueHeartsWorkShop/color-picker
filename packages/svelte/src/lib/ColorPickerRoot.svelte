<script lang="ts">
import {
  ColorController,
  type ColorFormat,
  type ColorPickerDirection,
  type ColorPickerLabels,
  type ColorPickerLocale,
  type ColorPickerTheme,
  type ColorSnapshot,
  formatSnapshot,
  getLocaleDirection,
} from "@blueheartsworkshop/color-picker-core";
import { createEventDispatcher, setContext } from "svelte";
import { readable, writable } from "svelte/store";
import { COLOR_PICKER_CONTEXT_KEY, type ColorPickerContext, type ColorPickerContextOptions } from "./context.js";

export let value = "#FF0000";
export let enableAlpha = false;
export let outputFormat: ColorFormat = "hex";
export let disabled = false;
export let theme: ColorPickerTheme = "neutral";
export let locale: ColorPickerLocale = "en";
export let dir: ColorPickerDirection | undefined = undefined;
export let labels: Partial<ColorPickerLabels> | undefined = undefined;
export let unstyled = false;
export let onChange: ((value: string, snapshot: ColorSnapshot) => void) | undefined = undefined;
export let onChangeEnd: ((value: string, snapshot: ColorSnapshot) => void) | undefined = undefined;
let className = "";

export { className as class };

const dispatch = createEventDispatcher<{
  change: string;
  changeEnd: string;
}>();

const controller = new ColorController(value);
const snapshot = readable(controller.snapshot, (set) => controller.subscribe(set));
const options = writable<ColorPickerContextOptions>({ enableAlpha, disabled, outputFormat, locale, labels });
let lastValue = value;

$: options.set({ enableAlpha, disabled, outputFormat, locale, labels });
$: resolvedDir = dir ?? (getLocaleDirection(locale) === "rtl" ? "rtl" : undefined);
$: syncValue(value);

function syncValue(next: string) {
  if (next.toUpperCase() === lastValue.toUpperCase()) return;
  lastValue = next;
  controller.setColor(next);
}

function emit() {
  const current = controller.snapshot;
  const next = formatSnapshot(current, outputFormat, enableAlpha);
  lastValue = next;
  value = next;
  dispatch("change", next);
  onChange?.(next, current);
}

function commit() {
  emit();
  dispatch("changeEnd", lastValue);
  onChangeEnd?.(lastValue, controller.snapshot);
}

setContext<ColorPickerContext>(COLOR_PICKER_CONTEXT_KEY, {
  controller,
  snapshot,
  options: { subscribe: options.subscribe },
  emit,
  commit,
});
</script>

<div
  data-slot="color-picker-root"
  data-theme={theme}
  data-unstyled={unstyled ? "" : undefined}
  data-disabled={disabled ? "true" : undefined}
  aria-disabled={disabled || undefined}
  dir={resolvedDir}
  class={unstyled ? className : `cp-root ${className}`}
>
  <slot snapshot={$snapshot} />
</div>
