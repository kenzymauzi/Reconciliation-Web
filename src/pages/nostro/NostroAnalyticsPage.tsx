// @ts-nocheck
import { useState } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useMultipleChartData } from '@/hooks/useChartData';
import {
  Download, TrendingUp, TrendingDown, Activity, Clock,
  Target, Bot, AlertTriangle, CheckCircle2, ArrowUp, ArrowDown, Minus,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function heatCls(val: number): string {
  if (val === 0)    return 'bg-muted/30 text-muted-foreground/40';
  if (val >= 98)    return 'bg-[hsl(160_84%_39%)]/20 text-[hsl(160_84%_39%)] font-semibold';
  if (val >= 95)    return 'bg-primary/15 text-primary font-medium';
  if (val >= 90)    return 'bg-[hsl(var(--warning))]/15 text-[hsl(var(--warning))] font-medium';
  return 'bg-destructive/15 text-destructive font-semibold';
}

function slaRowCls(val: number, target: number): string {
  if (val >= target)           return 'bg-[hsl(160_84%_39%)]/15 text-[hsl(160_84%_39%)]';
  if (val >= target - 2)       return 'bg-[hsl(var(--warning))]/15 text-[hsl(var(--warning))]';
  return 'bg-destructive/15 text-destructive';
}

function TrendIcon({ t }: { t: 'up' | 'flat' | 'down' }) {
  if (t === 'up')   return <ArrowUp   className="w-3.5 h-3.5 text-[hsl(160_84%_39%)]" />;
  if (t === 'down') return <ArrowDown className="w-3.5 h-3.5 text-destructive" />;
  return <Minus className="w-3.5 h-3.5 text-muted-foreground" />;
}

// ─── Shared chart style ───────────────────────────────────────────────────────
const CHART_TOOLTIP = {
  contentStyle: { background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 },
};
const AXIS_TICK = { fontSize: 11, fill: 'hsl(var(--muted-foreground))' };

// ─── Period slice helper ──────────────────────────────────────────────────────
function sliceByPeriod<T>(arr: T[], period: string, field = 'week') {
  const weeks = period === '4w' ? 4 : period === '8w' ? 8 : arr.length;
  void field;
  return arr.slice(-weeks);
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NostroAnalyticsPage() {
  const { data: charts } = useMultipleChartData([
    'analytics_kpi_history','analytics_currency_perf','analytics_counterparty_detail',
    'analytics_sla_history_8w','nostro_match_rate_trend',
  ]);
  const analyticsKPIHistory        = (charts?.analytics_kpi_history         ?? []) as any[];
  const analyticsCurrencyPerf      = (charts?.analytics_currency_perf        ?? []) as any[];
  const analyticsCounterpartyDetail= (charts?.analytics_counterparty_detail  ?? []) as any[];
  const analyticsSLAHistory8w      = (charts?.analytics_sla_history_8w       ?? []) as any[];
  const nostroMatchRateTrend       = (charts?.nostro_match_rate_trend         ?? []) as any[];
  const [exportOpen, setExportOpen] = useState(false);

  const [period, setPeriod] = useState('12w');
  const [tab,    setTab]    = useState('overview');

  const kpiSlice   = sliceByPeriod(analyticsKPIHistory,    period);
  const aiSlice    = sliceByPeriod(analyticsAIPerformance,  period);
  const breakSlice = sliceByPeriod(analyticsBreakAgeDistribution, period);

  // KPI: latest week
  const latest   = analyticsKPIHistory[analyticsKPIHistory.length - 1];
  const previous = analyticsKPIHistory[analyticsKPIHistory.length - 2];
  const totalOpenBreaks = analyticsCurrencyPerf.reduce((s, r) => s + r.breaks, 0);
  const slaMetCount     = analyticsSLAHistory8w.filter(s => {
    const last4 = s.weeks.slice(-4);
    return last4.filter(v => v >= s.target).length >= 3;
  }).length;
  const latestAI = analyticsAIPerformance[analyticsAIPerformance.length - 1];
  const longBreaks = analyticsBreakAgeDistribution[analyticsBreakAgeDistribution.length - 1].d7p;

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Nostro Analytics"
          guideKey="nostro_analytics"
          description="Throughput, SLA compliance, counterparty performance, break analysis and AI matching intelligence"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Select value={period} onValueChange={setPeriod}>
                <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="4w">Last 4 Weeks</SelectItem>
                  <SelectItem value="8w">Last 8 Weeks</SelectItem>
                  <SelectItem value="12w">Last 12 Weeks</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="secondary" size="sm" onClick={() => setExportOpen(true)}>
                <Download className="w-4 h-4 mr-1.5" />Export
              </Button>
            </div>
          }
        >
          <div className="space-y-5">

            {/* ── Alert banners ──────────────────────────────────────── */}
            {longBreaks > 80 && (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/8 px-4 py-3">
                <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                <p className="text-sm text-destructive font-medium">
                  {longBreaks} breaks outstanding &gt;7 days — immediate escalation required
                </p>
              </div>
            )}
            {slaMetCount < analyticsSLAHistory8w.length - 1 && (
              <div className="flex items-start gap-3 rounded-lg border border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/8 px-4 py-3">
                <AlertTriangle className="w-4 h-4 text-[hsl(var(--warning))] mt-0.5 shrink-0" />
                <p className="text-sm text-[hsl(var(--warning))] font-medium">
                  {analyticsSLAHistory8w.length - slaMetCount} SLA{analyticsSLAHistory8w.length - slaMetCount > 1 ? 's' : ''} breached in past 4 weeks — review required
                </p>
              </div>
            )}

            {/* ── KPI Cards ──────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                {
                  label: 'Throughput',
                  value: `${(latest.throughput / 1000).toFixed(1)}K`,
                  sub: `${latest.week} transactions`,
                  icon: Activity,
                  cls: 'text-primary',
                  delta: `${latest.throughput > previous.throughput ? '+' : ''}${(((latest.throughput - previous.throughput) / previous.throughput) * 100).toFixed(1)}%`,
                  up: latest.throughput > previous.throughput,
                },
                {
                  label: 'Match Rate',
                  value: `${latest.matchRate}%`,
                  sub: `${latest.matchRate > previous.matchRate ? '▲' : '▼'} ${Math.abs(latest.matchRate - previous.matchRate).toFixed(2)}pp vs prior`,
                  icon: CheckCircle2,
                  cls: latest.matchRate >= 98 ? 'text-[hsl(160_84%_39%)]' : 'text-[hsl(var(--warning))]',
                  delta: `${latest.matchRate > previous.matchRate ? '+' : ''}${(latest.matchRate - previous.matchRate).toFixed(2)}pp`,
                  up: latest.matchRate > previous.matchRate,
                },
                {
                  label: 'Open Breaks',
                  value: totalOpenBreaks.toLocaleString(),
                  sub: `${longBreaks} aged >7d`,
                  icon: TrendingDown,
                  cls: totalOpenBreaks > 500 ? 'text-destructive' : 'text-[hsl(var(--warning))]',
                  delta: `${latest.breaks < previous.breaks ? '-' : '+'}${Math.abs(latest.breaks - previous.breaks)}`,
                  up: latest.breaks < previous.breaks,
                },
                {
                  label: 'SLA Compliance',
                  value: `${slaMetCount}/${analyticsSLAHistory8w.length}`,
                  sub: `SLAs met (3/4w threshold)`,
                  icon: Target,
                  cls: slaMetCount === analyticsSLAHistory8w.length ? 'text-[hsl(160_84%_39%)]' : 'text-[hsl(var(--warning))]',
                  delta: '',
                  up: true,
                },
                {
                  label: 'Avg Break Age',
                  value: `${latest.avgBreakAgeH}h`,
                  sub: `${latest.avgBreakAgeH < previous.avgBreakAgeH ? '▼ improving' : '▲ worsening'}`,
                  icon: Clock,
                  cls: latest.avgBreakAgeH < 24 ? 'text-[hsl(160_84%_39%)]' : 'text-[hsl(var(--warning))]',
                  delta: `${latest.avgBreakAgeH < previous.avgBreakAgeH ? '-' : '+'}${Math.abs(latest.avgBreakAgeH - previous.avgBreakAgeH).toFixed(1)}h`,
                  up: latest.avgBreakAgeH < previous.avgBreakAgeH,
                },
                {
                  label: 'AI Accuracy',
                  value: `${latestAI.confidence.toFixed(1)}%`,
                  sub: `${latestAI.autoMatched}% auto-matched`,
                  icon: Bot,
                  cls: latestAI.confidence >= 90 ? 'text-[hsl(160_84%_39%)]' : 'text-[hsl(217_91%_60%)]',
                  delta: `FP: ${latestAI.falsePositive}%`,
                  up: latestAI.falsePositive < 3,
                },
              ].map(k => (
                <Card key={k.label} className="h-full">
                  <CardContent className="p-4 flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">{k.label}</p>
                      <k.icon className={cn('w-4 h-4 shrink-0', k.cls)} />
                    </div>
                    <p className={cn('text-2xl font-bold tabular-nums', k.cls)}>{k.value}</p>
                    <p className="text-[10px] text-muted-foreground">{k.sub}</p>
                    {k.delta && (
                      <span className={cn('text-[10px] font-semibold', k.up ? 'text-[hsl(160_84%_39%)]' : 'text-destructive')}>
                        {k.delta}
                      </span>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* ── Tabs ───────────────────────────────────────────────── */}
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="bg-muted/30 border border-border overflow-x-auto w-full md:w-max flex">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="throughput">Throughput</TabsTrigger>
                <TabsTrigger value="sla">SLA Compliance</TabsTrigger>
                <TabsTrigger value="counterparty">Counterparty</TabsTrigger>
                <TabsTrigger value="breaks">Break Analysis</TabsTrigger>
                <TabsTrigger value="ai">AI Performance</TabsTrigger>
              </TabsList>

              {/* ═══════════════════════════════════════════════════════
                  TAB 1 — OVERVIEW
              ═══════════════════════════════════════════════════════ */}
              <TabsContent value="overview" className="mt-5 space-y-5">
                {/* 12-week KPI trend */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance">12-Week KPI Trend</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={240}>
                        <LineChart data={kpiSlice} margin={{ top: 4, right: 12, left: -4, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="week" tick={AXIS_TICK} tickLine={false} axisLine={false} />
                          <YAxis yAxisId="rate"   domain={[85, 100]}  tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} width={38} />
                          <YAxis yAxisId="breaks" orientation="right" tick={AXIS_TICK} tickLine={false} axisLine={false} width={40} />
                          <Tooltip {...CHART_TOOLTIP} />
                          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                          <Line yAxisId="rate"   type="monotone" dataKey="matchRate"    name="Match Rate %"   stroke="hsl(160 84% 39%)"    strokeWidth={2} dot={false} />
                          <Line yAxisId="breaks" type="monotone" dataKey="breaks"       name="Open Breaks"    stroke="hsl(var(--warning))"  strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
                          <Line yAxisId="rate"   type="monotone" dataKey="aiAccuracy"   name="AI Accuracy %"  stroke="hsl(217 91% 60%)"     strokeWidth={1.5} dot={false} strokeDasharray="2 3" />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Currency performance mini-scorecards */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {analyticsCurrencyPerf.map(r => (
                    <Card key={r.currency} className="h-full">
                      <CardContent className="p-4 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold">{r.currency}</span>
                          <TrendIcon t={r.trend} />
                        </div>
                        <p className={cn('text-xl font-bold tabular-nums', r.matchRate >= 98 ? 'text-[hsl(160_84%_39%)]' : r.matchRate >= 94 ? 'text-primary' : 'text-destructive')}>
                          {r.matchRate}%
                        </p>
                        <p className="text-[10px] text-muted-foreground">{(r.volume / 1000).toFixed(1)}K txns · {r.breaks} breaks</p>
                        {r.slaBreaches > 0 && (
                          <span className="text-[10px] text-destructive font-medium">{r.slaBreaches} SLA breach{r.slaBreaches > 1 ? 'es' : ''}</span>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Variance vs Match Rate grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Match Rate Trend (Daily)</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={180}>
                          <LineChart data={matchRateTrendData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="date" tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} />
                            <YAxis domain={[88, 100]} tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} />
                            <Tooltip {...CHART_TOOLTIP} />
                            <Line type="monotone" dataKey="rate" stroke="hsl(160 84% 39%)" strokeWidth={2} dot={false} name="Match %" />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Variance Trend (USD)</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={180}>
                          <AreaChart data={varianceTrendData} margin={{ top: 4, right: 8, left: -4, bottom: 0 }}>
                            <defs>
                              <linearGradient id="varGradOvw" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}   />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="date" tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `$${(v / 1000).toFixed(0)}K`} />
                            <Tooltip formatter={(v: number) => [`$${v.toLocaleString()}`, 'Variance']} {...CHART_TOOLTIP} />
                            <Area type="monotone" dataKey="variance" stroke="hsl(var(--primary))" fill="url(#varGradOvw)" strokeWidth={2} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* ═══════════════════════════════════════════════════════
                  TAB 2 — THROUGHPUT
              ═══════════════════════════════════════════════════════ */}
              <TabsContent value="throughput" className="mt-5 space-y-5">
                {/* Volume + matched stacked area */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Weekly Transaction Throughput</CardTitle></CardHeader>
                  <CardContent>
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={240}>
                        <AreaChart data={kpiSlice} margin={{ top: 4, right: 12, left: -4, bottom: 0 }}>
                          <defs>
                            <linearGradient id="tpGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="hsl(160 84% 39%)" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="hsl(160 84% 39%)" stopOpacity={0}   />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="week" tick={AXIS_TICK} tickLine={false} axisLine={false} />
                          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                          <Tooltip {...CHART_TOOLTIP} formatter={(v: number) => [v.toLocaleString()]} />
                          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                          <Area type="monotone" dataKey="throughput" name="Total Transactions" stroke="hsl(var(--primary))"  fill="none"           strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
                          <Area type="monotone" dataKey="breaks"     name="Open Breaks"        stroke="hsl(var(--warning))"  fill="hsl(var(--warning))" fillOpacity={0.08} strokeWidth={1.5} dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Throughput by currency table */}
                <Card className="min-w-0">
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Throughput & Match Rate by Currency</CardTitle></CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs min-w-[640px]">
                        <thead>
                          <tr className="border-b border-border bg-muted/20">
                            {['Currency', 'Volume', 'Match Rate', 'Breaks', 'Variance (USD)', 'Avg Latency', 'SLA Breaches', 'Trend'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {analyticsCurrencyPerf.map(r => (
                            <tr key={r.currency} className="border-b border-border/50 hover:bg-muted/10">
                              <td className="px-4 py-3 font-bold whitespace-nowrap">{r.currency}</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap">{r.volume.toLocaleString()}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-semibold',
                                  r.matchRate >= 98 ? 'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30' :
                                  r.matchRate >= 94 ? 'bg-primary/10 text-primary border-primary/30' :
                                  'bg-destructive/10 text-destructive border-destructive/30')}>
                                  {r.matchRate}%
                                </span>
                              </td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap">{r.breaks}</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap">${r.varianceUSD.toLocaleString()}</td>
                              <td className={cn('px-4 py-3 tabular-nums whitespace-nowrap', r.avgLatencyMs > 500 ? 'text-destructive font-semibold' : r.avgLatencyMs === 0 ? 'text-muted-foreground' : '')}>
                                {r.avgLatencyMs === 0 ? '—' : `${r.avgLatencyMs}ms`}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {r.slaBreaches > 0
                                  ? <span className="text-[10px] px-1.5 py-0.5 rounded-full border bg-destructive/10 text-destructive border-destructive/30 font-medium">{r.slaBreaches}</span>
                                  : <span className="text-muted-foreground text-[10px]">—</span>}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap"><TrendIcon t={r.trend} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ═══════════════════════════════════════════════════════
                  TAB 3 — SLA COMPLIANCE
              ═══════════════════════════════════════════════════════ */}
              <TabsContent value="sla" className="mt-5 space-y-4">
                {/* SLA bar chart summary */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">8-Week SLA Compliance — Average vs Target</CardTitle></CardHeader>
                  <CardContent>
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart
                          data={analyticsSLAHistory8w.map(s => ({
                            name: s.metric.split(' ').slice(0, 2).join(' '),
                            avg: parseFloat((s.weeks.reduce((a, b) => a + b, 0) / s.weeks.length).toFixed(1)),
                            target: s.target,
                          }))}
                          margin={{ top: 4, right: 12, left: -4, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="name" tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} />
                          <YAxis domain={[80, 101]} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                          <Tooltip {...CHART_TOOLTIP} />
                          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                          <Bar dataKey="target" name="Target %"  fill="hsl(var(--border))" radius={[3, 3, 0, 0]} />
                          <Bar dataKey="avg"    name="8W Avg %"  fill="hsl(var(--primary))" fillOpacity={0.85} radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* SLA detail cards */}
                <div className="space-y-3">
                  {analyticsSLAHistory8w.map((s, idx) => {
                    const avg       = s.weeks.reduce((a, b) => a + b, 0) / s.weeks.length;
                    const metCount  = s.weeks.filter(w => w >= s.target).length;
                    const weekLabels = Array.from({ length: 8 }, (_, i) => `W${15 + i}`);
                    return (
                      <Card key={idx}>
                        <CardContent className="p-4">
                          <div className="flex items-start gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-3">
                                <p className="text-sm font-semibold">{s.metric}</p>
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium',
                                  metCount === 8 ? 'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30' :
                                  metCount >= 6  ? 'bg-primary/10 text-primary border-primary/30' :
                                  'bg-destructive/10 text-destructive border-destructive/30')}>
                                  {metCount}/8 weeks met
                                </span>
                              </div>
                              <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5">
                                {s.weeks.map((w, i) => (
                                  <div key={i} className="space-y-0.5">
                                    <p className="text-[10px] text-muted-foreground text-center">{weekLabels[i]}</p>
                                    <div className={cn('rounded px-1 py-0.5 text-xs font-semibold tabular-nums text-center', slaRowCls(w, s.target))}>
                                      {w}%
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="text-right shrink-0 space-y-0.5">
                              <p className="text-[10px] text-muted-foreground">Target</p>
                              <p className="text-lg font-bold">{s.target}%</p>
                              <p className="text-[10px] text-muted-foreground">8W Avg</p>
                              <p className={cn('text-base font-semibold', avg >= s.target ? 'text-[hsl(160_84%_39%)]' : 'text-destructive')}>
                                {avg.toFixed(1)}%
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </TabsContent>

              {/* ═══════════════════════════════════════════════════════
                  TAB 4 — COUNTERPARTY
              ═══════════════════════════════════════════════════════ */}
              <TabsContent value="counterparty" className="mt-5 space-y-5">
                {/* Counterparty deep table */}
                <Card className="min-w-0">
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Counterparty Performance Detail</CardTitle></CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs min-w-[900px]">
                        <thead>
                          <tr className="border-b border-border bg-muted/20">
                            {['Counterparty', 'Currencies', 'Match Rate', 'Volume', 'Open Breaks', 'Avg Break Age', 'Variance (USD)', 'SLA Breaches', 'Trend'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {[...analyticsCounterpartyDetail].sort((a, b) => b.matchRate - a.matchRate).map(r => (
                            <tr key={r.id} className="border-b border-border/50 hover:bg-muted/10">
                              <td className="px-4 py-3 font-semibold whitespace-nowrap">{r.name}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex gap-1 flex-wrap">
                                  {r.currencies.map(c => (
                                    <span key={c} className="px-1 py-0.5 rounded text-[10px] bg-muted/60 text-muted-foreground border border-border">{c}</span>
                                  ))}
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-semibold',
                                  r.matchRate >= 98 ? 'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30' :
                                  r.matchRate >= 94 ? 'bg-primary/10 text-primary border-primary/30' :
                                  'bg-destructive/10 text-destructive border-destructive/30')}>
                                  {r.matchRate}%
                                </span>
                              </td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap">{r.volume.toLocaleString()}</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap">{r.openBreaks}</td>
                              <td className={cn('px-4 py-3 tabular-nums whitespace-nowrap', r.avgBreakAgeH > 48 ? 'text-destructive font-semibold' : r.avgBreakAgeH > 24 ? 'text-[hsl(var(--warning))]' : '')}>
                                {r.avgBreakAgeH}h
                              </td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap">${r.varianceUSD.toLocaleString()}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {r.slaBreaches > 0
                                  ? <span className="text-[10px] px-1.5 py-0.5 rounded-full border bg-destructive/10 text-destructive border-destructive/30 font-medium">{r.slaBreaches}</span>
                                  : <span className="text-muted-foreground text-[10px]">—</span>}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap"><TrendIcon t={r.trend} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Full 10×7 heatmap */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-balance">Counterparty × Currency Match Rate Heatmap</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="text-xs min-w-[560px]">
                        <thead>
                          <tr>
                            <th className="pr-4 py-2 text-left text-muted-foreground font-medium whitespace-nowrap">Counterparty</th>
                            {analyticsHeatCurrencies.map(c => (
                              <th key={c} className="px-3 py-2 text-center font-semibold text-muted-foreground w-14 whitespace-nowrap">{c}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {analyticsHeatmapFull.map(row => (
                            <tr key={row.cp} className="border-t border-border/30">
                              <td className="pr-4 py-2 font-semibold whitespace-nowrap">{row.cp}</td>
                              {analyticsHeatCurrencies.map(ccy => {
                                const val = (row as Record<string, number | string>)[ccy] as number;
                                return (
                                  <td key={ccy} className="px-2 py-1.5 text-center">
                                    <div className={cn('rounded px-1 py-0.5 text-[10px] tabular-nums', heatCls(val))}>
                                      {val > 0 ? `${val}%` : '—'}
                                    </div>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex items-center flex-wrap gap-4 mt-4 text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[hsl(160_84%_39%)]/20 inline-block border" />≥98% excellent</span>
                      <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-primary/15 inline-block border" />95–97% good</span>
                      <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[hsl(var(--warning))]/15 inline-block border" />90–94% review</span>
                      <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-destructive/15 inline-block border" />&lt;90% critical</span>
                      <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-muted/30 inline-block border" />N/A</span>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ═══════════════════════════════════════════════════════
                  TAB 5 — BREAK ANALYSIS
              ═══════════════════════════════════════════════════════ */}
              <TabsContent value="breaks" className="mt-5 space-y-5">
                {/* Break age distribution stacked bar */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Break Age Distribution by Week</CardTitle></CardHeader>
                  <CardContent>
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={breakSlice} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="week" tick={AXIS_TICK} tickLine={false} axisLine={false} />
                          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} />
                          <Tooltip {...CHART_TOOLTIP} />
                          <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8, fontSize: 11 }} />
                          <Bar dataKey="h0_4"  name="0–4h"   fill="hsl(160 84% 39%)"           fillOpacity={0.85} stackId="a" />
                          <Bar dataKey="h4_24" name="4–24h"  fill="hsl(217 91% 60%)"           fillOpacity={0.85} stackId="a" />
                          <Bar dataKey="d1_3"  name="1–3d"   fill="hsl(var(--warning))"        fillOpacity={0.80} stackId="a" />
                          <Bar dataKey="d3_7"  name="3–7d"   fill="hsl(var(--destructive))"    fillOpacity={0.75} stackId="a" />
                          <Bar dataKey="d7p"   name=">7d"    fill="hsl(280 80% 60%)"           fillOpacity={0.85} stackId="a" radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Break reason trend + break avg age */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Break Count Trend</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={180}>
                          <AreaChart data={kpiSlice} margin={{ top: 4, right: 8, left: -4, bottom: 0 }}>
                            <defs>
                              <linearGradient id="brkGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%"  stopColor="hsl(var(--warning))" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="hsl(var(--warning))" stopOpacity={0}   />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="week" tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} />
                            <Tooltip {...CHART_TOOLTIP} />
                            <Area type="monotone" dataKey="breaks" name="Open Breaks" stroke="hsl(var(--warning))" fill="url(#brkGrad)" strokeWidth={2} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Avg Break Resolution Time (hours)</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={180}>
                          <LineChart data={kpiSlice} margin={{ top: 4, right: 8, left: -4, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="week" tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} />
                            <Tooltip {...CHART_TOOLTIP} formatter={(v: number) => [`${v}h`, 'Avg Age']} />
                            <Line type="monotone" dataKey="avgBreakAgeH" name="Avg Age (h)" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Break by currency severity table */}
                <Card className="min-w-0">
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Break Severity by Currency</CardTitle></CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs min-w-[520px]">
                        <thead>
                          <tr className="border-b border-border bg-muted/20">
                            {['Currency', 'Open Breaks', 'Variance (USD)', 'SLA Breaches', 'Avg Latency', 'Severity'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {[...analyticsCurrencyPerf].sort((a, b) => b.breaks - a.breaks).map(r => {
                            const severity = r.slaBreaches >= 2 || r.matchRate < 90 ? 'Critical' : r.slaBreaches === 1 || r.matchRate < 95 ? 'Medium' : 'Low';
                            return (
                              <tr key={r.currency} className="border-b border-border/50 hover:bg-muted/10">
                                <td className="px-4 py-3 font-bold whitespace-nowrap">{r.currency}</td>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap font-semibold">{r.breaks}</td>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap">${r.varianceUSD.toLocaleString()}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {r.slaBreaches > 0
                                    ? <span className="text-[10px] px-1.5 py-0.5 rounded-full border bg-destructive/10 text-destructive border-destructive/30">{r.slaBreaches}</span>
                                    : <span className="text-muted-foreground">—</span>}
                                </td>
                                <td className={cn('px-4 py-3 tabular-nums whitespace-nowrap', r.avgLatencyMs > 500 ? 'text-destructive font-semibold' : '')}>
                                  {r.avgLatencyMs === 0 ? <span className="text-destructive font-semibold">Offline</span> : `${r.avgLatencyMs}ms`}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium',
                                    severity === 'Critical' ? 'bg-destructive/10 text-destructive border-destructive/30' :
                                    severity === 'Medium'   ? 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30' :
                                    'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30')}>
                                    {severity}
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

              {/* ═══════════════════════════════════════════════════════
                  TAB 6 — AI PERFORMANCE
              ═══════════════════════════════════════════════════════ */}
              <TabsContent value="ai" className="mt-5 space-y-5">
                {/* AI KPI mini-cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Auto-Matched',    value: `${latestAI.autoMatched}%`,           cls: 'text-[hsl(160_84%_39%)]', sub: `${latestAI.week} · fully automatic` },
                    { label: 'Suggested',       value: `${latestAI.suggested}%`,             cls: 'text-[hsl(217_91%_60%)]', sub: 'awaiting analyst review' },
                    { label: 'AI Confidence',   value: `${latestAI.confidence.toFixed(1)}%`, cls: 'text-primary',             sub: 'average match confidence' },
                    { label: 'False Positive',  value: `${latestAI.falsePositive}%`,         cls: latestAI.falsePositive < 3 ? 'text-[hsl(160_84%_39%)]' : 'text-[hsl(var(--warning))]', sub: 'misclassification rate' },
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

                {/* AI match rate trend */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">AI Match Outcome Trend (Stacked)</CardTitle></CardHeader>
                  <CardContent>
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={aiSlice} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="week" tick={AXIS_TICK} tickLine={false} axisLine={false} />
                          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                          <Tooltip {...CHART_TOOLTIP} />
                          <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8, fontSize: 11 }} />
                          <Bar dataKey="autoMatched" name="Auto-Matched"   fill="hsl(160 84% 39%)"         fillOpacity={0.85} stackId="a" />
                          <Bar dataKey="suggested"   name="AI Suggested"  fill="hsl(217 91% 60%)"         fillOpacity={0.85} stackId="a" />
                          <Bar dataKey="rejected"    name="AI Rejected"   fill="hsl(var(--warning))"      fillOpacity={0.80} stackId="a" />
                          <Bar dataKey="manual"      name="Manual Only"   fill="hsl(var(--muted-foreground))" fillOpacity={0.6} stackId="a" radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Confidence + false positive trend */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">AI Confidence Score Trend</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={180}>
                          <LineChart data={aiSlice} margin={{ top: 4, right: 8, left: -4, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="week" tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} />
                            <YAxis domain={[75, 100]} tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                            <Tooltip {...CHART_TOOLTIP} formatter={(v: number) => [`${v}%`, 'Confidence']} />
                            <Line type="monotone" dataKey="confidence" name="Confidence %" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">False Positive Rate Trend</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={180}>
                          <AreaChart data={aiSlice} margin={{ top: 4, right: 8, left: -4, bottom: 0 }}>
                            <defs>
                              <linearGradient id="fpGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%"  stopColor="hsl(var(--destructive))" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}   />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="week" tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ ...AXIS_TICK, fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                            <Tooltip {...CHART_TOOLTIP} formatter={(v: number) => [`${v}%`, 'False Positive']} />
                            <Area type="monotone" dataKey="falsePositive" name="False Positive %" stroke="hsl(var(--destructive))" fill="url(#fpGrad)" strokeWidth={2} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* AI weekly stats table */}
                <Card className="min-w-0">
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Weekly AI Matching Breakdown</CardTitle></CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs min-w-[640px]">
                        <thead>
                          <tr className="border-b border-border bg-muted/20">
                            {['Week', 'Auto-Matched %', 'Suggested %', 'Rejected %', 'Manual %', 'Confidence', 'False Positive'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {[...aiSlice].reverse().map(r => (
                            <tr key={r.week} className="border-b border-border/50 hover:bg-muted/10">
                              <td className="px-4 py-3 font-semibold whitespace-nowrap">{r.week}</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap text-[hsl(160_84%_39%)] font-semibold">{r.autoMatched}%</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap">{r.suggested}%</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap text-[hsl(var(--warning))]">{r.rejected}%</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap text-muted-foreground">{r.manual}%</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap font-medium">{r.confidence.toFixed(1)}%</td>
                              <td className={cn('px-4 py-3 tabular-nums whitespace-nowrap', r.falsePositive >= 3 ? 'text-destructive font-semibold' : 'text-[hsl(160_84%_39%)]')}>
                                {r.falsePositive}%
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
          </div>


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Nostro Analytics"
        description="Analytics data export"
        columns={[] as ExportColumn[]}
        rows={[] as ExportRow[]}
      />
        </>
      )}
    </AppLayout>
  );
}

