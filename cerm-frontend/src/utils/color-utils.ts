/**
 * Converts a 3-digit (#RGB), 6-digit (#RRGGBB), or 8-digit (#RRGGBBAA) hex
 * color string into an `rgba(r, g, b, alpha)` CSS string.
 * Falls back to a slate color if the hex input is invalid.
 */
export function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.trim().replace(/^#/, "");
  const clampedAlpha = Math.min(1, Math.max(0, alpha));

  let rgbHex = normalized;
  if (normalized.length === 3 || normalized.length === 4) {
    rgbHex = normalized
      .slice(0, 3)
      .split("")
      .map((char) => char + char)
      .join("");
  } else if (normalized.length >= 6) {
    rgbHex = normalized.slice(0, 6);
  } else {
    return `rgba(100, 116, 139, ${clampedAlpha})`;
  }

  if (!/^[0-9a-fA-F]{6}$/.test(rgbHex)) {
    return `rgba(100, 116, 139, ${clampedAlpha})`;
  }

  const num = parseInt(rgbHex, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;

  return `rgba(${r}, ${g}, ${b}, ${clampedAlpha})`;
}