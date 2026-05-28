import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import {
  ChevronLeft, ChevronRight, Loader2, Send, FileText,
  AlertTriangle, AlertCircle, Info, CheckCircle2,
  TrendingDown, GitMerge, ArrowUpRight, RotateCcw,
  Sparkles, Clock, User, Hash, DollarSign, Calendar,
  Shield, Eye, Paperclip, ChevronDown, ChevronUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useExceptions } from '@/hooks/useExceptions';
import { toast } from 'sonner';

// ─── Constants ────────────────────────────────────────────────────────────────

const STEPS = [
  { id: 0, label: 'Exception',   shortLabel: 'Exception',  icon: AlertCircle },
  { id: 1, label: 'Action Type', shortLabel: 'Action',     icon: GitMerge    },
  { id: 2, label: 'Details',     shortLabel: 'Details',    icon: FileText    },
  { id: 3, label: 'Review',      shortLabel: 'Review',     icon: Eye         },
];

const SEVERITY_META: Record<string, { label: string; color: string; bg: string; border: string; icon: React.ElementType }> = {
  critical: { label: 'Critical', color: 'text-destructive',              bg: 'bg-destructive/10',  border: 'border-destructive/30',  icon: AlertTriangle },
  high:     { label: 'High',     color: 'text-orange-400',               bg: 'bg-orange-400/10',   border: 'border-orange-400/30',   icon: AlertTriangle },
  medium:   { label: 'Medium',   color: 'text-[hsl(var(--warning))]',    bg: 'bg-amber-400/10',    border: 'border-amber-400/30',    icon: AlertCircle   },
  low:      { label: 'Low',      color: 'text-[hsl(var(--muted-foreground))]', bg: 'bg-muted/50', border: 'border-border',           icon: Info          },
};

const STATUS_META: Record<string, { label: string; color: string }> = {
  open:        { label: 'Open',        color: 'text-destructive'            },
  in_progress: { label: 'In Progress', color: 'text-[hsl(var(--warning))]' },
  resolved:    { label: 'Resolved',    color: 'text-[hsl(var(--success))]' },
};

interface ActionType {
  value: string;
  label: string;
  desc: string;
  detail: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  border: string;
  requiresAmount: boolean;
  approvalStages: number;
  sla: string;
  risk: 'low' | 'medium' | 'high';
}

const ACTION_TYPES: ActionType[] = [
  {
    value: 'write_off',
    label: 'Write-off',
    desc: 'Write off the unmatched amount as a loss or charge',
    detail: 'Permanently removes the break from the books. Requires 2-stage approval for amounts over $10,000. Impacts P&L.',
    icon: TrendingDown,
    color: 'text-destructive',
    bg: 'bg-destructive/10',
    border: 'border-destructive/30',
    requiresAmount: true,
    approvalStages: 2,
    sla: '24h',
    risk: 'high',
  },
  {
    value: 'adjustment',
    label: 'Adjustment',
    desc: 'Post a corrective accounting adjustment to balance the books',
    detail: 'Creates a reversing journal entry to neutralise the break. Does not affect P&L if offsetting entries are correct.',
    icon: RotateCcw,
    color: 'text-[hsl(var(--warning))]',
    bg: 'bg-amber-400/10',
    border: 'border-amber-400/30',
    requiresAmount: true,
    approvalStages: 2,
    sla: '4h',
    risk: 'medium',
  },
  {
    value: 'manual_match',
    label: 'Manual Match',
    desc: 'Manually link two transactions as a confirmed match',
    detail: 'Overrides the automated matching engine. Requires analyst evidence that the two records represent the same settlement.',
    icon: GitMerge,
    color: 'text-primary',
    bg: 'bg-primary/10',
    border: 'border-primary/30',
    requiresAmount: false,
    approvalStages: 1,
    sla: '2h',
    risk: 'low',
  },
  {
    value: 'escalate',
    label: 'Escalate',
    desc: 'Escalate to senior management for resolution decision',
    detail: 'Routes the exception to a senior approver. Pauses the normal SLA clock. Best for complex or high-value breaks.',
    icon: ArrowUpRight,
    color: 'text-orange-400',
    bg: 'bg-orange-400/10',
    border: 'border-orange-400/30',
    requiresAmount: false,
    approvalStages: 1,
    sla: '48h',
    risk: 'medium',
  },
  {
    value: 'reverse',
    label: 'Reverse Transaction',
    desc: 'Reverse the original transaction entry in the source system',
    detail: 'Issues a reversal instruction to the originating system. Only available for same-day or T+1 transactions.',
    icon: RotateCcw,
    color: 'text-[hsl(var(--success))]',
    bg: 'bg-emerald-400/10',
    border: 'border-emerald-400/30',
    requiresAmount: true,
    approvalStages: 3,
    sla: '1h',
    risk: 'high',
  },
];

