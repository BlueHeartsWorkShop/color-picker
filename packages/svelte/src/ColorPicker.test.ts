import { getContrastReport } from "@blueheartsworkshop/color-picker-core";
import axe from "axe-core";
import { flushSync, mount, tick, unmount } from "svelte";
import { describe, expect, it, vi } from "vitest";
import ColorPickerRootFixture from "./ColorPickerRootFixture.svelte";
import {
  AlphaSlider,
  ChromeColorPicker,
  CircleColorPicker,
  ColorInput,
  ColorPicker,
  ColorPickerPopover,
  ColorSwatch,
  ColorWheel,
  CompactColorPicker,
  ContrastBadge,
  GradientColorPicker,
  HueSlider,
  SliderColorPicker,
  SwatchesColorPicker,
  WheelColorPicker,
} from "./lib/index";

function mountTemp(
  Comp: unknown,
  props: Record<string, unknown>,
  events?: Record<string, (event: CustomEvent<string>) => void>,
) {
  const target = document.createElement("div");
  document.body.appendChild(target);
  const app = mount(Comp as never, { target, props, events });
  flushSync();
  return {
    target,
    cleanup: () => {
      unmount(app);
      target.remove();
    },
  };
}

function mockAnchorSupport(supported: boolean) {
  const cssDescriptor = Object.getOwnPropertyDescriptor(globalThis, "CSS");
  const originalCSS = globalThis.CSS;
  Object.defineProperty(globalThis, "CSS", {
    configurable: true,
    writable: true,
    value: {
      ...(typeof originalCSS === "object" && originalCSS !== null ? originalCSS : {}),
      supports: vi.fn((query: string) =>
        supported ? query.includes("anchor-name") || query.includes("position-area") : false,
      ),
    },
  });
  return () => {
    if (cssDescriptor) Object.defineProperty(globalThis, "CSS", cssDescriptor);
    else Reflect.deleteProperty(globalThis, "CSS");
  };
}

