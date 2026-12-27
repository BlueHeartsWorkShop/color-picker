import { flushPromises, mount } from "@vue/test-utils";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import {
  AlphaSlider,
  ChromeColorPicker,
  CircleColorPicker,
  ColorArea,
  ColorInput,
  ColorPicker,
  ColorPickerChannelSlider,
  ColorPickerPopover,
  ColorPickerRoot,
  CompactColorPicker,
  ContrastBadge,
  GradientColorPicker,
  HueSlider,
  SliderColorPicker,
  SwatchesColorPicker,
  WheelColorPicker,
} from "./index";

const last = <T>(arr: T[] | undefined): T | undefined => (arr && arr.length > 0 ? arr[arr.length - 1] : undefined);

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

describe("GradientColorPicker (Vue)", () => {
  it("adds, moves, and removes stops", async () => {
    const wrapper = mount(GradientColorPicker, { attachTo: document.body });
    const stops = () => wrapper.findAll('[data-slot="gradient-stop"]');
    const remove = wrapper.get<HTMLButtonElement>('[data-slot="gradient-remove"]');
    expect(stops()).toHaveLength(2);
    expect(remove.element.disabled).toBe(true);

    const bar = wrapper.get<HTMLDivElement>('[data-slot="gradient-bar"]');
    bar.element.getBoundingClientRect = () => ({ left: 0, width: 200 }) as DOMRect;
    await bar.trigger("click", { clientX: 100 });
    expect(stops()).toHaveLength(3);
    expect(last(wrapper.emitted<[string]>("update:modelValue"))?.[0]).toContain("50%");
    expect(wrapper.emitted("changeEnd")).toHaveLength(1);

    await stops()[2].trigger("keydown", { key: "ArrowRight", shiftKey: true });
    expect(last(wrapper.emitted<[string]>("change"))?.[0]).toContain("60%");

    await remove.trigger("click");
    expect(stops()).toHaveLength(2);
    wrapper.unmount();
  });

  it("switches type, hides the angle for radial, and syncs modelValue", async () => {
    const wrapper = mount(GradientColorPicker, {
      props: { modelValue: "linear-gradient(90deg, #FF0000 0%, #0000FF 100%)" },
    });
    const hex = () => wrapper.get<HTMLInputElement>('[data-slot="hex-input"]').element.value;
    expect(hex()).toBe("#FF0000");

    await wrapper.get('[data-slot="gradient-type-radial"]').trigger("click");
    expect(wrapper.find('[data-slot="gradient-angle"]').exists()).toBe(false);
    expect(last(wrapper.emitted<[string]>("update:modelValue"))?.[0]).toMatch(/^radial-gradient/);

    await wrapper.setProps({ modelValue: "linear-gradient(45deg, #00FF00 0%, #000000 100%)" });
    expect(wrapper.get<HTMLInputElement>('[data-slot="gradient-angle"]').element.value).toBe("45");
    expect(hex()).toBe("#00FF00");
    wrapper.unmount();
  });
});

describe("ColorPickerRoot + ColorPickerChannelSlider (Vue)", () => {
  it("shares one controller between channel sliders and emits updates", async () => {
    const wrapper = mount(ColorPickerRoot, {
      attachTo: document.body,
      props: { defaultValue: "#000000" },
      slots: {
        default: () => [
          h(ColorPickerChannelSlider, { channel: "red" }),
          h(ColorPickerChannelSlider, { channel: "blue" }),
        ],
      },
    });
    await wrapper.get('[data-slot="red-slider"]').setValue("255");
    await wrapper.get('[data-slot="blue-slider"]').setValue("255");
    expect(last(wrapper.emitted("update:modelValue"))).toEqual(["#FF00FF"]);

    await wrapper.get('[data-slot="blue-slider"]').trigger("pointerup");
    expect(wrapper.emitted("changeEnd")).toHaveLength(1);

    const results = await axe.run(wrapper.element);
    expect(results.violations).toEqual([]);
    wrapper.unmount();
  });

  it("omits cp-root when unstyled", () => {
    const wrapper = mount(ColorPickerRoot, { props: { unstyled: true } });
    expect(wrapper.classes()).not.toContain("cp-root");
    expect(wrapper.attributes("data-unstyled")).toBe("");
    wrapper.unmount();
  });
});

