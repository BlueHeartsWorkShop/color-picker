<script lang="ts">
import { ColorPickerChannelSlider, ColorPickerRoot } from "./lib/index";

export let value = "#FF0000";
export let unstyled = false;
export let onChange: ((value: string) => void) | undefined = undefined;
export let onChangeEnd: ((value: string) => void) | undefined = undefined;

const channels = ["hue", "alpha", "red", "green", "blue", "lightness", "chroma"] as const;
</script>

<ColorPickerRoot {value} {unstyled} {onChange} {onChangeEnd} enableAlpha let:snapshot>
  <output>{snapshot.hex}</output>
  {#each channels as channel (channel)}
    <ColorPickerChannelSlider {channel} />
  {/each}
</ColorPickerRoot>
