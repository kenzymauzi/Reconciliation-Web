import { useState } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { TrendingDown, TrendingUp, CheckCircle2, Clock, AlertTriangle, ChevronRight, Download } from 'lucide-react';

import { cn } from '@/lib/utils';
import { useRuns } from '@/hooks/useRuns';
import { useMultipleChartData } from '@/hooks/useChartData';
import { toast } from 'sonner';
import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';


const currencyBreakdown = [
  { currency: 'USD', total: 4821, matched: 4698, breaks: 123, variance: 142500, matchRate: 97.4, sla: 'met' },
  { currency: 'EUR', total: 2104, matched: 1876, breaks: 228, variance: 450000, matchRate: 89.2, sla: 'breached' },
  { currency: 'GBP', total: 890,  matched: 874,  breaks: 16,  variance: 8200,   matchRate: 98.2, sla: 'met' },
  { currency: 'JPY', total: 412,  matched: 0,    breaks: 412, variance: 890000, matchRate: 0,    sla: 'breached' },
  { currency: 'CHF', total: 280,  matched: 271,  breaks: 9,   variance: 31200,  matchRate: 96.8, sla: 'met' },
  { currency: 'SGD', total: 164,  matched: 0,    breaks: 164, variance: 560000, matchRate: 0,    sla: 'breached' },
];

const breakReasons = [
  { reason: 'Awaiting Counterparty Feed', count: 412, value: 560000, pct: 31 },
  { reason: 'Timing Difference (T+1)',    count: 228, value: 450000, pct: 28 },
  { reason: 'Amount Mismatch <0.1%',      count: 143, value: 87200,  pct: 18 },
  { reason: 'Duplicate Reference',        count: 89,  value: 142500, pct: 12 },
  { reason: 'BIC Validation Failure',     count: 51,  value: 31200,  pct: 7  },
  { reason: 'Currency Mismatch',          count: 29,  value: 8200,   pct: 4  },
];

const PIE_COLORS = [
  'hsl(var(--primary))', 'hsl(217 91% 60%)', 'hsl(160 84% 39%)',
  'hsl(var(--warning))', 'hsl(var(--destructive))', 'hsl(var(--muted-foreground))',
];

const settlementLadder = [
  { bucket: 'T+0', expected: 2100000, settled: 1980000, outstanding: 120000 },
  { bucket: 'T+1', expected: 1800000, settled: 1650000, outstanding: 150000 },
  { bucket: 'T+2', expected: 940000,  settled: 920000,  outstanding: 20000  },
  { bucket: 'T+3', expected: 420000,  settled: 380000,  outstanding: 40000  },
  { bucket: 'T+4', expected: 180000,  settled: 140000,  outstanding: 40000  },
  { bucket: 'T+5+', expected: 80000,  settled: 20000,   outstanding: 60000  },
];

