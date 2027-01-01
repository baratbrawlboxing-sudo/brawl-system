import React, { useState } from 'react';
import { Plus, HeartPulse, ShieldAlert, Edit2, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { upsertSubItem, deleteSubItem } from '../../lib/firestore-service.ts';
import { canAccessModule } from '../../lib/constants.ts';
import type { MedicalRecordItem, IncidentReportRecord } from '../../types/index.ts';
import { Button, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader, RestrictedBanner, StatusLabel } from '../ui/Primitives.tsx';

export const MedicalView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, notify } = useApp();
  const role = profile?.role || 'committee_member';
  const allowed = canAccessModule(role, 'medical');

  const [tab, setTab] = useState<'records' | 'incidents'>('records');
  const [medOpen, setMedOpen] = useState(false);
  const [incOpen, setIncOpen] = useState(false);
  const [editMed, setEditMed] = useState<MedicalRecordItem | null>(null);
  const [editInc, setEditInc] = useState<IncidentReportRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'med' | 'inc'; id: string; label: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const [medForm, setMedForm] = useState({
    recordType: 'Athlete Clearance' as MedicalRecordItem['recordType'],
    title: '',
    subjectName: '',
    status: 'Pending' as MedicalRecordItem['status'],
    examDate: new Date().toISOString().slice(0, 10),
    examinerName: '',
    contact: '',
    notes: '',
  });

  const [incForm, setIncForm] = useState({
    title: '',
    incidentDate: new Date().toISOString().slice(0, 10),
    severity: 'Low' as IncidentReportRecord['severity'],
    involvedParty: '',
    actionTaken: '',
    reportedBy: profile?.displayName || '',
    status: 'Open' as IncidentReportRecord['status'],
  });

  if (!allowed) {
    return <RestrictedBanner moduleName="Medical & Safety" allowedRoles="Medical Personnel, Super Admin" />;
  }

  if (!activeEvent) {
    return <EmptyState icon={<HeartPulse className="w-6 h-6" />} title="No Active Event" description="Select an event to access medical & safety records." />;
  }

  const handleSaveMed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await upsertSubItem(
        activeEvent.id,
        'medical_records',
        'med',
        medForm,
        profile.uid,
        editMed?.id,
        profile.displayName,
        'Medical',
        `Updated ${medForm.recordType}: ${medForm.status}`
      );
      setMedOpen(false);
      await refreshBundle();
      notify(editMed ? 'Medical record updated.' : 'Medical record saved.');
    } catch {
      notify('Unable to save medical record.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveInc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await upsertSubItem(activeEvent.id, 'incidents', 'inc', incForm, profile.uid, editInc?.id, profile.displayName, 'Safety', `Incident logged (${incForm.severity})`);
      setIncOpen(false);
      setEditInc(null);
      await refreshBundle();
      notify(editInc ? 'Incident report updated.' : 'Incident report filed.');
    } catch {
      notify('Unable to save incident report.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !profile) return;
    try {
      await deleteSubItem(activeEvent.id, deleteTarget.type === 'med' ? 'medical_records' : 'incidents', deleteTarget.id);
      setDeleteTarget(null);
      await refreshBundle();
      notify('Record deleted.');
    } catch {
      notify('Unable to delete record.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Medical & Safety"
        subtitle="Restricted administration for qualified medical personnel. Private records are isolated from general committee roles."
        actions={
          <>
            <div className="flex items-center p-1 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-lg">
              <button type="button" onClick={() => setTab('records')} className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${tab === 'records' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'}`}>Medical & Readiness</button>
              <button type="button" onClick={() => setTab('incidents')} className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${tab === 'incidents' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'}`}>Incidents ({bundle.incidents.length})</button>
            </div>
            {tab === 'records' ? (
              <Button size="sm" onClick={() => { setEditMed(null); setMedForm({ recordType: 'Athlete Clearance', title: '', subjectName: '', status: 'Pending', examDate: new Date().toISOString().slice(0, 10), examinerName: profile?.displayName || '', contact: '', notes: '' }); setMedOpen(true); }}>
                <Plus className="w-4 h-4" />
                <span>Add Record</span>
              </Button>
            ) : (
              <Button size="sm" onClick={() => { setEditInc(null); setIncForm({ title: '', incidentDate: new Date().toISOString().slice(0, 10), severity: 'Low', involvedParty: '', actionTaken: '', reportedBy: profile?.displayName || '', status: 'Open' }); setIncOpen(true); }}>
                <Plus className="w-4 h-4" />
                <span>Log Incident</span>
              </Button>
            )}
          </>
        }
      />

      <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-red-800 dark:text-red-300">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
        <span><strong>Clinical Authority Notice:</strong> Medical clearances and ringside stoppages must be determined solely by licensed medical professionals.</span>
      </div>

      {tab === 'records' ? (
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Title & Subject</th>
                  <th className="px-4 py-3">Examiner / Contact</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {bundle.medicalRecords.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">No medical records logged yet.</td></tr>
                ) : (
                  bundle.medicalRecords.map((m) => (
                    <tr key={m.id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)]">{m.recordType}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--text-primary)]">{m.title}</div>
                        <div className="text-xs text-[var(--text-muted)]">{m.subjectName || '-'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{m.examinerName || '-'}</div>
                        <div className="text-[var(--text-muted)]">{m.contact || ''}</div>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[var(--text-secondary)]">{m.examDate || '-'}</td>
                      <td className="px-4 py-3"><StatusLabel value={m.status} /></td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Button variant="ghost" size="sm" onClick={() => { setEditMed(m); setMedForm({ recordType: m.recordType, title: m.title, subjectName: m.subjectName || '', status: m.status, examDate: m.examDate || '', examinerName: m.examinerName || '', contact: m.contact || '', notes: m.notes || '' }); setMedOpen(true); }}><Edit2 className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget({ type: 'med', id: m.id, label: m.title })}><Trash2 className="w-3.5 h-3.5 text-red-600" /></Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Incident</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Action Taken</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {bundle.incidents.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">No incidents reported.</td></tr>
                ) : (
                  bundle.incidents.map((inc) => (
                    <tr key={inc.id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--text-primary)]">{inc.title}</div>
                        <div className="text-xs text-[var(--text-muted)]">{inc.involvedParty || '-'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums">{inc.incidentDate || '-'}</td>
                      <td className="px-4 py-3"><StatusLabel value={inc.severity} /></td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)] max-w-xs">{inc.actionTaken || '-'}</td>
                      <td className="px-4 py-3"><StatusLabel value={inc.status} /></td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditInc(inc);
                            setIncForm({
                              title: inc.title,
                              incidentDate: inc.incidentDate || new Date().toISOString().slice(0, 10),
                              severity: inc.severity,
                              involvedParty: inc.involvedParty || '',
                              actionTaken: inc.actionTaken || '',
                              reportedBy: inc.reportedBy || profile?.displayName || '',
                              status: inc.status,
                            });
                            setIncOpen(true);
                          }}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        {role === 'super_admin' && (
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget({ type: 'inc', id: inc.id, label: inc.title })}>
                            <Trash2 className="w-3.5 h-3.5 text-red-600" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={medOpen} onClose={() => setMedOpen(false)} title={editMed ? 'Edit Medical Record' : 'Add Medical Record'} wide>
        <form onSubmit={handleSaveMed} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Record Type">
              <select className={inputCls} value={medForm.recordType} onChange={(e) => setMedForm({ ...medForm, recordType: e.target.value as MedicalRecordItem['recordType'] })}>
                {['Athlete Clearance', 'Medical Team', 'Ambulance', 'Hospital Referral', 'Safety Checklist'].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select className={inputCls} value={medForm.status} onChange={(e) => setMedForm({ ...medForm, status: e.target.value as MedicalRecordItem['status'] })}>
                {['Pending', 'Cleared', 'Conditional', 'Not Cleared', 'Ready', 'Standby'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Title" required><input className={inputCls} required value={medForm.title} onChange={(e) => setMedForm({ ...medForm, title: e.target.value })} /></Field>
            <Field label="Subject / Athlete / Unit"><input className={inputCls} value={medForm.subjectName} onChange={(e) => setMedForm({ ...medForm, subjectName: e.target.value })} /></Field>
            <Field label="Exam / Check Date"><input className={inputCls} type="date" value={medForm.examDate} onChange={(e) => setMedForm({ ...medForm, examDate: e.target.value })} /></Field>
            <Field label="Medical Officer / Doctor"><input className={inputCls} value={medForm.examinerName} onChange={(e) => setMedForm({ ...medForm, examinerName: e.target.value })} /></Field>
            <Field label="Emergency Contact"><input className={inputCls} value={medForm.contact} onChange={(e) => setMedForm({ ...medForm, contact: e.target.value })} /></Field>
          </div>
          <Field label="Confidential Notes"><textarea className={inputCls} rows={3} value={medForm.notes} onChange={(e) => setMedForm({ ...medForm, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setMedOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Record'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={incOpen} onClose={() => { setIncOpen(false); setEditInc(null); }} title={editInc ? 'Edit Safety Incident' : 'Log Safety Incident'}>
        <form onSubmit={handleSaveInc} className="space-y-4">
          <Field label="Incident Title" required><input className={inputCls} required value={incForm.title} onChange={(e) => setIncForm({ ...incForm, title: e.target.value })} /></Field>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Date"><input className={inputCls} type="date" value={incForm.incidentDate} onChange={(e) => setIncForm({ ...incForm, incidentDate: e.target.value })} /></Field>
            <Field label="Severity">
              <select className={inputCls} value={incForm.severity} onChange={(e) => setIncForm({ ...incForm, severity: e.target.value as IncidentReportRecord['severity'] })}>
                {['Low', 'Moderate', 'High', 'Critical'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select className={inputCls} value={incForm.status} onChange={(e) => setIncForm({ ...incForm, status: e.target.value as IncidentReportRecord['status'] })}>
                {['Open', 'Monitoring', 'Resolved'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Involved Party"><input className={inputCls} value={incForm.involvedParty} onChange={(e) => setIncForm({ ...incForm, involvedParty: e.target.value })} /></Field>
          <Field label="Action Taken"><textarea className={inputCls} rows={3} value={incForm.actionTaken} onChange={(e) => setIncForm({ ...incForm, actionTaken: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => { setIncOpen(false); setEditInc(null); }}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : editInc ? 'Save Changes' : 'Submit Report'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Record" message={`Delete "${deleteTarget?.label}"?`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
