import { useState, useMemo } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Bot, CheckCircle2, XCircle, Clock, TrendingUp, Zap, BarChart3, Settings } from 'lucide-react';
import { toast } from 'sonner';
import {
  BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';

type MatchStatus = 'pending_review' | 'accepted' | 'rejected';

const aiMatches = [
  { id: 'aim-001', refA: 'PMT20260523001', refB: 'NST20260523008', amountA: 125000,  amountB: 124987.50, currency: 'USD', confidence: 97, reason: 'Amount diff 0.01%, same value date, BIC match',                     status: 'pending_review' as MatchStatus, bicA: 'CITIUS33', bicB: 'DEUTDEFF', dateA: '2026-05-23', dateB: '2026-05-23' },
  { id: 'aim-002', refA: 'EUR20260523047', refB: 'ECB20260523102', amountA: 87500,   amountB: 87500,     currency: 'EUR', confidence: 100, reason: 'Exact amount and reference, same counterparty BIC',                  status: 'accepted'       as MatchStatus, bicA: 'ECBFDEFF', bicB: 'ACMEBANKXX', dateA: '2026-05-23', dateB: '2026-05-23' },
  { id: 'aim-003', refA: 'MT202/260523/003', refB: 'NST20260523041', amountA: 450000, amountB: 449820,   currency: 'EUR', confidence: 82, reason: 'Amount diff 0.04%, reference pattern match, T+1 date offset',          status: 'pending_review' as MatchStatus, bicA: 'BARCGB22', bicB: 'DEUTDEFF', dateA: '2026-05-23', dateB: '2026-05-24' },
  { id: 'aim-004', refA: 'CHF20260522101', refB: 'NST20260522889',  amountA: 31200,  amountB: 31200,     currency: 'CHF', confidence: 95, reason: 'Exact amount, same counterparty, date within T+0',                     status: 'rejected'       as MatchStatus, bicA: 'CBHGCHGG', bicB: 'ACMEBANKXX', dateA: '2026-05-22', dateB: '2026-05-22' },
  { id: 'aim-005', refA: 'GBP20260523022', refB: 'NST20260523115',  amountA: 8200,   amountB: 8190,      currency: 'GBP', confidence: 71, reason: 'Amount diff 0.12%, possible rounding, partial ref match',               status: 'pending_review' as MatchStatus, bicA: 'BARCGB22', bicB: 'ACMEBANKXX', dateA: '2026-05-23', dateB: '2026-05-23' },
  { id: 'aim-006', refA: 'JPY20260523033', refB: 'NST20260523210',  amountA: 780000, amountB: 780000,     currency: 'JPY', confidence: 88, reason: 'Exact amount, BIC partial match, reference format difference',           status: 'pending_review' as MatchStatus, bicA: 'MUFGJPJT', bicB: 'ACMEBANKXX', dateA: '2026-05-23', dateB: '2026-05-23' },
];

const confidenceBuckets = [
  { bucket: '95–100%', count: 2, color: 'hsl(160 84% 39%)' },
  { bucket: '80–94%',  count: 3, color: 'hsl(var(--warning))' },
  { bucket: '60–79%',  count: 1, color: 'hsl(var(--destructive))' },
];

const modelMetrics = [
  { metric: 'Precision',  value: 96 },
  { metric: 'Recall',     value: 92 },
  { metric: 'F1 Score',   value: 94 },
  { metric: 'AUC-ROC',    value: 98 },
  { metric: 'Accuracy',   value: 95 },
];

const modelHistory = [
  { date: 'May 16', accepted: 42, rejected: 8,  pending: 3 },
  { date: 'May 17', accepted: 38, rejected: 6,  pending: 5 },
  { date: 'May 18', accepted: 51, rejected: 4,  pending: 2 },
  { date: 'May 19', accepted: 47, rejected: 9,  pending: 4 },
  { date: 'May 20', accepted: 39, rejected: 5,  pending: 6 },
  { date: 'May 21', accepted: 44, rejected: 7,  pending: 3 },
  { date: 'May 22', accepted: 56, rejected: 3,  pending: 2 },
];

export default function NostroAIMatchingPage() {
  const [decisions, setDecisions] = useState<Record<string, MatchStatus>>({});
  const [detail, setDetail] = useState<typeof aiMatches[0] | null>(null);
  const [tab, setTab] = useState('suggestions');
  const [bulkLoading, setBulkLoading] = useState(false);

  const decide = (id: string, decision: 'accepted' | 'rejected') => {
    setDecisions(d => ({ ...d, [id]: decision }));
    toast.success(`Match ${decision}`);
  };

  const getStatus = (m: typeof aiMatches[0]): MatchStatus => decisions[m.id] ?? m.status;

  const bulkAcceptHigh = async () => {
    setBulkLoading(true);
    await new Promise(r => setTimeout(r, 800));
    const highConf = aiMatches.filter(m => m.confidence >= 95 && getStatus(m) === 'pending_review');
    const updates: Record<string, MatchStatus> = {};
    highConf.forEach(m => { updates[m.id] = 'accepted'; });
    setDecisions(d => ({ ...d, ...updates }));
    setBulkLoading(false);
    toast.success(`${highConf.length} high-confidence match(es) accepted`);
  };

  const stats = useMemo(() => {
    const accepted = aiMatches.filter(m => getStatus(m) === 'accepted').length;
    const rejected = aiMatches.filter(m => getStatus(m) === 'rejected').length;
    const pending  = aiMatches.filter(m => getStatus(m) === 'pending_review').length;
    const avgConf  = Math.round(aiMatches.reduce((s, m) => s + m.confidence, 0) / aiMatches.length);
    return { accepted, rejected, pending, avgConf, total: aiMatches.length };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decisions]);

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="AI Matching"
          guideKey="nostro_ai_matching"
          description="Machine learning-powered transaction match suggestions and review workflow"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={bulkAcceptHigh} disabled={bulkLoading}>
                {bulkLoading ? <><span className="animate-spin mr-1.5">⟳</span>Processing…</> : <><Zap className="w-4 h-4 mr-1.5" />Accept All ≥95%</>}
              </Button>
            </div>
          }
        >
          <div className="space-y-5">
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Suggestions', value: stats.total,    icon: Bot,          color: 'text-primary' },
                { label: 'Accepted',          value: stats.accepted, icon: CheckCircle2, color: 'text-[hsl(var(--success))]' },
                { label: 'Pending Review',    value: stats.pending,  icon: Clock,        color: 'text-[hsl(var(--warning))]' },
                { label: 'Avg Confidence',    value: `${stats.avgConf}%`, icon: TrendingUp, color: 'text-foreground' },
              ].map(c => (
                <Card key={c.label} className="h-full">
                  <CardContent className="p-4 flex items-center gap-3">
                    <c.icon className={cn('w-5 h-5 shrink-0', c.color)} />
                    <div><p className="text-xs text-muted-foreground">{c.label}</p><p className="text-xl font-bold">{c.value}</p></div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="bg-muted/30 border border-border w-max overflow-x-auto">
                <TabsTrigger value="suggestions">Suggestions</TabsTrigger>
                <TabsTrigger value="distribution">Confidence</TabsTrigger>
                <TabsTrigger value="model">Model Stats</TabsTrigger>
              </TabsList>

              {/* SUGGESTIONS TAB */}
              <TabsContent value="suggestions" className="mt-5 space-y-3">
                {aiMatches.map(m => {
                  const st = getStatus(m);
                  const isPending = st === 'pending_review';
                  const confColor = m.confidence >= 95 ? 'text-[hsl(var(--success))]' : m.confidence >= 80 ? 'text-[hsl(var(--warning))]' : 'text-destructive';
                  const amountDiff = Math.abs(m.amountA - m.amountB);
                  const diffPct = ((amountDiff / m.amountA) * 100).toFixed(3);

                  return (
                    <Card key={m.id} className={cn('transition-all', !isPending && st === 'accepted' && 'border-[hsl(var(--success))]/30 bg-[hsl(var(--success))]/5', !isPending && st === 'rejected' && 'border-destructive/20 opacity-60')}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          {/* Confidence badge */}
                          <div className="text-center shrink-0 w-14">
                            <p className={cn('text-xl font-bold tabular-nums', confColor)}>{m.confidence}%</p>
                            <p className="text-[9px] text-muted-foreground uppercase tracking-wide">conf.</p>
                          </div>

                          <Separator orientation="vertical" className="h-auto self-stretch" />

                          {/* Side-by-side diff */}
                          <div className="flex-1 min-w-0">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                              {/* Side A */}
                              <div className="bg-muted/20 rounded-md p-3 border border-border/50 space-y-1">
                                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Source A (Ledger)</p>
                                <p className="font-mono text-xs font-semibold text-foreground truncate">{m.refA}</p>
                                <p className="text-xs tabular-nums">{m.currency} {m.amountA.toLocaleString()}</p>
                                <p className="text-[10px] text-muted-foreground">{m.bicA} · {m.dateA}</p>
                              </div>
                              {/* Side B */}
                              <div className="bg-muted/20 rounded-md p-3 border border-border/50 space-y-1">
                                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Source B (Nostro)</p>
                                <p className="font-mono text-xs font-semibold text-foreground truncate">{m.refB}</p>
                                <p className={cn('text-xs tabular-nums', amountDiff > 0 && 'text-[hsl(var(--warning))]')}>{m.currency} {m.amountB.toLocaleString()}</p>
                                <p className="text-[10px] text-muted-foreground">{m.bicB} · {m.dateB}</p>
                              </div>
                            </div>
                            {amountDiff > 0 && (
                              <p className="text-[10px] text-[hsl(var(--warning))] mb-2 flex items-center gap-1">
                                <span className="font-semibold">Δ {m.currency} {amountDiff.toLocaleString()} ({diffPct}%)</span>
                              </p>
                            )}
                            <p className="text-xs text-muted-foreground text-pretty">{m.reason}</p>
                            <div className="mt-2 w-full h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${m.confidence}%`, background: m.confidence >= 95 ? 'hsl(160 84% 39%)' : m.confidence >= 80 ? 'hsl(var(--warning))' : 'hsl(var(--destructive))' }} />
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex flex-col gap-2 shrink-0">
                            {isPending ? (
                              <>
                                <Button size="sm" className="h-8 text-xs w-20" onClick={() => decide(m.id, 'accepted')}><CheckCircle2 className="w-3 h-3 mr-1" />Accept</Button>
                                <Button variant="destructive" size="sm" className="h-8 text-xs w-20" onClick={() => decide(m.id, 'rejected')}><XCircle className="w-3 h-3 mr-1" />Reject</Button>
                                <Button variant="ghost" size="sm" className="h-8 text-xs w-20 text-primary" onClick={() => setDetail(m)}>Detail</Button>
                              </>
                            ) : (
                              <div className="flex flex-col items-center gap-1">
                                {st === 'accepted' && <CheckCircle2 className="w-5 h-5 text-[hsl(var(--success))]" />}
                                {st === 'rejected' && <XCircle className="w-5 h-5 text-destructive" />}
                                <span className={cn('text-xs font-semibold capitalize', st === 'accepted' ? 'text-[hsl(var(--success))]' : 'text-destructive')}>{st}</span>
                                <Button variant="ghost" size="sm" className="h-6 text-[10px] text-muted-foreground" onClick={() => setDecisions(d => { const n = { ...d }; delete n[m.id]; return n; })}>Undo</Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </TabsContent>

              {/* CONFIDENCE DISTRIBUTION TAB */}
              <TabsContent value="distribution" className="mt-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Confidence Distribution</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden h-44">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={confidenceBuckets} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                            <Bar dataKey="count" name="Matches" radius={[3, 3, 0, 0]}>
                              {confidenceBuckets.map((d, i) => <Cell key={i} fill={d.color} />)}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Decision History (Last 7 Days)</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden h-44">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={modelHistory} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                            <Bar dataKey="accepted" name="Accepted" fill="hsl(160 84% 39%)" radius={[0, 0, 0, 0]} stackId="a" />
                            <Bar dataKey="rejected" name="Rejected" fill="hsl(var(--destructive))" radius={[0, 0, 0, 0]} stackId="a" fillOpacity={0.7} />
                            <Bar dataKey="pending"  name="Pending"  fill="hsl(var(--warning))"     radius={[3, 3, 0, 0]} stackId="a" fillOpacity={0.7} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* MODEL STATS TAB */}
              <TabsContent value="model" className="mt-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2 text-balance"><Bot className="w-4 h-4 text-primary" />Model Performance</CardTitle></CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden h-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart cx="50%" cy="50%" outerRadius={80} data={modelMetrics}>
                            <PolarGrid stroke="hsl(var(--border))" />
                            <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                            <Radar name="Score" dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} />
                            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} formatter={(v: number) => [`${v}%`]} />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm text-balance">Model Configuration</CardTitle>
                        <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => toast.info('Configuration panel')}><Settings className="w-3.5 h-3.5" /></Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {[
                        { label: 'Model Version',        value: 'NostroBERT-v3.2' },
                        { label: 'Training Dataset',     value: '2.4M transactions' },
                        { label: 'Last Retrained',       value: '2026-05-15' },
                        { label: 'Auto-Accept Threshold', value: '≥95% confidence' },
                        { label: 'Auto-Reject Threshold', value: '<50% confidence' },
                        { label: 'Features Used',        value: 'Amount, BIC, Date, Ref' },
                      ].map((item) => (
                        <div key={item.label} className="flex justify-between text-sm">
                          <span className="text-muted-foreground">{item.label}</span>
                          <span className="font-medium text-right ml-4">{item.value}</span>
                        </div>
                      ))}
                      <Separator />
                      <div className="space-y-2">
                        {modelMetrics.map(m => (
                          <div key={m.metric} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">{m.metric}</span>
                              <span className={cn('font-semibold tabular-nums', m.value >= 95 ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--warning))]')}>{m.value}%</span>
                            </div>
                            <Progress value={m.value} className="h-1" />
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Detail dialog */}
          <Dialog open={!!detail} onOpenChange={() => setDetail(null)}>
            <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
              <DialogHeader><DialogTitle className="text-balance">Match Detail: {detail?.id}</DialogTitle></DialogHeader>
              {detail && (
                <div className="space-y-4 py-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-muted/20 rounded-md p-3 border border-border/50 space-y-1">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase">Source A</p>
                      <p className="font-mono text-xs">{detail.refA}</p>
                      <p className="text-sm font-bold">{detail.currency} {detail.amountA.toLocaleString()}</p>
                      <p className="text-[10px] text-muted-foreground">{detail.bicA} · {detail.dateA}</p>
                    </div>
                    <div className="bg-muted/20 rounded-md p-3 border border-border/50 space-y-1">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase">Source B</p>
                      <p className="font-mono text-xs">{detail.refB}</p>
                      <p className="text-sm font-bold">{detail.currency} {detail.amountB.toLocaleString()}</p>
                      <p className="text-[10px] text-muted-foreground">{detail.bicB} · {detail.dateB}</p>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    {[
                      ['Confidence', `${detail.confidence}%`],
                      ['AI Reasoning', detail.reason],
                      ['Amount Δ', detail.amountA !== detail.amountB ? `${detail.currency} ${Math.abs(detail.amountA - detail.amountB).toLocaleString()}` : 'None'],
                    ].map(([l, v]) => (
                      <div key={l} className="flex gap-2">
                        <span className="text-muted-foreground w-28 shrink-0">{l}</span>
                        <span className="font-medium">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button variant="secondary" size="sm" onClick={() => setDetail(null)}>Close</Button>
                {detail && getStatus(detail) === 'pending_review' && (
                  <>
                    <Button size="sm" onClick={() => { decide(detail.id, 'accepted'); setDetail(null); }}><CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />Accept</Button>
                    <Button variant="destructive" size="sm" onClick={() => { decide(detail.id, 'rejected'); setDetail(null); }}><XCircle className="w-3.5 h-3.5 mr-1.5" />Reject</Button>
                  </>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </PageShell>
      )}
    </AppLayout>
  );
}
