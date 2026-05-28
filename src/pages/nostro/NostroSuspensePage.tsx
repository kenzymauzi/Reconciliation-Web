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
import { useSuspense } from '@/hooks/useSuspense';
import { useUsers } from '@/hooks/useAdmin';
import { useMultipleChartData } from '@/hooks/useChartData';
import {
  Search, Clock, CheckCircle2, AlertTriangle, UserPlus, RefreshCw,
  ArrowUpDown, ChevronUp, ChevronDown, TrendingUp, TrendingDown,
  DollarSign, Shield, Activity, BarChart3, Filter, FileText, Users,
} from 'lucide-react';

import type { SuspenseItem } from '@/types/types';
import { toast } from 'sonner';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, AreaChart, Area, ReferenceLine,
} from 'recharts';
import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TOOLTIP_STYLE = {
  contentStyle: { background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 },
  labelStyle: { fontWeight: 600, color: 'hsl(var(--foreground))', marginBottom: 4 },
};

const fmtAmt = (v: number, cur?: string) => {
  const sym = cur === 'EUR' ? '€' : cur === 'GBP' ? '£' : cur === 'CHF' ? 'Fr' : cur === 'JPY' ? '¥' : '$';
  if (v >= 1_000_000) return `${sym}${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000)     return `${sym}${(v / 1_000).toFixed(1)}K`;
  return `${sym}${v.toLocaleString()}`;
};

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return `${Math.floor(diff / 60_000)}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

const agingColor = (days: number) =>
  days >= 7 ? 'text-destructive' : days >= 3 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(var(--success))]';

const agingBadgeCls = (days: number) =>
  days >= 7
    ? 'border-destructive/40 bg-destructive/10 text-destructive'
    : days >= 3
    ? 'border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]'
    : 'border-[hsl(var(--success))]/40 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]';

