import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ShieldCheck, AlertTriangle, Monitor, KeyRound } from 'lucide-react';
import { toast } from 'sonner';

const activeSessions = [
  { id: 's1', user: 'Alice Chen', device: 'Chrome / macOS', ip: '10.0.0.12', since: '2026-05-23T08:00:00Z', current: true },
  { id: 's2', user: 'Dan Okafor', device: 'Firefox / Windows', ip: '10.0.0.45', since: '2026-05-23T07:30:00Z', current: false },
  { id: 's3', user: 'Bob Martinez', device: 'Safari / iOS', ip: '192.168.1.77', since: '2026-05-23T09:00:00Z', current: false },
];

export default function SecurityDashboardPage() {
  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Security"
          guideKey="security"
          description="Authentication settings and active session management"
          onMobileMenuOpen={onMobileMenuOpen}
        >
          <div className="space-y-5">
            {/* Stat cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Active Sessions', value: activeSessions.length, icon: Monitor, color: 'text-primary' },
                { label: 'Failed Logins (24h)', value: 2, icon: AlertTriangle, color: 'text-[hsl(var(--warning))]' },
                { label: 'MFA Enforced', value: 'Yes', icon: ShieldCheck, color: 'text-[hsl(var(--success))]' },
                { label: 'Password Expiry', value: '62d', icon: KeyRound, color: 'text-muted-foreground' },
              ].map(c => (
                <Card key={c.label} className="h-full">
                  <CardContent className="p-4 flex items-center gap-3">
                    <c.icon className={`w-5 h-5 shrink-0 ${c.color}`} />
                    <div>
                      <p className="text-xs text-muted-foreground">{c.label}</p>
                      <p className="text-xl font-bold">{c.value}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Policy settings */}
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Security Policies</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {[
                  { label: 'Enforce MFA for all users', desc: 'Users must set up TOTP or SMS MFA', defaultOn: true },
                  { label: 'Block suspicious IP access', desc: 'Reject logins from flagged IP ranges', defaultOn: false },
                  { label: 'Log all data export events', desc: 'Audit every CSV/PDF export', defaultOn: true },
                  { label: 'Require re-authentication for sensitive actions', desc: 'Re-prompt password on approve/delete', defaultOn: false },
                ].map(p => (
                  <div key={p.label} className="flex items-center justify-between gap-4">
                    <div><p className="text-sm font-medium">{p.label}</p><p className="text-xs text-muted-foreground">{p.desc}</p></div>
                    <Switch defaultChecked={p.defaultOn} />
                  </div>
                ))}
                <div className="space-y-1.5 pt-2 border-t border-border">
                  <Label>Allowed IP Ranges (CIDR, comma-separated)</Label>
                  <Input defaultValue="10.0.0.0/8, 192.168.0.0/16" />
                </div>
              </CardContent>
            </Card>

            {/* Active sessions */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm text-balance">Active Sessions</CardTitle>
                  <Button variant="secondary" size="sm" className="h-7 text-xs" onClick={() => toast.success('All sessions revoked')}>Revoke All</Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs min-w-[500px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/20">
                        {['User', 'Device', 'IP', 'Since', ''].map(h => (
                          <th key={h} className="px-4 py-2.5 text-left font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {activeSessions.map(s => (
                        <tr key={s.id} className="border-b border-border/50">
                          <td className="px-4 py-3 font-medium whitespace-nowrap">
                            {s.user} {s.current && <Badge variant="secondary" className="ml-1 text-[10px]">You</Badge>}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{s.device}</td>
                          <td className="px-4 py-3 font-mono whitespace-nowrap text-muted-foreground">{s.ip}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{new Date(s.since).toLocaleTimeString()}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {!s.current && (
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive hover:bg-destructive/10" onClick={() => toast.success('Session revoked')}>Revoke</Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </PageShell>
      )}
    </AppLayout>
  );
}
