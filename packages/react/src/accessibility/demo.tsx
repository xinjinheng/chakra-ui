import React, { useRef, useEffect } from 'react';
import { accessibilityRuleEngine } from './rule-engine';
import { domAnalyzer } from './dom-analyzer';
import { wcagRules } from './wcag-rules';

// Demo component showing accessibility features
const AccessibilityDemo: React.FC = () => {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contentRef.current) return;

    // Analyze the DOM
    const analysis = domAnalyzer.analyze(contentRef.current, {
      wcagVersion: '2.1',
      level: 'AA',
      autoFix: true,
      rules: ['alt-text', 'contrast-ratio', 'focusable-elements', 'heading-order', 'labeled-inputs'],
      excludeSelectors: []
    });

    // Check accessibility issues
    const issues = accessibilityRuleEngine.analyze(analysis, {
      wcagVersion: '2.1',
      level: 'AA',
      autoFix: true,
      rules: ['alt-text', 'contrast-ratio', 'focusable-elements', 'heading-order', 'labeled-inputs'],
      excludeSelectors: []
    });

    // Log the issues
    console.log('Accessibility issues:', issues);

    // Fix issues automatically
    if (issues.length > 0) {
      const fixedIssues = accessibilityRuleEngine.fix(issues, {
        wcagVersion: '2.1',
        level: 'AA',
        autoFix: true,
        rules: ['alt-text', 'contrast-ratio', 'focusable-elements', 'heading-order', 'labeled-inputs'],
        excludeSelectors: []
      });
      console.log('Fixed issues:', fixedIssues);
    }
  }, []);

  return (
    <div ref={contentRef} style={{ padding: '20px' }}>
      <h1>Accessibility Demo</h1>
      <h2>Image with missing alt text</h2>
      <img src="https://via.placeholder.com/150" />

      <h2>Low contrast text</h2>
      <p style={{ color: '#666666', backgroundColor: '#ffffff' }}>This text has low contrast</p>
      <p style={{ color: '#333333', backgroundColor: '#ffffff' }}>This text has good contrast</p>

      <h2>Interactive elements</h2>
      <div onClick={() => alert('Clicked')} style={{ cursor: 'pointer', padding: '10px', border: '1px solid black' }}>
        Non-focusable div with click event
      </div>

      <h2>Form elements</h2>
      <input type="text" placeholder="Unlabeled input" />

      <h3>Another heading</h3>
      <p>Some text here</p>
    </div>
  );
};

// Shadow DOM demo component
class ShadowComponent extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });

    if (this.shadowRoot) {
      this.shadowRoot.innerHTML = `
        <style>
          p { color: #666666; }
        </style>
        <div>
          <h2>Shadow DOM Content</h2>
          <p>Low contrast text in shadow DOM</p>
          <button>Shadow DOM Button</button>
        </div>
      `;
    }
  }
}

// Define the custom element
customElements.define('shadow-component', ShadowComponent);

export { AccessibilityDemo, ShadowComponent };