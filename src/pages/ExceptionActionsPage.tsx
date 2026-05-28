import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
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

import { cn } from '@/lib/utils';
import { useExceptionActions } from '@/hooks/useExceptions';
import { useExceptions } from '@/hooks/useExceptions';
import {
  PlusCircle, Loader2, CheckCircle2, XCircle, Clock, AlertTriangle,
  TrendingDown, GitMerge, ArrowUpRight, RotateCcw, Search,
  User, DollarSign, FileText, ChevronRight, Circle, Filter,
  CalendarClock, ShieldCheck, Building2, Briefcase, UserCheck,
  AlertCircle, Info,
} from 'lucide-react';
import { toast } from 'sonner';

// ─── Types ────────────────────────────────────────────────────────────────────

type StageStatus = 'completed' | 'active' | 'pending' | 'rejected' | 'skipped';

interface ApprovalStage {
  stage: number;
  title: string;
  role: string;
  assignee: string;
  assigneeTitle: string;
  status: StageStatus;
  completedAt?: string;
  note?: string;
  dueBy?: string;
  avatarInitials: string;
}

interface RichAction {
  id: string;
  exceptionId: string;
  exceptionTitle: string;
  exceptionSeverity: string;
  runId: string;
  type: string;
  status: string;
  requestedBy: string;
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  amount: number;
  currency: string;
  justification: string;
  notes?: string;
  urgency: 'normal' | 'high' | 'critical';
  stages: ApprovalStage[];
  slaDeadline: string;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const TYPE_CFG: Record<string, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  write_off:    { label: 'Write-off',     icon: TrendingDown, color: 'text-destructive',                  bg: 'bg-destructive/10'  },
  adjustment:   { label: 'Adjustment',    icon: RotateCcw,    color: 'text-[hsl(var(--warning))]',        bg: 'bg-amber-400/10'    },
  manual_match: { label: 'Manual Match',  icon: GitMerge,     color: 'text-primary',                      bg: 'bg-primary/10'      },
  escalate:     { label: 'Escalate',      icon: ArrowUpRight, color: 'text-orange-400',                   bg: 'bg-orange-400/10'   },
  reverse:      { label: 'Reverse',       icon: RotateCcw,    color: 'text-[hsl(var(--success))]',        bg: 'bg-emerald-400/10'  },
};

const STATUS_CFG: Record<string, { label: string; color: string; bg: string }> = {
  pending:  { label: 'Pending',  color: 'text-[hsl(var(--warning))]', bg: 'bg-amber-400/10'   },
  approved: { label: 'Approved', color: 'text-[hsl(var(--success))]', bg: 'bg-emerald-400/10' },
  rejected: { label: 'Rejected', color: 'text-destructive',           bg: 'bg-destructive/10'  },
};

const SEVERITY_CFG: Record<string, { color: string; dot: string }> = {
  critical: { color: 'text-destructive',              dot: 'bg-destructive'  },
  high:     { color: 'text-orange-400',               dot: 'bg-orange-400'   },
  medium:   { color: 'text-[hsl(var(--warning))]',    dot: 'bg-amber-400'    },
  low:      { color: 'text-muted-foreground',          dot: 'bg-muted-foreground' },
};

const URGENCY_CFG: Record<string, { label: string; color: string }> = {
  critical: { label: 'Critical', color: 'text-destructive'         },
  high:     { label: 'High',     color: 'text-orange-400'          },
  normal:   { label: 'Normal',   color: 'text-muted-foreground'    },
};

const STAGE_ROLE_ICONS: Record<string, React.ElementType> = {
  'Analyst':         UserCheck,
  'Risk Officer':    ShieldCheck,
  'CFO':             Building2,
  'Operations Head': Briefcase,
  'Management':      Briefcase,
  'Senior Management': Building2,
};

// ─── Rich mock data (local enrichment) ───────────────────────────────────────

