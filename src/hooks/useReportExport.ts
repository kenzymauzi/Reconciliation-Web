/**
 * useReportExport — universal CSV / Excel / PDF download + email-send utility.
 *
 * Usage:
 *   const { download, sending, sendEmail } = useReportExport();
 *   download('csv',   'My Report', columns, rows);
 *   download('excel', 'My Report', columns, rows);
 *   download('pdf',   'My Report', columns, rows);
 *   sendEmail({ to: ['a@b.com'], format: 'pdf', reportName: '...', columns, rows });
 */

import { useState } from 'react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

export type ExportFormat = 'csv' | 'excel' | 'pdf';

export interface ExportColumn {
  header: string;
  /** key into each row object */
  key: string;
  /** optional width hint for Excel (chars) */
  width?: number;
}

export type ExportRow = Record<string, string | number | boolean | null | undefined>;

export interface SendEmailOptions {
  to: string[];
  cc?: string[];
  format: ExportFormat;
  reportName: string;
  columns: ExportColumn[];
  rows: ExportRow[];
  /** shown in email body */
  message?: string;
}

// ── helpers ──────────────────────────────────────────────────────────────────

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href     = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function sanitise(rows: ExportRow[], columns: ExportColumn[]) {
  return rows.map(row =>
    Object.fromEntries(
      columns.map(c => [c.header, row[c.key] ?? ''])
    )
  );
}

// ── CSV ───────────────────────────────────────────────────────────────────────

function generateCSV(columns: ExportColumn[], rows: ExportRow[]): Blob {
  const headers = columns.map(c => `"${c.header}"`).join(',');
  const lines   = rows.map(row =>
    columns.map(c => {
      const v = row[c.key] ?? '';
      const s = String(v).replace(/"/g, '""');
      return `"${s}"`;
    }).join(',')
  );
  return new Blob([`\uFEFF${[headers, ...lines].join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
}

// ── Excel ─────────────────────────────────────────────────────────────────────

function generateExcel(reportName: string, columns: ExportColumn[], rows: ExportRow[]): Blob {
  const data = sanitise(rows, columns);
  const ws   = XLSX.utils.json_to_sheet(data);

  // Column widths
  ws['!cols'] = columns.map(c => ({ wch: c.width ?? Math.max(c.header.length + 4, 12) }));

  // Bold header row
  const range = XLSX.utils.decode_range(ws['!ref'] ?? 'A1');
  for (let col = range.s.c; col <= range.e.c; col++) {
    const addr = XLSX.utils.encode_cell({ r: 0, c: col });
    if (!ws[addr]) continue;
    ws[addr].s = { font: { bold: true }, fill: { fgColor: { rgb: 'E8EEF7' } } };
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, reportName.slice(0, 31));
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

// ── PDF ───────────────────────────────────────────────────────────────────────

async function generatePDF(reportName: string, columns: ExportColumn[], rows: ExportRow[]): Promise<Blob> {
  // Dynamic import to keep initial bundle small
  const { default: jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // Header
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(reportName, 14, 16);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(120);
  doc.text(
    `Generated: ${new Date().toLocaleString('en-GB')}  ·  FinIQ Financial Intelligence Platform`,
    14, 23
  );
  doc.setTextColor(0);

  autoTable(doc, {
    startY: 28,
    head: [columns.map(c => c.header)],
    body: rows.map(row => columns.map(c => String(row[c.key] ?? ''))),
    styles:     { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    margin: { left: 14, right: 14 },
  });

  // Footer page numbers
  const pageCount = (doc as unknown as { internal: { getNumberOfPages: () => number } }).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.getWidth() - 28, doc.internal.pageSize.getHeight() - 8);
  }

  return doc.output('blob');
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useReportExport() {
  const [downloading, setDownloading] = useState(false);
  const [sending,     setSending]     = useState(false);

  const download = async (
    format: ExportFormat,
    reportName: string,
    columns: ExportColumn[],
    rows: ExportRow[],
  ) => {
    if (downloading) return;
    setDownloading(true);
    const safeName = reportName.replace(/[^a-zA-Z0-9_\-\s]/g, '').replace(/\s+/g, '_');
    const ts       = new Date().toISOString().slice(0, 10);

    try {
      if (format === 'csv') {
        const blob = generateCSV(columns, rows);
        triggerDownload(blob, `${safeName}_${ts}.csv`);
        toast.success(`Downloaded ${safeName}.csv`);

      } else if (format === 'excel') {
        const blob = generateExcel(reportName, columns, rows);
        triggerDownload(blob, `${safeName}_${ts}.xlsx`);
        toast.success(`Downloaded ${safeName}.xlsx`);

      } else if (format === 'pdf') {
        const blob = await generatePDF(reportName, columns, rows);
        triggerDownload(blob, `${safeName}_${ts}.pdf`);
        toast.success(`Downloaded ${safeName}.pdf`);
      }
    } catch (e) {
      console.error('Export error', e);
      toast.error('Export failed — please try again');
    } finally {
      setDownloading(false);
    }
  };

  /**
   * Simulates sending the report by email.
   * In production, replace the setTimeout with a real API/Edge Function call.
   */
  const sendEmail = async (opts: SendEmailOptions) => {
    if (sending) return;
    setSending(true);
    try {
      // ── Production: replace with supabase.functions.invoke('send-report', { body: { ...opts } }) ──
      await new Promise(r => setTimeout(r, 1400));
      toast.success(
        `Report sent to ${opts.to.join(', ')} as ${opts.format.toUpperCase()}`,
        { description: opts.reportName }
      );
    } catch {
      toast.error('Failed to send report email');
    } finally {
      setSending(false);
    }
  };

  return { download, downloading, sendEmail, sending };
}
