'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined';
import { AppShell } from '@/components/AppShell';
import { StatusChip } from '@/components/StatusChip';
import { PaginationBar } from '@/components/PaginationBar';
import type { AuthUser } from '@/types';
import { formatDateTime } from '@/lib/format';
import { BRAND } from '@/lib/theme';

export default function UsersAuditPage() {
  const [tab, setTab] = useState(0);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [logPage, setLogPage] = useState(0);
  const [logRowsPerPage, setLogRowsPerPage] = useState(10);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'in_charge'>('in_charge');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    Promise.all([fetch('/api/users').then((r) => r.json()), fetch('/api/audit-logs').then((r) => r.json())])
      .then(([u, l]) => {
        if (Array.isArray(u)) setUsers(u);
        if (Array.isArray(l)) setLogs(l);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const r = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), mobile, password, role }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || 'Could not create user');
      setOpen(false);
      setName('');
      setMobile('');
      setPassword('');
      load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (u: AuthUser) => {
    await fetch(`/api/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    load();
  };

  return (
    <AppShell>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4">Users & Audit</Typography>
        <Button variant="contained" size="small" startIcon={<PersonAddAlt1OutlinedIcon />} onClick={() => setOpen(true)}>New user</Button>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label={`Users (${users.length})`} />
        <Tab label={`Activity Log (${logs.length})`} />
      </Tabs>

      {tab === 0 ? (
        <Stack spacing={1.5}>
          {users.map((u) => (
            <Paper key={u.id} variant="outlined" sx={{ p: 2, borderRadius: 3.5, bgcolor: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.4 }}>
                  <Typography variant="subtitle1" fontWeight={700}>{u.name}</Typography>
                  <Chip size="small" label={u.role === 'admin' ? 'Admin' : 'In-charge'} sx={{ bgcolor: u.role === 'admin' ? BRAND.blueBg : BRAND.greenSoft, color: u.role === 'admin' ? BRAND.blueText : BRAND.greenDark }} />
                  <StatusChip status={u.isActive ? 'Active' : 'Cancelled'} />
                </Box>
                <Typography variant="body2" color="text.secondary">
                  Mobile: {u.mobile}{u.assignedChits?.length ? ` · Chits: ${u.assignedChits.map((c) => c.title).join(', ')}` : ''}
                </Typography>
              </Box>
              <Button size="small" variant="outlined" color={u.isActive ? 'inherit' : 'primary'} onClick={() => toggle(u)}>
                {u.isActive ? 'Disable' : 'Enable'}
              </Button>
            </Paper>
          ))}
        </Stack>
      ) : (
        <Box>
          <Stack spacing={1.1}>
            {logs.slice(logPage * logRowsPerPage, logPage * logRowsPerPage + logRowsPerPage).map((l) => (
              <Paper key={l._id} variant="outlined" sx={{ p: 1.75, borderRadius: 3.5, bgcolor: '#FFFFFF' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                  <Chip size="small" label={l.action} sx={{ bgcolor: '#EDF2F0', fontWeight: 700 }} />
                  <Typography variant="caption" color="text.secondary">{formatDateTime(l.createdAt)}</Typography>
                </Box>
                <Typography variant="body2" fontWeight={500} my={0.4}>{l.summary}</Typography>
                <Typography variant="caption" color="text.secondary">By {l.actorName} ({l.actorRole})</Typography>
              </Paper>
            ))}
          </Stack>
          <Paper variant="outlined" sx={{ mt: 1.5, borderRadius: 3.5, overflow: 'hidden' }}>
            <PaginationBar
              total={logs.length}
              page={logPage}
              rowsPerPage={logRowsPerPage}
              onPageChange={setLogPage}
              onRowsPerPageChange={setLogRowsPerPage}
              label="events"
            />
          </Paper>
        </Box>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: 3.5 } }}>
        <form onSubmit={handleCreate}>
          <DialogTitle sx={{ fontWeight: 700 }}>Add login user</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField label="Full name" required value={name} onChange={(e) => setName(e.target.value)} />
              <TextField label="Mobile number" required value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} inputProps={{ inputMode: 'numeric', maxLength: 10 }} />
              <TextField label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              <TextField select label="Role" value={role} onChange={(e) => setRole(e.target.value as any)}>
                <MenuItem value="in_charge">In-charge (own chit only)</MenuItem>
                <MenuItem value="admin">Admin / Owner (full access)</MenuItem>
              </TextField>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setOpen(false)} color="inherit">Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>{saving ? 'Creating...' : 'Create user'}</Button>
          </DialogActions>
        </form>
      </Dialog>
    </AppShell>
  );
}
