import type { AccessibilityConfig, ComponentNode } from './types';
import { getComputedColor, extractRgb, calculateContrastRatio, getNonTransparentBackgroundColor } from './utils/color-utils';

export interface DomAnalysis {
  componentTree: ComponentNode;
  elements: HTMLElement[];
  focusableElements: HTMLElement[];
  interactiveElements: HTMLElement[];
  textContent: string;
  headingStructure: HTMLElement[];
  colorContrastData: any[];
}

export class DomAnalyzer {
  private getAllElements(element: Element | Document): Element[] {
    const elements: Element[] = [];

    const collectElements = (el: Element) => {
      elements.push(el);

      for (const child of Array.from(el.children)) {
        collectElements(child);
      }

      // Check if element has a shadow DOM
      if ('shadowRoot' in el && (el as any).shadowRoot) {
        const shadowRoot = (el as any).shadowRoot;
        for (const shadowChild of Array.from(shadowRoot.children)) {
          collectElements(shadowChild);
        }
      }
    };

    if (element instanceof Document) {
      collectElements(element.documentElement);
    } else {
      collectElements(element);
    }

    return elements;
  }

  public analyze(dom: HTMLElement | Document, config: AccessibilityConfig): DomAnalysis {
    const root = dom instanceof Document ? dom.documentElement : dom;

    const elements = this.getAllElements(dom);
    const focusableElements = this.findFocusableElements(root);
    const interactiveElements = this.findInteractiveElements(root);
    const headingStructure = this.findHeadingStructure(root);
    const componentTree = this.buildComponentTree(root);
    const textContent = root.textContent || '';
    const colorContrastData = this.analyzeColorContrast(elements, config);

    return {
      componentTree,
      elements: elements as HTMLElement[],
      focusableElements,
      interactiveElements,
      textContent,
      headingStructure,
      colorContrastData
    };
  }

  private findFocusableElements(root: HTMLElement): HTMLElement[] {
    const selectors = [
      'a[href]',
      'button',
      'input',
      'select',
      'textarea',
      'area[href]',
      'iframe',
      '[tabindex]:not([tabindex="-1"])'
    ];

    // Get elements from light DOM
    const lightElements = Array.from(root.querySelectorAll(selectors.join(','))) as HTMLElement[];

    // Check if root has a shadow DOM
    if ('shadowRoot' in root && root.shadowRoot) {
      // Get elements from shadow DOM
      const shadowElements = Array.from(root.shadowRoot.querySelectorAll(selectors.join(','))) as HTMLElement[];
      return [...lightElements, ...shadowElements];
    }

    return lightElements;
  }

  private findInteractiveElements(root: HTMLElement): HTMLElement[] {
    const selectors = [
      'a[href]',
      'button',
      'input',
      'select',
      'textarea',
      'area[href]',
      'iframe',
      '[onclick]',
      '[role="button"]',
      '[role="link"]',
      '[role="checkbox"]',
      '[role="radio"]',
      '[role="menuitem"]'
    ];

    // Get elements from light DOM
    const lightElements = Array.from(root.querySelectorAll(selectors.join(','))) as HTMLElement[];

    // Check if root has a shadow DOM
    if ('shadowRoot' in root && root.shadowRoot) {
      // Get elements from shadow DOM
      const shadowElements = Array.from(root.shadowRoot.querySelectorAll(selectors.join(','))) as HTMLElement[];
      return [...lightElements, ...shadowElements];
    }

    return lightElements;
  }

  private findHeadingStructure(root: HTMLElement): HTMLElement[] {
    const selectors = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

    // Get elements from light DOM
    const lightElements = Array.from(root.querySelectorAll(selectors.join(','))) as HTMLElement[];

    // Check if root has a shadow DOM
    if ('shadowRoot' in root && root.shadowRoot) {
      // Get elements from shadow DOM
      const shadowElements = Array.from(root.shadowRoot.querySelectorAll(selectors.join(','))) as HTMLElement[];
      return [...lightElements, ...shadowElements];
    }

    return lightElements;
  }

  private buildComponentTree(element: HTMLElement | Document): ComponentNode {
    const root = element instanceof Document ? element.documentElement : element;

    const buildNode = (el: Element): ComponentNode => {
      const node: ComponentNode = {
        element: el as HTMLElement,
        tagName: el.tagName.toLowerCase(),
        children: [],
        role: el.getAttribute('role'),
        className: el.className,
        id: el.id,
        aria: this.extractAriaAttributes(el),
        isInteractive: this.isInteractiveElement(el)
      };

      for (const child of Array.from(el.children)) {
        node.children.push(buildNode(child));
      }

      // Check if element has a shadow DOM
      if ('shadowRoot' in el && (el as any).shadowRoot) {
        const shadowRoot = (el as any).shadowRoot;
        for (const shadowChild of Array.from(shadowRoot.children)) {
          node.children.push(buildNode(shadowChild));
        }
      }

      return node;
    };

    return buildNode(root);
  }

  private extractAriaAttributes(element: Element): Record<string, string> {
    const ariaAttrs: Record<string, string> = {};
    for (const attr of Array.from(element.attributes)) {
      if (attr.name.startsWith('aria-')) {
        ariaAttrs[attr.name] = attr.value;
      }
    }
    return ariaAttrs;
  }

  private isInteractiveElement(element: Element): boolean {
    const interactiveTags = new Set(['a', 'button', 'input', 'select', 'textarea', 'area', 'iframe']);
    const role = element.getAttribute('role');
    const interactiveRoles = new Set(['button', 'link', 'checkbox', 'radio', 'menuitem', 'listbox', 'combobox']);

    return interactiveTags.has(element.tagName.toLowerCase()) || 
           (role && interactiveRoles.has(role)) ||
           element.hasAttribute('onclick');
  }

  private analyzeColorContrast(elements: Element[], config: AccessibilityConfig): any[] {
    const colorContrastData: any[] = [];

    for (const element of elements) {
      // Skip non-text elements
      if (element.tagName.toLowerCase() === 'svg' || element.tagName.toLowerCase() === 'img') {
        continue;
      }

      try {
        const computedColors = getComputedColor(element);
        const textColor = extractRgb(computedColors.color);
        const bgColor = extractRgb(getNonTransparentBackgroundColor(element));

        if (textColor && bgColor) {
          const contrastRatio = calculateContrastRatio(textColor, bgColor);
          const ratio = parseFloat(contrastRatio.toFixed(2));

          colorContrastData.push({
            element,
            textColor: computedColors.color,
            backgroundColor: computedColors.backgroundColor,
            actualBackgroundColor: getNonTransparentBackgroundColor(element),
            contrastRatio: ratio,
            passesAA: ratio >= 4.5,
            passesAAA: ratio >= 7.0
          });
        }
      } catch (error) {
        // Ignore elements that we can't analyze
        continue;
      }
    }

    return colorContrastData;
  }
}

export const domAnalyzer = new DomAnalyzer();