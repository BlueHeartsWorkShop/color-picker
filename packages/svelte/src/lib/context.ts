import type {
  ColorController,
  ColorFormat,
  ColorPickerLabels,
  ColorPickerLocale,
  ColorSnapshot,
} from "@blueheartsworkshop/color-picker-core";
import { getContext } from "svelte";
import type { Readable } from "svelte/store";

export const COLOR_PICKER_CONTEXT_KEY = Symbol("color-picker");

export interface ColorPickerContextOptions {
  enableAlpha: boolean;
  disabled: boolean;
  outputFormat: ColorFormat;
  locale: ColorPickerLocale;
  labels: Partial<ColorPickerLabels> | undefined;
}

export interface ColorPickerContext {
  controller: ColorController;
  snapshot: Readable<ColorSnapshot>;
  options: Readable<ColorPickerContextOptions>;
  /** Publishes the controller's current color as a change. */
  emit: () => void;
  /** Publishes the current color as a change and marks the interaction as finished. */
  commit: () => void;
}

export function getColorPickerContext(): ColorPickerContext {
  const context = getContext<ColorPickerContext | undefined>(COLOR_PICKER_CONTEXT_KEY);
  if (!context) throw new Error("getColorPickerContext() must be called inside <ColorPickerRoot>.");
  return context;
}
