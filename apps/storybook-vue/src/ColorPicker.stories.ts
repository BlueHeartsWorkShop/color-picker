import {
  ChromeColorPicker,
  CircleColorPicker,
  ColorArea,
  ColorController,
  ColorInput,
  ColorPicker,
  ColorPickerChannelSlider,
  type ColorPickerLocale,
  ColorPickerPopover,
  ColorPickerRoot,
  ColorSwatch,
  CompactColorPicker,
  ContrastBadge,
  GradientColorPicker,
  getLocaleDirection,
  HueSlider,
  SliderColorPicker,
  SwatchesColorPicker,
  WheelColorPicker,
} from "@blueheartsworkshop/color-picker-vue";
import type { Meta, StoryObj } from "@storybook/vue3-vite";
import "@blueheartsworkshop/color-picker-core/styles.css";
import { onBeforeUnmount, ref, watch } from "vue";

const meta: Meta = {
  title: "ColorPicker",
  component: ColorPicker as never,
  tags: ["autodocs"],
  argTypes: {
    modelValue: { control: "color", description: "`v-model` color (`#RRGGBB` / `#RRGGBBAA`)." },
    enableAlpha: { control: "boolean", description: "Show the alpha slider and alpha (%) channel input." },
    disabled: { control: "boolean", description: "Disable all interactions." },
    theme: {
      control: "select",
      options: ["neutral", "ocean", "emerald", "amber", "rose"],
      description: "Built-in border/ring accent preset.",
    },
    recentColors: { control: "object", description: "Swatches shown under the inputs (`v-model:recent-colors`)." },
    outputFormat: {
      control: "select",
      options: ["hex", "rgb", "hsl", "oklch", "p3"],
      description: "Format passed to `v-model` updates and hidden input.",
    },
    locale: {
      control: "inline-radio",
      options: ["en", "ko", "ja", "zh", "ar", "es", "fr", "de", "pt"],
      description:
        "Built-in ARIA labels & screen-reader color descriptions (EN/KO/JA/ZH/AR/ES/FR/DE/PT; AR auto-enables RTL).",
    },
    dir: {
      control: "inline-radio",
      options: ["ltr", "rtl"],
      description: 'Explicit text/layout direction override (defaults to RTL for `locale="ar"`).',
    },
    contrastAgainst: { control: "color", description: "Renders a real-time WCAG contrast badge against this color." },
    name: { control: "text", description: "Hidden form input name." },
  },
};

export default meta;
type Story = StoryObj;

const stateful = (initial: string) => (args: Record<string, unknown>) => ({
  components: { ColorPicker },
  setup() {
    const modelValue = () => (typeof args.modelValue === "string" ? args.modelValue : initial);
    const color = ref(modelValue());
    watch(modelValue, (next) => {
      color.value = next;
    });
    const recent = ref<string[]>((args.recentColors as string[]) ?? []);
    return { args, color, recent };
  },
  template: `<div class="space-y-3">
    <ColorPicker v-bind="args" v-model="color" v-model:recent-colors="recent" />
    <p class="text-center font-mono text-sm">{{ color }}</p>
  </div>`,
});

