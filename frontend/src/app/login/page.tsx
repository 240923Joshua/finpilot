"use client";

import React, { useState } from 'react';
import { Lock, Phone, User, Key, ArrowRight, CheckCircle2, AlertCircle, Building2, UserCheck } from 'lucide-react';
import Link from 'next/link';

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'APPLICANT' | 'OFFICER'>('APPLICANT');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleLoginSuccess = (user: any, token: string) => {
    localStorage.setItem('finpilot_token', token);
    localStorage.setItem('finpilot_user', JSON.stringify(user));
    localStorage.setItem('finpilot_userId', user.id);
    localStorage.setItem('finpilot_userRole', user.role || 'APPLICANT');

    setSuccess(`Signed in as ${user.fullName} (${user.role === 'OFFICER' ? 'Loan Officer' : 'Client / Applicant'}). Redirecting...`);
    setTimeout(() => {
      window.location.href = '/';
    }, 800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const endpoint = isRegister ? '/api/v1/auth/register' : '/api/v1/auth/login';
    const payload = isRegister
      ? { fullName, phoneNumber, password, role }
      : { phoneNumber, password };

    try {
      const res = await fetch(`http://localhost:4000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      handleLoginSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message || 'An error occurred during authentication');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (selectedRole: 'APPLICANT' | 'OFFICER') => {
    setError(null);
    setSuccess(null);
    setLoading(true);

    const demoPayload = selectedRole === 'OFFICER'
      ? { fullName: 'Suresh Menon (Senior Underwriter)', phoneNumber: '+919988776655', password: 'Password@123', role: 'OFFICER' }
      : { fullName: 'Ravi Kumar', phoneNumber: '+919876543210', password: 'Password@123', role: 'APPLICANT' };

    try {
      let res = await fetch('http://localhost:4000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: demoPayload.phoneNumber, password: demoPayload.password }),
      });

      if (!res.ok) {
        res = await fetch('http://localhost:4000/api/v1/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(demoPayload),
        });
      }

      const data = await res.json();
      if (data.token && data.user) {
        handleLoginSuccess(data.user, data.token);
      } else {
        throw new Error(data.error || 'Demo login failed');
      }
    } catch (err: any) {
      setError(err.message || 'Unable to log in with demo credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Editorial Ink Panel */}
      <aside className="lg:col-span-5 bg-[var(--bg-ink)] text-[var(--text-on-ink)] p-8 lg:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[var(--border-on-ink)]">
        <div className="space-y-10">
          <div className="flex items-center justify-between border-b border-[var(--border-on-ink)] pb-5">
            <Link href="/" className="font-display text-2xl font-semibold tracking-tight text-[var(--text-on-ink)]">
              FinPilot
            </Link>
            <span className="font-mono-num text-[11px] uppercase tracking-widest text-[var(--text-on-ink-muted)]">
              Gateway
            </span>
          </div>

          <div className="space-y-4 pt-2">
            <h1 className="font-display text-4xl lg:text-5xl font-normal leading-[1.08] tracking-tight">
              Credit assessment, grounded in cashflow.
            </h1>
          </div>
        </div>

        {/* Quick Role Access */}
        <div className="space-y-4 pt-10">
          <div className="text-[11px] uppercase tracking-widest text-[var(--text-on-ink-muted)] font-semibold border-b border-[var(--border-on-ink)] pb-2">
            Demo Accounts
          </div>

          <div className="divide-y divide-[var(--border-on-ink)] border border-[var(--border-on-ink)] bg-[var(--bg-ink-elevated)]">
            {/* Client Row */}
            <div className="p-4 flex items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-on-ink)]">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Client (Borrower)</span>
                </div>
                <div className="font-mono-num text-[11px] text-[var(--text-on-ink-muted)]">
                  9876543210 · Password@123
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(false);
                    setPhoneNumber('9876543210');
                    setPassword('Password@123');
                  }}
                  className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-on-ink-muted)] hover:text-[var(--text-on-ink)] border border-[var(--border-on-ink)] rounded-[var(--radius-sm)] transition"
                >
                  Fill Form
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('APPLICANT')}
                  disabled={loading}
                  className="px-3 py-1.5 text-[11px] font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white rounded-[var(--radius-sm)] transition"
                >
                  Client Sign In
                </button>
              </div>
            </div>

            {/* Officer Row */}
            <div className="p-4 flex items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-on-ink)]">
                  <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Loan Officer</span>
                </div>
                <div className="font-mono-num text-[11px] text-[var(--text-on-ink-muted)]">
                  9988776655 · Password@123
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(false);
                    setPhoneNumber('9988776655');
                    setPassword('Password@123');
                  }}
                  className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-on-ink-muted)] hover:text-[var(--text-on-ink)] border border-[var(--border-on-ink)] rounded-[var(--radius-sm)] transition"
                >
                  Fill Form
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('OFFICER')}
                  disabled={loading}
                  className="px-3 py-1.5 text-[11px] font-semibold bg-[var(--text-on-ink)] hover:bg-stone-200 text-[var(--bg-ink)] rounded-[var(--radius-sm)] transition"
                >
                  Loan Officer
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Authentication Column */}
      <main className="lg:col-span-7 flex items-center justify-center p-8 lg:p-16">
        <div className="w-full max-w-md space-y-8">
          <div className="border-b border-[var(--border-hairline)] pb-5 flex items-end justify-between">
            <div>
              <h2 className="font-display text-3xl font-normal text-[var(--text-primary)]">
                {isRegister ? 'Create Account' : 'Sign In'}
              </h2>
            </div>
            <Link
              href="/"
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4"
            >
              Back to Dashboard
            </Link>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
                  <input
                    type="text"
                    placeholder="Ravi Kumar"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] pl-10 pr-4 py-2.5 text-sm font-mono-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Password
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  required
                />
              </div>
            </div>

            {isRegister && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Account Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                >
                  <option value="APPLICANT">Borrower / Client (Applicant)</option>
                  <option value="OFFICER">Loan Underwriting Officer</option>
                </select>
              </div>
            )}

            {error && (
              <div className="p-3 border-l-2 border-[var(--status-danger)] bg-[var(--status-danger-soft)] text-[var(--status-danger)] text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="p-3 border-l-2 border-[var(--status-positive)] bg-[var(--status-positive-soft)] text-[var(--status-positive)] text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white font-semibold text-sm transition flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Authenticating...' : isRegister ? 'Register Account' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError(null);
                setSuccess(null);
              }}
              className="text-[var(--accent-primary)] font-semibold hover:underline underline-offset-4"
            >
              {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Create one"}
            </button>
            <span className="flex items-center gap-1 text-[var(--text-muted)]">
              <Lock className="w-3 h-3" /> bcrypt
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
