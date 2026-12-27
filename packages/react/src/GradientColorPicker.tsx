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
  getLocaleDirection,
  parseColor,
  rgbaToHex,
  toSafeCssColor,
} from "@blueheartsworkshop/color-picker-core";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ColorPicker } from "./ColorPicker";
import { cn } from "./cn";

const TYPES: readonly { type: GradientType; label: string }[] = [
  { type: "linear", label: "Linear" },
  { type: "radial", label: "Radial" },
  { type: "conic", label: "Conic" },
];

export interface GradientColorPickerProps {
  /** A CSS `linear-gradient()`, `radial-gradient()` or `conic-gradient()` string. */
  value?: string;
  defaultValue?: string;
  /** Called on every change with the CSS gradient and full snapshot. */
  onChange?: (css: string, snapshot: GradientSnapshot) => void;
  /** Called when an interaction commits (pointer up, key commit, blur, button click). */
  onChangeEnd?: (css: string, snapshot: GradientSnapshot) => void;
  enableAlpha?: boolean;
  disabled?: boolean;
  theme?: ColorPickerTheme;
  locale?: ColorPickerLocale;
  dir?: ColorPickerDirection;
  labels?: Partial<ColorPickerLabels>;
  className?: string;
}

export function GradientColorPicker({
  value,
  defaultValue,
  onChange,
  onChangeEnd,
  enableAlpha = false,
  disabled = false,
  theme = "neutral",
  locale = "en",
  dir,
  labels,
  className,
}: GradientColorPickerProps) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: the initial gradient is read once; later changes go through `value`
  const controller = useMemo(() => new GradientController(value ?? defaultValue), []);
  const [snap, setSnap] = useState<GradientSnapshot>(() => controller.snapshot);
  // The last string seen by the parent, so an echoed `value` does not reassign stop ids.
  const emitted = useRef(value ?? controller.toCss());
  const barRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; moved: boolean } | null>(null);
  const refocus = useRef(false);
  const resolvedDir = dir ?? (getLocaleDirection(locale) === "rtl" ? "rtl" : undefined);
  const { type, angle, stops } = snap.value;
  const activeColor = parseColor(snap.activeStop.color);

  useEffect(() => controller.subscribe(setSnap), [controller]);

  useEffect(() => {
    if (value === undefined || value === emitted.current) return;
    emitted.current = value;
    controller.setGradient(value);
  }, [value, controller]);

  // Keeps keyboard focus on the bar after the focused stop is removed.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    barRef.current?.querySelector<HTMLButtonElement>(`[data-stop-id="${snap.activeStopId}"]`)?.focus();
  }, [snap.activeStopId]);

  const emit = () => {
    const s = controller.snapshot;
    emitted.current = s.css;
    onChange?.(s.css, s);
  };

  const commit = () => {
    emit();
    const s = controller.snapshot;
    onChangeEnd?.(s.css, s);
  };

  const positionAt = (clientX: number): number | null => {
    const rect = barRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return null;
    return Math.round(clamp(((clientX - rect.left) / rect.width) * 100, 0, 100));
  };

  const endDrag = () => {
    const current = drag.current;
    drag.current = null;
    if (current?.moved) commit();
  };

  return (
    <div
      data-slot="gradient-color-picker"
      data-theme={theme}
      data-disabled={disabled ? "true" : undefined}
      aria-disabled={disabled || undefined}
      dir={resolvedDir}
      className={cn("cp-root cp-gradient-root", className)}
    >
      <div
        data-slot="gradient-preview"
        aria-hidden="true"
        className="cp-gradient-preview"
        style={{ "--cp-gradient": snap.css } as React.CSSProperties}
      />

      {/* biome-ignore lint/a11y/useSemanticElements: non-form ARIA group for gradient stops */}
      <div
        ref={barRef}
        data-slot="gradient-bar"
        role="group"
        aria-label="Gradient stops"
        className="cp-gradient-bar"
        style={{ "--cp-gradient": formatGradient({ type: "linear", angle: 90, stops }) } as React.CSSProperties}
        onClick={(e) => {
          if (disabled || e.target !== e.currentTarget) return;
          const position = positionAt(e.clientX);
          if (position === null) return;
          controller.addStop(position);
          commit();
        }}
        onKeyDown={(e) => {
          // Keyboard counterpart of clicking the bar: adds a stop beside the focused one.
          if (disabled || (e.key !== "Insert" && e.key !== "+")) return;
          e.preventDefault();
          const { position } = snap.activeStop;
          const after = stops.map((stop) => stop.position).filter((p) => p > position);
          const before = stops.map((stop) => stop.position).filter((p) => p < position);
          const neighbor = after.length > 0 ? Math.min(...after) : Math.max(0, ...before);
          controller.addStop((position + neighbor) / 2);
          refocus.current = true;
          commit();
        }}
      >
        {stops.map((stop) => {
          const isActive = stop.id === snap.activeStopId;
          return (
            <button
              key={stop.id}
              type="button"
              data-slot="gradient-stop"
              data-stop-id={stop.id}
              data-active={isActive ? "true" : undefined}
              aria-label={`Color stop ${stop.color} at ${Math.round(stop.position)}%`}
              aria-pressed={isActive}
              disabled={disabled}
              className="cp-gradient-stop"
              style={
                {
                  left: `${stop.position}%`,
                  "--cp-stop-color": toSafeCssColor(stop.color),
                } as React.CSSProperties
              }
              onFocus={() => controller.selectStop(stop.id)}
              onClick={() => controller.selectStop(stop.id)}
              onPointerDown={(e) => {
                if (disabled || e.button !== 0) return;
                drag.current = { id: stop.id, moved: false };
                controller.selectStop(stop.id);
                if (typeof e.currentTarget.setPointerCapture === "function") {
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Synthetic or unsupported pointer capture.
                  }
                }
              }}
              onPointerMove={(e) => {
                if (disabled || drag.current?.id !== stop.id) return;
                const position = positionAt(e.clientX);
                if (position === null || position === stop.position) return;
                drag.current.moved = true;
                controller.setStopPosition(stop.id, position);
                emit();
              }}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onLostPointerCapture={endDrag}
              onKeyDown={(e) => {
                if (disabled) return;
                if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                  e.preventDefault();
                  const step = (e.shiftKey ? 10 : 1) * (e.key === "ArrowLeft" ? -1 : 1);
                  controller.setStopPosition(stop.id, stop.position + step);
                  commit();
                } else if (e.key === "Delete" || e.key === "Backspace") {
                  e.preventDefault();
                  if (!controller.removeStop(stop.id)) return;
                  refocus.current = true;
                  commit();
                }
              }}
            />
          );
        })}
      </div>

      <div data-slot="gradient-controls" className="cp-gradient-controls">
        {/* biome-ignore lint/a11y/useSemanticElements: non-form ARIA group for gradient type toggles */}
        <div role="group" aria-label="Gradient type" className="cp-gradient-type-group">
          {TYPES.map((option) => (
            <button
              key={option.type}
              type="button"
              data-active={type === option.type ? "true" : undefined}
              aria-pressed={type === option.type}
              disabled={disabled}
              className="cp-gradient-type-btn"
              onClick={() => {
                controller.setType(option.type);
                commit();
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
        {type !== "radial" && (
          <input
            type="number"
            aria-label="Gradient angle"
            min={0}
            max={360}
            disabled={disabled}
            value={Math.round(angle * 100) / 100}
            className="cp-gradient-angle-input"
            onChange={(e) => {
              if (e.target.value.trim() === "") return;
              const parsed = Number(e.target.value);
              if (!Number.isFinite(parsed)) return;
              controller.setAngle(parsed);
              emit();
            }}
            onBlur={commit}
          />
        )}
        <button
          type="button"
          aria-label="Remove color stop"
          disabled={disabled || stops.length <= 2}
          className="cp-gradient-remove-btn"
          onClick={() => {
            if (controller.removeStop(snap.activeStopId)) commit();
          }}
        >
          Remove
        </button>
      </div>

      {/* Keyed by stop so that each stop gets its own hue and text input state. */}
      <ColorPicker
        key={snap.activeStopId}
        value={activeColor ? rgbaToHex(activeColor, true) : snap.activeStop.color}
        enableAlpha={enableAlpha}
        disabled={disabled}
        theme={theme}
        locale={locale}
        dir={dir}
        labels={labels}
        className="cp-gradient-picker"
        onChange={(_, color) => {
          // `hexa` keeps a translucent stop's alpha even when the alpha slider is hidden.
          controller.setStopColor(snap.activeStopId, color.hexa);
          emit();
        }}
        onChangeEnd={() => {
          const s = controller.snapshot;
          onChangeEnd?.(s.css, s);
        }}
      />
    </div>
  );
}
