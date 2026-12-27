import { clamp, parseColor, type Rgba, rgbaToHex, toSafeCssColor } from "./convert";

export type GradientType = "linear" | "radial" | "conic";

export interface GradientStop {
  id: string;
  color: string;
  position: number; // 0-100
}

export interface GradientValue {
  type: GradientType;
  angle: number;
  stops: GradientStop[];
}

export interface GradientSnapshot {
  value: GradientValue;
  css: string;
  activeStopId: string;
  activeStop: GradientStop;
}

export type GradientListener = (snapshot: GradientSnapshot) => void;

const GRADIENT_RE = /^(linear|radial|conic)-gradient\(([\s\S]*)\)$/i;
const ANGLE_RE = /^([+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?)(deg|grad|rad|turn)$/;
const POSITION_RE = /^(?:([+-]?(?:\d*\.)?\d+)%|0)$/;
const BARE_HEX_RE = /^[0-9a-f]+$/i;
const CONIC_CONFIG_RE = /^(?:from (\S+)(?: at (?:center|50% 50%))?|at (?:center|50% 50%))$/;
const RADIAL_CONFIG_RE = /^(?:(?:circle|ellipse)(?: at (?:center|50% 50%))?|at (?:center|50% 50%))$/;

const ANGLE_UNITS: Record<string, number> = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };

// Corner keywords map to fixed angles; CSS would adjust them to the box aspect ratio.
const DIRECTIONS = new Map<string, number>([
  ["to top", 0],
  ["to top right", 45],
  ["to right top", 45],
  ["to right", 90],
  ["to bottom right", 135],
  ["to right bottom", 135],
  ["to bottom", 180],
  ["to bottom left", 225],
  ["to left bottom", 225],
  ["to left", 270],
  ["to top left", 315],
  ["to left top", 315],
]);

const normalizeAngle = (angle: number) => (Number.isFinite(angle) ? ((angle % 360) + 360) % 360 : 0);

const round = (n: number) => Math.round(n * 100) / 100;

const sortStops = (stops: readonly GradientStop[]) =>
  stops.map((stop) => ({ ...stop, position: clamp(stop.position, 0, 100) })).sort((a, b) => a.position - b.position);

/** Serializes a gradient to a CSS `<gradient>`. Unparsable stop colors become black. */
export function formatGradient(value: GradientValue): string {
  const stops = sortStops(value.stops)
    .map((stop) => `${toSafeCssColor(stop.color, "#000000")} ${round(stop.position)}%`)
    .join(", ");
  const angle = round(normalizeAngle(value.angle));
  if (value.type === "radial") return `radial-gradient(circle, ${stops})`;
  if (value.type === "conic") return `conic-gradient(from ${angle}deg, ${stops})`;
  return `linear-gradient(${angle}deg, ${stops})`;
}

/** Splits on commas outside parentheses. Returns null when the parentheses are unbalanced. */
function splitArguments(body: string): string[] | null {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const char = body[i];
    if (char === "(") depth++;
    else if (char === ")") {
      depth--;
      if (depth < 0) return null;
    } else if (char === "," && depth === 0) {
      parts.push(body.slice(start, i));
      start = i + 1;
    }
  }
  if (depth !== 0) return null;
  parts.push(body.slice(start));
  return parts.map((part) => part.replace(/\s+/g, " ").trim());
}

function parseAngle(token: string): number | null {
  if (token === "0") return 0;
  const match = ANGLE_RE.exec(token);
  if (!match) return null;
  const degrees = Number(match[1]) * ANGLE_UNITS[match[2]];
  return Number.isFinite(degrees) ? normalizeAngle(degrees) : null;
}

/** Returns the angle when `arg` is a gradient configuration, or null when it should be read as a color stop. */
function parseConfig(type: GradientType, arg: string): number | null {
  const config = arg.toLowerCase();
  if (type === "linear") return DIRECTIONS.get(config) ?? parseAngle(config);
  if (type === "radial") return RADIAL_CONFIG_RE.test(config) ? 90 : null;
  const match = CONIC_CONFIG_RE.exec(config);
  if (!match) return null;
  return match[1] ? parseAngle(match[1]) : 0;
}

interface ParsedStop {
  color: string;
  position: number | null;
}

function parseStop(arg: string): ParsedStop | null {
  const split = arg.lastIndexOf(" ");
  const match = split < 0 ? null : POSITION_RE.exec(arg.slice(split + 1));
  const color = match ? arg.slice(0, split) : arg;
  const position = match ? Number(match[1] ?? 0) : null;
  // `parseColor` tolerates a missing `#`, but CSS does not.
  if (BARE_HEX_RE.test(color) || !parseColor(color)) return null;
  if (position !== null && !Number.isFinite(position)) return null;
  return { color: toSafeCssColor(color), position };
}

