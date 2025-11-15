import { performance } from 'perf_hooks';

export interface ComponentUsageData {
  componentName: string;
  renderCount: number;
  renderTime: number;
  propsSize: number;
  nestedDepth: number;
  updateFrequency: number;
  lastRender: number;
  props: any;
}

export interface PerformanceMetric {
  componentName: string;
  averageRenderTime: number;
  totalRenderTime: number;
  renderCount: number;
  propsSize: number;
  nestedDepth: number;
  updateFrequency: number;
  performanceScore: number;
}

export interface PerformanceBottleneck {
  componentName: string;
  type: 'high-render-count' | 'slow-render' | 'large-props' | 'deep-nesting';
  severity: 'low' | 'medium' | 'high';
  metric: PerformanceMetric;
  suggestion: string;
}

export class PerformanceAnalyzer {
  private componentData: Map<string, ComponentUsageData> = new Map();
  private windowSize = 5000; // 5 second window for metrics

  public trackRender(componentName: string, props: any, nestedDepth: number): void {
    const startTime = performance.now();

    // Calculate props size (simple approximation)
    const propsSize = JSON.stringify(props).length;

    const endTime = performance.now();
    const renderTime = endTime - startTime;

    const now = Date.now();

    let data = this.componentData.get(componentName);
    if (!data) {
      data = {
        componentName,
        renderCount: 0,
        renderTime: 0,
        propsSize,
        nestedDepth,
        updateFrequency: 0,
        lastRender: now,
        props
      };
    }

    data.renderCount++;
    data.renderTime += renderTime;
    data.propsSize = propsSize;
    data.nestedDepth = Math.max(data.nestedDepth, nestedDepth);
    data.updateFrequency = 1000 / (now - data.lastRender) || 0;
    data.lastRender = now;
    data.props = props;

    this.componentData.set(componentName, data);
  }

  public getMetrics(): PerformanceMetric[] {
    const metrics: PerformanceMetric[] = [];

    for (const [, data] of this.componentData.entries()) {
      const averageRenderTime = data.renderTime / data.renderCount;
      const performanceScore = this.calculatePerformanceScore(data);

      metrics.push({
        componentName: data.componentName,
        averageRenderTime,
        totalRenderTime: data.renderTime,
        renderCount: data.renderCount,
        propsSize: data.propsSize,
        nestedDepth: data.nestedDepth,
        updateFrequency: data.updateFrequency,
        performanceScore
      });
    }

    return metrics.sort((a, b) => a.performanceScore - b.performanceScore);
  }

  private calculatePerformanceScore(data: ComponentUsageData): number {
    // Simple scoring algorithm - lower is worse
    const renderTimeWeight = 0.4;
    const renderCountWeight = 0.3;
    const propsSizeWeight = 0.2;
    const nestedDepthWeight = 0.1;

    const score = 
      (data.renderTime / Math.max(data.renderCount, 1) * renderTimeWeight) +
      (data.renderCount * renderCountWeight) +
      (data.propsSize / 1000 * propsSizeWeight) +
      (data.nestedDepth * nestedDepthWeight);

    return score;
  }

  public detectBottlenecks(): PerformanceBottleneck[] {
    const metrics = this.getMetrics();
    const bottlenecks: PerformanceBottleneck[] = [];

    for (const metric of metrics) {
      const issues: string[] = [];

      // Check for slow renders
      if (metric.averageRenderTime > 50) {
        bottlenecks.push({
          componentName: metric.componentName,
          type: 'slow-render',
          severity: metric.averageRenderTime > 100 ? 'high' : 'medium',
          metric,
          suggestion: `Optimize rendering logic or use memoization for component ${metric.componentName}`
        });
      }

      // Check for high render count
      if (metric.renderCount > 100) {
        bottlenecks.push({
          componentName: metric.componentName,
          type: 'high-render-count',
          severity: metric.renderCount > 200 ? 'high' : 'medium',
          metric,
          suggestion: `Reduce unnecessary re-renders using React.memo or useMemo/useCallback`
        });
      }

      // Check for large props
      if (metric.propsSize > 5000) {
        bottlenecks.push({
          componentName: metric.componentName,
          type: 'large-props',
          severity: metric.propsSize > 10000 ? 'high' : 'medium',
          metric,
          suggestion: `Reduce props size or use React.memo with custom equality check`
        });
      }

      // Check for deep nesting
      if (metric.nestedDepth > 10) {
        bottlenecks.push({
          componentName: metric.componentName,
          type: 'deep-nesting',
          severity: metric.nestedDepth > 15 ? 'high' : 'medium',
          metric,
          suggestion: `Refactor component tree to reduce nesting depth`
        });
      }
    }

    return bottlenecks;
  }

  public generateOptimizations(bottlenecks: PerformanceBottleneck[]): any[] {
    return bottlenecks.map(bottleneck => {
      // Generate specific optimization suggestions based on bottleneck type
      return {
        component: bottleneck.componentName,
        issue: bottleneck.type,
        severity: bottleneck.severity,
        suggestion: bottleneck.suggestion,
        metric: bottleneck.metric,
        codeSnippet: this.generateCodeSnippet(bottleneck)
      };
    });
  }

  private generateCodeSnippet(bottleneck: PerformanceBottleneck): string {
    switch (bottleneck.type) {
      case 'high-render-count':
        return `// Use React.memo to prevent unnecessary re-renders
export const ${bottleneck.componentName} = React.memo((props) => {
  // Component implementation
});`;
      
      case 'slow-render':
        return `// Use useMemo to memoize expensive computations
const expensiveValue = useMemo(() => {
  // Expensive computation here
}, [dependencies]);`;
      
      case 'large-props':
        return `// Use React.memo with custom equality check
const areEqual = (prevProps, nextProps) => {
  // Check only necessary props
  return prevProps.id === nextProps.id;
};

export const ${bottleneck.componentName} = React.memo((props) => {
  // Component implementation
}, areEqual);`;
      
      case 'deep-nesting':
        return `// Refactor deep component nesting
// Current: Parent > Child > Grandchild > GreatGrandchild > ...
// Refactored: Parent with direct props passing or context`;
      
      default:
        return '';
    }
  }

  public reset(): void {
    this.componentData.clear();
  }
}

export const performanceAnalyzer = new PerformanceAnalyzer();