describe("ColorPicker (Svelte)", () => {
  it.each([
    [ColorSwatch, { color: "url(https://example.test/color.png)" }],
    [ColorPickerPopover, { value: "url(https://example.test/color.png)" }],
  ] as const)("uses a safe background color for invalid swatch CSS", (Component, props) => {
    const { target, cleanup } = mountTemp(Component, props);
    const swatch = target.querySelector<HTMLElement>(".cp-swatch-fill");
    expect(swatch?.style.backgroundColor).toBe("transparent");
    expect(swatch?.style.backgroundImage).toBe("");
    cleanup();
  });

  it("renders all controls including alpha channel and passes axe checks", async () => {
    const { target, cleanup } = mountTemp(ColorPicker, {
      value: "#336699",
      enableAlpha: true,
      theme: "rose",
      recentColors: ["#336699", "#FF5733"],
    });
    expect(target.querySelector('[data-slot="color-picker"]')?.getAttribute("data-theme")).toBe("rose");
    expect((target.querySelector('[data-slot="hex-input"]') as HTMLInputElement).value).toBe("#336699");
    expect((target.querySelector('[data-slot="channel-a"]') as HTMLInputElement).value).toBe("100");
    expect((await axe.run(target)).violations).toEqual([]);
    cleanup();
  });

  it("allows typing a 6-digit hex without clobbering intermediate 3-digit #abc", () => {
    const { target, cleanup } = mountTemp(ColorPicker, { value: "#000000" });
    const input = target.querySelector('[data-slot="hex-input"]') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent("focus"));
    input.value = "#abc";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    flushSync();
    expect(input.value).toBe("#abc");

    input.value = "#abcdef";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    flushSync();
    expect(input.value).toBe("#abcdef");

    input.dispatchEvent(new FocusEvent("blur"));
    flushSync();
    expect(input.value).toBe("#ABCDEF");
    cleanup();
  });

  it("supports Shift+ArrowUp numeric channel stepping, name hidden input, Korean locale, and onChangeEnd", () => {
    const onChangeEnd = vi.fn();
    const { target, cleanup } = mountTemp(ColorPicker, {
      value: "#336699",
      name: "brand",
      locale: "ko",
      onChangeEnd,
    });
    expect(target.querySelector('input[type="hidden"][name="brand"]')?.getAttribute("value")).toBe("#336699");
    expect(target.querySelector('[data-slot="hue-slider"]')?.getAttribute("aria-label")).toBe("색상");
    expect(target.querySelector('[data-slot="channel-r"]')?.getAttribute("aria-label")).toBe("빨강");

    const rInput = target.querySelector('[data-slot="channel-r"]') as HTMLInputElement;
    rInput.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", shiftKey: true, bubbles: true }));
    flushSync();
    expect(Number(rInput.value)).toBeGreaterThanOrEqual(60);
    expect(onChangeEnd).toHaveBeenCalledWith(
      "#3D6699",
      expect.objectContaining({ hex: "#3D6699", rgba: { r: 61, g: 102, b: 153, a: 1 } }),
    );
    cleanup();
  });

  it("localizes channel labels, SwatchesColorPicker, and describeColor for JA/ZH and overrides", () => {
    const chrome = mountTemp(ChromeColorPicker, { value: "#FF0000", enableAlpha: true, locale: "ja" });
    const toggle = chrome.target.querySelector('[data-slot="format-toggle"]') as HTMLButtonElement;
    expect(toggle.getAttribute("aria-label")).toBe("カラー形式を切り替え");
    toggle.click();
    flushSync();
    expect(chrome.target.querySelector('[data-slot="channel-r"]')?.getAttribute("aria-label")).toBe("赤");
    expect(chrome.target.querySelector('[data-slot="channel-a"]')?.getAttribute("aria-label")).toBe("不透明度（%）");
    toggle.click();
    flushSync();
    expect(chrome.target.querySelector('[data-slot="channel-s"]')?.getAttribute("aria-label")).toBe("彩度（%）");
    toggle.click();
    flushSync();
    expect(chrome.target.querySelector('[data-slot="channel-l"]')?.getAttribute("aria-label")).toBe("OKLCH明度（%）");
    chrome.cleanup();

    const swatches = mountTemp(SwatchesColorPicker, { value: "#EF4444", locale: "zh" });
    expect(swatches.target.querySelector('button[aria-label*="选择 #EF4444"]')).toBeTruthy();
    swatches.cleanup();

    const picker = mountTemp(ColorPicker, {
      value: "#336699",
      locale: "zh",
      labels: { describeColor: () => "自定义颜色说明" },
    });
    expect(picker.target.querySelector('[data-slot="area"]')?.getAttribute("aria-valuetext")).toContain(
      "自定义颜色说明",
    );
    expect(picker.target.querySelector('[data-slot="channel-r"]')?.getAttribute("aria-label")).toBe("红");
    picker.cleanup();
  });

  it("supports Arabic locale with automatic RTL direction, explicit dir override, and passes axe", async () => {
    const arPicker = mountTemp(ColorPicker, { value: "#336699", enableAlpha: true, locale: "ar" });
    expect(arPicker.target.querySelector('[data-slot="color-picker"]')?.getAttribute("dir")).toBe("rtl");
    expect(arPicker.target.querySelector('[data-slot="hue-slider"]')?.getAttribute("aria-label")).toBe("درجة اللون");
    expect(arPicker.target.querySelector('[data-slot="channel-r"]')?.getAttribute("aria-label")).toBe("أحمر");
    expect(arPicker.target.querySelector('[data-slot="channel-a"]')?.getAttribute("aria-label")).toBe("نسبة الشفافية");
    expect((await axe.run(arPicker.target)).violations).toEqual([]);
    arPicker.cleanup();

    const overridden = mountTemp(ColorPicker, { value: "#336699", locale: "ar", dir: "ltr" });
    expect(overridden.target.querySelector('[data-slot="color-picker"]')?.getAttribute("dir")).toBe("ltr");
    overridden.cleanup();
  });
});

