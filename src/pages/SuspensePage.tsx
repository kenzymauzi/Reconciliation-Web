import { useState, useMemo, useCallback } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import {
  Download, CheckCircle2, UserPlus, Loader2, Search, AlertTriangle,
  Clock, ArrowUpRight, MoreVertical, Eye, Filter, RefreshCw,
  DollarSign, User, CalendarClock, Tag, FileText, Circle,
  XCircle, Building2, Bell, ChevronRight, TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuditEvent {
  ts: string;
  actor: string;
  action: string;
  note?: string;
}

interface RichSuspenseItem {
  id: string;
  transactionId: string;
  runId: string;
  amount: number;
  currency: string;
  ageingDays: number;
  assigneeId?: string;
  assigneeName?: string;
  assigneeInitials?: string;
  status: 'pending' | 'resolved' | 'escalated';
  category: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  sourceSystem: string;
  createdAt: string;
  resolvedAt?: string;
  dueDate?: string;
  resolutionType?: string;
  escalationReason?: string;
  auditTrail: AuditEvent[];
}

// ─── Config ───────────────────────────────────────────────────────────────────

const CATEGORY_CFG: Record<string, { color: string; bg: string }> = {
  'FX Settlement':   { color: 'text-primary',                     bg: 'bg-primary/10'       },
  'SEPA Return':     { color: 'text-[hsl(var(--warning))]',       bg: 'bg-amber-400/10'     },
  'Wire Transfer':   { color: 'text-orange-400',                  bg: 'bg-orange-400/10'    },
  'ACH Payment':     { color: 'text-[hsl(var(--success))]',       bg: 'bg-emerald-400/10'   },
  'Nostro Funding':  { color: 'text-violet-400',                  bg: 'bg-violet-400/10'    },
  'Cross-Border':    { color: 'text-destructive',                 bg: 'bg-destructive/10'   },
  'Interbank':       { color: 'text-sky-400',                     bg: 'bg-sky-400/10'       },
  'Corporate Action':{ color: 'text-pink-400',                    bg: 'bg-pink-400/10'      },
};

const STATUS_CFG: Record<string, { label: string; color: string; bg: string }> = {
  pending:   { label: 'Pending',   color: 'text-[hsl(var(--warning))]', bg: 'bg-amber-400/10'   },
  resolved:  { label: 'Resolved',  color: 'text-[hsl(var(--success))]', bg: 'bg-emerald-400/10' },
  escalated: { label: 'Escalated', color: 'text-destructive',           bg: 'bg-destructive/10'  },
};

const PRIORITY_CFG: Record<string, { label: string; color: string; dot: string }> = {
  critical: { label: 'Critical', color: 'text-destructive',              dot: 'bg-destructive'         },
  high:     { label: 'High',     color: 'text-orange-400',               dot: 'bg-orange-400'          },
  medium:   { label: 'Medium',   color: 'text-[hsl(var(--warning))]',    dot: 'bg-amber-400'           },
  low:      { label: 'Low',      color: 'text-muted-foreground',          dot: 'bg-muted-foreground'    },
};

const TEAM_MEMBERS = [
  { id: 'u1', name: 'Alice Chen',      initials: 'AC', title: 'Head of Reconciliation', load: 3  },
  { id: 'u2', name: 'Bob Martinez',    initials: 'BM', title: 'Reconciliation Analyst', load: 5  },
  { id: 'u3', name: 'Carol Singh',     initials: 'CS', title: 'Senior Risk Officer',    load: 2  },
  { id: 'u4', name: 'Dan Okafor',      initials: 'DO', title: 'Reconciliation Analyst', load: 7  },
  { id: 'u7', name: 'Grace Thompson',  initials: 'GT', title: 'Nostro Specialist',       load: 4  },
  { id: 'u8', name: 'Henry Park',      initials: 'HP', title: 'FX Analyst',              load: 1  },
];

// ─── Enriched mock data (local) ───────────────────────────────────────────────

const ITEMS: RichSuspenseItem[] = [
  {
    id: 'sus-001', transactionId: 'tx-005', runId: 'run-001',
    amount: 32100, currency: 'USD', ageingDays: 1,
    assigneeId: 'u2', assigneeName: 'Bob Martinez', assigneeInitials: 'BM',
    status: 'pending', category: 'FX Settlement', priority: 'high',
    sourceSystem: 'Core Banking Ledger',
    description: 'USD 32,100 FX settlement entry posted in core banking but no corresponding nostro debit found. Counterparty DEUTDEFF confirms payment dispatched.',
    createdAt: '2026-05-22T14:00:00Z',
    dueDate: '2026-05-24T17:00:00Z',
    auditTrail: [
      { ts: '2026-05-22T14:00:00Z', actor: 'System',       action: 'Item created',          note: 'Auto-generated from run-001 reconciliation mismatch' },
      { ts: '2026-05-22T14:15:00Z', actor: 'System',       action: 'Assigned to analyst',   note: 'Routed to Bob Martinez based on FX category rule' },
      { ts: '2026-05-22T15:30:00Z', actor: 'Bob Martinez', action: 'Acknowledged',          note: 'Confirmed mismatch. Awaiting nostro statement update.' },
    ],
  },
  {
    id: 'sus-002', transactionId: 'tx-007', runId: 'run-002',
    amount: 8900, currency: 'EUR', ageingDays: 3,
    assigneeId: 'u4', assigneeName: 'Dan Okafor', assigneeInitials: 'DO',
    status: 'pending', category: 'SEPA Return', priority: 'medium',
    sourceSystem: 'ERP Finance Module',
    description: 'SEPA return credit of EUR 8,900 appears in nostro but no corresponding debit reversal in ERP. Possible processing delay at BNP Paribas.',
    createdAt: '2026-05-20T09:00:00Z',
    dueDate: '2026-05-24T09:00:00Z',
    auditTrail: [
      { ts: '2026-05-20T09:00:00Z', actor: 'System',   action: 'Item created',   note: 'Detected in run-002 EUR reconciliation batch' },
      { ts: '2026-05-20T09:30:00Z', actor: 'Dan Okafor', action: 'Investigating', note: 'Contacted BNP Paribas operations desk for clarification' },
      { ts: '2026-05-21T11:00:00Z', actor: 'Dan Okafor', action: 'Update',        note: 'BNP confirmed return was processed. ERP posting expected by COB today.' },
    ],
  },
  {
    id: 'sus-003', transactionId: 'tx-001', runId: 'run-007',
    amount: 125000, currency: 'USD', ageingDays: 6,
    status: 'pending', category: 'Wire Transfer', priority: 'critical',
    sourceSystem: 'SWIFT MT940 Feed',
    description: 'USD 125,000 wire transfer present in SWIFT MT940 nostro statement with no match in core banking. Transaction reference PMT20260517001. 6-day aged — SLA breached.',
    createdAt: '2026-05-17T02:00:00Z',
    dueDate: '2026-05-22T17:00:00Z',
    auditTrail: [
      { ts: '2026-05-17T02:00:00Z', actor: 'System',       action: 'Item created',   note: 'Aged item from weekly batch run-007' },
      { ts: '2026-05-17T08:00:00Z', actor: 'Alice Chen',   action: 'Escalation review', note: 'Unassigned item flagged for manual review' },
      { ts: '2026-05-18T10:00:00Z', actor: 'System',       action: 'SLA warning',    note: 'Item approaching 2-day SLA threshold' },
      { ts: '2026-05-20T09:00:00Z', actor: 'System',       action: 'SLA breached',   note: 'SLA exceeded. Item escalated to team lead queue.' },
      { ts: '2026-05-23T07:00:00Z', actor: 'System',       action: 'Reminder sent',  note: 'Automated reminder sent to team leads' },
    ],
  },
  {
    id: 'sus-004', transactionId: 'tx-002', runId: 'run-007',
    amount: 4200, currency: 'USD', ageingDays: 6,
    assigneeId: 'u7', assigneeName: 'Grace Thompson', assigneeInitials: 'GT',
    status: 'resolved', category: 'ACH Payment', priority: 'low',
    sourceSystem: 'Core Banking Ledger',
    description: 'ACH payment posting mismatch resolved via manual match. Timing difference between ACH batch and core banking confirmed.',
    createdAt: '2026-05-17T02:00:00Z', resolvedAt: '2026-05-22T10:00:00Z',
    resolutionType: 'Manually matched',
    auditTrail: [
      { ts: '2026-05-17T02:00:00Z', actor: 'System',          action: 'Item created',  note: 'ACH timing mismatch in run-007' },
      { ts: '2026-05-19T14:00:00Z', actor: 'Grace Thompson',  action: 'Investigating', note: 'Confirmed ACH batch processing delay' },
      { ts: '2026-05-22T10:00:00Z', actor: 'Grace Thompson',  action: 'Resolved',      note: 'Manually matched. ACH timing difference confirmed — no financial impact.' },
    ],
  },
  {
    id: 'sus-005', transactionId: 'tx-003', runId: 'run-008',
    amount: 67500, currency: 'EUR', ageingDays: 0,
    assigneeId: 'u4', assigneeName: 'Dan Okafor', assigneeInitials: 'DO',
    status: 'pending', category: 'Nostro Funding', priority: 'high',
    sourceSystem: 'SWIFT MT940 Feed',
    description: 'EUR 67,500 nostro funding credit received from ECB but not reflected in internal position. Likely same-day posting lag.',
    createdAt: '2026-05-23T05:00:00Z',
    dueDate: '2026-05-25T17:00:00Z',
    auditTrail: [
      { ts: '2026-05-23T05:00:00Z', actor: 'System',     action: 'Item created',  note: 'Detected in morning nostro reconciliation run-008' },
      { ts: '2026-05-23T06:00:00Z', actor: 'System',     action: 'Auto-assigned', note: 'Assigned to Dan Okafor per Nostro Funding rule' },
      { ts: '2026-05-23T09:00:00Z', actor: 'Dan Okafor', action: 'Acknowledged',  note: 'Monitoring for EOD position update from treasury system.' },
    ],
  },
  {
    id: 'sus-006', transactionId: 'tx-004', runId: 'run-005',
    amount: 9800, currency: 'CHF', ageingDays: 1,
    status: 'escalated', category: 'Cross-Border', priority: 'critical',
    sourceSystem: 'ERP Finance Module',
    description: 'CHF 9,800 cross-border transfer flagged for sanctions screening. Escalated to compliance pending clearance from compliance officer.',
    createdAt: '2026-05-22T09:00:00Z',
    escalationReason: 'Sanctions screening — OFAC watchlist partial match on beneficiary name.',
    auditTrail: [
      { ts: '2026-05-22T09:00:00Z', actor: 'System',       action: 'Item created',    note: 'Cross-border mismatch in run-005' },
      { ts: '2026-05-22T09:05:00Z', actor: 'System',       action: 'Sanctions flag',  note: 'OFAC partial match detected. Auto-escalated.' },
      { ts: '2026-05-22T09:30:00Z', actor: 'Alice Chen',   action: 'Escalated',       note: 'Forwarded to compliance. Transaction held pending review.' },
    ],
  },
  {
    id: 'sus-007', transactionId: 'tx-009', runId: 'run-004',
    amount: 450000, currency: 'EUR', ageingDays: 2,
    assigneeId: 'u1', assigneeName: 'Alice Chen', assigneeInitials: 'AC',
    status: 'pending', category: 'Interbank', priority: 'critical',
    sourceSystem: 'SWIFT MT940 Feed',
    description: 'EUR 450,000 TARGET2 interbank transfer present in ECB nostro statement but absent from internal books. High-value — requires immediate attention.',
    createdAt: '2026-05-21T08:00:00Z',
    dueDate: '2026-05-23T17:00:00Z',
    auditTrail: [
      { ts: '2026-05-21T08:00:00Z', actor: 'System',     action: 'Item created',    note: 'High-value interbank item detected in run-004' },
      { ts: '2026-05-21T08:10:00Z', actor: 'System',     action: 'Priority set',    note: 'Auto-prioritised CRITICAL due to amount > EUR 100,000' },
      { ts: '2026-05-21T09:00:00Z', actor: 'Alice Chen', action: 'Assigned to self', note: 'Personally handling due to magnitude.' },
      { ts: '2026-05-22T14:00:00Z', actor: 'Alice Chen', action: 'Update',          note: 'Contacted Deutsche Bank counterpart. Investigating booking discrepancy.' },
    ],
  },
  {
    id: 'sus-008', transactionId: 'tx-010', runId: 'run-003',
    amount: 12400, currency: 'GBP', ageingDays: 4,
    assigneeId: 'u3', assigneeName: 'Carol Singh', assigneeInitials: 'CS',
    status: 'pending', category: 'Corporate Action', priority: 'medium',
    sourceSystem: 'Core Banking Ledger',
    description: 'GBP 12,400 corporate action dividend credit in nostro with no matching booking in internal system. Barclays confirms payment was issued.',
    createdAt: '2026-05-19T10:00:00Z',
    dueDate: '2026-05-24T17:00:00Z',
    auditTrail: [
      { ts: '2026-05-19T10:00:00Z', actor: 'System',      action: 'Item created',  note: 'Dividend mismatch detected in run-003' },
      { ts: '2026-05-20T09:00:00Z', actor: 'Carol Singh', action: 'Investigating', note: 'Confirmed with Barclays. Awaiting internal Securities team booking.' },
      { ts: '2026-05-22T11:00:00Z', actor: 'System',      action: 'Reminder',      note: '3-day threshold approaching' },
    ],
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAgeColor(days: number, status: string): string {
  if (status !== 'pending' && status !== 'escalated') return 'text-muted-foreground';
  if (days >= 5) return 'text-destructive';
  if (days >= 3) return 'text-[hsl(var(--warning))]';
  if (days >= 1) return 'text-orange-400';
  return 'text-muted-foreground';
}

function getAgeBarColor(days: number): string {
  if (days >= 5) return 'bg-destructive';
  if (days >= 3) return 'bg-[hsl(var(--warning))]';
  if (days >= 1) return 'bg-orange-400';
  return 'bg-[hsl(var(--success))]';
}

function AvatarChip({ initials, name, size = 'sm' }: { initials?: string; name?: string; size?: 'xs' | 'sm' }) {
  if (!initials && !name) return <span className="text-xs italic text-muted-foreground">Unassigned</span>;
  const i = initials ?? (name ?? '').slice(0, 2).toUpperCase();
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <div className={cn(
        'rounded-full bg-primary/15 text-primary font-semibold flex items-center justify-center shrink-0',
        size === 'xs' ? 'w-5 h-5 text-[9px]' : 'w-6 h-6 text-[10px]',
      )}>
        {i}
      </div>
      {name && <span className="text-xs text-muted-foreground truncate">{name}</span>}
    </div>
  );
}

// ─── Item Detail Dialog ───────────────────────────────────────────────────────

function ItemDetailDialog({
  item, onClose, onResolve, onAssign, onEscalate,
}: {
  item: RichSuspenseItem | null;
  onClose: () => void;
  onResolve: (i: RichSuspenseItem) => void;
  onAssign: (i: RichSuspenseItem) => void;
  onEscalate: (i: RichSuspenseItem) => void;
}) {
  if (!item) return null;
  const sc  = STATUS_CFG[item.status]   ?? STATUS_CFG.pending;
  const pc  = PRIORITY_CFG[item.priority] ?? PRIORITY_CFG.medium;
  const cat = CATEGORY_CFG[item.category] ?? { color: 'text-muted-foreground', bg: 'bg-muted/30' };

  return (
    <Dialog open={!!item} onOpenChange={onClose}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance flex items-center gap-2 font-mono">
            {item.transactionId}
            <span className={cn('text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full', sc.color, sc.bg)}>
              {sc.label}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-1">
          {/* Key info grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {[
              { icon: DollarSign,    label: 'Amount',        value: `${item.currency} ${item.amount.toLocaleString()}`, bold: true },
              { icon: Tag,           label: 'Category',      value: item.category },
              { icon: CalendarClock, label: 'Created',       value: new Date(item.createdAt).toLocaleDateString() },
              { icon: FileText,      label: 'Run',           value: item.runId },
              { icon: Building2,     label: 'Source System', value: item.sourceSystem },
              { icon: TrendingUp,    label: 'Ageing',        value: `${item.ageingDays} day${item.ageingDays !== 1 ? 's' : ''}` },
            ].map(({ icon: Icon, label, value, bold }) => (
              <div key={label} className="bg-muted/30 rounded-xl border border-border/50 p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Icon className="w-3 h-3 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">{label}</span>
                </div>
                <p className={cn('text-xs', bold ? 'font-bold text-foreground text-sm' : 'font-medium text-foreground')}>{value}</p>
              </div>
            ))}
          </div>

          {/* Priority + assignee */}
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className={cn('flex items-center gap-1.5 text-xs font-semibold', pc.color)}>
                <span className={cn('w-2 h-2 rounded-full', pc.dot)} />
                {pc.label} Priority
              </div>
              <div className={cn('text-xs font-medium px-2 py-0.5 rounded-lg', cat.color, cat.bg)}>{item.category}</div>
            </div>
            <AvatarChip initials={item.assigneeInitials} name={item.assigneeName} />
          </div>

          {/* Ageing bar */}
          {(item.status === 'pending' || item.status === 'escalated') && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Ageing ({item.ageingDays}d of 7d SLA)</span>
                <span className={cn('font-semibold', getAgeColor(item.ageingDays, item.status))}>{item.ageingDays >= 5 ? 'SLA Breached' : item.ageingDays >= 3 ? 'Approaching SLA' : 'Within SLA'}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div className={cn('h-full rounded-full transition-all', getAgeBarColor(item.ageingDays))}
                  style={{ width: `${Math.min(100, (item.ageingDays / 7) * 100)}%` }} />
              </div>
              {item.dueDate && (
                <p className="text-[11px] text-muted-foreground">Due {new Date(item.dueDate).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              )}
            </div>
          )}

          {/* Description */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Description</p>
            <div className="bg-muted/30 border border-border/50 rounded-xl p-3">
              <p className="text-sm text-foreground text-pretty leading-relaxed">{item.description}</p>
            </div>
          </div>

          {/* Escalation reason */}
          {item.escalationReason && (
            <div className="flex items-start gap-2.5 bg-destructive/5 border border-destructive/20 rounded-xl p-3">
              <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-destructive mb-0.5">Escalation Reason</p>
                <p className="text-xs text-foreground text-pretty">{item.escalationReason}</p>
              </div>
            </div>
          )}

          {/* Resolution */}
          {item.resolvedAt && (
            <div className="flex items-start gap-2.5 bg-emerald-400/5 border border-[hsl(var(--success)/0.2)] rounded-xl p-3">
              <CheckCircle2 className="w-4 h-4 text-[hsl(var(--success))] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-[hsl(var(--success))] mb-0.5">Resolved — {item.resolutionType}</p>
                <p className="text-[11px] text-muted-foreground">{new Date(item.resolvedAt).toLocaleString()}</p>
              </div>
            </div>
          )}

          <Separator />

          {/* Audit timeline */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-4">Activity Timeline</p>
            <div className="relative">
              <div className="absolute left-[11px] top-3 bottom-3 w-0.5 bg-border" />
              <div className="space-y-4">
                {item.auditTrail.map((evt, i) => {
                  const isLast = i === item.auditTrail.length - 1;
                  const isSystem = evt.actor === 'System';
                  return (
                    <div key={i} className="flex gap-4">
                      <div className={cn(
                        'w-6 h-6 rounded-full flex items-center justify-center shrink-0 relative z-10 border-2 mt-0.5',
                        isLast ? 'bg-primary border-primary' :
                        isSystem ? 'bg-muted border-border' :
                        'bg-[hsl(var(--success))] border-[hsl(var(--success))]',
                      )}>
                        {isLast
                          ? <Circle className="w-2.5 h-2.5 text-primary-foreground" />
                          : isSystem
                          ? <Circle className="w-2.5 h-2.5 text-muted-foreground" />
                          : <CheckCircle2 className="w-3 h-3 text-white" />
                        }
                      </div>
                      <div className="flex-1 min-w-0 pb-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="text-xs font-semibold text-foreground">{evt.action}</span>
                          <span className={cn('text-[10px] font-medium', isSystem ? 'text-muted-foreground' : 'text-primary')}>
                            {evt.actor}
                          </span>
                          <span className="text-[10px] text-muted-foreground tabular-nums ml-auto">
                            {new Date(evt.ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        {evt.note && (
                          <p className="text-xs text-muted-foreground bg-muted/20 rounded-lg px-3 py-2 text-pretty border border-border/30">{evt.note}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 flex-wrap pt-2">
          <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
          {item.status === 'pending' && (
            <>
              <Button variant="outline" size="sm" onClick={() => { onClose(); onAssign(item); }}>
                <UserPlus className="w-3.5 h-3.5 mr-1.5" />{item.assigneeName ? 'Reassign' : 'Assign'}
              </Button>
              <Button variant="outline" size="sm" className="text-orange-400 border-orange-400/40 hover:bg-orange-400/10"
                onClick={() => { onClose(); onEscalate(item); }}>
                <ArrowUpRight className="w-3.5 h-3.5 mr-1.5" />Escalate
              </Button>
              <Button size="sm" onClick={() => { onClose(); onResolve(item); }}>
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />Resolve
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Resolve Dialog ───────────────────────────────────────────────────────────

function ResolveDialog({ item, onClose }: { item: RichSuspenseItem | null; onClose: () => void }) {
  const [resType, setResType] = useState('');
  const [notes, setNotes]     = useState('');
  const [notify, setNotify]   = useState(true);
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    if (!resType) { toast.error('Select a resolution type'); return; }
    if (!notes.trim()) { toast.error('Resolution notes are required'); return; }
    setLoading(true);
    await new Promise(r => setTimeout(r, 850));
    setLoading(false);
    toast.success('Suspense item resolved', { description: `${item?.transactionId} — ${resType}` });
    onClose();
  };

  if (!item) return null;
  const pc = PRIORITY_CFG[item.priority] ?? PRIORITY_CFG.medium;

  return (
    <Dialog open={!!item} onOpenChange={onClose}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[hsl(var(--success))]" />Resolve Suspense Item
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {/* Summary */}
          <div className="bg-muted/30 border border-border rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-semibold text-foreground">{item.transactionId}</span>
              <span className={cn('text-[10px] font-semibold', pc.color, 'flex items-center gap-1')}>
                <span className={cn('w-1.5 h-1.5 rounded-full', pc.dot)} />{pc.label}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{item.category}</span>
              <span className="font-bold">{item.currency} {item.amount.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Aged</span>
              <span className={cn('font-medium', getAgeColor(item.ageingDays, item.status))}>{item.ageingDays}d</span>
            </div>
          </div>

          {/* Resolution type */}
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Resolution Type</Label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { v: 'Manually matched',     label: 'Manually Matched'     },
                { v: 'Write-off',            label: 'Write-off'            },
                { v: 'Adjustment',           label: 'Adjustment'           },
                { v: 'Transaction reversed', label: 'Transaction Reversed' },
                { v: 'Cancelled',            label: 'Cancelled'            },
                { v: 'Timing difference',    label: 'Timing Difference'    },
              ].map(o => (
                <button key={o.v} type="button"
                  onClick={() => setResType(o.v)}
                  className={cn('rounded-lg border py-2 px-3 text-xs font-medium transition-all text-left',
                    resType === o.v ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted/30',
                  )}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Resolution Notes <span className="text-muted-foreground text-xs">(required)</span></Label>
            <Textarea
              placeholder="Describe how the item was resolved, what was confirmed, and any follow-up actions…"
              value={notes} onChange={e => setNotes(e.target.value)}
              className="h-24 resize-none"
            />
          </div>

          {/* Notify toggle */}
          <div className="flex items-center gap-3 bg-muted/20 rounded-xl border border-border px-3 py-2.5">
            <Bell className="w-4 h-4 text-muted-foreground shrink-0" />
            <span className="text-xs text-foreground flex-1">Notify assignee on resolution</span>
            <button type="button" onClick={() => setNotify(!notify)}
              className={cn('w-9 h-5 rounded-full transition-colors relative shrink-0', notify ? 'bg-primary' : 'bg-muted border border-border')}>
              <span className={cn('absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform', notify ? 'translate-x-4' : 'translate-x-0.5')} />
            </button>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button onClick={handle} disabled={loading} className="gap-1.5">
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            {loading ? 'Resolving…' : 'Mark Resolved'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Assign Dialog ────────────────────────────────────────────────────────────

function AssignDialog({ item, onClose }: { item: RichSuspenseItem | null; onClose: () => void }) {
  const [selected, setSelected] = useState('');
  const [priority, setPriority] = useState(item?.priority ?? 'medium');
  const [note, setNote]         = useState('');
  const [loading, setLoading]   = useState(false);

  const handle = async () => {
    if (!selected) { toast.error('Select a team member'); return; }
    setLoading(true);
    await new Promise(r => setTimeout(r, 750));
    setLoading(false);
    const member = TEAM_MEMBERS.find(m => m.id === selected);
    toast.success(`Assigned to ${member?.name}`, { description: item?.transactionId });
    onClose();
  };

  if (!item) return null;

  return (
    <Dialog open={!!item} onOpenChange={onClose}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-primary" />{item.assigneeName ? 'Reassign' : 'Assign'} Suspense Item
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="bg-muted/30 border border-border rounded-xl px-3 py-2">
            <p className="text-xs font-mono font-semibold">{item.transactionId}</p>
            <p className="text-[11px] text-muted-foreground">{item.currency} {item.amount.toLocaleString()} · {item.category}</p>
          </div>

          {/* Team member cards */}
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Assign to</Label>
            <div className="space-y-2">
              {TEAM_MEMBERS.map(m => (
                <button key={m.id} type="button"
                  onClick={() => setSelected(m.id)}
                  className={cn('w-full flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all',
                    selected === m.id ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/20',
                    m.id === item.assigneeId && 'opacity-50',
                  )}>
                  <div className="w-8 h-8 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                    {m.initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-foreground">
                      {m.name} {m.id === item.assigneeId && <span className="text-muted-foreground font-normal">(current)</span>}
                    </p>
                    <p className="text-[10px] text-muted-foreground">{m.title}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] text-muted-foreground">Workload</p>
                    <p className={cn('text-xs font-semibold tabular-nums', m.load >= 6 ? 'text-destructive' : m.load >= 4 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(var(--success))]')}>{m.load} items</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Priority */}
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Priority</Label>
            <div className="grid grid-cols-4 gap-2">
              {(['critical','high','medium','low'] as const).map(p => (
                <button key={p} type="button" onClick={() => setPriority(p)}
                  className={cn('rounded-lg border py-2 text-xs font-medium capitalize transition-all',
                    priority === p ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted/20',
                  )}>{p}</button>
              ))}
            </div>
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Note to assignee <span className="text-muted-foreground text-xs">(optional)</span></Label>
            <Textarea placeholder="Add context or specific instructions…" value={note} onChange={e => setNote(e.target.value)} className="h-20 resize-none" />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button onClick={handle} disabled={loading} className="gap-1.5">
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
            {loading ? 'Assigning…' : 'Assign'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Escalate Dialog ──────────────────────────────────────────────────────────

function EscalateDialog({ item, onClose }: { item: RichSuspenseItem | null; onClose: () => void }) {
  const [level, setLevel]       = useState('team_lead');
  const [reason, setReason]     = useState('');
  const [loading, setLoading]   = useState(false);

  const LEVELS = [
    { v: 'team_lead',   label: 'Team Lead',       desc: 'Escalate within reconciliation team' },
    { v: 'risk',        label: 'Risk Officer',     desc: 'Risk & compliance review required'   },
    { v: 'management',  label: 'Management',       desc: 'Senior management decision required' },
    { v: 'compliance',  label: 'Compliance',       desc: 'Regulatory / AML / sanctions review' },
  ];

  const handle = async () => {
    if (!reason.trim()) { toast.error('Escalation reason is required'); return; }
    setLoading(true);
    await new Promise(r => setTimeout(r, 800));
    setLoading(false);
    const lbl = LEVELS.find(l => l.v === level)?.label;
    toast.warning(`Escalated to ${lbl}`, { description: item?.transactionId });
    onClose();
  };

  if (!item) return null;

  return (
    <Dialog open={!!item} onOpenChange={onClose}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4 text-orange-400" />Escalate Suspense Item
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="bg-muted/30 border border-border rounded-xl px-3 py-2">
            <p className="text-xs font-mono font-semibold">{item.transactionId}</p>
            <p className="text-[11px] text-muted-foreground">{item.currency} {item.amount.toLocaleString()} · {item.ageingDays}d aged</p>
          </div>

          {/* SLA warning if aged */}
          {item.ageingDays >= 3 && (
            <div className="flex items-start gap-2.5 bg-destructive/5 border border-destructive/20 rounded-xl p-3">
              <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-xs text-foreground text-pretty">
                <span className="font-semibold">SLA Impact: </span>
                This item is {item.ageingDays >= 5 ? 'past SLA deadline' : 'approaching SLA breach'} at {item.ageingDays} days. Escalation will trigger priority notifications.
              </p>
            </div>
          )}

          {/* Escalation level */}
          <div className="space-y-2">
            <Label className="text-sm font-normal">Escalation Level</Label>
            {LEVELS.map(l => (
              <button key={l.v} type="button" onClick={() => setLevel(l.v)}
                className={cn('w-full flex items-start gap-3 rounded-xl border px-3 py-3 text-left transition-all',
                  level === l.v ? 'border-orange-400/60 bg-orange-400/5' : 'border-border hover:bg-muted/20',
                )}>
                <div className={cn('w-4 h-4 rounded-full border-2 mt-0.5 shrink-0 flex items-center justify-center',
                  level === l.v ? 'border-orange-400' : 'border-border')}>
                  {level === l.v && <div className="w-2 h-2 rounded-full bg-orange-400" />}
                </div>
                <div>
                  <p className={cn('text-xs font-semibold', level === l.v ? 'text-orange-400' : 'text-foreground')}>{l.label}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{l.desc}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Reason */}
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Escalation Reason <span className="text-muted-foreground text-xs">(required)</span></Label>
            <Textarea
              placeholder="Describe why this item needs escalation and what decision is required…"
              value={reason} onChange={e => setReason(e.target.value)}
              className="h-24 resize-none"
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button className="gap-1.5 bg-orange-500 hover:bg-orange-600 text-white" onClick={handle} disabled={loading}>
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
            {loading ? 'Escalating…' : 'Escalate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function SuspensePage() {
  const [detailItem,   setDetailItem]   = useState<RichSuspenseItem | null>(null);
  const [resolveItem,  setResolveItem]  = useState<RichSuspenseItem | null>(null);
  const [assignItem,   setAssignItem]   = useState<RichSuspenseItem | null>(null);
  const [escalateItem, setEscalateItem] = useState<RichSuspenseItem | null>(null);

  // Filters
  const [search,      setSearch]      = useState('');
  const [statusTab,   setStatusTab]   = useState('all');
  const [catFilter,   setCatFilter]   = useState('all');
  const [ageFilter,   setAgeFilter]   = useState('all');
  const [sortBy,      setSortBy]      = useState('ageing_desc');

  // Bulk select
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // KPIs
  const kpis = useMemo(() => {
    const pending   = ITEMS.filter(i => i.status === 'pending');
    const totalAmt  = pending.reduce((s, i) => s + i.amount, 0);
    const avgAge    = pending.length ? Math.round(pending.reduce((s, i) => s + i.ageingDays, 0) / pending.length) : 0;
    return {
      total:      ITEMS.length,
      pending:    pending.length,
      escalated:  ITEMS.filter(i => i.status === 'escalated').length,
      resolved:   ITEMS.filter(i => i.status === 'resolved').length,
      criticalAged: ITEMS.filter(i => i.status === 'pending' && i.ageingDays >= 5).length,
      totalAmt,
      avgAge,
    };
  }, []);

  // Filtered + sorted
  const filtered = useMemo(() => {
    let list = ITEMS.filter(i => {
      const s  = search.toLowerCase();
      const ms = !s || i.transactionId.toLowerCase().includes(s) || i.description.toLowerCase().includes(s) || (i.assigneeName ?? '').toLowerCase().includes(s);
      const mst = statusTab === 'all' || i.status === statusTab;
      const mcat = catFilter === 'all' || i.category === catFilter;
      const mage = ageFilter === 'all'
        || (ageFilter === 'today'  && i.ageingDays === 0)
        || (ageFilter === 'gte3'   && i.ageingDays >= 3)
        || (ageFilter === 'gte5'   && i.ageingDays >= 5);
      return ms && mst && mcat && mage;
    });

    switch (sortBy) {
      case 'ageing_desc': list = [...list].sort((a, b) => b.ageingDays - a.ageingDays); break;
      case 'amount_desc': list = [...list].sort((a, b) => b.amount - a.amount); break;
      case 'created_desc': list = [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); break;
      case 'priority': {
        const order = { critical: 0, high: 1, medium: 2, low: 3 };
        list = [...list].sort((a, b) => (order[a.priority] ?? 3) - (order[b.priority] ?? 3));
        break;
      }
    }
    return list;
  }, [search, statusTab, catFilter, ageFilter, sortBy]);

  const toggleSelect = useCallback((id: string) => {
    setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }, []);

  const allChecked = selected.size > 0 && filtered.filter(i => i.status === 'pending').every(i => selected.has(i.id));

  const categories = useMemo(() => Array.from(new Set(ITEMS.map(i => i.category))), []);
  const criticalAged = ITEMS.filter(i => i.status === 'pending' && i.ageingDays >= 5);

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Suspense Queue"
          guideKey="suspense"
          description="Unresolved suspense items requiring investigation, assignment, and resolution"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="h-8 text-muted-foreground" onClick={() => toast.info('Refreshing queue…')}>
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
              <Button variant="secondary" size="sm" onClick={() => toast.success('CSV export started')}>
                <Download className="w-4 h-4 mr-1.5" />Export CSV
              </Button>
            </div>
          }
        >
          <div className="space-y-5">

            {/* ── KPI strip ── */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Total Items',   value: kpis.total,       color: 'text-foreground',                  delta: null },
                { label: 'Pending',       value: kpis.pending,     color: 'text-[hsl(var(--warning))]',       delta: null },
                { label: 'Escalated',     value: kpis.escalated,   color: 'text-destructive',                  delta: null },
                { label: 'Resolved',      value: kpis.resolved,    color: 'text-[hsl(var(--success))]',       delta: null },
                { label: 'Critical Aged', value: kpis.criticalAged, color: kpis.criticalAged > 0 ? 'text-destructive' : 'text-[hsl(var(--success))]', delta: null },
                { label: 'Avg Age (pending)', value: `${kpis.avgAge}d`, color: kpis.avgAge >= 3 ? 'text-[hsl(var(--warning))]' : 'text-foreground', delta: null },
              ].map(k => (
                <Card key={k.label} className="h-full">
                  <CardContent className="p-4">
                    <p className="text-[10px] text-muted-foreground">{k.label}</p>
                    <p className={cn('text-2xl font-bold tabular-nums mt-0.5', k.color)}>{k.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* ── Aged spotlight banner ── */}
            {criticalAged.length > 0 && (
              <div className="flex items-start gap-3 bg-destructive/5 border border-destructive/25 rounded-xl p-4">
                <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-destructive">
                    {criticalAged.length} item{criticalAged.length !== 1 ? 's' : ''} past SLA deadline
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 text-pretty">
                    The following items have exceeded the 5-day SLA:{' '}
                    {criticalAged.map(i => i.transactionId).join(', ')}. Immediate action required.
                  </p>
                </div>
                <Button size="sm" variant="outline" className="shrink-0 text-destructive border-destructive/40 hover:bg-destructive/10"
                  onClick={() => setAgeFilter('gte5')}>
                  View All <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            )}

            {/* ── Filter bar ── */}
            <div className="flex flex-col md:flex-row gap-2 flex-wrap">
              <div className="relative flex-1 min-w-0 md:max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input placeholder="Search transaction or assignee…" value={search}
                  onChange={e => setSearch(e.target.value)} className="pl-9 h-8 text-sm" />
              </div>
              <Tabs value={statusTab} onValueChange={v => { setStatusTab(v); setSelected(new Set()); }}>
                <TabsList className="h-8 bg-muted/30 border border-border">
                  <TabsTrigger value="all"       className="text-xs px-3 h-6">All</TabsTrigger>
                  <TabsTrigger value="pending"   className="text-xs px-3 h-6">Pending</TabsTrigger>
                  <TabsTrigger value="escalated" className="text-xs px-3 h-6">Escalated</TabsTrigger>
                  <TabsTrigger value="resolved"  className="text-xs px-3 h-6">Resolved</TabsTrigger>
                </TabsList>
              </Tabs>
              <Select value={catFilter} onValueChange={setCatFilter}>
                <SelectTrigger className="h-8 w-full md:w-40 text-xs">
                  <Tag className="w-3 h-3 mr-1.5 text-muted-foreground" /><SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={ageFilter} onValueChange={setAgeFilter}>
                <SelectTrigger className="h-8 w-full md:w-32 text-xs">
                  <Filter className="w-3 h-3 mr-1.5 text-muted-foreground" /><SelectValue placeholder="Ageing" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any Age</SelectItem>
                  <SelectItem value="today">Today (0d)</SelectItem>
                  <SelectItem value="gte3">≥ 3 days</SelectItem>
                  <SelectItem value="gte5">≥ 5 days (SLA)</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="h-8 w-full md:w-40 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ageing_desc">Oldest First</SelectItem>
                  <SelectItem value="amount_desc">Largest Amount</SelectItem>
                  <SelectItem value="created_desc">Newest First</SelectItem>
                  <SelectItem value="priority">Priority</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* ── Bulk action bar ── */}
            {selected.size > 0 && (
              <div className="flex items-center gap-3 bg-primary/5 border border-primary/25 rounded-xl px-4 py-2.5">
                <span className="text-xs font-semibold text-primary">{selected.size} selected</span>
                <Separator orientation="vertical" className="h-4" />
                <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { toast.success(`Bulk assign — ${selected.size} items`); setSelected(new Set()); }}>
                  <UserPlus className="w-3.5 h-3.5 mr-1.5" />Bulk Assign
                </Button>
                <Button size="sm" variant="ghost" className="h-7 text-xs text-orange-400" onClick={() => { toast.warning(`Bulk escalate — ${selected.size} items`); setSelected(new Set()); }}>
                  <ArrowUpRight className="w-3.5 h-3.5 mr-1.5" />Bulk Escalate
                </Button>
                <Button size="sm" variant="ghost" className="h-7 text-xs text-muted-foreground ml-auto" onClick={() => setSelected(new Set())}>
                  Clear
                </Button>
              </div>
            )}

            {/* ── Main table ── */}
            <Card>
              <CardContent className="p-0">
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-max">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="px-4 py-3 whitespace-nowrap w-10">
                          <input type="checkbox" className="rounded border-border"
                            checked={allChecked}
                            onChange={e => {
                              if (e.target.checked) setSelected(new Set(filtered.filter(i => i.status === 'pending').map(i => i.id)));
                              else setSelected(new Set());
                            }} />
                        </th>
                        {['Priority','Transaction','Amount','Category','Ageing','Assignee','Status','Due Date','Actions'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map(item => {
                        const sc  = STATUS_CFG[item.status]    ?? STATUS_CFG.pending;
                        const pc  = PRIORITY_CFG[item.priority] ?? PRIORITY_CFG.medium;
                        const cat = CATEGORY_CFG[item.category] ?? { color: 'text-muted-foreground', bg: 'bg-muted/30' };
                        const isSel = selected.has(item.id);

                        return (
                          <tr key={item.id}
                            onClick={() => setDetailItem(item)}
                            className={cn('border-b border-border last:border-0 hover:bg-muted/20 transition-colors cursor-pointer group',
                              isSel && 'bg-primary/5',
                            )}>
                            {/* Checkbox */}
                            <td className="px-4 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                              {item.status === 'pending' && (
                                <input type="checkbox" className="rounded border-border"
                                  checked={isSel} onChange={() => toggleSelect(item.id)} />
                              )}
                            </td>

                            {/* Priority */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className={cn('w-2.5 h-2.5 rounded-full shrink-0', pc.dot)} />
                                <span className={cn('text-[11px] font-semibold', pc.color)}>{pc.label}</span>
                              </div>
                            </td>

                            {/* Transaction */}
                            <td className="px-4 py-3 whitespace-nowrap max-w-[180px]">
                              <p className="text-xs font-mono font-semibold text-foreground truncate">{item.transactionId}</p>
                              <p className="text-[10px] text-muted-foreground">{item.sourceSystem}</p>
                            </td>

                            {/* Amount */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="text-sm font-bold tabular-nums">{item.currency} {item.amount.toLocaleString()}</span>
                            </td>

                            {/* Category */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={cn('text-[11px] font-medium px-2 py-0.5 rounded-lg', cat.color, cat.bg)}>
                                {item.category}
                              </span>
                            </td>

                            {/* Ageing */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="space-y-1 w-20">
                                <div className="flex items-center justify-between">
                                  <span className={cn('text-xs font-semibold tabular-nums', getAgeColor(item.ageingDays, item.status))}>
                                    {item.ageingDays}d
                                  </span>
                                  {item.ageingDays >= 5 && item.status === 'pending' && (
                                    <AlertTriangle className="w-3 h-3 text-destructive" />
                                  )}
                                </div>
                                <Progress value={Math.min(100, (item.ageingDays / 7) * 100)}
                                  className={cn('h-1', item.ageingDays >= 5 ? '[&>div]:bg-destructive' : item.ageingDays >= 3 ? '[&>div]:bg-amber-400' : '[&>div]:bg-emerald-400')} />
                              </div>
                            </td>

                            {/* Assignee */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <AvatarChip initials={item.assigneeInitials} name={item.assigneeName} />
                            </td>

                            {/* Status */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded-full', sc.color, sc.bg)}>
                                {sc.label}
                              </span>
                            </td>

                            {/* Due date */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              {item.dueDate
                                ? <span className={cn('text-xs tabular-nums', new Date(item.dueDate) < new Date() ? 'text-destructive font-semibold' : 'text-muted-foreground')}>
                                    {new Date(item.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                                  </span>
                                : <span className="text-xs text-muted-foreground">—</span>
                              }
                            </td>

                            {/* Actions */}
                            <td className="px-4 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDetailItem(item)}>
                                  <Eye className="w-3.5 h-3.5" />
                                </Button>
                                {item.status === 'pending' && (
                                  <>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-[hsl(var(--success))]"
                                      onClick={() => setResolveItem(item)}>
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-primary"
                                      onClick={() => setAssignItem(item)}>
                                      <UserPlus className="w-3.5 h-3.5" />
                                    </Button>
                                  </>
                                )}
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-7 w-7"><MoreVertical className="w-3.5 h-3.5" /></Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => setDetailItem(item)}><Eye className="w-3.5 h-3.5 mr-2" />View Detail</DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    {item.status === 'pending' && (<>
                                      <DropdownMenuItem onClick={() => setResolveItem(item)}><CheckCircle2 className="w-3.5 h-3.5 mr-2" />Resolve</DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => setAssignItem(item)}><UserPlus className="w-3.5 h-3.5 mr-2" />{item.assigneeName ? 'Reassign' : 'Assign'}</DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => setEscalateItem(item)} className="text-orange-400"><ArrowUpRight className="w-3.5 h-3.5 mr-2" />Escalate</DropdownMenuItem>
                                    </>)}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => toast.info(`Copied ${item.transactionId}`)}>
                                      <FileText className="w-3.5 h-3.5 mr-2" />Copy Transaction ID
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filtered.length === 0 && (
                        <tr>
                          <td colSpan={10} className="px-4 py-16 text-center">
                            <Search className="w-8 h-8 mx-auto mb-2 text-muted-foreground opacity-30" />
                            <p className="text-sm text-muted-foreground">No items match your filters</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* ── Category breakdown ── */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-balance flex items-center gap-2">
                  <Tag className="w-4 h-4 text-primary" />Pending by Category
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-3">
                {categories.map(cat => {
                  const catItems = ITEMS.filter(i => i.category === cat && i.status === 'pending');
                  if (catItems.length === 0) return null;
                  const cfg = CATEGORY_CFG[cat] ?? { color: 'text-muted-foreground', bg: 'bg-muted/30' };
                  const total = ITEMS.filter(i => i.status === 'pending').length;
                  const pct   = total > 0 ? Math.round((catItems.length / total) * 100) : 0;
                  const totalAmt = catItems.reduce((s, i) => s + i.amount, 0);
                  return (
                    <div key={cat} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={cn('text-xs font-medium px-2 py-0.5 rounded-lg', cfg.color, cfg.bg)}>{cat}</span>
                          <span className="text-xs text-muted-foreground">{catItems.length} item{catItems.length !== 1 ? 's' : ''}</span>
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          <span className="text-muted-foreground tabular-nums">
                            {catItems[0]?.currency} {totalAmt.toLocaleString()}
                          </span>
                          <span className="font-semibold text-foreground w-8 text-right">{pct}%</span>
                        </div>
                      </div>
                      <Progress value={pct} className="h-1.5" />
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          {/* ── Dialogs ── */}
          <ItemDetailDialog
            item={detailItem}
            onClose={() => setDetailItem(null)}
            onResolve={i => { setDetailItem(null); setResolveItem(i); }}
            onAssign={i => { setDetailItem(null); setAssignItem(i); }}
            onEscalate={i => { setDetailItem(null); setEscalateItem(i); }}
          />
          <ResolveDialog  item={resolveItem}  onClose={() => setResolveItem(null)}  />
          <AssignDialog   item={assignItem}   onClose={() => setAssignItem(null)}   />
          <EscalateDialog item={escalateItem} onClose={() => setEscalateItem(null)} />
        </PageShell>
      )}
    </AppLayout>
  );
}
