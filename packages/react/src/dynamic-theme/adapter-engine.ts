import { behaviorAnalyzer } from './behavior-analyzer';
import { environmentSensor } from './environment-sensor';

export interface ThemeParams {
  contrastRatio: number;
  fontSizeScale: number;
  spacingScale: number;
  motionIntensity: number;
  colorTemperature: number;
  focusVisibility: number;
}

export interface ThemeAdaptationRule {
  name: string;
  condition: (context: { behavior: any; environment: any; content: any }) => boolean;
  apply: (context: { behavior: any; environment: any; content: any }) => Partial<ThemeParams>;
  priority: number;
}

export class AdapterEngine {
  private rules: ThemeAdaptationRule[] = [];
  private baseParams: ThemeParams = {
    contrastRatio: 1.5,
    fontSizeScale: 1.0,
    spacingScale: 1.0,
    motionIntensity: 1.0,
    colorTemperature: 0.5,
    focusVisibility: 1.0
  };
  private currentParams: ThemeParams = { ...this.baseParams };
  private transitionSpeed = 300; // ms for smooth transitions

  constructor() {
    // Register default adaptation rules
    this.registerDefaultRules();
  }

  private registerDefaultRules() {
    // High interaction intensity - increase focus visibility
    this.registerRule({
      name: 'high-interaction-focus',
      condition: (ctx) => ctx.behavior.interactionIntensity > 2,
      apply: () => ({ focusVisibility: 1.5 }),
      priority: 10
    });

    // Low screen brightness - increase contrast
    this.registerRule({
      name: 'low-brightness-contrast',
      condition: (ctx) => ctx.environment.screenBrightness < 0.3,
      apply: () => ({ contrastRatio: 2.0 }),
      priority: 20
    });

    // Large screen - increase spacing and font size
    this.registerRule({
      name: 'large-screen-scaling',
      condition: (ctx) => ctx.environment.screenSize.width > 1400,
      apply: () => ({ fontSizeScale: 1.1, spacingScale: 1.1 }),
      priority: 15
    });

    // Reduced motion preference
    this.registerRule({
      name: 'reduced-motion',
      condition: (ctx) => ctx.environment.prefersReducedMotion,
      apply: () => ({ motionIntensity: 0.3 }),
      priority: 30
    });

    // High contrast preference
    this.registerRule({
      name: 'high-contrast-preference',
      condition: (ctx) => ctx.environment.prefersContrast === 'more',
      apply: () => ({ contrastRatio: 2.5 }),
      priority: 25
    });

    // Low contrast preference
    this.registerRule({
      name: 'low-contrast-preference',
      condition: (ctx) => ctx.environment.prefersContrast === 'less',
      apply: () => ({ contrastRatio: 1.0 }),
      priority: 25
    });
  }

  public registerRule(rule: ThemeAdaptationRule) {
    this.rules.push(rule);
    this.rules.sort((a, b) => b.priority - a.priority);
  }

  public unregisterRule(name: string) {
    this.rules = this.rules.filter(rule => rule.name !== name);
  }

  public setBaseParams(params: Partial<ThemeParams>) {
    this.baseParams = { ...this.baseParams, ...params };
  }

  public calculateThemeParams(contentType?: string): ThemeParams {
    const behavior = behaviorAnalyzer.getStats();
    const environment = environmentSensor.getData();
    const content = { type: contentType || 'default' };

    const context = { behavior, environment, content };
    let params = { ...this.baseParams };

    // Apply all matching rules in priority order
    for (const rule of this.rules) {
      if (rule.condition(context)) {
        params = { ...params, ...rule.apply(context) };
      }
    }

    // Ensure parameters stay within reasonable bounds
    params = this.clampParams(params);

    return params;
  }

  private clampParams(params: ThemeParams): ThemeParams {
    return {
      contrastRatio: Math.max(0.5, Math.min(3.0, params.contrastRatio)),
      fontSizeScale: Math.max(0.8, Math.min(1.5, params.fontSizeScale)),
      spacingScale: Math.max(0.7, Math.min(1.3, params.spacingScale)),
      motionIntensity: Math.max(0, Math.min(2.0, params.motionIntensity)),
      colorTemperature: Math.max(0, Math.min(1.0, params.colorTemperature)),
      focusVisibility: Math.max(0.5, Math.min(2.0, params.focusVisibility))
    };
  }

  public smoothTransition(toParams: ThemeParams, fromParams?: ThemeParams): ThemeParams {
    const startParams = fromParams || this.currentParams;
    const diff = this.transitionSpeed / 1000; // Normalize to 0-1

    const interpolate = (start: number, end: number) => start + (end - start) * diff;

    const newParams = {
      contrastRatio: interpolate(startParams.contrastRatio, toParams.contrastRatio),
      fontSizeScale: interpolate(startParams.fontSizeScale, toParams.fontSizeScale),
      spacingScale: interpolate(startParams.spacingScale, toParams.spacingScale),
      motionIntensity: interpolate(startParams.motionIntensity, toParams.motionIntensity),
      colorTemperature: interpolate(startParams.colorTemperature, toParams.colorTemperature),
      focusVisibility: interpolate(startParams.focusVisibility, toParams.focusVisibility)
    };

    this.currentParams = newParams;
    return newParams;
  }

  public getCurrentParams(): ThemeParams {
    return { ...this.currentParams };
  }
}

export const adapterEngine = new AdapterEngine();