import { createContext, useContext, useState, type ReactNode } from 'react';
import type { AuthUser, UserRole } from '@/types/types';

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Demo credentials
const DEMO_USERS: Record<string, { password: string; user: AuthUser }> = {
  'alice@acme.com': {
    password: 'demo',
    user: { id: 'u1', email: 'alice@acme.com', name: 'Alice Chen', role: 'admin', tenantId: 't1', tenantName: 'Acme Corp' },
  },
  'bob@acme.com': {
    password: 'demo',
    user: { id: 'u2', email: 'bob@acme.com', name: 'Bob Martinez', role: 'analyst', tenantId: 't1', tenantName: 'Acme Corp' },
  },
  'carol@acme.com': {
    password: 'demo',
    user: { id: 'u3', email: 'carol@acme.com', name: 'Carol Singh', role: 'approver', tenantId: 't1', tenantName: 'Acme Corp' },
  },
};

export function MockAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const stored = localStorage.getItem('re_user');
      return stored ? (JSON.parse(stored) as AuthUser) : null;
    } catch {
      return null;
    }
  });
  const [loading] = useState(false);

  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    const entry = DEMO_USERS[email.toLowerCase()];
    if (!entry || entry.password !== password) {
      return { error: 'Invalid email or password.' };
    }
    setUser(entry.user);
    localStorage.setItem('re_user', JSON.stringify(entry.user));
    return { error: null };
  };

  const signOut = () => {
    setUser(null);
    localStorage.removeItem('re_user');
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within MockAuthProvider');
  return ctx;
}

export function hasPermission(role: UserRole, requiredRoles: UserRole[]): boolean {
  return requiredRoles.includes(role);
}
