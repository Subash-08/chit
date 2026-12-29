'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Box, Button, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/Providers';
import { StatusChip } from '@/components/StatusChip';
import { CollectDialog } from '@/components/CollectDialog';
import { ReceiptDialog } from '@/components/ReceiptDialog';
import { CancelPaymentDialog } from '@/components/CancelPaymentDialog';
import type { ReceiptData } from '@/types';
import { buildWhatsAppLink, formatDate, formatDateTime, formatINR } from '@/lib/format';
import { BRAND } from '@/lib/theme';

export default function MemberLedgerPage() {
  const { enrolmentId } = useParams<{ enrolmentId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [ledger, setLedger] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [collectOpen, setCollectOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<{ id: string; receiptNo: string; amount: number } | null>(null);

  const load = useCallback(() => {
    if (!enrolmentId) return;
    setLoading(true);
    fetch(`/api/members/ledger/${enrolmentId}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.message || 'Failed to load ledger');
        setLedger(j);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [enrolmentId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <AppShell><Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box></AppShell>;
  }
  if (error || !ledger) {
    return <AppShell><Alert severity="error">{error || 'Ledger not found.'}</Alert></AppShell>;
  }

  const nextUnpaid = ledger.dues.find((d: any) => d.status !== 'Paid');
  const waHref = buildWhatsAppLink(
    ledger.member.mobile,
    ledger.member.name,
    ledger.chit.title,
    nextUnpaid?.balance || ledger.summary.pendingBalance || ledger.chit.instalmentAmount,
    nextUnpaid?.dueNo,
  );

  return (
    <AppShell>
      <Box sx={{ maxWidth: 680 }}>
        <Button startIcon={<ArrowBackRoundedIcon />} color="inherit" onClick={() => router.back()} sx={{ pl: 0, mb: 1 }}>
          Back
        </Button>

        {/* Navy Hero Member Card inspired by Reference Screenshot #8 */}
        <Paper
          sx={{
            p: 2.75,
            borderRadius: 4,
            bgcolor: BRAND.navy,
            color: '#FFFFFF',
            mb: 2.25,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 1 }}>
            <Box>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.72)' }}>
                {ledger.chit.title} · Seat #{ledger.ticketNo} · {ledger.chit.duration} cycles
              </Typography>
              <Typography variant="h5" sx={{ color: '#FFFFFF', fontWeight: 800, mt: 0.25 }}>
                {ledger.member.name}
              </Typography>
            </Box>
            {ledger.hasTakenPayout && <StatusChip status="Taken" />}
          </Box>
          <Typography variant="h4" sx={{ color: '#FFFFFF', fontWeight: 800, my: 1 }}>
            {formatINR(ledger.summary.totalScheduled)}
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, pt: 1.25, borderTop: '1px solid rgba(255,255,255,0.14)' }}>
            <Box>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.72)', display: 'block' }}>
                Paid {formatINR(ledger.summary.totalPaid)} ({ledger.summary.paidDuesCount}/{ledger.summary.totalDuesCount} dues)
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.72)' }}>
                Nominee: {ledger.member.nomineeName} · Aadhaar {ledger.member.aadhaarMasked}
              </Typography>
            </Box>
            {ledger.summary.remainingTotal > 0 && (
              <Button
                variant="contained"
                size="small"
                onClick={() => setCollectOpen(true)}
                sx={{ bgcolor: BRAND.greenBright, color: BRAND.navy, fontWeight: 700, '&:hover': { bgcolor: '#34D399' } }}
              >
                Pay {formatINR(nextUnpaid?.balance || 0)}
              </Button>
            )}
          </Box>
        </Paper>

        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 1, mb: 2.5 }}>
          <Button variant="outlined" fullWidth startIcon={<WhatsAppIcon />} component="a" href={waHref} target="_blank" rel="noopener noreferrer" sx={{ bgcolor: '#FFFFFF' }}>
            WhatsApp reminder
          </Button>
          <Button variant="outlined" component="a" href={`tel:${ledger.member.mobile}`} sx={{ bgcolor: '#FFFFFF', px: 2 }}>
            <PhoneOutlinedIcon fontSize="small" />
          </Button>
        </Box>

        <Typography variant="h6" fontWeight={700} mb={1.25}>Due schedule</Typography>
        <Stack spacing={1.1} mb={3}>
          {ledger.dues.map((d: any) => (
            <Paper key={d.id} variant="outlined" sx={{ px: 2, py: 1.5, borderRadius: 3.5, bgcolor: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="body1" fontWeight={700}>Due {d.dueNo} · {formatINR(d.amount)}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {formatDate(d.dueDate)}
                  {d.paidAmount > 0 && d.paidAmount < d.amount ? ` · Paid ${formatINR(d.paidAmount)}, bal ${formatINR(d.balance)}` : d.lastPaidAt ? ` · Paid via ${d.lastPaymentMode}` : ''}
                </Typography>
              </Box>
              <StatusChip status={d.status} />
            </Paper>
          ))}
        </Stack>

        <Typography variant="h6" fontWeight={700} mb={1.25}>Payment history</Typography>
        <Stack spacing={1.1}>
          {ledger.payments.length === 0 ? (
            <Paper variant="outlined" sx={{ p: 3, textAlign: 'center', borderRadius: 3.5 }}>No payments yet.</Paper>
          ) : ledger.payments.map((p: any) => (
            <Paper key={p.id} variant="outlined" sx={{ p: 2, borderRadius: 3.5, bgcolor: p.status === 'Cancelled' ? '#FEF2F2' : '#FFFFFF' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.4 }}>
                <Typography variant="body1" fontWeight={700} sx={{ textDecoration: p.status === 'Cancelled' ? 'line-through' : 'none' }}>
                  {formatINR(p.amount)} · {p.mode}
                </Typography>
                <StatusChip status={p.status === 'Cancelled' ? 'Cancelled' : 'Paid'} />
              </Box>
              <Typography variant="caption" color="text.secondary" display="block">
                {p.receiptNo} · {formatDateTime(p.paidAt)} · Dues: {p.allocations.map((a: any) => `#${a.dueNo}`).join(', ')}
              </Typography>
              {p.status === 'Cancelled' && (
                <Typography variant="caption" color="error" display="block" mt={0.4}>Cancelled: {p.cancelReason}</Typography>
              )}
              <Box sx={{ display: 'flex', gap: 1, mt: 1.25 }}>
                <Button size="small" variant="outlined" onClick={() => {
                  setActiveReceipt({ ...p, chitTitle: ledger.chit.title, memberName: ledger.member.name, memberMobile: ledger.member.mobile });
                  setReceiptOpen(true);
                }}>
                  Receipt
                </Button>
                {user?.role === 'admin' && p.status === 'Active' && (
                  <Button size="small" color="error" onClick={() => setCancelTarget({ id: p.id, receiptNo: p.receiptNo, amount: p.amount })}>
                    Cancel entry
                  </Button>
                )}
              </Box>
            </Paper>
          ))}
        </Stack>

        <CollectDialog
          open={collectOpen}
          onClose={() => setCollectOpen(false)}
          enrolmentId={ledger.enrolmentId}
          memberName={ledger.member.name}
          chitTitle={ledger.chit.title}
          suggestedAmount={nextUnpaid?.balance || 0}
          maxBalance={ledger.summary.remainingTotal}
          onSuccess={(r) => {
            load();
            setActiveReceipt(r);
            setReceiptOpen(true);
          }}
        />
        <ReceiptDialog open={receiptOpen} receipt={activeReceipt} onClose={() => setReceiptOpen(false)} />
        {cancelTarget && (
          <CancelPaymentDialog open={Boolean(cancelTarget)} paymentId={cancelTarget.id} receiptNo={cancelTarget.receiptNo} amount={cancelTarget.amount} onClose={() => setCancelTarget(null)} onCancelled={load} />
        )}
      </Box>
    </AppShell>
  );
}
