import React, { useMemo, useState } from 'react';
import { Plus, FolderOpen, Search, Edit2, Trash2, ExternalLink, FileText, Download } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { upsertSubItem, deleteSubItem } from '../../lib/firestore-service.ts';
import { canEditModule, DOCUMENT_CATEGORIES, safeUrl } from '../../lib/constants.ts';
import { LETTER_TEMPLATES, exportDocumentRecordPDF, exportLetterPDF } from '../../lib/letter-templates.ts';
import { LETTERHEAD_IMAGE_PATH } from '../../lib/letterhead.ts';
import type { DocumentItemRecord, DocumentStatus } from '../../types/index.ts';
import { Button, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader, StatusLabel } from '../ui/Primitives.tsx';

const DOC_STATUSES: DocumentStatus[] = ['Not Available', 'Draft', 'Under Review', 'Approved', 'Rejected', 'Completed'];

export const DocumentsView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, globalSearch, notify } = useApp();
  const canEdit = canEditModule(profile?.role || 'committee_member', 'documents');

  const [selectedCat, setSelectedCat] = useState('All');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentItemRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentItemRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [archivingLetter, setArchivingLetter] = useState(false);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);
  const [selectedTplId, setSelectedTplId] = useState(LETTER_TEMPLATES[0].id);
  const [letterForm, setLetterForm] = useState({
    letterNo: '001/BRAWL-PAN/VII/2027',
    cityDate: 'Bogor, 28 Juli 2027',
    subject: LETTER_TEMPLATES[0].defaultSubject,
    recipient: LETTER_TEMPLATES[0].defaultRecipient,
    body: '',
    signerRole: 'Event Director',
    signerName: '',
  });

  const [form, setForm] = useState({
    title: '',
    categoryCode: '01',
    folder: 'General',
    fileName: '',
    fileType: 'PDF',
    fileUrl: '',
    status: 'Draft' as DocumentStatus,
    notes: '',
  });

  const completionByCat = useMemo(() => {
    const doneSet = new Set(bundle.documents.filter((d) => ['Approved', 'Completed'].includes(d.status)).map((d) => d.categoryCode));
    return doneSet;
  }, [bundle.documents]);

  const filtered = useMemo(() => {
    const q = (search || globalSearch).trim().toLowerCase();
    return bundle.documents.filter((d) => {
      if (selectedCat !== 'All' && d.categoryCode !== selectedCat) return false;
      if (q && !`${d.title} ${d.categoryName} ${d.folder || ''} ${d.fileName || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [bundle.documents, selectedCat, search, globalSearch]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      categoryCode: selectedCat === 'All' ? '01' : selectedCat,
      folder: 'General',
      fileName: '',
      fileType: 'PDF',
      fileUrl: '',
      status: 'Draft',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (d: DocumentItemRecord) => {
    setEditing(d);
    setForm({
      title: d.title,
      categoryCode: d.categoryCode,
      folder: d.folder || 'General',
      fileName: d.fileName || '',
      fileType: d.fileType || 'PDF',
      fileUrl: d.fileUrl || '',
      status: d.status,
      notes: d.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !activeEvent) return;
    const cat = DOCUMENT_CATEGORIES.find((c) => c.code === form.categoryCode) || DOCUMENT_CATEGORIES[0];
    setSaving(true);
    try {
      await upsertSubItem(
        activeEvent.id,
        'documents',
        'doc',
        {
          title: form.title.trim().slice(0, 200),
          categoryCode: cat.code,
          categoryName: cat.name,
          folder: form.folder.trim().slice(0, 100),
          fileName: form.fileName.trim().slice(0, 200),
          fileType: form.fileType,
          fileSize: 0,
          fileUrl: form.fileUrl.trim().slice(0, 500),
          status: form.status,
          uploadedBy: profile.displayName,
          uploadedDate: new Date().toISOString().slice(0, 10),
          notes: form.notes.trim().slice(0, 600),
        },
        profile.uid,
        editing?.id,
        profile.displayName,
        'Documents',
        `${cat.code}. ${form.title.trim()}`
      );
      setModalOpen(false);
      await refreshBundle();
      notify(editing ? 'Document updated.' : 'Document record added.');
    } catch {
      notify('Unable to save document.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !activeEvent || !profile) return;
    try {
      await deleteSubItem(activeEvent.id, 'documents', deleteTarget.id, profile.uid, profile.displayName, 'Documents', deleteTarget.title);
      setDeleteTarget(null);
      await refreshBundle();
      notify('Document removed.');
    } catch {
      notify('Unable to remove document.', 'error');
    }
  };

  if (!activeEvent) {
    return <EmptyState icon={<FolderOpen className="w-6 h-6" />} title="No Active Event" description="Select an event to manage documents." />;
  }

  const pctComplete = Math.round((completionByCat.size / DOCUMENT_CATEGORIES.length) * 100);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Documents"
        subtitle={`15-category repository · ${completionByCat.size} of 15 categories approved (${pctComplete}%).`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const tpl = LETTER_TEMPLATES.find((t) => t.id === selectedTplId) || LETTER_TEMPLATES[0];
                setLetterForm({
                  letterNo: '001/BRAWL-PAN/VII/2027',
                  cityDate: 'Bogor, 28 Juli 2027',
                  subject: tpl.defaultSubject,
                  recipient: tpl.defaultRecipient,
                  body: tpl.buildBody(activeEvent, tpl.defaultRecipient, '001/BRAWL-PAN/VII/2027', 'Bogor, 28 Juli 2027'),
                  signerRole: 'Event Director',
                  signerName: activeEvent.director || profile?.displayName || 'Event Director',
                });
                setLetterOpen(true);
              }}
            >
              <FileText className="w-4 h-4" />
              <span>Template Contoh Surat</span>
            </Button>
            {canEdit && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-4 h-4" />
                <span>Add Document</span>
              </Button>
            )}
          </div>
        }
      />

      {/* Completion Strip */}
      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-4">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-semibold text-[var(--text-primary)]">Category Completion Progress</span>
          <span className="font-mono font-bold text-[var(--accent-primary)] tabular-nums">{pctComplete}%</span>
        </div>
        <div className="h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
          <div className="h-full bg-[var(--accent-primary)] rounded-full transition-all duration-300" style={{ width: `${pctComplete}%` }} />
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCat('All')}
            className={`px-2.5 py-1 text-xs rounded-md font-medium cursor-pointer ${selectedCat === 'All' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'}`}
          >
            All ({bundle.documents.length})
          </button>
          {DOCUMENT_CATEGORIES.map((c) => {
            const count = bundle.documents.filter((d) => d.categoryCode === c.code).length;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => setSelectedCat(c.code)}
                className={`px-2.5 py-1 text-xs rounded-md font-medium cursor-pointer ${selectedCat === c.code ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
              >
                {c.code}. {c.name} {count > 0 ? `(${count})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input className={`${inputCls} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, folder, filename..." />
        </div>
      </div>

      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Document</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Folder / Type</th>
                <th className="px-4 py-3">Uploaded By</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">No documents in this category yet.</td></tr>
              ) : (
                filtered.map((d) => {
                  const link = safeUrl(d.fileUrl);
                  return (
                    <tr key={d.id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--text-primary)]">{d.title}</div>
                        <div className="text-xs text-[var(--text-muted)]">{d.fileName || 'No filename recorded'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{d.categoryCode}. {d.categoryName}</td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{d.folder || 'General'} · {d.fileType || 'PDF'}</td>
                      <td className="px-4 py-3 text-xs">
                        <div className="text-[var(--text-primary)]">{d.uploadedBy || '-'}</div>
                        <div className="text-[var(--text-muted)] tabular-nums">{d.uploadedDate || '-'}</div>
                      </td>
                      <td className="px-4 py-3"><StatusLabel value={d.status} /></td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={downloadingDocId === d.id}
                          title="Unduh PDF berkop resmi"
                          onClick={async () => {
                            setDownloadingDocId(d.id);
                            try {
                              await exportDocumentRecordPDF(activeEvent, d, bundle);
                              notify(`PDF "${d.title}" berhasil diunduh.`);
                            } catch {
                              notify('Gagal membuat PDF dokumen.', 'error');
                            } finally {
                              setDownloadingDocId(null);
                            }
                          }}
                        >
                          <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        </Button>
                        {link && (
                          <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] rounded-lg" title="Open document link">
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {canEdit && (
                          <>
                            <Button variant="ghost" size="sm" onClick={() => openEdit(d)} title="Edit"><Edit2 className="w-3.5 h-3.5" /></Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(d)} title="Delete"><Trash2 className="w-3.5 h-3.5 text-red-600" /></Button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Document' : 'Add Document Record'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Document Title" required>
              <input className={inputCls} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="Category (01–15)">
              <select className={inputCls} value={form.categoryCode} onChange={(e) => setForm({ ...form, categoryCode: e.target.value })}>
                {DOCUMENT_CATEGORIES.map((c) => <option key={c.code} value={c.code}>{c.code}. {c.name}</option>)}
              </select>
            </Field>
            <Field label="Folder">
              <input className={inputCls} value={form.folder} onChange={(e) => setForm({ ...form, folder: e.target.value })} />
            </Field>
            <Field label="File Type">
              <select className={inputCls} value={form.fileType} onChange={(e) => setForm({ ...form, fileType: e.target.value })}>
                {['PDF', 'DOCX', 'XLSX', 'JPG', 'PNG'].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="File Name">
              <input className={inputCls} placeholder="e.g. Proposal_Final_2027.pdf" value={form.fileName} onChange={(e) => setForm({ ...form, fileName: e.target.value })} />
            </Field>
            <Field label="Status">
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as DocumentStatus })}>
                {DOC_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Document Share URL (HTTPS link to Drive / Storage file)">
            <input className={inputCls} type="url" placeholder="https://..." value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} />
          </Field>
          <Field label="Notes">
            <textarea className={inputCls} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Document'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={letterOpen}
        onClose={() => setLetterOpen(false)}
        title="Template Contoh Surat Resmi"
        subtitle="Pilih jenis surat, ubah isi sesuai kebutuhan, lalu unduh PDF berkop resmi."
        wide
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {LETTER_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedTplId(t.id);
                  setLetterForm((prev) => ({
                    ...prev,
                    subject: t.defaultSubject,
                    recipient: t.defaultRecipient,
                    body: t.buildBody(activeEvent, t.defaultRecipient, prev.letterNo, prev.cityDate),
                  }));
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  selectedTplId === t.id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.code}. {t.title}
              </button>
            ))}
          </div>

          {/* Live Kop Surat Preview */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-white p-3 shadow-xs">
            <img
              src={LETTERHEAD_IMAGE_PATH}
              alt="Kop Surat Resmi Brawl Boxing Camp"
              className="w-full h-auto block object-contain"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nomor Surat">
              <input className={inputCls} value={letterForm.letterNo} onChange={(e) => setLetterForm({ ...letterForm, letterNo: e.target.value })} />
            </Field>
            <Field label="Kota & Tanggal">
              <input className={inputCls} value={letterForm.cityDate} onChange={(e) => setLetterForm({ ...letterForm, cityDate: e.target.value })} />
            </Field>
          </div>
          <Field label="Perihal / Subjek">
            <input className={inputCls} value={letterForm.subject} onChange={(e) => setLetterForm({ ...letterForm, subject: e.target.value })} />
          </Field>
          <Field label="Tujuan Surat">
            <textarea className={inputCls} rows={2} value={letterForm.recipient} onChange={(e) => setLetterForm({ ...letterForm, recipient: e.target.value })} />
          </Field>
          <Field label="Isi Surat (Bisa Diedit Bebas)">
            <textarea className={`${inputCls} font-sans leading-relaxed`} rows={10} value={letterForm.body} onChange={(e) => setLetterForm({ ...letterForm, body: e.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Jabatan Penanda Tangan">
              <input className={inputCls} value={letterForm.signerRole} onChange={(e) => setLetterForm({ ...letterForm, signerRole: e.target.value })} />
            </Field>
            <Field label="Nama Penanda Tangan">
              <input className={inputCls} value={letterForm.signerName} onChange={(e) => setLetterForm({ ...letterForm, signerName: e.target.value })} />
            </Field>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setLetterOpen(false)}>Tutup</Button>
            {canEdit && profile && (
              <Button
                variant="secondary"
                type="button"
                disabled={archivingLetter}
                onClick={async () => {
                  const tpl = LETTER_TEMPLATES.find((t) => t.id === selectedTplId) || LETTER_TEMPLATES[0];
                  const cat = DOCUMENT_CATEGORIES.find((c) => c.code === tpl.code) || DOCUMENT_CATEGORIES[0];
                  setArchivingLetter(true);
                  try {
                    const summaryNotes = [
                      `Nomor: ${letterForm.letterNo}`,
                      `Perihal: ${letterForm.subject}`,
                      `Tanggal: ${letterForm.cityDate}`,
                      `Tujuan: ${letterForm.recipient.replace(/\s+/g, ' ').trim()}`,
                      `Penandatangan: ${letterForm.signerName}`,
                    ]
                      .join('\n')
                      .slice(0, 600);
                    await upsertSubItem(
                      activeEvent.id,
                      'documents',
                      'doc',
                      {
                        title: `${tpl.title} — ${letterForm.letterNo}`.slice(0, 200),
                        categoryCode: cat.code,
                        categoryName: cat.name,
                        folder: 'Surat Resmi',
                        fileName: `${tpl.id}_${letterForm.letterNo.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`.slice(0, 200),
                        fileType: 'PDF',
                        fileSize: 0,
                        fileUrl: '',
                        status: 'Draft',
                        uploadedBy: profile.displayName,
                        uploadedDate: new Date().toISOString().slice(0, 10),
                        notes: summaryNotes,
                      },
                      profile.uid,
                      undefined,
                      profile.displayName,
                      'Documents',
                      `Archived letter: ${tpl.title}`
                    );
                    await refreshBundle();
                    notify(`"${tpl.title}" disimpan ke arsip Documents dan siap diunduh PDF-nya.`);
                  } catch {
                    notify('Gagal menyimpan surat ke arsip Documents.', 'error');
                  } finally {
                    setArchivingLetter(false);
                  }
                }}
              >
                <FileText className="w-4 h-4" />
                <span>{archivingLetter ? 'Menyimpan...' : 'Simpan ke Arsip'}</span>
              </Button>
            )}
            <Button
              type="button"
              disabled={downloadingPdf}
              onClick={async () => {
                const tpl = LETTER_TEMPLATES.find((t) => t.id === selectedTplId) || LETTER_TEMPLATES[0];
                setDownloadingPdf(true);
                try {
                  await exportLetterPDF({
                    title: tpl.title,
                    organizer: activeEvent.organizer || 'Brawl Boxing Camp',
                    ...letterForm,
                  });
                  notify(`PDF "${tpl.title}" berkop resmi berhasil diunduh.`);
                } catch {
                  notify('Gagal membuat file PDF surat.', 'error');
                } finally {
                  setDownloadingPdf(false);
                }
              }}
            >
              <Download className="w-4 h-4" />
              <span>{downloadingPdf ? 'Membuat PDF...' : 'Unduh PDF Surat'}</span>
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Document" message={`Delete "${deleteTarget?.title}"?`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
