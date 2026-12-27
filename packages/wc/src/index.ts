import { CpColorInputElement } from "./color-input";
import { CpColorPickerElement } from "./color-picker";
import { CpGradientPickerElement } from "./gradient-picker";

export { CpColorInputElement, CpColorPickerElement, CpGradientPickerElement };

export function registerColorPickerElements(registry?: CustomElementRegistry): void {
  const target = registry ?? (typeof customElements !== "undefined" ? customElements : undefined);
  if (!target) return;
  if (!target.get("cp-color-picker")) {
    target.define("cp-color-picker", CpColorPickerElement);
  }
  if (!target.get("cp-color-input")) {
    target.define("cp-color-input", CpColorInputElement);
  }
  if (!target.get("cp-gradient-picker")) {
    target.define("cp-gradient-picker", CpGradientPickerElement);
  }
}

if (typeof customElements !== "undefined") {
  registerColorPickerElements();
}

declare global {
  interface HTMLElementTagNameMap {
    "cp-color-picker": CpColorPickerElement;
    "cp-color-input": CpColorInputElement;
    "cp-gradient-picker": CpGradientPickerElement;
  }
}
