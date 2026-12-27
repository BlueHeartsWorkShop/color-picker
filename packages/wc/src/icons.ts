const SVG_NS = "http://www.w3.org/2000/svg";

function createIcon(size: number, children: Array<{ tag: string; attrs: Record<string, string> }>): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  for (const child of children) {
    const el = document.createElementNS(SVG_NS, child.tag);
    for (const [key, value] of Object.entries(child.attrs)) {
      el.setAttribute(key, value);
    }
    svg.appendChild(el);
  }
  return svg;
}

export function createCopyIcon(): SVGSVGElement {
  return createIcon(14, [
    { tag: "rect", attrs: { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" } },
    { tag: "path", attrs: { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" } },
  ]);
}

export function createCheckIcon(): SVGSVGElement {
  return createIcon(14, [{ tag: "path", attrs: { d: "M20 6 9 17l-5-5" } }]);
}

export function createCloseIcon(): SVGSVGElement {
  return createIcon(14, [
    { tag: "path", attrs: { d: "M18 6 6 18" } },
    { tag: "path", attrs: { d: "m6 6 12 12" } },
  ]);
}
