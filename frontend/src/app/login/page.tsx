"use client";

import React, { useState } from 'react';
import { ShieldCheck, Lock, Phone, User, Key, ArrowRight, CheckCircle2, AlertCircle, Building2, UserCheck } from 'lucide-react';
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

    setSuccess(`Logged in as ${user.fullName} (${user.role === 'OFFICER' ? 'Loan Officer' : 'Client / Applicant'}). Redirecting...`);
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
        body: JSON.stringify(payload)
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

  // Quick Demo Logins for Fast Role Switching
  const handleQuickDemoLogin = async (selectedRole: 'APPLICANT' | 'OFFICER') => {
    setError(null);
    setSuccess(null);
    setLoading(true);

    const demoPayload = selectedRole === 'OFFICER'
      ? { fullName: 'Suresh Menon (Senior Underwriter)', phoneNumber: '+919988776655', password: 'Password@123', role: 'OFFICER' }
      : { fullName: 'Ravi Kumar', phoneNumber: '+919876543210', password: 'Password@123', role: 'APPLICANT' };

    try {
      // Attempt login first
      let res = await fetch('http://localhost:4000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: demoPayload.phoneNumber, password: demoPayload.password })
      });

      // If not registered yet, register automatically
      if (!res.ok) {
        res = await fetch('http://localhost:4000/api/v1/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(demoPayload)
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
    <div className="min-h-screen bg-[#f4f5f7] flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-md p-8 space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 mx-auto flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">
            {isRegister ? 'Create FinPilot Account' : 'Welcome to FinPilot'}
          </h2>
          <p className="text-xs text-slate-500">
            Role-Based Financial Gateway for Borrowers & Underwriters
          </p>
        </div>

        {/* Standard Login Credentials Reference */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Standard Login Credentials
            </span>
            <span className="text-[10px] bg-blue-100 text-blue-700 font-bold px-2 py-0.5 rounded-full">
              Ready to Use
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Applicant Box */}
            <div className="p-3 rounded-xl bg-white border border-slate-300 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-600 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" /> Client (Borrower)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(false);
                    setPhoneNumber('9876543210');
                    setPassword('Password@123');
                  }}
                  className="text-[10px] text-blue-600 hover:underline font-semibold"
                >
                  Fill Form
                </button>
              </div>
              <div className="text-[11px] text-slate-600 space-y-0.5 font-mono">
                <div><span className="text-slate-400">Phone:</span> 9876543210</div>
                <div><span className="text-slate-400">Pass:</span> Password@123</div>
                <div className="text-[10px] text-slate-500 font-sans italic">Ravi Kumar (Tailor)</div>
              </div>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('APPLICANT')}
                disabled={loading}
                className="w-full py-1.5 px-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs transition border border-blue-200"
              >
                1-Click Sign In
              </button>
            </div>

            {/* Officer Box */}
            <div className="p-3 rounded-xl bg-white border border-slate-300 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-600 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" /> Loan Officer
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(false);
                    setPhoneNumber('9988776655');
                    setPassword('Password@123');
                  }}
                  className="text-[10px] text-purple-600 hover:underline font-semibold"
                >
                  Fill Form
                </button>
              </div>
              <div className="text-[11px] text-slate-600 space-y-0.5 font-mono">
                <div><span className="text-slate-400">Phone:</span> 9988776655</div>
                <div><span className="text-slate-400">Pass:</span> Password@123</div>
                <div className="text-[10px] text-slate-500 font-sans italic">Suresh Menon (Underwriter)</div>
              </div>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('OFFICER')}
                disabled={loading}
                className="w-full py-1.5 px-2 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs transition border border-purple-200"
              >
                1-Click Sign In
              </button>
            </div>
          </div>
        </div>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-slate-200"></div>
          <span className="flex-shrink mx-4 text-[11px] font-semibold text-slate-400 uppercase">
            {isRegister ? 'Or Create Custom User' : 'Or Custom Credentials'}
          </span>
          <div className="flex-grow border-t border-slate-200"></div>
        </div>

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Ravi Kumar"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-blue-600 focus:bg-white"
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="+91 98765 43210"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-blue-600 focus:bg-white"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password (Encrypted with bcrypt)</label>
            <div className="relative">
              <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-blue-600 focus:bg-white"
                required
              />
            </div>
          </div>

          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Account Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-blue-600 font-semibold"
              >
                <option value="APPLICANT">Borrower / Client (Applicant)</option>
                <option value="OFFICER">Loan Underwriting Officer</option>
              </select>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{success}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition shadow-md shadow-blue-500/20 flex items-center justify-center gap-2"
          >
            <span>{loading ? 'Authenticating...' : isRegister ? 'Register Account' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Toggle Register / Login */}
        <div className="text-center pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
          <button
            onClick={() => {
              setIsRegister(!isRegister);
              setError(null);
              setSuccess(null);
            }}
            className="text-blue-600 font-semibold hover:underline"
          >
            {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Create one"}
          </button>

          <Link href="/" className="text-slate-500 hover:text-slate-800 font-medium">
            ← Back to Dashboard
          </Link>
        </div>

      </div>
    </div>
  );
}
