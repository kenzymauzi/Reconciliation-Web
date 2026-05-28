import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  PlusCircle, Search, Download, MoreVertical, ExternalLink,
  ChevronLeft, ChevronRight, ChevronDown, TrendingUp, TrendingDown,
  CheckCircle2, XCircle, AlertTriangle, Clock, Loader2, Play,
  RefreshCw, Activity, BarChart2, Layers, Sigma, Timer,
  ArrowUpRight, Bot, FileWarning, ShieldAlert, Tag,
} from 'lucide-react';

import type { ReconciliationRun } from '@/types/types';
import { cn } from '@/lib/utils';
import { useRuns } from '@/hooks/useRuns';
import { useExceptions } from '@/hooks/useExceptions';
import { useMultipleChartData } from '@/hooks/useChartData';

// ─── Helpers ─────────────────────────────────────────────────────────────────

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

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; dot: string; icon: React.FC<{ className?: string }> }> = {
  completed: { label: 'Completed', color: 'text-emerald-400',      bg: 'bg-emerald-400/10',  dot: 'bg-emerald-400',      icon: CheckCircle2 },
  running:   { label: 'Running',   color: 'text-blue-400',         bg: 'bg-blue-400/10',     dot: 'bg-blue-400',         icon: Loader2 },
  failed:    { label: 'Failed',    color: 'text-destructive',      bg: 'bg-destructive/10',  dot: 'bg-destructive',      icon: XCircle },
  pending:   { label: 'Pending',   color: 'text-muted-foreground', bg: 'bg-muted',           dot: 'bg-muted-foreground', icon: Clock },
  paused:    { label: 'Paused',    color: 'text-muted-foreground', bg: 'bg-muted',           dot: 'bg-muted-foreground', icon: Clock },
};

const TYPE_CFG: Record<string, { label: string; color: string; bg: string }> = {
  standard: { label: 'Standard', color: 'text-primary',        bg: 'bg-primary/10' },
  nostro:   { label: 'Nostro',   color: 'text-purple-400',     bg: 'bg-purple-400/10' },
  batch:    { label: 'Batch',    color: 'text-amber-400',      bg: 'bg-amber-400/10' },
};

const SEV_CFG: Record<string, { color: string; bg: string; dot: string }> = {
  critical: { color: 'text-destructive',  bg: 'bg-destructive/10',  dot: 'bg-destructive' },
  high:     { color: 'text-orange-400',   bg: 'bg-orange-400/10',   dot: 'bg-orange-400' },
  medium:   { color: 'text-amber-400',    bg: 'bg-amber-400/10',    dot: 'bg-amber-400' },
  low:      { color: 'text-muted-foreground', bg: 'bg-muted',       dot: 'bg-muted-foreground' },
};

