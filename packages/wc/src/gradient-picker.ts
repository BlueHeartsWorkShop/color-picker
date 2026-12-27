import {
  type ColorPickerLocale,
  clamp,
  formatGradient,
  GradientController,
  type GradientSnapshot,
  type GradientType,
  parseColor,
  rgbaToHex,
  toSafeCssColor,
} from "@blueheartsworkshop/color-picker-core";
import { CpBaseElement, normalizeLocale } from "./base";
import { CpColorPickerElement } from "./color-picker";
import { attachStyles } from "./styles";

const GRADIENT_TYPES: readonly { value: GradientType; label: string }[] = [
  { value: "linear", label: "Linear" },
  { value: "radial", label: "Radial" },
  { value: "conic", label: "Conic" },
];

export class CpGradientPickerElement extends CpBaseElement {
  static formAssociated = true;
  static observedAttributes = ["value", "disabled", "theme", "locale", "dir", "name"];

  readonly #controller: GradientController;
  readonly #root: HTMLDivElement;
  readonly #preview: HTMLDivElement;
  readonly #bar: HTMLDivElement;
  readonly #typeSelect: HTMLSelectElement;
  readonly #angleInput: HTMLInputElement;
  readonly #addBtn: HTMLButtonElement;
  readonly #removeBtn: HTMLButtonElement;
  readonly #picker: CpColorPickerElement;
  readonly #stopButtons = new Map<string, HTMLButtonElement>();

  #defaultValue = "";
  #defaultCaptured = false;
  #lastSyncedValue: string | null = null;
  #draggingStopId: string | null = null;
  #dragMoved = false;
  #angleFocused = false;
  #unsubscribe: (() => void) | null = null;

