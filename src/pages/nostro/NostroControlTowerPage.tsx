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
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, ReferenceLine, ComposedChart,
} from 'recharts';

import { cn } from '@/lib/utils';
import { nostroMatchRateTrend30d as nostroMatchRateTrend30dMock } from '@/lib/mock-data';
import { useNostroAccounts, useNostroAlerts, useNostroTransactions } from '@/hooks/useNostro';
import { useMultipleChartData } from '@/hooks/useChartData';
import {
  Shield, AlertTriangle, Activity, TrendingUp, Clock,
  CheckCircle2, ChevronRight, ExternalLink, RefreshCw,
  DollarSign, Zap, BarChart3,
  Search, Filter, ArrowUpDown, ChevronDown, ChevronUp,
  Globe, FileText,
} from 'lucide-react';
import { toast } from 'sonner';

// ─── Page-local data ──────────────────────────────────────────────────────────

const ageing = [
  { bucket: '0–1d', count: 42, value: 1_240_000 },
  { bucket: '2–5d', count: 18, value: 680_000   },
  { bucket: '6–10d', count: 7, value: 312_000   },
  { bucket: '11+d', count: 4, value: 148_000    },
];

const intradayFlow = [
  { time: '06:00', inflow: 820_000,  outflow: 450_000,  net:  370_000 },
  { time: '07:00', inflow: 1_420_000,outflow: 880_000,  net:  540_000 },
  { time: '08:00', inflow: 3_200_000,outflow: 1_940_000,net: 1_260_000 },
  { time: '09:00', inflow: 4_100_000,outflow: 3_200_000,net:  900_000 },
  { time: '10:00', inflow: 2_800_000,outflow: 2_400_000,net:  400_000 },
  { time: '11:00', inflow: 1_900_000,outflow: 1_700_000,net:  200_000 },
  { time: '12:00', inflow: 1_200_000,outflow: 1_400_000,net: -200_000 },
];

const counterparties = [
  { bic: 'MUFGJPJT', name: 'MUFG Bank Tokyo',      currency: 'JPY', expected: 1_200_000,settled: 1_200_000,pending: 0,       status: 'settled' },
  { bic: 'ECBFDEFF', name: 'European Central Bank', currency: 'EUR', expected: 3_400_000,settled: 2_950_000,pending: 450_000, status: 'partial' },
  { bic: 'BARCGB22', name: 'Barclays London',       currency: 'GBP', expected: 890_000,  settled: 890_000,  pending: 0,       status: 'settled' },
  { bic: 'DBSSSGSG', name: 'DBS Singapore',         currency: 'SGD', expected: 560_000,  settled: 0,        pending: 560_000, status: 'pending' },
  { bic: 'CITIUS33', name: 'Citibank New York',     currency: 'USD', expected: 4_200_000,settled: 4_200_000,pending: 0,       status: 'settled' },
  { bic: 'CBHGCHGG', name: 'CBH Private Bank',      currency: 'CHF', expected: 280_000,  settled: 240_000,  pending: 40_000,  status: 'partial' },
];

const nostroPositions = [
  { account: 'MUFG-USD-001', bank: 'MUFG',    currency: 'USD', ledger: 8_420_000,  nostro: 8_418_750, diff: -1_250,   status: 'matched' },
  { account: 'ECB-EUR-022',  bank: 'ECB',     currency: 'EUR', ledger: 5_200_000,  nostro: 4_750_000, diff: -450_000, status: 'break'   },
  { account: 'BARC-GBP-010', bank: 'Barclays',currency: 'GBP', ledger: 1_890_000,  nostro: 1_890_000, diff: 0,        status: 'matched' },
  { account: 'DBS-SGD-004',  bank: 'DBS',     currency: 'SGD', ledger: 560_000,    nostro: 0,         diff: -560_000, status: 'pending' },
  { account: 'CBH-CHF-007',  bank: 'CBH',     currency: 'CHF', ledger: 340_000,    nostro: 320_000,   diff: -20_000,  status: 'break'   },
];

const slaMetrics = [
  { label: 'SWIFT Confirmations <4h',  sla: 95, actual: 97.2, status: 'met',      cat: 'messaging'  },
  { label: 'Break Resolution <24h',     sla: 90, actual: 88.4, status: 'breached', cat: 'operations' },
  { label: 'Feed Ingestion <30min',     sla: 99, actual: 99.8, status: 'met',      cat: 'ingestion'  },
  { label: 'Nostro Matching <2h',       sla: 95, actual: 94.1, status: 'breached', cat: 'matching'   },
  { label: 'Exception Escalation <4h', sla: 98, actual: 99.2, status: 'met',      cat: 'operations' },
];

