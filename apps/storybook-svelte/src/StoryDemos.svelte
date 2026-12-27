<script lang="ts">
import {
  ChromeColorPicker,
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
  ContrastBadge,
  GradientColorPicker,
  getLocaleDirection,
  HueSlider,
} from "@blueheartsworkshop/color-picker-svelte";
import { type Component, onDestroy } from "svelte";

export let mode:
  | "popover"
  | "custom"
  | "controlled"
  | "themes"
  | "contrast"
  | "oklch"
  | "color-input"
  | "rtl-popover-input"
  | "gradient"
  | "compound"
  | "contrast-tools"
  | "european-locales";
export let locale: ColorPickerLocale = "en";
export let dir: ColorPickerDirection | undefined = undefined;
export let theme: ColorPickerTheme = "neutral";
export let disabled = false;
export let recentColors: string[] = [];

$: resolvedDir = dir ?? (getLocaleDirection(locale) === "rtl" ? "rtl" : undefined);

const initialColor =
  mode === "oklch"
    ? "oklch(0.623 0.188 259.8)"
    : mode === "color-input"
      ? "#10B981"
      : mode === "contrast"
        ? "#1D4ED8"
        : mode === "contrast-tools"
          ? "#60A5FA"
          : mode === "rtl-popover-input"
            ? "#0F766E"
            : "#6366F1";

let color = initialColor;
let styledColor = "#6366F1CC";
let headlessColor = "#10B981CC";
let esColor = "#DC2626";
let frColor = "#2563EB";
let deColor = "#16A34A";
let ptColor = "#D97706";

// Work around Svelte 5 svelte-check emitting a `children` prop for Svelte 4 packaged `<slot>` components.
type RootProps = NonNullable<ConstructorParameters<typeof ColorPickerRoot>[0]["props"]> & {
  children?: unknown;
};
const CompoundRoot = ColorPickerRoot as unknown as Component<RootProps, Record<string, never>, "value">;

const gradientPresets = [
  { label: "Linear", css: "linear-gradient(90deg, #336699 0%, #7C3AED 50%, #10B981 100%)" },
  { label: "Radial", css: "radial-gradient(circle, #F59E0B 0%, #EC4899 55%, #3B82F6 100%)" },
  { label: "Conic", css: "conic-gradient(from 0deg, #EF4444 0%, #F59E0B 25%, #10B981 50%, #3B82F6 75%, #EF4444 100%)" },
] as const;
let gradient: string = gradientPresets[0].css;

const channels = ["hue", "alpha", "lightness", "chroma", "red", "green", "blue"] as const;
const themes = ["neutral", "ocean", "emerald", "amber", "rose"] as const;

const controller = new ColorController(mode === "contrast-tools" ? "#60A5FA" : "#EC4899");
let snap = controller.snapshot;
const off = controller.subscribe((s) => {
  snap = s;
});
onDestroy(off);

$: if (mode === "contrast-tools" && color.toUpperCase() !== controller.snapshot.hex.toUpperCase()) {
  controller.setColor(color);
}

function onAreaChange(e: CustomEvent<{ s: number; v: number }>) {
  controller.setSV(e.detail.s, e.detail.v);
  if (mode === "contrast-tools") color = controller.snapshot.hex;
}

function onHueChange(e: CustomEvent<number>) {
  controller.setHue(e.detail);
}

function onAutoFix(hex: string) {
  color = hex;
}
</script>

