import { createContext, useContext, useEffect, useState } from 'react';
import { usePrimaryColorSetting } from '../hooks/settingsHooks';

const ThemeContext = createContext(null);

export function ThemeProvider({ initialPrimaryColor, children }) {
  const { setting, getPrimaryColorSetting } = usePrimaryColorSetting();
  const [primaryColor, setPrimaryColor] = useState(
    initialPrimaryColor || window.__PRIMARY_COLOR__ || '#15803d'
  );

  useEffect(() => {
    getPrimaryColorSetting();
  }, [getPrimaryColorSetting]);

  useEffect(() => {
    const next = setting?.value || initialPrimaryColor;
    if (!next) return;
    setPrimaryColor(next);
    document.documentElement.style.setProperty('--color-primary', next);
  }, [setting?.value, initialPrimaryColor]);

  return (
    <ThemeContext.Provider value={{ primaryColor, setPrimaryColor }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);