const STATUS_META: Record<string, { cls: string; label: string }> = {
  pending:   { cls: 'border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]', label: 'Pending'   },
  resolved:  { cls: 'border-[hsl(var(--success))]/40 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]', label: 'Resolved'  },
  escalated: { cls: 'border-destructive/40 bg-destructive/10 text-destructive',                                label: 'Escalated' },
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

// ─── Category colour palette ──────────────────────────────────────────────────

const CAT_COLORS: Record<string, string> = {
  'Wire Transfer':    'hsl(var(--primary))',
  'FX Settlement':   '#7c3aed',
  'SEPA Return':     'hsl(var(--destructive))',
  'Nostro Funding':  'hsl(160 84% 39%)',
  'Correspondent':   '#0891b2',
  'Cross-Border':    '#d97706',
  'ACH Payment':     '#6366f1',
  'Internal Transfer':'hsl(var(--muted-foreground))',
  'Other':            'hsl(var(--muted-foreground))',
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NostroSuspensePage() {
  const { data: suspenseFromApi } = useSuspense();
  const { data: mockUsers }       = useUsers();
  const { data: charts } = useMultipleChartData([
    'variance_trend','currency_exposure','exception_trend',
  ]);
  const suspenseResolutionTrend    = (charts?.variance_trend    ?? []) as any[];
  const suspenseExposureByCurrency = (charts?.currency_exposure ?? []) as any[];
  const suspenseCategoryTrend      = (charts?.exception_trend   ?? []) as any[];
  const mockSuspenseItemsExtended  = suspenseFromApi.map(s => ({
    ...s,
    breachRisk: s.ageingDays > 25 ? 'high' : s.ageingDays > 15 ? 'medium' : 'low',
    accountName: s.category,
  }));
  const [exportOpen, setExportOpen] = useState(false);

  const [items, setItems] = useState<SuspenseItem[]>([]);
  if (items.length === 0 && mockSuspenseItemsExtended.length > 0) setItems(mockSuspenseItemsExtended as unknown as SuspenseItem[]);
  const [tab,  setTab]    = useState('overview');

  // Items tab filters
  const [search,         setSearch]         = useState('');
  const [statusFilter,   setStatusFilter]   = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [currencyFilter, setCurrencyFilter] = useState('all');
  const sort = useSortState<'ageingDays' | 'amount' | 'createdAt'>('createdAt');

  // Resolve dialog
  const [resolveDialog, setResolveDialog] = useState<SuspenseItem | null>(null);
  const [resolveNote,   setResolveNote]   = useState('');

  // Assign dialog
  const [assignDialog, setAssignDialog] = useState<SuspenseItem | null>(null);
  const [assigneeId,   setAssigneeId]   = useState('');

  // ── Derived stats ──────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total     = items.length;
    const pending   = items.filter(i => i.status === 'pending').length;
    const resolved  = items.filter(i => i.status === 'resolved').length;
    const escalated = items.filter(i => i.status === 'escalated').length;
    const totalExposure = items.filter(i => i.status !== 'resolved').reduce((s, i) => s + i.amount, 0);
    const avgAgeing = pending > 0
      ? +(items.filter(i => i.status === 'pending').reduce((s, i) => s + i.ageingDays, 0) / pending).toFixed(1)
      : 0;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
    return { total, pending, resolved, escalated, totalExposure, avgAgeing, resolutionRate };
  }, [items]);

  // ── Items tab filtered/sorted list ─────────────────────────────────────────
  const filteredItems = useMemo(() => {
    let rows = [...items];
    if (statusFilter   !== 'all') rows = rows.filter(i => i.status   === statusFilter);
    if (categoryFilter !== 'all') rows = rows.filter(i => i.category === categoryFilter);
    if (currencyFilter !== 'all') rows = rows.filter(i => i.currency === currencyFilter);
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(i =>
        i.transactionId.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        (i.assigneeName ?? '').toLowerCase().includes(q)
      );
    }
    rows.sort((a, b) => {
      let cmp = 0;
      if (sort.key === 'ageingDays') cmp = a.ageingDays - b.ageingDays;
      if (sort.key === 'amount')     cmp = a.amount - b.amount;
      if (sort.key === 'createdAt')  cmp = a.createdAt.localeCompare(b.createdAt);
      return sort.dir === 'asc' ? cmp : -cmp;
    });
    return rows;
  }, [items, statusFilter, categoryFilter, currencyFilter, search, sort.key, sort.dir]);

  // ── Ageing buckets ─────────────────────────────────────────────────────────
  const agingBuckets = useMemo(() => {
    const pending = items.filter(i => i.status === 'pending');
    return [
      { bucket: '0–1d', count: pending.filter(i => i.ageingDays <= 1).length },
      { bucket: '2–3d', count: pending.filter(i => i.ageingDays >= 2 && i.ageingDays <= 3).length },
      { bucket: '4–7d', count: pending.filter(i => i.ageingDays >= 4 && i.ageingDays <= 7).length },
      { bucket: '>7d',  count: pending.filter(i => i.ageingDays > 7).length },
    ];
  }, [items]);

  // ── Category breakdown ─────────────────────────────────────────────────────
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, { count: number; amount: number }> = {};
    items.filter(i => i.status !== 'resolved').forEach(i => {
      if (!map[i.category]) map[i.category] = { count: 0, amount: 0 };
      map[i.category].count  += 1;
      map[i.category].amount += i.amount;
    });
    return Object.entries(map)
      .map(([cat, v]) => ({ cat, ...v }))
      .sort((a, b) => b.amount - a.amount);
  }, [items]);

  // ── Analyst workload ───────────────────────────────────────────────────────
  const analysts = mockUsers.filter(u => u.role === 'analyst');
  const workload = useMemo(() => analysts.map(u => ({
    id:       u.id,
    name:     u.name,
    initials: u.name.split(' ').map(p => p[0]).join(''),
    pending:  items.filter(i => i.assigneeId === u.id && i.status === 'pending').length,
    resolved: items.filter(i => i.assigneeId === u.id && i.status === 'resolved').length,
    escalated:items.filter(i => i.assigneeId === u.id && i.status === 'escalated').length,
  })), [items]);

  const unassignedPending = items.filter(i => !i.assigneeId && i.status === 'pending');
  const categories  = [...new Set(items.map(i => i.category))].sort();
  const currencies  = [...new Set(items.map(i => i.currency))].sort();
  const maxWorkload = Math.max(...workload.map(w => w.pending), 1);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleResolve = (id: string) => {
    setItems(prev => prev.map(i => i.id === id
      ? { ...i, status: 'resolved', resolvedAt: new Date().toISOString() }
      : i));
    toast.success('Suspense item resolved');
    setResolveDialog(null);
    setResolveNote('');
  };

  const handleEscalate = (id: string) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, status: 'escalated' } : i));
    toast.warning('Item escalated for senior review');
  };

  const handleAssign = () => {
    if (!assignDialog || !assigneeId) return;
    const u = analysts.find(a => a.id === assigneeId);
    setItems(prev => prev.map(i => i.id === assignDialog.id
      ? { ...i, assigneeId: u?.id, assigneeName: u?.name }
      : i));
    toast.success(`Assigned to ${u?.name}`);
    setAssignDialog(null);
    setAssigneeId('');
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Nostro Suspense"
          guideKey="nostro_suspense"
          description="Unresolved nostro transactions pending investigation and clearance"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm"
                className="h-8 text-xs text-muted-foreground border border-border/50"
                onClick={() => toast.info('Refreshing suspense queue…')}>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Refresh
              </Button>
              <Button size="sm" className="h-8 text-xs"
                onClick={() => setExportOpen(true)}>
                <FileText className="w-3.5 h-3.5 mr-1.5" />Export CSV
              </Button>
            </div>
          }
        >
          <div className="space-y-5">

            {/* ── KPI Row ─────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">

              <Card className="h-full bg-primary/5 border-primary/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                    <BarChart3 className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{stats.total}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Total Items</p>
                  <p className="text-xs mt-1.5 text-muted-foreground">{stats.pending} active</p>
                </CardContent>
              </Card>

              <Card className={cn('h-full', stats.pending > 8 ? 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20' : '')}>
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--warning))]/15 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-[hsl(var(--warning))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{stats.pending}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Pending</p>
                  {unassignedPending.length > 0 && (
                    <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--warning))]">
                      <AlertTriangle className="w-3 h-3" />{unassignedPending.length} unassigned
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className={cn('h-full', stats.escalated > 0 ? 'bg-destructive/5 border-destructive/20' : '')}>
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-destructive" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{stats.escalated}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Escalated</p>
                  <p className="text-xs mt-1.5 text-destructive">Senior review required</p>
                </CardContent>
              </Card>

              <Card className="h-full bg-primary/5 border-primary/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                    <DollarSign className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{fmtAmt(stats.totalExposure)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Total Exposure</p>
                  <p className="text-xs mt-1.5 text-muted-foreground">Pending + escalated</p>
                </CardContent>
              </Card>

              <Card className={cn('h-full', stats.avgAgeing > 5 ? 'bg-destructive/5 border-destructive/20' : stats.avgAgeing > 2 ? 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20' : '')}>
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-muted/40 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{stats.avgAgeing}d</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Avg Ageing</p>
                  <p className="text-xs mt-1.5 text-muted-foreground">Pending items</p>
                </CardContent>
              </Card>

              <Card className="h-full bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--success))]/15 flex items-center justify-center">
                    <Shield className="w-4 h-4 text-[hsl(var(--success))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{stats.resolutionRate}%</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Resolution Rate</p>
                  <Progress value={stats.resolutionRate} className="h-1 mt-2 [&>div]:bg-[hsl(var(--success))]" />
                </CardContent>
              </Card>
            </div>

            {/* ── Alert Banners ────────────────────────────────────────── */}
            {stats.escalated > 0 && (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
                <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-destructive">{stats.escalated} escalated items require senior review</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {items.filter(i => i.status === 'escalated').map(i => i.transactionId).join(' · ')}
                  </p>
                </div>
                <Button variant="ghost" size="sm"
                  className="h-7 text-xs border border-destructive/30 text-destructive ml-auto shrink-0"
                  onClick={() => { setTab('escalations'); setStatusFilter('escalated'); }}>
                  View Escalations
                </Button>
              </div>
            )}
            {unassignedPending.length > 0 && (
              <div className="flex items-start gap-3 rounded-lg border border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/5 px-4 py-3">
                <UserPlus className="w-4 h-4 text-[hsl(var(--warning))] shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[hsl(var(--warning))]">
                    {unassignedPending.length} pending items have no assignee
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Items without an owner may breach SLA. Assign them immediately.
                  </p>
                </div>
                <Button variant="ghost" size="sm"
                  className="h-7 text-xs border border-[hsl(var(--warning))]/30 text-[hsl(var(--warning))] ml-auto shrink-0"
                  onClick={() => setTab('assignees')}>
                  Assign Items
                </Button>
              </div>
            )}

            {/* ── Tabs ─────────────────────────────────────────────────── */}
            <Tabs value={tab} onValueChange={setTab}>
              <div className="overflow-x-auto">
                <TabsList className="bg-muted/30 border border-border w-max whitespace-nowrap">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="items">Items</TabsTrigger>
                  <TabsTrigger value="analytics">Analytics</TabsTrigger>
                  <TabsTrigger value="assignees">Assignees</TabsTrigger>
                  <TabsTrigger value="escalations">Escalations</TabsTrigger>
                  <TabsTrigger value="activity">Activity</TabsTrigger>
                </TabsList>
              </div>

              {/* ─── OVERVIEW ─────────────────────────────────────────── */}
              <TabsContent value="overview" className="mt-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  {/* Ageing buckets */}
                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">Pending Items — Ageing Buckets</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-4">
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={170}>
                          <BarChart data={agingBuckets} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip {...TOOLTIP_STYLE} />
                            <Bar dataKey="count" name="Items">
                              {agingBuckets.map((b, i) => (
                                <rect key={i} fill={
                                  b.bucket === '>7d' ? 'hsl(var(--destructive))' :
                                  b.bucket === '4–7d' ? '#d97706' :
                                  b.bucket === '2–3d' ? 'hsl(var(--warning))' :
                                  'hsl(160 84% 39%)'
                                } />
                              ))}
                            </Bar>
                            <Bar dataKey="count" name="Items" fill="hsl(var(--primary))" radius={[3,3,0,0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Resolution trend */}
                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">14-Day Resolution vs Creation Trend</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-4">
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={170}>
                          <LineChart data={suspenseResolutionTrend} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis dataKey="date" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip {...TOOLTIP_STYLE} />
                            <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <Line type="monotone" dataKey="created"   name="Created"   stroke="hsl(var(--destructive))" strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="resolved"  name="Resolved"  stroke="hsl(160 84% 39%)"        strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="escalated" name="Escalated" stroke="#d97706"                 strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  {/* Category breakdown */}
                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">Open Items by Category</CardTitle>
                    </CardHeader>
                    <CardContent className="px-5 pb-4 space-y-3">
                      {categoryBreakdown.map(c => {
                        const total = categoryBreakdown.reduce((s, x) => s + x.amount, 0);
                        const pct = total > 0 ? (c.amount / total) * 100 : 0;
                        return (
                          <div key={c.cat} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-foreground">{c.cat}</span>
                              <div className="flex gap-3">
                                <span className="text-muted-foreground tabular-nums">{c.count} items</span>
                                <span className="font-semibold tabular-nums text-foreground">{fmtAmt(c.amount)}</span>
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

                  {/* Currency exposure */}
                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">Exposure by Currency</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-4">
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={165}>
                          <BarChart data={suspenseExposureByCurrency} margin={{ top: 4, right: 8, left: -8, bottom: 0 }} barSize={14}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis dataKey="currency" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={v => fmtAmt(v)} />
                            <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [fmtAmt(v)]} />
                            <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <Bar dataKey="pending"   name="Pending"   fill="hsl(var(--primary))"      radius={[2,2,0,0]} stackId="a" />
                            <Bar dataKey="escalated" name="Escalated" fill="hsl(var(--destructive))"  radius={[0,0,0,0]} stackId="a" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Workload snapshot */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-semibold">Analyst Workload Snapshot</CardTitle>
                      {unassignedPending.length > 0 && (
                        <Badge variant="outline" className="text-[10px] border-[hsl(var(--warning))]/40 text-[hsl(var(--warning))]">
                          {unassignedPending.length} unassigned
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="px-5 pb-4 space-y-3">
                    {workload.map(w => (
                      <div key={w.id} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                          <span className="text-xs font-semibold text-primary">{w.initials}</span>
                        </div>
                        <span className="text-xs font-medium flex-1 min-w-0 truncate">{w.name}</span>
                        <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden shrink-0">
                          <div className="h-full bg-primary rounded-full"
                            style={{ width: `${(w.pending / maxWorkload) * 100}%` }} />
                        </div>
                        <span className="text-xs font-bold tabular-nums w-5 text-right shrink-0">{w.pending}</span>
                        {w.resolved > 0 && (
                          <span className="text-[10px] text-[hsl(var(--success))] tabular-nums shrink-0 hidden md:block">
                            {w.resolved} done
                          </span>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ─── ITEMS ────────────────────────────────────────────── */}
              <TabsContent value="items" className="mt-5 space-y-4">
                <Card>
                  <CardContent className="px-4 py-3">
                    <div className="flex flex-col md:flex-row gap-3">
                      <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                        <Input placeholder="Search reference, category, assignee…"
                          className="pl-8 h-8 text-xs"
                          value={search} onChange={e => setSearch(e.target.value)} />
                      </div>
                      <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="h-8 text-xs w-[140px] shrink-0">
                          <Filter className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All statuses</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                          <SelectItem value="escalated">Escalated</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                        <SelectTrigger className="h-8 text-xs w-[160px] shrink-0">
                          <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All categories</SelectItem>
                          {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Select value={currencyFilter} onValueChange={setCurrencyFilter}>
                        <SelectTrigger className="h-8 text-xs w-[110px] shrink-0">
                          <SelectValue placeholder="CCY" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All currencies</SelectItem>
                          {currencies.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-0">
                    {filteredItems.length === 0 ? (
                      <div className="py-14 text-center">
                        <Activity className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                        <p className="text-sm font-medium text-foreground">No items match your filters</p>
                        <p className="text-xs text-muted-foreground mt-1">Try adjusting the status or category filter</p>
                      </div>
                    ) : (
                      <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-max">
                          <thead>
                            <tr className="border-b border-border bg-muted/30">
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Reference</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Category</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                                <div className="flex items-center gap-0.5">
                                  Amount <SortBtn active={sort.key === 'amount'} dir={sort.dir} onClick={() => sort.toggle('amount')} />
                                </div>
                              </th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">CCY</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                                <div className="flex items-center gap-0.5">
                                  Age <SortBtn active={sort.key === 'ageingDays'} dir={sort.dir} onClick={() => sort.toggle('ageingDays')} />
                                </div>
                              </th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Assignee</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Status</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                                <div className="flex items-center gap-0.5">
                                  Created <SortBtn active={sort.key === 'createdAt'} dir={sort.dir} onClick={() => sort.toggle('createdAt')} />
                                </div>
                              </th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredItems.map(item => {
                              const sm = STATUS_META[item.status];
                              return (
                                <tr key={item.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <p className="text-xs font-mono font-medium text-foreground">{item.transactionId}</p>
                                    <p className="text-[10px] text-muted-foreground">{item.runId}</p>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <div className="flex items-center gap-1.5">
                                      <span className="w-2 h-2 rounded-full shrink-0"
                                        style={{ backgroundColor: CAT_COLORS[item.category] ?? 'hsl(var(--primary))' }} />
                                      <span className="text-xs">{item.category}</span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <span className="text-sm font-bold tabular-nums text-foreground">
                                      {fmtAmt(item.amount, item.currency)}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <Badge variant="outline" className="text-xs">{item.currency}</Badge>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <Badge variant="outline" className={cn('text-xs', agingBadgeCls(item.ageingDays))}>
                                      <Clock className="w-3 h-3 mr-1" />{item.ageingDays}d
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    {item.assigneeName
                                      ? <span className="text-xs font-medium">{item.assigneeName}</span>
                                      : (
                                        <button
                                          className="text-xs text-primary flex items-center gap-1 hover:underline"
                                          onClick={() => { setAssignDialog(item); setAssigneeId(''); }}>
                                          <UserPlus className="w-3 h-3" />Assign
                                        </button>
                                      )}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <Badge variant="outline" className={cn('text-[10px]', sm.cls)}>{sm.label}</Badge>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap text-[10px] text-muted-foreground">
                                    {timeAgo(item.createdAt)}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    {item.status === 'pending' && (
                                      <div className="flex items-center gap-1">
                                        <Button variant="ghost" size="sm"
                                          className="h-6 text-[10px] text-[hsl(var(--success))] hover:text-[hsl(var(--success))]"
                                          onClick={() => { setResolveDialog(item); setResolveNote(''); }}>
                                          <CheckCircle2 className="w-3 h-3 mr-0.5" />Resolve
                                        </Button>
                                        <Button variant="ghost" size="sm"
                                          className="h-6 text-[10px] text-destructive hover:text-destructive"
                                          onClick={() => handleEscalate(item.id)}>
                                          Escalate
                                        </Button>
                                      </div>
                                    )}
                                    {item.status === 'resolved' && (
                                      <span className="text-[10px] text-muted-foreground">
                                        {item.resolvedAt ? timeAgo(item.resolvedAt) : '—'}
                                      </span>
                                    )}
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
                  Showing {filteredItems.length} of {items.length} items
                </p>
              </TabsContent>

              {/* ─── ANALYTICS ────────────────────────────────────────── */}
              <TabsContent value="analytics" className="mt-5 space-y-4">

                {/* Summary tiles */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    {
                      label: 'Largest Open Item',
                      value: fmtAmt(Math.max(...items.filter(i => i.status !== 'resolved').map(i => i.amount))),
                      sub: items.filter(i => i.status !== 'resolved').sort((a,b) => b.amount - a.amount)[0]?.category ?? '—',
                      cls: 'text-destructive',
                    },
                    {
                      label: 'Most Aged',
                      value: `${Math.max(...items.filter(i => i.status === 'pending').map(i => i.ageingDays))}d`,
                      sub: items.filter(i => i.status === 'pending').sort((a,b) => b.ageingDays - a.ageingDays)[0]?.transactionId ?? '—',
                      cls: 'text-[hsl(var(--warning))]',
                    },
                    {
                      label: 'Avg Resolution',
                      value: `${stats.resolutionRate}%`,
                      sub: `${stats.resolved} of ${stats.total} cleared`,
                      cls: 'text-[hsl(var(--success))]',
                    },
                    {
                      label: 'Categories Active',
                      value: String(categoryBreakdown.length),
                      sub: `${categories.length} categories total`,
                      cls: 'text-primary',
                    },
                  ].map(t => (
                    <Card key={t.label} className="h-full">
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">{t.label}</p>
                        <p className={cn('text-2xl font-bold mt-1 tabular-nums', t.cls)}>{t.value}</p>
                        <p className="text-[10px] text-muted-foreground mt-1 truncate">{t.sub}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Category amount bar */}
                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">Open Exposure by Category</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-4">
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={200}>
                          <BarChart data={categoryBreakdown} layout="vertical"
                            margin={{ top: 4, right: 16, left: 72, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                            <XAxis type="number" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={v => fmtAmt(v)} />
                            <YAxis type="category" dataKey="cat" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} width={68} />
                            <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [fmtAmt(v), 'Exposure']} />
                            <Bar dataKey="amount" name="Amount" radius={[0,3,3,0]}>
                              {categoryBreakdown.map((c, i) => (
                                <rect key={i} fill={CAT_COLORS[c.cat] ?? 'hsl(var(--primary))'} />
                              ))}
                            </Bar>
                            <Bar dataKey="amount" name="Amount" fill="hsl(var(--primary))" radius={[0,3,3,0]} />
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
                        <ResponsiveContainer width="100%" height={200}>
                          <BarChart data={suspenseCategoryTrend} margin={{ top: 4, right: 8, left: -16, bottom: 0 }} barSize={8}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis dataKey="week" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip {...TOOLTIP_STYLE} />
                            <Legend iconSize={8} wrapperStyle={{ fontSize: 10, paddingTop: 8 }} />
                            <Bar dataKey="Wire Transfer"  fill="hsl(var(--primary))"     radius={[2,2,0,0]} stackId="a" />
                            <Bar dataKey="FX Settlement"  fill="#7c3aed"                 radius={[0,0,0,0]} stackId="a" />
                            <Bar dataKey="SEPA Return"    fill="hsl(var(--destructive))" radius={[0,0,0,0]} stackId="a" />
                            <Bar dataKey="Nostro Funding" fill="hsl(160 84% 39%)"        radius={[0,0,0,0]} stackId="a" />
                            <Bar dataKey="Other"          fill="hsl(var(--muted-foreground))" radius={[2,2,0,0]} stackId="a" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Exposure by currency stacked */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-semibold">Currency Exposure Breakdown</CardTitle>
                      <span className="text-xs text-muted-foreground">Pending + Escalated</span>
                    </div>
                  </CardHeader>
                  <CardContent className="px-2 pb-4">
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={150}>
                        <BarChart data={suspenseExposureByCurrency} margin={{ top: 4, right: 8, left: -8, bottom: 0 }} barCategoryGap="30%">
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="currency" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={v => fmtAmt(v)} />
                          <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [fmtAmt(v)]} />
                          <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                          <Bar dataKey="pending"   name="Pending"   fill="hsl(var(--primary))"     radius={[0,0,0,0]} stackId="b" />
                          <Bar dataKey="escalated" name="Escalated" fill="hsl(var(--destructive))" radius={[2,2,0,0]} stackId="b" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ─── ASSIGNEES ────────────────────────────────────────── */}
              <TabsContent value="assignees" className="mt-5 space-y-4">

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Active Analysts',  value: analysts.length,                              cls: 'text-primary'                         },
                    { label: 'Unassigned Items', value: unassignedPending.length,                    cls: unassignedPending.length > 0 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(var(--success))]' },
                    { label: 'Max Workload',     value: `${Math.max(...workload.map(w => w.pending))}`, cls: 'text-foreground'                   },
                  ].map(s => (
                    <Card key={s.label} className="h-full">
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">{s.label}</p>
                        <p className={cn('text-3xl font-bold mt-2', s.cls)}>{s.value}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Analyst performance table */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Analyst Performance</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="w-full overflow-x-auto">
                      <table className="w-full min-w-max">
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            {['Analyst', 'Role', 'Pending', 'Resolved', 'Escalated', 'Workload', 'Status'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {workload.map(w => {
                            const total = w.pending + w.resolved + w.escalated;
                            return (
                              <tr key={w.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                                      <span className="text-[10px] font-bold text-primary">{w.initials}</span>
                                    </div>
                                    <span className="text-xs font-medium text-foreground">{w.name}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant="outline" className="text-[10px] capitalize">analyst</Badge>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-sm font-bold tabular-nums',
                                    w.pending > 3 ? 'text-[hsl(var(--warning))]' : 'text-foreground')}>
                                    {w.pending}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className="text-sm font-bold tabular-nums text-[hsl(var(--success))]">{w.resolved}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {w.escalated > 0
                                    ? <span className="text-sm font-bold tabular-nums text-destructive">{w.escalated}</span>
                                    : <span className="text-xs text-muted-foreground">—</span>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap w-36">
                                  <div className="space-y-0.5">
                                    <Progress value={total > 0 ? (w.pending / (stats.total / analysts.length + 2)) * 100 : 0}
                                      className={cn('h-1.5',
                                        w.pending > 4 ? '[&>div]:bg-[hsl(var(--warning))]' : '[&>div]:bg-primary')} />
                                    <span className="text-[10px] text-muted-foreground">{total} total assigned</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant={w.pending === 0 ? 'default' : 'secondary'} className="text-xs">
                                    {w.pending === 0 ? 'Clear' : 'Active'}
                                  </Badge>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Unassigned items */}
                {unassignedPending.length > 0 && (
                  <Card className="border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/[0.03]">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold text-[hsl(var(--warning))]">
                          Unassigned Pending Items
                        </CardTitle>
                        <Badge variant="outline"
                          className="text-[10px] border-[hsl(var(--warning))]/40 text-[hsl(var(--warning))]">
                          {unassignedPending.length} items
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-max">
                          <thead>
                            <tr className="border-b border-border bg-muted/30">
                              {['Reference', 'Category', 'Amount', 'Age', 'Action'].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {unassignedPending.map(item => (
                              <tr key={item.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{item.transactionId}</td>
                                <td className="px-4 py-3 text-xs whitespace-nowrap">{item.category}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className="text-sm font-bold tabular-nums">{fmtAmt(item.amount, item.currency)}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-xs font-semibold', agingColor(item.ageingDays))}>
                                    {item.ageingDays}d
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Button variant="ghost" size="sm"
                                    className="h-6 text-[10px] text-primary border border-primary/20"
                                    onClick={() => { setAssignDialog(item); setAssigneeId(''); }}>
                                    <UserPlus className="w-3 h-3 mr-1" />Assign
                                  </Button>
                                </td>
                              </tr>
                            ))}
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
                          data={workload.map(w => ({ name: w.name.split(' ')[0], pending: w.pending, resolved: w.resolved }))}
                          margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                          <Tooltip {...TOOLTIP_STYLE} />
                          <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                          <Bar dataKey="pending"  name="Pending"  fill="hsl(var(--primary))"    radius={[3,3,0,0]} />
                          <Bar dataKey="resolved" name="Resolved" fill="hsl(160 84% 39%)"        radius={[3,3,0,0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ─── ESCALATIONS ──────────────────────────────────────── */}
              <TabsContent value="escalations" className="mt-5 space-y-4">

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Total Escalated',   value: stats.escalated, cls: 'text-destructive', bg: 'bg-destructive/5 border-destructive/20' },
                    { label: 'Unassigned',         value: items.filter(i => i.status === 'escalated' && !i.assigneeId).length, cls: 'text-[hsl(var(--warning))]', bg: 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20' },
                    { label: 'Escalated Exposure', value: fmtAmt(items.filter(i => i.status === 'escalated').reduce((s, i) => s + i.amount, 0)), cls: 'text-destructive', bg: 'bg-destructive/5 border-destructive/20' },
                  ].map(s => (
                    <Card key={s.label} className={cn('h-full', s.bg)}>
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">{s.label}</p>
                        <p className={cn('text-2xl font-bold mt-2 tabular-nums', s.cls)}>{s.value}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <Card className="border-destructive/20 bg-destructive/[0.02]">
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold text-destructive">Escalated Items Detail</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    {items.filter(i => i.status === 'escalated').length === 0 ? (
                      <div className="py-10 text-center">
                        <CheckCircle2 className="w-8 h-8 text-[hsl(var(--success))] mx-auto mb-2" />
                        <p className="text-sm font-medium">No escalated items</p>
                      </div>
                    ) : (
                      <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-max">
                          <thead>
                            <tr className="border-b border-border bg-muted/30">
                              {['Reference', 'Category', 'Amount', 'CCY', 'Age', 'Assignee', 'Escalated At'].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {items.filter(i => i.status === 'escalated').map(item => (
                              <tr key={item.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap font-medium text-foreground">{item.transactionId}</td>
                                <td className="px-4 py-3 text-xs whitespace-nowrap">
                                  <div className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full shrink-0"
                                      style={{ backgroundColor: CAT_COLORS[item.category] ?? 'hsl(var(--primary))' }} />
                                    {item.category}
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className="text-sm font-bold tabular-nums text-destructive">{fmtAmt(item.amount, item.currency)}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant="outline" className="text-xs">{item.currency}</Badge>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant="outline" className={cn('text-xs', agingBadgeCls(item.ageingDays))}>
                                    {item.ageingDays}d
                                  </Badge>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs">
                                  {item.assigneeName ?? <span className="text-muted-foreground italic">Unassigned</span>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-[10px] text-muted-foreground">
                                  {timeAgo(item.createdAt)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Resolution vs escalation trend */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">14-Day Escalation vs Resolution Trend</CardTitle>
                  </CardHeader>
                  <CardContent className="px-2 pb-4">
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={160}>
                        <AreaChart data={suspenseResolutionTrend} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="hsl(160 84% 39%)" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="hsl(160 84% 39%)" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="escalatedGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="hsl(var(--destructive))" stopOpacity={0.18} />
                              <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="date" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                          <Tooltip {...TOOLTIP_STYLE} />
                          <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                          <Area type="monotone" dataKey="resolved"  name="Resolved"  stroke="hsl(160 84% 39%)"        fill="url(#resolvedGrad)"  strokeWidth={2} dot={false} />
                          <Area type="monotone" dataKey="escalated" name="Escalated" stroke="hsl(var(--destructive))" fill="url(#escalatedGrad)" strokeWidth={2} dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ─── ACTIVITY ─────────────────────────────────────────── */}
              <TabsContent value="activity" className="mt-5 space-y-4">

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Resolved Today', value: items.filter(i => i.resolvedAt && new Date(i.resolvedAt).toDateString() === new Date().toDateString()).length, cls: 'text-[hsl(var(--success))]', bg: 'bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20' },
                    { label: 'Created Today',  value: items.filter(i => new Date(i.createdAt).toDateString() === new Date().toDateString()).length, cls: 'text-primary', bg: '' },
                    { label: 'Avg Age Today',  value: `${stats.avgAgeing}d`, cls: stats.avgAgeing > 4 ? 'text-destructive' : 'text-foreground', bg: '' },
                  ].map(s => (
                    <Card key={s.label} className={cn('h-full', s.bg)}>
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">{s.label}</p>
                        <p className={cn('text-3xl font-bold mt-2 tabular-nums', s.cls)}>{s.value}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Resolution activity feed */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Resolution Activity Feed</CardTitle>
                  </CardHeader>
                  <CardContent className="px-5 pb-4">
                    {items.filter(i => i.resolvedAt).length === 0 ? (
                      <div className="py-8 text-center">
                        <Activity className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                        <p className="text-sm text-muted-foreground">No resolved items yet</p>
                      </div>
                    ) : (
                      <div className="space-y-0">
                        {items
                          .filter(i => i.resolvedAt)
                          .sort((a, b) => (b.resolvedAt ?? '').localeCompare(a.resolvedAt ?? ''))
                          .map((item, idx, arr) => (
                            <div key={item.id} className="flex items-start gap-3 py-3">
                              <div className="flex flex-col items-center shrink-0">
                                <div className="w-6 h-6 rounded-full bg-[hsl(var(--success))]/20 flex items-center justify-center shrink-0">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[hsl(var(--success))]" />
                                </div>
                                {idx < arr.length - 1 && (
                                  <div className="w-px flex-1 min-h-4 bg-border mt-1" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1 pb-1">
                                <div className="flex items-start justify-between gap-2 flex-wrap">
                                  <p className="text-xs font-semibold text-foreground">{item.transactionId}</p>
                                  <span className="text-[10px] text-muted-foreground shrink-0">
                                    {item.resolvedAt ? timeAgo(item.resolvedAt) : '—'}
                                  </span>
                                </div>
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                  {item.category} · {fmtAmt(item.amount, item.currency)} · {item.currency}
                                  {item.assigneeName && ` · resolved by ${item.assigneeName}`}
                                </p>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Separator />

                {/* All items by creation */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">All Items — Creation Timeline</CardTitle>
                  </CardHeader>
                  <CardContent className="px-5 pb-4">
                    <div className="space-y-0">
                      {[...items]
                        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                        .slice(0, 10)
                        .map((item, idx, arr) => {
                          const sm = STATUS_META[item.status];
                          return (
                            <div key={item.id} className="flex items-start gap-3 py-3">
                              <div className="flex flex-col items-center shrink-0">
                                <div className={cn('w-6 h-6 rounded-full flex items-center justify-center shrink-0',
                                  item.status === 'resolved'  ? 'bg-[hsl(var(--success))]/20' :
                                  item.status === 'escalated' ? 'bg-destructive/10' :
                                  'bg-[hsl(var(--warning))]/15')}>
                                  {item.status === 'resolved'  ? <CheckCircle2 className="w-3.5 h-3.5 text-[hsl(var(--success))]" /> :
                                   item.status === 'escalated' ? <AlertTriangle className="w-3.5 h-3.5 text-destructive" /> :
                                                                  <Clock className="w-3.5 h-3.5 text-[hsl(var(--warning))]" />}
                                </div>
                                {idx < arr.length - 1 && <div className="w-px flex-1 min-h-4 bg-border mt-1" />}
                              </div>
                              <div className="min-w-0 flex-1 pb-1">
                                <div className="flex items-start justify-between gap-2 flex-wrap">
                                  <p className="text-xs font-semibold text-foreground">{item.transactionId}</p>
                                  <Badge variant="outline" className={cn('text-[10px] shrink-0', sm.cls)}>{sm.label}</Badge>
                                </div>
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                  {item.category} · {fmtAmt(item.amount, item.currency)} · {timeAgo(item.createdAt)}
                                  {item.assigneeName ? ` · ${item.assigneeName}` : ' · Unassigned'}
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

          {/* ── Resolve Dialog ──────────────────────────────────────────── */}
          <Dialog open={!!resolveDialog} onOpenChange={() => { setResolveDialog(null); setResolveNote(''); }}>
            <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
              <DialogHeader>
                <DialogTitle>Resolve Suspense Item</DialogTitle>
              </DialogHeader>
              <div className="py-2 space-y-3">
                <div className="rounded-lg bg-muted/30 border border-border px-4 py-3 text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Reference</span>
                    <span className="font-mono font-medium">{resolveDialog?.transactionId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Amount</span>
                    <span className="font-bold">{resolveDialog ? fmtAmt(resolveDialog.amount, resolveDialog.currency) : '—'} {resolveDialog?.currency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Category</span>
                    <span>{resolveDialog?.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Ageing</span>
                    <span className={resolveDialog ? agingColor(resolveDialog.ageingDays) : ''}>{resolveDialog?.ageingDays}d</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-normal text-muted-foreground">Resolution note (optional)</label>
                  <Textarea
                    placeholder="Add a note explaining the resolution…"
                    className="text-xs resize-none"
                    rows={3}
                    value={resolveNote}
                    onChange={e => setResolveNote(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="secondary" size="sm" onClick={() => { setResolveDialog(null); setResolveNote(''); }}>
                  Cancel
                </Button>
                <Button size="sm" onClick={() => resolveDialog && handleResolve(resolveDialog.id)}>
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />Confirm Resolve
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* ── Assign Dialog ───────────────────────────────────────────── */}
          <Dialog open={!!assignDialog} onOpenChange={() => { setAssignDialog(null); setAssigneeId(''); }}>
            <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
              <DialogHeader>
                <DialogTitle>Assign Item</DialogTitle>
              </DialogHeader>
              <div className="py-2 space-y-3">
                <p className="text-sm text-muted-foreground">
                  Assign <span className="font-mono font-medium text-foreground">{assignDialog?.transactionId}</span> to an analyst.
                </p>
                <Select value={assigneeId} onValueChange={setAssigneeId}>
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Select analyst…" />
                  </SelectTrigger>
                  <SelectContent>
                    {analysts.map(u => {
                      const load = workload.find(w => w.id === u.id);
                      return (
                        <SelectItem key={u.id} value={u.id}>
                          <span className="flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 opacity-50" />
                            {u.name}
                            <span className="text-muted-foreground text-[10px]">({load?.pending ?? 0} pending)</span>
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button variant="secondary" size="sm" onClick={() => { setAssignDialog(null); setAssigneeId(''); }}>
                  Cancel
                </Button>
                <Button size="sm" disabled={!assigneeId} onClick={handleAssign}>
                  <UserPlus className="w-3.5 h-3.5 mr-1.5" />Assign
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Nostro Suspense"
        description="Suspense account items"
        columns={[] as ExportColumn[]}
        rows={[] as ExportRow[]}
      />
        </>
      )}
    </AppLayout>
  );
}