describe("ColorPicker variants & popover (Svelte)", () => {
  it.each([
    [ColorInput, { open: true }],
    [ColorPickerPopover, { open: true, variant: "chrome" }],
  ] as const)("forwards the picker snapshot through onChangeEnd", (Component, props) => {
    const onChangeEnd = vi.fn();
    const changeEnd = vi.fn();
    const { target, cleanup } = mountTemp(
      Component,
      { ...props, value: "#FF0000", outputFormat: "rgb", onChangeEnd },
      { changeEnd },
    );
    const hue = target.querySelector('[data-slot="hue-slider"]') as HTMLInputElement;
    hue.value = "120";
    hue.dispatchEvent(new Event("input", { bubbles: true }));
    hue.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowRight", bubbles: true }));
    flushSync();
    expect(onChangeEnd).toHaveBeenCalledWith(
      "rgb(0, 255, 0)",
      expect.objectContaining({ hex: "#00FF00", hsva: { h: 120, s: 1, v: 1, a: 1 } }),
    );
    expect(changeEnd).toHaveBeenCalledWith(expect.objectContaining({ detail: "rgb(0, 255, 0)" }));
    cleanup();
  });

  it("ChromeColorPicker toggles HEX -> RGB -> HSL -> OKLCH and passes axe", async () => {
    const { target, cleanup } = mountTemp(ChromeColorPicker, { value: "#FF0000", enableAlpha: true });
    const toggle = target.querySelector('[data-slot="format-toggle"]') as HTMLButtonElement;
    expect(target.querySelector('[data-slot="hex-input"]')).toBeTruthy();

    toggle.click();
    flushSync();
    expect(target.querySelector('[data-slot="channel-r"]')).toBeTruthy();

    toggle.click();
    flushSync();
    expect(target.querySelector('[data-slot="channel-h"]')).toBeTruthy();

    toggle.click();
    flushSync();
    expect(target.querySelector('[data-slot="format-bar"]')?.getAttribute("data-format")).toBe("oklch");
    expect(target.querySelector('[data-slot="channel-l"]')).toBeTruthy();
    expect(target.querySelector('[data-slot="channel-c"]')).toBeTruthy();
    expect(target.querySelector('[data-slot="channel-h"]')).toBeTruthy();

    expect((await axe.run(target)).violations).toEqual([]);
    cleanup();
  });

  it("WheelColorPicker, ContrastBadge, and ColorInput render and pass axe checks", async () => {
    const onChangeEnd = vi.fn();
    const wheelMount = mountTemp(WheelColorPicker, {
      value: "#3B82F6",
      contrastAgainst: "#FFFFFF",
      onChangeEnd,
    });
    expect(wheelMount.target.querySelector('[data-slot="wheel-color-picker"]')).toBeTruthy();
    expect(wheelMount.target.querySelector('[data-slot="contrast-badge"]')).toBeTruthy();

    const wheel = wheelMount.target.querySelector('[role="slider"][aria-label="Hue wheel"]') as HTMLElement;
    wheel.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true }));
    flushSync();
    expect(onChangeEnd).toHaveBeenCalled();
    expect((await axe.run(wheelMount.target)).violations).toEqual([]);
    wheelMount.cleanup();

    const badgeMount = mountTemp(ContrastBadge, { foreground: "#111827", background: "#FFFFFF" });
    expect(badgeMount.target.querySelector(".cp-contrast-pill")?.getAttribute("data-pass")).toBe("true");
    expect(badgeMount.target.querySelector(".cp-contrast-pill")?.textContent?.trim()).toBe("AAA");
    expect((await axe.run(badgeMount.target)).violations).toEqual([]);
    badgeMount.cleanup();

    const inputMount = mountTemp(ColorInput, {
      value: "#10B981",
      name: "accent",
      clearable: true,
      copyable: true,
    });
    expect(inputMount.target.querySelector('input[type="hidden"][name="accent"]')?.getAttribute("value")).toBe(
      "#10B981",
    );
    const trigger = inputMount.target.querySelector('[data-slot="color-input-trigger"]') as HTMLButtonElement;
    trigger.click();
    flushSync();
    expect(inputMount.target.querySelector('[role="dialog"]')).toBeTruthy();
    expect((await axe.run(inputMount.target)).violations).toEqual([]);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    flushSync();
    expect(inputMount.target.querySelector('[role="dialog"]')).toBeNull();

    const clearBtn = inputMount.target.querySelector('[data-slot="color-input-clear"]') as HTMLButtonElement;
    clearBtn.click();
    flushSync();
    expect((inputMount.target.querySelector('[data-slot="color-input-field"]') as HTMLInputElement).value).toBe("");
    inputMount.cleanup();
  });

  it("Compact, Circle, Swatches and Slider pickers render and pass axe", async () => {
    for (const [Comp, slot] of [
      [CompactColorPicker, "compact-color-picker"],
      [CircleColorPicker, "circle-color-picker"],
      [SwatchesColorPicker, "swatches-color-picker"],
      [SliderColorPicker, "slider-color-picker"],
    ] as const) {
      const { target, cleanup } = mountTemp(Comp, { value: "#3B82F6" });
      expect(target.querySelector(`[data-slot="${slot}"]`)).toBeTruthy();
      expect((await axe.run(target)).violations).toEqual([]);
      cleanup();
    }
  });

  it("ColorPickerPopover opens, closes on Escape restoring focus, and passes axe", async () => {
    const { target, cleanup } = mountTemp(ColorPickerPopover, { value: "#3B82F6", variant: "circle" });
    const trigger = target.querySelector('[data-slot="popover-trigger"]') as HTMLButtonElement;
    trigger.click();
    flushSync();
    expect(target.querySelector('[role="dialog"]')).toBeTruthy();
    expect((await axe.run(target)).violations).toEqual([]);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    flushSync();
    expect(target.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    cleanup();
  });

  it.each([
    [ColorPickerPopover, "popover-trigger"],
    [ColorInput, "color-input-trigger"],
  ] as const)("closes the dialog when focus leaves and keeps focus on the destination", async (Component, slot) => {
    const { target, cleanup } = mountTemp(Component, { value: "#3B82F6", variant: "chrome", id: "brand-picker" });
    const outside = document.createElement("button");
    target.after(outside);
    const trigger = target.querySelector(`[data-slot="${slot}"]`) as HTMLButtonElement;
    trigger.focus();
    trigger.click();
    await tick();
    await tick();

    const panel = target.querySelector('[role="dialog"]') as HTMLElement;
    const hue = panel.querySelector('[data-slot="hue-slider"]') as HTMLInputElement;
    expect(panel.id).toBe(Component === ColorInput ? "brand-picker-popover" : "brand-picker");
    expect(trigger.getAttribute("aria-controls")).toBe(panel.id);
    hue.focus();
    trigger.focus();
    flushSync();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    hue.focus();
    outside.focus();
    flushSync();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(target.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(outside);
    outside.remove();
    cleanup();
  });
});

