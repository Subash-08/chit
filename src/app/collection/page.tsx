'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { AppShell } from '@/components/AppShell';
import { StatusChip } from '@/components/StatusChip';
import { PaginationBar } from '@/components/PaginationBar';
import { CollectDialog } from '@/components/CollectDialog';
import { ReceiptDialog } from '@/components/ReceiptDialog';
import type { ChitSummary, ReceiptData } from '@/types';
import { formatINR } from '@/lib/format';
import { BRAND } from '@/lib/theme';

function CollectionContent() {
  const router = useRouter();
  const params = useSearchParams();
  const isDesktop = useMediaQuery(useTheme().breakpoints.up('md'));

  const [chits, setChits] = useState<ChitSummary[]>([]);
  const [chitId, setChitId] = useState(params.get('chitId') || '');
  const [dueNo, setDueNo] = useState<number | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'not_paid'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sheet, setSheet] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [collectTarget, setCollectTarget] = useState<any | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);

  useEffect(() => {
    fetch('/api/chits')
      .then((r) => r.json())
      .then((list: ChitSummary[]) => {
        setChits(list);
        const p = params.get('chitId');
        setChitId(p && list.some((c) => c.id === p) ? p : list[0]?.id || '');
      })
      .catch(() => {});
  }, []);

  const loadSheet = useCallback(() => {
    if (!chitId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const q = new URLSearchParams({
      status: statusFilter,
      ...(dueNo ? { dueNo: String(dueNo) } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
    });
    fetch(`/api/collections/sheet/${chitId}?${q}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.message || 'Failed to load collection sheet');
        setSheet(j);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [chitId, dueNo, statusFilter, search]);

  useEffect(() => {
    setPage(0);
    const t = setTimeout(loadSheet, 150);
    return () => clearTimeout(t);
  }, [loadSheet]);

  const openReceipt = async (row: any) => {
    if (!row.latestReceipt) return;
    const r = await fetch(`/api/collections/receipt/${row.latestReceipt.id}`);
    if (r.ok) {
      setActiveReceipt(await r.json());
      setReceiptOpen(true);
    }
  };

  return (
    <AppShell>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 1.75 }}>
        <Box>
          <Typography variant="h4">
            {sheet ? `${sheet.chit.title} · Due ${sheet.dueNo} of ${sheet.chit.duration}` : 'Collection'}
          </Typography>
          {sheet && (
            <Typography variant="body2" color="text.secondary">
              {sheet.chit.inChargeName} · {formatINR(sheet.summary.totalCollected)} of {formatINR(sheet.summary.totalDue)}
            </Typography>
          )}
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {chits.length > 1 && (
            <TextField select size="small" value={chitId} onChange={(e) => { setChitId(e.target.value); setDueNo(undefined); }} sx={{ minWidth: 130 }}>
              {chits.map((c) => <MenuItem key={c.id} value={c.id}>{c.title}</MenuItem>)}
            </TextField>
          )}
          {sheet && (
            <TextField select size="small" value={dueNo ?? sheet.dueNo} onChange={(e) => setDueNo(Number(e.target.value))} sx={{ minWidth: 120 }}>
              {Array.from({ length: sheet.chit.duration }, (_, i) => i + 1).map((n) => (
                <MenuItem key={n} value={n}>Due {n} of {sheet.chit.duration}</MenuItem>
              ))}
            </TextField>
          )}
        </Box>
      </Box>

      {isDesktop && sheet && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1.5, mb: 2 }}>
          <Stat label="Due" value={formatINR(sheet.summary.totalDue)} />
          <Stat label="Collected" value={formatINR(sheet.summary.totalCollected)} accent />
          <Stat label="Paid" value={String(sheet.summary.paidCount)} />
          <Stat label="Not paid" value={String(sheet.summary.notPaidCount)} />
        </Box>
      )}

      <TextField fullWidth size="small" placeholder="Search name or mobile" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ mb: 1.5 }} />

      {sheet && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
          <Button size="small" variant={statusFilter === 'all' ? 'contained' : 'outlined'} onClick={() => setStatusFilter('all')} sx={{ borderRadius: 1 }}>All {sheet.summary.totalMembers}</Button>
          <Button size="small" variant={statusFilter === 'paid' ? 'contained' : 'outlined'} onClick={() => setStatusFilter('paid')} sx={{ borderRadius: 1 }}>Paid {sheet.summary.paidCount}</Button>
          <Button size="small" variant={statusFilter === 'not_paid' ? 'contained' : 'outlined'} onClick={() => setStatusFilter('not_paid')} sx={{ borderRadius: 1 }}>Not paid {sheet.summary.notPaidCount}</Button>
        </Box>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
      ) : !sheet || sheet.rows.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 4 }}>No matching entries.</Paper>
      ) : isDesktop ? (
        /* Fast POS-style collection table inspired by Reference Screenshot #4 */
        <Paper variant="outlined" sx={{ borderRadius: 4, overflow: 'hidden', bgcolor: '#FFFFFF' }}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: BRAND.navy }}>
                  <TableCell sx={{ color: '#FFFFFF', fontWeight: 700, py: 1.5 }}>Seat</TableCell>
                  <TableCell sx={{ color: '#FFFFFF', fontWeight: 700 }}>Customer Name</TableCell>
                  <TableCell sx={{ color: '#FFFFFF', fontWeight: 700 }}>Mobile</TableCell>
                  <TableCell sx={{ color: '#FFFFFF', fontWeight: 700 }}>Due</TableCell>
                  <TableCell sx={{ color: '#FFFFFF', fontWeight: 700 }}>Paid</TableCell>
                  <TableCell sx={{ color: '#FFFFFF', fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ color: '#FFFFFF', fontWeight: 700 }} align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {sheet.rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((row: any) => (
                  <TableRow key={row.dueId} hover>
                    <TableCell sx={{ fontWeight: 600 }}>#{row.ticketNo}</TableCell>
                    <TableCell onClick={() => router.push(`/ledger/${row.enrolmentId}`)} sx={{ fontWeight: 700, cursor: 'pointer', '&:hover': { color: BRAND.green } }}>
                      {row.memberName}
                    </TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>{row.memberMobile}</TableCell>
                    <TableCell>{formatINR(row.amount)}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{formatINR(row.paidAmount)}</TableCell>
                    <TableCell><StatusChip status={row.status} /></TableCell>
                    <TableCell align="right">
                      {row.status === 'Paid' ? (
                        <Button variant="outlined" size="small" onClick={() => openReceipt(row)}>Receipt</Button>
                      ) : (
                        <Button variant="contained" size="small" onClick={() => setCollectTarget(row)} sx={{ bgcolor: BRAND.greenBright, '&:hover': { bgcolor: BRAND.green } }}>Pay</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <PaginationBar
            total={sheet.rows.length}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={setRowsPerPage}
            label="members"
          />
        </Paper>
      ) : (
        <Box>
          <Stack spacing={1.5}>
            {sheet.rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((row: any) => (
              <Paper key={row.dueId} variant="outlined" sx={{ p: 2, borderRadius: 4, bgcolor: '#FFFFFF' }}>
                <Box onClick={() => router.push(`/ledger/${row.enrolmentId}`)} sx={{ cursor: 'pointer', mb: 1.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.4 }}>
                    <Typography variant="subtitle1" fontWeight={700}>{row.memberName}</Typography>
                    <StatusChip status={row.status} />
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    Due {formatINR(row.amount)} · Paid {formatINR(row.paidAmount)}
                  </Typography>
                </Box>
                {row.status === 'Paid' ? (
                  <Button variant="outlined" fullWidth onClick={() => openReceipt(row)}>Receipt</Button>
                ) : (
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                    <Button variant="outlined" fullWidth component="a" href={`tel:${row.memberMobile}`}>Call</Button>
                    <Button variant="contained" fullWidth onClick={() => setCollectTarget(row)}>Collect</Button>
                  </Box>
                )}
              </Paper>
            ))}
          </Stack>
          <Paper variant="outlined" sx={{ mt: 1.5, borderRadius: 3.5, overflow: 'hidden' }}>
            <PaginationBar
              total={sheet.rows.length}
              page={page}
              rowsPerPage={rowsPerPage}
              onPageChange={setPage}
              onRowsPerPageChange={setRowsPerPage}
              label="members"
            />
          </Paper>
        </Box>
      )}

      <CollectDialog
        open={Boolean(collectTarget)}
        onClose={() => setCollectTarget(null)}
        enrolmentId={collectTarget?.enrolmentId || ''}
        memberName={collectTarget?.memberName || ''}
        chitTitle={sheet?.chit.title || ''}
        suggestedAmount={collectTarget?.balance || sheet?.chit.instalmentAmount || 0}
        onSuccess={(r) => {
          loadSheet();
          setActiveReceipt(r);
          setReceiptOpen(true);
        }}
      />
      <ReceiptDialog open={receiptOpen} receipt={activeReceipt} onClose={() => setReceiptOpen(false)} />
    </AppShell>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 3.5, bgcolor: '#FFFFFF' }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="h5" fontWeight={800} color={accent ? BRAND.green : BRAND.text}>{value}</Typography>
    </Paper>
  );
}

export default function CollectionPage() {
  return <Suspense><CollectionContent /></Suspense>;
}
