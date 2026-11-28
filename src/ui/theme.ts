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
    background: '#101418',
    surface: '#1C242A',
    elevated: '#263138',
    text: '#F3F7F6',
    muted: '#B7C5C7',
    accent: '#8DE1C4',
    accentText: '#101418',
    border: '#3B4A50',
    danger: '#FFB4A9',
    success: '#8DE1C4',
    warning: '#F5CF89',
    glass: 'rgba(28,36,42,0.88)',
    chart: { calories: '#EFC794', steps: '#8DE1C4', weight: '#A9BDFC', workout: '#D6B5EF' },
  },
} as const;

export const lightTheme = {
  ...foundations,
  colors: {
    background: '#F5F8F7',
    surface: '#FFFFFF',
    elevated: '#E8EFED',
    text: '#172320',
    muted: '#4D605A',
    accent: '#176B52',
    accentText: '#FFFFFF',
    border: '#CEDBD6',
    danger: '#AA3D3B',
    success: '#176B52',
    warning: '#875617',
    glass: 'rgba(255,255,255,0.88)',
    chart: { calories: '#B96A32', steps: '#176B52', weight: '#526DAD', workout: '#8A5CA2' },
  },
} as const;

export type AppTheme = typeof darkTheme | typeof lightTheme;
export type ThemeMode = 'dark' | 'light';
export const getTheme = (mode: ThemeMode): AppTheme => mode === 'light' ? lightTheme : darkTheme;

// Existing screens use dark mode until theme selection is wired into Settings.
export const theme = darkTheme;
