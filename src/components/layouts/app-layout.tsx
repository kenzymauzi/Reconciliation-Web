import { useState, type ReactNode } from 'react';
import { AppSidebar } from '@/components/app-sidebar';
import { AuthGuard } from '@/components/auth-guard';

type AppLayoutChildren =
  | ReactNode
  | ((opts: { onMobileMenuOpen: () => void }) => ReactNode);

interface AppLayoutProps {
  children: AppLayoutChildren;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <AuthGuard>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar
          collapsed={collapsed}
          onCollapse={setCollapsed}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          {/* Pass the mobile open trigger to children via clone or context */}
          {typeof children === 'function'
            ? (children as (opts: { onMobileMenuOpen: () => void }) => ReactNode)({ onMobileMenuOpen: () => setMobileOpen(true) })
            : children}
        </div>
      </div>
    </AuthGuard>
  );
}