const TOOLTIP_STYLE = {
  contentStyle: { background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 },
  labelStyle: { fontWeight: 600, color: 'hsl(var(--foreground))', marginBottom: 4 },
};

const fmtM = (v: number) => {
  if (Math.abs(v) >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (Math.abs(v) >= 1_000)     return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toLocaleString()}`;
};

const fmtCompact = (v: number, cur?: string) => {
  if (cur === 'JPY') return `¥${(v / 1_000_000).toFixed(0)}M`;
  return fmtM(v);
};

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return `${Math.floor(diff / 60_000)}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

const HEALTH_META: Record<string, { cls: string; dot: string; badgeCls: string; label: string }> = {
  reconciled:     { cls: 'border-[hsl(var(--success))]/20 bg-[hsl(var(--success))]/5', dot: 'bg-[hsl(var(--success))]', badgeCls: 'border-[hsl(var(--success))]/40 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]', label: 'Reconciled'      },
  breaks_detected:{ cls: 'border-destructive/20 bg-destructive/5',                      dot: 'bg-destructive',           badgeCls: 'border-destructive/40 bg-destructive/10 text-destructive',                                  label: 'Breaks Detected' },
  pending_review: { cls: 'border-[hsl(var(--warning))]/20 bg-[hsl(var(--warning))]/5', dot: 'bg-[hsl(var(--warning))]', badgeCls: 'border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]', label: 'Pending Review'  },
};

const TX_STATUS_META: Record<string, { cls: string; label: string }> = {
  matched:   { cls: 'border-[hsl(var(--success))]/40 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]', label: 'Matched'   },
  unmatched: { cls: 'border-destructive/40 bg-destructive/10 text-destructive',                                label: 'Unmatched' },
  pending:   { cls: 'border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]', label: 'Pending'   },
  queried:   { cls: 'border-primary/40 bg-primary/10 text-primary',                                            label: 'Queried'   },
};

const ALERT_META: Record<string, { bg: string; dot: string; badgeCls: string }> = {
  critical: { bg: 'bg-destructive/[0.08] border-destructive/20',   dot: 'bg-destructive',           badgeCls: 'border-destructive/40 bg-destructive/10 text-destructive'                                                    },
  warning:  { bg: 'bg-[hsl(var(--warning))]/[0.08] border-[hsl(var(--warning))]/20', dot: 'bg-[hsl(var(--warning))]', badgeCls: 'border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]' },
  info:     { bg: 'bg-primary/5 border-primary/20',                 dot: 'bg-primary',               badgeCls: 'border-primary/40 bg-primary/10 text-primary'                                                               },
};


type SortDir = 'asc' | 'desc';

function useSortState<T extends string>(initial: T) {
  const [key, setKey] = useState<T>(initial);
  const [dir, setDir] = useState<SortDir>('asc');
  const toggle = (k: T) => {
    if (k === key) setDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setKey(k); setDir('asc'); }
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

export default function NostroControlTowerPage() {
  const { data: mockNostroAlerts }       = useNostroAlerts();
  const { data: mockNostroAccounts }     = useNostroAccounts();
  const { data: mockNostroTransactions } = useNostroTransactions();
  const { data: charts } = useMultipleChartData([
    'currency_exposure','nostro_match_rate_trend','nostro_sla_trend_8w',
    'nostro_breaks_by_account','nostro_intraday_swift',
  ]);
  const currencyExposureData  = (charts?.currency_exposure        ?? []) as any[];
  const matchRateTrendData    = (charts?.nostro_match_rate_trend   ?? []) as any[];
  const nostroMatchRateTrend30d =
    matchRateTrendData.length > 0
      ? matchRateTrendData.map((d: { date?: string; rate?: number; matchRate?: number }) => ({
          date: d.date,
          matchRate: d.rate ?? d.matchRate ?? 0,
        }))
      : nostroMatchRateTrend30dMock;
  const nostroSLATrend8w      = (charts?.nostro_sla_trend_8w       ?? []) as any[];
  const nostroBreaksByAccount = (charts?.nostro_breaks_by_account  ?? []) as any[];
  const nostroIntradaySWIFT   = (charts?.nostro_intraday_swift     ?? []) as any[];
  const totalExposureUSD = currencyExposureData.reduce((s, c) => s + (c.exposure||0), 0);
  const totalPendingUSD  = currencyExposureData.reduce((s, c) => s + (c.pending||0), 0);
  const avgMatchRate     = +(matchRateTrendData.reduce((s, d) => s + (d.rate||0), 0) / Math.max(matchRateTrendData.length, 1)).toFixed(1);
  const slaCompliance    = Math.round((slaMetrics.filter(s => s.status === 'met').length / Math.max(slaMetrics.length, 1)) * 100);
  const activeBreaks     = nostroPositions.filter(p => p.status === 'break').length;
  const criticalAlerts   = mockNostroAlerts.filter(a => a.severity === 'critical').length;
  const [tab, setTab] = useState('overview');
  const [txSearch, setTxSearch]               = useState('');
  const [txAccountFilter, setTxAccountFilter] = useState('all');
  const [txStatusFilter, setTxStatusFilter]   = useState('all');
  const txSort = useSortState<'valueDate' | 'debit' | 'credit'>('valueDate');

  const txFiltered = useMemo(() => {
    let rows = [...mockNostroTransactions];
    if (txAccountFilter !== 'all') rows = rows.filter(t => t.accountId === txAccountFilter);
    if (txStatusFilter  !== 'all') rows = rows.filter(t => t.status === txStatusFilter);
    if (txSearch) {
      const q = txSearch.toLowerCase();
      rows = rows.filter(t =>
        t.swiftRef.toLowerCase().includes(q) ||
        t.counterparty.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    }
    rows.sort((a, b) => {
      let cmp = 0;
      if (txSort.key === 'valueDate') cmp = a.valueDate.localeCompare(b.valueDate);
      if (txSort.key === 'debit')     cmp = (a.debit ?? 0) - (b.debit ?? 0);
      if (txSort.key === 'credit')    cmp = (a.credit ?? 0) - (b.credit ?? 0);
      return txSort.dir === 'asc' ? cmp : -cmp;
    });
    return rows;
  }, [txSearch, txAccountFilter, txStatusFilter, txSort.key, txSort.dir]);

  const accountMap = Object.fromEntries(mockNostroAccounts.map(a => [a.id, a]));

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Nostro Control Tower"
          guideKey="nostro_control_tower"
          description="Real-time pre-SWIFT operations command centre"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm"
                className="h-8 text-xs text-muted-foreground border border-border/50"
                onClick={() => toast.info('Refreshing positions…')}>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Refresh
              </Button>
              <Button asChild size="sm" className="h-8 text-xs">
                <Link to="/preswift/nostro/runs">
                  <Activity className="w-3.5 h-3.5 mr-1.5" />View Runs
                </Link>
              </Button>
            </div>
          }
        >
          <div className="space-y-5">

            {/* KPI Row */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">

              <Card className="h-full bg-primary/5 border-primary/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Activity className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">4,821</p>
                  <p className="text-xs text-muted-foreground mt-0.5">SWIFT Messages</p>
                  <p className="text-xs mt-1.5 text-muted-foreground">Today · 97.4% pass</p>
                </CardContent>
              </Card>

              <Card className={cn('h-full', activeBreaks > 0 ? 'bg-destructive/5 border-destructive/20' : '')}>
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-destructive" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{activeBreaks}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Active Breaks</p>
                  {criticalAlerts > 0 && (
                    <div className="flex items-center gap-1 text-xs mt-1.5 text-destructive">
                      <span className="w-1.5 h-1.5 rounded-full bg-destructive inline-block" />
                      {criticalAlerts} critical alerts
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="h-full bg-primary/5 border-primary/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                    <DollarSign className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{fmtM(totalExposureUSD)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Total Exposure</p>
                  <p className="text-xs mt-1.5 text-muted-foreground">Across {currencyExposureData.length} currencies</p>
                </CardContent>
              </Card>

              <Card className={cn('h-full', totalPendingUSD > 500_000 ? 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20' : '')}>
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--warning))]/15 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-[hsl(var(--warning))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{fmtM(totalPendingUSD)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Pending Settlement</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--warning))]">
                    <AlertTriangle className="w-3 h-3" />Awaiting confirmation
                  </div>
                </CardContent>
              </Card>

              <Card className="h-full bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--success))]/15 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-[hsl(var(--success))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{avgMatchRate}%</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Avg Match Rate</p>
                  <Progress value={avgMatchRate} className="h-1 mt-2 [&>div]:bg-[hsl(var(--success))]" />
                </CardContent>
              </Card>

              <Card className={cn('h-full', slaCompliance < 90
                ? 'bg-destructive/5 border-destructive/20'
                : 'bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20')}>
                <CardContent className="p-4">
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center',
                    slaCompliance < 90 ? 'bg-destructive/10' : 'bg-[hsl(var(--success))]/15')}>
                    <Shield className={cn('w-4 h-4', slaCompliance < 90 ? 'text-destructive' : 'text-[hsl(var(--success))]')} />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{slaCompliance}%</p>
                  <p className="text-xs text-muted-foreground mt-0.5">SLA Compliance</p>
                  <p className="text-xs mt-1.5 text-muted-foreground">
                    {slaMetrics.filter(s => s.status === 'met').length}/{slaMetrics.length} targets met
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Alert Banner */}
            {criticalAlerts > 0 && (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
                <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-destructive">Critical alerts require immediate attention</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {mockNostroAlerts.filter(a => a.severity === 'critical').map(a => a.title).join(' · ')}
                  </p>
                </div>
                <Button variant="ghost" size="sm"
                  className="h-7 text-xs border border-destructive/30 text-destructive ml-auto shrink-0"
                  onClick={() => setTab('overview')}>
                  View Alerts
                </Button>
              </div>
            )}

            {/* Tabs */}
            <Tabs value={tab} onValueChange={setTab}>
              <div className="overflow-x-auto">
                <TabsList className="bg-muted/30 border border-border w-max whitespace-nowrap">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="accounts">Accounts</TabsTrigger>
                  <TabsTrigger value="positions">Positions</TabsTrigger>
                  <TabsTrigger value="counterparties">Counterparties</TabsTrigger>
                  <TabsTrigger value="transactions">Transactions</TabsTrigger>
                  <TabsTrigger value="sla">SLA Monitor</TabsTrigger>
                </TabsList>
              </div>

              {/* OVERVIEW */}
              <TabsContent value="overview" className="mt-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">Intraday Cash Flow (USD)</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-4">
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={180}>
                          <ComposedChart data={intradayFlow} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                            <defs>
                              <linearGradient id="inflowGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%"  stopColor="hsl(160 84% 39%)" stopOpacity={0.25} />
                                <stop offset="95%" stopColor="hsl(160 84% 39%)" stopOpacity={0} />
                              </linearGradient>
                              <linearGradient id="outflowGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%"  stopColor="hsl(var(--destructive))" stopOpacity={0.18} />
                                <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={v => `$${(v/1_000_000).toFixed(0)}M`} />
                            <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [fmtM(v)]} />
                            <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <Area type="monotone" dataKey="inflow"  name="Inflow"  stroke="hsl(160 84% 39%)"       strokeWidth={2} fill="url(#inflowGrad)"  dot={false} />
                            <Area type="monotone" dataKey="outflow" name="Outflow" stroke="hsl(var(--destructive))" strokeWidth={2} fill="url(#outflowGrad)" dot={false} />
                            <Line type="monotone" dataKey="net"     name="Net"     stroke="hsl(var(--primary))"     strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">SWIFT Message Volume by Type</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-4">
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={180}>
                          <BarChart data={nostroIntradaySWIFT} margin={{ top: 4, right: 8, left: -16, bottom: 0 }} barSize={8} barCategoryGap="25%">
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <Tooltip {...TOOLTIP_STYLE} />
                            <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <Bar dataKey="mt940" name="MT940" fill="hsl(var(--primary))" radius={[2,2,0,0]} />
                            <Bar dataKey="mt202" name="MT202" fill="#7c3aed"            radius={[2,2,0,0]} />
                            <Bar dataKey="mt910" name="MT910" fill="hsl(160 84% 39%)"   radius={[2,2,0,0]} />
                            <Bar dataKey="mt900" name="MT900" fill="#0891b2"            radius={[2,2,0,0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">Transaction Ageing Buckets</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-4">
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={160}>
                          <BarChart data={ageing} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <Tooltip {...TOOLTIP_STYLE} />
                            <Bar dataKey="count" name="Transactions" fill="hsl(var(--primary))" radius={[3,3,0,0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold">Currency Exposure</CardTitle>
                        <Globe className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </CardHeader>
                    <CardContent className="px-5 pb-4 space-y-3">
                      {currencyExposureData.map(c => {
                        const pct = (c.matched / c.exposure) * 100;
                        return (
                          <div key={c.currency} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-semibold text-foreground">{c.currency}</span>
                              <div className="flex gap-3">
                                <span className="text-muted-foreground tabular-nums">{fmtCompact(c.exposure, c.currency)}</span>
                                {c.pending > 0 && (
                                  <span className="text-[hsl(var(--warning))] tabular-nums">
                                    {fmtCompact(c.pending, c.currency)} pending
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className="h-full rounded-full bg-[hsl(160_84%_39%)] transition-all"
                                style={{ width: `${pct}%` }} />
                            </div>
                            <p className="text-[10px] text-muted-foreground">{pct.toFixed(1)}% matched</p>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold">Active Alerts</CardTitle>
                        <Button variant="ghost" size="sm" asChild className="h-7 text-xs text-primary border border-border/50">
                          <Link to="/preswift/nostro/alerts">View all <ChevronRight className="w-3 h-3 ml-0.5" /></Link>
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="px-5 pb-4 space-y-2">
                      {mockNostroAlerts.map(alert => {
                        const m = ALERT_META[alert.severity] ?? ALERT_META.info;
                        return (
                          <div key={alert.id} className={cn('rounded-lg border px-3 py-2.5 flex items-start gap-2.5', m.bg)}>
                            <span className={cn('w-2 h-2 rounded-full shrink-0 mt-1', m.dot)} />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-foreground">{alert.title}</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5 text-pretty">{alert.description}</p>
                              <p className="text-[10px] text-muted-foreground mt-1">{timeAgo(alert.createdAt)}</p>
                            </div>
                            <Badge variant="outline" className={cn('text-[10px] shrink-0 capitalize', m.badgeCls)}>
                              {alert.severity}
                            </Badge>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="px-5 pb-4">
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { label: 'Validate Transactions', to: '/preswift/nostro/validation',  icon: Shield       },
                          { label: 'View Ingestion',        to: '/preswift/nostro/ingestion',   icon: Activity     },
                          { label: 'AI Matching',           to: '/preswift/nostro/ai-matching', icon: TrendingUp   },
                          { label: 'SWIFT Messages',        to: '/preswift/nostro/messages',    icon: ExternalLink },
                          { label: 'Nostro Accounts',       to: '/preswift/nostro/accounts',    icon: Globe        },
                          { label: 'Reconciliation Runs',   to: '/preswift/nostro/runs',        icon: Zap          },
                        ].map(a => (
                          <Button key={a.label} variant="secondary" asChild className="h-auto py-3 flex-col gap-1.5 text-center">
                            <Link to={a.to}>
                              <a.icon className="w-4 h-4 shrink-0" />
                              <span className="text-xs leading-tight">{a.label}</span>
                            </Link>
                          </Button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* ACCOUNTS */}
              <TabsContent value="accounts" className="mt-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Reconciled',      key: 'reconciled'      as const, cls: 'bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20', valCls: 'text-[hsl(var(--success))]' },
                    { label: 'Breaks Detected', key: 'breaks_detected' as const, cls: 'bg-destructive/5 border-destructive/20',                      valCls: 'text-destructive'           },
                    { label: 'Pending Review',  key: 'pending_review'  as const, cls: 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20',  valCls: 'text-[hsl(var(--warning))]' },
                  ].map(s => (
                    <Card key={s.label} className={cn('h-full', s.cls)}>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2">
                          <span className={cn('w-2 h-2 rounded-full shrink-0', HEALTH_META[s.key].dot)} />
                          <p className="text-xs text-muted-foreground">{s.label}</p>
                        </div>
                        <p className={cn('text-3xl font-bold mt-2', s.valCls)}>
                          {mockNostroAccounts.filter(a => a.health === s.key).length}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">of {mockNostroAccounts.length} accounts</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Nostro Account Portfolio</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="w-full overflow-x-auto">
                      <table className="w-full min-w-max">
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            {['Account', 'Bank / BIC', 'CCY', 'Current Balance', 'Pending Balance', 'Breaks', 'Items', 'Health', 'Last Recon'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {mockNostroAccounts.map(acc => {
                            const hm = HEALTH_META[acc.health] ?? HEALTH_META.pending_review;
                            return (
                              <tr key={acc.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <p className="text-xs font-mono font-medium text-foreground">{acc.accountNumber}</p>
                                  <p className="text-[10px] text-muted-foreground mt-0.5 max-w-[160px] truncate">{acc.accountName}</p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <p className="text-xs font-medium text-foreground">{acc.counterpartyBank}</p>
                                  <p className="text-[10px] font-mono text-muted-foreground">{acc.bic}</p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant="outline" className="text-xs">{acc.currency}</Badge>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className="text-sm font-bold tabular-nums text-foreground">
                                    {fmtCompact(acc.currentBalance, acc.currency)}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className="text-xs tabular-nums text-muted-foreground">
                                    {fmtCompact(acc.pendingBalance, acc.currency)}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-center">
                                  {acc.breaksCount > 0
                                    ? <span className="text-sm font-bold text-destructive">{acc.breaksCount}</span>
                                    : <span className="text-xs text-[hsl(var(--success))]">—</span>}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-xs tabular-nums',
                                    acc.pendingItemsCount > 5 ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground')}>
                                    {acc.pendingItemsCount}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant="outline" className={cn('text-[10px]', hm.badgeCls)}>{hm.label}</Badge>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-[10px] text-muted-foreground">
                                  {timeAgo(acc.lastReconciled)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Break Amounts by Account</CardTitle>
                  </CardHeader>
                  <CardContent className="px-2 pb-4">
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={nostroBreaksByAccount} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="account" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={v => fmtM(v)} />
                          <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [fmtM(v), 'Break Amount']} />
                          <Bar dataKey="breakAmt" name="Break Amount" fill="hsl(var(--destructive))" radius={[3,3,0,0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* POSITIONS */}
              <TabsContent value="positions" className="mt-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Balanced', key: 'matched', cls: 'bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20', valCls: 'text-[hsl(var(--success))]' },
                    { label: 'Breaks',   key: 'break',   cls: 'bg-destructive/5 border-destructive/20',                      valCls: 'text-destructive'           },
                    { label: 'Pending',  key: 'pending', cls: 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20',  valCls: 'text-[hsl(var(--warning))]' },
                  ].map(s => (
                    <Card key={s.label} className={cn('h-full', s.cls)}>
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">{s.label}</p>
                        <p className={cn('text-3xl font-bold mt-2', s.valCls)}>
                          {nostroPositions.filter(p => p.status === s.key).length}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">of {nostroPositions.length} positions</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Nostro Account Positions</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="w-full overflow-x-auto">
                      <table className="w-full min-w-max">
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            {['Account', 'Bank', 'CCY', 'Ledger Balance', 'Nostro Balance', 'Difference', 'Status'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {nostroPositions.map(p => (
                            <tr key={p.account} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                              <td className="px-4 py-3 font-mono text-xs whitespace-nowrap font-medium text-foreground">{p.account}</td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs font-medium">{p.bank}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <Badge variant="outline" className="text-xs">{p.currency}</Badge>
                              </td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap text-xs">{p.ledger.toLocaleString()}</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap text-xs">
                                {p.nostro > 0
                                  ? p.nostro.toLocaleString()
                                  : <span className="text-muted-foreground italic">Awaiting feed</span>}
                              </td>
                              <td className={cn('px-4 py-3 tabular-nums whitespace-nowrap text-sm font-bold',
                                p.diff === 0 ? 'text-[hsl(var(--success))]' : 'text-destructive')}>
                                {p.diff === 0 ? 'Balanced' : p.diff.toLocaleString()}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <Badge variant={p.status === 'matched' ? 'default' : p.status === 'break' ? 'destructive' : 'secondary'}
                                  className="text-xs capitalize">{p.status}</Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-semibold">30-Day Nostro Match Rate Trend</CardTitle>
                      <span className="text-xs text-muted-foreground">Target: 95%</span>
                    </div>
                  </CardHeader>
                  <CardContent className="px-2 pb-4">
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={160}>
                        <ComposedChart data={nostroMatchRateTrend30d.filter((_, i) => i % 3 === 0)}
                          margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="date" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                          <YAxis domain={[88, 100]} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                          <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [`${v}%`]} />
                          <ReferenceLine y={95} stroke="hsl(var(--warning))" strokeDasharray="4 2"
                            label={{ value: '95% SLA', fill: 'hsl(var(--muted-foreground))', fontSize: 10, position: 'right' }} />
                          <Area type="monotone" dataKey="matchRate" name="Match Rate"
                            stroke="hsl(160 84% 39%)" strokeWidth={2}
                            fill="hsl(160 84% 39%)" fillOpacity={0.1} dot={false} />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* COUNTERPARTIES */}
              <TabsContent value="counterparties" className="mt-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Fully Settled',     key: 'settled', cls: 'bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20', valCls: 'text-[hsl(var(--success))]' },
                    { label: 'Partially Settled', key: 'partial', cls: 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20', valCls: 'text-[hsl(var(--warning))]' },
                    { label: 'Pending',           key: 'pending', cls: 'bg-destructive/5 border-destructive/20',                      valCls: 'text-destructive'           },
                  ].map(s => (
                    <Card key={s.label} className={cn('h-full', s.cls)}>
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">{s.label}</p>
                        <p className={cn('text-3xl font-bold mt-2', s.valCls)}>
                          {counterparties.filter(c => c.status === s.key).length}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Counterparty Settlement Status</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="w-full overflow-x-auto">
                      <table className="w-full min-w-max">
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            {['BIC', 'Name', 'CCY', 'Expected', 'Settled', 'Pending', 'Settlement %', 'Status'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {counterparties.map(cp => {
                            const pct = cp.expected > 0 ? (cp.settled / cp.expected) * 100 : 0;
                            return (
                              <tr key={cp.bic} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap font-medium">{cp.bic}</td>
                                <td className="px-4 py-3 text-xs font-medium whitespace-nowrap">{cp.name}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant="outline" className="text-xs">{cp.currency}</Badge>
                                </td>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap text-xs">{cp.expected.toLocaleString()}</td>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap text-xs text-[hsl(var(--success))]">{cp.settled.toLocaleString()}</td>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap text-xs text-[hsl(var(--warning))]">
                                  {cp.pending > 0 ? cp.pending.toLocaleString() : '—'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap w-32">
                                  <div className="space-y-1">
                                    <Progress value={pct}
                                      className={cn('h-1.5',
                                        pct === 100 ? '[&>div]:bg-[hsl(var(--success))]'
                                          : pct > 0 ? '[&>div]:bg-[hsl(var(--warning))]'
                                          : '[&>div]:bg-destructive')} />
                                    <span className="text-[10px] text-muted-foreground tabular-nums">{pct.toFixed(0)}%</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant={cp.status === 'settled' ? 'default' : cp.status === 'partial' ? 'secondary' : 'outline'}
                                    className="text-xs capitalize">{cp.status}</Badge>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-semibold">Nostro Match Rate — Last 8 Days</CardTitle>
                      <Badge variant="outline" className="text-[10px] border-[hsl(var(--success))]/40 text-[hsl(var(--success))]">
                        {avgMatchRate}% avg
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="px-2 pb-4">
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={150}>
                        <ComposedChart data={matchRateTrendData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                          <YAxis domain={[88, 100]} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                          <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [`${v}%`, 'Match Rate']} />
                          <ReferenceLine y={95} stroke="hsl(var(--warning))" strokeDasharray="4 2" />
                          <Area type="monotone" dataKey="rate" name="Match Rate %"
                            stroke="hsl(160 84% 39%)" strokeWidth={2}
                            fill="hsl(160 84% 39%)" fillOpacity={0.12}
                            dot={{ r: 3, fill: 'hsl(160 84% 39%)' }} />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* TRANSACTIONS */}
              <TabsContent value="transactions" className="mt-5 space-y-4">
                <Card>
                  <CardContent className="px-4 py-3">
                    <div className="flex flex-col md:flex-row gap-3">
                      <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                        <Input placeholder="Search SWIFT ref, counterparty, description…"
                          className="pl-8 h-8 text-xs"
                          value={txSearch} onChange={e => setTxSearch(e.target.value)} />
                      </div>
                      <Select value={txAccountFilter} onValueChange={setTxAccountFilter}>
                        <SelectTrigger className="h-8 text-xs w-[170px] shrink-0">
                          <Filter className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                          <SelectValue placeholder="Account" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All accounts</SelectItem>
                          {mockNostroAccounts.map(a => (
                            <SelectItem key={a.id} value={a.id}>{a.currency} · {a.counterpartyBank}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={txStatusFilter} onValueChange={setTxStatusFilter}>
                        <SelectTrigger className="h-8 text-xs w-[130px] shrink-0">
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All statuses</SelectItem>
                          <SelectItem value="matched">Matched</SelectItem>
                          <SelectItem value="unmatched">Unmatched</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="queried">Queried</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-0">
                    {txFiltered.length === 0 ? (
                      <div className="py-14 text-center">
                        <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                        <p className="text-sm font-medium text-foreground">No transactions match your filters</p>
                        <p className="text-xs text-muted-foreground mt-1">Try adjusting the account or status filter</p>
                      </div>
                    ) : (
                      <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-max">
                          <thead>
                            <tr className="border-b border-border bg-muted/30">
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">SWIFT Ref</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Type</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Account</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Counterparty</th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                                <div className="flex items-center gap-0.5">
                                  Debit <SortBtn active={txSort.key === 'debit'} dir={txSort.dir} onClick={() => txSort.toggle('debit')} />
                                </div>
                              </th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                                <div className="flex items-center gap-0.5">
                                  Credit <SortBtn active={txSort.key === 'credit'} dir={txSort.dir} onClick={() => txSort.toggle('credit')} />
                                </div>
                              </th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                                <div className="flex items-center gap-0.5">
                                  Value Date <SortBtn active={txSort.key === 'valueDate'} dir={txSort.dir} onClick={() => txSort.toggle('valueDate')} />
                                </div>
                              </th>
                              <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {txFiltered.map(tx => {
                              const sm  = TX_STATUS_META[tx.status] ?? TX_STATUS_META.pending;
                              const acc = accountMap[tx.accountId];
                              return (
                                <tr key={tx.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <p className="text-xs font-mono font-medium text-foreground">{tx.swiftRef}</p>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <Badge variant="outline" className="text-[10px] font-mono">{tx.msgType}</Badge>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <p className="text-xs font-medium">{acc?.currency ?? '—'}</p>
                                    <p className="text-[10px] text-muted-foreground">{acc?.counterpartyBank ?? tx.accountId}</p>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <p className="text-xs text-foreground max-w-[140px] truncate">{tx.counterparty}</p>
                                    <p className="text-[10px] text-muted-foreground max-w-[140px] truncate">{tx.description}</p>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                                    {tx.debit != null
                                      ? <span className="text-sm font-bold text-destructive">{fmtCompact(tx.debit, acc?.currency)}</span>
                                      : <span className="text-muted-foreground">—</span>}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                                    {tx.credit != null
                                      ? <span className="text-sm font-bold text-[hsl(var(--success))]">{fmtCompact(tx.credit, acc?.currency)}</span>
                                      : <span className="text-muted-foreground">—</span>}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{tx.valueDate}</td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <Badge variant="outline" className={cn('text-[10px]', sm.cls)}>{sm.label}</Badge>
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
                  Showing {txFiltered.length} of {mockNostroTransactions.length} transactions
                </p>
              </TabsContent>

              {/* SLA MONITOR */}
              <TabsContent value="sla" className="mt-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'SLAs Met',      value: slaMetrics.filter(s => s.status === 'met').length,      cls: 'text-[hsl(var(--success))]', bg: 'bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20' },
                    { label: 'SLAs Breached', value: slaMetrics.filter(s => s.status === 'breached').length, cls: 'text-destructive',            bg: 'bg-destructive/5 border-destructive/20' },
                    { label: 'Compliance',    value: `${slaCompliance}%`,                                    cls: slaCompliance >= 90 ? 'text-[hsl(var(--success))]' : 'text-destructive', bg: '' },
                  ].map(s => (
                    <Card key={s.label} className={cn('h-full', s.bg)}>
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">{s.label}</p>
                        <p className={cn('text-3xl font-bold mt-2 tabular-nums', s.cls)}>{s.value}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <div className="space-y-3">
                  {slaMetrics.map((s, i) => (
                    <Card key={i} className={cn(s.status === 'breached' && 'border-destructive/30 bg-destructive/[0.02]')}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className={cn('mt-0.5 shrink-0',
                            s.status === 'met' ? 'text-[hsl(var(--success))]' : 'text-destructive')}>
                            {s.status === 'met' ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <p className="text-sm font-semibold text-foreground">{s.label}</p>
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">cat: {s.cat}</span>
                                <Badge variant={s.status === 'met' ? 'default' : 'destructive'}
                                  className="text-xs capitalize">{s.status}</Badge>
                              </div>
                            </div>
                            <div className="mt-2.5 space-y-1.5">
                              <div className="flex justify-between text-xs text-muted-foreground">
                                <span>Target: <span className="font-medium text-foreground">{s.sla}%</span></span>
                                <span>Actual: <span className={cn('font-bold tabular-nums',
                                  s.actual >= s.sla ? 'text-[hsl(var(--success))]' : 'text-destructive')}>
                                  {s.actual}%
                                </span></span>
                              </div>
                              <div className="relative h-2 bg-muted rounded-full overflow-hidden">
                                <div className={cn('h-full rounded-full',
                                  s.actual >= s.sla ? 'bg-[hsl(var(--success))]' : 'bg-destructive')}
                                  style={{ width: `${s.actual}%` }} />
                                <div className="absolute top-0 h-full border-l-2 border-[hsl(var(--warning))] opacity-70"
                                  style={{ left: `${s.sla}%` }} />
                              </div>
                              <p className="text-[10px] text-muted-foreground">Yellow marker = SLA target threshold</p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <Separator />

                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">SLA Compliance Trend — Last 8 Weeks</CardTitle>
                  </CardHeader>
                  <CardContent className="px-2 pb-4">
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={200}>
                        <LineChart data={nostroSLATrend8w} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="week" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                          <YAxis domain={[84, 102]} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                          <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [`${v}%`]} />
                          <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                          <ReferenceLine y={95} stroke="hsl(var(--warning))" strokeDasharray="4 2" />
                          <Line type="monotone" dataKey="swiftConf"  name="SWIFT Conf"  stroke="hsl(var(--primary))"      strokeWidth={1.5} dot={false} />
                          <Line type="monotone" dataKey="breakRes"   name="Break Res"   stroke="hsl(var(--destructive))"  strokeWidth={1.5} dot={false} />
                          <Line type="monotone" dataKey="feedIngest" name="Feed Ingest" stroke="hsl(160 84% 39%)"          strokeWidth={1.5} dot={false} />
                          <Line type="monotone" dataKey="matching"   name="Matching"    stroke="#7c3aed"                  strokeWidth={1.5} dot={false} />
                          <Line type="monotone" dataKey="escalation" name="Escalation"  stroke="#0891b2"                  strokeWidth={1.5} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </PageShell>
      )}
    </AppLayout>
  );
}
