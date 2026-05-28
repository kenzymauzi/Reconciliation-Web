// @ts-nocheck
import { useState, useMemo } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useAuditEvents } from '@/hooks/useAuditEvents';
import { useMultipleChartData } from '@/hooks/useChartData';
import {
  ShieldCheck, AlertTriangle, Clock, Download, Search, Filter,
  CheckCircle2, XCircle, Eye, Lock, Unlock, TrendingUp, TrendingDown,
  Minus, FileText, BarChart3, ListChecks, Layers, SlidersHorizontal,
  AlertOctagon, Info, RefreshCw, ArrowUpCircle, User, Settings, Database,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, Cell,
} from 'recharts';
import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Metadata ────────────────────────────────────────────────────────────────

const SEVERITY_CLS: Record<AuditSeverity, string> = {
  info:     'bg-primary/10 text-primary border-primary/30',
  warning:  'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  critical: 'bg-destructive/10 text-destructive border-destructive/30',
};

const SEVERITY_DOT: Record<AuditSeverity, string> = {
  info:     'bg-primary',
  warning:  'bg-[hsl(var(--warning))]',
  critical: 'bg-destructive',
};

const CATEGORY_CLS: Record<AuditActionCategory, string> = {
  auth:     'bg-[hsl(217_91%_60%)]/10 text-[hsl(217_91%_60%)] border-[hsl(217_91%_60%)]/30',
  data:     'bg-primary/10 text-primary border-primary/30',
  config:   'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  approval: 'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  export:   'bg-muted/50 text-muted-foreground border-border',
  break:    'bg-[hsl(280_80%_60%)]/10 text-[hsl(280_80%_60%)] border-[hsl(280_80%_60%)]/30',
  override: 'bg-destructive/10 text-destructive border-destructive/30',
  system:   'bg-muted/30 text-muted-foreground border-border',
};

const CATEGORY_ICONS: Record<AuditActionCategory, React.ElementType> = {
  auth:     Unlock,
  data:     Database,
  config:   Settings,
  approval: CheckCircle2,
  export:   Download,
  break:    AlertTriangle,
  override: AlertOctagon,
  system:   RefreshCw,
};

const RISK_COLOR: Record<string, string> = {
  low:      'text-[hsl(160_84%_39%)]',
  medium:   'text-[hsl(var(--warning))]',
  high:     'text-destructive',
  critical: 'text-destructive',
};

const RISK_BAR_CLS: Record<string, string> = {
  low:      '[&>div]:bg-[hsl(160_84%_39%)]',
  medium:   '[&>div]:bg-[hsl(var(--warning))]',
  high:     '[&>div]:bg-destructive',
  critical: '[&>div]:bg-destructive',
};

const COMPLIANCE_STATUS_CLS: Record<ComplianceStatus, string> = {
  pass:    'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  warn:    'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  fail:    'bg-destructive/10 text-destructive border-destructive/30',
  pending: 'bg-muted/50 text-muted-foreground border-border',
};

const FRAMEWORK_CLS: Record<ComplianceFramework, string> = {
  'SOX':       'bg-[hsl(280_80%_60%)]/10 text-[hsl(280_80%_60%)] border-[hsl(280_80%_60%)]/30',
  'Basel III': 'bg-[hsl(217_91%_60%)]/10 text-[hsl(217_91%_60%)] border-[hsl(217_91%_60%)]/30',
  'SWIFT':     'bg-primary/10 text-primary border-primary/30',
  'Internal':  'bg-muted/50 text-muted-foreground border-border',
};

const OUTCOME_CLS: Record<string, string> = {
  success: 'text-[hsl(160_84%_39%)]',
  failure: 'text-destructive',
};