const RICH_ACTIONS: RichAction[] = [
  {
    id: 'act-001', exceptionId: 'exc-001',
    exceptionTitle: 'Amount Discrepancy — HSBC Wire',
    exceptionSeverity: 'high',
    runId: 'run-001', type: 'write_off', status: 'pending',
    requestedBy: 'Bob Martinez', requestedAt: '2026-05-23T08:00:00Z',
    amount: 2150, currency: 'USD', urgency: 'high',
    justification: 'Confirmed correspondent bank charge per SWIFT notice. HSBC confirmed via MT199 that the $2,150 difference is a standard correspondent fee deducted at source.',
    slaDeadline: '2026-05-23T17:00:00Z',
    stages: [
      {
        stage: 1, title: 'Submission', role: 'Analyst', assignee: 'Bob Martinez',
        assigneeTitle: 'Reconciliation Analyst', status: 'completed',
        completedAt: '2026-05-23T08:00:00Z', avatarInitials: 'BM',
        note: 'Write-off request submitted. SWIFT MT199 confirmation attached.',
      },
      {
        stage: 2, title: 'Risk Review', role: 'Risk Officer', assignee: 'Carol Singh',
        assigneeTitle: 'Senior Risk Officer', status: 'active',
        dueBy: '2026-05-23T14:00:00Z', avatarInitials: 'CS',
      },
      {
        stage: 3, title: 'CFO Sign-off', role: 'CFO', assignee: 'Frank Miller',
        assigneeTitle: 'Chief Financial Officer', status: 'pending',
        dueBy: '2026-05-23T17:00:00Z', avatarInitials: 'FM',
      },
    ],
  },
  {
    id: 'act-002', exceptionId: 'exc-004',
    exceptionTitle: 'CHF Reference Mismatch',
    exceptionSeverity: 'low',
    runId: 'run-005', type: 'manual_match', status: 'approved',
    requestedBy: 'Bob Martinez', requestedAt: '2026-05-22T11:00:00Z',
    reviewedBy: 'Carol Singh', reviewedAt: '2026-05-22T12:30:00Z',
    amount: 4500, currency: 'CHF', urgency: 'normal',
    justification: 'Reference format standardized. Transactions confirmed same.',
    notes: 'Approved. Update reference mapping rules to prevent recurrence.',
    slaDeadline: '2026-05-22T17:00:00Z',
    stages: [
      {
        stage: 1, title: 'Analyst Review', role: 'Analyst', assignee: 'Carol Singh',
        assigneeTitle: 'Senior Risk Officer', status: 'completed',
        completedAt: '2026-05-22T12:30:00Z', avatarInitials: 'CS',
        note: 'Approved. Update reference mapping rules to prevent recurrence.',
      },
    ],
  },
  {
    id: 'act-003', exceptionId: 'exc-006',
    exceptionTitle: 'GBP Value Date Difference',
    exceptionSeverity: 'low',
    runId: 'run-003', type: 'adjustment', status: 'approved',
    requestedBy: 'Carol Singh', requestedAt: '2026-05-22T15:00:00Z',
    reviewedBy: 'Eva Kowalski', reviewedAt: '2026-05-22T15:45:00Z',
    amount: 1200, currency: 'GBP', urgency: 'normal',
    justification: 'Value date difference due to UK bank holiday. Standard adjustment posting.',
    slaDeadline: '2026-05-22T20:00:00Z',
    stages: [
      {
        stage: 1, title: 'Submission', role: 'Analyst', assignee: 'Carol Singh',
        assigneeTitle: 'Reconciliation Analyst', status: 'completed',
        completedAt: '2026-05-22T15:00:00Z', avatarInitials: 'CS',
        note: 'Adjustment required for UK bank holiday value date offset.',
      },
      {
        stage: 2, title: 'Risk Review', role: 'Risk Officer', assignee: 'Eva Kowalski',
        assigneeTitle: 'Risk Officer', status: 'completed',
        completedAt: '2026-05-22T15:45:00Z', avatarInitials: 'EK',
        note: 'Standard holiday adjustment. Approved.',
      },
    ],
  },
  {
    id: 'act-004', exceptionId: 'exc-005',
    exceptionTitle: 'Duplicate Nostro Entry',
    exceptionSeverity: 'critical',
    runId: 'run-008', type: 'escalate', status: 'pending',
    requestedBy: 'Grace Thompson', requestedAt: '2026-05-23T06:00:00Z',
    amount: 450000, currency: 'EUR', urgency: 'critical',
    justification: 'Duplicate entry confirmed. EUR 450,000 appears twice in ECB Nostro statement. Escalating to senior management for immediate investigation and hold.',
    slaDeadline: '2026-05-23T12:00:00Z',
    stages: [
      {
        stage: 1, title: 'Submission', role: 'Analyst', assignee: 'Grace Thompson',
        assigneeTitle: 'Nostro Specialist', status: 'completed',
        completedAt: '2026-05-23T06:00:00Z', avatarInitials: 'GT',
        note: 'Duplicate posting confirmed. SLA critical — escalating immediately.',
      },
      {
        stage: 2, title: 'Senior Management', role: 'Senior Management', assignee: 'Henry Park',
        assigneeTitle: 'Head of Treasury Operations', status: 'active',
        dueBy: '2026-05-23T12:00:00Z', avatarInitials: 'HP',
      },
    ],
  },
  {
    id: 'act-005', exceptionId: 'exc-003',
    exceptionTitle: 'TARGET2 Missing Counterpart',
    exceptionSeverity: 'medium',
    runId: 'run-002', type: 'reverse', status: 'rejected',
    requestedBy: 'Dan Okafor', requestedAt: '2026-05-22T09:00:00Z',
    reviewedBy: 'Eva Kowalski', reviewedAt: '2026-05-22T11:20:00Z',
    amount: 14200, currency: 'EUR', urgency: 'high',
    justification: 'Requesting reversal of EUR 14,200 TARGET2 debit — no corresponding nostro credit found after 48h.',
    notes: 'Rejected — T+2 settlement window not yet elapsed. Resubmit after 2026-05-25.',
    slaDeadline: '2026-05-22T17:00:00Z',
    stages: [
      {
        stage: 1, title: 'Submission', role: 'Analyst', assignee: 'Dan Okafor',
        assigneeTitle: 'Reconciliation Analyst', status: 'completed',
        completedAt: '2026-05-22T09:00:00Z', avatarInitials: 'DO',
        note: 'Reversal request for unmatched TARGET2 debit.',
      },
      {
        stage: 2, title: 'Risk Review', role: 'Risk Officer', assignee: 'Eva Kowalski',
        assigneeTitle: 'Risk Officer', status: 'rejected',
        completedAt: '2026-05-22T11:20:00Z', avatarInitials: 'EK',
        note: 'Rejected — T+2 settlement window not yet elapsed. Resubmit after 2026-05-25.',
      },
      {
        stage: 3, title: 'Operations Head', role: 'Operations Head', assignee: 'Alice Chen',
        assigneeTitle: 'Head of Operations', status: 'skipped', avatarInitials: 'AC',
      },
    ],
  },
  {
    id: 'act-006', exceptionId: 'exc-002',
    exceptionTitle: 'Unmatched FX Settlement',
    exceptionSeverity: 'critical',
    runId: 'run-001', type: 'adjustment', status: 'pending',
    requestedBy: 'Dan Okafor', requestedAt: '2026-05-23T09:30:00Z',
    amount: 8200, currency: 'USD', urgency: 'critical',
    justification: 'FX settlement PMT20260523003 has no nostro match after 24h. Requesting corrective adjustment to clear the suspense entry pending counterparty confirmation.',
    slaDeadline: '2026-05-23T15:00:00Z',
    stages: [
      {
        stage: 1, title: 'Submission', role: 'Analyst', assignee: 'Dan Okafor',
        assigneeTitle: 'FX Reconciliation Analyst', status: 'completed',
        completedAt: '2026-05-23T09:30:00Z', avatarInitials: 'DO',
        note: 'Adjustment request for unmatched FX settlement in suspense.',
      },
      {
        stage: 2, title: 'Risk Review', role: 'Risk Officer', assignee: 'Carol Singh',
        assigneeTitle: 'Senior Risk Officer', status: 'active',
        dueBy: '2026-05-23T13:00:00Z', avatarInitials: 'CS',
      },
    ],
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getSlaState(deadline: string, status: string): { overdue: boolean; label: string; color: string } {
  if (status !== 'pending') return { overdue: false, label: '', color: '' };
  const msLeft = new Date(deadline).getTime() - Date.now();
  const hLeft = Math.floor(msLeft / 3_600_000);
  const mLeft = Math.floor((msLeft % 3_600_000) / 60_000);
  if (msLeft < 0)   return { overdue: true,  label: `${Math.abs(hLeft)}h overdue`, color: 'text-destructive'         };
  if (hLeft < 2)    return { overdue: false,  label: `${hLeft}h ${mLeft}m left`,   color: 'text-destructive'         };
  if (hLeft < 6)    return { overdue: false,  label: `${hLeft}h left`,             color: 'text-[hsl(var(--warning))]' };
  return               { overdue: false,  label: `${hLeft}h left`,             color: 'text-muted-foreground'    };
}

function stagesComplete(stages: ApprovalStage[]) {
  return stages.filter(s => s.status === 'completed').length;
}

function Avatar({ initials, size = 'md' }: { initials: string; size?: 'sm' | 'md' }) {
  return (
    <div className={cn(
      'rounded-full bg-primary/15 text-primary font-semibold flex items-center justify-center shrink-0',
      size === 'sm' ? 'w-6 h-6 text-[9px]' : 'w-8 h-8 text-xs',
    )}>
      {initials}
    </div>
  );
}

// ─── Approval Timeline Dialog ─────────────────────────────────────────────────

function ApprovalTimelineDialog({
  action, onClose, onReview,
}: {
  action: RichAction | null;
  onClose: () => void;
  onReview: (a: RichAction) => void;
}) {
  if (!action) return null;

  const tc  = TYPE_CFG[action.type]    ?? TYPE_CFG.manual_match;
  const sc  = STATUS_CFG[action.status] ?? STATUS_CFG.pending;
  const sev = SEVERITY_CFG[action.exceptionSeverity] ?? SEVERITY_CFG.low;
  const sla = getSlaState(action.slaDeadline, action.status);
  const TypeIcon = tc.icon;

  const completed  = stagesComplete(action.stages);
  const total      = action.stages.filter(s => s.status !== 'skipped').length;
  const pct        = total > 0 ? Math.round((completed / total) * 100) : 0;
  const activeStage = action.stages.find(s => s.status === 'active');

  return (
    <Dialog open={!!action} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance flex items-center gap-2">
            <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center shrink-0', tc.bg)}>
              <TypeIcon className={cn('w-3.5 h-3.5', tc.color)} />
            </div>
            Approval Timeline — {tc.label}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-1">

          {/* ── Exception + status strip ── */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 bg-muted/30 border border-border rounded-xl p-3 space-y-2">
              <div className="flex items-start gap-2">
                <span className={cn('w-2 h-2 rounded-full mt-1.5 shrink-0', sev.dot)} />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground text-balance">{action.exceptionTitle}</p>
                  <p className="text-[11px] text-muted-foreground font-mono">{action.exceptionId}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <span className="flex gap-1.5"><DollarSign className="w-3 h-3 text-muted-foreground mt-0.5" /><span className="font-semibold">{action.currency} {action.amount.toLocaleString()}</span></span>
                <span className="flex gap-1.5"><User className="w-3 h-3 text-muted-foreground mt-0.5" /><span className="text-muted-foreground">{action.requestedBy}</span></span>
                <span className="flex gap-1.5"><CalendarClock className="w-3 h-3 text-muted-foreground mt-0.5" /><span className="text-muted-foreground">{new Date(action.requestedAt).toLocaleDateString()}</span></span>
                {sla.label && (
                  <span className={cn('flex gap-1.5', sla.color)}>
                    <Clock className="w-3 h-3 mt-0.5" />
                    <span className="font-medium">{sla.label}</span>
                    {sla.overdue && <AlertTriangle className="w-3 h-3" />}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 md:w-40 shrink-0">
              <div className={cn('rounded-xl border px-3 py-2.5 text-center flex-1 flex flex-col items-center justify-center', sc.bg)}>
                <p className="text-[10px] text-muted-foreground mb-0.5">Overall Status</p>
                <p className={cn('text-sm font-bold', sc.color)}>{sc.label}</p>
              </div>
              <div className="rounded-xl border border-border px-3 py-2.5 text-center bg-muted/20">
                <p className="text-[10px] text-muted-foreground mb-0.5">Progress</p>
                <p className="text-sm font-bold">{completed}/{total} stages</p>
              </div>
            </div>
          </div>

          {/* ── Progress bar ── */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Workflow progress</span>
              <span className={cn('font-semibold', pct === 100 ? 'text-[hsl(var(--success))]' : 'text-foreground')}>{pct}%</span>
            </div>
            <Progress value={pct} className="h-2" />
            {activeStage && (
              <p className="text-[11px] text-muted-foreground">
                Currently with <span className="font-medium text-foreground">{activeStage.assignee}</span> · {activeStage.role}
              </p>
            )}
          </div>

          <Separator />

          {/* ── Stage-by-stage timeline ── */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-4">Approval Stages</p>
            <div className="relative">
              {/* Vertical connector line */}
              <div className="absolute left-[15px] top-4 bottom-4 w-0.5 bg-border" />

              <div className="space-y-0">
                {action.stages.map((stage, idx) => {
                  const isLast = idx === action.stages.length - 1;
                  const RoleIcon = STAGE_ROLE_ICONS[stage.role] ?? User;

                  // Node style per status
                  const nodeClass = cn('w-8 h-8 rounded-full flex items-center justify-center shrink-0 relative z-10 border-2 transition-all',
                    stage.status === 'completed' ? 'bg-[hsl(var(--success))] border-[hsl(var(--success))] shadow-[0_0_0_3px_hsl(var(--success)/0.15)]' :
                    stage.status === 'active'    ? 'bg-primary border-primary shadow-[0_0_0_4px_hsl(var(--primary)/0.15)]' :
                    stage.status === 'rejected'  ? 'bg-destructive border-destructive shadow-[0_0_0_3px_hsl(var(--destructive)/0.15)]' :
                    stage.status === 'skipped'   ? 'bg-muted border-border opacity-40' :
                    'bg-background border-border',
                  );

                  return (
                    <div key={stage.stage} className={cn('flex gap-4', !isLast && 'pb-6')}>
                      {/* Node */}
                      <div className="flex flex-col items-center">
                        <div className={nodeClass}>
                          {stage.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-white" />}
                          {stage.status === 'active'    && (
                            <>
                              <span className="w-2.5 h-2.5 rounded-full bg-primary-foreground" />
                              <span className="absolute w-8 h-8 rounded-full bg-primary/30 animate-ping" />
                            </>
                          )}
                          {stage.status === 'rejected'  && <XCircle className="w-4 h-4 text-white" />}
                          {stage.status === 'pending'   && <Circle className="w-3 h-3 text-muted-foreground" />}
                          {stage.status === 'skipped'   && <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />}
                        </div>
                      </div>

                      {/* Content */}
                      <div className={cn('flex-1 min-w-0 pb-1', stage.status === 'skipped' && 'opacity-40')}>
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={cn(
                              'text-xs font-bold',
                              stage.status === 'completed' ? 'text-[hsl(var(--success))]' :
                              stage.status === 'active'    ? 'text-primary'               :
                              stage.status === 'rejected'  ? 'text-destructive'           :
                              'text-muted-foreground',
                            )}>
                              Stage {stage.stage}
                            </span>
                            <span className="text-sm font-semibold text-foreground text-balance">{stage.title}</span>
                            {stage.status === 'active' && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/15 text-primary">AWAITING</span>
                            )}
                            {stage.status === 'skipped' && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">SKIPPED</span>
                            )}
                          </div>
                          {stage.completedAt && (
                            <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                              {new Date(stage.completedAt).toLocaleString([], { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })}
                            </span>
                          )}
                        </div>

                        {/* Assignee card */}
                        <div className={cn(
                          'rounded-xl border p-3',
                          stage.status === 'active'   ? 'border-primary/40 bg-primary/5'       :
                          stage.status === 'completed'? 'border-[hsl(var(--success)/0.3)] bg-[hsl(var(--success)/0.04)]' :
                          stage.status === 'rejected' ? 'border-destructive/30 bg-destructive/5' :
                          'border-border bg-muted/20',
                        )}>
                          <div className="flex items-start gap-3">
                            <Avatar initials={stage.avatarInitials} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-xs font-semibold text-foreground">{stage.assignee}</p>
                                <span className="text-[10px] text-muted-foreground">{stage.assigneeTitle}</span>
                                <div className="flex items-center gap-1">
                                  <RoleIcon className="w-3 h-3 text-muted-foreground" />
                                  <span className="text-[10px] text-muted-foreground">{stage.role}</span>
                                </div>
                              </div>

                              {/* Due date (active/pending) */}
                              {stage.dueBy && (stage.status === 'active' || stage.status === 'pending') && (
                                <div className={cn('flex items-center gap-1 mt-1.5 text-xs', getSlaState(stage.dueBy, 'pending').color)}>
                                  <Clock className="w-3 h-3" />
                                  <span>Due {new Date(stage.dueBy).toLocaleString([], { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })}</span>
                                  {getSlaState(stage.dueBy, 'pending').overdue && <AlertTriangle className="w-3 h-3" />}
                                </div>
                              )}

                              {/* Note */}
                              {stage.note && (
                                <div className={cn('mt-2 rounded-lg px-3 py-2 text-xs text-pretty',
                                  stage.status === 'rejected' ? 'bg-destructive/10 text-destructive' : 'bg-background/70 text-foreground'
                                )}>
                                  <span className="font-semibold mr-1">
                                    {stage.status === 'rejected' ? '✗ Reason:' : stage.status === 'completed' ? '✓ Note:' : 'Note:'}
                                  </span>
                                  {stage.note}
                                </div>
                              )}

                              {/* Active stage CTA */}
                              {stage.status === 'active' && action.status === 'pending' && (
                                <Button
                                  size="sm"
                                  className="mt-2.5 h-7 text-xs"
                                  onClick={() => { onClose(); onReview(action); }}
                                >
                                  Review & Decide <ChevronRight className="w-3.5 h-3.5 ml-1" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <Separator />

          {/* ── Justification ── */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Business Justification</p>
            <div className="bg-muted/30 border border-border rounded-xl p-3">
              <p className="text-sm text-foreground text-pretty leading-relaxed">{action.justification}</p>
            </div>
          </div>

          {/* ── Final reviewer notes ── */}
          {action.notes && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                {action.status === 'rejected' ? 'Rejection Reason' : 'Approver Notes'}
              </p>
              <div className={cn('border rounded-xl p-3 flex items-start gap-2',
                action.status === 'rejected' ? 'bg-destructive/5 border-destructive/25' : 'bg-emerald-400/5 border-[hsl(var(--success)/0.25)]'
              )}>
                {action.status === 'rejected'
                  ? <XCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                  : <CheckCircle2 className="w-4 h-4 text-[hsl(var(--success))] shrink-0 mt-0.5" />
                }
                <p className="text-sm text-pretty">{action.notes}</p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 pt-2">
          <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
          {action.status === 'pending' && (
            <Button size="sm" onClick={() => { onClose(); onReview(action); }}>
              Review & Decide <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Review Dialog ────────────────────────────────────────────────────────────

function ReviewDialog({
  action, onClose,
}: {
  action: RichAction | null;
  onClose: () => void;
}) {
  const [note, setNote]             = useState('');
  const [processing, setProcessing] = useState(false);

  const handleDecision = async (decision: 'approved' | 'rejected') => {
    if (decision === 'rejected' && !note.trim()) {
      toast.error('A rejection reason is required');
      return;
    }
    setProcessing(true);
    await new Promise(r => setTimeout(r, 900));
    setProcessing(false);
    toast.success(`Action ${decision}`, {
      description: `${action?.exceptionTitle} — ${TYPE_CFG[action?.type ?? '']?.label ?? action?.type}`,
    });
    onClose();
  };

  if (!action) return null;
  const tc       = TYPE_CFG[action.type] ?? TYPE_CFG.manual_match;
  const TypeIcon = tc.icon;
  const sla      = getSlaState(action.slaDeadline, action.status);
  const activeStage = action.stages.find(s => s.status === 'active');

  return (
    <Dialog open={!!action} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance flex items-center gap-2">
            <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center shrink-0', tc.bg)}>
              <TypeIcon className={cn('w-3.5 h-3.5', tc.color)} />
            </div>
            Review Exception Action
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Key details */}
          <div className="bg-muted/30 border border-border rounded-xl p-3 space-y-2.5">
            {[
              { icon: FileText,    label: 'Action Type',   value: tc.label },
              { icon: AlertCircle, label: 'Exception',     value: action.exceptionTitle },
              { icon: DollarSign,  label: 'Amount',        value: `${action.currency} ${action.amount.toLocaleString()}` },
              { icon: User,        label: 'Requested by',  value: action.requestedBy },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3">
                <Icon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs text-muted-foreground w-24 shrink-0">{label}</span>
                <span className="text-xs font-medium text-foreground">{value}</span>
              </div>
            ))}
          </div>

          {/* Active stage context */}
          {activeStage && (
            <div className="flex items-center gap-3 bg-primary/5 border border-primary/25 rounded-xl px-3 py-2.5">
              <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0 relative">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-foreground" />
                <span className="absolute w-7 h-7 rounded-full bg-primary/30 animate-ping" />
              </div>
              <div>
                <p className="text-xs font-semibold text-primary">Stage {activeStage.stage} — {activeStage.title}</p>
                <p className="text-[11px] text-muted-foreground">Awaiting decision from <span className="font-medium text-foreground">{activeStage.assignee}</span></p>
              </div>
              {sla.label && (
                <span className={cn('ml-auto text-xs font-medium shrink-0', sla.color)}>{sla.label}</span>
              )}
            </div>
          )}

          {/* Justification */}
          <div>
            <p className="text-xs text-muted-foreground mb-1.5 font-medium">Business Justification</p>
            <p className="text-sm text-foreground bg-muted/30 rounded-xl p-3 text-pretty border border-border/50">{action.justification}</p>
          </div>

          {/* Note field */}
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">
              Review Notes <span className="text-muted-foreground text-xs">(required for rejection)</span>
            </Label>
            <Textarea
              placeholder="Add your review decision rationale, conditions, or instructions…"
              value={note}
              onChange={e => setNote(e.target.value)}
              className="h-24 resize-none"
            />
          </div>

          {/* Warning for high-risk */}
          {(action.urgency === 'critical' || action.amount > 100000) && (
            <div className="flex items-start gap-2.5 bg-amber-400/8 border border-amber-400/25 rounded-xl p-3">
              <AlertTriangle className="w-4 h-4 text-[hsl(var(--warning))] shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground text-pretty">
                <span className="font-semibold text-foreground">High-impact action.</span>{' '}
                {action.amount > 100000 && `Amount ${action.currency} ${action.amount.toLocaleString()} exceeds $100K threshold. `}
                {action.urgency === 'critical' && 'Marked as critical urgency. '}
                Ensure all supporting evidence has been reviewed before approving.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 flex-wrap">
          <Button variant="ghost" onClick={onClose} disabled={processing}>Cancel</Button>
          <Button
            variant="destructive"
            onClick={() => handleDecision('rejected')}
            disabled={processing}
            className="gap-1.5"
          >
            {processing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
            Reject
          </Button>
          <Button onClick={() => handleDecision('approved')} disabled={processing} className="gap-1.5">
            {processing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            Approve
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ExceptionActionsPage() {
  const { data: mockExceptionActions } = useExceptionActions();
  const { data: mockExceptions } = useExceptions();
  const [timelineAction, setTimelineAction] = useState<RichAction | null>(null);
  const [reviewAction,   setReviewAction]   = useState<RichAction | null>(null);
  const [statusFilter,   setStatusFilter]   = useState('all');
  const [typeFilter,     setTypeFilter]     = useState('all');
  const [search,         setSearch]         = useState('');

  // Filtered actions
  const filtered = useMemo(() => RICH_ACTIONS.filter(a => {
    const ms = !search || a.exceptionTitle.toLowerCase().includes(search.toLowerCase()) || a.requestedBy.toLowerCase().includes(search.toLowerCase());
    const mst = statusFilter === 'all' || a.status === statusFilter;
    const mt  = typeFilter   === 'all' || a.type   === typeFilter;
    return ms && mst && mt;
  }), [search, statusFilter, typeFilter]);

  // KPIs
  const kpis = useMemo(() => ({
    total:    RICH_ACTIONS.length,
    pending:  RICH_ACTIONS.filter(a => a.status === 'pending').length,
    approved: RICH_ACTIONS.filter(a => a.status === 'approved').length,
    rejected: RICH_ACTIONS.filter(a => a.status === 'rejected').length,
    slaOverdue: RICH_ACTIONS.filter(a => getSlaState(a.slaDeadline, a.status).overdue).length,
  }), []);

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Exception Actions"
          guideKey="exception_actions"
          description="Manage and review exception action requests with stage-by-stage approval tracking"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <Button asChild size="sm">
              <Link to="/exception-actions/request">
                <PlusCircle className="w-4 h-4 mr-1.5" />New Request
              </Link>
            </Button>
          }
        >
          <div className="space-y-5">

            {/* ── KPI strip ── */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {[
                { label: 'Total Actions',  value: kpis.total,    color: 'text-foreground',                    bg: '' },
                { label: 'Pending',        value: kpis.pending,  color: 'text-[hsl(var(--warning))]',         bg: 'bg-amber-400/8'    },
                { label: 'Approved',       value: kpis.approved, color: 'text-[hsl(var(--success))]',         bg: 'bg-emerald-400/8'  },
                { label: 'Rejected',       value: kpis.rejected, color: 'text-destructive',                   bg: 'bg-destructive/8'  },
                { label: 'SLA Overdue',    value: kpis.slaOverdue, color: kpis.slaOverdue > 0 ? 'text-destructive' : 'text-[hsl(var(--success))]', bg: kpis.slaOverdue > 0 ? 'bg-destructive/8' : 'bg-emerald-400/8' },
              ].map(k => (
                <Card key={k.label} className={cn('h-full', k.bg && 'border-border/50')}>
                  <CardContent className={cn('p-4 rounded-lg h-full', k.bg)}>
                    <p className="text-[10px] text-muted-foreground">{k.label}</p>
                    <p className={cn('text-2xl font-bold tabular-nums mt-0.5', k.color)}>{k.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* ── Filter bar ── */}
            <div className="flex flex-col md:flex-row gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search exception or requester…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9 h-8 text-sm"
                />
              </div>
              <Tabs value={statusFilter} onValueChange={setStatusFilter} className="w-auto">
                <TabsList className="h-8 bg-muted/30 border border-border">
                  <TabsTrigger value="all"      className="text-xs px-3 h-6">All</TabsTrigger>
                  <TabsTrigger value="pending"  className="text-xs px-3 h-6">Pending</TabsTrigger>
                  <TabsTrigger value="approved" className="text-xs px-3 h-6">Approved</TabsTrigger>
                  <TabsTrigger value="rejected" className="text-xs px-3 h-6">Rejected</TabsTrigger>
                </TabsList>
              </Tabs>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="h-8 w-full md:w-40 text-xs">
                  <Filter className="w-3 h-3 mr-1.5 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {Object.entries(TYPE_CFG).map(([v, c]) => (
                    <SelectItem key={v} value={v}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* ── Actions table ── */}
            <Card>
              <CardContent className="p-0">
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-max">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        {['Type','Exception','Amount','Requested By','Urgency','Status','Timeline','SLA','Actions'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map(act => {
                        const tc  = TYPE_CFG[act.type]     ?? TYPE_CFG.manual_match;
                        const sc  = STATUS_CFG[act.status] ?? STATUS_CFG.pending;
                        const sev = SEVERITY_CFG[act.exceptionSeverity] ?? SEVERITY_CFG.low;
                        const uc  = URGENCY_CFG[act.urgency] ?? URGENCY_CFG.normal;
                        const sla = getSlaState(act.slaDeadline, act.status);
                        const done  = stagesComplete(act.stages);
                        const total = act.stages.filter(s => s.status !== 'skipped').length;
                        const TypeIcon = tc.icon;

                        return (
                          <tr
                            key={act.id}
                            className="border-b border-border last:border-0 hover:bg-muted/20 cursor-pointer transition-colors"
                            onClick={() => setTimelineAction(act)}
                          >
                            {/* Type */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className={cn('inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium', tc.bg, tc.color)}>
                                <TypeIcon className="w-3.5 h-3.5" />
                                {tc.label}
                              </div>
                            </td>

                            {/* Exception */}
                            <td className="px-4 py-3 whitespace-nowrap max-w-[200px]">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className={cn('w-2 h-2 rounded-full shrink-0', sev.dot)} />
                                <span className="text-xs text-foreground font-medium truncate">{act.exceptionTitle}</span>
                              </div>
                              <span className="text-[10px] text-muted-foreground font-mono">{act.exceptionId}</span>
                            </td>

                            {/* Amount */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="text-sm font-semibold tabular-nums">{act.currency} {act.amount.toLocaleString()}</span>
                            </td>

                            {/* Requested by */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <Avatar initials={act.stages[0]?.avatarInitials ?? act.requestedBy.slice(0,2).toUpperCase()} size="sm" />
                                <span className="text-xs text-muted-foreground">{act.requestedBy}</span>
                              </div>
                            </td>

                            {/* Urgency */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={cn('text-xs font-semibold capitalize', uc.color)}>{act.urgency}</span>
                            </td>

                            {/* Status */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={cn('inline-flex text-xs font-semibold px-2 py-0.5 rounded-full', sc.color, sc.bg)}>
                                {sc.label}
                              </span>
                            </td>

                            {/* Timeline mini progress */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2 w-28">
                                <div className="flex items-center gap-0.5">
                                  {act.stages.map(s => (
                                    <div
                                      key={s.stage}
                                      className={cn('rounded-full transition-all',
                                        s.status === 'skipped' ? 'w-1.5 h-1.5 bg-border' :
                                        s.status === 'completed' ? 'w-2 h-2 bg-[hsl(var(--success))]' :
                                        s.status === 'active'    ? 'w-2 h-2 bg-primary ring-2 ring-primary/30' :
                                        s.status === 'rejected'  ? 'w-2 h-2 bg-destructive' :
                                        'w-2 h-2 bg-border',
                                      )}
                                    />
                                  ))}
                                </div>
                                <span className="text-[11px] text-muted-foreground tabular-nums">{done}/{total}</span>
                              </div>
                            </td>

                            {/* SLA */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              {sla.label
                                ? <span className={cn('text-xs font-medium flex items-center gap-1', sla.color)}>
                                    {sla.overdue && <AlertTriangle className="w-3 h-3" />}
                                    {sla.label}
                                  </span>
                                : <span className="text-xs text-muted-foreground">—</span>
                              }
                            </td>

                            {/* Actions */}
                            <td className="px-4 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost" size="sm"
                                  className="h-7 text-xs text-primary"
                                  onClick={() => setTimelineAction(act)}
                                >
                                  Timeline
                                </Button>
                                {act.status === 'pending' && (
                                  <Button
                                    variant="ghost" size="sm"
                                    className="h-7 text-xs"
                                    onClick={() => setReviewAction(act)}
                                  >
                                    Review
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filtered.length === 0 && (
                        <tr>
                          <td colSpan={9} className="px-4 py-16 text-center">
                            <Info className="w-8 h-8 mx-auto mb-2 text-muted-foreground opacity-30" />
                            <p className="text-sm text-muted-foreground">No actions match your filters</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* ── Pending actions spotlight ── */}
            {RICH_ACTIONS.filter(a => a.status === 'pending').length > 0 && statusFilter === 'all' && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm text-balance flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[hsl(var(--warning))]" />
                    Awaiting Your Review
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0 space-y-3">
                  {RICH_ACTIONS.filter(a => a.status === 'pending').map(act => {
                    const tc  = TYPE_CFG[act.type] ?? TYPE_CFG.manual_match;
                    const sla = getSlaState(act.slaDeadline, act.status);
                    const uc  = URGENCY_CFG[act.urgency] ?? URGENCY_CFG.normal;
                    const TypeIcon = tc.icon;
                    const active = act.stages.find(s => s.status === 'active');
                    return (
                      <div
                        key={act.id}
                        className="flex items-center gap-4 p-4 rounded-xl border border-border hover:bg-muted/20 transition-colors cursor-pointer"
                        onClick={() => setTimelineAction(act)}
                      >
                        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', tc.bg)}>
                          <TypeIcon className={cn('w-5 h-5', tc.color)} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <p className="text-sm font-semibold text-foreground">{act.exceptionTitle}</p>
                            <span className={cn('text-[11px] font-semibold capitalize', uc.color)}>{act.urgency}</span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                            <span>{tc.label}</span>
                            <span className="font-medium text-foreground">{act.currency} {act.amount.toLocaleString()}</span>
                            {active && <span>Awaiting <span className="font-medium text-foreground">{active.assignee}</span></span>}
                          </div>
                        </div>
                        {sla.label && (
                          <div className={cn('flex items-center gap-1 text-xs font-medium shrink-0', sla.color)}>
                            <Clock className="w-3.5 h-3.5" />
                            {sla.label}
                            {sla.overdue && <AlertTriangle className="w-3 h-3" />}
                          </div>
                        )}
                        <div className="flex gap-1.5 shrink-0" onClick={e => e.stopPropagation()}>
                          <Button
                            variant="secondary" size="sm" className="h-7 text-xs"
                            onClick={() => setTimelineAction(act)}
                          >
                            Timeline
                          </Button>
                          <Button
                            size="sm" className="h-7 text-xs"
                            onClick={() => setReviewAction(act)}
                          >
                            Review
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}
          </div>

          {/* ── Dialogs ── */}
          <ApprovalTimelineDialog
            action={timelineAction}
            onClose={() => setTimelineAction(null)}
            onReview={a => { setTimelineAction(null); setReviewAction(a); }}
          />
          <ReviewDialog
            action={reviewAction}
            onClose={() => setReviewAction(null)}
          />
        </PageShell>
      )}
    </AppLayout>
  );
}
