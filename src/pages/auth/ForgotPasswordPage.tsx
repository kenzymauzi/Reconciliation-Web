import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Loader2, Mail, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/db/supabase';
import { cn } from '@/lib/utils';

export default function ForgotPasswordPage() {
  const [username, setUsername] = useState('');
  const [sent, setSent]         = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) { setError('Username is required'); return; }
    if (!/^[a-zA-Z0-9_]+$/.test(username.trim())) {
      setError('Only letters, digits, and underscores are allowed');
      return;
    }
    setError('');
    setLoading(true);
    const email = `${username.trim().toLowerCase()}@miaoda.com`;
    const { error: sbError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (sbError) {
      setError(sbError.message || 'Failed to send reset email. Please try again.');
    } else {
      setSent(true);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 py-12">
      {/* Logo */}
      <div className="flex items-center gap-3 mb-10">
        <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
          <Layers className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <p className="text-sm font-bold text-foreground">FinIQ</p>
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Financial Intelligence Platform</p>
        </div>
      </div>

      <div className="w-full max-w-sm space-y-6">
        {sent ? (
          /* ── Sent state ── */
          <div className="rounded-xl border border-border bg-card p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[hsl(160_84%_39%)]/10 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7 text-[hsl(160_84%_39%)]" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-foreground text-balance">Check your inbox</h2>
              <p className="text-sm text-muted-foreground text-pretty">
                If an account exists for <strong className="text-foreground">{username}</strong>,
                a password reset link has been sent. Check your email.
              </p>
            </div>
            <p className="text-xs text-muted-foreground">Didn't receive it? Check spam or try again.</p>
            <Button variant="secondary" size="sm" onClick={() => setSent(false)} className="h-9">
              Try again
            </Button>
          </div>
        ) : (
          /* ── Form state ── */
          <>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-primary" />
                <h2 className="text-2xl font-bold text-foreground text-balance">Forgot password?</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Enter your username and we'll send a reset link to your registered email.
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/8 px-3.5 py-3">
                <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="username" className="text-sm font-normal">Username</Label>
                <Input
                  id="username"
                  placeholder="your_username"
                  value={username}
                  onChange={e => { setUsername(e.target.value); setError(''); }}
                  autoComplete="username"
                  className={cn('h-10', error && 'border-destructive')}
                />
              </div>
              <Button type="submit" className="w-full h-10" disabled={loading}>
                {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                {loading ? 'Sending…' : 'Send reset link'}
              </Button>
            </form>
          </>
        )}

        <Link
          to="/login"
          className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />Back to sign in
        </Link>
      </div>
    </div>
  );
}