/** Applies the CSS rules for omitted and out-of-order stop positions. */
function resolvePositions(stops: readonly ParsedStop[]): number[] {
  const last = stops.length - 1;
  const positions = stops.map((stop, i) => stop.position ?? (i === 0 ? 0 : null));
  positions[last] = positions[last] ?? 100;

  let previous = 0;
  let previousIndex = 0;
  const resolved: number[] = [];
  for (let i = 0; i <= last; i++) {
    const position = positions[i];
    if (position === null) continue;
    const next = i === 0 ? position : Math.max(position, previous);
    for (let j = previousIndex + 1; j < i; j++) {
      resolved[j] = previous + ((next - previous) * (j - previousIndex)) / (i - previousIndex);
    }
    resolved[i] = next;
    previous = next;
    previousIndex = i;
  }
  return resolved.map((position) => clamp(position, 0, 100));
}

/**
 * Parses `linear-gradient()`, `radial-gradient()` and `conic-gradient()`.
 * Returns null for anything the model cannot represent, such as color hints or off-center positions.
 */
export function parseGradient(input: string): GradientValue | null {
  const match = GRADIENT_RE.exec(input.trim());
  if (!match) return null;
  const type = match[1].toLowerCase() as GradientType;
  const args = splitArguments(match[2]);
  if (!args) return null;

  const config = parseConfig(type, args[0]);
  const angle = config ?? (type === "linear" ? 180 : type === "radial" ? 90 : 0);
  const stopArgs = config === null ? args : args.slice(1);
  if (stopArgs.length < 2) return null;

  const parsed: ParsedStop[] = [];
  for (const arg of stopArgs) {
    const stop = parseStop(arg);
    if (!stop) return null;
    parsed.push(stop);
  }
  const positions = resolvePositions(parsed);
  return {
    type,
    angle,
    stops: parsed.map(({ color }, i) => ({ id: `stop-${i + 1}`, color, position: positions[i] })),
  };
}

const toRgba = (color: string): Rgba => parseColor(color) ?? { r: 0, g: 0, b: 0, a: 1 };

/**
 * Returns the color at `position` (0-100) as hex, with an alpha pair when translucent.
 * Channels are interpolated in premultiplied sRGB, matching how CSS renders gradients.
 */
export function interpolateGradientColor(stops: readonly GradientStop[], position: number): string {
  const sorted = sortStops(stops);
  if (sorted.length === 0) return "#000000";
  const at = clamp(position, 0, 100);
  const upper = sorted.findIndex((stop) => stop.position > at);
  if (upper === 0) return rgbaToHex(toRgba(sorted[0].color), true);
  if (upper < 0) return rgbaToHex(toRgba(sorted[sorted.length - 1].color), true);

  const from = sorted[upper - 1];
  const to = sorted[upper];
  const ratio = (at - from.position) / (to.position - from.position);
  const a = toRgba(from.color);
  const b = toRgba(to.color);
  const mix = (x: number, y: number) => x + (y - x) * ratio;
  const alpha = mix(a.a, b.a);
  const channel = (x: number, y: number) => (alpha === 0 ? 0 : mix(x * a.a, y * b.a) / alpha);
  return rgbaToHex({ r: channel(a.r, b.r), g: channel(a.g, b.g), b: channel(a.b, b.b), a: alpha }, true);
}

const DEFAULT_GRADIENT: GradientValue = {
  type: "linear",
  angle: 90,
  stops: [
    { id: "stop-1", color: "#3B82F6", position: 0 },
    { id: "stop-2", color: "#EC4899", position: 100 },
  ],
};

const GRADIENT_TYPES: readonly GradientType[] = ["linear", "radial", "conic"];

/** Validates and copies external input so that later mutations of it cannot reach the controller. */
function toGradientValue(input: string | GradientValue): GradientValue | null {
  if (typeof input === "string") return parseGradient(input);
  if (!input || !GRADIENT_TYPES.includes(input.type) || !Number.isFinite(input.angle)) return null;
  if (!Array.isArray(input.stops) || input.stops.length < 2) return null;
  const valid = input.stops.every(
    (stop) => typeof stop?.color === "string" && parseColor(stop.color) && Number.isFinite(stop.position),
  );
  if (!valid) return null;

  const taken = new Set(input.stops.map((stop) => stop.id));
  const used = new Set<string>();
  let counter = 0;
  const stops = input.stops.map((stop) => {
    let id = stop.id;
    if (!id || used.has(id)) {
      do {
        id = `stop-${++counter}`;
      } while (taken.has(id) || used.has(id));
    }
    used.add(id);
    return { id, color: toSafeCssColor(stop.color), position: clamp(stop.position, 0, 100) };
  });
  return { type: input.type, angle: normalizeAngle(input.angle), stops };
}

