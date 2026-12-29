'use client';

import { useEffect, useState } from 'react';
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material';
import { AppShell } from '@/components/AppShell';
import { formatDateTime, formatINR } from '@/lib/format';
import { BRAND } from '@/lib/theme';

const DENOMS = [500, 200, 100, 50, 20, 10, 5, 2, 1];

/**
 * Day Closing Cash Settlement Denomination Calculator
 * Directly inspired by Reference Screenshot #7
 */
export default function SettlementPage() {
  const [counts, setCounts] = useState<Record<number, string>>(
    Object.fromEntries(DENOMS.map((d) => [d, '0'])),
  );
  const [cashToday, setCashToday] = useState(0);
  const [onlineToday, setOnlineToday] = useState(0);
  const [recent, setRecent] = useState<any[]>([]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const load = () => {
    fetch('/api/settlement')
      .then((r) => r.json())
      .then((d) => {
        setCashToday(d.cashToday || 0);
        setOnlineToday(d.onlineToday || 0);
        setRecent(d.recentSettlements || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const totalCounted = DENOMS.reduce((sum, d) => sum + d * Math.max(0, Number(counts[d]) || 0), 0);
  const diff = totalCounted - cashToday;

  const handleSettle = async () => {
    setSaving(true);
    setMsg('');
    try {
      const r = await fetch('/api/settlement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          totalCounted,
          expectedCash: cashToday,
          denominations: counts,
          note: note.trim(),
        }),
      });
      if (r.ok) {
        setMsg(`Settlement saved: Cash in hand ${formatINR(totalCounted)}.`);
        setNote('');
        load();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <Box sx={{ width: '100%' }}>
        <Typography variant="h4" mb={0.5}>Settlement</Typography>
        <Typography variant="body2" color="text.secondary" mb={2.25}>
          Count physical cash denominations for day closing and reconcile against today&apos;s receipts.
        </Typography>

        {msg && <Alert severity="success" sx={{ mb: 2 }}>{msg}</Alert>}

        {/* Hero Cash in Hand Card inspired by Screenshot #7 */}
        <Paper
          sx={{
            p: 2.5,
            borderRadius: 4,
            bgcolor: BRAND.navy,
            color: '#FFFFFF',
            textAlign: 'center',
            mb: 2.25,
          }}
        >
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.72)', fontWeight: 700, letterSpacing: '0.08em' }}>
            CASH IN HAND
          </Typography>
          <Typography variant="h3" sx={{ color: '#FDE047', fontWeight: 800, my: 0.5 }}>
            {formatINR(totalCounted)}
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.78)' }}>
            System cash today: {formatINR(cashToday)} · Online today: {formatINR(onlineToday)} · Diff: {diff >= 0 ? '+' : ''}{formatINR(diff)}
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.25, borderRadius: 4, bgcolor: '#FFFFFF', mb: 2.25 }}>
          <Stack spacing={1.25}>
            {DENOMS.map((d) => {
              const rowTotal = d * Math.max(0, Number(counts[d]) || 0);
              return (
                <Box key={d} sx={{ display: 'grid', gridTemplateColumns: '64px 20px 1fr 20px 95px', alignItems: 'center', gap: 1 }}>
                  <Typography variant="body2" fontWeight={700}>₹{d}</Typography>
                  <Typography variant="body2" color="text.secondary">×</Typography>
                  <TextField
                    type="number"
                    size="small"
                    inputProps={{ min: 0, inputMode: 'numeric' }}
                    value={counts[d]}
                    onChange={(e) => setCounts((prev) => ({ ...prev, [d]: e.target.value }))}
                  />
                  <Typography variant="body2" color="text.secondary">=</Typography>
                  <Typography variant="body2" fontWeight={700} textAlign="right">{formatINR(rowTotal)}</Typography>
                </Box>
              );
            })}
          </Stack>
          <TextField
            fullWidth
            size="small"
            label="Closing note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            sx={{ mt: 2 }}
          />
          <Button variant="contained" size="large" fullWidth onClick={handleSettle} disabled={saving} sx={{ mt: 2, py: 1.4, fontWeight: 700 }}>
            {saving ? 'Saving...' : 'Settle Amount'}
          </Button>
        </Paper>

        {recent.length > 0 && (
          <>
            <Typography variant="h6" fontWeight={700} mb={1}>Recent Settlements</Typography>
            <Stack spacing={1}>
              {recent.map((s) => (
                <Paper key={s._id} variant="outlined" sx={{ p: 1.75, borderRadius: 3, bgcolor: '#FFFFFF' }}>
                  <Typography variant="body2" fontWeight={600}>{s.summary}</Typography>
                  <Typography variant="caption" color="text.secondary">{formatDateTime(s.createdAt)}</Typography>
                </Paper>
              ))}
            </Stack>
          </>
        )}
      </Box>
    </AppShell>
  );
}
