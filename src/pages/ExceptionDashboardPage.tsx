import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import {
  AlertTriangle, CheckCircle2, Clock, TrendingUp, Filter, Users,
  ChevronRight, BarChart3, ArrowUpRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { cn } from '@/lib/utils';
import {
  mockExceptions, mockTeams, mockTeamMembers,
  getExceptionStats, getTeamWorkload,
} from '@/lib/mock-exceptions';
import type { ExceptionCategory, ExceptionPriority, ExceptionStatus } from '@/types/types';

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<ExceptionCategory, string> = {
  amount_mismatch: 'Amount Mismatch',
  missing_entry:   'Missing Entry',
  duplicate:       'Duplicate',
  timing:          'Timing',
  fx_rate:         'FX Rate',
  counterparty:    'Counterparty',
};

const PRIORITY_CONFIG: Record<ExceptionPriority, { label: string; color: string; bg: string }> = {
  critical: { label: 'Critical', color: 'text-red-400',    bg: 'bg-red-500/15' },
  high:     { label: 'High',     color: 'text-amber-400',  bg: 'bg-amber-500/15' },
  medium:   { label: 'Medium',   color: 'text-blue-400',   bg: 'bg-blue-500/15' },
  low:      { label: 'Low',      color: 'text-slate-400',  bg: 'bg-slate-500/15' },
};

const STATUS_CONFIG: Record<ExceptionStatus, { label: string; color: string }> = {
  open:             { label: 'Open',            color: 'text-slate-400' },
  assigned:         { label: 'Assigned',        color: 'text-blue-400' },
  in_progress:      { label: 'In Progress',     color: 'text-cyan-400' },
  in_review:        { label: 'In Review',       color: 'text-purple-400' },
  pending_approval: { label: 'Pending Approval',color: 'text-amber-400' },
  resolved:         { label: 'Resolved',        color: 'text-emerald-400' },
  escalated:        { label: 'Escalated',       color: 'text-red-400' },
  rejected:         { label: 'Rejected',        color: 'text-rose-400' },
};

// ─── KPI Card ─────────────────────────────────────────────────────────────────

interface KpiCardProps {
  title: string;
  value: number;
  delta?: string;
  deltaUp?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  accent: string;
  onClick?: () => void;
}

function KpiCard({ title, value, delta, deltaUp, icon: Icon, iconColor, accent, onClick }: KpiCardProps) {
  return (
    <Card
      className={cn('relative overflow-hidden border-border/60 bg-card cursor-pointer hover:border-border transition-colors', onClick && 'hover:bg-muted/10')}
      onClick={onClick}
    >
      <div className={cn('absolute inset-x-0 top-0 h-[3px]', accent)} />
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
            <p className="text-3xl font-bold text-foreground tabular-nums">{value.toLocaleString()}</p>
            {delta && (
              <p className={cn('text-xs flex items-center gap-1', deltaUp ? 'text-red-400' : 'text-emerald-400')}>
                <ArrowUpRight className={cn('w-3 h-3', !deltaUp && 'rotate-180')} />
                {delta} vs yesterday
              </p>
            )}
          </div>
          <div className={cn('p-2.5 rounded-lg', iconColor.replace('text-', 'bg-').replace('400', '500/15'))}>
            <Icon className={cn('w-5 h-5', iconColor)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Queue row ────────────────────────────────────────────────────────────────

interface QueueRowProps {
  exc: typeof mockExceptions[0];
  onClick: () => void;
}

function QueueRow({ exc, onClick }: QueueRowProps) {
  const pri = PRIORITY_CONFIG[exc.priority];
  const sta = STATUS_CONFIG[exc.status];

  const slaLabel = useMemo(() => {
    if (exc.slaBreached) return 'SLA Breached';
    const hoursLeft = Math.round((new Date(exc.slaDueAt).getTime() - Date.now()) / 3600000);
    if (hoursLeft < 0) return 'Overdue';
    if (hoursLeft < 24) return `${hoursLeft}h left`;
    return `${Math.round(hoursLeft / 24)}d left`;
  }, [exc.slaDueAt, exc.slaBreached]);

  return (
    <tr
      className="border-b border-border/40 hover:bg-muted/20 cursor-pointer transition-colors"
      onClick={onClick}
    >
      <td className="py-3 px-4 whitespace-nowrap">
        <span className="text-xs font-mono text-muted-foreground">{exc.id}</span>
      </td>
      <td className="py-3 px-4 max-w-[260px]">
        <p className="text-sm font-medium text-foreground truncate">{exc.title}</p>
        <p className="text-xs text-muted-foreground truncate">{exc.runName}</p>
      </td>
      <td className="py-3 px-4 whitespace-nowrap">
        <span className={cn('inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full', pri.bg, pri.color)}>
          {pri.label}
        </span>
      </td>
      <td className="py-3 px-4 whitespace-nowrap">
        <Badge variant="outline" className="text-[11px] capitalize">
          {CATEGORY_LABELS[exc.category]}
        </Badge>
      </td>
      <td className="py-3 px-4 whitespace-nowrap">
        <span className={cn('text-xs font-medium', sta.color)}>{sta.label}</span>
      </td>
      <td className="py-3 px-4 whitespace-nowrap">
        {exc.assigneeName ? (
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary">
              {exc.assigneeAvatar ?? exc.assigneeName.slice(0, 2)}
            </div>
            <span className="text-xs text-foreground">{exc.assigneeName}</span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground italic">Unassigned</span>
        )}
      </td>
      <td className="py-3 px-4 whitespace-nowrap">
        <span className="text-xs text-muted-foreground">{exc.ageHours}h</span>
      </td>
      <td className="py-3 px-4 whitespace-nowrap">
        <span className={cn('text-xs font-medium', exc.slaBreached ? 'text-red-400' : 'text-muted-foreground')}>
          {slaLabel}
        </span>
      </td>
      <td className="py-3 px-4">
        <ChevronRight className="w-4 h-4 text-muted-foreground" />
      </td>
    </tr>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ExceptionDashboardPage() {
  const navigate = useNavigate();
  const stats = useMemo(() => getExceptionStats(), []);
  const teamWorkload = useMemo(() => getTeamWorkload(), []);

  const [filterStatus, setFilterStatus]     = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterTeam, setFilterTeam]         = useState<string>('all');

  // Category distribution for bar chart
  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    mockExceptions.forEach(e => {
      const label = CATEGORY_LABELS[e.category];
      counts[label] = (counts[label] ?? 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, []);

  // Status distribution
  const statusData = useMemo(() => {
    const counts: Partial<Record<ExceptionStatus, number>> = {};
    mockExceptions.forEach(e => { counts[e.status] = (counts[e.status] ?? 0) + 1; });
    return Object.entries(counts).map(([status, count]) => ({
      status: status as ExceptionStatus,
      label: STATUS_CONFIG[status as ExceptionStatus].label,
      count: count ?? 0,
      color: STATUS_CONFIG[status as ExceptionStatus].color,
    }));
  }, []);

  // Filtered queue (top 10)
  const queueRows = useMemo(() => {
    return mockExceptions
      .filter(e => {
        if (filterStatus !== 'all' && e.status !== filterStatus) return false;
        if (filterPriority !== 'all' && e.priority !== filterPriority) return false;
        if (filterTeam !== 'all' && e.teamId !== filterTeam) return false;
        return true;
      })
      .sort((a, b) => {
        const priOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        return priOrder[a.priority] - priOrder[b.priority];
      })
      .slice(0, 10);
  }, [filterStatus, filterPriority, filterTeam]);

  // User workload
  const userWorkload = useMemo(() =>
    mockTeamMembers
      .filter(m => m.assignedCount > 0)
      .sort((a, b) => b.assignedCount - a.assignedCount),
    []);

  const CHART_COLORS = ['#2563eb', '#7c3aed', '#059669', '#f59e0b', '#dc2626', '#0891b2'];

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Exception Dashboard"
          guideKey="exception_dashboard"
          description="Real-time view of all reconciliation exceptions, team workload, and SLA status."
          onMobileMenuOpen={onMobileMenuOpen}
        >
    <div className="flex flex-col gap-6 p-6 min-h-full">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground text-balance">Exception Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time view of all reconciliation exceptions, team workload, and SLA status.
          </p>
        </div>
        <Button onClick={() => navigate('/exceptions')} className="shrink-0">
          View All Exceptions
          <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          title="Open"
          value={stats.open}
          delta="+3"
          deltaUp
          icon={AlertTriangle}
          iconColor="text-amber-400"
          accent="bg-amber-500"
          onClick={() => setFilterStatus('open')}
        />
        <KpiCard
          title="Assigned"
          value={stats.assigned}
          icon={Users}
          iconColor="text-blue-400"
          accent="bg-blue-500"
          onClick={() => setFilterStatus('assigned')}
        />
        <KpiCard
          title="SLA Breached"
          value={stats.overdue}
          delta="+1"
          deltaUp
          icon={Clock}
          iconColor="text-red-400"
          accent="bg-red-500"
          onClick={() => { setFilterStatus('all'); }}
        />
        <KpiCard
          title="Resolved (7d)"
          value={stats.resolved}
          delta="-2"
          deltaUp={false}
          icon={CheckCircle2}
          iconColor="text-emerald-400"
          accent="bg-emerald-500"
          onClick={() => setFilterStatus('resolved')}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Category distribution */}
        <Card className="md:col-span-2 border-border/60 bg-card">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-muted-foreground" />
              <CardTitle className="text-sm font-semibold text-foreground">Exceptions by Category</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="w-full min-w-0 overflow-hidden">
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={categoryData} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 12 }}
                    cursor={{ fill: 'hsl(var(--muted)/0.3)' }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {categoryData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Status breakdown */}
        <Card className="border-border/60 bg-card">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
              <CardTitle className="text-sm font-semibold text-foreground">Status Breakdown</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {statusData.map(s => (
              <div key={s.status} className="flex items-center justify-between gap-3">
                <span className={cn('text-xs font-medium min-w-0 truncate', s.color)}>{s.label}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className={cn('h-full rounded-full', s.color.replace('text-', 'bg-'))}
                      style={{ width: `${Math.round((s.count / mockExceptions.length) * 100)}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums w-5 text-right">{s.count}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Team & User workload */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Team workload */}
        <Card className="border-border/60 bg-card h-full">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">Team Workload</CardTitle>
            <p className="text-xs text-muted-foreground">Capacity utilisation across all teams</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {teamWorkload.map(t => (
              <div key={t.teamId} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: t.color }} />
                    <span className="text-sm font-medium text-foreground truncate">{t.teamName}</span>
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {t.current} / {t.capacity}
                  </span>
                </div>
                <Progress
                  value={t.pct}
                  className="h-1.5 bg-muted"
                  style={{ '--progress-color': t.color } as React.CSSProperties}
                />
                <div className="flex gap-3 flex-wrap">
                  {t.members.map(m => (
                    <div key={m.name} className="flex items-center gap-1.5">
                      <div className="w-4 h-4 rounded-full bg-muted flex items-center justify-center text-[9px] font-bold text-foreground">
                        {m.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <span className="text-[11px] text-muted-foreground">{m.assigned} assigned</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* User workload heatmap */}
        <Card className="border-border/60 bg-card h-full">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">User Workload</CardTitle>
            <p className="text-xs text-muted-foreground">Assigned exceptions per analyst</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {userWorkload.map(u => {
                const maxLoad = Math.max(...userWorkload.map(x => x.assignedCount));
                const pct = Math.round((u.assignedCount / maxLoad) * 100);
                const heatColor = pct > 75 ? 'bg-red-500' : pct > 50 ? 'bg-amber-500' : 'bg-blue-500';
                return (
                  <div key={u.id} className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-primary/15 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
                      {u.avatar ?? u.name.slice(0, 2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between mb-1">
                        <span className="text-xs font-medium text-foreground truncate">{u.name}</span>
                        <span className="text-xs text-muted-foreground shrink-0 ml-2">{u.assignedCount}</span>
                      </div>
                      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className={cn('h-full rounded-full transition-all', heatColor)} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <span className="text-[11px] text-muted-foreground shrink-0 hidden md:block">
                      avg {u.avgResolutionHours}h
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Exception Queue */}
      <Card className="border-border/60 bg-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="text-sm font-semibold text-foreground">Exception Queue</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Sorted by priority — top 10</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <Select value={filterPriority} onValueChange={setFilterPriority}>
                <SelectTrigger className="h-8 text-xs w-32">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="h-8 text-xs w-36">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="assigned">Assigned</SelectItem>
                  <SelectItem value="in_review">In Review</SelectItem>
                  <SelectItem value="escalated">Escalated</SelectItem>
                  <SelectItem value="pending_approval">Pending Approval</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterTeam} onValueChange={setFilterTeam}>
                <SelectTrigger className="h-8 text-xs w-40">
                  <SelectValue placeholder="Team" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Teams</SelectItem>
                  {mockTeams.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/60 bg-muted/30">
                  {['ID', 'Exception', 'Priority', 'Category', 'Status', 'Assignee', 'Age', 'SLA', ''].map(h => (
                    <th key={h} className="py-2.5 px-4 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {queueRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-sm text-muted-foreground">
                      No exceptions match the selected filters
                    </td>
                  </tr>
                ) : (
                  queueRows.map(exc => (
                    <QueueRow
                      key={exc.id}
                      exc={exc}
                      onClick={() => navigate(`/exceptions/${exc.id}`)}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
          {queueRows.length > 0 && (
            <div className="px-4 py-3 border-t border-border/40 flex justify-end">
              <Button variant="ghost" size="sm" className="text-xs" onClick={() => navigate('/exceptions')}>
                View all {mockExceptions.length} exceptions
                <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
        </PageShell>
      )}
    </AppLayout>
  );
}
