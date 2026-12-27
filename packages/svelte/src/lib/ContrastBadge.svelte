<script lang="ts">
import {
  type ColorPickerDirection,
  type ColorPickerLabels,
  type ColorPickerLocale,
  findNearestAccessibleColor,
  getApcaReport,
  getContrastReport,
  getLabels,
  getLocaleDirection,
  parseColor,
  rgbaToHex,
  toSafeCssColor,
} from "@blueheartsworkshop/color-picker-core";

export let foreground: string;
export let background = "#FFFFFF";
export let locale: ColorPickerLocale = "en";
export let dir: ColorPickerDirection | undefined = undefined;
export let labels: Partial<ColorPickerLabels> | undefined = undefined;
export let algorithm: "wcag" | "apca" = "wcag";
export let onAutoFix: ((hex: string) => void) | undefined = undefined;
let className = "";

export { className as class };

$: text = getLabels(locale, labels);
$: resolvedDir = dir ?? (getLocaleDirection(locale) === "rtl" ? "rtl" : undefined);
$: report = getContrastReport(foreground, background);
$: apca = algorithm === "apca" ? getApcaReport(foreground, background) : null;
$: passes = apca ? apca.absLc >= 60 : Boolean(report?.aa);
$: fixed = onAutoFix && report && !passes ? suggestFix(foreground, background) : null;

// APCA can fail while WCAG 4.5 already passes; a fix equal to the current color would do nothing.
function suggestFix(fg: string, bg: string) {
  const next = findNearestAccessibleColor(fg, bg, 4.5);
  const current = parseColor(fg);
  return next && current && next !== rgbaToHex(current, true) ? next : null;
}
</script>

{#if report}
  <div
    data-slot="contrast-badge"
    role="group"
    dir={resolvedDir}
    aria-label={apca
      ? `${text.contrastLabel}: Lc ${apca.lc.toFixed(1)} (${apca.level})`
      : `${text.contrastLabel}: ${report.ratio}:1 (${report.level})`}
    class="cp-contrast-badge {className}"
  >
    <span class="cp-contrast-sample" aria-hidden="true" style:color={toSafeCssColor(foreground)} style:background-color={toSafeCssColor(background)}>Aa</span>
    <span class="cp-contrast-ratio">{apca ? `Lc ${apca.lc.toFixed(1)}` : `${report.ratio.toFixed(2)}:1`}</span>
    <span
      data-slot="contrast-level"
      data-pass={passes ? "true" : "false"}
      class="cp-contrast-pill"
    >
      {apca ? apca.level : report.level}
    </span>
    {#if fixed}
      <button type="button" class="cp-contrast-autofix" on:click={() => fixed && onAutoFix?.(fixed)}>Fix</button>
    {/if}
  </div>
{/if}
