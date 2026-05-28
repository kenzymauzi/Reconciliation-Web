import { useNavigate } from 'react-router-dom';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { GitBranch, AlertTriangle, ArrowRight } from 'lucide-react';

interface NoWorkflowModalProps {
  open: boolean;
  onDismiss: () => void;
}

/**
 * Shown when the system detects no active workflow has been configured.
 * Gives the user a direct path to the Workflows page to set one up.
 */
export function NoWorkflowModal({ open, onDismiss }: NoWorkflowModalProps) {
  const navigate = useNavigate();

  const handleGoToWorkflows = () => {
    onDismiss();
    navigate('/workflows');
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onDismiss(); }}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-amber-400/10 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
            </div>
            <DialogTitle className="text-base text-balance">No Workflows Configured</DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <p className="text-sm text-muted-foreground text-pretty leading-relaxed">
            This action requires at least one active <strong className="text-foreground">reconciliation workflow</strong> to be set up.
            Workflows define the approval stages, escalation rules, and exception-handling steps applied to your runs.
          </p>

          {/* What's missing callout */}
          <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
            <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-primary" />
              What you need to set up
            </p>
            <ul className="space-y-1.5 pl-1">
              {[
                'At least one active workflow template',
                'Approval stages and assignees',
                'Exception-handling rules',
              ].map(item => (
                <li key={item} className="flex items-start gap-2 text-xs text-muted-foreground">
                  <span className="mt-1 w-1.5 h-1.5 rounded-full bg-primary/60 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 mt-2">
          <Button variant="secondary" size="sm" className="h-9" onClick={onDismiss}>
            Dismiss
          </Button>
          <Button size="sm" className="h-9" onClick={handleGoToWorkflows}>
            <GitBranch className="w-4 h-4 mr-1.5" />
            Create a Workflow
            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
