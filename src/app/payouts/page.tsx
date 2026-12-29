'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CasinoOutlinedIcon from '@mui/icons-material/CasinoOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { AppShell } from '@/components/AppShell';
import { PaginationBar } from '@/components/PaginationBar';
import { useAuth } from '@/components/Providers';
import type { ChitSummary, PaymentMode } from '@/types';
import { formatDate, formatINR } from '@/lib/format';
import { BRAND } from '@/lib/theme';

function PayoutsContent() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const params = useSearchParams();

  const [chits, setChits] = useState<ChitSummary[]>([]);
  const [chitId, setChitId] = useState(params.get('chitId') || '');
  const [elig, setElig] = useState<any | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [histPage, setHistPage] = useState(0);
  const [histRowsPerPage, setHistRowsPerPage] = useState(10);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [winner, setWinner] = useState<{ enrolmentId: string; name: string; wasDrawn: boolean } | null>(null);
  const [commPct, setCommPct] = useState('5');
  const [reduction, setReduction] = useState('0');
  const [mode, setMode] = useState<PaymentMode>('Bank');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetch('/api/chits')
      .then((r) => r.json())
      .then((list: ChitSummary[]) => {
        setChits(list);
        const p = params.get('chitId');
        setChitId(p && list.some((c) => c.id === p) ? p : list[0]?.id || '');
      });
  }, []);

  const load = useCallback(() => {
    if (!chitId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all([fetch(`/api/payouts/eligible/${chitId}`).then((r) => r.json()), fetch(`/api/payouts?chitId=${chitId}`).then((r) => r.json())])
      .then(([e, h]) => {
        setElig(e);
        if (e && typeof e.commissionPercent === 'number') {
          setCommPct(String(e.commissionPercent));
        }
        setHistory(Array.isArray(h) ? h : []);
      })
      .finally(() => setLoading(false));
  }, [chitId]);

  useEffect(() => {
    setSelectedIds([]);
    setWinner(null);
    load();
  }, [load]);

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setWinner(null);
  };

  const handleDraw = async () => {
    setError('');
    setBusy(true);
    try {
      const r = await fetch('/api/payouts/kulukkal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chitId, enrolmentIds: selectedIds }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || 'Draw failed');
      setWinner({ enrolmentId: d.winner.enrolmentId, name: d.winner.name, wasDrawn: true });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const targetId = winner?.enrolmentId || (selectedIds.length === 1 ? selectedIds[0] : '');
  const targetMember = elig?.eligible?.find((m: any) => m.enrolmentId === targetId);
  const gross = elig?.grossPoolAmount || 0;
  const pct = Math.max(0, Number(commPct) || 0);
  const commAmt = Math.round((gross * pct) / 100);
  const redAmt = Math.max(0, Number(reduction) || 0);
  const net = Math.max(0, gross - commAmt - redAmt);

  const handleConfirm = async () => {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const r = await fetch('/api/payouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chitId,
          enrolmentId: targetId,
          commissionPercent: pct,
          reductionAmount: redAmt,
          mode,
          wasDrawn: winner?.wasDrawn || false,
          candidateEnrolmentIds: winner?.wasDrawn ? selectedIds : [],
          note,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || 'Payout failed');
      setSuccess(`Payout #${d.turnNo} confirmed for ${d.memberName}: ${formatINR(d.netPayoutAmount)} via ${d.mode}.`);
      setSelectedIds([]);
      setWinner(null);
      setNote('');
      load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <Box sx={{ width: '100%' }}>
        <Typography variant="h4" mb={2}>Payout & Kulukkal</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <TextField select fullWidth label="Chit" value={chitId} onChange={(e) => setChitId(e.target.value)} sx={{ mb: 2.25 }}>
          {chits.map((c) => <MenuItem key={c.id} value={c.id}>{c.title} ({c.type})</MenuItem>)}
        </TextField>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
        ) : (
          <>
            {isAdmin && elig && (
              <Stack spacing={2} mb={3.5}>
                <Paper variant="outlined" sx={{ p: 2.25, borderRadius: 4, bgcolor: '#FFFFFF' }}>
                  <Typography variant="subtitle1" fontWeight={700}>Requests ({selectedIds.length} selected)</Typography>
                  <Typography variant="body2" color="text.secondary" mb={1.25}>
                    Select requesting members. If 2+ ask, run kulukkal random draw.
                  </Typography>
                  <Box sx={{ maxHeight: 210, overflowY: 'auto', border: `1px solid ${BRAND.border}`, borderRadius: 2.5, mb: 1.75 }}>
                    {(elig.eligible || []).map((m: any) => (
                      <Box key={m.enrolmentId} onClick={() => toggle(m.enrolmentId)} sx={{ display: 'flex', alignItems: 'center', px: 1, py: 0.5, cursor: 'pointer', borderBottom: '1px solid #F0F4F2', '&:hover': { bgcolor: '#F8FAF9' } }}>
                        <Checkbox checked={selectedIds.includes(m.enrolmentId)} size="small" />
                        <Typography variant="body2" fontWeight={600} flex={1}>#{m.ticketNo} {m.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{m.mobile}</Typography>
                      </Box>
                    ))}
                  </Box>
                  <Button variant="outlined" fullWidth startIcon={<CasinoOutlinedIcon />} onClick={handleDraw} disabled={busy || selectedIds.length < 2}>
                    Run kulukkal draw
                  </Button>
                </Paper>

                {(winner || targetMember) && (
                  <Paper variant="outlined" sx={{ p: 2.25, borderRadius: 4, bgcolor: BRAND.greenSoft, borderColor: BRAND.greenBright }}>
                    <Typography variant="caption" color={BRAND.greenDark} fontWeight={700}>
                      {winner?.wasDrawn ? 'KULUKKAL WINNER' : 'SELECTED MEMBER'}
                    </Typography>
                    <Typography variant="h5" fontWeight={800}>{winner?.name || targetMember?.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Saved with date and candidate names in audit log. Member continues paying until chit ends.
                    </Typography>
                  </Paper>
                )}

                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                  <TextField
                    label="Commission (%)"
                    type="number"
                    inputProps={{ min: 0, max: 100, step: 0.5 }}
                    value={commPct}
                    onChange={(e) => setCommPct(e.target.value)}
                    helperText={elig?.commissionPercent !== undefined ? `Plan default: ${elig.commissionPercent}% (editable)` : undefined}
                  />
                  <TextField label="Reduction (₹)" type="number" inputProps={{ min: 0 }} value={reduction} onChange={(e) => setReduction(e.target.value)} />
                </Box>

                {pct > 7 && (
                  <Alert severity="warning" icon={<WarningAmberRoundedIcon />}>
                    Commission of {pct}% exceeds the <strong>7% limit</strong> in the Chit Funds Act. Please check the rate with an auditor.
                  </Alert>
                )}

                <Paper variant="outlined" sx={{ p: 2, borderRadius: 3.5, bgcolor: '#FFFFFF' }}>
                  <Typography variant="body2" color="text.secondary">
                    Gross: {formatINR(gross)} · Commission: -{formatINR(commAmt)} · Reduction: -{formatINR(redAmt)}
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color={BRAND.green} mt={0.4}>
                    Payout amount: {formatINR(net)}
                  </Typography>
                </Paper>

                <TextField select label="Paid by" value={mode} onChange={(e) => setMode(e.target.value as PaymentMode)}>
                  <MenuItem value="Cash">Cash</MenuItem>
                  <MenuItem value="UPI">UPI</MenuItem>
                  <MenuItem value="Bank">Bank</MenuItem>
                </TextField>

                <TextField label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />

                <Button variant="contained" size="large" fullWidth disabled={busy || !targetId} onClick={handleConfirm} sx={{ py: 1.45, fontWeight: 700 }}>
                  {busy ? 'Confirming...' : 'Confirm payout'}
                </Button>
              </Stack>
            )}

            {!isAdmin && <Alert severity="info" sx={{ mb: 2 }}>Only Admin (owner) can run kulukkal draws or confirm payouts.</Alert>}

            <Typography variant="h6" fontWeight={700} mb={1.25}>Payout history ({history.length})</Typography>
            <Stack spacing={1.25}>
              {history.length === 0 ? (
                <Paper variant="outlined" sx={{ p: 3, textAlign: 'center', borderRadius: 3.5 }}>No payouts yet.</Paper>
              ) : history.slice(histPage * histRowsPerPage, histPage * histRowsPerPage + histRowsPerPage).map((p) => (
                <Paper key={p.id} variant="outlined" sx={{ p: 2, borderRadius: 3.5, bgcolor: '#FFFFFF' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4 }}>
                    <Typography variant="subtitle1" fontWeight={700}>Turn #{p.turnNo} · {p.memberName}</Typography>
                    <Typography variant="subtitle1" fontWeight={800} color={BRAND.green}>{formatINR(p.netPayoutAmount)}</Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {formatDate(p.paidAt)} · {p.mode} · Commission {p.commissionPercent}% ({formatINR(p.commissionAmount)})
                  </Typography>
                  {p.kulukkalDraw?.wasDrawn && (
                    <Chip size="small" label={`Kulukkal (${p.kulukkalDraw.candidates.length} candidates)`} sx={{ mt: 1, bgcolor: BRAND.greenSoft, color: BRAND.greenDark }} />
                  )}
                </Paper>
              ))}
            </Stack>
            {history.length > 0 && (
              <Paper variant="outlined" sx={{ mt: 1.5, borderRadius: 3.5, overflow: 'hidden' }}>
                <PaginationBar
                  total={history.length}
                  page={histPage}
                  rowsPerPage={histRowsPerPage}
                  onPageChange={setHistPage}
                  onRowsPerPageChange={setHistRowsPerPage}
                  label="payouts"
                />
              </Paper>
            )}
          </>
        )}
      </Box>
    </AppShell>
  );
}

export default function PayoutsPage() {
  return <Suspense><PayoutsContent /></Suspense>;
}
