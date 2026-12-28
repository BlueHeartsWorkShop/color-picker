import {
  type ColorFormat,
  type ColorPickerLocale,
  type ColorSnapshot,
  formatSnapshot,
  getLabels,
  parseColor,
  rgbToHsv,
  snapshotFrom,
  toSafeCssColor,
} from "@blueheartsworkshop/color-picker-core";
import { CpBaseElement, normalizeFormat, normalizeLocale } from "./base";
import { CpColorPickerElement } from "./color-picker";
import { createCloseIcon } from "./icons";
import { attachStyles } from "./styles";

const POPOVER_ID = "cp-color-input-popover";

export class CpColorInputElement extends CpBaseElement {
  static formAssociated = true;
  static observedAttributes = [
    "value",
    "output-format",
    "enable-alpha",
    "disabled",
    "readonly",
    "required",
    "invalid",
    "placeholder",
    "clearable",
    "theme",
    "locale",
    "dir",
    "name",
  ];

  readonly #root: HTMLDivElement;
  readonly #group: HTMLDivElement;
  readonly #trigger: HTMLButtonElement;
  readonly #swatchFill: HTMLSpanElement;
  readonly #emptySlash: HTMLSpanElement;
  readonly #input: HTMLInputElement;
  readonly #clearBtn: HTMLButtonElement;
  readonly #popover: HTMLDivElement;
  readonly #picker: CpColorPickerElement;

  #value = "";
  #defaultValue = "";
  #defaultCaptured = false;
  #lastSyncedValue: string | null = null;
  #open = false;
  #inputFocused = false;
  #onDocumentPointerDown: ((e: PointerEvent) => void) | null = null;

