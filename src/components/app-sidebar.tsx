import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  LayoutDashboard, Play, PlusCircle, AlertTriangle, Clock, ListChecks,
  Workflow, CheckSquare, TrendingDown, BarChart2, CalendarClock, Users2,
  Shield, Settings, FileText, BookOpen, Network, Globe, Search,
  MessageSquare, Siren, Bot, Layers, Activity, ChevronDown, ChevronRight,
  Zap, Database, LogOut, Menu, X, ChevronLeft, ChevronRight as ChevRight,
  Server, HeartPulse, BarChart3, Users, Sliders, Building2,
} from 'lucide-react';

interface NavItem {
  label: string;
  path?: string;
  icon: React.ElementType;
  badge?: number | string;
  children?: NavItem[];
}

const navGroups: { group: string; icon: React.ElementType; items: NavItem[] }[] = [
  {
    group: 'Reconciliation',
    icon: Layers,
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { label: 'Runs', path: '/runs', icon: Play },
      { label: 'New Run', path: '/new-run', icon: PlusCircle },
    ],
  },
  {
    group: 'Exceptions',
    icon: AlertTriangle,
    items: [
      { label: 'Exception Dashboard', path: '/exceptions/dashboard', icon: BarChart3 },
      { label: 'Exceptions',          path: '/exceptions',           icon: AlertTriangle, badge: 18 },
      { label: 'Suspense',            path: '/suspense',             icon: Clock, badge: 9 },
      { label: 'Exception Actions',   path: '/exception-actions',    icon: ListChecks },
    ],
  },
  {
    group: 'Operations',
    icon: CalendarClock,
    items: [
      { label: 'Batch Runs',       path: '/operations/batch-runs',       icon: CalendarClock },
      { label: 'Team Performance', path: '/operations/team-performance', icon: Users2 },
      { label: 'Teams',            path: '/operations/teams',            icon: Users },
    ],
  },
  {
    group: 'Finance',
    icon: TrendingDown,
    items: [
      { label: 'Financial Impact', path: '/financial-impact', icon: TrendingDown },
      { label: 'Analytics', path: '/analytics', icon: BarChart2 },
    ],
  },
  {
    group: 'Control',
    icon: Workflow,
    items: [
      { label: 'Workflows', path: '/workflows', icon: Workflow },
      { label: 'Approvals', path: '/approvals', icon: CheckSquare, badge: 2 },
    ],
  },
  {
    group: 'Pre-SWIFT Nostro',
    icon: Globe,
    items: [
      { label: 'Control Tower', path: '/preswift/nostro', icon: Shield },
      { label: 'Accounts', path: '/preswift/nostro/accounts', icon: Building2 },
      { label: 'Nostro Runs', path: '/preswift/nostro/runs', icon: Play },
      { label: 'Validation', path: '/preswift/nostro/validation', icon: CheckSquare },
      { label: 'Ingestion', path: '/preswift/nostro/ingestion', icon: Database },
      { label: 'Messages', path: '/preswift/nostro/messages', icon: MessageSquare },
      { label: 'AI Matching', path: '/preswift/nostro/ai-matching', icon: Bot },
      { label: 'Suspense', path: '/preswift/nostro/suspense', icon: Clock },
      { label: 'Alerts', path: '/preswift/nostro/alerts', icon: Siren, badge: 3 },
      { label: 'Workflows', path: '/preswift/nostro/workflows', icon: Workflow },
      { label: 'Integrations', path: '/preswift/nostro/integrations', icon: Network },
      { label: 'Search', path: '/preswift/nostro/search', icon: Search },
      { label: 'Analytics', path: '/preswift/nostro/analytics', icon: BarChart2 },
      { label: 'Reports', path: '/preswift/nostro/reports', icon: FileText },
      { label: 'Collaboration', path: '/preswift/nostro/collaboration', icon: Users2 },
      { label: 'Audit', path: '/preswift/nostro/audit', icon: Activity },
    ],
  },
  {
    group: 'Admin',
    icon: Shield,
    items: [
      { label: 'Users', path: '/admin/users', icon: Users2 },
      { label: 'Roles', path: '/admin/roles', icon: Shield },
      { label: 'Role Matrix', path: '/admin/role-matrix', icon: Layers },
      { label: 'Webhooks', path: '/webhooks', icon: Zap },
    ],
  },
  {
    group: 'System',
    icon: Settings,
    items: [
      { label: 'Settings',            path: '/settings',                            icon: Settings },
      { label: 'Connection Profiles', path: '/settings/connection-profiles',        icon: Server },
      { label: 'Source Health',       path: '/settings/connection-profiles/health', icon: HeartPulse },
      { label: 'Assignment Rules',    path: '/settings/assignment-rules',           icon: Sliders },
      { label: 'Audit Log',           path: '/audit',                               icon: Activity },
      { label: 'Docs',                path: '/docs',                                icon: BookOpen },
    ],
  },
];

