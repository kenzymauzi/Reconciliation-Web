import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import {
  Play, AlertTriangle, Clock, TrendingDown, TrendingUp, PlusCircle,
  RefreshCw, ArrowUpRight,
} from 'lucide-react';
import { useRuns } from '@/hooks/useRuns';
import { useMultipleChartData } from '@/hooks/useChartData';
import { cn } from '@/lib/utils';

function StatCard({
  title, value, subValue, icon: Icon, trend, trendLabel, variant = 'default',
}: {
  title: string;
  value: string | number;
  subValue?: string;
  icon: React.ElementType;
  trend?: number;
  trendLabel?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
}) {
  const variantColor = {
    default: 'text-primary',
    success: 'text-[hsl(var(--success))]',
    warning: 'text-[hsl(var(--warning))]',
    danger: 'text-destructive',
  }[variant];

  const bgColor = {
    default: 'bg-primary/10',
    success: 'bg-[hsl(var(--success))]/10',
    warning: 'bg-[hsl(var(--warning))]/10',
    danger: 'bg-destructive/10',
  }[variant];

  return (
    <Card className="h-full">
      <CardContent className="p-4 md:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{title}</p>
            <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
            {subValue && <p className="text-xs text-muted-foreground mt-0.5">{subValue}</p>}
            {trend !== undefined && (
              <div className={cn('flex items-center gap-1 mt-1.5 text-xs font-medium', trend >= 0 ? 'text-[hsl(var(--success))]' : 'text-destructive')}>
                {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {trend >= 0 ? '+' : ''}{trend} {trendLabel}
              </div>
            )}
          </div>
          <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center shrink-0', bgColor)}>
            <Icon className={cn('w-5 h-5', variantColor)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RunStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    completed: 'bg-[hsl(var(--success))]/15 text-[hsl(var(--success))]',
    running: 'bg-primary/15 text-primary',
    failed: 'bg-destructive/15 text-destructive',
    pending: 'bg-[hsl(var(--warning))]/15 text-[hsl(var(--warning))]',
    paused: 'bg-muted text-muted-foreground',
  };
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize', map[status] ?? 'bg-muted text-muted-foreground')}>
      {status}
    </span>
  );
}

export default function DashboardPage() {
  const [refreshing, setRefreshing] = useState(false);
  const { data: runs } = useRuns();
  const { data: charts } = useMultipleChartData([
    'dashboard_kpis','match_rate_trend','variance_trend','exception_trend','currency_exposure',
  ]);

  const dashboardKPIs = (charts?.dashboard_kpis ?? {}) as Record<string,number>;
  const matchRateTrendData  = (charts?.match_rate_trend   ?? []) as {date:string;rate:number}[];
  const varianceTrendData   = (charts?.variance_trend     ?? []) as {date:string;variance:number}[];
  const exceptionTrendData  = (charts?.exception_trend    ?? []) as {date:string;exceptions:number;resolved:number}[];
  const currencyExposureData = (charts?.currency_exposure ?? []) as {currency:string;exposure:number;matched:number;pending:number}[];

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  };

  const recentRuns = runs.slice(0, 5);

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Dashboard"
          guideKey="dashboard"
          description="Real-time reconciliation overview"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={handleRefresh} className="text-muted-foreground">
                <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
              </Button>
              <Button asChild size="sm">
                <Link to="/new-run"><PlusCircle className="w-4 h-4 mr-1.5" />New Run</Link>
              </Button>
            </div>
          }
        >
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard title="Runs Today" value={dashboardKPIs.totalRunsToday} trend={dashboardKPIs.runsVsYesterday} trendLabel="vs yesterday" icon={Play} variant="default" />
              <StatCard title="Avg Match Rate" value={`${dashboardKPIs.avgMatchRate}%`} trend={dashboardKPIs.matchRateVsYesterday} trendLabel="% vs yesterday" icon={TrendingUp} variant="success" />
              <StatCard title="Open Exceptions" value={dashboardKPIs.openExceptions} trend={dashboardKPIs.exceptionsVsYesterday} trendLabel="vs yesterday" icon={AlertTriangle} variant="warning" />
              <StatCard title="Suspense Items" value={dashboardKPIs.suspenseItems} trend={dashboardKPIs.suspenseVsYesterday} trendLabel="vs yesterday" icon={Clock} variant="danger" />
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Match Rate */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-balance">Match Rate Trend (7 days)</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="w-full min-w-0 overflow-hidden h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={matchRateTrendData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="matchGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(217 91% 60%)" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="hsl(217 91% 60%)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                        <YAxis domain={[88, 100]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 12 }} />
                        <Area type="monotone" dataKey="rate" stroke="hsl(217 91% 60%)" strokeWidth={2} fill="url(#matchGrad)" dot={false} name="Match Rate %" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Variance */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-balance">Daily Variance (USD)</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="w-full min-w-0 overflow-hidden h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={varianceTrendData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 12 }} formatter={(v: number) => [`$${v.toLocaleString()}`, 'Variance']} />
                        <Bar dataKey="variance" fill="hsl(38 92% 50%)" radius={[3, 3, 0, 0]} name="Variance" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Second row: Exceptions trend + Currency Exposure */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-balance">Exception Activity (7 days)</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="w-full min-w-0 overflow-hidden h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={exceptionTrendData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 12 }} />
                        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                        <Bar dataKey="exceptions" fill="hsl(0 84% 60%)" radius={[3, 3, 0, 0]} name="Created" />
                        <Bar dataKey="resolved" fill="hsl(160 84% 39%)" radius={[3, 3, 0, 0]} name="Resolved" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-balance">Currency Exposure</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2.5 pt-1">
                    {currencyExposureData.map(c => (
                      <div key={c.currency} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-foreground">{c.currency}</span>
                          <span className="text-muted-foreground">${(c.exposure / 1_000_000).toFixed(2)}M total</span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all"
                            style={{ width: `${c.exposure > 0 ? (c.matched / c.exposure) * 100 : 0}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-muted-foreground">
                          <span>${(c.matched / 1_000_000).toFixed(2)}M matched</span>
                          <span className="text-[hsl(var(--warning))]">${(c.pending / 1_000_000).toFixed(2)}M pending</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent runs */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm font-semibold text-balance">Recent Runs</CardTitle>
                  <Button variant="ghost" size="sm" asChild className="text-xs text-muted-foreground h-7">
                    <Link to="/runs">View all <ArrowUpRight className="w-3 h-3 ml-1" /></Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-max">
                    <thead>
                      <tr className="border-b border-border">
                        {['Run', 'Status', 'Match Rate', 'Exceptions', 'Variance', 'Created'].map(h => (
                          <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {recentRuns.map(run => (
                        <tr key={run.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <Link to={`/runs/${run.id}`} className="text-sm font-medium text-foreground hover:text-primary transition-colors">
                              {run.name}
                            </Link>
                            <p className="text-xs text-muted-foreground">{run.currency}</p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap"><RunStatusBadge status={run.status} /></td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={cn('text-sm font-medium', run.matchRate >= 95 ? 'text-[hsl(var(--success))]' : run.matchRate >= 85 ? 'text-[hsl(var(--warning))]' : 'text-destructive')}>
                              {run.matchRate > 0 ? `${run.matchRate}%` : '—'}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={cn('text-sm', run.exceptions > 0 ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground')}>
                              {run.exceptions > 0 ? run.exceptions : '—'}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-muted-foreground">
                            {run.variance > 0 ? `${run.currency} ${run.variance.toLocaleString()}` : '—'}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                            {new Date(run.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </PageShell>
      )}
    </AppLayout>
  );
}
