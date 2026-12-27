import { getContrastRatio } from "@blueheartsworkshop/color-picker-core";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ChromeColorPicker,
  CircleColorPicker,
  ColorArea,
  ColorInput,
  ColorPicker,
  ColorPickerChannelSlider,
  ColorPickerPopover,
  ColorPickerRoot,
  ColorSwatch,
  CompactColorPicker,
  ContrastBadge,
  GradientColorPicker,
  SliderColorPicker,
  SwatchesColorPicker,
  WheelColorPicker,
} from "./index";

afterEach(cleanup);

describe("ColorPicker (React)", () => {
  it("renders untrusted recent colors as transparent", () => {
    const { container } = render(<ColorPicker recentColors={["url(https://evil.test/x.png)"]} />);
    const swatch = container.querySelector<HTMLButtonElement>(".cp-recent-btn");
    expect(swatch?.style.backgroundColor).toBe("transparent");
    expect(swatch?.getAttribute("style")).not.toContain("url(");
  });

  it("sanitizes malicious ColorSwatch inline background values", () => {
    const { container } = render(<ColorSwatch color="url(https://evil.test/track.png)" />);
    const fill = container.querySelector<HTMLElement>(".cp-swatch-fill");
    expect(fill?.style.backgroundColor).toBe("transparent");
    expect(fill?.getAttribute("style")?.toLowerCase()).not.toContain("url(");
  });

  it("renders with accessible labels and passes axe checks", async () => {
    const { container } = render(
      <ColorPicker defaultValue="#336699" enableAlpha recentColors={["#336699", "#FF5733"]} />,
    );
    expect(screen.getByRole("slider", { name: "Saturation and brightness" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Hue" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Opacity" })).toBeTruthy();
    expect(screen.getByLabelText("Hex color value")).toHaveProperty("value", "#336699");
    expect(screen.getByLabelText("Red")).toHaveProperty("value", "51");
    expect(screen.getByLabelText("Green")).toHaveProperty("value", "102");
    expect(screen.getByLabelText("Blue")).toHaveProperty("value", "153");
    expect(screen.getByLabelText("Alpha percentage")).toHaveProperty("value", "100");

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it("allows typing a 6-digit hex without clobbering intermediate 3-digit #abc", () => {
    const onChange = vi.fn();
    render(<ColorPicker defaultValue="#000000" onChange={onChange} />);
    const input = screen.getByLabelText("Hex color value") as HTMLInputElement;

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "#abc" } });
    expect(input.value).toBe("#abc");
    expect(onChange.mock.lastCall?.[0]).toBe("#AABBCC");

    fireEvent.change(input, { target: { value: "#abcdef" } });
    expect(input.value).toBe("#abcdef");
    expect(onChange.mock.lastCall?.[0]).toBe("#ABCDEF");

    fireEvent.blur(input);
    expect(input.value).toBe("#ABCDEF");
  });

  it("supports Shift+ArrowUp numeric channel stepping, name hidden input, and Korean locale", () => {
    const onChange = vi.fn();
    const { container } = render(<ColorPicker defaultValue="#336699" name="brand" locale="ko" onChange={onChange} />);
    expect(container.querySelector('input[type="hidden"][name="brand"]')?.getAttribute("value")).toBe("#336699");
    expect(screen.getByRole("slider", { name: "색상" })).toBeTruthy();
    expect(screen.getByLabelText("초록")).toHaveProperty("value", "102");
    expect(screen.getByLabelText("파랑")).toHaveProperty("value", "153");

    const rInput = screen.getByLabelText("빨강") as HTMLInputElement;
    fireEvent.keyDown(rInput, { key: "ArrowUp", shiftKey: true });
    expect(Number(rInput.value)).toBeGreaterThanOrEqual(60);
    expect(onChange).toHaveBeenCalled();
  });

  it("updates color via keyboard navigation, sliders, RGB/A inputs, and recent swatches", () => {
    const onChange = vi.fn();
    const onRecent = vi.fn();
    render(
      <ColorPicker
        defaultValue="#336699"
        enableAlpha
        recentColors={["#7CC800"]}
        onChange={onChange}
        onRecentColorsChange={onRecent}
      />,
    );

    const area = screen.getByRole("slider", { name: "Saturation and brightness" });
    fireEvent.keyDown(area, { key: "Home" });
    expect(onChange).toHaveBeenCalled();
    expect(onRecent).toHaveBeenCalled();

    const alphaInput = screen.getByLabelText("Alpha percentage") as HTMLInputElement;
    fireEvent.change(alphaInput, { target: { value: "50" } });
    expect(alphaInput.value).toBe("50");

    const recentBtn = screen.getByRole("button", { name: "Select #7CC800" });
    fireEvent.click(recentBtn);
    expect((screen.getByLabelText("Hex color value") as HTMLInputElement).value).toBe("#7CC800");
  });

  it("respects disabled and theme props", () => {
    const { container } = render(<ColorPicker defaultValue="#336699" disabled theme="ocean" />);
    const root = container.querySelector('[data-slot="color-picker"]');
    expect(root?.getAttribute("data-theme")).toBe("ocean");
    expect(root?.getAttribute("data-disabled")).toBe("true");
    expect((screen.getByLabelText("Hex color value") as HTMLInputElement).disabled).toBe(true);
  });

  it("localizes channel labels and describeColor for JA, ZH, and custom overrides", () => {
    const { unmount } = render(
      <div>
        <ChromeColorPicker defaultValue="#FF0000" enableAlpha locale="ja" />
        <SwatchesColorPicker defaultValue="#EF4444" locale="zh" />
      </div>,
    );
    const toggle = screen.getByRole("button", { name: "カラー形式を切り替え" });
    fireEvent.click(toggle);
    expect(screen.getByLabelText("赤")).toBeTruthy();
    expect(screen.getByLabelText("不透明度（%）")).toBeTruthy();
    fireEvent.click(toggle);
    expect(screen.getByLabelText("彩度（%）")).toBeTruthy();
    fireEvent.click(toggle);
    expect(screen.getByLabelText("OKLCH明度（%）")).toBeTruthy();
    expect(screen.getByRole("button", { name: /选择 #EF4444/ })).toBeTruthy();
    unmount();

    render(<ColorPicker defaultValue="#336699" locale="zh" labels={{ describeColor: () => "自定义颜色说明" }} />);
    expect(screen.getByRole("slider", { name: "饱和度与明度" }).getAttribute("aria-valuetext")).toContain(
      "自定义颜色说明",
    );
    expect(screen.getByLabelText("红")).toBeTruthy();
  });

  it("supports Arabic locale with automatic RTL direction, explicit dir override, and passes axe", async () => {
    const { container, unmount } = render(<ColorPicker defaultValue="#336699" enableAlpha locale="ar" />);
    const root = container.querySelector('[data-slot="color-picker"]');
    expect(root?.getAttribute("dir")).toBe("rtl");
    expect(screen.getByRole("slider", { name: "درجة اللون" })).toBeTruthy();
    expect(screen.getByLabelText("أحمر")).toBeTruthy();
    expect(screen.getByLabelText("نسبة الشفافية")).toBeTruthy();
    expect((await axe.run(container)).violations).toEqual([]);
    unmount();

    const overridden = render(<ColorPicker defaultValue="#336699" locale="ar" dir="ltr" />);
    expect(overridden.container.querySelector('[data-slot="color-picker"]')?.getAttribute("dir")).toBe("ltr");
  });
});

describe("GradientColorPicker (React)", () => {
  it("toggles the gradient type and changes the angle", async () => {
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();
    const { container } = render(<GradientColorPicker onChange={onChange} onChangeEnd={onChangeEnd} />);

    fireEvent.change(screen.getByLabelText("Gradient angle"), { target: { value: "45" } });
    expect(onChange.mock.lastCall?.[0]).toBe("linear-gradient(45deg, #3B82F6 0%, #EC4899 100%)");

    fireEvent.click(screen.getByRole("button", { name: "Radial" }));
    expect(onChangeEnd.mock.lastCall?.[0]).toMatch(/^radial-gradient\(/);
    expect(screen.queryByLabelText("Gradient angle")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Conic" }));
    expect(onChangeEnd.mock.lastCall?.[0]).toMatch(/^conic-gradient\(from 45deg/);
    expect((await axe.run(container)).violations).toEqual([]);
  });

  it("adds, moves, recolors and removes stops", () => {
    const onChange = vi.fn();
    const { container } = render(<GradientColorPicker onChange={onChange} />);
    const bar = container.querySelector<HTMLElement>(".cp-gradient-bar") as HTMLElement;
    const stops = () => container.querySelectorAll<HTMLButtonElement>(".cp-gradient-stop");
    const activeStop = () => container.querySelector('.cp-gradient-stop[data-active="true"]') as HTMLButtonElement;
    const remove = screen.getByRole("button", { name: "Remove color stop" }) as HTMLButtonElement;
    vi.spyOn(bar, "getBoundingClientRect").mockReturnValue({ left: 0, width: 200 } as DOMRect);
    expect(remove.disabled).toBe(true);

    fireEvent.click(bar, { clientX: 50 });
    expect(stops()).toHaveLength(3);
    expect(activeStop().style.left).toBe("25%");

    fireEvent.keyDown(activeStop(), { key: "ArrowRight" });
    expect(activeStop().style.left).toBe("26%");

    const hex = screen.getByLabelText("Hex color value");
    fireEvent.focus(hex);
    fireEvent.change(hex, { target: { value: "#00FF00" } });
    expect(onChange.mock.lastCall?.[0]).toContain("#00FF00 26%");

    fireEvent.click(remove);
    expect(stops()).toHaveLength(2);

    fireEvent.click(bar, { clientX: 100 });
    fireEvent.keyDown(activeStop(), { key: "Delete" });
    expect(stops()).toHaveLength(2);
    expect(document.activeElement).toBe(activeStop());
  });
});

describe("ColorPickerRoot (React)", () => {
  it("renders unstyled and reports changes from ColorPickerChannelSlider", () => {
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();
    const { container } = render(
      <ColorPickerRoot unstyled className="mine" defaultValue="#FF0000" onChange={onChange} onChangeEnd={onChangeEnd}>
        <ColorPickerChannelSlider channel="hue" />
        <ColorPickerChannelSlider channel="green" />
      </ColorPickerRoot>,
    );
    const root = container.querySelector('[data-slot="color-picker-root"]');
    expect(root?.className).toBe("mine");
    expect(root?.hasAttribute("data-unstyled")).toBe(true);

    const hue = screen.getByRole("slider", { name: "Hue" });
    expect(hue.className).toBe("");
    fireEvent.change(hue, { target: { value: "120" } });
    expect(onChange.mock.lastCall?.[0]).toBe("#00FF00");
    expect(screen.getByRole("slider", { name: "Green" })).toHaveProperty("value", "255");

    fireEvent.pointerUp(hue);
    expect(onChangeEnd.mock.lastCall?.[0]).toBe("#00FF00");
  });
});

describe("ColorPicker accessibility (React)", () => {
  it("exposes aria-valuetext on HueSlider and AlphaSlider", () => {
    render(<ColorPicker defaultValue="#336699" enableAlpha />);
    expect(screen.getByRole("slider", { name: "Hue" }).getAttribute("aria-valuetext")).toMatch(/^\d+°$/);
    expect(screen.getByRole("slider", { name: "Opacity" }).getAttribute("aria-valuetext")).toBe("100%");
  });

  it("renders ContrastBadge with role group", () => {
    const { container } = render(<ContrastBadge foreground="#111827" background="#FFFFFF" />);
    const badge = container.querySelector('[data-slot="contrast-badge"]');
    expect(badge?.getAttribute("role")).toBe("group");
    expect(screen.getByRole("group", { name: /^Contrast:/ })).toBeTruthy();
  });

  it("renders a polite live region announcing copied state in ColorInput", async () => {
    const { container } = render(<ColorInput defaultValue="#10B981" copyable />);
    const live = container.querySelector('[aria-live="polite"][aria-atomic="true"]');
    expect(live?.classList.contains("cp-sr-only")).toBe(true);
    expect(live?.textContent).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Copy color" }));
    await waitFor(() => expect(live?.textContent).toBe("Copied"));
  });

  it("labels recent and swatch containers as groups with localized names", () => {
    render(<ColorPicker defaultValue="#336699" locale="ko" recentColors={["#336699"]} />);
    expect(screen.getByRole("group", { name: "최근 색상" }).className).toBe("cp-recent");
    cleanup();

    render(<SwatchesColorPicker defaultValue="#10B981" locale="ko" />);
    expect(screen.getByRole("group", { name: "색상 팔레트" }).className).toBe("cp-swatches-matrix");
    cleanup();

    render(<CompactColorPicker defaultValue="#3B82F6" locale="ko" />);
    expect(screen.getByRole("group", { name: "색상 팔레트" }).className).toBe("cp-swatch-grid");
    cleanup();

    render(<CircleColorPicker defaultValue="#3B82F6" locale="ko" />);
    expect(screen.getByRole("group", { name: "색상 팔레트" }).className).toBe("cp-swatch-grid");
    cleanup();

    render(<SliderColorPicker defaultValue="#8B5CF6" locale="ko" />);
    expect(screen.getByRole("group", { name: "색상 팔레트" }).className).toBe("cp-slider-strip");
  });
});

describe("ColorPicker contrast tools & compare (React)", () => {
  it("draws AA and AAA contrast curves only when enabled", () => {
    const props = { hsva: { h: 0, s: 1, v: 1, a: 1 }, hex: "#FF0000", onChange: vi.fn() };
    const { container, rerender } = render(<ColorArea {...props} contrastAgainst="#FFFFFF" />);
    expect(container.querySelector(".cp-contrast-curve-svg")).toBeNull();

    rerender(<ColorArea {...props} contrastAgainst="#FFFFFF" showContrastCurve />);
    const svg = container.querySelector(".cp-contrast-curve-svg");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 100 100");
    const aa = container.querySelector(".cp-contrast-curve-aa")?.getAttribute("d");
    const aaa = container.querySelector(".cp-contrast-curve-aaa")?.getAttribute("d");
    expect(aa).toMatch(/^M /);
    expect(aaa).toMatch(/^M /);
    expect(aa).not.toBe(aaa);
  });

  it("shows APCA Lc and level in ContrastBadge", () => {
    const { container } = render(<ContrastBadge foreground="#111827" background="#FFFFFF" algorithm="apca" />);
    expect(container.querySelector(".cp-contrast-ratio")?.textContent).toMatch(/^Lc \d+$/);
    expect(container.querySelector(".cp-contrast-pill")?.textContent).toBe("Preferred");
  });

  it.each(["wcag", "apca"] as const)("offers an accessible auto-fix for a failing %s pair", (algorithm) => {
    const onAutoFix = vi.fn();
    const { rerender } = render(
      <ContrastBadge foreground="#AAAAAA" background="#FFFFFF" algorithm={algorithm} onAutoFix={onAutoFix} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Fix contrast/ }));
    expect(onAutoFix).toHaveBeenCalledTimes(1);
    expect(getContrastRatio(onAutoFix.mock.calls[0]?.[0], "#FFFFFF")).toBeGreaterThanOrEqual(4.5);

    rerender(<ContrastBadge foreground="#111827" background="#FFFFFF" algorithm={algorithm} onAutoFix={onAutoFix} />);
    expect(screen.queryByRole("button", { name: /^Fix contrast/ })).toBeNull();
  });

  it("restores compareColor from the before half only", async () => {
    const onChangeEnd = vi.fn();
    const { container } = render(
      <ColorPicker defaultValue="#336699" compareColor="#FF0000" onChangeEnd={onChangeEnd} />,
    );
    const input = screen.getByLabelText("Hex color value") as HTMLInputElement;

    fireEvent.click(container.querySelector('[data-slot="compare-after"]') as HTMLElement);
    expect(input.value).toBe("#336699");
    expect(onChangeEnd).not.toHaveBeenCalled();

    fireEvent.click(container.querySelector('[data-slot="compare-before"]') as HTMLElement);
    expect(input.value).toBe("#FF0000");
    expect(onChangeEnd.mock.lastCall?.[0]).toBe("#FF0000");
    expect((await axe.run(container)).violations).toEqual([]);
  });
});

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

describe("ColorInput form integration & positioning (React)", () => {
  it("blocks edits, popover, and clear action when readOnly", () => {
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();
    const { container } = render(
      <ColorInput defaultValue="#10B981" readOnly clearable onChange={onChange} onChangeEnd={onChangeEnd} />,
    );
    const input = screen.getByLabelText("HEX color value") as HTMLInputElement;
    const trigger = screen.getByRole("button", { name: /Open color picker/i }) as HTMLButtonElement;

    expect(input.readOnly).toBe(true);
    expect(container.querySelector('[data-slot="color-input"]')?.hasAttribute("data-readonly")).toBe(true);
    expect(screen.queryByRole("button", { name: "Clear color" })).toBeNull();
    expect(trigger.disabled).toBe(true);
    fireEvent.click(trigger);
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "#FF0000" } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.blur(input);
    expect(input.value).toBe("#10B981");
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeEnd).not.toHaveBeenCalled();
  });

  it("applies id, required, invalid, describedby, ref, and focus handlers to the text input", () => {
    const ref = createRef<HTMLInputElement>();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const { container } = render(
      <ColorInput ref={ref} id="brand" required invalid aria-describedby="hint" onFocus={onFocus} onBlur={onBlur} />,
    );
    const input = screen.getByLabelText("HEX color value") as HTMLInputElement;

    expect(ref.current).toBe(input);
    expect(input.id).toBe("brand");
    expect(input.required).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("hint");
    expect(container.querySelector('[data-slot="color-input"]')?.hasAttribute("data-invalid")).toBe(true);

    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("restores the initial value on form reset", async () => {
    const { container } = render(
      <form>
        <ColorInput defaultValue="#10B981" name="accent" />
        <ColorInput allowEmpty name="optional" />
      </form>,
    );
    const [accent, optional] = screen.getAllByLabelText("HEX color value") as HTMLInputElement[];
    fireEvent.change(accent as HTMLInputElement, { target: { value: "#FF0000" } });
    fireEvent.change(optional as HTMLInputElement, { target: { value: "#00FF00" } });

    act(() => container.querySelector("form")?.reset());

    await waitFor(() => expect(accent?.value).toBe("#10B981"));
    expect(optional?.value).toBe("");
    expect(container.querySelector<HTMLInputElement>('input[name="accent"]')?.value).toBe("#10B981");
    expect(container.querySelector<HTMLInputElement>('input[name="optional"]')?.value).toBe("");
  });

  it("positions popovers with side='right', sideOffset, and collisionPadding", () => {
    const restoreCSS = mockAnchorSupport(false);
    try {
      const { unmount } = render(<ColorPickerPopover side="right" sideOffset={20} />);
      fireEvent.click(screen.getByRole("button", { name: /Open color picker/i }));
      const popover = screen.getByRole("dialog");
      expect(popover.getAttribute("data-anchor-positioned")).toBeNull();
      expect(popover.getAttribute("data-side")).toBe("right");
      expect(popover.style.left).toBe("20px");
      unmount();

      render(<ColorInput side="right" sideOffset={0} collisionPadding={24} />);
      fireEvent.click(screen.getByRole("button", { name: /Open color picker/i }));
      const dialog = screen.getByRole("dialog");
      expect(dialog.getAttribute("data-side")).toBe("right");
      expect(dialog.style.left).toBe("24px");
    } finally {
      restoreCSS();
    }
  });
});

describe("ColorPicker variants & popover (React)", () => {
  it("ChromeColorPicker toggles HEX -> RGB -> HSL -> OKLCH formats cleanly", async () => {
    const { container } = render(<ChromeColorPicker defaultValue="#FF0000" enableAlpha />);
    const toggle = screen.getByRole("button", { name: "Cycle color format" });
    expect(screen.getByLabelText("Hex color value")).toHaveProperty("value", "#FF0000");

    fireEvent.click(toggle);
    expect(screen.getByLabelText("Red")).toHaveProperty("value", "255");

    fireEvent.click(toggle);
    expect(screen.getByLabelText("Hue", { selector: "input[type='number']" })).toHaveProperty("value", "0");
    expect(screen.getByLabelText("Saturation percentage")).toHaveProperty("value", "100");
    expect(screen.getByLabelText("Lightness percentage")).toHaveProperty("value", "50");

    fireEvent.click(toggle);
    expect(screen.getByLabelText("OKLCH lightness percentage")).toBeTruthy();
    expect(screen.getByLabelText("OKLCH chroma")).toBeTruthy();
    expect(screen.getByLabelText("OKLCH hue")).toBeTruthy();

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it("WheelColorPicker, ContrastBadge, and ColorInput render and pass axe checks", async () => {
    const onChangeEnd = vi.fn();
    const { container } = render(
      <div>
        <WheelColorPicker defaultValue="#3B82F6" contrastAgainst="#FFFFFF" onChangeEnd={onChangeEnd} />
        <ContrastBadge foreground="#111827" background="#FFFFFF" />
        <ColorInput defaultValue="#10B981" name="accent" clearable copyable />
      </div>,
    );
    expect(container.querySelector('[data-slot="wheel-color-picker"]')).toBeTruthy();
    expect(container.querySelector('[data-slot="contrast-badge"]')).toBeTruthy();
    expect(container.querySelector('input[type="hidden"][name="accent"]')).toBeTruthy();

    const wheel = screen.getByRole("slider", { name: "Hue wheel" });
    fireEvent.keyDown(wheel, { key: "ArrowRight", shiftKey: true });
    expect(onChangeEnd).toHaveBeenCalled();

    const clearBtn = screen.getByRole("button", { name: "Clear color" });
    fireEvent.click(clearBtn);
    expect((screen.getByLabelText("HEX color value") as HTMLInputElement).value).toBe("");

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it("Compact, Circle, Swatches and Slider pickers render and pass axe checks", async () => {
    const { container } = render(
      <div>
        <CompactColorPicker defaultValue="#EF4444" />
        <CircleColorPicker defaultValue="#3B82F6" />
        <SwatchesColorPicker defaultValue="#10B981" />
        <SliderColorPicker defaultValue="#8B5CF6" />
      </div>,
    );
    expect(container.querySelector('[data-slot="compact-color-picker"]')).toBeTruthy();
    expect(container.querySelector('[data-slot="circle-color-picker"]')).toBeTruthy();
    expect(container.querySelector('[data-slot="swatches-color-picker"]')).toBeTruthy();
    expect(container.querySelector('[data-slot="slider-color-picker"]')).toBeTruthy();

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it("ColorPickerPopover closes on outside focus and leaves focus there", () => {
    render(
      <>
        <ColorPickerPopover variant="circle" />
        <button type="button">Outside</button>
      </>,
    );
    const trigger = screen.getByRole("button", { name: /Open color picker/i });
    const outside = screen.getByRole("button", { name: "Outside" });
    fireEvent.click(trigger);

    act(() => trigger.focus());
    expect(screen.getByRole("dialog")).toBeTruthy();
    act(() => screen.getByRole("button", { name: "Select #EF4444" }).focus());
    const dialog = screen.getByRole("dialog");
    fireEvent.focusOut(dialog, { relatedTarget: outside });
    act(() => outside.focus());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(outside);
  });

  it("ColorPickerPopover opens, selects color, closes on Escape restoring focus, and passes axe", async () => {
    const onChange = vi.fn();
    const { container } = render(<ColorPickerPopover defaultValue="#3B82F6" variant="circle" onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: /Open color picker/i });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const dialog = screen.getByRole("dialog");
    expect(dialog.getAttribute("tabindex")).toBe("-1");
    expect(dialog.contains(document.activeElement)).toBe(true);

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Select #EF4444" }));
    expect(onChange.mock.calls[0]?.[0]).toBe("#EF4444");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("ColorPickerPopover uses native CSS Anchor Positioning when supported", () => {
    const restoreCSS = mockAnchorSupport(true);
    try {
      render(<ColorPickerPopover side="top" align="end" sideOffset={12} />);
      const trigger = screen.getByRole("button", { name: /Open color picker/i });
      fireEvent.click(trigger);
      const dialog = screen.getByRole("dialog");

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
      restoreCSS();
    }
  });
});
