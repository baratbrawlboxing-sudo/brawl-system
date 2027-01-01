import React, { useMemo, useState } from 'react';
import { Plus, Camera, Video, ExternalLink, Trash2, Edit2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { upsertSubItem, deleteSubItem } from '../../lib/firestore-service.ts';
import { canEditModule, DOCUMENTATION_CATEGORIES, safeUrl } from '../../lib/constants.ts';
import type { DocumentationItemRecord } from '../../types/index.ts';
import { Button, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader } from '../ui/Primitives.tsx';

export const DocumentationView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, notify } = useApp();
  const canEdit = canEditModule(profile?.role || 'committee_member', 'documentation');

  const [catFilter, setCatFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentationItemRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentationItemRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: DOCUMENTATION_CATEGORIES[0],
    mediaType: 'Photo' as 'Photo' | 'Video',
    caption: '',
    captureDate: new Date().toISOString().slice(0, 10),
    mediaUrl: '',
    fileName: '',
  });

  const filtered = useMemo(
    () => bundle.documentation.filter((d) => catFilter === 'All' || d.category === catFilter),
    [bundle.documentation, catFilter]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !activeEvent) return;
    setSaving(true);
    try {
      await upsertSubItem(
        activeEvent.id,
        'documentation',
        'meddoc',
        { ...form, uploadedBy: profile.displayName },
        profile.uid,
        editing?.id,
        profile.displayName,
        'Documentation',
        `${form.mediaType}: ${form.title}`
      );
      setModalOpen(false);
      setEditing(null);
      await refreshBundle();
      notify(editing ? 'Documentation item updated.' : 'Documentation item added.');
    } catch {
      notify('Unable to save documentation item.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !activeEvent || !profile) return;
    try {
      await deleteSubItem(activeEvent.id, 'documentation', deleteTarget.id, profile.uid, profile.displayName, 'Documentation', deleteTarget.title);
      setDeleteTarget(null);
      await refreshBundle();
      notify('Item removed.');
    } catch {
      notify('Unable to remove item.', 'error');
    }
  };

  if (!activeEvent) {
    return <EmptyState icon={<Camera className="w-6 h-6" />} title="No Active Event" description="Select an event to organize media documentation." />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Documentation"
        subtitle="Catalog photos, videos, captions, and links organized by event phase."
        actions={
          canEdit ? (
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setForm({ title: '', category: DOCUMENTATION_CATEGORIES[0], mediaType: 'Photo', caption: '', captureDate: new Date().toISOString().slice(0, 10), mediaUrl: '', fileName: '' });
                setModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Add Media Entry</span>
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setCatFilter('All')} className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${catFilter === 'All' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'}`}>
          All ({bundle.documentation.length})
        </button>
        {DOCUMENTATION_CATEGORIES.map((c) => (
          <button key={c} type="button" onClick={() => setCatFilter(c)} className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${catFilter === c ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'}`}>
            {c}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Camera className="w-6 h-6" />} title="No Media Entries" description="Add photo or video documentation entries with captions and cloud storage links." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const url = safeUrl(item.mediaUrl);
            return (
              <div key={item.id} className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-[16/10] bg-[var(--surface-subtle)] relative flex items-center justify-center overflow-hidden">
                  {url && item.mediaType === 'Photo' ? (
                    <img src={url} alt={item.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center text-[var(--text-muted)]">
                      {item.mediaType === 'Video' ? <Video className="w-8 h-8 mb-1" /> : <Camera className="w-8 h-8 mb-1" />}
                      <span className="text-[11px] font-medium">{item.mediaType}</span>
                    </div>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-[var(--accent-primary)]">{item.category}</div>
                    <h3 className="font-display font-bold text-lg text-[var(--text-primary)] mt-0.5 leading-snug">{item.title}</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-2">{item.caption || 'No caption.'}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span className="tabular-nums">{item.captureDate || '-'}</span>
                    <div className="flex items-center gap-1">
                      {url && (
                        <a href={url} target="_blank" rel="noopener noreferrer" className="p-1.5 text-[var(--accent-primary)] hover:bg-[var(--surface-subtle)] rounded" title="Open media">
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(item);
                              setForm({
                                title: item.title,
                                category: item.category,
                                mediaType: item.mediaType,
                                caption: item.caption || '',
                                captureDate: item.captureDate || new Date().toISOString().slice(0, 10),
                                mediaUrl: item.mediaUrl || '',
                                fileName: item.fileName || '',
                              });
                              setModalOpen(true);
                            }}
                            className="p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] rounded cursor-pointer"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => setDeleteTarget(item)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer" title="Delete">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} title={editing ? 'Edit Documentation Media' : 'Add Documentation Media'}>
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Title" required><input className={inputCls} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Category">
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {DOCUMENTATION_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Media Type">
              <select className={inputCls} value={form.mediaType} onChange={(e) => setForm({ ...form, mediaType: e.target.value as 'Photo' | 'Video' })}>
                <option value="Photo">Photo</option>
                <option value="Video">Video</option>
              </select>
            </Field>
          </div>
          <Field label="Capture Date"><input className={inputCls} type="date" value={form.captureDate} onChange={(e) => setForm({ ...form, captureDate: e.target.value })} /></Field>
          <Field label="Media URL (HTTPS)"><input className={inputCls} type="url" placeholder="https://..." value={form.mediaUrl} onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })} /></Field>
          <Field label="Caption"><textarea className={inputCls} rows={2} value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => { setModalOpen(false); setEditing(null); }}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save Changes' : 'Save Entry'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Media Entry" message={`Delete "${deleteTarget?.title}"?`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
