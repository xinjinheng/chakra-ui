export interface EnvironmentData {
  screenBrightness: number;
  colorScheme: 'light' | 'dark' | 'system';
  screenSize: { width: number; height: number };
  batteryLevel: number | null;
  prefersReducedMotion: boolean;
  prefersContrast: 'more' | 'less' | 'no-preference';
  orientation: 'portrait' | 'landscape';
  devicePixelRatio: number;
}

export class EnvironmentSensor {
  private data: EnvironmentData;

  constructor() {
    this.data = this.getCurrentEnvironment();
    this.initEventListeners();
  }

  private getCurrentEnvironment(): EnvironmentData {
    const mediaQuery = window.matchMedia;
    const screenBrightness = this.getScreenBrightness();
    
    let colorScheme: 'light' | 'dark' | 'system' = 'light';
    if (mediaQuery('(prefers-color-scheme: dark)').matches) {
      colorScheme = 'dark';
    }

    return {
      screenBrightness,
      colorScheme,
      screenSize: {
        width: window.innerWidth,
        height: window.innerHeight
      },
      batteryLevel: this.getBatteryLevel(),
      prefersReducedMotion: mediaQuery('(prefers-reduced-motion: reduce)').matches,
      prefersContrast: this.getPrefersContrast(),
      orientation: window.innerHeight > window.innerWidth ? 'portrait' : 'landscape',
      devicePixelRatio: window.devicePixelRatio
    };
  }

  private getScreenBrightness(): number {
    if (typeof window !== 'undefined' && 'screen' in window) {
      // Try to get screen brightness if supported
      const screen = window.screen as any;
      if (screen.brightness != null) {
        return screen.brightness;
      }
    }
    return 0.5; // Default to medium brightness
  }

  private getBatteryLevel(): number | null {
    if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
      // Try to get battery level if supported
      (navigator as any).getBattery().then((battery: any) => {
        this.data.batteryLevel = battery.level;
      });
    }
    return null;
  }

  private getPrefersContrast(): 'more' | 'less' | 'no-preference' {
    const mediaQuery = window.matchMedia;
    if (mediaQuery('(prefers-contrast: more)').matches) return 'more';
    if (mediaQuery('(prefers-contrast: less)').matches) return 'less';
    return 'no-preference';
  }

  private initEventListeners() {
    if (typeof window !== 'undefined') {
      // Screen size changes
      window.addEventListener('resize', () => {
        this.data.screenSize = {
          width: window.innerWidth,
          height: window.innerHeight
        };
        this.data.orientation = window.innerHeight > window.innerWidth ? 'portrait' : 'landscape';
      });

      // Color scheme changes
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        this.data.colorScheme = e.matches ? 'dark' : 'light';
      });

      // Brightness changes (if supported)
      const screen = window.screen as any;
      if (screen.addEventListener && 'onbrightnesschange' in screen) {
        screen.addEventListener('brightnesschange', () => {
          this.data.screenBrightness = this.getScreenBrightness();
        });
      }
    }
  }

  public getData(): EnvironmentData {
    return { ...this.data };
  }

  public update() {
    this.data = this.getCurrentEnvironment();
  }
}

export const environmentSensor = new EnvironmentSensor();