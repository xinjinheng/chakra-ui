'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ThemeParams, ThemeAdaptationRule } from './adapter-engine';
import { adapterEngine } from './adapter-engine';
import { themeTransformer } from './theme-transformer';
import type { SystemConfig } from '../styled-system/types';

interface DynamicThemeContextType {
  themeParams: ThemeParams;
  contentType: string;
  setContentType: (type: string) => void;
  registerRule: (rule: ThemeAdaptationRule) => void;
  unregisterRule: (name: string) => void;
  refreshTheme: () => void;
}

const DynamicThemeContext = createContext<DynamicThemeContextType | null>(null);

export const useDynamicTheme = () => {
  const context = useContext(DynamicThemeContext);
  if (!context) {
    throw new Error('useDynamicTheme must be used within a DynamicThemeProvider');
  }
  return context;
};

export interface DynamicThemeProviderProps {
  children: React.ReactNode;
  baseTheme: SystemConfig;
  updateInterval?: number;
  initialContentType?: string;
}

export const DynamicThemeProvider = ({ 
  children, 
  baseTheme, 
  updateInterval = 1000, 
  initialContentType = 'default' 
}: DynamicThemeProviderProps) => {
  const [contentType, setContentType] = useState(initialContentType);
  const [themeParams, setThemeParams] = useState<ThemeParams>(adapterEngine.calculateThemeParams(initialContentType));
  const [transformedTheme, setTransformedTheme] = useState(baseTheme);

  const refreshTheme = useCallback(() => {
    const newParams = adapterEngine.calculateThemeParams(contentType);
    const smoothParams = adapterEngine.smoothTransition(newParams);
    const transformed = themeTransformer.transform(baseTheme, smoothParams);
    setThemeParams(smoothParams);
    setTransformedTheme(transformed);
  }, [contentType, baseTheme]);

  // Auto-update theme at regular intervals
  useEffect(() => {
    const interval = setInterval(() => {
      refreshTheme();
    }, updateInterval);

    return () => clearInterval(interval);
  }, [updateInterval, refreshTheme]);

  // Update theme when contentType changes
  useEffect(() => {
    refreshTheme();
  }, [contentType, refreshTheme]);

  const registerRule = useCallback((rule: ThemeAdaptationRule) => {
    adapterEngine.registerRule(rule);
    refreshTheme();
  }, [refreshTheme]);

  const unregisterRule = useCallback((name: string) => {
    adapterEngine.unregisterRule(name);
    refreshTheme();
  }, [refreshTheme]);

  return (
    <DynamicThemeContext.Provider value={{ 
      themeParams, 
      contentType, 
      setContentType, 
      registerRule, 
      unregisterRule, 
      refreshTheme 
    }}>
      {/* In a real implementation, we'd wrap the ChakraProvider with the transformed theme */}
      {children}
    </DynamicThemeContext.Provider>
  );
};