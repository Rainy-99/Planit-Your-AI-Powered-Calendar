// constants/colors.js — MD3 Color System for Planit

export const MD3Light = {
  primary: '#4A90D9',
  onPrimary: '#FFFFFF',
  primaryContainer: '#EBF3FC',
  onPrimaryContainer: '#1A5A9A',
  surface: '#FFFFFF',
  surfaceVariant: '#F2F2F7',
  onSurface: '#1C1C1E',
  onSurfaceVariant: '#636366',
  outline: 'rgba(60,60,67,0.22)',
  outlineVariant: 'rgba(60,60,67,0.12)',
  error: '#FF6B6B',
  onError: '#FFFFFF',
  errorContainer: '#FFEAEA',
  background: '#FFFFFF',
  scrim: 'rgba(0,0,0,0.32)',
  shadow: 'rgba(0,0,0,0.08)',
};

export const MD3Dark = {
  primary: '#5BA3E8',
  onPrimary: '#FFFFFF',
  primaryContainer: '#1A2E45',
  onPrimaryContainer: '#BAD9F7',
  surface: '#1C1C1E',
  surfaceVariant: '#2C2C2E',
  onSurface: '#F2F2F7',
  onSurfaceVariant: '#AEAEB2',
  outline: 'rgba(255,255,255,0.16)',
  outlineVariant: 'rgba(255,255,255,0.08)',
  error: '#FF8080',
  onError: '#FFFFFF',
  errorContainer: '#3D1010',
  background: '#1C1C1E',
  scrim: 'rgba(0,0,0,0.56)',
  shadow: 'rgba(0,0,0,0.32)',
};

// Semantic (fixed across modes)
export const Semantic = {
  taskIncompleteLight: '#F5A623',
  taskIncompleteDark: '#FFB845',
  taskCompletedLight: '#AEAEB2',
  taskCompletedDark: '#636366',
  overdueLight: '#FF6B6B',
  overdueDark: '#FF8080',
  todayLight: '#FF6B6B',
  todayDark: '#FF8080',
  taskIncompleteBg: 'rgba(245,166,35,0.18)',
  taskCompletedBg:  'rgba(174,174,178,0.20)',
};

// Event color picker options
export const EventColors = {
  blue: {
    light: { primary: '#4A90D9', bg: '#EBF3FC' },
    dark:  { primary: '#5BA3E8', bg: '#1A2E45' },
  },
  green: {
    light: { primary: '#7BC67E', bg: '#EBF7EC' },
    dark:  { primary: '#8FD492', bg: '#0D2E10' },
  },
  red: {
    light: { primary: '#FF6B6B', bg: '#FFEAEA' },
    dark:  { primary: '#FF8080', bg: '#3D1010' },
  },
  purple: {
    light: { primary: '#9B79E8', bg: '#F0EAFD' },
    dark:  { primary: '#B09BF0', bg: '#221040' },
  },
};
