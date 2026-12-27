<script lang="ts">
import {
  ColorController,
  type ColorFormat,
  type ColorPickerDirection,
  type ColorPickerLabels,
  type ColorPickerLocale,
  type ColorPickerTheme,
  type ColorSnapshot,
  clamp,
  formatSnapshot,
  getLabels,
  getLocaleDirection,
  isEyeDropperSupported,
  pickWithEyeDropper,
  pushRecentColor,
  stepChannelFromKey,
  toSafeCssColor,
} from "@blueheartsworkshop/color-picker-core";
import { createEventDispatcher, onDestroy, onMount } from "svelte";
import ColorArea from "./ColorArea.svelte";
import ContrastBadge from "./ContrastBadge.svelte";

export let value = "#FF0000";
export let enableAlpha = false;
export let outputFormat: ColorFormat = "hex";
export let disabled = false;
export let theme: ColorPickerTheme = "neutral";
export let recentColors: string[] = [];
export let locale: ColorPickerLocale = "en";
export let dir: ColorPickerDirection | undefined = undefined;
export let labels: Partial<ColorPickerLabels> | undefined = undefined;
export let contrastAgainst: string | undefined = undefined;
export let showContrastCurve = false;
export let contrastAlgorithm: "wcag" | "apca" = "wcag";
export let compareColor: string | undefined = undefined;
export let name: string | undefined = undefined;
export let onChangeEnd: ((value: string, snapshot?: ColorSnapshot) => void) | undefined = undefined;
let className = "";

export { className as class };

const dispatch = createEventDispatcher<{
  change: string;
  changeEnd: string;
}>();

const controller = new ColorController(value);
let snap: ColorSnapshot = controller.snapshot;
let hexInput = "";
let eyeDropper = false;
let hexFocused = false;

$: text = getLabels(locale, labels);
$: resolvedDir = dir ?? (getLocaleDirection(locale) === "rtl" ? "rtl" : undefined);

const out = (s: ColorSnapshot) => formatSnapshot(s, outputFormat, enableAlpha);
let emitted = out(snap);
const off = controller.subscribe((s) => {
  snap = s;
  if (!hexFocused) hexInput = enableAlpha ? s.hexa : s.hex;
});
onMount(() => {
  eyeDropper = isEyeDropperSupported();
});
onDestroy(off);

// controlled value → controller
$: if (value.toUpperCase() !== emitted.toUpperCase()) controller.setColor(value);
$: if (!hexFocused) hexInput = enableAlpha ? snap.hexa : snap.hex;

$: hsva = snap.hsva;
$: rgba = snap.rgba;
$: alphaBg = `linear-gradient(var(--cp-gradient-dir, to right),transparent,rgb(${rgba.r} ${rgba.g} ${rgba.b}))`;

const channels = ["r", "g", "b"] as const;
const commitKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

function push() {
  emitted = out(controller.snapshot);
  value = emitted;
  dispatch("change", emitted);
}
function commit() {
  push();
  onChangeEnd?.(emitted, snap);
  dispatch("changeEnd", emitted);
  recentColors = pushRecentColor(recentColors, controller.snapshot.hex);
}
function onArea(e: CustomEvent<{ s: number; v: number }>) {
  controller.setSV(e.detail.s, e.detail.v);
  push();
}
function onHue(e: Event) {
  controller.setHue(Number((e.target as HTMLInputElement).value));
  push();
}
function onAlpha(e: Event) {
  controller.setAlpha(Number((e.target as HTMLInputElement).value) / 100);
  push();
}
function onRangeKeyUp(e: KeyboardEvent) {
  if (commitKeys.has(e.key)) commit();
}
function onHexFocus() {
  hexFocused = true;
}
function onHex(e: Event) {
  const v = (e.target as HTMLInputElement).value;
  hexInput = v;
  if (controller.setColor(v)) push();
}
function onHexBlur() {
  hexFocused = false;
  hexInput = enableAlpha ? controller.snapshot.hexa : controller.snapshot.hex;
}
function onHexKeyDown(e: KeyboardEvent) {
  if (e.key === "Enter") {
    hexFocused = false;
    hexInput = enableAlpha ? controller.snapshot.hexa : controller.snapshot.hex;
    commit();
  }
}
function onRgb(ch: "r" | "g" | "b", e: Event) {
  const raw = (e.target as HTMLInputElement).value;
  if (raw.trim() === "") return;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return;
  const n = { r: rgba.r, g: rgba.g, b: rgba.b, [ch]: parsed };
  controller.setRgb(n.r, n.g, n.b);
  push();
}
function onRgbKeyDown(ch: "r" | "g" | "b", e: KeyboardEvent) {
  const stepped = stepChannelFromKey(e.key, rgba[ch], 0, 255, e.shiftKey, 1);
  if (stepped === null) return;
  e.preventDefault();
  const n = { r: rgba.r, g: rgba.g, b: rgba.b, [ch]: stepped };
  controller.setRgb(n.r, n.g, n.b);
  commit();
}
function onAlphaInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value;
  if (raw.trim() === "") return;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return;
  controller.setAlpha(clamp(parsed, 0, 100) / 100);
  push();
}
function onAlphaKeyDown(e: KeyboardEvent) {
  const stepped = stepChannelFromKey(e.key, Math.round(hsva.a * 100), 0, 100, e.shiftKey, 1);
  if (stepped === null) return;
  e.preventDefault();
  controller.setAlpha(stepped / 100);
  commit();
}
async function pick() {
  const picked = await pickWithEyeDropper();
  if (picked && controller.setColor(picked)) commit();
}
function restoreCompare() {
  if (compareColor && controller.setColor(compareColor)) commit();
}
function applyFix(hex: string) {
  const { a } = controller.snapshot.hsva;
  if (!controller.setColor(hex)) return;
  controller.setAlpha(a);
  commit();
}
function useRecent(c: string) {
  controller.setColor(c);
  commit();
}
</script>

