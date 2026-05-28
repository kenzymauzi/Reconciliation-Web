// @ts-nocheck
import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import {
  SmartPagination, FilterChips, VolumeBanner,
  type FilterChip,
} from '@/components/ui/smart-pagination';

import { cn } from '@/lib/utils';
import { useRuns } from '@/hooks/useRuns';
import { useChartData } from '@/hooks/useChartData';
import {
  Search, Download, RefreshCw, MoreVertical, Play, Pause, Eye,
  CheckCircle2, AlertTriangle, Clock, Activity, Layers,
  Database, Zap, ShieldAlert, TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Config ───────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  completed: { label: 'Completed', color: 'text-emerald-400', bg: 'bg-emerald-400/10', dot: 'bg-emerald-400' },
  running:   { label: 'Running',   color: 'text-blue-400',    bg: 'bg-blue-400/10',    dot: 'bg-blue-400'   },
  failed:    { label: 'Failed',    color: 'text-destructive', bg: 'bg-destructive/10', dot: 'bg-destructive' },
  pending:   { label: 'Pending',   color: 'text-muted-foreground', bg: 'bg-muted',     dot: 'bg-muted-foreground' },
};

const SWIFT_CFG: Record<string, { label: string; color: string; bg: string }> = {
  confirmed: { label: 'Confirmed', color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  pending:   { label: 'Pending',   color: 'text-amber-400',   bg: 'bg-amber-400/10'  },
  rejected:  { label: 'Rejected',  color: 'text-destructive', bg: 'bg-destructive/10' },
  none:      { label: 'N/A',       color: 'text-muted-foreground', bg: 'bg-muted'     },
};

const DEFAULT_PAGE_SIZE = 50;

function fmtV(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function handleAsyncExport(entity: string, count: number) {
  if (count > 10_000) {
    toast.info(`Exporting ${fmtV(count)} ${entity}`, {
      description: 'Large export queued. You will receive an email when the file is ready.',
      duration: 6000,
    });
  } else {
    toast.success(`Exporting ${fmtV(count)} ${entity}…`);
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.pending;
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full', cfg.bg, cfg.color)}>
      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', status === 'running' ? `${cfg.dot} animate-pulse` : cfg.dot)} />
      {cfg.label}
    </span>
  );
}

function SwiftBadge({ status }: { status?: string }) {
  const cfg = SWIFT_CFG[status ?? 'none'] ?? SWIFT_CFG.none;
  return (
    <span className={cn('text-[10px] font-medium px-2 py-0.5 rounded-full', cfg.bg, cfg.color)}>{cfg.label}</span>
  );
}

function KpiCard({ label, value, sub, colorClass, Icon }: { label: string; value: string | number; sub?: string; colorClass: string; Icon: React.FC<{ className?: string }> }) {
  return (
    <Card className="h-full">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={cn('text-2xl font-bold tabular-nums mt-0.5', colorClass)}>{typeof value === 'number' ? value.toLocaleString() : value}</p>
            {sub && <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>}
          </div>
          <div className={cn('w-9 h-9 rounded-full flex items-center justify-center shrink-0', 'bg-muted/40')}>
            <Icon className={cn('w-4 h-4', colorClass)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Simulated nostro run rows ─────────────────────────────────────────────────

interface NostroRunRow {
  id: string;
  name: string;
  nostroAccount: string;
  bic: string;
  currency: string;
  status: string;
  swiftStatus?: string;
  totalTransactions: number;
  matched: number;
  unmatched: number;
  breakCount: number;
  matchRate: number;
  variance: number;
  triggeredBy: string;
  createdAt: string;
  completedAt?: string;
  progress?: number;
}



// Simulated totals (from API metadata in prod)
const SIM_TOTAL_RUNS   = 47_832;
const SIM_TOTAL_TX     = 28_400_000;
const SIM_ACTIVE_RUNS  = 4;
const SIM_BREAKS_TODAY = 23_104;



// Weekly trend data (simulated)
const weeklyTrend = [
  { day: 'Mon', runs: 312, breaks: 4821, matchRate: 97.1, txVol: 4200000 },
  { day: 'Tue', runs: 298, breaks: 3944, matchRate: 97.8, txVol: 3800000 },
  { day: 'Wed', runs: 341, breaks: 5102, matchRate: 96.9, txVol: 4700000 },
  { day: 'Thu', runs: 287, breaks: 3287, matchRate: 98.1, txVol: 3500000 },
  { day: 'Fri', runs: 364, breaks: 6024, matchRate: 96.4, txVol: 5100000 },
  { day: 'Sat', runs:  88, breaks:  841, matchRate: 99.1, txVol:  900000 },
  { day: 'Sun', runs:  62, breaks:  520, matchRate: 99.4, txVol:  700000 },
];

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function NostroRunsPage() {
  const { data: allRuns } = useRuns();
  const mockRuns = allRuns.filter(r => r.type === 'nostro' || r.type === 'standard');
  const mockNostroRuns: NostroRunRow[] = mockRuns.map((r, i) => ({
    id: r.id,
    name: r.name,
    nostroAccount: `NOST-${['USD', 'EUR', 'GBP', 'JPY', 'CHF'][i % 5]}-${1000 + i}`,
    bic: ['CHASUS33', 'DEUTDEFF', 'BARCGB22', 'MHCBJPJT', 'CRESCHZZ'][i % 5],
    currency: r.currency,
    status: r.status,
    swiftStatus: (['confirmed', 'pending', 'none', 'rejected', 'confirmed'] as const)[i % 5],
    totalTransactions: r.totalTransactions,
    matched: r.matched,
    unmatched: r.unmatched,
    breakCount: r.exceptions,
    matchRate: r.matchRate,
    variance: r.variance,
    triggeredBy: r.createdBy,
    createdAt: r.createdAt,
    completedAt: r.completedAt,
    progress: r.progress,
  }));
  const mockBreaks = mockNostroRuns.filter(r => r.breakCount > 0).map((r, i) => ({
    id: `BRK-${r.id}-${i}`,
    nostroAccount: r.nostroAccount,
    bic: r.bic,
    currency: r.currency,
    breakCount: r.breakCount,
    totalVariance: r.variance,
    severity: (['critical', 'high', 'medium', 'low'] as const)[i % 4],
    runId: r.id,
    runName: r.name,
    openedAt: r.createdAt,
    status: (['open', 'investigating', 'escalated', 'resolved'] as const)[i % 4],
  }));
  const { data: matchRateTrendData } = useChartData<unknown[]>('nostro_match_rate_trend');
  const [exportOpen, setExportOpen] = useState(false);

  const [activeTab, setActiveTab] = useState('overview');

  // ── All Runs filters ──
  const [search, setSearch]       = useState('');
  const [status, setStatus]       = useState('all');
  const [swift, setSwift]         = useState('all');
  const [currency, setCurrency]   = useState('all');
  const [sortBy, setSortBy]       = useState('createdAt');
  const [page, setPage]           = useState(1);
  const [pageSize, setPageSize]   = useState(DEFAULT_PAGE_SIZE);

  // ── Active tab ──
  const [activePage, setActivePage] = useState(1);

  // ── Breaks tab filters ──
  const [brkSearch, setBrkSearch]   = useState('');
  const [brkSeverity, setBrkSeverity] = useState('all');
  const [brkStatus, setBrkStatus]   = useState('all');
  const [brkPage, setBrkPage]       = useState(1);
  const [brkPageSize, setBrkPageSize] = useState(25);

  // Filtered runs
  const filteredRuns = useMemo(() => {
    let runs = mockNostroRuns;
    if (search) { const q = search.toLowerCase(); runs = runs.filter(r => r.name.toLowerCase().includes(q) || r.id.toLowerCase().includes(q) || r.nostroAccount.toLowerCase().includes(q) || r.bic.toLowerCase().includes(q)); }
    if (status   !== 'all') runs = runs.filter(r => r.status      === status);
    if (swift    !== 'all') runs = runs.filter(r => (r.swiftStatus ?? 'none') === swift);
    if (currency !== 'all') runs = runs.filter(r => r.currency     === currency);
    if (sortBy === 'createdAt') runs = [...runs].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    else if (sortBy === 'matchRate')  runs = [...runs].sort((a, b) => b.matchRate - a.matchRate);
    else if (sortBy === 'variance')   runs = [...runs].sort((a, b) => b.variance  - a.variance);
    else if (sortBy === 'breakCount') runs = [...runs].sort((a, b) => b.breakCount - a.breakCount);
    return runs;
  }, [search, status, swift, currency, sortBy]);

  const runTotal    = search || status !== 'all' || swift !== 'all' || currency !== 'all'
    ? filteredRuns.length
    : SIM_TOTAL_RUNS;
  const pageData    = filteredRuns.slice((page - 1) * Math.min(pageSize, filteredRuns.length), page * Math.min(pageSize, filteredRuns.length));

  // Run filter chips
  const runChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    if (status   !== 'all') chips.push({ key: 'st',  label: `Status: ${status}`,   onRemove: () => { setStatus('all'); setPage(1); } });
    if (swift    !== 'all') chips.push({ key: 'sw',  label: `SWIFT: ${swift}`,     onRemove: () => { setSwift('all'); setPage(1); } });
    if (currency !== 'all') chips.push({ key: 'cy',  label: `CCY: ${currency}`,    onRemove: () => { setCurrency('all'); setPage(1); } });
    if (search)              chips.push({ key: 'q',   label: `"${search}"`,         onRemove: () => { setSearch(''); setPage(1); } });
    return chips;
  }, [status, swift, currency, search]);

  // Active runs
  const activeRuns = mockNostroRuns.filter(r => r.status === 'running' || r.status === 'pending');
  const activePageData = activeRuns.slice((activePage - 1) * 25, activePage * 25);

  // Filtered breaks
  const filteredBreaks = useMemo(() => {
    let b = mockBreaks;
    if (brkSearch)             { const q = brkSearch.toLowerCase(); b = b.filter(x => x.nostroAccount.toLowerCase().includes(q) || x.bic.toLowerCase().includes(q)); }
    if (brkSeverity !== 'all') b = b.filter(x => x.severity === brkSeverity);
    if (brkStatus   !== 'all') b = b.filter(x => x.status   === brkStatus);
    return b;
  }, [brkSearch, brkSeverity, brkStatus]);

  const brkTotal    = brkSearch || brkSeverity !== 'all' || brkStatus !== 'all'
    ? filteredBreaks.length
    : SIM_BREAKS_TODAY;
  const brkPageData = filteredBreaks.slice((brkPage - 1) * Math.min(brkPageSize, filteredBreaks.length), brkPage * Math.min(brkPageSize, filteredBreaks.length));

  const brkChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    if (brkSeverity !== 'all') chips.push({ key: 'sev', label: `Severity: ${brkSeverity}`, onRemove: () => { setBrkSeverity('all'); setBrkPage(1); } });
    if (brkStatus   !== 'all') chips.push({ key: 'st',  label: `Status: ${brkStatus}`,     onRemove: () => { setBrkStatus('all');   setBrkPage(1); } });
    if (brkSearch)              chips.push({ key: 'q',   label: `"${brkSearch}"`,            onRemove: () => { setBrkSearch('');      setBrkPage(1); } });
    return chips;
  }, [brkSeverity, brkStatus, brkSearch]);

  // Analytics — account breakdown
  const accountBreakdown = mockNostroRuns.slice(0, 6).map(r => ({
    account: r.nostroAccount,
    matched: r.matched,
    unmatched: r.unmatched,
    breaks: r.breakCount,
  }));

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Nostro Reconciliation"
          guideKey="nostro_runs"
          description={`Monitoring ${fmtV(SIM_TOTAL_TX)} transactions across ${fmtV(SIM_TOTAL_RUNS)} runs`}
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" className="h-8" onClick={() => toast.success('Nostro run triggered')}>
                <Play className="w-3.5 h-3.5 mr-1.5" />New Run
              </Button>
              <Button variant="ghost" size="sm" className="h-8" onClick={() => setExportOpen(true)}>
                <Download className="w-3.5 h-3.5 mr-1.5" />Export
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toast.success('Refreshed')}>
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
            </div>
          }
        >
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
            <KpiCard label="Total Runs"         value={fmtV(SIM_TOTAL_RUNS)}   sub="all time"              colorClass="text-foreground"   Icon={Activity}     />
            <KpiCard label="Active Now"         value={SIM_ACTIVE_RUNS}         sub="running or pending"    colorClass="text-blue-400"     Icon={Zap}          />
            <KpiCard label="Breaks Today"       value={fmtV(SIM_BREAKS_TODAY)}  sub="requiring attention"   colorClass="text-amber-400"    Icon={AlertTriangle} />
            <KpiCard label="Transactions / Day" value={fmtV(SIM_TOTAL_TX / 7)}  sub="7-day avg"             colorClass="text-primary"      Icon={Database}     />
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-muted/30 border border-border mb-5">
              <TabsTrigger value="overview"  className="gap-1.5"><Layers       className="w-3.5 h-3.5" />Overview</TabsTrigger>
              <TabsTrigger value="all-runs"  className="gap-1.5"><Activity     className="w-3.5 h-3.5" />All Runs
                <span className="ml-1 bg-muted text-muted-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{fmtV(SIM_TOTAL_RUNS)}</span>
              </TabsTrigger>
              <TabsTrigger value="active"    className="gap-1.5"><Zap          className="w-3.5 h-3.5" />Active
                {SIM_ACTIVE_RUNS > 0 && <span className="ml-1 bg-blue-400/20 text-blue-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{SIM_ACTIVE_RUNS}</span>}
              </TabsTrigger>
              <TabsTrigger value="breaks"    className="gap-1.5"><ShieldAlert  className="w-3.5 h-3.5" />Breaks
                <span className="ml-1 bg-amber-400/20 text-amber-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{fmtV(SIM_BREAKS_TODAY)}</span>
              </TabsTrigger>
              <TabsTrigger value="analytics" className="gap-1.5"><TrendingUp  className="w-3.5 h-3.5" />Analytics</TabsTrigger>
            </TabsList>

            {/* ── OVERVIEW ─────────────────────────────────────────────── */}
            <TabsContent value="overview" className="mt-0 space-y-4">
              {/* Active runs live ticker */}
              {activeRuns.length > 0 && (
                <div className="rounded-lg border border-blue-400/20 bg-blue-400/5 p-4 space-y-3">
                  <p className="text-xs font-semibold text-blue-400 flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                    {activeRuns.length} Run{activeRuns.length > 1 ? 's' : ''} In Progress — Real-time status
                  </p>
                  {activeRuns.slice(0, 3).map(r => (
                    <div key={r.id} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground font-mono w-24 truncate shrink-0">{r.nostroAccount}</span>
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-blue-400 rounded-full transition-all duration-500" style={{ width: `${r.progress ?? 10}%` }} />
                      </div>
                      <span className="text-xs text-blue-400 tabular-nums w-8 text-right shrink-0">{r.progress ?? '?'}%</span>
                      <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">{fmtV(r.totalTransactions)} tx</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Match rate trend */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Match Rate Trend — 8 Days</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-48 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={matchRateTrendData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <defs>
                            <linearGradient id="nrMrGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis domain={[88, 100]} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={36} tickFormatter={v => `${v}%`} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}%`, 'Match Rate']} />
                          <Area type="monotone" dataKey="rate" stroke="hsl(var(--primary))" fill="url(#nrMrGrad)" strokeWidth={2} dot={{ r: 3, fill: 'hsl(var(--primary))' }} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Weekly tx volume */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Weekly Transaction Volume</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-48 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={weeklyTrend} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis tickFormatter={v => fmtV(v)} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={40} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [fmtV(v), 'Transactions']} />
                          <Bar dataKey="txVol" name="Volume" fill="hsl(var(--primary))" fillOpacity={0.7} radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Weekly breaks + match rate combined */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Daily Breaks vs Match Rate — This Week</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-44 w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={weeklyTrend} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                        <YAxis yAxisId="left"  tickFormatter={v => fmtV(v)} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={40} />
                        <YAxis yAxisId="right" orientation="right" domain={[94, 100]} tickFormatter={v => `${v}%`} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={36} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                        <Bar yAxisId="left"  dataKey="breaks"    name="Breaks"      fill="#f59e0b" fillOpacity={0.7} radius={[3, 3, 0, 0]} />
                        <Bar yAxisId="right" dataKey="matchRate" name="Match Rate %" fill="#34d399" fillOpacity={0.7} radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── ALL RUNS ─────────────────────────────────────────────── */}
            <TabsContent value="all-runs" className="mt-0 space-y-3">
              <VolumeBanner
                total={SIM_TOTAL_RUNS}
                entity="nostro runs"
                filtered={runChips.length > 0 ? filteredRuns.length : undefined}
                pageSize={pageSize}
              />

              {/* Filters */}
              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Account, BIC, run name…" className="h-9 pl-8 text-sm w-56" />
                </div>
                <Select value={status} onValueChange={v => { setStatus(v); setPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="running">Running</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={swift} onValueChange={v => { setSwift(v); setPage(1); }}>
                  <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All SWIFT</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={currency} onValueChange={v => { setCurrency(v); setPage(1); }}>
                  <SelectTrigger className="h-9 w-28 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All CCY</SelectItem>
                    {['USD', 'EUR', 'GBP', 'JPY', 'CHF'].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="createdAt">Sort: Newest</SelectItem>
                    <SelectItem value="matchRate">Sort: Match Rate</SelectItem>
                    <SelectItem value="variance">Sort: Variance</SelectItem>
                    <SelectItem value="breakCount">Sort: Break Count</SelectItem>
                  </SelectContent>
                </Select>
                <div className="ml-auto flex gap-2">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <FilterChips chips={runChips} onClearAll={() => { setSearch(''); setStatus('all'); setSwift('all'); setCurrency('all'); setPage(1); }} />

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Run', 'Nostro Account', 'BIC', 'CCY', 'Status', 'SWIFT', 'Total Tx', 'Match Rate', 'Breaks', 'Variance', 'Triggered By', 'Started', ''].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {pageData.length === 0
                          ? <tr><td colSpan={13} className="px-4 py-10 text-center text-sm text-muted-foreground">No runs match filters</td></tr>
                          : pageData.map(r => (
                            <tr key={r.id} className="border-b border-border/50 hover:bg-muted/20">
                              <td className="px-4 py-3 whitespace-nowrap">
                                <p className="text-sm font-medium text-foreground">{r.name}</p>
                                <p className="text-[11px] text-muted-foreground font-mono">{r.id}</p>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs font-mono text-muted-foreground">{r.nostroAccount}</td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs font-mono text-muted-foreground">{r.bic}</td>
                              <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="text-[10px]">{r.currency}</Badge></td>
                              <td className="px-4 py-3 whitespace-nowrap"><StatusBadge status={r.status} /></td>
                              <td className="px-4 py-3 whitespace-nowrap"><SwiftBadge status={r.swiftStatus} /></td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{fmtV(r.totalTransactions)}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <div className="w-14 h-1.5 bg-muted rounded-full overflow-hidden">
                                    <div className={cn('h-full rounded-full', r.matchRate >= 95 ? 'bg-emerald-400' : r.matchRate >= 80 ? 'bg-amber-400' : 'bg-destructive')} style={{ width: `${r.matchRate}%` }} />
                                  </div>
                                  <span className={cn('text-xs tabular-nums font-medium', r.matchRate >= 95 ? 'text-emerald-400' : r.matchRate >= 80 ? 'text-amber-400' : 'text-destructive')}>{r.matchRate}%</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-amber-400 font-medium">{r.breakCount > 0 ? r.breakCount.toLocaleString() : '—'}</td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-destructive font-medium">{r.variance > 0 ? `${r.currency} ${fmtV(r.variance)}` : '—'}</td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{r.triggeredBy}</td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleString()}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-7 w-7"><MoreVertical className="w-3.5 h-3.5" /></Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem asChild><Link to={`/runs/${r.id}`}><Eye className="w-3.5 h-3.5 mr-2" />View Detail</Link></DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => toast.success('Re-queued')}><RefreshCw className="w-3.5 h-3.5 mr-2" />Rerun</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => { if (r.status === 'running') toast.success('Paused'); }}><Pause className="w-3.5 h-3.5 mr-2" />Pause</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setExportOpen(true)}><Download className="w-3.5 h-3.5 mr-2" />Export</DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <SmartPagination
                page={page} pageSize={pageSize} total={runTotal}
                onPage={p => setPage(p)}
                onPageSize={ps => { setPageSize(ps); setPage(1); }}
                className="mt-2"
              />
              {SIM_TOTAL_RUNS > 10_000 && (
                <p className="text-[11px] text-muted-foreground mt-1 px-1">
                  Page {page} of {Math.ceil(runTotal / pageSize).toLocaleString()} · {fmtV(SIM_TOTAL_RUNS)} total nostro runs in system
                </p>
              )}
            </TabsContent>

            {/* ── ACTIVE ───────────────────────────────────────────────── */}
            <TabsContent value="active" className="mt-0 space-y-4">
              {activeRuns.length === 0 ? (
                <Card><CardContent className="p-12 text-center text-muted-foreground text-sm">No active runs at this time</CardContent></Card>
              ) : (
                <>
                  <div className="rounded-lg border border-blue-400/20 bg-blue-400/5 px-4 py-2.5 flex items-center gap-2 text-xs text-blue-400">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse shrink-0" />
                    <span>{activeRuns.length} run{activeRuns.length > 1 ? 's' : ''} in progress · Processing {fmtV(activeRuns.reduce((s, r) => s + r.totalTransactions, 0))} total transactions</span>
                  </div>

                  <div className="space-y-3">
                    {activePageData.map(r => (
                      <Card key={r.id}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4 flex-wrap">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-sm font-semibold text-foreground">{r.name}</p>
                                <StatusBadge status={r.status} />
                                <Badge variant="outline" className="text-[10px]">{r.currency}</Badge>
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">{r.nostroAccount} · {r.bic}</p>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                                <Link to={`/runs/${r.id}`}><Eye className="w-3 h-3 mr-1" />Detail</Link>
                              </Button>
                              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toast.success(`Run ${r.id} paused`)}>
                                <Pause className="w-3 h-3 mr-1" />Pause
                              </Button>
                            </div>
                          </div>
                          <div className="mt-3">
                            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                              <span>{fmtV((r.progress ?? 0) / 100 * r.totalTransactions)} of {fmtV(r.totalTransactions)} transactions</span>
                              <span className="text-blue-400 tabular-nums">{r.progress ?? 0}%</span>
                            </div>
                            <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-blue-400 rounded-full transition-all duration-500" style={{ width: `${r.progress ?? 0}%` }} />
                            </div>
                          </div>
                          <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-400" />Matched: {fmtV(r.matched)}</span>
                            <span className="flex items-center gap-1"><AlertTriangle className="w-3 h-3 text-amber-400" />Exceptions: {r.breakCount}</span>
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3 text-muted-foreground" />Started {new Date(r.createdAt).toLocaleTimeString()}</span>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  <SmartPagination
                    page={activePage} pageSize={25} total={activeRuns.length}
                    onPage={setActivePage} compact
                    className="mt-2"
                  />
                </>
              )}
            </TabsContent>

            {/* ── BREAKS ───────────────────────────────────────────────── */}
            <TabsContent value="breaks" className="mt-0 space-y-3">
              <VolumeBanner
                total={SIM_BREAKS_TODAY}
                entity="breaks today"
                filtered={brkChips.length > 0 ? filteredBreaks.length : undefined}
                pageSize={brkPageSize}
              />

              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={brkSearch} onChange={e => { setBrkSearch(e.target.value); setBrkPage(1); }} placeholder="Account or BIC…" className="h-9 pl-8 text-sm w-48" />
                </div>
                <Select value={brkSeverity} onValueChange={v => { setBrkSeverity(v); setBrkPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Severity</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={brkStatus} onValueChange={v => { setBrkStatus(v); setBrkPage(1); }}>
                  <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="investigating">Investigating</SelectItem>
                    <SelectItem value="escalated">Escalated</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
                <div className="ml-auto">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <FilterChips chips={brkChips} onClearAll={() => { setBrkSearch(''); setBrkSeverity('all'); setBrkStatus('all'); setBrkPage(1); }} />

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Break', 'Nostro Account', 'BIC', 'CCY', 'Severity', 'Status', 'Break Count', 'Variance', 'Run', 'Opened', ''].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {brkPageData.length === 0
                          ? <tr><td colSpan={11} className="px-4 py-10 text-center text-sm text-muted-foreground">No breaks match filters</td></tr>
                          : brkPageData.map(b => {
                            const sevColors: Record<string, string> = { critical: 'text-destructive', high: 'text-orange-400', medium: 'text-amber-400', low: 'text-muted-foreground' };
                            const sevBgs: Record<string, string>    = { critical: 'bg-destructive/10', high: 'bg-orange-400/10', medium: 'bg-amber-400/10', low: 'bg-muted' };
                            const stColors: Record<string, string>  = { open: 'text-destructive', investigating: 'text-amber-400', escalated: 'text-orange-400', resolved: 'text-emerald-400' };
                            return (
                              <tr key={b.id} className="border-b border-border/50 hover:bg-muted/20">
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-muted-foreground">{b.id}</td>
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-foreground">{b.nostroAccount}</td>
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-muted-foreground">{b.bic}</td>
                                <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="text-[10px]">{b.currency}</Badge></td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-[11px] font-medium px-2 py-0.5 rounded-full capitalize', sevBgs[b.severity], sevColors[b.severity])}>{b.severity}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-xs font-medium capitalize', stColors[b.status])}>{b.status}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-amber-400 font-medium">{b.breakCount.toLocaleString()}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-destructive font-medium">{b.currency} {fmtV(b.totalVariance)}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{b.runName}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{new Date(b.openedAt).toLocaleString()}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex gap-1">
                                    <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                                      <Link to={`/runs/${b.runId}`}>View Run</Link>
                                    </Button>
                                    <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => toast.success('Break escalated')}>Escalate</Button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <SmartPagination
                page={brkPage} pageSize={brkPageSize} total={brkTotal}
                onPage={p => setBrkPage(p)}
                onPageSize={ps => { setBrkPageSize(ps); setBrkPage(1); }}
                className="mt-2"
              />
            </TabsContent>

            {/* ── ANALYTICS ────────────────────────────────────────────── */}
            <TabsContent value="analytics" className="mt-0 space-y-4">
              {/* Summary KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Avg Match Rate',    value: `${(weeklyTrend.reduce((s, d) => s + d.matchRate, 0) / weeklyTrend.length).toFixed(1)}%`, color: 'text-emerald-400' },
                  { label: 'Peak Daily Tx',      value: fmtV(Math.max(...weeklyTrend.map(d => d.txVol))),                                         color: 'text-primary'     },
                  { label: 'Peak Daily Breaks',  value: Math.max(...weeklyTrend.map(d => d.breaks)).toLocaleString(),                              color: 'text-amber-400'   },
                  { label: 'Runs This Week',     value: weeklyTrend.reduce((s, d) => s + d.runs, 0).toLocaleString(),                             color: 'text-foreground'  },
                ].map(k => (
                  <div key={k.label} className="bg-muted/20 rounded-lg border border-border/50 p-3">
                    <p className="text-[11px] text-muted-foreground">{k.label}</p>
                    <p className={cn('text-xl font-bold tabular-nums mt-0.5', k.color)}>{k.value}</p>
                  </div>
                ))}
              </div>

              {/* Account breakdown */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Account-Level Breakdown</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-52 w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={accountBreakdown} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                        <XAxis type="number" tickFormatter={fmtV} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                        <YAxis type="category" dataKey="account" tick={{ fontSize: 9 }} stroke="hsl(var(--border))" width={88} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [fmtV(v), '']} />
                        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                        <Bar dataKey="matched"   name="Matched"   stackId="a" fill="#34d399" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="unmatched" name="Unmatched" stackId="a" fill="#f87171" radius={[0, 3, 3, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Weekly summary table */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Weekly Performance Summary</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Day', 'Runs', 'Transaction Volume', 'Breaks', 'Match Rate'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {weeklyTrend.map(d => (
                          <tr key={d.day} className="border-b border-border/50 hover:bg-muted/10">
                            <td className="px-4 py-3 text-sm font-medium text-foreground whitespace-nowrap">{d.day}</td>
                            <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground whitespace-nowrap">{d.runs.toLocaleString()}</td>
                            <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground whitespace-nowrap">{fmtV(d.txVol)}</td>
                            <td className="px-4 py-3 text-xs tabular-nums text-amber-400 font-medium whitespace-nowrap">{d.breaks.toLocaleString()}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                                  <div className={cn('h-full rounded-full', d.matchRate >= 97 ? 'bg-emerald-400' : d.matchRate >= 95 ? 'bg-amber-400' : 'bg-destructive')} style={{ width: `${d.matchRate - 90}%` }} />
                                </div>
                                <span className={cn('text-xs font-medium tabular-nums', d.matchRate >= 97 ? 'text-emerald-400' : d.matchRate >= 95 ? 'text-amber-400' : 'text-destructive')}>{d.matchRate}%</span>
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
          </Tabs>


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Nostro Runs"
        description="Reconciliation runs export"
        columns={[] as ExportColumn[]}
        rows={[] as ExportRow[]}
      />
        </>
      )}
    </AppLayout>
  );
}
