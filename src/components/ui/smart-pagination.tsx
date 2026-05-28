import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from 'lucide-react';

// ─── Page-size selector ───────────────────────────────────────────────────────

export const PAGE_SIZE_OPTIONS = [25, 50, 100, 250, 500];

interface PageSizeSelectorProps {
  value: number;
  onChange: (v: number) => void;
  className?: string;
}

export function PageSizeSelector({ value, onChange, className }: PageSizeSelectorProps) {
  return (
    <div className={cn('flex items-center gap-2 text-xs text-muted-foreground', className)}>
      <span className="shrink-0">Rows per page</span>
      <Select value={String(value)} onValueChange={v => onChange(Number(v))}>
        <SelectTrigger className="h-7 w-16 text-xs px-2">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PAGE_SIZE_OPTIONS.map(n => (
            <SelectItem key={n} value={String(n)} className="text-xs">{n}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

// ─── Smart pagination bar ─────────────────────────────────────────────────────

interface SmartPaginationProps {
  page: number;
  pageSize: number;
  total: number;          // true total (can be huge)
  onPage: (p: number) => void;
  onPageSize?: (ps: number) => void;
  className?: string;
  compact?: boolean;      // hides page-size selector
}

function fmt(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1)}K`;
  return n.toLocaleString();
}

export function SmartPagination({
  page, pageSize, total, onPage, onPageSize, className, compact = false,
}: SmartPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to   = Math.min(page * pageSize, total);

  // Build page window: first, ..., prev, cur, next, ..., last
  const pages: (number | '…')[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3)              pages.push('…');
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
    if (page < totalPages - 2) pages.push('…');
    pages.push(totalPages);
  }

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 text-xs', className)}>
      {/* Left: record range */}
      <span className="text-muted-foreground tabular-nums">
        {total === 0 ? 'No records' : (
          <>Showing <span className="font-medium text-foreground">{fmt(from)}–{fmt(to)}</span> of <span className="font-medium text-foreground">{fmt(total)}</span> records</>
        )}
      </span>

      {/* Centre: page nav */}
      <div className="flex items-center gap-0.5">
        <Button variant="ghost" size="icon" className="h-7 w-7" disabled={page === 1}         onClick={() => onPage(1)}>           <ChevronsLeft  className="w-3.5 h-3.5" /></Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" disabled={page === 1}         onClick={() => onPage(page - 1)}>   <ChevronLeft   className="w-3.5 h-3.5" /></Button>
        {pages.map((p, i) =>
          p === '…'
            ? <span key={`e${i}`} className="px-1 text-muted-foreground select-none">…</span>
            : <Button key={p} variant={p === page ? 'default' : 'ghost'} size="icon"
                className="h-7 w-7 text-xs"
                onClick={() => onPage(p as number)}>{p}</Button>
        )}
        <Button variant="ghost" size="icon" className="h-7 w-7" disabled={page === totalPages} onClick={() => onPage(page + 1)}>  <ChevronRight  className="w-3.5 h-3.5" /></Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" disabled={page === totalPages} onClick={() => onPage(totalPages)}><ChevronsRight className="w-3.5 h-3.5" /></Button>
      </div>

      {/* Right: page size */}
      {!compact && onPageSize && (
        <PageSizeSelector value={pageSize} onChange={v => { onPageSize(v); onPage(1); }} />
      )}
    </div>
  );
}

// ─── Active filter chips ──────────────────────────────────────────────────────

export interface FilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

interface FilterChipsProps {
  chips: FilterChip[];
  onClearAll?: () => void;
  className?: string;
}

export function FilterChips({ chips, onClearAll, className }: FilterChipsProps) {
  if (chips.length === 0) return null;
  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      <span className="text-xs text-muted-foreground shrink-0">Active filters:</span>
      {chips.map(c => (
        <button
          key={c.key}
          onClick={c.onRemove}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-medium hover:bg-primary/20 transition-colors"
        >
          {c.label}
          <span className="text-primary/60 font-bold leading-none ml-0.5">×</span>
        </button>
      ))}
      {chips.length > 1 && onClearAll && (
        <button onClick={onClearAll} className="text-[11px] text-muted-foreground hover:text-foreground ml-1 underline underline-offset-2">
          Clear all
        </button>
      )}
    </div>
  );
}

// ─── Volume banner ────────────────────────────────────────────────────────────

interface VolumeBannerProps {
  total: number;
  entity: string;       // e.g. "transactions"
  filtered?: number;    // if filtered subset
  pageSize: number;
  className?: string;
}

export function VolumeBanner({ total, entity, filtered, pageSize, className }: VolumeBannerProps) {
  const isFiltered = filtered !== undefined && filtered !== total;
  const isLarge    = total >= 10_000;
  return (
    <div className={cn(
      'flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 rounded-lg text-xs',
      isLarge ? 'bg-amber-400/5 border border-amber-400/20' : 'bg-muted/30 border border-border/50',
      className,
    )}>
      <span className={cn('font-semibold tabular-nums', isLarge ? 'text-amber-400' : 'text-foreground')}>
        {fmt(isFiltered ? filtered! : total)} {entity}
        {isFiltered && <span className="text-muted-foreground font-normal"> (filtered from {fmt(total)})</span>}
      </span>
      {isLarge && (
        <span className="text-muted-foreground">
          · Showing {pageSize} per page · Use filters to narrow results for best performance
        </span>
      )}
    </div>
  );
}
