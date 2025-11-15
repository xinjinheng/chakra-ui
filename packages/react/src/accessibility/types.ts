export interface ComponentNode {
  element: HTMLElement;
  tagName: string;
  children: ComponentNode[];
  role?: string;
  className?: string;
  id?: string;
  aria: Record<string, string>;
  isInteractive: boolean;
}

export interface AccessibilityIssue {
  id: string;
  ruleId: string;
  element: HTMLElement;
  severity: 'error' | 'warning' | 'info';
  message: string;
  wcagCriteria: string;
  code: string;
  context?: string;
}

export interface FixAction {
  type: 'add-attribute' | 'remove-attribute' | 'modify-attribute' | 'add-class' | 'remove-class' | 'add-event-listener';
  name: string;
  value?: string;
}

export interface FixSuggestion {
  id: string;
  issueId: string;
  element: HTMLElement;
  description: string;
  actions: FixAction[];
  autoFixable: boolean;
}

export interface AccessibilityConfig {
  wcagVersion: '2.1' | '2.2';
  level: 'A' | 'AA' | 'AAA';
  autoFix: boolean;
  rules: string[];
  excludeSelectors: string[];
}

export interface DomAnalysis {
  componentTree: ComponentNode;
  elements: HTMLElement[];
  focusableElements: HTMLElement[];
  interactiveElements: HTMLElement[];
  textContent: string;
  headingStructure: HTMLElement[];
  colorContrastData: any[];
}

export interface WCAGRule {
  id: string;
  name: string;
  wcagCriteria: string;
  level: 'A' | 'AA' | 'AAA';
  check: (analysis: DomAnalysis, config: AccessibilityConfig) => AccessibilityIssue[];
  fix?: (issue: AccessibilityIssue, config: AccessibilityConfig) => FixSuggestion | null;
}