  constructor() {
    super();
    attachStyles(this._shadow);

    this.#root = document.createElement("div");
    this.#root.className = "cp-color-input-root cp-wc-popover-anchor";
    this.#root.setAttribute("part", "root");

    this.#group = document.createElement("div");
    this.#group.className = "cp-input-group";
    this.#group.setAttribute("part", "group");

    // Trigger swatch button
    this.#trigger = document.createElement("button");
    this.#trigger.type = "button";
    this.#trigger.className = "cp-input-swatch-btn";
    this.#trigger.setAttribute("part", "trigger swatch");
    this.#trigger.setAttribute("aria-haspopup", "dialog");
    this.#trigger.setAttribute("aria-expanded", "false");
    this.#trigger.setAttribute("aria-controls", POPOVER_ID);

    this.#swatchFill = document.createElement("span");
    this.#swatchFill.className = "cp-swatch-fill";
    this.#swatchFill.setAttribute("part", "swatch-fill");

    this.#emptySlash = document.createElement("span");
    this.#emptySlash.className = "cp-input-empty-slash";
    this.#emptySlash.setAttribute("aria-hidden", "true");

    this.#trigger.append(this.#swatchFill, this.#emptySlash);

    // Text input
    this.#input = document.createElement("input");
    this.#input.type = "text";
    this.#input.className = "cp-input-field";
    this.#input.setAttribute("part", "input");
    this.#input.spellcheck = false;
    this.#input.autocomplete = "off";

    // Optional clear button
    this.#clearBtn = document.createElement("button");
    this.#clearBtn.type = "button";
    this.#clearBtn.className = "cp-input-icon-btn";
    this.#clearBtn.setAttribute("part", "clear-button");
    this.#clearBtn.hidden = true;
    this.#clearBtn.appendChild(createCloseIcon());

    this.#group.append(this.#trigger, this.#input, this.#clearBtn);

    // Popover panel containing <cp-color-picker>
    this.#popover = document.createElement("div");
    this.#popover.id = POPOVER_ID;
    this.#popover.className = "cp-wc-popover-panel";
    this.#popover.setAttribute("part", "popover");
    this.#popover.setAttribute("role", "dialog");
    this.#popover.hidden = true;

    this.#picker = new CpColorPickerElement();
    this.#picker.setAttribute("part", "picker");
    this.#picker.setAttribute("exportparts", "area,hue,alpha,swatch,input:picker-input,copy-button");
    this.#popover.appendChild(this.#picker);

    this.#root.append(this.#group, this.#popover);
    this._shadow.appendChild(this.#root);

    this.#bindEvents();
  }

  #bindEvents(): void {
    this.#trigger.addEventListener("click", () => {
      if (this._isEffectivelyDisabled() || this.readOnly) return;
      this.#setOpen(!this.#open, false);
    });

    this.#input.addEventListener("focus", () => {
      this.#inputFocused = true;
    });

    this.#input.addEventListener("input", (e) => {
      e.stopPropagation();
      if (this._isEffectivelyDisabled() || this.readOnly) return;
      const raw = this.#input.value;
      if (!raw.trim()) {
        this.#setValueInternal("", true, false);
        return;
      }
      const parsed = parseColor(raw);
      if (parsed) {
        this.#setValueInternal(raw.trim(), true, false);
      } else {
        this.#value = raw;
        this._syncFormValue(raw);
        this.#syncValidation();
        this._emitInput(raw);
      }
    });

    this.#input.addEventListener("change", (e) => {
      e.stopPropagation();
      if (this._isEffectivelyDisabled() || this.readOnly) return;
      this.#commitDraft();
    });

    this.#input.addEventListener("blur", () => {
      this.#inputFocused = false;
      if (this._isEffectivelyDisabled() || this.readOnly) return;
      this.#commitDraft();
    });

    this.#input.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.#open) {
        e.preventDefault();
        e.stopPropagation();
        this.#setOpen(false, true);
      } else if (e.key === "Enter" && !this._isEffectivelyDisabled() && !this.readOnly) {
        this.#inputFocused = false;
        this.#commitDraft();
      }
    });

    this.#clearBtn.addEventListener("click", () => {
      if (this._isEffectivelyDisabled() || this.readOnly) return;
      this.#setValueInternal("", true, true);
      this.#setOpen(false, false);
      this.#input.focus();
    });

    this.#popover.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.#open) {
        e.preventDefault();
        e.stopPropagation();
        this.#setOpen(false, true);
      }
    });

    this.#picker.addEventListener("input", (e) => {
      e.stopPropagation();
      if (this._isEffectivelyDisabled() || this.readOnly) return;
      const next = this.#picker.value;
      this.#setValueInternal(next, true, false, true);
    });

    this.#picker.addEventListener("change", (e) => {
      e.stopPropagation();
      if (this._isEffectivelyDisabled() || this.readOnly) return;
      const next = this.#picker.value;
      this.#setValueInternal(next, false, true, true);
    });
  }

  #commitDraft(): void {
    const trimmed = this.#value.trim();
    if (!trimmed) {
      this.#setValueInternal("", false, true);
      return;
    }
    const parsed = parseColor(trimmed);
    if (parsed) {
      const formatted = formatSnapshot(snapshotFrom(rgbToHsv(parsed)), this._getOutputFormat(), this.enableAlpha);
      this.#setValueInternal(formatted, false, true);
    } else {
      this.#input.value = this.#value;
      this._syncFormValue(this.#value);
      this.#syncValidation();
      this._emitChange();
    }
  }

  #setValueInternal(next: string, emitInput: boolean, emitChange: boolean, fromPicker = false): void {
    this.#value = next;
    this.#lastSyncedValue = next;
    if (this.getAttribute("value") !== next) {
      if (next) this.setAttribute("value", next);
      else this.removeAttribute("value");
    }
    if (!fromPicker && next.trim() && parseColor(next)) {
      this.#picker.value = next;
    }
    this._syncFormValue(next);
    this.#syncValidation();
    this.#render();
    if (emitInput) this._emitInput(next);
    if (emitChange) this._emitChange();
  }

  #setOpen(open: boolean, restoreFocus: boolean): void {
    if (this.#open === open) return;
    this.#open = open;
    this.#popover.hidden = !open;
    this.#trigger.setAttribute("aria-expanded", String(open));
    this._setCustomState("open", open);

    if (open) {
      if (this.#value.trim() && parseColor(this.#value)) {
        this.#picker.value = this.#value;
      }
      this.#attachOutsideListener();
    } else {
      this.#detachOutsideListener();
      if (restoreFocus) this.#trigger.focus();
    }
  }

  #attachOutsideListener(): void {
    if (this.#onDocumentPointerDown || typeof document === "undefined") return;
    this.#onDocumentPointerDown = (e: PointerEvent) => {
      if (!this.#open) return;
      if (!e.composedPath().includes(this)) {
        this.#setOpen(false, false);
      }
    };
    document.addEventListener("pointerdown", this.#onDocumentPointerDown);
  }

  #detachOutsideListener(): void {
    if (!this.#onDocumentPointerDown || typeof document === "undefined") return;
    document.removeEventListener("pointerdown", this.#onDocumentPointerDown);
    this.#onDocumentPointerDown = null;
  }

  #syncValidation(): void {
    const missing = this.required && !this.#value.trim();
    const explicitInvalid = this.hasAttribute("invalid");
    const isInvalid = missing || explicitInvalid;

    if (missing) {
      this._syncValidity({ valueMissing: true }, "Please select a color.", this.#input);
    } else {
      this._syncValidity({});
    }

    this._setCustomState("invalid", isInvalid);

    if (isInvalid) {
      this.#root.setAttribute("data-invalid", "true");
      this.#group.setAttribute("data-invalid", "true");
      this.#input.setAttribute("aria-invalid", "true");
    } else {
      this.#root.removeAttribute("data-invalid");
      this.#group.removeAttribute("data-invalid");
      this.#input.removeAttribute("aria-invalid");
    }
  }

  connectedCallback(): void {
    if (!this.#defaultCaptured) {
      this.#defaultValue = this.getAttribute("value") ?? "";
      this.#value = this.#defaultValue;
      this.#lastSyncedValue = this.#defaultValue;
      this.#defaultCaptured = true;
    }
    this.#render();
    this._syncFormValue(this.#value);
    this.#syncValidation();
    if (this.#open) {
      this.#attachOutsideListener();
    }
  }

  disconnectedCallback(): void {
    this.#detachOutsideListener();
  }

  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (oldVal === newVal) return;
    if (name === "value") {
      const normalized = newVal ?? "";
      if (normalized === this.#lastSyncedValue) return;
      this.#lastSyncedValue = normalized;
      this.#value = normalized;
      if (normalized.trim() && parseColor(normalized)) {
        this.#picker.value = normalized;
      }
      this._syncFormValue(normalized);
      this.#syncValidation();
      this.#render();
      return;
    }
    if (name === "readonly" && this.readOnly && this.#open) {
      this.#setOpen(false, false);
    }
    if (name === "required" || name === "invalid") {
      this.#syncValidation();
    }
    if (name === "name" || name === "disabled") {
      this._syncFormValue(this.#value);
    }
    this.#render();
  }

  get value(): string {
    return this.#value;
  }

  set value(next: string) {
    const normalized = typeof next === "string" ? next : "";
    this.#setValueInternal(normalized, false, false);
  }

  get snapshot(): ColorSnapshot | null {
    const parsed = this.#value.trim() ? parseColor(this.#value) : null;
    return parsed ? snapshotFrom(rgbToHsv(parsed)) : null;
  }

  set snapshot(next: ColorSnapshot | null) {
    if (!next) {
      this.value = "";
      return;
    }
    this.value = formatSnapshot(next, this._getOutputFormat(), this.enableAlpha);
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

  get readOnly(): boolean {
    return this.hasAttribute("readonly");
  }

  set readOnly(on: boolean) {
    this.toggleAttribute("readonly", Boolean(on));
  }

  get required(): boolean {
    return this.hasAttribute("required");
  }

  set required(on: boolean) {
    this.toggleAttribute("required", Boolean(on));
  }

  get invalid(): boolean {
    return this.hasAttribute("invalid");
  }

  set invalid(on: boolean) {
    this.toggleAttribute("invalid", Boolean(on));
  }

  get placeholder(): string {
    return this.getAttribute("placeholder") ?? "";
  }

  set placeholder(next: string) {
    if (next) this.setAttribute("placeholder", next);
    else this.removeAttribute("placeholder");
  }

  get clearable(): boolean {
    return this.hasAttribute("clearable");
  }

  set clearable(on: boolean) {
    this.toggleAttribute("clearable", Boolean(on));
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

  get open(): boolean {
    return this.#open;
  }

  set open(next: boolean) {
    if (next && (this._isEffectivelyDisabled() || this.readOnly)) return;
    this.#setOpen(Boolean(next), false);
  }

  formResetCallback(): void {
    this.#inputFocused = false;
    this.#setOpen(false, false);
    this.#setValueInternal(this.#defaultValue, false, false);
  }

  protected _updateDisabledState(): void {
    if (this._isEffectivelyDisabled() && this.#open) {
      this.#setOpen(false, false);
    }
    this.#render();
    this._syncFormValue(this.#value);
    this.#syncValidation();
  }

  #render(): void {
    const t = getLabels(this._getLocale());
    const disabled = this._isEffectivelyDisabled();
    const readonly = this.readOnly;
    const parsed = this.#value.trim() ? parseColor(this.#value) : null;

    this._applyRootPresentation(this.#root);
    if (disabled) this.#group.setAttribute("data-disabled", "true");
    else this.#group.removeAttribute("data-disabled");

    if (readonly) {
      this.#root.setAttribute("data-readonly", "true");
      this.#group.setAttribute("data-readonly", "true");
    } else {
      this.#root.removeAttribute("data-readonly");
      this.#group.removeAttribute("data-readonly");
    }

    // Trigger
    this.#trigger.disabled = disabled || readonly;
    this.#trigger.setAttribute("aria-label", t.openPicker);
    this.#trigger.setAttribute("aria-expanded", String(this.#open));

    if (parsed) {
      this.#swatchFill.style.backgroundColor = toSafeCssColor(this.#value);
      this.#swatchFill.hidden = false;
      this.#emptySlash.hidden = true;
    } else {
      this.#swatchFill.style.backgroundColor = "transparent";
      this.#swatchFill.hidden = true;
      this.#emptySlash.hidden = false;
    }

    // Input
    this.#input.disabled = disabled;
    this.#input.readOnly = readonly;
    this.#input.required = this.required;
    this.#input.placeholder = this.placeholder;
    this.#input.setAttribute("aria-label", t.formatValue(this._getOutputFormat()));
    if (!this.#inputFocused) {
      this.#input.value = this.#value;
    }

    // Clear button
    this.#clearBtn.hidden = !this.clearable || !this.#value || readonly;
    this.#clearBtn.disabled = disabled;
    this.#clearBtn.setAttribute("aria-label", t.clearColor);

    // Popover & embedded picker
    this.#popover.setAttribute("aria-label", t.colorPicker);
    this.#picker.outputFormat = this._getOutputFormat();
    this.#picker.enableAlpha = this.enableAlpha;
    this.#picker.disabled = disabled;
    this.#picker.locale = this._getLocale();
    const theme = this.getAttribute("theme");
    if (theme) this.#picker.setAttribute("theme", theme);
    else this.#picker.removeAttribute("theme");
    const explicitDir = this.getAttribute("dir");
    if (explicitDir === "ltr" || explicitDir === "rtl") this.#picker.setAttribute("dir", explicitDir);
    else this.#picker.removeAttribute("dir");
  }
}
