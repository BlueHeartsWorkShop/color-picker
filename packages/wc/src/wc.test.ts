import { getLabels } from "@blueheartsworkshop/color-picker-core";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CpColorInputElement,
  CpColorPickerElement,
  CpGradientPickerElement,
  registerColorPickerElements,
} from "./index";

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("@blueheartsworkshop/color-picker-wc registration", () => {
  it("auto-registers all three custom elements idempotently", () => {
    expect(customElements.get("cp-color-picker")).toBe(CpColorPickerElement);
    expect(customElements.get("cp-color-input")).toBe(CpColorInputElement);
    expect(customElements.get("cp-gradient-picker")).toBe(CpGradientPickerElement);

    // Calling registerColorPickerElements() again does not throw.
    expect(() => registerColorPickerElements()).not.toThrow();

    // Custom registry registration works cleanly too.
    const defined = new Map<string, CustomElementConstructor>();
    const fakeRegistry = {
      get: (name: string) => defined.get(name),
      define: (name: string, ctor: CustomElementConstructor) => {
        defined.set(name, ctor);
      },
    } as unknown as CustomElementRegistry;
    registerColorPickerElements(fakeRegistry);
    expect(defined.size).toBe(3);
  });

  it("declares formAssociated = true on all three elements", () => {
    expect(CpColorPickerElement.formAssociated).toBe(true);
    expect(CpColorInputElement.formAssociated).toBe(true);
    expect(CpGradientPickerElement.formAssociated).toBe(true);
  });
});