export const Default: Story = { args: { modelValue: "#336699" }, render: stateful("#336699") };
export const WithAlpha: Story = { args: { modelValue: "#FF000080", enableAlpha: true }, render: stateful("#FF000080") };
export const WithRecentColors: Story = {
  args: { recentColors: ["#7CC800", "#FF5733", "#3366FF", "#222222", "#FFFFFF"] },
  render: stateful("#7CC800"),
};
export const Chrome: Story = {
  render: (args) => ({
    components: { ChromeColorPicker },
    setup: () => ({ args, color: ref("#336699CC") }),
    template: `<ChromeColorPicker v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" :disabled="args.disabled" :contrast-against="args.contrastAgainst" enable-alpha />`,
  }),
};
export const Compact: Story = {
  render: (args) => ({
    components: { CompactColorPicker },
    setup: () => ({ args, color: ref("#3B82F6") }),
    template: `<CompactColorPicker v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" :disabled="args.disabled" />`,
  }),
};
export const Circle: Story = {
  render: (args) => ({
    components: { CircleColorPicker },
    setup: () => ({ args, color: ref("#10B981") }),
    template: `<CircleColorPicker v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" :disabled="args.disabled" />`,
  }),
};
export const Swatches: Story = {
  render: (args) => ({
    components: { SwatchesColorPicker },
    setup: () => ({ args, color: ref("#8B5CF6") }),
    template: `<SwatchesColorPicker v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" :disabled="args.disabled" />`,
  }),
};
export const Slider: Story = {
  render: (args) => ({
    components: { SliderColorPicker },
    setup: () => ({ args, color: ref("#0EA5E9") }),
    template: `<SliderColorPicker v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" :disabled="args.disabled" />`,
  }),
};
export const Popover: Story = {
  render: (args) => ({
    components: { ColorPickerPopover },
    setup: () => ({ args, color: ref("#6366F1") }),
    template: `<div class="flex flex-wrap gap-3">
      <ColorPickerPopover v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" :disabled="args.disabled" variant="chrome" enable-alpha />
      <ColorPickerPopover v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" :disabled="args.disabled" variant="wheel" enable-alpha />
      <ColorPickerPopover v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" :disabled="args.disabled" variant="circle" />
      <ColorPickerPopover v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" :disabled="args.disabled" variant="swatches" />
    </div>`,
  }),
};
export const CustomComposed: Story = {
  render: (args: Record<string, unknown>) => ({
    components: { ColorArea, ColorSwatch, HueSlider },
    setup() {
      const controller = new ColorController("#EC4899");
      const snap = ref(controller.snapshot);
      const off = controller.subscribe((s) => {
        snap.value = s;
      });
      onBeforeUnmount(off);
      const resolvedDir =
        args.dir ?? (getLocaleDirection(args.locale as ColorPickerLocale | undefined) === "rtl" ? "rtl" : undefined);
      return { args, snap, controller, resolvedDir };
    },
    template: `<div class="cp-root" :data-theme="args.theme ?? 'neutral'" :data-disabled="args.disabled ? 'true' : undefined" :dir="resolvedDir">
      <ColorArea :hsva="snap.hsva" :hex="snap.hex" :locale="args.locale" :disabled="args.disabled" @change="(s, v) => controller.setSV(s, v)" />
      <div class="cp-row">
        <ColorSwatch :color="snap.hex" circle />
        <HueSlider :hue="snap.hsva.h" :locale="args.locale" :disabled="args.disabled" @change="(h) => controller.setHue(h)" />
      </div>
      <div class="text-center font-mono text-xs">{{ snap.hex }}</div>
    </div>`,
  }),
};
export const Controlled: Story = {
  args: { recentColors: ["#7C3AED", "#0EA5E9", "#10B981"] },
  render: stateful("#7C3AED"),
};
export const Themes: Story = {
  render: (args) => ({
    components: { ColorPicker },
    setup() {
      return { args, themes: ["neutral", "ocean", "emerald", "amber", "rose"] as const };
    },
    template: `<div class="flex flex-wrap justify-center gap-4">
      <div v-for="t in themes" :key="t" class="space-y-1.5">
        <p class="text-center text-xs font-medium capitalize text-muted-foreground">{{ t }}</p>
        <ColorPicker default-value="#336699" :theme="t" :locale="args.locale" :dir="args.dir" />
      </div>
    </div>`,
  }),
};
export const Disabled: Story = { args: { modelValue: "#336699", enableAlpha: true, disabled: true } };

export const Wheel: Story = {
  render: (args) => ({
    components: { WheelColorPicker },
    setup: () => ({ args, color: ref("#3B82F6") }),
    template: `<WheelColorPicker v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" :disabled="args.disabled" enable-alpha contrast-against="#FFFFFF" />`,
  }),
};

export const ColorInputField: Story = {
  render: (args) => ({
    components: { ColorInput },
    setup: () => ({ args, color: ref("#10B981") }),
    template: `<div class="space-y-3">
      <ColorInput v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" :disabled="args.disabled" name="accent" clearable copyable contrast-against="#FFFFFF" />
      <p class="font-mono text-xs text-muted-foreground">Form value: {{ color || "(empty)" }}</p>
    </div>`,
  }),
};

export const ContrastChecker: Story = {
  render: (args) => ({
    components: { ColorPicker, ContrastBadge },
    setup: () => ({ args, color: ref("#1D4ED8") }),
    template: `<div class="space-y-2">
      <ColorPicker v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" contrast-against="#FFFFFF" />
      <ContrastBadge :foreground="color" background="#09090B" :locale="args.locale" :dir="args.dir" />
    </div>`,
  }),
};

export const OklchOutput: Story = {
  render: (args) => ({
    components: { ChromeColorPicker },
    setup: () => ({ args, color: ref("oklch(0.623 0.188 259.8)") }),
    template: `<div class="space-y-3">
      <ChromeColorPicker v-model="color" :locale="args.locale" :dir="args.dir" :theme="args.theme" output-format="oklch" default-format="oklch" enable-alpha />
      <p class="text-center font-mono text-xs">{{ color }}</p>
    </div>`,
  }),
};

