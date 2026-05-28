// @ts-nocheck
import { useState, useMemo } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useMultipleChartData } from '@/hooks/useChartData';
import {
  Search, Bookmark, BookmarkCheck, Download, X, Filter, RefreshCw,
  Clock, TrendingUp, BarChart3, FileText, Zap, Activity,
  User, Calendar, ChevronDown, ChevronUp, Tag, Star, StarOff,
  AlertTriangle, CheckCircle2, XCircle, Info, Database,
  ArrowRight, Trash2, Edit2, Play, Bell,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts';

import { ExportReportDialog } from '@/components/export-report-dialog';
import type { ExportColumn, ExportRow } from '@/hooks/useReportExport';

// ─── Metadata ────────────────────────────────────────────────────────────────

const ENTITY_META: Record<SearchEntityType, { label: string; textCls: string; badgeCls: string; Icon: React.ElementType }> = {
  transaction: { label: 'Transaction', textCls: 'text-primary',                       badgeCls: 'bg-primary/10 text-primary border-primary/30',                                   Icon: ArrowRight },
  break:       { label: 'Break',       textCls: 'text-[hsl(var(--warning))]',         badgeCls: 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30', Icon: AlertTriangle },
  message:     { label: 'Message',     textCls: 'text-foreground',                    badgeCls: 'bg-muted text-muted-foreground border-border',                                    Icon: FileText },
  alert:       { label: 'Alert',       textCls: 'text-destructive',                   badgeCls: 'bg-destructive/10 text-destructive border-destructive/30',                        Icon: Bell },
  account:     { label: 'Account',     textCls: 'text-[hsl(160_84%_39%)]',           badgeCls: 'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',  Icon: Database },
  run:         { label: 'Run',         textCls: 'text-[hsl(217_91%_60%)]',           badgeCls: 'bg-[hsl(217_91%_60%)]/10 text-[hsl(217_91%_60%)] border-[hsl(217_91%_60%)]/30',  Icon: Activity },
  exception:   { label: 'Exception',   textCls: 'text-[hsl(280_80%_60%)]',           badgeCls: 'bg-[hsl(280_80%_60%)]/10 text-[hsl(280_80%_60%)] border-[hsl(280_80%_60%)]/30',  Icon: Zap },
};

const STATUS_CLS: Record<string, string> = {
  matched:        'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  completed:      'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  accepted:       'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  parsed:         'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  resolved:       'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  active:         'bg-[hsl(160_84%_39%)]/10 text-[hsl(160_84%_39%)] border-[hsl(160_84%_39%)]/30',
  open:           'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  warning:        'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  pending_review: 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  ai_pending:     'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  investigating:  'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30',
  critical:       'bg-destructive/10 text-destructive border-destructive/30',
  escalated:      'bg-destructive/10 text-destructive border-destructive/30',
  unmatched:      'bg-destructive/10 text-destructive border-destructive/30',
  degraded:       'bg-destructive/10 text-destructive border-destructive/30',
};

function statusCls(s: string) {
  return STATUS_CLS[s] ?? 'bg-muted text-muted-foreground border-border';
}

function fmtAmt(currency: string, amount: number | undefined) {
  if (amount === undefined) return '—';
  return `${currency} ${amount.toLocaleString()}`;
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

const ALL_CURRENCIES   = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'SGD'];
const ALL_COUNTERPARTIES = ['MUFG', 'ECB', 'Barclays', 'DBS', 'Citi', 'JPMorgan', 'CBH', 'Internal'];
const ALL_STATUSES     = ['matched','open','pending_review','ai_pending','unmatched','critical','escalated','resolved','accepted','parsed','completed','investigating','warning','degraded','active'];
const ENTITY_TYPES     = Object.keys(ENTITY_META) as SearchEntityType[];
const TOTAL_INDEXED    = 48_412;

// ─── Result Detail Dialog ─────────────────────────────────────────────────────

function ResultDetailDialog({ result, onClose }: { result: SearchResultExtended | null; onClose: () => void }) {
  const [note, setNote] = useState(result?.notes ?? '');
  if (!result) return null;
  const em = ENTITY_META[result.entityType];
  return (
    <Dialog open={!!result} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-balance font-semibold flex items-center gap-2">
            <em.Icon className={cn('w-4 h-4 shrink-0', em.textCls)} />
            {result.ref}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-1">
          <div className="flex flex-wrap gap-2">
            <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', em.badgeCls)}>{em.label}</span>
            <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium capitalize', statusCls(result.status))}>{result.status.replace('_', ' ')}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted/40 text-muted-foreground">{result.currency}</span>
          </div>
          <p className="text-sm text-muted-foreground">{result.description}</p>
          <Separator />
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
            {[
              { l: 'Amount',      v: fmtAmt(result.currency, result.amount) },
              { l: 'Counterparty',v: result.counterparty },
              { l: 'Nostro Acct', v: result.nostroAccount },
              { l: 'Date',        v: result.date },
              { l: 'Assignee',    v: result.assignee ?? '—' },
            ].map(f => (
              <div key={f.l}>
                <p className="text-muted-foreground">{f.l}</p>
                <p className="font-medium text-foreground">{f.v}</p>
              </div>
            ))}
          </div>
          {result.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {result.tags.map(t => <span key={t} className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-[10px]">{t}</span>)}
            </div>
          )}
          <Separator />
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Notes</label>
            <Textarea value={note} onChange={e => setNote(e.target.value)} className="text-xs resize-none" rows={2} placeholder="Add a note…" />
          </div>
        </div>
        <DialogFooter className="gap-2 pt-1">
          <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
          <Button size="sm" onClick={() => { toast.success('Note saved'); onClose(); }}>Save Note</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Results Table ────────────────────────────────────────────────────────────

function ResultsTable({
  results, bookmarks, onToggleBookmark, onSelect,
}: {
  results: SearchResultExtended[];
  bookmarks: Set<string>;
  onToggleBookmark: (id: string) => void;
  onSelect: (r: SearchResultExtended) => void;
}) {
  if (results.length === 0) return null;
  return (
    <Card className="min-w-0">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[820px]">
            <thead>
              <tr className="border-b border-border bg-muted/20">
                {['Reference', 'Type', 'Currency', 'Amount', 'Counterparty', 'Date', 'Status', 'Account', ''].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {results.map(r => {
                const em = ENTITY_META[r.entityType];
                return (
                  <tr key={r.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors cursor-pointer" onClick={() => onSelect(r)}>
                    <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap text-[11px]">{r.ref}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', em.badgeCls)}>{em.label}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-1.5 py-0.5 rounded border border-border bg-muted/30 text-muted-foreground text-[10px]">{r.currency}</span>
                    </td>
                    <td className="px-4 py-3 tabular-nums whitespace-nowrap">{fmtAmt(r.currency, r.amount)}</td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium">{r.counterparty}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{r.date}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium capitalize', statusCls(r.status))}>{r.status.replace('_', ' ')}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground font-mono text-[10px]">{r.nostroAccount}</td>
                    <td className="px-4 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                      <button type="button" className="text-muted-foreground hover:text-primary transition-colors"
                        onClick={() => onToggleBookmark(r.id)}>
                        {bookmarks.has(r.id)
                          ? <BookmarkCheck className="w-3.5 h-3.5 text-primary" />
                          : <Bookmark className="w-3.5 h-3.5" />}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Search Bar (shared) ──────────────────────────────────────────────────────

interface SearchBarProps {
  query: string; setQuery: (v: string) => void;
  entity: string; setEntity: (v: string) => void;
  currency: string; setCurrency: (v: string) => void;
  counterparty: string; setCounterparty: (v: string) => void;
  statusFilter: string; setStatusFilter: (v: string) => void;
  amountMin: string; setAmountMin: (v: string) => void;
  amountMax: string; setAmountMax: (v: string) => void;
  dateFrom: string; setDateFrom: (v: string) => void;
  dateTo: string; setDateTo: (v: string) => void;
  searching: boolean;
  onSearch: () => void;
  onClear: () => void;
}

function SearchBar(p: SearchBarProps) {
  const [open, setOpen] = useState(false);
  const hasFilters = p.entity !== 'all' || p.currency !== 'all' || p.counterparty !== 'all' || p.statusFilter !== 'all' || p.amountMin || p.amountMax || p.dateFrom || p.dateTo;
  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search references, counterparties, amounts, tags…"
              value={p.query} onChange={e => p.setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && p.onSearch()}
              className="pl-9 h-10" />
          </div>
          <Button variant={open ? 'default' : 'secondary'} size="sm"
            className={cn('h-10 shrink-0', hasFilters && 'ring-2 ring-primary ring-offset-1')}
            onClick={() => setOpen(o => !o)}>
            <Filter className="w-4 h-4 mr-1.5" />Filters{hasFilters ? ' ●' : ''}
          </Button>
          <Button size="sm" className="h-10 shrink-0" disabled={p.searching} onClick={p.onSearch}>
            {p.searching
              ? <><RefreshCw className="w-4 h-4 mr-1.5 animate-spin" />Searching…</>
              : <><Search className="w-4 h-4 mr-1.5" />Search</>}
          </Button>
        </div>
        {open && (
          <div className="pt-2 border-t border-border/50 space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Select value={p.entity} onValueChange={p.setEntity}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Entity Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Entities</SelectItem>
                  {ENTITY_TYPES.map(t => <SelectItem key={t} value={t}>{ENTITY_META[t].label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={p.currency} onValueChange={p.setCurrency}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Currency" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Currencies</SelectItem>
                  {ALL_CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={p.counterparty} onValueChange={p.setCounterparty}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Counterparty" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Counterparties</SelectItem>
                  {ALL_COUNTERPARTIES.map(cp => <SelectItem key={cp} value={cp}>{cp}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={p.statusFilter} onValueChange={p.setStatusFilter}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {ALL_STATUSES.map(s => <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Input placeholder="Min amount" value={p.amountMin} onChange={e => p.setAmountMin(e.target.value)} className="h-9 w-32" type="number" />
              <span className="text-xs text-muted-foreground">—</span>
              <Input placeholder="Max amount" value={p.amountMax} onChange={e => p.setAmountMax(e.target.value)} className="h-9 w-32" type="number" />
              <Input type="date" value={p.dateFrom} onChange={e => p.setDateFrom(e.target.value)} className="h-9 w-40" />
              <span className="text-xs text-muted-foreground">to</span>
              <Input type="date" value={p.dateTo} onChange={e => p.setDateTo(e.target.value)} className="h-9 w-40" />
              {hasFilters && (
                <Button variant="ghost" size="sm" className="h-9 text-xs text-muted-foreground" onClick={p.onClear}>
                  <X className="w-3.5 h-3.5 mr-1" />Clear
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NostroSearchPage() {
  const { data: charts } = useMultipleChartData([
    'nostro_search_results_extended','nostro_search_history_log',
    'nostro_search_volume_by_day_7d','nostro_search_results_by_entity',
  ]);
  const mockSearchResultsExtended = (charts?.nostro_search_results_extended   ?? []) as any[];
  const searchHistoryLog           = (charts?.nostro_search_history_log         ?? []) as any[];
  const searchVolumeByDay7d        = (charts?.nostro_search_volume_by_day_7d    ?? []) as any[];
  const searchResultsByEntity      = (charts?.nostro_search_results_by_entity   ?? []) as any[];
  const [exportOpen, setExportOpen] = useState(false);

  const [tab, setTab]               = useState('search');
  const [query, setQuery]           = useState('');
  const [entity, setEntity]         = useState('all');
  const [currency, setCurrency]     = useState('all');
  const [counterparty, setCp]       = useState('all');
  const [statusFilter, setStatus]   = useState('all');
  const [amountMin, setAmountMin]   = useState('');
  const [amountMax, setAmountMax]   = useState('');
  const [dateFrom, setDateFrom]     = useState('');
  const [dateTo, setDateTo]         = useState('');
  const [searched, setSearched]     = useState(false);
  const [searching, setSearching]   = useState(false);
  const [bookmarks, setBookmarks]   = useState<Set<string>>(new Set(['sr-002', 'sr-005']));
  const [selectedResult, setSelectedResult] = useState<SearchResultExtended | null>(null);
  const [expandedHistory, setExpandedHistory] = useState<string | null>(null);
  const [savedList, setSavedList]   = useState(savedSearchesExtended);

  // ── Search logic ─────────────────────────────────────────────────────────
  const runSearch = async () => {
    setSearching(true);
    await new Promise(r => setTimeout(r, 500));
    setSearching(false);
    setSearched(true);
    setTab('search');
  };

  const clearAll = () => {
    setQuery(''); setEntity('all'); setCurrency('all'); setCp('all');
    setStatus('all'); setAmountMin(''); setAmountMax('');
    setDateFrom(''); setDateTo(''); setSearched(false);
  };

  const filtered = useMemo(() => {
    if (!searched) return [];
    return mockSearchResultsExtended.filter(r => {
      const mq  = !query       || r.ref.toLowerCase().includes(query.toLowerCase())
                               || r.counterparty.toLowerCase().includes(query.toLowerCase())
                               || r.description.toLowerCase().includes(query.toLowerCase())
                               || r.tags.some(t => t.toLowerCase().includes(query.toLowerCase()));
      const me  = entity       === 'all' || r.entityType   === entity;
      const mc  = currency     === 'all' || r.currency     === currency;
      const mcp = counterparty === 'all' || r.counterparty === counterparty;
      const ms  = statusFilter === 'all' || r.status       === statusFilter;
      const ma1 = !amountMin   || (r.amount !== undefined && r.amount >= parseFloat(amountMin));
      const ma2 = !amountMax   || (r.amount !== undefined && r.amount <= parseFloat(amountMax));
      return mq && me && mc && mcp && ms && ma1 && ma2;
    });
  }, [searched, query, entity, currency, counterparty, statusFilter, amountMin, amountMax]);

  // ── KPI derivations ──────────────────────────────────────────────────────
  const totalSearchesToday = searchHistoryLog.filter(h => h.timestamp.startsWith('2026-05-23')).length;
  const avgMs = Math.round(searchHistoryLog.reduce((s, h) => s + h.durationMs, 0) / searchHistoryLog.length);
  const activeSaved = savedList.length;
  const bookmarkedResults = bookmarks.size;

  const toggleBookmark = (id: string) => {
    setBookmarks(b => { const n = new Set(b); n.has(id) ? n.delete(id) : n.add(id); return n; });
    toast.success(bookmarks.has(id) ? 'Bookmark removed' : 'Result bookmarked');
  };

  const applySaved = (ss: SavedSearchItem) => {
    setQuery(ss.query);
    setEntity(ss.entityType !== 'all' ? ss.entityType : 'all');
    setCurrency(ss.currency);
    setCp(ss.counterparty);
    setStatus(ss.statusFilter);
    setSearched(true);
    setTab('search');
    toast.info(`Applied: "${ss.name}"`);
  };

  const deleteSaved = (id: string) => {
    setSavedList(l => l.filter(s => s.id !== id));
    toast.success('Saved search deleted');
  };

  const togglePin = (id: string) => {
    setSavedList(l => l.map(s => s.id === id ? { ...s, pinned: !s.pinned } : s));
  };

  // ── Bookmarked results ───────────────────────────────────────────────────
  const bookmarkedList = mockSearchResultsExtended.filter(r => bookmarks.has(r.id));

  const searchBarProps: SearchBarProps = {
    query, setQuery, entity, setEntity, currency, setCurrency,
    counterparty, setCounterparty: setCp, statusFilter, setStatusFilter: setStatus,
    amountMin, setAmountMin, amountMax, setAmountMax,
    dateFrom, setDateFrom, dateTo, setDateTo,
    searching, onSearch: runSearch, onClear: clearAll,
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <>
          <PageShell
            title="Global Search"
          guideKey="nostro_search"
            description="Cross-entity full-text search across transactions, breaks, messages, alerts, accounts and runs"
            onMobileMenuOpen={onMobileMenuOpen}
            action={
              <Button variant="secondary" size="sm" onClick={() => setExportOpen(true)}>
                <Download className="w-4 h-4 mr-1.5" />Export
              </Button>
            }
          >
            <div className="space-y-5">

              {/* ── KPI Cards ──────────────────────────────────────────── */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {[
                  { label: 'Indexed Records',   value: TOTAL_INDEXED.toLocaleString(), icon: Database,    cls: 'text-primary',                sub: 'all entity types' },
                  { label: 'Searches Today',    value: totalSearchesToday,             icon: Search,      cls: 'text-foreground',             sub: `by ${new Set(searchHistoryLog.map(h=>h.user)).size} users` },
                  { label: 'Avg Response',      value: `${avgMs}ms`,                  icon: Zap,         cls: avgMs < 150 ? 'text-[hsl(160_84%_39%)]' : 'text-[hsl(var(--warning))]', sub: '30-search avg' },
                  { label: 'Saved Searches',    value: activeSaved,                   icon: Bookmark,    cls: 'text-[hsl(217_91%_60%)]',     sub: `${savedList.filter(s=>s.scheduled).length} scheduled` },
                  { label: 'Bookmarked',        value: bookmarkedResults,             icon: BookmarkCheck,cls: 'text-[hsl(var(--warning))]', sub: 'results pinned' },
                  { label: 'Entity Coverage',   value: '7',                           icon: BarChart3,   cls: 'text-[hsl(160_84%_39%)]',     sub: 'types indexed' },
                ].map(k => (
                  <Card key={k.label} className="h-full">
                    <CardContent className="p-4 flex flex-col gap-1.5">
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
                  <TabsTrigger value="search">Search</TabsTrigger>
                  <TabsTrigger value="results">
                    Results {searched && filtered.length > 0 && <span className="ml-1.5 text-[10px] bg-primary/20 text-primary rounded-full px-1.5 py-0.5">{filtered.length}</span>}
                  </TabsTrigger>
                  <TabsTrigger value="analytics">Analytics</TabsTrigger>
                  <TabsTrigger value="saved">Saved Searches</TabsTrigger>
                  <TabsTrigger value="history">History</TabsTrigger>
                  <TabsTrigger value="bookmarks">
                    Bookmarks {bookmarkedResults > 0 && <span className="ml-1.5 text-[10px] bg-[hsl(var(--warning))]/20 text-[hsl(var(--warning))] rounded-full px-1.5 py-0.5">{bookmarkedResults}</span>}
                  </TabsTrigger>
                </TabsList>

                {/* ═════════════════════════════════════════════════════════
                    TAB 1 — SEARCH
                ═════════════════════════════════════════════════════════ */}
                <TabsContent value="search" className="mt-5 space-y-5">
                  <SearchBar {...searchBarProps} />

                  {/* Saved quick-access before first search */}
                  {!searched && (
                    <div className="space-y-3">
                      <p className="text-sm font-semibold text-muted-foreground">Pinned Searches</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {savedList.filter(s => s.pinned).map(ss => {
                          const em = ss.entityType !== 'all' ? ENTITY_META[ss.entityType as SearchEntityType] : null;
                          return (
                            <Card key={ss.id} className="cursor-pointer hover:border-primary/50 transition-colors"
                              onClick={() => applySaved(ss)}>
                              <CardContent className="p-4 flex items-start gap-3">
                                <Star className="w-4 h-4 text-[hsl(var(--warning))] mt-0.5 shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="text-sm font-semibold">{ss.name}</p>
                                    {em && <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', em.badgeCls)}>{em.label}</span>}
                                    {ss.scheduled && <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-primary/30 bg-primary/10 text-primary font-medium">Scheduled</span>}
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-0.5">
                                    {ss.query ? `"${ss.query}"` : 'Filter-only'} · {ss.lastCount} results · {fmtTime(ss.lastRunAt)}
                                  </p>
                                </div>
                                <Button variant="ghost" size="sm" className="h-7 text-xs shrink-0"
                                  onClick={e => { e.stopPropagation(); applySaved(ss); }}>
                                  <Play className="w-3 h-3 mr-1" />Run
                                </Button>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>

                      {/* Recent searches */}
                      <p className="text-sm font-semibold text-muted-foreground pt-2">Recent Searches</p>
                      <div className="flex flex-wrap gap-2">
                        {searchHistoryLog.slice(0, 8).map(h => (
                          <button key={h.id} type="button"
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-muted/30 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors"
                            onClick={() => { setQuery(h.query); runSearch(); }}>
                            <Clock className="w-3 h-3" />{h.query}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Inline result preview after search */}
                  {searched && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <p className="text-sm font-semibold">
                          {filtered.length} result{filtered.length !== 1 ? 's' : ''}
                          {query && <span className="text-muted-foreground font-normal"> for "{query}"</span>}
                        </p>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => toast.success('Search saved')}>
                            <Bookmark className="w-3.5 h-3.5 mr-1" />Save
                          </Button>
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={clearAll}>
                            <X className="w-3.5 h-3.5 mr-1" />Clear
                          </Button>
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => setTab('results')}>
                            View All <ArrowRight className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </div>
                      </div>
                      {filtered.length > 0
                        ? <ResultsTable results={filtered.slice(0, 8)} bookmarks={bookmarks} onToggleBookmark={toggleBookmark} onSelect={setSelectedResult} />
                        : (
                          <Card><CardContent className="p-12 text-center">
                            <Search className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                            <p className="text-sm text-muted-foreground">No results match your criteria</p>
                            <Button variant="secondary" size="sm" className="mt-3" onClick={clearAll}>Clear Filters</Button>
                          </CardContent></Card>
                        )}
                    </div>
                  )}
                </TabsContent>

                {/* ═════════════════════════════════════════════════════════
                    TAB 2 — RESULTS
                ═════════════════════════════════════════════════════════ */}
                <TabsContent value="results" className="mt-5 space-y-4">
                  <SearchBar {...searchBarProps} />
                  {searched ? (
                    <>
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <p className="text-sm font-semibold">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</p>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => setExportOpen(true)}>
                            <Download className="w-3.5 h-3.5 mr-1" />Export CSV
                          </Button>
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => toast.success('Search saved')}>
                            <Bookmark className="w-3.5 h-3.5 mr-1" />Save Search
                          </Button>
                        </div>
                      </div>
                      {filtered.length > 0
                        ? <ResultsTable results={filtered} bookmarks={bookmarks} onToggleBookmark={toggleBookmark} onSelect={setSelectedResult} />
                        : (
                          <Card><CardContent className="p-12 text-center">
                            <Search className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                            <p className="text-sm text-muted-foreground">No results match your criteria</p>
                            <Button variant="secondary" size="sm" className="mt-3" onClick={clearAll}>Clear Filters</Button>
                          </CardContent></Card>
                        )}
                    </>
                  ) : (
                    <Card><CardContent className="p-12 text-center">
                      <Search className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                      <p className="text-sm font-semibold">Run a search to see results</p>
                      <p className="text-xs text-muted-foreground mt-1">Use the search bar above or apply a saved search</p>
                    </CardContent></Card>
                  )}
                </TabsContent>

                {/* ═════════════════════════════════════════════════════════
                    TAB 3 — ANALYTICS
                ═════════════════════════════════════════════════════════ */}
                <TabsContent value="analytics" className="mt-5 space-y-5">
                  {/* Volume trend */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance">Search Volume — Last 7 Days</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="w-full min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height={240}>
                          <LineChart data={searchVolumeByDay7d} margin={{ top: 4, right: 12, left: -4, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis yAxisId="left"  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={v => `${v}ms`} />
                            <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                            <Line yAxisId="left"  type="monotone" dataKey="searches" name="Searches"    stroke="hsl(var(--primary))"    strokeWidth={2} dot={false} />
                            <Line yAxisId="left"  type="monotone" dataKey="results"  name="Total Results" stroke="hsl(160 84% 39%)"       strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
                            <Line yAxisId="right" type="monotone" dataKey="avgMs"    name="Avg Time (ms)" stroke="hsl(var(--warning))"    strokeWidth={1.5} dot={false} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Result type distribution */}
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-balance">Indexed Records by Entity Type</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="w-full min-w-0 overflow-hidden">
                          <ResponsiveContainer width="100%" height={220}>
                            <PieChart>
                              <Pie data={searchResultsByEntity} dataKey="count" nameKey="entity" cx="50%" cy="50%" outerRadius={80} label={({ entity, percent }) => `${entity} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                                {searchResultsByEntity.map((e, i) => <Cell key={i} fill={e.fill} />)}
                              </Pie>
                              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="flex flex-wrap gap-2 justify-center mt-2">
                          {searchResultsByEntity.map(e => (
                            <div key={e.entity} className="flex items-center gap-1 text-[10px] text-muted-foreground">
                              <div className="w-2.5 h-2.5 rounded-sm" style={{ background: e.fill }} />
                              {e.entity}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Top search terms */}
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-balance">Top Search Terms (Last 7 Days)</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="w-full min-w-0 overflow-hidden">
                          <ResponsiveContainer width="100%" height={220}>
                            <BarChart data={searchTopTerms} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                              <XAxis type="number" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                              <YAxis type="category" dataKey="term" width={80} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 11 }} />
                              <Bar dataKey="count" name="Searches" fill="hsl(var(--primary))" fillOpacity={0.8} radius={[0, 3, 3, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Per-user search stats */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-balance">Search Activity by User</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[560px]">
                          <thead>
                            <tr className="border-b border-border bg-muted/20">
                              {['User', 'Searches', 'Avg Results', 'Avg Response', 'Last Active'].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {Array.from(
                              searchHistoryLog.reduce((acc, h) => {
                                const u = acc.get(h.user) ?? { searches: 0, results: 0, ms: 0, last: '' };
                                acc.set(h.user, { searches: u.searches + 1, results: u.results + h.resultCount, ms: u.ms + h.durationMs, last: h.timestamp > u.last ? h.timestamp : u.last });
                                return acc;
                              }, new Map<string, { searches: number; results: number; ms: number; last: string }>()),
                            ).sort((a, b) => b[1].searches - a[1].searches).map(([user, s]) => (
                              <tr key={user} className="border-b border-border/50 hover:bg-muted/10">
                                <td className="px-4 py-3 font-medium whitespace-nowrap flex items-center gap-2">
                                  <User className="w-3.5 h-3.5 text-muted-foreground" />{user}
                                </td>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap">{s.searches}</td>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap">{(s.results / s.searches).toFixed(1)}</td>
                                <td className="px-4 py-3 tabular-nums whitespace-nowrap">{Math.round(s.ms / s.searches)}ms</td>
                                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{fmtTime(s.last)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ═════════════════════════════════════════════════════════
                    TAB 4 — SAVED SEARCHES
                ═════════════════════════════════════════════════════════ */}
                <TabsContent value="saved" className="mt-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">{savedList.length} saved searches · {savedList.filter(s => s.scheduled).length} scheduled</p>
                    <Button size="sm" onClick={() => toast.info('New saved search dialog coming soon')}>
                      <Bookmark className="w-4 h-4 mr-1.5" />New Saved Search
                    </Button>
                  </div>
                  <Card className="min-w-0">
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[800px]">
                          <thead>
                            <tr className="border-b border-border bg-muted/20">
                              {['Name', 'Entity', 'Currency', 'Query', 'Owner', 'Last Run', 'Results', 'Schedule', ''].map(h => (
                                <th key={h} className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px] whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {[...savedList].sort((a, b) => Number(b.pinned) - Number(a.pinned)).map(ss => {
                              const em = ss.entityType !== 'all' ? ENTITY_META[ss.entityType as SearchEntityType] : null;
                              return (
                                <tr key={ss.id} className="border-b border-border/50 hover:bg-muted/10">
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                      {ss.pinned && <Star className="w-3 h-3 text-[hsl(var(--warning))] shrink-0" />}
                                      <span className="font-medium max-w-[140px] truncate">{ss.name}</span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    {em
                                      ? <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', em.badgeCls)}>{em.label}</span>
                                      : <span className="text-muted-foreground text-[10px]">All</span>}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{ss.currency === 'all' ? '—' : ss.currency}</td>
                                  <td className="px-4 py-3 whitespace-nowrap font-mono text-[10px]">{ss.query || '—'}</td>
                                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{ss.owner}</td>
                                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{fmtTime(ss.lastRunAt)}</td>
                                  <td className="px-4 py-3 tabular-nums whitespace-nowrap font-medium">{ss.lastCount}</td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    {ss.scheduled
                                      ? <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-primary/30 bg-primary/10 text-primary font-medium">{ss.scheduleFreq}</span>
                                      : <span className="text-[10px] text-muted-foreground">Manual</span>}
                                  </td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <div className="flex items-center gap-1">
                                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground" title="Run" onClick={() => applySaved(ss)}>
                                        <Play className="w-3.5 h-3.5" />
                                      </Button>
                                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-[hsl(var(--warning))]" title={ss.pinned ? 'Unpin' : 'Pin'} onClick={() => togglePin(ss.id)}>
                                        {ss.pinned ? <StarOff className="w-3.5 h-3.5" /> : <Star className="w-3.5 h-3.5" />}
                                      </Button>
                                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" title="Delete" onClick={() => deleteSaved(ss.id)}>
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </Button>
                                    </div>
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

                {/* ═════════════════════════════════════════════════════════
                    TAB 5 — HISTORY
                ═════════════════════════════════════════════════════════ */}
                <TabsContent value="history" className="mt-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">{searchHistoryLog.length} recent searches</p>
                    <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => toast.info('Search history cleared')}>
                      <Trash2 className="w-3.5 h-3.5 mr-1" />Clear History
                    </Button>
                  </div>
                  <Card>
                    <CardContent className="divide-y divide-border p-0">
                      {[...searchHistoryLog].sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map(h => {
                        const em = h.entityType !== 'all' ? ENTITY_META[h.entityType as SearchEntityType] : null;
                        const isExp = expandedHistory === h.id;
                        return (
                          <div key={h.id} className="px-4 py-3 hover:bg-muted/10 transition-colors">
                            <div className="flex items-center gap-3 cursor-pointer" onClick={() => setExpandedHistory(isExp ? null : h.id)}>
                              <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-mono font-medium">"{h.query}"</span>
                                  {em && <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium', em.badgeCls)}>{em.label}</span>}
                                  {h.currency !== 'all' && <span className="text-[10px] px-1.5 py-0.5 rounded border border-border bg-muted/30 text-muted-foreground">{h.currency}</span>}
                                </div>
                                <div className="flex items-center gap-3 mt-0.5 text-[10px] text-muted-foreground">
                                  <span className="flex items-center gap-1"><User className="w-3 h-3" />{h.user}</span>
                                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{fmtTime(h.timestamp)}</span>
                                  <span className="flex items-center gap-1"><Zap className="w-3 h-3" />{h.durationMs}ms</span>
                                  <span className={cn('font-medium', h.resultCount === 0 ? 'text-destructive' : 'text-foreground')}>{h.resultCount} result{h.resultCount !== 1 ? 's' : ''}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground hover:text-foreground"
                                  onClick={e => { e.stopPropagation(); setQuery(h.query); runSearch(); }}>
                                  <Play className="w-3 h-3 mr-1" />Rerun
                                </Button>
                                {isExp ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
                              </div>
                            </div>
                            {isExp && (
                              <div className="mt-2 ml-6 p-3 rounded-md bg-muted/20 border border-border/50 text-xs text-muted-foreground space-y-1">
                                <p>Entity: <strong className="text-foreground capitalize">{h.entityType.replace('_', ' ')}</strong></p>
                                <p>Currency: <strong className="text-foreground">{h.currency}</strong></p>
                                <p>Results: <strong className="text-foreground">{h.resultCount}</strong></p>
                                <p>Duration: <strong className="text-foreground">{h.durationMs}ms</strong></p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ═════════════════════════════════════════════════════════
                    TAB 6 — BOOKMARKS
                ═════════════════════════════════════════════════════════ */}
                <TabsContent value="bookmarks" className="mt-5 space-y-4">
                  {bookmarkedList.length > 0 ? (
                    <>
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-muted-foreground">{bookmarkedList.length} bookmarked result{bookmarkedList.length !== 1 ? 's' : ''}</p>
                        <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => setExportOpen(true)}>
                          <Download className="w-3.5 h-3.5 mr-1" />Export
                        </Button>
                      </div>

                      {/* Group by entity type */}
                      {ENTITY_TYPES.map(et => {
                        const grouped = bookmarkedList.filter(r => r.entityType === et);
                        if (grouped.length === 0) return null;
                        const em = ENTITY_META[et];
                        return (
                          <div key={et} className="space-y-2">
                            <div className="flex items-center gap-2">
                              <em.Icon className={cn('w-3.5 h-3.5', em.textCls)} />
                              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{em.label}s ({grouped.length})</span>
                            </div>
                            <div className="space-y-2">
                              {grouped.map(r => (
                                <Card key={r.id} className="hover:border-primary/40 transition-colors cursor-pointer" onClick={() => setSelectedResult(r)}>
                                  <CardContent className="p-4">
                                    <div className="flex items-start gap-3">
                                      <BookmarkCheck className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="text-sm font-mono font-semibold">{r.ref}</span>
                                          <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border font-medium capitalize', statusCls(r.status))}>{r.status.replace('_', ' ')}</span>
                                          {r.amount !== undefined && <span className="text-xs text-muted-foreground">{fmtAmt(r.currency, r.amount)}</span>}
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{r.description}</p>
                                        <div className="flex flex-wrap gap-1 mt-1.5">
                                          {r.tags.slice(0, 4).map(t => <span key={t} className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-[10px]">{t}</span>)}
                                        </div>
                                      </div>
                                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive shrink-0"
                                        onClick={e => { e.stopPropagation(); toggleBookmark(r.id); }}>
                                        <X className="w-3.5 h-3.5" />
                                      </Button>
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </>
                  ) : (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <Bookmark className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm font-semibold">No bookmarks yet</p>
                        <p className="text-xs text-muted-foreground mt-1">Bookmark results from the Search or Results tab</p>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

              </Tabs>
            </div>
          </PageShell>

          <ResultDetailDialog result={selectedResult} onClose={() => setSelectedResult(null)} />
          <ExportReportDialog
            open={exportOpen}
            onOpenChange={setExportOpen}
            reportName="Global Search Results"
            description="Search results export"
            columns={[] as ExportColumn[]}
            rows={[] as ExportRow[]}
          />
        </>
      )}

    </AppLayout>
  );
}

