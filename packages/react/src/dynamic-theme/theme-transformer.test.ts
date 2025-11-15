import { ThemeTransformer } from './theme-transformer';
import type { ThemeParams } from './adapter-engine';

// Mock theme for testing
const mockTheme = {
  tokens: {
    colors: {
      primary: '#3182ce',
      secondary: '#805ad5',
      text: {
        primary: '#2d3748',
        secondary: '#718096'
      },
      background: '#ffffff'
    },
    fonts: {
      body: 'Inter, sans-serif',
      heading: 'Poppins, sans-serif'
    },
    spacing: {
      1: '4px',
      2: '8px',
      3: '12px'
    },
    fontSizes: {
      xs: '12px',
      sm: '14px',
      md: '16px'
    }
  },
  semanticTokens: {
    colors: {
      'bg.surface': 'tokens.colors.background'
    }
  }
};

describe('ThemeTransformer', () => {
  const transformer = new ThemeTransformer();

  describe('deepClone', () => {
    it('should deep clone objects correctly', () => {
      const cloned = (transformer as any).deepClone(mockTheme);
      
      // Verify deep clone
      expect(cloned).toEqual(mockTheme);
      expect(cloned).not.toBe(mockTheme);
      expect(cloned.tokens).not.toBe(mockTheme.tokens);
      expect(cloned.tokens.colors).not.toBe(mockTheme.tokens.colors);
      
      // Modify cloned theme to ensure deep copy
      cloned.tokens.colors.primary = '#ff0000';
      expect(mockTheme.tokens.colors.primary).not.toBe('#ff0000');
    });
  });

  describe('adjustContrast', () => {
    it('should increase contrast when ratio > 1', () => {
      const theme = (transformer as any).deepClone(mockTheme);
      const contrastedTheme = (transformer as any).adjustContrast(theme, 1.5);
      
      expect(contrastedTheme).not.toBe(theme);
      expect(contrastedTheme.tokens.colors.primary).not.toBe(mockTheme.tokens.colors.primary);
    });

    it('should decrease contrast when ratio < 1', () => {
      const theme = (transformer as any).deepClone(mockTheme);
      const contrastedTheme = (transformer as any).adjustContrast(theme, 0.5);
      
      expect(contrastedTheme).not.toBe(theme);
      expect(contrastedTheme.tokens.colors.primary).not.toBe(mockTheme.tokens.colors.primary);
    });

    it('should return original theme when ratio === 1', () => {
      const theme = (transformer as any).deepClone(mockTheme);
      const contrastedTheme = (transformer as any).adjustContrast(theme, 1);
      
      expect(contrastedTheme).toBe(theme); // Should return same object reference
    });
  });

  describe('adjustColorTemperature', () => {
    it('should make colors warmer when temperature > 0.5', () => {
      const theme = (transformer as any).deepClone(mockTheme);
      const warmTheme = (transformer as any).adjustColorTemperature(theme, 0.8);
      
      expect(warmTheme).not.toBe(theme);
      expect(warmTheme.tokens.colors.primary).not.toBe(mockTheme.tokens.colors.primary);
    });

    it('should make colors cooler when temperature < 0.5', () => {
      const theme = (transformer as any).deepClone(mockTheme);
      const coolTheme = (transformer as any).adjustColorTemperature(theme, 0.2);
      
      expect(coolTheme).not.toBe(theme);
      expect(coolTheme.tokens.colors.primary).not.toBe(mockTheme.tokens.colors.primary);
    });

    it('should return original theme when temperature === 0.5', () => {
      const theme = (transformer as any).deepClone(mockTheme);
      const sameTheme = (transformer as any).adjustColorTemperature(theme, 0.5);
      
      expect(sameTheme).toBe(theme); // Should return same object reference
    });
  });

  describe('transform', () => {
    it('should apply all transformations correctly', () => {
      const params: ThemeParams = {
        contrastRatio: 1.2,
        fontSizeScale: 1.1,
        spacingScale: 1.1,
        motionIntensity: 2,
        colorTemperature: 0.7,
        focusVisibility: 2
      };

      const transformedTheme = transformer.transform(mockTheme, params);
      
      expect(transformedTheme).not.toBe(mockTheme);
      expect(transformedTheme.tokens.colors.primary).not.toBe(mockTheme.tokens.colors.primary);
      expect(transformedTheme.tokens.fontSizes.xs).toBe('13.2px'); // 12px * 1.1
      expect(transformedTheme.tokens.spacing['1']).toBe('4.4px'); // 4px * 1.1
    });
  });
});