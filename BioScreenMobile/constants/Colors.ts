/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * 
 * IMPORTANT: These colors are now integrated with React Native UI Library.
 * The UI Library configuration (lib/uiLibConfig.ts) uses these exact values.
 * Any changes here should be reflected in the UI Library config for consistency.
 */

// Radix UI Color Scales (Sage and Green)
const radixScales = {
  sageLight: ["#fbfdfc", "#f7f9f8", "#eef1f0", "#e6e9e8", "#dfe2e0", "#d7dad9", "#cbcfcd", "#b8bcba", "#868e8b", "#7c8481", "#5f6563", "#1a211e"],
  greenLight: ["#fafefb", "#f1faf4", "#e0f5e8", "#d1efde", "#bde6ce", "#a8d9bf", "#7cc8a2", "#51ad85", "#2c9167", "#0797b9", "#107d98", "#0d3c48"],
  sageDark: ["#101211", "#171918", "#202221", "#272a29", "#2e3130", "#373b39", "#444947", "#5b625f", "#63706b", "#717d79", "#adb5b2", "#eceeed"],
  greenDark: ["#0d1611", "#121c16", "#0b2a20", "#10382a", "#164633", "#18523b", "#20684b", "#247c58", "#2c9167", "#40a77e", "#2c9167", "#bae9d1"]
};

// Helper to get a specific step from a scale (1-based index)
const getStep = (scale: string[], step: number) => scale[step - 1];

// Define the theme structure type
interface ThemeColors {
  text: string;
  background: string;
  tint: string;
  icon: string;
  tabIconDefault: string;
  tabIconSelected: string;
  primary: string;
  primaryAlpha: string;
  primaryShades: {
    main: string;
    shade1: string;
    shade2: string;
    shade3: string;
    shade4: string;
    shade5: string;
    shade6: string;
    shade7: string;
  };
  secondary: string;
  secondaryShades: {
    main: string;
    shade1: string;
  };
  card: string;
  textSecondary: string;
  gradientStart: string;
  gradientEnd: string;
  headerGradient: [string, string, string]; // 3-color gradient for headers
  success: string;
  error: string;
  warning: string;
  info: string;
  dashboardCardBackground: string;
  overlay: string;
  status: {
    due: { background: string; text: string; border: string; icon: string };
    overdue: { background: string; text: string; border: string; icon: string };
    later: { background: string; text: string; border: string; icon: string };
    completed: { background: string; text: string; border: string; icon: string };
  };
  tabBarBackground: string;
  dashboardStatus: {
    due: string;
    overdue: string;
    later: string;
    completed: string;
  };
}

