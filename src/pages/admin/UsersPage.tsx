import { useState } from 'react';
import { AppLayout } from '@/components/layouts/app-layout';
import { PageShell } from '@/components/app-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';

import type { User, UserRole } from '@/types/types';
import { Search, UserPlus, MoreVertical } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useUsers } from '@/hooks/useAdmin';

const roleColor = (r: UserRole) =>
  r === 'admin' ? 'text-destructive bg-destructive/10 border-destructive/30' :
  r === 'supervisor' ? 'text-[hsl(var(--warning))] bg-[hsl(var(--warning)/0.1)] border-[hsl(var(--warning)/0.3)]' :
  r === 'approver' ? 'text-primary bg-primary/10 border-primary/30' :
  'bg-muted text-muted-foreground border-border';

export default function UsersPage() {
  const { data: apiUsers } = useUsers();
  const [users, setUsers] = useState<User[]>([]);
  // sync API data into local state for optimistic UI
  // eslint-disable-next-line react-hooks/exhaustive-deps
  if (users.length === 0 && apiUsers.length > 0) setUsers(apiUsers);
  const [search, setSearch] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('analyst');

  const filtered = users.filter(u =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.includes(search.toLowerCase())
  );

  const toggleActive = (id: string) => {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, active: !u.active } : u));
    toast.success('User status updated');
  };

  const handleInvite = () => {
    if (!inviteEmail.trim()) return;
    toast.success(`Invitation sent to ${inviteEmail}`);
    setInviteEmail('');
    setInviteOpen(false);
  };

  return (
    <AppLayout>
      {({ onMobileMenuOpen }) => (
        <PageShell
          title="User Management"
          guideKey="users"
          description="Manage user accounts, roles, and access"
          onMobileMenuOpen={onMobileMenuOpen}
          action={
            <Button size="sm" onClick={() => setInviteOpen(true)}>
              <UserPlus className="w-4 h-4 mr-1.5" />Invite User
            </Button>
          }
        >
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search users…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs min-w-[600px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/20">
                        {['Name', 'Email', 'Role', 'Department', 'Last Login', 'Active', ''].map(h => (
                          <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map(u => (
                        <tr key={u.id} className="border-b border-border/50 hover:bg-muted/10">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                                <span className="text-[10px] font-semibold text-primary">{u.name.charAt(0)}</span>
                              </div>
                              <span className="font-medium">{u.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{u.email}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <Badge variant="outline" className={cn('text-xs capitalize', roleColor(u.role))}>{u.role}</Badge>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{u.department}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                            {u.lastLogin ? new Date(u.lastLogin).toLocaleString() : '—'}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <Switch checked={u.active} onCheckedChange={() => toggleActive(u.id)} />
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-7 w-7">
                                  <MoreVertical className="w-3.5 h-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onSelect={() => toast.info('Edit user')}>Edit</DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => toast.info('Reset password email sent')}>Reset Password</DropdownMenuItem>
                                <DropdownMenuItem className="text-destructive" onSelect={() => toast.error('User removed')}>Remove</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
              <DialogHeader><DialogTitle>Invite New User</DialogTitle></DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-1.5">
                  <Label>Email Address</Label>
                  <Input placeholder="user@acme.com" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Role</Label>
                  <Select value={inviteRole} onValueChange={v => setInviteRole(v as UserRole)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(['admin', 'supervisor', 'approver', 'analyst', 'viewer'] as UserRole[]).map(r => (
                        <SelectItem key={r} value={r} className="capitalize">{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="secondary" size="sm" onClick={() => setInviteOpen(false)}>Cancel</Button>
                <Button size="sm" onClick={handleInvite}>Send Invitation</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </PageShell>
      )}
    </AppLayout>
  );
}