const RISK_META = {
  low:    { label: 'Low Risk',    color: 'text-[hsl(var(--success))]',         bg: 'bg-emerald-400/10' },
  medium: { label: 'Medium Risk', color: 'text-[hsl(var(--warning))]',         bg: 'bg-amber-400/10'  },
  high:   { label: 'High Risk',   color: 'text-destructive',                   bg: 'bg-destructive/10' },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function StepIndicator({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-0">
      {STEPS.map((s, i) => {
        const Icon = s.icon;
        const done = step > i;
        const active = step === i;
        return (
          <div key={s.id} className="flex items-center flex-1 min-w-0">
            <div className="flex flex-col items-center gap-1">
              <div className={cn(
                'w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all',
                done   ? 'bg-[hsl(var(--success))] shadow-[0_0_0_3px_hsl(var(--success)/0.15)]' :
                active ? 'bg-primary shadow-[0_0_0_3px_hsl(var(--primary)/0.15)]' :
                         'bg-muted',
              )}>
                {done
                  ? <CheckCircle2 className="w-4 h-4 text-white" />
                  : <Icon className={cn('w-4 h-4', active ? 'text-primary-foreground' : 'text-muted-foreground')} />
                }
              </div>
              <span className={cn(
                'text-[10px] font-medium hidden md:block whitespace-nowrap',
                active ? 'text-foreground' : done ? 'text-[hsl(var(--success))]' : 'text-muted-foreground',
              )}>
                {s.shortLabel}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={cn(
                'flex-1 h-0.5 mx-2 mb-4 rounded-full transition-all',
                step > i ? 'bg-[hsl(var(--success))]' : 'bg-border',
              )} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const m = SEVERITY_META[severity] ?? SEVERITY_META.low;
  const Icon = m.icon;
  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold', m.color, m.bg)}>
      <Icon className="w-3 h-3" />{m.label}
    </span>
  );
}

function ExceptionCard({ exc, compact = false }: { exc: any; compact?: boolean }) {
  const sm = SEVERITY_META[exc.severity] ?? SEVERITY_META.low;
  const stm = STATUS_META[exc.status] ?? STATUS_META.open;
  return (
    <div className={cn('rounded-xl border p-4 space-y-3', sm.bg, sm.border)}>
      <div className="flex items-start gap-3">
        <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', sm.bg)}>
          <sm.icon className={cn('w-4 h-4', sm.color)} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-foreground text-balance">{exc.title}</p>
            <SeverityBadge severity={exc.severity} />
            <span className={cn('text-[11px] font-medium', stm.color)}>{stm.label}</span>
          </div>
          {!compact && <p className="text-xs text-muted-foreground mt-1 text-pretty">{exc.description}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[
          { icon: DollarSign, label: 'Break Amount',  value: `${exc.currency} ${exc.amount.toLocaleString()}` },
          { icon: Hash,       label: 'Run',            value: exc.runId },
          { icon: User,       label: 'Assignee',       value: exc.assigneeName ?? 'Unassigned' },
          { icon: Calendar,   label: 'Opened',         value: new Date(exc.createdAt).toLocaleDateString() },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="bg-background/60 rounded-lg p-2.5">
            <div className="flex items-center gap-1.5 mb-1">
              <Icon className="w-3 h-3 text-muted-foreground" />
              <span className="text-[10px] text-muted-foreground">{label}</span>
            </div>
            <p className="text-xs font-semibold text-foreground truncate">{value}</p>
          </div>
        ))}
      </div>

      {exc.attachments != null && exc.attachments > 0 && (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Paperclip className="w-3.5 h-3.5" />
          <span>{exc.attachments} attachment{exc.attachments !== 1 ? 's' : ''}</span>
        </div>
      )}

      {exc.aiSuggestion && (
        <div className="flex items-start gap-2 bg-primary/8 border border-primary/20 rounded-lg p-3">
          <Sparkles className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
          <div>
            <p className="text-[11px] font-semibold text-primary mb-0.5">AI Recommendation</p>
            <p className="text-xs text-foreground text-pretty">{exc.aiSuggestion}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function ActionTypeCard({ at, selected, onSelect }: { at: ActionType; selected: boolean; onSelect: () => void }) {
  const Icon = at.icon;
  const risk = RISK_META[at.risk];
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'w-full text-left rounded-xl border-2 p-4 transition-all',
        selected
          ? cn('shadow-md', at.border, at.bg)
          : 'border-border hover:border-primary/40 hover:bg-muted/20',
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5', at.bg)}>
          <Icon className={cn('w-4.5 h-4.5', at.color)} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-foreground">{at.label}</p>
            {selected && <CheckCircle2 className={cn('w-4 h-4', at.color)} />}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 text-pretty">{at.desc}</p>
        </div>
      </div>

      {selected && (
        <>
          <Separator className="my-3" />
          <p className="text-xs text-muted-foreground text-pretty mb-3">{at.detail}</p>
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-background/80 rounded-lg p-2 text-center">
              <p className="text-[10px] text-muted-foreground mb-0.5">Approval Stages</p>
              <p className="text-sm font-bold text-foreground">{at.approvalStages}</p>
            </div>
            <div className="bg-background/80 rounded-lg p-2 text-center">
              <p className="text-[10px] text-muted-foreground mb-0.5">SLA</p>
              <p className={cn('text-sm font-bold', at.color)}>{at.sla}</p>
            </div>
            <div className={cn('rounded-lg p-2 text-center', risk.bg)}>
              <p className="text-[10px] text-muted-foreground mb-0.5">Risk</p>
              <p className={cn('text-xs font-bold', risk.color)}>{risk.label}</p>
            </div>
          </div>
        </>
      )}
    </button>
  );
}

function ReviewRow({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-border last:border-0">
      <span className="text-xs text-muted-foreground shrink-0 pt-0.5 w-28">{label}</span>
      <span className={cn('text-sm font-medium text-foreground text-right flex-1', mono && 'font-mono')}>{value}</span>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ExceptionActionRequestPage() {
  const { data: mockExceptions } = useExceptions();
  const navigate = useNavigate();
  const [step, setStep]                         = useState(0);
  const [selectedExceptionId, setSelectedId]    = useState('');
  const [actionType, setActionType]             = useState('');
  const [amount, setAmount]                     = useState('');
  const [urgency, setUrgency]                   = useState('normal');
  const [justification, setJustification]       = useState('');
  const [supporting, setSupporting]             = useState('');
  const [refDocs, setRefDocs]                   = useState('');
  const [notifyAssignee, setNotifyAssignee]      = useState(true);
  const [showAllExceptions, setShowAllExceptions] = useState(false);
  const [submitting, setSubmitting]             = useState(false);

  const openExceptions = useMemo(() => mockExceptions.filter(e => e.status !== 'resolved'), []);
  const selectedExc    = useMemo(() => mockExceptions.find(e => e.id === selectedExceptionId), [selectedExceptionId]);
  const selectedAction = useMemo(() => ACTION_TYPES.find(a => a.value === actionType), [actionType]);

  const canNext = () => {
    if (step === 0) return !!selectedExceptionId;
    if (step === 1) return !!actionType;
    if (step === 2) return justification.trim().length >= 20;
    return true;
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 1400));
    setSubmitting(false);
    toast.success(`Exception action submitted for approval`, {
      description: `${selectedAction?.label} on ${selectedExc?.title} — routed to ${selectedAction?.approvalStages}-stage workflow`,
    });
    navigate('/exception-actions');
  };

  // Sorted exceptions: critical/high first, then by amount desc
  const sortedExceptions = useMemo(() => {
    const order = { critical: 0, high: 1, medium: 2, low: 3 };
    return [...openExceptions].sort((a, b) =>
      (order[a.severity as keyof typeof order] ?? 4) - (order[b.severity as keyof typeof order] ?? 4) ||
      b.amount - a.amount,
    );
  }, [openExceptions]);

  const displayedExceptions = showAllExceptions ? sortedExceptions : sortedExceptions.slice(0, 4);

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Request Exception Action"
          guideKey="exception_actions"
          description="Select an open exception, choose an action type, provide justification, and submit for approval"
          onMobileMenuOpen={onMobileMenuOpen}
        >
          <div className="max-w-3xl mx-auto space-y-6">

            {/* ── Step indicator ── */}
            <Card>
              <CardContent className="p-5">
                <StepIndicator step={step} />
              </CardContent>
            </Card>

            {/* ── Step 0: Select Exception ── */}
            {step === 0 && (
              <div className="space-y-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-balance flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-primary" />
                      Select Open Exception
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">
                      {openExceptions.length} open exception{openExceptions.length !== 1 ? 's' : ''} requiring action — sorted by severity
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-0">
                    {/* Exception cards */}
                    <div className="space-y-2">
                      {displayedExceptions.map(exc => {
                        const sm = SEVERITY_META[exc.severity] ?? SEVERITY_META.low;
                        const stm = STATUS_META[exc.status] ?? STATUS_META.open;
                        const isSelected = exc.id === selectedExceptionId;
                        return (
                          <button
                            key={exc.id}
                            type="button"
                            onClick={() => setSelectedId(exc.id)}
                            className={cn(
                              'w-full text-left rounded-xl border-2 p-3.5 transition-all',
                              isSelected
                                ? cn('shadow-md', sm.border, sm.bg)
                                : 'border-border hover:border-primary/30 hover:bg-muted/20',
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', sm.bg)}>
                                <sm.icon className={cn('w-4 h-4', sm.color)} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap min-w-0">
                                  <span className="text-sm font-medium text-foreground truncate">{exc.title}</span>
                                  <SeverityBadge severity={exc.severity} />
                                  <span className={cn('text-[11px] font-medium', stm.color)}>{stm.label}</span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5 truncate">{exc.description}</p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-sm font-bold text-foreground tabular-nums">{exc.currency} {exc.amount.toLocaleString()}</p>
                                <p className="text-[10px] text-muted-foreground">{exc.runId}</p>
                              </div>
                              {isSelected && <CheckCircle2 className={cn('w-5 h-5 shrink-0', sm.color)} />}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {sortedExceptions.length > 4 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full h-8 text-xs text-muted-foreground"
                        onClick={() => setShowAllExceptions(v => !v)}
                      >
                        {showAllExceptions
                          ? <><ChevronUp className="w-3.5 h-3.5 mr-1.5" />Show fewer</>
                          : <><ChevronDown className="w-3.5 h-3.5 mr-1.5" />Show {sortedExceptions.length - 4} more</>
                        }
                      </Button>
                    )}
                  </CardContent>
                </Card>

                {/* Selected exception detail */}
                {selectedExc && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground px-1">Selected exception details</p>
                    <ExceptionCard exc={selectedExc} />
                  </div>
                )}
              </div>
            )}

            {/* ── Step 1: Action Type ── */}
            {step === 1 && (
              <div className="space-y-4">
                {/* Compact exception reminder */}
                {selectedExc && (
                  <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/30 border border-border">
                    <AlertCircle className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-medium text-foreground">{selectedExc.title}</span>
                      <span className="text-xs text-muted-foreground ml-2">{selectedExc.currency} {selectedExc.amount.toLocaleString()}</span>
                    </div>
                    <SeverityBadge severity={selectedExc.severity} />
                  </div>
                )}

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-balance flex items-center gap-2">
                      <GitMerge className="w-4 h-4 text-primary" />
                      Select Action Type
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">
                      Choose the resolution action. Each type has different approval stages, SLA, and risk profile.
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-0">
                    {ACTION_TYPES.map(at => (
                      <ActionTypeCard
                        key={at.value}
                        at={at}
                        selected={actionType === at.value}
                        onSelect={() => setActionType(at.value)}
                      />
                    ))}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ── Step 2: Details & Justification ── */}
            {step === 2 && (
              <div className="space-y-4">
                {/* Context strip */}
                {selectedExc && selectedAction && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/30 border border-border">
                      <AlertCircle className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-muted-foreground">Exception</p>
                        <p className="text-xs font-semibold text-foreground truncate">{selectedExc.title}</p>
                      </div>
                    </div>
                    <div className={cn('flex items-center gap-3 px-4 py-3 rounded-xl border', selectedAction.bg, selectedAction.border)}>
                      <selectedAction.icon className={cn('w-4 h-4 shrink-0', selectedAction.color)} />
                      <div className="min-w-0">
                        <p className="text-[10px] text-muted-foreground">Action</p>
                        <p className={cn('text-xs font-semibold truncate', selectedAction.color)}>{selectedAction.label}</p>
                      </div>
                    </div>
                  </div>
                )}

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-balance flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary" />
                      Details & Justification
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5 pt-0">

                    {/* Amount (conditional) */}
                    {selectedAction?.requiresAmount && (
                      <div className="space-y-1.5">
                        <Label className="text-sm font-normal">
                          Amount to action
                          <span className="text-muted-foreground ml-1.5 text-xs">({selectedExc?.currency}) — leave blank to action full break amount</span>
                        </Label>
                        <div className="relative">
                          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            type="number" step="0.01" min="0"
                            placeholder={selectedExc ? selectedExc.amount.toFixed(2) : '0.00'}
                            value={amount}
                            onChange={e => setAmount(e.target.value)}
                            className="h-10 pl-9"
                          />
                        </div>
                        {selectedExc && amount && Number(amount) > selectedExc.amount && (
                          <p className="text-xs text-destructive flex items-center gap-1.5">
                            <AlertTriangle className="w-3 h-3" />
                            Amount exceeds break value ({selectedExc.currency} {selectedExc.amount.toLocaleString()})
                          </p>
                        )}
                      </div>
                    )}

                    {/* Urgency */}
                    <div className="space-y-1.5">
                      <Label className="text-sm font-normal">Urgency</Label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { value: 'normal',   label: 'Normal',   desc: 'Standard SLA', color: 'text-muted-foreground', bg: 'bg-muted/40'         },
                          { value: 'high',     label: 'High',     desc: 'Same-day',     color: 'text-[hsl(var(--warning))]', bg: 'bg-amber-400/10' },
                          { value: 'critical', label: 'Critical', desc: 'Immediate',    color: 'text-destructive',       bg: 'bg-destructive/10'   },
                        ].map(u => (
                          <button
                            key={u.value}
                            type="button"
                            onClick={() => setUrgency(u.value)}
                            className={cn(
                              'rounded-lg border-2 p-2.5 text-center transition-all',
                              urgency === u.value ? cn('border-current', u.color, u.bg) : 'border-border hover:bg-muted/20',
                            )}
                          >
                            <p className={cn('text-xs font-semibold', urgency === u.value ? u.color : 'text-foreground')}>{u.label}</p>
                            <p className="text-[10px] text-muted-foreground">{u.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Justification */}
                    <div className="space-y-1.5">
                      <Label className="text-sm font-normal">
                        Business Justification <span className="text-destructive">*</span>
                      </Label>
                      <Textarea
                        placeholder="Provide a clear, auditable business justification for this action. Include root cause analysis, impact assessment, and why this specific action type was chosen…"
                        value={justification}
                        onChange={e => setJustification(e.target.value)}
                        className="h-32 resize-none"
                      />
                      <div className="flex items-center justify-between">
                        <p className={cn('text-xs', justification.length < 20 && justification.length > 0 ? 'text-destructive' : 'text-muted-foreground')}>
                          {justification.length < 20 ? `${20 - justification.length} more characters required` : `${justification.length} characters`}
                        </p>
                        {selectedExc?.aiSuggestion && justification.length === 0 && (
                          <button
                            type="button"
                            className="text-xs text-primary hover:underline flex items-center gap-1"
                            onClick={() => setJustification(selectedExc.aiSuggestion!)}
                          >
                            <Sparkles className="w-3 h-3" />Use AI suggestion
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Supporting evidence */}
                    <div className="space-y-1.5">
                      <Label className="text-sm font-normal">Supporting Evidence <span className="text-muted-foreground text-xs">(optional)</span></Label>
                      <Textarea
                        placeholder="SWIFT message references, email thread IDs, correspondent bank confirmations…"
                        value={supporting}
                        onChange={e => setSupporting(e.target.value)}
                        className="h-20 resize-none"
                      />
                    </div>

                    {/* Reference documents */}
                    <div className="space-y-1.5">
                      <Label className="text-sm font-normal">Reference Documents <span className="text-muted-foreground text-xs">(optional)</span></Label>
                      <Input
                        placeholder="e.g. DOC-2026-0523, SWIFT-MT103-REF, JIRA-1234"
                        value={refDocs}
                        onChange={e => setRefDocs(e.target.value)}
                        className="h-10"
                      />
                    </div>

                    {/* Notify assignee toggle */}
                    {selectedExc?.assigneeName && (
                      <div
                        className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border cursor-pointer"
                        onClick={() => setNotifyAssignee(v => !v)}
                      >
                        <div className="flex items-center gap-2.5">
                          <User className="w-4 h-4 text-muted-foreground" />
                          <div>
                            <p className="text-xs font-medium text-foreground">Notify current assignee</p>
                            <p className="text-[11px] text-muted-foreground">{selectedExc.assigneeName} will receive an email when submitted</p>
                          </div>
                        </div>
                        <div className={cn('w-9 h-5 rounded-full transition-colors relative', notifyAssignee ? 'bg-primary' : 'bg-muted')}>
                          <div className={cn('w-3.5 h-3.5 rounded-full bg-white shadow absolute top-0.5 transition-transform', notifyAssignee ? 'translate-x-4' : 'translate-x-0.5')} />
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ── Step 3: Review & Submit ── */}
            {step === 3 && (
              <div className="space-y-4">
                {/* Approval workflow banner */}
                {selectedAction && (
                  <div className={cn('flex items-start gap-3 px-4 py-3.5 rounded-xl border', selectedAction.bg, selectedAction.border)}>
                    <Shield className={cn('w-5 h-5 shrink-0 mt-0.5', selectedAction.color)} />
                    <div>
                      <p className={cn('text-sm font-semibold', selectedAction.color)}>
                        {selectedAction.approvalStages}-Stage Approval Workflow
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        This action requires {selectedAction.approvalStages} approval{selectedAction.approvalStages !== 1 ? 's' : ''} before execution.
                        SLA: <span className="font-medium text-foreground">{selectedAction.sla}</span> from submission.
                        Risk level: <span className={cn('font-medium', RISK_META[selectedAction.risk].color)}>{RISK_META[selectedAction.risk].label}</span>.
                      </p>
                    </div>
                  </div>
                )}

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-balance flex items-center gap-2">
                      <Eye className="w-4 h-4 text-primary" />
                      Submission Summary
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">Review all details before submitting for approval.</p>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {/* Exception info */}
                    <div className="mb-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">Exception</p>
                      {selectedExc && <ExceptionCard exc={selectedExc} compact />}
                    </div>

                    <Separator className="my-4" />

                    {/* Action details */}
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">Action Details</p>
                    <div>
                      <ReviewRow label="Action Type" value={
                        selectedAction ? (
                          <span className={cn('flex items-center gap-1.5 justify-end', selectedAction.color)}>
                            <selectedAction.icon className="w-3.5 h-3.5" />
                            {selectedAction.label}
                          </span>
                        ) : '—'
                      } />
                      <ReviewRow
                        label="Amount"
                        value={
                          amount
                            ? `${selectedExc?.currency} ${Number(amount).toLocaleString()}`
                            : `${selectedExc?.currency} ${selectedExc?.amount.toLocaleString()} (full break)`
                        }
                      />
                      <ReviewRow label="Urgency" value={
                        <span className={cn(
                          urgency === 'critical' ? 'text-destructive' :
                          urgency === 'high'     ? 'text-[hsl(var(--warning))]' :
                          'text-foreground',
                          'capitalize font-medium',
                        )}>{urgency}</span>
                      } />
                      <ReviewRow label="Approval Stages" value={`${selectedAction?.approvalStages ?? '—'}`} />
                      <ReviewRow label="SLA" value={
                        <span className="flex items-center gap-1.5 justify-end">
                          <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                          {selectedAction?.sla ?? '—'} from approval
                        </span>
                      } />
                      {notifyAssignee && selectedExc?.assigneeName && (
                        <ReviewRow label="Notify" value={selectedExc.assigneeName} />
                      )}
                      {refDocs && <ReviewRow label="Ref Docs" value={refDocs} mono />}
                    </div>

                    <Separator className="my-4" />

                    {/* Justification */}
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">Business Justification</p>
                    <div className="bg-muted/30 border border-border rounded-lg p-3">
                      <p className="text-sm text-foreground text-pretty leading-relaxed">{justification}</p>
                    </div>

                    {supporting && (
                      <>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mt-4 mb-2">Supporting Evidence</p>
                        <div className="bg-muted/30 border border-border rounded-lg p-3">
                          <p className="text-sm text-foreground text-pretty leading-relaxed">{supporting}</p>
                        </div>
                      </>
                    )}

                    {/* Audit notice */}
                    <div className="flex items-start gap-2.5 mt-4 p-3 rounded-lg bg-muted/20 border border-border">
                      <Info className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                      <p className="text-xs text-muted-foreground text-pretty">
                        By submitting, you confirm this information is accurate. All actions are logged for audit purposes and cannot be withdrawn once approved.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ── Navigation ── */}
            <div className="flex items-center justify-between pt-2 pb-6">
              <Button
                variant="ghost"
                onClick={() => setStep(s => s - 1)}
                disabled={step === 0 || submitting}
                className="gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />Back
              </Button>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground hidden md:block">
                  Step {step + 1} of {STEPS.length}
                </span>
                {step < STEPS.length - 1 ? (
                  <Button onClick={() => setStep(s => s + 1)} disabled={!canNext()} className="gap-1.5">
                    Continue<ChevronRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button onClick={handleSubmit} disabled={submitting} className="gap-2 min-w-36">
                    {submitting
                      ? <><Loader2 className="w-4 h-4 animate-spin" />Submitting…</>
                      : <><Send className="w-4 h-4" />Submit for Approval</>
                    }
                  </Button>
                )}
              </div>
            </div>
          </div>
        </PageShell>
      )}
    </AppLayout>
  );
}
