import { type ColorFormat, type ColorPickerLocale, getLocaleDirection } from "@blueheartsworkshop/color-picker-core";

const VALID_LOCALES = new Set<ColorPickerLocale>(["en", "ko", "ja", "zh", "ar", "es", "fr", "de", "pt"]);
const VALID_FORMATS = new Set<ColorFormat>(["hex", "rgb", "hsl", "oklch", "p3"]);

export const BaseHTMLElement: typeof HTMLElement =
  typeof HTMLElement !== "undefined" ? HTMLElement : (class {} as unknown as typeof HTMLElement);

export function normalizeLocale(raw: string | null): ColorPickerLocale {
  if (raw && VALID_LOCALES.has(raw as ColorPickerLocale)) {
    return raw as ColorPickerLocale;
  }
  return "en";
}

export function normalizeFormat(raw: string | null): ColorFormat {
  if (raw && VALID_FORMATS.has(raw as ColorFormat)) {
    return raw as ColorFormat;
  }
  return "hex";
}

export function hasFaceSupport(el: HTMLElement): boolean {
  return (
    typeof el.attachInternals === "function" &&
    typeof ElementInternals !== "undefined" &&
    "setFormValue" in ElementInternals.prototype
  );
}

export abstract class CpBaseElement extends BaseHTMLElement {
  static formAssociated = true;

  protected readonly _shadow: ShadowRoot;
  protected readonly _internals: ElementInternals | null;
  protected readonly _faceSupported: boolean;
  protected _formDisabled = false;
  private _fallbackInput: HTMLInputElement | null = null;

  constructor() {
    super();
    let internals: ElementInternals | null = null;
    if (typeof this.attachInternals === "function") {
      try {
        const candidate = this.attachInternals();
        if (candidate && typeof candidate.setFormValue === "function") {
          internals = candidate;
        }
      } catch {
        internals = null;
      }
    }
    this._internals = internals;
    this._faceSupported = internals !== null;
    this._shadow = this.attachShadow({ mode: "open", delegatesFocus: true });
  }

  protected _isEffectivelyDisabled(): boolean {
    return this.hasAttribute("disabled") || this._formDisabled;
  }

  protected _getLocale(): ColorPickerLocale {
    return normalizeLocale(this.getAttribute("locale"));
  }

  protected _getOutputFormat(): ColorFormat {
    return normalizeFormat(this.getAttribute("output-format"));
  }

  protected _applyRootPresentation(root: HTMLElement): void {
    const theme = this.getAttribute("theme");
    if (theme) root.setAttribute("data-theme", theme);
    else root.removeAttribute("data-theme");

    const explicitDir = this.getAttribute("dir");
    if (explicitDir === "ltr" || explicitDir === "rtl") {
      root.setAttribute("dir", explicitDir);
    } else {
      root.setAttribute("dir", getLocaleDirection(this._getLocale()));
    }

    const disabled = this._isEffectivelyDisabled();
    if (disabled) {
      root.setAttribute("data-disabled", "true");
      root.setAttribute("aria-disabled", "true");
    } else {
      root.removeAttribute("data-disabled");
      root.removeAttribute("aria-disabled");
    }
  }

  protected _ensureFallbackInput(value: string): void {
    if (this._faceSupported || typeof document === "undefined" || !this.isConnected) return;
    if (!this._fallbackInput) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.setAttribute("data-cp-fallback-input", "true");
      this._fallbackInput = input;
    }
    if (!this._fallbackInput.isConnected) {
      this.appendChild(this._fallbackInput);
    }
    const name = this.getAttribute("name");
    if (name) this._fallbackInput.name = name;
    else this._fallbackInput.removeAttribute("name");
    this._fallbackInput.value = value;
    this._fallbackInput.disabled = this._isEffectivelyDisabled();
  }

  protected _removeFallbackInput(): void {
    if (this._fallbackInput?.parentNode === this) {
      this._fallbackInput.remove();
    }
  }

  protected _syncFormValue(value: string): void {
    if (this._internals && typeof this._internals.setFormValue === "function") {
      this._internals.setFormValue(value);
      return;
    }
    this._ensureFallbackInput(value);
  }

  protected _syncValidity(flags: ValidityStateFlags, message?: string, anchor?: HTMLElement): void {
    if (!this._internals || typeof this._internals.setValidity !== "function") return;
    const hasError = Object.values(flags).some(Boolean);
    if (!hasError) {
      this._internals.setValidity({});
      return;
    }
    try {
      this._internals.setValidity(flags, message ?? "Invalid value", anchor);
    } catch {
      this._internals.setValidity(flags, message ?? "Invalid value");
    }
  }

  protected _setCustomState(name: string, active: boolean): void {
    const states = this._internals?.states as { add?(state: string): void; delete?(state: string): void } | undefined;
    if (!states) return;
    if (active) states.add?.(name);
    else states.delete?.(name);
  }

  protected _emitInput(data?: string): void {
    const event =
      typeof InputEvent === "function"
        ? new InputEvent("input", {
            bubbles: true,
            composed: true,
            inputType: "insertReplacementText",
            data: data ?? null,
          })
        : new Event("input", { bubbles: true, composed: true });
    this.dispatchEvent(event);
  }

  protected _emitChange(): void {
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  get validity(): ValidityState | undefined {
    return this._internals?.validity;
  }

  get validationMessage(): string {
    return this._internals?.validationMessage ?? "";
  }

  checkValidity(): boolean {
    return this._internals?.checkValidity ? this._internals.checkValidity() : true;
  }

  reportValidity(): boolean {
    return this._internals?.reportValidity ? this._internals.reportValidity() : true;
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    this._setCustomState("disabled", disabled);
    this._updateDisabledState();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") {
      this.value = state;
    }
  }

  abstract get value(): string;
  abstract set value(next: string);
  abstract formResetCallback(): void;
  protected abstract _updateDisabledState(): void;
}
