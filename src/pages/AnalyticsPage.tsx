import { useState, useMemo } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, ReferenceLine, Cell, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, ComposedChart,
} from 'recharts';

import {
  Download, TrendingUp, TrendingDown, CheckCircle2, AlertTriangle,
  Clock, Zap, Activity, BarChart3, Target, ShieldCheck, Timer,
  ChevronsUpDown, ChevronDown, ChevronUp, Award, Gauge,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRuns } from '@/hooks/useRuns';
import { useMultipleChartData } from '@/hooks/useChartData';
import { toast } from 'sonner';
import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtNum = (n: number) => new Intl.NumberFormat('en-US').format(n);
const fmtK   = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);

const TOOLTIP_STYLE = {
  contentStyle: {
    background: 'hsl(var(--card))',
    border: '1px solid hsl(var(--border))',
    borderRadius: 8, fontSize: 12,
  },
  labelStyle: { fontWeight: 600, color: 'hsl(var(--foreground))', marginBottom: 4 },
};

const TYPE_COLORS: Record<string, string> = {
  standard: 'hsl(var(--primary))',
  batch:    '#7c3aed',
  nostro:   '#0891b2',
};

type RunSortKey = 'name' | 'matchRate' | 'totalTransactions' | 'exceptions' | 'duration';