<div
  data-slot="color-picker"
  data-theme={theme}
  data-disabled={disabled ? "true" : undefined}
  aria-disabled={disabled || undefined}
  dir={resolvedDir}
  class="cp-root {className}"
>
  {#if name}
    <input type="hidden" {name} value={emitted} />
  {/if}

  <ColorArea
    {hsva}
    hex={snap.hex}
    {disabled}
    {locale}
    {labels}
    {contrastAgainst}
    {showContrastCurve}
    on:change={onArea}
    on:commit={commit}
  />

  <input
    type="range"
    data-slot="hue-slider"
    aria-label={text.hueSlider}
    aria-valuetext={`${Math.round(hsva.h)}°`}
    min="0"
    max="360"
    {disabled}
    value={Math.round(hsva.h)}
    class="cp-range cp-range-hue"
    style="--cp-thumb-color: hsl({hsva.h} 100% 50%)"
    on:input={onHue}
    on:pointerup={commit}
    on:keyup={onRangeKeyUp}
  />

  {#if enableAlpha}
    <input
      type="range"
      data-slot="alpha-slider"
      aria-label={text.alphaSlider}
      aria-valuetext={`${Math.round(hsva.a * 100)}%`}
      min="0"
      max="100"
      {disabled}
      value={Math.round(hsva.a * 100)}
      class="cp-range cp-range-alpha"
      style="--cp-alpha-gradient: {alphaBg}; --cp-thumb-color: {snap.rgbString}"
      on:input={onAlpha}
      on:pointerup={commit}
      on:keyup={onRangeKeyUp}
    />
  {/if}

  <div data-slot="hex-row" class="cp-row">
    {#if eyeDropper}
      <button
        type="button"
        data-slot="eyedropper"
        aria-label={text.eyedropper}
        {disabled}
        class="cp-icon-btn"
        on:click={pick}
      >
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m2 22 1-1h3l9-9" />
          <path d="M3 21v-3l9-9" />
          <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" />
        </svg>
      </button>
    {/if}
    {#if compareColor}
      <span
        data-slot="compare-swatch"
        class="cp-compare-swatch"
        style="display: inline-flex; flex: none; width: 3.5rem; height: 2rem; overflow: hidden"
      >
        <button
          type="button"
          data-slot="compare-before"
          title={compareColor}
          aria-label={text.selectColor(compareColor)}
          {disabled}
          style="flex: 1; padding: 0; border: 0; cursor: pointer"
          style:background-color={toSafeCssColor(compareColor)}
          on:click={restoreCompare}
        />
        <span data-slot="compare-after" style="flex: 1" style:background-color={toSafeCssColor(snap.rgbString)} />
      </span>
    {:else}
      <span data-slot="swatch" class="cp-swatch">
        <span class="cp-swatch-fill" style:background-color={toSafeCssColor(snap.rgbString)} />
      </span>
    {/if}
    <input
      data-slot="hex-input"
      aria-label={text.hexValue}
      value={hexInput}
      {disabled}
      spellcheck="false"
      class="cp-hex-input"
      on:focus={onHexFocus}
      on:input={onHex}
      on:blur={onHexBlur}
      on:keydown={onHexKeyDown}
    />
  </div>

  <div data-slot="channels" data-alpha={enableAlpha ? "true" : undefined} class="cp-channels">
    {#each channels as ch (ch)}
      <label class="cp-channel">
        <input
          type="number"
          data-slot="channel-{ch}"
          aria-label={ch === "r" ? text.red : ch === "g" ? text.green : text.blue}
          min="0"
          max="255"
          {disabled}
          value={rgba[ch]}
          class="cp-number-input"
          on:input={(e) => onRgb(ch, e)}
          on:keydown={(e) => onRgbKeyDown(ch, e)}
          on:blur={commit}
        />
        {ch}
      </label>
    {/each}
    {#if enableAlpha}
      <label class="cp-channel">
        <input
          type="number"
          data-slot="channel-a"
          aria-label={text.alphaPercentage}
          min="0"
          max="100"
          {disabled}
          value={Math.round(hsva.a * 100)}
          class="cp-number-input"
          on:input={onAlphaInput}
          on:keydown={onAlphaKeyDown}
          on:blur={commit}
        />
        a%
      </label>
    {/if}
  </div>

  {#if contrastAgainst}
    <ContrastBadge
      foreground={snap.hex}
      background={contrastAgainst}
      algorithm={contrastAlgorithm}
      onAutoFix={disabled ? undefined : applyFix}
      {locale}
      {labels}
    />
  {/if}

  {#if recentColors.length}
    <div data-slot="recent" role="group" aria-label={text.recentColors} class="cp-recent">
      {#each recentColors as c (c)}
        <button
          type="button"
          data-slot="recent-swatch"
          title={c}
          {disabled}
          aria-label={text.selectColor(c)}
          class="cp-recent-btn"
          style:background-color={toSafeCssColor(c)}
          on:click={() => useRecent(c)}
        />
      {/each}
    </div>
  {/if}
</div>
