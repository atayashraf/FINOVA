import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider, DefaultTheme } from 'react-native-paper';
import { AuthProvider } from './src/context/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';
import { COLORS } from './src/constants';

// ─── Custom Theme for React Native Paper ──────────────────────────
const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: COLORS.primary,
    accent: COLORS.accent,
    background: COLORS.background,
    surface: COLORS.surface,
    text: COLORS.text,
    error: COLORS.error,
  },
  roundness: 12,
};

/**
 * Finova – Smart Personal Finance App
 *
 * Production-ready cross-platform fintech app with:
 * - Secure JWT authentication
 * - Biometric login (Face ID / Fingerprint)
 * - Transaction management with analytics
 * - Offline-first architecture
 * - Web3 wallet integration
 * - GraphQL & REST API support
 */
export default function App() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <StatusBar style="auto" />
          <AppNavigator />
        </AuthProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
