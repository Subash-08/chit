'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Box, Button, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { AppShell } from '@/components/AppShell';
import type { AuthUser, ChitType } from '@/types';
import { formatDate, formatINR } from '@/lib/format';

function previewDates(type: ChitType, startDate: string, duration: number, collectByDay: number) {
  if (!startDate || duration <= 0) return { first: null, last: null };
  const s = new Date(startDate);
  if (Number.isNaN(s.getTime())) return { first: null, last: null };
  const dates: Date[] = [];
  for (let i = 0; i < duration; i++) {
    if (type === 'Daily') {
      const d = new Date(s);
      d.setDate(s.getDate() + i);
      dates.push(d);
    } else if (type === 'Weekly') {
      const d = new Date(s);
      d.setDate(s.getDate() + i * 7);
      dates.push(d);
    } else {
      const m = s.getMonth() + i;
      const last = new Date(s.getFullYear(), m + 1, 0).getDate();
      dates.push(new Date(s.getFullYear(), m, Math.min(collectByDay >= 1 ? collectByDay : s.getDate(), last)));
    }
  }
  return { first: dates[0], last: dates[dates.length - 1] };
}

export default function CreateChitPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ChitType>('Monthly');
  const [startDate, setStartDate] = useState('2027-01-01');
  const [instalmentAmount, setInstalmentAmount] = useState('5000');
  const [duration, setDuration] = useState('11');
  const [collectByDay, setCollectByDay] = useState('25');
  const [commissionPercent, setCommissionPercent] = useState('5');
  const [inChargeId, setInChargeId] = useState('');
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/users')
      .then((r) => (r.ok ? r.json() : []))
      .then((list: AuthUser[]) => {
        setUsers(list);
        const ic = list.find((u) => u.role === 'in_charge') || list[0];
        if (ic) setInChargeId(ic.id);
      })
      .catch(() => {});
  }, []);

  const amt = Math.max(0, Number(instalmentAmount) || 0);
  const dur = Math.max(0, Number(duration) || 0);
  const { first, last } = useMemo(
    () => previewDates(type, startDate, dur, Number(collectByDay) || 1),
    [type, startDate, dur, collectByDay],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/chits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          type,
          instalmentAmount: amt,
          duration: dur,
          startDate,
          collectByDay: type === 'Monthly' ? Number(collectByDay) || undefined : undefined,
          commissionPercent: Number(commissionPercent) || 0,
          inChargeId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not create plan.');
      router.push(`/members?chitId=${data.id}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <Box sx={{ width: '100%', maxWidth: 760 }}>
        <Button startIcon={<ArrowBackRoundedIcon />} color="inherit" onClick={() => router.back()} sx={{ pl: 0, mb: 1 }}>
          Back
        </Button>
        <Typography variant="h4" mb={2.5}>1. Create plan</Typography>

        <form onSubmit={handleSubmit}>
          <Stack spacing={2.25}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Plan name" placeholder="e.g., Jan Chit" required value={title} onChange={(e) => setTitle(e.target.value)} />
            <TextField select label="Chit type (Daily / Weekly / Monthly)" value={type} onChange={(e) => setType(e.target.value as ChitType)}>
              <MenuItem value="Daily">Daily</MenuItem>
              <MenuItem value="Weekly">Weekly</MenuItem>
              <MenuItem value="Monthly">Monthly</MenuItem>
            </TextField>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <TextField label="Start date" type="date" InputLabelProps={{ shrink: true }} value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
              <TextField label="End date (auto)" value={last ? formatDate(last) : '-'} InputProps={{ readOnly: true }} />
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <TextField label="Amount per due (₹)" type="number" value={instalmentAmount} onChange={(e) => setInstalmentAmount(e.target.value)} required />
              <TextField label={type === 'Daily' ? 'Duration (days)' : type === 'Weekly' ? 'Duration (weeks)' : 'Duration (months)'} type="number" value={duration} onChange={(e) => setDuration(e.target.value)} required />
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <TextField label="Cycle count (auto)" value={dur} InputProps={{ readOnly: true }} />
              {type === 'Monthly' ? (
                <TextField label="Collect by (day)" type="number" inputProps={{ min: 1, max: 31 }} value={collectByDay} onChange={(e) => setCollectByDay(e.target.value)} />
              ) : (
                <TextField select label="In-charge" value={inChargeId} onChange={(e) => setInChargeId(e.target.value)} required>
                  {users.map((u) => <MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>)}
                </TextField>
              )}
            </Box>
            {type === 'Monthly' && (
              <TextField select label="In-charge" value={inChargeId} onChange={(e) => setInChargeId(e.target.value)} required>
                {users.map((u) => <MenuItem key={u.id} value={u.id}>{u.name} ({u.role === 'admin' ? 'Admin' : 'In-charge'})</MenuItem>)}
              </TextField>
            )}
            <TextField
              label="Commission (%)"
              type="number"
              inputProps={{ min: 0, max: 100, step: 0.5 }}
              value={commissionPercent}
              onChange={(e) => setCommissionPercent(e.target.value)}
              helperText="Default commission applied to payouts in this chit plan (editable anytime)."
            />
            {Number(commissionPercent) > 7 && (
              <Alert severity="warning">
                Commission of {commissionPercent}% exceeds the <strong>7% limit</strong> in the Chit Funds Act. Please confirm this rate with an auditor.
              </Alert>
            )}
            <Paper variant="outlined" sx={{ p: 2.25, borderRadius: 3.5, bgcolor: '#FFFFFF' }}>
              <Typography variant="body2" color="text.secondary">Total per person</Typography>
              <Typography variant="h5" fontWeight={800}>{formatINR(amt)} × {dur} = {formatINR(amt * dur)}</Typography>
              {first && last && <Typography variant="body2" color="text.secondary" mt={0.5}>First due {formatDate(first)} · last due {formatDate(last)}</Typography>}
            </Paper>
            <Button type="submit" variant="contained" size="large" fullWidth disabled={saving} sx={{ py: 1.45, fontWeight: 700 }}>
              {saving ? 'Saving...' : 'Save plan'}
            </Button>
          </Stack>
        </form>
      </Box>
    </AppShell>
  );
}
