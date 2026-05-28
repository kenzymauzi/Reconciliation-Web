// @ts-nocheck
import { useParams, Link } from 'react-router-dom';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useChartData } from '@/hooks/useChartData';

export default function ValidationHistoryDetailPage() {
  const { data: validationHistory } = useChartData<unknown[]>('nostro_validation_history');
  const mockValidationHistory = (validationHistory ?? []) as {requestReference:string;currency:string;amount:number;[k:string]:unknown}[];
  const { requestReference } = useParams<{ requestReference: string }>();
  const record = mockValidationHistory.find(h => h.requestReference === requestReference) ?? mockValidationHistory[0];

  const ruleResults = [
    { rule: 'BIC Validation', result: 'passed', detail: 'DEUTDEFF — valid SWIFT BIC' },
    { rule: 'Amount Threshold', result: 'passed', detail: `${record.currency} ${record.amount.toLocaleString()} within limits` },
    { rule: 'Value Date Check', result: record.status === 'failed' ? 'failed' : 'passed', detail: record.status === 'failed' ? 'Value date 7 days in past (threshold: 5)' : 'Value date within range' },
    { rule: 'Currency Code', result: 'passed', detail: `${record.currency} — valid ISO 4217` },
  ];

  const passedCount = ruleResults.filter(r => r.result === 'passed').length;
  const failedCount = ruleResults.filter(r => r.result === 'failed').length;

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Validation Detail"
          guideKey="validation_detail"
          description={record.requestReference}
          onMobileMenuOpen={onMobileMenuOpen}
        >
          <div className="max-w-2xl mx-auto space-y-5">
            <Button variant="ghost" size="sm" asChild className="text-muted-foreground -ml-2">
              <Link to="/preswift/nostro/validation"><ArrowLeft className="w-3.5 h-3.5 mr-1" />Back</Link>
            </Button>

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Validation Summary</CardTitle></CardHeader>
              <CardContent>
                {[
                  { k: 'Reference', v: record.requestReference },
                  { k: 'Status', v: record.status, badge: true },
                  { k: 'Currency', v: record.currency },
                  { k: 'Amount', v: `${record.currency} ${record.amount.toLocaleString()}` },
                  { k: 'Validated At', v: new Date(record.validatedAt).toLocaleString() },
                  { k: 'Rules passed', v: String(passedCount) },
                  { k: 'Rules failed', v: String(failedCount) },
                ].map(({ k, v, badge }) => (
                  <div key={k} className="flex justify-between items-center py-2 border-b border-border last:border-0 gap-4">
                    <span className="text-xs text-muted-foreground shrink-0">{k}</span>
                    {badge
                      ? <Badge variant="outline" className={cn('text-xs capitalize', (v as string) === 'passed' ? 'border-[hsl(var(--success))]/50 text-[hsl(var(--success))]' : 'border-destructive/50 text-destructive')}>{v}</Badge>
                      : <span className="text-sm font-medium text-right">{v}</span>}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm text-balance">Rule Results</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {ruleResults.map(r => (
                  <div key={r.rule} className={cn('rounded-md p-3 flex items-center gap-3', r.result === 'passed' ? 'bg-[hsl(var(--success))]/5' : 'bg-destructive/5')}>
                    {r.result === 'passed'
                      ? <CheckCircle2 className="w-4 h-4 text-[hsl(var(--success))] shrink-0" />
                      : <XCircle className="w-4 h-4 text-destructive shrink-0" />}
                    <div>
                      <p className="text-sm font-medium">{r.rule}</p>
                      <p className="text-xs text-muted-foreground">{r.detail}</p>
                    </div>
                    <span className={cn('text-xs font-medium ml-auto shrink-0', r.result === 'passed' ? 'text-[hsl(var(--success))]' : 'text-destructive')}>
                      {r.result}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </PageShell>
      )}
    </AppLayout>
  );
}
