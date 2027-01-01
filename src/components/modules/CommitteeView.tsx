import React, { useMemo, useState } from 'react';
import { Plus, FileText, UsersRound, Edit2, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { upsertSubItem, deleteSubItem } from '../../lib/firestore-service.ts';
import { canEditModule, COMMITTEE_POSITIONS } from '../../lib/constants.ts';
import { exportCommitteePDF } from '../../lib/exports.ts';
import type { CommitteeMemberRecord, CommitteeWorkStatus } from '../../types/index.ts';
import { Button, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader, StatusLabel } from '../ui/Primitives.tsx';

export const CommitteeView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, notify } = useApp();
  const canEdit = canEditModule(profile?.role || 'committee_member', 'committee');

  const [view, setView] = useState<'roster' | 'orgchart'>('roster');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CommitteeMemberRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CommitteeMemberRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    position: COMMITTEE_POSITIONS[1],
    division: 'Executive',
    phone: '',
    email: '',
    responsibilities: '',
    assignedTasks: '',
    taskProgress: 0,
    workStatus: 'Assigned' as CommitteeWorkStatus,
  });

  const byDivision = useMemo(() => {
    const map = new Map<string, CommitteeMemberRecord[]>();
    bundle.committee.forEach((m) => {
      const key = m.division || 'General';
      map.set(key, [...(map.get(key) || []), m]);
    });
    return Array.from(map.entries());
  }, [bundle.committee]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      fullName: '',
      position: COMMITTEE_POSITIONS[5],
      division: 'Competition Division',
      phone: '',
      email: '',
      responsibilities: '',
      assignedTasks: '',
      taskProgress: 0,
      workStatus: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (m: CommitteeMemberRecord) => {
    setEditing(m);
    setForm({
      fullName: m.fullName,
      position: m.position,
      division: m.division,
      phone: m.phone || '',
      email: m.email || '',
      responsibilities: m.responsibilities || '',
      assignedTasks: m.assignedTasks || '',
      taskProgress: m.taskProgress ?? 0,
      workStatus: m.workStatus,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !activeEvent) return;
    setSaving(true);
    try {
      await upsertSubItem(
        activeEvent.id,
        'committee',
        'com',
        { ...form, taskProgress: Math.min(100, Math.max(0, Number(form.taskProgress) || 0)) },
        profile.uid,
        editing?.id,
        profile.displayName,
        'Committee',
        `${form.fullName} — ${form.position}`
      );
      setModalOpen(false);
      await refreshBundle();
      notify(editing ? 'Committee member updated.' : 'Committee member added.');
    } catch {
      notify('Unable to save committee member.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !activeEvent || !profile) return;
    try {
      await deleteSubItem(activeEvent.id, 'committee', deleteTarget.id, profile.uid, profile.displayName, 'Committee', `Removed ${deleteTarget.fullName}`);
      setDeleteTarget(null);
      await refreshBundle();
      notify('Member removed.');
    } catch {
      notify('Unable to remove member.', 'error');
    }
  };

  if (!activeEvent) {
    return <EmptyState icon={<UsersRound className="w-6 h-6" />} title="No Active Event" description="Select an event to manage its committee." />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Committee"
        subtitle="Organizational hierarchy, division assignments, and task completion tracking."
        actions={
          <>
            <div className="flex items-center p-1 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-lg">
              <button type="button" onClick={() => setView('roster')} className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${view === 'roster' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'}`}>Roster</button>
              <button type="button" onClick={() => setView('orgchart')} className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${view === 'orgchart' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'}`}>Org Chart</button>
            </div>
            <Button variant="secondary" size="sm" onClick={() => exportCommitteePDF(activeEvent, bundle.committee)} disabled={bundle.committee.length === 0}>
              <FileText className="w-4 h-4" />
              <span>Export PDF</span>
            </Button>
            {canEdit && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-4 h-4" />
                <span>Add Member</span>
              </Button>
            )}
          </>
        }
      />

      {view === 'roster' ? (
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Position</th>
                  <th className="px-4 py-3">Division</th>
                  <th className="px-4 py-3">Task Progress</th>
                  <th className="px-4 py-3">Status</th>
                  {canEdit && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {bundle.committee.length === 0 ? (
                  <tr><td colSpan={canEdit ? 6 : 5} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">No committee members assigned yet.</td></tr>
                ) : (
                  bundle.committee.map((m) => (
                    <tr key={m.id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--text-primary)]">{m.fullName}</div>
                        <div className="text-xs text-[var(--text-muted)]">{m.phone || m.email || 'No contact'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-[var(--text-primary)]">{m.position}</td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{m.division}</td>
                      <td className="px-4 py-3 w-40">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                            <div className="h-full bg-[var(--accent-primary)] rounded-full" style={{ width: `${m.taskProgress ?? 0}%` }} />
                          </div>
                          <span className="text-xs tabular-nums text-[var(--text-secondary)]">{m.taskProgress ?? 0}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><StatusLabel value={m.workStatus} /></td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(m)}><Edit2 className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(m)}><Trash2 className="w-3.5 h-3.5 text-red-600" /></Button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {byDivision.length === 0 ? (
            <EmptyState icon={<UsersRound className="w-6 h-6" />} title="Org Chart Empty" description="Add committee members to visualize your division structure." />
          ) : (
            byDivision.map(([division, members]) => (
              <div key={division} className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-5">
                <h3 className="font-display font-bold text-xl text-[var(--accent-primary)] mb-4">{division}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {members.map((m) => (
                    <div key={m.id} className="border border-[var(--border-subtle)] rounded-lg p-4 bg-[var(--surface-canvas)]/50">
                      <div className="font-bold text-sm text-[var(--text-primary)]">{m.fullName}</div>
                      <div className="text-xs font-medium text-[var(--text-secondary)] mt-0.5">{m.position}</div>
                      <div className="text-xs text-[var(--text-muted)] mt-2 line-clamp-2">{m.assignedTasks || m.responsibilities || 'No assigned tasks yet.'}</div>
                      <div className="mt-3 flex items-center justify-between text-xs">
                        <StatusLabel value={m.workStatus} />
                        <span className="font-mono tabular-nums text-[var(--text-secondary)]">{m.taskProgress ?? 0}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Committee Member' : 'Add Committee Member'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <input className={inputCls} required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </Field>
            <Field label="Position">
              <select className={inputCls} value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}>
                {COMMITTEE_POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Division">
              <input className={inputCls} value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })} />
            </Field>
            <Field label="Work Status">
              <select className={inputCls} value={form.workStatus} onChange={(e) => setForm({ ...form, workStatus: e.target.value as CommitteeWorkStatus })}>
                {(['Assigned', 'Active', 'Completed', 'On Hold'] as CommitteeWorkStatus[]).map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Phone Number">
              <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Email">
              <input className={inputCls} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Task Completion (%)">
              <input className={inputCls} type="number" min={0} max={100} value={form.taskProgress} onChange={(e) => setForm({ ...form, taskProgress: Number(e.target.value) })} />
            </Field>
          </div>
          <Field label="Responsibilities">
            <textarea className={inputCls} rows={2} value={form.responsibilities} onChange={(e) => setForm({ ...form, responsibilities: e.target.value })} />
          </Field>
          <Field label="Assigned Tasks">
            <textarea className={inputCls} rows={2} value={form.assignedTasks} onChange={(e) => setForm({ ...form, assignedTasks: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Member'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Committee Member"
        message={`Remove "${deleteTarget?.fullName}" from the committee roster?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
