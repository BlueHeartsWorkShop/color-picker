interface EyeDropperLike {
  open(): Promise<{ sRGBHex: string }>;
}

export function isEyeDropperSupported(): boolean {
  return typeof window !== "undefined" && "EyeDropper" in window;
}

/** Opens the native EyeDropper (Chromium only). Resolves to a hex string, or null if cancelled/unsupported. */
export async function pickWithEyeDropper(): Promise<string | null> {
  if (!isEyeDropperSupported()) return null;
  try {
    const Ctor = (window as unknown as { EyeDropper: new () => EyeDropperLike }).EyeDropper;
    const { sRGBHex } = await new Ctor().open();
    return sRGBHex;
  } catch {
    return null; // user pressed Escape
  }
}

/** Adds a color to the front of a recent list: de-duplicated (case-insensitive) and capped. */
export function pushRecentColor(list: readonly string[], color: string, max = 11): string[] {
  const key = color.toUpperCase();
  return [key, ...list.filter((c) => c.toUpperCase() !== key)].slice(0, max);
}

export interface RecentColorsStorage {
  load(): string[];
  save(colors: readonly string[]): void;
  push(color: string): string[];
  clear(): void;
}

/** Persists recent colors in `localStorage`. Storage errors (SSR, private mode, quota) are ignored. */
export function createRecentColorsStorage(key = "cp-recent-colors", max = 8): RecentColorsStorage {
  const load = (): string[] => {
    try {
      const parsed: unknown = JSON.parse(globalThis.localStorage.getItem(key) ?? "[]");
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((item): item is string => typeof item === "string").slice(0, max);
    } catch {
      return [];
    }
  };
  const save = (colors: readonly string[]) => {
    try {
      globalThis.localStorage.setItem(key, JSON.stringify(colors.slice(0, max)));
    } catch {
      // Persistence is best-effort.
    }
  };
  return {
    load,
    save,
    push(color) {
      const next = pushRecentColor(load(), color, max);
      save(next);
      return next;
    },
    clear() {
      try {
        globalThis.localStorage.removeItem(key);
      } catch {
        // Persistence is best-effort.
      }
    },
  };
}

/** Bounded undo/redo stack of color strings. */
export class ColorHistory {
  private stack: string[];
  private index = 0;
  private readonly maxSize: number;

  constructor(initial: string, maxSize = 50) {
    this.stack = [initial];
    this.maxSize = Number.isFinite(maxSize) ? Math.max(1, Math.floor(maxSize)) : 50;
  }

  get current(): string {
    return this.stack[this.index];
  }

  get canUndo(): boolean {
    return this.index > 0;
  }

  get canRedo(): boolean {
    return this.index < this.stack.length - 1;
  }

  get entries(): readonly string[] {
    return this.stack.slice();
  }

  /** Records a new value, discarding any redo entries. Repeating the current value is a no-op. */
  push(value: string): void {
    if (value === this.current) return;
    this.stack = [...this.stack.slice(0, this.index + 1), value].slice(-this.maxSize);
    this.index = this.stack.length - 1;
  }

  undo(): string | null {
    if (!this.canUndo) return null;
    this.index -= 1;
    return this.current;
  }

  redo(): string | null {
    if (!this.canRedo) return null;
    this.index += 1;
    return this.current;
  }

  reset(initial: string): void {
    this.stack = [initial];
    this.index = 0;
  }
}
