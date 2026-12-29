'use client';

import { Box, Typography } from '@mui/material';

/**
 * ChitKanakku brand icon — emerald squircle, golden open ring, white checkmark.
 */
export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <Box
      component="svg"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="ChitKanakku logo"
      sx={{ display: 'block', flexShrink: 0 }}
    >
      <rect width="100" height="100" rx="24" fill="#0B6B4F" />
      <path
        d="M 34 25 A 28 28 0 1 0 66 25"
        fill="none"
        stroke="#F5B731"
        strokeWidth="9.5"
        strokeLinecap="round"
      />
      <path
        d="M 34 52 L 45 63 L 68 39"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Box>
  );
}

/**
 * Full ChitKanakku mark + wordmark.
 */
export function BrandLogo({
  size = 34,
  dark = false,
  showText = true,
}: {
  size?: number;
  dark?: boolean;
  showText?: boolean;
}) {
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.15 }}>
      <BrandMark size={size} />
      {showText && (
        <Typography
          sx={{
            fontWeight: 800,
            fontSize: size >= 40 ? '1.65rem' : '1.12rem',
            letterSpacing: '-0.03em',
            lineHeight: 1,
            color: dark ? '#FFFFFF' : '#10211B',
          }}
        >
          Chit
          <Box component="span" sx={{ color: dark ? '#34D399' : '#0B6B4F' }}>
            Kanakku
          </Box>
        </Typography>
      )}
    </Box>
  );
}
