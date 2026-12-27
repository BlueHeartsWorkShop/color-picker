import { describe, expect, it } from "vitest";
import { type ColorPickerLabels, type ColorPickerLocale, describeColor, getLabels, getLocaleDirection } from "./i18n";

const ALL_LOCALES: readonly ColorPickerLocale[] = ["en", "ko", "ja", "zh", "ar", "es", "fr", "de", "pt"];
const STRING_LABEL_KEYS: readonly (keyof ColorPickerLabels)[] = [
  "colorArea",
  "hueSlider",
  "alphaSlider",
  "colorWheel",
  "eyedropper",
  "formatToggle",
  "copyColor",
  "copied",
  "clearColor",
  "openPicker",
  "emptyColor",
  "contrastLabel",
  "colorPicker",
  "recentColors",
  "colorSwatches",
  "hexValue",
  "red",
  "green",
  "blue",
  "alphaPercentage",
  "hueChannel",
  "saturationPercentage",
  "lightnessPercentage",
  "oklchLightnessPercentage",
  "oklchChroma",
  "oklchHue",
];

describe("i18n", () => {
  describe("getLocaleDirection", () => {
    it("returns rtl for ar and ltr for all other locales", () => {
      for (const locale of ALL_LOCALES) {
        expect(getLocaleDirection(locale)).toBe(locale === "ar" ? "rtl" : "ltr");
      }
      expect(getLocaleDirection()).toBe("ltr");
    });
  });

  describe("getLabels", () => {
    const enLabels = getLabels("en");

    it.each(ALL_LOCALES)("provides non-empty labels and helper functions for %s", (locale) => {
      const labels = getLabels(locale);

      for (const key of STRING_LABEL_KEYS) {
        const value = labels[key];
        expect(typeof value).toBe("string");
        expect((value as string).trim().length).toBeGreaterThan(0);
      }

      if (locale !== "en") {
        // Every non-English locale should translate core UI labels distinctly from English
        expect(labels.colorPicker).not.toBe(enLabels.colorPicker);
        expect(labels.copyColor).not.toBe(enLabels.copyColor);
        expect(labels.copied).not.toBe(enLabels.copied);
        expect(labels.clearColor).not.toBe(enLabels.clearColor);
        expect(labels.emptyColor).not.toBe(enLabels.emptyColor);
        expect(labels.openPicker).not.toBe(enLabels.openPicker);
        expect(labels.contrastLabel).not.toBe(enLabels.contrastLabel);
        expect(labels.formatValue("rgb")).not.toBe(enLabels.formatValue("rgb"));
        expect(labels.selectColor("#FF0000")).not.toBe(enLabels.selectColor("#FF0000"));
      }

      const formatText = labels.formatValue("oklch");
      expect(formatText).toContain("OKLCH");

      const selectText = labels.selectColor("#3B82F6");
      expect(selectText).toContain("#3B82F6");

      expect(labels.describeColor({ h: 0, s: 1, v: 1, a: 1 })).toBe(describeColor({ h: 0, s: 1, v: 1, a: 1 }, locale));
    });

    it("merges partial overrides cleanly without mutating defaults", () => {
      const overridden = getLabels("es", {
        copyColor: "Copiar valor",
        selectColor: (hex) => `Elegir ${hex}`,
      });

      expect(overridden.copyColor).toBe("Copiar valor");
      expect(overridden.selectColor("#00FF00")).toBe("Elegir #00FF00");
      expect(overridden.copied).toBe("Copiado");
      expect(overridden.colorPicker).toBe("Selector de color");
      expect(getLabels("es").copyColor).toBe("Copiar color");
    });

    it("falls back to English for unknown locales at runtime", () => {
      const fallback = getLabels("xx" as ColorPickerLocale);
      expect(fallback.colorPicker).toBe(enLabels.colorPicker);
      expect(describeColor({ h: 0, s: 0, v: 0, a: 1 }, "xx" as ColorPickerLocale)).toBe("black");
    });
  });

  describe("describeColor", () => {
    it.each(ALL_LOCALES)("describes achromatic, chromatic, and alpha colors for %s", (locale) => {
      const black = describeColor({ h: 0, s: 0, v: 0.02, a: 1 }, locale);
      const white = describeColor({ h: 0, s: 0.02, v: 0.98, a: 1 }, locale);
      const lightGray = describeColor({ h: 0, s: 0.02, v: 0.8, a: 1 }, locale);
      const gray = describeColor({ h: 0, s: 0.02, v: 0.5, a: 1 }, locale);
      const darkGray = describeColor({ h: 0, s: 0.02, v: 0.25, a: 1 }, locale);

      const darkRed = describeColor({ h: 0, s: 0.6, v: 0.3, a: 1 }, locale);
      const lightBlue = describeColor({ h: 240, s: 0.45, v: 0.95, a: 1 }, locale);
      const mutedGreen = describeColor({ h: 120, s: 0.25, v: 0.6, a: 1 }, locale);
      const vibrantRed = describeColor({ h: 0, s: 0.95, v: 1, a: 1 }, locale);
      const semiTransparent = describeColor({ h: 0, s: 0.95, v: 1, a: 0.5 }, locale);

      for (const value of [
        black,
        white,
        lightGray,
        gray,
        darkGray,
        darkRed,
        lightBlue,
        mutedGreen,
        vibrantRed,
        semiTransparent,
      ]) {
        expect(value.trim().length).toBeGreaterThan(0);
      }

      expect(black).not.toBe(white);
      expect(lightGray).not.toBe(darkGray);
      expect(gray).not.toBe(darkGray);
      expect(darkRed).not.toBe(vibrantRed);
      expect(lightBlue).not.toBe(darkRed);
      expect(mutedGreen).not.toBe(vibrantRed);
      expect(semiTransparent).toContain("50");
      expect(semiTransparent).not.toBe(vibrantRed);
      expect(semiTransparent.startsWith(vibrantRed)).toBe(true);
    });

    it("uses natural modifier placement for European locales", () => {
      expect(describeColor({ h: 0, s: 0.6, v: 0.3, a: 1 }, "es")).toBe("rojo oscuro");
      expect(describeColor({ h: 0, s: 0.6, v: 0.3, a: 1 }, "fr")).toBe("rouge foncé");
      expect(describeColor({ h: 0, s: 0.6, v: 0.3, a: 1 }, "de")).toBe("dunkles Rot");
      expect(describeColor({ h: 0, s: 0.6, v: 0.3, a: 1 }, "pt")).toBe("vermelho escuro");

      expect(describeColor({ h: 240, s: 0.45, v: 0.95, a: 1 }, "es")).toBe("azul claro");
      expect(describeColor({ h: 240, s: 0.45, v: 0.95, a: 1 }, "fr")).toBe("bleu clair");
      expect(describeColor({ h: 240, s: 0.45, v: 0.95, a: 1 }, "de")).toBe("helles Blau");
      expect(describeColor({ h: 240, s: 0.45, v: 0.95, a: 1 }, "pt")).toBe("azul claro");

      expect(describeColor({ h: 120, s: 0.25, v: 0.6, a: 1 }, "es")).toBe("verde apagado");
      expect(describeColor({ h: 120, s: 0.25, v: 0.6, a: 1 }, "fr")).toBe("vert atténué");
      expect(describeColor({ h: 120, s: 0.25, v: 0.6, a: 1 }, "de")).toBe("gedecktes Grün");
      expect(describeColor({ h: 120, s: 0.25, v: 0.6, a: 1 }, "pt")).toBe("verde suave");

      expect(describeColor({ h: 0, s: 0.95, v: 1, a: 0.5 }, "es")).toBe("rojo vibrante, 50% de opacidad");
      expect(describeColor({ h: 0, s: 0.95, v: 1, a: 0.5 }, "fr")).toBe("rouge vif, opacité 50 %");
      expect(describeColor({ h: 0, s: 0.95, v: 1, a: 0.5 }, "de")).toBe("kräftiges Rot, 50 % Deckkraft");
      expect(describeColor({ h: 0, s: 0.95, v: 1, a: 0.5 }, "pt")).toBe("vermelho vibrante, 50% de opacidade");
    });

    it("normalizes out-of-range hues and clamps s/v/a", () => {
      expect(describeColor({ h: -30, s: 1.5, v: 1.5, a: 2 }, "es")).toBe("rosa vibrante");
      expect(describeColor({ h: 360, s: 0.95, v: 1, a: -1 }, "fr")).toBe("rouge vif, opacité 0 %");
    });
  });
});
