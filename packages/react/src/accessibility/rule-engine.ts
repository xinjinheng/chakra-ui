import type { AccessibilityIssue, FixSuggestion } from './types';
import { wcagRules } from './wcag-rules';
import { domAnalyzer } from './dom-analyzer';

export interface AccessibilityConfig {
  wcagVersion: '2.1' | '2.2';
  level: 'A' | 'AA' | 'AAA';
  autoFix: boolean;
  rules: string[];
  excludeSelectors: string[];
}

export class AccessibilityRuleEngine {
  private config: AccessibilityConfig;

  constructor(config: Partial<AccessibilityConfig> = {}) {
    this.config = {
      wcagVersion: config.wcagVersion || '2.1',
      level: config.level || 'AA',
      autoFix: config.autoFix || false,
      rules: config.rules || Object.keys(wcagRules),
      excludeSelectors: config.excludeSelectors || []
    };
  }

  public analyze(dom: HTMLElement | Document): AccessibilityIssue[] {
    // Analyze DOM structure and component tree
    const analysis = domAnalyzer.analyze(dom, this.config);

    // Apply all enabled WCAG rules
    const enabledRules = Object.entries(wcagRules)
      .filter(([name]) => this.config.rules.includes(name));

    let issues: AccessibilityIssue[] = [];

    for (const [ruleName, rule] of enabledRules) {
      const ruleIssues = rule.check(analysis, this.config);
      issues = [...issues, ...ruleIssues];
    }

    // Filter out excluded selectors
    return issues.filter(issue => 
      !this.config.excludeSelectors.some(selector => 
        issue.element.matches(selector)
      )
    );
  }

  public generateFixes(issues: AccessibilityIssue[]): FixSuggestion[] {
    const fixes: FixSuggestion[] = [];

    for (const issue of issues) {
      const rule = wcagRules[issue.ruleId];
      if (rule && rule.fix) {
        const fix = rule.fix(issue, this.config);
        if (fix) {
          fixes.push(fix);
        }
      }
    }

    return fixes;
  }

  public applyFixes(fixes: FixSuggestion[], dom: HTMLElement | Document): void {
    for (const fix of fixes) {
      if (!fix.element || !fix.actions) continue;

      for (const action of fix.actions) {
        switch (action.type) {
          case 'add-attribute':
            fix.element.setAttribute(action.name, action.value);
            break;
          case 'remove-attribute':
            fix.element.removeAttribute(action.name);
            break;
          case 'modify-attribute':
            fix.element.setAttribute(action.name, action.value);
            break;
          case 'add-class':
            fix.element.classList.add(...action.value.split(' '));
            break;
          case 'remove-class':
            fix.element.classList.remove(...action.value.split(' '));
            break;
          case 'add-event-listener':
            // Need to handle this differently in real DOM
            break;
        }
      }
    }
  }

  public autoFix(dom: HTMLElement | Document): AccessibilityIssue[] {
    const issues = this.analyze(dom);
    const fixes = this.generateFixes(issues);
    this.applyFixes(fixes, dom);
    return issues;
  }

  public updateConfig(config: Partial<AccessibilityConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

export const accessibilityRuleEngine = new AccessibilityRuleEngine();