describe("ColorPicker (Vue)", () => {
  it("renders untrusted recent colors as transparent", () => {
    const wrapper = mount(ColorPicker, {
      props: { recentColors: ["url(https://evil.test/x.png)"] },
    });
    const swatch = wrapper.get<HTMLButtonElement>(".cp-recent-btn");
    expect(swatch.element.style.backgroundColor).toBe("transparent");
    expect(swatch.attributes("style")).not.toContain("url(");
    wrapper.unmount();
  });

  it("renders all controls including alpha channel and passes axe checks", async () => {
    const wrapper = mount(ColorPicker, {
      attachTo: document.body,
      props: { modelValue: "#336699", enableAlpha: true, recentColors: ["#336699", "#FF5733"] },
    });
    expect(wrapper.find('[data-slot="area"]').exists()).toBe(true);
    expect(wrapper.find('[data-slot="hue-slider"]').exists()).toBe(true);
    expect(wrapper.find('[data-slot="alpha-slider"]').exists()).toBe(true);
    expect((wrapper.find('[data-slot="hex-input"]').element as HTMLInputElement).value).toBe("#336699");
    expect((wrapper.find('[data-slot="channel-r"]').element as HTMLInputElement).value).toBe("51");
    expect((wrapper.find('[data-slot="channel-a"]').element as HTMLInputElement).value).toBe("100");

    const results = await axe.run(wrapper.element);
    expect(results.violations).toEqual([]);
    wrapper.unmount();
  });

  it("allows typing a 6-digit hex without clobbering intermediate 3-digit #abc", async () => {
    const wrapper = mount(ColorPicker, { props: { modelValue: "#000000" } });
    const input = wrapper.find('[data-slot="hex-input"]');

    await input.trigger("focus");
    await input.setValue("#abc");
    expect((input.element as HTMLInputElement).value).toBe("#abc");
    expect(last(wrapper.emitted("update:modelValue"))).toEqual(["#AABBCC"]);

    await input.setValue("#abcdef");
    expect((input.element as HTMLInputElement).value).toBe("#abcdef");
    expect(last(wrapper.emitted("update:modelValue"))).toEqual(["#ABCDEF"]);

    await input.trigger("blur");
    expect((input.element as HTMLInputElement).value).toBe("#ABCDEF");
  });

  it("supports Shift+ArrowUp numeric channel stepping, name hidden input, and Korean locale", async () => {
    const wrapper = mount(ColorPicker, {
      attachTo: document.body,
      props: { defaultValue: "#336699", name: "brand", locale: "ko" },
    });
    expect(wrapper.find('input[type="hidden"][name="brand"]').attributes("value")).toBe("#336699");
    expect(wrapper.find('[data-slot="hue-slider"]').attributes("aria-label")).toBe("색상");
    expect(wrapper.find('[data-slot="channel-r"]').attributes("aria-label")).toBe("빨강");

    const rInput = wrapper.find('[data-slot="channel-r"]');
    await rInput.trigger("keydown", { key: "ArrowUp", shiftKey: true });
    expect(Number((rInput.element as HTMLInputElement).value)).toBeGreaterThanOrEqual(60);
    expect(wrapper.emitted("change")?.length).toBeGreaterThan(0);
    expect(wrapper.emitted("changeEnd")?.length).toBeGreaterThan(0);
    wrapper.unmount();
  });

  it("updates recentColors when clicking a swatch and supports theme/disabled", async () => {
    const wrapper = mount(ColorPicker, {
      props: { modelValue: "#336699", theme: "emerald", recentColors: ["#7CC800"] },
    });
    expect(wrapper.attributes("data-theme")).toBe("emerald");

    await wrapper.find('[data-slot="recent-swatch"]').trigger("click");
    expect(last(wrapper.emitted("change"))).toEqual(["#7CC800"]);
    expect(last(wrapper.emitted("update:recentColors"))).toEqual([["#7CC800"]]);
  });

  it("localizes channel labels, SwatchesColorPicker, and describeColor for JA/ZH and overrides", async () => {
    const chrome = mount(ChromeColorPicker, {
      attachTo: document.body,
      props: { modelValue: "#FF0000", enableAlpha: true, locale: "ja" },
    });
    const toggle = chrome.find('[data-slot="format-toggle"]');
    expect(toggle.attributes("aria-label")).toBe("カラー形式を切り替え");
    await toggle.trigger("click");
    expect(chrome.find('[data-slot="channel-r"]').attributes("aria-label")).toBe("赤");
    expect(chrome.find('[data-slot="channel-a"]').attributes("aria-label")).toBe("不透明度（%）");
    await toggle.trigger("click");
    expect(chrome.find('[data-slot="channel-s"]').attributes("aria-label")).toBe("彩度（%）");
    await toggle.trigger("click");
    expect(chrome.find('[data-slot="channel-l"]').attributes("aria-label")).toBe("OKLCH明度（%）");
    chrome.unmount();

    const swatches = mount(SwatchesColorPicker, {
      attachTo: document.body,
      props: { modelValue: "#EF4444", locale: "zh" },
    });
    expect(swatches.find('button[aria-label*="选择 #EF4444"]').exists()).toBe(true);
    swatches.unmount();

    const picker = mount(ColorPicker, {
      attachTo: document.body,
      props: {
        defaultValue: "#336699",
        locale: "zh",
        labels: { describeColor: () => "自定义颜色说明" },
      },
    });
    expect(picker.find('[data-slot="area"]').attributes("aria-valuetext")).toContain("自定义颜色说明");
    expect(picker.find('[data-slot="channel-r"]').attributes("aria-label")).toBe("红");
    picker.unmount();
  });

  it("supports Arabic locale with automatic RTL direction, explicit dir override, and passes axe", async () => {
    const arPicker = mount(ColorPicker, {
      attachTo: document.body,
      props: { defaultValue: "#336699", enableAlpha: true, locale: "ar" },
    });
    expect(arPicker.attributes("dir")).toBe("rtl");
    expect(arPicker.find('[data-slot="hue-slider"]').attributes("aria-label")).toBe("درجة اللون");
    expect(arPicker.find('[data-slot="channel-r"]').attributes("aria-label")).toBe("أحمر");
    expect(arPicker.find('[data-slot="channel-a"]').attributes("aria-label")).toBe("نسبة الشفافية");
    expect((await axe.run(arPicker.element)).violations).toEqual([]);
    arPicker.unmount();

    const overridden = mount(ColorPicker, {
      props: { defaultValue: "#336699", locale: "ar", dir: "ltr" },
    });
    expect(overridden.attributes("dir")).toBe("ltr");
    overridden.unmount();
  });
});

