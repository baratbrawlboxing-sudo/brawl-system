import React, { useState } from 'react';
import { Plus, ShieldCheck, AlertTriangle, Edit2, Trash2, Download } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { upsertSubItem, deleteSubItem } from '../../lib/firestore-service.ts';
import { canEditModule } from '../../lib/constants.ts';
import { exportLegalDocPDF } from '../../lib/letter-templates.ts';
import type { LegalDocumentRecord, LegalStatus } from '../../types/index.ts';
import { Button, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader, StatusLabel } from '../ui/Primitives.tsx';

const LEGAL_STATUSES: LegalStatus[] = ['Not Submitted', 'Submitted', 'Under Review', 'Approved', 'Expiring Soon', 'Expired', 'Rejected'];

export const LegalView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, notify } = useApp();
  const canEdit = canEditModule(profile?.role || 'committee_member', 'legal');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LegalDocumentRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LegalDocumentRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    documentName: '',
    issuingInstitution: '',
    documentNumber: '',
    submissionDate: '',
    approvalDate: '',
    expirationDate: '',
    responsiblePerson: '',
    attachmentName: '',
    status: 'Submitted' as LegalStatus,
    notes: '',
  });

  const warnings = bundle.legalDocs.filter((d) => ['Not Submitted', 'Expiring Soon', 'Expired', 'Rejected'].includes(d.status));

  const openCreate = () => {
    setEditing(null);
    setForm({
      documentName: '',
      issuingInstitution: '',
      documentNumber: '',
      submissionDate: new Date().toISOString().slice(0, 10),
      approvalDate: '',
      expirationDate: '',
      responsiblePerson: profile?.displayName || '',
      attachmentName: '',
      status: 'Submitted',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (d: LegalDocumentRecord) => {
    setEditing(d);
    setForm({
      documentName: d.documentName,
      issuingInstitution: d.issuingInstitution,
      documentNumber: d.documentNumber || '',
      submissionDate: d.submissionDate || '',
      approvalDate: d.approvalDate || '',
      expirationDate: d.expirationDate || '',
      responsiblePerson: d.responsiblePerson || '',
      attachmentName: d.attachmentName || '',
      status: d.status,
      notes: d.notes || '',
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
        'legal_documents',
        'leg',
        form,
        profile.uid,
        editing?.id,
        profile.displayName,
        'Legal',
        `${form.documentName} (${form.status})`
      );
      setModalOpen(false);
      await refreshBundle();
      notify(editing ? 'Permit updated.' : 'Permit record added.');
    } catch {
      notify('Unable to save legal document.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !activeEvent || !profile) return;
    try {
      await deleteSubItem(activeEvent.id, 'legal_documents', deleteTarget.id, profile.uid, profile.displayName, 'Legal', deleteTarget.documentName);
      setDeleteTarget(null);
      await refreshBundle();
      notify('Permit deleted.');
    } catch {
      notify('Unable to delete permit.', 'error');
    }
  };

  if (!activeEvent) {
    return <EmptyState icon={<ShieldCheck className="w-6 h-6" />} title="No Active Event" description="Select an event to track legal compliance." />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Legal & Permissions"
        subtitle="Track event permits, sports recommendations, venue approvals, and security coordination."
        actions={canEdit ? <Button size="sm" onClick={openCreate}><Plus className="w-4 h-4" /><span>Add Permit</span></Button> : undefined}
      />

      {warnings.length > 0 && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span><strong>{warnings.length} Compliance Alert(s):</strong> {warnings.map((w) => `${w.documentName} (${w.status})`).join(' · ')}</span>
        </div>
      )}

      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Document & Number</th>
                <th className="px-4 py-3">Issuing Institution</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Responsible</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {bundle.legalDocs.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">No permits tracked yet.</td></tr>
              ) : (
                bundle.legalDocs.map((d) => (
                  <tr key={d.id} className="hover:bg-[var(--surface-subtle)]/40">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[var(--text-primary)]">{d.documentName}</div>
                      <div className="text-xs font-mono text-[var(--text-muted)]">{d.documentNumber || 'No number'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{d.issuingInstitution}</td>
                    <td className="px-4 py-3 text-xs text-[var(--text-secondary)] tabular-nums">
                      <div>Approved: {d.approvalDate || '-'}</div>
                      <div className="text-[var(--text-muted)]">Expires: {d.expirationDate || '-'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{d.responsiblePerson || '-'}</td>
                    <td className="px-4 py-3"><StatusLabel value={d.status} /></td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        title="Unduh PDF berkop resmi"
                        onClick={async () => {
                          try {
                            await exportLegalDocPDF(activeEvent, d);
                            notify(`PDF "${d.documentName}" berhasil diunduh.`);
                          } catch {
                            notify('Gagal mengunduh PDF izin.', 'error');
                          }
                        }}
                      >
                        <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      </Button>
                      {canEdit && (
                        <>
                          <Button variant="ghost" size="sm" onClick={() => openEdit(d)}><Edit2 className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(d)}><Trash2 className="w-3.5 h-3.5 text-red-600" /></Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Legal Permit' : 'Add Legal Permit'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Document Name" required><input className={inputCls} required value={form.documentName} onChange={(e) => setForm({ ...form, documentName: e.target.value })} /></Field>
            <Field label="Issuing Institution" required><input className={inputCls} required value={form.issuingInstitution} onChange={(e) => setForm({ ...form, issuingInstitution: e.target.value })} /></Field>
            <Field label="Document Number"><input className={inputCls} value={form.documentNumber} onChange={(e) => setForm({ ...form, documentNumber: e.target.value })} /></Field>
            <Field label="Approval Status">
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as LegalStatus })}>
                {LEGAL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Submission Date"><input className={inputCls} type="date" value={form.submissionDate} onChange={(e) => setForm({ ...form, submissionDate: e.target.value })} /></Field>
            <Field label="Approval Date"><input className={inputCls} type="date" value={form.approvalDate} onChange={(e) => setForm({ ...form, approvalDate: e.target.value })} /></Field>
            <Field label="Expiration Date"><input className={inputCls} type="date" value={form.expirationDate} onChange={(e) => setForm({ ...form, expirationDate: e.target.value })} /></Field>
            <Field label="Responsible Person"><input className={inputCls} value={form.responsiblePerson} onChange={(e) => setForm({ ...form, responsiblePerson: e.target.value })} /></Field>
          </div>
          <Field label="Notes"><textarea className={inputCls} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Permit'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Permit" message={`Delete "${deleteTarget?.documentName}"?`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
