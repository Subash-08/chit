'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import UploadFileRoundedIcon from '@mui/icons-material/UploadFileRounded';
import { AppShell } from '@/components/AppShell';
import { StatusChip } from '@/components/StatusChip';
import { PaginationBar } from '@/components/PaginationBar';
import { AddClientModal } from '@/components/AddClientModal';
import { ExcelImportDialog } from '@/components/ExcelImportDialog';
import type { ChitSummary } from '@/types';
import { formatINR, ordinal } from '@/lib/format';
import { BRAND } from '@/lib/theme';

function MembersContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [chits, setChits] = useState<ChitSummary[]>([]);
  const [chitId, setChitId] = useState(params.get('chitId') || '');
  const [rows, setRows] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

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

  const load = useCallback(() => {
    if (!chitId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const q = new URLSearchParams({ chitId, ...(search.trim() ? { search: search.trim() } : {}) });
    fetch(`/api/members?${q}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.message || 'Failed to load members');
        setRows(j);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [chitId, search]);

  useEffect(() => {
    setPage(0);
    const t = setTimeout(load, 160);
    return () => clearTimeout(t);
  }, [load]);

  const activeChit = chits.find((c) => c.id === chitId);

  return (
    <AppShell>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h4">Customers</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" size="small" startIcon={<UploadFileRoundedIcon />} onClick={() => setImportOpen(true)} disabled={!chitId}>
            Excel import
          </Button>
          <Button variant="contained" size="small" startIcon={<AddRoundedIcon />} onClick={() => setAddOpen(true)}>
            Add client
          </Button>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
        {chits.map((c) => (
          <Button
            key={c.id}
            size="small"
            variant={c.id === chitId ? 'contained' : 'outlined'}
            onClick={() => setChitId(c.id)}
            sx={{ borderRadius: 1, px: 2, bgcolor: c.id === chitId ? BRAND.green : '#FFFFFF' }}
          >
            {c.title.replace(/\s*Chit$/i, '')} plan
          </Button>
        ))}
      </Box>

      {activeChit && (
        <Typography variant="body2" color="text.secondary" mb={1.75}>
          {activeChit.memberCount} members · {formatINR(activeChit.totalPerPerson)} each · {activeChit.type.toLowerCase()}
          {activeChit.type === 'Monthly' && activeChit.collectByDay ? `, by the ${ordinal(activeChit.collectByDay)}` : `, ${activeChit.duration} cycles`}
        </Typography>
      )}

      <TextField fullWidth size="small" placeholder="Search name or mobile" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ mb: 2 }} />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper variant="outlined" sx={{ borderRadius: 4, overflow: 'hidden', bgcolor: '#FFFFFF' }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}><CircularProgress /></Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#F4F8F6' }}>
                  <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Mobile</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Paid</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>This due</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4, color: 'text.secondary' }}>No members yet. Click &quot;Add client&quot; or import Excel.</TableCell></TableRow>
                ) : rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((r) => (
                  <TableRow key={r.enrolmentId} hover onClick={() => router.push(`/ledger/${r.enrolmentId}`)} sx={{ cursor: 'pointer' }}>
                    <TableCell sx={{ fontWeight: 600, py: 1.5 }}>
                      {r.member.name}
                      {r.hasTakenPayout && <Box component="span" sx={{ ml: 1 }}><StatusChip status="Taken" /></Box>}
                    </TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>{r.member.mobile}</TableCell>
                    <TableCell>{r.paidCount}/{r.totalDues}</TableCell>
                    <TableCell><StatusChip status={r.thisDueStatus} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {!loading && rows.length > 0 && (
          <PaginationBar
            total={rows.length}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={setRowsPerPage}
            label="members"
          />
        )}
      </Paper>

      <AddClientModal open={addOpen} chits={chits} defaultChitId={chitId} onClose={() => setAddOpen(false)} onSaved={load} />
      <ExcelImportDialog open={importOpen} chits={chits} defaultChitId={chitId} onClose={() => setImportOpen(false)} onImported={load} />
    </AppShell>
  );
}

export default function MembersPage() {
  return <Suspense><MembersContent /></Suspense>;
}