describe("<cp-color-picker>", () => {
  it("renders Shadow DOM parts, injects styles, and passes axe-core checks", async () => {
    const el = document.createElement("cp-color-picker") as CpColorPickerElement;
    el.setAttribute("value", "#336699");
    el.setAttribute("enable-alpha", "");
    document.body.appendChild(el);

    const shadow = el.shadowRoot;
    expect(shadow).not.toBeNull();
    expect(shadow?.querySelector('[part="root"]')).not.toBeNull();
    expect(shadow?.querySelector('[part="area"]')).not.toBeNull();
    expect(shadow?.querySelector('[part="hue"]')).not.toBeNull();
    expect(shadow?.querySelector('[part="alpha"]')).not.toBeNull();
    expect(shadow?.querySelector('[part="input"]')).not.toBeNull();
    expect(shadow?.querySelector('[part="swatch"]')).not.toBeNull();
    expect(shadow?.querySelector('[part="copy-button"]')).not.toBeNull();

    // Either adoptedStyleSheets or <style> fallback should be present.
    const hasAdopted = (shadow?.adoptedStyleSheets?.length ?? 0) > 0;
    const hasStyleTag = shadow?.querySelector("style[data-cp-styles]") !== null;
    expect(hasAdopted || hasStyleTag).toBe(true);

    const results = await axe.run(el);
    expect(results.violations).toEqual([]);
  });

  it("syncs attributes and properties (value, output-format, enable-alpha, theme, locale, dir, name)", () => {
    const el = document.createElement("cp-color-picker") as CpColorPickerElement;
    el.setAttribute("value", "#FF0000");
    el.setAttribute("output-format", "rgb");
    el.setAttribute("theme", "ocean");
    el.setAttribute("locale", "ar");
    el.setAttribute("name", "primary");
    document.body.appendChild(el);

    expect(el.value).toBe("rgb(255, 0, 0)");
    expect(el.outputFormat).toBe("rgb");
    expect(el.theme).toBe("ocean");
    expect(el.locale).toBe("ar");
    expect(el.name).toBe("primary");
    expect(el.shadowRoot?.querySelector('[part="root"]')?.getAttribute("dir")).toBe("rtl");
    expect(el.shadowRoot?.querySelector('[part="root"]')?.getAttribute("data-theme")).toBe("ocean");

    el.dir = "ltr";
    expect(el.shadowRoot?.querySelector('[part="root"]')?.getAttribute("dir")).toBe("ltr");

    el.outputFormat = "hex";
    el.value = "#123456";
    expect(el.value).toBe("#123456");
    expect(el.getAttribute("value")).toBe("#123456");
    expect(el.snapshot.hex).toBe("#123456");

    const alphaSlider = el.shadowRoot?.querySelector<HTMLInputElement>('[part="alpha"]');
    expect(alphaSlider?.hidden).toBe(true);
    el.enableAlpha = true;
    expect(alphaSlider?.hidden).toBe(false);
    expect(el.hasAttribute("enable-alpha")).toBe(true);
  });

  it("accepts es, fr, de, pt locales and applies localized aria-labels", () => {
    const en = getLabels("en");
    for (const locale of ["es", "fr", "de", "pt"] as const) {
      const el = document.createElement("cp-color-picker") as CpColorPickerElement;
      el.setAttribute("value", "#3B82F6");
      el.setAttribute("locale", locale);
      document.body.appendChild(el);

      const t = getLabels(locale);
      expect(el.locale).toBe(locale);

      const areaLabel = el.shadowRoot?.querySelector('[part="area"]')?.getAttribute("aria-label");
      const hueLabel = el.shadowRoot?.querySelector('[part="hue"]')?.getAttribute("aria-label");
      expect(areaLabel).toBe(t.colorArea);
      expect(hueLabel).toBe(t.hueSlider);
      expect(hueLabel).not.toBe(en.hueSlider);

      document.body.removeChild(el);
    }
  });

  it("dispatches bubbling composed input and change events from hue slider and keyboard area navigation", () => {
    const el = document.createElement("cp-color-picker") as CpColorPickerElement;
    el.setAttribute("value", "#FF0000");
    document.body.appendChild(el);

    const inputs: Event[] = [];
    const changes: Event[] = [];
    document.body.addEventListener("input", (e) => inputs.push(e));
    document.body.addEventListener("change", (e) => changes.push(e));

    const hue = el.shadowRoot?.querySelector<HTMLInputElement>('[part="hue"]');
    expect(hue).not.toBeNull();
    if (hue) {
      hue.value = "120";
      hue.dispatchEvent(new Event("input", { bubbles: true }));
      hue.dispatchEvent(new Event("change", { bubbles: true }));
    }
    expect(inputs.length).toBeGreaterThanOrEqual(1);
    expect(inputs[0].bubbles).toBe(true);
    expect(inputs[0].composed).toBe(true);
    expect(changes.length).toBeGreaterThanOrEqual(1);
    expect(changes[0].bubbles).toBe(true);
    expect(changes[0].composed).toBe(true);
    expect(el.value).toBe("#00FF00");

    // Keyboard navigation on HSV area
    const before = el.snapshot.hsva;
    const area = el.shadowRoot?.querySelector<HTMLDivElement>('[part="area"]');
    area?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", shiftKey: true, bubbles: true }));
    expect(el.snapshot.hsva.s).toBeLessThan(before.s);
  });

  it("supports formResetCallback and formDisabledCallback without mutating host disabled attribute", () => {
    const el = document.createElement("cp-color-picker") as CpColorPickerElement;
    el.setAttribute("value", "#336699");
    el.setAttribute("name", "color");
    document.body.appendChild(el);

    el.value = "#00FF00";
    expect(el.value).toBe("#00FF00");

    el.formResetCallback();
    expect(el.value).toBe("#336699");

    el.formDisabledCallback(true);
    expect(el.hasAttribute("disabled")).toBe(false);
    expect(el.shadowRoot?.querySelector<HTMLInputElement>('[part="hue"]')?.disabled).toBe(true);
    expect(el.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]')?.disabled).toBe(true);
    expect(el.shadowRoot?.querySelector<HTMLButtonElement>('[part="copy-button"]')?.disabled).toBe(true);
    expect(el.shadowRoot?.querySelector('[part="area"]')?.getAttribute("aria-disabled")).toBe("true");

    el.formDisabledCallback(false);
    expect(el.shadowRoot?.querySelector<HTMLInputElement>('[part="hue"]')?.disabled).toBe(false);
    expect(el.shadowRoot?.querySelector('[part="area"]')?.getAttribute("aria-disabled")).toBe("false");
  });

  it("copies formatted color value when clicking copy button", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const el = document.createElement("cp-color-picker") as CpColorPickerElement;
    el.setAttribute("value", "#AABBCC");
    document.body.appendChild(el);

    const copyBtn = el.shadowRoot?.querySelector<HTMLButtonElement>('[part="copy-button"]');
    copyBtn?.click();
    await Promise.resolve();

    expect(writeText).toHaveBeenCalledWith("#AABBCC");
    expect(copyBtn?.getAttribute("data-copied")).toBe("true");
  });
});

