import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "apps/site/public/r");
const checkOnly = process.argv.includes("--check");

const corePkg = JSON.parse(fs.readFileSync(path.join(ROOT, "packages/core/package.json"), "utf8"));
const version = corePkg.version;

const reactWrapper = `import "@blueheartsworkshop/color-picker-react/styles.css";

export {
  AlphaSlider,
  ChromeColorPicker,
  CircleColorPicker,
  ColorArea,
  ColorFormatInput,
  ColorInput,
  ColorPicker,
  ColorPickerChannelSlider,
  ColorPickerPopover,
  ColorPickerRoot,
  ColorSwatch,
  ColorWheel,
  CompactColorPicker,
  ContrastBadge,
  GradientColorPicker,
  HueSlider,
  SliderColorPicker,
  SwatchesColorPicker,
  SwatchGrid,
  useColorPickerContext,
  WheelColorPicker,
} from "@blueheartsworkshop/color-picker-react";
export type {
  ChromeColorPickerProps,
  CircleColorPickerProps,
  ColorFormat,
  ColorInputProps,
  ColorPickerChannelSliderProps,
  ColorPickerContextValue,
  ColorPickerLabels,
  ColorPickerLocale,
  ColorPickerPopoverProps,
  ColorPickerProps,
  ColorPickerRootProps,
  ColorPickerTheme,
  ColorPickerVariant,
  ColorSnapshot,
  CompactColorPickerProps,
  ContrastBadgeProps,
  ContrastLevel,
  ContrastReport,
  GradientColorPickerProps,
  Oklcha,
  SliderColorPickerProps,
  SwatchesColorPickerProps,
  WheelColorPickerProps,
} from "@blueheartsworkshop/color-picker-react";
`;

const vueWrapper = `import "@blueheartsworkshop/color-picker-vue/styles.css";

export {
  AlphaSlider,
  ChromeColorPicker,
  CircleColorPicker,
  ColorArea,
  ColorFormatInput,
  ColorInput,
  COLOR_PICKER_CONTEXT_KEY,
  ColorPicker,
  ColorPickerChannelSlider,
  ColorPickerPopover,
  ColorPickerRoot,
  ColorSwatch,
  ColorWheel,
  CompactColorPicker,
  ContrastBadge,
  GradientColorPicker,
  HueSlider,
  SliderColorPicker,
  SwatchesColorPicker,
  SwatchGrid,
  useColorPickerContext,
  WheelColorPicker,
} from "@blueheartsworkshop/color-picker-vue";
export type {
  ColorPickerChannel,
  ColorPickerChannelSliderProps,
  ColorPickerContext,
  ColorPickerRootProps,
  GradientColorPickerProps,
} from "@blueheartsworkshop/color-picker-vue";
export * from "@blueheartsworkshop/color-picker-core";
`;

const svelteWrapper = `import "@blueheartsworkshop/color-picker-svelte/styles.css";

export {
  AlphaSlider,
  ChromeColorPicker,
  CircleColorPicker,
  ColorArea,
  ColorFormatInput,
  ColorInput,
  COLOR_PICKER_CONTEXT_KEY,
  ColorPicker,
  ColorPickerChannelSlider,
  ColorPickerPopover,
  ColorPickerRoot,
  ColorSwatch,
  ColorWheel,
  CompactColorPicker,
  ContrastBadge,
  getColorPickerContext,
  GradientColorPicker,
  HueSlider,
  SliderColorPicker,
  SwatchesColorPicker,
  SwatchGrid,
  WheelColorPicker,
} from "@blueheartsworkshop/color-picker-svelte";
export type {
  ColorPickerContext,
  ColorPickerContextOptions,
} from "@blueheartsworkshop/color-picker-svelte";
export * from "@blueheartsworkshop/color-picker-core";
`;

const items = [
  {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: "color-picker",
    type: "registry:ui",
    title: "Color Picker (React)",
    description: `Accessible shadcn-ready color picker suite with OKLCH, Wide-Gamut P3, Gradient, Wheel, ColorInput, Popover, APCA/WCAG ContrastBadge, and 9-locale EN/KO/JA/ZH/AR/ES/FR/DE/PT i18n with RTL (v${version}).`,
    dependencies: [`@blueheartsworkshop/color-picker-react@^${version}`],
    files: [
      {
        path: "components/ui/color-picker.tsx",
        type: "registry:ui",
        content: reactWrapper,
      },
    ],
  },
  {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: "color-picker-vue",
    type: "registry:ui",
    title: "Color Picker (Vue 3)",
    description: `Accessible Vue 3 color picker suite with OKLCH, Wide-Gamut P3, Gradient, Wheel, ColorInput, Popover, APCA/WCAG ContrastBadge, and 9-locale EN/KO/JA/ZH/AR/ES/FR/DE/PT i18n with RTL (v${version}).`,
    dependencies: [`@blueheartsworkshop/color-picker-vue@^${version}`],
    files: [
      {
        path: "components/ui/color-picker-vue.ts",
        type: "registry:ui",
        content: vueWrapper,
      },
    ],
  },
  {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: "color-picker-svelte",
    type: "registry:ui",
    title: "Color Picker (Svelte)",
    description: `Accessible Svelte color picker suite with OKLCH, Wide-Gamut P3, Gradient, Wheel, ColorInput, Popover, APCA/WCAG ContrastBadge, and 9-locale EN/KO/JA/ZH/AR/ES/FR/DE/PT i18n with RTL (v${version}).`,
    dependencies: [`@blueheartsworkshop/color-picker-svelte@^${version}`],
    files: [
      {
        path: "components/ui/color-picker-svelte.ts",
        type: "registry:ui",
        content: svelteWrapper,
      },
    ],
  },
];

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "blueheartsworkshop-color-picker",
  homepage: "https://blueheartsworkshop.github.io/color-picker/",
  items: items.map(({ name, type, title, description, dependencies, files }) => ({
    name,
    type,
    title,
    description,
    dependencies,
    files: files.map((f) => ({ path: f.path, type: f.type })),
  })),
};

const formatJson = (obj) => `${JSON.stringify(obj, null, 2).replace(/\[\n\s+("[^"]+")\n\s+\]/g, "[$1]")}\n`;

const outputs = new Map([
  ["registry.json", formatJson(registry)],
  ...items.map((item) => [`${item.name}.json`, formatJson(item)]),
]);

if (checkOnly) {
  let stale = false;
  for (const [name, expected] of outputs) {
    const filePath = path.join(OUT_DIR, name);
    if (!fs.existsSync(filePath)) {
      console.error(`Missing registry file: ${path.relative(ROOT, filePath)}`);
      stale = true;
      continue;
    }
    const actual = fs.readFileSync(filePath, "utf8");
    if (actual !== expected) {
      console.error(`Stale registry file: ${path.relative(ROOT, filePath)}`);
      stale = true;
    }
  }
  if (stale) {
    console.error("Run `pnpm build:registry` to regenerate registry files.");
    process.exit(1);
  }
  console.log(`Registry check passed (${outputs.size} files at v${version}).`);
} else {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const [name, content] of outputs) {
    fs.writeFileSync(path.join(OUT_DIR, name), content, "utf8");
  }
  console.log(`Generated ${outputs.size} registry files in ${path.relative(ROOT, OUT_DIR)} (v${version}).`);
}
