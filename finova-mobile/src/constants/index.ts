// ─── API Configuration ─────────────────────────────────────────────
// Using localhost with adb reverse port forwarding (adb reverse tcp:5000 tcp:5000)
export const API_BASE_URL = __DEV__
  ? 'http://localhost:5000/api'
  : 'https://your-production-url.com/api';

// ─── Storage Keys ──────────────────────────────────────────────────
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'finova_auth_token',
  USER_DATA: 'finova_user_data',
  BIOMETRIC_ENABLED: 'finova_biometric_enabled',
  OFFLINE_TRANSACTIONS: 'finova_offline_transactions',
  THEME: 'finova_theme',
} as const;

// ─── Categories ────────────────────────────────────────────────────
export const CATEGORIES = {
  EXPENSE: [
    { label: 'Food', icon: 'food', color: '#FF6B6B' },
    { label: 'Transport', icon: 'car', color: '#4ECDC4' },
    { label: 'Shopping', icon: 'shopping', color: '#45B7D1' },
    { label: 'Entertainment', icon: 'gamepad-variant', color: '#96CEB4' },
    { label: 'Bills', icon: 'file-document', color: '#FFEAA7' },
    { label: 'Health', icon: 'hospital', color: '#DDA0DD' },
    { label: 'Education', icon: 'school', color: '#98D8C8' },
    { label: 'Other', icon: 'dots-horizontal', color: '#B0B0B0' },
  ],
  INCOME: [
    { label: 'Salary', icon: 'cash', color: '#00B894' },
    { label: 'Freelance', icon: 'laptop', color: '#0984E3' },
    { label: 'Investment', icon: 'chart-line', color: '#6C5CE7' },
    { label: 'Gift', icon: 'gift', color: '#FD79A8' },
    { label: 'Other', icon: 'dots-horizontal', color: '#B0B0B0' },
  ],
} as const;

// ─── Theme Colors ──────────────────────────────────────────────────
export const COLORS = {
  primary: '#6C5CE7',
  primaryLight: '#A29BFE',
  primaryDark: '#4834D4',
  secondary: '#00CEC9',
  accent: '#FD79A8',

  income: '#00B894',
  expense: '#FF6B6B',

  background: '#F8F9FA',
  surface: '#FFFFFF',
  card: '#FFFFFF',

  text: '#2D3436',
  textSecondary: '#636E72',
  textLight: '#B2BEC3',

  border: '#DFE6E9',
  divider: '#F1F2F6',

  success: '#00B894',
  warning: '#FDCB6E',
  error: '#FF7675',
  info: '#74B9FF',

  white: '#FFFFFF',
  black: '#000000',

  darkBackground: '#1A1A2E',
  darkSurface: '#16213E',
  darkCard: '#0F3460',
} as const;

// ─── Fonts & Sizes ─────────────────────────────────────────────────
export const SIZES = {
  xs: 10,
  sm: 12,
  md: 14,
  base: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  title: 40,

  radius: 12,
  radiusSm: 8,
  radiusLg: 16,
  radiusXl: 24,

  padding: 16,
  paddingSm: 8,
  paddingLg: 24,
} as const;

// ─── Month Names ───────────────────────────────────────────────────
export const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

// ─── Currency Symbols ──────────────────────────────────────────────
export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  TRY: '₺',
  JPY: '¥',
  CAD: 'C$',
  AUD: 'A$',
};