describe("<cp-color-input>", () => {
  it("passes axe-core checks in closed and open states", async () => {
    const el = document.createElement("cp-color-input") as CpColorInputElement;
    el.setAttribute("value", "#3B82F6");
    el.setAttribute("clearable", "");
    document.body.appendChild(el);

    const closedResults = await axe.run(el);
    expect(closedResults.violations).toEqual([]);

    const trigger = el.shadowRoot?.querySelector<HTMLButtonElement>('[part~="trigger"]');
    trigger?.click();
    expect(el.open).toBe(true);

    const openResults = await axe.run(el);
    expect(openResults.violations).toEqual([]);
  });

  it("opens popover on trigger click and closes on Escape while restoring focus to trigger", () => {
    const el = document.createElement("cp-color-input") as CpColorInputElement;
    el.setAttribute("value", "#3B82F6");
    document.body.appendChild(el);

    const trigger = el.shadowRoot?.querySelector<HTMLButtonElement>('[part~="trigger"]');
    const popover = el.shadowRoot?.querySelector<HTMLDivElement>('[part="popover"]');
    expect(trigger).not.toBeNull();
    expect(popover?.hidden).toBe(true);

    trigger?.click();
    expect(el.open).toBe(true);
    expect(popover?.hidden).toBe(false);
    expect(trigger?.getAttribute("aria-expanded")).toBe("true");

    const focusSpy = vi.spyOn(trigger as HTMLButtonElement, "focus");
    popover?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(el.open).toBe(false);
    expect(popover?.hidden).toBe(true);
    expect(trigger?.getAttribute("aria-expanded")).toBe("false");
    expect(focusSpy).toHaveBeenCalledTimes(1);
  });

  it("supports clearable button, readonly, and required validation", () => {
    const el = document.createElement("cp-color-input") as CpColorInputElement;
    el.setAttribute("value", "#3B82F6");
    el.setAttribute("clearable", "");
    el.setAttribute("required", "");
    el.setAttribute("name", "accent");
    document.body.appendChild(el);

    const inputEvents: Event[] = [];
    const changeEvents: Event[] = [];
    el.addEventListener("input", (e) => inputEvents.push(e));
    el.addEventListener("change", (e) => changeEvents.push(e));

    const clearBtn = el.shadowRoot?.querySelector<HTMLButtonElement>('[part="clear-button"]');
    expect(clearBtn?.hidden).toBe(false);
    clearBtn?.click();

    expect(el.value).toBe("");
    expect(clearBtn?.hidden).toBe(true);
    expect(inputEvents.length).toBe(1);
    expect(changeEvents.length).toBe(1);
    expect(el.shadowRoot?.querySelector('[part="input"]')?.getAttribute("aria-invalid")).toBe("true");
    expect(el.shadowRoot?.querySelector('[part="root"]')?.getAttribute("data-invalid")).toBe("true");

    // Verify FACE setValidity was invoked if supported in the environment.
    if (el.validity) {
      expect(el.validity.valueMissing).toBe(true);
    }

    // Read-only prevents opening popover and hides clear button.
    el.value = "#10B981";
    el.readOnly = true;
    expect(clearBtn?.hidden).toBe(true);
    el.shadowRoot?.querySelector<HTMLButtonElement>('[part~="trigger"]')?.click();
    expect(el.open).toBe(false);
    expect(el.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]')?.readOnly).toBe(true);
  });

  it("supports formResetCallback and formDisabledCallback without mutating host disabled attribute", () => {
    const el = document.createElement("cp-color-input") as CpColorInputElement;
    el.setAttribute("value", "#112233");
    document.body.appendChild(el);

    el.value = "#445566";
    el.formResetCallback();
    expect(el.value).toBe("#112233");

    el.formDisabledCallback(true);
    expect(el.hasAttribute("disabled")).toBe(false);
    expect(el.shadowRoot?.querySelector<HTMLButtonElement>('[part~="trigger"]')?.disabled).toBe(true);
    expect(el.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]')?.disabled).toBe(true);

    el.formDisabledCallback(false);
    expect(el.shadowRoot?.querySelector<HTMLButtonElement>('[part~="trigger"]')?.disabled).toBe(false);
    expect(el.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]')?.disabled).toBe(false);
  });
});

