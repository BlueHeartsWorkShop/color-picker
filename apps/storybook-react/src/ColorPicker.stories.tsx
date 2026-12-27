import {
  ChromeColorPicker,
  CircleColorPicker,
  ColorArea,
  ColorController,
  ColorInput,
  ColorPicker,
  ColorPickerChannelSlider,
  type ColorPickerDirection,
  type ColorPickerLocale,
  ColorPickerPopover,
  ColorPickerRoot,
  type ColorPickerTheme,
  ColorSwatch,
  CompactColorPicker,
  ContrastBadge,
  GradientColorPicker,
  getLocaleDirection,
  HueSlider,
  SliderColorPicker,
  SwatchesColorPicker,
  WheelColorPicker,
} from "@blueheartsworkshop/color-picker-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import "@blueheartsworkshop/color-picker-core/styles.css";
import { useEffect, useMemo, useState } from "react";

const meta = {
  title: "ColorPicker",
  component: ColorPicker,
  tags: ["autodocs"],
  argTypes: {
    value: { control: "color", description: "Controlled color (`#RRGGBB` / `#RRGGBBAA`)." },
    defaultValue: { control: "color", description: "Initial color when uncontrolled." },
    enableAlpha: { control: "boolean", description: "Show the alpha slider and alpha (%) channel input." },
    disabled: { control: "boolean", description: "Disable all interactions." },
    theme: {
      control: "select",
      options: ["neutral", "ocean", "emerald", "amber", "rose"] satisfies ColorPickerTheme[],
      description: "Built-in border/ring accent preset.",
    },
    recentColors: { control: "object", description: "Swatches shown under the inputs." },
    onChange: { action: "change", description: "Called on every change with the formatted string." },
    onChangeEnd: { action: "changeEnd", description: "Called when an interaction commits." },
    onRecentColorsChange: { action: "recent", description: "Called with the updated recent list after a commit." },
    outputFormat: {
      control: "select",
      options: ["hex", "rgb", "hsl", "oklch", "p3"],
      description: "Format passed to `onChange` / `onChangeEnd` / hidden input.",
    },
    locale: {
      control: "inline-radio",
      options: ["en", "ko", "ja", "zh", "ar", "es", "fr", "de", "pt"] satisfies ColorPickerLocale[],
      description:
        "Built-in ARIA labels & screen-reader color descriptions (EN/KO/JA/ZH/AR/ES/FR/DE/PT; AR auto-enables RTL).",
    },
    dir: {
      control: "inline-radio",
      options: ["ltr", "rtl"] satisfies ColorPickerDirection[],
      description: 'Explicit text/layout direction override (defaults to RTL for `locale="ar"`).',
    },
    contrastAgainst: { control: "color", description: "Renders a real-time WCAG contrast badge against this color." },
    name: { control: "text", description: "Hidden form input name." },
  },
} satisfies Meta<typeof ColorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { defaultValue: "#336699" } };

export const WithAlpha: Story = { args: { defaultValue: "#FF000080", enableAlpha: true } };

export const WithRecentColors: Story = {
  args: { defaultValue: "#7CC800", recentColors: ["#7CC800", "#FF5733", "#3366FF", "#222222", "#FFFFFF"] },
};

export const Chrome: Story = {
  render: (args) => {
    const [color, setColor] = useState("#336699CC");
    return (
      <ChromeColorPicker
        value={color}
        onChange={setColor}
        enableAlpha={args.enableAlpha ?? true}
        disabled={args.disabled}
        theme={args.theme}
        locale={args.locale}
        dir={args.dir}
        contrastAgainst={args.contrastAgainst}
      />
    );
  },
};

export const Compact: Story = {
  render: (args) => {
    const [color, setColor] = useState("#3B82F6");
    return (
      <CompactColorPicker
        value={color}
        onChange={setColor}
        disabled={args.disabled}
        theme={args.theme}
        locale={args.locale}
        dir={args.dir}
      />
    );
  },
};

export const Circle: Story = {
  render: (args) => {
    const [color, setColor] = useState("#10B981");
    return (
      <CircleColorPicker
        value={color}
        onChange={setColor}
        disabled={args.disabled}
        theme={args.theme}
        locale={args.locale}
        dir={args.dir}
      />
    );
  },
};

export const Swatches: Story = {
  render: (args) => {
    const [color, setColor] = useState("#8B5CF6");
    return (
      <SwatchesColorPicker
        value={color}
        onChange={setColor}
        disabled={args.disabled}
        theme={args.theme}
        locale={args.locale}
        dir={args.dir}
      />
    );
  },
};

