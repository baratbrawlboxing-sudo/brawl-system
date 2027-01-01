import React, { useState } from 'react';
import { Plus, Edit2, Copy, Archive, Trash2, Calendar, MapPin, Database } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { saveEvent, removeEvent } from '../../lib/firestore-service.ts';
import { canEditModule } from '../../lib/constants.ts';
import type { EventRecord, EventStatus } from '../../types/index.ts';
import { Button, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader, StatusLabel } from '../ui/Primitives.tsx';
import { SeedDataModal } from '../modals/SeedDataModal.tsx';

const EVENT_STATUSES: EventStatus[] = ['Planning', 'Preparation', 'Ready', 'Ongoing', 'Completed', 'Archived'];

const blankForm = {
  name: '',
  edition: '2027 Edition',
  organizer: 'Brawl Boxing Camp',
  director: '',
  coordinator: '',
  dateLabel: '',
  startDate: '',
  endDate: '',
  venue: '',
  description: '',
  status: 'Planning' as EventStatus,
  targetParticipants: 50,
  targetMatches: 25,
};

export const EventsView: React.FC = () => {
  const { profile, events, activeEvent, selectEvent, refreshEvents, notify } = useApp();
  const canEdit = canEditModule(profile?.role || 'committee_member', 'events');
  const isSuper = profile?.role === 'super_admin';

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<EventRecord | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [seedOpen, setSeedOpen] = useState(false);

  const visibleEvents = events.filter((e) => (showArchived ? true : !e.archived && e.status !== 'Archived'));

  const openCreate = () => {
    setEditingId(undefined);
    setForm({ ...blankForm, director: profile?.displayName || '' });
    setModalOpen(true);
  };

  const openEdit = (ev: EventRecord) => {
    setEditingId(ev.id);
    setForm({
      name: ev.name,
      edition: ev.edition || '',
      organizer: ev.organizer || 'Brawl Boxing Camp',
      director: ev.director || '',
      coordinator: ev.coordinator || '',
      dateLabel: ev.dateLabel || '',
      startDate: ev.startDate || '',
      endDate: ev.endDate || '',
      venue: ev.venue || '',
      description: ev.description || '',
      status: ev.status,
      targetParticipants: ev.targetParticipants || 50,
      targetMatches: ev.targetMatches || 25,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !form.name.trim()) return;
    setSaving(true);
    try {
      const id = await saveEvent(
        {
          ...form,
          targetParticipants: Number(form.targetParticipants) || 50,
          targetMatches: Number(form.targetMatches) || 25,
          archived: form.status === 'Archived',
        },
        profile.uid,
        editingId
      );
      await refreshEvents(id);
      setModalOpen(false);
      notify(editingId ? 'Event updated.' : 'New event created.');
    } catch {
      notify('Failed to save event.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (ev: EventRecord) => {
    if (!profile) return;
    try {
      const id = await saveEvent(
        {
          ...ev,
          name: `${ev.name} (Copy)`,
          status: 'Planning',
          archived: false,
        },
        profile.uid
      );
      await refreshEvents(id);
      notify('Event duplicated as a new template.');
    } catch {
      notify('Unable to duplicate event.', 'error');
    }
  };

  const handleArchive = async (ev: EventRecord) => {
    if (!profile) return;
    try {
      await saveEvent({ ...ev, status: 'Archived', archived: true }, profile.uid, ev.id);
      await refreshEvents();
      notify('Event archived.');
    } catch {
      notify('Unable to archive event.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await removeEvent(deleteTarget.id);
      setDeleteTarget(null);
      await refreshEvents();
      notify('Event deleted.');
    } catch {
      notify('Failed to delete event.', 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Event Management"
        subtitle="Manage independent boxing championships, editions, targets, and lifecycle statuses."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setShowArchived((s) => !s)}>
              {showArchived ? 'Hide Archived' : 'Show Archived'}
            </Button>
            {canEdit && (
              <>
                <Button variant="secondary" size="sm" onClick={() => setSeedOpen(true)}>
                  <Database className="w-4 h-4" />
                  <span>Generate Data Lengkap</span>
                </Button>
                <Button size="sm" onClick={openCreate}>
                  <Plus className="w-4 h-4" />
                  <span>Create Event</span>
                </Button>
              </>
            )}
          </>
        }
      />

      {visibleEvents.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-6 h-6" />}
          title="No Active Events"
          description="Create a new boxing event to organize athletes, fight cards, committee teams, and reports independently."
          action={canEdit ? <Button onClick={openCreate}>Create First Event</Button> : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleEvents.map((ev) => {
            const isSelected = ev.id === activeEvent?.id;
            return (
              <div
                key={ev.id}
                className={`bg-[var(--surface-card)] border rounded-xl p-6 flex flex-col justify-between transition-colors ${
                  isSelected ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]' : 'border-[var(--border-subtle)]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold text-[var(--text-muted)]">{ev.edition || 'Championship'}</div>
                      <h3 className="font-display font-bold text-2xl text-[var(--text-primary)] mt-0.5 leading-tight">
                        {ev.name}
                      </h3>
                    </div>
                    <StatusLabel value={ev.status} />
                  </div>

                  <p className="text-xs text-[var(--text-secondary)] mt-3 line-clamp-2">
                    {ev.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                    <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <Calendar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      <span className="truncate">{ev.dateLabel || ev.startDate || 'TBA'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <MapPin className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      <span className="truncate">{ev.venue || 'TBA'}</span>
                    </div>
                    <div className="text-[var(--text-muted)]">
                      Director: <span className="text-[var(--text-primary)] font-medium">{ev.director || '-'}</span>
                    </div>
                    <div className="text-[var(--text-muted)] tabular-nums">
                      Targets: <span className="text-[var(--text-primary)] font-medium">{ev.targetParticipants} Athletes · {ev.targetMatches} Bouts</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant={isSelected ? 'secondary' : 'primary'}
                    onClick={() => {
                      selectEvent(ev.id);
                      notify(`Switched active event to ${ev.name}.`, 'info');
                    }}
                  >
                    {isSelected ? 'Active Workspace' : 'Set Active'}
                  </Button>
                  {canEdit && (
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(ev)} title="Edit">
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDuplicate(ev)} title="Duplicate as template">
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                      {ev.status !== 'Archived' && (
                        <Button variant="ghost" size="sm" onClick={() => handleArchive(ev)} title="Archive">
                          <Archive className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {isSuper && (
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(ev)} title="Delete">
                          <Trash2 className="w-3.5 h-3.5 text-red-600" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Event' : 'Create New Event'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Event Name" required>
              <input className={inputCls} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Event Edition">
              <input className={inputCls} value={form.edition} onChange={(e) => setForm({ ...form, edition: e.target.value })} />
            </Field>
            <Field label="Organizer">
              <input className={inputCls} value={form.organizer} onChange={(e) => setForm({ ...form, organizer: e.target.value })} />
            </Field>
            <Field label="Event Status">
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as EventStatus })}>
                {EVENT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Event Director">
              <input className={inputCls} value={form.director} onChange={(e) => setForm({ ...form, director: e.target.value })} />
            </Field>
            <Field label="Event Coordinator">
              <input className={inputCls} value={form.coordinator} onChange={(e) => setForm({ ...form, coordinator: e.target.value })} />
            </Field>
            <Field label="Date Label (Display)">
              <input className={inputCls} placeholder="e.g. 12 – 13 September 2027" value={form.dateLabel} onChange={(e) => setForm({ ...form, dateLabel: e.target.value })} />
            </Field>
            <Field label="Event Venue">
              <input className={inputCls} placeholder="e.g. Omera Land, Rancabungur" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
            </Field>
            <Field label="Target Participants">
              <input className={inputCls} type="number" min={0} max={5000} value={form.targetParticipants} onChange={(e) => setForm({ ...form, targetParticipants: Number(e.target.value) })} />
            </Field>
            <Field label="Target Matches">
              <input className={inputCls} type="number" min={0} max={2500} value={form.targetMatches} onChange={(e) => setForm({ ...form, targetMatches: Number(e.target.value) })} />
            </Field>
          </div>
          <Field label="Event Description">
            <textarea className={inputCls} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Event'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Event"
        message={`Permanently delete "${deleteTarget?.name}"? All linked data visibility will be removed.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
      <SeedDataModal open={seedOpen} onClose={() => setSeedOpen(false)} defaultMode="new_event" />
    </div>
  );
};
