'use client';

import { Box, TablePagination, Typography } from '@mui/material';
import { BRAND } from '@/lib/theme';

interface PaginationBarProps {
  total: number;
  page: number; // 0-indexed
  rowsPerPage: number;
  onPageChange: (newPage: number) => void;
  onRowsPerPageChange: (newRowsPerPage: number) => void;
  rowsPerPageOptions?: number[];
  label?: string;
}

export function PaginationBar({
  total,
  page,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
  rowsPerPageOptions = [10, 25, 50, 100],
  label = 'rows',
}: PaginationBarProps) {
  if (total <= 0) return null;
  const maxPage = Math.max(0, Math.ceil(total / rowsPerPage) - 1);
  const safePage = Math.min(page, maxPage);

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        px: 2,
        py: 0.5,
        borderTop: `1px solid ${BRAND.border}`,
        bgcolor: '#FFFFFF',
      }}
    >
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
        Page {safePage + 1} of {maxPage + 1} · {total} {label}
      </Typography>
      <TablePagination
        component="div"
        count={total}
        page={safePage}
        rowsPerPage={rowsPerPage}
        rowsPerPageOptions={rowsPerPageOptions}
        onPageChange={(_e, next) => onPageChange(next)}
        onRowsPerPageChange={(e) => {
          onRowsPerPageChange(parseInt(e.target.value, 10));
          onPageChange(0);
        }}
        sx={{
          border: 'none',
          '& .MuiTablePagination-toolbar': { minHeight: 44, pl: 0, pr: 0 },
          '& .MuiTablePagination-displayedRows': { fontSize: '0.78rem', fontWeight: 600 },
          '& .MuiTablePagination-selectLabel': { fontSize: '0.78rem' },
        }}
      />
    </Box>
  );
}