describe("ColorPicker accessibility (Svelte)", () => {
  it("exposes aria-valuetext on ColorWheel, HueSlider, and AlphaSlider", () => {
    const wheel = mountTemp(ColorWheel, { hue: 210 });
    expect(wheel.target.querySelector('[data-slot="wheel-ring"]')?.getAttribute("aria-valuetext")).toBe("210°");
    wheel.cleanup();

    const hue = mountTemp(HueSlider, { hue: 210 });
    expect(hue.target.querySelector('[data-slot="hue-slider"]')?.getAttribute("aria-valuetext")).toBe("210°");
    hue.cleanup();

    const alpha = mountTemp(AlphaSlider, {
      alpha: 0.42,
      rgba: { r: 255, g: 0, b: 0, a: 0.42 },
      rgbString: "rgb(255 0 0)",
    });
    expect(alpha.target.querySelector('[data-slot="alpha-slider"]')?.getAttribute("aria-valuetext")).toBe("42%");
    alpha.cleanup();
  });

  it("uses format-specific ColorInput aria-label and polite copy live region", () => {
    const { target, cleanup } = mountTemp(ColorInput, {
      value: "#10B981",
      outputFormat: "oklch",
      copyable: true,
    });
    expect(target.querySelector('[data-slot="color-input-field"]')?.getAttribute("aria-label")).toBe(
      "OKLCH color value",
    );
    const live = target.querySelector(".cp-sr-only");
    expect(live?.getAttribute("aria-live")).toBe("polite");
    expect(live?.getAttribute("aria-atomic")).toBe("true");
    expect(live?.textContent).toBe("");
    cleanup();
  });

  it("renders ContrastBadge as a labeled group without status role", () => {
    const { target, cleanup } = mountTemp(ContrastBadge, { foreground: "#111827", background: "#FFFFFF" });
    const badge = target.querySelector('[data-slot="contrast-badge"]');
    expect(badge?.getAttribute("role")).toBe("group");
    expect(badge?.getAttribute("aria-label")).toMatch(/^Contrast:/);
    expect(target.querySelector('[role="status"]')).toBeNull();
    cleanup();
  });

  it("labels recent colors and swatch containers as groups", () => {
    const picker = mountTemp(ColorPicker, { value: "#336699", recentColors: ["#336699"] });
    expect(picker.target.querySelector(".cp-recent")?.getAttribute("role")).toBe("group");
    expect(picker.target.querySelector(".cp-recent")?.getAttribute("aria-label")).toBe("Recent colors");
    picker.cleanup();

    const swatches = mountTemp(SwatchesColorPicker, { value: "#EF4444" });
    expect(swatches.target.querySelector(".cp-swatches-matrix")?.getAttribute("role")).toBe("group");
    expect(swatches.target.querySelector(".cp-swatches-matrix")?.getAttribute("aria-label")).toBe("Color swatches");
    swatches.cleanup();

    for (const [Comp, selector] of [
      [CompactColorPicker, ".cp-swatch-grid"],
      [CircleColorPicker, ".cp-swatch-grid"],
      [SliderColorPicker, ".cp-slider-strip"],
    ] as const) {
      const { target, cleanup } = mountTemp(Comp, { value: "#3B82F6" });
      expect(target.querySelector(selector)?.getAttribute("role")).toBe("group");
      expect(target.querySelector(selector)?.getAttribute("aria-label")).toBe("Color swatches");
      cleanup();
    }
  });

  it("moves focus into ColorPickerPopover on open and restores it on Escape", async () => {
    const { target, cleanup } = mountTemp(ColorPickerPopover, { value: "#3B82F6", variant: "circle" });
    const trigger = target.querySelector('[data-slot="popover-trigger"]') as HTMLButtonElement;
    trigger.click();
    flushSync();
    await tick();
    await tick();
    const dialog = target.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.getAttribute("tabindex")).toBe("-1");
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).toBe(dialog.querySelector('[data-slot="swatch-item"]'));

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    flushSync();
    await tick();
    expect(document.activeElement).toBe(trigger);
    cleanup();
  });
});

