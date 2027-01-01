import React, { useMemo, useState } from 'react';
import { Plus, Package, Edit2, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { upsertSubItem, deleteSubItem } from '../../lib/firestore-service.ts';
import { canEditModule, EQUIPMENT_CATEGORIES } from '../../lib/constants.ts';
import type { EquipmentItemRecord, EquipmentCondition, InspectionStatus } from '../../types/index.ts';
import { Button, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader, StatusLabel } from '../ui/Primitives.tsx';

const CONDITIONS: EquipmentCondition[] = ['Excellent', 'Good', 'Needs Repair', 'Damaged', 'Pending'];
const INSPECTIONS: InspectionStatus[] = ['Not Inspected', 'Passed', 'Conditional', 'Failed'];

export const EquipmentView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, notify } = useApp();
  const canEdit = canEditModule(profile?.role || 'committee_member', 'equipment');

  const [catFilter, setCatFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EquipmentItemRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EquipmentItemRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    equipmentName: '',
    category: EQUIPMENT_CATEGORIES[0],
    quantityRequired: 1,
    quantityAvailable: 1,
    source: '',
    responsiblePerson: '',
    condition: 'Good' as EquipmentCondition,
    inspectionStatus: 'Not Inspected' as InspectionStatus,
    notes: '',
  });

  const filtered = useMemo(
    () => bundle.equipment.filter((e) => catFilter === 'All' || e.category === catFilter),
    [bundle.equipment, catFilter]
  );

  const passedCount = bundle.equipment.filter((e) => e.inspectionStatus === 'Passed').length;
  const readinessPct = bundle.equipment.length > 0 ? Math.round((passedCount / bundle.equipment.length) * 100) : 0;

  const openCreate = () => {
    setEditing(null);
    setForm({
      equipmentName: '',
      category: EQUIPMENT_CATEGORIES[0],
      quantityRequired: 1,
      quantityAvailable: 1,
      source: 'Brawl Boxing Camp',
      responsiblePerson: '',
      condition: 'Good',
      inspectionStatus: 'Not Inspected',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (item: EquipmentItemRecord) => {
    setEditing(item);
    setForm({
      equipmentName: item.equipmentName,
      category: item.category,
      quantityRequired: item.quantityRequired,
      quantityAvailable: item.quantityAvailable,
      source: item.source || '',
      responsiblePerson: item.responsiblePerson || '',
      condition: item.condition,
      inspectionStatus: item.inspectionStatus,
      notes: item.notes || '',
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
        'equipment',
        'eq',
        {
          ...form,
          quantityRequired: Number(form.quantityRequired) || 0,
          quantityAvailable: Number(form.quantityAvailable) || 0,
        },
        profile.uid,
        editing?.id,
        profile.displayName,
        'Equipment',
        `${form.equipmentName} (${form.inspectionStatus})`
      );
      setModalOpen(false);
      await refreshBundle();
      notify(editing ? 'Equipment updated.' : 'Equipment added.');
    } catch {
      notify('Unable to save equipment item.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !activeEvent || !profile) return;
    try {
      await deleteSubItem(activeEvent.id, 'equipment', deleteTarget.id, profile.uid, profile.displayName, 'Equipment', deleteTarget.equipmentName);
      setDeleteTarget(null);
      await refreshBundle();
      notify('Equipment item deleted.');
    } catch {
      notify('Unable to delete item.', 'error');
    }
  };

  if (!activeEvent) {
    return <EmptyState icon={<Package className="w-6 h-6" />} title="No Active Event" description="Select an event to inspect venue & equipment." />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Venue & Equipment"
        subtitle={`Readiness: ${passedCount}/${bundle.equipment.length} items passed inspection (${readinessPct}%).`}
        actions={canEdit ? <Button size="sm" onClick={openCreate}><Plus className="w-4 h-4" /><span>Add Equipment</span></Button> : undefined}
      />

      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex-1 min-w-[200px]">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="font-semibold text-[var(--text-primary)]">Inspection Readiness</span>
            <span className="font-mono font-bold text-[var(--accent-primary)] tabular-nums">{readinessPct}%</span>
          </div>
          <div className="h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
            <div className="h-full bg-[var(--accent-primary)] rounded-full" style={{ width: `${readinessPct}%` }} />
          </div>
        </div>
        <select className={`${inputCls} w-auto`} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All Categories</option>
          {EQUIPMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Equipment</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Qty (Avail / Req)</th>
                <th className="px-4 py-3">Source / PIC</th>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3">Inspection</th>
                {canEdit && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.length === 0 ? (
                <tr><td colSpan={canEdit ? 7 : 6} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">No equipment items recorded yet.</td></tr>
              ) : (
                filtered.map((item) => {
                  const short = item.quantityAvailable < item.quantityRequired;
                  return (
                    <tr key={item.id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--text-primary)]">{item.equipmentName}</div>
                        {item.notes && <div className="text-xs text-[var(--text-muted)] line-clamp-1">{item.notes}</div>}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{item.category}</td>
                      <td className={`px-4 py-3 font-mono text-xs font-bold tabular-nums ${short ? 'text-red-600' : 'text-[var(--text-primary)]'}`}>
                        {item.quantityAvailable} / {item.quantityRequired}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="text-[var(--text-primary)]">{item.source || '-'}</div>
                        <div className="text-[var(--text-muted)]">{item.responsiblePerson || '-'}</div>
                      </td>
                      <td className="px-4 py-3"><StatusLabel value={item.condition} /></td>
                      <td className="px-4 py-3"><StatusLabel value={item.inspectionStatus} /></td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(item)}><Edit2 className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(item)}><Trash2 className="w-3.5 h-3.5 text-red-600" /></Button>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Equipment' : 'Add Equipment Item'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Equipment Name" required><input className={inputCls} required value={form.equipmentName} onChange={(e) => setForm({ ...form, equipmentName: e.target.value })} /></Field>
            <Field label="Category">
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {EQUIPMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Quantity Required"><input className={inputCls} type="number" min={0} value={form.quantityRequired} onChange={(e) => setForm({ ...form, quantityRequired: Number(e.target.value) })} /></Field>
            <Field label="Quantity Available"><input className={inputCls} type="number" min={0} value={form.quantityAvailable} onChange={(e) => setForm({ ...form, quantityAvailable: Number(e.target.value) })} /></Field>
            <Field label="Source / Vendor"><input className={inputCls} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} /></Field>
            <Field label="Responsible Person"><input className={inputCls} value={form.responsiblePerson} onChange={(e) => setForm({ ...form, responsiblePerson: e.target.value })} /></Field>
            <Field label="Condition">
              <select className={inputCls} value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value as EquipmentCondition })}>
                {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Inspection Status">
              <select className={inputCls} value={form.inspectionStatus} onChange={(e) => setForm({ ...form, inspectionStatus: e.target.value as InspectionStatus })}>
                {INSPECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Maintenance / Inspection Notes"><textarea className={inputCls} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Item'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Equipment" message={`Delete "${deleteTarget?.equipmentName}"?`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
