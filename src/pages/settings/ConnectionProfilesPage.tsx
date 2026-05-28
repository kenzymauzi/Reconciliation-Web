import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Server, Globe, Database, Cloud, Upload, Plus, Search, Filter,
  CheckCircle2, XCircle, Clock, AlertTriangle, ChevronRight,
  Play, History, Copy, Trash2, Edit2, Activity, ArrowRight,
  Shield, Zap, RefreshCw, Eye, ToggleLeft, ToggleRight,
} from 'lucide-react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { mockSourceProfiles } from '@/lib/mock-source-profiles';
import type { SourceProfile, SourceType, SourceHealthStatus } from '@/types/types';
import { SourceProfileDrawer } from '@/pages/settings/source-profile-drawer';
import { SourceProfilingPanel } from '@/pages/settings/source-profiling-panel';

// ─── Source type config ───────────────────────────────────────────────────────

const SOURCE_TYPE_META: Record<SourceType, { label: string; icon: React.ComponentType<{ className?: string }>; color: string; bg: string }> = {
  sftp:        { label: 'SFTP',        icon: Server,   color: 'text-blue-400',   bg: 'bg-blue-400/10' },
  ftp:         { label: 'FTP',         icon: Server,   color: 'text-indigo-400', bg: 'bg-indigo-400/10' },
  api:         { label: 'REST API',    icon: Globe,    color: 'text-purple-400', bg: 'bg-purple-400/10' },
  database:    { label: 'Database',    icon: Database, color: 'text-emerald-400',bg: 'bg-emerald-400/10' },
  s3:          { label: 'AWS S3',      icon: Cloud,    color: 'text-amber-400',  bg: 'bg-amber-400/10' },
  file_upload: { label: 'File Upload', icon: Upload,   color: 'text-pink-400',   bg: 'bg-pink-400/10' },
};

