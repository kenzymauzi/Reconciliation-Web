import { useState, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import {
  ArrowLeft, AlertTriangle, Clock, Users, Tag, CheckCircle2,
  ArrowUpRight, Paperclip, Send, Lock, Globe, User,
  ChevronDown, FileText, Banknote, Activity, MessageSquare,
  TriangleAlert, Info, Pencil, RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { mockExceptions, mockTeams, mockTeamMembers } from '@/lib/mock-exceptions';
import type {
  WorkflowException, ExceptionPriority, ExceptionStatus,
  ExceptionCategory, ExceptionTimelineEvent, NoteVisibility,
  ExceptionResolution,
} from '@/types/types';

// ─── Config ───────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<ExceptionCategory, string> = {
  amount_mismatch: 'Amount Mismatch', missing_entry: 'Missing Entry',
  duplicate: 'Duplicate', timing: 'Timing', fx_rate: 'FX Rate', counterparty: 'Counterparty',
};

const PRIORITY_CONFIG: Record<ExceptionPriority, { label: string; color: string; bg: string }> = {
  critical: { label: 'Critical', color: 'text-red-400',    bg: 'bg-red-500/15' },
  high:     { label: 'High',     color: 'text-amber-400',  bg: 'bg-amber-500/15' },
  medium:   { label: 'Medium',   color: 'text-blue-400',   bg: 'bg-blue-500/15' },
  low:      { label: 'Low',      color: 'text-slate-400',  bg: 'bg-slate-500/15' },
};

const STATUS_CONFIG: Record<ExceptionStatus, { label: string; color: string; bg: string }> = {
  open:             { label: 'Open',             color: 'text-slate-300',   bg: 'bg-slate-500/15' },
  assigned:         { label: 'Assigned',         color: 'text-blue-400',    bg: 'bg-blue-500/15' },
  in_progress:      { label: 'In Progress',      color: 'text-cyan-400',    bg: 'bg-cyan-500/15' },
  in_review:        { label: 'In Review',        color: 'text-purple-400',  bg: 'bg-purple-500/15' },
  pending_approval: { label: 'Pending Approval', color: 'text-amber-400',   bg: 'bg-amber-500/15' },
  resolved:         { label: 'Resolved',         color: 'text-emerald-400', bg: 'bg-emerald-500/15' },
  escalated:        { label: 'Escalated',        color: 'text-red-400',     bg: 'bg-red-500/15' },
  rejected:         { label: 'Rejected',         color: 'text-rose-400',    bg: 'bg-rose-500/15' },
};

const TIMELINE_ICONS: Record<ExceptionTimelineEvent['type'], React.ComponentType<{ className?: string }>> = {
  created:          Info,
  assigned:         User,
  reassigned:       Users,
  status_changed:   RefreshCw,
  priority_changed: Tag,
  comment_added:    MessageSquare,
  escalated:        TriangleAlert,
  resolved:         CheckCircle2,
  rejected:         AlertTriangle,
  attachment_added: Paperclip,
};

const TIMELINE_COLORS: Record<ExceptionTimelineEvent['type'], string> = {
  created:          'bg-slate-500/20 text-slate-400',
  assigned:         'bg-blue-500/20 text-blue-400',
  reassigned:       'bg-indigo-500/20 text-indigo-400',
  status_changed:   'bg-purple-500/20 text-purple-400',
  priority_changed: 'bg-amber-500/20 text-amber-400',
  comment_added:    'bg-teal-500/20 text-teal-400',
  escalated:        'bg-red-500/20 text-red-400',
  resolved:         'bg-emerald-500/20 text-emerald-400',
  rejected:         'bg-rose-500/20 text-rose-400',
  attachment_added: 'bg-cyan-500/20 text-cyan-400',
};

// ─── Assign dialog ────────────────────────────────────────────────────────────

interface AssignDialogProps {
  open: boolean;
  exc: WorkflowException;
  onClose: () => void;
  onAssign: (assigneeId: string, assigneeName: string, teamId?: string, teamName?: string) => void;
}

function AssignDialog({ open, exc, onClose, onAssign }: AssignDialogProps) {
  const [mode, setMode] = useState<'user' | 'team'>('user');
  const [userId, setUserId] = useState(exc.assigneeId ?? '');
  const [teamId, setTeamId] = useState(exc.teamId ?? '');

  const submit = () => {
    if (mode === 'user') {
      const u = mockTeamMembers.find(m => m.id === userId);
      if (!u) { toast.error('Select a user'); return; }
      onAssign(u.id, u.name);
    } else {
      const t = mockTeams.find(t => t.id === teamId);
      if (!t) { toast.error('Select a team'); return; }
      // pick first available member for individual assignment
      const member = t.members.sort((a, b) => (a.assignedCount ?? 0) - (b.assignedCount ?? 0))[0];
      onAssign(member?.id ?? '', member?.name ?? '', t.id, t.name);
    }
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md bg-card border-border/60">
        <DialogHeader><DialogTitle className="text-foreground">Reassign Exception</DialogTitle></DialogHeader>
        <div className="space-y-4 py-2">
          <div className="flex gap-2">
            {(['user', 'team'] as const).map(m => (
              <Button key={m} size="sm" variant={mode === m ? 'default' : 'outline'} onClick={() => setMode(m)}>
                {m === 'user' ? <User className="w-3.5 h-3.5 mr-1.5" /> : <Users className="w-3.5 h-3.5 mr-1.5" />}
                {m === 'user' ? 'User' : 'Team'}
              </Button>
            ))}
          </div>
          {mode === 'user' ? (
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Analyst</Label>
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select analyst…" /></SelectTrigger>
                <SelectContent>
                  {mockTeamMembers.map(m => (
                    <SelectItem key={m.id} value={m.id}>
                      <span>{m.name}</span>
                      <span className="ml-2 text-muted-foreground text-xs">{m.assignedCount} assigned</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Team</Label>
              <Select value={teamId} onValueChange={setTeamId}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select team…" /></SelectTrigger>
                <SelectContent>
                  {mockTeams.map(t => (
                    <SelectItem key={t.id} value={t.id}>
                      <span>{t.name}</span>
                      <span className="ml-2 text-muted-foreground text-xs">{t.currentLoad}/{t.capacityLimit}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={submit}>Assign</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Resolution dialog ────────────────────────────────────────────────────────

interface ResolutionDialogProps {
  open: boolean;
  onClose: () => void;
  onResolve: (type: string, justification: string) => void;
}

function ResolutionDialog({ open, onClose, onResolve }: ResolutionDialogProps) {
  const [type, setType] = useState('write_off');
  const [justification, setJustification] = useState('');
  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg bg-card border-border/60">
        <DialogHeader><DialogTitle className="text-foreground">Resolve Exception</DialogTitle></DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Resolution Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="write_off">Write-Off</SelectItem>
                <SelectItem value="adjustment">Adjustment</SelectItem>
                <SelectItem value="manual_match">Manual Match</SelectItem>
                <SelectItem value="duplicate_removal">Duplicate Removal</SelectItem>
                <SelectItem value="timing_difference">Timing Difference</SelectItem>
                <SelectItem value="data_error">Data Error</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Justification <span className="text-red-400">*</span></Label>
            <Textarea
              placeholder="Provide a clear justification for this resolution…"
              value={justification}
              onChange={e => setJustification(e.target.value)}
              rows={4}
              className="text-sm resize-none bg-background"
            />
          </div>
          <div className="rounded-lg border border-border/50 bg-amber-500/5 p-3">
            <p className="text-xs text-amber-400 font-medium mb-1">Resolution requires approval</p>
            <p className="text-xs text-muted-foreground">This exception will enter the approval workflow before being marked resolved.</p>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={() => {
            if (!justification.trim()) { toast.error('Justification is required'); return; }
            onResolve(type, justification);
          }}>
            Submit for Approval
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Timeline event ───────────────────────────────────────────────────────────

function TimelineEvent({ event }: { event: ExceptionTimelineEvent }) {
  const Icon = TIMELINE_ICONS[event.type];
  const color = TIMELINE_COLORS[event.type];
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center gap-1">
        <div className={cn('w-7 h-7 rounded-full flex items-center justify-center shrink-0', color)}>
          <Icon className="w-3.5 h-3.5" />
        </div>
        <div className="w-px flex-1 bg-border/40 min-h-[12px]" />
      </div>
      <div className="pb-4 min-w-0 pt-0.5">
        <p className="text-sm text-foreground">{event.description}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {event.actorName} · {new Date(event.createdAt).toLocaleString()}
        </p>
      </div>
    </div>
  );
}

// ─── Comment item ─────────────────────────────────────────────────────────────

function CommentItem({ comment }: { comment: WorkflowException['comments'][0] }) {
  const isInternal = comment.visibility === 'internal';
  return (
    <div className={cn('rounded-lg p-3 border', isInternal ? 'border-border/40 bg-muted/20' : 'border-blue-500/20 bg-blue-500/5')}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-primary/15 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
            {comment.authorName.split(' ').map(n => n[0]).join('')}
          </div>
          <span className="text-xs font-semibold text-foreground">{comment.authorName}</span>
          <span className="text-[11px] text-muted-foreground">{new Date(comment.createdAt).toLocaleString()}</span>
        </div>
        <div className={cn('inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full',
          isInternal ? 'bg-slate-500/15 text-slate-400' : 'bg-blue-500/15 text-blue-400')}>
          {isInternal ? <Lock className="w-2.5 h-2.5" /> : <Globe className="w-2.5 h-2.5" />}
          {isInternal ? 'Internal' : 'External'}
        </div>
      </div>
      <p className="text-sm text-foreground whitespace-pre-wrap">{comment.content}</p>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ExceptionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [exc, setExc] = useState<WorkflowException | null>(() =>
    mockExceptions.find(e => e.id === id) ?? null
  );

  const [commentText, setCommentText] = useState('');
  const [commentVisibility, setCommentVisibility] = useState<NoteVisibility>('internal');
  const [assignOpen, setAssignOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const now = new Date().toISOString();

  if (!exc) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 p-6">
        <AlertTriangle className="w-12 h-12 text-amber-400" />
        <p className="text-lg font-semibold text-foreground">Exception not found</p>
        <Button variant="outline" onClick={() => navigate('/exceptions')}>
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Exceptions
        </Button>
      </div>
    );
  }

  const pri = PRIORITY_CONFIG[exc.priority];
  const sta = STATUS_CONFIG[exc.status];

  const slaLabel = useMemo(() => {
    if (exc.slaBreached) return { text: 'SLA Breached', cls: 'text-red-400 bg-red-500/15' };
    const h = Math.round((new Date(exc.slaDueAt).getTime() - Date.now()) / 3600000);
    if (h < 0) return { text: 'Overdue', cls: 'text-red-400 bg-red-500/15' };
    if (h < 8) return { text: `${h}h left`, cls: 'text-amber-400 bg-amber-500/15' };
    return { text: `${Math.round(h / 24)}d left`, cls: 'text-muted-foreground bg-muted/30' };
  }, [exc.slaDueAt, exc.slaBreached]);

  const addComment = () => {
    if (!commentText.trim()) return;
    const newComment = {
      id: `cmt-new-${Date.now()}`,
      exceptionId: exc.id,
      authorId: 'u-01',
      authorName: 'Alice Chen',
      content: commentText,
      visibility: commentVisibility,
      mentions: [],
      attachments: [],
      createdAt: now,
    };
    const tlEvent = {
      id: `tl-new-${Date.now()}`,
      exceptionId: exc.id,
      type: 'comment_added' as const,
      actorId: 'u-01',
      actorName: 'Alice Chen',
      description: `Comment added (${commentVisibility})`,
      createdAt: now,
    };
    setExc(prev => prev ? {
      ...prev,
      comments: [...prev.comments, newComment],
      timeline: [...prev.timeline, tlEvent],
    } : prev);
    setCommentText('');
    toast.success('Comment added');
  };

  const handleAssign = (assigneeId: string, assigneeName: string, teamId?: string, teamName?: string) => {
    const tlEvent = {
      id: `tl-assign-${Date.now()}`,
      exceptionId: exc.id,
      type: (exc.assigneeId ? 'reassigned' : 'assigned') as ExceptionTimelineEvent['type'],
      actorId: 'u-01',
      actorName: 'Alice Chen',
      description: `${exc.assigneeId ? 'Reassigned' : 'Assigned'} to ${assigneeName}${teamName ? ` (${teamName})` : ''}`,
      createdAt: now,
    };
    setExc(prev => prev ? {
      ...prev,
      assigneeId,
      assigneeName,
      assigneeAvatar: assigneeName.split(' ').map(n => n[0]).join(''),
      teamId,
      teamName,
      status: 'assigned',
      timeline: [...prev.timeline, tlEvent],
    } : prev);
    toast.success(`Assigned to ${assigneeName}`);
  };

  const handleEscalate = () => {
    const tlEvent = {
      id: `tl-esc-${Date.now()}`,
      exceptionId: exc.id,
      type: 'escalated' as const,
      actorId: 'u-01',
      actorName: 'Alice Chen',
      description: 'Manually escalated to Escalation Desk',
      createdAt: now,
    };
    setExc(prev => prev ? { ...prev, status: 'escalated', timeline: [...prev.timeline, tlEvent] } : prev);
    toast.warning('Exception escalated to Escalation Desk');
  };

  const handleResolve = (type: string, justification: string) => {
    const tlEvent = {
      id: `tl-resolve-${Date.now()}`,
      exceptionId: exc.id,
      type: 'status_changed' as const,
      actorId: 'u-01',
      actorName: 'Alice Chen',
      description: `Submitted for approval: ${type.replace(/_/g, ' ')}`,
      createdAt: now,
    };
    setExc(prev => prev ? {
      ...prev,
      status: 'pending_approval',
      resolution: { type: type as ExceptionResolution['type'], justification, evidenceAttachments: [], resolvedBy: 'u-01', resolvedAt: now },
      timeline: [...prev.timeline, tlEvent],
    } : prev);
    setResolveOpen(false);
    toast.success('Resolution submitted for approval');
  };

  const handlePriorityChange = (p: ExceptionPriority) => {
    const tlEvent = {
      id: `tl-pri-${Date.now()}`,
      exceptionId: exc.id,
      type: 'priority_changed' as const,
      actorId: 'u-01',
      actorName: 'Alice Chen',
      description: `Priority changed from ${exc.priority} to ${p}`,
      createdAt: now,
    };
    setExc(prev => prev ? { ...prev, priority: p, timeline: [...prev.timeline, tlEvent] } : prev);
    toast.success(`Priority set to ${PRIORITY_CONFIG[p].label}`);
  };

  const handleStatusChange = (s: ExceptionStatus) => {
    const tlEvent = {
      id: `tl-sta-${Date.now()}`,
      exceptionId: exc.id,
      type: 'status_changed' as const,
      actorId: 'u-01',
      actorName: 'Alice Chen',
      description: `Status changed to ${STATUS_CONFIG[s].label}`,
      createdAt: now,
    };
    setExc(prev => prev ? { ...prev, status: s, timeline: [...prev.timeline, tlEvent] } : prev);
    toast.success(`Status updated to ${STATUS_CONFIG[s].label}`);
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title={exc?.title ?? 'Exception Detail'}
          guideKey="exception_detail"
          description={exc ? `${exc.category.replace('_', ' ')} · ${exc.id}` : ''}
          onMobileMenuOpen={onMobileMenuOpen}
        >
    <div className="flex flex-col gap-0 min-h-full">
      {/* Sticky header bar */}
      <div className="sticky top-0 z-10 flex items-center gap-3 px-6 py-3 bg-background/95 backdrop-blur border-b border-border/60">
        <Button variant="ghost" size="sm" onClick={() => navigate('/exceptions')} className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Exceptions
        </Button>
        <Separator orientation="vertical" className="h-4" />
        <span className="text-sm font-mono text-muted-foreground">{exc.id}</span>
        <div className="ml-auto flex items-center gap-2 flex-wrap">
          <span className={cn('inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full', pri.bg, pri.color)}>
            {pri.label}
          </span>
          <span className={cn('inline-flex text-xs font-medium px-2.5 py-1 rounded-full', sta.bg, sta.color)}>
            {sta.label}
          </span>
          {exc.slaBreached && (
            <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-red-500/15 text-red-400">
              <AlertTriangle className="w-3 h-3" /> SLA Breached
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-0 flex-1">
        {/* ── Left: main content ── */}
        <div className="flex-1 min-w-0 overflow-y-auto p-6 space-y-6">
          {/* Title + meta */}
          <div>
            <h1 className="text-xl font-bold text-foreground text-balance">{exc.title}</h1>
            <p className="text-sm text-muted-foreground mt-1.5 text-pretty">{exc.description}</p>
            <div className="flex gap-2 mt-3 flex-wrap">
              <Badge variant="outline" className="text-xs">{CATEGORY_LABELS[exc.category]}</Badge>
              <Badge variant="outline" className="text-xs">{exc.currency}</Badge>
              {exc.counterparty && <Badge variant="outline" className="text-xs">{exc.counterparty}</Badge>}
              <span className="text-xs text-muted-foreground self-center">Run: {exc.runName}</span>
            </div>
          </div>

          <Tabs defaultValue="overview">
            <TabsList className="bg-muted/30 border border-border/50 h-9">
              <TabsTrigger value="overview" className="text-xs h-7">Overview</TabsTrigger>
              <TabsTrigger value="transactions" className="text-xs h-7">Transactions</TabsTrigger>
              <TabsTrigger value="comments" className="text-xs h-7">
                Comments
                {exc.comments.length > 0 && (
                  <span className="ml-1.5 text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">
                    {exc.comments.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="timeline" className="text-xs h-7">Timeline</TabsTrigger>
            </TabsList>

            {/* Overview tab */}
            <TabsContent value="overview" className="mt-4 space-y-4">
              {/* Financial summary */}
              <Card className="border-border/60 bg-card">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Banknote className="w-4 h-4 text-muted-foreground" />
                    <CardTitle className="text-sm font-semibold text-foreground">Financial Details</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {exc.referenceAmount !== undefined && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Reference Amount</p>
                        <p className="text-sm font-semibold text-foreground tabular-nums">
                          {exc.currency} {exc.referenceAmount.toLocaleString()}
                        </p>
                      </div>
                    )}
                    {exc.amountSideAmount !== undefined && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Amount Side</p>
                        <p className="text-sm font-semibold text-foreground tabular-nums">
                          {exc.currency} {exc.amountSideAmount.toLocaleString()}
                        </p>
                      </div>
                    )}
                    {exc.variance !== undefined && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Variance</p>
                        <p className={cn('text-sm font-semibold tabular-nums', exc.variance !== 0 ? 'text-red-400' : 'text-emerald-400')}>
                          {exc.variance !== 0 ? '+' : ''}{exc.currency} {exc.variance.toLocaleString()}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Age</p>
                      <p className="text-sm font-semibold text-foreground">{exc.ageHours}h</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Resolution (if pending/resolved) */}
              {exc.resolution && (
                <Card className="border-emerald-500/30 bg-emerald-500/5">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <CardTitle className="text-sm font-semibold text-emerald-400">Resolution</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Type</p>
                        <p className="text-sm text-foreground capitalize">{exc.resolution.type.replace(/_/g, ' ')}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Resolved By</p>
                        <p className="text-sm text-foreground">{exc.resolution.resolvedBy}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Justification</p>
                      <p className="text-sm text-foreground">{exc.resolution.justification}</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Transactions tab */}
            <TabsContent value="transactions" className="mt-4">
              <Card className="border-border/60 bg-card">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-muted-foreground" />
                    <CardTitle className="text-sm font-semibold text-foreground">Related Transactions</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {exc.relatedTransactions.length === 0 ? (
                    <div className="py-10 text-center text-sm text-muted-foreground">No related transactions</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-border/40 bg-muted/20">
                            {['Side', 'Transaction ID', 'Amount', 'Value Date', 'Counterparty', 'Confidence'].map(h => (
                              <th key={h} className="py-2.5 px-4 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {exc.relatedTransactions.map(tx => (
                            <tr key={tx.id} className="border-b border-border/40 hover:bg-muted/20">
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                <Badge variant="outline" className={cn('text-[11px]', tx.side === 'reference' ? 'border-blue-500/40 text-blue-400' : 'border-purple-500/40 text-purple-400')}>
                                  {tx.side}
                                </Badge>
                              </td>
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                <span className="text-xs font-mono text-muted-foreground">{tx.transactionId}</span>
                              </td>
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                <span className="text-sm font-medium text-foreground tabular-nums">{tx.currency} {tx.amount.toLocaleString()}</span>
                              </td>
                              <td className="py-2.5 px-4 whitespace-nowrap text-xs text-muted-foreground">{tx.valueDate}</td>
                              <td className="py-2.5 px-4 whitespace-nowrap text-xs text-muted-foreground">{tx.counterparty ?? '—'}</td>
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                {tx.matchConfidence !== undefined ? (
                                  <span className={cn('text-xs font-semibold', tx.matchConfidence >= 0.9 ? 'text-emerald-400' : tx.matchConfidence >= 0.7 ? 'text-amber-400' : 'text-red-400')}>
                                    {Math.round(tx.matchConfidence * 100)}%
                                  </span>
                                ) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Comments tab */}
            <TabsContent value="comments" className="mt-4 space-y-3">
              {exc.comments.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">No comments yet</div>
              ) : (
                exc.comments.map(c => <CommentItem key={c.id} comment={c} />)
              )}

              {/* Add comment */}
              <Card className="border-border/60 bg-card">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Add Comment</p>
                    <div className="flex items-center gap-2">
                      <Label className="text-xs text-muted-foreground">Internal</Label>
                      <Switch
                        checked={commentVisibility === 'external'}
                        onCheckedChange={v => setCommentVisibility(v ? 'external' : 'internal')}
                      />
                      <Label className="text-xs text-muted-foreground">External</Label>
                      <div className={cn('inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full',
                        commentVisibility === 'internal' ? 'bg-slate-500/15 text-slate-400' : 'bg-blue-500/15 text-blue-400')}>
                        {commentVisibility === 'internal' ? <Lock className="w-2.5 h-2.5" /> : <Globe className="w-2.5 h-2.5" />}
                        {commentVisibility}
                      </div>
                    </div>
                  </div>
                  <Textarea
                    placeholder="Add a comment… use @name to mention someone"
                    value={commentText}
                    onChange={e => setCommentText(e.target.value)}
                    rows={3}
                    className="resize-none text-sm bg-background"
                    onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) addComment(); }}
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                      </Button>
                      <input ref={fileInputRef} type="file" className="hidden" onChange={() => toast.success('Attachment added')} />
                      <span className="text-[11px] text-muted-foreground">Ctrl+Enter to submit</span>
                    </div>
                    <Button size="sm" onClick={addComment} disabled={!commentText.trim()}>
                      <Send className="w-3.5 h-3.5 mr-1.5" /> Post
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Timeline tab */}
            <TabsContent value="timeline" className="mt-4">
              <Card className="border-border/60 bg-card">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-muted-foreground" />
                    <CardTitle className="text-sm font-semibold text-foreground">Audit Trail</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-2">
                  <div>
                    {[...exc.timeline].reverse().map((event, i) => (
                      <TimelineEvent key={event.id ?? i} event={event} />
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* ── Right: action panel ── */}
        <div className="w-full md:w-80 shrink-0 border-t md:border-t-0 md:border-l border-border/60 bg-card/50 p-5 space-y-5 overflow-y-auto">
          {/* Primary actions */}
          <div className="space-y-2">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Actions</p>
            {exc.status !== 'resolved' && exc.status !== 'rejected' && (
              <Button className="w-full h-9 text-sm" onClick={() => setResolveOpen(true)}>
                <CheckCircle2 className="w-4 h-4 mr-1.5" /> Resolve Exception
              </Button>
            )}
            <Button variant="outline" className="w-full h-9 text-sm" onClick={() => setAssignOpen(true)}>
              <Users className="w-4 h-4 mr-1.5" /> {exc.assigneeId ? 'Reassign' : 'Assign'}
            </Button>
            {exc.status !== 'escalated' && exc.status !== 'resolved' && exc.status !== 'rejected' && (
              <Button variant="outline" className="w-full h-9 text-sm border-red-500/40 text-red-400 hover:bg-red-500/10" onClick={handleEscalate}>
                <ArrowUpRight className="w-4 h-4 mr-1.5" /> Escalate
              </Button>
            )}
          </div>

          <Separator />

          {/* Change priority */}
          <Collapsible>
            <CollapsibleTrigger className="flex items-center justify-between w-full group">
              <div className="flex items-center gap-2">
                <Tag className="w-3.5 h-3.5 text-muted-foreground" />
                <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Priority</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground group-data-[state=open]:rotate-180 transition-transform" />
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2">
              <Select value={exc.priority} onValueChange={v => handlePriorityChange(v as ExceptionPriority)}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(['critical', 'high', 'medium', 'low'] as ExceptionPriority[]).map(p => (
                    <SelectItem key={p} value={p}>{PRIORITY_CONFIG[p].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CollapsibleContent>
          </Collapsible>

          {/* Change status */}
          <Collapsible>
            <CollapsibleTrigger className="flex items-center justify-between w-full group">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
                <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Status</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground group-data-[state=open]:rotate-180 transition-transform" />
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2">
              <Select value={exc.status} onValueChange={v => handleStatusChange(v as ExceptionStatus)}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(STATUS_CONFIG) as ExceptionStatus[]).map(s => (
                    <SelectItem key={s} value={s}>{STATUS_CONFIG[s].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CollapsibleContent>
          </Collapsible>

          <Separator />

          {/* Assignment info */}
          <div className="space-y-2.5">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Assignment</p>
            {exc.assigneeName ? (
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                  {exc.assigneeAvatar ?? exc.assigneeName.slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{exc.assigneeName}</p>
                  {exc.teamName && <p className="text-xs text-muted-foreground truncate">{exc.teamName}</p>}
                </div>
                <Button variant="ghost" size="icon" className="h-6 w-6 ml-auto shrink-0 text-muted-foreground" onClick={() => setAssignOpen(true)}>
                  <Pencil className="w-3 h-3" />
                </Button>
              </div>
            ) : (
              <Button variant="outline" size="sm" className="w-full h-8 text-xs border-dashed" onClick={() => setAssignOpen(true)}>
                <UserPlus className="w-3.5 h-3.5 mr-1.5" /> Assign to someone
              </Button>
            )}
          </div>

          <Separator />

          {/* SLA & dates */}
          <div className="space-y-2.5">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">SLA & Dates</p>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">SLA Due</span>
                <span className={cn('font-medium px-1.5 py-0.5 rounded-full text-[11px]', slaLabel.cls)}>
                  {slaLabel.text}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" />Age</span>
                <span className="text-foreground">{exc.ageHours}h</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Created</span>
                <span className="text-foreground">{new Date(exc.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Last Updated</span>
                <span className="text-foreground">{new Date(exc.updatedAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dialogs */}
      <AssignDialog open={assignOpen} exc={exc} onClose={() => setAssignOpen(false)} onAssign={handleAssign} />
      <ResolutionDialog open={resolveOpen} onClose={() => setResolveOpen(false)} onResolve={handleResolve} />
    </div>
        </PageShell>
      )}
    </AppLayout>
  );
}

// Needed for missing import
function UserPlus({ className }: { className?: string }) {
  return <Users className={className} />;
}
