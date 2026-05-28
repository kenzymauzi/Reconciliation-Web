import { useState } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function SettingsPage() {
  const [mfa, setMfa] = useState(false);
  const [auditRetention, setAuditRetention] = useState('90');
  const [sessionTimeout, setSessionTimeout] = useState('30');
  const [emailNotif, setEmailNotif] = useState(true);
  const [webhookNotif, setWebhookNotif] = useState(false);

  const save = () => toast.success('Settings saved');

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Settings"
          guideKey="settings"
          description="Tenant-wide configuration and preferences"
          onMobileMenuOpen={onMobileMenuOpen}
          action={<Button size="sm" onClick={save}>Save Changes</Button>}
        >
          <Tabs defaultValue="general">
            <TabsList className="mb-4 flex-wrap h-auto gap-1">
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
              <TabsTrigger value="notifications">Notifications</TabsTrigger>
              <TabsTrigger value="reconciliation">Reconciliation</TabsTrigger>
              <TabsTrigger value="workflows">Workflows</TabsTrigger>
              <TabsTrigger value="preswift">Pre-SWIFT</TabsTrigger>
              <TabsTrigger value="integrations">Integrations</TabsTrigger>
              <TabsTrigger value="advanced">Advanced</TabsTrigger>
            </TabsList>

            {/* General */}
            <TabsContent value="general">
              <Card>
                <CardHeader><CardTitle className="text-sm text-balance">Tenant Configuration</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5"><Label>Tenant Name</Label><Input defaultValue="ACME Corporation" /></div>
                    <div className="space-y-1.5"><Label>Tenant ID</Label><Input defaultValue="acme-corp-001" readOnly className="bg-muted/30 text-muted-foreground" /></div>
                    <div className="space-y-1.5">
                      <Label>Default Timezone</Label>
                      <Select defaultValue="UTC">
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="UTC">UTC</SelectItem>
                          <SelectItem value="America/New_York">America/New_York</SelectItem>
                          <SelectItem value="Europe/London">Europe/London</SelectItem>
                          <SelectItem value="Asia/Tokyo">Asia/Tokyo</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Default Currency</Label>
                      <Select defaultValue="USD">
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['USD', 'EUR', 'GBP', 'JPY', 'CHF'].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security */}
            <TabsContent value="security">
              <div className="space-y-4">
                <Card>
                  <CardHeader><CardTitle className="text-sm text-balance">Authentication</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <div><p className="text-sm font-medium">Multi-Factor Authentication</p><p className="text-xs text-muted-foreground">Require MFA for all users</p></div>
                      <Switch checked={mfa} onCheckedChange={setMfa} />
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <div><p className="text-sm font-medium">Session Timeout</p><p className="text-xs text-muted-foreground">Minutes of inactivity before logout</p></div>
                      <Input value={sessionTimeout} onChange={e => setSessionTimeout(e.target.value)} className="w-20 text-right" type="number" min="5" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-sm text-balance">Password Policy</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { label: 'Minimum length: 12 characters', checked: true },
                      { label: 'Require uppercase and lowercase', checked: true },
                      { label: 'Require numbers and special characters', checked: true },
                      { label: 'Password expiry: 90 days', checked: false },
                    ].map(p => (
                      <div key={p.label} className="flex items-center justify-between">
                        <p className="text-sm">{p.label}</p>
                        <Switch defaultChecked={p.checked} />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Notifications */}
            <TabsContent value="notifications">
              <Card>
                <CardHeader><CardTitle className="text-sm text-balance">Notification Channels</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div><p className="text-sm font-medium">Email Notifications</p><p className="text-xs text-muted-foreground">Send email alerts for exceptions and approvals</p></div>
                    <Switch checked={emailNotif} onCheckedChange={setEmailNotif} />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div><p className="text-sm font-medium">Webhook Notifications</p><p className="text-xs text-muted-foreground">Push events to configured webhooks</p></div>
                    <Switch checked={webhookNotif} onCheckedChange={setWebhookNotif} />
                  </div>
                  {emailNotif && (
                    <div className="space-y-1.5">
                      <Label>Alert Email Address</Label>
                      <Input defaultValue="reconciliation-alerts@acme.com" type="email" />
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Reconciliation */}
            <TabsContent value="reconciliation">
              <Card>
                <CardHeader><CardTitle className="text-sm text-balance">Default Reconciliation Parameters</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5"><Label>Default Matching Strategy</Label>
                      <Select defaultValue="amount_ref_date">
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="amount_ref_date">Amount + Reference + Date</SelectItem>
                          <SelectItem value="amount_bic_date">Amount + BIC + Value Date</SelectItem>
                          <SelectItem value="exact_ref">Exact Reference Match</SelectItem>
                          <SelectItem value="fuzzy_ref">Amount + Reference Fuzzy</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5"><Label>Amount Tolerance (%)</Label><Input defaultValue="0.01" type="number" step="0.01" /></div>
                    <div className="space-y-1.5"><Label>Date Tolerance (days)</Label><Input defaultValue="2" type="number" /></div>
                    <div className="space-y-1.5"><Label>Auto-match Confidence Threshold (%)</Label><Input defaultValue="95" type="number" /></div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Workflows */}
            <TabsContent value="workflows">
              <Card>
                <CardHeader><CardTitle className="text-sm text-balance">Approval Workflow Settings</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5"><Label>Write-off Auto-approval Threshold</Label><Input defaultValue="1000" type="number" /></div>
                  <div className="space-y-1.5"><Label>Escalation SLA (hours)</Label><Input defaultValue="24" type="number" /></div>
                  <div className="flex items-center justify-between gap-4">
                    <div><p className="text-sm font-medium">Auto-escalate overdue approvals</p><p className="text-xs text-muted-foreground">Escalate to supervisor after SLA breach</p></div>
                    <Switch defaultChecked />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Pre-SWIFT */}
            <TabsContent value="preswift">
              <Card>
                <CardHeader><CardTitle className="text-sm text-balance">Pre-SWIFT Nostro Settings</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5"><Label>Validation Strictness</Label>
                    <Select defaultValue="standard">
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="permissive">Permissive</SelectItem>
                        <SelectItem value="standard">Standard</SelectItem>
                        <SelectItem value="strict">Strict</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div><p className="text-sm font-medium">Auto-validate on ingestion</p><p className="text-xs text-muted-foreground">Run validation rules automatically on file arrival</p></div>
                    <Switch defaultChecked />
                  </div>
                  <div className="space-y-1.5"><Label>MUFG SFTP Retry Interval (minutes)</Label><Input defaultValue="15" type="number" /></div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Integrations */}
            <TabsContent value="integrations">
              <Card>
                <CardHeader><CardTitle className="text-sm text-balance">Third-Party Integrations</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {[
                    { name: 'Bloomberg FX', status: 'connected', icon: '📈' },
                    { name: 'PagerDuty Alerts', status: 'connected', icon: '🔔' },
                    { name: 'Slack Notifications', status: 'disconnected', icon: '💬' },
                    { name: 'ServiceNow ITSM', status: 'disconnected', icon: '🎫' },
                  ].map(i => (
                    <div key={i.name} className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{i.icon}</span>
                        <div>
                          <p className="text-sm font-medium">{i.name}</p>
                          <Badge variant={i.status === 'connected' ? 'default' : 'secondary'} className="text-xs capitalize">{i.status}</Badge>
                        </div>
                      </div>
                      <Button variant="secondary" size="sm" className="h-8 text-xs" onClick={() => {}}>{i.status === 'connected' ? 'Configure' : 'Connect'}</Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Advanced */}
            <TabsContent value="advanced">
              <Card>
                <CardHeader><CardTitle className="text-sm text-balance">Advanced Configuration</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5"><Label>Audit Log Retention (days)</Label><Input value={auditRetention} onChange={e => setAuditRetention(e.target.value)} type="number" /></div>
                  <div className="space-y-1.5"><Label>Custom CSS (branding override)</Label><Textarea placeholder="/* custom styles */" rows={4} className="font-mono text-xs" /></div>
                  <div className="flex items-center justify-between gap-4">
                    <div><p className="text-sm font-medium">Maintenance Mode</p><p className="text-xs text-muted-foreground">Disable all write operations temporarily</p></div>
                    <Switch />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </PageShell>
      )}
    </AppLayout>
  );
}
