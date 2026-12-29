'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import TodayRoundedIcon from '@mui/icons-material/TodayRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import { AppShell } from '@/components/AppShell';
import { StatusChip } from '@/components/StatusChip';
import { PaginationBar } from '@/components/PaginationBar';
import type { ChitSummary } from '@/types';
import { formatDate, formatINR } from '@/lib/format';
import { exportToExcel, exportToPdf } from '@/lib/export';
import { BRAND } from '@/lib/theme';

type ReportKey = 'unpaid' | 'paid' | 'daily-collection' | 'payouts';

const ROWS: { key: ReportKey | 'ledger'; title: string; desc: string; icon: React.ReactNode; color: string; bg: string }[] = [
  { key: 'unpaid', title: 'Not paid list', desc: 'Overdue & pending', icon: <ErrorOutlineRoundedIcon fontSize="small" />, color: BRAND.redText, bg: BRAND.redBg },
  { key: 'paid', title: 'Paid list', desc: 'Active receipts', icon: <CheckCircleOutlineRoundedIcon fontSize="small" />, color: BRAND.greenDark, bg: BRAND.greenSoft },
  { key: 'daily-collection', title: 'Daily collection', desc: 'Cash, UPI & Bank', icon: <TodayRoundedIcon fontSize="small" />, color: BRAND.blueText, bg: BRAND.blueBg },
  { key: 'ledger', title: 'Member ledger', desc: 'Due-by-due history', icon: <MenuBookRoundedIcon fontSize="small" />, color: BRAND.purpleText, bg: BRAND.purpleBg },
  { key: 'payouts', title: 'Payout history', desc: 'Turns & kulukkal', icon: <EmojiEventsOutlinedIcon fontSize="small" />, color: BRAND.amberText, bg: BRAND.amberBg },
];

function ReportsContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [chits, setChits] = useState<ChitSummary[]>([]);
  const [chitId, setChitId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [activeKey, setActiveKey] = useState<ReportKey | null>(null);
  const [data, setData] = useState<any[]>([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/chits').then((r) => r.json()).then(setChits).catch(() => {});
    const requested = params.get('open');
    openReport(requested === 'paid' || requested === 'daily-collection' || requested === 'payouts' ? requested : 'unpaid');
  }, []);

  const openReport = async (key: ReportKey | 'ledger') => {
    if (key === 'ledger') {
      router.push(chitId ? `/members?chitId=${chitId}` : '/members');
      return;
    }
    setActiveKey(key);
    setPage(0);
    setLoading(true);
    setError('');
    const q = new URLSearchParams({
      ...(chitId ? { chitId } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    });
    try {
      const r = await fetch(`/api/reports/${key}?${q}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || 'Failed to load report');
      setData(j);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const totals = {
    unpaidBalance: activeKey === 'unpaid' ? data.reduce((s, r) => s + (Number(r.balance) || 0), 0) : 0,
    paidAmount: activeKey === 'paid' ? data.reduce((s, r) => s + (Number(r.amount) || 0), 0) : 0,
    dailyCash: activeKey === 'daily-collection' ? data.reduce((s, r) => s + (Number(r.cash) || 0), 0) : 0,
    dailyOnline: activeKey === 'daily-collection' ? data.reduce((s, r) => s + (Number(r.upi) || 0) + (Number(r.bank) || 0), 0) : 0,
    dailyTotal: activeKey === 'daily-collection' ? data.reduce((s, r) => s + (Number(r.total) || 0), 0) : 0,
    payoutTotal: activeKey === 'payouts' ? data.reduce((s, r) => s + (Number(r.netPayoutAmount) || 0), 0) : 0,
  };

  const handleExcel = async () => {
    const key = activeKey || 'unpaid';
    const rows = activeKey ? data : await (await fetch(`/api/reports/${key}`)).json();
    if (!rows.length) {
      setError('No rows to export.');
      return;
    }
    const totalRow =
      key === 'unpaid'
        ? { chitTitle: 'TOTAL', memberName: `${rows.length} entries`, dueNo: '', balance: rows.reduce((s: number, r: any) => s + (Number(r.balance) || 0), 0), status: '' }
        : key === 'paid'
        ? { receiptNo: 'TOTAL', chitTitle: '', memberName: `${rows.length} receipts`, amount: rows.reduce((s: number, r: any) => s + (Number(r.amount) || 0), 0), mode: '', paidAt: '' }
        : key === 'daily-collection'
        ? { date: 'TOTAL', count: rows.reduce((s: number, r: any) => s + (Number(r.count) || 0), 0), cash: rows.reduce((s: number, r: any) => s + (Number(r.cash) || 0), 0), upi: rows.reduce((s: number, r: any) => s + (Number(r.upi) || 0), 0), bank: rows.reduce((s: number, r: any) => s + (Number(r.bank) || 0), 0), total: rows.reduce((s: number, r: any) => s + (Number(r.total) || 0), 0) }
        : { chitTitle: 'TOTAL', turnNo: '', memberName: `${rows.length} payouts`, netPayoutAmount: rows.reduce((s: number, r: any) => s + (Number(r.netPayoutAmount) || 0), 0), mode: '', paidAt: '' };
    exportToExcel(`chit-${key}-report.xlsx`, key, [...rows, totalRow]);
  };

  const handlePdf = () => {
    if (!activeKey || !data.length) return;
    const bodyRows = data.map((r) =>
      activeKey === 'unpaid' ? [r.chitTitle, r.memberName, r.dueNo, r.balance, r.status]
      : activeKey === 'paid' ? [r.receiptNo, r.chitTitle, r.memberName, r.amount, r.mode, formatDate(r.paidAt)]
      : activeKey === 'daily-collection' ? [r.date, r.count, r.cash, r.upi, r.bank, r.total]
      : [r.chitTitle, r.turnNo, r.memberName, r.netPayoutAmount, r.mode, formatDate(r.paidAt)],
    );
    const pdfTotalRow =
      activeKey === 'unpaid' ? ['TOTAL', `${data.length} entries`, '', totals.unpaidBalance, '']
      : activeKey === 'paid' ? ['TOTAL', '', `${data.length} receipts`, totals.paidAmount, '', '']
      : activeKey === 'daily-collection' ? ['TOTAL', data.reduce((s, r) => s + (Number(r.count) || 0), 0), totals.dailyCash, data.reduce((s, r) => s + (Number(r.upi) || 0), 0), data.reduce((s, r) => s + (Number(r.bank) || 0), 0), totals.dailyTotal]
      : ['TOTAL', '', `${data.length} payouts`, totals.payoutTotal, '', ''];
    exportToPdf(
      `chit-${activeKey}-report.pdf`,
      ROWS.find((r) => r.key === activeKey)?.title || 'Report',
      `Generated ${formatDate(new Date())}`,
      activeKey === 'unpaid' ? ['Chit', 'Member', 'Due #', 'Balance', 'Status']
        : activeKey === 'paid' ? ['Receipt', 'Chit', 'Member', 'Amount', 'Mode', 'Date']
        : activeKey === 'daily-collection' ? ['Date', 'Receipts', 'Cash', 'UPI', 'Bank', 'Total']
        : ['Chit', 'Turn', 'Member', 'Net Payout', 'Mode', 'Date'],
      [...bodyRows, pdfTotalRow],
    );
  };

  return (
    <AppShell>
      {/* Compact Header + Export Actions on one row */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1.25 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, fontSize: { xs: '1.35rem', md: '1.85rem' } }}>
          Reports
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.75 }}>
          <Button
            variant="contained"
            size="small"
            startIcon={<DownloadRoundedIcon sx={{ fontSize: '16px !important' }} />}
            onClick={handleExcel}
            sx={{ px: 1.5, py: 0.6, fontSize: '0.78rem' }}
          >
            Excel
          </Button>
          {activeKey && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<PictureAsPdfOutlinedIcon sx={{ fontSize: '16px !important' }} />}
              onClick={handlePdf}
              disabled={!data.length}
              sx={{ px: 1.5, py: 0.6, fontSize: '0.78rem', bgcolor: '#FFFFFF' }}
            >
              PDF
            </Button>
          )}
        </Box>
      </Box>

      {/* Ultra-compact report selector cards: never overflows on any viewport width */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            sm: 'repeat(3, minmax(0, 1fr))',
            lg: 'repeat(5, minmax(0, 1fr))',
          },
          gap: { xs: 0.75, md: 1 },
          mb: 1.25,
          width: '100%',
        }}
      >
        {ROWS.map((r, idx) => {
          const active = activeKey === r.key;
          const isLastOdd = idx === ROWS.length - 1;
          return (
            <Paper
              key={r.key}
              variant="outlined"
              onClick={() => openReport(r.key)}
              sx={{
                minWidth: 0,
                px: { xs: 1.1, md: 1.35 },
                py: { xs: 0.85, md: 1.15 },
                borderRadius: 1.5,
                cursor: 'pointer',
                bgcolor: active ? BRAND.greenSoft : '#FFFFFF',
                borderColor: active ? BRAND.green : BRAND.border,
                borderWidth: active ? 1.5 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                overflow: 'hidden',
                gridColumn: { xs: isLastOdd ? '1 / -1' : 'auto', sm: 'auto' },
                transition: 'all 0.15s',
                '&:hover': { borderColor: BRAND.green },
              }}
            >
              <Box
                sx={{
                  width: { xs: 26, md: 32 },
                  height: { xs: 26, md: 32 },
                  borderRadius: 1,
                  bgcolor: r.bg,
                  color: r.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  '& svg': { fontSize: { xs: 15, md: 18 } },
                }}
              >
                {r.icon}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700, fontSize: { xs: '0.78rem', md: '0.85rem' }, lineHeight: 1.2 }} noWrap>
                  {r.title}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  noWrap
                  sx={{ display: { xs: 'none', md: 'block' }, fontSize: '0.68rem' }}
                >
                  {r.desc}
                </Typography>
              </Box>
            </Paper>
          );
        })}
      </Box>

      {/* Responsive filter bar: auto-wraps cleanly with zero overflow */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            lg: '165px 165px minmax(180px, 240px) auto',
          },
          gap: 1,
          mb: 1.25,
          alignItems: 'center',
          width: '100%',
        }}
      >
        <TextField label="From" type="date" size="small" InputLabelProps={{ shrink: true }} value={from} onChange={(e) => setFrom(e.target.value)} sx={{ minWidth: 0 }} />
        <TextField label="To" type="date" size="small" InputLabelProps={{ shrink: true }} value={to} onChange={(e) => setTo(e.target.value)} sx={{ minWidth: 0 }} />
        <Box
          sx={{
            gridColumn: { xs: '1 / -1', lg: 'auto' },
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr) auto', lg: 'minmax(0, 1fr)' },
            gap: 1,
            alignItems: 'center',
            minWidth: 0,
          }}
        >
          <TextField select label="Chit" size="small" value={chitId} onChange={(e) => setChitId(e.target.value)} fullWidth>
            <MenuItem value="">All accessible chits</MenuItem>
            {chits.map((c) => <MenuItem key={c.id} value={c.id}>{c.title}</MenuItem>)}
          </TextField>
          {activeKey && (
            <Button
              variant="outlined"
              size="small"
              onClick={() => openReport(activeKey)}
              sx={{ display: { xs: 'inline-flex', lg: 'none' }, height: 40, px: 2.25, bgcolor: '#FFFFFF' }}
            >
              Apply
            </Button>
          )}
        </Box>
        {activeKey && (
          <Button
            variant="outlined"
            size="small"
            onClick={() => openReport(activeKey)}
            sx={{ display: { xs: 'none', lg: 'inline-flex' }, height: 40, px: 2.5, bgcolor: '#FFFFFF', justifySelf: 'start' }}
          >
            Apply
          </Button>
        )}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {activeKey && (
        <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden', bgcolor: '#FFFFFF' }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}><CircularProgress size={26} /></Box>
          ) : data.length === 0 ? (
            <Box sx={{ p: 2.5, textAlign: 'center', color: 'text.secondary', fontSize: '0.85rem' }}>No records found.</Box>
          ) : (
            <>
              {/* Prominent Total Amount Summary Bar */}
              <Box
                sx={{
                  px: 2.5,
                  py: 1.75,
                  bgcolor: activeKey === 'unpaid' ? '#FEF2F2' : BRAND.greenSoft,
                  borderBottom: `1px solid ${BRAND.border}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 1,
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 600, color: activeKey === 'unpaid' ? BRAND.redText : BRAND.greenDark }}>
                  {ROWS.find((r) => r.key === activeKey)?.title} · {data.length} {data.length === 1 ? 'record' : 'records'}
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: activeKey === 'unpaid' ? BRAND.redText : BRAND.greenDark }}>
                  Total:{' '}
                  {activeKey === 'unpaid' && formatINR(totals.unpaidBalance)}
                  {activeKey === 'paid' && formatINR(totals.paidAmount)}
                  {activeKey === 'daily-collection' && formatINR(totals.dailyTotal)}
                  {activeKey === 'payouts' && formatINR(totals.payoutTotal)}
                </Typography>
              </Box>

              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#F4F8F6' }}>
                      {activeKey === 'unpaid' && (<><TableCell sx={{ fontWeight: 700 }}>Member</TableCell><TableCell sx={{ fontWeight: 700 }}>Chit / Due</TableCell><TableCell sx={{ fontWeight: 700 }}>Balance</TableCell><TableCell sx={{ fontWeight: 700 }}>Status</TableCell></>)}
                      {activeKey === 'paid' && (<><TableCell sx={{ fontWeight: 700 }}>Receipt</TableCell><TableCell sx={{ fontWeight: 700 }}>Member</TableCell><TableCell sx={{ fontWeight: 700 }}>Amount</TableCell><TableCell sx={{ fontWeight: 700 }}>Mode</TableCell></>)}
                      {activeKey === 'daily-collection' && (<><TableCell sx={{ fontWeight: 700 }}>Date</TableCell><TableCell sx={{ fontWeight: 700 }}>Cash</TableCell><TableCell sx={{ fontWeight: 700 }}>UPI/Bank</TableCell><TableCell sx={{ fontWeight: 700 }}>Total</TableCell></>)}
                      {activeKey === 'payouts' && (<><TableCell sx={{ fontWeight: 700 }}>Chit</TableCell><TableCell sx={{ fontWeight: 700 }}>Member</TableCell><TableCell sx={{ fontWeight: 700 }}>Net Payout</TableCell><TableCell sx={{ fontWeight: 700 }}>Date</TableCell></>)}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((r, i) => (
                      <TableRow key={i} hover onClick={() => activeKey === 'unpaid' && r.enrolmentId && router.push(`/ledger/${r.enrolmentId}`)} sx={{ cursor: activeKey === 'unpaid' ? 'pointer' : 'default' }}>
                        {activeKey === 'unpaid' && (<><TableCell><Typography variant="body2" fontWeight={600}>{r.memberName}</Typography><Typography variant="caption" color="text.secondary">{r.memberMobile}</Typography></TableCell><TableCell>{r.chitTitle} · #{r.dueNo}</TableCell><TableCell sx={{ fontWeight: 700 }}>{formatINR(r.balance)}</TableCell><TableCell><StatusChip status={r.status} /></TableCell></>)}
                        {activeKey === 'paid' && (<><TableCell>{r.receiptNo}</TableCell><TableCell>{r.memberName}</TableCell><TableCell sx={{ fontWeight: 700 }}>{formatINR(r.amount)}</TableCell><TableCell>{r.mode}</TableCell></>)}
                        {activeKey === 'daily-collection' && (<><TableCell>{formatDate(r.date)}</TableCell><TableCell>{formatINR(r.cash)}</TableCell><TableCell>{formatINR(r.upi + r.bank)}</TableCell><TableCell sx={{ fontWeight: 800, color: BRAND.green }}>{formatINR(r.total)}</TableCell></>)}
                        {activeKey === 'payouts' && (<><TableCell>{r.chitTitle} #{r.turnNo}</TableCell><TableCell>{r.memberName}</TableCell><TableCell sx={{ fontWeight: 800, color: BRAND.green }}>{formatINR(r.netPayoutAmount)}</TableCell><TableCell>{formatDate(r.paidAt)}</TableCell></>)}
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow sx={{ bgcolor: '#F4F8F6' }}>
                      {activeKey === 'unpaid' && (
                        <>
                          <TableCell colSpan={2} sx={{ fontWeight: 800, fontSize: '0.9rem', color: BRAND.text, py: 1.75 }}>
                            Total ({data.length} unpaid)
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800, fontSize: '0.95rem', color: BRAND.redText }}>
                            {formatINR(totals.unpaidBalance)}
                          </TableCell>
                          <TableCell />
                        </>
                      )}
                      {activeKey === 'paid' && (
                        <>
                          <TableCell colSpan={2} sx={{ fontWeight: 800, fontSize: '0.9rem', color: BRAND.text, py: 1.75 }}>
                            Total ({data.length} receipts)
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800, fontSize: '0.95rem', color: BRAND.greenDark }}>
                            {formatINR(totals.paidAmount)}
                          </TableCell>
                          <TableCell />
                        </>
                      )}
                      {activeKey === 'daily-collection' && (
                        <>
                          <TableCell sx={{ fontWeight: 800, fontSize: '0.9rem', color: BRAND.text, py: 1.75 }}>
                            Total ({data.length} days)
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800, fontSize: '0.9rem', color: BRAND.text }}>
                            {formatINR(totals.dailyCash)}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800, fontSize: '0.9rem', color: BRAND.text }}>
                            {formatINR(totals.dailyOnline)}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800, fontSize: '0.95rem', color: BRAND.greenDark }}>
                            {formatINR(totals.dailyTotal)}
                          </TableCell>
                        </>
                      )}
                      {activeKey === 'payouts' && (
                        <>
                          <TableCell colSpan={2} sx={{ fontWeight: 800, fontSize: '0.9rem', color: BRAND.text, py: 1.75 }}>
                            Total ({data.length} payouts)
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800, fontSize: '0.95rem', color: BRAND.greenDark }}>
                            {formatINR(totals.payoutTotal)}
                          </TableCell>
                          <TableCell />
                        </>
                      )}
                    </TableRow>
                  </TableFooter>
                </Table>
              </TableContainer>
              <PaginationBar
                total={data.length}
                page={page}
                rowsPerPage={rowsPerPage}
                onPageChange={setPage}
                onRowsPerPageChange={setRowsPerPage}
                label="records"
              />
            </>
          )}
        </Paper>
      )}
    </AppShell>
  );
}

export default function ReportsPage() {
  return <Suspense><ReportsContent /></Suspense>;
}
