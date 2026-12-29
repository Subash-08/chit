'use client';

import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PrintRoundedIcon from '@mui/icons-material/PrintRounded';
import type { ReceiptData } from '@/types';
import { formatDateTime, formatINR } from '@/lib/format';
import { StatusChip } from './StatusChip';

export function ReceiptDialog({
  open,
  receipt,
  onClose,
}: {
  open: boolean;
  receipt: ReceiptData | null;
  onClose: () => void;
}) {
  if (!receipt) return null;
  const waText = encodeURIComponent(
    `Receipt ${receipt.receiptNo}\nChit: ${receipt.chitTitle}\nMember: ${receipt.memberName}\nPaid: ${formatINR(receipt.amount)} via ${receipt.mode}\nDues cleared: ${receipt.allocations.map((a) => `#${a.dueNo}`).join(', ')}\nDate: ${formatDateTime(receipt.paidAt)}\nThank you!`,
  );
  const waHref = `https://wa.me/91${receipt.memberMobile.replace(/\D/g, '').slice(-10)}?text=${waText}`;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: 3.5 } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
        <span>Payment Receipt</span>
        <StatusChip status={receipt.status === 'Cancelled' ? 'Cancelled' : 'Paid'} />
      </DialogTitle>
      <DialogContent>
        <Stack spacing={1.5}>
          {receipt.status === 'Cancelled' && (
            <Alert severity="error">Cancelled{receipt.cancelledBy ? ` by ${receipt.cancelledBy}` : ''}. Reason: {receipt.cancelReason}</Alert>
          )}
          <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: '#F3F7F5', textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">{receipt.receiptNo}</Typography>
            <Typography variant="h4" sx={{ fontWeight: 800, color: receipt.status === 'Cancelled' ? 'text.secondary' : 'primary.main', my: 0.5, textDecoration: receipt.status === 'Cancelled' ? 'line-through' : 'none' }}>
              {formatINR(receipt.amount)}
            </Typography>
            <Typography variant="body2" color="text.secondary">{receipt.mode} · {formatDateTime(receipt.paidAt)}</Typography>
          </Box>
          <Divider />
          <Row label="Chit" value={receipt.chitTitle} />
          <Row label="Member" value={`${receipt.memberName} (${receipt.memberMobile})`} />
          <Row label="Dues cleared" value={receipt.allocations.map((a) => `Due #${a.dueNo} (${formatINR(a.amountApplied)})`).join(', ') || '-'} />
          <Row label="Collected by" value={receipt.collectedBy || '-'} />
          {receipt.note && <Row label="Note" value={receipt.note} />}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1, flexWrap: 'wrap' }}>
        <Button startIcon={<PrintRoundedIcon />} variant="outlined" size="small" onClick={() => window.print()}>Print</Button>
        {receipt.status === 'Active' && (
          <Button startIcon={<WhatsAppIcon />} variant="outlined" size="small" component="a" href={waHref} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </Button>
        )}
        <Button variant="contained" size="small" onClick={onClose} sx={{ ml: 'auto' }}>Done</Button>
      </DialogActions>
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 600, textAlign: 'right' }}>{value}</Typography>
    </Box>
  );
}
