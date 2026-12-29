'use client';

import { Chip } from '@mui/material';
import { BRAND } from '@/lib/theme';
import type { ChitType, DueStatus } from '@/types';

export function StatusChip({
  status,
}: {
  status: DueStatus | 'Not paid' | 'Taken' | 'Cancelled' | 'Active' | 'Completed';
}) {
  let bg = BRAND.greenSoft;
  let color = BRAND.greenDark;
  let label: string = status;

  if (status === 'Partial') {
    bg = BRAND.amberBg;
    color = BRAND.amberText;
  } else if (status === 'Overdue' || status === 'Not paid' || status === 'Cancelled') {
    bg = BRAND.redBg;
    color = BRAND.redText;
  } else if (status === 'Pending') {
    bg = BRAND.redBg;
    color = BRAND.redText;
    label = 'Not paid';
  } else if (status === 'Upcoming' || status === 'Completed') {
    bg = '#E5EBE8';
    color = BRAND.textMuted;
  } else if (status === 'Taken') {
    bg = BRAND.blueBg;
    color = BRAND.blueText;
  }

  return (
    <Chip
      label={label}
      size="small"
      sx={{ bgcolor: bg, color, fontWeight: 700, fontSize: '0.73rem', height: 24, borderRadius: 1 }}
    />
  );
}

export function ChitTypeChip({ type }: { type: ChitType }) {
  const palette =
    type === 'Monthly'
      ? { bg: BRAND.greenSoft, color: BRAND.greenDark }
      : type === 'Weekly'
      ? { bg: BRAND.blueBg, color: BRAND.blueText }
      : { bg: BRAND.purpleBg, color: BRAND.purpleText };

  return (
    <Chip
      label={type}
      size="small"
      sx={{ bgcolor: palette.bg, color: palette.color, fontWeight: 700, fontSize: '0.73rem', height: 24, borderRadius: 1 }}
    />
  );
}
