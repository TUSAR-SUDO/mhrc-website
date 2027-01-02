let counter = 0;

/** Returns a page-unique id prefix for inline SVG gradients and filters. */
export function nextSvgId(prefix = 'svg'): string {
  counter += 1;
  return `${prefix}-${counter}`;
}
