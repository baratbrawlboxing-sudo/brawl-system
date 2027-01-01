import React, { useState } from 'react';
import { ShieldCheck, Lock, ArrowRight, ArrowLeft } from 'lucide-react';
import { signInWithGoogle } from '../../lib/firebase.ts';
import { BrawlLogo, Button } from '../ui/Primitives.tsx';

export const AuthGate: React.FC<{ onBackHome?: () => void }> = ({ onBackHome }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      setError(msg.includes('popup-closed') ? 'Sign-in window closed before completing.' : 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] grid lg:grid-cols-12">
      {/* Left Hero Panel */}
      <div className="lg:col-span-7 relative overflow-hidden bg-[#101216] text-white flex flex-col justify-between p-8 sm:p-12 lg:p-16">
        {/* Sharp geometric crimson arena backdrop */}
        <svg
          className="absolute inset-0 w-full h-full opacity-95 pointer-events-none"
          viewBox="0 0 1200 800"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="arenaBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#14161c" />
              <stop offset="100%" stopColor="#090a0d" />
            </linearGradient>
          </defs>
          <rect width="1200" height="800" fill="url(#arenaBg)" />
          <polygon points="820,0 1200,0 1200,640 620,800" fill="#7A1116" opacity="0.88" />
          <polygon points="940,0 1200,0 1200,420 790,620" fill="#520A0E" opacity="0.7" />
          <line x1="0" y1="560" x2="1200" y2="340" stroke="#C8A24B" strokeWidth="1.2" opacity="0.22" />
          <line x1="0" y1="620" x2="1200" y2="400" stroke="#ffffff" strokeWidth="0.8" opacity="0.12" />
          <line x1="0" y1="680" x2="1200" y2="460" stroke="#ffffff" strokeWidth="0.8" opacity="0.08" />
        </svg>

        <div className="relative z-10 flex items-center gap-3">
          <img
            src="/brawl-logo.png"
            alt="BRAWL Pro Team"
            className="w-12 h-12 rounded-full object-contain bg-white p-0.5 shrink-0"
          />
          <div>
            <div className="font-display italic font-extrabold text-2xl tracking-tight leading-none text-white">BRAWL</div>
            <div className="font-display italic font-bold text-[11px] tracking-[0.16em] text-neutral-300 mt-0.5">
              BOXING CAMP
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-xl my-12">
          <p className="text-xs font-semibold tracking-[0.18em] text-[#E0BF70] mb-3">
            Internal Championship Platform
          </p>
          <h1 className="font-display font-extrabold text-5xl sm:text-6xl leading-[0.95] tracking-tight text-white [text-wrap:balance]">
            BRAWL Event Management System
          </h1>
          <p className="text-sm sm:text-base text-neutral-300 mt-5 leading-relaxed max-w-lg">
            Centralized administration for Brawl Boxing Championship operations, athlete verification, official fight cards, medical safety, compliance, sponsorships, finance, and LPJ reporting.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-neutral-400">
          <span>Discipline · Stronger · Together</span>
          <span aria-hidden="true">·</span>
          <span>Authorized Committee Access Only</span>
        </div>
      </div>

      {/* Right Sign-in Panel */}
      <div className="lg:col-span-5 flex items-center justify-center p-8 sm:p-12 bg-[var(--surface-card)] border-l border-[var(--border-subtle)]">
        <div className="w-full max-w-sm">
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Beranda</span>
            </button>
          )}
          <div className="mb-8">
            <BrawlLogo />
          </div>

          <h2 className="font-display font-extrabold text-3xl text-[var(--text-primary)] leading-tight">
            Committee Sign In
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-2">
            Sign in with your verified Google account to access your assigned event modules and role permissions.
          </p>

          {error && (
            <div className="mt-5 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="mt-6">
            <Button onClick={handleSignIn} disabled={busy} className="w-full py-3 text-sm font-semibold">
              <span>{busy ? 'Authenticating...' : 'Sign in with Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="mt-8 pt-6 border-t border-[var(--border-subtle)] space-y-3 text-xs text-[var(--text-secondary)]">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
              <span>Role-based access controls isolate financial, identity, and medical records to authorized staff.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
              <span>All administrative changes are linked to your authenticated account and recorded in audit logs.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
