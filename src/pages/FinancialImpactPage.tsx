import { useState, useMemo } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, ComposedChart, Line, Cell,
} from 'recharts';

import {
  TrendingDown, TrendingUp, Download, ExternalLink, AlertTriangle,
  DollarSign, BarChart3, ShieldAlert, CheckCircle2, Clock,
  ChevronsUpDown, ChevronDown, ChevronUp, FileText, Activity,
  ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRuns } from '@/hooks/useRuns';
import { useMultipleChartData } from '@/hooks/useChartData';
import { toast } from 'sonner';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number, currency = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 }).format(n);

const fmtFull = (n: number) =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);

const SEVERITY_META = {
  critical: { label: 'Critical', dot: 'bg-destructive',           text: 'text-destructive',               badge: 'border-destructive/30 bg-destructive/10 text-destructive'           },
  high:     { label: 'High',     dot: 'bg-[hsl(var(--warning))]', text: 'text-[hsl(var(--warning))]',     badge: 'border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]' },
  medium:   { label: 'Medium',   dot: 'bg-primary',               text: 'text-primary',                   badge: 'border-primary/30 bg-primary/10 text-primary'                       },
  low:      { label: 'Low',      dot: 'bg-muted-foreground',      text: 'text-muted-foreground',           badge: 'border-border bg-muted/30 text-muted-foreground'                   },
};

const STATUS_META: Record<string, { label: string; class: string }> = {
  open:        { label: 'Open',        class: 'border-destructive/30 bg-destructive/10 text-destructive'                         },
  in_progress: { label: 'In Progress', class: 'border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]' },
  resolved:    { label: 'Resolved',    class: 'border-[hsl(var(--success))]/30 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]' },
  approved:    { label: 'Approved',    class: 'border-[hsl(var(--success))]/30 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]' },
  pending:     { label: 'Pending',     class: 'border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]' },
  rejected:    { label: 'Rejected',    class: 'border-destructive/30 bg-destructive/10 text-destructive'                         },
};

const ACTION_TYPE_META: Record<string, { label: string; icon: typeof FileText }> = {
  write_off:    { label: 'Write-off',   icon: FileText   },
  manual_match: { label: 'Manual Match',icon: CheckCircle2 },
  adjustment:   { label: 'Adjustment',  icon: Activity   },
};

type RunSortKey = 'name' | 'variance' | 'matchRate' | 'unmatched' | 'exceptions';

const PERIOD_DAYS: Record<string, number> = { today: 1, week: 7, month: 30 };


// ─── Main page ────────────────────────────────────────────────────────────────