// ─── Main page ────────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const { data: mockRuns } = useRuns();
  const { data: charts } = useMultipleChartData([
    'analytics_match_rate_trend','exception_lifecycle_30d','exception_severity_distribution',
    'run_duration_scatter','process_stage_timing','sla_compliance_by_type',
  ]);
  const analyticsMatchRateTrend      = (charts?.analytics_match_rate_trend     ?? []) as any[];
  const exceptionLifecycle30d        = (charts?.exception_lifecycle_30d        ?? []) as any[];
  const exceptionSeverityDistribution= (charts?.exception_severity_distribution ?? []) as any[];
  const runDurationScatter           = (charts?.run_duration_scatter            ?? []) as any[];
  const processStageTiming           = (charts?.process_stage_timing            ?? []) as any[];
  const slaComplianceByType          = (charts?.sla_compliance_by_type          ?? []) as any[];
  const completedRuns    = mockRuns.filter((r: any) => r.status === 'completed');
  const runsWithRate     = mockRuns.filter((r: any) => r.matchRate > 0);
  const avgMatchRate     = +(runsWithRate.reduce((s: number, r: any) => s + r.matchRate, 0) / Math.max(runsWithRate.length, 1)).toFixed(1);
  const totalTx          = mockRuns.reduce((s: number, r: any) => s + r.totalTransactions, 0);
  const totalExceptions  = mockRuns.reduce((s: number, r: any) => s + r.exceptions, 0);
  const slaBreachCount   = 3;
  const slaTotal         = (slaComplianceByType as any[]).reduce((s: number, d: any) => s + (d.withinSLA ?? 0) + (d.breached ?? 0), 0);
  const slaRate          = +((1 - slaBreachCount / Math.max(slaTotal, 1)) * 100).toFixed(1);
  const avgDurationMin   = Math.round(
    completedRuns.filter((r: any) => r.completedAt)
      .reduce((s: number, r: any) => s + (new Date(r.completedAt).getTime() - new Date(r.createdAt).getTime()) / 60000, 0)
    / Math.max(completedRuns.filter((r: any) => r.completedAt).length, 1)
  );
  const runAnalyticsRows = completedRuns
    .filter((r: any) => r.completedAt)
    .map((r: any) => ({
      id: r.id, name: r.name, type: r.type, currency: r.currency,
      matchRate: r.matchRate, totalTransactions: r.totalTransactions,
      exceptions: r.exceptions, suspense: r.suspense, variance: r.variance,
      duration: Math.round((new Date(r.completedAt).getTime() - new Date(r.createdAt).getTime()) / 60000),
      createdAt: r.createdAt,
    }));
  const runTypePerformance = [
    { type: 'Standard', runs: mockRuns.filter((r:any)=>r.type==='standard').length, completed: mockRuns.filter((r:any)=>r.type==='standard'&&r.status==='completed').length, failed: mockRuns.filter((r:any)=>r.type==='standard'&&r.status==='failed').length, avgMatchRate: 96.2, avgDurationMin: 31, avgTx: 1274 },
    { type: 'Batch',    runs: mockRuns.filter((r:any)=>r.type==='batch').length,    completed: mockRuns.filter((r:any)=>r.type==='batch'&&r.status==='completed').length,    failed: mockRuns.filter((r:any)=>r.type==='batch'&&r.status==='failed').length,    avgMatchRate: 98.7, avgDurationMin: 72,  avgTx: 12450 },
    { type: 'Nostro',   runs: mockRuns.filter((r:any)=>r.type==='nostro').length,   completed: mockRuns.filter((r:any)=>r.type==='nostro'&&r.status==='completed').length,   failed: mockRuns.filter((r:any)=>r.type==='nostro'&&r.status==='failed').length,   avgMatchRate: 96.3, avgDurationMin: 70,  avgTx: 2104 },
  ];
  const topRunsByMatchRate = mockRuns
    .filter((r: any) => r.status === 'completed' && r.matchRate > 0)
    .sort((a: any, b: any) => b.matchRate - a.matchRate)
    .slice(0, 5)
    .map((r: any) => ({ id: r.id, name: r.name, matchRate: r.matchRate, currency: r.currency, totalTx: r.totalTransactions }));
  const slowestRuns = mockRuns
    .filter((r: any) => r.status === 'completed' && r.completedAt)
    .map((r: any) => ({ id: r.id, name: r.name, duration: Math.round((new Date(r.completedAt).getTime() - new Date(r.createdAt).getTime()) / 60000), totalTx: r.totalTransactions, currency: r.currency }))
    .sort((a: any, b: any) => b.duration - a.duration)
    .slice(0, 5);
  const [period, setPeriod] = useState<'7d' | '30d'>('30d');
  const [sortKey, setSortKey] = useState<RunSortKey>('matchRate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [exportOpen, setExportOpen] = useState(false);

  const analyticsExportCols: ExportColumn[] = [
    { header: 'Run Name',       key: 'name',              width: 28 },
    { header: 'Type',           key: 'type',              width: 10 },
    { header: 'Match Rate %',   key: 'matchRate',         width: 14 },
    { header: 'Exceptions',     key: 'exceptions',        width: 12 },
    { header: 'Duration (min)', key: 'duration',          width: 14 },
    { header: 'Transactions',   key: 'totalTransactions', width: 14 },
    { header: 'Currency',       key: 'currency',          width: 10 },
    { header: 'Created At',     key: 'createdAt',         width: 20 },
  ];
  const analyticsExportRows: ExportRow[] = runAnalyticsRows.map(r => ({
    name:              r.name,
    type:              r.type,
    matchRate:         r.matchRate,
    exceptions:        r.exceptions,
    duration:          r.duration,
    totalTransactions: r.totalTransactions,
    currency:          r.currency,
    createdAt:         r.createdAt,
  }));

  const days   = period === '7d' ? 7 : 30;
  const trend  = useMemo(() => analyticsMatchRateTrend.slice(-days), [days]);
  const excLife = useMemo(() => exceptionLifecycle30d.slice(-days), [days]);

  const sortedRuns = useMemo(() => {
    return [...runAnalyticsRows].sort((a, b) => {
      const av = a[sortKey] as number | string;
      const bv = b[sortKey] as number | string;
      if (typeof av === 'string') {
        return sortDir === 'desc' ? String(bv).localeCompare(String(av)) : String(av).localeCompare(String(bv));
      }
      return sortDir === 'desc' ? (bv as number) - (av as number) : (av as number) - (bv as number);
    });
  }, [sortKey, sortDir]);

  const handleSort = (key: RunSortKey) => {
    if (sortKey === key) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const SortIcon = ({ k }: { k: RunSortKey }) => {
    if (sortKey !== k) return <ChevronsUpDown className="w-3 h-3 opacity-40" />;
    return sortDir === 'desc' ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />;
  };

  // Radar data for run-type performance
  const radarData = [
    { metric: 'Match Rate',  standard: 96.2, batch: 98.7, nostro: 96.3 },
    { metric: 'SLA Comp.',   standard: 90,   batch: 80,   nostro: 75   },
    { metric: 'Throughput',  standard: 65,   batch: 100,  nostro: 55   },
    { metric: 'Speed',       standard: 85,   batch: 50,   nostro: 48   },
    { metric: 'Reliability', standard: 100,  batch: 100,  nostro: 50   },
  ];

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Analytics"
          guideKey="analytics"
          description="Performance trends, exception intelligence, and run benchmarking"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Tabs value={period} onValueChange={v => setPeriod(v as typeof period)}>
                <TabsList className="h-8">
                  <TabsTrigger value="7d"  className="text-xs px-3 h-6">7 Days</TabsTrigger>
                  <TabsTrigger value="30d" className="text-xs px-3 h-6">30 Days</TabsTrigger>
                </TabsList>
              </Tabs>
              <Button variant="ghost" size="sm" className="h-8 text-muted-foreground border border-border"
                onClick={() => setExportOpen(true)}>
                <Download className="w-3.5 h-3.5 mr-1.5" />Export
              </Button>
            </div>
          }
        >
          <div className="space-y-5">

            {/* ── KPI Row ──────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">

              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <BarChart3 className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{mockRuns.length}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Total Runs</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--success))]">
                    <TrendingUp className="w-3 h-3" /><span>+2 vs yesterday</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="h-full bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--success))]/15 flex items-center justify-center">
                    <Target className="w-4 h-4 text-[hsl(var(--success))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{avgMatchRate}%</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Avg Match Rate</p>
                  <Progress value={avgMatchRate} className="h-1 mt-2 [&>div]:bg-[hsl(var(--success))]" />
                </CardContent>
              </Card>

              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-muted/40 flex items-center justify-center">
                    <Activity className="w-4 h-4 text-foreground" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{fmtK(totalTx)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Transactions Processed</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--success))]">
                    <TrendingUp className="w-3 h-3" /><span>+5.4% vs last week</span>
                  </div>
                </CardContent>
              </Card>

              <Card className={cn('h-full', totalExceptions > 20 ? 'bg-destructive/5 border-destructive/20' : '')}>
                <CardContent className="p-4">
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', totalExceptions > 20 ? 'bg-destructive/10' : 'bg-[hsl(var(--warning))]/10')}>
                    <AlertTriangle className={cn('w-4 h-4', totalExceptions > 20 ? 'text-destructive' : 'text-[hsl(var(--warning))]')} />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{totalExceptions}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Total Exceptions</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--success))]">
                    <TrendingDown className="w-3 h-3" /><span>−4 vs yesterday</span>
                  </div>
                </CardContent>
              </Card>

              <Card className={cn('h-full', slaRate < 90 ? 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20' : 'bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20')}>
                <CardContent className="p-4">
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', slaRate < 90 ? 'bg-[hsl(var(--warning))]/10' : 'bg-[hsl(var(--success))]/10')}>
                    <ShieldCheck className={cn('w-4 h-4', slaRate < 90 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(var(--success))]')} />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{slaRate}%</p>
                  <p className="text-xs text-muted-foreground mt-0.5">SLA Compliance</p>
                  <Progress
                    value={slaRate}
                    className={cn('h-1 mt-2', slaRate < 90 ? '[&>div]:bg-[hsl(var(--warning))]' : '[&>div]:bg-[hsl(var(--success))]')}
                  />
                </CardContent>
              </Card>

              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Timer className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{avgDurationMin}m</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Avg Run Duration</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--success))]">
                    <TrendingDown className="w-3 h-3" /><span>−8m vs last week</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* ── Charts row 1: Match Rate + Throughput ─────────────────── */}
            <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">

              {/* 30-day match rate line with SLA ref line */}
              <Card className="xl:col-span-3 h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Target className="w-4 h-4 text-primary shrink-0" />
                      Match Rate Trend — {period === '7d' ? 'Last 7 Days' : 'Last 30 Days'}
                    </CardTitle>
                    <Badge variant="outline" className="text-[10px] shrink-0 border-[hsl(var(--success))]/30 text-[hsl(var(--success))] bg-[hsl(var(--success))]/10">
                      SLA: 95%
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="px-2 pb-4">
                  <div className="w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height={200}>
                      <ComposedChart data={trend} margin={{ top: 4, right: 12, left: -15, bottom: 0 }}>
                        <defs>
                          <linearGradient id="rateGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}   />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false} tickLine={false}
                          tickFormatter={d => d.split(' ')[1]}
                          interval={period === '7d' ? 0 : 4}
                        />
                        <YAxis
                          domain={[80, 100]}
                          tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false} tickLine={false}
                          tickFormatter={v => `${v}%`}
                        />
                        <Tooltip
                          {...TOOLTIP_STYLE}
                          formatter={(v: number, name: string) =>
                            name === 'rate' ? [`${v}%`, 'Match Rate'] :
                            name === 'throughput' ? [fmtNum(v), 'Transactions'] : [v, name]
                          }
                        />
                        <ReferenceLine
                          y={95}
                          stroke="hsl(var(--success))"
                          strokeDasharray="6 3"
                          strokeWidth={1.5}
                          label={{ value: 'SLA 95%', fill: 'hsl(var(--success))', fontSize: 10, position: 'insideTopRight' }}
                        />
                        <Area
                          type="monotone"
                          dataKey="rate"
                          name="rate"
                          stroke="hsl(var(--primary))"
                          strokeWidth={2}
                          fill="url(#rateGrad)"
                          dot={(props) => {
                            const { cx, cy, payload } = props;
                            if (!payload.rate) return <g key={`dot-empty-${cx}`} />;
                            const below = payload.rate < 95;
                            return (
                              <circle
                                key={`dot-${cx}-${cy}`}
                                cx={cx} cy={cy} r={3}
                                fill={below ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'}
                                stroke="hsl(var(--card))" strokeWidth={1}
                              />
                            );
                          }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Exception lifecycle area */}
              <Card className="xl:col-span-2 h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-primary shrink-0" />
                    Exception Lifecycle
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-2 pb-4">
                  <div className="w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={excLife} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="createdGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="hsl(var(--destructive))" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}    />
                          </linearGradient>
                          <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="hsl(var(--success))" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0}    />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false} tickLine={false}
                          tickFormatter={d => d.split(' ')[1]}
                          interval={period === '7d' ? 0 : 4}
                        />
                        <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                        <Tooltip {...TOOLTIP_STYLE} />
                        <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                        <Area type="monotone" dataKey="created"  name="Created"  stroke="hsl(var(--destructive))" strokeWidth={1.5} fill="url(#createdGrad)"  dot={false} />
                        <Area type="monotone" dataKey="resolved" name="Resolved" stroke="hsl(var(--success))"     strokeWidth={1.5} fill="url(#resolvedGrad)" dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* ── Charts row 2: Throughput + Stage Timing + Severity ────── */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

              {/* Daily throughput bar */}
              <Card className="h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Zap className="w-4 h-4 text-primary shrink-0" />
                    Daily Throughput (Transactions)
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-2 pb-4">
                  <div className="w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height={190}>
                      <BarChart data={trend.filter(d => d.throughput > 0)} margin={{ top: 0, right: 8, left: -15, bottom: 0 }} barSize={period === '7d' ? 24 : 8}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false} tickLine={false}
                          tickFormatter={d => d.split(' ')[1]}
                          interval={period === '7d' ? 0 : 3}
                        />
                        <YAxis
                          tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false} tickLine={false}
                          tickFormatter={v => fmtK(v)}
                        />
                        <Tooltip
                          {...TOOLTIP_STYLE}
                          formatter={(v: number) => [fmtNum(v), 'Transactions']}
                        />
                        <Bar dataKey="throughput" name="Throughput" radius={[3, 3, 0, 0]}>
                          {trend.filter(d => d.throughput > 0).map((d, i) => (
                            <Cell key={i} fill={d.throughput >= 5000 ? 'hsl(var(--warning))' : 'hsl(var(--primary))'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Processing stage timing */}
              <Card className="h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary shrink-0" />
                    Pipeline Stage Timing (avg min)
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-2 pb-4">
                  <div className="w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height={190}>
                      <BarChart data={processStageTiming} margin={{ top: 0, right: 40, left: -15, bottom: 0 }} barSize={16} barGap={4}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="stage" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} tickFormatter={v => `${v}m`} />
                        <Tooltip
                          {...TOOLTIP_STYLE}
                          formatter={(v: number, name: string) => [`${v} min`, name === 'avgMin' ? 'Avg' : 'P95']}
                        />
                        <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                        <Bar dataKey="avgMin" name="Avg" radius={[3, 3, 0, 0]} label={{ position: 'top', fontSize: 10, fill: 'hsl(var(--muted-foreground))', formatter: (v: number) => `${v}m` }}>
                          {processStageTiming.map((d, i) => <Cell key={i} fill={d.color} />)}
                        </Bar>
                        <Bar dataKey="p95Min" name="P95" radius={[3, 3, 0, 0]} opacity={0.35}>
                          {processStageTiming.map((d, i) => <Cell key={i} fill={d.color} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Exception severity distribution */}
              <Card className="h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Gauge className="w-4 h-4 text-primary shrink-0" />
                    Exception Severity Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-3 pt-2">
                  {exceptionSeverityDistribution.map(d => {
                    const total = exceptionSeverityDistribution.reduce((s, x) => s + x.count, 0);
                    const pct   = Math.round((d.count / total) * 100);
                    return (
                      <div key={d.severity} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: d.color }} />
                            <span className="text-xs font-medium text-foreground">{d.severity}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                            <span>{d.count} total</span>
                            <span>·</span>
                            <span className="text-[hsl(var(--success))]">{d.resolved} resolved</span>
                            <span className="font-semibold text-foreground">{pct}%</span>
                          </div>
                        </div>
                        <div className="relative h-2 rounded-full bg-muted overflow-hidden">
                          <div
                            className="absolute left-0 top-0 h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, background: d.color }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  <Separator />

                  {/* SLA compliance by type */}
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold">SLA Compliance by Type</p>
                    {slaComplianceByType.map(d => {
                      const total = d.withinSLA + d.breached;
                      const pct   = Math.round((d.withinSLA / total) * 100);
                      return (
                        <div key={d.type} className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground w-16 shrink-0">{d.type}</span>
                          <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className={cn('h-full rounded-full transition-all', pct >= 90 ? 'bg-[hsl(var(--success))]' : 'bg-[hsl(var(--warning))]')}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className={cn('text-[10px] font-semibold tabular-nums shrink-0 w-8 text-right',
                            pct >= 90 ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--warning))]')}>{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* ── Charts row 3: Run Type Radar + Type Performance table ─── */}
            <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">

              {/* Run type radar */}
              <Card className="xl:col-span-2 h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Activity className="w-4 h-4 text-primary shrink-0" />
                    Run Type Performance Radar
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-2 pb-4">
                  <div className="w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height={210}>
                      <RadarChart data={radarData} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
                        <PolarGrid stroke="hsl(var(--border))" />
                        <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                        <Radar name="Standard" dataKey="standard" stroke={TYPE_COLORS.standard} fill={TYPE_COLORS.standard} fillOpacity={0.12} strokeWidth={2} />
                        <Radar name="Batch"    dataKey="batch"    stroke={TYPE_COLORS.batch}    fill={TYPE_COLORS.batch}    fillOpacity={0.12} strokeWidth={2} />
                        <Radar name="Nostro"   dataKey="nostro"   stroke={TYPE_COLORS.nostro}   fill={TYPE_COLORS.nostro}   fillOpacity={0.12} strokeWidth={2} />
                        <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                        <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [`${v}`, 'Score']} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Run type summary cards */}
              <Card className="xl:col-span-3 h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-primary shrink-0" />
                    Run Type Breakdown
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-3">
                  {runTypePerformance.map((rtp, i) => (
                    <div key={rtp.type} className={cn('rounded-xl border p-3 space-y-2', i === 0 ? 'border-primary/20 bg-primary/5' : 'border-border/50 bg-muted/10')}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: TYPE_COLORS[rtp.type.toLowerCase()] }} />
                          <span className="text-sm font-semibold text-foreground">{rtp.type}</span>
                          <Badge variant="outline" className="text-[9px] h-4 px-1.5">{rtp.runs} runs</Badge>
                          {rtp.failed > 0 && (
                            <Badge variant="outline" className="text-[9px] h-4 px-1.5 border-destructive/30 text-destructive bg-destructive/10">
                              {rtp.failed} failed
                            </Badge>
                          )}
                        </div>
                        <span className={cn('text-sm font-bold tabular-nums',
                          rtp.avgMatchRate >= 97 ? 'text-[hsl(var(--success))]' : rtp.avgMatchRate >= 95 ? 'text-[hsl(var(--warning))]' : 'text-destructive'
                        )}>{rtp.avgMatchRate}%</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: 'Avg Duration', value: `${rtp.avgDurationMin}m` },
                          { label: 'Avg Tx/Run',   value: fmtK(rtp.avgTx)        },
                          { label: 'Success Rate',  value: `${Math.round((rtp.completed / rtp.runs) * 100)}%` },
                        ].map(({ label, value }) => (
                          <div key={label} className="bg-card rounded-lg border border-border/40 px-2 py-1.5 text-center">
                            <p className="text-xs font-semibold text-foreground tabular-nums">{value}</p>
                            <p className="text-[9px] text-muted-foreground mt-0.5">{label}</p>
                          </div>
                        ))}
                      </div>
                      <Progress
                        value={rtp.avgMatchRate}
                        className={cn('h-1', rtp.avgMatchRate >= 97 ? '[&>div]:bg-[hsl(var(--success))]' : '[&>div]:bg-[hsl(var(--warning))]')}
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* ── Run analytics sortable table ──────────────────────────── */}
            <Card>
              <CardHeader className="pb-0 pt-4 px-5">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-primary shrink-0" />
                    Run-Level Analytics
                    <Badge variant="secondary" className="text-[10px]">{sortedRuns.length}</Badge>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">Completed runs only</p>
                </div>
              </CardHeader>
              <CardContent className="p-0 mt-3">
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-max">
                    <thead>
                      <tr className="border-y border-border bg-muted/30">
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap"
                            onClick={() => handleSort('name')}>Run <SortIcon k="name" /></button>
                        </th>
                        <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Type</th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap"
                            onClick={() => handleSort('matchRate')}>Match Rate <SortIcon k="matchRate" /></button>
                        </th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap"
                            onClick={() => handleSort('totalTransactions')}>Transactions <SortIcon k="totalTransactions" /></button>
                        </th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap"
                            onClick={() => handleSort('exceptions')}>Exceptions <SortIcon k="exceptions" /></button>
                        </th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap"
                            onClick={() => handleSort('duration')}>Duration <SortIcon k="duration" /></button>
                        </th>
                        <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Suspense</th>
                        <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Currency</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedRuns.map(run => (
                        <tr key={run.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="text-sm font-medium text-foreground truncate max-w-[200px]">{run.name}</p>
                            <p className="text-xs text-muted-foreground">{new Date(run.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className="text-[10px] font-medium px-2 py-0.5 rounded-full border"
                              style={{
                                background: TYPE_COLORS[run.type] + '15',
                                borderColor: TYPE_COLORS[run.type] + '40',
                                color: TYPE_COLORS[run.type],
                              }}
                            >{run.type}</span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap min-w-[110px]">
                            <div className="space-y-1">
                              <span className={cn('text-sm font-semibold tabular-nums',
                                run.matchRate >= 97 ? 'text-[hsl(var(--success))]' :
                                run.matchRate >= 95 ? 'text-[hsl(var(--warning))]' : 'text-destructive'
                              )}>{run.matchRate}%</span>
                              <Progress
                                value={run.matchRate}
                                className={cn('h-1 w-20',
                                  run.matchRate >= 97 ? '[&>div]:bg-[hsl(var(--success))]' :
                                  run.matchRate >= 95 ? '[&>div]:bg-[hsl(var(--warning))]' : '[&>div]:bg-destructive'
                                )}
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm tabular-nums text-muted-foreground">
                            {fmtNum(run.totalTransactions)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={cn('text-sm tabular-nums font-medium',
                              run.exceptions > 30 ? 'text-destructive' :
                              run.exceptions > 10 ? 'text-[hsl(var(--warning))]' : 'text-foreground'
                            )}>{run.exceptions}</span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3 h-3 text-muted-foreground shrink-0" />
                              <span className={cn('text-sm tabular-nums',
                                run.duration > 60 ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground'
                              )}>{run.duration}m</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm tabular-nums text-muted-foreground">{run.suspense}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <Badge variant="outline" className="text-xs font-semibold">{run.currency}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* ── Bottom row: Top performers + Slowest runs ─────────────── */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">

              {/* Top runs by match rate */}
              <Card className="h-full">
                <CardHeader className="pb-3 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Award className="w-4 h-4 text-primary shrink-0" />
                    Top Runs — Highest Match Rate
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-0">
                  {topRunsByMatchRate.map((run, i) => (
                    <div key={run.id}>
                      <div className="flex items-center gap-3 py-2.5">
                        <div className={cn(
                          'w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0',
                          i === 0 ? 'bg-[hsl(38_92%_50%)] text-white' :
                          i === 1 ? 'bg-muted text-foreground' :
                          i === 2 ? 'bg-[hsl(25_92%_50%)] text-white' :
                          'bg-muted/50 text-muted-foreground'
                        )}>#{i + 1}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-foreground truncate">{run.name}</p>
                            <span className="text-sm font-bold tabular-nums text-[hsl(var(--success))] shrink-0">
                              {run.matchRate}%
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Progress value={run.matchRate} className="h-1 flex-1 [&>div]:bg-[hsl(var(--success))]" />
                            <span className="text-[10px] text-muted-foreground shrink-0">{fmtK(run.totalTx)} tx · {run.currency}</span>
                          </div>
                        </div>
                      </div>
                      {i < topRunsByMatchRate.length - 1 && <Separator />}
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Slowest runs */}
              <Card className="h-full">
                <CardHeader className="pb-3 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Timer className="w-4 h-4 text-primary shrink-0" />
                    Slowest Runs — Longest Duration
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-0">
                  {slowestRuns.map((run, i) => {
                    const maxDur = slowestRuns[0].duration;
                    const pct    = Math.round((run.duration / maxDur) * 100);
                    return (
                      <div key={run.id}>
                        <div className="flex items-center gap-3 py-2.5">
                          <div className={cn(
                            'w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0',
                            i === 0 ? 'bg-destructive/20 text-destructive' : 'bg-muted/50 text-muted-foreground'
                          )}>#{i + 1}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-foreground truncate">{run.name}</p>
                              <span className={cn('text-sm font-bold tabular-nums shrink-0',
                                run.duration > 60 ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground'
                              )}>
                                {run.duration}m
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <Progress
                                value={pct}
                                className={cn('h-1 flex-1', i === 0 ? '[&>div]:bg-destructive' : '[&>div]:bg-[hsl(var(--warning))]')}
                              />
                              <span className="text-[10px] text-muted-foreground shrink-0">{fmtK(run.totalTx)} tx · {run.currency}</span>
                            </div>
                          </div>
                        </div>
                        {i < slowestRuns.length - 1 && <Separator />}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          </div>


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Analytics — Run Performance"
        description={`${runAnalyticsRows.length} runs · ${period} view`}
        columns={analyticsExportCols}
        rows={analyticsExportRows}
      />
        </>
      )}
    </AppLayout>
  );
}
