import { CORE_STYLES } from "./generated-styles";

let sharedSheet: CSSStyleSheet | null = null;

function getSharedSheet(): CSSStyleSheet | null {
  if (sharedSheet) return sharedSheet;
  if (typeof CSSStyleSheet !== "undefined" && typeof CSSStyleSheet.prototype.replaceSync === "function") {
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CORE_STYLES);
      sharedSheet = sheet;
      return sheet;
    } catch {
      return null;
    }
  }
  return null;
}

export function attachStyles(shadow: ShadowRoot): void {
  const sheet = getSharedSheet();
  if (sheet && "adoptedStyleSheets" in shadow) {
    try {
      shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, sheet];
      return;
    } catch {
      // Fall back to <style> if adoptedStyleSheets assignment is unsupported.
    }
  }
  if (shadow.querySelector("style[data-cp-styles]")) return;
  const style = document.createElement("style");
  style.setAttribute("data-cp-styles", "true");
  style.textContent = CORE_STYLES;
  shadow.prepend(style);
}
