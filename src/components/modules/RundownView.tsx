import React, { useState } from 'react';
import { Plus, GripVertical, Clock, Download, FileText, Printer, Edit2, Trash2, ArrowUpDown } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { upsertSubItem, deleteSubItem } from '../../lib/firestore-service.ts';
import { canEditModule, COMMITTEE_POSITIONS } from '../../lib/constants.ts';
import { exportRowsToExcel, exportRundownPDF } from '../../lib/exports.ts';
import type { RundownItemRecord, RundownStatus } from '../../types/index.ts';
import { Button, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader, StatusLabel } from '../ui/Primitives.tsx';

const RUNDOWN_STATUSES: RundownStatus[] = ['Not Started', 'In Progress', 'Completed', 'Delayed'];

export const RundownView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, notify } = useApp();
  const canEdit = canEditModule(profile?.role || 'committee_member', 'rundown');

  const [viewMode, setViewMode] = useState<'table' | 'timeline'>('table');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RundownItemRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RundownItemRecord | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    activityName: '',
    dayLabel: 'Day 1',
    startTime: '08:00',
    endTime: '09:00',
    duration: '1h',
    division: COMMITTEE_POSITIONS[5],
    picName: '',
    location: '',
    description: '',
    status: 'Not Started' as RundownStatus,
    notes: '',
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      activityName: '',
      dayLabel: 'Day 1',
      startTime: '09:00',
      endTime: '10:00',
      duration: '1h',
      division: COMMITTEE_POSITIONS[5],
      picName: profile?.displayName || '',
      location: activeEvent?.venue || '',
      description: '',
      status: 'Not Started',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (r: RundownItemRecord) => {
    setEditing(r);
    setForm({
      activityName: r.activityName,
      dayLabel: r.dayLabel || 'Day 1',
      startTime: r.startTime,
      endTime: r.endTime,
      duration: r.duration || '',
      division: r.division || '',
      picName: r.picName || '',
      location: r.location || '',
      description: r.description || '',
      status: r.status,
      notes: r.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !activeEvent) return;
    setSaving(true);
    try {
      const orderIndex = editing ? editing.orderIndex : bundle.rundown.length + 1;
      await upsertSubItem(
        activeEvent.id,
        'rundown',
        'rnd',
        { ...form, orderIndex },
        profile.uid,
        editing?.id,
        profile.displayName,
        'Rundown',
        `${form.startTime} ${form.activityName}`
      );
      setModalOpen(false);
      await refreshBundle();
      notify(editing ? 'Activity updated.' : 'Activity added.');
    } catch {
      notify('Unable to save rundown item.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDrop = async (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx || !activeEvent || !profile || !canEdit) return;
    const reordered = [...bundle.rundown];
    const [moved] = reordered.splice(dragIdx, 1);
    reordered.splice(targetIdx, 0, moved);
    setDragIdx(null);
    try {
      await Promise.all(
        reordered.map((item, idx) =>
          upsertSubItem(activeEvent.id, 'rundown', 'rnd', { orderIndex: idx + 1 }, profile.uid, item.id)
        )
      );
      await refreshBundle();
      notify('Schedule order updated.');
    } catch {
      notify('Failed to reorder schedule.', 'error');
    }
  };

  const handleSortByTime = async () => {
    if (!activeEvent || !profile || !canEdit) return;
    const sorted = [...bundle.rundown].sort((a, b) =>
      `${a.dayLabel || ''}${a.startTime}`.localeCompare(`${b.dayLabel || ''}${b.startTime}`)
    );
    try {
      await Promise.all(
        sorted.map((item, idx) =>
          upsertSubItem(activeEvent.id, 'rundown', 'rnd', { orderIndex: idx + 1 }, profile.uid, item.id)
        )
      );
      await refreshBundle();
      notify('Rundown sorted chronologically.');
    } catch {
      notify('Sort failed.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !activeEvent || !profile) return;
    try {
      await deleteSubItem(activeEvent.id, 'rundown', deleteTarget.id, profile.uid, profile.displayName, 'Rundown', deleteTarget.activityName);
      setDeleteTarget(null);
      await refreshBundle();
      notify('Activity removed.');
    } catch {
      notify('Failed to remove activity.', 'error');
    }
  };

  if (!activeEvent) {
    return <EmptyState icon={<Clock className="w-6 h-6" />} title="No Active Event" description="Select an event to manage its schedule." />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Event Rundown"
        subtitle="Drag rows to reorder activities or auto-sort chronologically."
        actions={
          <>
            <div className="flex items-center p-1 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-lg no-print">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${viewMode === 'table' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'}`}
              >
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('timeline')}
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${viewMode === 'timeline' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'}`}
              >
                Timeline
              </button>
            </div>
            {canEdit && (
              <Button variant="secondary" size="sm" onClick={handleSortByTime} disabled={bundle.rundown.length < 2}>
                <ArrowUpDown className="w-4 h-4" />
                <span>Sort by Time</span>
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => exportRowsToExcel(`${activeEvent.name}_Rundown.xlsx`, 'Rundown', bundle.rundown.map((r) => ({ Day: r.dayLabel, Start: r.startTime, End: r.endTime, Activity: r.activityName, Division: r.division, PIC: r.picName, Status: r.status })))}>
              <Download className="w-4 h-4" />
              <span>Excel</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => exportRundownPDF(activeEvent, bundle.rundown)}>
              <FileText className="w-4 h-4" />
              <span>PDF</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </Button>
            {canEdit && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-4 h-4" />
                <span>Add Activity</span>
              </Button>
            )}
          </>
        }
      />

      {viewMode === 'table' ? (
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
                <tr>
                  {canEdit && <th className="w-8 px-3 py-3 no-print"></th>}
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Activity</th>
                  <th className="px-4 py-3">Division & PIC</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  {canEdit && <th className="px-4 py-3 text-right no-print">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {bundle.rundown.length === 0 ? (
                  <tr><td colSpan={canEdit ? 7 : 5} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">No activities scheduled yet.</td></tr>
                ) : (
                  bundle.rundown.map((r, idx) => (
                    <tr
                      key={r.id}
                      draggable={canEdit}
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDrop(idx)}
                      className="hover:bg-[var(--surface-subtle)]/40 transition-colors"
                    >
                      {canEdit && (
                        <td className="px-3 py-3 text-[var(--text-muted)] cursor-grab no-print">
                          <GripVertical className="w-4 h-4" />
                        </td>
                      )}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-[var(--accent-primary)] tabular-nums">{r.startTime} – {r.endTime}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{r.dayLabel || 'Day 1'} · {r.duration || '-'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--text-primary)]">{r.activityName}</div>
                        {r.description && <div className="text-xs text-[var(--text-muted)] line-clamp-1">{r.description}</div>}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="text-[var(--text-primary)] font-medium">{r.division || '-'}</div>
                        <div className="text-[var(--text-muted)]">{r.picName || '-'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{r.location || '-'}</td>
                      <td className="px-4 py-3"><StatusLabel value={r.status} /></td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(r)}><Edit2 className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(r)}><Trash2 className="w-3.5 h-3.5 text-red-600" /></Button>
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
        <div className="space-y-4">
          {bundle.rundown.length === 0 ? (
            <EmptyState icon={<Clock className="w-6 h-6" />} title="No Activities" description="Add schedule activities to view the timeline." />
          ) : (
            bundle.rundown.map((r) => (
              <div key={r.id} className="flex gap-4 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-5">
                <div className="w-24 shrink-0 text-right pr-4 border-r border-[var(--border-subtle)]">
                  <div className="font-mono text-sm font-bold text-[var(--accent-primary)] tabular-nums">{r.startTime}</div>
                  <div className="font-mono text-xs text-[var(--text-muted)] tabular-nums">{r.endTime}</div>
                  <div className="text-[11px] font-medium text-[var(--text-secondary)] mt-1">{r.dayLabel}</div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-xl text-[var(--text-primary)]">{r.activityName}</h3>
                    <StatusLabel value={r.status} />
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">{r.description || 'No description provided.'}</p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                    <span>Location: <strong className="text-[var(--text-secondary)]">{r.location || '-'}</strong></span>
                    <span>Division: <strong className="text-[var(--text-secondary)]">{r.division || '-'}</strong></span>
                    <span>PIC: <strong className="text-[var(--text-secondary)]">{r.picName || '-'}</strong></span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Activity' : 'Add Rundown Activity'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Activity Name" required>
              <input className={inputCls} required value={form.activityName} onChange={(e) => setForm({ ...form, activityName: e.target.value })} />
            </Field>
            <Field label="Day Label">
              <input className={inputCls} placeholder="e.g. Day 1, Today" value={form.dayLabel} onChange={(e) => setForm({ ...form, dayLabel: e.target.value })} />
            </Field>
            <Field label="Start Time" required>
              <input className={inputCls} type="time" required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </Field>
            <Field label="End Time" required>
              <input className={inputCls} type="time" required value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
            </Field>
            <Field label="Duration">
              <input className={inputCls} placeholder="e.g. 2h" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
            </Field>
            <Field label="Status">
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as RundownStatus })}>
                {RUNDOWN_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Responsible Division">
              <select className={inputCls} value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })}>
                {COMMITTEE_POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="PIC Name">
              <input className={inputCls} value={form.picName} onChange={(e) => setForm({ ...form, picName: e.target.value })} />
            </Field>
          </div>
          <Field label="Location">
            <input className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </Field>
          <Field label="Activity Description">
            <textarea className={inputCls} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Activity'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Activity"
        message={`Delete "${deleteTarget?.activityName}" from the event rundown?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
