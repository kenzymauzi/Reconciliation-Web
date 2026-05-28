import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { HelpCircle, X, ArrowRight, Lightbulb, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import guides from '@/lib/page-guides';

interface PageGuideProps {
  /** Key into the guides map — must match a key in page-guides.ts */
  guideKey: string;
  className?: string;
}

const STORAGE_PREFIX = 'finiq_guide_dismissed_';

/**
 * Dismissible first-time-user guidance banner.
 * Shows automatically on first visit (per page key), stores dismiss state in localStorage.
 * A small help button re-opens it when dismissed.
 */
export function PageGuide({ guideKey, className }: PageGuideProps) {
  const guide = guides[guideKey];
  const storageKey = `${STORAGE_PREFIX}${guideKey}`;
  const navigate = useNavigate();

  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(storageKey) === '1'; } catch { return false; }
  });
  const [expanded, setExpanded] = useState(true);

  // Sync dismiss to storage
  const dismiss = () => {
    setDismissed(true);
    try { localStorage.setItem(storageKey, '1'); } catch { /* noop */ }
  };

  const reopen = () => {
    setDismissed(false);
    setExpanded(true);
    try { localStorage.removeItem(storageKey); } catch { /* noop */ }
  };

  if (!guide) return null;

  // ── Dismissed state: tiny floating help badge ──────────────────────────────
  if (dismissed) {
    return (
      <button
        onClick={reopen}
        aria-label="Show page guide"
        className={cn(
          'inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-primary',
          'border border-border rounded-full px-2.5 py-1 bg-background hover:bg-muted/40',
          'transition-colors shrink-0',
          className,
        )}
      >
        <HelpCircle className="w-3.5 h-3.5" />
        <span>Page guide</span>
      </button>
    );
  }

  // ── Visible state: full banner ─────────────────────────────────────────────
  return (
    <div
      className={cn(
        'rounded-xl border border-primary/20 bg-primary/5 overflow-hidden mb-5',
        className,
      )}
      role="note"
      aria-label="Page guide"
    >
      {/* Header row */}
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
          <Lightbulb className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground text-balance">{guide.heading}</p>
          <p className="text-xs text-muted-foreground mt-0.5 text-pretty">{guide.summary}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setExpanded(v => !v)}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
            aria-label={expanded ? 'Collapse guide' : 'Expand guide'}
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            onClick={dismiss}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
            aria-label="Dismiss guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Expandable tips body */}
      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-primary/10 pt-3">
          <ul className="space-y-2">
            {guide.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-1 flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <span className="text-xs text-foreground leading-relaxed text-pretty">{tip}</span>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
            {guide.nextLabel && guide.nextPath ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-primary hover:text-primary hover:bg-primary/10 px-2"
                onClick={() => navigate(guide.nextPath!)}
              >
                {guide.nextLabel}
                <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            ) : (
              <span />
            )}
            <button
              onClick={dismiss}
              className="text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
            >
              Got it, hide this
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
