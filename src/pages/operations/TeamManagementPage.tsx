import { useState, useMemo } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import {
  Plus, Users, BarChart3, Edit, Trash2, UserMinus, UserPlus,
  ChevronDown, Tag, CheckCircle2, Clock, Search, LayoutGrid,
  TableIcon, AlertTriangle, Shield, Zap, TrendingUp, Award,
  ChevronsUpDown, ChevronUp, Activity, Info,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis,
} from 'recharts';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { mockTeams as initialTeams, mockTeamMembers } from '@/lib/mock-exceptions';
import type { ExceptionTeam, ExceptionCategory, TeamMember } from '@/types/types';

// ─── Config ───────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<ExceptionCategory, string> = {
  amount_mismatch: 'Amount Mismatch', missing_entry: 'Missing Entry',
  duplicate: 'Duplicate',            timing: 'Timing',
  fx_rate: 'FX Rate',                counterparty: 'Counterparty',
};
const ALL_CATEGORIES = Object.keys(CATEGORY_LABELS) as ExceptionCategory[];
const TEAM_COLORS = ['#2563eb', '#7c3aed', '#059669', '#dc2626', '#f59e0b', '#0891b2'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function teamHealth(loadPct: number): { label: string; dot: string; badge: string; bg: string } {
  if (loadPct >= 90) return { label: 'Overloaded', dot: 'bg-destructive',           badge: 'text-destructive border-destructive/30 bg-destructive/10',           bg: 'bg-destructive/5'   };
  if (loadPct >= 70) return { label: 'At Risk',    dot: 'bg-[hsl(var(--warning))]', badge: 'text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/10', bg: 'bg-[hsl(var(--warning))]/5' };
  return               { label: 'Healthy',    dot: 'bg-[hsl(var(--success))]', badge: 'text-[hsl(var(--success))] border-[hsl(var(--success))]/30 bg-[hsl(var(--success))]/10',   bg: '' };
}

function avgResHours(team: ExceptionTeam): string {
  if (!team.members.length) return '—';
  const avg = team.members.reduce((s, m) => s + (m.avgResolutionHours ?? 0), 0) / team.members.length;
  return `${avg.toFixed(1)}h`;
}

type SortKey = 'name' | 'members' | 'load' | 'capacity' | 'resolved' | 'avgRes';

// ─── Stacked member avatars ───────────────────────────────────────────────────

function MemberAvatarStack({ members, color }: { members: TeamMember[]; color: string }) {
  const show = members.slice(0, 4);
  const rest = members.length - 4;
  return (
    <div className="flex items-center -space-x-2">
      {show.map(m => (
        <div
          key={m.id}
          title={m.name}
          className="w-7 h-7 rounded-full border-2 border-card flex items-center justify-center text-[10px] font-bold text-white shrink-0"
          style={{ background: color }}
        >
          {(m.avatar ?? m.name.slice(0, 2)).slice(0, 2)}
        </div>
      ))}
      {rest > 0 && (
        <div className="w-7 h-7 rounded-full border-2 border-card bg-muted flex items-center justify-center text-[10px] font-medium text-muted-foreground">
          +{rest}
        </div>
      )}
    </div>
  );
}

// ─── Team card ────────────────────────────────────────────────────────────────

interface TeamCardProps {
  team: ExceptionTeam;
  onEdit: () => void;
  onDelete: () => void;
  onRemoveMember: (memberId: string) => void;
  onAddMember: () => void;
}

function TeamCard({ team, onEdit, onDelete, onRemoveMember, onAddMember }: TeamCardProps) {
  const [expanded, setExpanded] = useState(false);
  const loadPct = Math.round((team.currentLoad / team.capacityLimit) * 100);
  const health  = teamHealth(loadPct);
  const resolved = team.members.reduce((s, m) => s + (m.resolvedCount ?? 0), 0);

  return (
    <Card className={cn('h-full flex flex-col transition-shadow hover:shadow-md', health.bg)}>
      <CardHeader className="pb-3 pt-4 px-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="w-3 h-3 rounded-full shrink-0 mt-1" style={{ background: team.color }} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-foreground text-balance leading-tight">{team.name}</h3>
                <Badge variant="outline" className={cn('text-[10px] shrink-0', health.badge)}>
                  <span className={cn('w-1.5 h-1.5 rounded-full mr-1', health.dot)} />
                  {health.label}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1 text-pretty line-clamp-2">{team.description}</p>
            </div>
          </div>
          <div className="flex gap-0.5 shrink-0">
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={onEdit}>
              <Edit className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={onDelete}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col gap-3 px-4 pb-4">
        {/* Capacity bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Capacity utilization</span>
            <span className={cn('font-semibold tabular-nums',
              loadPct >= 90 ? 'text-destructive' : loadPct >= 70 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(var(--success))]'
            )}>{loadPct}%</span>
          </div>
          <Progress
            value={loadPct}
            className={cn(
              'h-2',
              loadPct >= 90 ? '[&>div]:bg-destructive' : loadPct >= 70 ? '[&>div]:bg-[hsl(var(--warning))]' : '[&>div]:bg-[hsl(var(--success))]'
            )}
          />
          <p className="text-[10px] text-muted-foreground">{team.currentLoad} assigned · {team.capacityLimit - team.currentLoad} slots free</p>
        </div>

        {/* 4-stat row */}
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { label: 'Members',  value: team.members.length,      icon: Users },
            { label: 'Assigned', value: team.currentLoad,          icon: Clock },
            { label: 'Resolved', value: resolved.toLocaleString(), icon: CheckCircle2 },
            { label: 'Avg Time', value: avgResHours(team),         icon: Activity },
          ].map(s => (
            <div key={s.label} className="rounded-lg bg-muted/20 border border-border/40 px-1.5 py-2 text-center">
              <p className="text-sm font-bold text-foreground tabular-nums">{s.value}</p>
              <p className="text-[9px] text-muted-foreground leading-tight mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Member avatars + specializations */}
        <div className="flex items-center justify-between gap-2">
          <MemberAvatarStack members={team.members} color={team.color} />
          <div className="flex flex-wrap gap-1 justify-end">
            {team.specializations.slice(0, 3).map(s => (
              <span key={s} className="text-[9px] font-medium px-1.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/15 whitespace-nowrap">
                {CATEGORY_LABELS[s].split(' ')[0]}
              </span>
            ))}
            {team.specializations.length > 3 && (
              <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border/40">
                +{team.specializations.length - 3}
              </span>
            )}
          </div>
        </div>

        <Separator />

        {/* Members collapsible */}
        <Collapsible open={expanded} onOpenChange={setExpanded}>
          <CollapsibleTrigger className="flex items-center justify-between w-full group">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Members ({team.members.length})
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground group-data-[state=open]:rotate-180 transition-transform" />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2 space-y-1.5">
            {team.members.map(m => {
              const workPct = Math.min(100, Math.round(((m.assignedCount ?? 0) / 20) * 100));
              return (
                <div key={m.id} className="flex items-center gap-2 py-1 rounded-lg hover:bg-muted/20 px-1 -mx-1">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                    style={{ background: team.color }}
                  >
                    {(m.avatar ?? m.name.slice(0, 2)).slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-medium text-foreground truncate">{m.name}</p>
                      <span className="text-[10px] text-[hsl(var(--success))] font-medium shrink-0">{m.resolvedCount} resolved</span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Progress value={workPct} className="h-1 flex-1 [&>div]:bg-primary" />
                      <span className="text-[10px] text-muted-foreground shrink-0">{m.assignedCount} open</span>
                    </div>
                  </div>
                  <Button
                    variant="ghost" size="icon"
                    className="h-6 w-6 text-muted-foreground hover:text-destructive shrink-0"
                    onClick={() => onRemoveMember(m.id)}
                  >
                    <UserMinus className="w-3 h-3" />
                  </Button>
                </div>
              );
            })}
            <Button
              variant="ghost" size="sm"
              className="w-full h-7 text-xs border border-dashed border-border/50 text-muted-foreground hover:text-foreground mt-1"
              onClick={onAddMember}
            >
              <UserPlus className="w-3.5 h-3.5 mr-1.5" /> Add Member
            </Button>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}

// ─── Create / Edit dialog ─────────────────────────────────────────────────────

interface TeamDialogProps {
  open: boolean;
  team: ExceptionTeam | null;
  onClose: () => void;
  onSave: (team: ExceptionTeam) => void;
}

function TeamDialog({ open, team, onClose, onSave }: TeamDialogProps) {
  const [name,        setName]        = useState(team?.name ?? '');
  const [description, setDescription] = useState(team?.description ?? '');
  const [capacity,    setCapacity]    = useState(String(team?.capacityLimit ?? 40));
  const [specs,       setSpecs]       = useState<ExceptionCategory[]>(team?.specializations ?? []);
  const [colorIdx,    setColorIdx]    = useState(TEAM_COLORS.indexOf(team?.color ?? TEAM_COLORS[0]));

  const toggleSpec = (s: ExceptionCategory) =>
    setSpecs(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

  const handleSave = () => {
    if (!name.trim()) { toast.error('Team name is required'); return; }
    const saved: ExceptionTeam = {
      id:              team?.id ?? `team-${Date.now()}`,
      name:            name.trim(),
      description:     description.trim(),
      specializations: specs,
      capacityLimit:   Math.max(1, parseInt(capacity) || 40),
      members:         team?.members ?? [],
      currentLoad:     team?.currentLoad ?? 0,
      color:           TEAM_COLORS[colorIdx % TEAM_COLORS.length],
      createdAt:       team?.createdAt ?? new Date().toISOString(),
      updatedAt:       new Date().toISOString(),
    };
    onSave(saved);
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-balance">
            {team ? <Edit className="w-4 h-4 text-primary" /> : <Plus className="w-4 h-4 text-primary" />}
            {team ? 'Edit Team' : 'Create New Team'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Team Name <span className="text-destructive">*</span></Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Alpha — Ledger Ops" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Description</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What exceptions does this team handle?" rows={2} className="resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-sm font-normal">Capacity Limit</Label>
              <Input type="number" value={capacity} onChange={e => setCapacity(e.target.value)} min={1} max={500} />
              <p className="text-[11px] text-muted-foreground">Max concurrent exceptions</p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-normal">Team Colour</Label>
              <div className="flex gap-2 pt-2 flex-wrap">
                {TEAM_COLORS.map((c, i) => (
                  <button
                    key={c}
                    className={cn('w-6 h-6 rounded-full border-2 transition-transform hover:scale-110', i === colorIdx ? 'border-foreground scale-110' : 'border-transparent')}
                    style={{ background: c }}
                    onClick={() => setColorIdx(i)}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-normal">Specialisations</Label>
            <div className="flex flex-wrap gap-2">
              {ALL_CATEGORIES.map(s => (
                <button
                  key={s}
                  onClick={() => toggleSpec(s)}
                  className={cn(
                    'text-xs font-medium px-3 py-1.5 rounded-full border transition-colors',
                    specs.includes(s)
                      ? 'bg-primary/15 border-primary/40 text-primary'
                      : 'bg-muted/20 border-border/50 text-muted-foreground hover:border-border hover:text-foreground',
                  )}
                >
                  {CATEGORY_LABELS[s]}
                </button>
              ))}
            </div>
          </div>
          {/* Preview */}
          <div className="flex items-start gap-2 bg-muted/30 border border-border/50 rounded-xl p-3">
            <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground text-pretty">
              This team will handle <strong className="text-foreground">{specs.length || 'all'}</strong> exception {specs.length === 1 ? 'type' : 'types'} with a capacity of <strong className="text-foreground">{capacity || 40}</strong> concurrent items.
            </p>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!name.trim()}>
            {team ? 'Save Changes' : 'Create Team'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Add member dialog ────────────────────────────────────────────────────────

interface AddMemberDialogProps {
  open: boolean;
  team: ExceptionTeam | null;
  onClose: () => void;
  onAdd: (member: TeamMember) => void;
}

function AddMemberDialog({ open, team, onClose, onAdd }: AddMemberDialogProps) {
  const [userId, setUserId] = useState('');
  const existingIds = new Set(team?.members.map(m => m.userId ?? m.id) ?? []);
  const available   = mockTeamMembers.filter(m => !existingIds.has(m.userId ?? m.id));
  const selected    = available.find(m => m.id === userId);

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-primary" />
            Add Member to {team?.name}
          </DialogTitle>
        </DialogHeader>
        <div className="py-2 space-y-3">
          <div className="space-y-1.5">
            <Label className="text-sm font-normal">Select Analyst</Label>
            {available.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">All analysts are already in this team</p>
            ) : (
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Choose analyst…" />
                </SelectTrigger>
                <SelectContent>
                  {available.map(m => (
                    <SelectItem key={m.id} value={m.id}>
                      <div className="flex items-center gap-2">
                        <span>{m.name}</span>
                        <span className="text-muted-foreground text-xs">({m.assignedCount} open)</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          {selected && (
            <div className="bg-muted/30 border border-border/50 rounded-xl p-3 space-y-2">
              <p className="text-xs font-semibold text-foreground">{selected.name}</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Role',     value: selected.role },
                  { label: 'Assigned', value: String(selected.assignedCount) },
                  { label: 'Resolved', value: String(selected.resolvedCount) },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-[10px] text-muted-foreground">{label}</p>
                    <p className="text-xs font-medium text-foreground">{value}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>Current workload</span>
                  <span>{Math.min(100, Math.round(((selected.assignedCount ?? 0) / 20) * 100))}%</span>
                </div>
                <Progress value={Math.min(100, Math.round(((selected.assignedCount ?? 0) / 20) * 100))} className="h-1.5" />
              </div>
            </div>
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button disabled={!userId} onClick={() => {
            const m = mockTeamMembers.find(x => x.id === userId);
            if (m) { onAdd(m); setUserId(''); }
          }}>
            <UserPlus className="w-3.5 h-3.5 mr-1.5" />Add to Team
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function TeamManagementPage() {
  const [teams, setTeams] = useState<ExceptionTeam[]>(initialTeams);
  const [teamDialog,   setTeamDialog]   = useState<{ open: boolean; team: ExceptionTeam | null }>({ open: false, team: null });
  const [memberDialog, setMemberDialog] = useState<{ open: boolean; teamId: string | null }>({ open: false, teamId: null });
  const [deleteId,  setDeleteId]  = useState<string | null>(null);
  const [search,    setSearch]    = useState('');
  const [specFilter,setSpecFilter]= useState<ExceptionCategory | 'all'>('all');
  const [view,      setView]      = useState<'grid' | 'table'>('grid');
  const [sortKey,   setSortKey]   = useState<SortKey>('load');
  const [sortDir,   setSortDir]   = useState<'asc' | 'desc'>('desc');

  const targetTeam = memberDialog.teamId ? teams.find(t => t.id === memberDialog.teamId) ?? null : null;

  // Derived stats
  const totalMembers   = useMemo(() => new Set(teams.flatMap(t => t.members.map(m => m.id))).size, [teams]);
  const totalAssigned  = useMemo(() => teams.reduce((s, t) => s + t.currentLoad, 0), [teams]);
  const totalCapacity  = useMemo(() => teams.reduce((s, t) => s + t.capacityLimit, 0), [teams]);
  const totalResolved  = useMemo(() => teams.flatMap(t => t.members).reduce((s, m) => s + (m.resolvedCount ?? 0), 0), [teams]);
  const overloaded     = useMemo(() => teams.filter(t => Math.round((t.currentLoad / t.capacityLimit) * 100) >= 80).length, [teams]);
  const globalUtil     = useMemo(() => Math.round((totalAssigned / Math.max(totalCapacity, 1)) * 100), [totalAssigned, totalCapacity]);

  // Filtered & sorted
  const filtered = useMemo(() => {
    let list = teams.filter(t =>
      t.name.toLowerCase().includes(search.toLowerCase()) &&
      (specFilter === 'all' || t.specializations.includes(specFilter))
    );
    return [...list].sort((a, b) => {
      let av: number, bv: number;
      switch (sortKey) {
        case 'name':     return sortDir === 'desc' ? b.name.localeCompare(a.name)   : a.name.localeCompare(b.name);
        case 'members':  av = a.members.length; bv = b.members.length; break;
        case 'load':     av = (a.currentLoad / a.capacityLimit); bv = (b.currentLoad / b.capacityLimit); break;
        case 'capacity': av = a.capacityLimit; bv = b.capacityLimit; break;
        case 'resolved': av = a.members.reduce((s, m) => s + (m.resolvedCount ?? 0), 0); bv = b.members.reduce((s, m) => s + (m.resolvedCount ?? 0), 0); break;
        case 'avgRes':   av = a.members.length ? a.members.reduce((s, m) => s + (m.avgResolutionHours ?? 0), 0) / a.members.length : 0;
                         bv = b.members.length ? b.members.reduce((s, m) => s + (m.avgResolutionHours ?? 0), 0) / b.members.length : 0; break;
        default:         av = 0; bv = 0;
      }
      return sortDir === 'desc' ? bv - av : av - bv;
    });
  }, [teams, search, specFilter, sortKey, sortDir]);

  // Charts
  const workloadChart = useMemo(() =>
    teams.map(t => ({
      name:     t.name.split('—')[0].trim(),
      load:     t.currentLoad,
      capacity: t.capacityLimit,
      util:     Math.round((t.currentLoad / t.capacityLimit) * 100),
      color:    t.color,
    })), [teams]);

  const memberLeaderboard = useMemo(() => {
    const seen = new Set<string>();
    return teams
      .flatMap(t => t.members)
      .filter(m => { if (seen.has(m.id)) return false; seen.add(m.id); return true; })
      .map(m => ({ name: m.name.split(' ')[0], assigned: m.assignedCount ?? 0, resolved: m.resolvedCount ?? 0 }))
      .sort((a, b) => b.resolved - a.resolved)
      .slice(0, 6);
  }, [teams]);

  const specCoverageChart = useMemo(() =>
    ALL_CATEGORIES.map(cat => ({
      subject: CATEGORY_LABELS[cat].split(' ')[0],
      teams: teams.filter(t => t.specializations.includes(cat)).length,
      fullMark: teams.length,
    })), [teams]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortKey(key); setSortDir('desc'); }
  };
  const SortIcon = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return <ChevronsUpDown className="w-3 h-3 opacity-40" />;
    return sortDir === 'desc' ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />;
  };

  const handleSaveTeam = (saved: ExceptionTeam) => {
    setTeams(prev => {
      const idx = prev.findIndex(t => t.id === saved.id);
      if (idx >= 0) { const next = [...prev]; next[idx] = saved; return next; }
      return [...prev, saved];
    });
    toast.success(`Team "${saved.name}" ${teamDialog.team ? 'updated' : 'created'}`);
    setTeamDialog({ open: false, team: null });
  };

  const handleDeleteTeam = (id: string) => {
    const t = teams.find(t => t.id === id);
    setTeams(prev => prev.filter(t => t.id !== id));
    toast.success(`Team "${t?.name}" deleted`);
    setDeleteId(null);
  };

  const handleRemoveMember = (teamId: string, memberId: string) => {
    setTeams(prev => prev.map(t => t.id === teamId
      ? { ...t, members: t.members.filter(m => m.id !== memberId) }
      : t));
    toast.success('Member removed from team');
  };

  const handleAddMember = (member: TeamMember) => {
    if (!memberDialog.teamId) return;
    setTeams(prev => prev.map(t => t.id === memberDialog.teamId
      ? { ...t, members: [...t.members, member] }
      : t));
    toast.success(`${member.name} added to team`);
    setMemberDialog({ open: false, teamId: null });
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Team Management"
          guideKey="team_management"
          description="Configure exception handling teams, members, and capacity"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <Button onClick={() => setTeamDialog({ open: true, team: null })}>
              <Plus className="w-4 h-4 mr-1.5" />Create Team
            </Button>
          }
        >
          <div className="space-y-5">

            {/* ── KPI Row ──────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
              {/* Teams */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Tag className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{teams.length}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Active Teams</p>
                </CardContent>
              </Card>

              {/* Members */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Users className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{totalMembers}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Total Analysts</p>
                </CardContent>
              </Card>

              {/* Utilization */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-1">
                    <div className="w-8 h-8 rounded-lg bg-[hsl(var(--warning))]/10 flex items-center justify-center shrink-0">
                      <Zap className="w-4 h-4 text-[hsl(var(--warning))]" />
                    </div>
                    {overloaded > 0 && (
                      <Badge variant="outline" className="text-[10px] text-destructive border-destructive/30 shrink-0">
                        {overloaded} overloaded
                      </Badge>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{globalUtil}%</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Global Utilization</p>
                  <Progress
                    value={globalUtil}
                    className={cn('h-1 mt-2', globalUtil >= 80 ? '[&>div]:bg-destructive' : globalUtil >= 60 ? '[&>div]:bg-[hsl(var(--warning))]' : '[&>div]:bg-[hsl(var(--success))]')}
                  />
                </CardContent>
              </Card>

              {/* Assigned / Capacity */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-muted/40 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-foreground" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{totalAssigned}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Assigned / {totalCapacity} cap</p>
                </CardContent>
              </Card>

              {/* Resolved */}
              <Card className="h-full">
                <CardContent className="p-4">
                  <div className="w-8 h-8 rounded-lg bg-[hsl(var(--success))]/10 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-[hsl(var(--success))]" />
                  </div>
                  <p className="text-2xl font-bold text-foreground mt-2 tabular-nums">{totalResolved.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Total Resolved</p>
                </CardContent>
              </Card>

              {/* Health */}
              <Card className={cn('h-full', overloaded > 0 ? 'bg-destructive/5 border-destructive/20' : 'bg-[hsl(var(--success))]/5 border-[hsl(var(--success))]/20')}>
                <CardContent className="p-4">
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', overloaded > 0 ? 'bg-destructive/10' : 'bg-[hsl(var(--success))]/10')}>
                    <Shield className={cn('w-4 h-4', overloaded > 0 ? 'text-destructive' : 'text-[hsl(var(--success))]')} />
                  </div>
                  <p className={cn('text-2xl font-bold mt-2 tabular-nums', overloaded > 0 ? 'text-destructive' : 'text-[hsl(var(--success))]')}>
                    {overloaded > 0 ? `${overloaded} at risk` : 'All clear'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">Team Health</p>
                </CardContent>
              </Card>
            </div>

            {/* ── Charts row ───────────────────────────────────────────── */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              {/* Workload vs Capacity */}
              <Card className="xl:col-span-1 h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-primary shrink-0" />Workload vs Capacity
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-2 pb-4">
                  <div className="w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height={190}>
                      <BarChart data={workloadChart} barGap={3} margin={{ top: 0, right: 8, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                          labelStyle={{ fontWeight: 600, color: 'hsl(var(--foreground))' }}
                        />
                        <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                        <Bar dataKey="capacity" name="Capacity" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} opacity={0.5} />
                        <Bar dataKey="load" name="Current Load" radius={[4, 4, 0, 0]}>
                          {workloadChart.map((d, i) => <Cell key={i} fill={d.color} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Analyst Leaderboard */}
              <Card className="xl:col-span-1 h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Award className="w-4 h-4 text-primary shrink-0" />Analyst Leaderboard
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-2 pb-4">
                  <div className="w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height={190}>
                      <BarChart data={memberLeaderboard} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }} barSize={10}>
                        <XAxis type="number" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} width={42} />
                        <Tooltip
                          contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                          labelStyle={{ fontWeight: 600, color: 'hsl(var(--foreground))' }}
                        />
                        <Legend iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                        <Bar dataKey="resolved" name="Resolved" fill="hsl(var(--success))" radius={[0, 4, 4, 0]} />
                        <Bar dataKey="assigned" name="Open"     fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} opacity={0.6} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Specialisation coverage radar */}
              <Card className="xl:col-span-1 h-full">
                <CardHeader className="pb-2 pt-4 px-5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-primary shrink-0" />Specialisation Coverage
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">Teams covering each exception type</p>
                </CardHeader>
                <CardContent className="px-2 pb-4">
                  <div className="w-full min-w-0 overflow-hidden">
                    <ResponsiveContainer width="100%" height={190}>
                      <RadarChart data={specCoverageChart} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
                        <PolarGrid stroke="hsl(var(--border))" />
                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                        <Radar dataKey="teams" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.15} strokeWidth={2} />
                        <Tooltip
                          formatter={(v: number) => [`${v} team${v !== 1 ? 's' : ''}`, 'Coverage']}
                          contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* ── Search / Filter / View toggle ────────────────────────── */}
            <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search teams…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-8 h-9 text-sm"
                />
              </div>
              <Select value={specFilter} onValueChange={v => setSpecFilter(v as typeof specFilter)}>
                <SelectTrigger className="h-9 text-sm w-full md:w-48">
                  <SelectValue placeholder="All Specialisations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Specialisations</SelectItem>
                  {ALL_CATEGORIES.map(c => (
                    <SelectItem key={c} value={c} className="text-xs">{CATEGORY_LABELS[c]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Tabs value={view} onValueChange={v => setView(v as typeof view)}>
                <TabsList className="h-9">
                  <TabsTrigger value="grid"  className="px-3"><LayoutGrid className="w-3.5 h-3.5" /></TabsTrigger>
                  <TabsTrigger value="table" className="px-3"><TableIcon   className="w-3.5 h-3.5" /></TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {/* ── Grid view ────────────────────────────────────────────── */}
            {view === 'grid' && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filtered.map(team => (
                  <TeamCard
                    key={team.id}
                    team={team}
                    onEdit={() => setTeamDialog({ open: true, team })}
                    onDelete={() => setDeleteId(team.id)}
                    onRemoveMember={memberId => handleRemoveMember(team.id, memberId)}
                    onAddMember={() => setMemberDialog({ open: true, teamId: team.id })}
                  />
                ))}
                <button
                  onClick={() => setTeamDialog({ open: true, team: null })}
                  className="border-2 border-dashed border-border/50 rounded-xl flex flex-col items-center justify-center gap-3 text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors min-h-[200px] p-6"
                >
                  <Plus className="w-7 h-7" />
                  <p className="text-sm font-medium">Create New Team</p>
                </button>
              </div>
            )}

            {/* ── Table view ───────────────────────────────────────────── */}
            {view === 'table' && (
              <Card>
                <CardContent className="p-0">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-max">
                      <thead>
                        <tr className="border-y border-border bg-muted/30">
                          <th className="px-4 py-2.5 text-left">
                            <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap" onClick={() => handleSort('name')}>
                              Team <SortIcon k="name" />
                            </button>
                          </th>
                          <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Health</th>
                          <th className="px-4 py-2.5 text-left">
                            <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap" onClick={() => handleSort('members')}>
                              Members <SortIcon k="members" />
                            </button>
                          </th>
                          <th className="px-4 py-2.5 text-left">
                            <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap" onClick={() => handleSort('load')}>
                              Utilization <SortIcon k="load" />
                            </button>
                          </th>
                          <th className="px-4 py-2.5 text-left">
                            <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap" onClick={() => handleSort('capacity')}>
                              Capacity <SortIcon k="capacity" />
                            </button>
                          </th>
                          <th className="px-4 py-2.5 text-left">
                            <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap" onClick={() => handleSort('resolved')}>
                              Resolved <SortIcon k="resolved" />
                            </button>
                          </th>
                          <th className="px-4 py-2.5 text-left">
                            <button className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground whitespace-nowrap" onClick={() => handleSort('avgRes')}>
                              Avg Time <SortIcon k="avgRes" />
                            </button>
                          </th>
                          <th className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">Specialisations</th>
                          <th className="px-4 py-2.5 w-20" />
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map(team => {
                          const loadPct  = Math.round((team.currentLoad / team.capacityLimit) * 100);
                          const health   = teamHealth(loadPct);
                          const resolved = team.members.reduce((s, m) => s + (m.resolvedCount ?? 0), 0);
                          return (
                            <tr key={team.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-3 h-3 rounded-full shrink-0" style={{ background: team.color }} />
                                  <div>
                                    <p className="text-sm font-medium text-foreground">{team.name}</p>
                                    <p className="text-xs text-muted-foreground line-clamp-1 max-w-[200px]">{team.description}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <Badge variant="outline" className={cn('text-xs', health.badge)}>
                                  <span className={cn('w-1.5 h-1.5 rounded-full mr-1', health.dot)} />
                                  {health.label}
                                </Badge>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <MemberAvatarStack members={team.members} color={team.color} />
                                  <span className="text-xs text-muted-foreground">{team.members.length}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap min-w-[110px]">
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className={cn('text-xs font-semibold tabular-nums',
                                      loadPct >= 90 ? 'text-destructive' : loadPct >= 70 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(var(--success))]'
                                    )}>{loadPct}%</span>
                                  </div>
                                  <Progress
                                    value={loadPct}
                                    className={cn(
                                      'h-1.5 w-20',
                                      loadPct >= 90 ? '[&>div]:bg-destructive' : loadPct >= 70 ? '[&>div]:bg-[hsl(var(--warning))]' : '[&>div]:bg-[hsl(var(--success))]'
                                    )}
                                  />
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm tabular-nums text-muted-foreground">
                                {team.currentLoad} / {team.capacityLimit}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm font-medium tabular-nums text-[hsl(var(--success))]">
                                {resolved.toLocaleString()}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm tabular-nums text-muted-foreground">
                                {avgResHours(team)}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex flex-wrap gap-1">
                                  {team.specializations.slice(0, 2).map(s => (
                                    <span key={s} className="text-[9px] font-medium px-1.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/15">
                                      {CATEGORY_LABELS[s].split(' ')[0]}
                                    </span>
                                  ))}
                                  {team.specializations.length > 2 && (
                                    <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border/40">
                                      +{team.specializations.length - 2}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-1">
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={() => setTeamDialog({ open: true, team })}>
                                    <Edit className="w-3.5 h-3.5" />
                                  </Button>
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => setDeleteId(team.id)}>
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* ── Delete confirm ───────────────────────────────────────────── */}
          <Dialog open={!!deleteId} onOpenChange={v => !v && setDeleteId(null)}>
            <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-destructive">
                  <Trash2 className="w-4 h-4" />Delete Team
                </DialogTitle>
              </DialogHeader>
              <div className="py-2 space-y-2">
                <p className="text-sm text-muted-foreground text-pretty">
                  Are you sure? This will permanently remove the team and all member assignments. Exceptions will remain unassigned.
                </p>
                {deleteId && (() => {
                  const t = teams.find(x => x.id === deleteId);
                  return t ? (
                    <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-3 flex items-center gap-2.5">
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ background: t.color }} />
                      <div>
                        <p className="text-sm font-medium text-foreground">{t.name}</p>
                        <p className="text-xs text-muted-foreground">{t.members.length} members · {t.currentLoad} assigned</p>
                      </div>
                    </div>
                  ) : null;
                })()}
              </div>
              <DialogFooter className="gap-2">
                <Button variant="ghost" onClick={() => setDeleteId(null)}>Cancel</Button>
                <Button variant="destructive" onClick={() => deleteId && handleDeleteTeam(deleteId)}>
                  <Trash2 className="w-3.5 h-3.5 mr-1.5" />Delete Team
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* ── Team create/edit ─────────────────────────────────────────── */}
          <TeamDialog
            open={teamDialog.open}
            team={teamDialog.team}
            onClose={() => setTeamDialog({ open: false, team: null })}
            onSave={handleSaveTeam}
          />

          {/* ── Add member ───────────────────────────────────────────────── */}
          <AddMemberDialog
            open={memberDialog.open}
            team={targetTeam}
            onClose={() => setMemberDialog({ open: false, teamId: null })}
            onAdd={handleAddMember}
          />
        </PageShell>
      )}
    </AppLayout>
  );
}
