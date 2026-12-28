import { createContext } from 'react';

export const ThemeContext = createContext({
    primaryColor: '#15803d',
    setPrimaryColor: () => { },
});