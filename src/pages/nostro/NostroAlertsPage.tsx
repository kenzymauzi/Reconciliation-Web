// @ts-nocheck
import { useState, useMemo } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
  alertsTrend14d,
  alertsCategoryTrend8w,
  alertsSLAByCategory,
} from '@/lib/mock-data';
import { useNostroAlerts } from '@/hooks/useNostro';
import { useUsers } from '@/hooks/useAdmin';
import {
  AlertTriangle, CheckCircle2, Clock, Search, Bell, TrendingUp, Users,
  ChevronRight, RefreshCw, FileText, Filter, ShieldAlert, Zap,
  ArrowUpDown, ChevronUp, ChevronDown, UserPlus, Activity, BarChart3,
  AlertCircle, Info,
} from 'lucide-react';
import { toast } from 'sonner';


import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  ReferenceLine,
} from 'recharts';
import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TOOLTIP_STYLE = {
  contentStyle: { background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 },
  labelStyle:   { fontWeight: 600, color: 'hsl(var(--foreground))', marginBottom: 4 },
};

const fmtAmt = (v: number, cur?: string) => {
  if (!v) return '—';
  const sym = cur === 'EUR' ? '€' : cur === 'GBP' ? '£' : cur === 'CHF' ? 'Fr' : cur === 'JPY' ? '¥' : cur === 'SGD' ? 'S$' : '$';
  if (Math.abs(v) >= 1_000_000) return `${sym}${(v / 1_000_000).toFixed(2)}M`;
  if (Math.abs(v) >= 1_000)     return `${sym}${(v / 1_000).toFixed(1)}K`;
  return `${sym}${v.toLocaleString()}`;
};

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1)  return `${Math.floor(diff / 60_000)}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

// Severity meta
const SEV_META = {
  critical: { cls: 'border-destructive/40 bg-destructive/10 text-destructive',                                textCls: 'text-destructive',          label: 'Critical', icon: AlertTriangle, cardBorder: 'border-destructive/30 bg-destructive/[0.02]' },
  warning:  { cls: 'border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]', textCls: 'text-[hsl(var(--warning))]', label: 'Warning',  icon: Clock,         cardBorder: 'border-[hsl(var(--warning))]/20' },
  info:     { cls: 'border-primary/30 bg-primary/10 text-primary',                                            textCls: 'text-primary',               label: 'Info',     icon: Info,          cardBorder: '' },
} as const;

const CAT_COLORS: Record<string, string> = {
  'Variance':         'hsl(var(--destructive))',
  'Feed Timeout':     '#d97706',
  'SLA Breach':       'hsl(217 91% 60%)',
  'Parse Error':      'hsl(var(--primary))',
  'Connectivity':     'hsl(160 84% 39%)',
  'Threshold Breach': '#7c3aed',
  'FX Deviation':     '#0891b2',
  'Compliance':       '#dc2626',
  'Duplicate':        '#9f1239',
  'Other':            'hsl(var(--muted-foreground))',
};

// Sort hook
type SortDir = 'asc' | 'desc';
function useSortState<T extends string>(initial: T) {
  const [key, setKey] = useState<T>(initial);
  const [dir, setDir] = useState<SortDir>('desc');
  const toggle = (k: T) => {
    if (k === key) setDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setKey(k); setDir('desc'); }
  };
  return { key, dir, toggle };
}

function SortBtn({ active, dir, onClick }: { active: boolean; dir: SortDir; onClick: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex items-center ml-0.5 hover:text-foreground transition-colors">
      {active
        ? (dir === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)
        : <ArrowUpDown className="w-2.5 h-2.5 opacity-40" />}
    </button>
  );
}

// ─── Alert Detail Dialog ──────────────────────────────────────────────────────

function AlertDetailDialog({
  alert, onClose, onUpdate,
}: {
  alert: NostroAlertExtended | null;
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<NostroAlertExtended>) => void;
}) {
  const { data: users = [] } = useUsers();
  const [assigneeId, setAssigneeId] = useState(alert?.assigneeId ?? '');
  const [notes,      setNotes]      = useState(alert?.notes      ?? '');

  if (!alert) return null;

  const sm   = SEV_META[alert.severity];
  const Icon = sm.icon;
  const analysts = users.filter(u => u.role === 'analyst');

  const handleSave = () => {
    const u = analysts.find(a => a.id === assigneeId);
    onUpdate(alert.id, { assigneeId, assigneeName: u?.name, notes });
    toast.success('Alert updated');
    onClose();
  };

  const handleEscalate = () => {
    onUpdate(alert.id, { escalated: true, status: 'acknowledged', acknowledgedAt: new Date().toISOString() });
    toast.warning('Alert escalated for senior review');
    onClose();
  };

  const handleAck = () => {
    onUpdate(alert.id, { status: 'acknowledged', acknowledgedAt: new Date().toISOString() });
    toast.info('Alert acknowledged');
    onClose();
  };

  return (
    <Dialog open={!!alert} onOpenChange={onClose}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance font-semibold flex items-center gap-2">
            <Icon className={cn('w-4 h-4 shrink-0', sm.textCls)} />{alert.title}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2 text-sm">
          <p className="text-muted-foreground text-pretty">{alert.description}</p>

          <div className="rounded-lg bg-muted/30 border border-border px-4 py-3 grid grid-cols-2 gap-x-6 gap-y-1.5">
            {[
              ['Severity',    <Badge key="sev" variant="outline" className={cn('text-[10px]', sm.cls)}>{sm.label}</Badge>],
              ['Status',      <span key="st" className="font-medium capitalize">{alert.status}</span>],
              ['Category',    alert.category ?? '—'],
              ['Account',     alert.nostroAccount ?? '—'],
              ['Currency',    alert.currency ?? '—'],
              ['Amount',      alert.amount ? fmtAmt(alert.amount, alert.currency) : '—'],
              ['SLA',         alert.slaHours ? `${alert.slaHours}h` : '—'],
              ['Elapsed',     alert.elapsedHours ? `${alert.elapsedHours}h` : '—'],
              ['Escalated',   alert.escalated ? <Badge key="esc" variant="destructive" className="text-[10px]">Yes</Badge> : 'No'],
              ['Raised',      timeAgo(alert.raisedAt ?? alert.createdAt)],
            ].map(([l, v]) => (
              <div key={String(l)} className="flex flex-col gap-0.5">
                <span className="text-[10px] text-muted-foreground uppercase tracking-wide">{l}</span>
                <span className="text-xs font-medium">{v}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-normal text-muted-foreground">Assign to analyst</label>
            <Select value={assigneeId} onValueChange={setAssigneeId}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="Select analyst…" />
              </SelectTrigger>
              <SelectContent>
                {analysts.map(a => (
                  <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-normal text-muted-foreground">Resolution notes</label>
            <Textarea className="h-20 resize-none text-sm" placeholder="Add notes…"
              value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
        </div>

        <DialogFooter className="gap-2 flex-wrap">
          <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
          {alert.status === 'open' && !alert.escalated && (
            <Button variant="secondary" size="sm"
              className="border-[hsl(var(--warning))]/40 text-[hsl(var(--warning))] hover:bg-[hsl(var(--warning))]/10"
              onClick={handleAck}>
              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />Acknowledge
            </Button>
          )}
          {!alert.escalated && (
            <Button variant="secondary" size="sm"
              className="border-destructive/30 text-destructive hover:bg-destructive/10"
              onClick={handleEscalate}>
              <TrendingUp className="w-3.5 h-3.5 mr-1.5" />Escalate
            </Button>
          )}
          <Button size="sm" onClick={handleSave}>
            <Users className="w-3.5 h-3.5 mr-1.5" />Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── SLA Progress Card ────────────────────────────────────────────────────────

function SLACard({ alert, onEscalate }: { alert: NostroAlertExtended; onEscalate: () => void }) {
  if (!alert.slaHours) return null;
  const pct      = Math.min(100, ((alert.elapsedHours ?? 0) / alert.slaHours) * 100);
  const remaining = Math.max(0, alert.slaHours - (alert.elapsedHours ?? 0));
  const breached  = (alert.elapsedHours ?? 0) >= alert.slaHours;
  const sm        = SEV_META[alert.severity];

  return (
    <Card className={cn(breached && 'border-destructive/40 bg-destructive/[0.02]')}>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className={cn('text-center shrink-0 w-14', breached ? 'text-destructive' : 'text-[hsl(var(--warning))]')}>
            <p className="text-xl font-bold tabular-nums">{breached ? '⚠' : `${remaining.toFixed(1)}h`}</p>
            <p className="text-[9px] uppercase tracking-wide font-medium">{breached ? 'BREACHED' : 'remaining'}</p>
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-semibold text-foreground">{alert.title}</p>
              {alert.escalated && <Badge variant="destructive" className="text-[10px]">Escalated</Badge>}
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
              <span><Badge variant="outline" className={cn('text-[10px]', sm.cls)}>{sm.label}</Badge></span>
              {alert.nostroAccount && <span>{alert.nostroAccount}</span>}
              {alert.amount ? <span className="font-medium">{fmtAmt(alert.amount, alert.currency)}</span> : null}
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>SLA: {alert.slaHours}h</span>
                <span>{alert.elapsedHours}h elapsed</span>
              </div>
              <Progress value={pct} className={cn('h-2',
                breached ? '[&>div]:bg-destructive' :
                pct > 70  ? '[&>div]:bg-[hsl(var(--warning))]' :
                '[&>div]:bg-primary')} />
            </div>
            <p className="text-[10px] text-muted-foreground">Raised {timeAgo(alert.raisedAt ?? alert.createdAt)}</p>
          </div>
          <Button size="sm" variant={breached ? 'destructive' : 'secondary'}
            className="shrink-0 h-8 text-xs"
            onClick={onEscalate}>
            {breached ? 'Escalate Now' : 'Assign'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NostroAlertsPage() {
  const { data: alertsFromApi } = useNostroAlerts();
  const { data: mockUsers }     = useUsers();
  const mockNostroAlertsExtended = alertsFromApi.map(a => ({
    ...a,
    nostroAccount: a.accountId,
    assignedTo: null,
  }));
  const [exportOpen, setExportOpen] = useState(false);

  const [alerts, setAlerts] = useState<NostroAlertExtended[]>(mockNostroAlertsExtended);
  const [tab,    setTab]    = useState('overview');
  const [detail, setDetail] = useState<NostroAlertExtended | null>(null);

  // Alerts tab filters
  const [search,      setSearch]      = useState('');
  const [sevFilter,   setSevFilter]   = useState('all');
  const [catFilter,   setCatFilter]   = useState('all');
  const [statFilter,  setStatFilter]  = useState('all');
  const sort = useSortState<'elapsedHours' | 'amount' | 'createdAt'>('createdAt');

  // ── Derived stats ─────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const active     = alerts.filter(a => a.status !== 'resolved');
    const critical   = active.filter(a => a.severity === 'critical').length;
    const warning    = active.filter(a => a.severity === 'warning').length;
    const info       = active.filter(a => a.severity === 'info').length;
    const escalated  = active.filter(a => a.escalated).length;
    const slaBreached= active.filter(a => a.slaHours && (a.elapsedHours ?? 0) >= a.slaHours).length;
    const unassigned = active.filter(a => !a.assigneeId).length;
    const resolved   = alerts.filter(a => a.status === 'resolved');
    const avgMTTR    = resolved.length > 0
      ? +(resolved.reduce((s, a) => s + (a.elapsedHours ?? 0), 0) / resolved.length).toFixed(1)
      : 0;
    const totalExposure = active.reduce((s, a) => s + (a.amount ?? 0), 0);
    return { total: active.length, critical, warning, info, escalated, slaBreached, unassigned, avgMTTR, totalExposure };
  }, [alerts]);

  // ── Alerts tab filtered/sorted ────────────────────────────────────────────
  const filteredAlerts = useMemo(() => {
    let rows = [...alerts];
    if (statFilter !== 'all')  rows = rows.filter(a => a.status   === statFilter);
    if (sevFilter  !== 'all')  rows = rows.filter(a => a.severity === sevFilter);
    if (catFilter  !== 'all')  rows = rows.filter(a => a.category === catFilter);
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(a =>
        a.title.toLowerCase().includes(q)        ||
        (a.description ?? '').toLowerCase().includes(q) ||
        (a.nostroAccount ?? '').toLowerCase().includes(q) ||
        (a.assigneeName  ?? '').toLowerCase().includes(q)
      );
    }
    rows.sort((a, b) => {
      let cmp = 0;
      if (sort.key === 'elapsedHours') cmp = (a.elapsedHours ?? 0) - (b.elapsedHours ?? 0);
      if (sort.key === 'amount')       cmp = (a.amount ?? 0)       - (b.amount ?? 0);
      if (sort.key === 'createdAt')    cmp = a.createdAt.localeCompare(b.createdAt);
      return sort.dir === 'asc' ? cmp : -cmp;
    });
    return rows;
  }, [alerts, statFilter, sevFilter, catFilter, search, sort.key, sort.dir]);

  // ── Category breakdown ────────────────────────────────────────────────────
  const catBreakdown = useMemo(() => {
    const map: Record<string, { count: number; exposure: number }> = {};
    alerts.filter(a => a.status !== 'resolved').forEach(a => {
      const cat = a.category ?? 'Other';
      if (!map[cat]) map[cat] = { count: 0, exposure: 0 };
      map[cat].count    += 1;
      map[cat].exposure += a.amount ?? 0;
    });
    return Object.entries(map).map(([cat, v]) => ({ cat, ...v })).sort((a, b) => b.count - a.count);
  }, [alerts]);

  // ── SLA alerts ────────────────────────────────────────────────────────────
  const slaAlerts = useMemo(() =>
    alerts
      .filter(a => a.status !== 'resolved' && a.slaHours)
      .sort((a, b) => {
        const aR = (b.slaHours ?? 0) - (b.elapsedHours ?? 0);
        const bR = (a.slaHours ?? 0) - (a.elapsedHours ?? 0);
        return aR - bR;
      }),
    [alerts]
  );

  // ── Analyst workload ──────────────────────────────────────────────────────
  const analysts = mockUsers.filter(u => u.role === 'analyst');
  const analystLoad = useMemo(() => analysts.map(u => ({
    id:       u.id,
    name:     u.name,
    initials: u.name.split(' ').map(p => p[0]).join(''),
    open:     alerts.filter(a => a.assigneeId === u.id && a.status !== 'resolved').length,
    critical: alerts.filter(a => a.assigneeId === u.id && a.severity === 'critical' && a.status !== 'resolved').length,
    resolved: alerts.filter(a => a.assigneeId === u.id && a.status === 'resolved').length,
  })), [alerts]);

  const unassignedOpen   = alerts.filter(a => !a.assigneeId && a.status !== 'resolved');
  const categories        = [...new Set(alerts.map(a => a.category).filter(Boolean))].sort() as string[];
  const maxLoad           = Math.max(...analystLoad.map(w => w.open), 1);

  // ── Update handler ────────────────────────────────────────────────────────
  const handleUpdate = (id: string, patch: Partial<NostroAlertExtended>) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, ...patch } : a));
  };

  const handleResolve = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id
      ? { ...a, status: 'resolved', resolvedAt: new Date().toISOString() }
      : a));
    toast.success('Alert resolved');
  };

  const handleEscalate = (id: string) => {
    handleUpdate(id, { escalated: true, status: 'acknowledged', acknowledgedAt: new Date().toISOString() });
    toast.warning('Alert escalated for senior review');
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Nostro Alerts"
          guideKey="nostro_alerts"
          description="Active alert management, escalation workflows, and SLA countdown monitor"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm"
                className="h-8 text-xs text-muted-foreground border border-border/50"
                onClick={() => toast.info('Refreshing alert queue…')}>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Refresh
              </Button>
              <Button size="sm" className="h-8 text-xs"
                onClick={() => setExportOpen(true)}>
                <FileText className="w-3.5 h-3.5 mr-1.5" />Export
              </Button>
            </div>
          }
        >
          <div className="space-y-5">

            {/* ── KPI Row ──────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">

              <Card className="h-full bg-primary/5 border-primary/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Bell className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{stats.total}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Active Alerts</p>
                  <p className="text-xs mt-1.5 text-muted-foreground">{alerts.filter(a => a.status === 'resolved').length} resolved</p>
                </CardContent>
              </Card>

              <Card className="h-full bg-destructive/5 border-destructive/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-destructive" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{stats.critical}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Critical</p>
                  <p className="text-xs mt-1.5 text-destructive">Immediate action required</p>
                </CardContent>
              </Card>

              <Card className={cn('h-full', stats.warning > 3 ? 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20' : '')}>
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--warning))]/15 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-[hsl(var(--warning))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{stats.warning}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Warnings</p>
                  <p className="text-xs mt-1.5 text-muted-foreground">{stats.info} informational</p>
                </CardContent>
              </Card>

              <Card className="h-full bg-destructive/5 border-destructive/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center">
                    <ShieldAlert className="w-4 h-4 text-destructive" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{stats.slaBreached}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">SLA Breached</p>
                  <p className="text-xs mt-1.5 text-destructive">Past deadline</p>
                </CardContent>
              </Card>

              <Card className={cn('h-full', stats.avgMTTR > 4 ? 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20' : '')}>
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-muted/40 flex items-center justify-center">
                    <Zap className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{stats.avgMTTR}h</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Avg MTTR</p>
                  <p className="text-xs mt-1.5 text-muted-foreground">Mean time to resolve</p>
                </CardContent>
              </Card>

              <Card className={cn('h-full', stats.unassigned > 0 ? 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20' : 'bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20')}>
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-muted/40 flex items-center justify-center">
                    <UserPlus className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{stats.unassigned}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Unassigned</p>
                  <p className={cn('text-xs mt-1.5', stats.unassigned > 0 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(var(--success))]')}>
                    {stats.unassigned > 0 ? 'Needs owner' : 'All assigned'}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* ── Alert Banners ─────────────────────────────────────────── */}
            {stats.critical > 0 && (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
                <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-destructive">
                    {stats.critical} critical alert{stats.critical > 1 ? 's' : ''} require immediate action
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                    {alerts.filter(a => a.severity === 'critical' && a.status !== 'resolved').map(a => a.title).join(' · ')}
                  </p>
                </div>
                <Button variant="ghost" size="sm"
                  className="h-7 text-xs border border-destructive/30 text-destructive ml-auto shrink-0"
                  onClick={() => { setTab('alerts'); setSevFilter('critical'); }}>
                  View Critical
                </Button>
              </div>
            )}
            {stats.slaBreached > 0 && (
              <div className="flex items-start gap-3 rounded-lg border border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/5 px-4 py-3">
                <ShieldAlert className="w-4 h-4 text-[hsl(var(--warning))] shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[hsl(var(--warning))]">
                    {stats.slaBreached} alert{stats.slaBreached > 1 ? 's have' : ' has'} breached SLA deadlines
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Escalation may be required to meet compliance obligations.
                  </p>
                </div>
                <Button variant="ghost" size="sm"
                  className="h-7 text-xs border border-[hsl(var(--warning))]/30 text-[hsl(var(--warning))] ml-auto shrink-0"
                  onClick={() => setTab('sla')}>
                  View SLA Monitor
                </Button>
              </div>
            )}

            {/* ── Tabs ──────────────────────────────────────────────────── */}
            <Tabs value={tab} onValueChange={setTab}>
              <div className="overflow-x-auto">
                <TabsList className="bg-muted/30 border border-border w-max whitespace-nowrap">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="alerts">Alerts</TabsTrigger>
                  <TabsTrigger value="analytics">Analytics</TabsTrigger>
                  <TabsTrigger value="sla">SLA Monitor</TabsTrigger>
                  <TabsTrigger value="assignees">Assignees</TabsTrigger>
                  <TabsTrigger value="activity">Activity</TabsTrigger>
                </TabsList>
              </div>

              {/* ─── OVERVIEW ────────────────────────────────────────── */}
              <TabsContent value="overview" className="mt-5 space-y-4">

                {/* Critical alerts feed */}
                {alerts.filter(a => a.severity === 'critical' && a.status !== 'resolved').length > 0 && (
                  <Card className="border-destructive/30 bg-destructive/[0.02]">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold text-destructive flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4" />Critical Alerts
                        </CardTitle>
                        <Badge variant="outline" className="text-[10px] border-destructive/40 text-destructive">
                          {alerts.filter(a => a.severity === 'critical' && a.status !== 'resolved').length} active
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="px-5 pb-4 space-y-2">
                      {alerts
                        .filter(a => a.severity === 'critical' && a.status !== 'resolved')
                        .slice(0, 4)
                        .map(a => (
                          <div key={a.id}
                            className="flex items-start gap-3 rounded-lg border border-border bg-card px-3 py-2.5 cursor-pointer hover:bg-muted/20 transition-colors"
                            onClick={() => setDetail(a)}>
                            <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0 mt-0.5" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-xs font-semibold text-foreground">{a.title}</p>
                                {a.escalated && <Badge variant="destructive" className="text-[10px]">Escalated</Badge>}
                              </div>
                              <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">{a.description}</p>
                              <div className="flex gap-2 mt-1 flex-wrap">
                                {a.nostroAccount && <span className="text-[10px] text-muted-foreground">{a.nostroAccount}</span>}
                                {a.amount ? <span className="text-[10px] font-medium text-foreground">{fmtAmt(a.amount, a.currency)}</span> : null}
                                <span className="text-[10px] text-muted-foreground">{timeAgo(a.raisedAt ?? a.createdAt)}</span>
                              </div>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                          </div>
                        ))}
                    </CardContent>
                  </Card>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  {/* 14-day trend */}
                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">14-Day Alert Volume Trend</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-4">
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={170}>
                          <AreaChart data={alertsTrend14d} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                            <defs>
                              <linearGradient id="critGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%"  stopColor="hsl(var(--destructive))" stopOpacity={0.2} />
                                <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                              </linearGradient>
                              <linearGradient id="warnGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%"  stopColor="#d97706" stopOpacity={0.15} />
                                <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis dataKey="date" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip {...TOOLTIP_STYLE} />
                            <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <Area type="monotone" dataKey="critical" name="Critical" stroke="hsl(var(--destructive))" fill="url(#critGrad)" strokeWidth={2} dot={false} />
                            <Area type="monotone" dataKey="warning"  name="Warning"  stroke="#d97706"                  fill="url(#warnGrad)" strokeWidth={2} dot={false} />
                            <Line  type="monotone" dataKey="info"     name="Info"     stroke="hsl(var(--primary))"      strokeWidth={1.5}     dot={false} strokeDasharray="4 2" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Category breakdown */}
                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">Active Alerts by Category</CardTitle>
                    </CardHeader>
                    <CardContent className="px-5 pb-4 space-y-3">
                      {catBreakdown.slice(0, 7).map(c => {
                        const maxCount = catBreakdown[0]?.count ?? 1;
                        const pct = (c.count / maxCount) * 100;
                        return (
                          <div key={c.cat} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <div className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: CAT_COLORS[c.cat] ?? 'hsl(var(--primary))' }} />
                                <span className="font-medium text-foreground">{c.cat}</span>
                              </div>
                              <div className="flex gap-3">
                                <span className="text-muted-foreground tabular-nums">{c.count} alerts</span>
                                {c.exposure > 0 && (
                                  <span className="font-semibold tabular-nums text-foreground">{fmtAmt(c.exposure)}</span>
                                )}
                              </div>
                            </div>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className="h-full rounded-full transition-all"
                                style={{ width: `${pct}%`, backgroundColor: CAT_COLORS[c.cat] ?? 'hsl(var(--primary))' }} />
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                </div>

                {/* SLA snapshot */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-semibold">SLA Countdown Snapshot</CardTitle>
                      <Badge variant="outline"
                        className="text-[10px] border-destructive/40 text-destructive">
                        {stats.slaBreached} breached
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="px-5 pb-4 space-y-2.5">
                    {slaAlerts.slice(0, 4).map(a => {
                      const pct      = Math.min(100, ((a.elapsedHours ?? 0) / (a.slaHours ?? 1)) * 100);
                      const breached = (a.elapsedHours ?? 0) >= (a.slaHours ?? 0);
                      const remaining= Math.max(0, (a.slaHours ?? 0) - (a.elapsedHours ?? 0));
                      return (
                        <div key={a.id} className="flex items-center gap-3">
                          <span className={cn('text-xs font-bold w-10 text-right tabular-nums shrink-0',
                            breached ? 'text-destructive' : 'text-[hsl(var(--warning))]')}>
                            {breached ? 'Over' : `${remaining.toFixed(1)}h`}
                          </span>
                          <div className="flex-1 min-w-0 space-y-0.5">
                            <p className="text-xs truncate text-foreground font-medium">{a.title}</p>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className={cn('h-full rounded-full',
                                breached ? 'bg-destructive' : pct > 70 ? 'bg-[hsl(var(--warning))]' : 'bg-primary')}
                                style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                          <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">{a.elapsedHours}h / {a.slaHours}h</span>
                        </div>
                      );
                    })}
                    {slaAlerts.length > 4 && (
                      <button className="text-xs text-primary hover:underline"
                        onClick={() => setTab('sla')}>
                        + {slaAlerts.length - 4} more — view full SLA monitor
                      </button>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ─── ALERTS TABLE ────────────────────────────────────── */}
              <TabsContent value="alerts" className="mt-5 space-y-4">
                <Card>
                  <CardContent className="px-4 py-3">
                    <div className="flex flex-col md:flex-row gap-3">
                      <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                        <Input placeholder="Search title, account, assignee…"
                          className="pl-8 h-8 text-xs"
                          value={search} onChange={e => setSearch(e.target.value)} />
                      </div>
                      <Select value={sevFilter} onValueChange={setSevFilter}>
                        <SelectTrigger className="h-8 text-xs w-[150px] shrink-0">
                          <Filter className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                          <SelectValue placeholder="Severity" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All severities</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                          <SelectItem value="warning">Warning</SelectItem>
                          <SelectItem value="info">Info</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={catFilter} onValueChange={setCatFilter}>
                        <SelectTrigger className="h-8 text-xs w-[160px] shrink-0">
                          <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All categories</SelectItem>
                          {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Select value={statFilter} onValueChange={setStatFilter}>
                        <SelectTrigger className="h-8 text-xs w-[130px] shrink-0">
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All statuses</SelectItem>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="acknowledged">Acknowledged</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-0">
                    {filteredAlerts.length === 0 ? (
                      <div className="py-14 text-center">
                        <Bell className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                        <p className="text-sm font-medium text-foreground">No alerts match your filters</p>
                        <p className="text-xs text-muted-foreground mt-1">Try adjusting severity or category</p>
                      </div>
                    ) : (
                      <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-max">
                          <thead>
                            <tr className="border-b border-border bg-muted/30">
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Severity</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Title</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Category</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Account</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                                <div className="flex items-center gap-0.5">
                                  Amount <SortBtn active={sort.key === 'amount'} dir={sort.dir} onClick={() => sort.toggle('amount')} />
                                </div>
                              </th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                                <div className="flex items-center gap-0.5">
                                  Elapsed <SortBtn active={sort.key === 'elapsedHours'} dir={sort.dir} onClick={() => sort.toggle('elapsedHours')} />
                                </div>
                              </th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Assignee</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Status</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                                <div className="flex items-center gap-0.5">
                                  Raised <SortBtn active={sort.key === 'createdAt'} dir={sort.dir} onClick={() => sort.toggle('createdAt')} />
                                </div>
                              </th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredAlerts.map(alert => {
                              const sm   = SEV_META[alert.severity];
                              const Icon = sm.icon;
                              return (
                                <tr key={alert.id}
                                  className={cn('border-b border-border last:border-0 hover:bg-muted/20 transition-colors cursor-pointer',
                                    alert.severity === 'critical' && alert.status !== 'resolved' && 'bg-destructive/[0.01]')}
                                  onClick={() => setDetail(alert)}>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <div className="flex items-center gap-1.5">
                                      <Icon className={cn('w-3.5 h-3.5 shrink-0', sm.textCls)} />
                                      <Badge variant="outline" className={cn('text-[10px]', sm.cls)}>{sm.label}</Badge>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 max-w-[220px]">
                                    <p className="text-xs font-semibold text-foreground truncate">{alert.title}</p>
                                    {alert.escalated && <Badge variant="destructive" className="text-[9px] mt-0.5">Escalated</Badge>}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <div className="flex items-center gap-1.5">
                                      <span className="w-2 h-2 rounded-full shrink-0"
                                        style={{ backgroundColor: CAT_COLORS[alert.category ?? 'Other'] ?? 'hsl(var(--muted-foreground))' }} />
                                      <span className="text-xs">{alert.category ?? '—'}</span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                                    {alert.nostroAccount ?? '—'}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <span className={cn('text-sm font-bold tabular-nums',
                                      alert.severity === 'critical' ? 'text-destructive' : 'text-foreground')}>
                                      {alert.amount ? fmtAmt(alert.amount, alert.currency) : '—'}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    {alert.slaHours && (
                                      <div className="space-y-0.5">
                                        <span className={cn('text-xs font-semibold tabular-nums',
                                          (alert.elapsedHours ?? 0) >= (alert.slaHours ?? 0) ? 'text-destructive' :
                                          (alert.elapsedHours ?? 0) / (alert.slaHours ?? 1) > 0.7 ? 'text-[hsl(var(--warning))]' :
                                          'text-foreground')}>
                                          {alert.elapsedHours}h
                                        </span>
                                        <p className="text-[10px] text-muted-foreground">/ {alert.slaHours}h SLA</p>
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    {alert.assigneeName
                                      ? <span className="text-xs font-medium">{alert.assigneeName}</span>
                                      : (
                                        <span className="text-xs text-[hsl(var(--warning))] flex items-center gap-1">
                                          <UserPlus className="w-3 h-3" />Unassigned
                                        </span>
                                      )}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <Badge variant="outline" className={cn('text-[10px] capitalize',
                                      alert.status === 'resolved' ? 'border-[hsl(var(--success))]/40 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]' :
                                      alert.status === 'acknowledged' ? 'border-primary/40 bg-primary/10 text-primary' :
                                      'border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]')}>
                                      {alert.status}
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap text-[10px] text-muted-foreground">
                                    {timeAgo(alert.raisedAt ?? alert.createdAt)}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                                    <div className="flex items-center gap-1">
                                      {alert.status !== 'resolved' && (
                                        <Button variant="ghost" size="sm"
                                          className="h-6 text-[10px] text-[hsl(var(--success))] hover:text-[hsl(var(--success))]"
                                          onClick={() => handleResolve(alert.id)}>
                                          <CheckCircle2 className="w-3 h-3 mr-0.5" />Resolve
                                        </Button>
                                      )}
                                      {!alert.escalated && alert.status !== 'resolved' && (
                                        <Button variant="ghost" size="sm"
                                          className="h-6 text-[10px] text-destructive hover:text-destructive"
                                          onClick={() => handleEscalate(alert.id)}>
                                          Escalate
                                        </Button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>
                <p className="text-xs text-muted-foreground text-center">
                  Showing {filteredAlerts.length} of {alerts.length} alerts
                </p>
              </TabsContent>

              {/* ─── ANALYTICS ──────────────────────────────────────── */}
              <TabsContent value="analytics" className="mt-5 space-y-4">

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Total This Period', value: String(alerts.length),           cls: 'text-primary',                              sub: `${stats.total} still active`  },
                    { label: 'Escalation Rate',   value: `${Math.round((stats.escalated / Math.max(stats.total, 1)) * 100)}%`, cls: 'text-destructive', sub: `${stats.escalated} escalated` },
                    { label: 'Resolution Rate',   value: `${Math.round((alerts.filter(a => a.status === 'resolved').length / Math.max(alerts.length, 1)) * 100)}%`, cls: 'text-[hsl(var(--success))]', sub: `${alerts.filter(a => a.status === 'resolved').length} resolved` },
                    { label: 'SLA Breach Rate',   value: `${Math.round((stats.slaBreached / Math.max(slaAlerts.length, 1)) * 100)}%`, cls: stats.slaBreached > 0 ? 'text-destructive' : 'text-[hsl(var(--success))]', sub: `${slaAlerts.length} with SLA` },
                  ].map(t => (
                    <Card key={t.label} className="h-full">
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">{t.label}</p>
                        <p className={cn('text-2xl font-bold mt-1 tabular-nums', t.cls)}>{t.value}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">{t.sub}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* 14-day volume stacked */}
                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">14-Day Alert Volume by Severity</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-4">
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={190}>
                          <BarChart data={alertsTrend14d} margin={{ top: 4, right: 8, left: -16, bottom: 0 }} barSize={12}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis dataKey="date" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip {...TOOLTIP_STYLE} />
                            <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <Bar dataKey="critical" name="Critical" fill="hsl(var(--destructive))" radius={[0,0,0,0]} stackId="a" />
                            <Bar dataKey="warning"  name="Warning"  fill="#d97706"                 radius={[0,0,0,0]} stackId="a" />
                            <Bar dataKey="info"     name="Info"     fill="hsl(var(--primary))"     radius={[2,2,0,0]} stackId="a" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 8-week category trend */}
                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">8-Week Category Volume Trend</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-4">
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={190}>
                          <BarChart data={alertsCategoryTrend8w} margin={{ top: 4, right: 8, left: -16, bottom: 0 }} barSize={9}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis dataKey="week" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip {...TOOLTIP_STYLE} />
                            <Legend iconSize={8} wrapperStyle={{ fontSize: 10, paddingTop: 8 }} />
                            <Bar dataKey="Variance"      fill="hsl(var(--destructive))" radius={[0,0,0,0]} stackId="c" />
                            <Bar dataKey="Feed Timeout"  fill="#d97706"                 radius={[0,0,0,0]} stackId="c" />
                            <Bar dataKey="SLA Breach"    fill="hsl(217 91% 60%)"        radius={[0,0,0,0]} stackId="c" />
                            <Bar dataKey="Parse Error"   fill="hsl(var(--primary))"     radius={[0,0,0,0]} stackId="c" />
                            <Bar dataKey="Connectivity"  fill="hsl(160 84% 39%)"        radius={[0,0,0,0]} stackId="c" />
                            <Bar dataKey="Other"         fill="hsl(var(--muted-foreground))" radius={[2,2,0,0]} stackId="c" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* SLA breach rate by category */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">SLA Breach Rate by Category</CardTitle>
                  </CardHeader>
                  <CardContent className="px-5 pb-4 space-y-3">
                    {alertsSLAByCategory.map(c => (
                      <div key={c.category} className="flex items-center gap-3">
                        <div className="w-32 shrink-0">
                          <p className="text-xs font-medium text-foreground truncate">{c.category}</p>
                          <p className="text-[10px] text-muted-foreground">SLA {c.slaHours}h · avg {c.avgResolutionH}h</p>
                        </div>
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="h-2 bg-muted rounded-full overflow-hidden">
                            <div className={cn('h-full rounded-full transition-all',
                              c.breachRate >= 60 ? 'bg-destructive' :
                              c.breachRate >= 30 ? 'bg-[hsl(var(--warning))]' :
                              'bg-[hsl(var(--success))]')}
                              style={{ width: `${c.breachRate}%` }} />
                          </div>
                        </div>
                        <span className={cn('text-xs font-bold tabular-nums w-10 text-right shrink-0',
                          c.breachRate >= 60 ? 'text-destructive' :
                          c.breachRate >= 30 ? 'text-[hsl(var(--warning))]' :
                          'text-[hsl(var(--success))]')}>
                          {c.breachRate}%
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ─── SLA MONITOR ─────────────────────────────────────── */}
              <TabsContent value="sla" className="mt-5 space-y-4">

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'SLA Breached',  value: stats.slaBreached,                                                                cls: 'text-destructive', bg: 'bg-destructive/5 border-destructive/20'                              },
                    { label: 'At Risk (>70%)', value: slaAlerts.filter(a => !((a.elapsedHours ?? 0) >= (a.slaHours ?? 0)) && (a.elapsedHours ?? 0) / (a.slaHours ?? 1) > 0.7).length, cls: 'text-[hsl(var(--warning))]', bg: 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20' },
                    { label: 'Healthy',        value: slaAlerts.filter(a => (a.elapsedHours ?? 0) / (a.slaHours ?? 1) <= 0.7).length, cls: 'text-[hsl(var(--success))]', bg: 'bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20' },
                  ].map(s => (
                    <Card key={s.label} className={cn('h-full', s.bg)}>
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">{s.label}</p>
                        <p className={cn('text-3xl font-bold mt-2 tabular-nums', s.cls)}>{s.value}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <div className="space-y-3">
                  {slaAlerts.map(a => (
                    <SLACard key={a.id} alert={a} onEscalate={() => handleEscalate(a.id)} />
                  ))}
                  {slaAlerts.length === 0 && (
                    <Card>
                      <CardContent className="py-12 text-center">
                        <CheckCircle2 className="w-10 h-10 text-[hsl(var(--success))] mx-auto mb-3" />
                        <p className="text-sm font-medium">No SLA-tracked alerts</p>
                        <p className="text-xs text-muted-foreground mt-1">All alerts are within SLA bounds</p>
                      </CardContent>
                    </Card>
                  )}
                </div>

                {/* SLA breach rate bars */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Breach Rate vs Avg Resolution</CardTitle>
                  </CardHeader>
                  <CardContent className="px-2 pb-4">
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={180}>
                        <BarChart data={alertsSLAByCategory} layout="vertical"
                          margin={{ top: 4, right: 16, left: 92, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                          <XAxis type="number" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} domain={[0, 100]} tickFormatter={v => `${v}%`} />
                          <YAxis type="category" dataKey="category" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} width={88} />
                          <Tooltip {...TOOLTIP_STYLE} formatter={(v: number, name: string) => [name === 'breachRate' ? `${v}%` : `${v}h`, name === 'breachRate' ? 'Breach Rate' : 'Avg Resolution']} />
                          <ReferenceLine x={50} stroke="hsl(var(--destructive))" strokeDasharray="4 2" opacity={0.5} />
                          <Bar dataKey="breachRate" name="Breach Rate" radius={[0, 3, 3, 0]} fill="hsl(var(--destructive))" opacity={0.7} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ─── ASSIGNEES ───────────────────────────────────────── */}
              <TabsContent value="assignees" className="mt-5 space-y-4">

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Active Analysts',  value: analysts.length,          cls: 'text-primary'                                              },
                    { label: 'Unassigned Alerts', value: stats.unassigned,         cls: stats.unassigned > 0 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(var(--success))]' },
                    { label: 'Max Load',          value: Math.max(...analystLoad.map(w => w.open), 0), cls: 'text-foreground'                    },
                  ].map(s => (
                    <Card key={s.label} className="h-full">
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">{s.label}</p>
                        <p className={cn('text-3xl font-bold mt-2', s.cls)}>{s.value}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Analyst table */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Analyst Alert Load</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="w-full overflow-x-auto">
                      <table className="w-full min-w-max">
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            {['Analyst', 'Open', 'Critical', 'Resolved', 'Workload', 'Status'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {analystLoad.map(w => (
                            <tr key={w.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                                    <span className="text-[10px] font-bold text-primary">{w.initials}</span>
                                  </div>
                                  <span className="text-xs font-medium">{w.name}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={cn('text-sm font-bold tabular-nums',
                                  w.open > 3 ? 'text-[hsl(var(--warning))]' : 'text-foreground')}>{w.open}</span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {w.critical > 0
                                  ? <span className="text-sm font-bold tabular-nums text-destructive">{w.critical}</span>
                                  : <span className="text-xs text-muted-foreground">—</span>}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="text-sm font-bold tabular-nums text-[hsl(var(--success))]">{w.resolved}</span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap w-36">
                                <div className="space-y-0.5">
                                  <Progress value={(w.open / maxLoad) * 100}
                                    className={cn('h-1.5', w.open > 3 ? '[&>div]:bg-[hsl(var(--warning))]' : '[&>div]:bg-primary')} />
                                  <span className="text-[10px] text-muted-foreground">{w.open + w.resolved} total assigned</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <Badge variant={w.open === 0 ? 'default' : 'secondary'} className="text-xs">
                                  {w.open === 0 ? 'Clear' : 'Active'}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Unassigned alerts */}
                {unassignedOpen.length > 0 && (
                  <Card className="border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/[0.03]">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold text-[hsl(var(--warning))]">Unassigned Open Alerts</CardTitle>
                        <Badge variant="outline" className="text-[10px] border-[hsl(var(--warning))]/40 text-[hsl(var(--warning))]">
                          {unassignedOpen.length} alerts
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-max">
                          <thead>
                            <tr className="border-b border-border bg-muted/30">
                              {['Severity', 'Title', 'Category', 'SLA Remaining', 'Action'].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {unassignedOpen.map(a => {
                              const sm = SEV_META[a.severity];
                              const remaining = a.slaHours ? Math.max(0, a.slaHours - (a.elapsedHours ?? 0)) : null;
                              const breached  = a.slaHours ? (a.elapsedHours ?? 0) >= a.slaHours : false;
                              return (
                                <tr key={a.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <Badge variant="outline" className={cn('text-[10px]', sm.cls)}>{sm.label}</Badge>
                                  </td>
                                  <td className="px-4 py-3 max-w-[200px]">
                                    <p className="text-xs font-medium truncate">{a.title}</p>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap text-xs">{a.category ?? '—'}</td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    {remaining !== null
                                      ? <span className={cn('text-xs font-semibold', breached ? 'text-destructive' : 'text-[hsl(var(--warning))]')}>
                                          {breached ? 'BREACHED' : `${remaining.toFixed(1)}h`}
                                        </span>
                                      : <span className="text-muted-foreground text-xs">—</span>}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <Button variant="ghost" size="sm"
                                      className="h-6 text-[10px] text-primary border border-primary/20"
                                      onClick={() => setDetail(a)}>
                                      <UserPlus className="w-3 h-3 mr-1" />Assign
                                    </Button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Workload chart */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Workload Distribution</CardTitle>
                  </CardHeader>
                  <CardContent className="px-2 pb-4">
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={150}>
                        <BarChart
                          data={analystLoad.map(w => ({ name: w.name.split(' ')[0], open: w.open, resolved: w.resolved, critical: w.critical }))}
                          margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                          <Tooltip {...TOOLTIP_STYLE} />
                          <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                          <Bar dataKey="open"     name="Open"     fill="hsl(var(--primary))"     radius={[0,0,0,0]} stackId="d" />
                          <Bar dataKey="critical" name="Critical" fill="hsl(var(--destructive))" radius={[3,3,0,0]} stackId="d" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ─── ACTIVITY ────────────────────────────────────────── */}
              <TabsContent value="activity" className="mt-5 space-y-4">

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Resolved Today', value: alerts.filter(a => a.resolvedAt && new Date(a.resolvedAt).toDateString() === new Date().toDateString()).length, cls: 'text-[hsl(var(--success))]', bg: 'bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20' },
                    { label: 'Acknowledged',   value: alerts.filter(a => a.status === 'acknowledged').length,                                                          cls: 'text-primary',                bg: '' },
                    { label: 'Escalated',       value: stats.escalated,                                                                                                cls: 'text-destructive',            bg: 'bg-destructive/5 border-destructive/20' },
                  ].map(s => (
                    <Card key={s.label} className={cn('h-full', s.bg)}>
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">{s.label}</p>
                        <p className={cn('text-3xl font-bold mt-2 tabular-nums', s.cls)}>{s.value}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Resolved feed */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Resolution Activity</CardTitle>
                  </CardHeader>
                  <CardContent className="px-5 pb-4">
                    {alerts.filter(a => a.resolvedAt).length === 0 ? (
                      <div className="py-8 text-center">
                        <Activity className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                        <p className="text-sm text-muted-foreground">No resolved alerts yet</p>
                      </div>
                    ) : (
                      <div className="space-y-0">
                        {alerts
                          .filter(a => a.resolvedAt)
                          .sort((a, b) => (b.resolvedAt ?? '').localeCompare(a.resolvedAt ?? ''))
                          .map((a, idx, arr) => (
                            <div key={a.id} className="flex items-start gap-3 py-3">
                              <div className="flex flex-col items-center shrink-0">
                                <div className="w-6 h-6 rounded-full bg-[hsl(var(--success))]/20 flex items-center justify-center shrink-0">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[hsl(var(--success))]" />
                                </div>
                                {idx < arr.length - 1 && <div className="w-px flex-1 min-h-4 bg-border mt-1" />}
                              </div>
                              <div className="min-w-0 flex-1 pb-1">
                                <div className="flex items-start justify-between gap-2 flex-wrap">
                                  <p className="text-xs font-semibold text-foreground">{a.title}</p>
                                  <span className="text-[10px] text-muted-foreground shrink-0">{a.resolvedAt ? timeAgo(a.resolvedAt) : '—'}</span>
                                </div>
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                  {a.category ?? '—'} · {a.nostroAccount ?? '—'}
                                  {a.resolvedBy ? ` · resolved by ${a.resolvedBy}` : a.assigneeName ? ` · ${a.assigneeName}` : ''}
                                </p>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Separator />

                {/* Full timeline */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">All Alerts — Timeline</CardTitle>
                  </CardHeader>
                  <CardContent className="px-5 pb-4">
                    <div className="space-y-0">
                      {[...alerts]
                        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                        .slice(0, 12)
                        .map((a, idx, arr) => {
                          const sm   = SEV_META[a.severity];
                          const Icon = sm.icon;
                          return (
                            <div key={a.id} className="flex items-start gap-3 py-3 cursor-pointer hover:bg-muted/10 rounded-md transition-colors -mx-2 px-2"
                              onClick={() => setDetail(a)}>
                              <div className="flex flex-col items-center shrink-0">
                                <div className={cn('w-6 h-6 rounded-full flex items-center justify-center shrink-0',
                                  a.status === 'resolved'  ? 'bg-[hsl(var(--success))]/15' :
                                  a.severity === 'critical' ? 'bg-destructive/10' :
                                  'bg-[hsl(var(--warning))]/15')}>
                                  <Icon className={cn('w-3.5 h-3.5', sm.textCls)} />
                                </div>
                                {idx < arr.length - 1 && <div className="w-px flex-1 min-h-4 bg-border mt-1" />}
                              </div>
                              <div className="min-w-0 flex-1 pb-1">
                                <div className="flex items-start justify-between gap-2 flex-wrap">
                                  <p className="text-xs font-semibold text-foreground">{a.title}</p>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <Badge variant="outline" className={cn('text-[10px]',
                                      a.status === 'resolved' ? 'border-[hsl(var(--success))]/40 text-[hsl(var(--success))]' :
                                      a.status === 'acknowledged' ? 'border-primary/40 text-primary' :
                                      'border-[hsl(var(--warning))]/40 text-[hsl(var(--warning))]')}>
                                      {a.status}
                                    </Badge>
                                    <span className="text-[10px] text-muted-foreground">{timeAgo(a.createdAt)}</span>
                                  </div>
                                </div>
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                  {a.category ?? '—'} · {a.nostroAccount ?? 'All accounts'}
                                  {a.assigneeName ? ` · ${a.assigneeName}` : ' · Unassigned'}
                                  {a.escalated ? ' · Escalated' : ''}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* ── Alert Detail Dialog ──────────────────────────────────────── */}
          <AlertDetailDialog
            alert={detail}
            onClose={() => setDetail(null)}
            onUpdate={handleUpdate}
          />


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Nostro Alerts"
        description="Alert events and notifications"
        columns={[] as ExportColumn[]}
        rows={[] as ExportRow[]}
      />
        </>
      )}
    </AppLayout>
  );
}
