import { createTheme } from '@mui/material/styles';

export const BRAND = {
  green: '#0E6B4E',
  greenBright: '#10B981',
  greenDark: '#0A4E39',
  greenSoft: '#E2F5EE',
  navy: '#0A2520',
  sidebar: '#08251C',
  sidebarHover: 'rgba(255,255,255,0.08)',
  sidebarActive: 'rgba(16,185,129,0.22)',
  bg: '#F3F7F5',
  card: '#FFFFFF',
  border: '#DCE6E1',
  text: '#0F241D',
  textMuted: '#5C7068',
  amber: '#D97706',
  amberBg: '#FEF3C7',
  amberText: '#92400E',
  red: '#DC2626',
  redBg: '#FEE2E2',
  redText: '#991B1B',
  blue: '#0284C7',
  blueBg: '#E0F2FE',
  blueText: '#075985',
  purple: '#7C3AED',
  purpleBg: '#EDE9FE',
  purpleText: '#5B21B6',
};

// Base borderRadius = 4 (MUI multiplies theme spacing units by this; previously 14 made borderRadius:4 => 56px ovals!)
export const theme = createTheme({
  palette: {
    primary: {
      main: BRAND.green,
      dark: BRAND.greenDark,
      light: BRAND.greenSoft,
      contrastText: '#FFFFFF',
    },
    background: {
      default: BRAND.bg,
      paper: BRAND.card,
    },
    text: {
      primary: BRAND.text,
      secondary: BRAND.textMuted,
    },
    divider: BRAND.border,
  },
  typography: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    h4: { fontWeight: 800, letterSpacing: '-0.025em', color: BRAND.text },
    h5: { fontWeight: 700, letterSpacing: '-0.02em', color: BRAND.text },
    h6: { fontWeight: 700, letterSpacing: '-0.01em', color: BRAND.text },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: { borderRadius: 4 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          paddingTop: 8,
          paddingBottom: 8,
          boxShadow: 'none',
          '&:hover': { boxShadow: 'none' },
        },
        outlined: {
          borderColor: '#C2D2CA',
          color: BRAND.green,
          '&:hover': { borderColor: BRAND.green, backgroundColor: BRAND.greenSoft },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none', borderRadius: 8 },
        outlined: { borderColor: BRAND.border },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 8 },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          backgroundColor: '#FFFFFF',
          '& fieldset': { borderColor: '#C8D6CF' },
          '&:hover fieldset': { borderColor: BRAND.green },
          '&.Mui-focused fieldset': { borderColor: BRAND.green, borderWidth: 1.5 },
        },
      },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 600, borderRadius: 6 } },
    },
  },
});
