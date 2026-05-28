import { useParams, useSearchParams, Link } from 'react-router-dom';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

import { ArrowLeft, ExternalLink, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRunById } from '@/hooks/useRuns';
import { useTransactionById } from '@/hooks/useTransactions';

export default function TransactionDetailPage() {
  const [searchParams] = useSearchParams();
  const { id } = useParams<{id:string}>();
  const txId = searchParams.get('txId') ?? '';
  const { data: run }  = useRunById(id ?? '');
  const { data: tx }   = useTransactionById(txId);
  if (!tx) return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading…</div>;
  if (!run) return null;

  const statusColor: Record<string, string> = {
    matched: 'text-[hsl(var(--success))]',
    unmatched: 'text-destructive',
    exception: 'text-[hsl(var(--warning))]',
    suspense: 'text-primary',
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Transaction Detail"
          description={tx.reference}
          onMobileMenuOpen={onMobileMenuOpen}
        >
          <div className="max-w-2xl mx-auto space-y-5">
            <Button variant="ghost" size="sm" asChild className="text-muted-foreground -ml-2">
              <Link to={`/runs/${run.id}`}><ArrowLeft className="w-3.5 h-3.5 mr-1" />Back to run</Link>
            </Button>

            {/* Status Banner */}
            <Card className={cn(tx.status === 'exception' || tx.status === 'unmatched' ? 'border-[hsl(var(--warning))]/40' : '')}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-muted-foreground">Match Status</p>
                  <p className={cn('text-xl font-bold capitalize', statusColor[tx.status])}>{tx.status}</p>
                </div>
                {tx.matchConfidence !== undefined && (
                  <div className="text-right space-y-1 shrink-0">
                    <p className="text-xs text-muted-foreground">Confidence</p>
                    <p className="text-xl font-bold text-foreground tabular-nums">{tx.matchConfidence}%</p>
                    <Progress value={tx.matchConfidence} className="h-1.5 w-24" />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Transaction Fields */}
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Transaction Details</CardTitle></CardHeader>
              <CardContent>
                {[
                  { k: 'Transaction ID', v: tx.id },
                  { k: 'Reference', v: tx.reference, mono: true },
                  { k: 'Amount', v: `${tx.currency} ${tx.amount.toLocaleString()}` },
                  { k: 'Currency', v: tx.currency },
                  { k: 'Value Date', v: tx.valueDate },
                  { k: 'Description', v: tx.description },
                  { k: 'Counterparty', v: tx.counterparty },
                  { k: 'Source', v: tx.source, badge: true },
                  { k: 'Account', v: tx.accountId ?? '—' },
                  { k: 'BIC', v: tx.bic ?? '—', mono: true },
                ].map(({ k, v, mono, badge }) => (
                  <div key={k} className="flex justify-between items-center py-2 border-b border-border last:border-0 gap-4">
                    <span className="text-xs text-muted-foreground shrink-0">{k}</span>
                    {badge
                      ? <Badge variant="outline" className="text-xs capitalize">{v}</Badge>
                      : <span className={cn('text-sm text-foreground font-medium text-right', mono && 'font-mono')}>{v}</span>}
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Matched pair info */}
            {tx.matchedTransactionId && (
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Matched Transaction</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-mono text-foreground">{tx.matchedTransactionId}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Counterpart transaction</p>
                    </div>
                    <Button variant="ghost" size="sm" className="text-primary h-8 text-xs" onClick={() => {}}>
                      View <ExternalLink className="w-3 h-3 ml-1" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Exception action link */}
            {(tx.status === 'unmatched' || tx.status === 'exception') && (
              <Card className="border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/5">
                <CardContent className="p-4 flex items-center gap-3">
                  <AlertTriangle className="w-4 h-4 text-[hsl(var(--warning))] shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">No match found</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Raise an exception action to resolve this transaction.</p>
                  </div>
                  <Button size="sm" className="shrink-0 h-8 text-xs" asChild>
                    <Link to="/exception-actions/request">Raise Action</Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </PageShell>
      )}
    </AppLayout>
  );
}
