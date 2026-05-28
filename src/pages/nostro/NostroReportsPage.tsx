// @ts-nocheck
import { useState } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useMultipleChartData } from '@/hooks/useChartData';
import {
  FileText, Calendar, Bell, Play, Clock, CheckCircle2, Plus, Download,
  Settings, Send, Eye, AlertTriangle, Users, BarChart3, Mail, PauseCircle,
  RefreshCw, Trash2, Copy, Star, XCircle, CheckCheck, BookOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Metadata ────────────────────────────────────────────────────────────────

const STATUS_META = {
  scheduled: { label: 'Scheduled', cls: 'bg-primary/10 text-primary border-primary/30',                                     Icon: Calendar     },
  running:   { label: 'Running',   cls: 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30', Icon: RefreshCw },
  completed: { label: 'Completed', cls: 'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',    Icon: CheckCircle2 },
  failed:    { label: 'Failed',    cls: 'bg-destructive/10 text-destructive border-destructive/30',                          Icon: XCircle      },
  paused:    { label: 'Paused',    cls: 'bg-muted/60 text-muted-foreground border-border',                                   Icon: PauseCircle  },
};

const CAT_CLS: Record<ReportCategory, string> = {
  Reconciliation: 'bg-primary/10 text-primary border-primary/30',
  'Break Analysis': 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  SLA:            'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  Variance:       'bg-[hsl(280_80%_60%)]/10 text-[hsl(280_80%_60%)] border-[hsl(280_80%_60%)]/30',
  Analytics:      'bg-[hsl(217_91%_60%)]/10 text-[hsl(217_91%_60%)] border-[hsl(217_91%_60%)]/30',
  'AI Matching':  'bg-[hsl(280_80%_60%)]/10 text-[hsl(280_80%_60%)] border-[hsl(280_80%_60%)]/30',
  Regulatory:     'bg-destructive/10 text-destructive border-destructive/30',
  Custom:         'bg-muted/60 text-muted-foreground border-border',
};

const FORMAT_CLS: Record<ReportFormat, string> = {
  PDF:   'bg-destructive/10 text-destructive border-destructive/30',
  CSV:   'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  Excel: 'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
};

function fmtTime(iso: string) {
  if (iso === '—') return '—';
  return new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
function fmtDate(iso: string) {
  if (iso === '—') return '—';
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' });
}
function fmtSize(kb: number) {
  if (kb === 0) return '—';
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

const CHART_TOOLTIP = {
  contentStyle: { background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 },
};
const AXIS_TICK = { fontSize: 11, fill: 'hsl(var(--muted-foreground))' };

// ─── Report Config Dialog ─────────────────────────────────────────────────────

function ReportConfigDialog({ report, onClose }: { report: ReportExtended | null; onClose: () => void }) {
  const [freq, setFreq]   = useState<ReportFreq>(report?.frequency ?? 'daily');
  const [fmt,  setFmt]    = useState<ReportFormat>(report?.format ?? 'PDF');
  const [email, setEmail] = useState('');
  if (!report) return null;

  return (
    <Dialog open={!!report} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance font-semibold flex items-center gap-2">
            <Settings className="w-4 h-4 text-muted-foreground shrink-0" />
            Configure: {report.name}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-1">
          {/* Status / meta strip */}
          <div className="flex flex-wrap gap-2">
            <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', CAT_CLS[report.category])}>{report.category}</span>
            <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', STATUS_META[report.status].cls)}>{STATUS_META[report.status].label}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted/40 text-muted-foreground">Owner: {report.owner}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted/40 text-muted-foreground">{report.successRate}% success rate</span>
          </div>

          <Separator />

          {/* Schedule & format */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Frequency</label>
              <Select value={freq} onValueChange={v => setFreq(v as ReportFreq)}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="on-demand">On-Demand</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Format</label>
              <Select value={fmt} onValueChange={v => setFmt(v as ReportFormat)}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PDF">PDF</SelectItem>
                  <SelectItem value="CSV">CSV</SelectItem>
                  <SelectItem value="Excel">Excel (.xlsx)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Params */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Parameters</label>
            <div className="bg-muted/20 rounded-md border border-border/50 p-3 space-y-2">
              {Object.entries(report.params).map(([k, v]) => (
                <div key={k} className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-32 shrink-0 capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                  <Input defaultValue={v} className="h-7 text-xs flex-1" />
                </div>
              ))}
            </div>
          </div>

          {/* Recipients */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Recipients ({report.recipients.length})</label>
            <div className="flex flex-wrap gap-1 mb-2">
              {report.recipients.map(r => (
                <span key={r} className="text-[10px] px-2 py-0.5 rounded-full bg-muted/60 text-muted-foreground border border-border">{r}</span>
              ))}
            </div>
            <div className="flex gap-2">
              <Input placeholder="Add email recipient…" value={email} onChange={e => setEmail(e.target.value)} className="h-9 flex-1" type="email" />
              <Button size="sm" variant="secondary" className="h-9 shrink-0"
                onClick={() => { if (email) { toast.success(`${email} added`); setEmail(''); } }}>
                <Plus className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2 pt-1">
          <Button variant="ghost" size="sm" className="text-muted-foreground mr-auto" onClick={() => toast.info('Report duplicated')}>
            <Copy className="w-3.5 h-3.5 mr-1" />Duplicate
          </Button>
          <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={() => { toast.success(`"${report.name}" configuration saved`); onClose(); }}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Shared ReportCard ────────────────────────────────────────────────────────

function ReportCard({
  report, running, onConfig, onRun, onDownload,
}: {
  report: ReportExtended;
  running: boolean;
  onConfig: () => void;
  onRun: () => void;
  onDownload: () => void;
}) {
  const sm = STATUS_META[report.status];
  const SmIcon = sm.Icon;
  return (
    <Card className={cn('h-full', report.status === 'failed' && 'border-destructive/40', !report.enabled && 'opacity-60')}>
      <CardContent className="p-4 flex flex-col gap-3 h-full">
        {/* Header row */}
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-muted/30 shrink-0 mt-0.5">
            <FileText className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2 flex-wrap">
              <p className="text-sm font-semibold leading-snug flex-1 min-w-0 text-balance">{report.name}</p>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', CAT_CLS[report.category])}>{report.category}</span>
              <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium flex items-center gap-0.5', sm.cls)}>
                <SmIcon className="w-2.5 h-2.5" />{sm.label}
              </span>
              <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', FORMAT_CLS[report.format])}>{report.format}</span>
            </div>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          <span className="text-muted-foreground">Frequency: <strong className="text-foreground capitalize">{report.frequency}</strong></span>
          <span className="text-muted-foreground">Recipients: <strong className="text-foreground">{report.recipients.length}</strong></span>
          <span className="text-muted-foreground">Last run: <strong className="text-foreground">{fmtDate(report.lastRun)}</strong></span>
          <span className="text-muted-foreground">Size: <strong className="text-foreground">{fmtSize(report.lastSizeKB)}</strong></span>
          {report.frequency !== 'on-demand' && (
            <span className="col-span-2 text-muted-foreground">Next run: <strong className="text-foreground">{fmtTime(report.nextRun)}</strong></span>
          )}
          <span className="text-muted-foreground">Success rate: <strong className={cn(report.successRate === 100 ? 'text-[hsl(160_84%_39%)]' : report.successRate >= 80 ? 'text-[hsl(var(--warning))]' : 'text-destructive')}>{report.successRate}%</strong></span>
          <span className="text-muted-foreground">Owner: <strong className="text-foreground">{report.owner}</strong></span>
        </div>

        {/* Fail reason */}
        {report.failReason && (
          <p className="text-[10px] text-destructive bg-destructive/5 border border-destructive/20 rounded px-2 py-1.5">{report.failReason}</p>
        )}

        {/* Tags */}
        {report.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {report.tags.map(t => <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-muted/50 text-muted-foreground">{t}</span>)}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-1.5 mt-auto pt-1">
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground" onClick={() => toast.info(`Preview: ${report.name}`)}>
            <Eye className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground" onClick={onDownload}>
            <Download className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-primary" onClick={onConfig}>
            <Settings className="w-3.5 h-3.5" />
          </Button>
          <Button size="sm" variant="secondary" className="h-7 text-xs ml-auto" disabled={running || !report.enabled} onClick={onRun}>
            {running
              ? <><RefreshCw className="w-3 h-3 mr-1 animate-spin" />Running…</>
              : <><Play className="w-3 h-3 mr-1" />Run Now</>}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NostroReportsPage() {
  const { data: charts } = useMultipleChartData([
    'nostro_reports_extended','nostro_report_run_history',
    'nostro_report_subscribers','nostro_report_delivery_stats_7d','nostro_report_templates',
  ]);
  const reportsExtended       = (charts?.nostro_reports_extended          ?? []) as any[];
  const reportRunHistory      = (charts?.nostro_report_run_history         ?? []) as any[];
  const reportSubscribers     = (charts?.nostro_report_subscribers         ?? []) as any[];
  const reportDeliveryStats7d = (charts?.nostro_report_delivery_stats_7d   ?? []) as any[];
  const reportTemplates       = (charts?.nostro_report_templates            ?? []) as any[];
  const [tab,          setTab]          = useState('catalog');
  const [configReport, setConfigReport] = useState<ReportExtended | null>(null);
  const [running,      setRunning]      = useState<Set<string>>(new Set());
  const [catFilter,    setCatFilter]    = useState('all');
  const [freqFilter,   setFreqFilter]   = useState('all');
  const [reportList,   setReportList]   = useState(reportsExtended);
  const [subSearch,    setSubSearch]    = useState('');
  const [exportTarget, setExportTarget] = useState<{
    name: string;
    columns: ExportColumn[];
    rows: ExportRow[];
    description?: string;
  } | null>(null);

  // Shared column definitions for report exports
  const reportListColumns: ExportColumn[] = [
    { header: 'Report Name',   key: 'name',        width: 30 },
    { header: 'Category',      key: 'category',    width: 18 },
    { header: 'Format',        key: 'format',      width: 8  },
    { header: 'Frequency',     key: 'frequency',   width: 12 },
    { header: 'Status',        key: 'status',      width: 10 },
    { header: 'Last Run',      key: 'lastRun',     width: 16 },
    { header: 'Next Run',      key: 'nextRun',     width: 22 },
    { header: 'Success Rate',  key: 'successRate', width: 14 },
    { header: 'Owner',         key: 'owner',       width: 16 },
    { header: 'Recipients',    key: 'recipientCount', width: 12 },
  ];
  const reportListRows: ExportRow[] = reportList.map(r => ({
    name:           r.name,
    category:       r.category,
    format:         r.format,
    frequency:      r.frequency,
    status:         r.status,
    lastRun:        fmtDate(r.lastRun),
    nextRun:        fmtTime(r.nextRun),
    successRate:    `${r.successRate}%`,
    owner:          r.owner,
    recipientCount: r.recipients.length,
  }));

  const historyColumns: ExportColumn[] = [
    { header: 'Report Name',  key: 'reportName',  width: 30 },
    { header: 'Status',       key: 'status',      width: 12 },
    { header: 'Started',      key: 'startTime',   width: 22 },
    { header: 'Duration (s)', key: 'durationSec', width: 14 },
    { header: 'Size (KB)',    key: 'sizeKB',      width: 10 },
    { header: 'Triggered By', key: 'triggeredBy', width: 16 },
  ];
  const historyRows: ExportRow[] = reportRunHistory.map(h => ({
    reportName:  h.reportName,
    status:      h.status,
    startTime:   fmtTime(h.startTime),
    durationSec: h.durationSec > 0 ? h.durationSec : '',
    sizeKB:      h.sizeKB > 0 ? h.sizeKB : '',
    triggeredBy: h.triggeredBy,
  }));

  const runReport = (r: ReportExtended) => {
    setRunning(s => new Set([...s, r.id]));
    setTimeout(() => {
      setRunning(s => { const n = new Set(s); n.delete(r.id); return n; });
      toast.success(`"${r.name}" completed`);
    }, 2000);
  };

  const toggleEnabled = (id: string) => {
    setReportList(l => l.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r));
  };

  // Derived
  const failedReports  = reportList.filter(r => r.status === 'failed');
  const scheduledCount = reportList.filter(r => r.frequency !== 'on-demand' && r.enabled).length;
  const totalSubs      = reportSubscribers.filter(s => s.active).length;
  const runsToday      = reportRunHistory.filter(h => h.startTime.startsWith('2026-05-23')).length;
  const avgDuration    = Math.round(reportRunHistory.filter(h => h.durationSec > 0).reduce((s, h) => s + h.durationSec, 0) / reportRunHistory.filter(h => h.durationSec > 0).length);

  const filteredReports = reportList.filter(r => {
    const mc = catFilter  === 'all' || r.category  === catFilter;
    const mf = freqFilter === 'all' || r.frequency === freqFilter;
    return mc && mf;
  });

  const filteredSubs = reportSubscribers.filter(s =>
    !subSearch || s.name.toLowerCase().includes(subSearch.toLowerCase()) || s.email.toLowerCase().includes(subSearch.toLowerCase())
  );

  const deliverySuccessRate = Math.round(
    reportDeliveryStats7d.reduce((s, d) => s + d.sent, 0) /
    reportDeliveryStats7d.reduce((s, d) => s + d.sent + d.failed, 0) * 100
  );

  const CATEGORIES = Array.from(new Set(reportsExtended.map(r => r.category)));

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
          <PageShell
            title="Reports"
          guideKey="nostro_reports"
            description="Scheduled and on-demand report management, distribution, templates, and delivery analytics"
            onMobileMenuOpen={onMobileMenuOpen}
            action={
              <Button size="sm" onClick={() => toast.info('New report wizard')}>
                <Plus className="w-4 h-4 mr-1.5" />New Report
              </Button>
            }
          >
            <div className="space-y-5">

              {/* ── Alert banners ──────────────────────────────────────── */}
              {failedReports.length > 0 && (
                <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/8 px-4 py-3">
                  <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-destructive font-medium">{failedReports.length} report{failedReports.length > 1 ? 's' : ''} failed — immediate attention required</p>
                    <p className="text-xs text-destructive/70 mt-0.5">{failedReports.map(r => r.name).join(' · ')}</p>
                  </div>
                  <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive shrink-0" onClick={() => setCatFilter('all')}>
                    View All
                  </Button>
                </div>
              )}

              {/* ── KPI Cards ──────────────────────────────────────────── */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {[
                  { label: 'Total Reports',  value: reportList.length,  icon: FileText,    cls: 'text-primary',                sub: `${CATEGORIES.length} categories` },
                  { label: 'Scheduled',      value: scheduledCount,     icon: Calendar,    cls: 'text-[hsl(217_91%_60%)]',    sub: 'active schedules' },
                  { label: 'Failed',         value: failedReports.length, icon: XCircle,   cls: failedReports.length > 0 ? 'text-destructive' : 'text-[hsl(160_84%_39%)]', sub: 'last-run failures' },
                  { label: 'Subscribers',    value: totalSubs,           icon: Users,      cls: 'text-foreground',             sub: `${reportSubscribers.length} total registered` },
                  { label: 'Runs Today',     value: runsToday,           icon: Play,       cls: 'text-[hsl(160_84%_39%)]',    sub: `${reportRunHistory.filter(h=>h.status==='failed').length} failed` },
                  { label: 'Avg Duration',   value: `${avgDuration}s`,   icon: Clock,      cls: 'text-muted-foreground',       sub: `Delivery: ${deliverySuccessRate}% OK` },
                ].map(k => (
                  <Card key={k.label} className="h-full">
                    <CardContent className="p-4 flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">{k.label}</p>
                        <k.icon className={cn('w-4 h-4 shrink-0', k.cls)} />
                      </div>
                      <p className={cn('text-2xl font-bold tabular-nums', k.cls)}>{k.value}</p>
                      <p className="text-[10px] text-muted-foreground">{k.sub}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* ── Tabs ───────────────────────────────────────────────── */}
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="bg-muted/30 border border-border overflow-x-auto w-full md:w-max flex">
                  <TabsTrigger value="catalog">Catalog</TabsTrigger>
                  <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
                  <TabsTrigger value="history">Run History</TabsTrigger>
                  <TabsTrigger value="templates">Templates</TabsTrigger>
                  <TabsTrigger value="subscribers">Subscribers</TabsTrigger>
                  <TabsTrigger value="delivery">Delivery</TabsTrigger>
                </TabsList>

                {/* ══════════════════════════════════════════════════════════
                    TAB 1 — CATALOG
                ══════════════════════════════════════════════════════════ */}
                <TabsContent value="catalog" className="mt-5 space-y-4">
                  {/* Filters */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <Select value={catFilter} onValueChange={setCatFilter}>
                      <SelectTrigger className="h-8 w-44 text-xs"><SelectValue placeholder="All Categories" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={freqFilter} onValueChange={setFreqFilter}>
                      <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="All Frequencies" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Frequencies</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="on-demand">On-Demand</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground ml-auto">{filteredReports.length} report{filteredReports.length !== 1 ? 's' : ''}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredReports.map(r => (
                      <ReportCard
                        key={r.id} report={r}
                        running={running.has(r.id)}
                        onConfig={() => setConfigReport(r)}
                        onRun={() => runReport(r)}
                        onDownload={() => setExportTarget({
                          name: r.name,
                          columns: reportListColumns,
                          rows: [reportListRows.find(row => row.name === r.name) ?? {}],
                          description: `${r.category} · ${r.format} · Last run: ${fmtDate(r.lastRun)}`,
                        })}
                      />
                    ))}
                    {filteredReports.length === 0 && (
                      <Card className="col-span-full">
                        <CardContent className="p-12 text-center">
                          <FileText className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                          <p className="text-sm text-muted-foreground">No reports match the selected filters</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>

                {/* ══════════════════════════════════════════════════════════
                    TAB 2 — SCHEDULED
                ══════════════════════════════════════════════════════════ */}
                <TabsContent value="scheduled" className="mt-5 space-y-4">
                  <Card className="min-w-0">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance">Active Schedules ({reportList.filter(r => r.frequency !== 'on-demand').length})</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[720px]">
                          <thead>
                            <tr className="border-b border-border bg-muted/20">
                              {['Report', 'Category', 'Frequency', 'Format', 'Next Run', 'Last Run', 'Success Rate', 'Enabled', ''].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {reportList.filter(r => r.frequency !== 'on-demand').map(r => (
                              <tr key={r.id} className="border-b border-border/50 hover:bg-muted/10">
                                <td className="px-4 py-3 font-medium whitespace-nowrap max-w-[180px] truncate">{r.name}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', CAT_CLS[r.category])}>{r.category}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap capitalize text-muted-foreground">{r.frequency}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', FORMAT_CLS[r.format])}>{r.format}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{fmtTime(r.nextRun)}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{fmtDate(r.lastRun)}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('font-semibold', r.successRate === 100 ? 'text-[hsl(160_84%_39%)]' : r.successRate >= 80 ? 'text-[hsl(var(--warning))]' : 'text-destructive')}>
                                    {r.successRate}%
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Switch checked={r.enabled} onCheckedChange={() => toggleEnabled(r.id)} className="scale-75" />
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex gap-1">
                                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-primary" onClick={() => setConfigReport(r)}>
                                      <Settings className="w-3.5 h-3.5" />
                                    </Button>
                                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground" disabled={running.has(r.id) || !r.enabled} onClick={() => runReport(r)}>
                                      {running.has(r.id) ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ══════════════════════════════════════════════════════════
                    TAB 3 — RUN HISTORY
                ══════════════════════════════════════════════════════════ */}
                <TabsContent value="history" className="mt-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">{reportRunHistory.length} run records</p>
                    <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => setExportTarget({
                      name: 'Run History',
                      columns: historyColumns,
                      rows: historyRows,
                      description: `${reportRunHistory.length} run records`,
                    })}>
                      <Download className="w-3.5 h-3.5 mr-1" />Export
                    </Button>
                  </div>
                  <Card className="min-w-0">
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[720px]">
                          <thead>
                            <tr className="border-b border-border bg-muted/20">
                              {['Report', 'Status', 'Started', 'Duration', 'Size', 'Triggered By', ''].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {[...reportRunHistory].sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()).map(h => {
                              const sm2 = STATUS_META[h.status];
                              const Ic  = sm2.Icon;
                              return (
                                <tr key={h.id} className="border-b border-border/50 hover:bg-muted/10">
                                  <td className="px-4 py-3 font-medium whitespace-nowrap max-w-[200px] truncate">{h.reportName}</td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium flex items-center gap-0.5 w-fit', sm2.cls)}>
                                      <Ic className="w-2.5 h-2.5" />{sm2.label}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{fmtTime(h.startTime)}</td>
                                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">{h.durationSec > 0 ? `${h.durationSec}s` : '—'}</td>
                                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">{fmtSize(h.sizeKB)}</td>
                                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{h.triggeredBy}</td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    {h.status === 'completed' && (
                                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground" onClick={() => setExportTarget({
                                        name: h.reportName,
                                        columns: historyColumns,
                                        rows: [historyRows.find(r => r.reportName === h.reportName) ?? {}],
                                        description: `Run on ${fmtTime(h.startTime)}`,
                                      })}>
                                        <Download className="w-3.5 h-3.5" />
                                      </Button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ══════════════════════════════════════════════════════════
                    TAB 4 — TEMPLATES
                ══════════════════════════════════════════════════════════ */}
                <TabsContent value="templates" className="mt-5 space-y-4">
                  <p className="text-sm text-muted-foreground">{reportTemplates.length} templates available</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {reportTemplates.map(t => (
                      <Card key={t.id} className="h-full hover:border-primary/40 transition-colors">
                        <CardContent className="p-4 flex flex-col gap-3 h-full">
                          <div className="flex items-start gap-3">
                            <div className="p-2 rounded-lg bg-muted/30 shrink-0">
                              <BookOpen className="w-4 h-4 text-muted-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-sm font-semibold text-balance">{t.name}</p>
                              </div>
                              <div className="flex flex-wrap gap-1.5 mt-1">
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', CAT_CLS[t.category])}>{t.category}</span>
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', FORMAT_CLS[t.defaultFmt])}>{t.defaultFmt}</span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted/30 text-muted-foreground capitalize">{t.defaultFreq}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0 text-[10px] text-muted-foreground">
                              <Star className="w-3 h-3" />{t.usageCount}
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground flex-1 text-pretty">{t.description}</p>
                          <div className="flex flex-wrap gap-1">
                            {t.params.map(p => <span key={p} className="text-[10px] px-1.5 py-0.5 rounded bg-muted/50 text-muted-foreground">{p}</span>)}
                          </div>
                          <Button size="sm" variant="secondary" className="mt-auto" onClick={() => toast.info(`Creating report from template: ${t.name}`)}>
                            <Plus className="w-3.5 h-3.5 mr-1.5" />Create from Template
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </TabsContent>

                {/* ══════════════════════════════════════════════════════════
                    TAB 5 — SUBSCRIBERS
                ══════════════════════════════════════════════════════════ */}
                <TabsContent value="subscribers" className="mt-5 space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="relative flex-1 min-w-0 max-w-xs">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      <Input placeholder="Search subscribers…" value={subSearch} onChange={e => setSubSearch(e.target.value)} className="pl-8 h-8 text-xs" />
                    </div>
                    <Button size="sm" className="h-8 ml-auto" onClick={() => toast.info('Add subscriber dialog')}>
                      <Plus className="w-3.5 h-3.5 mr-1.5" />Add Subscriber
                    </Button>
                  </div>
                  <Card className="min-w-0">
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[640px]">
                          <thead>
                            <tr className="border-b border-border bg-muted/20">
                              {['Name', 'Email', 'Role', 'Subscriptions', 'Delivery', 'Status', ''].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {filteredSubs.map((s: ReportSubscriber) => (
                              <tr key={s.id} className="border-b border-border/50 hover:bg-muted/10">
                                <td className="px-4 py-3 font-medium whitespace-nowrap">{s.name}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{s.email}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{s.role}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted/30 text-muted-foreground">{s.reportIds.length} report{s.reportIds.length !== 1 ? 's' : ''}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className="text-[10px] capitalize text-muted-foreground">{s.delivery}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {s.active
                                    ? <span className="text-[10px] px-1.5 py-0.5 rounded-full border bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30 font-medium">Active</span>
                                    : <span className="text-[10px] px-1.5 py-0.5 rounded-full border bg-muted/60 text-muted-foreground border-border font-medium">Inactive</span>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" onClick={() => toast.success(`${s.name} removed`)}>
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ══════════════════════════════════════════════════════════
                    TAB 6 — DELIVERY
                ══════════════════════════════════════════════════════════ */}
                <TabsContent value="delivery" className="mt-5 space-y-5">
                  {/* Delivery stats mini KPIs */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { label: 'Deliveries (7d)', value: reportDeliveryStats7d.reduce((s,d)=>s+d.sent,0),      cls: 'text-primary',                sub: 'total emails sent' },
                      { label: 'Failed (7d)',      value: reportDeliveryStats7d.reduce((s,d)=>s+d.failed,0),   cls: 'text-destructive',            sub: 'delivery failures' },
                      { label: 'Success Rate',     value: `${deliverySuccessRate}%`,                            cls: 'text-[hsl(160_84%_39%)]',    sub: '7-day window' },
                      { label: 'Avg Delivery',     value: `${Math.round(reportDeliveryStats7d.reduce((s,d)=>s+d.avgSec,0)/reportDeliveryStats7d.length)}s`, cls: 'text-muted-foreground', sub: 'report generation avg' },
                    ].map(k => (
                      <Card key={k.label} className="h-full">
                        <CardContent className="p-4 flex flex-col gap-1">
                          <p className="text-xs text-muted-foreground">{k.label}</p>
                          <p className={cn('text-2xl font-bold tabular-nums', k.cls)}>{k.value}</p>
                          <p className="text-[10px] text-muted-foreground">{k.sub}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Delivery trend chart */}
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Daily Delivery Volume — Last 7 Days</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={220}>
                          <BarChart data={reportDeliveryStats7d} margin={{ top: 4, right: 12, left: -4, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="date" tick={AXIS_TICK} tickLine={false} axisLine={false} />
                            <YAxis yAxisId="vol"  tick={AXIS_TICK} tickLine={false} axisLine={false} />
                            <YAxis yAxisId="sec"  orientation="right" tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={v => `${v}s`} />
                            <Tooltip {...CHART_TOOLTIP} />
                            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <Bar   yAxisId="vol" dataKey="sent"   name="Sent"            fill="hsl(var(--primary))"   fillOpacity={0.85} radius={[3,3,0,0]} />
                            <Bar   yAxisId="vol" dataKey="failed" name="Failed"           fill="hsl(var(--destructive))" fillOpacity={0.8} radius={[3,3,0,0]} />
                            <Line  yAxisId="sec" dataKey="avgSec" name="Avg Duration (s)" stroke="hsl(var(--warning))" strokeWidth={1.5} dot={false} type="monotone" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Per-report delivery table */}
                  <Card className="min-w-0">
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Per-Report Delivery Summary</CardTitle></CardHeader>
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[640px]">
                          <thead>
                            <tr className="border-b border-border bg-muted/20">
                              {['Report', 'Category', 'Recipients', 'Last Run', 'Duration', 'Size', 'Success Rate', 'Status'].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {reportList.map(r => {
                              const sm2 = STATUS_META[r.status];
                              const Ic2 = sm2.Icon;
                              return (
                                <tr key={r.id} className="border-b border-border/50 hover:bg-muted/10">
                                  <td className="px-4 py-3 font-medium whitespace-nowrap max-w-[180px] truncate">{r.name}</td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', CAT_CLS[r.category])}>{r.category}</span>
                                  </td>
                                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">{r.recipients.length}</td>
                                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{fmtDate(r.lastRun)}</td>
                                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">{r.lastDurationSec > 0 ? `${r.lastDurationSec}s` : '—'}</td>
                                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">{fmtSize(r.lastSizeKB)}</td>
                                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                                    <span className={cn('font-semibold', r.successRate === 100 ? 'text-[hsl(160_84%_39%)]' : r.successRate >= 80 ? 'text-[hsl(var(--warning))]' : 'text-destructive')}>
                                      {r.successRate}%
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium flex items-center gap-0.5 w-fit', sm2.cls)}>
                                      <Ic2 className="w-2.5 h-2.5" />{sm2.label}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

              </Tabs>
            </div>
          </PageShell>

          <ReportConfigDialog report={configReport} onClose={() => setConfigReport(null)} />

          {/* Export / Email Dialog */}
          {exportTarget && (
            <ExportReportDialog
              open={exportTarget !== null}
              onOpenChange={open => { if (!open) setExportTarget(null); }}
              reportName={exportTarget.name}
              columns={exportTarget.columns}
              rows={exportTarget.rows}
              description={exportTarget.description}
            />
          )}
        </>
      )}
    </AppLayout>
  );
}