describe("<cp-gradient-picker>", () => {
  it("renders preview, stop handles, type selector, angle input, embedded picker, and passes axe-core checks", async () => {
    const el = document.createElement("cp-gradient-picker") as CpGradientPickerElement;
    el.setAttribute("value", "linear-gradient(90deg, #3B82F6 0%, #EC4899 100%)");
    document.body.appendChild(el);

    expect(el.shadowRoot?.querySelector('[part="preview"]')).not.toBeNull();
    expect(el.shadowRoot?.querySelectorAll('[part="stop"]').length).toBe(2);
    expect(el.shadowRoot?.querySelector('[part="type-select"]')).not.toBeNull();
    expect(el.shadowRoot?.querySelector('[part="angle-input"]')).not.toBeNull();
    expect(el.shadowRoot?.querySelector('[part="picker"]')).not.toBeNull();

    const results = await axe.run(el);
    expect(results.violations).toEqual([]);
  });

  it("adds, selects, and removes gradient stops and emits input/change events", () => {
    const el = document.createElement("cp-gradient-picker") as CpGradientPickerElement;
    el.setAttribute("value", "linear-gradient(90deg, #000000 0%, #FFFFFF 100%)");
    document.body.appendChild(el);

    const inputs: Event[] = [];
    const changes: Event[] = [];
    el.addEventListener("input", (e) => inputs.push(e));
    el.addEventListener("change", (e) => changes.push(e));

    const removeBtn = el.shadowRoot?.querySelector<HTMLButtonElement>('[part="remove-stop"]');
    const addBtn = el.shadowRoot?.querySelector<HTMLButtonElement>('[part="add-stop"]');
    expect(removeBtn?.disabled).toBe(true);

    // Add stop
    addBtn?.click();
    let stops = el.shadowRoot?.querySelectorAll<HTMLButtonElement>('[part="stop"]');
    expect(stops?.length).toBe(3);
    expect(removeBtn?.disabled).toBe(false);
    expect(inputs.length).toBe(1);
    expect(changes.length).toBe(1);

    // Select first stop
    const firstStop = stops?.[0];
    firstStop?.click();
    expect(firstStop?.getAttribute("aria-pressed")).toBe("true");
    expect(el.snapshot.activeStopId).toBe(firstStop?.getAttribute("data-stop-id"));

    // Remove selected stop
    removeBtn?.click();
    stops = el.shadowRoot?.querySelectorAll<HTMLButtonElement>('[part="stop"]');
    expect(stops?.length).toBe(2);
    expect(removeBtn?.disabled).toBe(true);
  });

  it("switches gradient type between linear, radial (hides angle), and conic", () => {
    const el = document.createElement("cp-gradient-picker") as CpGradientPickerElement;
    el.setAttribute("value", "linear-gradient(45deg, #FF0000 0%, #0000FF 100%)");
    document.body.appendChild(el);

    const typeSelect = el.shadowRoot?.querySelector<HTMLSelectElement>('[part="type-select"]');
    const angleInput = el.shadowRoot?.querySelector<HTMLInputElement>('[part="angle-input"]');
    expect(typeSelect).not.toBeNull();
    expect(angleInput?.hidden).toBe(false);

    if (typeSelect) {
      typeSelect.value = "radial";
      typeSelect.dispatchEvent(new Event("change", { bubbles: true }));
    }
    expect(el.value).toContain("radial-gradient(");
    expect(angleInput?.hidden).toBe(true);

    if (typeSelect) {
      typeSelect.value = "conic";
      typeSelect.dispatchEvent(new Event("change", { bubbles: true }));
    }
    expect(el.value).toContain("conic-gradient(");
    expect(angleInput?.hidden).toBe(false);
  });

  it("supports formResetCallback and formDisabledCallback without mutating host disabled attribute", () => {
    const initial = "linear-gradient(90deg, #3B82F6 0%, #EC4899 100%)";
    const el = document.createElement("cp-gradient-picker") as CpGradientPickerElement;
    el.setAttribute("value", initial);
    document.body.appendChild(el);

    el.value = "radial-gradient(circle, #000000 0%, #FFFFFF 100%)";
    expect(el.value).toContain("radial-gradient(");

    el.formResetCallback();
    expect(el.value).toContain("linear-gradient(");

    el.formDisabledCallback(true);
    expect(el.hasAttribute("disabled")).toBe(false);
    expect(el.shadowRoot?.querySelector<HTMLSelectElement>('[part="type-select"]')?.disabled).toBe(true);
    expect(el.shadowRoot?.querySelector<HTMLButtonElement>('[part="add-stop"]')?.disabled).toBe(true);
    expect(el.shadowRoot?.querySelector<CpColorPickerElement>('[part="picker"]')?.disabled).toBe(true);

    el.formDisabledCallback(false);
    expect(el.shadowRoot?.querySelector<HTMLSelectElement>('[part="type-select"]')?.disabled).toBe(false);
    expect(el.shadowRoot?.querySelector<HTMLButtonElement>('[part="add-stop"]')?.disabled).toBe(false);
    expect(el.shadowRoot?.querySelector<CpColorPickerElement>('[part="picker"]')?.disabled).toBe(false);
  });

  it("accepts all 9 core locales on web components", () => {
    const el = document.createElement("cp-color-picker") as CpColorPickerElement;
    document.body.appendChild(el);
    for (const locale of ["en", "ko", "ja", "zh", "ar", "es", "fr", "de", "pt"] as const) {
      el.setAttribute("locale", locale);
      expect(el.locale).toBe(locale);
    }
  });

  it("re-attaches outside pointerdown listener after DOM reconnection while open", () => {
    const el = document.createElement("cp-color-input") as CpColorInputElement;
    document.body.appendChild(el);
    el.open = true;
    expect(el.open).toBe(true);

    el.remove();
    document.body.appendChild(el);
    expect(el.open).toBe(true);

    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(el.open).toBe(false);
  });
});
