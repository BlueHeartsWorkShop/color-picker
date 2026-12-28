<script lang="ts">
import {
  type ColorPickerDirection,
  type ColorPickerLabels,
  type ColorPickerLocale,
  type ColorPickerTheme,
  clamp,
  formatGradient,
  GradientController,
  type GradientSnapshot,
  type GradientType,
  getLocaleDirection,
  parseColor,
  rgbaToHex,
} from "@blueheartsworkshop/color-picker-core";
import { createEventDispatcher, onDestroy } from "svelte";
import ColorPicker from "./ColorPicker.svelte";

export let value: string | undefined = undefined;
export let enableAlpha = false;
export let disabled = false;
export let theme: ColorPickerTheme = "neutral";
export let locale: ColorPickerLocale = "en";
export let dir: ColorPickerDirection | undefined = undefined;
export let labels: Partial<ColorPickerLabels> | undefined = undefined;
export let onChange: ((css: string, snapshot: GradientSnapshot) => void) | undefined = undefined;
export let onChangeEnd: ((css: string, snapshot: GradientSnapshot) => void) | undefined = undefined;
let className = "";

export { className as class };

const dispatch = createEventDispatcher<{
  change: string;
  changeEnd: string;
}>();

const types: readonly GradientType[] = ["linear", "radial", "conic"];
const controller = new GradientController(value);
let snap: GradientSnapshot = controller.snapshot;
let lastValue = value;
/** Bumped on external `value` changes so that the embedded picker is recreated with the new color. */
let revision = 0;
let recentColors: string[] = [];
let bar: HTMLDivElement;
let draggingId: string | null = null;
let moved = false;

onDestroy(
  controller.subscribe((s) => {
    snap = s;
  }),
);

$: resolvedDir = dir ?? (getLocaleDirection(locale) === "rtl" ? "rtl" : undefined);
$: activePickerColor = (() => {
  const parsed = parseColor(snap.activeStop.color);
  return parsed ? rgbaToHex(parsed, true) : snap.activeStop.color;
})();
$: barCss = formatGradient({ type: "linear", angle: 90, stops: snap.value.stops });
$: syncValue(value);

function syncValue(next: string | undefined) {
  if (next === undefined || next === lastValue) return;
  lastValue = next;
  if (controller.setGradient(next)) revision += 1;
}

function push() {
  const current = controller.snapshot;
  lastValue = current.css;
  value = current.css;
  dispatch("change", current.css);
  onChange?.(current.css, current);
}

function commit() {
  const current = controller.snapshot;
  dispatch("changeEnd", current.css);
  onChangeEnd?.(current.css, current);
}

function pushAndCommit() {
  push();
  commit();
}

function positionAt(clientX: number): number | null {
  const rect = bar.getBoundingClientRect();
  if (rect.width <= 0) return null;
  return Math.round(clamp(((clientX - rect.left) / rect.width) * 100, 0, 100));
}

function onBarClick(e: MouseEvent) {
  if (disabled || (e.target as Element).closest(".cp-gradient-stop")) return;
  const position = positionAt(e.clientX);
  if (position === null) return;
  controller.addStop(position);
  pushAndCommit();
}

function onStopDown(id: string, e: PointerEvent) {
  if (disabled) return;
  draggingId = id;
  moved = false;
  const el = e.currentTarget as HTMLElement;
  el.focus();
  if (typeof el.setPointerCapture === "function") {
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic or unsupported pointer capture.
    }
  }
  controller.selectStop(id);
}

function onStopMove(e: PointerEvent) {
  if (draggingId === null || disabled) return;
  const position = positionAt(e.clientX);
  if (position === null || position === controller.snapshot.activeStop.position) return;
  controller.setStopPosition(draggingId, position);
  moved = true;
  push();
}

function endDrag() {
  if (draggingId === null) return;
  draggingId = null;
  if (moved) commit();
}

function onStopKeyDown(id: string, position: number, e: KeyboardEvent) {
  if (disabled) return;
  if (e.key === "Delete" || e.key === "Backspace") {
    e.preventDefault();
    if (controller.removeStop(id)) pushAndCommit();
    return;
  }
  const step = e.shiftKey ? 10 : 1;
  let next: number;
  if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = position - step;
  else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = position + step;
  else if (e.key === "Home") next = 0;
  else if (e.key === "End") next = 100;
  else return;
  e.preventDefault();
  controller.selectStop(id);
  controller.setStopPosition(id, next);
  pushAndCommit();
}