describe("Contrast tools and compare swatch (Svelte)", () => {
  it("draws AA and AAA contrast curves only when enabled", async () => {
    const hidden = mountTemp(ColorPicker, { value: "#336699", contrastAgainst: "#FFFFFF" });
    expect(hidden.target.querySelector(".cp-contrast-curve-svg")).toBeNull();
    hidden.cleanup();

    const { target, cleanup } = mountTemp(ColorPicker, {
      value: "#336699",
      contrastAgainst: "#FFFFFF",
      showContrastCurve: true,
    });
    const svg = target.querySelector(".cp-contrast-curve-svg");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.querySelector('[data-level="AA"]')?.getAttribute("d")).toMatch(/^M /);
    expect(svg?.querySelector('[data-level="AAA"]')?.getAttribute("d")).toMatch(/^M /);
    expect((await axe.run(target)).violations).toEqual([]);
    cleanup();
  });

  it("shows APCA Lc and level in ContrastBadge", () => {
    const { target, cleanup } = mountTemp(ContrastBadge, {
      foreground: "#000000",
      background: "#FFFFFF",
      algorithm: "apca",
    });
    expect(target.querySelector(".cp-contrast-ratio")?.textContent).toMatch(/^Lc 106/);
    expect(target.querySelector(".cp-contrast-pill")?.textContent?.trim()).toBe("Preferred");
    expect(target.querySelector(".cp-contrast-autofix")).toBeNull();
    cleanup();
  });

  it.each(["wcag", "apca"])("offers an accessible color when %s contrast fails", (algorithm) => {
    const onAutoFix = vi.fn();
    const { target, cleanup } = mountTemp(ContrastBadge, {
      foreground: "#AAAAAA",
      background: "#FFFFFF",
      algorithm,
      onAutoFix,
    });
    (target.querySelector(".cp-contrast-autofix") as HTMLButtonElement).click();
    expect(onAutoFix).toHaveBeenCalledOnce();
    expect(getContrastReport(onAutoFix.mock.calls[0][0], "#FFFFFF")?.aa).toBe(true);
    cleanup();
  });

  it("applies the auto fix in ColorPicker and keeps alpha", () => {
    const onChangeEnd = vi.fn();
    const { target, cleanup } = mountTemp(ColorPicker, {
      value: "#AAAAAA80",
      enableAlpha: true,
      contrastAgainst: "#FFFFFF",
      onChangeEnd,
    });
    (target.querySelector(".cp-contrast-autofix") as HTMLButtonElement).click();
    flushSync();
    expect(onChangeEnd).toHaveBeenCalledOnce();
    expect((target.querySelector('[data-slot="channel-a"]') as HTMLInputElement).value).toBe("50");
    expect(target.querySelector(".cp-contrast-autofix")).toBeNull();
    cleanup();
  });

  it("restores compareColor from the before half and commits", async () => {
    const onChangeEnd = vi.fn();
    const { target, cleanup } = mountTemp(ColorPicker, { value: "#FF0000", compareColor: "#336699", onChangeEnd });
    expect(target.querySelector(".cp-compare-swatch")).toBeTruthy();
    expect((await axe.run(target)).violations).toEqual([]);
    (target.querySelector('[data-slot="compare-before"]') as HTMLButtonElement).click();
    flushSync();
    expect(onChangeEnd).toHaveBeenCalledWith("#336699", expect.objectContaining({ hex: "#336699" }));
    expect((target.querySelector('[data-slot="hex-input"]') as HTMLInputElement).value).toBe("#336699");
    cleanup();
  });
});

