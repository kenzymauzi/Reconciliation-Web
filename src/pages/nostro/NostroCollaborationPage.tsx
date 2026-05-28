// @ts-nocheck
import { useState } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useMultipleChartData } from '@/hooks/useChartData';
import { useTeamMembers } from '@/hooks/useAdmin';
import {
  MessageSquare, Bell, CheckCircle2, Clock, Users, Plus, ThumbsUp, AtSign,
  Send, Megaphone, ClipboardList, UserCheck, Activity, ListTodo,
  AlertTriangle, Pin, XCircle, ChevronRight, RefreshCw, ArrowUpCircle,
  Mail, CheckCheck, Filter,
} from 'lucide-react';
import { toast } from 'sonner';


// ─── Metadata ────────────────────────────────────────────────────────────────

const ANN_CAT_CLS: Record<string, string> = {
  incident:    'border-l-4 border-l-destructive',
  policy:      'border-l-4 border-l-primary',
  status:      'border-l-4 border-l-[hsl(160_84%_39%)]',
  maintenance: 'border-l-4 border-l-[hsl(var(--warning))]',
  recognition: 'border-l-4 border-l-[hsl(280_80%_60%)]',
};

const ANN_BADGE_CLS: Record<string, string> = {
  incident:    'bg-destructive/10 text-destructive border-destructive/30',
  policy:      'bg-primary/10 text-primary border-primary/30',
  status:      'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  maintenance: 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  recognition: 'bg-[hsl(280_80%_60%)]/10 text-[hsl(280_80%_60%)] border-[hsl(280_80%_60%)]/30',
};

const APPROVAL_STATUS_CLS: Record<ApprovalStatus, string> = {
  pending:   'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  approved:  'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  rejected:  'bg-destructive/10 text-destructive border-destructive/30',
  escalated: 'bg-[hsl(280_80%_60%)]/10 text-[hsl(280_80%_60%)] border-[hsl(280_80%_60%)]/30',
  expired:   'bg-muted/60 text-muted-foreground border-border',
};

const APPROVAL_TYPE_LABELS: Record<string, string> = {
  'manual-match':  'Manual Match',
  'sla-extension': 'SLA Extension',
  'auto-close':    'Auto-Close',
  'write-off':     'Write-Off',
  'override':      'Override',
};

const PRIORITY_CLS: Record<string, string> = {
  critical: 'bg-destructive/10 text-destructive border-destructive/30',
  high:     'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  normal:   'bg-muted/60 text-muted-foreground border-border',
  urgent:   'bg-destructive/10 text-destructive border-destructive/30',
  low:      'bg-muted/40 text-muted-foreground border-border',
};

const TASK_STATUS_CLS: Record<TaskStatus, string> = {
  'open':        'bg-primary/10 text-primary border-primary/30',
  'in-progress': 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  'resolved':    'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  'escalated':   'bg-destructive/10 text-destructive border-destructive/30',
};

const ACTIVITY_TYPE_CLS: Record<ActivityType, string> = {
  'approval':      'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  'comment':       'bg-primary/10 text-primary border-primary/30',
  'mention':       'bg-[hsl(217_91%_60%)]/10 text-[hsl(217_91%_60%)] border-[hsl(217_91%_60%)]/30',
  'status-change': 'bg-muted/60 text-muted-foreground border-border',
  'announcement':  'bg-[hsl(280_80%_60%)]/10 text-[hsl(280_80%_60%)] border-[hsl(280_80%_60%)]/30',
  'assignment':    'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  'escalation':    'bg-destructive/10 text-destructive border-destructive/30',
  'resolution':    'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
};

