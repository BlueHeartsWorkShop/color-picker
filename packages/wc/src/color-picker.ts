import {
  ColorController,
  type ColorFormat,
  type ColorPickerLocale,
  type ColorSnapshot,
  formatSnapshot,
  getLabels,
  pointToSV,
  stepSVFromKey,
  toSafeCssColor,
} from "@blueheartsworkshop/color-picker-core";
import { CpBaseElement, normalizeFormat, normalizeLocale } from "./base";
import { createCheckIcon, createCopyIcon } from "./icons";
import { attachStyles } from "./styles";

const COMMIT_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);
const DEFAULT_COLOR = "#FF0000";

export class CpColorPickerElement extends CpBaseElement {
  static formAssociated = true;
  static observedAttributes = ["value", "output-format", "enable-alpha", "disabled", "theme", "locale", "dir", "name"];

  readonly #controller: ColorController;
  readonly #root: HTMLDivElement;
  readonly #area: HTMLDivElement;
  readonly #thumb: HTMLSpanElement;
  readonly #hue: HTMLInputElement;
  readonly #alpha: HTMLInputElement;
  readonly #swatchFill: HTMLSpanElement;
  readonly #hexInput: HTMLInputElement;
  readonly #copyBtn: HTMLButtonElement;
  readonly #status: HTMLSpanElement;

  #defaultValue = DEFAULT_COLOR;
  #defaultCaptured = false;
  #lastSyncedValue: string | null = null;
  #hexFocused = false;
  #dragging = false;
  #copyTimer: ReturnType<typeof setTimeout> | null = null;
  #unsubscribe: (() => void) | null = null;