export default function FinancialImpactPage() {
  const { data: mockRuns } = useRuns();
  const { data: charts } = useMultipleChartData([
    'currency_exposure','financial_impact_by_category',
    'daily_variance_with_exceptions','cumulative_impact_data',
    'top_exposure_exceptions','write_off_activity','variance_by_currency_pair',
  ]);
  const currencyExposureData       = (charts?.currency_exposure              ?? []) as any[];
  const financialImpactByCategory  = (charts?.financial_impact_by_category   ?? []) as any[];
  const dailyVarianceWithExceptions= (charts?.daily_variance_with_exceptions  ?? []) as any[];
  const cumulativeImpactData       = (charts?.cumulative_impact_data          ?? []) as any[];
  const topExposureExceptions      = (charts?.top_exposure_exceptions         ?? []) as any[];
  const writeOffActivity           = (charts?.write_off_activity              ?? []) as any[];
  const varianceByCurrencyPair     = (charts?.variance_by_currency_pair       ?? []) as any[];
  const completedRunsList = mockRuns.filter((r: any) => r.status === 'completed');
  const totalVariance   = completedRunsList.reduce((s: number, r: any) => s + (r.variance||0), 0);
  const totalUnmatched  = completedRunsList.reduce((s: number, r: any) => s + (r.unmatched||0), 0);
  const totalMatched    = completedRunsList.reduce((s: number, r: any) => s + (r.matched||0), 0);
  const totalExceptions = completedRunsList.reduce((s: number, r: any) => s + (r.exceptions||0), 0);
  const writeOffTotal   = writeOffActivity.filter((w: any) => w.status === 'approved').reduce((s: number, w: any) => s + (w.amount||0), 0);
  const pendingExposure = topExposureExceptions.filter((e: any) => e.status !== 'resolved').reduce((s: number, e: any) => s + (e.amount||0), 0);
  const maxVariance     = Math.max(...completedRunsList.map((r: any) => r.variance||0), 1);
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('month');
  const [currency, setCurrency] = useState<string>('ALL');
  const [runSortKey, setRunSortKey] = useState<RunSortKey>('variance');
  const [runSortDir, setRunSortDir] = useState<'asc' | 'desc'>('desc');
  const [activeRun, setActiveRun] = useState<string | null>(null);

  const days = PERIOD_DAYS[period];
  const trendSlice = useMemo(() => dailyVarianceWithExceptions.slice(-days), [days]);

  const filteredRuns = useMemo(() => {
    let list = completedRunsList.filter(r => currency === 'ALL' || r.currency === currency);
    return [...list].sort((a, b) => {
      const av = a[runSortKey as keyof typeof a] as number;
      const bv = b[runSortKey as keyof typeof b] as number;
      if (runSortKey === 'name') return runSortDir === 'desc'
        ? String(b.name).localeCompare(String(a.name))
        : String(a.name).localeCompare(String(b.name));
      return runSortDir === 'desc' ? bv - av : av - bv;
    });
  }, [currency, runSortKey, runSortDir]);

  const currencies = useMemo(() => ['ALL', ...Array.from(new Set(completedRunsList.map(r => r.currency)))], []);

  const handleRunSort = (key: RunSortKey) => {
    if (runSortKey === key) setRunSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setRunSortKey(key); setRunSortDir('desc'); }
  };

  const RunSortIcon = ({ k }: { k: RunSortKey }) => {
    if (runSortKey !== k) return <ChevronsUpDown className="w-3 h-3 opacity-40" />;
    return runSortDir === 'desc' ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />;
  };

  const periodLabel = period === 'today' ? 'today' : period === 'week' ? 'this week' : 'this month';

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Financial Impact"
          guideKey="financial_impact"
          description="Variance analysis, exposure tracking, and write-off activity"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Tabs value={period} onValueChange={v => setPeriod(v as typeof period)}>
                <TabsList className="h-8">
                  <TabsTrigger value="today" className="text-xs px-3 h-6">Today</TabsTrigger>
                  <TabsTrigger value="week"  className="text-xs px-3 h-6">7 Days</TabsTrigger>
                  <TabsTrigger value="month" className="text-xs px-3 h-6">30 Days</TabsTrigger>
                </TabsList>
              </Tabs>
              <Button variant="ghost" size="sm" className="h-8 text-muted-foreground border border-border"
                onClick={() => toast.info('Export feature coming soon')}>
                <Download className="w-3.5 h-3.5 mr-1.5" />Export
              </Button>
            </div>
          }
        >
          <div className="space-y-5">

            {/* ── KPI Row ──────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">

              {/* Total Variance */}
              <Card className="h-full bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--warning))]/15 flex items-center justify-center">
                    <BarChart3 className="w-4 h-4 text-[hsl(var(--warning))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{fmt(totalVariance)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Total Variance</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--success))]">
                    <TrendingDown className="w-3 h-3" /><span>−12.3% vs last month</span>
                  </div>
                </CardContent>
              </Card>

              {/* Unmatched Exposure */}
              <Card className="h-full bg-destructive/5 border-destructive/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center">
                    <ShieldAlert className="w-4 h-4 text-destructive" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{fmt(pendingExposure)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Open Exposure</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-destructive">
                    <TrendingUp className="w-3 h-3" /><span>+8.1% vs last month</span>
                  </div>
                </CardContent>
              </Card>

              {/* Write-offs (approved) */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-muted/40 flex items-center justify-center">
                    <FileText className="w-4 h-4 text-foreground" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{fmt(writeOffTotal)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Write-offs (approved)</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-destructive">
                    <TrendingUp className="w-3 h-3" /><span>+2.4% vs last month</span>
                  </div>
                </CardContent>
              </Card>

              {/* Matched Value */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--success))]/10 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-[hsl(var(--success))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{fmt(totalMatched * 12000)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Matched Value</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--success))]">
                    <TrendingUp className="w-3 h-3" /><span>+5.7% vs last month</span>
                  </div>
                </CardContent>
              </Card>

              {/* Exceptions */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{totalExceptions}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Total Exceptions</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--success))]">
                    <TrendingDown className="w-3 h-3" /><span>−4 vs yesterday</span>
                  </div>
                </CardContent>
              </Card>

              {/* Avg Match Rate */}
              <Card className="h-full bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--success))]/10 flex items-center justify-center">
                    <DollarSign className="w-4 h-4 text-[hsl(var(--success))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">
                    {(completedRunsList.reduce((s, r) => s + r.matchRate, 0) / completedRunsList.length).toFixed(1)}%
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">Avg Match Rate</p>
                  <Progress value={97.4} className="h-1 mt-2 [&>div]:bg-[hsl(var(--success))]" />
                </CardContent>
              </Card>
            </div>

            {/* ── Charts row 1: Daily trend + Category ─────────────────── */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

              {/* Daily variance + exceptions composed chart */}
              <Card className="xl:col-span-2 h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Activity className="w-4 h-4 text-primary shrink-0" />
                      Daily Variance &amp; Exception Volume — {period === 'today' ? 'Today' : period === 'week' ? 'Last 7 Days' : 'Last 30 Days'}
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="px-2 pb-4">
                  <div className="w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height={200}>
                      <ComposedChart data={trendSlice} margin={{ top: 0, right: 16, left: -15, bottom: 0 }}>
                        <defs>
                          <linearGradient id="varGradFull" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="hsl(var(--warning))" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="hsl(var(--warning))" stopOpacity={0}    />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                          tickFormatter={d => days <= 7 ? d : d.split(' ')[1]}
                          axisLine={false} tickLine={false}
                          interval={days <= 7 ? 0 : 4}
                        />
                        <YAxis
                          yAxisId="left"
                          tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                          tickFormatter={v => `$${(v / 1000).toFixed(0)}k`}
                          axisLine={false} tickLine={false}
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false} tickLine={false}
                          width={28}
                        />
                        <Tooltip
                          contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                          labelStyle={{ fontWeight: 600, color: 'hsl(var(--foreground))', marginBottom: 4 }}
                          formatter={(v: number, name: string) =>
                            name === 'variance' ? [`$${fmtFull(v)}`, 'Variance'] :
                            name === 'exceptions' ? [v, 'Exceptions'] :
                            name === 'writeOffs' ? [`$${fmtFull(v)}`, 'Write-offs'] : [v, name]
                          }
                        />
                        <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                        <Area
                          yAxisId="left"
                          type="monotone"
                          dataKey="variance"
                          name="variance"
                          stroke="hsl(var(--warning))"
                          strokeWidth={2}
                          fill="url(#varGradFull)"
                          dot={false}
                        />
                        <Bar
                          yAxisId="right"
                          dataKey="exceptions"
                          name="exceptions"
                          fill="hsl(var(--destructive))"
                          opacity={0.5}
                          radius={[2, 2, 0, 0]}
                          barSize={days <= 7 ? 16 : 6}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="resolved"
                          name="resolved"
                          stroke="hsl(var(--success))"
                          strokeWidth={1.5}
                          dot={false}
                          strokeDasharray="4 2"
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Variance by Category */}
              <Card className="xl:col-span-1 h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-primary shrink-0" />
                    Variance by Category
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-2 pb-4">
                  <div className="w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart
                        data={financialImpactByCategory}
                        layout="vertical"
                        margin={{ top: 0, right: 48, left: 4, bottom: 0 }}
                        barSize={10}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                        <XAxis
                          type="number"
                          tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                          tickFormatter={v => `$${(v / 1000).toFixed(0)}k`}
                          axisLine={false} tickLine={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="category"
                          tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false} tickLine={false}
                          width={90}
                        />
                        <Tooltip
                          formatter={(v: number) => [`$${fmtFull(v)}`, 'Variance']}
                          contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                        />
                        <Bar dataKey="variance" radius={[0, 4, 4, 0]} label={{ position: 'right', fontSize: 10, fill: 'hsl(var(--muted-foreground))', formatter: (v: number) => `$${(v/1000).toFixed(0)}k` }}>
                          {financialImpactByCategory.map((_, i) => (
                            <Cell key={i} fill={['hsl(var(--warning))', '#6366f1', '#14b8a6', '#10b981', '#f59e0b'][i % 5]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* ── Charts row 2: Cumulative + Currency Exposure ─────────── */}
            <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">

              {/* Cumulative impact area */}
              <Card className="xl:col-span-3 h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-primary shrink-0" />
                      Cumulative Variance — 8-Day Trend
                    </CardTitle>
                    <p className="text-xs text-muted-foreground shrink-0">
                      Peak: <span className="font-semibold text-foreground">{fmt(2_291_100)}</span>
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="px-2 pb-4">
                  <div className="w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height={180}>
                      <AreaChart data={cumulativeImpactData} margin={{ top: 0, right: 8, left: -15, bottom: 0 }}>
                        <defs>
                          <linearGradient id="cumGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}    />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false}
                          tickFormatter={v => `$${(v / 1000000).toFixed(1)}M`} />
                        <Tooltip
                          formatter={(v: number) => [`$${fmtFull(v)}`, 'Cumulative']}
                          contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                          labelStyle={{ fontWeight: 600, color: 'hsl(var(--foreground))' }}
                        />
                        <Area type="monotone" dataKey="cumulative" stroke="hsl(var(--primary))" strokeWidth={2}
                          fill="url(#cumGrad)" dot={{ r: 3, fill: 'hsl(var(--primary))' }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Currency Exposure */}
              <Card className="xl:col-span-2 h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-primary shrink-0" />
                    Currency Exposure
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-2.5">
                  {currencyExposureData.map(d => {
                    const pct = Math.round((d.matched / d.exposure) * 100);
                    const pendingPct = Math.round((d.pending / d.exposure) * 100);
                    const isAtRisk = d.matched === 0;
                    return (
                      <div key={d.currency} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Badge variant="outline" className="text-[10px] font-semibold shrink-0">{d.currency}</Badge>
                            <span className="text-xs text-muted-foreground truncate">{fmt(d.exposure)}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isAtRisk
                              ? <span className="text-[10px] font-medium text-destructive flex items-center gap-0.5"><AlertTriangle className="w-2.5 h-2.5" />At risk</span>
                              : <span className="text-[10px] font-medium text-[hsl(var(--success))]">{pct}% matched</span>
                            }
                            <span className="text-[10px] text-muted-foreground">| {fmt(d.pending)} pending</span>
                          </div>
                        </div>
                        <div className="relative h-2 rounded-full bg-muted overflow-hidden">
                          <div
                            className={cn('absolute left-0 top-0 h-full rounded-full transition-all', isAtRisk ? 'bg-destructive' : 'bg-[hsl(var(--success))]')}
                            style={{ width: `${pct}%` }}
                          />
                          <div
                            className="absolute top-0 h-full rounded-full bg-[hsl(var(--warning))]/60"
                            style={{ left: `${pct}%`, width: `${pendingPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  <div className="flex items-center gap-4 pt-1">
                    {[['hsl(var(--success))', 'Matched'], ['hsl(var(--warning))', 'Pending'], ['hsl(var(--destructive))', 'At Risk']].map(([c, l]) => (
                      <div key={l} className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: c }} />
                        <span className="text-[10px] text-muted-foreground">{l}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* ── Per-Run Breakdown table ───────────────────────────────── */}
            <Card>
              <CardHeader className="pb-0 pt-4 px-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-primary shrink-0" />
                    Per-Run Breakdown
                    <Badge variant="secondary" className="text-[10px]">{filteredRuns.length}</Badge>
                  </CardTitle>
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex gap-1">
                      {currencies.map(c => (
                        <button
                          key={c}
                          onClick={() => setCurrency(c)}
                          className={cn(
                            'text-[10px] font-medium px-2 py-1 rounded border transition-colors',
                            currency === c
                              ? 'bg-primary/10 border-primary/30 text-primary'
                              : 'bg-muted/20 border-border/50 text-muted-foreground hover:border-border'
                          )}
                        >{c}</button>
                      ))}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0 mt-3">
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-max">
                    <thead>
                      <tr className="border-y border-border bg-muted/30">
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap"
                            onClick={() => handleRunSort('name')}>Run <RunSortIcon k="name" /></button>
                        </th>
                        <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Currency</th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap"
                            onClick={() => handleRunSort('matchRate')}>Match Rate <RunSortIcon k="matchRate" /></button>
                        </th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap"
                            onClick={() => handleRunSort('variance')}>Variance <RunSortIcon k="variance" /></button>
                        </th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap"
                            onClick={() => handleRunSort('unmatched')}>Unmatched <RunSortIcon k="unmatched" /></button>
                        </th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap"
                            onClick={() => handleRunSort('exceptions')}>Exceptions <RunSortIcon k="exceptions" /></button>
                        </th>
                        <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Variance Bar</th>
                        <th className="px-4 py-2.5 w-16" />
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRuns.map(run => {
                        const varPct = maxVariance > 0 ? Math.round((run.variance / maxVariance) * 100) : 0;
                        const isActive = activeRun === run.id;
                        return (
                          <>
                            <tr
                              key={run.id}
                              className={cn(
                                'border-b border-border last:border-0 cursor-pointer transition-colors',
                                isActive ? 'bg-muted/30' : 'hover:bg-muted/20'
                              )}
                              onClick={() => setActiveRun(isActive ? null : run.id)}
                            >
                              <td className="px-4 py-3 whitespace-nowrap">
                                <p className="text-sm font-medium text-foreground truncate max-w-[200px]">{run.name}</p>
                                <p className="text-xs text-muted-foreground">{new Date(run.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <Badge variant="outline" className="text-xs font-semibold">{run.currency}</Badge>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap min-w-[100px]">
                                <div className="space-y-1">
                                  <span className={cn('text-sm font-semibold tabular-nums',
                                    run.matchRate >= 97 ? 'text-[hsl(var(--success))]' :
                                    run.matchRate >= 90 ? 'text-[hsl(var(--warning))]' : 'text-destructive'
                                  )}>{run.matchRate}%</span>
                                  <Progress
                                    value={run.matchRate}
                                    className={cn('h-1 w-20',
                                      run.matchRate >= 97 ? '[&>div]:bg-[hsl(var(--success))]' :
                                      run.matchRate >= 90 ? '[&>div]:bg-[hsl(var(--warning))]' : '[&>div]:bg-destructive'
                                    )}
                                  />
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={cn('text-sm font-semibold tabular-nums',
                                  run.variance > 100000 ? 'text-destructive' :
                                  run.variance > 30000  ? 'text-[hsl(var(--warning))]' : 'text-foreground'
                                )}>
                                  {run.variance > 0 ? `${run.currency} ${fmtFull(run.variance)}` : '—'}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm tabular-nums text-muted-foreground">{run.unmatched}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={cn('text-sm tabular-nums font-medium',
                                  run.exceptions > 20 ? 'text-destructive' : run.exceptions > 5 ? 'text-[hsl(var(--warning))]' : 'text-foreground'
                                )}>{run.exceptions}</span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap min-w-[120px]">
                                <div className="space-y-1">
                                  <Progress
                                    value={varPct}
                                    className={cn('h-2 w-24',
                                      varPct > 60 ? '[&>div]:bg-destructive' :
                                      varPct > 20 ? '[&>div]:bg-[hsl(var(--warning))]' : '[&>div]:bg-[hsl(var(--success))]'
                                    )}
                                  />
                                  <span className="text-[10px] text-muted-foreground">{varPct}% of peak</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                                <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" asChild>
                                  <Link to={`/runs/${run.id}`}><ExternalLink className="w-3 h-3 mr-1" />View</Link>
                                </Button>
                              </td>
                            </tr>
                            {/* Expanded detail */}
                            {isActive && (
                              <tr key={`${run.id}-detail`} className="border-b border-border bg-muted/20">
                                <td colSpan={8} className="px-5 py-3">
                                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {[
                                      { label: 'Source A',       value: run.sourceA  },
                                      { label: 'Source B',       value: run.sourceB  },
                                      { label: 'Strategy',       value: run.strategy },
                                      { label: 'Total Tx',       value: fmtFull(run.totalTransactions) },
                                      { label: 'Matched',        value: fmtFull(run.matched)           },
                                      { label: 'Suspense Items', value: String(run.suspense)            },
                                      { label: 'Created By',     value: run.createdBy                  },
                                      { label: 'Duration',       value: run.completedAt
                                          ? `${Math.round((new Date(run.completedAt).getTime() - new Date(run.createdAt).getTime()) / 60000)} min`
                                          : '—' },
                                    ].map(({ label, value }) => (
                                      <div key={label}>
                                        <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
                                        <p className="text-xs font-medium text-foreground mt-0.5 truncate">{value}</p>
                                      </div>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* ── Bottom row: Top Exposures + Write-off Activity ────────── */}
            <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">

              {/* Top exceptions by exposure */}
              <Card className="xl:col-span-3 h-full">
                <CardHeader className="pb-0 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-primary shrink-0" />
                    Top Exceptions by Financial Exposure
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 mt-3">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-y border-border bg-muted/30">
                          {['Ref', 'Exception', 'Run', 'Amount', 'Severity', 'Status', 'Age'].map(h => (
                            <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {topExposureExceptions.map(exc => {
                          const sev  = SEVERITY_META[exc.severity as keyof typeof SEVERITY_META];
                          const stat = STATUS_META[exc.status];
                          return (
                            <tr key={exc.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                              <td className="px-4 py-3 whitespace-nowrap text-xs font-mono text-muted-foreground">{exc.ref}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <p className="text-sm font-medium text-foreground truncate max-w-[180px]">{exc.title}</p>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <p className="text-xs text-muted-foreground truncate max-w-[160px]">{exc.runName}</p>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={cn('text-sm font-bold tabular-nums', sev.text)}>
                                  {exc.currency} {fmtFull(exc.amount)}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <Badge variant="outline" className={cn('text-[10px]', sev.badge)}>
                                  <span className={cn('w-1.5 h-1.5 rounded-full mr-1 inline-block', sev.dot)} />
                                  {sev.label}
                                </Badge>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <Badge variant="outline" className={cn('text-[10px]', stat.class)}>{stat.label}</Badge>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                                {exc.age}d
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Write-off & adjustment activity */}
              <Card className="xl:col-span-2 h-full">
                <CardHeader className="pb-3 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary shrink-0" />
                    Write-off &amp; Adjustment Activity
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-0">
                  {writeOffActivity.map((item, i) => {
                    const typeMeta = ACTION_TYPE_META[item.type] ?? ACTION_TYPE_META['write_off'];
                    const statMeta = STATUS_META[item.status];
                    const TypeIcon = typeMeta.icon;
                    const isPositive = item.status === 'approved';
                    const isNegative = item.status === 'rejected';
                    return (
                      <div key={item.id}>
                        <div className="flex items-start gap-3 py-2.5">
                          <div className={cn(
                            'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5',
                            isPositive ? 'bg-[hsl(var(--success))]/10' : isNegative ? 'bg-destructive/10' : 'bg-[hsl(var(--warning))]/10'
                          )}>
                            <TypeIcon className={cn('w-3.5 h-3.5',
                              isPositive ? 'text-[hsl(var(--success))]' : isNegative ? 'text-destructive' : 'text-[hsl(var(--warning))]'
                            )} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 min-w-0">
                              <p className="text-xs font-medium text-foreground truncate">{item.description}</p>
                              <span className={cn(
                                'text-xs font-bold tabular-nums shrink-0 flex items-center gap-0.5',
                                isNegative ? 'text-muted-foreground line-through' : isPositive ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--warning))]'
                              )}>
                                {isPositive ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                                {item.currency} {fmtFull(item.amount)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 mt-0.5">
                              <p className="text-[10px] text-muted-foreground">{item.requestedBy} · {new Date(item.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</p>
                              <Badge variant="outline" className={cn('text-[9px] h-4 px-1.5 shrink-0', statMeta.class)}>{statMeta.label}</Badge>
                            </div>
                          </div>
                        </div>
                        {i < writeOffActivity.length - 1 && <Separator />}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          </div>
        </PageShell>
      )}
    </AppLayout>
  );
}
