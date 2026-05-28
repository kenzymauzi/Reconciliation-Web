// @ts-nocheck
import { useState, useMemo } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useConnectionProfiles } from '@/hooks/useAdmin';
import {
  CheckCircle2, XCircle, Clock, AlertTriangle, RefreshCw,
  Settings, Activity, Wifi, WifiOff, Zap, TrendingUp,
  Shield, ShieldAlert, ShieldCheck, Database, Globe,
  Server, FileText, Bell, Tag, User, Calendar, Play,
  Pause, Search, Filter, ChevronDown, ChevronUp, Info,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';


// ─── Metadata ────────────────────────────────────────────────────────────────

const STATUS_META: Record<ConnStatus, {
  label: string; textCls: string; cls: string;
  badgeCls: string; Icon: React.ElementType;
}> = {
  connected:    { label: 'Connected',    textCls: 'text-[hsl(160_84%_39%)]', cls: 'border-[hsl(160_84%_39%)]/30 bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)]', badgeCls: 'bg-[hsl(160_84%_39%)]/15 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',  Icon: Wifi },
  degraded:     { label: 'Degraded',     textCls: 'text-[hsl(var(--warning))]', cls: 'border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]', badgeCls: 'bg-[hsl(var(--warning))]/15 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30', Icon: AlertTriangle },
  disconnected: { label: 'Disconnected', textCls: 'text-destructive', cls: 'border-destructive/30 bg-destructive/10 text-destructive', badgeCls: 'bg-destructive/15 text-destructive border-destructive/30', Icon: WifiOff },
  maintenance:  { label: 'Maintenance',  textCls: 'text-muted-foreground', cls: 'border-border bg-muted/30 text-muted-foreground', badgeCls: 'bg-muted text-muted-foreground border-border', Icon: Clock },
};

const TYPE_ICON: Record<string, React.ElementType> = {
  'SWIFT':    Zap, 'REST API': Globe, 'SFTP': Server, 'Database': Database,
  'MQ':       Activity, 'FTP': FileText, 'S3': FileText, 'gRPC': Globe,
};

const EVENT_META: Record<IntegrationEventType, { textCls: string; Icon: React.ElementType; label: string }> = {
  connected:        { textCls: 'text-[hsl(160_84%_39%)]',        Icon: CheckCircle2, label: 'Connected' },
  disconnected:     { textCls: 'text-destructive',                Icon: XCircle,      label: 'Disconnected' },
  degraded:         { textCls: 'text-[hsl(var(--warning))]',     Icon: AlertTriangle,label: 'Degraded' },
  config_change:    { textCls: 'text-primary',                    Icon: Settings,     label: 'Config Change' },
  test_success:     { textCls: 'text-[hsl(160_84%_39%)]',        Icon: CheckCircle2, label: 'Test Passed' },
  test_fail:        { textCls: 'text-destructive',                Icon: XCircle,      label: 'Test Failed' },
  cert_warning:     { textCls: 'text-[hsl(var(--warning))]',     Icon: ShieldAlert,  label: 'Cert Warning' },
  maintenance_start:{ textCls: 'text-muted-foreground',           Icon: Clock,        label: 'Maintenance' },
  maintenance_end:  { textCls: 'text-[hsl(160_84%_39%)]',        Icon: CheckCircle2, label: 'Maint. End' },
};

const CHART_COLORS = {
  swift:    'hsl(160 84% 39%)',
  ecbApi:   'hsl(var(--destructive))',
  barclays: 'hsl(217 91% 60%)',
  mufg:     'hsl(38 92% 50%)',
  jpmorgan: 'hsl(280 80% 60%)',
  coreDB:   'hsl(var(--muted-foreground))',
  SWIFT:    'hsl(160 84% 39%)',
  'REST API': 'hsl(217 91% 60%)',
  SFTP:     'hsl(38 92% 50%)',
  Database: 'hsl(var(--primary))',
  Other:    'hsl(var(--muted-foreground))',
};

function daysUntil(iso: string | undefined): number | null {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

function certStatus(days: number | null): { cls: string; label: string } {
  if (days === null) return { cls: 'text-muted-foreground', label: 'N/A' };
  if (days < 0)   return { cls: 'text-destructive',              label: 'Expired' };
  if (days < 30)  return { cls: 'text-destructive',              label: `${days}d` };
  if (days < 90)  return { cls: 'text-[hsl(var(--warning))]',   label: `${days}d` };
  return           { cls: 'text-[hsl(160_84%_39%)]',             label: `${days}d` };
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

// ─── Config Dialog ────────────────────────────────────────────────────────────

function ConfigDialog({ integ, onClose }: { integ: IntegrationExtended | null; onClose: () => void }) {
  const [host, setHost]   = useState(integ?.host ?? '');
  const [port, setPort]   = useState(String(integ?.port ?? ''));
  const [proto, setProto] = useState(integ?.protocol ?? '');
  const [auth, setAuth]   = useState(integ?.authMethod ?? 'mtls');
  const [timeout, setTO]  = useState(String(integ?.timeoutSec ?? 30));
  const [retry, setRetry] = useState(integ?.retryPolicy ?? 'exponential');
  if (!integ) return null;

  const authOpts = [
    { v: 'mTLS',           l: 'Mutual TLS (mTLS)' },
    { v: 'OAuth2',         l: 'OAuth2 Client Credentials' },
    { v: 'API Key',        l: 'API Key' },
    { v: 'Bearer Token',   l: 'Bearer Token' },
    { v: 'SSH Key',        l: 'SSH Key' },
    { v: 'IAM Role',       l: 'IAM Role' },
    { v: 'Service Account',l: 'Service Account' },
    { v: 'Basic Auth',     l: 'Basic Auth' },
  ];
  const retryOpts = [
    { v: 'No Retry',       l: 'No Retry' },
    { v: 'Fixed 30s',      l: 'Fixed Interval (30s)' },
    { v: 'Exponential',    l: 'Exponential Back-off' },
  ];

  return (
    <Dialog open={!!integ} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance font-semibold flex items-center gap-2">
            <Settings className="w-4 h-4 text-muted-foreground shrink-0" />Configure: {integ.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="flex gap-2">
            <Badge variant="outline" className="text-[10px]">{integ.type}</Badge>
            <Badge variant="outline" className="text-[10px] capitalize">{integ.environment}</Badge>
          </div>

          <Separator />

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Hostname / Endpoint</label>
            <Input value={host} onChange={e => setHost(e.target.value)} className="h-9" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Port</label>
              <Input value={port} onChange={e => setPort(e.target.value)} className="h-9" type="number" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Protocol</label>
              <Input value={proto} onChange={e => setProto(e.target.value)} className="h-9" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Authentication Method</label>
            <Select value={auth} onValueChange={setAuth}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                {authOpts.map(o => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Timeout (seconds)</label>
              <Input value={timeout} onChange={e => setTO(e.target.value)} type="number" className="h-9" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Retry Policy</label>
              <Select value={retry} onValueChange={setRetry}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {retryOpts.map(o => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {integ.certExpiry && (
            <>
              <Separator />
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />TLS Certificate Expiry
                </label>
                <div className={cn('text-sm font-semibold', certStatus(daysUntil(integ.certExpiry)).cls)}>
                  {new Date(integ.certExpiry).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  {' '}— {certStatus(daysUntil(integ.certExpiry)).label} remaining
                </div>
              </div>
            </>
          )}

          <Separator />
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Owner / Team</label>
            <Input defaultValue={integ.owner} className="h-9" />
          </div>
        </div>

        <DialogFooter className="gap-2 pt-1">
          <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={() => { toast.success('Configuration saved'); onClose(); }}>Save Configuration</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NostroIntegrationsPage() {
  const { data: apiConnections } = useConnectionProfiles();
  const [tab, setTab]                         = useState('overview');
  const [configInteg, setConfigInteg]         = useState<IntegrationExtended | null>(null);
  const [testing, setTesting]                 = useState<Set<string>>(new Set());
  const [search, setSearch]                   = useState('');
  const [filterStatus, setFilterStatus]       = useState('all');
  const [filterType, setFilterType]           = useState('all');
  const [sortField, setSortField]             = useState<'name' | 'latencyMs' | 'uptime30d' | 'errorRate'>('name');
  const [sortDir, setSortDir]                 = useState<'asc' | 'desc'>('asc');
  const [expandedId, setExpandedId]           = useState<string | null>(null);

  // ── KPI derivations ─────────────────────────────────────────────────────
  const total        = integrationsExtended.length;
  const connected    = integrationsExtended.filter(i => i.status === 'connected').length;
  const degraded     = integrationsExtended.filter(i => i.status === 'degraded').length;
  const disconnected = integrationsExtended.filter(i => i.status === 'disconnected').length;
  const activeLat    = integrationsExtended.filter(i => i.latencyMs > 0);
  const avgLatency   = activeLat.length ? Math.round(activeLat.reduce((s, i) => s + i.latencyMs, 0) / activeLat.length) : 0;
  const certExpiring = integrationsExtended.filter(i => { const d = daysUntil(i.certExpiry); return d !== null && d < 60; }).length;

  // ── Filtered / sorted connections list ──────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...integrationsExtended];
    if (search)          list = list.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || i.host.toLowerCase().includes(search.toLowerCase()));
    if (filterStatus !== 'all') list = list.filter(i => i.status === filterStatus);
    if (filterType   !== 'all') list = list.filter(i => i.type   === filterType);
    list.sort((a, b) => {
      const va = a[sortField], vb = b[sortField];
      return sortDir === 'asc'
        ? (va < vb ? -1 : va > vb ? 1 : 0)
        : (va > vb ? -1 : va < vb ? 1 : 0);
    });
    return list;
  }, [search, filterStatus, filterType, sortField, sortDir]);

  const allTypes = Array.from(new Set(integrationsExtended.map(i => i.type)));

  // ── Actions ─────────────────────────────────────────────────────────────
  const testConn = (integ: IntegrationExtended) => {
    setTesting(t => new Set([...t, integ.id]));
    setTimeout(() => {
      setTesting(t => { const n = new Set(t); n.delete(integ.id); return n; });
      if (integ.status === 'disconnected') toast.error(`${integ.name}: Connection failed — ECONNREFUSED`);
      else toast.success(`${integ.name}: Ping successful (${integ.latencyMs}ms)`);
    }, 1400);
  };

  const testAll = () => {
    toast.info('Running connectivity tests on all integrations…');
    integrationsExtended.forEach(i => setTimeout(() => testConn(i), Math.random() * 800));
  };

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  // ── Cert expiry list (sorted by days) ───────────────────────────────────
  const certList = integrationsExtended
    .filter(i => i.certExpiry)
    .map(i => ({ ...i, days: daysUntil(i.certExpiry) }))
    .sort((a, b) => (a.days ?? 9999) - (b.days ?? 9999));

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
          <PageShell
            title="Integrations"
          guideKey="nostro_integrations"
            description="External connection health, latency monitoring, certificate management and event audit"
            onMobileMenuOpen={onMobileMenuOpen}
            action={
              <Button size="sm" onClick={testAll}>
                <Zap className="w-4 h-4 mr-1.5" />Test All
              </Button>
            }
          >
            <div className="space-y-5">

              {/* ── Alert Banners ─────────────────────────────────────────── */}
              {disconnected > 0 && (
                <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3">
                  <WifiOff className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-destructive">
                      {disconnected} integration{disconnected > 1 ? 's' : ''} disconnected
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {integrationsExtended.filter(i => i.status === 'disconnected').map(i => i.name).join(', ')} — immediate investigation required.
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive border border-destructive/30 hover:bg-destructive/10 shrink-0"
                    onClick={() => { setTab('connections'); setFilterStatus('disconnected'); }}>
                    View
                  </Button>
                </div>
              )}
              {certExpiring > 0 && (
                <div className="flex items-start gap-3 rounded-lg border border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/10 px-4 py-3">
                  <ShieldAlert className="w-4 h-4 text-[hsl(var(--warning))] mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[hsl(var(--warning))]">
                      {certExpiring} certificate{certExpiring > 1 ? 's' : ''} expiring within 60 days
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Review TLS renewals to avoid service interruption.
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-[hsl(var(--warning))] border border-[hsl(var(--warning))]/30 hover:bg-[hsl(var(--warning))]/10 shrink-0"
                    onClick={() => setTab('certificates')}>
                    View
                  </Button>
                </div>
              )}

              {/* ── KPI Cards ─────────────────────────────────────────────── */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {[
                  { label: 'Total',        value: total,            icon: Activity,    cls: 'text-primary',                          sub: 'integrations' },
                  { label: 'Connected',    value: connected,        icon: Wifi,        cls: 'text-[hsl(160_84%_39%)]',              sub: `${Math.round(connected/total*100)}% healthy` },
                  { label: 'Degraded',     value: degraded,         icon: AlertTriangle, cls: 'text-[hsl(var(--warning))]',          sub: 'performance issues' },
                  { label: 'Disconnected', value: disconnected,     icon: WifiOff,     cls: 'text-destructive',                      sub: 'offline' },
                  { label: 'Avg Latency',  value: `${avgLatency}ms`,icon: TrendingUp,  cls: avgLatency > 300 ? 'text-[hsl(var(--warning))]' : 'text-foreground', sub: 'active connections' },
                  { label: 'Certs < 60d',  value: certExpiring,     icon: ShieldAlert, cls: certExpiring > 0 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(160_84%_39%)]', sub: 'need renewal' },
                ].map(k => (
                  <Card key={k.label} className="h-full">
                    <CardContent className="p-4 flex flex-col gap-1.5">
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

              {/* ── Tabs ──────────────────────────────────────────────────── */}
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="bg-muted/30 border border-border overflow-x-auto w-full md:w-max flex">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="connections">Connections</TabsTrigger>
                  <TabsTrigger value="performance">Performance</TabsTrigger>
                  <TabsTrigger value="throughput">Throughput</TabsTrigger>
                  <TabsTrigger value="certificates">Certificates</TabsTrigger>
                  <TabsTrigger value="events">Events</TabsTrigger>
                </TabsList>

                {/* ═══════════════════════════════════════════════════════════
                    TAB 1 — OVERVIEW
                ═══════════════════════════════════════════════════════════ */}
                <TabsContent value="overview" className="mt-5 space-y-5">
                  {/* Status grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {integrationsExtended.map(integ => {
                      const sm   = STATUS_META[integ.status];
                      const TIcon = TYPE_ICON[integ.type] ?? Globe;
                      const isExp = expandedId === integ.id;
                      const days = daysUntil(integ.certExpiry);
                      const cs   = certStatus(days);
                      return (
                        <Card key={integ.id}
                          className={cn('h-full transition-colors', integ.status === 'disconnected' && 'border-destructive/30 bg-destructive/[0.02]', integ.status === 'degraded' && 'border-[hsl(var(--warning))]/25')}>
                          <CardContent className="p-4 space-y-3">
                            {/* Header row */}
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 rounded-md bg-muted/60 flex items-center justify-center shrink-0">
                                <TIcon className="w-4 h-4 text-muted-foreground" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-semibold truncate max-w-[200px]">{integ.name}</span>
                                  <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', sm.badgeCls)}>{sm.label}</span>
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted/40 text-muted-foreground">{integ.type}</span>
                                </div>
                                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{integ.description}</p>
                              </div>
                              <sm.Icon className={cn('w-4 h-4 mt-0.5 shrink-0', sm.textCls)} />
                            </div>

                            {/* Uptime bar */}
                            <div className="space-y-1">
                              <div className="flex justify-between text-[10px] text-muted-foreground">
                                <span>30-day Uptime</span>
                                <span className={cn('font-semibold', integ.uptime30d >= 99 ? 'text-[hsl(160_84%_39%)]' : integ.uptime30d >= 95 ? 'text-[hsl(var(--warning))]' : 'text-destructive')}>{integ.uptime30d}%</span>
                              </div>
                              <Progress value={integ.uptime30d}
                                className={cn('h-1.5',
                                  integ.uptime30d < 95 && '[&>div]:bg-destructive',
                                  integ.uptime30d >= 95 && integ.uptime30d < 99 && '[&>div]:bg-[hsl(var(--warning))]',
                                  integ.uptime30d >= 99 && '[&>div]:bg-[hsl(160_84%_39%)]',
                                )} />
                            </div>

                            {/* Metric grid */}
                            <div className="grid grid-cols-3 gap-2 text-center">
                              {[
                                { label: 'Latency',   value: integ.latencyMs > 0 ? `${integ.latencyMs}ms` : '—',  cls: integ.latencyMs > integ.latencyTarget ? 'text-[hsl(var(--warning))]' : 'text-[hsl(160_84%_39%)]' },
                                { label: 'Error Rate',value: `${integ.errorRate}%`, cls: integ.errorRate > 5 ? 'text-destructive' : integ.errorRate > 1 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(160_84%_39%)]' },
                                { label: 'Msg/h',     value: integ.messagesPerHour > 0 ? integ.messagesPerHour.toLocaleString() : '—', cls: 'text-foreground' },
                              ].map(m => (
                                <div key={m.label} className="rounded-md bg-muted/30 px-2 py-1.5">
                                  <p className="text-[10px] text-muted-foreground">{m.label}</p>
                                  <p className={cn('text-sm font-bold tabular-nums', m.cls)}>{m.value}</p>
                                </div>
                              ))}
                            </div>

                            {/* Expandable detail */}
                            <button className="w-full flex items-center justify-between text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                              onClick={() => setExpandedId(isExp ? null : integ.id)}>
                              <span className="flex items-center gap-1"><Info className="w-3 h-3" />Details</span>
                              {isExp ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                            {isExp && (
                              <div className="space-y-1.5 border-t border-border pt-2.5 text-[11px] text-muted-foreground">
                                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                                  <span>Host: <span className="font-mono text-foreground">{integ.host}:{integ.port}</span></span>
                                  <span>Protocol: <strong className="text-foreground">{integ.protocol}</strong></span>
                                  <span>Auth: <strong className="text-foreground">{integ.authMethod}</strong></span>
                                  <span>Retry: <strong className="text-foreground">{integ.retryPolicy}</strong></span>
                                  <span>Timeout: <strong className="text-foreground">{integ.timeoutSec}s</strong></span>
                                  <span>Env: <strong className="text-foreground capitalize">{integ.environment}</strong></span>
                                  <span>Owner: <strong className="text-foreground">{integ.owner}</strong></span>
                                  {integ.certExpiry && <span>Cert: <strong className={cs.cls}>{cs.label}</strong></span>}
                                  {integ.lastSyncAt && <span className="col-span-2">Last Sync: <strong className="text-foreground">{fmtTime(integ.lastSyncAt)}</strong></span>}
                                </div>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {integ.tags.map(t => <span key={t} className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-[10px]">{t}</span>)}
                                </div>
                              </div>
                            )}

                            {/* Action row */}
                            <div className="flex gap-2 pt-1">
                              <Button variant="secondary" size="sm" className="h-7 text-xs flex-1"
                                disabled={testing.has(integ.id)} onClick={() => testConn(integ)}>
                                {testing.has(integ.id)
                                  ? <><RefreshCw className="w-3 h-3 mr-1 animate-spin" />Testing…</>
                                  : <><Zap className="w-3 h-3 mr-1" />Test</>}
                              </Button>
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground hover:text-foreground"
                                onClick={() => setConfigInteg(integ)}>
                                <Settings className="w-3.5 h-3.5 mr-1" />Configure
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </TabsContent>

                {/* ═══════════════════════════════════════════════════════════
                    TAB 2 — CONNECTIONS TABLE
                ═══════════════════════════════════════════════════════════ */}
                <TabsContent value="connections" className="mt-5 space-y-4">
                  {/* Filters */}
                  <Card>
                    <CardContent className="p-4 flex flex-col md:flex-row gap-3">
                      <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                        <Input value={search} onChange={e => setSearch(e.target.value)}
                          placeholder="Search by name or host…" className="pl-8 h-9 text-sm" />
                      </div>
                      <Select value={filterStatus} onValueChange={setFilterStatus}>
                        <SelectTrigger className="h-9 w-full md:w-40"><SelectValue placeholder="Status" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Statuses</SelectItem>
                          {(['connected','degraded','disconnected','maintenance'] as ConnStatus[]).map(s => (
                            <SelectItem key={s} value={s}>{STATUS_META[s].label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={filterType} onValueChange={setFilterType}>
                        <SelectTrigger className="h-9 w-full md:w-36"><SelectValue placeholder="Type" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Types</SelectItem>
                          {allTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {(search || filterStatus !== 'all' || filterType !== 'all') && (
                        <Button variant="ghost" size="sm" className="h-9 text-xs text-muted-foreground"
                          onClick={() => { setSearch(''); setFilterStatus('all'); setFilterType('all'); }}>
                          <Filter className="w-3.5 h-3.5 mr-1" />Clear
                        </Button>
                      )}
                    </CardContent>
                  </Card>

                  <p className="text-xs text-muted-foreground">{filtered.length} of {total} connections</p>

                  {/* Table */}
                  <Card className="min-w-0">
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[900px]">
                          <thead>
                            <tr className="border-b border-border bg-muted/20">
                              {[
                                { label: 'Integration', field: 'name' as const, w: '' },
                                { label: 'Type',        field: null,             w: '' },
                                { label: 'Status',      field: null,             w: '' },
                                { label: 'Uptime',      field: 'uptime30d' as const, w: '' },
                                { label: 'Latency',     field: 'latencyMs' as const, w: '' },
                                { label: 'Error %',     field: 'errorRate' as const, w: '' },
                                { label: 'Msg/h',       field: null,             w: '' },
                                { label: 'Last Check',  field: null,             w: '' },
                                { label: '',            field: null,             w: '' },
                              ].map((h, i) => (
                                <th key={i} className={cn('px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap', h.w)}>
                                  {h.field ? (
                                    <button className="flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => toggleSort(h.field!)}>
                                      {h.label}
                                      {sortField === h.field
                                        ? (sortDir === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)
                                        : <ChevronDown className="w-3 h-3 opacity-30" />}
                                    </button>
                                  ) : h.label}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {filtered.map(i => {
                              const sm = STATUS_META[i.status];
                              return (
                                <tr key={i.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <div className="font-medium max-w-[200px] truncate">{i.name}</div>
                                    <div className="text-[10px] font-mono text-muted-foreground">{i.host}:{i.port}</div>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <span className="px-1.5 py-0.5 rounded border border-border bg-muted/30 text-muted-foreground text-[10px]">{i.type}</span>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', sm.badgeCls)}>{sm.label}</span>
                                  </td>
                                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                                    <span className={cn(i.uptime30d >= 99 ? 'text-[hsl(160_84%_39%)]' : i.uptime30d >= 95 ? 'text-[hsl(var(--warning))]' : 'text-destructive', 'font-medium')}>
                                      {i.uptime30d > 0 ? `${i.uptime30d}%` : '—'}
                                    </span>
                                  </td>
                                  <td className={cn('px-4 py-3 tabular-nums whitespace-nowrap font-medium', i.latencyMs > i.latencyTarget ? 'text-[hsl(var(--warning))]' : i.latencyMs > 0 ? 'text-[hsl(160_84%_39%)]' : 'text-muted-foreground')}>
                                    {i.latencyMs > 0 ? `${i.latencyMs}ms` : '—'}
                                  </td>
                                  <td className={cn('px-4 py-3 tabular-nums whitespace-nowrap font-medium', i.errorRate > 5 ? 'text-destructive' : i.errorRate > 1 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(160_84%_39%)]')}>
                                    {i.errorRate}%
                                  </td>
                                  <td className="px-4 py-3 tabular-nums whitespace-nowrap text-muted-foreground">
                                    {i.messagesPerHour > 0 ? i.messagesPerHour.toLocaleString() : '—'}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                    {new Date(i.lastCheckAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <div className="flex items-center gap-1">
                                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                                        disabled={testing.has(i.id)} onClick={() => testConn(i)}
                                        title="Test connection">
                                        {testing.has(i.id) ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                                      </Button>
                                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                                        onClick={() => setConfigInteg(i)} title="Configure">
                                        <Settings className="w-3.5 h-3.5" />
                                      </Button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                            {filtered.length === 0 && (
                              <tr><td colSpan={9} className="px-4 py-10 text-center text-sm text-muted-foreground">No integrations match the current filters.</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ═══════════════════════════════════════════════════════════
                    TAB 3 — PERFORMANCE
                ═══════════════════════════════════════════════════════════ */}
                <TabsContent value="performance" className="mt-5 space-y-5">
                  {/* Latency trend */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance">Latency Trend (ms) — Last 12 Hours</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={280}>
                          <LineChart data={integrationsTrend12h} margin={{ top: 4, right: 12, left: -4, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={v => `${v}ms`} />
                            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}ms`]} />
                            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <ReferenceLine y={500} stroke="hsl(var(--destructive))" strokeDasharray="4 2" strokeOpacity={0.5} label={{ value: 'Alert', fill: 'hsl(var(--destructive))', fontSize: 9 }} />
                            <Line type="monotone" dataKey="swift"    name="SWIFT GW"       stroke={CHART_COLORS.swift}    strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="ecbApi"   name="ECB API"         stroke={CHART_COLORS.ecbApi}   strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="barclays" name="Barclays SFTP"   stroke={CHART_COLORS.barclays} strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="mufg"     name="MUFG SFTP"       stroke={CHART_COLORS.mufg}     strokeWidth={1.5} dot={false} />
                            <Line type="monotone" dataKey="jpmorgan" name="JPMorgan API"    stroke={CHART_COLORS.jpmorgan} strokeWidth={1.5} dot={false} />
                            <Line type="monotone" dataKey="coreDB"   name="Core DB"         stroke={CHART_COLORS.coreDB}   strokeWidth={1} dot={false} strokeDasharray="4 2" />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Latency benchmarks */}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                    {[
                      { name: 'SWIFT GW',   ms: 42,   target: 200 },
                      { name: 'ECB API',    ms: 1840, target: 500 },
                      { name: 'Barclays',   ms: 110,  target: 300 },
                      { name: 'MUFG',       ms: 340,  target: 300 },
                      { name: 'JPMorgan',   ms: 68,   target: 200 },
                      { name: 'Core DB',    ms: 8,    target: 50  },
                    ].map(b => {
                      const over = b.ms > b.target;
                      const pct  = Math.min(b.ms / b.target * 100, 200);
                      return (
                        <Card key={b.name} className={cn('h-full', over && 'border-[hsl(var(--warning))]/30')}>
                          <CardContent className="p-3 space-y-1.5">
                            <p className="text-[10px] text-muted-foreground text-center">{b.name}</p>
                            <p className={cn('text-xl font-bold tabular-nums text-center', over ? 'text-[hsl(var(--warning))]' : 'text-[hsl(160_84%_39%)]')}>{b.ms}ms</p>
                            <div className="space-y-0.5">
                              <Progress value={Math.min(pct, 100)} className={cn('h-1', over && '[&>div]:bg-[hsl(var(--warning))]', !over && '[&>div]:bg-[hsl(160_84%_39%)]')} />
                              <p className="text-[9px] text-muted-foreground text-center">Target &lt;{b.target}ms {over ? '⚠' : '✓'}</p>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  {/* 8-week uptime trend */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance">Uptime Trend (%) — Last 8 Weeks</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={220}>
                          <LineChart data={integrationsUptimeTrend8w} margin={{ top: 4, right: 12, left: -4, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis domain={[85, 100]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}%`]} />
                            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <ReferenceLine y={99} stroke="hsl(var(--border))" strokeDasharray="4 2" />
                            <Line type="monotone" dataKey="swift"    name="SWIFT GW"       stroke={CHART_COLORS.swift}    strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="ecbApi"   name="ECB API"         stroke={CHART_COLORS.ecbApi}   strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="barclays" name="Barclays SFTP"   stroke={CHART_COLORS.barclays} strokeWidth={1.5} dot={false} />
                            <Line type="monotone" dataKey="mufg"     name="MUFG SFTP"       stroke={CHART_COLORS.mufg}     strokeWidth={1.5} dot={false} />
                            <Line type="monotone" dataKey="jpmorgan" name="JPMorgan API"    stroke={CHART_COLORS.jpmorgan} strokeWidth={1.5} dot={false} />
                            <Line type="monotone" dataKey="coreDB"   name="Core DB"         stroke={CHART_COLORS.coreDB}   strokeWidth={1} dot={false} strokeDasharray="4 2" />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ═══════════════════════════════════════════════════════════
                    TAB 4 — THROUGHPUT
                ═══════════════════════════════════════════════════════════ */}
                <TabsContent value="throughput" className="mt-5 space-y-5">
                  {/* 12h throughput area */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance">Message Throughput — Last 12 Hours</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={260}>
                          <AreaChart data={integrationsThroughput12h} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
                            <defs>
                              {Object.entries(CHART_COLORS).slice(0, 6).map(([k, c]) => (
                                <linearGradient key={k} id={`tg-${k}`} x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%"  stopColor={c} stopOpacity={0.25} />
                                  <stop offset="95%" stopColor={c} stopOpacity={0} />
                                </linearGradient>
                              ))}
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={v => `${v}`} />
                            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <Area type="monotone" dataKey="swift"    name="SWIFT GW"     stroke={CHART_COLORS.swift}    fill={`url(#tg-swift)`}    strokeWidth={1.5} />
                            <Area type="monotone" dataKey="jpmorgan" name="JPMorgan API" stroke={CHART_COLORS.jpmorgan} fill={`url(#tg-jpmorgan)`} strokeWidth={1.5} />
                            <Area type="monotone" dataKey="coreDB"   name="Core DB"      stroke={CHART_COLORS.coreDB}   fill={`url(#tg-coreDB)`}   strokeWidth={1.5} />
                            <Area type="monotone" dataKey="barclays" name="Barclays"     stroke={CHART_COLORS.barclays} fill={`url(#tg-barclays)`} strokeWidth={1} />
                            <Area type="monotone" dataKey="mufg"     name="MUFG"         stroke={CHART_COLORS.mufg}     fill={`url(#tg-mufg)`}     strokeWidth={1} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 7-day stacked volume */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance">Daily Message Volume by Type — 7 Days</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={220}>
                          <BarChart data={integrationsMessageVolume7d} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <Bar dataKey="Database" name="Database" stackId="a" fill={CHART_COLORS.Database} radius={[0,0,0,0]} />
                            <Bar dataKey="SWIFT"    name="SWIFT"    stackId="a" fill={CHART_COLORS.SWIFT}    />
                            <Bar dataKey="REST API" name="REST API" stackId="a" fill={CHART_COLORS['REST API']} />
                            <Bar dataKey="SFTP"     name="SFTP"     stackId="a" fill={CHART_COLORS.SFTP}     />
                            <Bar dataKey="Other"    name="Other"    stackId="a" fill={CHART_COLORS.Other}    radius={[2,2,0,0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Per-integration throughput table */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance">Per-Integration Throughput</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[560px]">
                          <thead>
                            <tr className="border-b border-border bg-muted/20">
                              {['Integration', 'Type', 'Msg/h (now)', 'Peak Msg/h', 'Utilisation', 'Status'].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {[...integrationsExtended].sort((a,b) => b.throughputPeak - a.throughputPeak).map(i => {
                              const util = i.throughputPeak > 0 ? Math.round(i.messagesPerHour / i.throughputPeak * 100) : 0;
                              const sm   = STATUS_META[i.status];
                              return (
                                <tr key={i.id} className="border-b border-border/50 hover:bg-muted/10">
                                  <td className="px-4 py-3 font-medium whitespace-nowrap max-w-[180px] truncate">{i.name}</td>
                                  <td className="px-4 py-3 whitespace-nowrap"><span className="px-1.5 py-0.5 rounded border border-border bg-muted/30 text-muted-foreground text-[10px]">{i.type}</span></td>
                                  <td className="px-4 py-3 tabular-nums whitespace-nowrap font-medium">{i.messagesPerHour > 0 ? i.messagesPerHour.toLocaleString() : '—'}</td>
                                  <td className="px-4 py-3 tabular-nums whitespace-nowrap text-muted-foreground">{i.throughputPeak.toLocaleString()}</td>
                                  <td className="px-4 py-3 whitespace-nowrap w-36">
                                    <div className="flex items-center gap-2">
                                      <Progress value={util} className="h-1.5 flex-1" />
                                      <span className="text-[10px] tabular-nums text-muted-foreground w-8 text-right">{util}%</span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', sm.badgeCls)}>{sm.label}</span>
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

                {/* ═══════════════════════════════════════════════════════════
                    TAB 5 — CERTIFICATES
                ═══════════════════════════════════════════════════════════ */}
                <TabsContent value="certificates" className="mt-5 space-y-5">
                  {/* Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { label: 'Total Certs',    value: certList.length, icon: Shield,      cls: 'text-primary' },
                      { label: 'Expiring < 60d', value: certList.filter(c => (c.days ?? 9999) < 60).length, icon: ShieldAlert, cls: 'text-[hsl(var(--warning))]' },
                      { label: 'Expiring < 30d', value: certList.filter(c => (c.days ?? 9999) < 30).length, icon: ShieldAlert, cls: 'text-destructive' },
                    ].map(k => (
                      <Card key={k.label} className="h-full">
                        <CardContent className="p-4 flex items-center gap-3">
                          <k.icon className={cn('w-5 h-5 shrink-0', k.cls)} />
                          <div>
                            <p className="text-xs text-muted-foreground">{k.label}</p>
                            <p className={cn('text-2xl font-bold', k.cls)}>{k.value}</p>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Cert list */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance">TLS Certificate Expiry Tracker</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[640px]">
                          <thead>
                            <tr className="border-b border-border bg-muted/20">
                              {['Integration', 'Type', 'Auth', 'Expiry Date', 'Days Left', 'Status', ''].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {certList.map(i => {
                              const cs = certStatus(i.days);
                              const pct = i.days !== null ? Math.max(0, Math.min(i.days / 365 * 100, 100)) : 0;
                              return (
                                <tr key={i.id} className={cn('border-b border-border/50 hover:bg-muted/10', (i.days ?? 9999) < 30 && 'bg-destructive/[0.02]', (i.days ?? 9999) >= 30 && (i.days ?? 9999) < 60 && 'bg-[hsl(var(--warning))]/[0.02]')}>
                                  <td className="px-4 py-3 font-medium whitespace-nowrap max-w-[180px] truncate">{i.name}</td>
                                  <td className="px-4 py-3 whitespace-nowrap"><span className="px-1.5 py-0.5 rounded border border-border bg-muted/30 text-muted-foreground text-[10px]">{i.type}</span></td>
                                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{i.authMethod}</td>
                                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                                    {new Date(i.certExpiry!).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap w-44">
                                    <div className="flex items-center gap-2">
                                      <Progress value={pct}
                                        className={cn('h-1.5 flex-1',
                                          (i.days ?? 9999) < 30 && '[&>div]:bg-destructive',
                                          (i.days ?? 9999) >= 30 && (i.days ?? 9999) < 90 && '[&>div]:bg-[hsl(var(--warning))]',
                                          (i.days ?? 9999) >= 90 && '[&>div]:bg-[hsl(160_84%_39%)]',
                                        )} />
                                      <span className={cn('text-[10px] tabular-nums font-semibold w-10 text-right', cs.cls)}>{cs.label}</span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    {(i.days ?? 9999) < 30 ? (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-destructive/30 bg-destructive/15 text-destructive font-medium">Urgent</span>
                                    ) : (i.days ?? 9999) < 60 ? (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/15 text-[hsl(var(--warning))] font-medium">Renew Soon</span>
                                    ) : (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-[hsl(160_84%_39%)]/30 bg-[hsl(160_84%_39%)]/15 text-[hsl(160_84%_39%)] font-medium">Valid</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground hover:text-foreground"
                                      onClick={() => { setConfigInteg(i); }}>
                                      <Settings className="w-3.5 h-3.5 mr-1" />Manage
                                    </Button>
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

                {/* ═══════════════════════════════════════════════════════════
                    TAB 6 — EVENTS LOG
                ═══════════════════════════════════════════════════════════ */}
                <TabsContent value="events" className="mt-5 space-y-4">
                  {/* Event type breakdown */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {([
                      { type: 'disconnected',  label: 'Disconnections' },
                      { type: 'degraded',       label: 'Degraded Events' },
                      { type: 'cert_warning',   label: 'Cert Warnings' },
                      { type: 'config_change',  label: 'Config Changes' },
                    ] as const).map(et => {
                      const em  = EVENT_META[et.type];
                      const cnt = integrationEvents.filter(e => e.type === et.type).length;
                      return (
                        <Card key={et.type} className="h-full">
                          <CardContent className="p-4 flex items-center gap-3">
                            <em.Icon className={cn('w-5 h-5 shrink-0', em.textCls)} />
                            <div>
                              <p className="text-xs text-muted-foreground">{et.label}</p>
                              <p className={cn('text-2xl font-bold', em.textCls)}>{cnt}</p>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  {/* Event feed */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance">Integration Event Log</CardTitle>
                    </CardHeader>
                    <CardContent className="divide-y divide-border">
                      {[...integrationEvents].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map(ev => {
                        const em = EVENT_META[ev.type];
                        return (
                          <div key={ev.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                            <div className={cn('w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                              ev.type === 'disconnected' || ev.type === 'test_fail' ? 'bg-destructive/15'
                              : ev.type === 'degraded' || ev.type === 'cert_warning' || ev.type === 'maintenance_start' ? 'bg-[hsl(var(--warning))]/15'
                              : 'bg-[hsl(160_84%_39%)]/15')}>
                              <em.Icon className={cn('w-3.5 h-3.5', em.textCls)} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold">{ev.integration}</span>
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium',
                                  ev.type === 'disconnected' || ev.type === 'test_fail' ? 'border-destructive/30 bg-destructive/15 text-destructive'
                                  : ev.type === 'degraded' || ev.type === 'cert_warning' ? 'border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/15 text-[hsl(var(--warning))]'
                                  : ev.type === 'connected' || ev.type === 'test_success' || ev.type === 'maintenance_end' ? 'border-[hsl(160_84%_39%)]/30 bg-[hsl(160_84%_39%)]/15 text-[hsl(160_84%_39%)]'
                                  : 'border-border bg-muted/40 text-muted-foreground',
                                )}>{em.label}</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">{ev.message}</p>
                              <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{fmtTime(ev.timestamp)}</span>
                                {ev.actor && ev.actor !== 'system' && <span className="flex items-center gap-1"><User className="w-3 h-3" />{ev.actor}</span>}
                                {ev.actor === 'system' && <span className="flex items-center gap-1"><Activity className="w-3 h-3" />Automated</span>}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                </TabsContent>

              </Tabs>
            </div>
          </PageShell>

          <ConfigDialog integ={configInteg} onClose={() => setConfigInteg(null)} />
        </>
      )}
    </AppLayout>
  );
}