function setType(type: GradientType) {
  if (disabled || type === snap.value.type) return;
  controller.setType(type);
  pushAndCommit();
}

function onAngle(e: Event) {
  const raw = (e.target as HTMLInputElement).value;
  if (disabled || raw.trim() === "" || !Number.isFinite(Number(raw))) return;
  controller.setAngle(Number(raw));
  push();
}

function removeActiveStop() {
  if (!disabled && controller.removeStop(snap.activeStopId)) pushAndCommit();
}

// The stop id is bound per picker instance, so a late blur cannot recolor a newly selected stop.
function onStopColor(id: string, color: string) {
  if (disabled) return;
  let nextColor = color;
  if (!enableAlpha) {
    const next = parseColor(color);
    const prev = parseColor(controller.snapshot.value.stops.find((s) => s.id === id)?.color ?? "");
    if (next && prev && prev.a < 1) {
      nextColor = rgbaToHex({ ...next, a: prev.a }, true);
    }
  }
  controller.setStopColor(id, nextColor);
  push();
}
</script>

<div
  data-slot="gradient-color-picker"
  data-theme={theme}
  data-disabled={disabled ? "true" : undefined}
  aria-disabled={disabled || undefined}
  dir={resolvedDir}
  class="cp-root cp-gradient-root {className}"
>
  <div
    data-slot="gradient-preview"
    role="img"
    aria-label="Gradient preview"
    class="cp-gradient-preview"
    style="--cp-gradient: {snap.css}"
  />

  <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div
    bind:this={bar}
    data-slot="gradient-bar"
    role="group"
    aria-label="Gradient stops"
    class="cp-gradient-bar"
    style="--cp-gradient: {barCss}"
    on:click={onBarClick}
  >
    {#each snap.value.stops as stop, index (stop.id)}
      <button
        type="button"
        data-slot="gradient-stop"
        data-active={stop.id === snap.activeStopId ? "true" : undefined}
        aria-pressed={stop.id === snap.activeStopId}
        aria-label={`Gradient stop ${index + 1}: ${stop.color}, ${Math.round(stop.position)}%`}
        {disabled}
        class="cp-gradient-stop"
        style="left: {stop.position}%; --cp-stop-color: {stop.color}"
        on:click={() => controller.selectStop(stop.id)}
        on:pointerdown={(e) => onStopDown(stop.id, e)}
        on:pointermove={onStopMove}
        on:pointerup={endDrag}
        on:pointercancel={endDrag}
        on:lostpointercapture={endDrag}
        on:keydown={(e) => onStopKeyDown(stop.id, stop.position, e)}
      />
    {/each}
  </div>

  <div data-slot="gradient-controls" class="cp-gradient-controls">
    <div role="group" aria-label="Gradient type" class="cp-gradient-type-group">
      {#each types as type (type)}
        <button
          type="button"
          data-slot={`gradient-type-${type}`}
          data-type={type}
          data-active={snap.value.type === type ? "true" : undefined}
          aria-pressed={snap.value.type === type}
          {disabled}
          class="cp-gradient-type-btn"
          on:click={() => setType(type)}
        >
          {type}
        </button>
      {/each}
    </div>
    {#if snap.value.type !== "radial"}
      <input
        type="number"
        data-slot="gradient-angle"
        aria-label="Gradient angle"
        min="0"
        max="360"
        {disabled}
        value={Math.round(snap.value.angle)}
        class="cp-gradient-angle-input"
        on:input={onAngle}
        on:change={commit}
      />
    {/if}
    <button
      type="button"
      data-slot="gradient-remove"
      aria-label="Remove stop"
      disabled={disabled || snap.value.stops.length <= 2}
      class="cp-gradient-remove-btn"
      on:click={removeActiveStop}
    >
      −
    </button>
  </div>

  {#each [{ key: `${snap.activeStopId}:${revision}`, id: snap.activeStopId }] as item (item.key)}
    <ColorPicker
      value={activePickerColor}
      bind:recentColors
      {enableAlpha}
      {disabled}
      {theme}
      {locale}
      {dir}
      {labels}
      on:change={(e) => onStopColor(item.id, e.detail)}
      on:changeEnd={commit}
    />
  {/each}
</div>
