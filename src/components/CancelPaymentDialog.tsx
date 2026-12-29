'use client';

import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { formatINR } from '@/lib/format';

export function CancelPaymentDialog({
  open,
  paymentId,
  receiptNo,
  amount,
  onClose,
  onCancelled,
}: {
  open: boolean;
  paymentId: string;
  receiptNo: string;
  amount: number;
  onClose: () => void;
  onCancelled: () => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    if (reason.trim().length < 5) {
      setError('Enter a reason (at least 5 characters).');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(`/api/collections/payments/${paymentId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to cancel.');
      setReason('');
      onCancelled();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: 3.5 } }}>
      <DialogTitle sx={{ fontWeight: 700 }}>Cancel wrong entry</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <Typography variant="body2" color="text.secondary">
            Entry <strong>{receiptNo}</strong> ({formatINR(amount)}) will be marked <strong>Cancelled</strong> and reverted on the member&apos;s dues. Records are never deleted.
          </Typography>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Reason for cancellation" required multiline rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g., Duplicate entry or wrong member" />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={submitting}>Keep entry</Button>
        <Button variant="contained" color="error" onClick={handleConfirm} disabled={submitting}>
          {submitting ? 'Cancelling...' : 'Confirm cancel'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
