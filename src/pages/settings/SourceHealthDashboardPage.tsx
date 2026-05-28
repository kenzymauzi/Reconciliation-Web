import { useState, useMemo } from 'react';
import { toast } from 'sonner';
import {
  Server, Globe, Database, Cloud, Upload,
  CheckCircle2, XCircle, AlertTriangle, Clock,
  RefreshCw, Activity, TrendingUp, TrendingDown,
  AlertCircle, Zap,
} from 'lucide-react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { mockSourceProfiles, mockDriftAlerts } from '@/lib/mock-source-profiles';
import type { SourceProfile, SourceType, SourceHealthStatus } from '@/types/types';
import { SourceProfilingPanel } from '@/pages/settings/source-profiling-panel';

const SOURCE_TYPE_META: Record<SourceType, { label: string; icon: React.ComponentType<{ className?: string }>; color: string; bg: string }> = {
  sftp:        { label: 'SFTP',        icon: Server,   color: 'text-blue-400',    bg: 'bg-blue-400/10' },
  ftp:         { label: 'FTP',         icon: Server,   color: 'text-indigo-400',  bg: 'bg-indigo-400/10' },
  api:         { label: 'REST API',    icon: Globe,    color: 'text-purple-400',  bg: 'bg-purple-400/10' },
  database:    { label: 'Database',    icon: Database, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  s3:          { label: 'AWS S3',      icon: Cloud,    color: 'text-amber-400',   bg: 'bg-amber-400/10' },
  file_upload: { label: 'File Upload', icon: Upload,   color: 'text-pink-400',    bg: 'bg-pink-400/10' },
};

const HEALTH_CONFIG: Record<SourceHealthStatus, { label: string; icon: React.ComponentType<{ className?: string }>; textColor: string; bgColor: string; borderColor: string; dotColor: string }> = {
  healthy:  { label: 'Healthy',  icon: CheckCircle2,   textColor: 'text-emerald-400', bgColor: 'bg-emerald-400/10', borderColor: 'border-emerald-400/30', dotColor: 'bg-emerald-400' },
  warning:  { label: 'Warning',  icon: AlertTriangle,  textColor: 'text-amber-400',   bgColor: 'bg-amber-400/10',   borderColor: 'border-amber-400/30',   dotColor: 'bg-amber-400' },
  error:    { label: 'Error',    icon: XCircle,        textColor: 'text-destructive',  bgColor: 'bg-destructive/10', borderColor: 'border-destructive/30',  dotColor: 'bg-destructive' },
  untested: { label: 'Untested', icon: Clock,          textColor: 'text-muted-foreground', bgColor: 'bg-muted/30', borderColor: 'border-border', dotColor: 'bg-muted-foreground' },
};

// ─── Sparkline ────────────────────────────────────────────────────────────────

function Sparkline({ data, color = '#2563eb' }: { data: number[]; color?: string }) {
  if (!data || data.length < 2) return <div className="h-8 w-16 bg-muted/30 rounded" />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const h = 32;
  const w = 64;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 4) - 2;
    return `${x},${y}`;
  }).join(' ');

  const trend = data[data.length - 1] > data[0];

  return (
    <div className="flex items-center gap-1.5">
      <svg width={w} height={h} className="shrink-0">
        <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {trend
        ? <TrendingUp className="w-3 h-3 text-emerald-400 shrink-0" />
        : <TrendingDown className="w-3 h-3 text-destructive shrink-0" />}
    </div>
  );
}

// ─── Health card ──────────────────────────────────────────────────────────────

