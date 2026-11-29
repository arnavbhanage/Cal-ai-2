const foundations = {
  spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 40 },
  radius: { sm: 10, md: 18, lg: 24, pill: 999 },
  typography: {
    size: { caption: 12, label: 14, body: 16, value: 20, section: 22, title: 30, hero: 38 },
    lineHeight: { caption: 16, label: 20, body: 24, value: 26, section: 28, title: 36, hero: 44 },
    weight: { regular: '400', medium: '500', semibold: '600', bold: '700' },
  },
  size: { touch: 48, field: 52, button: 52, icon: 24, floatingBar: 68 },
  border: { hairline: 1, emphasized: 1.5 },
  motion: { quick: 120, normal: 220, deliberate: 320 },
  shadow: {
    card: { elevation: 3, shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
    floating: { elevation: 10, shadowOpacity: 0.24, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } },
  },
} as const;

export const darkTheme = {
  ...foundations,
  colors: {
    background: '#2F2F2F',
    surface: '#393631',
    elevated: '#484138',
    text: '#F7F2E8',
    muted: '#DDD3C4',
    accent: '#F0E2CC',
    accentText: '#2F2F2F',
    border: '#776C5E',
    danger: '#FFB4A9',
    success: '#F0E2CC',
    warning: '#F5CF89',
    trend: { up: '#9ADFAD', down: '#FFACA9' },
    glass: 'rgba(57,54,49,0.94)',
    chart: { calories: '#EFC794', steps: '#E6DBBA', weight: '#F7F2E8', workout: '#D7B89B' },
  },
} as const;

export const lightTheme = {
  ...foundations,
  colors: {
    background: '#F7F2E8',
    surface: '#FFFBF3',
    elevated: '#EEE4D4',
    text: '#2F2F2F',
    muted: '#62564A',
    accent: '#695135',
    accentText: '#FFFBF3',
    border: '#C8B9A5',
    danger: '#AA3D3B',
    success: '#695135',
    warning: '#875617',
    trend: { up: '#256B43', down: '#A43F46' },
    glass: 'rgba(255,251,243,0.94)',
    chart: { calories: '#9A5429', steps: '#695135', weight: '#2F2F2F', workout: '#815B43' },
  },
} as const;

export type AppTheme = typeof darkTheme | typeof lightTheme;
export type ThemeMode = 'dark' | 'light';
export const getTheme = (mode: ThemeMode): AppTheme => mode === 'light' ? lightTheme : darkTheme;

// Legacy fallback for modules that do not render themed UI.
export const theme = darkTheme;
