// Color utilities for accessibility contrast calculations

export interface RGBColor {
  r: number;
  g: number;
  b: number;
}

export interface HSLColor {
  h: number;
  s: number;
  l: number;
}

/**
 * Convert a hex color string to RGB
 * @param hex Hex color string (e.g., #ffffff, #fff, ffffff)
 */
export function hexToRgb(hex: string): RGBColor | null {
  // Normalize hex string
  hex = hex.replace(/^#/, '');
  if (hex.length === 3) {
    hex = hex.repeat(2);
  }
  if (hex.length !== 6) {
    return null;
  }

  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  return { r, g, b };
}

/**
 * Convert RGB to HSL
 */
/**
 * Convert HSL to RGB
 */
export function hslToRgb(h: number, s: number, l: number): RGBColor {
  let r, g, b;

  if (s === 0) {
    r = g = b = l; // achromatic
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h / 360 + 1/3);
    g = hue2rgb(p, q, h / 360);
    b = hue2rgb(p, q, h / 360 - 1/3);
  }

  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

/**
 * Convert RGB to HSL
 */
export function rgbToHsl(r: number, g: number, b: number): HSLColor {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0; // achromatic
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
      default:
        h = 0;
    }

    h /= 6;
  }

  return { h: h * 360, s, l };
}

/**
 * Calculate relative luminance
 */
export function calculateLuminance(r: number, g: number, b: number): number {
  const sRGB = [r, g, b].map(c => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2];
}

/**
 * Calculate contrast ratio between two colors
 */
/**
 * Convert RGB to Hex
 */
export function rgbToHex(r: number, g: number, b: number): string {
  return "#" + [r, g, b].map(x => {
    const hex = x.toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  }).join("");
}

/**
 * Convert HSL to Hex
 */
export function hslToHex(hsl: HSLColor): string {
  const rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
  return rgbToHex(rgb.r, rgb.g, rgb.b);
}

/**
 * Calculate contrast ratio between two colors
 */
export function calculateContrastRatio(color1: RGBColor, color2: RGBColor): number {
  const l1 = calculateLuminance(color1.r, color1.g, color1.b);
  const l2 = calculateLuminance(color2.r, color2.g, color2.b);

  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);

  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Get computed color from element
 */
export function getComputedColor(element: Element): { color: string; backgroundColor: string } {
  const styles = window.getComputedStyle(element);
  return { color: styles.color, backgroundColor: styles.backgroundColor };
}

/**
 * Extract RGB values from computed color string
 */
export function extractRgb(colorString: string): RGBColor | null {
  // Handle rgb() format
  const rgbMatch = colorString.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (rgbMatch) {
    return { r: parseInt(rgbMatch[1]), g: parseInt(rgbMatch[2]), b: parseInt(rgbMatch[3]) };
  }

  // Handle rgba() format (ignore alpha)
  const rgbaMatch = colorString.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*(\d+(\.\d+)?)\)/);
  if (rgbaMatch) {
    return { r: parseInt(rgbaMatch[1]), g: parseInt(rgbaMatch[2]), b: parseInt(rgbaMatch[3]) };
  }

  // Handle hex format
  const hexMatch = colorString.match(/#[0-9a-fA-F]{3,6}/);
  if (hexMatch) {
    return hexToRgb(hexMatch[0]);
  }

  // Handle named colors
  const colorNameMap: Record<string, string> = {
    'black': '#000000',
    'white': '#ffffff',
    'red': '#ff0000',
    'green': '#008000',
    'blue': '#0000ff',
    'yellow': '#ffff00',
    'cyan': '#00ffff',
    'magenta': '#ff00ff',
    'gray': '#808080',
    'silver': '#c0c0c0',
    'maroon': '#800000',
    'purple': '#800080',
    'olive': '#808000',
    'navy': '#000080',
    'teal': '#008080'
  };

  if (colorNameMap[colorString.toLowerCase()]) {
    return hexToRgb(colorNameMap[colorString.toLowerCase()]);
  }

  return null;
}

/**
 * Check if a color is transparent
 */
export function isTransparent(color: string): boolean {
  return color === 'transparent' || color.includes('rgba') && color.endsWith(', 0)');
}

/**
 * Get inherited color from parent if current is transparent
 */
export function getNonTransparentBackgroundColor(element: Element): string {
  let current: Element | null = element;
  let bgColor: string;

  while (current) {
    bgColor = window.getComputedStyle(current).backgroundColor;
    if (!isTransparent(bgColor)) {
      return bgColor;
    }
    current = current.parentElement;
  }

  // Fallback to white if no non-transparent background found
  return 'rgb(255, 255, 255)';
}
