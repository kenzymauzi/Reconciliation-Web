import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell,
  ComposedChart, Line, ReferenceLine,
} from 'recharts';

import { cn } from '@/lib/utils';
import { useWorkflows } from '@/hooks/useWorkflows';
import { useApprovals } from '@/hooks/useApprovals';
import { useMultipleChartData } from '@/hooks/useChartData';
import {
  PlusCircle, Play, Edit2, Copy, CheckCircle2, Clock, BarChart3,
  TrendingDown, TrendingUp, Search, AlertTriangle, Zap, ShieldCheck,
  Users, ArrowRight, Activity, Timer, Filter, Bell, Inbox,
} from 'lucide-react';
import { toast } from 'sonner';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtAmt = (n: number, cur = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, notation: 'compact', maximumFractionDigits: 1 }).format(n);

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return `${Math.floor(diff / 60_000)}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

const dueIn = (iso: string) => {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff < 0) return { label: 'Overdue', urgent: true };
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return { label: `${Math.floor(diff / 60_000)}m`, urgent: true };
  if (h < 4) return { label: `${h}h`, urgent: true };
  return { label: `${h}h`, urgent: false };
};

const TOOLTIP_STYLE = {
  contentStyle: { background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 },
  labelStyle:   { fontWeight: 600, color: 'hsl(var(--foreground))', marginBottom: 4 },
};

const EXEC_STATUS: Record<string, { label: string; cls: string; dot: string }> = {
  completed: { label: 'Completed', cls: 'border-[hsl(var(--success))]/30 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]',   dot: 'bg-[hsl(var(--success))]'      },
  pending:   { label: 'Pending',   cls: 'border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]', dot: 'bg-[hsl(var(--warning))]'    },
  rejected:  { label: 'Rejected',  cls: 'border-destructive/30 bg-destructive/10 text-destructive',                               dot: 'bg-destructive'               },
  escalated: { label: 'Escalated', cls: 'border-primary/30 bg-primary/10 text-primary',                                          dot: 'bg-primary'                   },
};

const PRIORITY_META: Record<string, { cls: string; dot: string }> = {
  critical: { cls: 'border-destructive/30 bg-destructive/10 text-destructive',                               dot: 'bg-destructive'            },
  high:     { cls: 'border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]', dot: 'bg-[hsl(var(--warning))]' },
  medium:   { cls: 'border-primary/30 bg-primary/10 text-primary',                                           dot: 'bg-primary'                },
  low:      { cls: 'border-border bg-muted/30 text-muted-foreground',                                        dot: 'bg-muted-foreground'       },
};

const APPROVAL_STATUS: Record<string, { cls: string }> = {
  pending:  { cls: 'border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]' },
  approved: { cls: 'border-[hsl(var(--success))]/30 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]' },
  rejected: { cls: 'border-destructive/30 bg-destructive/10 text-destructive'                                },
};

const TYPE_LABEL: Record<string, string> = {
  write_off: 'Write-off', manual_match: 'Manual Match',
  adjustment: 'Adjustment', escalate: 'Escalation',
};

const ACTION_COLORS = {
  write_off:    'hsl(var(--primary))',
  manual_match: '#14b8a6',
  adjustment:   '#7c3aed',
  escalate:     'hsl(var(--destructive))',
};

// ─── Derived KPIs ─────────────────────────────────────────────────────────────


// ─── Main page ────────────────────────────────────────────────────────────────

export default function WorkflowsPage() {
  const { data: mockWorkflowTemplates } = useWorkflows();
  const { data: mockApprovals }         = useApprovals();
  const { data: charts } = useMultipleChartData([
    'workflow_execution_feed','workflow_trigger_breakdown','workflow_resolution_trend',
    'workflow_approval_volume','workflow_stage_timing','workflow_inbox_items',
  ]);
  const workflowExecutionFeed  = (charts?.workflow_execution_feed    ?? []) as any[];
  const workflowTriggerBreakdown=(charts?.workflow_trigger_breakdown  ?? []) as any[];
  const workflowResolutionTrend = (charts?.workflow_resolution_trend  ?? []) as any[];
  const workflowApprovalVolume  = (charts?.workflow_approval_volume   ?? []) as any[];
  const workflowStageTiming     = (charts?.workflow_stage_timing      ?? []) as any[];
  const workflowInboxItems      = (charts?.workflow_inbox_items       ?? []) as any[];
  const activeTemplates  = mockWorkflowTemplates.filter((t: any) => t.active).length;
  const pendingApprovals = mockApprovals.filter((a: any) => a.status === 'pending').length;
  const criticalApprovals= mockApprovals.filter((a: any) => a.status === 'pending' && a.priority === 'critical').length;
  const totalCompleted   = workflowApprovalVolume.reduce((s: number, w: any) => s + (w.write_off||0) + (w.manual_match||0) + (w.adjustment||0) + (w.escalate||0), 0);
  const avgResolutionH   = +((workflowResolutionTrend.filter((d: any) => (d.avgHours||0) > 0).reduce((s: number, d: any) => s + d.avgHours, 0) / Math.max(workflowResolutionTrend.filter((d: any) => (d.avgHours||0) > 0).length, 1)).toFixed(1));
  const escalations30d   = workflowApprovalVolume.reduce((s: number, w: any) => s + (w.escalate||0), 0);
  const approvalRate     = Math.round((workflowExecutionFeed.filter((e: any) => e.status === 'completed').length / Math.max(workflowExecutionFeed.length, 1)) * 100);
  const [tab, setTab]         = useState('overview');
  const [search, setSearch]   = useState('');
  const [trendSlice, setTrend]= useState<'7d' | '30d'>('30d');

  const filteredTemplates = useMemo(() =>
    mockWorkflowTemplates.filter(t =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase())
    ), [search]);

  const resolutionData = useMemo(() =>
    workflowResolutionTrend.slice(trendSlice === '7d' ? -7 : -30), [trendSlice]);

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Workflow Hub"
          guideKey="workflows"
          description="Approval chains, execution monitoring, and resolution analytics"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <Button asChild size="sm" className="h-8">
              <Link to="/workflows/create">
                <PlusCircle className="w-4 h-4 mr-1.5" />Create Workflow
              </Link>
            </Button>
          }
        >
          <div className="space-y-5">

            {/* ── KPI Row ──────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">

              <Card className="h-full bg-primary/5 border-primary/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Play className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{activeTemplates}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Active Workflows</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-muted-foreground">
                    <span>{mockWorkflowTemplates.length} total templates</span>
                  </div>
                </CardContent>
              </Card>

              <Card className={cn('h-full', pendingApprovals > 0 ? 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20' : '')}>
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--warning))]/15 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-[hsl(var(--warning))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{pendingApprovals}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Pending Approvals</p>
                  {criticalApprovals > 0 && (
                    <div className="flex items-center gap-1 text-xs mt-1.5 text-destructive">
                      <AlertTriangle className="w-3 h-3" />{criticalApprovals} critical
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="h-full bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--success))]/15 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-[hsl(var(--success))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{totalCompleted}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Completed (8 weeks)</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--success))]">
                    <TrendingUp className="w-3 h-3" /><span>+11% vs prior period</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-muted/40 flex items-center justify-center">
                    <Timer className="w-4 h-4 text-foreground" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{avgResolutionH}h</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Avg Resolution Time</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-[hsl(var(--success))]">
                    <TrendingDown className="w-3 h-3" /><span>−0.8h vs last month</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-destructive" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{escalations30d}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Escalations (8 wks)</p>
                  <div className="flex items-center gap-1 text-xs mt-1.5 text-destructive">
                    <TrendingUp className="w-3 h-3" /><span>+2 vs prior period</span>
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

            {/* ── Tabs ─────────────────────────────────────────────────── */}
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="bg-muted/30 border border-border h-9">
                <TabsTrigger value="overview"   className="text-xs">Overview</TabsTrigger>
                <TabsTrigger value="templates"  className="text-xs">Templates</TabsTrigger>
                <TabsTrigger value="analytics"  className="text-xs">Analytics</TabsTrigger>
                <TabsTrigger value="inbox"      className="text-xs flex items-center gap-1.5">
                  Inbox
                  {workflowInboxItems.length > 0 && (
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                      {workflowInboxItems.length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="approvals"  className="text-xs flex items-center gap-1.5">
                  Approvals
                  {pendingApprovals > 0 && (
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[hsl(var(--warning))] text-[9px] font-bold text-white">
                      {pendingApprovals}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>

              {/* ── OVERVIEW ───────────────────────────────────────────── */}
              <TabsContent value="overview" className="mt-5 space-y-4">
                <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">

                  {/* Execution feed */}
                  <Card className="xl:col-span-3 h-full">
                    <CardHeader className="pb-0 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <Activity className="w-4 h-4 text-primary shrink-0" />
                        Recent Workflow Executions
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0 mt-3">
                      <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-max">
                          <thead>
                            <tr className="border-y border-border bg-muted/30">
                              {['Workflow', 'Type', 'Amount', 'Stage', 'Status', 'Triggered'].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {workflowExecutionFeed.map(ex => {
                              const st = EXEC_STATUS[ex.status];
                              return (
                                <tr key={ex.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <p className="text-xs font-medium text-foreground truncate max-w-[200px]">{ex.workflowName}</p>
                                    <p className="text-[10px] text-muted-foreground">{ex.triggeredBy}</p>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <span className="text-[10px] font-medium text-muted-foreground">{TYPE_LABEL[ex.type] ?? ex.type}</span>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap text-xs font-semibold tabular-nums text-foreground">
                                    {ex.amount ? fmtAmt(ex.amount, ex.currency) : '—'}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <div className="flex items-center gap-1.5">
                                      {Array.from({ length: ex.totalStages }).map((_, i) => (
                                        <span key={i} className={cn(
                                          'w-4 h-1.5 rounded-full',
                                          i < ex.currentStage
                                            ? ex.status === 'rejected' ? 'bg-destructive' : 'bg-primary'
                                            : 'bg-muted'
                                        )} />
                                      ))}
                                      <span className="text-[10px] text-muted-foreground ml-0.5">{ex.currentStage}/{ex.totalStages}</span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <Badge variant="outline" className={cn('text-[10px]', st.cls)}>
                                      <span className={cn('w-1.5 h-1.5 rounded-full mr-1 inline-block shrink-0', st.dot)} />
                                      {st.label}
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap text-[10px] text-muted-foreground">
                                    {timeAgo(ex.triggeredAt)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Right column: trigger breakdown + workflow health */}
                  <div className="xl:col-span-2 flex flex-col gap-4">

                    {/* Trigger breakdown donut */}
                    <Card className="h-full">
                      <CardHeader className="pb-2 pt-4 px-5">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Zap className="w-4 h-4 text-primary shrink-0" />
                          Trigger Breakdown
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-4 pb-4">
                        <div className="flex items-center gap-4">
                          <div className="w-full min-w-0 overflow-hidden shrink-0" style={{ width: 110, height: 110 }}>
                            <ResponsiveContainer width={110} height={110}>
                              <PieChart>
                                <Pie data={workflowTriggerBreakdown} dataKey="count" cx="50%" cy="50%"
                                  innerRadius={32} outerRadius={50} paddingAngle={2}>
                                  {workflowTriggerBreakdown.map((d, i) => (
                                    <Cell key={i} fill={d.color} />
                                  ))}
                                </Pie>
                                <Tooltip
                                  formatter={(v: number) => [v, 'Count']}
                                  contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 11 }}
                                />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                          <div className="flex-1 min-w-0 space-y-2">
                            {workflowTriggerBreakdown.map(d => {
                              const total = workflowTriggerBreakdown.reduce((s, x) => s + x.count, 0);
                              const pct   = Math.round((d.count / total) * 100);
                              return (
                                <div key={d.trigger} className="space-y-0.5">
                                  <div className="flex items-center justify-between gap-1">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: d.color }} />
                                      <span className="text-[10px] text-muted-foreground truncate">{d.trigger}</span>
                                    </div>
                                    <span className="text-[10px] font-semibold text-foreground tabular-nums shrink-0">{d.count}</span>
                                  </div>
                                  <div className="h-1 rounded-full bg-muted overflow-hidden">
                                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: d.color }} />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Workflow health grid */}
                    <Card className="h-full">
                      <CardHeader className="pb-2 pt-4 px-5">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                          Workflow Health
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-4 pb-4 space-y-2">
                        {mockWorkflowTemplates.map(t => (
                          <div key={t.id} className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={cn('w-2 h-2 rounded-full shrink-0', t.active ? 'bg-[hsl(var(--success))]' : 'bg-muted-foreground')} />
                              <span className="text-xs text-foreground truncate">{t.name}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10px] text-muted-foreground tabular-nums">{t.usageCount} runs</span>
                              <Badge variant="outline" className={cn('text-[9px] h-4 px-1.5',
                                t.active
                                  ? 'border-[hsl(var(--success))]/30 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]'
                                  : 'border-border text-muted-foreground'
                              )}>
                                {t.active ? 'Active' : 'Inactive'}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </TabsContent>

              {/* ── TEMPLATES ──────────────────────────────────────────── */}
              <TabsContent value="templates" className="mt-5 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Search workflows…"
                      className="pl-8 h-8 text-sm"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Filter className="w-3.5 h-3.5" />
                    {filteredTemplates.length} of {mockWorkflowTemplates.length} templates
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredTemplates.map(t => (
                    <Card key={t.id} className="h-full flex flex-col">
                      <CardHeader className="pb-2 pt-4 px-5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <CardTitle className="text-sm font-semibold text-balance">{t.name}</CardTitle>
                            <p className="text-xs text-muted-foreground mt-1 text-pretty">{t.description}</p>
                          </div>
                          <Badge variant="outline" className={cn('text-[10px] shrink-0', t.active
                            ? 'border-[hsl(var(--success))]/30 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]'
                            : 'border-border text-muted-foreground')}>
                            {t.active ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="flex-1 flex flex-col gap-3 px-5 pb-4">

                        {/* Stats row */}
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { label: 'Usage',   value: String(t.usageCount) },
                            { label: 'Stages',  value: String(t.stages)     },
                            { label: 'Trigger', value: t.triggerType.replace('_', ' ') },
                          ].map(({ label, value }) => (
                            <div key={label} className="rounded-lg border border-border/50 bg-muted/10 px-2 py-1.5 text-center">
                              <p className="text-xs font-semibold text-foreground tabular-nums capitalize truncate">{value}</p>
                              <p className="text-[9px] text-muted-foreground mt-0.5">{label}</p>
                            </div>
                          ))}
                        </div>

                        {/* Stage pipeline visualisation */}
                        <div className="space-y-1.5">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold">Approval Chain</p>
                          <div className="flex items-center gap-1 flex-wrap">
                            {t.approvers.map((ap, i) => (
                              <div key={i} className="flex items-center gap-1">
                                <span className="text-[10px] bg-primary/10 text-primary border border-primary/20 rounded-full px-2 py-0.5 font-medium">{ap}</span>
                                {i < t.approvers.length - 1 && <ArrowRight className="w-2.5 h-2.5 text-muted-foreground shrink-0" />}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Last triggered */}
                        {t.lastTriggered && (
                          <p className="text-[10px] text-muted-foreground">
                            Last triggered: <span className="font-medium text-foreground">{timeAgo(t.lastTriggered)}</span>
                          </p>
                        )}

                        <div className="flex gap-2 mt-auto pt-1">
                          <Button variant="secondary" size="sm" className="h-7 text-xs flex-1"
                            onClick={() => toast.info('Edit workflow')}>
                            <Edit2 className="w-3 h-3 mr-1" />Edit
                          </Button>
                          <Button variant="ghost" size="sm" className="h-7 text-xs border border-border/50"
                            onClick={() => toast.success('Workflow cloned')}>
                            <Copy className="w-3 h-3 mr-1" />Clone
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              {/* ── ANALYTICS ──────────────────────────────────────────── */}
              <TabsContent value="analytics" className="mt-5 space-y-4">

                {/* Mini KPI strip */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Avg Resolution',  value: `${avgResolutionH}h`, sub: 'All workflows',    icon: Timer        },
                    { label: 'Approval Rate',   value: `${approvalRate}%`,   sub: 'Last 8 weeks',    icon: CheckCircle2 },
                    { label: 'Escalations',     value: escalations30d,       sub: 'Last 8 weeks',    icon: AlertTriangle },
                    { label: 'SLA Breaches',    value: 3,                    sub: 'Last 30 days',    icon: ShieldCheck  },
                  ].map(c => (
                    <Card key={c.label} className="h-full">
                      <CardContent className="p-4 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <c.icon className="w-4 h-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-lg font-bold text-foreground tabular-nums">{c.value}</p>
                          <p className="text-[10px] text-muted-foreground truncate">{c.label}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Resolution trend + Approval volume */}
                <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">

                  <Card className="xl:col-span-3 h-full">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Timer className="w-4 h-4 text-primary shrink-0" />
                          Resolution Time Trend
                        </CardTitle>
                        <div className="flex gap-1">
                          {(['7d', '30d'] as const).map(v => (
                            <button key={v} onClick={() => setTrend(v)}
                              className={cn('text-[10px] font-medium px-2 py-0.5 rounded border transition-colors',
                                trendSlice === v ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-muted/20 border-border/50 text-muted-foreground'
                              )}>{v}</button>
                          ))}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="px-2 pb-4">
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={200}>
                          <ComposedChart data={resolutionData} margin={{ top: 4, right: 8, left: -15, bottom: 0 }}>
                            <defs>
                              <linearGradient id="resGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}   />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis
                              dataKey="date"
                              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                              axisLine={false} tickLine={false}
                              interval={trendSlice === '7d' ? 0 : 4}
                            />
                            <YAxis
                              yAxisId="left"
                              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                              axisLine={false} tickLine={false}
                              tickFormatter={v => `${v}h`}
                            />
                            <YAxis
                              yAxisId="right"
                              orientation="right"
                              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                              axisLine={false} tickLine={false}
                              width={28}
                            />
                            <Tooltip {...TOOLTIP_STYLE}
                              formatter={(v: number, name: string) =>
                                name === 'avgHours' ? [`${v}h`, 'Avg Resolution'] :
                                name === 'volume'   ? [v, 'Workflows']            : [v, name]
                              }
                            />
                            <ReferenceLine yAxisId="left" y={6}
                              stroke="hsl(var(--destructive))"
                              strokeDasharray="5 3" strokeWidth={1.5}
                              label={{ value: 'SLA 6h', fill: 'hsl(var(--destructive))', fontSize: 10, position: 'insideTopRight' }}
                            />
                            <Area yAxisId="left" type="monotone" dataKey="avgHours" name="avgHours"
                              stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#resGrad)" dot={false} />
                            <Bar yAxisId="right" dataKey="volume" name="volume"
                              fill="hsl(var(--primary))" opacity={0.2} radius={[2, 2, 0, 0]} barSize={6} />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Stage timing horizontal bar */}
                  <Card className="xl:col-span-2 h-full">
                    <CardHeader className="pb-2 pt-4 px-5">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-primary shrink-0" />
                        Avg Stage Duration (hours)
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 pb-4">
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={200}>
                          <BarChart data={workflowStageTiming} layout="vertical"
                            margin={{ top: 0, right: 40, left: -4, bottom: 0 }} barSize={10} barCategoryGap="30%">
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                            <XAxis type="number" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                              axisLine={false} tickLine={false} tickFormatter={v => `${v}h`} />
                            <YAxis type="category" dataKey="workflow" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                              axisLine={false} tickLine={false} width={68} />
                            <Tooltip {...TOOLTIP_STYLE}
                              formatter={(v: number, name: string) => [`${v}h`, name === 'stage1' ? 'Stage 1' : name === 'stage2' ? 'Stage 2' : 'Stage 3']}
                            />
                            <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <Bar dataKey="stage1" name="Stage 1" stackId="a" fill="hsl(var(--primary))"    radius={[0, 0, 0, 0]} />
                            <Bar dataKey="stage2" name="Stage 2" stackId="a" fill="#7c3aed"                radius={[0, 0, 0, 0]} />
                            <Bar dataKey="stage3" name="Stage 3" stackId="a" fill="#0891b2"                radius={[0, 4, 4, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Approval volume by type */}
                <Card>
                  <CardHeader className="pb-2 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Activity className="w-4 h-4 text-primary shrink-0" />
                      Approval Volume by Action Type — Last 8 Weeks
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-2 pb-4">
                    <div className="w-full min-w-0 overflow-hidden">
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={workflowApprovalVolume} margin={{ top: 0, right: 8, left: -15, bottom: 0 }} barSize={12} barCategoryGap="30%">
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="week" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                          <Tooltip {...TOOLTIP_STYLE} />
                          <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                          <Bar dataKey="write_off"    name="Write-off"    fill={ACTION_COLORS.write_off}    radius={[2, 2, 0, 0]} />
                          <Bar dataKey="manual_match" name="Manual Match" fill={ACTION_COLORS.manual_match} radius={[2, 2, 0, 0]} />
                          <Bar dataKey="adjustment"   name="Adjustment"   fill={ACTION_COLORS.adjustment}   radius={[2, 2, 0, 0]} />
                          <Bar dataKey="escalate"     name="Escalation"   fill={ACTION_COLORS.escalate}     radius={[2, 2, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ── INBOX ──────────────────────────────────────────────── */}
              <TabsContent value="inbox" className="mt-5">
                <Card>
                  <CardHeader className="pb-0 pt-4 px-5">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Inbox className="w-4 h-4 text-primary shrink-0" />
                      Tasks Awaiting Your Action
                      <Badge variant="secondary" className="text-[10px]">{workflowInboxItems.length}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 mt-4 space-y-0">
                    {workflowInboxItems.map((item, i) => {
                      const pri  = PRIORITY_META[item.priority];
                      const due  = dueIn(item.dueDate);
                      return (
                        <div key={item.id}>
                          <div className="py-3 flex items-start gap-3">
                            <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5',
                              item.priority === 'critical' ? 'bg-destructive/10' : 'bg-[hsl(var(--warning))]/10')}>
                              <Bell className={cn('w-3.5 h-3.5', item.priority === 'critical' ? 'text-destructive' : 'text-[hsl(var(--warning))]')} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                                  <p className="text-xs text-muted-foreground mt-0.5">{item.workflowName} · Stage {item.stage}/{item.totalStages}</p>
                                  <p className="text-[10px] text-muted-foreground mt-0.5">Requested by <span className="text-foreground font-medium">{item.requestedBy}</span> · {timeAgo(item.requestedAt)}</p>
                                </div>
                                <div className="flex flex-col items-end gap-1.5 shrink-0">
                                  <Badge variant="outline" className={cn('text-[9px] h-4 px-1.5', pri.cls)}>
                                    <span className={cn('w-1.5 h-1.5 rounded-full mr-1 inline-block', pri.dot)} />
                                    {item.priority}
                                  </Badge>
                                  <span className={cn('text-[10px] font-medium', due.urgent ? 'text-destructive' : 'text-muted-foreground')}>
                                    Due in {due.label}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 mt-2">
                                <Button variant="default" size="sm" className="h-7 text-xs"
                                  onClick={() => toast.success(`Approved: ${item.title}`)}>
                                  <CheckCircle2 className="w-3 h-3 mr-1" />Approve
                                </Button>
                                <Button variant="ghost" size="sm" className="h-7 text-xs border border-border/50"
                                  onClick={() => toast.error(`Rejected: ${item.title}`)}>
                                  Reject
                                </Button>
                                <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground"
                                  onClick={() => toast.info('Delegated')}>
                                  Delegate
                                </Button>
                              </div>
                            </div>
                          </div>
                          {i < workflowInboxItems.length - 1 && <Separator />}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ── APPROVALS ──────────────────────────────────────────── */}
              <TabsContent value="approvals" className="mt-5">
                <Card>
                  <CardHeader className="pb-0 pt-4 px-5">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <Users className="w-4 h-4 text-primary shrink-0" />
                        Approval Queue
                        <Badge variant="secondary" className="text-[10px]">{mockApprovals.length}</Badge>
                      </CardTitle>
                      <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" asChild>
                        <Link to="/approvals"><ExternalLink className="w-3 h-3 mr-1" />Full View</Link>
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0 mt-3">
                    <div className="w-full overflow-x-auto">
                      <table className="w-full min-w-max">
                        <thead>
                          <tr className="border-y border-border bg-muted/30">
                            {['Request', 'Type', 'Amount', 'Requested By', 'Priority', 'Status', 'Due', 'Actions'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {mockApprovals.map(ap => {
                            const pri  = PRIORITY_META[ap.priority];
                            const stat = APPROVAL_STATUS[ap.status];
                            const due  = dueIn(ap.dueDate);
                            return (
                              <tr key={ap.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <p className="text-xs font-medium text-foreground truncate max-w-[200px]">{ap.justification}</p>
                                  <p className="text-[10px] text-muted-foreground font-mono">{ap.id}</p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{TYPE_LABEL[ap.type] ?? ap.type}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className="text-sm font-bold tabular-nums text-foreground">{fmtAmt(ap.amount, ap.currency)}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">{ap.requestedBy}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant="outline" className={cn('text-[10px]', pri.cls)}>
                                    <span className={cn('w-1.5 h-1.5 rounded-full mr-1 inline-block shrink-0', pri.dot)} />
                                    {ap.priority}
                                  </Badge>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <Badge variant="outline" className={cn('text-[10px]', stat.cls)}>{ap.status}</Badge>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-xs', due.urgent ? 'text-destructive font-medium' : 'text-muted-foreground')}>
                                    {due.label}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {ap.status === 'pending' ? (
                                    <div className="flex gap-1">
                                      <Button variant="default" size="sm" className="h-7 text-xs"
                                        onClick={() => toast.success(`Approved ${ap.id}`)}>Approve</Button>
                                      <Button variant="ghost" size="sm" className="h-7 text-xs border border-border/50"
                                        onClick={() => toast.error(`Rejected ${ap.id}`)}>Reject</Button>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-muted-foreground">—</span>
                                  )}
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
            </Tabs>
          </div>
        </PageShell>
      )}
    </AppLayout>
  );
}

// Tiny inline icon for approvals full view link (avoids extra import)
function ExternalLink({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round"
        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
    </svg>
  );
}