export const Slider: Story = {
  render: (args) => {
    const [color, setColor] = useState("#0EA5E9");
    return (
      <SliderColorPicker
        value={color}
        onChange={setColor}
        disabled={args.disabled}
        theme={args.theme}
        locale={args.locale}
        dir={args.dir}
      />
    );
  },
};

export const Popover: Story = {
  render: (args) => {
    const [color, setColor] = useState("#6366F1");
    return (
      <div className="flex flex-wrap gap-3">
        <ColorPickerPopover
          value={color}
          onChange={setColor}
          variant="chrome"
          enableAlpha
          disabled={args.disabled}
          theme={args.theme}
          locale={args.locale}
          dir={args.dir}
        />
        <ColorPickerPopover
          value={color}
          onChange={setColor}
          variant="wheel"
          enableAlpha
          disabled={args.disabled}
          theme={args.theme}
          locale={args.locale}
          dir={args.dir}
        />
        <ColorPickerPopover
          value={color}
          onChange={setColor}
          variant="circle"
          disabled={args.disabled}
          theme={args.theme}
          locale={args.locale}
          dir={args.dir}
        />
        <ColorPickerPopover
          value={color}
          onChange={setColor}
          variant="swatches"
          disabled={args.disabled}
          theme={args.theme}
          locale={args.locale}
          dir={args.dir}
        />
      </div>
    );
  },
};

export const CustomComposed: Story = {
  render: (args) => {
    const controller = useMemo(() => new ColorController("#EC4899"), []);
    const [snap, setSnap] = useState(controller.snapshot);
    useEffect(() => controller.subscribe(setSnap), [controller]);
    const resolvedDir = args.dir ?? (getLocaleDirection(args.locale) === "rtl" ? "rtl" : undefined);
    return (
      <div
        className="cp-root"
        data-theme={args.theme ?? "neutral"}
        data-disabled={args.disabled ? "true" : undefined}
        dir={resolvedDir}
      >
        <ColorArea
          hsva={snap.hsva}
          hex={snap.hex}
          disabled={args.disabled}
          locale={args.locale}
          onChange={(s, v) => controller.setSV(s, v)}
        />
        <div className="cp-row">
          <ColorSwatch color={snap.hex} circle />
          <HueSlider
            hue={snap.hsva.h}
            disabled={args.disabled}
            locale={args.locale}
            onChange={(h) => controller.setHue(h)}
          />
        </div>
        <div className="text-center font-mono text-xs">{snap.hex}</div>
      </div>
    );
  },
};

export const Controlled: Story = {
  render: (args) => {
    const [color, setColor] = useState("#7C3AED");
    const [recent, setRecent] = useState<string[]>(["#7C3AED", "#0EA5E9", "#10B981"]);
    return (
      <div className="space-y-3">
        <ColorPicker
          {...args}
          value={color}
          onChange={setColor}
          recentColors={recent}
          onRecentColorsChange={setRecent}
        />
        <p className="text-center font-mono text-sm">{color}</p>
      </div>
    );
  },
};

export const Themes: Story = {
  render: (args) => (
    <div className="flex flex-wrap justify-center gap-4">
      {(["neutral", "ocean", "emerald", "amber", "rose"] as const).map((t) => (
        <div key={t} className="space-y-1.5">
          <p className="text-center text-xs font-medium capitalize text-muted-foreground">{t}</p>
          <ColorPicker defaultValue="#336699" theme={t} locale={args.locale} dir={args.dir} />
        </div>
      ))}
    </div>
  ),
};

export const Disabled: Story = { args: { defaultValue: "#336699", enableAlpha: true, disabled: true } };

export const Wheel: Story = {
  render: (args) => {
    const [color, setColor] = useState("#3B82F6");
    return (
      <WheelColorPicker
        value={color}
        onChange={setColor}
        enableAlpha={args.enableAlpha ?? true}
        disabled={args.disabled}
        theme={args.theme}
        locale={args.locale}
        dir={args.dir}
        contrastAgainst={args.contrastAgainst ?? "#FFFFFF"}
      />
    );
  },
};

export const ColorInputField: Story = {
  render: (args) => {
    const [color, setColor] = useState("#10B981");
    return (
      <div className="space-y-3">
        <ColorInput
          value={color}
          onChange={setColor}
          name="accent"
          clearable
          copyable
          disabled={args.disabled}
          theme={args.theme}
          locale={args.locale}
          dir={args.dir}
          contrastAgainst={args.contrastAgainst ?? "#FFFFFF"}
        />
        <p className="font-mono text-xs text-muted-foreground">Form value: {color || "(empty)"}</p>
      </div>
    );
  },
};

