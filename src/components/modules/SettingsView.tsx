import React, { useState } from 'react';
import { Sun, Moon, Save } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { updateUserRole } from '../../lib/firestore-service.ts';
import { ROLE_LABELS } from '../../lib/constants.ts';
import { Button, Field, inputCls, PageHeader } from '../ui/Primitives.tsx';

export const SettingsView: React.FC = () => {
  const { profile, theme, toggleTheme, activeEvent, notify } = useApp();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await updateUserRole(profile.uid, { displayName: displayName.trim().slice(0, 120), phone: phone.trim().slice(0, 40) });
      notify('Profile updated. Changes will reflect after next sign-in refresh.');
    } catch {
      notify('Unable to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Settings" subtitle="Manage your display theme, staff profile, and workspace preferences." />

      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-6">
        <h2 className="font-display font-bold text-xl text-[var(--text-primary)] mb-1">Interface Theme</h2>
        <p className="text-xs text-[var(--text-muted)] mb-4">
          Choose between the Arena Light Crimson palette or the Obsidian & Metallic Gold dark championship theme.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => theme === 'dark' && toggleTheme()}
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${theme === 'light' ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)] bg-[var(--accent-soft)]/50' : 'border-[var(--border-subtle)] hover:bg-[var(--surface-subtle)]'}`}
          >
            <div className="flex items-center gap-2 font-bold text-sm text-[var(--text-primary)]">
              <Sun className="w-4 h-4 text-[#7A1116]" />
              <span>Arena Light Crimson</span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1">Crisp off-white canvas with BRAWL deep crimson accents.</p>
          </button>
          <button
            type="button"
            onClick={() => theme === 'light' && toggleTheme()}
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${theme === 'dark' ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)] bg-[var(--accent-soft)]/50' : 'border-[var(--border-subtle)] hover:bg-[var(--surface-subtle)]'}`}
          >
            <div className="flex items-center gap-2 font-bold text-sm text-[var(--text-primary)]">
              <Moon className="w-4 h-4 text-[#C8A24B]" />
              <span>Championship Obsidian & Gold</span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1">Deep black & charcoal graphite with metallic gold accents.</p>
          </button>
        </div>
      </div>

      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-6">
        <h2 className="font-display font-bold text-xl text-[var(--text-primary)] mb-4">Your Staff Profile</h2>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Display Name">
              <input className={inputCls} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </Field>
            <Field label="Phone Number">
              <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
            <Field label="Email Address">
              <input className={`${inputCls} opacity-70`} readOnly value={profile?.email || ''} />
            </Field>
            <Field label="Assigned Role">
              <input className={`${inputCls} opacity-70`} readOnly value={profile ? ROLE_LABELS[profile.role] : ''} />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={saving}>
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </Button>
          </div>
        </form>
      </div>

      {activeEvent && (
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-6 text-xs space-y-1.5 text-[var(--text-secondary)]">
          <h2 className="font-display font-bold text-xl text-[var(--text-primary)] mb-2">Active Event Summary</h2>
          <div>Event: <strong className="text-[var(--text-primary)]">{activeEvent.name}</strong></div>
          <div>Organizer: <strong className="text-[var(--text-primary)]">{activeEvent.organizer || 'Brawl Boxing Camp'}</strong></div>
          <div>Venue: <strong className="text-[var(--text-primary)]">{activeEvent.venue || '-'}</strong></div>
          <div>Schedule: <strong className="text-[var(--text-primary)]">{activeEvent.dateLabel || '-'}</strong></div>
        </div>
      )}
    </div>
  );
};
