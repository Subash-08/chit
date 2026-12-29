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
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import type { PaymentMode, ReceiptData } from '@/types';
import { formatINR } from '@/lib/format';

export function CollectDialog({
  open,
  onClose,
  enrolmentId,
  memberName,
  chitTitle,
  suggestedAmount,
  maxBalance,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  enrolmentId: string;
  memberName: string;
  chitTitle: string;
  suggestedAmount: number;
  maxBalance?: number;
  onSuccess: (receipt: ReceiptData) => void;
}) {
  const [amount, setAmount] = useState(String(suggestedAmount));
  const [mode, setMode] = useState<PaymentMode>('Cash');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setAmount(String(suggestedAmount || ''));
      setMode('Cash');
      setNote('');
      setError('');
    }
  }, [open, suggestedAmount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter a valid amount greater than ₹0.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/collections/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enrolmentId, amount: numeric, mode, note: note.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not record payment.');
      onSuccess(data);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: 3.5 } }}>
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ pb: 1, fontWeight: 700 }}>
          Collect payment
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 400, mt: 0.25 }}>
            {memberName} · {chitTitle}
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <Box sx={{ p: 1.5, borderRadius: 2.5, bgcolor: '#F3F7F5', fontSize: '0.82rem', color: 'text.secondary' }}>
              Money received clears the <strong>oldest unpaid due first</strong> (no late fee).
              {maxBalance !== undefined && maxBalance > 0 && <> Remaining balance: <strong>{formatINR(maxBalance)}</strong>.</>}
            </Box>
            <TextField
              label="Amount received"
              type="number"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
            />
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, mb: 0.75, display: 'block' }}>
                Payment mode
              </Typography>
              <ToggleButtonGroup exclusive fullWidth value={mode} onChange={(_e, v) => v && setMode(v)} color="primary" size="small">
                <ToggleButton value="Cash">Cash</ToggleButton>
                <ToggleButton value="UPI">UPI</ToggleButton>
                <ToggleButton value="Bank">Bank</ToggleButton>
              </ToggleButtonGroup>
            </Box>
            <TextField label="Note (optional)" placeholder="e.g., GPay ref or part payment" value={note} onChange={(e) => setNote(e.target.value)} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} color="inherit" disabled={submitting}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={submitting} sx={{ px: 3 }}>
            {submitting ? 'Saving...' : `Save ${formatINR(Number(amount) || 0)}`}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
