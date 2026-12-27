import type {
  ColorController,
  ColorPickerLabels,
  ColorPickerLocale,
  ColorSnapshot,
} from "@blueheartsworkshop/color-picker-core";
import { type InjectionKey, inject, type Ref, type ShallowRef } from "vue";

export interface ColorPickerContext {
  controller: ColorController;
  snapshot: Readonly<ShallowRef<ColorSnapshot>>;
  disabled: Readonly<Ref<boolean>>;
  locale: Readonly<Ref<ColorPickerLocale>>;
  labels: Readonly<Ref<ColorPickerLabels>>;
  /** Emits `update:modelValue` and `change` from the root. */
  emitColor: () => void;
  /** Emits `update:modelValue`, `change` and `changeEnd` from the root. */
  commitColor: () => void;
}

export const COLOR_PICKER_CONTEXT_KEY: InjectionKey<ColorPickerContext> = Symbol("color-picker-context");

export function useColorPickerContext(): ColorPickerContext {
  const context = inject(COLOR_PICKER_CONTEXT_KEY, null);
  if (!context) throw new Error("useColorPickerContext() must be used inside <ColorPickerRoot>.");
  return context;
}