export const KoreanLocale: Story = {
  render: () => ({
    components: { WheelColorPicker },
    setup: () => ({ color: ref("#6366F1") }),
    template: `<WheelColorPicker v-model="color" locale="ko" enable-alpha contrast-against="#FFFFFF" />`,
  }),
};

export const JapaneseLocale: Story = {
  render: () => ({
    components: { ColorPicker },
    setup: () => ({ color: ref("#E11D48") }),
    template: `<ColorPicker v-model="color" locale="ja" enable-alpha contrast-against="#FFFFFF" />`,
  }),
};

export const ChineseLocale: Story = {
  render: () => ({
    components: { ColorInput },
    setup: () => ({ color: ref("#0EA5E9") }),
    template: `<ColorInput v-model="color" locale="zh" enable-alpha clearable copyable contrast-against="#FFFFFF" />`,
  }),
};

export const ArabicRtlLocale: Story = {
  render: () => ({
    components: { ChromeColorPicker },
    setup: () => ({ color: ref("#10B981CC") }),
    template: `<ChromeColorPicker v-model="color" locale="ar" enable-alpha contrast-against="#FFFFFF" />`,
  }),
};

export const RtlPopoverAndInput: Story = {
  render: () => ({
    components: { ColorInput, ColorPickerPopover },
    setup: () => ({ color: ref("#0F766E") }),
    template: `<div class="flex flex-col items-end gap-4">
      <ColorInput v-model="color" locale="ar" enable-alpha clearable copyable contrast-against="#FFFFFF" />
      <div class="flex flex-wrap gap-3">
        <ColorPickerPopover v-model="color" locale="ar" variant="chrome" enable-alpha />
        <ColorPickerPopover v-model="color" locale="ar" dir="ltr" variant="wheel" enable-alpha />
      </div>
    </div>`,
  }),
};

const GRADIENT_PRESETS = [
  { label: "Linear", css: "linear-gradient(90deg, #336699 0%, #7C3AED 50%, #10B981 100%)" },
  { label: "Radial", css: "radial-gradient(circle, #F59E0B 0%, #EC4899 55%, #3B82F6 100%)" },
  { label: "Conic", css: "conic-gradient(from 0deg, #EF4444 0%, #F59E0B 25%, #10B981 50%, #3B82F6 75%, #EF4444 100%)" },
] as const;

export const Gradient: Story = {
  render: (args) => ({
    components: { GradientColorPicker },
    setup: () => ({ args, presets: GRADIENT_PRESETS, gradient: ref<string>(GRADIENT_PRESETS[0].css) }),
    template: `<div class="space-y-3">
      <div class="flex flex-wrap gap-2">
        <button
          v-for="preset in presets"
          :key="preset.label"
          type="button"
          class="rounded border px-2.5 py-1 text-xs font-medium hover:bg-muted"
          @click="gradient = preset.css"
        >
          {{ preset.label }}
        </button>
      </div>
      <GradientColorPicker
        v-model="gradient"
        :enable-alpha="args.enableAlpha ?? true"
        :disabled="args.disabled"
        :theme="args.theme"
        :locale="args.locale"
        :dir="args.dir"
      />
      <p class="max-w-sm break-all font-mono text-xs text-muted-foreground">{{ gradient }}</p>
    </div>`,
  }),
};

const COMPOUND_CHANNELS = ["hue", "alpha", "lightness", "chroma", "red", "green", "blue"] as const;