function HealthCard({
  profile, onTest, onProfile, testing,
}: {
  profile: SourceProfile;
  onTest: () => void;
  onProfile: () => void;
  testing: boolean;
}) {
  const typeMeta = SOURCE_TYPE_META[profile.type];
  const TypeIcon = typeMeta.icon;
  const status = profile.healthStatus ?? 'untested';
  const health = HEALTH_CONFIG[status];
  const HealthIcon = health.icon;

  return (
    <Card className={cn('border transition-colors hover:border-border/80 flex flex-col', health.borderColor)}>
      <CardHeader className="pb-2 pt-4 px-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', typeMeta.bg)}>
              <TypeIcon className={cn('w-4 h-4', typeMeta.color)} />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-xs font-semibold text-foreground truncate">{profile.name}</CardTitle>
              <Badge variant="secondary" className={cn('text-[10px] mt-0.5', typeMeta.color, typeMeta.bg)}>{typeMeta.label}</Badge>
            </div>
          </div>
          <div className={cn('flex items-center gap-1 px-2 py-1 rounded-full shrink-0', health.bgColor)}>
            <HealthIcon className={cn('w-3 h-3', health.textColor)} />
            <span className={cn('text-[10px] font-medium', health.textColor)}>{health.label}</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-4 flex-1 flex flex-col">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="bg-muted/30 rounded-lg p-2">
            <p className="text-[10px] text-muted-foreground">Last Tested</p>
            <p className="text-[11px] font-medium text-foreground mt-0.5">
              {profile.lastTestedAt ? new Date(profile.lastTestedAt).toLocaleDateString() : '—'}
            </p>
            {profile.lastTestLatencyMs && (
              <p className={cn('text-[10px]', profile.lastTestSuccess ? 'text-emerald-400' : 'text-destructive')}>
                {profile.lastTestSuccess ? `${profile.lastTestLatencyMs}ms` : 'Failed'}
              </p>
            )}
          </div>
          <div className="bg-muted/30 rounded-lg p-2">
            <p className="text-[10px] text-muted-foreground">Last Profiled</p>
            <p className="text-[11px] font-medium text-foreground mt-0.5">
              {profile.lastProfiledAt ? new Date(profile.lastProfiledAt).toLocaleDateString() : '—'}
            </p>
            {profile.lastRowCount != null && (
              <p className="text-[10px] text-muted-foreground">{profile.lastRowCount.toLocaleString()} rows</p>
            )}
          </div>
        </div>

        {/* Row count sparkline */}
        {profile.rowCountHistory && profile.rowCountHistory.length > 1 && (
          <div className="mb-3">
            <p className="text-[10px] text-muted-foreground mb-1">Row count trend (7 runs)</p>
            <Sparkline data={profile.rowCountHistory} />
          </div>
        )}

        {/* Schema drift alert */}
        {profile.drift?.hasDrift && (
          <div className="flex items-center gap-1.5 p-2 bg-amber-400/10 border border-amber-400/20 rounded-lg mb-3">
            <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
            <p className="text-[10px] text-amber-400">
              Schema drift: {profile.drift.changes.filter(c => c.change !== 'unchanged').length} column(s) changed
            </p>
          </div>
        )}

        {/* Error rate */}
        {profile.errorRate != null && profile.errorRate > 0 && (
          <div className="flex items-center justify-between mb-3">
            <p className="text-[10px] text-muted-foreground">Error rate</p>
            <p className={cn('text-[11px] font-medium', profile.errorRate > 10 ? 'text-destructive' : 'text-amber-400')}>{profile.errorRate}%</p>
          </div>
        )}

        <div className="mt-auto flex gap-2">
          <Button variant="secondary" size="sm" className="h-7 text-[11px] flex-1" onClick={onTest} disabled={testing || profile.type === 'file_upload'}>
            {testing ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : <Zap className="w-3 h-3 mr-1" />}
            {testing ? 'Testing…' : 'Test'}
          </Button>
          <Button variant="ghost" size="sm" className="h-7 text-[11px] flex-1" onClick={onProfile}>
            <Activity className="w-3 h-3 mr-1" />Profile
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function SourceHealthDashboardPage() {
  const [profiles, setProfiles] = useState(mockSourceProfiles);
  const [testingIds, setTestingIds] = useState<Set<string>>(new Set());
  const [profilingTarget, setProfilingTarget] = useState<SourceProfile | null>(null);
  const [bulkTesting, setBulkTesting] = useState(false);

  const stats = useMemo(() => ({
    total: profiles.length,
    healthy: profiles.filter(p => p.healthStatus === 'healthy').length,
    warning: profiles.filter(p => p.healthStatus === 'warning').length,
    error: profiles.filter(p => p.healthStatus === 'error').length,
    drift: profiles.filter(p => p.drift?.hasDrift).length,
  }), [profiles]);

  const handleTest = (profile: SourceProfile) => {
    if (profile.type === 'file_upload') return;
    setTestingIds(s => new Set([...s, profile.id]));
    setTimeout(() => {
      setTestingIds(s => { const n = new Set(s); n.delete(profile.id); return n; });
      const ok = profile.healthStatus !== 'error';
      toast[ok ? 'success' : 'error'](
        ok ? `"${profile.name}" — connected (${profile.lastTestLatencyMs ?? 200}ms)` : `"${profile.name}" — connection failed`
      );
    }, 1600 + Math.random() * 800);
  };

  const handleBulkTest = () => {
    setBulkTesting(true);
    const testable = profiles.filter(p => p.type !== 'file_upload');
    testable.forEach(p => handleTest(p));
    setTimeout(() => {
      setBulkTesting(false);
      toast.success(`Tested ${testable.length} sources`);
    }, 3500);
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Source Health Dashboard"
          guideKey="source_health"
          description="Monitor connectivity, schema drift, and profiling status for all data sources"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <Button size="sm" className="h-8 text-xs" onClick={handleBulkTest} disabled={bulkTesting}>
              {bulkTesting
                ? <><RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />Testing All…</>
                : <><Zap className="w-3.5 h-3.5 mr-1.5" />Test All Sources</>}
            </Button>
          }
        >
          {/* Summary row */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
            {[
              { label: 'Total Sources', value: stats.total,   color: 'text-foreground',        icon: Server },
              { label: 'Healthy',       value: stats.healthy, color: 'text-emerald-400',        icon: CheckCircle2 },
              { label: 'Warning',       value: stats.warning, color: 'text-amber-400',          icon: AlertTriangle },
              { label: 'Error',         value: stats.error,   color: 'text-destructive',        icon: XCircle },
              { label: 'Schema Drift',  value: stats.drift,   color: 'text-amber-400',          icon: AlertCircle },
            ].map(({ label, value, color, icon: Icon }) => (
              <Card key={label}>
                <CardContent className="p-4 flex items-center gap-3">
                  <Icon className={cn('w-5 h-5 shrink-0', color)} />
                  <div>
                    <p className={cn('text-2xl font-bold leading-none', color)}>{value}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex gap-5 min-w-0">
            {/* Health grid */}
            <div className="flex-1 min-w-0">
              <h2 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide mb-3">Source Status</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {profiles.map(profile => (
                  <HealthCard
                    key={profile.id}
                    profile={profile}
                    testing={testingIds.has(profile.id)}
                    onTest={() => handleTest(profile)}
                    onProfile={() => setProfilingTarget(profile)}
                  />
                ))}
              </div>
            </div>

            {/* Drift alerts feed */}
            <div className="hidden xl:block w-72 shrink-0">
              <h2 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide mb-3">Schema Drift Alerts</h2>
              <Card>
                {mockDriftAlerts.length === 0 ? (
                  <CardContent className="p-4 text-center">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
                    <p className="text-xs font-medium">No drift alerts</p>
                    <p className="text-[11px] text-muted-foreground mt-1">All schemas are consistent</p>
                  </CardContent>
                ) : (
                  <CardContent className="p-0">
                    {mockDriftAlerts.map((alert, i) => (
                      <div key={alert.id}>
                        {i > 0 && <Separator />}
                        <div className="p-4">
                          <div className="flex items-start gap-2">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-foreground truncate">{alert.profileName}</p>
                              <p className="text-[11px] text-amber-400 mt-0.5">{alert.summary}</p>
                              <p className="text-[10px] text-muted-foreground mt-1">{new Date(alert.detectedAt).toLocaleString()}</p>
                              <div className="flex flex-wrap gap-1 mt-2">
                                {alert.changes.map(c => (
                                  <Badge
                                    key={c.name}
                                    variant="outline"
                                    className={cn('text-[10px]', c.change === 'added' ? 'text-emerald-400' : c.change === 'removed' ? 'text-destructive' : 'text-amber-400')}
                                  >
                                    {c.name}: {c.change}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                )}
              </Card>
            </div>
          </div>

          {/* Profiling sheet */}
          <Sheet open={!!profilingTarget} onOpenChange={open => !open && setProfilingTarget(null)}>
            <SheetContent side="right" className="w-full md:max-w-2xl p-0 overflow-y-auto max-w-[calc(100%-2rem)]">
              <SheetHeader className="px-6 py-4 border-b border-border">
                <SheetTitle className="flex items-center gap-2 text-sm">
                  <Activity className="w-4 h-4 text-primary" />
                  Source Profiling — {profilingTarget?.name}
                </SheetTitle>
              </SheetHeader>
              {profilingTarget && <SourceProfilingPanel profile={profilingTarget} />}
            </SheetContent>
          </Sheet>
        </PageShell>
      )}
    </AppLayout>
  );
}
