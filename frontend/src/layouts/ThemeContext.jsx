import { useEffect } from 'react';
import { usePrimaryColorSetting } from '../hooks/settingsHooks';
import { ThemeContext } from '../constants/themeContextObject';

export function ThemeProvider({ initialPrimaryColor, children }) {
  const { setting, getPrimaryColorSetting } = usePrimaryColorSetting();

  const primaryColor =
    setting?.value ||
    initialPrimaryColor;

  useEffect(() => {
    getPrimaryColorSetting();
  }, [getPrimaryColorSetting]);

  useEffect(() => {
    if (primaryColor && typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--color-primary', primaryColor);
    }
  }, [primaryColor]);

  const setPrimaryColor = (hex) => {
    if (hex && typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--color-primary', hex);
    }
  };

  return (
    <ThemeContext.Provider value={{ primaryColor, setPrimaryColor }}>
      {children}
    </ThemeContext.Provider>
  );
}
