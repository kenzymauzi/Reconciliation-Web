// @ts-nocheck
import { useState } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

import type { Webhook } from '@/types/types';
import { Plus, MoreVertical, CheckCircle2, XCircle, Zap } from 'lucide-react';
import { toast } from 'sonner';

const deliveryLogs = [
  { id: 'dl-001', webhookId: 'wh-001', event: 'run.completed', status: 'success', timestamp: '2026-05-23T06:47:12Z', duration: '142ms', statusCode: 200 },
  { id: 'dl-002', webhookId: 'wh-002', event: 'exception.created', status: 'success', timestamp: '2026-05-23T07:05:00Z', duration: '89ms', statusCode: 200 },
  { id: 'dl-003', webhookId: 'wh-003', event: 'run.completed', status: 'failed', timestamp: '2026-05-20T10:00:00Z', duration: '5001ms', statusCode: 503 },
  { id: 'dl-004', webhookId: 'wh-001', event: 'run.failed', status: 'success', timestamp: '2026-05-23T07:00:04Z', duration: '98ms', statusCode: 200 },
];

export default function WebhooksPage() {
  const { data: apiWebhooks } = useWebhooks();
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  if (webhooks.length === 0 && apiWebhooks.length > 0) setWebhooks(apiWebhooks);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');

  const toggleActive = (id: string) => {
    setWebhooks(prev => prev.map(w => w.id === id ? { ...w, active: !w.active } : w));
    toast.success('Webhook status updated');
  };

  const handleCreate = () => {
    if (!newName.trim() || !newUrl.trim()) return;
    const wh: Webhook = {
      id: `wh-${Date.now()}`, name: newName, url: newUrl,
      events: ['run.completed'], active: true, authType: 'none',
      successCount: 0, failureCount: 0,
    };
    setWebhooks(prev => [...prev, wh]);
    toast.success('Webhook created');
    setNewName(''); setNewUrl(''); setCreateOpen(false);
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Webhooks"
          guideKey="webhooks"
          description="Configure outbound webhook endpoints"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" />New Webhook
            </Button>
          }
        >
          <Tabs defaultValue="webhooks">
            <TabsList className="mb-4">
              <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
              <TabsTrigger value="logs">Delivery Logs</TabsTrigger>
            </TabsList>

            <TabsContent value="webhooks">
              <Card>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs min-w-[600px]">
                      <thead>
                        <tr className="border-b border-border bg-muted/20">
                          {['Name', 'URL', 'Events', 'Auth', 'Success/Fail', 'Active', ''].map(h => (
                            <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {webhooks.map(w => (
                          <tr key={w.id} className="border-b border-border/50 hover:bg-muted/10">
                            <td className="px-4 py-3 font-medium whitespace-nowrap">{w.name}</td>
                            <td className="px-4 py-3 text-muted-foreground font-mono max-w-[180px] truncate whitespace-nowrap">{w.url}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex gap-1 flex-wrap">
                                {w.events.slice(0, 2).map(e => <Badge key={e} variant="secondary" className="text-[10px]">{e}</Badge>)}
                                {w.events.length > 2 && <Badge variant="secondary" className="text-[10px]">+{w.events.length - 2}</Badge>}
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap"><Badge variant="outline" className="text-xs capitalize">{w.authType}</Badge></td>
                            <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                              <span className="text-[hsl(var(--success))]">{w.successCount}</span>
                              <span className="text-muted-foreground mx-1">/</span>
                              <span className={w.failureCount > 0 ? 'text-destructive' : 'text-muted-foreground'}>{w.failureCount}</span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <Switch checked={w.active} onCheckedChange={() => toggleActive(w.id)} />
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toast.success(`Test event sent to ${w.name}`)}>
                                  <Zap className="w-3 h-3 mr-1" />Test
                                </Button>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-7 w-7">
                                      <MoreVertical className="w-3.5 h-3.5" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onSelect={() => toast.info('Edit webhook')}>Edit</DropdownMenuItem>
                                    <DropdownMenuItem className="text-destructive" onSelect={() => { setWebhooks(p => p.filter(wh => wh.id !== w.id)); toast.success('Webhook deleted'); }}>Delete</DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="logs">
              <Card>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs min-w-[600px]">
                      <thead>
                        <tr className="border-b border-border bg-muted/20">
                          {['Timestamp', 'Webhook', 'Event', 'Status', 'Duration', 'Code'].map(h => (
                            <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {deliveryLogs.map(log => {
                          const wh = webhooks.find(w => w.id === log.webhookId);
                          return (
                            <tr key={log.id} className="border-b border-border/50 hover:bg-muted/10">
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap text-muted-foreground">{new Date(log.timestamp).toLocaleString()}</td>
                              <td className="px-4 py-3 font-medium whitespace-nowrap">{wh?.name ?? log.webhookId}</td>
                              <td className="px-4 py-3 whitespace-nowrap"><Badge variant="secondary" className="text-xs">{log.event}</Badge></td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {log.status === 'success'
                                  ? <span className="flex items-center gap-1 text-[hsl(var(--success))]"><CheckCircle2 className="w-3 h-3" />Success</span>
                                  : <span className="flex items-center gap-1 text-destructive"><XCircle className="w-3 h-3" />Failed</span>}
                              </td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap">{log.duration}</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                                <span className={log.statusCode < 300 ? 'text-[hsl(var(--success))]' : 'text-destructive'}>{log.statusCode}</span>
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
          </Tabs>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
              <DialogHeader><DialogTitle>Create Webhook</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-1.5">
                  <Label>Name</Label>
                  <Input placeholder="My Webhook" value={newName} onChange={e => setNewName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Endpoint URL</Label>
                  <Input placeholder="https://api.example.com/webhook" value={newUrl} onChange={e => setNewUrl(e.target.value)} />
                </div>
              </div>
              <DialogFooter>
                <Button variant="secondary" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
                <Button size="sm" onClick={handleCreate}>Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </PageShell>
      )}
    </AppLayout>
  );
}
