import { useState, useMemo } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  PieChart, Pie, Cell, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  SmartPagination, FilterChips, VolumeBanner,
  type FilterChip,
} from '@/components/ui/smart-pagination';

import { cn } from '@/lib/utils';
import { Link, useParams } from 'react-router-dom';
import { useRunById } from '@/hooks/useRuns';
import { useExceptions } from '@/hooks/useExceptions';
import { useTransactions } from '@/hooks/useTransactions';
import { useMultipleChartData } from '@/hooks/useChartData';
import {
  ArrowLeft, Copy, RefreshCw, Download, MoreVertical, ExternalLink,
  CheckCircle2, XCircle, AlertTriangle, Clock, Search,
  Activity, FileText, Sigma, Bot, ShieldAlert, Layers,
  MessageSquare, Tag, User, Users, Zap, Timer,
} from 'lucide-react';
import { toast } from 'sonner';

// ─── Config ───────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  completed: { label: 'Completed', color: 'text-emerald-400', bg: 'bg-emerald-400/10', dot: 'bg-emerald-400' },
  running:   { label: 'Running',   color: 'text-blue-400',    bg: 'bg-blue-400/10',    dot: 'bg-blue-400'   },
  failed:    { label: 'Failed',    color: 'text-destructive', bg: 'bg-destructive/10', dot: 'bg-destructive' },
  pending:   { label: 'Pending',   color: 'text-muted-foreground', bg: 'bg-muted',     dot: 'bg-muted-foreground' },
};

const SEV_CFG: Record<string, { color: string; bg: string; dot: string }> = {
  critical: { color: 'text-destructive', bg: 'bg-destructive/10', dot: 'bg-destructive' },
  high:     { color: 'text-orange-400',  bg: 'bg-orange-400/10',  dot: 'bg-orange-400' },
  medium:   { color: 'text-amber-400',   bg: 'bg-amber-400/10',   dot: 'bg-amber-400'  },
  low:      { color: 'text-muted-foreground', bg: 'bg-muted',     dot: 'bg-muted-foreground' },
};

const EXC_STATUS_CFG: Record<string, { label: string; color: string }> = {
  open:        { label: 'Open',        color: 'text-destructive'  },
  assigned:    { label: 'Assigned',    color: 'text-blue-400'     },
  in_progress: { label: 'In Progress', color: 'text-amber-400'    },
  in_review:   { label: 'In Review',   color: 'text-purple-400'   },
  resolved:    { label: 'Resolved',    color: 'text-emerald-400'  },
  escalated:   { label: 'Escalated',   color: 'text-orange-400'   },
};

