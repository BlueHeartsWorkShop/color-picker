import {
  type ColorController,
  type ColorFormat,
  type ColorPickerDirection,
  type ColorPickerLabels,
  type ColorPickerLocale,
  type ColorPickerTheme,
  type ColorSnapshot,
  getLabels,
  getLocaleDirection,
  toSafeCssColor,
} from "@blueheartsworkshop/color-picker-core";
import type React from "react";
import { createContext, useContext, useEffect, useState } from "react";
import { cn } from "./cn";
import { useColorController } from "./useColorController";

const COMMIT_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

export interface ColorPickerContextValue {
  controller: ColorController;
  snapshot: ColorSnapshot;
  disabled: boolean;
  locale: ColorPickerLocale;
  unstyled: boolean;
  /** Reports the controller's current color through `onChange`. Call after mutating the controller. */
  emit: () => void;
  /** Like `emit`, and also reports through `onChangeEnd`. */
  commit: () => void;
}

const ColorPickerContext = createContext<ColorPickerContextValue | null>(null);

export function useColorPickerContext(): ColorPickerContextValue {
  const context = useContext(ColorPickerContext);
  if (!context) throw new Error("useColorPickerContext must be used within <ColorPickerRoot>");
  return context;
}

export interface ColorPickerRootProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, snapshot: ColorSnapshot) => void;
  onChangeEnd?: (value: string, snapshot: ColorSnapshot) => void;
  outputFormat?: ColorFormat;
  enableAlpha?: boolean;
  disabled?: boolean;
  theme?: ColorPickerTheme;
  locale?: ColorPickerLocale;
  dir?: ColorPickerDirection;
  /** Drops the built-in class names so that the parts can be styled from scratch. */
  unstyled?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export function ColorPickerRoot({
  value,
  defaultValue,
  onChange,
  onChangeEnd,
  outputFormat,
  enableAlpha,
  disabled = false,
  theme = "neutral",
  locale = "en",
  dir,
  unstyled = false,
  className,
  children,
}: ColorPickerRootProps) {
  const { controller, snap, emit, commit } = useColorController({
    value,
    defaultValue,
    enableAlpha,
    outputFormat,
    onChange,
    onChangeEnd,
  });
  const resolvedDir = dir ?? (getLocaleDirection(locale) === "rtl" ? "rtl" : undefined);

  return (
    <ColorPickerContext.Provider value={{ controller, snapshot: snap, disabled, locale, unstyled, emit, commit }}>
      <div
        data-slot="color-picker-root"
        data-unstyled={unstyled ? "" : undefined}
        data-theme={theme}
        data-disabled={disabled ? "true" : undefined}
        aria-disabled={disabled || undefined}
        dir={resolvedDir}
        className={unstyled ? className : cn("cp-root", className)}
      >
        {children}
      </div>
    </ColorPickerContext.Provider>
  );
}

export interface ColorPickerChannelSliderProps {
  channel: "hue" | "alpha" | "red" | "green" | "blue" | "lightness" | "chroma";
  /** Overrides the controller from `<ColorPickerRoot>`. Required outside of it. */
  controller?: ColorController;
  disabled?: boolean;
  locale?: ColorPickerLocale;
  labels?: Partial<ColorPickerLabels>;
  className?: string;
}

export function ColorPickerChannelSlider({
  channel,
  controller: controllerProp,
  disabled,
  locale,
  labels,
  className,
}: ColorPickerChannelSliderProps) {
  const context = useContext(ColorPickerContext);
  const controller = controllerProp ?? context?.controller;
  if (!controller) throw new Error("ColorPickerChannelSlider needs <ColorPickerRoot> or a `controller` prop");

  const [snap, setSnap] = useState<ColorSnapshot>(() => controller.snapshot);
  useEffect(() => controller.subscribe(setSnap), [controller]);

  // The root's callbacks only describe the root's own controller.
  const root = context?.controller === controller ? context : null;
  const isDisabled = disabled ?? context?.disabled ?? false;
  const unstyled = context?.unstyled ?? false;
  const t = getLabels(locale ?? context?.locale ?? "en", labels);
  const { hsva, rgba, oklcha } = snap;

  const config = {
    hue: { label: t.hueSlider, max: 360, step: 1, value: Math.round(hsva.h), set: (n: number) => controller.setHue(n) },
    alpha: {
      label: t.alphaSlider,
      max: 100,
      step: 1,
      value: Math.round(hsva.a * 100),
      set: (n: number) => controller.setAlpha(n / 100),
    },
    red: { label: t.red, max: 255, step: 1, value: rgba.r, set: (n: number) => controller.setRgb(n, rgba.g, rgba.b) },
    green: {
      label: t.green,
      max: 255,
      step: 1,
      value: rgba.g,
      set: (n: number) => controller.setRgb(rgba.r, n, rgba.b),
    },
    blue: { label: t.blue, max: 255, step: 1, value: rgba.b, set: (n: number) => controller.setRgb(rgba.r, rgba.g, n) },
    lightness: {
      label: t.oklchLightnessPercentage,
      max: 100,
      step: 1,
      value: Math.round(oklcha.l * 100),
      set: (n: number) => controller.setOklch(n, oklcha.c, oklcha.h),
    },
    chroma: {
      label: t.oklchChroma,
      max: 0.4,
      step: 0.001,
      value: Math.round(oklcha.c * 1000) / 1000,
      set: (n: number) => controller.setOklch(oklcha.l * 100, n, oklcha.h),
    },
  }[channel];

  let style: React.CSSProperties | undefined;
  if (!unstyled && channel === "hue") {
    style = { "--cp-thumb-color": toSafeCssColor(`hsl(${hsva.h} 100% 50%)`) } as React.CSSProperties;
  } else if (!unstyled && channel === "alpha") {
    style = {
      "--cp-alpha-gradient": `linear-gradient(var(--cp-gradient-dir, to right),transparent,rgb(${rgba.r} ${rgba.g} ${rgba.b}))`,
      "--cp-thumb-color": toSafeCssColor(snap.rgbString),
    } as React.CSSProperties;
  }

  const builtIn = cn(
    "cp-range",
    channel === "hue" && "cp-range-hue",
    channel === "alpha" && "cp-range-alpha",
    className,
  );

  return (
    <input
      type="range"
      data-slot="channel-slider"
      data-channel={channel}
      aria-label={config.label}
      min={0}
      max={config.max}
      step={config.step}
      value={config.value}
      disabled={isDisabled}
      className={unstyled ? className : builtIn}
      style={style}
      onChange={(e) => {
        config.set(Number(e.target.value));
        root?.emit();
      }}
      onPointerUp={() => root?.commit()}
      onKeyUp={(e) => {
        if (COMMIT_KEYS.has(e.key)) root?.commit();
      }}
    />
  );
}