export const CompoundUnstyled: Story = {
  render: (args) => ({
    components: { ColorPickerRoot, ColorPickerChannelSlider },
    setup: () => ({
      args,
      channels: COMPOUND_CHANNELS,
      styledColor: ref("#6366F1CC"),
      headlessColor: ref("#10B981CC"),
    }),
    template: `<div class="flex flex-wrap items-start gap-6">
      <div class="space-y-2">
        <p class="text-xs font-medium text-muted-foreground">Styled Compound Root</p>
        <ColorPickerRoot
          v-model="styledColor"
          enable-alpha
          :disabled="args.disabled"
          :theme="args.theme"
          :locale="args.locale"
          :dir="args.dir"
          v-slot="{ snapshot }"
        >
          <div class="space-y-2">
            <div v-for="channel in channels" :key="channel" class="block space-y-1 text-xs">
              <span class="capitalize text-muted-foreground">{{ channel }}</span>
              <ColorPickerChannelSlider :channel="channel" />
            </div>
            <div class="text-center font-mono text-xs">{{ snapshot.hex }}</div>
          </div>
        </ColorPickerRoot>
      </div>

      <div class="space-y-2">
        <p class="text-xs font-medium text-muted-foreground">Headless (unstyled)</p>
        <ColorPickerRoot
          v-model="headlessColor"
          enable-alpha
          :unstyled="true"
          :disabled="args.disabled"
          :theme="args.theme"
          :locale="args.locale"
          :dir="args.dir"
          class="w-64 space-y-2 rounded-lg border border-dashed p-3"
          v-slot="{ snapshot }"
        >
          <div class="flex items-center gap-2">
            <span class="h-5 w-5 rounded border" :style="{ backgroundColor: headlessColor }" />
            <span class="font-mono text-xs">{{ snapshot.hex }}</span>
          </div>
          <div v-for="channel in channels" :key="channel" class="flex items-center justify-between gap-2 text-xs">
            <span class="w-16 capitalize text-muted-foreground">{{ channel }}</span>
            <ColorPickerChannelSlider :channel="channel" class="w-full accent-slate-700" />
          </div>
        </ColorPickerRoot>
      </div>
    </div>`,
  }),
};

export const ContrastTools: Story = {
  render: (args) => ({
    components: { ColorArea, ColorPicker, ContrastBadge },
    setup() {
      const color = ref("#60A5FA");
      const controller = new ColorController("#60A5FA");
      const snap = ref(controller.snapshot);
      const off = controller.subscribe((s) => {
        snap.value = s;
      });
      onBeforeUnmount(off);
      watch(color, (next) => {
        if (next.toUpperCase() !== controller.snapshot.hex.toUpperCase()) controller.setColor(next);
      });
      const onAreaChange = (s: number, v: number) => {
        controller.setSV(s, v);
        color.value = controller.snapshot.hex;
      };
      const onAutoFix = (hex: string) => {
        color.value = hex;
      };
      return { args, color, snap, onAreaChange, onAutoFix };
    },
    template: `<div class="flex flex-wrap items-start gap-6">
      <div class="space-y-3">
        <ColorPicker
          v-model="color"
          compare-color="#336699"
          contrast-against="#FFFFFF"
          show-contrast-curve
          contrast-algorithm="apca"
          :theme="args.theme"
          :locale="args.locale"
          :dir="args.dir"
        />
        <div class="flex flex-wrap gap-2">
          <ContrastBadge
            :foreground="color"
            background="#FFFFFF"
            algorithm="wcag"
            :locale="args.locale"
            :dir="args.dir"
            auto-fix
            @auto-fix="onAutoFix"
          />
          <ContrastBadge
            :foreground="color"
            background="#FFFFFF"
            algorithm="apca"
            :locale="args.locale"
            :dir="args.dir"
            auto-fix
            @auto-fix="onAutoFix"
          />
        </div>
      </div>

      <div class="space-y-2">
        <p class="text-xs font-medium text-muted-foreground">ColorArea AA/AAA contours vs #FFFFFF</p>
        <div class="cp-root" :data-theme="args.theme ?? 'neutral'">
          <ColorArea
            :hsva="snap.hsva"
            :hex="snap.hex"
            contrast-against="#FFFFFF"
            show-contrast-curve
            :disabled="args.disabled"
            :locale="args.locale"
            @change="onAreaChange"
          />
        </div>
      </div>
    </div>`,
  }),
};

export const EuropeanLocales: Story = {
  render: () => ({
    components: { ColorPicker },
    setup: () => ({
      es: ref("#DC2626"),
      fr: ref("#2563EB"),
      de: ref("#16A34A"),
      pt: ref("#D97706"),
    }),
    template: `<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div class="space-y-1.5">
        <p class="text-xs font-medium text-muted-foreground">Español (es)</p>
        <ColorPicker v-model="es" locale="es" enable-alpha contrast-against="#FFFFFF" />
      </div>
      <div class="space-y-1.5">
        <p class="text-xs font-medium text-muted-foreground">Français (fr)</p>
        <ColorPicker v-model="fr" locale="fr" enable-alpha contrast-against="#FFFFFF" />
      </div>
      <div class="space-y-1.5">
        <p class="text-xs font-medium text-muted-foreground">Deutsch (de)</p>
        <ColorPicker v-model="de" locale="de" enable-alpha contrast-against="#FFFFFF" />
      </div>
      <div class="space-y-1.5">
        <p class="text-xs font-medium text-muted-foreground">Português (pt)</p>
        <ColorPicker v-model="pt" locale="pt" enable-alpha contrast-against="#FFFFFF" />
      </div>
    </div>`,
  }),
};