const TX_STATUS_CFG: Record<string, { color: string; bg: string }> = {
  matched:   { color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  unmatched: { color: 'text-destructive', bg: 'bg-destructive/10' },
  exception: { color: 'text-amber-400',   bg: 'bg-amber-400/10'  },
  suspense:  { color: 'text-orange-400',  bg: 'bg-orange-400/10' },
};

const DONUT_COLORS = ['#34d399', '#f87171', '#f59e0b', '#fb923c'];

const DEFAULT_TX_PAGE_SIZE = 50;
const DEFAULT_EX_PAGE_SIZE = 25;

function fmtV(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function fmtDuration(a: string, b?: string) {
  if (!b) return 'In progress';
  const ms = new Date(b).getTime() - new Date(a).getTime();
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.pending;
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full', cfg.bg, cfg.color)}>
      <span className={cn('w-1.5 h-1.5 rounded-full', cfg.dot)} />{cfg.label}
    </span>
  );
}

function ConfidenceBar({ pct }: { pct?: number }) {
  if (!pct) return <span className="text-xs text-muted-foreground">—</span>;
  const color = pct >= 95 ? 'bg-emerald-400' : pct >= 80 ? 'bg-amber-400' : 'bg-destructive';
  const text  = pct >= 95 ? 'text-emerald-400' : pct >= 80 ? 'text-amber-400' : 'text-destructive';
  return (
    <div className="flex items-center gap-2 w-24">
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full', color)} style={{ width: `${pct}%` }} />
      </div>
      <span className={cn('text-xs font-medium tabular-nums w-8 text-right', text)}>{pct}%</span>
    </div>
  );
}

function KpiMini({ label, value, sub, colorClass }: { label: string; value: string | number; sub?: string; colorClass: string }) {
  return (
    <div className="bg-muted/20 rounded-lg border border-border/50 p-3">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={cn('text-xl font-bold tabular-nums mt-0.5', colorClass)}>{typeof value === 'number' ? value.toLocaleString() : value}</p>
      {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Pipeline tracker ─────────────────────────────────────────────────────────

function PipelineTracker({ runStatus, progress }: { runStatus: string; progress?: number }) {
  const steps = [
    { name: 'File Ingestion',    done: true,                      dur: '4s'    },
    { name: 'Parse & Validate',  done: true,                      dur: '11s'   },
    { name: 'Enrichment',        done: runStatus !== 'pending',   dur: runStatus !== 'pending' ? '34s' : undefined },
    { name: 'Matching Engine',   done: runStatus === 'completed', dur: runStatus === 'completed' ? '2m 14s' : undefined },
    { name: 'Break Analysis',    done: runStatus === 'completed', dur: runStatus === 'completed' ? '18s' : undefined },
    { name: 'Report Generation', done: runStatus === 'completed', dur: runStatus === 'completed' ? '5s' : undefined },
  ];
  const active = runStatus === 'running' ? steps.findIndex(s => !s.done) : -1;
  return (
    <div className="space-y-2">
      {steps.map((s, i) => {
        const isActive = i === active;
        const isPending = !s.done && !isActive;
        return (
          <div key={s.name} className="flex items-center gap-3">
            <div className={cn('w-6 h-6 rounded-full flex items-center justify-center shrink-0',
              s.done ? 'bg-emerald-400/15' : isActive ? 'bg-blue-400/15' : 'bg-muted')}>
              {s.done    && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              {isActive  && <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />}
              {isPending && <div className="w-2 h-2 rounded-full bg-muted-foreground/40" />}
            </div>
            <span className={cn('text-sm flex-1', isPending && 'text-muted-foreground')}>{s.name}</span>
            {s.dur    && <span className="text-xs text-muted-foreground tabular-nums">{s.dur}</span>}
            {isActive && <span className="text-xs text-blue-400 animate-pulse">Running…</span>}
          </div>
        );
      })}
    </div>
  );
}

// ─── Activity feed ────────────────────────────────────────────────────────────

const ACTIVITY_ICON_CFG: Record<string, { icon: React.FC<{ className?: string }>; color: string; bg: string }> = {
  created:          { icon: Zap,           color: 'text-primary',         bg: 'bg-primary/10'     },
  status_changed:   { icon: RefreshCw,     color: 'text-purple-400',      bg: 'bg-purple-400/10'  },
  exception_raised: { icon: AlertTriangle, color: 'text-amber-400',       bg: 'bg-amber-400/10'   },
  matched:          { icon: CheckCircle2,  color: 'text-emerald-400',     bg: 'bg-emerald-400/10' },
  download:         { icon: Download,      color: 'text-blue-400',        bg: 'bg-blue-400/10'    },
  comment:          { icon: MessageSquare, color: 'text-muted-foreground',bg: 'bg-muted'          },
  assigned:         { icon: User,          color: 'text-cyan-400',        bg: 'bg-cyan-400/10'    },
  team:             { icon: Users,         color: 'text-indigo-400',      bg: 'bg-indigo-400/10'  },
  escalated:        { icon: ShieldAlert,   color: 'text-destructive',     bg: 'bg-destructive/10' },
  tag:              { icon: Tag,           color: 'text-orange-400',      bg: 'bg-orange-400/10'  },
};

const mockActivity = [
  { id: 'a1', type: 'created',          actor: 'Alice Chen',      msg: 'Run created and queued',                            time: '06:00:00' },
  { id: 'a2', type: 'status_changed',   actor: 'System',          msg: 'Status changed: pending → running',                 time: '06:00:14' },
  { id: 'a3', type: 'matched',          actor: 'Matching Engine', msg: '1,795,432 transactions matched automatically',       time: '06:43:22' },
  { id: 'a4', type: 'exception_raised', actor: 'System',          msg: '23,104 exceptions raised for manual review',        time: '06:44:01' },
  { id: 'a5', type: 'status_changed',   actor: 'System',          msg: 'Status changed: running → completed',               time: '06:47:12' },
  { id: 'a6', type: 'assigned',         actor: 'Alice Chen',      msg: 'Exceptions batch-assigned to Bob Martinez',         time: '07:01:44' },
  { id: 'a7', type: 'comment',          actor: 'Bob Martinez',    msg: '"Reviewing the USD variance items first"',           time: '07:15:30' },
  { id: 'a8', type: 'download',         actor: 'Carol Singh',     msg: 'Evidence pack downloaded (2.1 GB)',                 time: '08:30:12' },
  { id: 'a9', type: 'escalated',        actor: 'Bob Martinez',    msg: 'EXC-001 escalated — variance exceeds $500K threshold', time: '09:12:55' },
];

// ─── Async export notice ──────────────────────────────────────────────────────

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

// ─── Confidence ranges ────────────────────────────────────────────────────────

type ConfRange = 'all' | '0-60' | '60-80' | '80-95' | '95-100';

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function RunDetailPage() {
  const { id: runId = '' } = useParams<{id: string}>();
  const { data: run } = useRunById(runId);
  const { data: exceptions } = useExceptions({ runId });
  const { data: transactions } = useTransactions({ runId });
  const { data: charts } = useMultipleChartData(['match_rate_trend','variance_trend']);
  const matchRateTrendData = (charts?.match_rate_trend ?? []) as {date:string;rate:number}[];
  const varianceTrendData  = (charts?.variance_trend   ?? []) as {date:string;variance:number}[];

  if (!run) return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading run…</div>;

  // Simulate large-volume totals for display (real app: from API)
  const totalTxCount  = run.totalTransactions;
  const totalExcCount = run.exceptions;

  const runExceptions = exceptions;
  const runTransactions = transactions;

  const [activeTab, setActiveTab] = useState('overview');

  // ── Transactions tab state ──
  const [txSearch, setTxSearch]       = useState('');
  const [txStatus, setTxStatus]       = useState('all');
  const [txConf, setTxConf]           = useState<ConfRange>('all');
  const [txSource, setTxSource]       = useState('all');
  const [txPage, setTxPage]           = useState(1);
  const [txPageSize, setTxPageSize]   = useState(DEFAULT_TX_PAGE_SIZE);

  // ── Exceptions tab state ──
  const [excSearch, setExcSearch]     = useState('');
  const [excSeverity, setExcSeverity] = useState('all');
  const [excStatus, setExcStatus]     = useState('all');
  const [excPage, setExcPage]         = useState(1);
  const [excPageSize, setExcPageSize] = useState(DEFAULT_EX_PAGE_SIZE);

  const duration = fmtDuration(run.createdAt, run.completedAt);

  // Donut data
  const donutData = [
    { name: 'Matched',    value: run.matched    },
    { name: 'Unmatched',  value: run.unmatched  },
    { name: 'Exceptions', value: run.exceptions },
    { name: 'Suspense',   value: run.suspense   },
  ].filter(d => d.value > 0);

  // Confidence histogram
  const confBuckets = useMemo(() => {
    const txs = transactions.filter(t => t.matchConfidence !== undefined);
    return [
      { range: '0–60%',   count: txs.filter(t => (t.matchConfidence ?? 0) < 60).length  },
      { range: '60–80%',  count: txs.filter(t => (t.matchConfidence ?? 0) >= 60 && (t.matchConfidence ?? 0) < 80).length },
      { range: '80–95%',  count: txs.filter(t => (t.matchConfidence ?? 0) >= 80 && (t.matchConfidence ?? 0) < 95).length },
      { range: '95–100%', count: txs.filter(t => (t.matchConfidence ?? 0) >= 95).length  },
    ];
  }, []);

  // Filtered transactions (mock — in prod this would be API params)
  const allTx = runTransactions;
  const filteredTx = useMemo(() => {
    let txs = allTx;
    if (txSearch) { const q = txSearch.toLowerCase(); txs = txs.filter(t => t.reference.toLowerCase().includes(q) || t.counterparty.toLowerCase().includes(q)); }
    if (txStatus !== 'all') txs = txs.filter(t => t.status === txStatus);
    if (txSource !== 'all') txs = txs.filter(t => t.source === txSource);
    if (txConf !== 'all') {
      txs = txs.filter(t => {
        const c = t.matchConfidence ?? 0;
        if (txConf === '0-60')   return c < 60;
        if (txConf === '60-80')  return c >= 60 && c < 80;
        if (txConf === '80-95')  return c >= 80 && c < 95;
        if (txConf === '95-100') return c >= 95;
        return true;
      });
    }
    return txs;
  }, [allTx, txSearch, txStatus, txConf, txSource]);

  // Simulate large total for pagination display (mock data is small)
  const txTotal    = txSearch || txStatus !== 'all' || txConf !== 'all' || txSource !== 'all'
    ? filteredTx.length
    : totalTxCount;
  const txPageData = filteredTx.slice((txPage - 1) * Math.min(txPageSize, filteredTx.length), txPage * Math.min(txPageSize, filteredTx.length));

  // Tx filter chips
  const txChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    if (txStatus !== 'all')  chips.push({ key: 'status', label: `Status: ${txStatus}`, onRemove: () => { setTxStatus('all'); setTxPage(1); } });
    if (txConf   !== 'all')  chips.push({ key: 'conf',   label: `Confidence: ${txConf}`, onRemove: () => { setTxConf('all'); setTxPage(1); } });
    if (txSource !== 'all')  chips.push({ key: 'source', label: `Source: ${txSource}`, onRemove: () => { setTxSource('all'); setTxPage(1); } });
    if (txSearch)             chips.push({ key: 'q',      label: `"${txSearch}"`, onRemove: () => { setTxSearch(''); setTxPage(1); } });
    return chips;
  }, [txStatus, txConf, txSource, txSearch]);

  // Filtered exceptions
  const displayExceptions = runExceptions;
  const filteredExc = useMemo(() => {
    let excs = displayExceptions;
    if (excSearch)              { const q = excSearch.toLowerCase(); excs = excs.filter(e => e.title.toLowerCase().includes(q) || e.id.toLowerCase().includes(q)); }
    if (excSeverity !== 'all')  excs = excs.filter(e => e.severity === excSeverity);
    if (excStatus   !== 'all')  excs = excs.filter(e => e.status   === excStatus);
    return excs;
  }, [displayExceptions, excSearch, excSeverity, excStatus]);

  const excTotal    = excSearch || excSeverity !== 'all' || excStatus !== 'all'
    ? filteredExc.length
    : totalExcCount;
  const excPageData = filteredExc.slice((excPage - 1) * Math.min(excPageSize, filteredExc.length), excPage * Math.min(excPageSize, filteredExc.length));

  const excChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    if (excSeverity !== 'all') chips.push({ key: 'sev', label: `Severity: ${excSeverity}`, onRemove: () => { setExcSeverity('all'); setExcPage(1); } });
    if (excStatus   !== 'all') chips.push({ key: 'st',  label: `Status: ${excStatus}`,     onRemove: () => { setExcStatus('all');   setExcPage(1); } });
    if (excSearch)              chips.push({ key: 'q',   label: `"${excSearch}"`,            onRemove: () => { setExcSearch('');      setExcPage(1); } });
    return chips;
  }, [excSeverity, excStatus, excSearch]);

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title={run.name}
          guideKey="run_detail"
          description={`Run ID: ${run.id}`}
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="text-muted-foreground h-8" onClick={() => { navigator.clipboard.writeText(run.id); toast.success('Run ID copied'); }}>
                <Copy className="w-3.5 h-3.5 mr-1.5" />Copy ID
              </Button>
              <Button variant="secondary" size="sm" className="h-8" onClick={() => toast.success('Re-queued')}>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Rerun
              </Button>
              <Button variant="secondary" size="sm" className="h-8" onClick={() => handleAsyncExport('transactions', totalTxCount)}>
                <Download className="w-3.5 h-3.5 mr-1.5" />Export
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="w-4 h-4" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleAsyncExport('ledger entries', totalTxCount)}>Download ledger file</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleAsyncExport('nostro entries', totalTxCount)}>Download nostro file</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleAsyncExport('evidence items', totalExcCount)}>Download evidence pack</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => toast.success('Rematch started')}>Rematch unmatched</DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to={`/runs/${run.id}/pipeline`}>View pipeline</Link></DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          }
        >
          {/* Breadcrumb */}
          <div className="flex items-center gap-3 flex-wrap mb-4">
            <Button variant="ghost" size="sm" asChild className="h-7 text-muted-foreground -ml-2">
              <Link to="/runs"><ArrowLeft className="w-3.5 h-3.5 mr-1" />Runs</Link>
            </Button>
            <StatusBadge status={run.status} />
            <Badge variant="outline" className="text-xs capitalize">{run.type}</Badge>
            <Badge variant="outline" className="text-xs font-mono">{run.currency}</Badge>
            {run.tags?.map(t => <Badge key={t} variant="secondary" className="text-xs">#{t}</Badge>)}
          </div>

          {/* Running progress banner */}
          {run.status === 'running' && run.progress !== undefined && (
            <Card className="mb-4 border-blue-400/20 bg-blue-400/5">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-blue-400 font-medium flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />Processing {fmtV(run.totalTransactions)} transactions…
                  </span>
                  <span className="text-muted-foreground tabular-nums">{run.progress}% complete</span>
                </div>
                <Progress value={run.progress} className="h-2" />
                <p className="text-[11px] text-muted-foreground mt-2">{run.sourceA} → {run.sourceB} · {run.strategy}</p>
              </CardContent>
            </Card>
          )}

          {/* Volume KPI strip */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
            <KpiMini label="Total Transactions" value={fmtV(run.totalTransactions)} colorClass="text-foreground" sub="across all sources" />
            <KpiMini label="Matched"            value={fmtV(run.matched)}           colorClass="text-emerald-400" sub={`${run.matchRate}% rate`} />
            <KpiMini label="Unmatched"          value={fmtV(run.unmatched)}         colorClass="text-destructive" />
            <KpiMini label="Exceptions"         value={fmtV(run.exceptions)}        colorClass="text-amber-400" />
            <KpiMini label="Variance"           value={`${run.currency} ${fmtV(run.variance)}`} colorClass={run.variance > 0 ? 'text-destructive' : 'text-emerald-400'} />
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-muted/30 border border-border mb-5">
              <TabsTrigger value="overview"     className="gap-1.5"><Layers       className="w-3.5 h-3.5" />Overview</TabsTrigger>
              <TabsTrigger value="transactions" className="gap-1.5"><Activity     className="w-3.5 h-3.5" />Transactions
                <span className="ml-1 bg-muted text-muted-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{fmtV(run.totalTransactions)}</span>
              </TabsTrigger>
              <TabsTrigger value="exceptions"   className="gap-1.5"><ShieldAlert  className="w-3.5 h-3.5" />Exceptions
                {run.exceptions > 0 && (
                  <span className="ml-1 bg-amber-400/20 text-amber-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{fmtV(run.exceptions)}</span>
                )}
              </TabsTrigger>
              <TabsTrigger value="financial"    className="gap-1.5"><Sigma        className="w-3.5 h-3.5" />Financial</TabsTrigger>
              <TabsTrigger value="activity"     className="gap-1.5"><MessageSquare className="w-3.5 h-3.5" />Activity</TabsTrigger>
            </TabsList>

            {/* ── OVERVIEW ─────────────────────────────────────────────── */}
            <TabsContent value="overview" className="mt-0 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Donut */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Transaction Breakdown</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4">
                      <div className="h-44 w-44 shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={donutData} cx="50%" cy="50%" innerRadius={44} outerRadius={68} paddingAngle={2} dataKey="value">
                              {donutData.map((_, i) => <Cell key={i} fill={DONUT_COLORS[i]} />)}
                            </Pie>
                            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [fmtV(v), '']} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="flex-1 space-y-2">
                        {donutData.map((d, i) => (
                          <div key={d.name} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: DONUT_COLORS[i] }} />
                              <span className="text-muted-foreground">{d.name}</span>
                            </div>
                            <span className="font-semibold text-foreground tabular-nums">{fmtV(d.value)}</span>
                          </div>
                        ))}
                        <Separator className="my-1" />
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground font-medium">Total</span>
                          <span className="font-bold text-foreground tabular-nums">{fmtV(run.totalTransactions)}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Confidence histogram */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Match Confidence Distribution</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-44 w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={confBuckets} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="range" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                          <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={24} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                          <Bar dataKey="count" name="Transactions" radius={[3, 3, 0, 0]}>
                            {confBuckets.map((_, i) => <Cell key={i} fill={(['#f87171', '#f59e0b', '#60a5fa', '#34d399'])[i]} fillOpacity={0.8} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Config + pipeline */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Run Configuration</CardTitle></CardHeader>
                  <CardContent className="space-y-0">
                    {[
                      { k: 'Run ID',       v: run.id },
                      { k: 'Source A',     v: run.sourceA },
                      { k: 'Source B',     v: run.sourceB },
                      { k: 'Strategy',     v: run.strategy },
                      { k: 'Currency',     v: run.currency },
                      { k: 'Type',         v: run.type },
                      { k: 'Created by',   v: run.createdBy },
                      { k: 'Started',      v: new Date(run.createdAt).toLocaleString() },
                      { k: 'Completed',    v: run.completedAt ? new Date(run.completedAt).toLocaleString() : '—' },
                      { k: 'Duration',     v: duration },
                      { k: 'Total Tx',     v: fmtV(run.totalTransactions) },
                    ].map(({ k, v }) => (
                      <div key={k} className="flex justify-between py-2 border-b border-border/50 last:border-0 gap-4">
                        <span className="text-xs text-muted-foreground shrink-0 w-24">{k}</span>
                        <span className="text-xs font-medium text-foreground text-right truncate">{v}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm text-balance">Execution Pipeline</CardTitle>
                      <Button variant="ghost" size="sm" className="h-6 text-xs" asChild>
                        <Link to={`/runs/${run.id}/pipeline`}>Full view <ExternalLink className="w-3 h-3 ml-1" /></Link>
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <PipelineTracker runStatus={run.status} progress={run.progress} />
                    {run.status === 'completed' && (
                      <div className="mt-4 pt-3 border-t border-border flex items-center gap-2 text-xs text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        All 6 pipeline stages completed in {duration} · {fmtV(run.totalTransactions)} records processed
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Match rate trend */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Match Rate Context — 8 Day Trend</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-40 w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={matchRateTrendData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                        <defs>
                          <linearGradient id="rdMrGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                        <YAxis domain={[88, 100]} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={36} tickFormatter={v => `${v}%`} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}%`, 'Match Rate']} />
                        <Area type="monotone" dataKey="rate" stroke="hsl(var(--primary))" fill="url(#rdMrGrad)" strokeWidth={2} dot={{ r: 3, fill: 'hsl(var(--primary))' }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── TRANSACTIONS ─────────────────────────────────────────── */}
            <TabsContent value="transactions" className="mt-0">

              {/* Volume + async export notice */}
              <VolumeBanner
                total={totalTxCount}
                entity="transactions"
                filtered={txChips.length > 0 ? filteredTx.length : undefined}
                pageSize={txPageSize}
                className="mb-3"
              />

              {/* Filters */}
              <div className="flex flex-wrap gap-2 mb-3 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={txSearch} onChange={e => { setTxSearch(e.target.value); setTxPage(1); }} placeholder="Reference or counterparty…" className="h-9 pl-8 text-sm w-52" />
                </div>
                <Select value={txStatus} onValueChange={v => { setTxStatus(v); setTxPage(1); }}>
                  <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="matched">Matched</SelectItem>
                    <SelectItem value="unmatched">Unmatched</SelectItem>
                    <SelectItem value="exception">Exception</SelectItem>
                    <SelectItem value="suspense">Suspense</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={txConf} onValueChange={v => { setTxConf(v as ConfRange); setTxPage(1); }}>
                  <SelectTrigger className="h-9 w-40 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Confidence</SelectItem>
                    <SelectItem value="0-60">0–60% (Low)</SelectItem>
                    <SelectItem value="60-80">60–80% (Fair)</SelectItem>
                    <SelectItem value="80-95">80–95% (Good)</SelectItem>
                    <SelectItem value="95-100">95–100% (High)</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={txSource} onValueChange={v => { setTxSource(v); setTxPage(1); }}>
                  <SelectTrigger className="h-9 w-32 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sources</SelectItem>
                    <SelectItem value="ledger">Ledger</SelectItem>
                    <SelectItem value="nostro">Nostro</SelectItem>
                    <SelectItem value="swift">SWIFT</SelectItem>
                  </SelectContent>
                </Select>
                <div className="ml-auto flex items-center gap-2">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => handleAsyncExport('transactions', txChips.length > 0 ? filteredTx.length : totalTxCount)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              {/* Active filter chips */}
              <FilterChips chips={txChips} onClearAll={() => { setTxSearch(''); setTxStatus('all'); setTxConf('all'); setTxSource('all'); setTxPage(1); }} className="mb-3" />

              {/* Confidence summary strip */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                {confBuckets.map((b, i) => {
                  const colors = ['text-destructive', 'text-amber-400', 'text-blue-400', 'text-emerald-400'];
                  const bgs    = ['bg-destructive/10', 'bg-amber-400/10', 'bg-blue-400/10', 'bg-emerald-400/10'];
                  return (
                    <button key={b.range} onClick={() => { const map: Record<number, ConfRange> = { 0: '0-60', 1: '60-80', 2: '80-95', 3: '95-100' }; setTxConf(txConf === map[i] ? 'all' : map[i]); setTxPage(1); }}
                      className={cn('rounded-lg p-3 border border-border/50 text-left transition-all hover:opacity-80', bgs[i], txConf === ['0-60','60-80','80-95','95-100'][i] && 'ring-2 ring-current')}>
                      <p className="text-[11px] text-muted-foreground">{b.range} confidence</p>
                      <p className={cn('text-lg font-bold tabular-nums', colors[i])}>{b.count}</p>
                    </button>
                  );
                })}
              </div>

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Reference', 'Counterparty', 'Amount', 'Value Date', 'Source', 'Status', 'Confidence', ''].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {txPageData.length === 0
                          ? <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-muted-foreground">No transactions match filters</td></tr>
                          : txPageData.map(tx => {
                            const sc = TX_STATUS_CFG[tx.status] ?? TX_STATUS_CFG.unmatched;
                            return (
                              <tr key={tx.id} className="border-b border-border/50 hover:bg-muted/20">
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-foreground">{tx.reference}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{tx.counterparty}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums font-medium text-foreground">{tx.currency} {tx.amount.toLocaleString()}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{tx.valueDate}</td>
                                <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="text-[10px]">{tx.source}</Badge></td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full capitalize', sc.bg, sc.color)}>{tx.status}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap"><ConfidenceBar pct={tx.matchConfidence} /></td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                                    <Link to={`/runs/${run.id}/transaction?txId=${tx.id}`}>Detail</Link>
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

              <SmartPagination
                page={txPage} pageSize={txPageSize} total={txTotal}
                onPage={p => setTxPage(p)}
                onPageSize={ps => { setTxPageSize(ps); setTxPage(1); }}
                className="mt-3"
              />
              {totalTxCount > 10_000 && (
                <p className="text-[11px] text-muted-foreground mt-1.5 px-1">
                  Displaying page {txPage} of {Math.ceil(totalTxCount / txPageSize).toLocaleString()} · {fmtV(totalTxCount)} total transactions · Use filters to narrow results
                </p>
              )}
            </TabsContent>

            {/* ── EXCEPTIONS ───────────────────────────────────────────── */}
            <TabsContent value="exceptions" className="mt-0 space-y-4">
              {/* Volume banner */}
              <VolumeBanner
                total={totalExcCount}
                entity="exceptions"
                filtered={excChips.length > 0 ? filteredExc.length : undefined}
                pageSize={excPageSize}
              />

              {/* Severity summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {(['critical', 'high', 'medium', 'low'] as const).map(sev => {
                  const cnt = displayExceptions.filter(e => e.severity === sev).length;
                  const cfg = SEV_CFG[sev];
                  return (
                    <button key={sev} onClick={() => { setExcSeverity(excSeverity === sev ? 'all' : sev); setExcPage(1); }}
                      className={cn('flex items-center gap-3 p-3 rounded-lg border border-border/50 text-left transition-all hover:opacity-80', cfg.bg, excSeverity === sev && 'ring-2 ring-current')}>
                      <ShieldAlert className={cn('w-4 h-4 shrink-0', cfg.color)} />
                      <div>
                        <p className={cn('text-lg font-bold tabular-nums leading-none', cfg.color)}>{cnt}</p>
                        <p className="text-[11px] text-muted-foreground capitalize mt-0.5">{sev}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Filters */}
              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input value={excSearch} onChange={e => { setExcSearch(e.target.value); setExcPage(1); }} placeholder="Search exceptions…" className="h-9 pl-8 text-sm w-48" />
                </div>
                <Select value={excStatus} onValueChange={v => { setExcStatus(v); setExcPage(1); }}>
                  <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    {Object.entries(EXC_STATUS_CFG).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="ml-auto">
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => handleAsyncExport('exceptions', totalExcCount)}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />Export
                  </Button>
                </div>
              </div>

              <FilterChips chips={excChips} onClearAll={() => { setExcSearch(''); setExcSeverity('all'); setExcStatus('all'); setExcPage(1); }} />

              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Exception', 'Severity', 'Status', 'Amount', 'Assignee', 'AI Suggestion', 'Created', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {excPageData.length === 0
                          ? <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-muted-foreground">No exceptions match filters</td></tr>
                          : excPageData.map(exc => {
                            const sev = SEV_CFG[exc.severity];
                            const est = EXC_STATUS_CFG[exc.status] ?? { label: exc.status, color: 'text-muted-foreground' };
                            return (
                              <tr key={exc.id} className="border-b border-border/50 hover:bg-muted/20">
                                <td className="px-4 py-3 whitespace-nowrap max-w-xs">
                                  <p className="text-sm font-medium text-foreground">{exc.title}</p>
                                  <p className="text-[11px] text-muted-foreground truncate max-w-[200px]">{exc.description}</p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full', sev.bg, sev.color)}>
                                    <span className={cn('w-1.5 h-1.5 rounded-full', sev.dot)} />{exc.severity}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-xs font-medium', est.color)}>{est.label}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-destructive font-medium">
                                  {exc.amount > 0 ? `${exc.currency} ${exc.amount.toLocaleString()}` : '—'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                                  {exc.assigneeName ?? <span className="italic">Unassigned</span>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap max-w-[180px]">
                                  {exc.aiSuggestion
                                    ? <div className="flex items-start gap-1.5"><Bot className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" /><p className="text-[11px] text-muted-foreground truncate max-w-[160px]">{exc.aiSuggestion}</p></div>
                                    : <span className="text-xs text-muted-foreground">—</span>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{new Date(exc.createdAt).toLocaleString()}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex gap-1">
                                    <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                                      <Link to={`/exceptions/${exc.id}`}>View</Link>
                                    </Button>
                                    <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => toast.success('Resolved')}>Resolve</Button>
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
                page={excPage} pageSize={excPageSize} total={excTotal}
                onPage={p => setExcPage(p)}
                onPageSize={ps => { setExcPageSize(ps); setExcPage(1); }}
                className="mt-3"
              />
            </TabsContent>

            {/* ── FINANCIAL IMPACT ─────────────────────────────────────── */}
            <TabsContent value="financial" className="mt-0 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { label: 'Total Variance',     value: `${run.currency} ${fmtV(run.variance)}`,            desc: 'Net difference between sources',  color: 'text-destructive'  },
                  { label: 'Unmatched Exposure', value: `${run.currency} ${fmtV(run.unmatched * 8500)}`,    desc: 'Estimated unmatched exposure',    color: 'text-orange-400'   },
                  { label: 'Matched Value',      value: `${run.currency} ${fmtV(run.matched   * 12400)}`,   desc: 'Successfully reconciled total',   color: 'text-emerald-400'  },
                ].map(c => (
                  <Card key={c.label} className="h-full">
                    <CardContent className="p-5">
                      <p className="text-xs text-muted-foreground">{c.label}</p>
                      <p className={cn('text-2xl font-bold mt-1 tabular-nums', c.color)}>{c.value}</p>
                      <p className="text-xs text-muted-foreground mt-1 text-pretty">{c.desc}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Variance Exposure — 8 Day Trend</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-48 w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={varianceTrendData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                        <defs>
                          <linearGradient id="rdVarGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="hsl(var(--destructive))" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--border))" />
                        <YAxis tickFormatter={v => `$${fmtV(v)}`} tick={{ fontSize: 10 }} stroke="hsl(var(--border))" width={52} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`$${fmtV(v)}`, 'Variance']} />
                        <Area type="monotone" dataKey="variance" stroke="hsl(var(--destructive))" fill="url(#rdVarGrad)" strokeWidth={2} dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Match Breakdown Detail</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Category', 'Count', 'Value', '% of Total', 'Action'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { cat: 'Auto-matched', count: run.matched,    value: run.matched * 12400,    pct: ((run.matched / run.totalTransactions) * 100).toFixed(1),    color: 'text-emerald-400' },
                          { cat: 'Unmatched',    count: run.unmatched,  value: run.unmatched * 8500,   pct: ((run.unmatched / run.totalTransactions) * 100).toFixed(1),  color: 'text-destructive' },
                          { cat: 'Exceptions',   count: run.exceptions, value: run.variance,           pct: ((run.exceptions / run.totalTransactions) * 100).toFixed(1), color: 'text-amber-400'   },
                          { cat: 'Suspense',     count: run.suspense,   value: run.suspense * 5200,    pct: ((run.suspense / run.totalTransactions) * 100).toFixed(1),   color: 'text-orange-400'  },
                        ].map(r => (
                          <tr key={r.cat} className="border-b border-border/50 hover:bg-muted/10">
                            <td className="px-4 py-3 text-sm font-medium text-foreground whitespace-nowrap">{r.cat}</td>
                            <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground whitespace-nowrap">{fmtV(r.count)}</td>
                            <td className={cn('px-4 py-3 text-sm tabular-nums font-medium whitespace-nowrap', r.color)}>{run.currency} {fmtV(r.value)}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                                  <div className="h-full bg-primary/60 rounded-full" style={{ width: `${r.pct}%` }} />
                                </div>
                                <span className="text-xs text-muted-foreground tabular-nums">{r.pct}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              {r.cat !== 'Auto-matched' && (
                                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toast.info(`Investigating ${r.cat}…`)}>Investigate</Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── ACTIVITY ─────────────────────────────────────────────── */}
            <TabsContent value="activity" className="mt-0">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Audit Trail &amp; Activity Log</CardTitle></CardHeader>
                    <CardContent className="p-0">
                      {mockActivity.map((evt, i) => {
                        const cfg = ACTIVITY_ICON_CFG[evt.type] ?? ACTIVITY_ICON_CFG.comment;
                        const Icon = cfg.icon;
                        return (
                          <div key={evt.id} className={cn('flex gap-4 px-4 py-3', i < mockActivity.length - 1 && 'border-b border-border/50')}>
                            <div className="flex flex-col items-center gap-1 shrink-0">
                              <div className={cn('w-7 h-7 rounded-full flex items-center justify-center', cfg.bg)}>
                                <Icon className={cn('w-3.5 h-3.5', cfg.color)} />
                              </div>
                              {i < mockActivity.length - 1 && <div className="w-px flex-1 bg-border/40 min-h-[12px]" />}
                            </div>
                            <div className="flex-1 min-w-0 pb-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold text-foreground">{evt.actor}</span>
                                <span className="text-xs text-muted-foreground">{evt.msg}</span>
                              </div>
                              <p className="text-[10px] text-muted-foreground mt-0.5 tabular-nums">2026-05-23 · {evt.time}</p>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                </div>

                <div className="space-y-4">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Run Summary</CardTitle></CardHeader>
                    <CardContent className="space-y-0">
                      {[
                        { k: 'Duration',   v: duration,                                          color: '' },
                        { k: 'Match Rate', v: `${run.matchRate}%`,                               color: run.matchRate >= 95 ? 'text-emerald-400' : 'text-amber-400' },
                        { k: 'Total Tx',   v: fmtV(run.totalTransactions),                       color: '' },
                        { k: 'Matched',    v: fmtV(run.matched),                                 color: 'text-emerald-400' },
                        { k: 'Unmatched',  v: fmtV(run.unmatched),                               color: 'text-destructive' },
                        { k: 'Exceptions', v: fmtV(run.exceptions),                              color: 'text-amber-400' },
                        { k: 'Variance',   v: `${run.currency} ${fmtV(run.variance)}`,           color: run.variance > 0 ? 'text-destructive' : 'text-emerald-400' },
                      ].map(({ k, v, color }) => (
                        <div key={k} className="flex justify-between py-2 border-b border-border/50 last:border-0">
                          <span className="text-xs text-muted-foreground">{k}</span>
                          <span className={cn('text-xs font-semibold tabular-nums', color || 'text-foreground')}>{v}</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Quick Actions</CardTitle></CardHeader>
                    <CardContent className="space-y-2">
                      <Button size="sm" className="w-full h-8 justify-start text-xs" variant="secondary" onClick={() => toast.success('Rematch started')}>
                        <RefreshCw className="w-3.5 h-3.5 mr-2" />Rematch Unmatched
                      </Button>
                      <Button size="sm" className="w-full h-8 justify-start text-xs" variant="secondary" onClick={() => handleAsyncExport('evidence items', totalExcCount)}>
                        <Download className="w-3.5 h-3.5 mr-2" />Download Evidence Pack
                      </Button>
                      <Button size="sm" className="w-full h-8 justify-start text-xs" variant="secondary" asChild>
                        <Link to={`/runs/${run.id}/pipeline`}><FileText className="w-3.5 h-3.5 mr-2" />View Full Pipeline</Link>
                      </Button>
                      <Button size="sm" className="w-full h-8 justify-start text-xs" variant="secondary" asChild>
                        <Link to="/exceptions"><ShieldAlert className="w-3.5 h-3.5 mr-2" />Manage Exceptions</Link>
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </PageShell>
      )}
    </AppLayout>
  );
}