  constructor() {
    super();
    this.#controller = new GradientController();
    attachStyles(this._shadow);

    this.#root = document.createElement("div");
    this.#root.className = "cp-root cp-gradient-root";
    this.#root.setAttribute("part", "root");

    // Gradient preview bar
    this.#preview = document.createElement("div");
    this.#preview.className = "cp-gradient-preview";
    this.#preview.setAttribute("part", "preview");
    this.#preview.setAttribute("aria-hidden", "true");

    // Interactive stop handle bar
    this.#bar = document.createElement("div");
    this.#bar.className = "cp-gradient-bar";
    this.#bar.setAttribute("part", "bar");
    this.#bar.setAttribute("role", "group");
    this.#bar.setAttribute("aria-label", "Gradient stops");

    // Controls row
    const controls = document.createElement("div");
    controls.className = "cp-gradient-controls";
    controls.setAttribute("part", "controls");

    this.#typeSelect = document.createElement("select");
    this.#typeSelect.className = "cp-gradient-type-select";
    this.#typeSelect.setAttribute("part", "type-select");
    this.#typeSelect.setAttribute("aria-label", "Gradient type");
    for (const opt of GRADIENT_TYPES) {
      const option = document.createElement("option");
      option.value = opt.value;
      option.textContent = opt.label;
      this.#typeSelect.appendChild(option);
    }

    this.#angleInput = document.createElement("input");
    this.#angleInput.type = "number";
    this.#angleInput.className = "cp-gradient-angle-input";
    this.#angleInput.setAttribute("part", "angle-input");
    this.#angleInput.setAttribute("aria-label", "Gradient angle");
    this.#angleInput.min = "0";
    this.#angleInput.max = "360";

    const actions = document.createElement("div");
    actions.className = "cp-gradient-actions";

    this.#addBtn = document.createElement("button");
    this.#addBtn.type = "button";
    this.#addBtn.className = "cp-gradient-add-btn";
    this.#addBtn.setAttribute("part", "add-stop");
    this.#addBtn.setAttribute("aria-label", "Add color stop");
    this.#addBtn.textContent = "Add";

    this.#removeBtn = document.createElement("button");
    this.#removeBtn.type = "button";
    this.#removeBtn.className = "cp-gradient-remove-btn";
    this.#removeBtn.setAttribute("part", "remove-stop");
    this.#removeBtn.setAttribute("aria-label", "Remove color stop");
    this.#removeBtn.textContent = "Remove";

    actions.append(this.#addBtn, this.#removeBtn);
    controls.append(this.#typeSelect, this.#angleInput, actions);

    // Embedded <cp-color-picker> synced to active stop
    this.#picker = new CpColorPickerElement();
    this.#picker.className = "cp-wc-embedded-picker";
    this.#picker.setAttribute("part", "picker");
    this.#picker.setAttribute("exportparts", "area,hue,alpha,input,swatch,copy-button");

    this.#root.append(this.#preview, this.#bar, controls, this.#picker);
    this._shadow.appendChild(this.#root);

    this.#bindEvents();
  }

  #positionAt(clientX: number): number | null {
    const rect = this.#bar.getBoundingClientRect();
    if (!rect || rect.width <= 0) return null;
    return Math.round(clamp(((clientX - rect.left) / rect.width) * 100, 0, 100));
  }

  #bindEvents(): void {
    this.#bar.addEventListener("click", (e) => {
      if (this._isEffectivelyDisabled() || e.target !== this.#bar) return;
      const position = this.#positionAt(e.clientX);
      if (position === null) return;
      this.#controller.addStop(position);
      this.#notifyUserInput();
      this.#notifyUserChange();
    });

    this.#typeSelect.addEventListener("change", () => {
      if (this._isEffectivelyDisabled()) return;
      const next = this.#typeSelect.value as GradientType;
      this.#controller.setType(next);
      this.#notifyUserInput();
      this.#notifyUserChange();
    });

    this.#angleInput.addEventListener("focus", () => {
      this.#angleFocused = true;
    });
    this.#angleInput.addEventListener("input", () => {
      if (this._isEffectivelyDisabled()) return;
      if (this.#angleInput.value.trim() === "") return;
      const parsed = Number(this.#angleInput.value);
      if (!Number.isFinite(parsed)) return;
      this.#controller.setAngle(parsed);
      this.#notifyUserInput();
    });
    this.#angleInput.addEventListener("blur", () => {
      this.#angleFocused = false;
      this.#angleInput.value = String(Math.round(this.#controller.snapshot.value.angle * 100) / 100);
      if (!this._isEffectivelyDisabled()) this.#notifyUserChange();
    });
    this.#angleInput.addEventListener("change", () => {
      if (!this._isEffectivelyDisabled()) this.#notifyUserChange();
    });

    this.#addBtn.addEventListener("click", () => {
      if (this._isEffectivelyDisabled()) return;
      const snap = this.#controller.snapshot;
      const { position } = snap.activeStop;
      const positions = snap.value.stops.map((s) => s.position);
      const after = positions.filter((p) => p > position);
      const before = positions.filter((p) => p < position);
      const neighbor = after.length > 0 ? Math.min(...after) : Math.max(0, ...before);
      const nextPos = after.length === 0 && before.length === 0 ? 50 : Math.round((position + neighbor) / 2);
      this.#controller.addStop(nextPos);
      this.#notifyUserInput();
      this.#notifyUserChange();
    });

    this.#removeBtn.addEventListener("click", () => {
      if (this._isEffectivelyDisabled()) return;
      const activeId = this.#controller.snapshot.activeStopId;
      if (this.#controller.removeStop(activeId)) {
        this.#notifyUserInput();
        this.#notifyUserChange();
        this.#stopButtons.get(this.#controller.snapshot.activeStopId)?.focus();
      }
    });

    this.#picker.addEventListener("input", (e) => {
      e.stopPropagation();
      if (this._isEffectivelyDisabled()) return;
      const activeId = this.#controller.snapshot.activeStopId;
      this.#controller.setStopColor(activeId, this.#picker.snapshot.hexa);
      this.#notifyUserInput();
    });

    this.#picker.addEventListener("change", (e) => {
      e.stopPropagation();
      if (this._isEffectivelyDisabled()) return;
      this.#notifyUserChange();
    });
  }

  #createStopButton(stopId: string): HTMLButtonElement {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cp-gradient-stop";
    btn.setAttribute("part", "stop");
    btn.setAttribute("data-stop-id", stopId);

    const endDrag = () => {
      const moved = this.#dragMoved;
      this.#draggingStopId = null;
      this.#dragMoved = false;
      if (moved) this.#notifyUserChange();
    };

    btn.addEventListener("focus", () => {
      if (!this._isEffectivelyDisabled()) this.#controller.selectStop(stopId);
    });
    btn.addEventListener("click", () => {
      if (!this._isEffectivelyDisabled()) this.#controller.selectStop(stopId);
    });
    btn.addEventListener("pointerdown", (e) => {
      if (this._isEffectivelyDisabled() || e.button !== 0) return;
      this.#draggingStopId = stopId;
      this.#dragMoved = false;
      this.#controller.selectStop(stopId);
      if (typeof btn.setPointerCapture === "function") {
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {
          // Synthetic or unsupported pointer capture.
        }
      }
    });
    btn.addEventListener("pointermove", (e) => {
      if (this._isEffectivelyDisabled() || this.#draggingStopId !== stopId) return;
      const position = this.#positionAt(e.clientX);
      const current = this.#controller.snapshot.value.stops.find((s) => s.id === stopId);
      if (position === null || !current || position === current.position) return;
      this.#dragMoved = true;
      this.#controller.setStopPosition(stopId, position);
      this.#notifyUserInput();
    });
    btn.addEventListener("pointerup", endDrag);
    btn.addEventListener("pointercancel", endDrag);
    btn.addEventListener("lostpointercapture", endDrag);

    btn.addEventListener("keydown", (e) => {
      if (this._isEffectivelyDisabled()) return;
      const current = this.#controller.snapshot.value.stops.find((s) => s.id === stopId);
      if (!current) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const step = (e.shiftKey ? 10 : 1) * (e.key === "ArrowLeft" ? -1 : 1);
        this.#controller.setStopPosition(stopId, current.position + step);
        this.#notifyUserInput();
        this.#notifyUserChange();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        if (this.#controller.removeStop(stopId)) {
          this.#notifyUserInput();
          this.#notifyUserChange();
          this.#stopButtons.get(this.#controller.snapshot.activeStopId)?.focus();
        }
      }
    });

    return btn;
  }

  #reflectValueAttribute(css: string): void {
    this.#lastSyncedValue = css;
    if (this.getAttribute("value") !== css) {
      this.setAttribute("value", css);
    }
  }

  #notifyUserInput(): void {
    const css = this.#controller.toCss();
    this.#reflectValueAttribute(css);
    this._syncFormValue(css);
    this._emitInput(css);
  }

  #notifyUserChange(): void {
    const css = this.#controller.toCss();
    this.#reflectValueAttribute(css);
    this._syncFormValue(css);
    this._emitChange();
  }

  connectedCallback(): void {
    if (!this.#defaultCaptured) {
      const initial = this.getAttribute("value");
      if (initial) this.#controller.setGradient(initial);
      this.#defaultValue = this.#controller.toCss();
      this.#defaultCaptured = true;
    }
    if (!this.#unsubscribe) {
      this.#unsubscribe = this.#controller.subscribe((snap) => this.#render(snap));
    } else {
      this.#render(this.#controller.snapshot);
    }
    this._syncFormValue(this.#controller.toCss());
  }

  disconnectedCallback(): void {
    this.#unsubscribe?.();
    this.#unsubscribe = null;
  }

  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (oldVal === newVal) return;
    if (name === "value") {
      if (newVal === null || newVal === this.#lastSyncedValue) return;
      this.#lastSyncedValue = newVal;
      this.#controller.setGradient(newVal);
      this._syncFormValue(this.#controller.toCss());
      return;
    }
    this.#render(this.#controller.snapshot);
    if (name === "name" || name === "disabled") {
      this._syncFormValue(this.#controller.toCss());
    }
  }

  get value(): string {
    return this.#controller.toCss();
  }

  set value(next: string) {
    if (typeof next !== "string") return;
    if (!this.#controller.setGradient(next)) return;
    const css = this.#controller.toCss();
    this.#reflectValueAttribute(css);
    this._syncFormValue(css);
  }

  get snapshot(): GradientSnapshot {
    return this.#controller.snapshot;
  }

  set snapshot(next: GradientSnapshot) {
    if (!next?.value) return;
    if (!this.#controller.setGradient(next.value)) return;
    const css = this.#controller.toCss();
    this.#reflectValueAttribute(css);
    this._syncFormValue(css);
  }

  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }

  set disabled(on: boolean) {
    this.toggleAttribute("disabled", Boolean(on));
  }

  get theme(): string {
    return this.getAttribute("theme") ?? "";
  }

  set theme(next: string) {
    if (next) this.setAttribute("theme", next);
    else this.removeAttribute("theme");
  }

  get locale(): ColorPickerLocale {
    return this._getLocale();
  }

  set locale(next: ColorPickerLocale) {
    this.setAttribute("locale", normalizeLocale(next));
  }

  get name(): string {
    return this.getAttribute("name") ?? "";
  }

  set name(next: string) {
    if (next) this.setAttribute("name", next);
    else this.removeAttribute("name");
  }

  formResetCallback(): void {
    this.#angleFocused = false;
    this.#controller.setGradient(this.#defaultValue);
    const css = this.#controller.toCss();
    this.#reflectValueAttribute(css);
    this._syncFormValue(css);
  }

  protected _updateDisabledState(): void {
    this.#render(this.#controller.snapshot);
    this._syncFormValue(this.#controller.toCss());
  }

  #render(snap: GradientSnapshot): void {
    const disabled = this._isEffectivelyDisabled();
    const { type, angle, stops } = snap.value;

    this._applyRootPresentation(this.#root);

    this.#preview.style.setProperty("--cp-gradient", snap.css);
    this.#bar.style.setProperty("--cp-gradient", formatGradient({ type: "linear", angle: 90, stops }));

    // Reconcile stop buttons by id to preserve focus
    const activeIds = new Set(stops.map((s) => s.id));
    for (const [id, btn] of this.#stopButtons.entries()) {
      if (!activeIds.has(id)) {
        btn.remove();
        this.#stopButtons.delete(id);
      }
    }
    for (const stop of stops) {
      let btn = this.#stopButtons.get(stop.id);
      if (!btn) {
        btn = this.#createStopButton(stop.id);
        this.#stopButtons.set(stop.id, btn);
        this.#bar.appendChild(btn);
      }
      const isActive = stop.id === snap.activeStopId;
      btn.style.left = `${stop.position}%`;
      btn.style.setProperty("--cp-stop-color", toSafeCssColor(stop.color));
      btn.setAttribute("aria-label", `Color stop ${stop.color} at ${Math.round(stop.position)}%`);
      btn.setAttribute("aria-pressed", String(isActive));
      if (isActive) btn.setAttribute("data-active", "true");
      else btn.removeAttribute("data-active");
      btn.disabled = disabled;
    }

    // Controls
    this.#typeSelect.value = type;
    this.#typeSelect.disabled = disabled;

    const showAngle = type !== "radial";
    this.#angleInput.hidden = !showAngle;
    this.#angleInput.disabled = disabled;
    if (!this.#angleFocused) {
      this.#angleInput.value = String(Math.round(angle * 100) / 100);
    }

    this.#addBtn.disabled = disabled;
    this.#removeBtn.disabled = disabled || stops.length <= 2;

    // Embedded picker synced to active stop
    const activeColor = parseColor(snap.activeStop.color);
    const hasAlpha = Boolean(activeColor && activeColor.a < 1);
    const activeHex = activeColor ? rgbaToHex(activeColor, hasAlpha) : snap.activeStop.color;
    this.#picker.enableAlpha = hasAlpha;
    if (this.#picker.value.toUpperCase() !== activeHex.toUpperCase()) {
      this.#picker.value = activeHex;
    }
    this.#picker.disabled = disabled;
    this.#picker.locale = this._getLocale();
    const theme = this.getAttribute("theme");
    if (theme) this.#picker.setAttribute("theme", theme);
    else this.#picker.removeAttribute("theme");
    const explicitDir = this.getAttribute("dir");
    if (explicitDir === "ltr" || explicitDir === "rtl") this.#picker.setAttribute("dir", explicitDir);
    else this.#picker.removeAttribute("dir");
  }
}
