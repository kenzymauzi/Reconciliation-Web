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
  PieChart, Pie, Cell, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import {
  SmartPagination, FilterChips, VolumeBanner,
  type FilterChip,
} from '@/components/ui/smart-pagination';
import { mockExceptions as rawExceptions } from '@/lib/mock-exceptions';
import { cn } from '@/lib/utils';
import {
  Search, Download, RefreshCw, MoreVertical, User,
  CheckCircle2, XCircle, AlertTriangle, Clock, Activity,
  ShieldAlert, Bot, Layers, TrendingUp, Eye, UserCheck,
  MessageSquare,
} from 'lucide-react';
import { toast } from 'sonner';

// ─── Types ────────────────────────────────────────────────────────────────────

const SEV_CFG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  critical: { label: 'Critical', color: 'text-destructive', bg: 'bg-destructive/10', dot: 'bg-destructive' },
  high:     { label: 'High',     color: 'text-orange-400',  bg: 'bg-orange-400/10',  dot: 'bg-orange-400' },
  medium:   { label: 'Medium',   color: 'text-amber-400',   bg: 'bg-amber-400/10',   dot: 'bg-amber-400'  },
  low:      { label: 'Low',      color: 'text-muted-foreground', bg: 'bg-muted',     dot: 'bg-muted-foreground' },
};

const STATUS_CFG: Record<string, { label: string; color: string; bg: string }> = {
  open:              { label: 'Open',             color: 'text-destructive',      bg: 'bg-destructive/10' },
  assigned:          { label: 'Assigned',          color: 'text-blue-400',         bg: 'bg-blue-400/10'    },
  in_progress:       { label: 'In Progress',       color: 'text-amber-400',        bg: 'bg-amber-400/10'   },
  in_review:         { label: 'In Review',         color: 'text-purple-400',       bg: 'bg-purple-400/10'  },
  pending_approval:  { label: 'Pending Approval',  color: 'text-cyan-400',         bg: 'bg-cyan-400/10'    },
  resolved:          { label: 'Resolved',          color: 'text-emerald-400',      bg: 'bg-emerald-400/10' },
  escalated:         { label: 'Escalated',         color: 'text-orange-400',       bg: 'bg-orange-400/10'  },
};

const CATEGORY_COLORS: Record<string, string> = {
  'Amount Mismatch':    '#f87171',
  'Date Discrepancy':   '#fb923c',
  'Missing Entry':      '#f59e0b',
  'Counterparty Error': '#60a5fa',
  'Duplicate':          '#a78bfa',
  'Other':              '#94a3b8',
};

