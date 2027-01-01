import React, { useState } from 'react';
import { Plus, Handshake, Download, Edit2, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { upsertSubItem, deleteSubItem } from '../../lib/firestore-service.ts';
import { canEditModule, formatIDR, SPONSOR_CATEGORIES } from '../../lib/constants.ts';
import { exportRowsToExcel } from '../../lib/exports.ts';
import type { SponsorRecord, SponsorAgreementStatus, SponsorPaymentStatus } from '../../types/index.ts';
import { Button, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader, StatusLabel } from '../ui/Primitives.tsx';

export const SponsorshipView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, notify } = useApp();
  const canEdit = canEditModule(profile?.role || 'committee_member', 'sponsorship');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SponsorRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SponsorRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    sponsorName: '',
    companyName: '',
    contactPerson: '',
    phone: '',
    email: '',
    category: SPONSOR_CATEGORIES[1],
    value: 0,
    form: 'Cash',
    agreementStatus: 'Prospect' as SponsorAgreementStatus,
    deliverables: '',
    paymentStatus: 'Unpaid' as SponsorPaymentStatus,
    notes: '',
  });

  const totalCommitted = bundle.sponsors.reduce((s, sp) => s + Number(sp.value || 0), 0);
  const totalSigned = bundle.sponsors.filter((sp) => sp.agreementStatus === 'Signed').reduce((s, sp) => s + Number(sp.value || 0), 0);
  const totalPaid = bundle.sponsors.filter((sp) => sp.paymentStatus === 'Paid').reduce((s, sp) => s + Number(sp.value || 0), 0);

  const openCreate = () => {
    setEditing(null);
    setForm({ sponsorName: '', companyName: '', contactPerson: '', phone: '', email: '', category: SPONSOR_CATEGORIES[1], value: 0, form: 'Cash', agreementStatus: 'Prospect', deliverables: '', paymentStatus: 'Unpaid', notes: '' });
    setModalOpen(true);
  };

  const openEdit = (sp: SponsorRecord) => {
    setEditing(sp);
    setForm({
      sponsorName: sp.sponsorName,
      companyName: sp.companyName || '',
      contactPerson: sp.contactPerson || '',
      phone: sp.phone || '',
      email: sp.email || '',
      category: sp.category || SPONSOR_CATEGORIES[1],
      value: sp.value,
      form: sp.form || 'Cash',
      agreementStatus: sp.agreementStatus,
      deliverables: sp.deliverables || '',
      paymentStatus: sp.paymentStatus,
      notes: sp.notes || '',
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
        'sponsors',
        'spn',
        { ...form, value: Number(form.value) || 0 },
        profile.uid,
        editing?.id,
        profile.displayName,
        'Sponsorship',
        `${form.sponsorName} (${formatIDR(Number(form.value) || 0)})`
      );
      setModalOpen(false);
      await refreshBundle();
      notify(editing ? 'Sponsor updated.' : 'Sponsor added.');
    } catch {
      notify('Unable to save sponsor.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !activeEvent || !profile) return;
    try {
      await deleteSubItem(activeEvent.id, 'sponsors', deleteTarget.id, profile.uid, profile.displayName, 'Sponsorship', deleteTarget.sponsorName);
      setDeleteTarget(null);
      await refreshBundle();
      notify('Sponsor removed.');
    } catch {
      notify('Unable to remove sponsor.', 'error');
    }
  };

  if (!activeEvent) {
    return <EmptyState icon={<Handshake className="w-6 h-6" />} title="No Active Event" description="Select an event to manage sponsorships." />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sponsorship"
        subtitle="Manage partner agreements, deliverables, and financial contribution tracking."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => exportRowsToExcel(`${activeEvent.name}_Sponsors.xlsx`, 'Sponsors', bundle.sponsors.map((s) => ({ Sponsor: s.sponsorName, Company: s.companyName, Category: s.category, Value: s.value, Agreement: s.agreementStatus, Payment: s.paymentStatus })))} disabled={bundle.sponsors.length === 0}>
              <Download className="w-4 h-4" />
              <span>Export Excel</span>
            </Button>
            {canEdit && <Button size="sm" onClick={openCreate}><Plus className="w-4 h-4" /><span>Add Sponsor</span></Button>}
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-4">
          <div className="text-xs text-[var(--text-muted)]">Total Pipeline Value</div>
          <div className="font-display font-extrabold text-2xl text-[var(--text-primary)] tabular-nums mt-1">{formatIDR(totalCommitted)}</div>
        </div>
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-4">
          <div className="text-xs text-[var(--text-muted)]">Signed Agreements</div>
          <div className="font-display font-extrabold text-2xl text-[var(--accent-primary)] tabular-nums mt-1">{formatIDR(totalSigned)}</div>
        </div>
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-4">
          <div className="text-xs text-[var(--text-muted)]">Received / Paid</div>
          <div className="font-display font-extrabold text-2xl text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">{formatIDR(totalPaid)}</div>
        </div>
      </div>

      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Sponsor</th>
                <th className="px-4 py-3">Tier / Form</th>
                <th className="px-4 py-3">Value</th>
                <th className="px-4 py-3">Agreement</th>
                <th className="px-4 py-3">Payment</th>
                {canEdit && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {bundle.sponsors.length === 0 ? (
                <tr><td colSpan={canEdit ? 6 : 5} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">No sponsors recorded yet.</td></tr>
              ) : (
                bundle.sponsors.map((sp) => (
                  <tr key={sp.id} className="hover:bg-[var(--surface-subtle)]/40">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[var(--text-primary)]">{sp.sponsorName}</div>
                      <div className="text-xs text-[var(--text-muted)]">{sp.companyName || sp.contactPerson || '-'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{sp.category || '-'} · {sp.form || 'Cash'}</td>
                    <td className="px-4 py-3 font-mono text-xs font-bold tabular-nums">{formatIDR(sp.value)}</td>
                    <td className="px-4 py-3"><StatusLabel value={sp.agreementStatus} /></td>
                    <td className="px-4 py-3"><StatusLabel value={sp.paymentStatus} /></td>
                    {canEdit && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(sp)}><Edit2 className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(sp)}><Trash2 className="w-3.5 h-3.5 text-red-600" /></Button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Sponsor' : 'Add Sponsor'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Sponsor Name" required><input className={inputCls} required value={form.sponsorName} onChange={(e) => setForm({ ...form, sponsorName: e.target.value })} /></Field>
            <Field label="Company Name"><input className={inputCls} value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} /></Field>
            <Field label="Contact Person"><input className={inputCls} value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></Field>
            <Field label="Phone"><input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="Email"><input className={inputCls} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Category">
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {SPONSOR_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Sponsorship Value (IDR)"><input className={inputCls} type="number" min={0} value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} /></Field>
            <Field label="Form"><input className={inputCls} placeholder="Cash / In-Kind / Hybrid" value={form.form} onChange={(e) => setForm({ ...form, form: e.target.value })} /></Field>
            <Field label="Agreement Status">
              <select className={inputCls} value={form.agreementStatus} onChange={(e) => setForm({ ...form, agreementStatus: e.target.value as SponsorAgreementStatus })}>
                {['Prospect', 'Negotiation', 'Signed', 'Declined'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Payment Status">
              <select className={inputCls} value={form.paymentStatus} onChange={(e) => setForm({ ...form, paymentStatus: e.target.value as SponsorPaymentStatus })}>
                {['Unpaid', 'Partial', 'Paid', 'In-Kind Fulfilled'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Deliverables"><textarea className={inputCls} rows={2} value={form.deliverables} onChange={(e) => setForm({ ...form, deliverables: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Sponsor'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Sponsor" message={`Delete "${deleteTarget?.sponsorName}"?`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
