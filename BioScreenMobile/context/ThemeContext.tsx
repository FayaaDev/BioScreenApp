import React, { createContext, useContext, useState, useEffect } from 'react';
import { configureUILibrary } from '../lib/uiLibConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors as UIColors } from 'react-native-ui-lib';

type Theme = 'bakkerDark' | 'bakkerLight';

interface ThemeContextType {
    theme: Theme;
    isDark: boolean;
    toggleTheme: () => void;
    colors: typeof UIColors;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setTheme] = useState<Theme>('bakkerDark');

    useEffect(() => {
        const loadTheme = async () => {
            const savedTheme = await AsyncStorage.getItem('app_theme');
            const restoredTheme = savedTheme?.endsWith('Light') ? 'bakkerLight' : 'bakkerDark';
            setTheme(restoredTheme);
            configureUILibrary(restoredTheme);
        };
        loadTheme();
    }, []);

    const toggleTheme = async () => {
        const newTheme = theme === 'bakkerDark' ? 'bakkerLight' : 'bakkerDark';
        setTheme(newTheme);
        configureUILibrary(newTheme);
        await AsyncStorage.setItem('app_theme', newTheme);
    };

    const isDark = theme === 'bakkerDark';

    return (
        <ThemeContext.Provider value={{ theme, isDark, toggleTheme, colors: UIColors }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
