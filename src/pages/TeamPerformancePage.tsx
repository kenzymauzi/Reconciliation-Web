// @ts-nocheck
import { useState, useMemo } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';

import { cn } from '@/lib/utils';
import { useTeamMembers } from '@/hooks/useAdmin';
import { useChartData } from '@/hooks/useChartData';
import {
  mockTeamMembers as fallbackTeamMembers,
  teamResolutionHistory as fallbackResolutionHistory,
} from '@/lib/mock-data';
import {
  Users, Clock, CheckCircle2, ArrowRightLeft, Loader2,
  TrendingUp, TrendingDown, Minus, AlertTriangle, Award,
  BarChart3, ChevronDown, ChevronUp, ChevronsUpDown,
  Zap, Shield, Target, Activity,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, Legend,
} from 'recharts';

// ─── Stable enriched data ─────────────────────────────────────────────────────
// Use deterministic offsets so values don't rerandom on every render
const SEED_PENDING   = [9, 13, 5, 1, 3, 7];
const SEED_COMPLETED = [32, 21, 47, 8, 52, 41];
const SEED_SLA       = [82, 68, 96, 91, 98, 87];
const SEED_STREAK    = [4, 1, 9, 2, 12, 6];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const ROLE_META: Record<string, { label: string; color: string; bg: string }> = {
  analyst:    { label: 'Analyst',    color: 'text-primary',                   bg: 'bg-primary/10'                  },
  approver:   { label: 'Approver',   color: 'text-[hsl(var(--success))]',     bg: 'bg-[hsl(var(--success))]/10'    },
  supervisor: { label: 'Supervisor', color: 'text-[hsl(var(--warning))]',     bg: 'bg-[hsl(var(--warning))]/10'    },
  viewer:     { label: 'Viewer',     color: 'text-muted-foreground',          bg: 'bg-muted/40'                    },
  admin:      { label: 'Admin',      color: 'text-destructive',               bg: 'bg-destructive/10'              },
};

const SLA_RISK_META = {
  low:    { label: 'Low',    dot: 'bg-[hsl(var(--success))]',  text: 'text-[hsl(var(--success))]'  },
  medium: { label: 'Medium', dot: 'bg-[hsl(var(--warning))]',  text: 'text-[hsl(var(--warning))]'  },
  high:   { label: 'High',   dot: 'bg-destructive',            text: 'text-destructive'             },
};

const STATUS_META = {
  online:  { dot: 'bg-[hsl(var(--success))]', label: 'Online'  },
  busy:    { dot: 'bg-[hsl(var(--warning))]', label: 'Busy'    },
  offline: { dot: 'bg-muted-foreground',       label: 'Offline' },
};

type SortKey = 'name' | 'pending' | 'completed' | 'slaRate' | 'avgResolutionHours' | 'workload';

function memberFirstName(member?: { name?: string | null }) {
  const name = member?.name?.trim();
  if (!name) return '—';
  return name.split(' ')[0];
}

