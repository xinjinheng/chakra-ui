import type { ThemeParams } from './adapter-engine';
import { hexToRgb, rgbToHsl, hslToHex } from '../accessibility/utils/color-utils';
import type { Tokens, SemanticTokens } from '../styled-system';

export interface TransformedTheme {
  tokens: Partial<Tokens>;
  semanticTokens: Partial<SemanticTokens>;
  styles: any;
}

export class ThemeTransformer {
  // Efficient deep clone for theme objects
  private deepClone<T>(obj: T): T {
    if (obj === null || typeof obj !== 'object') return obj;
    
    // Handle arrays
    if (Array.isArray(obj)) {
      return obj.map(item => this.deepClone(item)) as unknown as T;
    }
    
    // Handle objects
    const cloned: any = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        cloned[key] = this.deepClone((obj as any)[key]);
      }
    }
    
    return cloned;
  }

  public transform(originalTheme: any, params: ThemeParams): TransformedTheme {
    const { contrastRatio, fontSizeScale, spacingScale, motionIntensity, colorTemperature, focusVisibility } = params;

    // Create an efficient copy of the theme to modify
    const theme = this.deepClone(originalTheme);

    // Adjust contrast ratio
    const contrastedTheme = this.adjustContrast(theme, contrastRatio);
    
    // Adjust font sizes
    const scaledFonts = this.scaleFonts(contrastedTheme, fontSizeScale);
    
    // Adjust spacing
    const scaledSpacing = this.scaleSpacing(scaledFonts, spacingScale);
    
    // Adjust motion intensity
    const adjustedMotion = this.adjustMotion(scaledSpacing, motionIntensity);
    
    // Adjust color temperature
    const coloredTheme = this.adjustColorTemperature(adjustedMotion, colorTemperature);
    
    // Adjust focus visibility
    const focusedTheme = this.adjustFocusVisibility(coloredTheme, focusVisibility);

    return { ...focusedTheme };
  }

  // Adjust color contrast based on WCAG standards
  private adjustContrast(theme: any, ratio: number): any {
    if (!theme.tokens?.colors || ratio === 1) return theme;

    // Contrast adjustment factor: 1 = no change, >1 = increase contrast, <1 = decrease contrast
    const adjustColorContrast = (color: string): string => {
      const rgb = hexToRgb(color);
      if (!rgb) return color;

      // Convert to HSL for easier contrast adjustment
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

      // Adjust lightness based on contrast ratio
      // For simplicity, we're adjusting lightness directly
      // In more advanced implementation, we'd calculate luminance and adjust accordingly
      const newLightness = Math.max(0, Math.min(1, hsl.l * ratio));

      // Convert back to hex
      return hslToHex({ ...hsl, l: newLightness });
    };

    const traverseColors = (colors: any): any => {
      const result: any = {};
      for (const [key, value] of Object.entries(colors)) {
        if (typeof value === 'string') {
          result[key] = adjustColorContrast(value);
        } else if (typeof value === 'object' && value !== null) {
          result[key] = traverseColors(value);
        } else {
          result[key] = value;
        }
      }
      return result;
    };

    return {
      ...theme,
      tokens: {
        ...theme.tokens,
        colors: traverseColors(theme.tokens.colors)
      }
    };
  }

  private scaleFonts(theme: any, scale: number): any {
    if (!theme.tokens?.fontSizes) return theme;

    const scaledFontSizes: any = {};
    for (const [key, value] of Object.entries(theme.tokens.fontSizes)) {
      if (typeof value === 'number') {
        scaledFontSizes[key] = value * scale;
      } else if (typeof value === 'string' && value.endsWith('px')) {
        scaledFontSizes[key] = `${parseFloat(value) * scale}px`;
      } else {
        scaledFontSizes[key] = value;
      }
    }

    return {
      ...theme,
      tokens: {
        ...theme.tokens,
        fontSizes: scaledFontSizes
      }
    };
  }

  private scaleSpacing(theme: any, scale: number): any {
    if (!theme.tokens?.spacing) return theme;

    const scaledSpacing: any = {};
    for (const [key, value] of Object.entries(theme.tokens.spacing)) {
      if (typeof value === 'number') {
        scaledSpacing[key] = value * scale;
      } else if (typeof value === 'string' && value.endsWith('px')) {
        scaledSpacing[key] = `${parseFloat(value) * scale}px`;
      } else {
        scaledSpacing[key] = value;
      }
    }

    return {
      ...theme,
      tokens: {
        ...theme.tokens,
        spacing: scaledSpacing
      }
    };
  }

  private adjustMotion(theme: any, intensity: number): any {
    if (!theme.tokens?.durations || !theme.tokens?.easings) return theme;

    const adjustedDurations: any = {};
    for (const [key, value] of Object.entries(theme.tokens.durations)) {
      if (typeof value === 'number') {
        adjustedDurations[key] = value * intensity;
      } else if (typeof value === 'string' && value.endsWith('ms')) {
        adjustedDurations[key] = `${parseInt(value) * intensity}ms`;
      } else {
        adjustedDurations[key] = value;
      }
    }

    return {
      ...theme,
      tokens: {
        ...theme.tokens,
        durations: adjustedDurations
      }
    };
  }

  // Adjust color temperature (0 = cool, 1 = warm)
  private adjustColorTemperature(theme: any, temperature: number): any {
    if (!theme.tokens?.colors || temperature === 0.5) return theme;

    // Temperature adjustment: 0 = cool (add blue), 1 = warm (add red)
    const adjustTemperature = (color: string): string => {
      const rgb = hexToRgb(color);
      if (!rgb) return color;

      // Add warmth (red) or coolness (blue) based on temperature
      const redAdjustment = Math.round((temperature - 0.5) * 50);
      const blueAdjustment = Math.round((0.5 - temperature) * 50);

      const newR = Math.max(0, Math.min(255, rgb.r + redAdjustment));
      const newB = Math.max(0, Math.min(255, rgb.b + blueAdjustment));

      // Convert to HSL to maintain saturation and lightness
      const hsl = rgbToHsl(newR, rgb.g, newB);
      return hslToHex(hsl);
    };

    const traverseColors = (colors: any): any => {
      const result: any = {};
      for (const [key, value] of Object.entries(colors)) {
        if (typeof value === 'string') {
          result[key] = adjustTemperature(value);
        } else if (typeof value === 'object' && value !== null) {
          result[key] = traverseColors(value);
        } else {
          result[key] = value;
        }
      }
      return result;
    };

    return {
      ...theme,
      tokens: {
        ...theme.tokens,
        colors: traverseColors(theme.tokens.colors)
      }
    };
  }

  private adjustFocusVisibility(theme: any, visibility: number): any {
    if (!theme.tokens?.colors?.colorPalette?.focusRing) return theme;

    // Avoid JSON.parse(JSON.stringify) for better performance
    const adjustedTheme = this.deepClone(theme);
    // Increase focus ring width based on visibility
    adjustedTheme.tokens.colors.colorPalette.focusRing = `${adjustedTheme.tokens.colors.colorPalette.focusRing}${visibility > 1 ? `aa` : ''}`;

    return adjustedTheme;
  }
}

export const themeTransformer = new ThemeTransformer();