function fmtTs(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function TrendIcon({ trend }: { trend: AuditRiskArea['trend'] }) {
  if (trend === 'improving')  return <TrendingUp  className="w-3.5 h-3.5 text-[hsl(160_84%_39%)]" />;
  if (trend === 'degrading')  return <TrendingDown className="w-3.5 h-3.5 text-destructive" />;
  return <Minus className="w-3.5 h-3.5 text-muted-foreground" />;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NostroAuditPage() {
  const { data: auditEventsBase } = useAuditEvents();
  const { data: charts } = useMultipleChartData([
    'nostro_audit_risk_areas','nostro_audit_volume_7d',
    'nostro_audit_top_users','nostro_audit_compliance_controls',
  ]);
  const auditEventsExtended       = auditEventsBase.map(e => ({ ...e, riskArea: 'Nostro Reconciliation' }));
  const auditRiskAreas            = (charts?.nostro_audit_risk_areas          ?? []) as any[];
  const auditVolume7d             = (charts?.nostro_audit_volume_7d            ?? []) as any[];
  const auditTopUsers             = (charts?.nostro_audit_top_users            ?? []) as any[];
  const auditComplianceControls   = (charts?.nostro_audit_compliance_controls  ?? []) as any[];
  const [exportOpen, setExportOpen] = useState(false);

  const [tab,         setTab]         = useState('timeline');
  const [search,      setSearch]      = useState('');
  const [catFilter,   setCatFilter]   = useState<AuditActionCategory | 'all'>('all');
  const [sevFilter,   setSevFilter]   = useState<AuditSeverity | 'all'>('all');
  const [userFilter,  setUserFilter]  = useState('all');
  const [outcomeFilter,setOutcomeFilter] = useState<'all' | 'success' | 'failure'>('all');
  const [fwFilter,    setFwFilter]    = useState<ComplianceFramework | 'all'>('all');
  const [compStatus,  setCompStatus]  = useState<ComplianceStatus | 'all'>('all');

  // ── Derived stats ───────────────────────────────────────────────────────────
  const totalEvents    = auditEventsExtended.length;
  const criticalEvents = auditEventsExtended.filter(e => e.severity === 'critical').length;
  const failedEvents   = auditEventsExtended.filter(e => e.outcome === 'failure').length;
  const overrides      = auditEventsExtended.filter(e => e.actionCategory === 'override').length;
  const avgRiskScore   = Math.round(auditRiskAreas.reduce((s, r) => s + r.score, 0) / auditRiskAreas.length);
  const complianceMet  = auditComplianceControls.filter(c => c.status === 'pass').length;
  const complianceFail = auditComplianceControls.filter(c => c.status === 'fail').length;

  // ── Timeline filter ─────────────────────────────────────────────────────────
  const uniqueUsers = useMemo(() => [...new Set(auditEventsExtended.map(e => e.userName))], []);

  const filteredEvents = useMemo(() => auditEventsExtended.filter(e => {
    if (search && ![e.action, e.entityType, e.entityId, e.userName, e.details, e.ip]
      .join(' ').toLowerCase().includes(search.toLowerCase())) return false;
    if (catFilter     !== 'all' && e.actionCategory !== catFilter)     return false;
    if (sevFilter     !== 'all' && e.severity       !== sevFilter)     return false;
    if (userFilter    !== 'all' && e.userName       !== userFilter)    return false;
    if (outcomeFilter !== 'all' && e.outcome        !== outcomeFilter) return false;
    return true;
  }), [search, catFilter, sevFilter, userFilter, outcomeFilter]);

  // ── Override log ────────────────────────────────────────────────────────────
  const overrideEvents = auditEventsExtended.filter(e => e.actionCategory === 'override');

  // ── Compliance filter ────────────────────────────────────────────────────────
  const filteredControls = useMemo(() => auditComplianceControls.filter(c => {
    if (fwFilter   !== 'all' && c.framework !== fwFilter)   return false;
    if (compStatus !== 'all' && c.status    !== compStatus) return false;
    return true;
  }), [fwFilter, compStatus]);

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Audit Log"
          guideKey="nostro_audit"
          description="Full audit trail, risk scoring, compliance controls, override log, analytics, and regulatory export"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setExportOpen(true)}>
                <Download className="w-4 h-4 mr-1.5" />Export PDF
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setExportOpen(true)}>
                <Download className="w-4 h-4 mr-1.5" />Export CSV
              </Button>
            </div>
          }
        >
          <div className="space-y-5">

            {/* ── Alert banners ──────────────────────────────────────── */}
            {criticalEvents > 0 && (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/8 px-4 py-3">
                <AlertOctagon className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-destructive">{criticalEvents} critical audit event{criticalEvents > 1 ? 's' : ''} in the current period</p>
                  <p className="text-xs text-destructive/70 mt-0.5">
                    {auditEventsExtended.filter(e => e.severity === 'critical').map(e => e.action).join(' · ')}
                  </p>
                </div>
                <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive shrink-0" onClick={() => { setSevFilter('critical'); setTab('timeline'); }}>
                  View
                </Button>
              </div>
            )}
            {complianceFail > 0 && (
              <div className="flex items-start gap-3 rounded-lg border border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/8 px-4 py-3">
                <AlertTriangle className="w-4 h-4 text-[hsl(var(--warning))] mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[hsl(var(--warning))]">{complianceFail} compliance control{complianceFail > 1 ? 's' : ''} failing — immediate remediation required</p>
                  <p className="text-xs text-[hsl(var(--warning))]/70 mt-0.5">
                    {auditComplianceControls.filter(c => c.status === 'fail').map(c => c.controlId).join(' · ')}
                  </p>
                </div>
                <Button size="sm" variant="ghost" className="h-7 text-xs text-[hsl(var(--warning))] shrink-0" onClick={() => setTab('compliance')}>
                  View
                </Button>
              </div>
            )}

            {/* ── KPI Cards ──────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: 'Total Events',        value: totalEvents,                          icon: Layers,      cls: 'text-muted-foreground',                        sub: 'current period' },
                { label: 'Critical Events',     value: criticalEvents,                       icon: AlertOctagon,cls: criticalEvents > 0 ? 'text-destructive' : 'text-[hsl(160_84%_39%)]', sub: 'require attention' },
                { label: 'Failed Actions',      value: failedEvents,                         icon: XCircle,     cls: failedEvents > 0 ? 'text-destructive' : 'text-[hsl(160_84%_39%)]', sub: `${auditEventsExtended.filter(e => e.actionCategory === 'auth' && e.outcome === 'failure').length} auth failures` },
                { label: 'Overrides',           value: overrides,                            icon: AlertTriangle,cls: overrides > 0 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(160_84%_39%)]', sub: 'match overrides' },
                { label: 'Avg Risk Score',      value: `${avgRiskScore}/100`,                icon: ShieldCheck, cls: avgRiskScore >= 75 ? 'text-[hsl(160_84%_39%)]' : 'text-[hsl(var(--warning))]', sub: `${auditRiskAreas.filter(r => r.risk === 'high' || r.risk === 'critical').length} high-risk areas` },
                { label: 'Controls Passing',    value: `${complianceMet}/${auditComplianceControls.length}`, icon: ShieldCheck, cls: complianceFail > 0 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(160_84%_39%)]', sub: `${complianceFail} failing` },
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
                <TabsTrigger value="timeline"   className="flex items-center gap-1.5"><Clock       className="w-3.5 h-3.5" />Timeline</TabsTrigger>
                <TabsTrigger value="risk"       className="flex items-center gap-1.5"><ShieldCheck  className="w-3.5 h-3.5" />Risk Scoring</TabsTrigger>
                <TabsTrigger value="compliance" className="flex items-center gap-1.5">
                  <ListChecks className="w-3.5 h-3.5" />Compliance
                  {complianceFail > 0 && <span className="ml-0.5 text-[10px] px-1.5 py-0 rounded-full bg-destructive/20 text-destructive font-semibold">{complianceFail}</span>}
                </TabsTrigger>
                <TabsTrigger value="overrides"  className="flex items-center gap-1.5">
                  <AlertOctagon className="w-3.5 h-3.5" />Override Log
                  {overrides > 0 && <span className="ml-0.5 text-[10px] px-1.5 py-0 rounded-full bg-[hsl(var(--warning))]/20 text-[hsl(var(--warning))] font-semibold">{overrides}</span>}
                </TabsTrigger>
                <TabsTrigger value="analytics"  className="flex items-center gap-1.5"><BarChart3    className="w-3.5 h-3.5" />Analytics</TabsTrigger>
                <TabsTrigger value="export"     className="flex items-center gap-1.5"><Download     className="w-3.5 h-3.5" />Export</TabsTrigger>
              </TabsList>

              {/* ════════════════════════════════════════════════════════
                  TAB 1 — TIMELINE
              ════════════════════════════════════════════════════════ */}
              <TabsContent value="timeline" className="mt-5 space-y-4">
                {/* Filters */}
                <Card>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex flex-col md:flex-row gap-3">
                      <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input placeholder="Search action, entity, user, IP…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
                      </div>
                      <Select value={catFilter} onValueChange={v => setCatFilter(v as AuditActionCategory | 'all')}>
                        <SelectTrigger className="h-9 w-full md:w-36 text-xs"><SelectValue placeholder="Category" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Categories</SelectItem>
                          {(['auth','data','config','approval','export','break','override','system'] as AuditActionCategory[]).map(c =>
                            <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Select value={sevFilter} onValueChange={v => setSevFilter(v as AuditSeverity | 'all')}>
                        <SelectTrigger className="h-9 w-full md:w-32 text-xs"><SelectValue placeholder="Severity" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Severity</SelectItem>
                          <SelectItem value="info">Info</SelectItem>
                          <SelectItem value="warning">Warning</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={userFilter} onValueChange={setUserFilter}>
                        <SelectTrigger className="h-9 w-full md:w-36 text-xs"><SelectValue placeholder="User" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Users</SelectItem>
                          {uniqueUsers.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Select value={outcomeFilter} onValueChange={v => setOutcomeFilter(v as 'all' | 'success' | 'failure')}>
                        <SelectTrigger className="h-9 w-full md:w-32 text-xs"><SelectValue placeholder="Outcome" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Outcomes</SelectItem>
                          <SelectItem value="success">Success</SelectItem>
                          <SelectItem value="failure">Failure</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <p className="text-xs text-muted-foreground">{filteredEvents.length} of {totalEvents} events</p>
                  </CardContent>
                </Card>

                {/* Table */}
                <Card className="min-w-0">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs min-w-[960px]">
                        <thead>
                          <tr className="border-b border-border bg-muted/20">
                            {['Timestamp','User / Role','Category','Action','Entity','Severity','Outcome','IP','Details'].map(h => (
                              <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {filteredEvents.map((e: AuditEventExtended) => {
                            const CatIcon = CATEGORY_ICONS[e.actionCategory];
                            return (
                              <tr key={e.id} className={cn('border-b border-border/50 hover:bg-muted/10', e.severity === 'critical' && 'bg-destructive/5')}>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap text-muted-foreground">{fmtTs(e.timestamp)}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex items-center gap-1.5">
                                    <User className="w-3 h-3 text-muted-foreground shrink-0" />
                                    <div>
                                      <p className="font-medium">{e.userName}</p>
                                      <p className="text-[10px] text-muted-foreground">{e.userRole}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium flex items-center gap-1 w-fit capitalize', CATEGORY_CLS[e.actionCategory])}>
                                    <CatIcon className="w-2.5 h-2.5" />{e.actionCategory}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap font-mono text-[10px] font-semibold">{e.action}</td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <p className="font-medium capitalize">{e.entityType}</p>
                                  <p className="text-[10px] text-muted-foreground font-mono">{e.entityId}</p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium flex items-center gap-1 w-fit capitalize', SEVERITY_CLS[e.severity])}>
                                    <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', SEVERITY_DOT[e.severity])} />
                                    {e.severity}
                                  </span>
                                </td>
                                <td className={cn('px-4 py-3 whitespace-nowrap font-medium capitalize', OUTCOME_CLS[e.outcome])}>{e.outcome}</td>
                                <td className="px-4 py-3 font-mono whitespace-nowrap text-muted-foreground">{e.ip}</td>
                                <td className="px-4 py-3 whitespace-nowrap max-w-[240px] truncate text-muted-foreground">{e.details}</td>
                              </tr>
                            );
                          })}
                          {filteredEvents.length === 0 && (
                            <tr><td colSpan={9} className="px-4 py-12 text-center text-sm text-muted-foreground">No events match the current filters</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ════════════════════════════════════════════════════════
                  TAB 2 — RISK SCORING
              ════════════════════════════════════════════════════════ */}
              <TabsContent value="risk" className="mt-5 space-y-4">
                {/* Summary row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Composite Score',    value: `${avgRiskScore}/100`, cls: avgRiskScore >= 80 ? 'text-[hsl(160_84%_39%)]' : 'text-[hsl(var(--warning))]', sub: 'across all areas' },
                    { label: 'High / Critical Areas', value: auditRiskAreas.filter(r => r.risk === 'high' || r.risk === 'critical').length, cls: 'text-destructive', sub: 'require remediation' },
                    { label: 'Improving Areas',    value: auditRiskAreas.filter(r => r.trend === 'improving').length, cls: 'text-[hsl(160_84%_39%)]', sub: 'trending better' },
                    { label: 'Degrading Areas',    value: auditRiskAreas.filter(r => r.trend === 'degrading').length, cls: 'text-[hsl(var(--warning))]', sub: 'trending worse' },
                  ].map(s => (
                    <Card key={s.label} className="h-full">
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">{s.label}</p>
                        <p className={cn('text-3xl font-bold mt-1 tabular-nums', s.cls)}>{s.value}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{s.sub}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Risk area cards */}
                <div className="space-y-3">
                  {[...auditRiskAreas].sort((a, b) => a.score - b.score).map((r: AuditRiskArea) => (
                    <Card key={r.id} className={cn(r.risk === 'high' || r.risk === 'critical' ? 'border-destructive/30' : r.risk === 'medium' ? 'border-[hsl(var(--warning))]/30' : '')}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold">{r.area}</span>
                                <TrendIcon trend={r.trend} />
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className={cn('text-sm font-bold tabular-nums', RISK_COLOR[r.risk])}>{r.score}/100</span>
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium capitalize',
                                  r.risk === 'high' || r.risk === 'critical' ? 'bg-destructive/10 text-destructive border-destructive/30' : r.risk === 'medium' ? 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30' : 'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30')}>
                                  {r.risk}
                                </span>
                              </div>
                            </div>
                            <Progress value={r.score} className={cn('h-2 mb-2', RISK_BAR_CLS[r.risk])} />
                            <div className="grid grid-cols-2 gap-x-6 gap-y-0.5 text-[10px] text-muted-foreground mb-2">
                              <span>Owner: <strong className="text-foreground">{r.owner}</strong></span>
                              <span>Last assessed: {r.lastAssessed}</span>
                              <span>High issues: <strong className={cn(r.highIssues > 0 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(160_84%_39%)]')}>{r.highIssues}</strong></span>
                              <span>Trend: <strong className="text-foreground capitalize">{r.trend}</strong></span>
                            </div>
                            {r.findings.length > 0 && (
                              <ul className="space-y-0.5">
                                {r.findings.map((f, i) => (
                                  <li key={i} className="flex items-start gap-1.5 text-[10px] text-muted-foreground">
                                    <span className={cn('w-1 h-1 rounded-full mt-1.5 shrink-0', i === 0 && (r.risk === 'high' || r.risk === 'critical') ? 'bg-destructive' : 'bg-muted-foreground')} />
                                    {f}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                          {(r.risk === 'high' || r.risk === 'critical' || r.risk === 'medium') && (
                            <Button size="sm" variant="secondary" className="h-8 text-xs shrink-0 mt-0.5" onClick={() => toast.info(`Opening remediation plan for ${r.area}`)}>
                              Remediate
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              {/* ════════════════════════════════════════════════════════
                  TAB 3 — COMPLIANCE CONTROLS
              ════════════════════════════════════════════════════════ */}
              <TabsContent value="compliance" className="mt-5 space-y-4">
                {/* Filters */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Select value={fwFilter} onValueChange={v => setFwFilter(v as ComplianceFramework | 'all')}>
                    <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="Framework" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Frameworks</SelectItem>
                      <SelectItem value="SOX">SOX</SelectItem>
                      <SelectItem value="Basel III">Basel III</SelectItem>
                      <SelectItem value="SWIFT">SWIFT</SelectItem>
                      <SelectItem value="Internal">Internal</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={compStatus} onValueChange={v => setCompStatus(v as ComplianceStatus | 'all')}>
                    <SelectTrigger className="h-8 w-32 text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="pass">Pass</SelectItem>
                      <SelectItem value="warn">Warning</SelectItem>
                      <SelectItem value="fail">Fail</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                  <span className="text-xs text-muted-foreground ml-auto">{filteredControls.length} controls</span>
                </div>

                {/* Summary bar */}
                <div className="grid grid-cols-4 gap-3">
                  {([['pass', 'text-[hsl(160_84%_39%)]', 'Passing'] , ['warn', 'text-[hsl(var(--warning))]', 'Warning'], ['fail', 'text-destructive', 'Failing'], ['pending', 'text-muted-foreground', 'Pending']] as const).map(([s, cls, label]) => (
                    <Card key={s}>
                      <CardContent className="p-3 text-center">
                        <p className={cn('text-xl font-bold tabular-nums', cls)}>{auditComplianceControls.filter(c => c.status === s).length}</p>
                        <p className="text-[10px] text-muted-foreground">{label}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Control cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredControls.map((c: ComplianceControl) => (
                    <Card key={c.id} className={cn('h-full', c.status === 'fail' && 'border-destructive/40', c.status === 'warn' && 'border-[hsl(var(--warning))]/30')}>
                      <CardContent className="p-4 flex flex-col gap-2 h-full">
                        <div className="flex items-start gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-muted-foreground shrink-0">{c.controlId}</span>
                          <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', FRAMEWORK_CLS[c.framework])}>{c.framework}</span>
                          <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium capitalize', COMPLIANCE_STATUS_CLS[c.status])}>{c.status}</span>
                        </div>
                        <p className="text-sm font-semibold text-balance">{c.name}</p>
                        <p className="text-xs text-muted-foreground text-pretty">{c.description}</p>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px] text-muted-foreground">
                          <span>Owner: <strong className="text-foreground">{c.owner}</strong></span>
                          <span>Checked: {c.lastChecked}</span>
                          <span className="col-span-2">Evidence: <span className="text-foreground">{c.evidence}</span></span>
                        </div>
                        {c.findings && (
                          <div className="flex items-start gap-1.5 bg-destructive/8 border border-destructive/20 rounded-md px-2.5 py-2 text-[10px] text-destructive mt-auto">
                            <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                            <span className="text-pretty">{c.findings}</span>
                          </div>
                        )}
                        <div className="flex gap-1.5 pt-1 border-t border-border/40 mt-auto">
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => toast.info(`Viewing evidence for ${c.controlId}`)}>
                            <Eye className="w-3 h-3 mr-1" />Evidence
                          </Button>
                          {(c.status === 'fail' || c.status === 'warn') && (
                            <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive ml-auto" onClick={() => toast.success(`Remediation plan opened for ${c.controlId}`)}>
                              <ArrowUpCircle className="w-3 h-3 mr-1" />Remediate
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {filteredControls.length === 0 && (
                    <Card className="col-span-full">
                      <CardContent className="p-12 text-center">
                        <ListChecks className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">No controls match the selected filters</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* ════════════════════════════════════════════════════════
                  TAB 4 — OVERRIDE LOG
              ════════════════════════════════════════════════════════ */}
              <TabsContent value="overrides" className="mt-5 space-y-4">
                <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                  <span className="text-destructive font-medium">{overrideEvents.length} override events</span>
                  <span>·</span>
                  <span>{overrideEvents.filter(e => e.outcome === 'success').length} successful</span>
                  <span>·</span>
                  <span>{overrideEvents.filter(e => e.outcome === 'failure').length} failed</span>
                  <Button size="sm" variant="secondary" className="h-7 text-xs ml-auto" onClick={() => setExportOpen(true)}>
                    <Download className="w-3.5 h-3.5 mr-1" />Export
                  </Button>
                </div>
                <div className="space-y-3">
                  {overrideEvents.map((e: AuditEventExtended) => (
                    <Card key={e.id} className="border-[hsl(var(--warning))]/20">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-lg bg-destructive/10 shrink-0">
                            <AlertOctagon className="w-4 h-4 text-destructive" />
                          </div>
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-bold">{e.entityId}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted/30 text-muted-foreground">{e.entityType}</span>
                              <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium capitalize', SEVERITY_CLS[e.severity])}>{e.severity}</span>
                              <span className={cn('text-[10px] font-medium ml-auto', OUTCOME_CLS[e.outcome])}>{e.outcome}</span>
                            </div>
                            <p className="text-xs font-semibold">{e.action}</p>
                            <p className="text-xs text-muted-foreground text-pretty">{e.details}</p>
                            {e.changedFields && e.changedFields.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                <span className="text-[10px] text-muted-foreground">Changed:</span>
                                {e.changedFields.map(f => (
                                  <span key={f} className="text-[10px] px-1 py-0 rounded bg-muted/50 font-mono text-muted-foreground">{f}</span>
                                ))}
                              </div>
                            )}
                            <div className="flex items-center gap-4 text-[10px] text-muted-foreground flex-wrap pt-0.5">
                              <span>By: <strong className="text-foreground">{e.userName}</strong> ({e.userRole})</span>
                              <span>{fmtTs(e.timestamp)}</span>
                              <span>IP: <span className="font-mono">{e.ip}</span></span>
                              {e.sessionId && <span>Session: <span className="font-mono">{e.sessionId}</span></span>}
                            </div>
                          </div>
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground shrink-0" onClick={() => toast.info(`Viewing full audit record ${e.id}`)}>
                            <Eye className="w-3 h-3 mr-1" />Detail
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {overrideEvents.length === 0 && (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <ShieldCheck className="w-8 h-8 text-[hsl(160_84%_39%)] mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">No override events in the current period</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* ════════════════════════════════════════════════════════
                  TAB 5 — ANALYTICS
              ════════════════════════════════════════════════════════ */}
              <TabsContent value="analytics" className="mt-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  {/* 7-day volume by severity */}
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">7-Day Event Volume by Severity</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden h-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={auditVolume7d} margin={{ top: 4, right: 12, left: -24, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                            <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8, fontSize: 10 }} />
                            <Bar dataKey="info"     name="Info"     stackId="a" fill="hsl(var(--primary))"    radius={[0,0,0,0]} />
                            <Bar dataKey="warning"  name="Warning"  stackId="a" fill="hsl(var(--warning))"   radius={[0,0,0,0]} />
                            <Bar dataKey="critical" name="Critical" stackId="a" fill="hsl(var(--destructive))" radius={[3,3,0,0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Action category distribution */}
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Action Category Distribution</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden h-52">
                        {(() => {
                          const cats = (['auth','data','config','approval','export','break','override','system'] as AuditActionCategory[]);
                          const catData = cats.map(c => ({
                            category: c,
                            count: auditEventsExtended.filter(e => e.actionCategory === c).length,
                          })).filter(d => d.count > 0).sort((a, b) => b.count - a.count);
                          const catColors: Record<string, string> = { auth: 'hsl(217 91% 60%)', data: 'hsl(var(--primary))', config: 'hsl(var(--warning))', approval: 'hsl(160 84% 39%)', export: 'hsl(var(--muted-foreground))', break: 'hsl(280 80% 60%)', override: 'hsl(var(--destructive))', system: 'hsl(var(--muted-foreground))' };
                          return (
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={catData} layout="vertical" margin={{ top: 0, right: 24, left: 60, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                                <XAxis type="number" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                                <YAxis type="category" dataKey="category" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} width={60} />
                                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                                <Bar dataKey="count" name="Events" radius={[0, 3, 3, 0]}>
                                  {catData.map((d, i) => <Cell key={i} fill={catColors[d.category] ?? 'hsl(var(--primary))'} />)}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          );
                        })()}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Top users */}
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Top Event Contributors</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {auditTopUsers.map(u => (
                        <div key={u.user} className="flex items-center gap-4">
                          <div className="w-36 min-w-0">
                            <p className="text-xs font-medium truncate">{u.user}</p>
                            <p className="text-[10px] text-muted-foreground truncate">{u.role}</p>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                                <div className="h-full bg-primary rounded-full" style={{ width: `${(u.events / auditTopUsers[0].events) * 100}%` }} />
                              </div>
                              <span className="text-xs font-semibold tabular-nums text-muted-foreground w-16 text-right">{u.events} events</span>
                            </div>
                            <div className="flex gap-2 text-[10px] text-muted-foreground flex-wrap">
                              {u.approval > 0  && <span className="text-[hsl(160_84%_39%)]">{u.approval} approval</span>}
                              {u.override > 0  && <span className="text-destructive">{u.override} override</span>}
                              {u.config > 0    && <span className="text-[hsl(var(--warning))]">{u.config} config</span>}
                              {u.auth > 0      && <span className="text-[hsl(217_91%_60%)]">{u.auth} auth</span>}
                              {u.other > 0     && <span>{u.other} other</span>}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ════════════════════════════════════════════════════════
                  TAB 6 — EXPORT
              ════════════════════════════════════════════════════════ */}
              <TabsContent value="export" className="mt-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Date range */}
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance flex items-center gap-2"><SlidersHorizontal className="w-4 h-4 text-muted-foreground" />Export Parameters</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-muted-foreground">Date From</label>
                          <Input type="date" defaultValue="2026-05-01" className="h-9 text-xs" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-muted-foreground">Date To</label>
                          <Input type="date" defaultValue="2026-05-23" className="h-9 text-xs" />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground">Severity Filter</label>
                        <Select defaultValue="all">
                          <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Severities</SelectItem>
                            <SelectItem value="warning">Warning &amp; Critical only</SelectItem>
                            <SelectItem value="critical">Critical only</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground">Scope</label>
                        <Select defaultValue="all">
                          <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Full Audit Log</SelectItem>
                            <SelectItem value="overrides">Overrides Only</SelectItem>
                            <SelectItem value="auth">Auth Events Only</SelectItem>
                            <SelectItem value="config">Config Changes Only</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        Estimated records in current range: <strong className="text-foreground">{totalEvents}</strong>
                      </p>
                    </CardContent>
                  </Card>

                  {/* Export formats */}
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance flex items-center gap-2"><Download className="w-4 h-4 text-muted-foreground" />Export Formats</CardTitle></CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { format: 'PDF Report',      icon: FileText,   desc: 'Formatted for regulators',    est: '~2.4 MB',   color: 'text-destructive' },
                          { format: 'CSV Export',       icon: Download,   desc: 'Full event log, raw data',    est: '~0.8 MB',   color: 'text-[hsl(160_84%_39%)]' },
                          { format: 'SIEM JSON',        icon: Database,   desc: 'Structured for SIEM ingestion',est: '~1.2 MB',  color: 'text-[hsl(217_91%_60%)]' },
                          { format: 'SOX Evidence Pack',icon: ShieldCheck,desc: 'Quarterly audit evidence',    est: '~4.1 MB',   color: 'text-[hsl(280_80%_60%)]' },
                          { format: 'SWIFT Audit Trail',icon: Layers,     desc: 'MT940/MT950 archive',         est: '~3.7 MB',   color: 'text-primary' },
                          { format: 'Risk Score Report',icon: BarChart3,  desc: 'Risk area analysis summary',  est: '~0.5 MB',   color: 'text-[hsl(var(--warning))]' },
                        ].map(f => (
                          <button key={f.format} type="button"
                            className="flex flex-col items-start gap-1.5 p-3 rounded-lg border border-border hover:bg-muted/30 transition-colors text-left group"
                            onClick={() => setExportOpen(true)}>
                            <div className="flex items-center gap-2 w-full">
                              <f.icon className={cn('w-4 h-4 shrink-0', f.color)} />
                              <span className="text-xs font-semibold">{f.format}</span>
                            </div>
                            <span className="text-[10px] text-muted-foreground">{f.desc}</span>
                            <span className="text-[10px] text-muted-foreground">Est. size: {f.est}</span>
                          </button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Retention notice */}
                <Card className="border-primary/20 bg-primary/5">
                  <CardContent className="p-4 flex items-start gap-3">
                    <Info className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium text-primary">Retention Policy</p>
                      <p className="text-xs text-muted-foreground text-pretty">
                        Audit events are retained for <strong>90 days</strong> in hot storage and <strong>7 years</strong> in cold archive per SOX §404 and SWIFT CSP requirements.
                        Exports older than 90 days require archive retrieval — estimated delivery: 4 business hours.
                        All exports are encrypted at rest and logged as audit events.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

            </Tabs>
          </div>


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Nostro Audit Log"
        description="Tamper-proof audit events"
        columns={[] as ExportColumn[]}
        rows={[] as ExportRow[]}
      />
        </>
      )}
    </AppLayout>
  );
}