function Sparkline({ data }: { data: number[] }) {
  const max = Math.max(...data, 1);
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * 56;
    const y = 16 - (v / max) * 14;
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg width="58" height="18" viewBox="0 0 58 18" className="shrink-0">
      <polyline points={pts} fill="none" stroke="hsl(var(--primary))" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

const CHART_COLORS = [
  'hsl(var(--primary))',
  '#10b981',
  '#f59e0b',
  '#6366f1',
  '#ec4899',
  '#14b8a6',
];

// ─── Main page ────────────────────────────────────────────────────────────────
export default function TeamPerformancePage() {
  const { data: apiTeamMembers } = useTeamMembers();
  const teamMembers =
    (apiTeamMembers?.length ?? 0) > 0 ? apiTeamMembers : fallbackTeamMembers;
  const { data: resolutionHistory } = useChartData<unknown[]>('team_resolution_history');
  const teamResolutionHistoryFromApi = Object.fromEntries(
    ((resolutionHistory ?? []) as { userId: string; days: unknown[] }[]).map(r => [r.userId, r.days]),
  );
  const teamResolutionHistory =
    Object.keys(teamResolutionHistoryFromApi).length > 0
      ? teamResolutionHistoryFromApi
      : fallbackResolutionHistory;
  const SEED_PENDING   = [9, 13, 5, 1, 3, 7];
  const SEED_COMPLETED = [32, 21, 47, 8, 52, 41];
  const SEED_SLA       = [82, 68, 96, 91, 98, 87];
  const SEED_STREAK    = [4, 1, 9, 2, 12, 6];
  const enrichedMembers = teamMembers.map((m: any, i: number) => {
    const pending   = SEED_PENDING[i]   ?? m.openExceptions   ?? 0;
    const completed = SEED_COMPLETED[i] ?? m.resolvedToday    ?? 0;
    const slaRate   = SEED_SLA[i]       ?? 85;
    const streak    = SEED_STREAK[i]    ?? 0;
    const workload  = Math.min(100, Math.round((pending / 15) * 100));
    const history   = (teamResolutionHistory as Record<string, any[]>)[m.id] ?? [];
    const spark7    = history.slice(-7).map((d: any) => d.resolved);
    const prev7sum  = history.slice(-14, -7).reduce((s: number, d: any) => s + d.resolved, 0);
    const curr7sum  = history.slice(-7).reduce((s: number, d: any) => s + d.resolved, 0);
    const trend     = prev7sum === 0 ? 0 : Math.round(((curr7sum - prev7sum) / prev7sum) * 100);
    return { ...m, pending, completed, slaRate, streak, workload, spark7, trend };
  });
  const workloadChart = (() => {
    const historyByUser = teamResolutionHistory as Record<string, { resolved?: number }[]>;
    const sampleMemberId =
      enrichedMembers.find(m => (historyByUser[m.id]?.length ?? 0) > 0)?.id ??
      enrichedMembers[0]?.id;
    const days = (sampleMemberId ? historyByUser[sampleMemberId] : [])?.slice(-7) ?? [];
    return days.map((_: unknown, di: number) => {
      const entry: Record<string, number | string> = {
        day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][di] ?? `D${di + 1}`,
      };
      enrichedMembers.forEach((m: any) => {
        entry[memberFirstName(m)] =
          historyByUser[m.id]?.slice(-7)[di]?.resolved ?? 0;
      });
      return entry;
    });
  })();
  const deptSLA = Object.values(
    enrichedMembers.reduce<Record<string, { dept: string; slaSum: number; count: number }>>((acc: any, m: any) => {
      const dept = m.department ?? 'Other';
      if (!acc[dept]) acc[dept] = { dept, slaSum: 0, count: 0 };
      acc[dept].slaSum += m.slaRate;
      acc[dept].count  += 1;
      return acc;
    }, {})
  ).map((d: any) => ({ dept: d.dept, sla: Math.round(d.slaSum / d.count) }));
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('week');
  const [sortKey, setSortKey]   = useState<SortKey>('completed');
  const [sortDir, setSortDir]   = useState<'asc' | 'desc'>('desc');
  const [deptFilter, setDeptFilter] = useState('all');
  const [selected, setSelected] = useState<string[]>([]);
  const [reassignTo, setReassignTo] = useState('');
  const [reassignOpen, setReassignOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeRow, setActiveRow] = useState<string | null>(null);

  const departments = useMemo(() => ['all', ...Array.from(new Set(enrichedMembers.map(m => m.department ?? 'Other')))], []);

  const filtered = useMemo(() => {
    let list = deptFilter === 'all' ? enrichedMembers : enrichedMembers.filter(m => m.department === deptFilter);
    return [...list].sort((a, b) => {
      const av = a[sortKey] as number | string;
      const bv = b[sortKey] as number | string;
      if (typeof av === 'number' && typeof bv === 'number') return sortDir === 'desc' ? bv - av : av - bv;
      return sortDir === 'desc' ? String(bv).localeCompare(String(av)) : String(av).localeCompare(String(bv));
    });
  }, [deptFilter, sortKey, sortDir]);

  const totals = useMemo(() => {
    const count = enrichedMembers.length || 1;
    return {
      members:   enrichedMembers.length,
      online:    enrichedMembers.filter(m => m.status === 'online').length,
      pending:   enrichedMembers.reduce((s, m) => s + m.pending, 0),
      completed: enrichedMembers.reduce((s, m) => s + m.completed, 0),
      avgRes:    (enrichedMembers.reduce((s, m) => s + m.avgResolutionHours, 0) / count).toFixed(1),
      slaAvg:    Math.round(enrichedMembers.reduce((s, m) => s + m.slaRate, 0) / count),
    };
  }, [enrichedMembers]);

  const topPerformer = useMemo(
    () => [...enrichedMembers].sort((a, b) => b.completed - a.completed)[0],
    [enrichedMembers],
  );
  const atRisk       = useMemo(() => enrichedMembers.filter(m => m.slaRisk === 'high'), []);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const SortIcon = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return <ChevronsUpDown className="w-3 h-3 opacity-40" />;
    return sortDir === 'desc' ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />;
  };

  const toggleSelect = (id: string) =>
    setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);

  const handleReassign = async () => {
    if (!reassignTo) return;
    setLoading(true);
    await new Promise(r => setTimeout(r, 800));
    setLoading(false);
    setReassignOpen(false);
    setSelected([]);
    setReassignTo('');
    toast.success(`Pending items reassigned to ${enrichedMembers.find(m => m.id === reassignTo)?.name}`);
  };

  // Period multiplier for display
  const mult = period === 'today' ? 1 : period === 'week' ? 7 : 30;

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Team Performance"
          guideKey="team_performance"
          description="Workload distribution, SLA compliance, and resolution metrics"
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
              {selected.length > 0 && (
                <Button size="sm" onClick={() => setReassignOpen(true)}>
                  <ArrowRightLeft className="w-3.5 h-3.5 mr-1.5" />Reassign ({selected.length})
                </Button>
              )}
            </div>
          }
        >
          <div className="space-y-5">

            {/* ── KPI Row ──────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
              {/* Team Members */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4 text-primary" />
                    </div>
                    <Badge variant="outline" className="text-[10px] text-[hsl(var(--success))] border-[hsl(var(--success))]/30 whitespace-nowrap">
                      {totals.online} online
                    </Badge>
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{totals.members}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Team Members</p>
                </CardContent>
              </Card>

              {/* SLA Compliance */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[hsl(var(--success))]/10 flex items-center justify-center shrink-0">
                      <Shield className="w-4 h-4 text-[hsl(var(--success))]" />
                    </div>
                    {atRisk.length > 0 && (
                      <Badge variant="outline" className="text-[10px] text-destructive border-destructive/30 whitespace-nowrap">
                        {atRisk.length} at risk
                      </Badge>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{totals.slaAvg}%</p>
                  <p className="text-xs text-muted-foreground mt-0.5">SLA Compliance</p>
                  <Progress value={totals.slaAvg} className="h-1 mt-2" />
                </CardContent>
              </Card>

              {/* Pending */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--warning))]/10 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4 h-4 text-[hsl(var(--warning))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{totals.pending}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Open Exceptions</p>
                </CardContent>
              </Card>

              {/* Completed */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--success))]/10 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-[hsl(var(--success))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">
                    {(totals.completed * (period === 'today' ? 1 : period === 'week' ? 1 : 4)).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">Resolved ({period === 'today' ? 'Today' : period === 'week' ? '7d' : '30d'})</p>
                </CardContent>
              </Card>

              {/* Avg Resolution */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{totals.avgRes}h</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Avg Resolution</p>
                </CardContent>
              </Card>

              {/* Top Performer */}
              <Card className="h-full bg-primary/5 border-primary/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-sm font-semibold text-foreground mt-2 truncate text-balance leading-tight">
                    {topPerformer ? memberFirstName(topPerformer) : '—'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">Top Performer</p>
                  <p className="text-[11px] text-primary font-medium mt-1">
                    {topPerformer ? `${topPerformer.completed} resolved` : 'No team data'}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* ── Charts row ───────────────────────────────────────────── */}
            <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
              {/* Team daily output — stacked area */}
              <Card className="xl:col-span-3 h-full">
                <CardHeader className="pb-3 pt-4 px-5">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-primary shrink-0" />
                      Daily Resolution Output — Last 7 Days
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="px-2 pb-4">
                  <div className="w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height={180}>
                      <BarChart data={workloadChart} margin={{ top: 0, right: 8, left: -20, bottom: 0 }} barSize={10}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                          labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600 }}
                        />
                        <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} layout="horizontal" />
                        {enrichedMembers.map((m, i) => (
                          <Bar key={m.id} dataKey={memberFirstName(m)} stackId="a" fill={CHART_COLORS[i % CHART_COLORS.length]} radius={i === enrichedMembers.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Dept SLA + Resolution time */}
              <div className="xl:col-span-2 flex flex-col gap-4">
                {/* Dept SLA */}
                <Card className="h-full">
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Target className="w-4 h-4 text-primary shrink-0" />
                      SLA by Department
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-5 pb-4 space-y-3">
                    {deptSLA.map(d => (
                      <div key={d.dept} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-foreground font-medium truncate">{d.dept}</span>
                          <span className={cn(
                            'text-xs font-semibold tabular-nums shrink-0',
                            d.sla >= 95 ? 'text-[hsl(var(--success))]' : d.sla >= 80 ? 'text-[hsl(var(--warning))]' : 'text-destructive'
                          )}>{d.sla}%</span>
                        </div>
                        <Progress
                          value={d.sla}
                          className={cn(
                            'h-1.5',
                            d.sla >= 95 ? '[&>div]:bg-[hsl(var(--success))]' :
                            d.sla >= 80 ? '[&>div]:bg-[hsl(var(--warning))]' :
                            '[&>div]:bg-destructive'
                          )}
                        />
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Avg Resolution per member mini chart */}
                <Card className="h-full">
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Activity className="w-4 h-4 text-primary shrink-0" />
                      Avg Resolution Time
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-2 pb-3">
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={130}>
                        <BarChart
                          data={enrichedMembers.map(m => ({ name: memberFirstName(m), hours: m.avgResolutionHours }))}
                          layout="vertical"
                          margin={{ top: 0, right: 30, left: 0, bottom: 0 }}
                          barSize={8}
                        >
                          <XAxis type="number" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} unit="h" />
                          <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} width={42} />
                          <Tooltip
                            formatter={(v: number) => [`${v}h`, 'Avg Resolution']}
                            contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                          />
                          <Bar dataKey="hours" radius={[0, 4, 4, 0]}>
                            {enrichedMembers.map((_, i) => (
                              <rect key={i} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* ── Member Performance Table ─────────────────────────────── */}
            <Card>
              <CardHeader className="pb-0 pt-4 px-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary shrink-0" />
                    Member Performance
                    <Badge variant="secondary" className="text-[10px] font-medium">{filtered.length}</Badge>
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Select value={deptFilter} onValueChange={setDeptFilter}>
                      <SelectTrigger className="h-7 text-xs w-40">
                        <SelectValue placeholder="All Departments" />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.map(d => (
                          <SelectItem key={d} value={d} className="text-xs">
                            {d === 'all' ? 'All Departments' : d}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0 mt-3">
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-max">
                    <thead>
                      <tr className="border-y border-border bg-muted/30">
                        <th className="px-4 py-2.5 w-8">
                          <input
                            type="checkbox"
                            className="rounded border-border"
                            checked={selected.length === filtered.length && filtered.length > 0}
                            onChange={e => setSelected(e.target.checked ? filtered.map(m => m.id) : [])}
                          />
                        </th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap" onClick={() => handleSort('name')}>
                            Member <SortIcon k="name" />
                          </button>
                        </th>
                        <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Dept</th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap" onClick={() => handleSort('pending')}>
                            Open <SortIcon k="pending" />
                          </button>
                        </th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap" onClick={() => handleSort('completed')}>
                            Resolved <SortIcon k="completed" />
                          </button>
                        </th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap" onClick={() => handleSort('avgResolutionHours')}>
                            Avg Time <SortIcon k="avgResolutionHours" />
                          </button>
                        </th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap" onClick={() => handleSort('slaRate')}>
                            SLA <SortIcon k="slaRate" />
                          </button>
                        </th>
                        <th className="px-4 py-2.5 text-left">
                          <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap" onClick={() => handleSort('workload')}>
                            Workload <SortIcon k="workload" />
                          </button>
                        </th>
                        <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Trend (7d)</th>
                        <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">SLA Risk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((m, rank) => {
                        const roleMeta   = ROLE_META[m.role] ?? ROLE_META['viewer'];
                        const statusMeta = STATUS_META[m.status ?? 'offline'];
                        const riskMeta   = SLA_RISK_META[m.slaRisk ?? 'low'];
                        const isActive   = activeRow === m.id;
                        const trendUp    = m.trend > 0;
                        const trendFlat  = m.trend === 0;
                        return (
                          <tr
                            key={m.id}
                            className={cn(
                              'border-b border-border last:border-0 cursor-pointer transition-colors',
                              selected.includes(m.id) ? 'bg-primary/5' : isActive ? 'bg-muted/30' : 'hover:bg-muted/20'
                            )}
                            onClick={() => setActiveRow(isActive ? null : m.id)}
                          >
                            {/* Checkbox */}
                            <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={selected.includes(m.id)}
                                onChange={() => toggleSelect(m.id)}
                                className="rounded border-border"
                              />
                            </td>
                            {/* Member */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2.5">
                                <div className="relative shrink-0">
                                  <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-xs font-bold text-primary">
                                    {(m.name?.trim()?.charAt(0) ?? '?').toUpperCase()}
                                  </div>
                                  <span className={cn('absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-card', statusMeta.dot)} />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <p className="text-sm font-medium text-foreground whitespace-nowrap">{m.name}</p>
                                    {rank === 0 && sortKey === 'completed' && sortDir === 'desc' && (
                                      <Award className="w-3 h-3 text-[hsl(var(--warning))] shrink-0" />
                                    )}
                                  </div>
                                  <p className="text-[11px] text-muted-foreground">{m.email}</p>
                                </div>
                              </div>
                            </td>
                            {/* Dept + Role */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex flex-col gap-1">
                                <span className="text-xs text-foreground">{m.department}</span>
                                <Badge variant="outline" className={cn('text-[10px] font-medium w-fit', roleMeta.color, roleMeta.bg)}>
                                  {roleMeta.label}
                                </Badge>
                              </div>
                            </td>
                            {/* Open */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={cn(
                                'text-sm font-semibold tabular-nums',
                                m.pending > 10 ? 'text-destructive' : m.pending > 6 ? 'text-[hsl(var(--warning))]' : 'text-foreground'
                              )}>{m.pending}</span>
                            </td>
                            {/* Resolved */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="text-sm font-semibold tabular-nums text-[hsl(var(--success))]">{m.completed}</span>
                            </td>
                            {/* Avg Time */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={cn(
                                'text-sm tabular-nums',
                                m.avgResolutionHours > 4 ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground'
                              )}>{m.avgResolutionHours}h</span>
                            </td>
                            {/* SLA % */}
                            <td className="px-4 py-3 whitespace-nowrap min-w-[90px]">
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className={cn(
                                    'text-xs font-semibold tabular-nums',
                                    m.slaRate >= 95 ? 'text-[hsl(var(--success))]' : m.slaRate >= 80 ? 'text-[hsl(var(--warning))]' : 'text-destructive'
                                  )}>{m.slaRate}%</span>
                                </div>
                                <Progress
                                  value={m.slaRate}
                                  className={cn(
                                    'h-1 w-16',
                                    m.slaRate >= 95 ? '[&>div]:bg-[hsl(var(--success))]' :
                                    m.slaRate >= 80 ? '[&>div]:bg-[hsl(var(--warning))]' :
                                    '[&>div]:bg-destructive'
                                  )}
                                />
                              </div>
                            </td>
                            {/* Workload */}
                            <td className="px-4 py-3 whitespace-nowrap min-w-[110px]">
                              <div className="space-y-1">
                                <Progress
                                  value={m.workload}
                                  className={cn(
                                    'h-1.5 w-20',
                                    m.workload > 75 ? '[&>div]:bg-[hsl(var(--warning))]' : '[&>div]:bg-[hsl(var(--success))]'
                                  )}
                                />
                                <span className="text-[10px] text-muted-foreground">{m.workload}% capacity</span>
                              </div>
                            </td>
                            {/* Trend sparkline */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <Sparkline data={m.spark7} />
                                <span className={cn(
                                  'text-[11px] font-medium tabular-nums',
                                  trendFlat ? 'text-muted-foreground' : trendUp ? 'text-[hsl(var(--success))]' : 'text-destructive'
                                )}>
                                  {trendFlat
                                    ? <Minus className="w-3 h-3 inline" />
                                    : trendUp
                                      ? <TrendingUp className="w-3 h-3 inline" />
                                      : <TrendingDown className="w-3 h-3 inline" />
                                  }
                                  {' '}{Math.abs(m.trend)}%
                                </span>
                              </div>
                            </td>
                            {/* SLA Risk */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className={cn('w-2 h-2 rounded-full shrink-0', riskMeta.dot)} />
                                <span className={cn('text-xs font-medium', riskMeta.text)}>{riskMeta.label}</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Expanded detail row */}
                {activeRow && (() => {
                  const m = enrichedMembers.find(x => x.id === activeRow);
                  if (!m) return null;
                  const hist = teamResolutionHistory[m.id]?.slice(-14) ?? [];
                  return (
                    <div className="border-t border-border bg-muted/20 px-5 py-4">
                      <div className="flex flex-col md:flex-row gap-4">
                        {/* Mini area chart */}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-foreground mb-2">{m.name} — 14-day Resolution vs Pending</p>
                          <div className="w-full min-w-0 overflow-hidden">
                            <ResponsiveContainer width="100%" height={110}>
                              <AreaChart data={hist} margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
                                <defs>
                                  <linearGradient id={`gR${m.id}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="hsl(var(--success))" stopOpacity={0.3} />
                                    <stop offset="100%" stopColor="hsl(var(--success))" stopOpacity={0} />
                                  </linearGradient>
                                  <linearGradient id={`gP${m.id}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="hsl(var(--warning))" stopOpacity={0.3} />
                                    <stop offset="100%" stopColor="hsl(var(--warning))" stopOpacity={0} />
                                  </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                <XAxis dataKey="date" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={d => d.slice(5)} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 11 }} />
                                <Area type="monotone" dataKey="resolved" stroke="hsl(var(--success))" fill={`url(#gR${m.id})`} strokeWidth={1.5} dot={false} />
                                <Area type="monotone" dataKey="pending"  stroke="hsl(var(--warning))" fill={`url(#gP${m.id})`} strokeWidth={1.5} dot={false} />
                              </AreaChart>
                            </ResponsiveContainer>
                          </div>
                        </div>

                        <Separator orientation="vertical" className="hidden md:block" />

                        {/* Stats side panel */}
                        <div className="shrink-0 grid grid-cols-2 gap-x-6 gap-y-3 content-start">
                          {[
                            { label: 'Department',      value: m.department ?? '—' },
                            { label: 'Role',             value: ROLE_META[m.role]?.label ?? m.role },
                            { label: 'Open Exceptions',  value: String(m.pending) },
                            { label: 'Resolved (30d)',   value: String(m.completed) },
                            { label: 'Avg Resolution',   value: `${m.avgResolutionHours}h` },
                            { label: 'SLA Rate',         value: `${m.slaRate}%` },
                            { label: 'Resolve Streak',   value: `${m.streak} days` },
                            { label: 'Status',           value: STATUS_META[m.status ?? 'offline'].label },
                          ].map(({ label, value }) => (
                            <div key={label}>
                              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
                              <p className="text-sm font-medium text-foreground">{value}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          </div>

          {/* ── Reassign Dialog ──────────────────────────────────────────── */}
          <Dialog open={reassignOpen} onOpenChange={setReassignOpen}>
            <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-primary" />Bulk Reassign
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div className="bg-muted/30 border border-border rounded-xl p-3 space-y-1.5">
                  <p className="text-xs font-medium text-foreground">Reassigning from {selected.length} member(s):</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.map(id => {
                      const m = enrichedMembers.find(x => x.id === id);
                      return m ? (
                        <Badge key={id} variant="secondary" className="text-xs gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary inline-block" />
                          {m.name} ({m.pending} open)
                        </Badge>
                      ) : null;
                    })}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-normal">Reassign all pending items to</Label>
                  <Select value={reassignTo} onValueChange={setReassignTo}>
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Select team member…" />
                    </SelectTrigger>
                    <SelectContent>
                      {enrichedMembers.filter(m => !selected.includes(m.id)).map(m => (
                        <SelectItem key={m.id} value={m.id}>
                          <div className="flex items-center gap-2">
                            <span>{m.name}</span>
                            <span className="text-muted-foreground text-xs">({m.pending} open · {m.workload}% capacity)</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {reassignTo && (() => {
                    const target = enrichedMembers.find(m => m.id === reassignTo);
                    if (!target) return null;
                    const newWorkload = Math.min(100, Math.round(((target.pending + selected.reduce((s, id) => s + (enrichedMembers.find(x => x.id === id)?.pending ?? 0), 0)) / 15) * 100));
                    return (
                      <div className={cn('flex items-start gap-2 rounded-lg p-2.5 text-xs mt-1', newWorkload > 80 ? 'bg-[hsl(var(--warning))]/10 border border-[hsl(var(--warning))]/30' : 'bg-muted/30 border border-border')}>
                        <Zap className={cn('w-3.5 h-3.5 shrink-0 mt-0.5', newWorkload > 80 ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground')} />
                        <span className={newWorkload > 80 ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground'}>
                          {target.name} will be at <strong>{newWorkload}% capacity</strong> after this reassignment
                          {newWorkload > 80 ? ' — consider splitting across multiple members.' : '.'}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setReassignOpen(false)}>Cancel</Button>
                <Button onClick={handleReassign} disabled={loading || !reassignTo}>
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" />}
                  {loading ? 'Reassigning…' : 'Confirm Reassign'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </PageShell>
      )}
    </AppLayout>
  );
}
