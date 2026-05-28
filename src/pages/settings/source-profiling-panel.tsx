import { useState } from 'react';
import { toast } from 'sonner';
import {
  Play, RefreshCw, CheckCircle2, XCircle, AlertTriangle, ChevronRight,
  Database, Eye, BarChart3, Clock, Hash,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { SourceProfile, ProfileColumn } from '@/types/types';

// ─── Data type badge ──────────────────────────────────────────────────────────

const TYPE_COLORS: Record<string, string> = {
  string:  'text-blue-400 bg-blue-400/10',
  number:  'text-emerald-400 bg-emerald-400/10',
  date:    'text-purple-400 bg-purple-400/10',
  boolean: 'text-amber-400 bg-amber-400/10',
  unknown: 'text-muted-foreground bg-muted',
};

function NullBar({ pct }: { pct: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
        <div
          className={cn('h-full rounded-full', pct > 20 ? 'bg-destructive/60' : pct > 5 ? 'bg-amber-400/60' : 'bg-emerald-400/60')}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
      <span className={cn('text-[10px] w-8 text-right shrink-0', pct > 20 ? 'text-destructive' : pct > 5 ? 'text-amber-400' : 'text-muted-foreground')}>{pct}%</span>
    </div>
  );
}

function ColumnRow({ col }: { col: ProfileColumn }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <tr
        className="border-b border-border/50 hover:bg-muted/20 cursor-pointer"
        onClick={() => setExpanded(e => !e)}
      >
        <td className="py-2 px-3">
          <div className="flex items-center gap-1.5">
            <ChevronRight className={cn('w-3 h-3 text-muted-foreground transition-transform shrink-0', expanded && 'rotate-90')} />
            <span className="font-mono text-xs text-foreground">{col.name}</span>
          </div>
        </td>
        <td className="py-2 px-3 whitespace-nowrap">
          <Badge variant="outline" className={cn('text-[10px] border-0 font-normal', TYPE_COLORS[col.dataType])}>{col.dataType}</Badge>
        </td>
        <td className="py-2 px-3 w-36"><NullBar pct={col.nullPct} /></td>
        <td className="py-2 px-3 whitespace-nowrap text-xs text-muted-foreground text-right">{col.uniquePct}%</td>
        <td className="py-2 px-3 whitespace-nowrap text-[11px] font-mono text-muted-foreground hidden md:table-cell">{col.minValue || '—'}</td>
        <td className="py-2 px-3 whitespace-nowrap text-[11px] font-mono text-muted-foreground hidden md:table-cell">{col.maxValue || '—'}</td>
      </tr>
      {expanded && (
        <tr className="bg-muted/10">
          <td colSpan={6} className="px-3 py-2.5">
            <div className="pl-5">
              <p className="text-[10px] text-muted-foreground mb-1.5 uppercase tracking-wide font-medium">Sample Values</p>
              <div className="flex flex-wrap gap-1.5">
                {col.sampleValues.length > 0 ? col.sampleValues.map((v, i) => (
                  <Badge key={i} variant="outline" className="text-[11px] font-mono font-normal">{v}</Badge>
                )) : <span className="text-[11px] text-muted-foreground">—</span>}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

interface Props {
  profile: SourceProfile;
}

export function SourceProfilingPanel({ profile }: Props) {
  const [running, setRunning] = useState(false);
  const [sampleRows] = useState(() => generateSampleRows(profile));

  const handleRunProfile = () => {
    setRunning(true);
    setTimeout(() => {
      setRunning(false);
      toast.success(`Profile completed — ${profile.lastRowCount?.toLocaleString() ?? 0} rows analyzed`);
    }, 2800);
  };

  const schema = profile.currentSchema;
  const drift = profile.drift;
  const history = profile.profileHistory ?? [];

  return (
    <div className="p-5 space-y-5">
      {/* Run profile button */}
      <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border">
        <div>
          <p className="text-sm font-medium text-foreground">Run Profile</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {profile.lastProfiledAt
              ? `Last run ${new Date(profile.lastProfiledAt).toLocaleString()}`
              : 'No profile run yet'}
          </p>
        </div>
        <Button size="sm" className="h-8 text-xs" onClick={handleRunProfile} disabled={running}>
          {running
            ? <><RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />Profiling…</>
            : <><Play className="w-3.5 h-3.5 mr-1.5" />Run Profile</>}
        </Button>
      </div>

      <Tabs defaultValue="schema">
        <TabsList className="w-full h-8 text-xs">
          <TabsTrigger value="schema" className="flex-1 text-xs h-7">Schema</TabsTrigger>
          <TabsTrigger value="preview" className="flex-1 text-xs h-7">Preview</TabsTrigger>
          <TabsTrigger value="drift" className="flex-1 text-xs h-7">
            Drift
            {drift?.hasDrift && <span className="ml-1 w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" />}
          </TabsTrigger>
          <TabsTrigger value="history" className="flex-1 text-xs h-7">History</TabsTrigger>
        </TabsList>

        {/* Schema tab */}
        <TabsContent value="schema" className="mt-4">
          {!schema ? (
            <Empty icon={Database} message="No schema snapshot" sub="Run a profile to detect columns and statistics" />
          ) : (
            <>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><BarChart3 className="w-3.5 h-3.5" />{schema.rowCount.toLocaleString()} rows</span>
                  <span className="flex items-center gap-1"><Hash className="w-3.5 h-3.5" />{schema.schemaHash}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{new Date(schema.capturedAt).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      {['Column', 'Type', 'Null %', 'Unique %', 'Min', 'Max'].map(h => (
                        <th key={h} className="text-left py-2 px-3 text-[10px] font-semibold uppercase text-muted-foreground tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {schema.columns.map(col => <ColumnRow key={col.name} col={col} />)}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </TabsContent>

        {/* Preview tab */}
        <TabsContent value="preview" className="mt-4">
          {sampleRows.length === 0 ? (
            <Empty icon={Eye} message="No preview data" sub="Run a profile to load a sample" />
          ) : (
            <>
              <p className="text-xs text-muted-foreground mb-2">First {sampleRows.length} rows (sample)</p>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-xs whitespace-nowrap">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      {Object.keys(sampleRows[0]).map(h => (
                        <th key={h} className="text-left py-2 px-3 text-[10px] font-semibold uppercase text-muted-foreground tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sampleRows.map((row, i) => (
                      <tr key={i} className="border-b border-border/50 hover:bg-muted/20">
                        {Object.values(row).map((v, j) => (
                          <td key={j} className="py-1.5 px-3 font-mono text-[11px] text-muted-foreground max-w-[140px] truncate">{String(v)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </TabsContent>

        {/* Drift tab */}
        <TabsContent value="drift" className="mt-4">
          {!drift ? (
            <Empty icon={AlertTriangle} message="No drift data" sub="Run a profile to detect schema changes" />
          ) : !drift.hasDrift ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mb-2" />
              <p className="text-sm font-medium text-foreground">No schema drift</p>
              <p className="text-xs text-muted-foreground mt-1">Schema matches last snapshot from {new Date(drift.checkedAt).toLocaleDateString()}</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-3 bg-amber-400/10 border border-amber-400/30 rounded-lg">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-foreground">Schema drift detected</p>
                  <p className="text-[11px] text-muted-foreground">{drift.changes.filter(c => c.change !== 'unchanged').length} column(s) changed since {drift.previous?.capturedAt ? new Date(drift.previous.capturedAt).toLocaleDateString() : 'last snapshot'}</p>
                </div>
              </div>

              {/* Side-by-side */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase mb-2">Previous Schema</p>
                  <div className="space-y-1">
                    {drift.changes.map(c => (
                      <div key={c.name} className={cn('flex items-center gap-2 px-2.5 py-1.5 rounded text-[11px]', c.change === 'removed' ? 'bg-destructive/10 text-destructive line-through' : c.change === 'type_changed' ? 'bg-amber-400/10 text-amber-400' : 'text-muted-foreground')}>
                        <span className="font-mono">{c.name}</span>
                        {c.oldType && <span className="text-[10px] opacity-60">{c.oldType}</span>}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase mb-2">Current Schema</p>
                  <div className="space-y-1">
                    {drift.changes.map(c => (
                      <div key={c.name} className={cn('flex items-center gap-2 px-2.5 py-1.5 rounded text-[11px]', c.change === 'added' ? 'bg-emerald-400/10 text-emerald-400' : c.change === 'type_changed' ? 'bg-amber-400/10 text-amber-400' : c.change === 'removed' ? 'opacity-0' : 'text-muted-foreground')}>
                        <span className="font-mono">{c.name}</span>
                        {c.newType && <span className="text-[10px] opacity-60">{c.newType}</span>}
                        {c.change === 'added' && <Badge className="text-[9px] h-3.5 bg-emerald-400/20 text-emerald-400 ml-auto">NEW</Badge>}
                        {c.change === 'type_changed' && <Badge className="text-[9px] h-3.5 bg-amber-400/20 text-amber-400 ml-auto">CHANGED</Badge>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        {/* History tab */}
        <TabsContent value="history" className="mt-4">
          {history.length === 0 ? (
            <Empty icon={Clock} message="No profile history" sub="History will appear after first profile run" />
          ) : (
            <div className="space-y-2">
              {history.map((run, i) => (
                <div key={run.id} className={cn('flex items-center gap-3 p-3 rounded-lg border', i === 0 ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/10')}>
                  {run.status === 'success'
                    ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    : <XCircle className="w-4 h-4 text-destructive shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-foreground">{new Date(run.profiledAt).toLocaleString()}</span>
                      {i === 0 && <Badge className="text-[9px] h-3.5 bg-primary/20 text-primary">Latest</Badge>}
                    </div>
                    {run.errorMessage
                      ? <p className="text-[11px] text-destructive mt-0.5">{run.errorMessage}</p>
                      : <p className="text-[11px] text-muted-foreground mt-0.5">{run.rowCount.toLocaleString()} rows · {(run.duration / 1000).toFixed(1)}s · {run.schemaHash}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Empty({ icon: Icon, message, sub }: { icon: React.ComponentType<{ className?: string }>; message: string; sub: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <Icon className="w-8 h-8 text-muted-foreground mb-2" />
      <p className="text-sm font-medium text-foreground">{message}</p>
      <p className="text-xs text-muted-foreground mt-1">{sub}</p>
    </div>
  );
}

// ─── Generate sample preview rows from schema ─────────────────────────────────

function generateSampleRows(profile: SourceProfile): Record<string, string>[] {
  const cols = profile.currentSchema?.columns;
  if (!cols || cols.length === 0) return [];
  return Array.from({ length: 8 }, (_, i) =>
    Object.fromEntries(cols.map(c => [c.name, c.sampleValues[i % c.sampleValues.length] ?? c.minValue ?? '—']))
  );
}
