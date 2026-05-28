import { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { NoWorkflowModal } from '@/components/no-workflow-modal';
import { mockSourceProfiles } from '@/lib/mock-source-profiles';
import { cn } from '@/lib/utils';
import { useBatchSchedules } from '@/hooks/useAdmin';
import { useRuns } from '@/hooks/useRuns';
import { useWorkflows } from '@/hooks/useWorkflows';
import { useMultipleChartData } from '@/hooks/useChartData';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  PlusCircle, Play, Pause, Edit2, Loader2, Calendar, Activity, History,
  BarChart2, CheckCircle2, AlertTriangle, XCircle, Server, Globe,
  Database, Cloud, Upload, ArrowRight, ArrowLeft, Search, Clock,
  ChevronDown, ChevronRight, TrendingUp, TrendingDown, Zap,
  RefreshCw, StopCircle, ChevronUp, Layers, Timer, Sigma,
  FlameKindling, ArrowUpRight, Trash2,
} from 'lucide-react';
import type { SourceType, ReconciliationRun } from '@/types/types';
import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Static data ─────────────────────────────────────────────────────────────

const TYPE_META: Record<SourceType, { label: string; icon: React.ComponentType<{ className?: string }>; color: string; bg: string }> = {
  sftp:        { label: 'SFTP',   icon: Server,   color: 'text-blue-400',    bg: 'bg-blue-400/10' },
  ftp:         { label: 'FTP',    icon: Server,   color: 'text-indigo-400',  bg: 'bg-indigo-400/10' },
  api:         { label: 'API',    icon: Globe,    color: 'text-purple-400',  bg: 'bg-purple-400/10' },
  database:    { label: 'DB',     icon: Database, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  s3:          { label: 'S3',     icon: Cloud,    color: 'text-amber-400',   bg: 'bg-amber-400/10' },
  file_upload: { label: 'Upload', icon: Upload,   color: 'text-pink-400',    bg: 'bg-pink-400/10' },
};

const runQueue = [
  { id: 'q-1', name: 'End-of-day EUR Ledger',  scheduled: '2026-05-23T18:00:00Z', status: 'running',          priority: 'high',   progress: 47, currency: 'EUR', sourceA: 'ERP Finance',       sourceB: 'SWIFT MT940',    estimatedEnd: '2026-05-23T18:09:00Z' },
  { id: 'q-2', name: 'Intraday USD Nostro',    scheduled: '2026-05-23T19:00:00Z', status: 'queued',           priority: 'high',   progress: 0,  currency: 'USD', sourceA: 'Core Banking',      sourceB: 'Nostro MT940',   estimatedEnd: '2026-05-23T19:08:00Z' },
  { id: 'q-3', name: 'CHF Correspondent',      scheduled: '2026-05-23T19:30:00Z', status: 'pending_approval', priority: 'medium', progress: 0,  currency: 'CHF', sourceA: 'Payment Gateway',   sourceB: 'SNB Correspondent', estimatedEnd: '2026-05-23T19:35:00Z' },
  { id: 'q-4', name: 'GBP Weekly Batch',       scheduled: '2026-05-24T02:00:00Z', status: 'queued',           priority: 'low',    progress: 0,  currency: 'GBP', sourceA: 'Treasury System',   sourceB: 'HSBC Nostro',    estimatedEnd: '2026-05-24T02:22:00Z' },
  { id: 'q-5', name: 'SGD Settlement Check',   scheduled: '2026-05-24T07:00:00Z', status: 'queued',           priority: 'medium', progress: 0,  currency: 'SGD', sourceA: 'Core Banking',      sourceB: 'DBS Nostro',     estimatedEnd: '2026-05-24T07:15:00Z' },
];

const scheduleHistory: Record<string, { date: string; matchRate: number; status: string; duration: string }[]> = {
  'bs-001': [
    { date: '2026-05-22', matchRate: 97.4, status: 'completed', duration: '4m 12s' },
    { date: '2026-05-21', matchRate: 96.8, status: 'completed', duration: '4m 05s' },
    { date: '2026-05-20', matchRate: 98.1, status: 'completed', duration: '3m 58s' },
    { date: '2026-05-19', matchRate: 95.2, status: 'completed', duration: '4m 44s' },
    { date: '2026-05-18', matchRate: 93.5, status: 'failed',    duration: '1m 12s' },
  ],
  'bs-002': [
    { date: '2026-05-23', matchRate: 89.2, status: 'completed', duration: '7m 30s' },
    { date: '2026-05-22', matchRate: 91.4, status: 'completed', duration: '7m 18s' },
    { date: '2026-05-21', matchRate: 90.7, status: 'completed', duration: '7m 55s' },
    { date: '2026-05-20', matchRate: 88.9, status: 'completed', duration: '8m 02s' },
    { date: '2026-05-19', matchRate: 92.1, status: 'completed', duration: '6m 48s' },
  ],
  'bs-003': [
    { date: '2026-05-17', matchRate: 98.7, status: 'completed', duration: '72m 00s' },
    { date: '2026-05-10', matchRate: 97.9, status: 'completed', duration: '68m 15s' },
    { date: '2026-05-03', matchRate: 99.1, status: 'completed', duration: '65m 40s' },
  ],
  'bs-004': [
    { date: '2026-05-22', matchRate: 0,    status: 'paused',    duration: '—' },
    { date: '2026-05-21', matchRate: 97.1, status: 'completed', duration: '9m 12s' },
    { date: '2026-05-20', matchRate: 96.4, status: 'completed', duration: '8m 50s' },
  ],
};

type CronPreset = 'hourly' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'custom';
const CRON_PRESETS: { value: CronPreset; label: string; description: string; expr: string }[] = [
  { value: 'hourly',   label: 'Every hour',       description: 'Top of every hour',        expr: '0 * * * *'   },
  { value: 'daily',    label: 'Daily at 6 AM',    description: 'Every day 06:00 UTC',      expr: '0 6 * * *'   },
  { value: 'weekdays', label: 'Weekdays 6 AM',    description: 'Mon–Fri 06:00 UTC',        expr: '0 6 * * 1-5' },
  { value: 'weekly',   label: 'Weekly (Mon)',      description: 'Every Monday 06:00 UTC',   expr: '0 6 * * 1'   },
  { value: 'monthly',  label: 'Monthly (1st)',     description: 'First of month 06:00 UTC', expr: '0 6 1 * *'   },
  { value: 'custom',   label: 'Custom expression', description: 'Enter custom CRON',        expr: ''            },
];

// ─── Small helpers ────────────────────────────────────────────────────────────

function fmtVariance(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function fmtDuration(createdAt: string, completedAt?: string) {
  if (!completedAt) return '—';
  const ms = new Date(completedAt).getTime() - new Date(createdAt).getTime();
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  completed:        { label: 'Completed',        color: 'text-emerald-400',      bg: 'bg-emerald-400/10',      dot: 'bg-emerald-400' },
  running:          { label: 'Running',           color: 'text-blue-400',         bg: 'bg-blue-400/10',         dot: 'bg-blue-400' },
  failed:           { label: 'Failed',            color: 'text-destructive',      bg: 'bg-destructive/10',      dot: 'bg-destructive' },
  pending:          { label: 'Pending',           color: 'text-muted-foreground', bg: 'bg-muted',               dot: 'bg-muted-foreground' },
  queued:           { label: 'Queued',            color: 'text-blue-400',         bg: 'bg-blue-400/10',         dot: 'bg-blue-400' },
  pending_approval: { label: 'Pending Approval',  color: 'text-amber-400',        bg: 'bg-amber-400/10',        dot: 'bg-amber-400' },
  active:           { label: 'Active',            color: 'text-emerald-400',      bg: 'bg-emerald-400/10',      dot: 'bg-emerald-400' },
  paused:           { label: 'Paused',            color: 'text-muted-foreground', bg: 'bg-muted',               dot: 'bg-muted-foreground' },
};

const PRIORITY_CFG: Record<string, { color: string; bg: string }> = {
  high:   { color: 'text-destructive',      bg: 'bg-destructive/10' },
  medium: { color: 'text-amber-400',        bg: 'bg-amber-400/10' },
  low:    { color: 'text-muted-foreground', bg: 'bg-muted' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.pending;
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full', cfg.bg, cfg.color)}>
      <span className={cn('w-1.5 h-1.5 rounded-full', cfg.dot)} />
      {cfg.label}
    </span>
  );
}

function MatchRateBar({ rate }: { rate: number }) {
  const color = rate >= 97 ? 'bg-emerald-400' : rate >= 92 ? 'bg-amber-400' : 'bg-destructive';
  const text  = rate >= 97 ? 'text-emerald-400' : rate >= 92 ? 'text-amber-400' : 'text-destructive';
  return (
    <div className="flex items-center gap-2 min-w-[90px]">
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full', color)} style={{ width: `${rate}%` }} />
      </div>
      <span className={cn('text-xs font-semibold tabular-nums w-10 text-right', text)}>{rate > 0 ? `${rate}%` : '—'}</span>
    </div>
  );
}

function KpiCard({ label, value, sub, icon: Icon, colorClass, trend }:
  { label: string; value: string | number; sub?: string; icon: React.FC<{ className?: string }>; colorClass: string; trend?: 'up' | 'down' | null }) {
  return (
    <Card className="h-full">
      <CardContent className="p-4 flex items-start gap-3">
        <div className={cn('p-2.5 rounded-lg shrink-0', colorClass)}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-muted-foreground">{label}</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <p className="text-xl font-bold text-foreground tabular-nums leading-none">{value}</p>
            {trend === 'up'   && <TrendingUp   className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
            {trend === 'down' && <TrendingDown  className="w-3.5 h-3.5 text-destructive shrink-0" />}
          </div>
          {sub && <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── CronBuilder ──────────────────────────────────────────────────────────────

function CronBuilder({ preset, onPresetChange, expr, onExprChange, time, onTimeChange }:
  { preset: CronPreset; onPresetChange: (p: CronPreset) => void; expr: string; onExprChange: (e: string) => void; time: string; onTimeChange: (t: string) => void }) {
  const selected = CRON_PRESETS.find(p => p.value === preset)!;
  const displayExpr = preset === 'custom' ? expr : selected.expr.replace('0 6', `0 ${time.split(':')[0]}`);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {CRON_PRESETS.map(p => (
          <button key={p.value} type="button" onClick={() => onPresetChange(p.value)}
            className={cn('p-2.5 rounded-lg border text-left transition-all', preset === p.value ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/20')}>
            <p className={cn('text-xs font-medium', preset === p.value ? 'text-primary' : 'text-foreground')}>{p.label}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{p.description}</p>
          </button>
        ))}
      </div>
      {preset !== 'custom' && preset !== 'hourly' && (
        <div className="flex items-center gap-3">
          <Label className="text-xs w-24 shrink-0">Run time (UTC)</Label>
          <Input type="time" value={time} onChange={e => onTimeChange(e.target.value)} className="h-8 text-xs w-36" />
        </div>
      )}
      {preset === 'custom' && (
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">CRON Expression</Label>
          <Input value={expr} onChange={e => onExprChange(e.target.value)} placeholder="0 6 * * 1-5" className="h-8 text-xs font-mono" />
          <p className="text-[11px] text-muted-foreground">Format: minute hour day month weekday</p>
        </div>
      )}
      <div className="flex items-center gap-2 p-2.5 bg-muted/30 rounded-lg">
        <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <code className="text-xs font-mono text-foreground">{displayExpr || expr}</code>
      </div>
    </div>
  );
}

// ─── Wizard ───────────────────────────────────────────────────────────────────

const SCHED_STEPS = [{ id: 1, label: 'Sources' }, { id: 2, label: 'Schedule' }, { id: 3, label: 'Alerts' }, { id: 4, label: 'Review' }];

function WizardBar({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-0 mb-5">
      {SCHED_STEPS.map((s, i) => {
        const done = s.id < current; const active = s.id === current;
        return (
          <div key={s.id} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div className={cn('w-7 h-7 rounded-full flex items-center justify-center border-2 text-[11px] font-bold transition-all',
                done ? 'bg-primary border-primary text-primary-foreground' : active ? 'bg-primary/10 border-primary text-primary' : 'bg-muted/30 border-border text-muted-foreground')}>
                {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : s.id}
              </div>
              <span className={cn('text-[10px] font-medium', active ? 'text-primary' : done ? 'text-foreground' : 'text-muted-foreground')}>{s.label}</span>
            </div>
            {i < SCHED_STEPS.length - 1 && <div className={cn('flex-1 h-px mx-2 mt-[-10px]', done ? 'bg-primary' : 'bg-border')} />}
          </div>
        );
      })}
    </div>
  );
}

function MiniSourcePicker({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [q, setQ] = useState('');
  const profiles = useMemo(() => mockSourceProfiles.filter(p => p.active && p.name.toLowerCase().includes(q.toLowerCase())), [q]);
  const selected = mockSourceProfiles.find(p => p.id === value);
  const meta = selected ? TYPE_META[selected.type] : null;
  const Icon = meta ? meta.icon : null;
  return (
    <div className="space-y-2">
      <Label className="text-xs font-medium">{label} <span className="text-destructive">*</span></Label>
      {selected && meta && Icon && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg border border-primary/30 bg-primary/5">
          <Icon className={cn('w-3.5 h-3.5 shrink-0', meta.color)} />
          <span className="text-xs font-medium text-foreground truncate flex-1">{selected.name}</span>
          <Badge variant="secondary" className={cn('text-[10px] shrink-0', meta.color, meta.bg)}>{meta.label}</Badge>
          <button className="text-muted-foreground hover:text-foreground text-xs ml-1" onClick={() => onChange('')}>×</button>
        </div>
      )}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
        <Input className="pl-7 h-7 text-xs" placeholder="Search profiles…" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <div className="space-y-1 max-h-40 overflow-y-auto">
        {profiles.map(p => {
          const m = TYPE_META[p.type]; const I = m.icon;
          return (
            <button key={p.id} type="button" onClick={() => { onChange(p.id); setQ(''); }}
              className={cn('flex items-center gap-2 w-full p-2 rounded-lg text-left transition-colors', p.id === value ? 'bg-primary/10 border border-primary/30' : 'hover:bg-muted/30')}>
              <I className={cn('w-3.5 h-3.5 shrink-0', m.color)} />
              <span className="text-xs text-foreground truncate flex-1">{p.name}</span>
              <span className={cn('text-[10px] shrink-0', m.color)}>{m.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ScheduleWizard({ onClose, onSave }: { onClose: () => void; onSave: (name: string) => void }) {
  const [step, setStep] = useState(1);
  const [refId, setRefId] = useState('sp-01');
  const [amtId, setAmtId] = useState('sp-02');
  const [scheduleName, setScheduleName] = useState('');
  const [cronPreset, setCronPreset] = useState<CronPreset>('daily');
  const [cronExpr, setCronExpr] = useState('');
  const [cronTime, setCronTime] = useState('06:00');
  const [snapshotMode, setSnapshotMode] = useState<'live' | 'cached'>('live');
  const [driftAlert, setDriftAlert] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyWebhook, setNotifyWebhook] = useState('');
  const canNext = (s: number) => { if (s === 1) return !!refId && !!amtId && refId !== amtId; if (s === 2) return !!scheduleName.trim(); return true; };
  return (
    <div className="space-y-4">
      <WizardBar current={step} />
      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <MiniSourcePicker value={refId} onChange={setRefId} label="Reference Source (A)" />
          <MiniSourcePicker value={amtId} onChange={setAmtId} label="Amount Source (B)" />
          {refId && amtId && refId === amtId && (
            <div className="sm:col-span-2 flex items-center gap-2 p-2.5 bg-destructive/10 border border-destructive/20 rounded-lg">
              <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0" />
              <p className="text-xs text-destructive">Sources must be different</p>
            </div>
          )}
        </div>
      )}
      {step === 2 && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Schedule Name <span className="text-destructive">*</span></Label>
            <Input value={scheduleName} onChange={e => setScheduleName(e.target.value)} placeholder="e.g. Daily USD Reconciliation" className="h-8 text-xs" />
          </div>
          <Separator />
          <div className="space-y-2">
            <Label className="text-xs font-medium">CRON Schedule</Label>
            <CronBuilder preset={cronPreset} onPresetChange={setCronPreset} expr={cronExpr} onExprChange={setCronExpr} time={cronTime} onTimeChange={setCronTime} />
          </div>
          <Separator />
          <div className="space-y-2">
            <Label className="text-xs font-medium">Source Data Fetch</Label>
            <div className="grid grid-cols-2 gap-2">
              {[{ value: 'live', label: 'Fetch live at run time', desc: 'Always fetch fresh data from source' }, { value: 'cached', label: 'Use last profile snapshot', desc: 'Reuse data from most recent profile run' }].map(opt => (
                <button key={opt.value} type="button" onClick={() => setSnapshotMode(opt.value as 'live' | 'cached')}
                  className={cn('p-2.5 rounded-xl border text-left', snapshotMode === opt.value ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/20')}>
                  <p className={cn('text-xs font-medium', snapshotMode === opt.value ? 'text-primary' : 'text-foreground')}>{opt.label}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {step === 3 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
            <div>
              <p className="text-xs font-medium text-foreground">Schema Drift Alert</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Warn before running if source schema changed</p>
            </div>
            <Switch checked={driftAlert} onCheckedChange={setDriftAlert} />
          </div>
          {driftAlert && (
            <div className="flex items-center gap-2 p-2.5 bg-amber-400/10 border border-amber-400/20 rounded-lg">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <p className="text-[11px] text-amber-400">Run will pause for review if drift is detected</p>
            </div>
          )}
          <Separator />
          <div className="space-y-3">
            <Label className="text-xs font-medium">Notifications</Label>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Email address</Label>
              <Input value={notifyEmail} onChange={e => setNotifyEmail(e.target.value)} type="email" placeholder="ops@acme.com" className="h-8 text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Webhook URL (POST on completion)</Label>
              <Input value={notifyWebhook} onChange={e => setNotifyWebhook(e.target.value)} placeholder="https://hooks.slack.com/…" className="h-8 text-xs font-mono" />
            </div>
          </div>
        </div>
      )}
      {step === 4 && (
        <div className="space-y-2">
          {[
            { label: 'Schedule Name', value: scheduleName },
            { label: 'Reference',     value: mockSourceProfiles.find(p => p.id === refId)?.name ?? refId },
            { label: 'Amount',        value: mockSourceProfiles.find(p => p.id === amtId)?.name ?? amtId },
            { label: 'CRON',          value: CRON_PRESETS.find(p => p.value === cronPreset)?.expr.replace('0 6', `0 ${cronTime.split(':')[0]}`) ?? cronExpr },
            { label: 'Data Fetch',    value: snapshotMode === 'live' ? 'Live' : 'Cached snapshot' },
            { label: 'Drift Alert',   value: driftAlert ? 'Enabled' : 'Disabled' },
            { label: 'Email',         value: notifyEmail || 'None' },
          ].map(({ label, value }) => (
            <div key={label} className="flex gap-3 py-1.5 border-b border-border/50">
              <span className="text-xs text-muted-foreground w-28 shrink-0">{label}</span>
              <span className="text-xs font-medium text-foreground font-mono">{value}</span>
            </div>
          ))}
          <div className="flex items-center gap-2 p-2.5 bg-emerald-400/10 border border-emerald-400/30 rounded-lg mt-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <p className="text-xs text-foreground">Ready to save schedule</p>
          </div>
        </div>
      )}
      <div className="flex items-center justify-between pt-3 border-t border-border">
        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={step === 1 ? onClose : () => setStep(s => s - 1)}>
          <ArrowLeft className="w-3 h-3 mr-1" />{step === 1 ? 'Cancel' : 'Back'}
        </Button>
        {step < 4
          ? <Button size="sm" className="h-7 text-xs" disabled={!canNext(step)} onClick={() => setStep(s => s + 1)}>Continue <ArrowRight className="w-3 h-3 ml-1" /></Button>
          : <Button size="sm" className="h-7 text-xs" onClick={() => onSave(scheduleName || 'New Schedule')}><CheckCircle2 className="w-3 h-3 mr-1" />Save Schedule</Button>
        }
      </div>
    </div>
  );
}

// ─── Run History Row ──────────────────────────────────────────────────────────

function RunHistoryRow({ run }: { run: ReconciliationRun }) {
  const [expanded, setExpanded] = useState(false);
  const duration = fmtDuration(run.createdAt, run.completedAt);
  return (
    <>
      <tr
        className={cn('border-b border-border/50 cursor-pointer transition-colors hover:bg-muted/20', expanded && 'bg-muted/10')}
        onClick={() => setExpanded(e => !e)}
      >
        <td className="py-3 px-4 whitespace-nowrap">
          <div className="flex items-center gap-2">
            {expanded ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
            <span className="text-sm font-medium text-foreground">{run.name}</span>
          </div>
        </td>
        <td className="py-3 px-4 whitespace-nowrap">
          <Badge variant="outline" className="text-[10px] font-mono">{run.currency}</Badge>
        </td>
        <td className="py-3 px-4 whitespace-nowrap"><StatusBadge status={run.status} /></td>
        <td className="py-3 px-4 whitespace-nowrap">
          {run.progress !== undefined && run.status === 'running'
            ? <div className="flex items-center gap-2 w-28"><Progress value={run.progress} className="h-1.5 flex-1" /><span className="text-xs tabular-nums text-muted-foreground">{run.progress}%</span></div>
            : <MatchRateBar rate={run.matchRate} />}
        </td>
        <td className="py-3 px-4 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{run.totalTransactions > 0 ? run.totalTransactions.toLocaleString() : '—'}</td>
        <td className="py-3 px-4 whitespace-nowrap">
          {run.exceptions > 0
            ? <span className="text-xs text-amber-400 font-medium">{run.exceptions}</span>
            : <span className="text-xs text-muted-foreground">—</span>}
        </td>
        <td className="py-3 px-4 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{duration}</td>
        <td className="py-3 px-4 whitespace-nowrap text-xs text-muted-foreground">{new Date(run.createdAt).toLocaleString()}</td>
        <td className="py-3 px-4 whitespace-nowrap">
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); toast.info(`Viewing run: ${run.name}`); }}><ArrowUpRight className="w-3.5 h-3.5" /></Button>
            {run.status === 'failed' && <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={e => { e.stopPropagation(); toast.info('Retrying…'); }}><RefreshCw className="w-3.5 h-3.5" /></Button>}
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-muted/5 border-b border-border">
          <td colSpan={9} className="px-8 py-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              {[
                { label: 'Matched',   value: run.matched.toLocaleString(),   color: 'text-emerald-400' },
                { label: 'Unmatched', value: run.unmatched.toLocaleString(), color: 'text-destructive' },
                { label: 'Suspense',  value: run.suspense.toLocaleString(),  color: 'text-amber-400' },
                { label: 'Variance',  value: run.variance > 0 ? `${run.currency} ${fmtVariance(run.variance)}` : '—', color: run.variance > 0 ? 'text-destructive' : 'text-emerald-400' },
              ].map(m => (
                <div key={m.label} className="bg-background border border-border rounded-lg p-3">
                  <p className="text-[11px] text-muted-foreground">{m.label}</p>
                  <p className={cn('text-base font-bold tabular-nums mt-0.5', m.color)}>{m.value}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span><span className="font-medium text-foreground">Strategy:</span> {run.strategy}</span>
              <span><span className="font-medium text-foreground">Sources:</span> {run.sourceA} → {run.sourceB}</span>
              <span><span className="font-medium text-foreground">By:</span> {run.createdBy}</span>
              {run.tags && run.tags.map(t => <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>)}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

// ─── Schedule Row ─────────────────────────────────────────────────────────────

function ScheduleRow({ schedule, onToggle, onRunNow }: {
  schedule: any;
  onToggle: () => void;
  onRunNow: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const history = scheduleHistory[schedule.id] ?? [];
  const avgMatch = history.length ? Math.round(history.filter(h => h.matchRate > 0).reduce((s, h) => s + h.matchRate, 0) / history.filter(h => h.matchRate > 0).length * 10) / 10 : 0;
  const statusCfg = STATUS_CFG[schedule.status] ?? STATUS_CFG.paused;
  return (
    <>
      <tr
        className={cn('border-b border-border/50 cursor-pointer hover:bg-muted/20 transition-colors', expanded && 'bg-muted/10')}
        onClick={() => setExpanded(e => !e)}
      >
        <td className="py-3 px-4 whitespace-nowrap">
          <div className="flex items-center gap-2">
            {expanded ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
            <div>
              <p className="text-sm font-medium text-foreground">{schedule.name}</p>
              <code className="text-[10px] text-muted-foreground font-mono">{schedule.cron}</code>
            </div>
          </div>
        </td>
        <td className="py-3 px-4 whitespace-nowrap">
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <span className="truncate max-w-[90px]">{schedule.sourceA}</span>
            <ArrowRight className="w-3 h-3 shrink-0" />
            <span className="truncate max-w-[90px]">{schedule.sourceB}</span>
          </div>
        </td>
        <td className="py-3 px-4 whitespace-nowrap">
          <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full', statusCfg.bg, statusCfg.color)}>
            <span className={cn('w-1.5 h-1.5 rounded-full', statusCfg.dot)} />{statusCfg.label}
          </span>
        </td>
        <td className="py-3 px-4 whitespace-nowrap text-xs text-muted-foreground">
          {schedule.nextRun && schedule.nextRun !== '—' ? new Date(schedule.nextRun).toLocaleString() : '—'}
        </td>
        <td className="py-3 px-4 whitespace-nowrap text-xs text-muted-foreground">
          {schedule.lastRun ? new Date(schedule.lastRun).toLocaleString() : '—'}
        </td>
        <td className="py-3 px-4 whitespace-nowrap">
          {avgMatch > 0 ? <MatchRateBar rate={avgMatch} /> : <span className="text-xs text-muted-foreground">—</span>}
        </td>
        <td className="py-3 px-4 whitespace-nowrap">
          <div className="flex gap-1" onClick={e => e.stopPropagation()}>
            <Button variant="ghost" size="icon" className="h-7 w-7" title="Run now" onClick={onRunNow}><Zap className="w-3.5 h-3.5" /></Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" title={schedule.active ? 'Pause' : 'Resume'} onClick={onToggle}>
              {schedule.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" title="Edit" onClick={() => toast.info('Edit schedule')}><Edit2 className="w-3.5 h-3.5" /></Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" title="Delete" onClick={() => toast.error(`Deleted "${schedule.name}"`)}><Trash2 className="w-3.5 h-3.5" /></Button>
          </div>
        </td>
      </tr>
      {expanded && history.length > 0 && (
        <tr className="bg-muted/5 border-b border-border">
          <td colSpan={7} className="px-8 py-3">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Recent Executions</p>
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-max">
                <thead>
                  <tr>
                    {['Date', 'Match Rate', 'Duration', 'Status'].map(h => (
                      <th key={h} className="text-left text-[10px] font-semibold uppercase text-muted-foreground tracking-wide pb-1.5 pr-6 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.map((h, i) => {
                    const sc = STATUS_CFG[h.status] ?? STATUS_CFG.paused;
                    return (
                      <tr key={i} className="border-t border-border/30">
                        <td className="py-1.5 pr-6 text-xs text-muted-foreground whitespace-nowrap">{h.date}</td>
                        <td className="py-1.5 pr-6 whitespace-nowrap"><MatchRateBar rate={h.matchRate} /></td>
                        <td className="py-1.5 pr-6 text-xs text-muted-foreground whitespace-nowrap font-mono">{h.duration}</td>
                        <td className="py-1.5 pr-6 whitespace-nowrap">
                          <span className={cn('text-[11px] font-medium', sc.color)}>{sc.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

// ─── Queue Item ───────────────────────────────────────────────────────────────

function QueueItem({ item, onCancel, onPromote }: {
  item: typeof runQueue[0]; onCancel: () => void; onPromote: () => void;
}) {
  const sc = STATUS_CFG[item.status] ?? STATUS_CFG.queued;
  const pc = PRIORITY_CFG[item.priority] ?? PRIORITY_CFG.low;
  const isRunning = item.status === 'running';
  return (
    <div className={cn('flex items-center gap-4 p-4 border border-border rounded-lg transition-colors', isRunning && 'border-blue-400/30 bg-blue-400/5')}>
      <div className="shrink-0">
        {isRunning
          ? <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
          : <Clock className="w-5 h-5 text-muted-foreground" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-medium text-foreground">{item.name}</p>
          <Badge variant="outline" className="text-[10px] font-mono">{item.currency}</Badge>
          <span className={cn('text-[10px] font-medium px-1.5 py-0.5 rounded', pc.bg, pc.color)}>{item.priority}</span>
        </div>
        <div className="flex items-center gap-3 mt-1 flex-wrap">
          <span className="text-xs text-muted-foreground">{item.sourceA} → {item.sourceB}</span>
          <span className="text-xs text-muted-foreground">Scheduled: {new Date(item.scheduled).toLocaleTimeString()}</span>
          <span className="text-xs text-muted-foreground">ETA: {new Date(item.estimatedEnd).toLocaleTimeString()}</span>
        </div>
        {isRunning && (
          <div className="mt-2 flex items-center gap-2">
            <Progress value={item.progress} className="h-1.5 flex-1 max-w-xs" />
            <span className="text-xs text-blue-400 tabular-nums font-medium">{item.progress}%</span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <span className={cn('text-[11px] font-medium px-2 py-0.5 rounded-full', sc.bg, sc.color)}>{sc.label}</span>
        {item.status === 'queued' && (
          <Button variant="ghost" size="icon" className="h-7 w-7 ml-1" title="Promote to top" onClick={onPromote}><ChevronUp className="w-3.5 h-3.5" /></Button>
        )}
        {item.status !== 'running' && (
          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" title="Cancel" onClick={onCancel}><StopCircle className="w-3.5 h-3.5" /></Button>
        )}
        {item.status === 'pending_approval' && (
          <Button size="sm" className="h-7 text-xs ml-1" onClick={() => toast.success('Run approved and queued')}>Approve</Button>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function BatchRunsPage() {
  const { data: mockBatchSchedules } = useBatchSchedules();
  const { data: mockRuns }           = useRuns();
  const { data: mockWorkflowTemplates } = useWorkflows();
  const { data: charts } = useMultipleChartData([
    'match_rate_trend','exception_trend','variance_trend','currency_exposure',
  ]);
  const matchRateTrendData   = (charts?.match_rate_trend   ?? []) as any[];
  const exceptionTrendData   = (charts?.exception_trend    ?? []) as any[];
  const varianceTrendData    = (charts?.variance_trend     ?? []) as any[];
  const currencyExposureData = (charts?.currency_exposure  ?? []) as any[];
  const [exportOpen, setExportOpen] = useState(false);

  const [schedules, setSchedules] = useState<any[]>([]);
  if (schedules.length === 0 && mockBatchSchedules.length > 0) setSchedules(mockBatchSchedules);
  const [queue, setQueue] = useState(runQueue);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [noWorkflowModal, setNoWorkflowModal] = useState(false);

  // Guard: show modal if no active workflow when opening the schedule wizard
  const openScheduleWizard = () => {
    const hasActiveWorkflow = mockWorkflowTemplates.some(t => t.active);
    if (!hasActiveWorkflow) { setNoWorkflowModal(true); return; }
    setWizardOpen(true);
  };
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatus, setHistoryStatus] = useState('all');
  const [historyCurrency, setHistoryCurrency] = useState('all');
  const [activeTab, setActiveTab] = useState('overview');

  const handleSaveSchedule = (name: string) => {
    setSchedules(prev => [{
      id: `sched-${Date.now()}`, name, cron: '0 6 * * *', active: true,
      status: 'active' as const, nextRun: new Date(Date.now() + 86400000).toISOString(),
      lastRun: '', sourceA: 'GL Ledger', sourceB: 'SWIFT MT940',
    }, ...prev]);
    setWizardOpen(false);
    toast.success(`Schedule "${name}" created`);
  };

  const filteredHistory = useMemo(() => {
    let runs = mockRuns;
    if (historyStatus !== 'all') runs = runs.filter(r => r.status === historyStatus);
    if (historyCurrency !== 'all') runs = runs.filter(r => r.currency === historyCurrency);
    if (historySearch) { const q = historySearch.toLowerCase(); runs = runs.filter(r => r.name.toLowerCase().includes(q) || r.sourceA.toLowerCase().includes(q) || r.sourceB.toLowerCase().includes(q)); }
    return runs;
  }, [historySearch, historyStatus, historyCurrency]);

  // KPI aggregates
  const completedRuns = mockRuns.filter(r => r.status === 'completed');
  const avgMatchRate = Math.round(completedRuns.reduce((s, r) => s + r.matchRate, 0) / completedRuns.length * 10) / 10;
  const totalExceptions = mockRuns.reduce((s, r) => s + r.exceptions, 0);
  const totalVariance = mockRuns.reduce((s, r) => s + r.variance, 0);
  const runningNow = mockRuns.filter(r => r.status === 'running').length;
  const todayRuns = mockRuns.filter(r => r.createdAt.startsWith('2026-05-23')).length;
  const failedRuns = mockRuns.filter(r => r.status === 'failed').length;
  const activeSchedules = schedules.filter(s => s.active).length;

  // Analytics: volume by day (from match rate trend dates)
  const runVolumeData = matchRateTrendData.map(d => ({
    date: d.date, runs: Math.floor(Math.random() * 4) + 2, rate: d.rate,
  }));

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Batch Runs"
          guideKey="batch_runs"
          description="Schedule, monitor, and analyse all reconciliation batch executions"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" className="h-8 hidden md:flex" onClick={() => toast.info('Refreshing…')}>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Refresh
              </Button>
              <Button size="sm" className="h-8" onClick={openScheduleWizard}>
                <PlusCircle className="w-3.5 h-3.5 mr-1.5" />New Schedule
              </Button>
            </div>
          }
        >
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-muted/30 border border-border mb-5">
              <TabsTrigger value="overview"   className="gap-1.5"><Layers      className="w-3.5 h-3.5" />Overview</TabsTrigger>
              <TabsTrigger value="schedules"  className="gap-1.5"><Calendar    className="w-3.5 h-3.5" />Schedules</TabsTrigger>
              <TabsTrigger value="queue"      className="gap-1.5"><FlameKindling className="w-3.5 h-3.5" />Run Queue
                <span className="ml-1 bg-blue-400/20 text-blue-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{queue.length}</span>
              </TabsTrigger>
              <TabsTrigger value="history"    className="gap-1.5"><History     className="w-3.5 h-3.5" />History</TabsTrigger>
              <TabsTrigger value="analytics"  className="gap-1.5"><BarChart2   className="w-3.5 h-3.5" />Analytics</TabsTrigger>
            </TabsList>

            {/* ──────────────────── OVERVIEW ──────────────────────────────── */}
            <TabsContent value="overview" className="mt-0 space-y-5">

              {/* KPI row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KpiCard label="Active Schedules"  value={activeSchedules}             icon={Calendar}    colorClass="bg-primary/10 text-primary"        sub={`of ${schedules.length} total`} />
                <KpiCard label="Avg Match Rate"    value={`${avgMatchRate}%`}          icon={TrendingUp}  colorClass="bg-emerald-400/10 text-emerald-400" trend="up" sub="completed runs" />
                <KpiCard label="Open Exceptions"   value={totalExceptions}             icon={AlertTriangle} colorClass="bg-amber-400/10 text-amber-400"  trend="down" sub="across all runs" />
                <KpiCard label="Total Variance"    value={`$${fmtVariance(totalVariance)}`} icon={Sigma} colorClass="bg-destructive/10 text-destructive" sub="unresolved exposure" />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KpiCard label="Running Now"   value={runningNow}  icon={Loader2}     colorClass="bg-blue-400/10 text-blue-400"         sub="live executions" />
                <KpiCard label="Runs Today"    value={todayRuns}   icon={Timer}       colorClass="bg-primary/10 text-primary"           sub="since 00:00 UTC" />
                <KpiCard label="Failed"        value={failedRuns}  icon={XCircle}     colorClass="bg-destructive/10 text-destructive"   sub="require review" />
                <KpiCard label="Queue Depth"   value={queue.length} icon={Layers}     colorClass="bg-amber-400/10 text-amber-400"       sub="items pending" />
              </div>

              {/* Charts row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance">Match Rate — Last 8 Days</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-44 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={matchRateTrendData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <defs>
                            <linearGradient id="mrGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis domain={[88, 100]} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={32} tickFormatter={v => `${v}%`} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}%`, 'Match Rate']} />
                          <Area type="monotone" dataKey="rate" stroke="hsl(var(--primary))" fill="url(#mrGrad)" strokeWidth={2} dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance">Exceptions — Open vs. Resolved</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-44 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={exceptionTrendData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={24} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                          <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8, fontSize: 11 }} />
                          <Bar dataKey="exceptions" name="Opened"   fill="#f59e0b" radius={[0, 0, 0, 0]} stackId="a" />
                          <Bar dataKey="resolved"   name="Resolved" fill="#34d399" radius={[3, 3, 0, 0]} stackId="a" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Running now + live queue preview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance">Currently Running</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {mockRuns.filter(r => r.status === 'running').map(r => (
                      <div key={r.id} className="p-3 rounded-lg border border-blue-400/20 bg-blue-400/5">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm font-medium text-foreground">{r.name}</p>
                          <Badge variant="outline" className="text-[10px] font-mono">{r.currency}</Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <Progress value={r.progress ?? 0} className="h-1.5 flex-1" />
                          <span className="text-xs text-blue-400 tabular-nums font-medium shrink-0">{r.progress}%</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1.5">{r.sourceA} → {r.sourceB}</p>
                      </div>
                    ))}
                    {mockRuns.filter(r => r.status === 'running').length === 0 && (
                      <p className="text-sm text-muted-foreground py-4 text-center">No runs currently executing</p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm text-balance">Next in Queue</CardTitle>
                      <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setActiveTab('queue')}>View all <ChevronRight className="w-3 h-3 ml-1" /></Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {queue.slice(0, 4).map(q => {
                      const pc = PRIORITY_CFG[q.priority];
                      return (
                        <div key={q.id} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                          <span className={cn('text-[10px] font-medium px-1.5 py-0.5 rounded w-14 text-center shrink-0', pc.bg, pc.color)}>{q.priority}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-foreground truncate">{q.name}</p>
                            <p className="text-[10px] text-muted-foreground">{new Date(q.scheduled).toLocaleTimeString()}</p>
                          </div>
                          <StatusBadge status={q.status} />
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>

              {/* Recent runs mini table */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm text-balance">Recent Runs</CardTitle>
                    <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setActiveTab('history')}>Full history <ChevronRight className="w-3 h-3 ml-1" /></Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Run', 'CCY', 'Status', 'Match Rate', 'Exceptions', 'Duration'].map(h => (
                            <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase text-muted-foreground tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {mockRuns.slice(0, 5).map(r => (
                          <tr key={r.id} className="border-b border-border/50 hover:bg-muted/10 cursor-pointer" onClick={() => setActiveTab('history')}>
                            <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-foreground">{r.name}</td>
                            <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="text-[10px] font-mono">{r.currency}</Badge></td>
                            <td className="px-4 py-3 whitespace-nowrap"><StatusBadge status={r.status} /></td>
                            <td className="px-4 py-3 whitespace-nowrap"><MatchRateBar rate={r.matchRate} /></td>
                            <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{r.exceptions > 0 ? <span className="text-amber-400 font-medium">{r.exceptions}</span> : '—'}</td>
                            <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground font-mono">{fmtDuration(r.createdAt, r.completedAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ──────────────────── SCHEDULES ─────────────────────────────── */}
            <TabsContent value="schedules" className="mt-0">
              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Schedule / CRON', 'Sources', 'Status', 'Next Run', 'Last Run', 'Avg Match Rate', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase text-muted-foreground tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {schedules.map(s => (
                          <ScheduleRow
                            key={s.id}
                            schedule={s}
                            onToggle={() => {
                              setSchedules(ps => ps.map(p => p.id === s.id ? { ...p, active: !p.active, status: p.active ? 'paused' as const : 'active' as const } : p));
                              toast.info(`"${s.name}" ${s.active ? 'paused' : 'resumed'}`);
                            }}
                            onRunNow={() => toast.success(`"${s.name}" queued for immediate execution`)}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
              <p className="text-xs text-muted-foreground mt-2 px-1">Click any row to expand run history</p>
            </TabsContent>

            {/* ──────────────────── RUN QUEUE ─────────────────────────────── */}
            <TabsContent value="queue" className="mt-0 space-y-3">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm text-muted-foreground">{queue.length} items · ordered by priority then scheduled time</p>
                <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => toast.info('Queue refreshed')}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Refresh
                </Button>
              </div>
              {queue.map(item => (
                <QueueItem
                  key={item.id}
                  item={item}
                  onCancel={() => { setQueue(q => q.filter(x => x.id !== item.id)); toast.success(`"${item.name}" cancelled`); }}
                  onPromote={() => { setQueue(q => { const idx = q.findIndex(x => x.id === item.id); if (idx <= 0) return q; const n = [...q]; [n[0], n[idx]] = [n[idx], n[0]]; return n; }); toast.success(`"${item.name}" promoted to top`); }}
                />
              ))}
              {queue.length === 0 && (
                <div className="py-16 text-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-foreground">Queue is empty</p>
                  <p className="text-xs text-muted-foreground mt-1">All scheduled runs are up to date</p>
                </div>
              )}
            </TabsContent>

            {/* ──────────────────── HISTORY ───────────────────────────────── */}
            <TabsContent value="history" className="mt-0">
              {/* Filters */}
              <div className="flex flex-wrap gap-2 mb-4 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={historySearch} onChange={e => setHistorySearch(e.target.value)} placeholder="Search runs…" className="h-9 pl-8 text-sm w-52" />
                </div>
                <Select value={historyStatus} onValueChange={setHistoryStatus}>
                  <SelectTrigger className="h-9 w-36 text-sm">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="running">Running</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={historyCurrency} onValueChange={setHistoryCurrency}>
                  <SelectTrigger className="h-9 w-32 text-sm">
                    <SelectValue placeholder="Currency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All CCY</SelectItem>
                    {[...new Set(mockRuns.map(r => r.currency))].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <span className="ml-auto text-xs text-muted-foreground">{filteredHistory.length} of {mockRuns.length} runs</span>
              </div>
              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Run Name', 'CCY', 'Status', 'Match Rate / Progress', 'Transactions', 'Exceptions', 'Duration', 'Started', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase text-muted-foreground tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredHistory.map(r => <RunHistoryRow key={r.id} run={r} />)}
                        {filteredHistory.length === 0 && (
                          <tr><td colSpan={9} className="px-4 py-12 text-center text-sm text-muted-foreground">No runs match the current filters</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
              <p className="text-xs text-muted-foreground mt-2 px-1">Click any row to expand matched / unmatched breakdown</p>
            </TabsContent>

            {/* ──────────────────── ANALYTICS ─────────────────────────────── */}
            <TabsContent value="analytics" className="mt-0 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* Match rate + volume combo */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance">Match Rate Trend — 8 Day</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-52 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={matchRateTrendData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <defs>
                            <linearGradient id="mrGrad2" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis domain={[88, 100]} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={36} tickFormatter={v => `${v}%`} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}%`, 'Match Rate']} />
                          <Area type="monotone" dataKey="rate" name="Match Rate" stroke="hsl(var(--primary))" fill="url(#mrGrad2)" strokeWidth={2} dot={{ r: 3, fill: 'hsl(var(--primary))' }} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Variance trend */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance">Variance Exposure — 8 Day</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-52 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={varianceTrendData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <defs>
                            <linearGradient id="varGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="hsl(var(--destructive))" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis tickFormatter={v => `$${fmtVariance(v)}`} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={52} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`$${fmtVariance(v)}`, 'Variance']} />
                          <Area type="monotone" dataKey="variance" name="Variance" stroke="hsl(var(--destructive))" fill="url(#varGrad)" strokeWidth={2} dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Exception bar */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance">Exceptions — 8 Day</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-52 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={exceptionTrendData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={24} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                          <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8, fontSize: 11 }} />
                          <Bar dataKey="exceptions" name="Opened"   fill="#f59e0b" radius={[3, 3, 0, 0]} />
                          <Bar dataKey="resolved"   name="Resolved" fill="#34d399" radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Currency exposure */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance">Currency Exposure &amp; Pending</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-52 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={currencyExposureData} layout="vertical" margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                          <XAxis type="number" tickFormatter={v => fmtVariance(v)} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis type="category" dataKey="currency" tick={{ fontSize: 11 }} stroke="hsl(var(--border))" width={32} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [fmtVariance(v), '']} />
                          <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8, fontSize: 11 }} />
                          <Bar dataKey="matched" name="Matched" fill="hsl(var(--primary))"  radius={[0, 3, 3, 0]} stackId="a" />
                          <Bar dataKey="pending" name="Pending" fill="#f59e0b"               radius={[0, 3, 3, 0]} stackId="a" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Per-run financial table */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-balance">Per-Run Financial Summary</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Run', 'CCY', 'Transactions', 'Matched', 'Unmatched', 'Exceptions', 'Variance', 'Match Rate'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase text-muted-foreground tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {mockRuns.filter(r => r.status === 'completed').map(r => (
                          <tr key={r.id} className="border-b border-border/50 hover:bg-muted/10">
                            <td className="px-4 py-3 text-sm font-medium text-foreground whitespace-nowrap">{r.name}</td>
                            <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="text-[10px] font-mono">{r.currency}</Badge></td>
                            <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground whitespace-nowrap">{r.totalTransactions.toLocaleString()}</td>
                            <td className="px-4 py-3 text-xs tabular-nums text-emerald-400 font-medium whitespace-nowrap">{r.matched.toLocaleString()}</td>
                            <td className="px-4 py-3 text-xs tabular-nums text-destructive font-medium whitespace-nowrap">{r.unmatched.toLocaleString()}</td>
                            <td className="px-4 py-3 text-xs tabular-nums text-amber-400 font-medium whitespace-nowrap">{r.exceptions}</td>
                            <td className="px-4 py-3 text-xs tabular-nums text-destructive whitespace-nowrap">{r.variance > 0 ? `${r.currency} ${fmtVariance(r.variance)}` : '—'}</td>
                            <td className="px-4 py-3 whitespace-nowrap"><MatchRateBar rate={r.matchRate} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* New Schedule Dialog */}
          <Dialog open={wizardOpen} onOpenChange={o => !o && setWizardOpen(false)}>
            <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-sm flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />New Scheduled Run
                </DialogTitle>
              </DialogHeader>
              <ScheduleWizard onClose={() => setWizardOpen(false)} onSave={handleSaveSchedule} />
            </DialogContent>
          </Dialog>

          {/* No-workflow guard modal */}
          <NoWorkflowModal
            open={noWorkflowModal}
            onDismiss={() => setNoWorkflowModal(false)}
          />


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Batch Runs & History"
        description="Batch run history export"
        columns={[] as ExportColumn[]}
        rows={[] as ExportRow[]}
      />
        </>
      )}
    </AppLayout>
  );
}
