import type { AccessibilityIssue, FixSuggestion, DomAnalysis, AccessibilityConfig } from './types';

export interface WCAGRule {
  id: string;
  name: string;
  wcagCriteria: string;
  level: 'A' | 'AA' | 'AAA';
  check: (analysis: DomAnalysis, config: AccessibilityConfig) => AccessibilityIssue[];
  fix?: (issue: AccessibilityIssue, config: AccessibilityConfig) => FixSuggestion | null;
}

export const wcagRules: Record<string, WCAGRule> = {
  'alt-text': {
    id: 'alt-text',
    name: 'Image alt text',
    wcagCriteria: '1.1.1 Non-text Content',
    level: 'A',
    check: (analysis: DomAnalysis, config: AccessibilityConfig) => {
      const issues: AccessibilityIssue[] = [];

      const images = Array.from(analysis.elements.filter(el => el.tagName.toLowerCase() === 'img'));
      
      for (const img of images) {
        if (!img.hasAttribute('alt') || img.getAttribute('alt')?.trim() === '') {
          issues.push({
            id: `alt-text-${Math.random().toString(36).substring(2, 15)}`,
            ruleId: 'alt-text',
            element: img,
            severity: 'error',
            message: 'Image should have alt text describing its content',
            wcagCriteria: '1.1.1 Non-text Content',
            code: 'IMG_MISSING_ALT'
          });
        }
      }

      return issues;
    },
    fix: (issue: AccessibilityIssue) => {
      return {
        id: `fix-${issue.id}`,
        issueId: issue.id,
        element: issue.element,
        description: 'Add empty alt text for decorative images',
        actions: [
          {
            type: 'add-attribute',
            name: 'alt',
            value: ''
          }
        ]
      };
    }
  },
  'contrast-ratio': {
    id: 'contrast-ratio',
    name: 'Color contrast ratio',
    wcagCriteria: '1.4.3 Contrast (Minimum)',
    level: 'AA',
    check: (analysis: DomAnalysis, config: AccessibilityConfig) => {
      const issues: AccessibilityIssue[] = [];

      for (const contrastData of analysis.colorContrastData) {
        const { element, contrastRatio, passesAA, passesAAA } = contrastData;
        const requiredLevel = config.defaultLevel || 'AA';
        const passes = requiredLevel === 'AAA' ? passesAAA : passesAA;

        if (!passes) {
          issues.push({
            id: `contrast-ratio-${Math.random().toString(36).substring(2, 15)}`,
            ruleId: 'contrast-ratio',
            element: element as HTMLElement,
            severity: 'error',
            message: `Color contrast ratio ${contrastRatio}:1 does not meet WCAG ${requiredLevel} standards (requires ${requiredLevel === 'AAA' ? '7:1' : '4.5:1'})`,
            wcagCriteria: '1.4.3 Contrast (Minimum)',
            code: 'COLOR_CONTRAST_LOW'
          });
        }
      }

      return issues;
    },
    fix: (issue: AccessibilityIssue) => {
      return {
        id: `fix-${issue.id}`,
        issueId: issue.id,
        element: issue.element,
        description: 'Increase color contrast to meet WCAG AA standards',
        actions: [
          {
            type: 'modify-attribute',
            name: 'style',
            value: 'color: #000000; background-color: #ffffff;'
          }
        ]
      };
    }
  },
  'focusable-elements': {
    id: 'focusable-elements',
    name: 'Focusable elements',
    wcagCriteria: '2.1.1 Keyboard',
    level: 'A',
    check: (analysis: DomAnalysis, config: AccessibilityConfig) => {
      const issues: AccessibilityIssue[] = [];

      for (const el of analysis.interactiveElements) {
        const tagName = el.tagName.toLowerCase();
        const role = el.getAttribute('role');
        
        // Check if interactive element is focusable
        if (!el.hasAttribute('tabindex') && 
            tagName !== 'a' && tagName !== 'button' && tagName !== 'input' && 
            tagName !== 'select' && tagName !== 'textarea' && 
            !role) {
          issues.push({
            id: `focusable-${Math.random().toString(36).substring(2, 15)}`,
            ruleId: 'focusable-elements',
            element: el,
            severity: 'error',
            message: 'Interactive element should be focusable with keyboard',
            wcagCriteria: '2.1.1 Keyboard',
            code: 'ELEMENT_NOT_FOCUSABLE'
          });
        }
      }

      return issues;
    },
    fix: (issue: AccessibilityIssue) => {
      return {
        id: `fix-${issue.id}`,
        issueId: issue.id,
        element: issue.element,
        description: 'Make element focusable with keyboard',
        actions: [
          {
            type: 'add-attribute',
            name: 'tabindex',
            value: '0'
          }
        ]
      };
    }
  },
  'heading-order': {
    id: 'heading-order',
    name: 'Heading order',
    wcagCriteria: '1.3.1 Info and Relationships',
    level: 'A',
    check: (analysis: DomAnalysis, config: AccessibilityConfig) => {
      const issues: AccessibilityIssue[] = [];

      let previousLevel = 0;
      for (const heading of analysis.headingStructure) {
        const level = parseInt(heading.tagName.substring(1));
        
        if (level > previousLevel + 1) {
          issues.push({
            id: `heading-${Math.random().toString(36).substring(2, 15)}`,
            ruleId: 'heading-order',
            element: heading,
            severity: 'warning',
            message: `Heading level ${level} should not skip levels from ${previousLevel}`,
            wcagCriteria: '1.3.1 Info and Relationships',
            code: 'HEADING_SKIP'
          });
        }
        
        previousLevel = level;
      }

      return issues;
    },
    fix: (issue: AccessibilityIssue) => null
  },
  'labeled-inputs': {
    id: 'labeled-inputs',
    name: 'Labeled inputs',
    wcagCriteria: '1.3.1 Info and Relationships',
    level: 'A',
    check: (analysis: DomAnalysis, config: AccessibilityConfig) => {
      const issues: AccessibilityIssue[] = [];

      const inputs = Array.from(analysis.elements.filter(el => 
        ['input', 'select', 'textarea'].includes(el.tagName.toLowerCase())
      ));
      
      for (const input of inputs) {
        const hasLabel = input.id && analysis.elements.some(el => 
          el.tagName.toLowerCase() === 'label' && el.getAttribute('for') === input.id
        );
        
        const hasAriaLabel = input.hasAttribute('aria-label');
        const hasAriaLabelledBy = input.hasAttribute('aria-labelledby');
        
        if (!hasLabel && !hasAriaLabel && !hasAriaLabelledBy) {
          issues.push({
            id: `labeled-${Math.random().toString(36).substring(2, 15)}`,
            ruleId: 'labeled-inputs',
            element: input,
            severity: 'error',
            message: 'Input should have an associated label',
            wcagCriteria: '1.3.1 Info and Relationships',
            code: 'INPUT_NO_LABEL'
          });
        }
      }

      return issues;
    },
    fix: (issue: AccessibilityIssue) => null
  }
};
