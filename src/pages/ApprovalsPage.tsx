import { useState, useEffect, useMemo } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from 'recharts';

import { cn } from '@/lib/utils';
import { useApprovals } from '@/hooks/useApprovals';
import { useMultipleChartData } from '@/hooks/useChartData';
import {
  CheckCircle2, XCircle, Clock, AlertTriangle, Loader2,
  RefreshCw, Search, Filter, TrendingUp, TrendingDown,
  Timer, ShieldCheck, DollarSign, Users, BarChart3,
  ChevronDown, ChevronUp, ArrowUpDown,
} from 'lucide-react';
import { toast } from 'sonner';

// ─── Types ────────────────────────────────────────────────────────────────────

import type { Approval } from '@/types/types';
type ApprovalEntry = Approval;
type SortKey = 'amount' | 'requestedAt' | 'dueDate' | 'priority';
type SortDir = 'asc' | 'desc';
type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected' | 'delegated';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TYPE_LABEL: Record<string, string> = {
  write_off: 'Write-off', adjustment: 'Adjustment',
  manual_match: 'Manual Match', escalate: 'Escalation', reverse: 'Reverse',
};

const PRIORITY_ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };

const PRIORITY_META: Record<string, { cls: string; dot: string; badgeCls: string }> = {
  critical: {
    cls: 'border-destructive/30 bg-destructive/5',
    dot: 'bg-destructive',
    badgeCls: 'border-destructive/40 bg-destructive/10 text-destructive',
  },
  high: {
    cls: 'border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/5',
    dot: 'bg-[hsl(var(--warning))]',
    badgeCls: 'border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]',
  },
  medium: {
    cls: 'border-border bg-card',
    dot: 'bg-primary',
    badgeCls: 'border-primary/40 bg-primary/10 text-primary',
  },
  low: {
    cls: 'border-border bg-card',
    dot: 'bg-muted-foreground',
    badgeCls: 'border-border bg-muted/30 text-muted-foreground',
  },
};

const STATUS_META: Record<string, { cls: string; label: string }> = {
  pending:   { cls: 'border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]', label: 'Pending'   },
  approved:  { cls: 'border-[hsl(var(--success))]/40 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]', label: 'Approved'  },
  rejected:  { cls: 'border-destructive/40 bg-destructive/10 text-destructive',                                label: 'Rejected'  },
  delegated: { cls: 'border-primary/40 bg-primary/10 text-primary',                                           label: 'Delegated' },
};

const REVIEWERS = ['Carol Singh', 'Eva Kowalski', 'Frank Adeyemi'];

const fmtAmt = (n: number, cur = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n);

