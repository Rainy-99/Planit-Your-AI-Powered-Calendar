// constants/theme.js
import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';
import { MD3Light, MD3Dark } from './colors';

export const LightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: MD3Light.primary,
    onPrimary: MD3Light.onPrimary,
    primaryContainer: MD3Light.primaryContainer,
    onPrimaryContainer: MD3Light.onPrimaryContainer,
    background: MD3Light.surface,
    surface: MD3Light.surface,
    surfaceVariant: MD3Light.surfaceVariant,
    onSurface: MD3Light.onSurface,
    onSurfaceVariant: MD3Light.onSurfaceVariant,
    outline: MD3Light.outline,
    error: MD3Light.error,
    onError: MD3Light.onError,
    errorContainer: MD3Light.errorContainer,
  },
};

export const DarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: MD3Dark.primary,
    onPrimary: MD3Dark.onPrimary,
    primaryContainer: MD3Dark.primaryContainer,
    onPrimaryContainer: MD3Dark.onPrimaryContainer,
    background: MD3Dark.surface,
    surface: MD3Dark.surface,
    surfaceVariant: MD3Dark.surfaceVariant,
    onSurface: MD3Dark.onSurface,
    onSurfaceVariant: MD3Dark.onSurfaceVariant,
    outline: MD3Dark.outline,
    error: MD3Dark.error,
    onError: MD3Dark.onError,
    errorContainer: MD3Dark.errorContainer,
  },
};
