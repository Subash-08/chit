'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/Providers';
import { ChitTypeChip, StatusChip } from '@/components/StatusChip';
import type { ChitSummary } from '@/types';
import { durationUnit, formatDate, formatINR } from '@/lib/format';
import { exportToExcel, exportToPdf } from '@/lib/export';
import { BRAND } from '@/lib/theme';

const FILTERS = ['All', 'Active', 'Daily', 'Weekly', 'Monthly', 'Completed'] as const;

interface ChitPnL {
  chitId: string;
  title: string;
  type: 'Daily' | 'Weekly' | 'Monthly';
  inChargeName: string;
  memberCount: number;
  payoutsCount: number;
  totalScheduled: number;
  totalCollected: number;
  cashCollected: number;
  onlineCollected: number;
  overdueReceivable: number;
  overdueCount: number;
  totalRemaining: number;
  grossPayouts: number;
  netPayoutsDisbursed: number;
  commissionEarned: number;
  reductionGiven: number;
  cancelledCount: number;
  cancelledAmount: number;
  netCashPosition: number;
  foremanProfit: number;
  status: 'Profit' | 'Loss';
}

export default function ChitsPage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const [chits, setChits] = useState<ChitSummary[]>([]);
  const [pnlMap, setPnlMap] = useState<Record<string, ChitPnL>>({});
  const [pnlTotals, setPnlTotals] = useState<any | null>(null);
  const [selectedPnl, setSelectedPnl] = useState<ChitPnL | null>(null);
  const [statusTarget, setStatusTarget] = useState<ChitSummary | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [commTarget, setCommTarget] = useState<ChitSummary | null>(null);
  const [commValue, setCommValue] = useState('5');
  const [savingComm, setSavingComm] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(filter === 'All' ? '/api/chits' : `/api/chits?type=${filter}`).then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.message || 'Failed to load chits');
        return j as ChitSummary[];
      }),
      fetch('/api/chits/pnl').then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.message || 'Failed to load P&L');
        return j as { items: ChitPnL[]; totals: any };
      }),
    ])
      .then(([list, pnl]) => {
        setChits(list);
        setPnlMap(Object.fromEntries(pnl.items.map((x) => [x.chitId, x])));
        setPnlTotals(pnl.totals);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [filter, reloadTick]);

  const handleSaveCommission = async () => {
    if (!commTarget) return;
    const numeric = Number(commValue);
    if (!Number.isFinite(numeric) || numeric < 0 || numeric > 100) {
      setError('Commission % must be between 0 and 100.');
      return;
    }
    setSavingComm(true);
    setError('');
    try {
      const r = await fetch(`/api/chits/${commTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commissionPercent: numeric }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || 'Failed to update commission');
      setCommTarget(null);
      setReloadTick((t) => t + 1);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSavingComm(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    setUpdatingStatus(true);
    setError('');
    try {
      const nextStatus = statusTarget.status === 'Completed' ? 'Active' : 'Completed';
      const r = await fetch(`/api/chits/${statusTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || 'Failed to update chit status');
      setStatusTarget(null);
      setReloadTick((t) => t + 1);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const exportChitPnlExcel = (p: ChitPnL) => {
    exportToExcel(`${p.title.replace(/\s+/g, '-')}-PnL.xlsx`, 'Profit & Loss', [
      { Section: 'Income', LineItem: 'Total Scheduled Chit Value', Amount: p.totalScheduled },
      { Section: 'Income', LineItem: 'Total Collected (Active)', Amount: p.totalCollected },
      { Section: 'Income', LineItem: '  - Cash Collected', Amount: p.cashCollected },
      { Section: 'Income', LineItem: '  - UPI / Bank Collected', Amount: p.onlineCollected },
      { Section: 'Income', LineItem: 'Commission Earned', Amount: p.commissionEarned },
      { Section: 'Outflow', LineItem: 'Net Payouts Disbursed', Amount: p.netPayoutsDisbursed },
      { Section: 'Outflow', LineItem: 'Reduction / Discount Given', Amount: p.reductionGiven },
      { Section: 'Receivables', LineItem: `Overdue / Pending (${p.overdueCount} dues)`, Amount: p.overdueReceivable },
      { Section: 'Receivables', LineItem: 'Total Remaining Future Dues', Amount: p.totalRemaining },
      { Section: 'Audit', LineItem: `Cancelled Entries (${p.cancelledCount})`, Amount: p.cancelledAmount },
      { Section: 'Summary', LineItem: 'Net Cash Position (Collected - Disbursed)', Amount: p.netCashPosition },
      { Section: 'Summary', LineItem: 'Foreman Net Profit (Commission - Reduction)', Amount: p.foremanProfit },
    ]);
  };

  const exportChitPnlPdf = (p: ChitPnL) => {
    exportToPdf(
      `${p.title.replace(/\s+/g, '-')}-PnL.pdf`,
      `${p.title} — Profit & Loss Report`,
      `${p.type} · ${p.memberCount} members · In-charge: ${p.inChargeName} · Generated ${formatDate(new Date())}`,
      ['Category', 'Particulars', 'Amount (INR)'],
      [
        ['Income', 'Total Collected (Active)', formatINR(p.totalCollected)],
        ['Income', '  Cash Collected', formatINR(p.cashCollected)],
        ['Income', '  UPI / Bank Collected', formatINR(p.onlineCollected)],
        ['Income', 'Commission Earned', formatINR(p.commissionEarned)],
        ['Outflow', `Net Payouts Disbursed (${p.payoutsCount} turns)`, formatINR(p.netPayoutsDisbursed)],
        ['Outflow', 'Reduction / Discount Given', formatINR(p.reductionGiven)],
        ['Receivables', `Overdue / Pending (${p.overdueCount} dues)`, formatINR(p.overdueReceivable)],
        ['Receivables', 'Remaining Future Dues', formatINR(p.totalRemaining)],
        ['Result', 'Net Cash Position (Surplus / Deficit)', formatINR(p.netCashPosition)],
        ['Result', 'Foreman Net Profit (Comm - Reduction)', formatINR(p.foremanProfit)],
      ],
    );
  };

  return (
    <AppShell>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h4">Chit Groups</Typography>
        {user?.role === 'admin' && (
          <Button variant="contained" component={Link} href="/chits/new" startIcon={<AddRoundedIcon />}>
            New chit
          </Button>
        )}
      </Box>

      {/* Overall Portfolio P&L Summary Strip */}
      {!loading && pnlTotals && (
        <Paper
          variant="outlined"
          sx={{
            p: 2,
            borderRadius: 1.5,
            bgcolor: '#FFFFFF',
            mb: 2,
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
            gap: 1.5,
          }}
        >
          <PnlStat label="Total Collected" value={formatINR(pnlTotals.totalCollected)} color={BRAND.green} />
          <PnlStat label="Payouts Disbursed" value={formatINR(pnlTotals.netPayoutsDisbursed)} color={BRAND.text} />
          <PnlStat
            label="Commission Profit"
            value={formatINR(pnlTotals.foremanProfit)}
            color={pnlTotals.foremanProfit >= 0 ? BRAND.purple : BRAND.red}
          />
          <PnlStat
            label="Net Cash (P&L)"
            value={`${pnlTotals.netCashPosition >= 0 ? '+' : ''}${formatINR(pnlTotals.netCashPosition)}`}
            color={pnlTotals.netCashPosition >= 0 ? BRAND.greenDark : BRAND.redText}
          />
        </Paper>
      )}

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
        {FILTERS.map((f) => (
          <Button
            key={f}
            size="small"
            variant={filter === f ? 'contained' : 'outlined'}
            onClick={() => setFilter(f)}
            sx={{ borderRadius: 1, px: 2, bgcolor: filter === f ? BRAND.green : '#FFFFFF' }}
          >
            {f}
          </Button>
        ))}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
      ) : chits.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 1.5, color: 'text.secondary' }}>
          No {filter === 'All' ? '' : filter.toLowerCase()} chit groups found.
        </Paper>
      ) : (
        <Stack spacing={1.75}>
          {chits.map((c) => {
            const pct = c.totalScheduled > 0 ? Math.round((c.totalCollected / c.totalScheduled) * 100) : 0;
            const pnl = pnlMap[c.id];
            const isSurplus = (pnl?.netCashPosition ?? 0) >= 0;
            const isCompleted = c.status === 'Completed';
            return (
              <Paper
                key={c.id}
                variant="outlined"
                sx={{
                  p: 2.25,
                  borderRadius: 1.5,
                  bgcolor: isCompleted ? '#F8FAF9' : '#FFFFFF',
                  borderColor: isCompleted ? '#CBD5E1' : BRAND.border,
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="h6" fontWeight={700}>{c.title}</Typography>
                    <ChitTypeChip type={c.type} />
                    <Chip
                      size="small"
                      label={`Comm: ${c.commissionPercent ?? 5}%`}
                      sx={{
                        borderRadius: 1,
                        bgcolor: (c.commissionPercent ?? 5) > 7 ? BRAND.amberBg : BRAND.purpleBg,
                        color: (c.commissionPercent ?? 5) > 7 ? BRAND.amberText : BRAND.purpleText,
                        fontWeight: 700,
                      }}
                    />
                    {isCompleted && <StatusChip status="Completed" />}
                  </Box>
                  {pnl && (
                    <Chip
                      size="small"
                      icon={isSurplus ? <TrendingUpRoundedIcon sx={{ fontSize: '16px !important' }} /> : <TrendingDownRoundedIcon sx={{ fontSize: '16px !important' }} />}
                      label={`${isSurplus ? 'Surplus' : 'Deficit'} ${isSurplus ? '+' : ''}${formatINR(pnl.netCashPosition)}`}
                      sx={{
                        borderRadius: 1,
                        bgcolor: isSurplus ? BRAND.greenSoft : BRAND.redBg,
                        color: isSurplus ? BRAND.greenDark : BRAND.redText,
                        fontWeight: 700,
                      }}
                    />
                  )}
                </Box>

                <Typography variant="body2" color="text.secondary" mb={1.25}>
                  {formatINR(c.instalmentAmount)} × {c.duration} {durationUnit(c.type, c.duration)} · {c.memberCount} members · {c.inCharge?.name || '-'} · Total {formatINR(c.totalChitValue)}
                </Typography>

                <LinearProgress
                  variant="determinate"
                  value={pct}
                  sx={{ height: 6, borderRadius: 1, bgcolor: '#E5EFEA', mb: 1.5, '& .MuiLinearProgress-bar': { bgcolor: isCompleted ? '#64748B' : BRAND.greenBright, borderRadius: 1 } }}
                />

                {/* Per-Chit Profit & Loss Summary Strip */}
                {pnl && (
                  <Box
                    sx={{
                      p: 1.5,
                      mb: 1.5,
                      borderRadius: 1,
                      bgcolor: '#F7FAF8',
                      border: `1px solid ${BRAND.border}`,
                      display: 'grid',
                      gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
                      gap: 1.25,
                    }}
                  >
                    <PnlStat label="Collected (In)" value={formatINR(pnl.totalCollected)} color={BRAND.green} small />
                    <PnlStat label="Payouts (Out)" value={formatINR(pnl.netPayoutsDisbursed)} color={BRAND.text} small />
                    <PnlStat label="Commission Profit" value={formatINR(pnl.foremanProfit)} color={BRAND.purple} small />
                    <PnlStat label="Overdue / Pending" value={formatINR(pnl.overdueReceivable)} color={pnl.overdueReceivable > 0 ? BRAND.redText : BRAND.textMuted} small />
                  </Box>
                )}

                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                  <Button size="small" variant="outlined" component={Link} href={`/members?chitId=${c.id}`}>
                    Members ({c.memberCount})
                  </Button>
                  {!isCompleted && (
                    <Button size="small" variant="contained" component={Link} href={`/collection?chitId=${c.id}`}>
                      Collect Due #{c.activeDueNo}
                    </Button>
                  )}
                  <Button size="small" variant="outlined" component={Link} href={`/payouts?chitId=${c.id}`}>
                    Payouts ({c.takenCount})
                  </Button>
                  {pnl && (
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<AssessmentOutlinedIcon fontSize="small" />}
                      onClick={() => setSelectedPnl(pnl)}
                      sx={{ ml: { sm: 'auto' }, bgcolor: '#FFFFFF' }}
                    >
                      P&amp;L Report
                    </Button>
                  )}
                  {user?.role === 'admin' && (
                    <>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<EditOutlinedIcon fontSize="small" />}
                        onClick={() => {
                          setCommTarget(c);
                          setCommValue(String(c.commissionPercent ?? 5));
                        }}
                      >
                        Commission
                      </Button>
                      <Button
                        size="small"
                        variant="text"
                        color={isCompleted ? 'primary' : 'inherit'}
                        onClick={() => setStatusTarget(c)}
                      >
                        {isCompleted ? 'Reopen' : 'Close chit'}
                      </Button>
                    </>
                  )}
                </Box>
              </Paper>
            );
          })}
        </Stack>
      )}

      {/* Edit Commission % Modal */}
      <Dialog
        open={Boolean(commTarget)}
        onClose={() => setCommTarget(null)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        {commTarget && (
          <>
            <DialogTitle sx={{ fontWeight: 700 }}>
              Edit Commission · {commTarget.title}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={1.75} sx={{ mt: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Assign the default commission rate for <strong>{commTarget.title}</strong>. This automatically pre-fills on new payouts (existing payout records remain unchanged).
                </Typography>
                <TextField
                  label="Commission (%)"
                  type="number"
                  fullWidth
                  autoFocus
                  inputProps={{ min: 0, max: 100, step: 0.5 }}
                  value={commValue}
                  onChange={(e) => setCommValue(e.target.value)}
                />
                {Number(commValue) > 7 && (
                  <Alert severity="warning">
                    {commValue}% exceeds the <strong>7% limit</strong> in the Chit Funds Act. Please confirm with an auditor.
                  </Alert>
                )}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button onClick={() => setCommTarget(null)} color="inherit" disabled={savingComm}>
                Cancel
              </Button>
              <Button variant="contained" onClick={handleSaveCommission} disabled={savingComm}>
                {savingComm ? 'Saving...' : 'Save commission'}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Close / Reopen Chit Confirmation Modal */}
      <Dialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        {statusTarget && (
          <>
            <DialogTitle sx={{ fontWeight: 700 }}>
              {statusTarget.status === 'Completed' ? `Reopen ${statusTarget.title}?` : `Close ${statusTarget.title}?`}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={1.5} sx={{ mt: 0.5 }}>
                {statusTarget.status === 'Completed' ? (
                  <Typography variant="body2" color="text.secondary">
                    This will move <strong>{statusTarget.title}</strong> back to Active chits and include it in Today&apos;s Dashboard KPIs.
                  </Typography>
                ) : (
                  <>
                    <Typography variant="body2" color="text.secondary">
                      When closed, <strong>{statusTarget.title}</strong> moves to the <strong>Completed</strong> tab and hides the Collect button. All members, receipts, payouts, and the P&amp;L report remain archived permanently.
                    </Typography>
                    {pnlMap[statusTarget.id]?.overdueReceivable > 0 && (
                      <Alert severity="warning">
                        Note: {pnlMap[statusTarget.id].overdueCount} due(s) still have an unpaid balance of{' '}
                        <strong>{formatINR(pnlMap[statusTarget.id].overdueReceivable)}</strong>.
                      </Alert>
                    )}
                    {statusTarget.takenCount < statusTarget.memberCount && (
                      <Alert severity="info">
                        {statusTarget.memberCount - statusTarget.takenCount} member(s) have not yet taken payout.
                      </Alert>
                    )}
                  </>
                )}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button onClick={() => setStatusTarget(null)} color="inherit" disabled={updatingStatus}>
                Cancel
              </Button>
              <Button
                variant="contained"
                color={statusTarget.status === 'Completed' ? 'primary' : 'warning'}
                onClick={handleToggleStatus}
                disabled={updatingStatus}
              >
                {updatingStatus ? 'Updating...' : statusTarget.status === 'Completed' ? 'Reopen chit' : 'Confirm close'}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Detailed Per-Chit Profit & Loss Modal */}
      <Dialog
        open={Boolean(selectedPnl)}
        onClose={() => setSelectedPnl(null)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 4 } }}
      >
        {selectedPnl && (
          <>
            <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>
              {selectedPnl.title} · Profit &amp; Loss
              <Typography variant="caption" color="text.secondary" display="block" fontWeight={500}>
                {selectedPnl.type} · {selectedPnl.memberCount} members · In-charge: {selectedPnl.inChargeName}
              </Typography>
            </DialogTitle>
            <DialogContent>
              <Stack spacing={1.25} sx={{ mt: 1 }}>
                <SectionLabel>INCOME (INFLOW)</SectionLabel>
                <Row label="Total Collected (Active)" value={formatINR(selectedPnl.totalCollected)} bold color={BRAND.green} />
                <Row label="• Cash Received" value={formatINR(selectedPnl.cashCollected)} muted />
                <Row label="• UPI / Bank Received" value={formatINR(selectedPnl.onlineCollected)} muted />
                <Row label="Commission Earned" value={formatINR(selectedPnl.commissionEarned)} bold color={BRAND.purple} />

                <Divider />
                <SectionLabel>OUTFLOW &amp; DEDUCTIONS</SectionLabel>
                <Row label={`Net Payouts Disbursed (${selectedPnl.payoutsCount} turns)`} value={formatINR(selectedPnl.netPayoutsDisbursed)} bold />
                <Row label="Reduction / Discount Given" value={formatINR(selectedPnl.reductionGiven)} />

                <Divider />
                <SectionLabel>RECEIVABLES</SectionLabel>
                <Row label={`Overdue / Pending (${selectedPnl.overdueCount} dues)`} value={formatINR(selectedPnl.overdueReceivable)} color={BRAND.redText} bold />
                <Row label="Remaining Future Dues" value={formatINR(selectedPnl.totalRemaining)} muted />
                {selectedPnl.cancelledCount > 0 && (
                  <Row label={`Cancelled Entries (${selectedPnl.cancelledCount})`} value={formatINR(selectedPnl.cancelledAmount)} muted />
                )}

                <Divider />
                <Box
                  sx={{
                    p: 1.75,
                    borderRadius: 3,
                    bgcolor: selectedPnl.netCashPosition >= 0 ? BRAND.greenSoft : BRAND.redBg,
                  }}
                >
                  <Row
                    label="Net Cash Position (In − Out)"
                    value={`${selectedPnl.netCashPosition >= 0 ? '+' : ''}${formatINR(selectedPnl.netCashPosition)}`}
                    bold
                    color={selectedPnl.netCashPosition >= 0 ? BRAND.greenDark : BRAND.redText}
                  />
                  <Box sx={{ mt: 0.75 }}>
                    <Row
                      label="Foreman Profit (Comm − Red.)"
                      value={formatINR(selectedPnl.foremanProfit)}
                      bold
                      color={selectedPnl.foremanProfit >= 0 ? BRAND.purpleText : BRAND.redText}
                    />
                  </Box>
                </Box>
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5, gap: 1, flexWrap: 'wrap' }}>
              <Button size="small" variant="outlined" startIcon={<DownloadRoundedIcon />} onClick={() => exportChitPnlExcel(selectedPnl)}>
                Excel
              </Button>
              <Button size="small" variant="outlined" startIcon={<PictureAsPdfOutlinedIcon />} onClick={() => exportChitPnlPdf(selectedPnl)}>
                PDF
              </Button>
              <Button size="small" variant="contained" onClick={() => setSelectedPnl(null)} sx={{ ml: 'auto' }}>
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </AppShell>
  );
}

function PnlStat({ label, value, color, small }: { label: string; value: string; color?: string; small?: boolean }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, fontSize: small ? '0.68rem' : '0.73rem' }}>
        {label}
      </Typography>
      <Typography
        sx={{
          fontWeight: 800,
          color: color || BRAND.text,
          fontSize: small ? '0.92rem' : { xs: '1.05rem', md: '1.2rem' },
          lineHeight: 1.25,
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: '0.07em' }}>
      {children}
    </Typography>
  );
}

function Row({ label, value, bold, muted, color }: { label: string; value: string; bold?: boolean; muted?: boolean; color?: string }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5 }}>
      <Typography variant="body2" color={muted ? 'text.secondary' : 'text.primary'} sx={{ fontWeight: bold ? 600 : 400 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: bold ? 800 : 600, color: color || (muted ? 'text.secondary' : BRAND.text), whiteSpace: 'nowrap' }}>
        {value}
      </Typography>
    </Box>
  );
}