function fmtTs(iso: string, short = false) {
  if (short) return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  return new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function timeUntil(iso: string) {
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs < 0) return 'Overdue';
  const h = Math.floor(diffMs / 3_600_000);
  const m = Math.floor((diffMs % 3_600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function isOverdue(iso: string) { return new Date(iso).getTime() < Date.now(); }

// ─── New Announcement Dialog ──────────────────────────────────────────────────

function NewAnnouncementDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [body,  setBody]  = useState('');
  const [cat,   setCat]   = useState<'status' | 'incident' | 'policy' | 'maintenance' | 'recognition'>('status');
  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle className="text-balance flex items-center gap-2"><Megaphone className="w-4 h-4 text-muted-foreground shrink-0" />New Announcement</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Category</label>
            <div className="flex flex-wrap gap-2">
              {(['status', 'incident', 'policy', 'maintenance', 'recognition'] as const).map(c => (
                <Button key={c} variant={cat === c ? 'default' : 'secondary'} size="sm" className="h-7 text-xs capitalize" onClick={() => setCat(c)}>{c}</Button>
              ))}
            </div>
          </div>
          <Input placeholder="Announcement title…" value={title} onChange={e => setTitle(e.target.value)} className="h-9" />
          <Textarea className="resize-none h-28 text-sm" placeholder="Body — Markdown supported…" value={body} onChange={e => setBody(e.target.value)} />
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Audience</label>
            <Select defaultValue="all">
              <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Teams</SelectItem>
                <SelectItem value="ops">Ops Only</SelectItem>
                <SelectItem value="risk">Risk &amp; Compliance</SelectItem>
                <SelectItem value="mgmt">Management</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" disabled={!title || !body} onClick={() => { toast.success('Announcement posted'); onClose(); }}>
            <Send className="w-3.5 h-3.5 mr-1.5" />Post
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Approval Detail Dialog ───────────────────────────────────────────────────

function ApprovalDetailDialog({ appr, onClose, onAction }: { appr: CollabApproval | null; onClose: () => void; onAction: (id: string, a: 'approved' | 'rejected' | 'escalated') => void }) {
  const [comment, setComment] = useState('');
  if (!appr) return null;
  const status = appr.status;
  const isPending = status === 'pending';
  return (
    <Dialog open={!!appr} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance font-semibold flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-muted-foreground shrink-0" />
            Approval: {appr.ref}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-1">
          {/* Meta badges */}
          <div className="flex flex-wrap gap-2">
            <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', APPROVAL_STATUS_CLS[status])}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>
            <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', PRIORITY_CLS[appr.priority])}>{appr.priority}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted/30 text-muted-foreground">{APPROVAL_TYPE_LABELS[appr.type]}</span>
            {appr.escalationLv > 0 && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-[hsl(280_80%_60%)]/30 bg-[hsl(280_80%_60%)]/10 text-[hsl(280_80%_60%)] font-medium">Level {appr.escalationLv} Escalation</span>
            )}
          </div>
          <div className="bg-muted/20 rounded-lg border border-border/50 p-3 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-semibold">{appr.currency} {appr.amount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Requestor</span>
              <span className="font-medium">{appr.requestor}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Approver</span>
              <span className="font-medium">{appr.approver}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Raised</span>
              <span className="text-muted-foreground">{fmtTs(appr.raised)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">SLA Deadline</span>
              <span className={cn('font-medium', isOverdue(appr.slaDeadline) ? 'text-destructive' : 'text-foreground')}>{fmtTs(appr.slaDeadline)} {isPending && `(${timeUntil(appr.slaDeadline)})`}</span>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Reason</p>
            <p className="text-xs text-pretty">{appr.reason}</p>
          </div>
          {appr.comments.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Comments ({appr.comments.length})</p>
              {appr.comments.map((c, i) => (
                <div key={i} className="bg-muted/20 rounded-md border border-border/50 p-2.5 space-y-0.5">
                  <p className="text-[10px] text-muted-foreground">{c.author} · {fmtTs(c.ts)}</p>
                  <p className="text-xs">{c.text}</p>
                </div>
              ))}
            </div>
          )}
          {isPending && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">Add Comment</p>
              <Textarea placeholder="Notes for the decision…" className="resize-none h-20 text-xs" value={comment} onChange={e => setComment(e.target.value)} />
            </div>
          )}
        </div>
        <DialogFooter className="gap-2 flex-wrap">
          <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
          {isPending && (
            <>
              <Button variant="ghost" size="sm" className="text-[hsl(280_80%_60%)] border border-[hsl(280_80%_60%)]/30 hover:bg-[hsl(280_80%_60%)]/10"
                onClick={() => { onAction(appr.id, 'escalated'); onClose(); }}>
                <ArrowUpCircle className="w-3.5 h-3.5 mr-1" />Escalate
              </Button>
              <Button variant="destructive" size="sm" onClick={() => { onAction(appr.id, 'rejected'); onClose(); }}>
                <XCircle className="w-3.5 h-3.5 mr-1" />Reject
              </Button>
              <Button size="sm" onClick={() => { onAction(appr.id, 'approved'); onClose(); }}>
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />Approve
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NostroCollaborationPage() {
  const { data: charts } = useMultipleChartData([
    'collab_announcements','collab_approvals','collab_mentions',
    'collab_activity_feed','collab_tasks','collab_team_extended',
  ]);
  const { data: teamData } = useTeamMembers();
  const collabAnnouncements = (charts?.collab_announcements  ?? []) as any[];
  const collabApprovals     = (charts?.collab_approvals       ?? []) as any[];
  const collabMentions      = (charts?.collab_mentions        ?? []) as any[];
  const collabActivityFeed  = (charts?.collab_activity_feed   ?? []) as any[];
  const collabTasks         = (charts?.collab_tasks            ?? []) as any[];
  const collabTeamExtended  = teamData.map(m => ({ ...m, presence: 'online', lastSeen: null }));
  const [tab,             setTab]             = useState('feed');
  const [newAnn,          setNewAnn]          = useState(false);
  const [likedIds,        setLikedIds]        = useState<Set<string>>(new Set());
  const [approvalActions, setApprovalActions] = useState<Record<string, ApprovalStatus>>({});
  const [selectedAppr,   setSelectedAppr]   = useState<CollabApproval | null>(null);
  const [taskFilter,      setTaskFilter]     = useState<'all' | TaskStatus>('all');
  const [actFilter,       setActFilter]      = useState<ActivityType | 'all'>('all');
  const [mentionFilter,   setMentionFilter]  = useState<'all' | 'unread'>('all');

  const getApprStatus = (a: CollabApproval): ApprovalStatus => approvalActions[a.id] ?? a.status;

  const pendingApprovals = collabApprovals.filter(a => getApprStatus(a) === 'pending').length;
  const unreadMentions   = collabMentions.filter(m => !m.read).length;
  const onlineCount      = collabTeamExtended.filter(t => t.online).length;
  const openTasks        = collabTasks.filter(t => t.status !== 'resolved').length;
  const urgentMentions   = collabMentions.filter(m => !m.read && m.priority === 'urgent').length;
  const overdueTasks     = collabTasks.filter(t => t.status !== 'resolved' && isOverdue(t.dueDate));

  const actAppr = (id: string, action: 'approved' | 'rejected' | 'escalated') => {
    setApprovalActions(a => ({ ...a, [id]: action }));
    toast.success(action === 'approved' ? 'Approval granted' : action === 'rejected' ? 'Request rejected' : 'Escalated to next level');
  };

  const filteredTasks    = taskFilter === 'all' ? collabTasks : collabTasks.filter(t => t.status === taskFilter);
  const filteredMentions = mentionFilter === 'all' ? collabMentions : collabMentions.filter(m => !m.read);
  const filteredActivity = actFilter === 'all' ? collabActivityFeed : collabActivityFeed.filter(a => a.type === actFilter);

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
          <PageShell
            title="Collaboration"
          guideKey="nostro_collaboration"
            description="Team announcements, approval queues, @mentions, activity feed, task tracker, and workload view"
            onMobileMenuOpen={onMobileMenuOpen}
            action={
              <Button size="sm" onClick={() => setNewAnn(true)}>
                <Plus className="w-4 h-4 mr-1.5" />Announce
              </Button>
            }
          >
            <div className="space-y-5">

              {/* ── Alert banners ──────────────────────────────────────── */}
              {urgentMentions > 0 && (
                <div className="flex items-start gap-3 rounded-lg border border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/8 px-4 py-3">
                  <Bell className="w-4 h-4 text-[hsl(var(--warning))] mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[hsl(var(--warning))]">{urgentMentions} urgent unread mention{urgentMentions > 1 ? 's' : ''} require your attention</p>
                    <p className="text-xs text-[hsl(var(--warning))]/70 mt-0.5">{collabMentions.filter(m => !m.read && m.priority === 'urgent').map(m => m.context).join(' · ')}</p>
                  </div>
                  <Button size="sm" variant="ghost" className="h-7 text-xs text-[hsl(var(--warning))] shrink-0" onClick={() => setTab('mentions')}>
                    View
                  </Button>
                </div>
              )}
              {overdueTasks.length > 0 && (
                <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/8 px-4 py-3">
                  <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-destructive">{overdueTasks.length} overdue task{overdueTasks.length > 1 ? 's' : ''}</p>
                    <p className="text-xs text-destructive/70 mt-0.5">{overdueTasks.map(t => t.title).slice(0, 2).join(' · ')}{overdueTasks.length > 2 ? ` +${overdueTasks.length - 2} more` : ''}</p>
                  </div>
                  <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive shrink-0" onClick={() => setTab('tasks')}>
                    View
                  </Button>
                </div>
              )}

              {/* ── KPI Cards ──────────────────────────────────────────── */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {[
                  { label: 'Announcements',    value: collabAnnouncements.length, icon: Megaphone,     cls: 'text-primary',                    sub: `${collabAnnouncements.filter(a => a.pinned).length} pinned` },
                  { label: 'Pending Approvals',value: pendingApprovals,            icon: ClipboardList, cls: pendingApprovals > 0 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(160_84%_39%)]', sub: `${collabApprovals.filter(a => a.priority === 'critical').length} critical` },
                  { label: 'Unread Mentions',  value: unreadMentions,              icon: AtSign,        cls: unreadMentions > 0 ? 'text-primary' : 'text-muted-foreground', sub: `${urgentMentions} urgent` },
                  { label: 'Open Tasks',       value: openTasks,                   icon: ListTodo,      cls: openTasks > 0 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(160_84%_39%)]', sub: `${overdueTasks.length} overdue` },
                  { label: 'Activity (feed)',  value: collabActivityFeed.length,   icon: Activity,      cls: 'text-muted-foreground',           sub: 'last 48 h events' },
                  { label: 'Online Now',       value: onlineCount,                 icon: UserCheck,     cls: 'text-[hsl(160_84%_39%)]',        sub: `${collabTeamExtended.length - onlineCount} offline` },
                ].map(k => (
                  <Card key={k.label} className="h-full">
                    <CardContent className="p-4 flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">{k.label}</p>
                        <k.icon className={cn('w-4 h-4 shrink-0', k.cls)} />
                      </div>
                      <p className={cn('text-2xl font-bold tabular-nums', k.cls)}>{k.value}</p>
                      <p className="text-[10px] text-muted-foreground">{k.sub}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* ── Tabs ───────────────────────────────────────────────── */}
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="bg-muted/30 border border-border overflow-x-auto w-full md:w-max flex">
                  <TabsTrigger value="feed" className="flex items-center gap-1.5"><Activity className="w-3.5 h-3.5" />Feed</TabsTrigger>
                  <TabsTrigger value="announcements" className="flex items-center gap-1.5"><Megaphone className="w-3.5 h-3.5" />Announcements</TabsTrigger>
                  <TabsTrigger value="approvals" className="flex items-center gap-1.5">
                    <ClipboardList className="w-3.5 h-3.5" />Approvals
                    {pendingApprovals > 0 && <span className="ml-0.5 text-[10px] px-1.5 py-0 rounded-full bg-[hsl(var(--warning))]/20 text-[hsl(var(--warning))] font-semibold">{pendingApprovals}</span>}
                  </TabsTrigger>
                  <TabsTrigger value="tasks" className="flex items-center gap-1.5"><ListTodo className="w-3.5 h-3.5" />Tasks</TabsTrigger>
                  <TabsTrigger value="mentions" className="flex items-center gap-1.5">
                    <AtSign className="w-3.5 h-3.5" />Mentions
                    {unreadMentions > 0 && <span className="ml-0.5 text-[10px] px-1.5 py-0 rounded-full bg-primary/20 text-primary font-semibold">{unreadMentions}</span>}
                  </TabsTrigger>
                  <TabsTrigger value="team" className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5" />Team</TabsTrigger>
                </TabsList>

                {/* ══════════════════════════════════════════════════════════
                    TAB 1 — ACTIVITY FEED
                ══════════════════════════════════════════════════════════ */}
                <TabsContent value="feed" className="mt-5 space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Filter className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <Select value={actFilter} onValueChange={v => setActFilter(v as ActivityType | 'all')}>
                      <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Activity</SelectItem>
                        <SelectItem value="approval">Approvals</SelectItem>
                        <SelectItem value="announcement">Announcements</SelectItem>
                        <SelectItem value="comment">Comments</SelectItem>
                        <SelectItem value="mention">Mentions</SelectItem>
                        <SelectItem value="assignment">Assignments</SelectItem>
                        <SelectItem value="escalation">Escalations</SelectItem>
                        <SelectItem value="resolution">Resolutions</SelectItem>
                        <SelectItem value="status-change">Status Changes</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground ml-auto">{filteredActivity.length} events</p>
                  </div>
                  <div className="space-y-2">
                    {filteredActivity.map((act: CollabActivity) => (
                      <div key={act.id} className="flex items-start gap-3 group">
                        {/* Timeline spine */}
                        <div className="flex flex-col items-center shrink-0 pt-1">
                          <Avatar className="w-7 h-7">
                            <AvatarFallback className="text-[10px]">{act.avatar}</AvatarFallback>
                          </Avatar>
                          <div className="w-px flex-1 bg-border/50 mt-1 min-h-4" />
                        </div>
                        <Card className="flex-1 min-w-0 hover:border-border transition-colors mb-1">
                          <CardContent className="p-3 flex items-start gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-0.5">
                                <span className="text-xs font-semibold">{act.actor}</span>
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', ACTIVITY_TYPE_CLS[act.type])}>{act.type.replace('-', ' ')}</span>
                                <span className="text-[10px] text-muted-foreground ml-auto shrink-0">{fmtTs(act.ts, true)}</span>
                              </div>
                              <p className="text-xs font-medium">{act.title}</p>
                              <p className="text-xs text-muted-foreground text-pretty">{act.detail}</p>
                            </div>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground" onClick={() => toast.info(`Navigate to ${act.entity}`)}>
                              <ChevronRight className="w-3 h-3" />
                            </Button>
                          </CardContent>
                        </Card>
                      </div>
                    ))}
                  </div>
                </TabsContent>

                {/* ══════════════════════════════════════════════════════════
                    TAB 2 — ANNOUNCEMENTS
                ══════════════════════════════════════════════════════════ */}
                <TabsContent value="announcements" className="mt-5 space-y-3">
                  {/* Pinned first */}
                  {[...collabAnnouncements].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)).map((a: CollabAnnouncement) => (
                    <Card key={a.id} className={cn(ANN_CAT_CLS[a.category], a.pinned && 'bg-muted/10')}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <Avatar className="w-9 h-9 shrink-0 mt-0.5">
                            <AvatarFallback className="text-[10px]">{a.avatar}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex items-start gap-2 flex-wrap">
                              <p className="text-sm font-semibold text-balance flex-1 min-w-0">{a.title}</p>
                              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                                {a.pinned && <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted/50 text-muted-foreground flex items-center gap-0.5"><Pin className="w-2.5 h-2.5" />Pinned</span>}
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium capitalize', ANN_BADGE_CLS[a.category])}>{a.category}</span>
                              </div>
                            </div>
                            <p className="text-xs text-muted-foreground text-pretty">{a.body}</p>
                            {a.attachments && a.attachments.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {a.attachments.map(f => (
                                  <button key={f} onClick={() => toast.info(`Opening ${f}`)}
                                    className="text-[10px] px-2 py-0.5 rounded border border-primary/30 bg-primary/5 text-primary flex items-center gap-1 hover:bg-primary/10 transition-colors">
                                    <ClipboardList className="w-2.5 h-2.5" />{f}
                                  </button>
                                ))}
                              </div>
                            )}
                            <div className="flex items-center gap-4 text-[10px] text-muted-foreground flex-wrap pt-0.5">
                              <span className="font-medium text-foreground">{a.author}</span>
                              <span>{a.role}</span>
                              <span>Audience: {a.audience}</span>
                              <span>{fmtTs(a.ts)}</span>
                              <button
                                type="button"
                                className={cn('flex items-center gap-1 hover:text-primary transition-colors ml-auto', likedIds.has(a.id) && 'text-primary')}
                                onClick={() => setLikedIds(ids => { const n = new Set(ids); n.has(a.id) ? n.delete(a.id) : n.add(a.id); return n; })}
                              >
                                <ThumbsUp className="w-3 h-3" />{a.likes + (likedIds.has(a.id) ? 1 : 0)}
                              </button>
                              <button type="button" className="flex items-center gap-1 hover:text-primary transition-colors" onClick={() => toast.info('Comment thread')}>
                                <MessageSquare className="w-3 h-3" />{a.commentCount}
                              </button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </TabsContent>

                {/* ══════════════════════════════════════════════════════════
                    TAB 3 — APPROVALS
                ══════════════════════════════════════════════════════════ */}
                <TabsContent value="approvals" className="mt-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                    <span>{pendingApprovals} pending</span>
                    <span>·</span>
                    <span>{collabApprovals.filter(a => getApprStatus(a) === 'approved').length} approved</span>
                    <span>·</span>
                    <span>{collabApprovals.filter(a => getApprStatus(a) === 'escalated').length} escalated</span>
                  </div>
                  {/* Pending first */}
                  {[...collabApprovals].sort((a, b) => {
                    const order: Record<ApprovalStatus, number> = { pending: 0, escalated: 1, rejected: 2, approved: 3, expired: 4 };
                    return order[getApprStatus(a)] - order[getApprStatus(b)];
                  }).map(appr => {
                    const status  = getApprStatus(appr);
                    const isPending = status === 'pending' || status === 'escalated';
                    const SLAover = isOverdue(appr.slaDeadline) && isPending;
                    return (
                      <Card key={appr.id} className={cn(!isPending && 'opacity-70', SLAover && 'border-destructive/40')}>
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className={cn('p-2 rounded-lg shrink-0', appr.priority === 'critical' ? 'bg-destructive/15' : appr.priority === 'high' ? 'bg-[hsl(var(--warning))]/15' : 'bg-muted/40')}>
                              <ClipboardList className={cn('w-4 h-4', appr.priority === 'critical' ? 'text-destructive' : appr.priority === 'high' ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground')} />
                            </div>
                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-mono font-semibold">{appr.ref}</span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted/30 text-muted-foreground">{appr.currency}</span>
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium capitalize', PRIORITY_CLS[appr.priority])}>{appr.priority}</span>
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', APPROVAL_STATUS_CLS[status])}>{status}</span>
                                {appr.escalationLv > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-[hsl(280_80%_60%)]/30 bg-[hsl(280_80%_60%)]/10 text-[hsl(280_80%_60%)] font-medium">L{appr.escalationLv}</span>}
                              </div>
                              <p className="text-xs font-medium">
                                {appr.currency} {appr.amount.toLocaleString()} · {APPROVAL_TYPE_LABELS[appr.type]} · {appr.requestor}
                              </p>
                              <p className="text-xs text-muted-foreground text-pretty">{appr.reason}</p>
                              <div className="flex items-center gap-4 text-[10px] text-muted-foreground flex-wrap">
                                <span>Raised: {fmtTs(appr.raised)}</span>
                                <span className={cn(SLAover && 'text-destructive font-medium')}>SLA: {fmtTs(appr.slaDeadline)}{isPending && ` (${timeUntil(appr.slaDeadline)})`}</span>
                                {appr.comments.length > 0 && <span className="flex items-center gap-1"><MessageSquare className="w-2.5 h-2.5" />{appr.comments.length}</span>}
                              </div>
                            </div>
                            <div className="flex flex-col gap-1.5 shrink-0">
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" onClick={() => setSelectedAppr(appr)}>
                                <ClipboardList className="w-3 h-3 mr-1" />Detail
                              </Button>
                              {isPending && (
                                <div className="flex gap-1">
                                  <Button size="sm" className="h-7 text-[10px] px-2" onClick={() => actAppr(appr.id, 'approved')}>
                                    <CheckCircle2 className="w-3 h-3 mr-0.5" />Approve
                                  </Button>
                                  <Button variant="destructive" size="sm" className="h-7 text-[10px] px-2" onClick={() => actAppr(appr.id, 'rejected')}>
                                    Reject
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </TabsContent>

                {/* ══════════════════════════════════════════════════════════
                    TAB 4 — TASKS
                ══════════════════════════════════════════════════════════ */}
                <TabsContent value="tasks" className="mt-5 space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex gap-1.5 flex-wrap">
                      {(['all', 'open', 'in-progress', 'escalated', 'resolved'] as const).map(f => (
                        <Button key={f} variant={taskFilter === f ? 'default' : 'secondary'} size="sm" className="h-7 text-[10px] capitalize"
                          onClick={() => setTaskFilter(f)}>
                          {f === 'all' ? 'All' : f}
                        </Button>
                      ))}
                    </div>
                    <Button size="sm" className="h-7 ml-auto text-xs" onClick={() => toast.info('New task dialog')}>
                      <Plus className="w-3.5 h-3.5 mr-1" />New Task
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {filteredTasks.map((task: CollabTask) => {
                      const isOver = task.status !== 'resolved' && isOverdue(task.dueDate);
                      return (
                        <Card key={task.id} className={cn('h-full', isOver && 'border-destructive/40')}>
                          <CardContent className="p-4 flex flex-col gap-2.5 h-full">
                            <div className="flex items-start gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-balance">{task.title}</p>
                                <p className="text-xs text-muted-foreground text-pretty mt-0.5">{task.description}</p>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', TASK_STATUS_CLS[task.status])}>{task.status}</span>
                              <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', PRIORITY_CLS[task.priority])}>{task.priority}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted/30 text-muted-foreground">{task.linkedType}: {task.linkedEntity}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px] text-muted-foreground">
                              <span>Assignee: <strong className="text-foreground">{task.assignee}</strong></span>
                              <span>Created: <strong className="text-foreground">{fmtTs(task.createdAt, true)}</strong></span>
                              <span className={cn(isOver && 'text-destructive font-medium')}>Due: <strong className={cn(isOver ? 'text-destructive' : 'text-foreground')}>{fmtTs(task.dueDate, true)}{task.status !== 'resolved' && ` (${timeUntil(task.dueDate)})`}</strong></span>
                              {task.commentCount > 0 && <span className="flex items-center gap-1"><MessageSquare className="w-2.5 h-2.5" />{task.commentCount}</span>}
                            </div>
                            <div className="flex flex-wrap gap-1 mt-auto pt-1">
                              {task.tags.map(t => <span key={t} className="text-[10px] px-1.5 py-0 rounded bg-muted/50 text-muted-foreground">{t}</span>)}
                            </div>
                            <div className="flex gap-1.5 pt-0.5 border-t border-border/40">
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => toast.info(`Comment on: ${task.title}`)}>
                                <MessageSquare className="w-3 h-3 mr-1" />Comment
                              </Button>
                              {task.status !== 'resolved' && (
                                <Button variant="ghost" size="sm" className="h-7 text-xs text-[hsl(160_84%_39%)] ml-auto" onClick={() => toast.success(`Task "${task.title}" resolved`)}>
                                  <CheckCheck className="w-3 h-3 mr-1" />Resolve
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                    {filteredTasks.length === 0 && (
                      <Card className="col-span-full">
                        <CardContent className="p-12 text-center">
                          <ListTodo className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                          <p className="text-sm text-muted-foreground">No tasks match the selected filter</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>

                {/* ══════════════════════════════════════════════════════════
                    TAB 5 — MENTIONS
                ══════════════════════════════════════════════════════════ */}
                <TabsContent value="mentions" className="mt-5 space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex gap-1.5">
                      <Button variant={mentionFilter === 'all' ? 'default' : 'secondary'} size="sm" className="h-7 text-xs" onClick={() => setMentionFilter('all')}>All ({collabMentions.length})</Button>
                      <Button variant={mentionFilter === 'unread' ? 'default' : 'secondary'} size="sm" className="h-7 text-xs" onClick={() => setMentionFilter('unread')}>
                        Unread ({unreadMentions})
                      </Button>
                    </div>
                    <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground ml-auto" onClick={() => toast.success('All mentions marked as read')}>
                      <CheckCheck className="w-3.5 h-3.5 mr-1" />Mark all read
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {filteredMentions.map((m: CollabMention) => (
                      <Card key={m.id} className={cn(!m.read && 'border-primary/30 bg-primary/5')}>
                        <CardContent className="p-4 flex items-start gap-3">
                          <Avatar className="w-8 h-8 shrink-0 mt-0.5">
                            <AvatarFallback className="text-[10px]">{m.avatar}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-semibold">{m.from}</span>
                              <span className="text-[10px] text-muted-foreground">{m.fromRole}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted/30 text-muted-foreground capitalize">{m.contextType}: {m.context}</span>
                              {m.priority === 'urgent' && <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-destructive/30 bg-destructive/10 text-destructive font-medium">Urgent</span>}
                              {!m.read && <span className="w-2 h-2 rounded-full bg-primary shrink-0 ml-auto" />}
                            </div>
                            <p className="text-xs text-pretty">{m.msg}</p>
                            <div className="flex items-center gap-3 text-[10px] text-muted-foreground flex-wrap">
                              <span>{fmtTs(m.ts)}</span>
                              {m.replied && <span className="flex items-center gap-1 text-[hsl(160_84%_39%)]"><CheckCheck className="w-2.5 h-2.5" />Replied</span>}
                            </div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-primary" onClick={() => toast.info('Reply panel')}>
                              <MessageSquare className="w-3.5 h-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground" onClick={() => toast.info(`Navigate to ${m.context}`)}>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {filteredMentions.length === 0 && (
                      <Card>
                        <CardContent className="p-12 text-center">
                          <Mail className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                          <p className="text-sm text-muted-foreground">No {mentionFilter === 'unread' ? 'unread ' : ''}mentions</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>

                {/* ══════════════════════════════════════════════════════════
                    TAB 6 — TEAM
                ══════════════════════════════════════════════════════════ */}
                <TabsContent value="team" className="mt-5 space-y-4">
                  {/* Online status summary */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-1.5 text-xs text-[hsl(160_84%_39%)]">
                      <span className="w-2 h-2 rounded-full bg-[hsl(160_84%_39%)]" />
                      {onlineCount} online
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="w-2 h-2 rounded-full bg-muted-foreground/50" />
                      {collabTeamExtended.length - onlineCount} offline
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Total queue: <strong className="text-foreground">{collabTeamExtended.reduce((s, t) => s + t.queueCount, 0)} items</strong>
                    </div>
                  </div>
                  <Card className="min-w-0">
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[720px]">
                          <thead>
                            <tr className="border-b border-border bg-muted/20">
                              {['Member', 'Role', 'Status', 'Specialization', 'Workload', 'Queue', 'SLA Met', 'Last Active', 'TZ'].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {[...collabTeamExtended].sort((a, b) => (b.online ? 1 : 0) - (a.online ? 1 : 0)).map((t: CollabTeamMember) => (
                              <tr key={t.id} className="border-b border-border/50 hover:bg-muted/10">
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex items-center gap-2">
                                    <Avatar className="w-6 h-6">
                                      <AvatarFallback className="text-[10px]">{t.avatar}</AvatarFallback>
                                    </Avatar>
                                    <span className="font-medium">{t.name}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{t.role}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('flex items-center gap-1.5 w-fit', t.online ? 'text-[hsl(160_84%_39%)]' : 'text-muted-foreground')}>
                                    <span className={cn('w-2 h-2 rounded-full shrink-0', t.online ? 'bg-[hsl(160_84%_39%)]' : 'bg-muted-foreground/50')} />
                                    {t.online ? 'Online' : 'Offline'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex flex-wrap gap-1">
                                    {t.specialization.slice(0, 2).map(s => <span key={s} className="text-[10px] px-1 py-0 rounded bg-muted/50 text-muted-foreground">{s}</span>)}
                                    {t.specialization.length > 2 && <span className="text-[10px] text-muted-foreground">+{t.specialization.length - 2}</span>}
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap w-28">
                                  <div className="space-y-0.5">
                                    <div className="h-1.5 bg-muted rounded-full overflow-hidden w-20">
                                      <div className={cn('h-full rounded-full transition-all', t.workload >= 80 ? 'bg-destructive' : t.workload >= 60 ? 'bg-[hsl(var(--warning))]' : 'bg-primary')} style={{ width: `${t.workload}%` }} />
                                    </div>
                                    <span className={cn('text-[10px]', t.workload >= 80 ? 'text-destructive font-medium' : 'text-muted-foreground')}>{t.workload}%</span>
                                  </div>
                                </td>
                                <td className={cn('px-4 py-3 whitespace-nowrap font-semibold tabular-nums', t.queueCount >= 7 ? 'text-[hsl(var(--warning))]' : '')}>{t.queueCount}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('font-semibold', t.slaMet === 100 ? 'text-[hsl(160_84%_39%)]' : t.slaMet >= 90 ? 'text-foreground' : 'text-[hsl(var(--warning))]')}>{t.slaMet}%</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{fmtTs(t.lastActive, true)}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{t.timezone}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

              </Tabs>
            </div>
          </PageShell>

          <NewAnnouncementDialog open={newAnn} onClose={() => setNewAnn(false)} />
          <ApprovalDetailDialog appr={selectedAppr} onClose={() => setSelectedAppr(null)} onAction={actAppr} />
        </>
      )}
    </AppLayout>
  );
}

