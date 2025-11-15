import { throttle } from '../utils';

interface UserBehavior {
  type: 'click' | 'hover' | 'scroll' | 'keyboard';
  timestamp: number;
  target: string;
  duration?: number;
}

interface BehaviorStats {
  clickFrequency: number;
  hoverDuration: number;
  scrollSpeed: number;
  keyboardUsage: number;
  interactionIntensity: number;
}

export class BehaviorAnalyzer {
  private behaviors: UserBehavior[] = [];
  private windowSize = 60000; // 1 minute window
  private stats: BehaviorStats = {
    clickFrequency: 0,
    hoverDuration: 0,
    scrollSpeed: 0,
    keyboardUsage: 0,
    interactionIntensity: 0
  };
  private updateThrottle = throttle(this.updateStats.bind(this), 1000);

  constructor() {
    this.initEventListeners();
  }

  private initEventListeners() {
    if (typeof window !== 'undefined') {
      // Click events
      window.addEventListener('click', (e) => this.trackBehavior('click', e.target as HTMLElement));
      
      // Hover events
      let hoverStart = 0;
      let hoverTarget: HTMLElement | null = null;
      
      window.addEventListener('mouseenter', (e) => {
        hoverStart = Date.now();
        hoverTarget = e.target as HTMLElement;
      });
      
      window.addEventListener('mouseleave', (e) => {
        if (hoverTarget === e.target) {
          const duration = Date.now() - hoverStart;
          this.trackBehavior('hover', e.target as HTMLElement, duration);
          hoverTarget = null;
        }
      });
      
      // Keyboard events
      window.addEventListener('keydown', (e) => this.trackBehavior('keyboard', e.target as HTMLElement));
      
      // Scroll events
      let lastScrollTop = 0;
      let scrollStartTime = 0;
      
      window.addEventListener('scroll', () => {
        if (!scrollStartTime) {
          scrollStartTime = Date.now();
        }
        
        const currentScrollTop = window.scrollY;
        const timeDiff = Date.now() - scrollStartTime;
        
        if (timeDiff > 0) {
          const speed = Math.abs(currentScrollTop - lastScrollTop) / timeDiff;
          this.stats.scrollSpeed = speed;
        }
        
        lastScrollTop = currentScrollTop;
        scrollStartTime = Date.now();
      });
    }
  }

  private trackBehavior(type: UserBehavior['type'], target: HTMLElement, duration?: number) {
    const behavior: UserBehavior = {
      type,
      timestamp: Date.now(),
      target: this.getTargetIdentifier(target),
      duration
    };

    this.behaviors.push(behavior);
    this.behaviors = this.behaviors.filter(
      b => Date.now() - b.timestamp < this.windowSize
    );

    this.updateThrottle();
  }

  private getTargetIdentifier(target: HTMLElement): string {
    // Get a simple identifier for the target
    if (target.id) return `#${target.id}`;
    if (target.className) return `.${target.className.split(' ')[0]}`;
    return target.tagName.toLowerCase();
  }

  private updateStats() {
    const now = Date.now();
    const recentBehaviors = this.behaviors.filter(
      b => now - b.timestamp < this.windowSize
    );

    const clickCount = recentBehaviors.filter(b => b.type === 'click').length;
    const hoverTotal = recentBehaviors
      .filter(b => b.type === 'hover' && b.duration)
      .reduce((sum, b) => sum + (b.duration || 0), 0);
    const keyboardCount = recentBehaviors.filter(b => b.type === 'keyboard').length;

    this.stats = {
      clickFrequency: clickCount / (this.windowSize / 1000), // clicks per second
      hoverDuration: hoverTotal / 1000, // total hover time in seconds
      scrollSpeed: this.stats.scrollSpeed, // pixels per millisecond
      keyboardUsage: keyboardCount / (this.windowSize / 1000), // keystrokes per second
      interactionIntensity: (clickCount + keyboardCount) / (this.windowSize / 1000) // interactions per second
    };
  }

  public getStats(): BehaviorStats {
    return { ...this.stats };
  }

  public reset() {
    this.behaviors = [];
    this.stats = {
      clickFrequency: 0,
      hoverDuration: 0,
      scrollSpeed: 0,
      keyboardUsage: 0,
      interactionIntensity: 0
    };
  }
}

export const behaviorAnalyzer = new BehaviorAnalyzer();