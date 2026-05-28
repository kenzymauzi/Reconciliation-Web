import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Menu, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { PageGuide } from '@/components/page-guide';

interface AppHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  onMobileMenuOpen?: () => void;
  className?: string;
}

export function AppHeader({ title, description, action, onMobileMenuOpen, className }: AppHeaderProps) {
  const { theme, setTheme } = useTheme();

  return (
    <header className={cn('flex items-center gap-4 h-16 px-4 md:px-6 border-b border-border bg-background/95 backdrop-blur shrink-0', className)}>
      {/* Mobile menu toggle */}
      <Button variant="ghost" size="icon" className="md:hidden shrink-0" onClick={onMobileMenuOpen}>
        <Menu className="w-5 h-5" />
      </Button>

      {/* Title area */}
      <div className="flex-1 min-w-0">
        <h1 className="text-base font-semibold text-foreground truncate text-balance">{title}</h1>
        {description && <p className="text-xs text-muted-foreground truncate hidden md:block">{description}</p>}
      </div>

      {/* Action slot */}
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}

      {/* Theme toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="text-muted-foreground shrink-0"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        aria-label="Toggle theme"
      >
        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </Button>

      {/* Notification bell */}
      <div className="relative shrink-0">
        <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={() => {}}>
          <Bell className="w-4 h-4" />
        </Button>
        <Badge className="absolute -top-0.5 -right-0.5 h-4 w-4 p-0 text-[10px] flex items-center justify-center bg-destructive text-destructive-foreground border-0">
          5
        </Badge>
      </div>
    </header>
  );
}

interface PageShellProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  onMobileMenuOpen?: () => void;
  /** Key into the page-guides map — shows a first-time user guidance banner */
  guideKey?: string;
}

export function PageShell({ title, description, action, children, onMobileMenuOpen, guideKey }: PageShellProps) {
  return (
    <div className="flex flex-col flex-1 min-w-0 min-h-0">
      <AppHeader title={title} description={description} action={action} onMobileMenuOpen={onMobileMenuOpen} />
      <main className="flex-1 overflow-y-auto p-4 md:p-6">
        {guideKey && <PageGuide guideKey={guideKey} />}
        {children}
      </main>
    </div>
  );
}
