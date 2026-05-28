import { useState } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';
import { cn } from '@/lib/utils';
import { useAuditEvents } from '@/hooks/useAuditEvents';
import { Search, Download, ShieldAlert, Info, AlertTriangle, CheckCircle2 } from 'lucide-react';

function SeverityIcon({ severity }: { severity: string }) {
  if (severity === 'critical') return <ShieldAlert className="w-3.5 h-3.5 text-destructive" />;
  if (severity === 'warning') return <AlertTriangle className="w-3.5 h-3.5 text-[hsl(var(--warning))]" />;
  if (severity === 'info') return <Info className="w-3.5 h-3.5 text-primary" />;
  return <CheckCircle2 className="w-3.5 h-3.5 text-[hsl(var(--success))]" />;
}

export default function AuditPage() {
  const { data: mockAuditEvents } = useAuditEvents();
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('all');
  const [eventType, setEventType] = useState('all');

  const [exportOpen, setExportOpen] = useState(false);

  const auditCols: ExportColumn[] = [
    { header: 'Timestamp',  key: 'timestamp', width: 22 },
    { header: 'User',       key: 'userName',  width: 20 },
    { header: 'Action',     key: 'action',    width: 32 },
    { header: 'Resource',   key: 'resource',  width: 18 },
    { header: 'Severity',   key: 'severity',  width: 10 },
    { header: 'IP Address', key: 'ipAddress', width: 16 },
    { header: 'Details',    key: 'details',   width: 36 },
  ];

  const filtered = mockAuditEvents.filter(e => {
    const ms = !search || e.action.toLowerCase().includes(search.toLowerCase()) || e.userName.toLowerCase().includes(search.toLowerCase());
    const msev = severity === 'all' || e.severity === severity;
    const mtype = eventType === 'all' || e.resource === eventType;
    return ms && msev && mtype;
  });

  const auditRows: ExportRow[] = filtered.map(e => ({
    timestamp: new Date(e.timestamp).toLocaleString('en-GB'),
    userName:  e.userName,
    action:    e.action,
    resource:  e.resource,
    severity:  e.severity,
    ipAddress: e.ipAddress ?? '',
    details:   e.details   ?? '',
  }));

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
        <PageShell
          title="Audit Log"
          guideKey="audit"
          description="Complete audit trail of all system events"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <Button variant="ghost" size="sm" className="h-8 text-muted-foreground border border-border" onClick={() => setExportOpen(true)}>
              <Download className="w-3.5 h-3.5 mr-1.5" />Export
            </Button>
          }
        >
          <div className="space-y-4">
            {/* Filters */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1 min-w-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input placeholder="Search events…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
                  </div>
                  <Select value={severity} onValueChange={setSeverity}>
                    <SelectTrigger className="w-full md:w-36 h-9"><SelectValue placeholder="Severity" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Severities</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="warning">Warning</SelectItem>
                      <SelectItem value="info">Info</SelectItem>
                      <SelectItem value="success">Success</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={eventType} onValueChange={setEventType}>
                    <SelectTrigger className="w-full md:w-40 h-9"><SelectValue placeholder="Event Type" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="auth">Authentication</SelectItem>
                      <SelectItem value="run">Reconciliation Run</SelectItem>
                      <SelectItem value="exception">Exception</SelectItem>
                      <SelectItem value="approval">Approval</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Table */}
            <Card>
              <CardContent className="p-0">
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-max">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        {['Severity', 'Timestamp', 'User', 'Action', 'Resource', 'IP Address'].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.length === 0
                        ? <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">No audit events found</td></tr>
                        : filtered.map(evt => (
                          <tr key={evt.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <SeverityIcon severity={evt.severity} />
                                <span className={cn('text-xs font-medium capitalize', evt.severity === 'critical' ? 'text-destructive' : evt.severity === 'warning' ? 'text-[hsl(var(--warning))]' : 'text-primary')}>
                                  {evt.severity}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                              {new Date(evt.timestamp).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-xs text-foreground">{evt.userName}</td>
                            <td className="px-4 py-3 whitespace-nowrap max-w-xs">
                              <p className="text-sm text-foreground truncate max-w-[240px]">{evt.action}</p>
                              {evt.details && <p className="text-xs text-muted-foreground truncate max-w-[240px]">{evt.details}</p>}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <Badge variant="outline" className="text-xs capitalize">{evt.resource}</Badge>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground font-mono">{evt.ip ?? '—'}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>


        </PageShell>
      <ExportReportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        reportName="Audit Log"
        description={`${filtered.length} events · current filters applied`}
        columns={auditCols}
        rows={auditRows}
      />
        </>
      )}
    </AppLayout>
  );
}
