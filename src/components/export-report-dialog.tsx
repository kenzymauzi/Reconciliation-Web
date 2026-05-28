/**
 * ExportReportDialog — universal "Download / Send as Email" dialog.
 *
 * Usage:
 *   <ExportReportDialog
 *     open={open}
 *     onOpenChange={setOpen}
 *     reportName="Daily Break Summary"
 *     columns={[{ header: 'Date', key: 'date' }, ...]}
 *     rows={data}
 *   />
 */

import { useState } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  FileText, FileSpreadsheet, Download, Send, X, Plus, Loader2, Mail,
} from 'lucide-react';
import { toast } from 'sonner';
import { useReportExport, type ExportFormat, type ExportColumn, type ExportRow } from '@/hooks/useReportExport';

// ── format option config ─────────────────────────────────────────────────────

const FORMAT_OPTIONS: {
  value: ExportFormat;
  label: string;
  ext: string;
  description: string;
  icon: React.ElementType;
  badgeCls: string;
}[] = [
  {
    value:       'csv',
    label:       'CSV',
    ext:         '.csv',
    description: 'Plain-text, opens in any spreadsheet or text editor',
    icon:        FileText,
    badgeCls:    'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  },
  {
    value:       'excel',
    label:       'Excel',
    ext:         '.xlsx',
    description: 'Formatted spreadsheet with styled header row',
    icon:        FileSpreadsheet,
    badgeCls:    'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  },
  {
    value:       'pdf',
    label:       'PDF',
    ext:         '.pdf',
    description: 'Paginated, print-ready table with FinIQ branding',
    icon:        FileText,
    badgeCls:    'bg-destructive/10 text-destructive border-destructive/30',
  },
];

// ── props ─────────────────────────────────────────────────────────────────────

interface ExportReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportName: string;
  columns: ExportColumn[];
  rows: ExportRow[];
  /** Optional subtitle shown inside the dialog */
  description?: string;
}

// ── component ─────────────────────────────────────────────────────────────────

export function ExportReportDialog({
  open,
  onOpenChange,
  reportName,
  columns,
  rows,
  description,
}: ExportReportDialogProps) {
  const { download, downloading, sendEmail, sending } = useReportExport();

  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('excel');
  const [emailInput,     setEmailInput]     = useState('');
  const [emailList,      setEmailList]      = useState<string[]>([]);
  const [ccInput,        setCcInput]        = useState('');
  const [ccList,         setCcList]         = useState<string[]>([]);
  const [message,        setMessage]        = useState('');

  const addEmail = (
    input: string,
    setInput: (v: string) => void,
    list: string[],
    setList: (v: string[]) => void,
  ) => {
    const raw = input.trim().toLowerCase();
    if (!raw) return;
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw);
    if (!isValid) { toast.error('Enter a valid email address'); return; }
    if (list.includes(raw)) { toast.warning('Already added'); return; }
    setList([...list, raw]);
    setInput('');
  };

  const removeEmail = (email: string, list: string[], setList: (v: string[]) => void) =>
    setList(list.filter(e => e !== email));

  const handleDownload = async () => {
    await download(selectedFormat, reportName, columns, rows);
  };

  const handleSend = async () => {
    if (emailList.length === 0) { toast.error('Add at least one recipient'); return; }
    await sendEmail({
      to: emailList,
      cc: ccList.length ? ccList : undefined,
      format: selectedFormat,
      reportName,
      columns,
      rows,
      message: message.trim() || undefined,
    });
    onOpenChange(false);
  };

  const busy = downloading || sending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm">
            <Download className="w-4 h-4 text-primary shrink-0" />
            Export Report
          </DialogTitle>
          {description && (
            <p className="text-xs text-muted-foreground text-pretty">{description}</p>
          )}
        </DialogHeader>

        {/* Report summary strip */}
        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2.5">
          <FileText className="w-4 h-4 text-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">{reportName}</p>
            <p className="text-[11px] text-muted-foreground">
              {rows.length.toLocaleString()} rows · {columns.length} columns
            </p>
          </div>
        </div>

        {/* Format selector */}
        <div className="space-y-2">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Export Format
          </Label>
          <div className="grid grid-cols-3 gap-2">
            {FORMAT_OPTIONS.map(opt => {
              const Icon = opt.icon;
              const active = selectedFormat === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => setSelectedFormat(opt.value)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-lg border p-3 text-center transition-all',
                    active
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-border bg-background hover:bg-muted/40',
                  )}
                >
                  <Icon className={cn('w-5 h-5', active ? 'text-primary' : 'text-muted-foreground')} />
                  <span className={cn('text-xs font-semibold', active ? 'text-primary' : 'text-foreground')}>
                    {opt.label}
                  </span>
                  <span className="text-[10px] text-muted-foreground leading-tight text-pretty hidden md:block">
                    {opt.description}
                  </span>
                  <Badge variant="outline" className={cn('text-[9px] px-1.5 py-0', opt.badgeCls)}>
                    {opt.ext}
                  </Badge>
                </button>
              );
            })}
          </div>
        </div>

        <Separator />

        {/* Action tabs: Download vs Email */}
        <Tabs defaultValue="download">
          <TabsList className="w-full bg-muted/30 border border-border h-8">
            <TabsTrigger value="download" className="flex-1 text-xs gap-1.5 h-7">
              <Download className="w-3 h-3" />Download File
            </TabsTrigger>
            <TabsTrigger value="email" className="flex-1 text-xs gap-1.5 h-7">
              <Mail className="w-3 h-3" />Send by Email
            </TabsTrigger>
          </TabsList>

          {/* Download tab */}
          <TabsContent value="download" className="mt-3">
            <div className="rounded-lg border border-border bg-muted/20 p-3 text-xs text-muted-foreground space-y-1">
              <p>The file will be saved to your browser's default <strong className="text-foreground">Downloads</strong> folder.</p>
              <p>Format: <strong className="text-foreground">{selectedFormat.toUpperCase()}</strong> · Rows: <strong className="text-foreground">{rows.length.toLocaleString()}</strong></p>
            </div>
            <DialogFooter className="mt-4 gap-2 flex-row justify-end">
              <Button variant="outline" size="sm" className="h-9" onClick={() => onOpenChange(false)} disabled={busy}>
                Cancel
              </Button>
              <Button size="sm" className="h-9 gap-1.5" onClick={handleDownload} disabled={busy}>
                {downloading
                  ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Generating…</>
                  : <><Download className="w-3.5 h-3.5" />Download {selectedFormat.toUpperCase()}</>
                }
              </Button>
            </DialogFooter>
          </TabsContent>

          {/* Email tab */}
          <TabsContent value="email" className="mt-3 space-y-3">
            {/* To recipients */}
            <div className="space-y-1.5">
              <Label className="text-xs">To <span className="text-destructive">*</span></Label>
              <div className="flex gap-1.5">
                <Input
                  className="h-8 text-xs flex-1"
                  placeholder="recipient@company.com"
                  type="email"
                  value={emailInput}
                  onChange={e => setEmailInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addEmail(emailInput, setEmailInput, emailList, setEmailList);
                    }
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2 shrink-0"
                  onClick={() => addEmail(emailInput, setEmailInput, emailList, setEmailList)}
                >
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
              {emailList.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {emailList.map(e => (
                    <Badge key={e} variant="secondary" className="text-[10px] gap-1 pr-1">
                      {e}
                      <button onClick={() => removeEmail(e, emailList, setEmailList)} className="hover:text-destructive">
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* CC */}
            <div className="space-y-1.5">
              <Label className="text-xs">CC <span className="text-muted-foreground">(optional)</span></Label>
              <div className="flex gap-1.5">
                <Input
                  className="h-8 text-xs flex-1"
                  placeholder="cc@company.com"
                  type="email"
                  value={ccInput}
                  onChange={e => setCcInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addEmail(ccInput, setCcInput, ccList, setCcList);
                    }
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2 shrink-0"
                  onClick={() => addEmail(ccInput, setCcInput, ccList, setCcList)}
                >
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
              {ccList.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {ccList.map(e => (
                    <Badge key={e} variant="secondary" className="text-[10px] gap-1 pr-1">
                      {e}
                      <button onClick={() => removeEmail(e, ccList, setCcList)} className="hover:text-destructive">
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Message */}
            <div className="space-y-1.5">
              <Label className="text-xs">Message <span className="text-muted-foreground">(optional)</span></Label>
              <textarea
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs placeholder:text-muted-foreground resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring min-h-[64px]"
                placeholder="Add a note to include in the email body…"
                value={message}
                onChange={e => setMessage(e.target.value)}
                rows={3}
              />
            </div>

            <div className="rounded-lg border border-border bg-muted/20 px-3 py-2 text-[11px] text-muted-foreground">
              The <strong className="text-foreground">{selectedFormat.toUpperCase()}</strong> file will be attached to the email automatically.
            </div>

            <DialogFooter className="gap-2 flex-row justify-end">
              <Button variant="outline" size="sm" className="h-9" onClick={() => onOpenChange(false)} disabled={busy}>
                Cancel
              </Button>
              <Button size="sm" className="h-9 gap-1.5" onClick={handleSend} disabled={busy || emailList.length === 0}>
                {sending
                  ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Sending…</>
                  : <><Send className="w-3.5 h-3.5" />Send Report</>
                }
              </Button>
            </DialogFooter>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
