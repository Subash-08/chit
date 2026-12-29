'use client';

import { Box, Typography } from '@mui/material';
import { formatCompactINR, formatINR } from '@/lib/format';
import { BRAND } from '@/lib/theme';

/**
 * Cash vs Online Donut Chart inspired by Reference Screenshot #5
 */
export function PaymentSplitDonut({ cash, online }: { cash: number; online: number }) {
  const total = cash + online;
  const radius = 44;
  const stroke = 14;
  const c = 2 * Math.PI * radius;
  const cashPct = total > 0 ? cash / total : 0.5;
  const onlinePct = total > 0 ? online / total : 0.5;
  const cashDash = cashPct * c;
  const onlineDash = onlinePct * c;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, flexWrap: 'wrap' }}>
      <Box sx={{ position: 'relative', width: 112, height: 112, flexShrink: 0 }}>
        <svg width="112" height="112" viewBox="0 0 112 112">
          <circle cx="56" cy="56" r={radius} fill="none" stroke="#E7EFEA" strokeWidth={stroke} />
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="#F59E0B"
            strokeWidth={stroke}
            strokeDasharray={`${cashDash} ${c}`}
            strokeLinecap="round"
            transform="rotate(-90 56 56)"
          />
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke={BRAND.greenBright}
            strokeWidth={stroke}
            strokeDasharray={`${onlineDash} ${c}`}
            strokeDashoffset={-cashDash}
            strokeLinecap="round"
            transform="rotate(-90 56 56)"
          />
        </svg>
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem', fontWeight: 600 }}>
            Total
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 800, color: BRAND.text }}>
            {formatCompactINR(total)}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, flex: 1, minWidth: 130 }}>
        <LegendRow color="#F59E0B" label="Cash" amount={formatINR(cash)} pct={total > 0 ? Math.round(cashPct * 100) : 0} />
        <LegendRow color={BRAND.greenBright} label="UPI / Bank" amount={formatINR(online)} pct={total > 0 ? Math.round(onlinePct * 100) : 0} />
      </Box>
    </Box>
  );
}

function LegendRow({ color, label, amount, pct }: { color: string; label: string; amount: string; pct: number }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: color }} />
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
          {label} ({pct}%)
        </Typography>
      </Box>
      <Typography variant="body2" sx={{ fontWeight: 700, color: BRAND.text }}>
        {amount}
      </Typography>
    </Box>
  );
}

/**
 * Collection by Chit Bar Chart inspired by Reference Screenshot #8
 */
export function ChitCollectionBars({
  items,
}: {
  items: { label: string; collected: number; expected: number }[];
}) {
  const maxVal = Math.max(...items.map((i) => Math.max(i.expected, i.collected)), 1);

  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', gap: 2, height: 130, pt: 1 }}>
      {items.map((item) => {
        const expH = Math.max(12, Math.round((item.expected / maxVal) * 86));
        const colH = Math.max(6, Math.round((item.collected / maxVal) * 86));
        const pct = item.expected > 0 ? Math.round((item.collected / item.expected) * 100) : 0;
        return (
          <Box key={item.label} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, gap: 0.75 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: BRAND.green, fontSize: '0.7rem' }}>
              {pct}%
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.6, height: 88 }}>
              <Box
                sx={{
                  width: { xs: 18, sm: 24 },
                  height: `${expH}px`,
                  bgcolor: '#CFE6DC',
                  borderRadius: '6px 6px 2px 2px',
                  transition: 'height 0.3s ease',
                }}
                title={`Expected: ${formatINR(item.expected)}`}
              />
              <Box
                sx={{
                  width: { xs: 18, sm: 24 },
                  height: `${colH}px`,
                  bgcolor: BRAND.greenBright,
                  borderRadius: '6px 6px 2px 2px',
                  transition: 'height 0.3s ease',
                }}
                title={`Collected: ${formatINR(item.collected)}`}
              />
            </Box>
            <Typography variant="caption" sx={{ fontWeight: 600, color: BRAND.textMuted }} noWrap>
              {item.label}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}