describe("GradientColorPicker (Svelte)", () => {
  const value = "linear-gradient(90deg, #ff0000 0%, #0000ff 100%)";

  it("adds, moves, and removes stops, switches type, and passes axe", async () => {
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();
    const changeEnd = vi.fn();
    const { target, cleanup } = mountTemp(GradientColorPicker, { value, onChange, onChangeEnd }, { changeEnd });
    const stops = () => target.querySelectorAll<HTMLButtonElement>(".cp-gradient-stop");
    const remove = target.querySelector(".cp-gradient-remove-btn") as HTMLButtonElement;
    expect(stops()).toHaveLength(2);
    expect(remove.disabled).toBe(true);
    expect((await axe.run(target)).violations).toEqual([]);

    const bar = target.querySelector(".cp-gradient-bar") as HTMLElement;
    bar.getBoundingClientRect = () => ({ left: 0, width: 200 }) as DOMRect;
    bar.dispatchEvent(new MouseEvent("click", { clientX: 100, bubbles: true }));
    flushSync();
    expect(stops()).toHaveLength(3);
    expect(remove.disabled).toBe(false);
    expect(onChange.mock.lastCall?.[0]).toContain("50%");

    stops()[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    flushSync();
    expect(stops()[2].getAttribute("aria-label")).toContain("51%");
    expect(onChangeEnd.mock.lastCall?.[1].activeStop.position).toBe(51);
    expect(changeEnd).toHaveBeenCalled();

    remove.click();
    flushSync();
    expect(stops()).toHaveLength(2);

    (target.querySelector('[data-type="radial"]') as HTMLButtonElement).click();
    flushSync();
    expect(target.querySelector(".cp-gradient-angle-input")).toBeNull();
    expect(onChange.mock.lastCall?.[0]).toMatch(/^radial-gradient\(/);
    cleanup();
  });

  it("keeps the embedded ColorPicker synced to the active stop", () => {
    const { target, cleanup } = mountTemp(GradientColorPicker, { value });
    const stops = target.querySelectorAll<HTMLButtonElement>(".cp-gradient-stop");
    const hex = () => (target.querySelector('[data-slot="hex-input"]') as HTMLInputElement).value;
    expect(hex()).toBe("#FF0000");

    stops[1].click();
    flushSync();
    expect(hex()).toBe("#0000FF");

    stops[0].click();
    flushSync();
    expect(hex()).toBe("#FF0000");
    cleanup();
  });
});

describe("ColorPickerRoot + ColorPickerChannelSlider (Svelte)", () => {
  it("updates the shared color from channel sliders and commits", async () => {
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();
    const { target, cleanup } = mountTemp(ColorPickerRootFixture, { onChange, onChangeEnd });
    const slider = (channel: string) => target.querySelector(`[data-channel="${channel}"]`) as HTMLInputElement;
    expect(target.querySelector(".cp-root")).toBeTruthy();
    expect((await axe.run(target)).violations).toEqual([]);

    slider("hue").value = "120";
    slider("hue").dispatchEvent(new Event("input", { bubbles: true }));
    flushSync();
    expect(target.querySelector("output")?.textContent).toBe("#00FF00");
    expect(slider("green").value).toBe("255");
    expect(onChange.mock.lastCall?.[0]).toBe("#00FF00");

    slider("blue").value = "255";
    slider("blue").dispatchEvent(new Event("input", { bubbles: true }));
    slider("blue").dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowRight", bubbles: true }));
    flushSync();
    expect(onChangeEnd.mock.lastCall?.[0]).toBe("#00FFFF");
    cleanup();
  });

  it("omits cp-root when unstyled", () => {
    const { target, cleanup } = mountTemp(ColorPickerRootFixture, { unstyled: true });
    const root = target.querySelector('[data-slot="color-picker-root"]');
    expect(root?.classList.contains("cp-root")).toBe(false);
    expect(root?.getAttribute("data-unstyled")).toBe("");
    cleanup();
  });
});

describe("ColorInput form states & popover positioning (Svelte)", () => {
  const field = (target: HTMLElement) => target.querySelector('[data-slot="color-input-field"]') as HTMLInputElement;

  it("blocks opening, clearing, and value changes when readOnly", () => {
    const change = vi.fn();
    const { target, cleanup } = mountTemp(
      ColorInput,
      { value: "#10B981", readOnly: true, clearable: true },
      { change },
    );
    const input = field(target);
    const trigger = target.querySelector('[data-slot="color-input-trigger"]') as HTMLButtonElement;
    const clearBtn = target.querySelector('[data-slot="color-input-clear"]') as HTMLButtonElement;

    expect(input.readOnly).toBe(true);
    expect(target.querySelector('[data-slot="color-input"]')?.hasAttribute("data-readonly")).toBe(true);
    expect(clearBtn.disabled).toBe(true);
    trigger.click();
    input.value = "#000000";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    flushSync();
    expect(target.querySelector('[role="dialog"]')).toBeNull();
    expect(change).not.toHaveBeenCalled();
    cleanup();
  });

  it("applies id, required, invalid, and description to the text field and forwards focus events", () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const { target, cleanup } = mountTemp(ColorInput, {
      value: "#10B981",
      id: "brand",
      required: true,
      invalid: true,
      ariaDescribedby: "brand-error",
      onFocus,
      onBlur,
    });
    const input = field(target);
    expect(input.id).toBe("brand");
    expect(input.required).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("brand-error");
    expect(target.querySelector('[data-slot="color-input"]')?.hasAttribute("data-invalid")).toBe(true);
    input.dispatchEvent(new FocusEvent("focus"));
    input.dispatchEvent(new FocusEvent("blur"));
    expect(onFocus).toHaveBeenCalledOnce();
    expect(onBlur).toHaveBeenCalledOnce();
    cleanup();
  });

  it.each(["#10B981", ""])("restores the initial value %j on form reset", async (initial) => {
    const form = document.createElement("form");
    document.body.appendChild(form);
    const app = mount(ColorInput as never, { target: form, props: { value: initial, name: "c", allowEmpty: true } });
    flushSync();
    const input = field(form);
    input.dispatchEvent(new FocusEvent("focus"));
    input.value = "#000000";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new FocusEvent("blur"));
    flushSync();
    expect(new FormData(form).get("c")).toBe("#000000");

    form.reset();
    await new Promise((resolve) => setTimeout(resolve));
    flushSync();
    expect(input.value).toBe(initial);
    expect(new FormData(form).get("c")).toBe(initial);
    unmount(app);
    form.remove();
  });

  it.each([
    [ColorPickerPopover, '[data-slot="popover-trigger"]', '[data-slot="popover-trigger"]'],
    [ColorInput, '[data-slot="color-input-trigger"]', ".cp-input-group"],
  ] as const)("positions with side and sideOffset and follows size changes", async (Component, button, anchor) => {
    const restoreCSS = mockAnchorSupport(false);
    let resize = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resize = callback;
        }
        observe() {}
        disconnect = disconnect;
      },
    );
    const { target, cleanup } = mountTemp(Component, { value: "#3B82F6", side: "right", sideOffset: 20 });
    try {
      const rect = { top: 100, bottom: 130, left: 100, right: 200, width: 100, height: 30 };
      const anchorEl = target.querySelector(anchor) as HTMLElement;
      anchorEl.getBoundingClientRect = () => rect as DOMRect;
      (target.querySelector(button) as HTMLButtonElement).click();
      flushSync();
      await tick();
      await tick();

      const dialog = target.querySelector('[role="dialog"]') as HTMLElement;
      expect(dialog.getAttribute("data-anchor-positioned")).toBeNull();
      expect(dialog.getAttribute("data-side")).toBe("right");
      expect(dialog.style.left).toBe("220px");

      rect.right = 240;
      resize();
      flushSync();
      expect(dialog.style.left).toBe("260px");
    } finally {
      cleanup();
      expect(disconnect).toHaveBeenCalled();
      vi.unstubAllGlobals();
      restoreCSS();
    }
  });

  it("ColorPickerPopover uses native CSS Anchor Positioning when supported", async () => {
    const restoreCSS = mockAnchorSupport(true);
    const { target, cleanup } = mountTemp(ColorPickerPopover, {
      value: "#3B82F6",
      side: "top",
      align: "end",
      sideOffset: 12,
    });
    try {
      const trigger = target.querySelector('[data-slot="popover-trigger"]') as HTMLButtonElement;
      trigger.click();
      flushSync();
      await tick();
      await tick();
      const dialog = target.querySelector('[role="dialog"]') as HTMLElement;

      expect(trigger.getAttribute("data-anchor-trigger")).toBe("true");
      expect(dialog.getAttribute("data-anchor-positioned")).toBe("true");
      expect(dialog.getAttribute("data-side")).toBe("top");

      const anchorName = dialog.style.getPropertyValue("--cp-anchor-name");
      expect(anchorName).toMatch(/^--cp-anchor-[a-zA-Z0-9_-]+$/);
      expect(trigger.style.getPropertyValue("--cp-anchor-name")).toBe(anchorName);
      expect(dialog.style.getPropertyValue("--cp-position-area")).toBe("block-start span-inline-start");
      expect(dialog.style.getPropertyValue("--cp-side-offset")).toBe("12px");
      expect(dialog.style.top).toBe("");
      expect(dialog.style.left).toBe("");
    } finally {
      cleanup();
      restoreCSS();
    }
  });
});
