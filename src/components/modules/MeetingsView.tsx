import React, { useState } from 'react';
import { Plus, ClipboardList, FileText, Edit2, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { upsertSubItem, deleteSubItem } from '../../lib/firestore-service.ts';
import { canEditModule } from '../../lib/constants.ts';
import { exportMeetingMinutesPDF } from '../../lib/exports.ts';
import type { TechnicalMeetingRecord } from '../../types/index.ts';
import { Button, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader } from '../ui/Primitives.tsx';

export const MeetingsView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, notify } = useApp();
  const canEdit = canEditModule(profile?.role || 'committee_member', 'meetings');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TechnicalMeetingRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TechnicalMeetingRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    meetingDate: new Date().toISOString().slice(0, 10),
    location: '',
    chairperson: '',
    participantsList: '',
    attendanceCount: 0,
    agenda: '',
    minutes: '',
    decisions: '',
    followUpTasks: '',
    attachmentName: '',
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: 'Technical Meeting',
      meetingDate: new Date().toISOString().slice(0, 10),
      location: activeEvent?.venue || '',
      chairperson: profile?.displayName || '',
      participantsList: '',
      attendanceCount: 0,
      agenda: '',
      minutes: '',
      decisions: '',
      followUpTasks: '',
      attachmentName: '',
    });
    setModalOpen(true);
  };

  const openEdit = (m: TechnicalMeetingRecord) => {
    setEditing(m);
    setForm({
      title: m.title,
      meetingDate: m.meetingDate,
      location: m.location || '',
      chairperson: m.chairperson || '',
      participantsList: m.participantsList || '',
      attendanceCount: m.attendanceCount ?? 0,
      agenda: m.agenda || '',
      minutes: m.minutes || '',
      decisions: m.decisions || '',
      followUpTasks: m.followUpTasks || '',
      attachmentName: m.attachmentName || '',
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
        'meetings',
        'mtg',
        { ...form, attendanceCount: Number(form.attendanceCount) || 0 },
        profile.uid,
        editing?.id,
        profile.displayName,
        'Technical Meeting',
        form.title
      );
      setModalOpen(false);
      await refreshBundle();
      notify(editing ? 'Meeting minutes updated.' : 'Meeting record saved.');
    } catch {
      notify('Unable to save meeting record.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !activeEvent || !profile) return;
    try {
      await deleteSubItem(activeEvent.id, 'meetings', deleteTarget.id, profile.uid, profile.displayName, 'Technical Meeting', deleteTarget.title);
      setDeleteTarget(null);
      await refreshBundle();
      notify('Meeting record removed.');
    } catch {
      notify('Unable to remove meeting.', 'error');
    }
  };

  if (!activeEvent) {
    return <EmptyState icon={<ClipboardList className="w-6 h-6" />} title="No Active Event" description="Select an event to manage technical meetings." />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Technical Meeting"
        subtitle="Record agendas, attendance, decisions, follow-up actions, and export printable minutes."
        actions={canEdit ? <Button size="sm" onClick={openCreate}><Plus className="w-4 h-4" /><span>New Meeting</span></Button> : undefined}
      />

      {bundle.meetings.length === 0 ? (
        <EmptyState icon={<ClipboardList className="w-6 h-6" />} title="No Technical Meetings Yet" description="Create a technical meeting record to track rules briefings, official draws, and decisions." action={canEdit ? <Button onClick={openCreate}>Create Meeting</Button> : undefined} />
      ) : (
        <div className="space-y-4">
          {bundle.meetings.map((m) => (
            <div key={m.id} className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-[var(--accent-primary)] font-semibold">{m.meetingDate} · {m.location || 'Venue TBA'}</div>
                  <h3 className="font-display font-bold text-2xl text-[var(--text-primary)] mt-0.5">{m.title}</h3>
                  <div className="text-xs text-[var(--text-muted)] mt-1">Chair: {m.chairperson || '-'} · Attendance: {m.attendanceCount ?? 0}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button variant="secondary" size="sm" onClick={() => exportMeetingMinutesPDF(activeEvent, m)}>
                    <FileText className="w-4 h-4" />
                    <span>Minutes PDF</span>
                  </Button>
                  {canEdit && (
                    <>
                      <Button variant="ghost" size="sm" onClick={() => openEdit(m)}><Edit2 className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(m)}><Trash2 className="w-3.5 h-3.5 text-red-600" /></Button>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="font-semibold text-[var(--text-primary)] mb-1">Agenda</div>
                  <p className="text-[var(--text-secondary)] whitespace-pre-line">{m.agenda || '-'}</p>
                </div>
                <div>
                  <div className="font-semibold text-[var(--text-primary)] mb-1">Official Decisions</div>
                  <p className="text-[var(--text-secondary)] whitespace-pre-line">{m.decisions || '-'}</p>
                </div>
                <div>
                  <div className="font-semibold text-[var(--text-primary)] mb-1">Minutes</div>
                  <p className="text-[var(--text-secondary)] whitespace-pre-line">{m.minutes || '-'}</p>
                </div>
                <div>
                  <div className="font-semibold text-[var(--text-primary)] mb-1">Follow-Up Tasks</div>
                  <p className="text-[var(--text-secondary)] whitespace-pre-line">{m.followUpTasks || '-'}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Technical Meeting' : 'New Technical Meeting'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Title" required><input className={inputCls} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Meeting Date" required><input className={inputCls} type="date" required value={form.meetingDate} onChange={(e) => setForm({ ...form, meetingDate: e.target.value })} /></Field>
            <Field label="Location"><input className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
            <Field label="Chairperson"><input className={inputCls} value={form.chairperson} onChange={(e) => setForm({ ...form, chairperson: e.target.value })} /></Field>
            <Field label="Attendance Count"><input className={inputCls} type="number" min={0} value={form.attendanceCount} onChange={(e) => setForm({ ...form, attendanceCount: Number(e.target.value) })} /></Field>
            <Field label="Attachment Ref"><input className={inputCls} placeholder="e.g. TM_Attendance_Scan.pdf" value={form.attachmentName} onChange={(e) => setForm({ ...form, attachmentName: e.target.value })} /></Field>
          </div>
          <Field label="Participants List"><textarea className={inputCls} rows={2} value={form.participantsList} onChange={(e) => setForm({ ...form, participantsList: e.target.value })} /></Field>
          <Field label="Agenda"><textarea className={inputCls} rows={2} value={form.agenda} onChange={(e) => setForm({ ...form, agenda: e.target.value })} /></Field>
          <Field label="Minutes"><textarea className={inputCls} rows={3} value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} /></Field>
          <Field label="Official Decisions"><textarea className={inputCls} rows={2} value={form.decisions} onChange={(e) => setForm({ ...form, decisions: e.target.value })} /></Field>
          <Field label="Follow-Up Tasks"><textarea className={inputCls} rows={2} value={form.followUpTasks} onChange={(e) => setForm({ ...form, followUpTasks: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Minutes'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Meeting Record" message={`Delete "${deleteTarget?.title}"?`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