const LIFECYCLE_STAGES = [
  { key: 'open',             label: 'Open',             icon: XCircle,       color: 'text-destructive', bg: 'bg-destructive/10' },
  { key: 'assigned',         label: 'Assigned',         icon: User,          color: 'text-blue-400',    bg: 'bg-blue-400/10'    },
  { key: 'in_progress',      label: 'In Progress',      icon: Activity,      color: 'text-amber-400',   bg: 'bg-amber-400/10'   },
  { key: 'in_review',        label: 'In Review',        icon: Eye,           color: 'text-purple-400',  bg: 'bg-purple-400/10'  },
  { key: 'pending_approval', label: 'Pending Approval', icon: UserCheck,     color: 'text-cyan-400',    bg: 'bg-cyan-400/10'    },
  { key: 'resolved',         label: 'Resolved',         icon: CheckCircle2,  color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
];

// ─── Simulated totals (real app: from API metadata) ───────────────────────────
const SIM_TOTAL_EXCEPTIONS   = 23_104;
const SIM_OPEN_EXCEPTIONS    = 8_412;
const SIM_PENDING_EXCEPTIONS = 1_247;
const SIM_RESOLVED_TODAY     = 3_891;

// Exception trend data (last 7 days)
const exceptionTrend = [
  { date: 'May 17', raised: 2840, resolved: 2650 },
  { date: 'May 18', raised: 3120, resolved: 2890 },
  { date: 'May 19', raised: 2950, resolved: 3100 },
  { date: 'May 20', raised: 3450, resolved: 3210 },
  { date: 'May 21', raised: 4120, resolved: 3740 },
  { date: 'May 22', raised: 3780, resolved: 4020 },
  { date: 'May 23', raised: 2840, resolved: 3891 },
];

// Category breakdown
const categoryData = [
  { name: 'Amount Mismatch',    value: 8240, sla: '4h',  avgResolution: 3.2 },
  { name: 'Date Discrepancy',   value: 4810, sla: '6h',  avgResolution: 5.1 },
  { name: 'Missing Entry',      value: 3920, sla: '8h',  avgResolution: 7.4 },
  { name: 'Counterparty Error', value: 2890, sla: '4h',  avgResolution: 4.8 },
  { name: 'Duplicate',          value: 1940, sla: '2h',  avgResolution: 1.6 },
  { name: 'Other',              value: 1304, sla: '24h', avgResolution: 18.2 },
];

// SLA stats
const slaSummary = [
  { label: 'Within SLA', count: 17840, pct: 77, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  { label: 'SLA Warning', count: 3264,  pct: 14, color: 'text-amber-400',   bg: 'bg-amber-400/10'   },
  { label: 'SLA Breached', count: 2000, pct: 9,  color: 'text-destructive', bg: 'bg-destructive/10' },
];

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

function SeverityBadge({ severity }: { severity: string }) {
  const cfg = SEV_CFG[severity] ?? SEV_CFG.low;
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full', cfg.bg, cfg.color)}>
      <span className={cn('w-1.5 h-1.5 rounded-full', cfg.dot)} />{cfg.label}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.open;
  return (
    <span className={cn('text-[11px] font-medium px-2 py-0.5 rounded-full', cfg.bg, cfg.color)}>{cfg.label}</span>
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
          <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-muted/40">
            <Icon className={cn('w-4 h-4', colorClass)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Shared table component ───────────────────────────────────────────────────

interface ExcTableProps {
  data: typeof rawExceptions;
  emptyMsg?: string;
  showRun?: boolean;
}

function ExcTable({ data, emptyMsg = 'No exceptions match filters', showRun }: ExcTableProps) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-max">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {['Exception', 'Severity', 'Status', 'Category', 'Variance', showRun && 'Run', 'Assignee', 'AI Suggestion', 'Raised', 'Actions'].filter(Boolean).map(h => (
                  <th key={h as string} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h as string}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.length === 0
                ? <tr><td colSpan={showRun ? 10 : 9} className="px-4 py-10 text-center text-sm text-muted-foreground">{emptyMsg}</td></tr>
                : data.map(exc => (
                  <tr key={exc.id} className="border-b border-border/50 hover:bg-muted/20">
                    <td className="px-4 py-3 whitespace-nowrap max-w-xs">
                      <p className="text-sm font-medium text-foreground">{exc.title}</p>
                      <p className="text-[11px] text-muted-foreground font-mono">{exc.id}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap"><SeverityBadge severity={exc.priority} /></td>
                    <td className="px-4 py-3 whitespace-nowrap"><StatusBadge status={exc.status} /></td>
                    <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="text-[10px]">{exc.category ?? 'Other'}</Badge></td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-destructive font-medium">
                      {(exc.variance ?? exc.referenceAmount ?? 0) > 0 ? `${exc.currency} ${(exc.variance ?? exc.referenceAmount ?? 0).toLocaleString()}` : '—'}
                    </td>
                    {showRun && <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground font-mono">{exc.runId ?? '—'}</td>}
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                      {exc.assigneeName
                        ? <span className="flex items-center gap-1"><User className="w-3 h-3" />{exc.assigneeName}</span>
                        : <span className="italic text-muted-foreground/60">Unassigned</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap max-w-[180px]">
                      <span className="text-xs text-muted-foreground">—</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{new Date(exc.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                          <Link to={`/exceptions/${exc.id}`}>View</Link>
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7"><MoreVertical className="w-3.5 h-3.5" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => toast.success('Assigned')}><User className="w-3.5 h-3.5 mr-2" />Assign</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toast.success('Resolved')}><CheckCircle2 className="w-3.5 h-3.5 mr-2" />Resolve</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toast.success('Escalated')}><AlertTriangle className="w-3.5 h-3.5 mr-2" />Escalate</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toast.info('Comment added')}><MessageSquare className="w-3.5 h-3.5 mr-2" />Add Comment</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ExceptionsPage() {
  const [activeTab, setActiveTab] = useState('overview');

  // ── All Exceptions filter/pagination state ──
  const [search, setSearch]         = useState('');
  const [severity, setSeverity]     = useState('all');
  const [status, setStatus]         = useState('all');
  const [category, setCategory]     = useState('all');
  const [runFilter, setRunFilter]   = useState('');
  const [page, setPage]             = useState(1);
  const [pageSize, setPageSize]     = useState(50);

  // ── Open/Active tab state ──
  const [openSearch, setOpenSearch]     = useState('');
  const [openSeverity, setOpenSeverity] = useState('all');
  const [openPage, setOpenPage]         = useState(1);
  const [openPageSize, setOpenPageSize] = useState(25);

  // ── Pending Approval tab state ──
  const [pendSearch, setPendSearch]     = useState('');
  const [pendPage, setPendPage]         = useState(1);
  const [pendPageSize, setPendPageSize] = useState(25);

  // ── Analytics sort ──
  const [analyticsCat, setAnalyticsCat] = useState('all');

  // ─── Derived data ─────────────────────────────────────────────────────────

  const allFiltered = useMemo(() => {
    let excs = rawExceptions;
    if (search)            { const q = search.toLowerCase(); excs = excs.filter(e => e.title.toLowerCase().includes(q) || e.id.toLowerCase().includes(q) || (e.assigneeName ?? '').toLowerCase().includes(q)); }
    if (severity !== 'all') excs = excs.filter(e => e.priority === severity);
    if (status   !== 'all') excs = excs.filter(e => e.status   === status);
    if (category !== 'all') excs = excs.filter(e => e.category === category);
    if (runFilter)          { const q = runFilter.toLowerCase(); excs = excs.filter(e => (e.runId ?? '').toLowerCase().includes(q)); }
    return excs;
  }, [search, severity, status, category, runFilter]);

  const allTotal  = search || severity !== 'all' || status !== 'all' || category !== 'all' || runFilter
    ? allFiltered.length
    : SIM_TOTAL_EXCEPTIONS;
  const allPageData = allFiltered.slice((page - 1) * Math.min(pageSize, allFiltered.length), page * Math.min(pageSize, allFiltered.length));

  const allChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    if (severity !== 'all') chips.push({ key: 'sev', label: `Severity: ${severity}`, onRemove: () => { setSeverity('all'); setPage(1); } });
    if (status   !== 'all') chips.push({ key: 'st',  label: `Status: ${STATUS_CFG[status]?.label ?? status}`, onRemove: () => { setStatus('all'); setPage(1); } });
    if (category !== 'all') chips.push({ key: 'cat', label: `Category: ${category}`, onRemove: () => { setCategory('all'); setPage(1); } });
    if (runFilter)           chips.push({ key: 'run', label: `Run: ${runFilter}`,     onRemove: () => { setRunFilter(''); setPage(1); } });
    if (search)              chips.push({ key: 'q',   label: `"${search}"`,           onRemove: () => { setSearch(''); setPage(1); } });
    return chips;
  }, [severity, status, category, runFilter, search]);

  // Open/Active
  const openExceptions = useMemo(() => {
    let excs = rawExceptions.filter(e => e.status === 'open' || e.status === 'assigned' || e.status === 'in_progress');
    if (openSearch)             { const q = openSearch.toLowerCase(); excs = excs.filter(e => e.title.toLowerCase().includes(q) || e.id.toLowerCase().includes(q)); }
    if (openSeverity !== 'all') excs = excs.filter(e => e.priority === openSeverity);
    return excs;
  }, [openSearch, openSeverity]);

  const openTotal    = openSearch || openSeverity !== 'all' ? openExceptions.length : SIM_OPEN_EXCEPTIONS;
  const openPageData = openExceptions.slice((openPage - 1) * Math.min(openPageSize, openExceptions.length), openPage * Math.min(openPageSize, openExceptions.length));

  const openChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    if (openSeverity !== 'all') chips.push({ key: 'sev', label: `Severity: ${openSeverity}`, onRemove: () => { setOpenSeverity('all'); setOpenPage(1); } });
    if (openSearch)              chips.push({ key: 'q',   label: `"${openSearch}"`,           onRemove: () => { setOpenSearch(''); setOpenPage(1); } });
    return chips;
  }, [openSeverity, openSearch]);

  // Pending Approval
  const pendingExceptions = useMemo(() => {
    let excs = rawExceptions.filter(e => e.status === 'pending_approval' || e.status === 'in_review');
    if (pendSearch) { const q = pendSearch.toLowerCase(); excs = excs.filter(e => e.title.toLowerCase().includes(q)); }
    return excs;
  }, [pendSearch]);

  const pendTotal    = pendSearch ? pendingExceptions.length : SIM_PENDING_EXCEPTIONS;
  const pendPageData = pendingExceptions.slice((pendPage - 1) * Math.min(pendPageSize, pendingExceptions.length), pendPage * Math.min(pendPageSize, pendingExceptions.length));

  const pendChips = useMemo<FilterChip[]>(() => {
    if (!pendSearch) return [];
    return [{ key: 'q', label: `"${pendSearch}"`, onRemove: () => { setPendSearch(''); setPendPage(1); } }];
  }, [pendSearch]);

  // Lifecycle counts
  const lifecycleCounts = useMemo(() =>
    LIFECYCLE_STAGES.reduce((acc, s) => {
      acc[s.key] = rawExceptions.filter(e => e.status === s.key).length;
      return acc;
    }, {} as Record<string, number>)
  , []);

  // Category distribution for pie
  const catPieData = useMemo(() =>
    Object.entries(
      rawExceptions.reduce((acc, e) => {
        const k = e.category ?? 'Other';
        acc[k] = (acc[k] ?? 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    ).map(([name, value]) => ({ name, value }))
  , []);

  // Category table for analytics
  const filteredCatData = analyticsCat === 'all' ? categoryData : categoryData.filter(c => c.name === analyticsCat);

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Exception Workflow"
          guideKey="exceptions"
          description={`Monitoring ${fmtV(SIM_TOTAL_EXCEPTIONS)} exceptions · ${fmtV(SIM_OPEN_EXCEPTIONS)} open`}
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" className="h-8" onClick={() => toast.success('Bulk assigned')}>
                <User className="w-3.5 h-3.5 mr-1.5" />Bulk Assign
              </Button>
              <Button variant="ghost" size="sm" className="h-8" onClick={() => handleAsyncExport('exceptions', SIM_TOTAL_EXCEPTIONS)}>
                <Download className="w-3.5 h-3.5 mr-1.5" />Export
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toast.success('Refreshed')}>
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
            </div>
          }
        >
          {/* Global KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
            <KpiCard label="Total Exceptions"    value={fmtV(SIM_TOTAL_EXCEPTIONS)}   sub="all time"              colorClass="text-foreground"   Icon={ShieldAlert}   />
            <KpiCard label="Open / Active"       value={fmtV(SIM_OPEN_EXCEPTIONS)}    sub="requiring action"      colorClass="text-destructive"  Icon={XCircle}       />
            <KpiCard label="Pending Approval"    value={fmtV(SIM_PENDING_EXCEPTIONS)} sub="awaiting sign-off"     colorClass="text-cyan-400"     Icon={UserCheck}     />
            <KpiCard label="Resolved Today"      value={fmtV(SIM_RESOLVED_TODAY)}     sub="since midnight UTC"    colorClass="text-emerald-400"  Icon={CheckCircle2}  />
          </div>

          {/* SLA strip */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            {slaSummary.map(s => (
              <div key={s.label} className={cn('rounded-lg border border-border/50 p-3 flex items-center gap-3', s.bg)}>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-muted-foreground">{s.label}</p>
                  <p className={cn('text-lg font-bold tabular-nums', s.color)}>{fmtV(s.count)}</p>
                </div>
                <span className={cn('text-2xl font-bold tabular-nums', s.color)}>{s.pct}%</span>
              </div>
            ))}
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-muted/30 border border-border mb-5">
              <TabsTrigger value="overview"  className="gap-1.5"><Layers      className="w-3.5 h-3.5" />Overview</TabsTrigger>
              <TabsTrigger value="all"       className="gap-1.5"><Activity    className="w-3.5 h-3.5" />All Exceptions
                <span className="ml-1 bg-muted text-muted-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{fmtV(SIM_TOTAL_EXCEPTIONS)}</span>
              </TabsTrigger>
              <TabsTrigger value="open"      className="gap-1.5"><AlertTriangle className="w-3.5 h-3.5" />Open
                <span className="ml-1 bg-destructive/20 text-destructive text-[10px] font-bold px-1.5 py-0.5 rounded-full">{fmtV(SIM_OPEN_EXCEPTIONS)}</span>
              </TabsTrigger>
              <TabsTrigger value="approval"  className="gap-1.5"><UserCheck   className="w-3.5 h-3.5" />Pending Approval
                {SIM_PENDING_EXCEPTIONS > 0 && <span className="ml-1 bg-cyan-400/20 text-cyan-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{fmtV(SIM_PENDING_EXCEPTIONS)}</span>}
              </TabsTrigger>
              <TabsTrigger value="analytics" className="gap-1.5"><TrendingUp  className="w-3.5 h-3.5" />Analytics</TabsTrigger>
            </TabsList>

            {/* ── OVERVIEW ─────────────────────────────────────────────── */}
            <TabsContent value="overview" className="mt-0 space-y-4">
              {/* Lifecycle pipeline */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Exception Lifecycle — Current Distribution</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex items-start gap-0 overflow-x-auto pb-2">
                    {LIFECYCLE_STAGES.map((stage, i) => {
                      const count = lifecycleCounts[stage.key] ?? 0;
                      const Icon  = stage.icon;
                      const isLast = i === LIFECYCLE_STAGES.length - 1;
                      return (
                        <div key={stage.key} className="flex items-center shrink-0">
                          <div className={cn('flex flex-col items-center gap-1.5 px-3 py-2 rounded-lg min-w-[90px]', stage.bg)}>
                            <Icon className={cn('w-4 h-4', stage.color)} />
                            <p className={cn('text-lg font-bold tabular-nums', stage.color)}>{count}</p>
                            <p className="text-[10px] text-muted-foreground text-center leading-tight">{stage.label}</p>
                          </div>
                          {!isLast && <div className="w-6 h-px bg-border mx-0.5 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Exception trend */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Raised vs Resolved — 7 Days</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-48 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={exceptionTrend} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <defs>
                            <linearGradient id="epRaisedGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="#f87171" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="epResGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="#34d399" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis tickFormatter={fmtV} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={40} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                          <Area type="monotone" dataKey="raised"   name="Raised"   stroke="#f87171" fill="url(#epRaisedGrad)" strokeWidth={2} dot={false} />
                          <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#34d399" fill="url(#epResGrad)"   strokeWidth={2} dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Category pie */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Exceptions by Category</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4">
                      <div className="h-44 w-44 shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={catPieData} cx="50%" cy="50%" innerRadius={40} outerRadius={64} paddingAngle={2} dataKey="value">
                              {catPieData.map((d, i) => (
                                <Cell key={i} fill={CATEGORY_COLORS[d.name] ?? '#94a3b8'} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="flex-1 space-y-1.5">
                        {catPieData.map(d => (
                          <div key={d.name} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: CATEGORY_COLORS[d.name] ?? '#94a3b8' }} />
                              <span className="text-muted-foreground truncate max-w-[110px]">{d.name}</span>
                            </div>
                            <span className="font-semibold text-foreground tabular-nums ml-2">{d.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ── ALL EXCEPTIONS ───────────────────────────────────────── */}
            <TabsContent value="all" className="mt-0 space-y-3">
              <VolumeBanner
                total={SIM_TOTAL_EXCEPTIONS}
                entity="exceptions"
                filtered={allChips.length > 0 ? allFiltered.length : undefined}
                pageSize={pageSize}
              />

              {/* Filters */}
              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Title, ID, assignee…" className="h-9 pl-8 text-sm w-52" />
                </div>
                <Select value={severity} onValueChange={v => { setSeverity(v); setPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Severity</SelectItem>
                    {Object.entries(SEV_CFG).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={status} onValueChange={v => { setStatus(v); setPage(1); }}>
                  <SelectTrigger className="h-9 w-38 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    {Object.entries(STATUS_CFG).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={category} onValueChange={v => { setCategory(v); setPage(1); }}>
                  <SelectTrigger className="h-9 w-40 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categoryData.map(c => <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="relative">
                  <Input value={runFilter} onChange={e => { setRunFilter(e.target.value); setPage(1); }} placeholder="Filter by Run ID…" className="h-9 text-sm w-36" />
                </div>
                <div className="ml-auto flex gap-2">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => handleAsyncExport('exceptions', allChips.length > 0 ? allFiltered.length : SIM_TOTAL_EXCEPTIONS)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <FilterChips chips={allChips} onClearAll={() => { setSearch(''); setSeverity('all'); setStatus('all'); setCategory('all'); setRunFilter(''); setPage(1); }} />

              <ExcTable data={allPageData} showRun />

              <SmartPagination
                page={page} pageSize={pageSize} total={allTotal}
                onPage={p => setPage(p)}
                onPageSize={ps => { setPageSize(ps); setPage(1); }}
                className="mt-2"
              />
              {SIM_TOTAL_EXCEPTIONS > 10_000 && (
                <p className="text-[11px] text-muted-foreground mt-1 px-1">
                  Page {page} of {Math.ceil(allTotal / pageSize).toLocaleString()} · {fmtV(SIM_TOTAL_EXCEPTIONS)} total exceptions in system
                </p>
              )}
            </TabsContent>

            {/* ── OPEN / ACTIVE ─────────────────────────────────────────── */}
            <TabsContent value="open" className="mt-0 space-y-3">
              <VolumeBanner
                total={SIM_OPEN_EXCEPTIONS}
                entity="open exceptions"
                filtered={openChips.length > 0 ? openExceptions.length : undefined}
                pageSize={openPageSize}
              />

              {/* Critical SLA alert */}
              {slaSummary[2].count > 0 && (
                <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-2.5 flex items-center gap-2 text-xs text-destructive">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span><span className="font-semibold">{fmtV(slaSummary[2].count)} exceptions</span> have breached SLA — immediate action required</span>
                  <Button variant="ghost" size="sm" className="h-6 text-xs ml-auto text-destructive border border-destructive/30 hover:bg-destructive/10" onClick={() => { setStatus('open'); setActiveTab('all'); }}>View Breached</Button>
                </div>
              )}

              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={openSearch} onChange={e => { setOpenSearch(e.target.value); setOpenPage(1); }} placeholder="Search open exceptions…" className="h-9 pl-8 text-sm w-52" />
                </div>
                <Select value={openSeverity} onValueChange={v => { setOpenSeverity(v); setOpenPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Severity</SelectItem>
                    {Object.entries(SEV_CFG).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="ml-auto">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => handleAsyncExport('open exceptions', openChips.length > 0 ? openExceptions.length : SIM_OPEN_EXCEPTIONS)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <FilterChips chips={openChips} onClearAll={() => { setOpenSearch(''); setOpenSeverity('all'); setOpenPage(1); }} />

              <ExcTable data={openPageData} emptyMsg="No open exceptions match filters" />

              <SmartPagination
                page={openPage} pageSize={openPageSize} total={openTotal}
                onPage={p => setOpenPage(p)}
                onPageSize={ps => { setOpenPageSize(ps); setOpenPage(1); }}
                className="mt-2"
              />
            </TabsContent>

            {/* ── PENDING APPROVAL ─────────────────────────────────────── */}
            <TabsContent value="approval" className="mt-0 space-y-3">
              <VolumeBanner
                total={SIM_PENDING_EXCEPTIONS}
                entity="exceptions pending approval"
                filtered={pendChips.length > 0 ? pendingExceptions.length : undefined}
                pageSize={pendPageSize}
              />

              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={pendSearch} onChange={e => { setPendSearch(e.target.value); setPendPage(1); }} placeholder="Search by title…" className="h-9 pl-8 text-sm w-52" />
                </div>
                <div className="ml-auto flex gap-2">
                  <Button size="sm" className="h-9 text-xs bg-emerald-400 hover:bg-emerald-400/90 text-black" onClick={() => toast.success(`${pendPageData.length} exceptions approved`)}>
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />Approve Page
                  </Button>
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => handleAsyncExport('pending exceptions', SIM_PENDING_EXCEPTIONS)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <FilterChips chips={pendChips} onClearAll={() => { setPendSearch(''); setPendPage(1); }} />

              <ExcTable data={pendPageData} emptyMsg="No exceptions pending approval" />

              <SmartPagination
                page={pendPage} pageSize={pendPageSize} total={pendTotal}
                onPage={p => setPendPage(p)}
                onPageSize={ps => { setPendPageSize(ps); setPendPage(1); }}
                className="mt-2"
              />
            </TabsContent>

            {/* ── ANALYTICS ────────────────────────────────────────────── */}
            <TabsContent value="analytics" className="mt-0 space-y-4">
              {/* KPI row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Avg Resolution Time', value: '4.2h',             color: 'text-foreground'   },
                  { label: 'SLA Compliance',       value: `${slaSummary[0].pct}%`,  color: 'text-emerald-400' },
                  { label: 'AI-Assisted Resolved', value: '68%',             color: 'text-primary'      },
                  { label: 'Critical Open',        value: fmtV(rawExceptions.filter(e => e.priority === 'critical' && e.status !== 'resolved').length), color: 'text-destructive' },
                ].map(k => (
                  <div key={k.label} className="bg-muted/20 rounded-lg border border-border/50 p-3">
                    <p className="text-[11px] text-muted-foreground">{k.label}</p>
                    <p className={cn('text-xl font-bold tabular-nums mt-0.5', k.color)}>{k.value}</p>
                  </div>
                ))}
              </div>

              {/* Exception trend */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Exception Volume Trend — 7 Days</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-48 w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={exceptionTrend} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                        <YAxis tickFormatter={fmtV} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={40} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                        <Bar dataKey="raised"   name="Raised"   fill="#f87171" fillOpacity={0.75} radius={[3, 3, 0, 0]} />
                        <Bar dataKey="resolved" name="Resolved" fill="#34d399" fillOpacity={0.75} radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Resolution by category table */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <CardTitle className="text-sm text-balance">Resolution Time by Category</CardTitle>
                    <Select value={analyticsCat} onValueChange={setAnalyticsCat}>
                      <SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {categoryData.map(c => <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Category', 'Total Exceptions', 'SLA Target', 'Avg Resolution', 'SLA Performance', 'Volume Share'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCatData.map(c => {
                          const withinSla = c.avgResolution <= parseFloat(c.sla);
                          const total     = categoryData.reduce((s, x) => s + x.value, 0);
                          return (
                            <tr key={c.name} className="border-b border-border/50 hover:bg-muted/10">
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: CATEGORY_COLORS[c.name] ?? '#94a3b8' }} />
                                  <span className="text-sm font-medium text-foreground">{c.name}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm tabular-nums text-muted-foreground">{c.value.toLocaleString()}</td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-muted-foreground">{c.sla}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={cn('text-sm font-semibold tabular-nums', withinSla ? 'text-emerald-400' : 'text-destructive')}>{c.avgResolution}h</span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <div className={cn('w-2 h-2 rounded-full', withinSla ? 'bg-emerald-400' : 'bg-destructive')} />
                                  <span className={cn('text-xs font-medium', withinSla ? 'text-emerald-400' : 'text-destructive')}>{withinSla ? 'Within SLA' : 'Breached'}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                                    <div className="h-full bg-primary/60 rounded-full" style={{ width: `${(c.value / total) * 100}%` }} />
                                  </div>
                                  <span className="text-xs text-muted-foreground tabular-nums">{((c.value / total) * 100).toFixed(1)}%</span>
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

              {/* Priority distribution bar chart */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Priority Distribution by Category</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-48 w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                        <YAxis tickFormatter={fmtV} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={40} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                        <Bar dataKey="value" name="Exceptions" radius={[3, 3, 0, 0]}>
                          {categoryData.map((c) => (
                            <Cell key={c.name} fill={CATEGORY_COLORS[c.name] ?? '#94a3b8'} fillOpacity={0.8} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </PageShell>
      )}
    </AppLayout>
  );
}
