import React, { useState } from 'react';
import { Trophy, FileText, Printer, Edit2, Lock } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { upsertSubItem } from '../../lib/firestore-service.ts';
import { canEditModule, DECISION_TYPES } from '../../lib/constants.ts';
import { exportFightCardPDF } from '../../lib/exports.ts';
import type { MatchRecord } from '../../types/index.ts';
import { Button, EmptyState, Field, inputCls, Modal, PageHeader, StatusLabel } from '../ui/Primitives.tsx';

export const ResultsView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, notify } = useApp();
  const canEdit = canEditModule(profile?.role || 'committee_member', 'results');
  const isSuper = profile?.role === 'super_admin';

  const [filter, setFilter] = useState<'all' | 'done' | 'pending'>('all');
  const [editing, setEditing] = useState<MatchRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    winner: '',
    decisionType: DECISION_TYPES[0],
    officialResult: '',
    assignedOfficial: '',
    resultApprovalStatus: 'Under Review' as 'Pending' | 'Under Review' | 'Approved',
    notes: '',
  });

  const shownMatches = bundle.matches.filter((m) => {
    if (filter === 'done') return Boolean(m.winner?.trim()) || m.status === 'Completed';
    if (filter === 'pending') return !m.winner?.trim() && m.status !== 'Completed';
    return true;
  });
  const doneCount = bundle.matches.filter((m) => Boolean(m.winner?.trim()) || m.status === 'Completed').length;

  const openResult = (m: MatchRecord) => {
    setEditing(m);
    setForm({
      winner: m.winner || '',
      decisionType: m.decisionType || DECISION_TYPES[0],
      officialResult: m.officialResult || '',
      assignedOfficial: m.assignedOfficial || '',
      resultApprovalStatus: m.resultApprovalStatus || 'Under Review',
      notes: m.notes || '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !activeEvent || !profile) return;
    setSaving(true);
    try {
      await upsertSubItem(
        activeEvent.id,
        'matches',
        'mch',
        {
          winner: form.winner.slice(0, 120),
          decisionType: form.decisionType,
          officialResult: (form.officialResult || `${form.winner} wins by ${form.decisionType}`).slice(0, 120),
          assignedOfficial: form.assignedOfficial.slice(0, 120),
          resultApprovalStatus: form.resultApprovalStatus,
          approvedBy: form.resultApprovalStatus === 'Approved' ? profile.displayName : '',
          status: form.resultApprovalStatus === 'Approved' ? 'Completed' : editing.status,
          notes: form.notes.slice(0, 1000),
        },
        profile.uid,
        editing.id,
        profile.displayName,
        'Match Results',
        `Bout #${editing.matchNumber}: ${form.winner || 'TBD'} (${form.resultApprovalStatus})`
      );
      setEditing(null);
      await refreshBundle();
      notify('Official result updated.');
    } catch {
      notify('Unable to update match result (approved results are locked unless Super Admin).', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!activeEvent) {
    return <EmptyState icon={<Trophy className="w-6 h-6" />} title="No Active Event" description="Select an event to manage official match results." />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Match Results"
        subtitle="Record official bout outcomes, verify decisions, and lock approved sheets."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              <span>Print Sheet</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => exportFightCardPDF(activeEvent, bundle.matches, true)} disabled={bundle.matches.length === 0}>
              <FileText className="w-4 h-4" />
              <span>Export PDF</span>
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 no-print">
        <button type="button" onClick={() => setFilter('all')} className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${filter === 'all' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'}`}>
          Semua ({bundle.matches.length})
        </button>
        <button type="button" onClick={() => setFilter('done')} className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${filter === 'done' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'}`}>
          Sudah Ada Hasil ({doneCount})
        </button>
        <button type="button" onClick={() => setFilter('pending')} className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${filter === 'pending' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'}`}>
          Belum Bertanding ({bundle.matches.length - doneCount})
        </button>
      </div>

      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Bout</th>
                <th className="px-4 py-3">Matchup</th>
                <th className="px-4 py-3">Official Winner</th>
                <th className="px-4 py-3">Decision</th>
                <th className="px-4 py-3">Official</th>
                <th className="px-4 py-3">Approval</th>
                {canEdit && <th className="px-4 py-3 text-right no-print">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {shownMatches.length === 0 ? (
                <tr><td colSpan={canEdit ? 7 : 6} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">Belum ada data pada filter ini.</td></tr>
              ) : (
                shownMatches.map((m) => {
                  const locked = m.resultApprovalStatus === 'Approved' && !isSuper;
                  const winLow = (m.winner || '').trim().toLowerCase();
                  const isRedWin = Boolean(winLow && m.redAthleteName && winLow === m.redAthleteName.trim().toLowerCase());
                  const isBlueWin = Boolean(winLow && m.blueAthleteName && winLow === m.blueAthleteName.trim().toLowerCase());
                  return (
                    <tr key={m.id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="px-4 py-3 font-mono font-bold tabular-nums">#{m.matchNumber}</td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          <span className={isRedWin ? 'text-red-700 dark:text-red-400 font-bold' : isBlueWin ? 'text-[var(--text-muted)]' : ''}>
                            {m.redAthleteName || 'TBD'}
                          </span>
                          <span className="text-[var(--text-muted)] font-normal mx-1.5">vs</span>
                          <span className={isBlueWin ? 'text-blue-700 dark:text-blue-400 font-bold' : isRedWin ? 'text-[var(--text-muted)]' : ''}>
                            {m.blueAthleteName || 'TBD'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">{m.category} · {m.weightClass}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {m.winner ? (
                          <div>
                            <div className="flex items-center gap-1 font-bold text-[var(--text-primary)]">
                              <Trophy className={`w-3.5 h-3.5 shrink-0 ${isRedWin ? 'text-red-600 dark:text-red-400' : isBlueWin ? 'text-blue-600 dark:text-blue-400' : 'text-amber-600 dark:text-amber-400'}`} />
                              <span>{m.winner}</span>
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                              {isRedWin ? 'Sudut Merah' : isBlueWin ? 'Sudut Biru' : 'Imbang / NC'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[var(--text-muted)]">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{m.decisionType || '-'}</td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{m.assignedOfficial || '-'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <StatusLabel value={m.resultApprovalStatus || 'Pending'} />
                          {locked && <Lock className="w-3 h-3 text-[var(--text-muted)]" />}
                        </div>
                      </td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right no-print">
                          <Button variant="ghost" size="sm" onClick={() => openResult(m)} disabled={locked}>
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>{locked ? 'Locked' : 'Record'}</span>
                          </Button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Record Result · Bout #${editing?.matchNumber}`}>
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="text-xs text-[var(--text-secondary)] bg-[var(--surface-subtle)]/60 rounded-lg p-3">
              <strong>Red Corner:</strong> {editing.redAthleteName || 'TBD'} · <strong>Blue Corner:</strong> {editing.blueAthleteName || 'TBD'}
            </div>
            <Field label="Winner">
              <select className={inputCls} value={form.winner} onChange={(e) => setForm({ ...form, winner: e.target.value })}>
                <option value="">-- Select Winner --</option>
                {editing.redAthleteName && <option value={editing.redAthleteName}>{editing.redAthleteName} (Red)</option>}
                {editing.blueAthleteName && <option value={editing.blueAthleteName}>{editing.blueAthleteName} (Blue)</option>}
                <option value="Draw / No Contest">Draw / No Contest</option>
              </select>
            </Field>
            <Field label="Decision Type">
              <select className={inputCls} value={form.decisionType} onChange={(e) => setForm({ ...form, decisionType: e.target.value })}>
                {DECISION_TYPES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Field label="Official Name"><input className={inputCls} value={form.assignedOfficial} onChange={(e) => setForm({ ...form, assignedOfficial: e.target.value })} /></Field>
            <Field label="Approval Status">
              <select className={inputCls} value={form.resultApprovalStatus} onChange={(e) => setForm({ ...form, resultApprovalStatus: e.target.value as 'Pending' | 'Under Review' | 'Approved' })}>
                <option value="Pending">Pending</option>
                <option value="Under Review">Under Review</option>
                <option value="Approved">Approved (Locks record)</option>
              </select>
            </Field>
            <Field label="Result Notes"><textarea className={inputCls} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
              <Button variant="secondary" type="button" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Official Result'}</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
