import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Layers, Loader2, Eye, EyeOff, AlertCircle, CheckCircle2,
  ShieldCheck, UserPlus,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

const schema = z.object({
  username: z
    .string()
    .min(3, 'At least 3 characters')
    .max(30, 'Max 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, digits, and underscores'),
  fullName: z.string().min(2, 'Full name is required'),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'Must contain an uppercase letter')
    .regex(/[0-9]/, 'Must contain a number'),
  confirm: z.string(),
  agree: z.boolean().refine(v => v, 'You must accept the terms to continue'),
}).refine(d => d.password === d.confirm, {
  message: "Passwords don't match",
  path: ['confirm'],
});

type Form = z.infer<typeof schema>;

// Password strength helper
function pwStrength(pw: string): { level: number; label: string; cls: string } {
  let score = 0;
  if (pw.length >= 8)  score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw)) score++;
  if (score <= 1) return { level: score, label: 'Weak',   cls: 'bg-destructive' };
  if (score <= 3) return { level: score, label: 'Fair',   cls: 'bg-[hsl(var(--warning))]' };
  return            { level: score, label: 'Strong', cls: 'bg-[hsl(160_84%_39%)]' };
}

export default function RegisterPage() {
  const { signUpWithUsername } = useAuth();
  const navigate = useNavigate();
  const [showPw, setShowPw]   = useState(false);
  const [showCf, setShowCf]   = useState(false);
  const [serverError, setServerError] = useState('');
  const [done, setDone]       = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { agree: false } });

  const pwValue  = watch('password') ?? '';
  const strength = pwStrength(pwValue);

  const onSubmit = async (data: Form) => {
    setServerError('');
    const { error } = await signUpWithUsername(data.username, data.password, data.fullName);
    if (error) {
      if (error.message.includes('already registered') || error.message.includes('already exists')) {
        setServerError('That username is already taken. Please choose another.');
      } else {
        setServerError(error.message || 'Registration failed. Please try again.');
      }
    } else {
      setDone(true);
      setTimeout(() => navigate('/dashboard'), 1500);
    }
  };

  // Success state
  if (done) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="text-center space-y-4 max-w-sm">
          <div className="w-16 h-16 rounded-full bg-[hsl(160_84%_39%)]/10 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-[hsl(160_84%_39%)]" />
          </div>
          <h2 className="text-xl font-bold text-foreground text-balance">Account created!</h2>
          <p className="text-sm text-muted-foreground text-pretty">
            Redirecting you to your workspace…
          </p>
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-[480px] xl:w-[560px] shrink-0 flex-col justify-between bg-sidebar border-r border-sidebar-border p-10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
            <Layers className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <p className="text-sm font-bold text-sidebar-foreground">FinIQ</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Financial Intelligence Platform</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <h1 className="text-3xl font-bold text-sidebar-foreground text-balance leading-tight">
              Join your financial intelligence workspace
            </h1>
            <p className="text-sm text-muted-foreground text-pretty leading-relaxed">
              Create your account to access AI-assisted matching, SLA dashboards,
              collaborative break resolution, and full audit trails.
            </p>
          </div>

          {/* Steps */}
          <div className="space-y-3">
            {[
              { n: '1', label: 'Create your account' },
              { n: '2', label: 'Access your workspace' },
              { n: '3', label: 'Start reconciling' },
            ].map(s => (
              <div key={s.n} className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                  <span className="text-[10px] font-bold text-primary">{s.n}</span>
                </div>
                <span className="text-sm text-sidebar-foreground">{s.label}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
            <span>SOX · Basel III · SWIFT CSP compliant</span>
          </div>
        </div>

        <p className="text-[10px] text-muted-foreground">
          © {new Date().getFullYear()} FinIQ · All data encrypted at rest
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 overflow-y-auto">
        {/* Mobile logo */}
        <div className="flex items-center gap-3 mb-10 lg:hidden">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
            <Layers className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">FinIQ</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Financial Intelligence Platform</p>
          </div>
        </div>

        <div className="w-full max-w-sm space-y-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-primary" />
              <h2 className="text-2xl font-bold text-foreground text-balance">Create account</h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Set up your access to FinIQ — financial intelligence at your fingertips
            </p>
          </div>

          {/* Server error */}
          {serverError && (
            <div className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/8 px-3.5 py-3">
              <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
              <p className="text-sm text-destructive">{serverError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Username */}
            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-sm font-normal">Username</Label>
              <Input
                id="username"
                placeholder="your_username"
                autoComplete="username"
                {...register('username')}
                className={cn('h-10', errors.username && 'border-destructive focus-visible:ring-destructive')}
              />
              {errors.username ? (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />{errors.username.message}
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">Letters, digits, and underscores only</p>
              )}
            </div>

            {/* Full name */}
            <div className="space-y-1.5">
              <Label htmlFor="fullName" className="text-sm font-normal">Full name</Label>
              <Input
                id="fullName"
                placeholder="Jane Smith"
                autoComplete="name"
                {...register('fullName')}
                className={cn('h-10', errors.fullName && 'border-destructive focus-visible:ring-destructive')}
              />
              {errors.fullName && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />{errors.fullName.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-normal">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  placeholder="Min 8 characters"
                  autoComplete="new-password"
                  {...register('password')}
                  className={cn('h-10 pr-10', errors.password && 'border-destructive focus-visible:ring-destructive')}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {/* Strength bar */}
              {pwValue.length > 0 && (
                <div className="space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div
                        key={i}
                        className={cn(
                          'h-1 flex-1 rounded-full transition-colors',
                          i <= strength.level ? strength.cls : 'bg-muted'
                        )}
                      />
                    ))}
                  </div>
                  <p className={cn('text-[11px] font-medium',
                    strength.level <= 1 ? 'text-destructive' :
                    strength.level <= 3 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(160_84%_39%)]'
                  )}>
                    {strength.label}
                  </p>
                </div>
              )}
              {errors.password && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />{errors.password.message}
                </p>
              )}
            </div>

            {/* Confirm password */}
            <div className="space-y-1.5">
              <Label htmlFor="confirm" className="text-sm font-normal">Confirm password</Label>
              <div className="relative">
                <Input
                  id="confirm"
                  type={showCf ? 'text' : 'password'}
                  placeholder="Repeat password"
                  autoComplete="new-password"
                  {...register('confirm')}
                  className={cn('h-10 pr-10', errors.confirm && 'border-destructive focus-visible:ring-destructive')}
                />
                <button
                  type="button"
                  onClick={() => setShowCf(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                  aria-label={showCf ? 'Hide password' : 'Show password'}
                >
                  {showCf ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirm && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />{errors.confirm.message}
                </p>
              )}
            </div>

            {/* Terms checkbox */}
            <div className="space-y-1">
              <label className="flex items-start gap-2.5 cursor-pointer min-h-12">
                <input
                  type="checkbox"
                  {...register('agree')}
                  className="mt-0.5 w-4 h-4 rounded border-border accent-primary shrink-0"
                />
                <span className="text-xs text-muted-foreground text-pretty leading-relaxed">
                  I agree to the{' '}
                  <Link to="/terms"   className="text-primary underline hover:no-underline">Terms of Service</Link>
                  {' '}and{' '}
                  <Link to="/privacy" className="text-primary underline hover:no-underline">Privacy Policy</Link>
                </span>
              </label>
              {errors.agree && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />{errors.agree.message}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full h-10" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              {isSubmitting ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to="/login" className="text-primary font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
