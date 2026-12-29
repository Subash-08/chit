import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function exportToExcel(filename: string, sheetName: string, rows: Record<string, any>[]) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportToPdf(
  filename: string,
  title: string,
  subtitle: string,
  columns: string[],
  rows: (string | number)[][],
) {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });
  doc.setFontSize(16);
  doc.setTextColor(14, 107, 78);
  doc.text(title, 14, 16);
  doc.setFontSize(10);
  doc.setTextColor(90, 110, 102);
  doc.text(subtitle, 14, 23);

  autoTable(doc, {
    head: [columns],
    body: rows,
    startY: 28,
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [14, 107, 78], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [244, 247, 245] },
  });

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export function downloadMemberTemplate() {
  exportToExcel('chit-members-template.xlsx', 'Members', [
    {
      'Customer name': 'Sample Customer',
      'Customer mobile': '9876500001',
      'Nominee name': 'Sample Nominee',
      'Nominee mobile': '9876500002',
      Aadhaar: '123456789012',
      Address: 'Chennai',
    },
  ]);
}