export default function NostroReconciliationPage() {
  const { data: allRuns } = useRuns();
  const nostroRuns = allRuns.filter(r => r.type === 'nostro');
  const { data: charts } = useMultipleChartData(['variance_trend','exception_trend']);
  const varianceTrendData  = (charts?.variance_trend   ?? []) as any[];
  const exceptionTrendData = (charts?.exception_trend  ?? []) as any[];
  const [exportOpen, setExportOpen] = useState(false);

  const [tab, setTab] = useState('summary');

  const totMatched  = currencyBreakdown.reduce((s, r) => s + r.matched, 0);
  const totTotal    = currencyBreakdown.reduce((s, r) => s + r.total, 0);
  const totBreaks   = currencyBreakdown.reduce((s, r) => s + r.breaks, 0);
  const totVariance = currencyBreakdown.reduce((s, r) => s + r.variance, 0);
  const avgRate     = totTotal > 0 ? ((totMatched / totTotal) * 100).toFixed(1) : '0';

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Nostro Reconciliation"
          guideKey="nostro_reconciliation"
          description="End-to-end Nostro reconciliation status, break analysis, and settlement tracking"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <Button variant="secondary" size="sm" onClick={() => setExportOpen(true)}><Download className="w-4 h-4 mr-1.5" />Export</Button>
          }
        >
          <div className="space-y-5">
            {/* KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Overall Match Rate', value: `${avgRate}%`,           icon: TrendingUp,   color: 'text-[hsl(var(--success))]' },
                { label: 'Total Breaks',       value: totBreaks.toLocaleString(),   icon: TrendingDown, color: 'text-destructive' },
                { label: 'Total Variance',     value: `$${(totVariance / 1000).toFixed(0)}K`, icon: AlertTriangle, color: 'text-[hsl(var(--warning))]' },
                { label: 'CCY Pending Feed',   value: '2',                          icon: Clock,        color: 'text-[hsl(var(--warning))]' },
              ].map(k => (
                <Card key={k.label} className="h-full">
                  <CardContent className="p-4 flex items-center gap-3">
                    <k.icon className={cn('w-5 h-5 shrink-0', k.color)} />
                    <div>
                      <p className="text-xs text-muted-foreground">{k.label}</p>
                      <p className="text-xl font-bold">{k.value}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="bg-muted/30 border border-border w-max overflow-x-auto">
                <TabsTrigger value="summary">Summary</TabsTrigger>
                <TabsTrigger value="currencies">By Currency</TabsTrigger>
                <TabsTrigger value="breaks">Break Analysis</TabsTrigger>
                <TabsTrigger value="settlement">Settlement Ladder</TabsTrigger>
                <TabsTrigger value="trends">Trends</TabsTrigger>
              </TabsList>

              {/* SUMMARY TAB */}
              <TabsContent value="summary" className="mt-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Match Rate by Currency</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                      {currencyBreakdown.map(c => (
                        <div key={c.currency} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium flex items-center gap-2">{c.currency}
                              <Badge variant="outline" className={cn('text-[10px]', c.sla === 'met' ? 'text-[hsl(var(--success))] border-[hsl(var(--success))]/40' : 'text-destructive border-destructive/40')}>{c.sla === 'met' ? 'SLA Met' : 'SLA Breach'}</Badge>
                            </span>
                            <span className={cn('font-semibold tabular-nums', c.matchRate >= 95 ? 'text-[hsl(var(--success))]' : c.matchRate >= 80 ? 'text-[hsl(var(--warning))]' : 'text-destructive')}>{c.matchRate}%</span>
                          </div>
                          <Progress value={c.matchRate} className="h-2" />
                          <div className="flex justify-between text-[10px] text-muted-foreground">
                            <span>{c.matched.toLocaleString()} matched</span>
                            <span className={c.breaks > 0 ? 'text-[hsl(var(--warning))]' : ''}>{c.breaks > 0 ? `${c.breaks} breaks` : 'No breaks'}</span>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Today's Nostro Runs</CardTitle></CardHeader>
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[500px]">
                          <thead>
                            <tr className="border-b border-border bg-muted/20">
                              {['Run', 'CCY', 'Match Rate', 'Exceptions', 'Variance'].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {nostroRuns.map(r => (
                              <tr key={r.id} className="border-b border-border/50 hover:bg-muted/10">
                                <td className="px-4 py-3 font-medium whitespace-nowrap truncate max-w-[130px]">{r.name}</td>
                                <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="text-xs">{r.currency}</Badge></td>
                                <td className={cn('px-4 py-3 tabular-nums whitespace-nowrap font-medium', r.matchRate >= 95 ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--warning))]')}>{r.matchRate}%</td>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap">{r.exceptions}</td>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap text-muted-foreground">{r.variance > 0 ? `${r.currency} ${r.variance.toLocaleString()}` : '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* CURRENCIES TAB */}
              <TabsContent value="currencies" className="mt-5">
                <Card>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs min-w-[800px]">
                        <thead>
                          <tr className="border-b border-border bg-muted/20">
                            {['Currency', 'Total Txns', 'Matched', 'Breaks', 'Match Rate', 'Variance', 'SLA', 'Action'].map(h => (
                              <th key={h} className="px-4 py-3 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {currencyBreakdown.map(c => (
                            <tr key={c.currency} className="border-b border-border/50 hover:bg-muted/10">
                              <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="text-xs font-semibold">{c.currency}</Badge></td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap">{c.total.toLocaleString()}</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap text-[hsl(var(--success))]">{c.matched.toLocaleString()}</td>
                              <td className={cn('px-4 py-3 tabular-nums whitespace-nowrap font-medium', c.breaks > 0 ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground')}>{c.breaks}</td>
                              <td className={cn('px-4 py-3 tabular-nums whitespace-nowrap font-bold', c.matchRate >= 95 ? 'text-[hsl(var(--success))]' : c.matchRate >= 80 ? 'text-[hsl(var(--warning))]' : 'text-destructive')}>{c.matchRate}%</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap text-muted-foreground">{c.variance > 0 ? `${c.currency} ${c.variance.toLocaleString()}` : '—'}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <Badge variant={c.sla === 'met' ? 'default' : 'destructive'} className="text-xs capitalize">{c.sla === 'met' ? 'Met' : 'Breached'}</Badge>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" asChild>
                                  <Link to="/preswift/nostro/runs"><ChevronRight className="w-3.5 h-3.5" /></Link>
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* BREAK ANALYSIS TAB */}
              <TabsContent value="breaks" className="mt-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Breaks by Reason Code</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden h-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={breakReasons} dataKey="count" nameKey="reason" cx="50%" cy="50%" outerRadius={80} label={({ pct }) => `${pct}%`} labelLine={false}>
                              {breakReasons.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                            </Pie>
                            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [v, '']} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Break Count by Reason</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                      {breakReasons.map((r, i) => (
                        <div key={r.reason} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium truncate flex-1 min-w-0 mr-2">{r.reason}</span>
                            <span className="text-muted-foreground tabular-nums shrink-0">{r.count} · ${(r.value / 1000).toFixed(0)}K</span>
                          </div>
                          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${r.pct}%`, backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>

                {/* Break detail table */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Break Reason Detail</CardTitle></CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs min-w-[600px]">
                        <thead>
                          <tr className="border-b border-border bg-muted/20">
                            {['Reason Code', 'Count', 'Value at Risk', 'Share', 'Trend'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {breakReasons.map((r, i) => (
                            <tr key={r.reason} className="border-b border-border/50 hover:bg-muted/10">
                              <td className="px-4 py-3 font-medium whitespace-nowrap">{r.reason}</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap font-bold">{r.count}</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap">${r.value.toLocaleString()}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${r.pct}%`, backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} /></div>
                                  <span className="tabular-nums text-muted-foreground">{r.pct}%</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={cn('text-xs font-medium', i % 2 === 0 ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--warning))]')}>
                                  {i % 2 === 0 ? '↓ -4%' : '↑ +2%'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* SETTLEMENT LADDER TAB */}
              <TabsContent value="settlement" className="mt-5 space-y-4">
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Settlement Ladder (USD equivalent)</CardTitle></CardHeader>
                  <CardContent>
                    <div className="w-full min-w-0 overflow-hidden h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={settlementLadder} margin={{ top: 4, right: 8, left: -4, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={v => `$${(v / 1000000).toFixed(1)}M`} />
                          <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`$${v.toLocaleString()}`]} />
                          <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8, fontSize: 11 }} />
                          <Bar dataKey="settled" name="Settled" fill="hsl(160 84% 39%)" radius={[0, 0, 0, 0]} stackId="a" />
                          <Bar dataKey="outstanding" name="Outstanding" fill="hsl(var(--warning))" radius={[3, 3, 0, 0]} stackId="a" fillOpacity={0.7} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs min-w-[500px]">
                        <thead>
                          <tr className="border-b border-border bg-muted/20">
                            {['Settlement Bucket', 'Expected', 'Settled', 'Outstanding', 'Settlement %'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {settlementLadder.map(row => {
                            const pct = ((row.settled / row.expected) * 100).toFixed(1);
                            return (
                              <tr key={row.bucket} className="border-b border-border/50 hover:bg-muted/10">
                                <td className="px-4 py-3 font-semibold whitespace-nowrap">{row.bucket}</td>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap">${row.expected.toLocaleString()}</td>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap text-[hsl(var(--success))]">${row.settled.toLocaleString()}</td>
                                <td className={cn('px-4 py-3 tabular-nums whitespace-nowrap', row.outstanding > 0 ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground')}>
                                  {row.outstanding > 0 ? `$${row.outstanding.toLocaleString()}` : '—'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex items-center gap-2">
                                    <Progress value={parseFloat(pct)} className="h-1.5 w-16" />
                                    <span className="tabular-nums text-muted-foreground">{pct}%</span>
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

              {/* TRENDS TAB */}
              <TabsContent value="trends" className="mt-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Variance Trend (USD)</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={180}>
                          <AreaChart data={varianceTrendData} margin={{ top: 4, right: 8, left: -4, bottom: 0 }}>
                            <defs>
                              <linearGradient id="nrVarGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                            <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                            <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `$${(v / 1000).toFixed(0)}K`} />
                            <Tooltip formatter={(v: number) => [`$${v.toLocaleString()}`, 'Variance']} />
                            <Area type="monotone" dataKey="variance" stroke="hsl(var(--primary))" fill="url(#nrVarGrad)" strokeWidth={2} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Exception Trend</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={180}>
                          <BarChart data={exceptionTrendData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                            <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                            <YAxis tick={{ fontSize: 10 }} />
                            <Tooltip />
                            <Bar dataKey="exceptions" name="Raised" fill="hsl(var(--destructive))" radius={[2, 2, 0, 0]} opacity={0.7} />
                            <Bar dataKey="resolved" name="Resolved" fill="hsl(var(--primary))" radius={[2, 2, 0, 0]} opacity={0.7} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </div>


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Nostro Reconciliation"
        description="Reconciliation results"
        columns={[] as ExportColumn[]}
        rows={[] as ExportRow[]}
      />
        </>
      )}
    </AppLayout>
  );
}