export const ContrastChecker: Story = {
  render: (args) => {
    const [color, setColor] = useState("#1D4ED8");
    return (
      <div className="space-y-2">
        <ColorPicker
          value={color}
          onChange={setColor}
          theme={args.theme}
          locale={args.locale}
          dir={args.dir}
          contrastAgainst="#FFFFFF"
        />
        <ContrastBadge foreground={color} background="#09090B" locale={args.locale} dir={args.dir} />
      </div>
    );
  },
};

export const OklchOutput: Story = {
  render: (args) => {
    const [color, setColor] = useState("oklch(0.623 0.188 259.8)");
    return (
      <div className="space-y-3">
        <ChromeColorPicker
          value={color}
          onChange={setColor}
          outputFormat="oklch"
          defaultFormat="oklch"
          enableAlpha
          theme={args.theme}
          locale={args.locale}
          dir={args.dir}
        />
        <p className="text-center font-mono text-xs">{color}</p>
      </div>
    );
  },
};

export const KoreanLocale: Story = {
  render: () => {
    const [color, setColor] = useState("#6366F1");
    return <WheelColorPicker value={color} onChange={setColor} locale="ko" enableAlpha contrastAgainst="#FFFFFF" />;
  },
};

export const JapaneseLocale: Story = {
  render: () => {
    const [color, setColor] = useState("#E11D48");
    return <ColorPicker value={color} onChange={setColor} locale="ja" enableAlpha contrastAgainst="#FFFFFF" />;
  },
};

export const ChineseLocale: Story = {
  render: () => {
    const [color, setColor] = useState("#0EA5E9");
    return (
      <ColorInput
        value={color}
        onChange={setColor}
        locale="zh"
        enableAlpha
        clearable
        copyable
        contrastAgainst="#FFFFFF"
      />
    );
  },
};

export const ArabicRtlLocale: Story = {
  render: () => {
    const [color, setColor] = useState("#10B981CC");
    return <ChromeColorPicker value={color} onChange={setColor} locale="ar" enableAlpha contrastAgainst="#FFFFFF" />;
  },
};

export const RtlPopoverAndInput: Story = {
  render: () => {
    const [color, setColor] = useState("#0F766E");
    return (
      <div className="flex flex-col items-end gap-4">
        <ColorInput
          value={color}
          onChange={setColor}
          locale="ar"
          enableAlpha
          clearable
          copyable
          contrastAgainst="#FFFFFF"
        />
        <div className="flex flex-wrap gap-3">
          <ColorPickerPopover value={color} onChange={setColor} locale="ar" variant="chrome" enableAlpha />
          <ColorPickerPopover value={color} onChange={setColor} locale="ar" dir="ltr" variant="wheel" enableAlpha />
        </div>
      </div>
    );
  },
};

const GRADIENT_PRESETS = [
  { label: "Linear", css: "linear-gradient(90deg, #336699 0%, #7C3AED 50%, #10B981 100%)" },
  { label: "Radial", css: "radial-gradient(circle, #F59E0B 0%, #EC4899 55%, #3B82F6 100%)" },
  { label: "Conic", css: "conic-gradient(from 0deg, #EF4444 0%, #F59E0B 25%, #10B981 50%, #3B82F6 75%, #EF4444 100%)" },
] as const;

export const Gradient: Story = {
  render: (args) => {
    const [gradient, setGradient] = useState<string>(GRADIENT_PRESETS[0].css);
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {GRADIENT_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="rounded border px-2.5 py-1 text-xs font-medium hover:bg-muted"
              onClick={() => setGradient(preset.css)}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <GradientColorPicker
          value={gradient}
          onChange={setGradient}
          enableAlpha={args.enableAlpha ?? true}
          disabled={args.disabled}
          theme={args.theme}
          locale={args.locale}
          dir={args.dir}
        />
        <p className="max-w-sm break-all font-mono text-xs text-muted-foreground">{gradient}</p>
      </div>
    );
  },
};

const COMPOUND_CHANNELS = ["hue", "alpha", "lightness", "chroma", "red", "green", "blue"] as const;