const EXC_STATUS_CFG: Record<string, { label: string; color: string }> = {
  open:        { label: 'Open',        color: 'text-destructive' },
  assigned:    { label: 'Assigned',    color: 'text-blue-400' },
  in_progress: { label: 'In Progress', color: 'text-amber-400' },
  in_review:   { label: 'In Review',   color: 'text-purple-400' },
  resolved:    { label: 'Resolved',    color: 'text-emerald-400' },
  escalated:   { label: 'Escalated',   color: 'text-orange-400' },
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

// ─── RunsTable (exported for reuse in RunDetailPage / NostroRunsPage) ─────────

export interface RunsTableProps {
  runs: ReconciliationRun[];
  variant?: 'standard' | 'nostro';
}

export function RunsTable({ runs, variant = 'standard' }: RunsTableProps) {
  const base = variant === 'nostro' ? 'preswift/nostro/' : '';
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-max">
        <thead>
          <tr className="border-b border-border bg-muted/30">
            {['Run Name', 'Status', 'Match Rate', 'Transactions', 'Exceptions', 'Variance', 'Created', ''].map(h => (
              <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {runs.length === 0
            ? <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-muted-foreground">No runs found</td></tr>
            : runs.map(run => (
              <tr key={run.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                <td className="px-4 py-3 whitespace-nowrap max-w-xs">
                  <Link to={`/${base}runs/${run.id}`} className="text-sm font-medium text-foreground hover:text-primary transition-colors flex items-center gap-1.5">
                    <span className="truncate max-w-[200px]">{run.name}</span>
                    <ExternalLink className="w-3 h-3 shrink-0 opacity-50" />
                  </Link>
                  <p className="text-xs text-muted-foreground mt-0.5">{run.currency} · {run.strategy}</p>
                  {run.status === 'running' && run.progress !== undefined && (
                    <Progress value={run.progress} className="h-1 mt-1.5 w-32" />
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap"><StatusBadge status={run.status} /></td>
                <td className="px-4 py-3 whitespace-nowrap"><MatchRateBar rate={run.matchRate} /></td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-muted-foreground tabular-nums">
                  {run.totalTransactions > 0 ? run.totalTransactions.toLocaleString() : '—'}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {run.exceptions > 0
                    ? <span className="text-sm text-amber-400 font-medium tabular-nums">{run.exceptions}</span>
                    : <span className="text-sm text-muted-foreground">—</span>}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-muted-foreground tabular-nums">
                  {run.variance > 0 ? `${run.currency} ${fmtVariance(run.variance)}` : '—'}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                  {new Date(run.createdAt).toLocaleDateString()}<br />
                  <span className="text-[10px]">{new Date(run.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground"><MoreVertical className="w-3.5 h-3.5" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild><Link to={`/${base}runs/${run.id}`}>View detail</Link></DropdownMenuItem>
                      <DropdownMenuItem asChild><Link to={`/${base}runs/${run.id}/pipeline`}>View pipeline</Link></DropdownMenuItem>
                      <DropdownMenuItem onClick={() => toast.info('Downloading…')}>Download files</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => toast.success(`Re-queued "${run.name}"`)}>Rerun</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Expandable run row (used in All Runs tab) ────────────────────────────────

function RunRow({ run }: { run: ReconciliationRun }) {
  const [expanded, setExpanded] = useState(false);
  const duration = fmtDuration(run.createdAt, run.completedAt);
  const typeCfg = TYPE_CFG[run.type] ?? TYPE_CFG.standard;

  return (
    <>
      <tr
        className={cn('border-b border-border/50 cursor-pointer transition-colors hover:bg-muted/20', expanded && 'bg-muted/10')}
        onClick={() => setExpanded(e => !e)}
      >
        <td className="py-3 px-4 whitespace-nowrap">
          <div className="flex items-center gap-2">
            <ChevronDown className={cn('w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform', !expanded && '-rotate-90')} />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{run.name}</p>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <Badge variant="outline" className="text-[10px] font-mono">{run.currency}</Badge>
                <span className={cn('text-[10px] font-medium px-1.5 py-0.5 rounded', typeCfg.bg, typeCfg.color)}>{typeCfg.label}</span>
                {run.tags?.map(t => <span key={t} className="text-[10px] text-muted-foreground">#{t}</span>)}
              </div>
            </div>
          </div>
        </td>
        <td className="py-3 px-4 whitespace-nowrap"><StatusBadge status={run.status} /></td>
        <td className="py-3 px-4 whitespace-nowrap">
          {run.status === 'running' && run.progress !== undefined
            ? <div className="flex items-center gap-2 w-28"><Progress value={run.progress} className="h-1.5 flex-1" /><span className="text-xs tabular-nums text-blue-400 font-medium">{run.progress}%</span></div>
            : <MatchRateBar rate={run.matchRate} />}
        </td>
        <td className="py-3 px-4 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{run.totalTransactions > 0 ? run.totalTransactions.toLocaleString() : '—'}</td>
        <td className="py-3 px-4 whitespace-nowrap">
          {run.exceptions > 0 ? <span className="text-xs text-amber-400 font-medium">{run.exceptions}</span> : <span className="text-xs text-muted-foreground">—</span>}
        </td>
        <td className="py-3 px-4 whitespace-nowrap text-xs tabular-nums text-muted-foreground">
          {run.variance > 0 ? <span className="text-destructive font-medium">{run.currency} {fmtVariance(run.variance)}</span> : <span className="text-emerald-400">—</span>}
        </td>
        <td className="py-3 px-4 whitespace-nowrap text-xs tabular-nums text-muted-foreground font-mono">{duration}</td>
        <td className="py-3 px-4 whitespace-nowrap text-xs text-muted-foreground">{new Date(run.createdAt).toLocaleString()}</td>
        <td className="py-3 px-4 whitespace-nowrap">
          <div className="flex gap-1" onClick={e => e.stopPropagation()}>
            <Button variant="ghost" size="icon" className="h-7 w-7" asChild title="Open detail">
              <Link to={`/runs/${run.id}`}><ArrowUpRight className="w-3.5 h-3.5" /></Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground"><MoreVertical className="w-3.5 h-3.5" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild><Link to={`/runs/${run.id}`}>View detail</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to={`/runs/${run.id}/pipeline`}>View pipeline</Link></DropdownMenuItem>
                <DropdownMenuItem onClick={() => toast.success(`Re-queued "${run.name}"`)}>Rerun</DropdownMenuItem>
                <DropdownMenuItem onClick={() => toast.info('Downloading…')}>Download files</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </td>
      </tr>

      {expanded && (
        <tr className="bg-muted/5 border-b border-border">
          <td colSpan={9} className="px-8 py-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
              {[
                { label: 'Matched',    value: run.matched.toLocaleString(),   color: 'text-emerald-400' },
                { label: 'Unmatched',  value: run.unmatched.toLocaleString(), color: 'text-destructive' },
                { label: 'Exceptions', value: run.exceptions.toLocaleString(), color: 'text-amber-400' },
                { label: 'Suspense',   value: run.suspense.toLocaleString(),  color: 'text-orange-400' },
                { label: 'Variance',   value: run.variance > 0 ? `${run.currency} ${fmtVariance(run.variance)}` : 'None', color: run.variance > 0 ? 'text-destructive' : 'text-emerald-400' },
              ].map(m => (
                <div key={m.label} className="bg-background border border-border rounded-lg p-3">
                  <p className="text-[11px] text-muted-foreground">{m.label}</p>
                  <p className={cn('text-base font-bold tabular-nums mt-0.5', m.color)}>{m.value}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground items-center">
              <span><span className="font-medium text-foreground">Strategy:</span> {run.strategy}</span>
              <span><span className="font-medium text-foreground">Sources:</span> {run.sourceA} → {run.sourceB}</span>
              <span><span className="font-medium text-foreground">By:</span> {run.createdBy}</span>
              <Button variant="ghost" size="sm" className="h-6 text-xs ml-auto" asChild>
                <Link to={`/runs/${run.id}`}>Full detail <ArrowUpRight className="w-3 h-3 ml-1" /></Link>
              </Button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const PAGE_SIZE = 8;

export default function RunsPage() {
  const { data: mockRuns } = useRuns();
  const { data: mockExceptions } = useExceptions();
  const { data: charts } = useMultipleChartData([
    'match_rate_trend','exception_trend','variance_trend','currency_exposure',
  ]);
  const matchRateTrendData   = (charts?.match_rate_trend   ?? []) as {date:string;rate:number}[];
  const exceptionTrendData   = (charts?.exception_trend    ?? []) as {date:string;exceptions:number;resolved:number}[];
  const varianceTrendData    = (charts?.variance_trend     ?? []) as {date:string;variance:number}[];
  const currencyExposureData = (charts?.currency_exposure  ?? []) as {currency:string;exposure:number;matched:number;pending:number}[];
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currencyFilter, setCurrencyFilter] = useState('all');
  const [typeFilter, setTypeFilter]     = useState('all');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    let runs = mockRuns;
    if (search)                     { const q = search.toLowerCase(); runs = runs.filter(r => r.name.toLowerCase().includes(q) || r.currency.toLowerCase().includes(q) || r.sourceA.toLowerCase().includes(q) || r.sourceB.toLowerCase().includes(q)); }
    if (statusFilter   !== 'all')   runs = runs.filter(r => r.status   === statusFilter);
    if (currencyFilter !== 'all')   runs = runs.filter(r => r.currency === currencyFilter);
    if (typeFilter     !== 'all')   runs = runs.filter(r => r.type     === typeFilter);
    return runs;
  }, [search, statusFilter, currencyFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const clearFilters = () => { setSearch(''); setStatusFilter('all'); setCurrencyFilter('all'); setTypeFilter('all'); setPage(1); };
  const [exportOpen, setExportOpen] = useState(false);

  const runsExportCols: ExportColumn[] = [
    { header: 'Run Name',    key: 'name',              width: 28 },
    { header: 'Status',      key: 'status',            width: 10 },
    { header: 'Type',        key: 'type',              width: 10 },
    { header: 'Match Rate',  key: 'matchRate',         width: 12 },
    { header: 'Exceptions',  key: 'exceptions',        width: 12 },
    { header: 'Transactions',key: 'totalTransactions', width: 14 },
    { header: 'Currency',    key: 'currency',          width: 10 },
    { header: 'Source A',    key: 'sourceA',           width: 18 },
    { header: 'Source B',    key: 'sourceB',           width: 18 },
    { header: 'Created At',  key: 'createdAt',         width: 20 },
  ];
  const runsExportRows: ExportRow[] = filtered.map(r => ({
    name:              r.name,
    status:            r.status,
    type:              r.type,
    matchRate:         `${r.matchRate}%`,
    exceptions:        r.exceptions,
    totalTransactions: r.totalTransactions,
    currency:          r.currency,
    sourceA:           r.sourceA,
    sourceB:           r.sourceB,
    createdAt:         r.createdAt,
  }));
  const hasFilters = search || statusFilter !== 'all' || currencyFilter !== 'all' || typeFilter !== 'all';

  // KPIs
  const completed   = mockRuns.filter(r => r.status === 'completed');
  const running     = mockRuns.filter(r => r.status === 'running');
  const pending     = mockRuns.filter(r => r.status === 'pending');
  const failed      = mockRuns.filter(r => r.status === 'failed');
  const avgMatch    = completed.length ? Math.round(completed.reduce((s, r) => s + r.matchRate, 0) / completed.length * 10) / 10 : 0;
  const totalVar    = mockRuns.reduce((s, r) => s + r.variance, 0);
  const totalExc    = mockRuns.reduce((s, r) => s + r.exceptions, 0);
  const totalTx     = mockRuns.reduce((s, r) => s + r.totalTransactions, 0);
  const openExc     = mockExceptions.filter(e => e.status === 'open' || e.status === 'in_progress').length;
  const todayRuns   = mockRuns.filter(r => r.createdAt.startsWith('2026-05-23')).length;
  const currencies  = [...new Set(mockRuns.map(r => r.currency))];

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Reconciliation Runs"
          guideKey="runs"
          description="Monitor, analyse and manage all reconciliation run executions"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" className="h-8 hidden md:flex" onClick={() => toast.info('Refreshing…')}>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Refresh
              </Button>
              <Button size="sm" className="h-8" asChild>
                <Link to="/new-run"><PlusCircle className="w-3.5 h-3.5 mr-1.5" />New Run</Link>
              </Button>
            </div>
          }
        >
          <Tabs value={activeTab} onValueChange={v => { setActiveTab(v); setPage(1); }}>
            <TabsList className="bg-muted/30 border border-border mb-5">
              <TabsTrigger value="overview"   className="gap-1.5"><Layers     className="w-3.5 h-3.5" />Overview</TabsTrigger>
              <TabsTrigger value="all"        className="gap-1.5"><Activity   className="w-3.5 h-3.5" />All Runs
                <span className="ml-1 bg-muted text-muted-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{mockRuns.length}</span>
              </TabsTrigger>
              <TabsTrigger value="active"     className="gap-1.5"><Play       className="w-3.5 h-3.5" />Active
                {running.length > 0 && <span className="ml-1 bg-blue-400/20 text-blue-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{running.length}</span>}
              </TabsTrigger>
              <TabsTrigger value="exceptions" className="gap-1.5"><FileWarning className="w-3.5 h-3.5" />Exceptions
                {openExc > 0 && <span className="ml-1 bg-amber-400/20 text-amber-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{openExc}</span>}
              </TabsTrigger>
              <TabsTrigger value="analytics"  className="gap-1.5"><BarChart2  className="w-3.5 h-3.5" />Analytics</TabsTrigger>
            </TabsList>

            {/* ──────────────────── OVERVIEW ──────────────────────────────── */}
            <TabsContent value="overview" className="mt-0 space-y-5">
              {/* KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KpiCard label="Total Runs"       value={mockRuns.length}       icon={Activity}      colorClass="bg-primary/10 text-primary"        sub="all time" />
                <KpiCard label="Avg Match Rate"   value={`${avgMatch}%`}        icon={TrendingUp}    colorClass="bg-emerald-400/10 text-emerald-400" trend="up" sub="completed runs" />
                <KpiCard label="Open Exceptions"  value={openExc}               icon={AlertTriangle} colorClass="bg-amber-400/10 text-amber-400"    trend="down" sub="need attention" />
                <KpiCard label="Total Variance"   value={`$${fmtVariance(totalVar)}`} icon={Sigma}  colorClass="bg-destructive/10 text-destructive" sub="unresolved" />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KpiCard label="Running Now"      value={running.length}        icon={Loader2}       colorClass="bg-blue-400/10 text-blue-400"      sub="live executions" />
                <KpiCard label="Pending"          value={pending.length}        icon={Timer}         colorClass="bg-muted text-muted-foreground"    sub="queued" />
                <KpiCard label="Failed"           value={failed.length}         icon={XCircle}       colorClass="bg-destructive/10 text-destructive" sub="require review" />
                <KpiCard label="Runs Today"       value={todayRuns}             icon={CheckCircle2}  colorClass="bg-emerald-400/10 text-emerald-400" sub="since 00:00 UTC" />
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance">Match Rate — 8 Day Trend</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-44 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={matchRateTrendData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <defs>
                            <linearGradient id="rMrGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis domain={[88, 100]} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={36} tickFormatter={v => `${v}%`} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}%`, 'Match Rate']} />
                          <Area type="monotone" dataKey="rate" stroke="hsl(var(--primary))" fill="url(#rMrGrad)" strokeWidth={2} dot={{ r: 3, fill: 'hsl(var(--primary))' }} />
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
                          <Bar dataKey="exceptions" name="Opened"   fill="#f59e0b" radius={[3, 3, 0, 0]} />
                          <Bar dataKey="resolved"   name="Resolved" fill="#34d399" radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Active runs + recent runs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm text-balance">Currently Running</CardTitle>
                      <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setActiveTab('active')}>View all <ChevronDown className="w-3 h-3 ml-1 -rotate-90" /></Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {running.map(r => (
                      <div key={r.id} className="p-3 rounded-lg border border-blue-400/20 bg-blue-400/5">
                        <div className="flex items-center justify-between mb-2">
                          <Link to={`/runs/${r.id}`} className="text-sm font-medium text-foreground hover:text-primary flex items-center gap-1.5">
                            {r.name}<ExternalLink className="w-3 h-3 opacity-50" />
                          </Link>
                          <Badge variant="outline" className="text-[10px] font-mono">{r.currency}</Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <Progress value={r.progress ?? 0} className="h-1.5 flex-1" />
                          <span className="text-xs text-blue-400 tabular-nums font-medium shrink-0">{r.progress}%</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1.5">{r.sourceA} → {r.sourceB}</p>
                      </div>
                    ))}
                    {running.length === 0 && <p className="text-sm text-muted-foreground py-4 text-center">No runs currently executing</p>}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm text-balance">Recent Runs</CardTitle>
                      <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setActiveTab('all')}>All runs <ChevronDown className="w-3 h-3 ml-1 -rotate-90" /></Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-1 p-0">
                    {mockRuns.slice(0, 5).map(r => (
                      <div key={r.id} className="flex items-center gap-3 px-4 py-2.5 border-b border-border/50 last:border-0 hover:bg-muted/10">
                        <StatusBadge status={r.status} />
                        <div className="flex-1 min-w-0">
                          <Link to={`/runs/${r.id}`} className="text-xs font-medium text-foreground hover:text-primary truncate block">{r.name}</Link>
                          <p className="text-[10px] text-muted-foreground">{r.currency} · {new Date(r.createdAt).toLocaleString()}</p>
                        </div>
                        <MatchRateBar rate={r.matchRate} />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              {/* Transaction coverage */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-balance">Run Summary by Type</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Type', 'Count', 'Total Transactions', 'Avg Match Rate', 'Total Exceptions', 'Total Variance'].map(h => (
                            <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase text-muted-foreground tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(['standard', 'nostro', 'batch'] as const).map(type => {
                          const typeRuns = mockRuns.filter(r => r.type === type);
                          if (!typeRuns.length) return null;
                          const tc = TYPE_CFG[type];
                          const avgMR = typeRuns.filter(r => r.matchRate > 0).length
                            ? Math.round(typeRuns.filter(r => r.matchRate > 0).reduce((s, r) => s + r.matchRate, 0) / typeRuns.filter(r => r.matchRate > 0).length * 10) / 10
                            : 0;
                          return (
                            <tr key={type} className="border-b border-border/50 hover:bg-muted/10">
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={cn('text-xs font-medium px-2 py-0.5 rounded', tc.bg, tc.color)}>{tc.label}</span>
                              </td>
                              <td className="px-4 py-3 text-sm tabular-nums text-foreground font-medium whitespace-nowrap">{typeRuns.length}</td>
                              <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground whitespace-nowrap">{typeRuns.reduce((s, r) => s + r.totalTransactions, 0).toLocaleString()}</td>
                              <td className="px-4 py-3 whitespace-nowrap"><MatchRateBar rate={avgMR} /></td>
                              <td className="px-4 py-3 text-sm tabular-nums text-amber-400 font-medium whitespace-nowrap">{typeRuns.reduce((s, r) => s + r.exceptions, 0)}</td>
                              <td className="px-4 py-3 text-sm tabular-nums text-destructive whitespace-nowrap">{typeRuns.reduce((s, r) => s + r.variance, 0) > 0 ? `$${fmtVariance(typeRuns.reduce((s, r) => s + r.variance, 0))}` : '—'}</td>
                            </tr>
                          );
                        })}
                        <tr className="bg-muted/20 font-medium">
                          <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">All Types</td>
                          <td className="px-4 py-3 text-sm tabular-nums text-foreground whitespace-nowrap">{mockRuns.length}</td>
                          <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground whitespace-nowrap">{totalTx.toLocaleString()}</td>
                          <td className="px-4 py-3 whitespace-nowrap"><MatchRateBar rate={avgMatch} /></td>
                          <td className="px-4 py-3 text-sm tabular-nums text-amber-400 whitespace-nowrap">{totalExc}</td>
                          <td className="px-4 py-3 text-sm tabular-nums text-destructive whitespace-nowrap">${fmtVariance(totalVar)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ──────────────────── ALL RUNS ──────────────────────────────── */}
            <TabsContent value="all" className="mt-0">
              {/* Filters */}
              <div className="flex flex-wrap gap-2 mb-4 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search runs…" className="h-9 pl-8 text-sm w-52" />
                </div>
                <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
                  <SelectTrigger className="h-9 w-36 text-sm"><SelectValue placeholder="Status" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="running">Running</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={currencyFilter} onValueChange={v => { setCurrencyFilter(v); setPage(1); }}>
                  <SelectTrigger className="h-9 w-28 text-sm"><SelectValue placeholder="CCY" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All CCY</SelectItem>
                    {currencies.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={typeFilter} onValueChange={v => { setTypeFilter(v); setPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue placeholder="Type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="standard">Standard</SelectItem>
                    <SelectItem value="nostro">Nostro</SelectItem>
                    <SelectItem value="batch">Batch</SelectItem>
                  </SelectContent>
                </Select>
                {hasFilters && <Button variant="ghost" size="sm" className="h-9 text-xs text-muted-foreground" onClick={clearFilters}>Clear filters</Button>}
                <div className="ml-auto flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{filtered.length} of {mockRuns.length} runs</span>
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Run / Type / Tags', 'Status', 'Match Rate / Progress', 'Transactions', 'Exceptions', 'Variance', 'Duration', 'Started', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase text-muted-foreground tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {paginated.map(r => <RunRow key={r.id} run={r} />)}
                        {paginated.length === 0 && (
                          <tr><td colSpan={9} className="px-4 py-12 text-center text-sm text-muted-foreground">No runs match the current filters</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Pagination */}
              <div className="flex items-center justify-between text-xs text-muted-foreground mt-3">
                <span>Showing {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}</span>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" disabled={page === 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="w-4 h-4" /></Button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                    <Button key={p} variant={p === page ? 'default' : 'ghost'} size="icon" className="h-8 w-8 text-xs" onClick={() => setPage(p)}>{p}</Button>
                  ))}
                  <Button variant="ghost" size="icon" className="h-8 w-8" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight className="w-4 h-4" /></Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1 px-1">Click any row to expand matched / unmatched / suspense / variance breakdown</p>
            </TabsContent>

            {/* ──────────────────── ACTIVE ────────────────────────────────── */}
            <TabsContent value="active" className="mt-0 space-y-4">
              {/* Running */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />Running ({running.length})
                </h3>
                {running.length === 0 && (
                  <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No runs currently executing</CardContent></Card>
                )}
                <div className="space-y-3">
                  {running.map(r => (
                    <Card key={r.id} className="border-blue-400/20 bg-blue-400/5">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="min-w-0">
                            <Link to={`/runs/${r.id}`} className="text-sm font-semibold text-foreground hover:text-primary flex items-center gap-1.5">
                              {r.name}<ExternalLink className="w-3 h-3 opacity-50 shrink-0" />
                            </Link>
                            <p className="text-xs text-muted-foreground mt-0.5">{r.sourceA} → {r.sourceB}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge variant="outline" className="text-[10px] font-mono">{r.currency}</Badge>
                            <span className={cn('text-[10px] font-medium px-1.5 py-0.5 rounded', TYPE_CFG[r.type].bg, TYPE_CFG[r.type].color)}>{TYPE_CFG[r.type].label}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 mb-3">
                          <Progress value={r.progress ?? 0} className="h-2 flex-1" />
                          <span className="text-sm text-blue-400 tabular-nums font-bold shrink-0 w-10 text-right">{r.progress}%</span>
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-xs">
                          <div><p className="text-muted-foreground">Strategy</p><p className="font-medium text-foreground mt-0.5 truncate">{r.strategy}</p></div>
                          <div><p className="text-muted-foreground">Started</p><p className="font-medium text-foreground mt-0.5">{new Date(r.createdAt).toLocaleTimeString()}</p></div>
                          <div><p className="text-muted-foreground">By</p><p className="font-medium text-foreground mt-0.5">{r.createdBy}</p></div>
                        </div>
                        <div className="flex gap-2 mt-3 pt-3 border-t border-blue-400/20">
                          <Button size="sm" variant="ghost" className="h-7 text-xs" asChild><Link to={`/runs/${r.id}`}>View detail</Link></Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs" asChild><Link to={`/runs/${r.id}/pipeline`}>Pipeline</Link></Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive ml-auto" onClick={() => toast.error(`Cancelling "${r.name}"…`)}>Cancel</Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Pending */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />Pending ({pending.length})
                </h3>
                {pending.length === 0 && (
                  <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No pending runs</CardContent></Card>
                )}
                <div className="space-y-2">
                  {pending.map(r => (
                    <Card key={r.id}>
                      <CardContent className="p-4 flex items-center gap-4">
                        <Clock className="w-5 h-5 text-muted-foreground shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">{r.name}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{r.sourceA} → {r.sourceB} · {r.currency}</p>
                        </div>
                        <p className="text-xs text-muted-foreground shrink-0">{new Date(r.createdAt).toLocaleString()}</p>
                        <Button size="sm" className="h-7 text-xs shrink-0" onClick={() => toast.success(`"${r.name}" started`)}>
                          <Play className="w-3 h-3 mr-1" />Start
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Quick start CTA */}
              <Card className="border-dashed border-2 border-border">
                <CardContent className="py-8 flex flex-col items-center text-center gap-3">
                  <div className="p-3 rounded-full bg-primary/10">
                    <PlusCircle className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Start a new reconciliation run</p>
                    <p className="text-xs text-muted-foreground mt-1">Configure sources, matching strategy, and tolerance thresholds</p>
                  </div>
                  <Button size="sm" className="mt-1" onClick={() => navigate('/new-run')}>
                    <PlusCircle className="w-3.5 h-3.5 mr-1.5" />New Run
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ──────────────────── EXCEPTIONS ────────────────────────────── */}
            <TabsContent value="exceptions" className="mt-0">
              {/* Summary strip */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
                {(['critical', 'high', 'medium', 'low'] as const).map(sev => {
                  const cnt = mockExceptions.filter(e => e.severity === sev).length;
                  const cfg = SEV_CFG[sev];
                  return (
                    <div key={sev} className={cn('flex items-center gap-3 p-3 rounded-lg border', cfg.bg)}>
                      <ShieldAlert className={cn('w-4 h-4 shrink-0', cfg.color)} />
                      <div>
                        <p className={cn('text-lg font-bold tabular-nums leading-none', cfg.color)}>{cnt}</p>
                        <p className="text-[11px] text-muted-foreground capitalize mt-0.5">{sev}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Exception', 'Run', 'Severity', 'Status', 'Amount', 'Assignee', 'AI Suggestion', 'Created', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase text-muted-foreground tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {mockExceptions.map(exc => {
                          const sev = SEV_CFG[exc.severity];
                          const est = EXC_STATUS_CFG[exc.status] ?? { label: exc.status, color: 'text-muted-foreground' };
                          const run = mockRuns.find(r => r.id === exc.runId);
                          return (
                            <tr key={exc.id} className="border-b border-border/50 hover:bg-muted/20">
                              <td className="px-4 py-3 max-w-xs whitespace-nowrap">
                                <p className="text-sm font-medium text-foreground">{exc.title}</p>
                                <p className="text-[11px] text-muted-foreground mt-0.5 truncate max-w-[200px]">{exc.description}</p>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {run
                                  ? <Link to={`/runs/${run.id}`} className="text-xs text-primary hover:underline flex items-center gap-1">{run.name}<ExternalLink className="w-2.5 h-2.5" /></Link>
                                  : <span className="text-xs text-muted-foreground">{exc.runId}</span>}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full', sev.bg, sev.color)}>
                                  <span className={cn('w-1.5 h-1.5 rounded-full', sev.dot)} />
                                  {exc.severity}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={cn('text-xs font-medium', est.color)}>{est.label}</span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-destructive font-medium">
                                {exc.amount > 0 ? `${exc.currency} ${exc.amount.toLocaleString()}` : '—'}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {exc.assigneeName
                                  ? <span className="text-xs text-foreground">{exc.assigneeName}</span>
                                  : <span className="text-xs text-muted-foreground italic">Unassigned</span>}
                              </td>
                              <td className="px-4 py-3 max-w-[180px]">
                                {exc.aiSuggestion
                                  ? <div className="flex items-start gap-1.5">
                                      <Bot className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                                      <p className="text-[11px] text-muted-foreground truncate max-w-[160px]">{exc.aiSuggestion}</p>
                                    </div>
                                  : <span className="text-xs text-muted-foreground">—</span>}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                                {new Date(exc.createdAt).toLocaleString()}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex gap-1">
                                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toast.success('Exception resolved')}>Resolve</Button>
                                  <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => toast.info('Assigned')}>Assign</Button>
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
            </TabsContent>

            {/* ──────────────────── ANALYTICS ─────────────────────────────── */}
            <TabsContent value="analytics" className="mt-0 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Match Rate — 8 Day Trend</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-52 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={matchRateTrendData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <defs>
                            <linearGradient id="rMrGrad2" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis domain={[88, 100]} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={36} tickFormatter={v => `${v}%`} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}%`, 'Match Rate']} />
                          <Area type="monotone" dataKey="rate" stroke="hsl(var(--primary))" fill="url(#rMrGrad2)" strokeWidth={2} dot={{ r: 3, fill: 'hsl(var(--primary))' }} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Variance Exposure — 8 Day</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-52 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={varianceTrendData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <defs>
                            <linearGradient id="rVarGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="hsl(var(--destructive))" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis tickFormatter={v => `$${fmtVariance(v)}`} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={52} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`$${fmtVariance(v)}`, 'Variance']} />
                          <Area type="monotone" dataKey="variance" stroke="hsl(var(--destructive))" fill="url(#rVarGrad)" strokeWidth={2} dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Exceptions — 8 Day</CardTitle></CardHeader>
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

                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Currency Exposure &amp; Pending</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-52 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={currencyExposureData} layout="vertical" margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                          <XAxis type="number" tickFormatter={v => fmtVariance(v)} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis type="category" dataKey="currency" tick={{ fontSize: 11 }} stroke="hsl(var(--border))" width={32} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [fmtVariance(v), '']} />
                          <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8, fontSize: 11 }} />
                          <Bar dataKey="matched" name="Matched" fill="hsl(var(--primary))" radius={[0, 3, 3, 0]} stackId="a" />
                          <Bar dataKey="pending" name="Pending" fill="#f59e0b"              radius={[0, 3, 3, 0]} stackId="a" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Per-run financial table */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Per-Run Financial Detail</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Run', 'Type', 'CCY', 'Transactions', 'Matched', 'Unmatched', 'Exceptions', 'Suspense', 'Variance', 'Match Rate'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase text-muted-foreground tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {mockRuns.filter(r => r.status === 'completed').map(r => {
                          const tc = TYPE_CFG[r.type];
                          return (
                            <tr key={r.id} className="border-b border-border/50 hover:bg-muted/10">
                              <td className="px-4 py-3 text-sm font-medium text-foreground whitespace-nowrap">
                                <Link to={`/runs/${r.id}`} className="hover:text-primary flex items-center gap-1">{r.name}<ExternalLink className="w-2.5 h-2.5 opacity-50" /></Link>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap"><span className={cn('text-[10px] font-medium px-1.5 py-0.5 rounded', tc.bg, tc.color)}>{tc.label}</span></td>
                              <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="text-[10px] font-mono">{r.currency}</Badge></td>
                              <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground whitespace-nowrap">{r.totalTransactions.toLocaleString()}</td>
                              <td className="px-4 py-3 text-xs tabular-nums text-emerald-400 font-medium whitespace-nowrap">{r.matched.toLocaleString()}</td>
                              <td className="px-4 py-3 text-xs tabular-nums text-destructive font-medium whitespace-nowrap">{r.unmatched.toLocaleString()}</td>
                              <td className="px-4 py-3 text-xs tabular-nums text-amber-400 font-medium whitespace-nowrap">{r.exceptions}</td>
                              <td className="px-4 py-3 text-xs tabular-nums text-orange-400 font-medium whitespace-nowrap">{r.suspense}</td>
                              <td className="px-4 py-3 text-xs tabular-nums text-destructive whitespace-nowrap">{r.variance > 0 ? `${r.currency} ${fmtVariance(r.variance)}` : '—'}</td>
                              <td className="px-4 py-3 whitespace-nowrap"><MatchRateBar rate={r.matchRate} /></td>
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


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Reconciliation Runs"
        description={`${filtered.length} runs · current filter applied`}
        columns={runsExportCols}
        rows={runsExportRows}
      />
        </>
      )}
    </AppLayout>
  );
}
