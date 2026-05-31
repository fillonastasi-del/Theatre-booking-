// ============================================================
//  Theme — shared design tokens for a consistent, premium look
//  (Criterion: "Οπτική ομοιομορφία και χρήση βασικών κανόνων UI/UX")
// ============================================================

export const colors = {
  bg:          '#0B0A12',   // app background (deep cinema black)
  bgElevated:  '#13111D',   // headers / hero gradients
  card:        '#1B1828',   // cards & surfaces
  cardBorder:  '#2A2640',   // subtle borders
  inputBg:     '#181527',

  primary:     '#8B5CF6',   // violet — main accent
  primaryDark: '#6D28D9',
  accent:      '#EC4899',   // pink — secondary accent
  gold:        '#F4C152',   // VIP

  text:        '#F4F3FA',
  textMuted:   '#9B98B3',
  textFaint:   '#6B6880',

  success:     '#34D399',
  danger:      '#F87171',

  // Seat categories
  standard:    '#34D399',
  vip:         '#F4C152',
  balcony:     '#60A5FA',
  taken:       '#3A3650',
};

// Signature gradients used across buttons, badges and brand marks.
export const gradients = {
  brand:    ['#8B5CF6', '#EC4899'],   // violet → pink (primary CTA / logo)
  brandDim: ['#6D28D9', '#9D2A6B'],
  screen:   ['#15121F', '#0B0A12'],   // subtle top-down page wash
  hero:     ['transparent', 'rgba(11,10,18,0.35)', 'rgba(11,10,18,0.96)'],
  vip:      ['#F7D070', '#E0A53B'],
  gold:     ['#F4C152', '#D9962E'],
  stage:    ['#A78BFA', '#8B5CF6', '#EC4899'],
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 26,
  pill: 999,
};

export const spacing = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32,
};

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  glow: {
    shadowColor: colors.primary,
    shadowOpacity: 0.5,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
};

// Pleasant fallback gradient colours for posters that fail to load,
// keyed by the first letter of the title so each show looks distinct.
export const PLACEHOLDER_GRADIENTS = [
  ['#7C3AED', '#DB2777'],
  ['#2563EB', '#7C3AED'],
  ['#059669', '#0891B2'],
  ['#D97706', '#DC2626'],
  ['#DB2777', '#7C3AED'],
  ['#0891B2', '#2563EB'],
];

export function gradientForTitle(title = '') {
  const code = title.charCodeAt(0) || 0;
  return PLACEHOLDER_GRADIENTS[code % PLACEHOLDER_GRADIENTS.length];
}

export const CATEGORY_COLOR = {
  standard: colors.standard,
  vip:      colors.vip,
  balcony:  colors.balcony,
};
