'use client';

import React, { ComponentType, useRef } from 'react';
import { performanceAnalyzer } from './analyzer';

export const withPerformance = <P extends object>(
  Component: ComponentType<P>,
  componentName?: string
) => {
  const name = componentName || Component.displayName || Component.name || 'AnonymousComponent';
  let nestedDepth = 0;

  const PerformanceWrappedComponent = (props: P) => {
    const depthRef = useRef(0);
    
    // Increase nested depth for each render
    depthRef.current++;
    nestedDepth = Math.max(nestedDepth, depthRef.current);

    // Track render performance
    performanceAnalyzer.trackRender(name, props, nestedDepth);

    return <Component {...props} />;
  };

  PerformanceWrappedComponent.displayName = `withPerformance(${name})`;
  return PerformanceWrappedComponent;
};

export const usePerformance = (componentName: string, props: any, nestedDepth: number = 0) => {
  performanceAnalyzer.trackRender(componentName, props, nestedDepth);
};
