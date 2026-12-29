'use client';

import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import UploadFileRoundedIcon from '@mui/icons-material/UploadFileRounded';
import type { ChitSummary } from '@/types';
import { downloadMemberTemplate } from '@/lib/export';

export function ExcelImportDialog({
  open,
  chits,
  defaultChitId,
  onClose,
  onImported,
}: {
  open: boolean;
  chits: ChitSummary[];
  defaultChitId?: string;
  onClose: () => void;
  onImported: () => void;
}) {
  const [chitId, setChitId] = useState(defaultChitId || chits[0]?.id || '');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null);
  const [error, setError] = useState('');

  const handleUpload = async () => {
    const target = chitId || defaultChitId || chits[0]?.id;
    if (!target || !file) {
      setError('Select a chit plan and Excel/CSV file.');
      return;
    }
    setUploading(true);
    setError('');
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`/api/members/import/${target}`, { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Import failed.');
      setResult(data);
      if (data.imported > 0) onImported();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 3.5 } }}>
      <DialogTitle sx={{ fontWeight: 700 }}>Import members from Excel</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Columns: Customer name, Customer mobile, Nominee name, Nominee mobile, Aadhaar (optional), Address (optional).
          </Typography>
          <Button variant="outlined" size="small" startIcon={<DownloadRoundedIcon />} onClick={downloadMemberTemplate} sx={{ alignSelf: 'flex-start' }}>
            Download sample template
          </Button>
          <TextField select label="Assign to chit" value={chitId || defaultChitId || chits[0]?.id || ''} onChange={(e) => setChitId(e.target.value)} fullWidth>
            {chits.map((c) => <MenuItem key={c.id} value={c.id}>{c.title} ({c.type})</MenuItem>)}
          </TextField>
          <Button variant="outlined" component="label" startIcon={<UploadFileRoundedIcon />}>
            {file ? file.name : 'Choose Excel / CSV file'}
            <input type="file" hidden accept=".xlsx,.xls,.csv" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </Button>
          {error && <Alert severity="error">{error}</Alert>}
          {result && (
            <Alert severity={result.skipped > 0 ? 'warning' : 'success'}>
              Imported <strong>{result.imported}</strong> member(s). Skipped: <strong>{result.skipped}</strong>.
              {result.errors.length > 0 && (
                <Box component="ul" sx={{ m: 0, mt: 1, pl: 2 }}>
                  {result.errors.slice(0, 5).map((e, i) => <li key={i}>{e}</li>)}
                </Box>
              )}
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit">Close</Button>
        <Button variant="contained" onClick={handleUpload} disabled={uploading || !file}>
          {uploading ? 'Importing...' : 'Import members'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
