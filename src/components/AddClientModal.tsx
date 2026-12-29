'use client';

import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import type { ChitSummary } from '@/types';
import { durationUnit, formatINR } from '@/lib/format';
import { BRAND } from '@/lib/theme';

/**
 * Icon-prefixed Add Client Modal inspired by Reference Screenshot #1
 */
export function AddClientModal({
  open,
  chits,
  defaultChitId,
  onClose,
  onSaved,
}: {
  open: boolean;
  chits: ChitSummary[];
  defaultChitId?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [chitId, setChitId] = useState(defaultChitId || chits[0]?.id || '');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [nomineeName, setNomineeName] = useState('');
  const [nomineeMobile, setNomineeMobile] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setChitId(defaultChitId || chits[0]?.id || '');
      setName('');
      setMobile('');
      setNomineeName('');
      setNomineeMobile('');
      setAadhaar('');
      setAddress('');
      setError('');
    }
  }, [open, defaultChitId, chits]);

  const selectedChit = chits.find((c) => c.id === chitId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          mobile: mobile.replace(/\D/g, ''),
          nomineeName: nomineeName.trim(),
          nomineeMobile: nomineeMobile.replace(/\D/g, ''),
          aadhaar: aadhaar.replace(/\D/g, '') || undefined,
          address: address.trim() || undefined,
          chitId: chitId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not save client.');
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: 4 } }}>
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>Add Client</DialogTitle>
        <DialogContent>
          <Stack spacing={1.75} sx={{ mt: 0.5 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Client Name"
              placeholder="Enter client name"
              required
              size="small"
              value={name}
              onChange={(e) => setName(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><PersonOutlineRoundedIcon fontSize="small" /></InputAdornment> }}
            />
            <TextField
              label="Mobile Number"
              placeholder="10-digit mobile"
              required
              size="small"
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
              inputProps={{ inputMode: 'numeric', maxLength: 10 }}
              InputProps={{ startAdornment: <InputAdornment position="start"><PhoneOutlinedIcon fontSize="small" /></InputAdornment> }}
            />
            <TextField
              label="Nominee Name"
              placeholder="Enter nominee name"
              required
              size="small"
              value={nomineeName}
              onChange={(e) => setNomineeName(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><PersonOutlineRoundedIcon fontSize="small" /></InputAdornment> }}
            />
            <TextField
              label="Nominee Mobile"
              placeholder="10-digit mobile"
              required
              size="small"
              value={nomineeMobile}
              onChange={(e) => setNomineeMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
              inputProps={{ inputMode: 'numeric', maxLength: 10 }}
              InputProps={{ startAdornment: <InputAdornment position="start"><PhoneOutlinedIcon fontSize="small" /></InputAdornment> }}
            />
            <TextField
              label="Aadhaar (masked & encrypted)"
              placeholder="12 digits (optional)"
              size="small"
              value={aadhaar}
              onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))}
              inputProps={{ inputMode: 'numeric', maxLength: 12 }}
              InputProps={{ startAdornment: <InputAdornment position="start"><BadgeOutlinedIcon fontSize="small" /></InputAdornment> }}
            />
            <TextField
              label="Address (optional)"
              placeholder="Enter address"
              size="small"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><LocationOnOutlinedIcon fontSize="small" /></InputAdornment> }}
            />
            <TextField
              select
              label="Chit Plan"
              size="small"
              required
              value={chitId}
              onChange={(e) => setChitId(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><LayersOutlinedIcon fontSize="small" /></InputAdornment> }}
            >
              {chits.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.title} · {c.type} ({formatINR(c.instalmentAmount)})
                </MenuItem>
              ))}
            </TextField>

            {selectedChit && (
              <Box sx={{ p: 1.5, borderRadius: 2.5, bgcolor: BRAND.greenSoft }}>
                <Typography variant="caption" sx={{ color: BRAND.greenDark, fontWeight: 700, display: 'block' }}>
                  {formatINR(selectedChit.instalmentAmount)} × {selectedChit.duration} {durationUnit(selectedChit.type, selectedChit.duration)} = {formatINR(selectedChit.totalPerPerson)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  All {selectedChit.duration} due dates will be generated automatically.
                </Typography>
              </Box>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={onClose} color="inherit" disabled={saving}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={saving} sx={{ px: 3 }}>
            {saving ? 'Saving...' : 'Save Client'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