  constructor() {
    super();
    this.#controller = new ColorController(DEFAULT_COLOR);
    attachStyles(this._shadow);

    this.#root = document.createElement("div");
    this.#root.className = "cp-root";
    this.#root.setAttribute("part", "root");

    // HSV color area
    this.#area = document.createElement("div");
    this.#area.className = "cp-area";
    this.#area.setAttribute("part", "area");
    this.#area.setAttribute("role", "slider");
    this.#area.setAttribute("aria-valuemin", "0");
    this.#area.setAttribute("aria-valuemax", "100");
    this.#area.tabIndex = 0;

    this.#thumb = document.createElement("span");
    this.#thumb.className = "cp-sv-thumb";
    this.#thumb.setAttribute("part", "area-thumb");
    this.#area.appendChild(this.#thumb);

    // Hue slider
    this.#hue = document.createElement("input");
    this.#hue.type = "range";
    this.#hue.className = "cp-range cp-range-hue";
    this.#hue.setAttribute("part", "hue");
    this.#hue.min = "0";
    this.#hue.max = "360";

    // Optional alpha slider
    this.#alpha = document.createElement("input");
    this.#alpha.type = "range";
    this.#alpha.className = "cp-range cp-range-alpha";
    this.#alpha.setAttribute("part", "alpha");
    this.#alpha.min = "0";
    this.#alpha.max = "100";
    this.#alpha.hidden = true;

    // Row: swatch + hex input + copy button
    const row = document.createElement("div");
    row.className = "cp-row";
    row.setAttribute("part", "row");

    const swatch = document.createElement("div");
    swatch.className = "cp-swatch";
    swatch.setAttribute("part", "swatch");
    this.#swatchFill = document.createElement("span");
    this.#swatchFill.className = "cp-swatch-fill";
    this.#swatchFill.setAttribute("part", "swatch-fill");
    swatch.appendChild(this.#swatchFill);

    this.#hexInput = document.createElement("input");
    this.#hexInput.type = "text";
    this.#hexInput.className = "cp-hex-input";
    this.#hexInput.setAttribute("part", "input");
    this.#hexInput.spellcheck = false;
    this.#hexInput.autocomplete = "off";

    this.#copyBtn = document.createElement("button");
    this.#copyBtn.type = "button";
    this.#copyBtn.className = "cp-icon-btn";
    this.#copyBtn.setAttribute("part", "copy-button");
    this.#copyBtn.appendChild(createCopyIcon());

    this.#status = document.createElement("span");
    this.#status.className = "cp-sr-only";
    this.#status.setAttribute("aria-live", "polite");

    row.append(swatch, this.#hexInput, this.#copyBtn);
    this.#root.append(this.#area, this.#hue, this.#alpha, row, this.#status);
    this._shadow.appendChild(this.#root);

    this.#bindEvents();
  }

  #bindEvents(): void {
    const moveArea = (e: PointerEvent) => {
      const { s, v } = pointToSV(e.clientX, e.clientY, this.#area.getBoundingClientRect());
      this.#controller.setSV(s, v);
      this.#notifyUserInput();
    };

    const endDrag = (commit: boolean) => {
      if (!this.#dragging) return;
      this.#dragging = false;
      this.#area.removeAttribute("data-dragging");
      if (commit) this.#notifyUserChange();
    };

    this.#area.addEventListener("pointerdown", (e) => {
      if (this._isEffectivelyDisabled()) return;
      this.#dragging = true;
      this.#area.setAttribute("data-dragging", "true");
      if (typeof this.#area.setPointerCapture === "function") {
        try {
          this.#area.setPointerCapture(e.pointerId);
        } catch {
          // Synthetic or unsupported pointer capture.
        }
      }
      moveArea(e);
    });
    this.#area.addEventListener("pointermove", (e) => {
      if (this.#dragging && !this._isEffectivelyDisabled()) moveArea(e);
    });
    this.#area.addEventListener("pointerup", () => endDrag(true));
    this.#area.addEventListener("pointercancel", () => endDrag(false));
    this.#area.addEventListener("lostpointercapture", () => endDrag(false));

    this.#area.addEventListener("keydown", (e) => {
      if (this._isEffectivelyDisabled()) return;
      const next = stepSVFromKey(e.key, this.#controller.snapshot.hsva, e.shiftKey);
      if (!next) return;
      e.preventDefault();
      this.#controller.setSV(next.s, next.v);
      this.#notifyUserInput();
      this.#notifyUserChange();
    });

    this.#hue.addEventListener("input", () => {
      if (this._isEffectivelyDisabled()) return;
      this.#controller.setHue(Number(this.#hue.value));
      this.#notifyUserInput();
    });
    this.#hue.addEventListener("change", () => {
      if (!this._isEffectivelyDisabled()) this.#notifyUserChange();
    });
    this.#hue.addEventListener("pointerup", () => {
      if (!this._isEffectivelyDisabled()) this.#notifyUserChange();
    });
    this.#hue.addEventListener("keyup", (e) => {
      if (!this._isEffectivelyDisabled() && COMMIT_KEYS.has(e.key)) this.#notifyUserChange();
    });

    this.#alpha.addEventListener("input", () => {
      if (this._isEffectivelyDisabled()) return;
      this.#controller.setAlpha(Number(this.#alpha.value) / 100);
      this.#notifyUserInput();
    });
    this.#alpha.addEventListener("change", () => {
      if (!this._isEffectivelyDisabled()) this.#notifyUserChange();
    });
    this.#alpha.addEventListener("pointerup", () => {
      if (!this._isEffectivelyDisabled()) this.#notifyUserChange();
    });
    this.#alpha.addEventListener("keyup", (e) => {
      if (!this._isEffectivelyDisabled() && COMMIT_KEYS.has(e.key)) this.#notifyUserChange();
    });

    this.#hexInput.addEventListener("focus", () => {
      this.#hexFocused = true;
    });
    this.#hexInput.addEventListener("input", () => {
      if (this._isEffectivelyDisabled()) return;
      if (this.#controller.setColor(this.#hexInput.value)) {
        this.#notifyUserInput();
      }
    });
    this.#hexInput.addEventListener("blur", () => {
      this.#hexFocused = false;
      this.#hexInput.value = this.#displayedHex(this.#controller.snapshot);
      if (!this._isEffectivelyDisabled()) this.#notifyUserChange();
    });
    this.#hexInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !this._isEffectivelyDisabled()) {
        this.#hexFocused = false;
        this.#hexInput.value = this.#displayedHex(this.#controller.snapshot);
        this.#notifyUserChange();
      }
    });

    this.#copyBtn.addEventListener("click", async () => {
      if (this._isEffectivelyDisabled()) return;
      const value = this.value;
      try {
        await navigator.clipboard?.writeText(value);
      } catch {
        // Clipboard access may be unavailable in non-secure contexts or jsdom.
      }
      this.#setCopiedFeedback(true);
    });
  }

  #setCopiedFeedback(copied: boolean): void {
    const t = getLabels(this._getLocale());
    if (this.#copyTimer) {
      clearTimeout(this.#copyTimer);
      this.#copyTimer = null;
    }
    this.#copyBtn.replaceChildren(copied ? createCheckIcon() : createCopyIcon());
    if (copied) {
      this.#copyBtn.setAttribute("data-copied", "true");
      this.#copyBtn.setAttribute("aria-label", t.copied);
      this.#status.textContent = t.copied;
      this.#copyTimer = setTimeout(() => {
        this.#setCopiedFeedback(false);
      }, 1500);
    } else {
      this.#copyBtn.removeAttribute("data-copied");
      this.#copyBtn.setAttribute("aria-label", t.copyColor);
      this.#status.textContent = "";
    }
  }

  #displayedHex(snap: ColorSnapshot): string {
    return this.enableAlpha ? snap.hexa : snap.hex;
  }

  #reflectValueAttribute(formatted: string): void {
    this.#lastSyncedValue = formatted;
    if (this.getAttribute("value") !== formatted) {
      this.setAttribute("value", formatted);
    }
  }

  #notifyUserInput(): void {
    const formatted = this.value;
    this.#reflectValueAttribute(formatted);
    this._syncFormValue(formatted);
    this._emitInput(formatted);
  }

  #notifyUserChange(): void {
    const formatted = this.value;
    this.#reflectValueAttribute(formatted);
    this._syncFormValue(formatted);
    this._emitChange();
  }

  connectedCallback(): void {
    if (!this.#defaultCaptured) {
      this.#defaultValue = this.getAttribute("value") ?? DEFAULT_COLOR;
      this.#defaultCaptured = true;
      if (this.hasAttribute("value")) {
        this.#controller.setColor(this.#defaultValue);
      }
    }
    if (!this.#unsubscribe) {
      this.#unsubscribe = this.#controller.subscribe((snap) => this.#render(snap));
    } else {
      this.#render(this.#controller.snapshot);
    }
    this._syncFormValue(this.value);
  }

  disconnectedCallback(): void {
    this.#unsubscribe?.();
    this.#unsubscribe = null;
    if (this.#copyTimer) {
      clearTimeout(this.#copyTimer);
      this.#copyTimer = null;
    }
  }

  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (oldVal === newVal) return;
    if (name === "value") {
      if (newVal === null || newVal === this.#lastSyncedValue) return;
      this.#lastSyncedValue = newVal;
      this.#controller.setColor(newVal);
      this._syncFormValue(this.value);
      return;
    }
    this.#render(this.#controller.snapshot);
    if (name === "output-format" || name === "enable-alpha" || name === "name" || name === "disabled") {
      this._syncFormValue(this.value);
    }
  }

  get value(): string {
    return formatSnapshot(this.#controller.snapshot, this._getOutputFormat(), this.enableAlpha);
  }

  set value(next: string) {
    if (typeof next !== "string") return;
    const ok = this.#controller.setColor(next);
    if (!ok) return;
    const formatted = this.value;
    this.#reflectValueAttribute(formatted);
    this._syncFormValue(formatted);
  }

  get snapshot(): ColorSnapshot {
    return this.#controller.snapshot;
  }

  set snapshot(next: ColorSnapshot) {
    if (!next) return;
    const source = next.oklchString || next.hexa || next.hex;
    if (source) this.value = source;
  }

  get outputFormat(): ColorFormat {
    return this._getOutputFormat();
  }

  set outputFormat(next: ColorFormat) {
    this.setAttribute("output-format", normalizeFormat(next));
  }

  get enableAlpha(): boolean {
    return this.hasAttribute("enable-alpha");
  }

  set enableAlpha(on: boolean) {
    this.toggleAttribute("enable-alpha", Boolean(on));
  }

  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }

  set disabled(on: boolean) {
    this.toggleAttribute("disabled", Boolean(on));
  }

  get theme(): string {
    return this.getAttribute("theme") ?? "";
  }

  set theme(next: string) {
    if (next) this.setAttribute("theme", next);
    else this.removeAttribute("theme");
  }

  get locale(): ColorPickerLocale {
    return this._getLocale();
  }

  set locale(next: ColorPickerLocale) {
    this.setAttribute("locale", normalizeLocale(next));
  }

  get name(): string {
    return this.getAttribute("name") ?? "";
  }

  set name(next: string) {
    if (next) this.setAttribute("name", next);
    else this.removeAttribute("name");
  }

  formResetCallback(): void {
    this.#hexFocused = false;
    this.#controller.setColor(this.#defaultValue);
    const formatted = this.value;
    this.#reflectValueAttribute(formatted);
    this._syncFormValue(formatted);
  }

  protected _updateDisabledState(): void {
    this.#render(this.#controller.snapshot);
    this._syncFormValue(this.value);
  }

  #render(snap: ColorSnapshot): void {
    const t = getLabels(this._getLocale());
    const disabled = this._isEffectivelyDisabled();
    const { hsva, rgba } = snap;
    const pure = `hsl(${hsva.h} 100% 50%)`;

    this._applyRootPresentation(this.#root);

    // Area
    this.#area.setAttribute("aria-label", t.colorArea);
    this.#area.setAttribute("aria-valuenow", String(Math.round(hsva.v * 100)));
    this.#area.setAttribute(
      "aria-valuetext",
      `${t.describeColor(hsva)}, ${Math.round(hsva.s * 100)}%, ${Math.round(hsva.v * 100)}%`,
    );
    this.#area.setAttribute("aria-disabled", disabled ? "true" : "false");
    this.#area.tabIndex = disabled ? -1 : 0;
    this.#area.style.backgroundImage = `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,${toSafeCssColor(pure)})`;

    this.#thumb.style.left = `${hsva.s * 100}%`;
    this.#thumb.style.top = `${(1 - hsva.v) * 100}%`;
    this.#thumb.style.backgroundColor = toSafeCssColor(snap.hex);

    // Hue
    this.#hue.setAttribute("aria-label", t.hueSlider);
    this.#hue.setAttribute("aria-valuetext", `${Math.round(hsva.h)}°`);
    this.#hue.value = String(Math.round(hsva.h));
    this.#hue.disabled = disabled;
    this.#hue.style.setProperty("--cp-thumb-color", toSafeCssColor(pure));

    // Alpha
    this.#alpha.hidden = !this.enableAlpha;
    this.#alpha.setAttribute("aria-label", t.alphaSlider);
    this.#alpha.setAttribute("aria-valuetext", `${Math.round(hsva.a * 100)}%`);
    this.#alpha.value = String(Math.round(hsva.a * 100));
    this.#alpha.disabled = disabled;
    this.#alpha.style.setProperty(
      "--cp-alpha-gradient",
      `linear-gradient(var(--cp-gradient-dir, to right),transparent,rgb(${rgba.r} ${rgba.g} ${rgba.b}))`,
    );
    this.#alpha.style.setProperty("--cp-thumb-color", toSafeCssColor(snap.rgbString));

    // Swatch, hex input, copy button
    this.#swatchFill.style.backgroundColor = toSafeCssColor(snap.rgbString);
    this.#hexInput.setAttribute("aria-label", t.hexValue);
    this.#hexInput.disabled = disabled;
    if (!this.#hexFocused) {
      this.#hexInput.value = this.#displayedHex(snap);
    }
    this.#copyBtn.disabled = disabled;
    if (this.#copyBtn.getAttribute("data-copied") !== "true") {
      this.#copyBtn.setAttribute("aria-label", t.copyColor);
    }
  }
}