{#if mode === "popover"}
  <div class="flex flex-wrap gap-3">
    <ColorPickerPopover bind:value={color} {locale} {dir} {theme} {disabled} variant="chrome" enableAlpha />
    <ColorPickerPopover bind:value={color} {locale} {dir} {theme} {disabled} variant="wheel" enableAlpha />
    <ColorPickerPopover bind:value={color} {locale} {dir} {theme} {disabled} variant="circle" />
    <ColorPickerPopover bind:value={color} {locale} {dir} {theme} {disabled} variant="swatches" />
  </div>
{:else if mode === "custom"}
  <div class="cp-root" data-theme={theme} data-disabled={disabled ? "true" : undefined} dir={resolvedDir}>
    <ColorArea hsva={snap.hsva} hex={snap.hex} {locale} {disabled} on:change={onAreaChange} />
    <div class="cp-row">
      <ColorSwatch color={snap.hex} circle />
      <HueSlider hue={snap.hsva.h} {locale} {disabled} on:change={onHueChange} />
    </div>
    <div class="text-center font-mono text-xs">{snap.hex}</div>
  </div>
{:else if mode === "controlled"}
  <div class="space-y-3">
    <ColorPicker bind:value={color} bind:recentColors {locale} {dir} {theme} {disabled} />
    <p class="text-center font-mono text-sm">{color}</p>
  </div>
{:else if mode === "themes"}
  <div class="flex flex-wrap justify-center gap-4">
    {#each themes as t}
      <div class="space-y-1.5">
        <p class="text-center text-xs font-medium capitalize text-muted-foreground">{t}</p>
        <ColorPicker value="#336699" theme={t} {locale} {dir} />
      </div>
    {/each}
  </div>
{:else if mode === "contrast"}
  <div class="space-y-2">
    <ColorPicker bind:value={color} {locale} {dir} {theme} contrastAgainst="#FFFFFF" />
    <ContrastBadge foreground={color} background="#09090B" {locale} {dir} />
  </div>
{:else if mode === "oklch"}
  <div class="space-y-3">
    <ChromeColorPicker bind:value={color} {locale} {dir} {theme} outputFormat="oklch" defaultFormat="oklch" enableAlpha />
    <p class="text-center font-mono text-xs">{color}</p>
  </div>
{:else if mode === "color-input"}
  <div class="space-y-3">
    <ColorInput bind:value={color} {locale} {dir} {theme} {disabled} name="accent" clearable copyable contrastAgainst="#FFFFFF" />
    <p class="font-mono text-xs text-muted-foreground">Form value: {color || "(empty)"}</p>
  </div>
{:else if mode === "rtl-popover-input"}
  <div class="flex flex-col items-end gap-4">
    <ColorInput bind:value={color} locale="ar" enableAlpha clearable copyable contrastAgainst="#FFFFFF" />
    <div class="flex flex-wrap gap-3">
      <ColorPickerPopover bind:value={color} locale="ar" variant="chrome" enableAlpha />
      <ColorPickerPopover bind:value={color} locale="ar" dir="ltr" variant="wheel" enableAlpha />
    </div>
  </div>
{:else if mode === "gradient"}
  <div class="space-y-3">
    <div class="flex flex-wrap gap-2">
      {#each gradientPresets as preset (preset.label)}
        <button
          type="button"
          class="rounded border px-2.5 py-1 text-xs font-medium hover:bg-muted"
          on:click={() => (gradient = preset.css)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
    <GradientColorPicker bind:value={gradient} enableAlpha {disabled} {theme} {locale} {dir} />
    <p class="max-w-sm break-all font-mono text-xs text-muted-foreground">{gradient}</p>
  </div>
{:else if mode === "compound"}
  <div class="flex flex-wrap items-start gap-6">
    <div class="space-y-2">
      <p class="text-xs font-medium text-muted-foreground">Styled Compound Root</p>
      <CompoundRoot bind:value={styledColor} enableAlpha {disabled} {theme} {locale} {dir}>
        <div class="space-y-2">
          {#each channels as channel (channel)}
            <div class="block space-y-1 text-xs">
              <span class="capitalize text-muted-foreground">{channel}</span>
              <ColorPickerChannelSlider {channel} />
            </div>
          {/each}
          <div class="text-center font-mono text-xs">{styledColor}</div>
        </div>
      </CompoundRoot>
    </div>

    <div class="space-y-2">
      <p class="text-xs font-medium text-muted-foreground">Headless (unstyled)</p>
      <CompoundRoot
        bind:value={headlessColor}
        enableAlpha
        unstyled
        {disabled}
        {theme}
        {locale}
        {dir}
        class="w-64 space-y-2 rounded-lg border border-dashed p-3"
      >
        <div class="flex items-center gap-2">
          <span class="h-5 w-5 rounded border" style:background-color={headlessColor}></span>
          <span class="font-mono text-xs">{headlessColor}</span>
        </div>
        {#each channels as channel (channel)}
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="w-16 capitalize text-muted-foreground">{channel}</span>
            <ColorPickerChannelSlider {channel} class="w-full accent-slate-700" />
          </div>
        {/each}
      </CompoundRoot>
    </div>
  </div>
{:else if mode === "contrast-tools"}
  <div class="flex flex-wrap items-start gap-6">
    <div class="space-y-3">
      <ColorPicker
        bind:value={color}
        compareColor="#336699"
        contrastAgainst="#FFFFFF"
        showContrastCurve
        contrastAlgorithm="apca"
        {theme}
        {locale}
        {dir}
      />
      <div class="flex flex-wrap gap-2">
        <ContrastBadge foreground={color} background="#FFFFFF" algorithm="wcag" {locale} {dir} {onAutoFix} />
        <ContrastBadge foreground={color} background="#FFFFFF" algorithm="apca" {locale} {dir} {onAutoFix} />
      </div>
    </div>

    <div class="space-y-2">
      <p class="text-xs font-medium text-muted-foreground">ColorArea AA/AAA contours vs #FFFFFF</p>
      <div class="cp-root" data-theme={theme}>
        <ColorArea
          hsva={snap.hsva}
          hex={snap.hex}
          contrastAgainst="#FFFFFF"
          showContrastCurve
          {disabled}
          {locale}
          on:change={onAreaChange}
        />
      </div>
    </div>
  </div>
{:else if mode === "european-locales"}
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
    <div class="space-y-1.5">
      <p class="text-xs font-medium text-muted-foreground">Español (es)</p>
      <ColorPicker bind:value={esColor} locale="es" enableAlpha contrastAgainst="#FFFFFF" />
    </div>
    <div class="space-y-1.5">
      <p class="text-xs font-medium text-muted-foreground">Français (fr)</p>
      <ColorPicker bind:value={frColor} locale="fr" enableAlpha contrastAgainst="#FFFFFF" />
    </div>
    <div class="space-y-1.5">
      <p class="text-xs font-medium text-muted-foreground">Deutsch (de)</p>
      <ColorPicker bind:value={deColor} locale="de" enableAlpha contrastAgainst="#FFFFFF" />
    </div>
    <div class="space-y-1.5">
      <p class="text-xs font-medium text-muted-foreground">Português (pt)</p>
      <ColorPicker bind:value={ptColor} locale="pt" enableAlpha contrastAgainst="#FFFFFF" />
    </div>
  </div>
{/if}