const HEALTH_META: Record<SourceHealthStatus, { label: string; color: string; dot: string }> = {
  healthy:  { label: 'Healthy',  color: 'text-emerald-400', dot: 'bg-emerald-400' },
  warning:  { label: 'Warning',  color: 'text-amber-400',   dot: 'bg-amber-400' },
  error:    { label: 'Error',    color: 'text-destructive',  dot: 'bg-destructive' },
  untested: { label: 'Untested', color: 'text-muted-foreground', dot: 'bg-muted-foreground' },
};

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, className }: { label: string; value: number | string; icon: React.ComponentType<{ className?: string }>; className?: string }) {
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', className ?? 'bg-primary/10')}>
          <Icon className="w-4 h-4 text-primary" />
        </div>
        <div className="min-w-0">
          <p className="text-xl font-bold text-foreground leading-none">{value}</p>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Profile row ──────────────────────────────────────────────────────────────

function ProfileRow({
  profile,
  selected,
  onSelect,
  onEdit,
  onDelete,
  onTest,
  onProfile,
}: {
  profile: SourceProfile;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onTest: () => void;
  onProfile: () => void;
}) {
  const meta = SOURCE_TYPE_META[profile.type];
  const Icon = meta.icon;
  const health = HEALTH_META[profile.healthStatus ?? 'untested'];

  return (
    <div
      className={cn(
        'group flex items-center gap-3 px-4 py-3 border-b border-border cursor-pointer transition-colors hover:bg-muted/40',
        selected && 'bg-primary/5 border-l-2 border-l-primary'
      )}
      onClick={onSelect}
    >
      {/* Type icon */}
      <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', meta.bg)}>
        <Icon className={cn('w-4 h-4', meta.color)} />
      </div>

      {/* Name + desc */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm font-medium text-foreground truncate min-w-0">{profile.name}</span>
          <Badge variant="secondary" className={cn('text-[10px] font-medium shrink-0 whitespace-nowrap', meta.color, meta.bg)}>
            {meta.label}
          </Badge>
          {!profile.active && (
            <Badge variant="outline" className="text-[10px] text-muted-foreground shrink-0 whitespace-nowrap">Inactive</Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground truncate mt-0.5">{profile.description}</p>
      </div>

      {/* Health */}
      <div className="hidden lg:flex items-center gap-1.5 shrink-0 w-20">
        <span className={cn('w-2 h-2 rounded-full shrink-0', health.dot)} />
        <span className={cn('text-xs whitespace-nowrap', health.color)}>{health.label}</span>
      </div>

      {/* Actions — always reserves space, visible on hover */}
      <div className="flex items-center gap-1 shrink-0 w-28 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); onTest(); }}>
          <Zap className="w-3.5 h-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); onProfile(); }}>
          <Activity className="w-3.5 h-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); onEdit(); }}>
          <Edit2 className="w-3.5 h-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={e => { e.stopPropagation(); onDelete(); }}>
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>

      <ChevronRight className={cn('w-4 h-4 shrink-0 text-muted-foreground transition-opacity', selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-50')} />
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ConnectionProfilesPage() {
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState<SourceProfile[]>(mockSourceProfiles);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(profiles[0]?.id ?? null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<SourceProfile | null>(null);
  const [profilingTarget, setProfilingTarget] = useState<SourceProfile | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);

  const filtered = useMemo(() => profiles.filter(p => {
    if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.description.toLowerCase().includes(search.toLowerCase())) return false;
    if (typeFilter !== 'all' && p.type !== typeFilter) return false;
    if (statusFilter === 'active' && !p.active) return false;
    if (statusFilter === 'inactive' && p.active) return false;
    if (statusFilter === 'drift' && !p.drift?.hasDrift) return false;
    if (statusFilter === 'error' && p.healthStatus !== 'error') return false;
    return true;
  }), [profiles, search, typeFilter, statusFilter]);

  const selected = profiles.find(p => p.id === selectedId) ?? null;

  const stats = useMemo(() => ({
    total: profiles.length,
    active: profiles.filter(p => p.active).length,
    drift: profiles.filter(p => p.drift?.hasDrift).length,
    errors: profiles.filter(p => p.healthStatus === 'error').length,
  }), [profiles]);

  const handleTest = (profile: SourceProfile) => {
    setTestingId(profile.id);
    setTimeout(() => {
      setTestingId(null);
      const success = profile.healthStatus !== 'error';
      toast[success ? 'success' : 'error'](
        success
          ? `Connected to "${profile.name}" — ${profile.lastTestLatencyMs ?? 200}ms`
          : `Connection failed: "${profile.name}" — Check credentials or network`
      );
    }, 1800);
  };

  const handleToggleActive = (id: string) => {
    setProfiles(ps => ps.map(p => p.id === id ? { ...p, active: !p.active } : p));
    const p = profiles.find(x => x.id === id);
    toast.info(`"${p?.name}" ${p?.active ? 'deactivated' : 'activated'}`);
  };

  const handleDelete = (id: string) => {
    const p = profiles.find(x => x.id === id);
    setProfiles(ps => ps.filter(x => x.id !== id));
    if (selectedId === id) setSelectedId(profiles[0]?.id ?? null);
    toast.success(`Deleted "${p?.name}"`);
  };

  const handleSave = (profile: SourceProfile) => {
    setProfiles(ps => {
      const exists = ps.find(p => p.id === profile.id);
      if (exists) return ps.map(p => p.id === profile.id ? profile : p);
      return [profile, ...ps];
    });
    setSelectedId(profile.id);
    setDrawerOpen(false);
    setEditingProfile(null);
    toast.success(`Source profile "${profile.name}" saved`);
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Source Profiles"
          guideKey="source_profiles"
          description="Configure, test and profile data sources for reconciliation runs"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="h-8 text-muted-foreground hidden md:flex" onClick={() => navigate('/settings/connection-profiles/source-health')}>
                <Activity className="w-3.5 h-3.5 mr-1.5" />Health Dashboard
              </Button>
              <Button size="sm" className="h-8" onClick={() => { setEditingProfile(null); setDrawerOpen(true); }}>
                <Plus className="w-3.5 h-3.5 mr-1.5" />New Profile
              </Button>
            </div>
          }
        >
          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            <StatCard label="Total Profiles" value={stats.total} icon={Server} />
            <StatCard label="Active Sources" value={stats.active} icon={CheckCircle2} className="bg-emerald-400/10" />
            <StatCard label="Schema Drift" value={stats.drift} icon={AlertTriangle} className="bg-amber-400/10" />
            <StatCard label="Connection Errors" value={stats.errors} icon={XCircle} className="bg-destructive/10" />
          </div>

          {/* Main grid: list + detail */}
          <div className="flex gap-4 min-h-0">
            {/* Left: profile list */}
            <div className="flex flex-col min-w-0 w-full lg:w-[420px] shrink-0">
              <Card className="flex flex-col min-h-0 h-full">
                {/* Filters */}
                <div className="p-3 border-b border-border space-y-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Search profiles…"
                      className="pl-8 h-8 text-xs"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                      <SelectTrigger className="h-7 text-xs flex-1">
                        <SelectValue placeholder="Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        {(Object.keys(SOURCE_TYPE_META) as SourceType[]).map(t => (
                          <SelectItem key={t} value={t}>{SOURCE_TYPE_META[t].label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="h-7 text-xs flex-1">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="drift">Schema Drift</SelectItem>
                        <SelectItem value="error">Error</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Table header */}
                <div className="hidden lg:flex items-center gap-3 px-4 py-2 border-b border-border bg-muted/30">
                  <div className="w-8 shrink-0" />
                  <div className="flex-1 text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Profile</div>
                  <div className="w-20 text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Health</div>
                  <div className="w-28 shrink-0" />
                  <div className="w-4 shrink-0" />
                </div>

                {/* Rows */}
                <div className="flex-1 overflow-y-auto">
                  {filtered.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <Filter className="w-8 h-8 text-muted-foreground mb-2" />
                      <p className="text-sm font-medium text-foreground">No profiles match filters</p>
                      <p className="text-xs text-muted-foreground mt-1">Try adjusting search or filter</p>
                    </div>
                  ) : (
                    filtered.map(profile => (
                      <ProfileRow
                        key={profile.id}
                        profile={profile}
                        selected={profile.id === selectedId}
                        onSelect={() => setSelectedId(profile.id)}
                        onEdit={() => { setEditingProfile(profile); setDrawerOpen(true); }}
                        onDelete={() => handleDelete(profile.id)}
                        onTest={() => handleTest(profile)}
                        onProfile={() => setProfilingTarget(profile)}
                      />
                    ))
                  )}
                </div>
              </Card>
            </div>

            {/* Right: detail panel */}
            {selected && (
              <div className="hidden lg:flex flex-col flex-1 min-w-0">
                <ProfileDetailPanel
                  profile={selected}
                  testing={testingId === selected.id}
                  onTest={() => handleTest(selected)}
                  onEdit={() => { setEditingProfile(selected); setDrawerOpen(true); }}
                  onToggleActive={() => handleToggleActive(selected.id)}
                  onOpenProfiling={() => setProfilingTarget(selected)}
                />
              </div>
            )}
          </div>

          {/* Create/Edit Drawer */}
          <SourceProfileDrawer
            open={drawerOpen}
            profile={editingProfile}
            onClose={() => { setDrawerOpen(false); setEditingProfile(null); }}
            onSave={handleSave}
          />

          {/* Profiling Sheet */}
          <Sheet open={!!profilingTarget} onOpenChange={open => !open && setProfilingTarget(null)}>
            <SheetContent side="right" className="w-full md:max-w-2xl p-0 overflow-y-auto">
              <SheetHeader className="px-6 py-4 border-b border-border">
                <SheetTitle className="flex items-center gap-2 text-sm">
                  <Activity className="w-4 h-4 text-primary" />
                  Source Profiling — {profilingTarget?.name}
                </SheetTitle>
              </SheetHeader>
              {profilingTarget && (
                <SourceProfilingPanel profile={profilingTarget} />
              )}
            </SheetContent>
          </Sheet>
        </PageShell>
      )}
    </AppLayout>
  );
}

// ─── Profile detail panel ─────────────────────────────────────────────────────

function ProfileDetailPanel({
  profile, testing, onTest, onEdit, onToggleActive, onOpenProfiling,
}: {
  profile: SourceProfile;
  testing: boolean;
  onTest: () => void;
  onEdit: () => void;
  onToggleActive: () => void;
  onOpenProfiling: () => void;
}) {
  const meta = SOURCE_TYPE_META[profile.type];
  const Icon = meta.icon;
  const health = HEALTH_META[profile.healthStatus ?? 'untested'];

  return (
    <Card className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-start gap-3">
          <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5', meta.bg)}>
            <Icon className={cn('w-5 h-5', meta.color)} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-semibold text-foreground text-balance">{profile.name}</h2>
              <Badge variant="secondary" className={cn('text-[10px]', meta.color, meta.bg)}>{meta.label}</Badge>
              {profile.drift?.hasDrift && (
                <Badge variant="outline" className="text-[10px] text-amber-400 border-amber-400/30">Schema Drift</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1 text-pretty">{profile.description}</p>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <span className="text-xs text-muted-foreground">Owner: <span className="text-foreground">{profile.owner}</span></span>
              {profile.tags.map(tag => (
                <Badge key={tag} variant="outline" className="text-[10px]">{tag}</Badge>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onToggleActive}>
              {profile.active
                ? <ToggleRight className="w-4 h-4 text-emerald-400" />
                : <ToggleLeft className="w-4 h-4 text-muted-foreground" />}
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEdit}>
              <Edit2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-4 gap-2 mt-3">
          {[
            { label: 'Health', value: <span className={cn('flex items-center gap-1', health.color)}><span className={cn('w-1.5 h-1.5 rounded-full', health.dot)} />{health.label}</span> },
            { label: 'Last Test', value: profile.lastTestedAt ? new Date(profile.lastTestedAt).toLocaleDateString() : '—' },
            { label: 'Rows', value: profile.lastRowCount?.toLocaleString() ?? '—' },
            { label: 'Error Rate', value: profile.errorRate != null ? `${profile.errorRate}%` : '—' },
          ].map(({ label, value }) => (
            <div key={label} className="bg-muted/30 rounded-lg p-2.5 text-center">
              <div className="text-[10px] text-muted-foreground mb-1">{label}</div>
              <div className="text-xs font-medium text-foreground">{value}</div>
            </div>
          ))}
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 mt-3">
          <Button size="sm" className="h-7 text-xs flex-1" onClick={onTest} disabled={testing}>
            {testing ? <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 mr-1.5" />}
            {testing ? 'Testing…' : 'Test Connection'}
            {!testing && profile.lastTestLatencyMs && (
              <span className="ml-1.5 px-1 py-0 text-[10px] bg-primary/20 text-primary rounded">{profile.lastTestLatencyMs}ms</span>
            )}
          </Button>
          <Button variant="secondary" size="sm" className="h-7 text-xs flex-1" onClick={onOpenProfiling}>
            <Activity className="w-3.5 h-3.5 mr-1.5" />Profile Source
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="config" className="flex flex-col flex-1 min-h-0">
        <TabsList className="w-full rounded-none border-b border-border bg-transparent h-9 px-4 justify-start gap-1 shrink-0">
          {['config', 'schema', 'drift', 'history', 'templates'].map(tab => (
            <TabsTrigger key={tab} value={tab} className="text-xs h-7 capitalize data-[state=active]:bg-muted">
              {tab === 'templates' ? 'Mappings' : tab}
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="flex-1 overflow-y-auto p-4">
          {/* Config tab */}
          <TabsContent value="config" className="mt-0">
            <ConfigDisplay profile={profile} />
          </TabsContent>

          {/* Schema tab */}
          <TabsContent value="schema" className="mt-0">
            <SchemaDisplay profile={profile} />
          </TabsContent>

          {/* Drift tab */}
          <TabsContent value="drift" className="mt-0">
            <DriftDisplay profile={profile} />
          </TabsContent>

          {/* History tab */}
          <TabsContent value="history" className="mt-0">
            <HistoryDisplay profile={profile} />
          </TabsContent>

          {/* Templates tab */}
          <TabsContent value="templates" className="mt-0">
            <TemplatesDisplay profile={profile} />
          </TabsContent>
        </div>
      </Tabs>
    </Card>
  );
}

// ─── Config display ───────────────────────────────────────────────────────────

function ConfigDisplay({ profile }: { profile: SourceProfile }) {
  const cfg = profile.config as unknown as Record<string, unknown>;
  const redactedKeys = new Set(['password', 'sshKey', 'bearerToken', 'secretAccessKey', 'apiKeyValue', 'oauthClientSecret', 'connectionString']);

  const renderValue = (key: string, val: unknown): string => {
    if (redactedKeys.has(key)) return '••••••••••••';
    if (Array.isArray(val)) return val.length > 0 ? `${val.length} item(s)` : '—';
    if (typeof val === 'object' && val !== null) return JSON.stringify(val);
    if (val === undefined || val === null || val === '') return '—';
    return String(val);
  };

  const isQueryField = (key: string) => key === 'query';

  const entries = Object.entries(cfg).filter(([, v]) => v !== undefined && v !== null && v !== '');

  return (
    <div className="space-y-1">
      <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide mb-3">Configuration</p>
      {entries.map(([key, val]) => (
        isQueryField(key) ? (
          <div key={key} className="mb-3">
            <p className="text-[10px] text-muted-foreground mb-1 capitalize">{key.replace(/([A-Z])/g, ' $1')}</p>
            <pre className="bg-muted/40 rounded-lg p-3 text-[11px] font-mono text-foreground overflow-x-auto whitespace-pre-wrap">{String(val)}</pre>
          </div>
        ) : (
          <div key={key} className="flex items-start gap-2 py-1.5 border-b border-border/50">
            <span className="text-xs text-muted-foreground w-36 shrink-0 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
            <span className="text-xs text-foreground font-mono flex-1 break-all">{renderValue(key, val)}</span>
          </div>
        )
      ))}
    </div>
  );
}

// ─── Schema display ───────────────────────────────────────────────────────────

function SchemaDisplay({ profile }: { profile: SourceProfile }) {
  if (!profile.currentSchema) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Eye className="w-8 h-8 text-muted-foreground mb-2" />
        <p className="text-sm font-medium">No schema snapshot yet</p>
        <p className="text-xs text-muted-foreground mt-1">Run a profile to detect schema</p>
      </div>
    );
  }

  const { columns, rowCount, capturedAt } = profile.currentSchema;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Schema Snapshot</p>
          <p className="text-xs text-muted-foreground mt-0.5">{rowCount.toLocaleString()} rows · captured {new Date(capturedAt).toLocaleString()}</p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border">
              {['Column', 'Type', 'Null%', 'Unique%', 'Min', 'Max'].map(h => (
                <th key={h} className="text-left py-1.5 px-2 text-[10px] font-semibold uppercase text-muted-foreground tracking-wide whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {columns.map(col => (
              <tr key={col.name} className="border-b border-border/50 hover:bg-muted/20">
                <td className="py-2 px-2 font-mono text-foreground font-medium whitespace-nowrap">{col.name}</td>
                <td className="py-2 px-2 whitespace-nowrap">
                  <Badge variant="outline" className="text-[10px] font-normal">{col.dataType}</Badge>
                </td>
                <td className={cn('py-2 px-2 whitespace-nowrap', col.nullPct > 10 ? 'text-amber-400' : 'text-muted-foreground')}>
                  {col.nullPct}%
                </td>
                <td className="py-2 px-2 text-muted-foreground whitespace-nowrap">{col.uniquePct}%</td>
                <td className="py-2 px-2 font-mono text-muted-foreground whitespace-nowrap truncate max-w-[80px]">{col.minValue || '—'}</td>
                <td className="py-2 px-2 font-mono text-muted-foreground whitespace-nowrap truncate max-w-[80px]">{col.maxValue || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Drift display ────────────────────────────────────────────────────────────

function DriftDisplay({ profile }: { profile: SourceProfile }) {
  const drift = profile.drift;

  if (!drift || (!drift.hasDrift && drift.changes.length === 0)) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-2" />
        <p className="text-sm font-medium text-foreground">No schema drift detected</p>
        <p className="text-xs text-muted-foreground mt-1">
          {drift?.checkedAt ? `Checked ${new Date(drift.checkedAt).toLocaleString()}` : 'Run a profile to check drift'}
        </p>
      </div>
    );
  }

  const changeColors: Record<string, string> = {
    added: 'text-emerald-400 bg-emerald-400/10',
    removed: 'text-destructive bg-destructive/10',
    type_changed: 'text-amber-400 bg-amber-400/10',
    unchanged: 'text-muted-foreground',
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        {drift.hasDrift
          ? <AlertTriangle className="w-4 h-4 text-amber-400" />
          : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
        <div>
          <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Schema Drift Report</p>
          <p className="text-xs text-muted-foreground">Checked {new Date(drift.checkedAt).toLocaleString()}</p>
        </div>
      </div>

      <div className="space-y-1">
        {drift.changes.map(c => (
          <div key={c.name} className={cn('flex items-center gap-2 px-3 py-2 rounded-lg', changeColors[c.change])}>
            <span className="font-mono text-xs font-medium flex-1">{c.name}</span>
            <Badge variant="outline" className={cn('text-[10px] border-0 shrink-0', changeColors[c.change])}>
              {c.change === 'type_changed' ? `${c.oldType} → ${c.newType}` : c.change}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── History display ──────────────────────────────────────────────────────────

function HistoryDisplay({ profile }: { profile: SourceProfile }) {
  const runs = profile.profileHistory ?? [];

  return (
    <div>
      <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide mb-3">Profile Run History</p>
      {runs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <History className="w-8 h-8 text-muted-foreground mb-2" />
          <p className="text-sm font-medium">No profile runs yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {runs.map((run, i) => (
            <div key={run.id} className={cn('flex items-center gap-3 p-3 rounded-lg border', i === 0 ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/20')}>
              <div className={cn('w-7 h-7 rounded-full flex items-center justify-center shrink-0', run.status === 'success' ? 'bg-emerald-400/10' : 'bg-destructive/10')}>
                {run.status === 'success'
                  ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  : <XCircle className="w-3.5 h-3.5 text-destructive" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-foreground">{new Date(run.profiledAt).toLocaleString()}</span>
                  {i === 0 && <Badge className="text-[10px] h-4 bg-primary/20 text-primary">Latest</Badge>}
                </div>
                {run.errorMessage ? (
                  <p className="text-[11px] text-destructive mt-0.5 truncate">{run.errorMessage}</p>
                ) : (
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {run.rowCount.toLocaleString()} rows · {(run.duration / 1000).toFixed(1)}s · hash {run.schemaHash}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Templates display ────────────────────────────────────────────────────────

function TemplatesDisplay({ profile }: { profile: SourceProfile }) {
  const templates = profile.mappingTemplates ?? [];

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">Field Mapping Templates</p>
        <Button variant="ghost" size="sm" className="h-6 text-[11px] text-primary" onClick={() => toast.info('Create mapping template coming soon')}>
          <Plus className="w-3 h-3 mr-1" />New Template
        </Button>
      </div>
      {templates.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <ArrowRight className="w-8 h-8 text-muted-foreground mb-2" />
          <p className="text-sm font-medium">No mapping templates</p>
          <p className="text-xs text-muted-foreground mt-1">Save column mappings from a reconciliation run</p>
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map(tpl => (
            <div key={tpl.id} className="border border-border rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground">{tpl.name}</span>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => toast.info('Template copied')}><Copy className="w-3 h-3" /></Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive" onClick={() => toast.info('Template deleted')}><Trash2 className="w-3 h-3" /></Button>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mb-2">{tpl.mappings.length} mapped fields · Created {new Date(tpl.createdAt).toLocaleDateString()}</p>
              <div className="space-y-1">
                {tpl.mappings.slice(0, 3).map(m => (
                  <div key={m.targetField} className="flex items-center gap-1 text-[11px]">
                    <span className="font-mono text-muted-foreground w-24 truncate">{m.referenceColumn}</span>
                    <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
                    <span className="font-mono text-primary w-24 truncate">{m.targetField}</span>
                    <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
                    <span className="font-mono text-muted-foreground w-24 truncate">{m.amountColumn}</span>
                  </div>
                ))}
                {tpl.mappings.length > 3 && (
                  <p className="text-[10px] text-muted-foreground">+{tpl.mappings.length - 3} more fields</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
