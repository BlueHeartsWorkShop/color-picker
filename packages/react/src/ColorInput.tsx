import {
  type ColorFormat,
  type ColorPickerDirection,
  type ColorPickerLabels,
  type ColorPickerLocale,
  type ColorPickerTheme,
  type ColorPickerVariant,
  type ColorSnapshot,
  computePopoverPosition,
  formatSnapshot,
  getLabels,
  getLocaleDirection,
  type PopoverAlign,
  type PopoverSide,
  parseColor,
  rgbToHsv,
  type SwatchGroup,
  snapshotFrom,
  toSafeCssColor,
} from "@blueheartsworkshop/color-picker-core";
import type React from "react";
import { forwardRef, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ColorPicker } from "./ColorPicker";
import { cn } from "./cn";
import {
  ChromeColorPicker,
  CircleColorPicker,
  CompactColorPicker,
  SliderColorPicker,
  SwatchesColorPicker,
  WheelColorPicker,
} from "./pickers";
import { CheckIcon, CloseIcon, CopyIcon } from "./primitives";

export interface ColorInputProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, snapshot?: ColorSnapshot) => void;
  onChangeEnd?: (value: string, snapshot?: ColorSnapshot) => void;
  variant?: ColorPickerVariant;
  outputFormat?: ColorFormat;
  enableAlpha?: boolean;
  disabled?: boolean;
  theme?: ColorPickerTheme;
  locale?: ColorPickerLocale;
  dir?: ColorPickerDirection;
  labels?: Partial<ColorPickerLabels>;
  contrastAgainst?: string;
  name?: string;
  placeholder?: string;
  clearable?: boolean;
  copyable?: boolean;
  allowEmpty?: boolean;
  colors?: readonly string[];
  groups?: readonly SwatchGroup[];
  side?: PopoverSide;
  align?: PopoverAlign;
  className?: string;
  id?: string;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  "aria-describedby"?: string;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  onFocus?: React.FocusEventHandler<HTMLInputElement>;
  sideOffset?: number;
  collisionPadding?: number;
}