export const CompoundUnstyled: Story = {
  render: (args) => {
    const [styledColor, setStyledColor] = useState("#6366F1CC");
    const [headlessColor, setHeadlessColor] = useState("#10B981CC");
    return (
      <div className="flex flex-wrap items-start gap-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Styled Compound Root</p>
          <ColorPickerRoot
            value={styledColor}
            onChange={setStyledColor}
            enableAlpha
            disabled={args.disabled}
            theme={args.theme}
            locale={args.locale}
            dir={args.dir}
          >
            <div className="space-y-2">
              {COMPOUND_CHANNELS.map((channel) => (
                <div key={channel} className="block space-y-1 text-xs">
                  <span className="capitalize text-muted-foreground">{channel}</span>
                  <ColorPickerChannelSlider channel={channel} />
                </div>
              ))}
              <div className="text-center font-mono text-xs">{styledColor}</div>
            </div>
          </ColorPickerRoot>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Headless (unstyled)</p>
          <ColorPickerRoot
            value={headlessColor}
            onChange={setHeadlessColor}
            enableAlpha
            unstyled
            disabled={args.disabled}
            theme={args.theme}
            locale={args.locale}
            dir={args.dir}
            className="w-64 space-y-2 rounded-lg border border-dashed p-3"
          >
            <div className="flex items-center gap-2">
              <span className="h-5 w-5 rounded border" style={{ backgroundColor: headlessColor }} />
              <span className="font-mono text-xs">{headlessColor}</span>
            </div>
            {COMPOUND_CHANNELS.map((channel) => (
              <div key={channel} className="flex items-center justify-between gap-2 text-xs">
                <span className="w-16 capitalize text-muted-foreground">{channel}</span>
                <ColorPickerChannelSlider channel={channel} className="w-full accent-slate-700" />
              </div>
            ))}
          </ColorPickerRoot>
        </div>
      </div>
    );
  },
};

export const ContrastTools: Story = {
  render: (args) => {
    const [color, setColor] = useState("#60A5FA");
    const controller = useMemo(() => new ColorController("#60A5FA"), []);
    const [snap, setSnap] = useState(controller.snapshot);
    useEffect(() => controller.subscribe(setSnap), [controller]);
    useEffect(() => {
      if (color.toUpperCase() !== controller.snapshot.hex.toUpperCase()) controller.setColor(color);
    }, [color, controller]);

    return (
      <div className="flex flex-wrap items-start gap-6">
        <div className="space-y-3">
          <ColorPicker
            value={color}
            onChange={setColor}
            compareColor="#336699"
            contrastAgainst="#FFFFFF"
            showContrastCurve
            contrastAlgorithm="apca"
            theme={args.theme}
            locale={args.locale}
            dir={args.dir}
          />
          <div className="flex flex-wrap gap-2">
            <ContrastBadge
              foreground={color}
              background="#FFFFFF"
              algorithm="wcag"
              locale={args.locale}
              dir={args.dir}
              onAutoFix={setColor}
            />
            <ContrastBadge
              foreground={color}
              background="#FFFFFF"
              algorithm="apca"
              locale={args.locale}
              dir={args.dir}
              onAutoFix={setColor}
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">ColorArea AA/AAA contours vs #FFFFFF</p>
          <div className="cp-root" data-theme={args.theme ?? "neutral"}>
            <ColorArea
              hsva={snap.hsva}
              hex={snap.hex}
              contrastAgainst="#FFFFFF"
              showContrastCurve
              disabled={args.disabled}
              locale={args.locale}
              onChange={(s, v) => {
                controller.setSV(s, v);
                setColor(controller.snapshot.hex);
              }}
            />
          </div>
        </div>
      </div>
    );
  },
};

export const EuropeanLocales: Story = {
  render: () => {
    const [es, setEs] = useState("#DC2626");
    const [fr, setFr] = useState("#2563EB");
    const [de, setDe] = useState("#16A34A");
    const [pt, setPt] = useState("#D97706");
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          { locale: "es" as const, label: "Español (es)", value: es, setValue: setEs },
          { locale: "fr" as const, label: "Français (fr)", value: fr, setValue: setFr },
          { locale: "de" as const, label: "Deutsch (de)", value: de, setValue: setDe },
          { locale: "pt" as const, label: "Português (pt)", value: pt, setValue: setPt },
        ].map((item) => (
          <div key={item.locale} className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
            <ColorPicker
              value={item.value}
              onChange={item.setValue}
              locale={item.locale}
              enableAlpha
              contrastAgainst="#FFFFFF"
            />
          </div>
        ))}
      </div>
    );
  },
};