export const Colors: {
  light: ThemeColors;
  dark: ThemeColors;
  bakkerLight: ThemeColors;
  bakkerDark: ThemeColors;
  // Direct access properties for backwards compatibility
  text: string;
  background: string;
  tint: string;
  icon: string;
  tabIconDefault: string;
  tabIconSelected: string;
  primary: string;
  primaryAlpha: string;
  primaryShades: ThemeColors['primaryShades'];
  secondary: string;
  secondaryShades: ThemeColors['secondaryShades'];
  card: string;
  textSecondary: string;
  gradientStart: string;
  gradientEnd: string;
  headerGradient: ThemeColors['headerGradient'];
  success: string;
  error: string;
  warning: string;
  info: string;
  white: string;
  border: string;
  dashboardCardBackground: string;
  overlay: string;
  status: ThemeColors['status'];
  tabBarBackground: string;
  dashboardStatus: ThemeColors['dashboardStatus'];
} = {
  // Legacy Light Theme (mapped to Bakker Light for now)
  light: {
    text: getStep(radixScales.sageLight, 12), // Sage 12
    background: getStep(radixScales.sageLight, 3), // Sage 3
    tint: getStep(radixScales.greenLight, 9), // Green 9
    icon: getStep(radixScales.sageLight, 11), // Sage 11
    tabIconDefault: getStep(radixScales.sageLight, 11),
    tabIconSelected: getStep(radixScales.greenLight, 9),
    primary: getStep(radixScales.greenLight, 9),
    primaryAlpha: getStep(radixScales.greenLight, 9) + 'E5', // Adding alpha
    primaryShades: {
      main: getStep(radixScales.greenLight, 9),
      shade1: getStep(radixScales.greenLight, 10),
      shade2: getStep(radixScales.greenLight, 11),
      shade3: getStep(radixScales.greenLight, 12), // Darkest
      shade4: getStep(radixScales.greenLight, 8),
      shade5: getStep(radixScales.greenLight, 7),
      shade6: getStep(radixScales.greenLight, 6),
      shade7: getStep(radixScales.greenLight, 5),
    },
    secondary: getStep(radixScales.sageLight, 3),
    secondaryShades: {
      main: getStep(radixScales.sageLight, 3),
      shade1: getStep(radixScales.sageLight, 4),
    },
    card: getStep(radixScales.sageLight, 4), // Sage 4 for cards
    textSecondary: getStep(radixScales.sageLight, 11),
    gradientStart: getStep(radixScales.greenLight, 3),
    gradientEnd: getStep(radixScales.greenLight, 9),
    headerGradient: ['#22664e', '#26805b', '#2c9167'] as [string, string, string], // Green gradient for light theme
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
    info: getStep(radixScales.greenLight, 9),
    dashboardCardBackground: getStep(radixScales.greenLight, 9), // Green (Primary)
    overlay: 'rgba(0,0,0,0.5)',
    status: {
      due: { background: '#E3F7F4', text: '#0EB39E', border: '#A1E4DC', icon: '#0EB39E' },
      overdue: { background: '#F4E6DD', text: '#A35829', border: '#E3C8B4', icon: '#A35829' },
      later: { background: 'rgba(0, 0, 0, 0.05)', text: getStep(radixScales.sageLight, 11), border: 'rgba(0, 0, 0, 0.1)', icon: getStep(radixScales.sageLight, 11) },
      completed: { background: '#f0fdf4', text: '#166534', border: '#bbf7d0', icon: '#166534' },
    },
    tabBarBackground: getStep(radixScales.sageLight, 4),
    dashboardStatus: {
      due: '#0c4a6e', // Dark Green
      overdue: '#D97706', // Yellowish-Brownish (Amber 600)
      later: '#ffffff', // White
      completed: '#15803d', // Dark Green (Green 700) - better contrast on light backgrounds
    },
  },
  // Bakker Dark Theme (Default)
  dark: {
    text: getStep(radixScales.sageDark, 12), // Sage 12
    background: getStep(radixScales.sageDark, 3), // Sage 3
    tint: getStep(radixScales.greenDark, 7), // Green 7 - Darker blue for dark theme
    icon: getStep(radixScales.sageDark, 11), // Sage 11
    tabIconDefault: getStep(radixScales.sageDark, 11),
    tabIconSelected: getStep(radixScales.greenDark, 7),
    primary: getStep(radixScales.greenDark, 7), // Changed from 9 to 7
    primaryAlpha: getStep(radixScales.greenDark, 7) + 'E5',
    primaryShades: {
      main: getStep(radixScales.greenDark, 7),
      shade1: getStep(radixScales.greenDark, 8),
      shade2: getStep(radixScales.greenDark, 9),
      shade3: getStep(radixScales.greenDark, 10),
      shade4: getStep(radixScales.greenDark, 6),
      shade5: getStep(radixScales.greenDark, 5),
      shade6: getStep(radixScales.greenDark, 4),
      shade7: getStep(radixScales.greenDark, 3),
    },
    secondary: getStep(radixScales.sageDark, 3),
    secondaryShades: {
      main: getStep(radixScales.sageDark, 3),
      shade1: getStep(radixScales.sageDark, 4),
    },
    card: getStep(radixScales.sageDark, 4), // Sage 4 for cards
    textSecondary: getStep(radixScales.sageDark, 11),
    gradientStart: getStep(radixScales.sageDark, 3),
    gradientEnd: getStep(radixScales.sageDark, 4),
    headerGradient: ['#134e4a', '#0f766e', '#14b8a6'] as [string, string, string], // Teal gradient with more contrast for dark theme
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
    info: getStep(radixScales.greenDark, 7), // Also updated to match primary
    dashboardCardBackground: getStep(radixScales.greenDark, 5), // Dark Green
    overlay: 'rgba(0,0,0,0.7)',
    status: {
      due: { background: 'rgba(14, 179, 158, 0.16)', text: '#0EB39E', border: 'rgba(14, 179, 158, 0.3)', icon: '#0EB39E' },
      overdue: { background: 'rgba(163, 88, 41, 0.16)', text: '#f59e0b', border: 'rgba(163, 88, 41, 0.3)', icon: '#f59e0b' },
      later: { background: 'rgba(255, 255, 255, 0.08)', text: '#FFFFFF', border: 'rgba(255, 255, 255, 0.16)', icon: '#FFFFFF' },
      completed: { background: 'rgba(22, 101, 52, 0.2)', text: '#4ade80', border: 'rgba(22, 101, 52, 0.4)', icon: '#4ade80' },
    },
    tabBarBackground: getStep(radixScales.greenDark, 1),
    dashboardStatus: {
      due: '#22d3ee', // Light Blue
      overdue: '#F59E0B', // Amber 500
      later: '#ffffff', // White
      completed: '#22c55e', // Vibrant Green (Green 500)
    },
  },
  // Explicit Bakker Themes (for future switching logic)
  bakkerLight: {
    // Same as light above
    text: getStep(radixScales.sageLight, 12),
    background: getStep(radixScales.sageLight, 3),
    tint: getStep(radixScales.greenLight, 9),
    icon: getStep(radixScales.sageLight, 11),
    tabIconDefault: getStep(radixScales.sageLight, 11),
    tabIconSelected: getStep(radixScales.greenLight, 9),
    primary: getStep(radixScales.greenLight, 9),
    primaryAlpha: getStep(radixScales.greenLight, 9) + 'E5',
    primaryShades: {
      main: getStep(radixScales.greenLight, 9),
      shade1: getStep(radixScales.greenLight, 10),
      shade2: getStep(radixScales.greenLight, 11),
      shade3: getStep(radixScales.greenLight, 12),
      shade4: getStep(radixScales.greenLight, 8),
      shade5: getStep(radixScales.greenLight, 7),
      shade6: getStep(radixScales.greenLight, 6),
      shade7: getStep(radixScales.greenLight, 5),
    },
    secondary: getStep(radixScales.sageLight, 3),
    secondaryShades: {
      main: getStep(radixScales.sageLight, 3),
      shade1: getStep(radixScales.sageLight, 4),
    },
    card: getStep(radixScales.sageLight, 4),
    textSecondary: getStep(radixScales.sageLight, 11),
    gradientStart: getStep(radixScales.greenLight, 3),
    gradientEnd: getStep(radixScales.greenLight, 9),
    headerGradient: ['#22664e', '#26805b', '#2c9167'] as [string, string, string], // Green gradient for light theme
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
    info: getStep(radixScales.greenLight, 9),
    dashboardCardBackground: getStep(radixScales.greenLight, 9),
    overlay: 'rgba(0,0,0,0.5)',
    status: {
      due: { background: '#E3F7F4', text: '#0EB39E', border: '#A1E4DC', icon: '#0EB39E' },
      overdue: { background: '#F4E6DD', text: '#A35829', border: '#E3C8B4', icon: '#A35829' },
      later: { background: 'rgba(0, 0, 0, 0.05)', text: getStep(radixScales.sageLight, 11), border: 'rgba(0, 0, 0, 0.1)', icon: getStep(radixScales.sageLight, 11) },
      completed: { background: '#f0fdf4', text: '#166534', border: '#bbf7d0', icon: '#166534' },
    },
    tabBarBackground: getStep(radixScales.sageLight, 4),
    dashboardStatus: {
      due: '#0c4a6e', // Dark Green
      overdue: '#D97706', // Yellowish-Brownish (Amber 600)
      later: '#ffffff', // White
      completed: '#15803d', // Dark Green (Green 700) - better contrast on light backgrounds
    },
  },
  bakkerDark: {
    // Same as dark above
    text: getStep(radixScales.sageDark, 12),
    background: getStep(radixScales.sageDark, 3),
    tint: getStep(radixScales.greenDark, 7), // Green 7 - Darker blue for dark theme
    icon: getStep(radixScales.sageDark, 11),
    tabIconDefault: getStep(radixScales.sageDark, 11),
    tabIconSelected: getStep(radixScales.greenDark, 7),
    primary: getStep(radixScales.greenDark, 7), // Changed from 9 to 7 for darker blue
    primaryAlpha: getStep(radixScales.greenDark, 7) + 'E5',
    primaryShades: {
      main: getStep(radixScales.greenDark, 7),
      shade1: getStep(radixScales.greenDark, 8),
      shade2: getStep(radixScales.greenDark, 9),
      shade3: getStep(radixScales.greenDark, 10),
      shade4: getStep(radixScales.greenDark, 6),
      shade5: getStep(radixScales.greenDark, 5),
      shade6: getStep(radixScales.greenDark, 4),
      shade7: getStep(radixScales.greenDark, 3),
    },
    secondary: getStep(radixScales.sageDark, 3),
    secondaryShades: {
      main: getStep(radixScales.sageDark, 3),
      shade1: getStep(radixScales.sageDark, 4),
    },
    card: getStep(radixScales.sageDark, 4),
    textSecondary: getStep(radixScales.sageDark, 11),
    gradientStart: getStep(radixScales.sageDark, 3),
    gradientEnd: getStep(radixScales.sageDark, 4),
    headerGradient: ['#134e4a', '#0f766e', '#14b8a6'] as [string, string, string], // Teal gradient with more contrast for dark theme
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
    info: getStep(radixScales.greenDark, 7), // Updated to match primary
    dashboardCardBackground: getStep(radixScales.greenDark, 5),
    overlay: 'rgba(0,0,0,0.7)',
    status: {
      due: { background: 'rgba(14, 179, 158, 0.16)', text: '#0EB39E', border: 'rgba(14, 179, 158, 0.3)', icon: '#0EB39E' },
      overdue: { background: 'rgba(163, 88, 41, 0.16)', text: '#f59e0b', border: 'rgba(163, 88, 41, 0.3)', icon: '#f59e0b' },
      later: { background: 'rgba(255, 255, 255, 0.08)', text: '#FFFFFF', border: 'rgba(255, 255, 255, 0.16)', icon: '#FFFFFF' },
      completed: { background: 'rgba(22, 101, 52, 0.2)', text: '#4ade80', border: 'rgba(22, 101, 52, 0.4)', icon: '#4ade80' },
    },
    tabBarBackground: getStep(radixScales.greenDark, 1),
    dashboardStatus: {
      due: '#22d3ee', // Light Blue
      overdue: '#F59E0B', // Amber 500
      later: '#ffffff', // White
      completed: '#22c55e', // Vibrant Green (Green 500)
    },
  },
  // Direct access properties (defaulting to light theme initially)
  text: getStep(radixScales.sageLight, 12),
  background: getStep(radixScales.sageLight, 3),
  tint: getStep(radixScales.greenLight, 9),
  icon: getStep(radixScales.sageLight, 11),
  tabIconDefault: getStep(radixScales.sageLight, 11),
  tabIconSelected: getStep(radixScales.greenLight, 9),
  primary: getStep(radixScales.greenLight, 9),
  primaryAlpha: getStep(radixScales.greenLight, 9) + 'E5',
  primaryShades: {
    main: getStep(radixScales.greenLight, 9),
    shade1: getStep(radixScales.greenLight, 10),
    shade2: getStep(radixScales.greenLight, 11),
    shade3: getStep(radixScales.greenLight, 12),
    shade4: getStep(radixScales.greenLight, 8),
    shade5: getStep(radixScales.greenLight, 7),
    shade6: getStep(radixScales.greenLight, 6),
    shade7: getStep(radixScales.greenLight, 5),
  },
  secondary: getStep(radixScales.sageLight, 3),
  secondaryShades: {
    main: getStep(radixScales.sageLight, 3),
    shade1: getStep(radixScales.sageLight, 4),
  },
  card: getStep(radixScales.sageLight, 4),
  textSecondary: getStep(radixScales.sageLight, 11),
  gradientStart: getStep(radixScales.greenLight, 3),
  gradientEnd: getStep(radixScales.greenLight, 9),
  headerGradient: ['#22664e', '#26805b', '#2c9167'] as [string, string, string], // Default to light theme
  success: '#10b981',
  error: '#ef4444',
  warning: '#f59e0b',
  info: getStep(radixScales.greenLight, 9),
  white: '#ffffff',
  border: '#555555',
  dashboardCardBackground: getStep(radixScales.greenLight, 9),
  overlay: 'rgba(0,0,0,0.5)',
  status: {
    due: { background: '#E3F7F4', text: '#0EB39E', border: '#A1E4DC', icon: '#0EB39E' },
    overdue: { background: '#F4E6DD', text: '#A35829', border: '#E3C8B4', icon: '#A35829' },
    later: { background: 'rgba(0, 0, 0, 0.05)', text: getStep(radixScales.sageLight, 11), border: 'rgba(0, 0, 0, 0.1)', icon: getStep(radixScales.sageLight, 11) },
    completed: { background: '#f0fdf4', text: '#166534', border: '#bbf7d0', icon: '#166534' },
  },
  tabBarBackground: getStep(radixScales.sageLight, 4),
  dashboardStatus: {
    due: '#0c4a6e',
    overdue: '#D97706',
    later: '#ffffff',
    completed: '#15803d',
  },
};

/**
 * Helper function to get UI Library Colors
 */
export function getUILibraryColors() {
  try {
    const { Colors: UIColors } = require('react-native-ui-lib');
    return UIColors;
  } catch (error) {
    console.warn('UI Library not loaded, using fallback colors');
    return null;
  }
}

export const UILibColors = getUILibraryColors();



// Export as default for convenience
export default Colors;
