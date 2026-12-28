import { useContext } from 'react';
import { ThemeContext } from '../constants/themeContextObject';

export const useTheme = () => useContext(ThemeContext);