const fmtAmtCompact = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(n);

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return `${Math.floor(diff / 60_000)}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

const dueInLabel = (iso: string): { label: string; urgent: boolean; overdue: boolean } => {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff < 0) return { label: 'Overdue', urgent: true, overdue: true };
  const h = Math.floor(diff / 3_600_000);
  if (h < 4) return { label: `${h}h ${Math.floor((diff % 3_600_000) / 60_000)}m`, urgent: true, overdue: false };
  if (h < 24) return { label: `${h}h`, urgent: false, overdue: false };
  return { label: `${Math.floor(h / 24)}d`, urgent: false, overdue: false };
};

const initials = (name: string) =>
  name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);

const TOOLTIP_STYLE = {
  contentStyle: { background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 },
  labelStyle: { fontWeight: 600, color: 'hsl(var(--foreground))', marginBottom: 4 },
};


// ─── Sub-components ───────────────────────────────────────────────────────────

function AvatarInitials({ name, size = 'sm' }: { name: string; size?: 'sm' | 'md' }) {
  const palette = ['bg-primary/15 text-primary', 'bg-[#7c3aed]/15 text-[#7c3aed]',
    'bg-[#0891b2]/15 text-[#0891b2]', 'bg-[hsl(var(--success))]/15 text-[hsl(var(--success))]'];
  const idx = name.charCodeAt(0) % palette.length;
  return (
    <span className={cn('rounded-full flex items-center justify-center font-semibold shrink-0',
      size === 'sm' ? 'w-6 h-6 text-[9px]' : 'w-8 h-8 text-xs', palette[idx])}>
      {initials(name)}
    </span>
  );
}

function SortBtn({ col, active, dir, onClick }: { col: SortKey; active: boolean; dir: SortDir; onClick: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-0.5 hover:text-foreground transition-colors">
      {active ? (dir === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />) : <ArrowUpDown className="w-2.5 h-2.5 opacity-40" />}
    </button>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ApprovalsPage() {
  const { data: mockApprovals } = useApprovals();
  const pending30d  = mockApprovals.filter((a: any) => a.status === 'pending');
  const approved30d = mockApprovals.filter((a: any) => a.status === 'approved');
  const rejected30d = mockApprovals.filter((a: any) => a.status === 'rejected');
  const totalValue    = pending30d.reduce((s: number, a: any) => s + (a.amount||0), 0);
  const approvalRate  = Math.round((approved30d.length / Math.max(approved30d.length + rejected30d.length, 1)) * 100);
  const criticalCount = pending30d.filter((a: any) => a.priority === 'critical').length;
  const overdueCount  = pending30d.filter((a: any) => new Date(a.dueDate) < new Date()).length;
  const { data: charts } = useMultipleChartData([
    'approval_decision_time_by_type','approval_outcome_trend','approval_value_by_type',
  ]);
  const approvalDecisionTimeByType = (charts?.approval_decision_time_by_type ?? []) as any[];
  const approvalOutcomeTrend       = (charts?.approval_outcome_trend         ?? []) as any[];
  const approvalValueByType        = (charts?.approval_value_by_type         ?? []) as any[];
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch]             = useState('');
  const [typeFilter, setTypeFilter]     = useState('all');
  const [sortKey, setSortKey]           = useState<SortKey>('priority');
  const [sortDir, setSortDir]           = useState<SortDir>('asc');
  const [selected, setSelected]         = useState<ApprovalEntry | null>(null);
  const [note, setNote]                 = useState('');
  const [delegateTo, setDelegateTo]     = useState('');
  const [processing, setProcessing]     = useState(false);
  const [dialogMode, setDialogMode]     = useState<'decide' | 'delegate'>('decide');
  const [lastRefresh, setLastRefresh]   = useState(new Date());
  const [showAnalytics, setShowAnalytics] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setLastRefresh(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  // Sort toggle helper
  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const filtered = useMemo(() => {
    let rows = [...mockApprovals];
    if (statusFilter !== 'all') rows = rows.filter(a => a.status === statusFilter);
    if (typeFilter !== 'all') rows = rows.filter(a => a.type === typeFilter);
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(a =>
        a.requestedBy.toLowerCase().includes(q) ||
        a.justification.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.runId.toLowerCase().includes(q)
      );
    }
    rows.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'amount')      cmp = a.amount - b.amount;
      if (sortKey === 'requestedAt') cmp = new Date(a.requestedAt).getTime() - new Date(b.requestedAt).getTime();
      if (sortKey === 'dueDate')     cmp = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      if (sortKey === 'priority')    cmp = (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return rows;
  }, [statusFilter, typeFilter, search, sortKey, sortDir]);

  const statusCounts = useMemo(() => ({
    all:       mockApprovals.length,
    pending:   mockApprovals.filter(a => a.status === 'pending').length,
    approved:  mockApprovals.filter(a => a.status === 'approved').length,
    rejected:  mockApprovals.filter(a => a.status === 'rejected').length,
    delegated: mockApprovals.filter(a => a.status === 'delegated').length,
  }), []);

  const handleDecision = async (decision: 'approved' | 'rejected') => {
    if (decision === 'rejected' && !note.trim()) {
      toast.error('A decision note is required when rejecting');
      return;
    }
    setProcessing(true);
    await new Promise(r => setTimeout(r, 800));
    setProcessing(false);
    setSelected(null);
    setNote('');
    toast.success(decision === 'approved' ? `✓ Request approved` : `✗ Request rejected`, {
      description: selected ? `${TYPE_LABEL[selected.type]} · ${fmtAmt(selected.amount, selected.currency)}` : undefined,
    });
  };

  const handleDelegate = async () => {
    if (!delegateTo) { toast.error('Select a delegate'); return; }
    setProcessing(true);
    await new Promise(r => setTimeout(r, 700));
    setProcessing(false);
    setSelected(null);
    setDelegateTo('');
    toast.success(`Delegated to ${delegateTo}`);
  };

  const openReview = (apr: ApprovalEntry, mode: 'decide' | 'delegate' = 'decide') => {
    setSelected(apr);
    setNote('');
    setDelegateTo('');
    setDialogMode(mode);
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Approvals"
          guideKey="approvals"
          description={`Queue · ${statusCounts.pending} pending · refreshed ${timeAgo(lastRefresh.toISOString())}`}
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <Button variant="ghost" size="sm" className="h-8 text-xs text-muted-foreground border border-border/50"
              onClick={() => setLastRefresh(new Date())}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Refresh
            </Button>
          }
        >
          <div className="space-y-5">

            {/* ── KPI Row ──────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">

              <Card className={cn('h-full', statusCounts.pending > 0 && 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/25')}>
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--warning))]/15 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-[hsl(var(--warning))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{statusCounts.pending}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Pending Approvals</p>
                  {criticalCount > 0 && (
                    <div className="flex items-center gap-1 text-xs mt-1.5 text-destructive">
                      <AlertTriangle className="w-3 h-3" />{criticalCount} critical
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className={cn('h-full', overdueCount > 0 && 'bg-destructive/5 border-destructive/20')}>
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-destructive" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{overdueCount}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Overdue Items</p>
                  <p className="text-xs mt-1.5 text-muted-foreground">SLA breached</p>
                </CardContent>
              </Card>

              <Card className="h-full bg-primary/5 border-primary/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                    <DollarSign className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{fmtAmtCompact(totalValue)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Pending Value (USD)</p>
                  <p className="text-xs mt-1.5 text-muted-foreground">{statusCounts.pending} open requests</p>
                </CardContent>
              </Card>

              <Card className="h-full bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--success))]/15 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-[hsl(var(--success))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{statusCounts.approved}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Approved (30d)</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--success))]">
                    <TrendingUp className="w-3 h-3" /><span>+8% vs prior</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center">
                    <XCircle className="w-4 h-4 text-destructive" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{statusCounts.rejected}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Rejected (30d)</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--success))]">
                    <TrendingDown className="w-3 h-3" /><span>−1 vs prior</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="h-full bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--success))]/15 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4 text-[hsl(var(--success))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{approvalRate}%</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Approval Rate</p>
                  <Progress value={approvalRate} className="h-1 mt-2 [&>div]:bg-[hsl(var(--success))]" />
                </CardContent>
              </Card>
            </div>

            {/* ── Critical / Overdue Alert Banner ──────────────────────── */}
            {(criticalCount > 0 || overdueCount > 0) && (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
                <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-destructive">Immediate attention required</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {criticalCount > 0 && `${criticalCount} critical-priority request${criticalCount > 1 ? 's' : ''} pending. `}
                    {overdueCount > 0 && `${overdueCount} item${overdueCount > 1 ? 's have' : ' has'} breached the SLA deadline.`}
                  </p>
                </div>
                <Button variant="ghost" size="sm" className="h-7 text-xs border border-destructive/30 text-destructive ml-auto shrink-0"
                  onClick={() => setStatusFilter('pending')}>
                  View Queue
                </Button>
              </div>
            )}

            {/* ── Analytics Toggle ─────────────────────────────────────── */}
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />Approval Queue
              </h2>
              <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground border border-border/50"
                onClick={() => setShowAnalytics(v => !v)}>
                <BarChart3 className="w-3.5 h-3.5 mr-1.5" />
                {showAnalytics ? 'Hide' : 'Show'} Analytics
              </Button>
            </div>

            {/* ── Analytics Panel ──────────────────────────────────────── */}
            {showAnalytics && (
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

                {/* Outcome trend */}
                <Card className="xl:col-span-2 h-full">
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold">Approval Outcomes — Last 8 Weeks</CardTitle>
                  </CardHeader>
                  <CardContent className="px-2 pb-4">
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={190}>
                        <BarChart data={approvalOutcomeTrend} margin={{ top: 0, right: 8, left: -15, bottom: 0 }} barSize={14} barCategoryGap="28%">
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="week" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                          <Tooltip {...TOOLTIP_STYLE} />
                          <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                          <Bar dataKey="approved"  name="Approved"  fill="hsl(var(--success))"     radius={[2, 2, 0, 0]} />
                          <Bar dataKey="rejected"  name="Rejected"  fill="hsl(var(--destructive))" radius={[2, 2, 0, 0]} />
                          <Bar dataKey="delegated" name="Delegated" fill="hsl(var(--primary))"     radius={[2, 2, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Value by type donut */}
                <div className="flex flex-col gap-4">
                  <Card className="h-full">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold">Pending Value by Type</CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="shrink-0" style={{ width: 100, height: 100 }}>
                          <ResponsiveContainer width={100} height={100}>
                            <PieChart>
                              <Pie data={approvalValueByType} dataKey="value" cx="50%" cy="50%"
                                innerRadius={28} outerRadius={46} paddingAngle={2}>
                                {approvalValueByType.map((d, i) => <Cell key={i} fill={d.color} />)}
                              </Pie>
                              <Tooltip
                                formatter={(v: number) => [fmtAmtCompact(v), 'Value']}
                                contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 11 }}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          {approvalValueByType.map(d => (
                            <div key={d.type} className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: d.color }} />
                                <span className="text-[10px] text-muted-foreground truncate">{d.type}</span>
                              </div>
                              <span className="text-[10px] font-semibold text-foreground tabular-nums shrink-0">{fmtAmtCompact(d.value)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Decision time by type */}
                  <Card className="h-full">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <Timer className="w-4 h-4 text-primary shrink-0" />Avg Decision Time
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 pb-4 space-y-2">
                      {approvalDecisionTimeByType.map(d => (
                        <div key={d.type} className="space-y-0.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-muted-foreground truncate">{d.type}</span>
                            <span className="text-[10px] font-semibold text-foreground tabular-nums shrink-0">{d.avgHours}h</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (d.avgHours / 8) * 100)}%` }} />
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {/* ── Filter bar ───────────────────────────────────────────── */}
            <Card>
              <CardContent className="px-4 py-3">
                <div className="flex flex-col md:flex-row gap-3">
                  {/* Status tabs */}
                  <Tabs value={statusFilter} onValueChange={v => setStatusFilter(v as StatusFilter)}>
                    <TabsList className="h-8 bg-muted/30 border border-border">
                      {(['all', 'pending', 'approved', 'rejected', 'delegated'] as StatusFilter[]).map(s => (
                        <TabsTrigger key={s} value={s} className="text-xs capitalize h-7 gap-1.5">
                          {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
                          <span className={cn('inline-flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-bold',
                            s === statusFilter ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                            {statusCounts[s]}
                          </span>
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="relative flex-1 min-w-0">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      <Input placeholder="Search by requester, ID, justification…"
                        className="pl-8 h-8 text-xs" value={search} onChange={e => setSearch(e.target.value)} />
                    </div>
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                      <SelectTrigger className="h-8 text-xs w-[130px] shrink-0">
                        <Filter className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                        <SelectValue placeholder="Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All types</SelectItem>
                        <SelectItem value="write_off">Write-off</SelectItem>
                        <SelectItem value="manual_match">Manual Match</SelectItem>
                        <SelectItem value="adjustment">Adjustment</SelectItem>
                        <SelectItem value="escalate">Escalation</SelectItem>
                        <SelectItem value="reverse">Reverse</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* ── Main Queue Table ─────────────────────────────────────── */}
            <Card>
              <CardContent className="p-0">
                {filtered.length === 0 ? (
                  <div className="py-16 text-center">
                    <CheckCircle2 className="w-10 h-10 text-[hsl(var(--success))] mx-auto mb-3 opacity-60" />
                    <p className="text-sm font-medium text-foreground">No requests match your filters</p>
                    <p className="text-xs text-muted-foreground mt-1">Try adjusting the status or type filter</p>
                  </div>
                ) : (
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap w-1">
                            <div className="flex items-center gap-1">
                              Priority <SortBtn col="priority" active={sortKey === 'priority'} dir={sortDir} onClick={() => toggleSort('priority')} />
                            </div>
                          </th>
                          <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Request</th>
                          <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Type</th>
                          <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              Amount <SortBtn col="amount" active={sortKey === 'amount'} dir={sortDir} onClick={() => toggleSort('amount')} />
                            </div>
                          </th>
                          <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Requester</th>
                          <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Run</th>
                          <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Status</th>
                          <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              Due <SortBtn col="dueDate" active={sortKey === 'dueDate'} dir={sortDir} onClick={() => toggleSort('dueDate')} />
                            </div>
                          </th>
                          <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              Submitted <SortBtn col="requestedAt" active={sortKey === 'requestedAt'} dir={sortDir} onClick={() => toggleSort('requestedAt')} />
                            </div>
                          </th>
                          <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map(apr => {
                          const pri  = PRIORITY_META[apr.priority] ?? PRIORITY_META.low;
                          const stat = STATUS_META[apr.status]     ?? STATUS_META.pending;
                          const due  = dueInLabel(apr.dueDate);
                          return (
                            <tr key={apr.id}
                              className={cn('border-b border-border last:border-0 hover:bg-muted/20 transition-colors cursor-pointer',
                                apr.priority === 'critical' && apr.status === 'pending' ? 'bg-destructive/[0.02]' : '')}
                              onClick={() => apr.status === 'pending' && openReview(apr)}>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <span className={cn('w-2 h-2 rounded-full shrink-0', pri.dot)} />
                                  <Badge variant="outline" className={cn('text-[9px] h-4 px-1.5 capitalize', pri.badgeCls)}>
                                    {apr.priority}
                                  </Badge>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <p className="text-xs font-medium text-foreground font-mono">{apr.id}</p>
                                <p className="text-[10px] text-muted-foreground mt-0.5 max-w-[200px] truncate">{apr.justification}</p>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="text-xs text-muted-foreground">{TYPE_LABEL[apr.type] ?? apr.type}</span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="text-sm font-bold tabular-nums text-foreground">{fmtAmt(apr.amount, apr.currency)}</span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <AvatarInitials name={apr.requestedBy} />
                                  <span className="text-xs text-muted-foreground">{apr.requestedBy}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="text-xs font-mono text-muted-foreground">{apr.runId}</span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <Badge variant="outline" className={cn('text-[10px]', stat.cls)}>
                                  {stat.label}
                                </Badge>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={cn('text-xs font-medium', due.overdue ? 'text-destructive' : due.urgent ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground')}>
                                  {due.label}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-[10px] text-muted-foreground">
                                {timeAgo(apr.requestedAt)}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                                {apr.status === 'pending' ? (
                                  <div className="flex gap-1">
                                    <Button variant="default" size="sm" className="h-7 text-xs"
                                      onClick={() => openReview(apr, 'decide')}>
                                      <CheckCircle2 className="w-3 h-3 mr-1" />Review
                                    </Button>
                                    <Button variant="ghost" size="sm" className="h-7 text-xs border border-border/50 text-muted-foreground"
                                      onClick={() => openReview(apr, 'delegate')}>
                                      <Users className="w-3 h-3 mr-1" />Delegate
                                    </Button>
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground italic">Settled</span>
                                )}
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

            {/* ── Result count ─────────────────────────────────────────── */}
            <p className="text-xs text-muted-foreground text-center">
              Showing {filtered.length} of {mockApprovals.length} approvals
            </p>
          </div>

          {/* ── Review / Delegate Dialog ──────────────────────────────── */}
          <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
            <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {dialogMode === 'delegate'
                    ? <><Users className="w-4 h-4 text-primary" />Delegate Approval</>
                    : <><CheckCircle2 className="w-4 h-4 text-primary" />Review Request</>
                  }
                </DialogTitle>
              </DialogHeader>
              {selected && (
                <div className="space-y-4 py-1">

                  {/* Priority + Type header */}
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={cn('text-xs capitalize', PRIORITY_META[selected.priority]?.badgeCls)}>
                      <span className={cn('w-1.5 h-1.5 rounded-full mr-1.5 inline-block', PRIORITY_META[selected.priority]?.dot)} />
                      {selected.priority}
                    </Badge>
                    <Badge variant="outline" className="text-xs">{TYPE_LABEL[selected.type] ?? selected.type}</Badge>
                  </div>

                  {/* Amount hero */}
                  <div className="rounded-xl border border-border bg-muted/20 px-5 py-4 text-center">
                    <p className="text-3xl font-bold text-foreground tabular-nums">{fmtAmt(selected.amount, selected.currency)}</p>
                    <p className="text-xs text-muted-foreground mt-1">{selected.currency} · {TYPE_LABEL[selected.type]}</p>
                  </div>

                  {/* Meta grid */}
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                    {[
                      { k: 'Request ID', v: selected.id },
                      { k: 'Run',        v: selected.runId },
                      { k: 'Requested by', v: selected.requestedBy },
                      { k: 'Submitted',  v: timeAgo(selected.requestedAt) },
                      { k: 'Exception',  v: selected.exceptionId },
                      { k: 'Due',        v: (() => { const d = dueInLabel(selected.dueDate); return d.overdue ? 'Overdue!' : `in ${d.label}`; })() },
                    ].map(({ k, v }) => (
                      <div key={k}>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{k}</p>
                        <p className="text-xs font-medium text-foreground mt-0.5 font-mono">{v}</p>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Justification */}
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1.5">Justification</p>
                    <div className="rounded-lg border border-border bg-muted/20 px-3 py-2.5 flex items-start gap-2">
                      <AvatarInitials name={selected.requestedBy} size="md" />
                      <p className="text-sm text-foreground leading-relaxed text-pretty">{selected.justification}</p>
                    </div>
                  </div>

                  {/* Delegate mode: reviewer selector */}
                  {dialogMode === 'delegate' && (
                    <div className="space-y-1.5">
                      <Label className="text-sm font-normal">Delegate to</Label>
                      <Select value={delegateTo} onValueChange={setDelegateTo}>
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="Select reviewer…" />
                        </SelectTrigger>
                        <SelectContent>
                          {REVIEWERS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Decision mode: note */}
                  {dialogMode === 'decide' && (
                    <div className="space-y-1.5">
                      <Label className="text-sm font-normal">
                        Decision note {<span className="text-destructive">*</span>} <span className="text-muted-foreground font-normal">(required to reject)</span>
                      </Label>
                      <Textarea placeholder="Add context, conditions or reason for your decision…"
                        value={note} onChange={e => setNote(e.target.value)}
                        className="h-20 resize-none text-sm" />
                    </div>
                  )}
                </div>
              )}
              <DialogFooter className="gap-2 pt-2">
                <Button variant="ghost" onClick={() => setSelected(null)} disabled={processing}>Cancel</Button>
                {dialogMode === 'delegate' ? (
                  <Button onClick={handleDelegate} disabled={processing || !delegateTo}>
                    {processing ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <Users className="w-3.5 h-3.5 mr-1.5" />}
                    Delegate
                  </Button>
                ) : (
                  <>
                    <Button variant="destructive" onClick={() => handleDecision('rejected')} disabled={processing}>
                      {processing ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <XCircle className="w-3.5 h-3.5 mr-1.5" />}
                      Reject
                    </Button>
                    <Button onClick={() => handleDecision('approved')} disabled={processing}>
                      {processing ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />}
                      Approve
                    </Button>
                  </>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </PageShell>
      )}
    </AppLayout>
  );
}