export const ColorInput = forwardRef<HTMLInputElement, ColorInputProps>(function ColorInput(
  {
    value: controlledValue,
    defaultValue: defaultValueProp,
    onChange,
    onChangeEnd,
    variant = "chrome",
    outputFormat = "hex",
    enableAlpha = false,
    disabled = false,
    theme = "neutral",
    locale = "en",
    dir,
    labels,
    contrastAgainst,
    name,
    placeholder,
    clearable = false,
    copyable = false,
    allowEmpty = false,
    colors,
    groups,
    side = "bottom",
    align = "start",
    className,
    id,
    readOnly = false,
    required = false,
    invalid = false,
    "aria-describedby": ariaDescribedBy,
    onBlur,
    onFocus,
    sideOffset,
    collisionPadding,
  },
  ref,
) {
  const defaultValue = defaultValueProp ?? "#3B82F6";
  const resetValueRef = useRef(defaultValueProp ?? (allowEmpty ? "" : defaultValue));
  const isControlled = controlledValue !== undefined;
  const [innerValue, setInnerValue] = useState(defaultValue);
  const [draft, setDraft] = useState(controlledValue ?? defaultValue);
  const [isOpen, setIsOpen] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimerRef = useRef<number | undefined>(undefined);
  const copyTimerRef = useRef<number | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, side });
  const focused = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogId = useId();
  const t = getLabels(locale, labels);
  const resolvedDir = dir ?? (getLocaleDirection(locale) === "rtl" ? "rtl" : undefined);

  const currentValue = controlledValue ?? innerValue;
  const parsed = currentValue.trim() ? parseColor(currentValue) : null;

  useEffect(() => {
    if (!focused.current) setDraft(currentValue);
  }, [currentValue]);

  useEffect(() => {
    if (readOnly) setIsOpen(false);
  }, [readOnly]);

  useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (!form || isControlled) return;
    let timer: number | undefined;
    const onReset = (e: Event) => {
      // Deferred so that a later handler can still cancel the reset with preventDefault().
      timer = window.setTimeout(() => {
        if (e.defaultPrevented) return;
        setInnerValue(resetValueRef.current);
        setDraft(resetValueRef.current);
      }, 0);
    };
    form.addEventListener("reset", onReset);
    return () => {
      form.removeEventListener("reset", onReset);
      window.clearTimeout(timer);
    };
  }, [isControlled]);

  const setOpen = useCallback((next: boolean, restoreFocus = false) => {
    setIsOpen(next);
    if (!next && restoreFocus) triggerRef.current?.focus();
  }, []);

  const updatePosition = useCallback(() => {
    const anchor = rootRef.current;
    const panelEl = panelRef.current;
    if (!anchor || !panelEl) return;
    const effectiveDir: ColorPickerDirection =
      resolvedDir ?? (getComputedStyle(anchor).direction === "rtl" ? "rtl" : "ltr");
    const pos = computePopoverPosition(
      anchor.getBoundingClientRect(),
      { width: panelEl.offsetWidth || 256, height: panelEl.offsetHeight || 280 },
      { width: window.innerWidth, height: window.innerHeight },
      { side, align, dir: effectiveDir, sideOffset, collisionPadding },
    );
    setCoords(pos);
  }, [side, align, resolvedDir, sideOffset, collisionPadding]);

  useEffect(() => {
    if (!isOpen || !rendered || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => updatePosition());
    // The root is the positioning anchor, so it is observed along with the trigger and panel.
    for (const el of [rootRef.current, triggerRef.current, panelRef.current]) {
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [isOpen, rendered, updatePosition]);

  useEffect(() => {
    if (isOpen) {
      if (closeTimerRef.current !== undefined) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = undefined;
      }
      setClosing(false);
      setRendered(true);
      return;
    }
    if (!rendered) return;
    const panelEl = panelRef.current;
    if (!panelEl || typeof panelEl.getAnimations !== "function") {
      setClosing(false);
      setRendered(false);
      return;
    }
    setClosing(true);
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (closeTimerRef.current !== undefined) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = undefined;
      }
      setClosing(false);
      setRendered(false);
    };
    const onAnimationEnd = (e: AnimationEvent) => {
      if (e.target === panelEl) finish();
    };
    panelEl.addEventListener("animationend", onAnimationEnd);
    closeTimerRef.current = window.setTimeout(finish, 200);
    return () => {
      panelEl.removeEventListener("animationend", onAnimationEnd);
      if (closeTimerRef.current !== undefined) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = undefined;
      }
    };
  }, [isOpen, rendered]);

  useLayoutEffect(() => {
    const panelEl = panelRef.current;
    if (!rendered || !panelEl) return;
    if (typeof panelEl.showPopover === "function") {
      panelEl.setAttribute("popover", "manual");
      try {
        panelEl.showPopover();
      } catch {
        // Already open.
      }
    }
    updatePosition();
    return () => {
      if (typeof panelEl.hidePopover === "function") {
        try {
          panelEl.hidePopover();
        } catch {
          // Already hidden.
        }
      }
    };
  }, [rendered, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;
    const root = rootRef.current;
    const onFocusOut = (e: FocusEvent) => {
      const target = e.relatedTarget;
      if (!(target instanceof Node)) return;
      if (root?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || rootRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false, true);
      }
    };
    root?.addEventListener("focusout", onFocusOut);
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      root?.removeEventListener("focusout", onFocusOut);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen, setOpen, updatePosition]);

  const emitValue = (next: string, snap?: ColorSnapshot, commit = false) => {
    if (readOnly) return;
    if (controlledValue === undefined) setInnerValue(next);
    onChange?.(next, snap);
    if (commit) onChangeEnd?.(next, snap);
  };

  useEffect(
    () => () => {
      if (copyTimerRef.current !== undefined) {
        window.clearTimeout(copyTimerRef.current);
      }
    },
    [],
  );

  const handleCopy = async () => {
    if (!currentValue || disabled) return;
    try {
      await navigator.clipboard?.writeText(currentValue);
      setCopied(true);
      if (copyTimerRef.current !== undefined) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = undefined;
        setCopied(false);
      }, 1200);
    } catch {
      // Clipboard API unavailable.
    }
  };

  const pickerValue = parsed ? currentValue : "#3B82F6";

  const renderPicker = () => {
    const common = {
      value: pickerValue,
      onChange: (v: string, s: ColorSnapshot) => emitValue(v, s, false),
      onChangeEnd: (v: string, s: ColorSnapshot) => {
        if (!readOnly) onChangeEnd?.(v, s);
      },
      outputFormat,
      theme,
      disabled: disabled || readOnly,
      locale,
      dir: resolvedDir,
      labels,
    };
    switch (variant) {
      case "wheel":
        return <WheelColorPicker {...common} enableAlpha={enableAlpha} contrastAgainst={contrastAgainst} />;
      case "chrome":
        return <ChromeColorPicker {...common} enableAlpha={enableAlpha} contrastAgainst={contrastAgainst} />;
      case "compact":
        return <CompactColorPicker {...common} colors={colors} />;
      case "circle":
        return <CircleColorPicker {...common} colors={colors} />;
      case "swatches":
        return <SwatchesColorPicker {...common} groups={groups} />;
      case "slider":
        return <SliderColorPicker {...common} />;
      default:
        return <ColorPicker {...common} enableAlpha={enableAlpha} contrastAgainst={contrastAgainst} />;
    }
  };

  return (
    <div
      ref={rootRef}
      data-slot="color-input"
      data-invalid={invalid ? "" : undefined}
      data-readonly={readOnly ? "" : undefined}
      dir={resolvedDir}
      className={cn("cp-color-input-root", className)}
    >
      {name && <input type="hidden" name={name} value={currentValue} />}
      <div
        className="cp-input-group"
        data-disabled={disabled ? "true" : undefined}
        data-invalid={invalid ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
      >
        <button
          ref={triggerRef}
          type="button"
          data-slot="color-input-trigger"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls={isOpen ? dialogId : undefined}
          aria-label={parsed ? `${t.openPicker}: ${currentValue}` : t.emptyColor}
          disabled={disabled || readOnly}
          className="cp-input-swatch-btn"
          onClick={() => setOpen(!isOpen)}
        >
          {parsed ? (
            <span className="cp-swatch-fill" style={{ backgroundColor: toSafeCssColor(currentValue) }} />
          ) : (
            <span className="cp-input-empty-slash" aria-hidden="true" />
          )}
        </button>

        <input
          ref={ref}
          id={id}
          data-slot="color-input-field"
          aria-label={t.formatValue(outputFormat)}
          aria-invalid={invalid || undefined}
          aria-describedby={ariaDescribedBy}
          readOnly={readOnly}
          required={required}
          value={draft}
          placeholder={placeholder ?? (outputFormat === "hex" ? "#3B82F6" : `${outputFormat}(...)`)}
          disabled={disabled}
          spellCheck={false}
          className="cp-input-field"
          onFocus={(e) => {
            focused.current = true;
            onFocus?.(e);
          }}
          onChange={(e) => {
            if (readOnly) return;
            const raw = e.target.value;
            setDraft(raw);
            if (raw.trim() === "" && allowEmpty) {
              emitValue("", undefined, false);
              return;
            }
            const nextParsed = parseColor(raw);
            if (nextParsed) {
              const snap = snapshotFrom(rgbToHsv(nextParsed));
              emitValue(formatSnapshot(snap, outputFormat, enableAlpha), snap, false);
            }
          }}
          onBlur={(e) => {
            focused.current = false;
            onBlur?.(e);
            if (readOnly) return;
            if (draft.trim() === "" && allowEmpty) {
              setDraft("");
              emitValue("", undefined, true);
              return;
            }
            const nextParsed = parseColor(draft);
            if (nextParsed) {
              const snap = snapshotFrom(rgbToHsv(nextParsed));
              const formatted = formatSnapshot(snap, outputFormat, enableAlpha);
              setDraft(formatted);
              emitValue(formatted, snap, true);
            } else {
              setDraft(currentValue);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !readOnly) {
              focused.current = false;
              const nextParsed = parseColor(draft);
              if (nextParsed) {
                const snap = snapshotFrom(rgbToHsv(nextParsed));
                const formatted = formatSnapshot(snap, outputFormat, enableAlpha);
                setDraft(formatted);
                emitValue(formatted, snap, true);
              } else if (draft.trim() === "" && allowEmpty) {
                emitValue("", undefined, true);
              } else {
                setDraft(currentValue);
              }
            }
          }}
        />

        {copyable && currentValue && (
          <button
            type="button"
            data-slot="color-input-copy"
            data-copied={copied ? "true" : undefined}
            aria-label={copied ? t.copied : t.copyColor}
            title={copied ? t.copied : t.copyColor}
            disabled={disabled}
            className="cp-input-icon-btn"
            onClick={handleCopy}
          >
            {copied ? <CheckIcon color="currentColor" /> : <CopyIcon />}
          </button>
        )}

        {clearable && currentValue && !readOnly && (
          <button
            type="button"
            data-slot="color-input-clear"
            aria-label={t.clearColor}
            title={t.clearColor}
            disabled={disabled}
            className="cp-input-icon-btn"
            onClick={() => {
              setDraft("");
              emitValue("", undefined, true);
            }}
          >
            <CloseIcon />
          </button>
        )}
      </div>

      <span className="cp-sr-only" aria-live="polite" aria-atomic="true">
        {copied ? t.copied : ""}
      </span>

      {rendered && (
        <div
          ref={panelRef}
          id={dialogId}
          role="dialog"
          dir={resolvedDir}
          aria-label={t.colorPicker}
          data-slot="popover-content"
          data-side={coords.side}
          data-closing={closing ? "true" : undefined}
          className="cp-popover-content"
          style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
        >
          {renderPicker()}
        </div>
      )}
    </div>
  );
});

ColorInput.displayName = "ColorInput";
