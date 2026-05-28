// @ts-nocheck
import { toast } from 'sonner';
import { useParams, Link } from 'react-router-dom';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

import { cn } from '@/lib/utils';
import { useRunById } from '@/hooks/useRuns';
import { ArrowLeft, CheckCircle2, Loader2, XCircle, Circle, RefreshCw } from 'lucide-react';

interface PipelineStage {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  duration?: string;
  records?: number;
  errors?: number;
  progress?: number;
}

function getStages(run: { status: string; totalTransactions: number }): PipelineStage[] {
  const isRunning = run.status === 'running';
  const isFailed = run.status === 'failed';
  return [
    {
      id: 'ingestion', name: 'Data Ingestion', description: 'Reading and parsing source files from connection profiles',
      status: isFailed ? 'failed' : 'completed', duration: '0:42', records: run.totalTransactions + 47, errors: 0, progress: 100,
    },
    {
      id: 'validation', name: 'Data Validation', description: 'Schema validation, duplicate detection, and data quality checks',
      status: isFailed ? 'failed' : 'completed', duration: '1:12', records: run.totalTransactions + 47, errors: isFailed ? 3 : 0, progress: 100,
    },
    {
      id: 'matching', name: 'Transaction Matching', description: 'Applying matching strategies to reconcile transactions',
      status: isRunning ? 'running' : isFailed ? 'failed' : 'completed',
      duration: isRunning ? undefined : '5:18', records: run.totalTransactions, errors: run.status === 'failed' ? 0 : undefined,
      progress: isRunning ? 62 : 100,
    },
    {
      id: 'finalization', name: 'Finalization & Reporting', description: 'Generating exception reports, updating metrics, publishing results',
      status: isRunning ? 'pending' : isFailed ? 'failed' : 'completed',
      duration: isRunning ? undefined : '0:55', progress: isRunning ? 0 : 100,
    },
  ];
}

export default function RunPipelinePage() {
  const { data: runData } = useRunById(id ?? '');
  const run = runData;
  if (!run) return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading…</div>;
  const stages = getStages(run);

  const stageIcon = (s: PipelineStage) => {
    if (s.status === 'completed') return <CheckCircle2 className="w-5 h-5 text-[hsl(var(--success))]" />;
    if (s.status === 'failed') return <XCircle className="w-5 h-5 text-destructive" />;
    if (s.status === 'running') return <Loader2 className="w-5 h-5 text-primary animate-spin" />;
    return <Circle className="w-5 h-5 text-muted-foreground" />;
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="Pipeline Tracker"
          guideKey="pipeline"
          description={run.name}
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <Button variant="secondary" size="sm" onClick={() => {}}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Refresh
            </Button>
          }
        >
          <div className="max-w-3xl mx-auto space-y-5">
            <Button variant="ghost" size="sm" asChild className="text-muted-foreground -ml-2">
              <Link to={`/runs/${run.id}`}><ArrowLeft className="w-3.5 h-3.5 mr-1" />Back to run</Link>
            </Button>

            {/* Overall Status */}
            <Card>
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">{run.name}</p>
                  <p className="text-xs text-muted-foreground">Started {new Date(run.createdAt).toLocaleString()}</p>
                </div>
                <Badge className={cn('text-xs capitalize', run.status === 'completed' ? 'bg-[hsl(var(--success))]/15 text-[hsl(var(--success))] border-0' : run.status === 'failed' ? 'bg-destructive/15 text-destructive border-0' : 'bg-primary/15 text-primary border-0')}>
                  {run.status}
                </Badge>
              </CardContent>
            </Card>

            {/* Pipeline Stages */}
            <div className="relative space-y-0">
              {stages.map((stage, idx) => (
                <div key={stage.id} className="relative flex gap-4">
                  {/* Vertical line */}
                  {idx < stages.length - 1 && (
                    <div className="absolute left-[19px] top-10 bottom-0 w-0.5 bg-border" />
                  )}

                  {/* Icon */}
                  <div className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center shrink-0 z-10">
                    {stageIcon(stage)}
                  </div>

                  {/* Content */}
                  <Card className={cn('flex-1 mb-4 h-full', stage.status === 'failed' && 'border-destructive/50', stage.status === 'running' && 'border-primary/50')}>
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{stage.name}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 text-pretty">{stage.description}</p>
                        </div>
                        <div className="text-right shrink-0">
                          {stage.duration && <p className="text-xs text-muted-foreground tabular-nums">{stage.duration}</p>}
                          {stage.records !== undefined && <p className="text-xs text-muted-foreground tabular-nums">{stage.records.toLocaleString()} records</p>}
                        </div>
                      </div>
                      {stage.status === 'running' && stage.progress !== undefined && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Processing…</span>
                            <span>{stage.progress}%</span>
                          </div>
                          <Progress value={stage.progress} className="h-1.5" />
                        </div>
                      )}
                      {stage.errors !== undefined && stage.errors > 0 && (
                        <div className="flex items-center gap-1.5 text-xs text-destructive">
                          <XCircle className="w-3.5 h-3.5" />
                          {stage.errors} validation error{stage.errors > 1 ? 's' : ''} detected
                        </div>
                      )}
                      {stage.status === 'failed' && (
                        <Button size="sm" variant="destructive" className="h-7 text-xs mt-1" onClick={() => toast.info('Retrying stage…')}>Retry stage</Button>
                      )}
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          </div>
        </PageShell>
      )}
    </AppLayout>
  );
}