interface AppSidebarProps {
  collapsed: boolean;
  onCollapse: (v: boolean) => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

function NavLink({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const location = useLocation();
  const isActive = item.path ? location.pathname === item.path || location.pathname.startsWith(item.path + '/') : false;

  const content = (
    <Link
      to={item.path ?? '#'}
      className={cn(
        'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors group',
        isActive
          ? 'bg-sidebar-primary text-sidebar-primary-foreground'
          : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        collapsed && 'justify-center px-2'
      )}
    >
      <item.icon className="w-4 h-4 shrink-0" />
      {!collapsed && (
        <>
          <span className="flex-1 min-w-0 truncate">{item.label}</span>
          {item.badge !== undefined && (
            <Badge className="text-xs h-5 px-1.5 bg-primary/20 text-primary border-0">{item.badge}</Badge>
          )}
        </>
      )}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{content}</TooltipTrigger>
        <TooltipContent side="right" className="flex items-center gap-2">
          {item.label}
          {item.badge !== undefined && <Badge className="text-xs h-4 px-1 bg-primary/20 text-primary border-0">{item.badge}</Badge>}
        </TooltipContent>
      </Tooltip>
    );
  }
  return content;
}

function NavGroup({
  group,
  items,
  GroupIcon,
  collapsed,
  defaultOpen,
}: {
  group: string;
  items: NavItem[];
  GroupIcon: React.ElementType;
  collapsed: boolean;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  if (collapsed) {
    return (
      <div className="space-y-0.5">
        {items.map((item) => (
          <NavLink key={item.label} item={item} collapsed />
        ))}
      </div>
    );
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex items-center gap-2 px-3 py-1.5 w-full text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-sidebar-foreground transition-colors">
        <GroupIcon className="w-3.5 h-3.5 shrink-0" />
        <span className="flex-1 text-left">{group}</span>
        {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="space-y-0.5 mt-1 ml-1">
          {items.map((item) => (
            <NavLink key={item.label} item={item} collapsed={false} />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function AppSidebar({ collapsed, onCollapse, mobileOpen, onMobileClose }: AppSidebarProps) {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const displayName = profile?.full_name ?? profile?.username ?? user?.email?.split('@')[0] ?? 'User';
  const displayRole = profile?.role ?? 'user';

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const isNostroRoute = location.pathname.startsWith('/preswift/nostro');
  const defaultGroups: Record<string, boolean> = {
    'Reconciliation': !isNostroRoute,
    'Exceptions': !isNostroRoute,
    'Operations': false,
    'Finance': false,
    'Control': false,
    'Pre-SWIFT Nostro': isNostroRoute,
    'Admin': false,
    'System': false,
  };

  const sidebarContent = (
    <TooltipProvider delayDuration={0}>
      <div className={cn('flex flex-col h-full bg-sidebar', collapsed ? 'w-16' : 'w-60')}>
        {/* Logo */}
        <div className={cn('flex items-center border-b border-sidebar-border h-16 px-4 shrink-0', collapsed && 'justify-center px-2')}>
          {!collapsed ? (
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4 text-primary-foreground" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-sidebar-foreground leading-tight">FinIQ</p>
                <p className="text-xs text-muted-foreground truncate">Financial Intelligence Platform</p>
              </div>
            </div>
          ) : (
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Layers className="w-4 h-4 text-primary-foreground" />
            </div>
          )}
        </div>

        {/* Nav */}
        <ScrollArea className="flex-1 py-3">
          <div className={cn('space-y-4 px-2', collapsed && 'space-y-2')}>
            {navGroups.map(({ group, icon, items }) => (
              <NavGroup
                key={group}
                group={group}
                items={items}
                GroupIcon={icon}
                collapsed={collapsed}
                defaultOpen={defaultGroups[group] ?? false}
              />
            ))}
          </div>
        </ScrollArea>

        {/* Bottom user info */}
        <div className={cn('border-t border-sidebar-border p-3 shrink-0', collapsed && 'p-2')}>
          {!collapsed ? (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                <span className="text-xs font-semibold text-primary">{displayName.charAt(0).toUpperCase()}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-sidebar-foreground truncate">{displayName}</p>
                <p className="text-xs text-muted-foreground capitalize">{displayRole}</p>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-sidebar-foreground" onClick={handleSignOut}>
                    <LogOut className="w-3.5 h-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Sign out</TooltipContent>
              </Tooltip>
            </div>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex justify-center p-1.5 rounded-md text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Sign out</TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </TooltipProvider>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col shrink-0 border-r border-sidebar-border relative transition-all duration-200" style={{ width: collapsed ? 64 : 240 }}>
        {sidebarContent}
        {/* Collapse toggle */}
        <button
          type="button"
          onClick={() => onCollapse(!collapsed)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors z-10"
        >
          {collapsed ? <ChevRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={onMobileClose} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 flex flex-col shadow-xl">
            <div className="absolute top-4 right-4 z-10">
              <button type="button" onClick={onMobileClose} className="p-1.5 rounded-md bg-sidebar-accent text-sidebar-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
