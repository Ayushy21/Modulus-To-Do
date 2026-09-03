/**
 * Design tokens.
 *
 * Every colour, space, radius and font size in the app comes from here, so the
 * interface stays consistent and a change lands everywhere at once. Screens
 * should never hard-code a hex value or a magic pixel number.
 */

export const colors = {
  // Brand
  primary: '#4F46E5',
  primaryDark: '#4338CA',
  primaryLight: '#EEF2FF',

  // Surfaces
  background: '#F5F6FA',
  surface: '#FFFFFF',
  surfaceAlt: '#F9FAFB',

  // Text
  textPrimary: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#9CA3AF',
  textInverse: '#FFFFFF',

  // Lines
  border: '#E5E7EB',
  borderStrong: '#D1D5DB',

  // Feedback
  success: '#059669',
  successLight: '#ECFDF5',
  warning: '#D97706',
  warningLight: '#FFFBEB',
  danger: '#DC2626',
  dangerLight: '#FEF2F2',
  info: '#2563EB',
  infoLight: '#EFF6FF',

  // Priority accents — each also carries a label and an icon in the UI so the
  // meaning never depends on colour alone (accessibility).
  priorityUrgent: '#DC2626',
  priorityUrgentBg: '#FEF2F2',
  priorityHigh: '#EA580C',
  priorityHighBg: '#FFF7ED',
  priorityMedium: '#2563EB',
  priorityMediumBg: '#EFF6FF',
  priorityLow: '#64748B',
  priorityLowBg: '#F1F5F9',

  overlay: 'rgba(17, 24, 39, 0.45)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const fontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 26,
  display: 32,
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

/**
 * Android renders shadows from `elevation`; the iOS shadow* props are included
 * so the same token works if the project is ever run on iOS.
 */
export const shadow = {
  none: {},
  sm: {
    elevation: 1,
    shadowColor: '#111827',
    shadowOpacity: 0.06,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  md: {
    elevation: 3,
    shadowColor: '#111827',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  lg: {
    elevation: 6,
    shadowColor: '#111827',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
} as const;

/** Android's recommended minimum tappable size. */
export const touchTarget = 48;

export const theme = { colors, spacing, radius, fontSize, fontWeight, shadow, touchTarget };

export type Theme = typeof theme;