/** Framework-agnostic gradient state. Stops keep their insertion order so that UI elements stay stable. */
export class GradientController {
  private value: GradientValue;
  private activeStopId: string;
  private nextId = 0;
  private listeners = new Set<GradientListener>();
  private notifying = false;
  private pendingNotify = false;
  private static MAX_REENTRANT_FLUSHES = 8;

  constructor(initial?: string | GradientValue) {
    const parsed = initial === undefined ? null : toGradientValue(initial);
    this.value = parsed ?? { ...DEFAULT_GRADIENT, stops: DEFAULT_GRADIENT.stops.map((stop) => ({ ...stop })) };
    this.activeStopId = this.value.stops[0].id;
  }

  get snapshot(): GradientSnapshot {
    const stops = this.value.stops.map((stop) => ({ ...stop }));
    const value = { ...this.value, stops };
    const activeStop = stops.find((stop) => stop.id === this.activeStopId) ?? stops[0];
    return { value, css: formatGradient(value), activeStopId: activeStop.id, activeStop };
  }

  subscribe(listener: GradientListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    if (this.notifying) {
      this.pendingNotify = true;
      return;
    }
    this.notifying = true;
    this.pendingNotify = false;
    try {
      for (let i = 0; i < GradientController.MAX_REENTRANT_FLUSHES; i++) {
        const snapshot = this.snapshot;
        for (const listener of Array.from(this.listeners)) {
          listener(snapshot);
          if (this.pendingNotify) break;
        }
        if (!this.pendingNotify) break;
        this.pendingNotify = false;
      }
    } finally {
      this.notifying = false;
      this.pendingNotify = false;
    }
  }

  private find(id: string): GradientStop | undefined {
    return this.value.stops.find((stop) => stop.id === id);
  }

  setType(type: GradientType): void {
    if (!GRADIENT_TYPES.includes(type)) return;
    this.value = { ...this.value, type };
    this.notify();
  }

  setAngle(angle: number): void {
    if (!Number.isFinite(angle)) return;
    this.value = { ...this.value, angle: normalizeAngle(angle) };
    this.notify();
  }

  selectStop(id: string): void {
    if (!this.find(id)) return;
    this.activeStopId = id;
    this.notify();
  }

  setStopColor(id: string, color: string): void {
    const stop = this.find(id);
    if (!stop || !parseColor(color)) return;
    stop.color = toSafeCssColor(color);
    this.notify();
  }

  setStopPosition(id: string, position: number): void {
    const stop = this.find(id);
    if (!stop || !Number.isFinite(position)) return;
    stop.position = clamp(position, 0, 100);
    this.notify();
  }

  /** Adds and selects a stop. An omitted or invalid color is sampled from the gradient. */
  addStop(position: number, color?: string): GradientStop {
    const at = clamp(position, 0, 100);
    const source = color !== undefined && parseColor(color) ? color : interpolateGradientColor(this.value.stops, at);
    let id: string;
    do {
      id = `stop-${++this.nextId}`;
    } while (this.find(id));
    const stop = { id, color: toSafeCssColor(source), position: at };
    this.value = { ...this.value, stops: [...this.value.stops, stop] };
    this.activeStopId = id;
    const added = { ...stop };
    this.notify();
    return added;
  }

  removeStop(id: string): boolean {
    const removed = this.find(id);
    if (!removed || this.value.stops.length <= 2) return false;
    const stops = this.value.stops.filter((stop) => stop !== removed);
    if (this.activeStopId === id) {
      const distance = (stop: GradientStop) => Math.abs(stop.position - removed.position);
      this.activeStopId = stops.reduce((best, stop) => (distance(stop) < distance(best) ? stop : best)).id;
    }
    this.value = { ...this.value, stops };
    this.notify();
    return true;
  }

  /** Returns false (and leaves the state untouched) when the input is invalid. */
  setGradient(input: string | GradientValue): boolean {
    const next = toGradientValue(input);
    if (!next) return false;
    this.value = next;
    if (!this.find(this.activeStopId)) this.activeStopId = next.stops[0].id;
    this.notify();
    return true;
  }

  toCss(): string {
    return formatGradient(this.value);
  }
}