describe("Contrast tools & compare swatch (Vue)", () => {
  const hsva = { h: 0, s: 1, v: 1, a: 1 };

  it("ColorArea draws AA/AAA curves only when enabled with a background", async () => {
    const wrapper = mount(ColorArea, { props: { hsva, hex: "#FF0000", contrastAgainst: "#FFFFFF" } });
    expect(wrapper.find(".cp-contrast-curve-svg").exists()).toBe(false);

    await wrapper.setProps({ showContrastCurve: true });
    const svg = wrapper.get(".cp-contrast-curve-svg");
    expect(svg.attributes("aria-hidden")).toBe("true");
    expect(svg.get('path[data-level="AA"]').attributes("d")).toMatch(/^M /);
    expect(svg.get('path[data-level="AAA"]').attributes("d")).toMatch(/^M /);

    await wrapper.setProps({ contrastAgainst: undefined });
    expect(wrapper.find(".cp-contrast-curve-svg").exists()).toBe(false);
  });

  it("ContrastBadge reports APCA Lc and level", () => {
    const wrapper = mount(ContrastBadge, {
      props: { foreground: "#000000", background: "#FFFFFF", algorithm: "apca", autoFix: true },
    });
    expect(wrapper.get(".cp-contrast-ratio").text()).toMatch(/^Lc \d+\.\d$/);
    expect(wrapper.get(".cp-contrast-pill").text()).toBe("Preferred");
    expect(wrapper.get(".cp-contrast-pill").attributes("data-pass")).toBe("true");
    expect(wrapper.find(".cp-contrast-autofix").exists()).toBe(false);
  });

  it("ContrastBadge offers a fix only when enabled and contrast fails", async () => {
    const wrapper = mount(ContrastBadge, { props: { foreground: "#AAAAAA", background: "#FFFFFF" } });
    expect(wrapper.find(".cp-contrast-autofix").exists()).toBe(false);

    await wrapper.setProps({ autoFix: true });
    await wrapper.get(".cp-contrast-autofix").trigger("click");
    const fixed = last(wrapper.emitted<[string]>("autoFix"))?.[0] ?? "";
    expect(fixed).toMatch(/^#[0-9A-F]{6}$/);

    await wrapper.setProps({ foreground: fixed });
    expect(wrapper.get(".cp-contrast-pill").attributes("data-pass")).toBe("true");
    expect(wrapper.find(".cp-contrast-autofix").exists()).toBe(false);
  });

  it("ColorPicker applies the contrast fix and commits it", async () => {
    const wrapper = mount(ColorPicker, {
      props: { modelValue: "#AAAAAA", contrastAgainst: "#FFFFFF", showContrastCurve: true },
    });
    expect(wrapper.find(".cp-contrast-curve-svg").exists()).toBe(true);

    await wrapper.get(".cp-contrast-autofix").trigger("click");
    expect(wrapper.emitted("changeEnd")).toHaveLength(1);
    expect(wrapper.get(".cp-contrast-pill").attributes("data-pass")).toBe("true");
  });

  it("ColorPicker restores compareColor from the before half", async () => {
    const wrapper = mount(ColorPicker, {
      attachTo: document.body,
      props: { modelValue: "#336699", compareColor: "#FF5733" },
    });
    expect((await axe.run(wrapper.element)).violations).toEqual([]);

    await wrapper.get('[data-slot="compare-before"]').trigger("click");
    expect(last(wrapper.emitted("change"))).toEqual(["#FF5733"]);
    expect(last(wrapper.emitted("changeEnd"))?.[0]).toBe("#FF5733");

    await wrapper.setProps({ compareColor: undefined });
    expect(wrapper.find(".cp-compare-swatch").exists()).toBe(false);
    wrapper.unmount();
  });
});

describe("ColorPicker variants & popover (Vue)", () => {
  it("ChromeColorPicker toggles HEX -> RGB -> HSL -> OKLCH and passes axe", async () => {
    const wrapper = mount(ChromeColorPicker, {
      attachTo: document.body,
      props: { modelValue: "#FF0000", enableAlpha: true },
    });
    const toggle = wrapper.find('[data-slot="format-toggle"]');
    expect(wrapper.find('[data-slot="hex-input"]').exists()).toBe(true);
    await toggle.trigger("click");
    expect(wrapper.find('[data-slot="channel-r"]').exists()).toBe(true);
    await toggle.trigger("click");
    expect(wrapper.find('[data-slot="channel-h"]').exists()).toBe(true);
    await toggle.trigger("click");
    expect(wrapper.find('[data-slot="format-bar"]').attributes("data-format")).toBe("oklch");
    expect(wrapper.find('[data-slot="channel-l"]').exists()).toBe(true);
    expect(wrapper.find('[data-slot="channel-c"]').exists()).toBe(true);
    expect(wrapper.find('[data-slot="channel-h"]').exists()).toBe(true);

    const results = await axe.run(wrapper.element);
    expect(results.violations).toEqual([]);
    wrapper.unmount();
  });

  it("WheelColorPicker, ContrastBadge, and ColorInput render and pass axe checks", async () => {
    const wheelWrapper = mount(WheelColorPicker, {
      attachTo: document.body,
      props: { defaultValue: "#3B82F6", contrastAgainst: "#FFFFFF" },
    });
    expect(wheelWrapper.find('[data-slot="wheel-color-picker"]').exists()).toBe(true);
    expect(wheelWrapper.find('[data-slot="contrast-badge"]').exists()).toBe(true);

    const wheel = wheelWrapper.find('[role="slider"][aria-label="Hue wheel"]');
    await wheel.trigger("keydown", { key: "ArrowRight", shiftKey: true });
    expect(wheelWrapper.emitted("changeEnd")?.length).toBeGreaterThan(0);
    expect((await axe.run(wheelWrapper.element)).violations).toEqual([]);
    wheelWrapper.unmount();

    const badgeWrapper = mount(ContrastBadge, {
      attachTo: document.body,
      props: { foreground: "#111827", background: "#FFFFFF" },
    });
    expect(badgeWrapper.find(".cp-contrast-pill").attributes("data-pass")).toBe("true");
    expect(badgeWrapper.find(".cp-contrast-pill").text().trim()).toBe("AAA");
    expect(badgeWrapper.find('[data-slot="contrast-badge"]').attributes("role")).toBe("group");
    expect(badgeWrapper.find('[role="status"]').exists()).toBe(false);
    expect((await axe.run(badgeWrapper.element)).violations).toEqual([]);
    badgeWrapper.unmount();

    const inputWrapper = mount(ColorInput, {
      attachTo: document.body,
      props: { defaultValue: "#10B981", name: "accent", clearable: true, copyable: true },
    });
    expect(inputWrapper.find('input[type="hidden"][name="accent"]').attributes("value")).toBe("#10B981");
    expect(inputWrapper.find(".cp-sr-only").attributes("aria-live")).toBe("polite");
    expect(inputWrapper.find(".cp-sr-only").attributes("aria-atomic")).toBe("true");
    const trigger = inputWrapper.find('[data-slot="color-input-trigger"]');
    expect(trigger.exists()).toBe(true);
    await trigger.trigger("click");
    expect(inputWrapper.find('[role="dialog"]').exists()).toBe(true);
    expect((await axe.run(inputWrapper.element)).violations).toEqual([]);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await inputWrapper.vm.$nextTick();
    expect(inputWrapper.find('[role="dialog"]').exists()).toBe(false);

    await inputWrapper.find('[data-slot="color-input-clear"]').trigger("click");
    expect((inputWrapper.find('[data-slot="color-input-field"]').element as HTMLInputElement).value).toBe("");
    inputWrapper.unmount();
  });

  it("Compact, Circle, Swatches and Slider pickers render and pass axe", async () => {
    for (const [Comp, slot] of [
      [CompactColorPicker, "compact-color-picker"],
      [CircleColorPicker, "circle-color-picker"],
      [SwatchesColorPicker, "swatches-color-picker"],
      [SliderColorPicker, "slider-color-picker"],
    ] as const) {
      const wrapper = mount(Comp, { attachTo: document.body, props: { modelValue: "#3B82F6" } });
      expect(wrapper.find(`[data-slot="${slot}"]`).exists()).toBe(true);
      const results = await axe.run(wrapper.element);
      expect(results.violations).toEqual([]);
      wrapper.unmount();
    }
  });

  it("ColorPickerPopover closes on outside focus and leaves focus there", async () => {
    const wrapper = mount(ColorPickerPopover, {
      attachTo: document.body,
      props: { variant: "circle" },
    });
    const outside = document.createElement("button");
    document.body.append(outside);
    try {
      const trigger = wrapper.get<HTMLButtonElement>('[data-slot="popover-trigger"]');
      await trigger.trigger("click");
      trigger.element.focus();
      expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
      wrapper.get<HTMLButtonElement>('[aria-label="Select #EF4444"]').element.focus();
      outside.focus();
      await wrapper.find('[role="dialog"]').trigger("focusout", { relatedTarget: outside });
      await wrapper.vm.$nextTick();

      expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
      expect(trigger.attributes("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(outside);
    } finally {
      wrapper.unmount();
      outside.remove();
    }
  });

  it("keeps unique dialog IDs through SSR hydration", async () => {
    const root = {
      render: () =>
        h("div", [
          h(ColorPickerPopover, { defaultOpen: true, variant: "circle" }),
          h(ColorPickerPopover, { defaultOpen: true, variant: "circle" }),
        ]),
    };
    const container = document.createElement("div");
    container.innerHTML = await renderToString(createSSRApp(root));
    const dialogIds = () => Array.from(container.querySelectorAll('[role="dialog"]'), (dialog) => dialog.id);
    const controlledIds = () =>
      Array.from(container.querySelectorAll("[aria-controls]"), (trigger) => trigger.getAttribute("aria-controls"));
    const ids = dialogIds();
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    expect(controlledIds()).toEqual(ids);

    const app = createSSRApp(root);
    app.mount(container);
    try {
      expect(dialogIds()).toEqual(ids);
      expect(controlledIds()).toEqual(ids);
    } finally {
      app.unmount();
    }
  });

  it("ColorPickerPopover opens, selects color, closes on Escape and passes axe", async () => {
    const wrapper = mount(ColorPickerPopover, {
      attachTo: document.body,
      props: { modelValue: "#3B82F6", variant: "circle" },
    });
    const trigger = wrapper.find('[data-slot="popover-trigger"]');
    await trigger.trigger("click");
    await wrapper.vm.$nextTick();
    const dialog = wrapper.find('[role="dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.attributes("tabindex")).toBe("-1");
    expect(dialog.element.contains(document.activeElement)).toBe(true);

    const results = await axe.run(wrapper.element);
    expect(results.violations).toEqual([]);

    await wrapper.find('[aria-label="Select #EF4444"]').trigger("click");
    expect(last(wrapper.emitted("update:modelValue"))).toEqual(["#EF4444"]);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(document.activeElement).toBe(trigger.element);
    wrapper.unmount();
  });

  it("ColorInput readOnly blocks the popover, clearing, and value changes", async () => {
    const wrapper = mount(ColorInput, {
      attachTo: document.body,
      props: { defaultValue: "#10B981", clearable: true, readOnly: true },
    });
    const field = wrapper.get<HTMLInputElement>('[data-slot="color-input-field"]');
    expect(field.element.readOnly).toBe(true);
    expect(wrapper.attributes("data-readonly")).toBe("true");
    expect(wrapper.get<HTMLButtonElement>('[data-slot="color-input-clear"]').element.disabled).toBe(true);

    await wrapper.get('[data-slot="color-input-trigger"]').trigger("click");
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);

    await field.setValue("#FF0000");
    await field.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("changeEnd")).toBeUndefined();
    wrapper.unmount();
  });

  it("ColorInput forwards id, required, invalid, description, and focus events", async () => {
    const wrapper = mount(ColorInput, {
      props: { id: "brand", required: true, invalid: true, ariaDescribedby: "brand-help" },
    });
    const field = wrapper.get<HTMLInputElement>('[data-slot="color-input-field"]');
    expect(field.attributes("id")).toBe("brand");
    expect(field.element.required).toBe(true);
    expect(field.attributes("aria-invalid")).toBe("true");
    expect(field.attributes("aria-describedby")).toBe("brand-help");
    expect(wrapper.attributes("data-invalid")).toBe("true");

    await field.trigger("focus");
    await field.trigger("blur");
    expect(wrapper.emitted("focus")).toHaveLength(1);
    expect(wrapper.emitted("blur")).toHaveLength(1);

    await wrapper.setProps({ invalid: false });
    expect(field.attributes("aria-invalid")).toBeUndefined();
    expect(wrapper.attributes("data-invalid")).toBeUndefined();
    wrapper.unmount();
  });

  it("ColorInput restores its default value on form reset", async () => {
    const wrapper = mount(
      { render: () => h("form", [h(ColorInput, { defaultValue: "#10B981", name: "accent" })]) },
      { attachTo: document.body },
    );
    const field = wrapper.get<HTMLInputElement>('[data-slot="color-input-field"]');
    await field.setValue("#FF0000");
    expect(wrapper.get<HTMLInputElement>('input[name="accent"]').element.value).toBe("#FF0000");

    wrapper.get<HTMLFormElement>("form").element.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await flushPromises();

    expect(field.element.value).toBe("#10B981");
    expect(wrapper.get<HTMLInputElement>('input[name="accent"]').element.value).toBe("#10B981");
    wrapper.unmount();
  });

  it("ColorPickerPopover honors side='right', sideOffset, and collisionPadding", async () => {
    const restoreCSS = mockAnchorSupport(false);
    const wrapper = mount(ColorPickerPopover, {
      attachTo: document.body,
      props: { variant: "circle", side: "right", sideOffset: 20 },
    });
    try {
      await wrapper.get('[data-slot="popover-trigger"]').trigger("click");
      await flushPromises();
      const dialog = wrapper.get<HTMLDivElement>('[role="dialog"]');
      expect(dialog.attributes("data-anchor-positioned")).toBeUndefined();
      expect(dialog.attributes("data-side")).toBe("right");
      expect(dialog.element.style.left).toBe("20px");

      await wrapper.setProps({ collisionPadding: 32 });
      await flushPromises();
      expect(dialog.element.style.left).toBe("32px");
      expect(dialog.element.style.top).toBe("32px");
    } finally {
      wrapper.unmount();
      restoreCSS();
    }
  });

  it("ColorPickerPopover uses native CSS Anchor Positioning when supported", async () => {
    const restoreCSS = mockAnchorSupport(true);
    const wrapper = mount(ColorPickerPopover, {
      attachTo: document.body,
      props: { variant: "circle", side: "top", align: "end", sideOffset: 12 },
    });
    try {
      const trigger = wrapper.get<HTMLButtonElement>('[data-slot="popover-trigger"]');
      await trigger.trigger("click");
      await flushPromises();
      const dialog = wrapper.get<HTMLDivElement>('[role="dialog"]');

      expect(trigger.attributes("data-anchor-trigger")).toBe("true");
      expect(dialog.attributes("data-anchor-positioned")).toBe("true");
      expect(dialog.attributes("data-side")).toBe("top");

      const anchorName = dialog.element.style.getPropertyValue("--cp-anchor-name");
      expect(anchorName).toMatch(/^--cp-anchor-[a-zA-Z0-9_-]+$/);
      expect(trigger.element.style.getPropertyValue("--cp-anchor-name")).toBe(anchorName);
      expect(dialog.element.style.getPropertyValue("--cp-position-area")).toBe("block-start span-inline-start");
      expect(dialog.element.style.getPropertyValue("--cp-side-offset")).toBe("12px");
      expect(dialog.element.style.top).toBe("");
      expect(dialog.element.style.left).toBe("");
    } finally {
      wrapper.unmount();
      restoreCSS();
    }
  });

  it("exposes slider value text and labeled group semantics", async () => {
    const hue = mount(HueSlider, { props: { hue: 210 } });
    expect(hue.find('[data-slot="hue-slider"]').attributes("aria-valuetext")).toBe("210°");
    hue.unmount();

    const alpha = mount(AlphaSlider, {
      props: { alpha: 0.42, rgba: { r: 255, g: 0, b: 0, a: 0.42 }, rgbString: "rgb(255 0 0)" },
    });
    expect(alpha.find('[data-slot="alpha-slider"]').attributes("aria-valuetext")).toBe("42%");
    alpha.unmount();

    const picker = mount(ColorPicker, {
      props: { modelValue: "#336699", recentColors: ["#336699"] },
    });
    expect(picker.find(".cp-recent").attributes("role")).toBe("group");
    expect(picker.find(".cp-recent").attributes("aria-label")).toBe("Recent colors");
    picker.unmount();

    const swatches = mount(SwatchesColorPicker, { props: { modelValue: "#EF4444" } });
    expect(swatches.find(".cp-swatches-matrix").attributes("role")).toBe("group");
    expect(swatches.find(".cp-swatches-matrix").attributes("aria-label")).toBe("Color swatches");
    swatches.unmount();

    const circle = mount(CircleColorPicker, { props: { modelValue: "#3B82F6" } });
    expect(circle.find(".cp-swatch-grid").attributes("role")).toBe("group");
    expect(circle.find(".cp-swatch-grid").attributes("aria-label")).toBe("Color swatches");
    circle.unmount();

    const slider = mount(SliderColorPicker, { props: { modelValue: "#3B82F6" } });
    expect(slider.find(".cp-slider-strip").attributes("role")).toBe("group");
    expect(slider.find(".cp-slider-strip").attributes("aria-label")).toBe("Color swatches");
    slider.unmount();
  });
});
