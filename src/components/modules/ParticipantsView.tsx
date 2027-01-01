import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Upload,
  Download,
  FileText,
  Edit2,
  Trash2,
  Eye,
  AlertTriangle,
  Users,
  Lock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import {
  upsertSubItem,
  deleteSubItem,
  getParticipantPrivate,
  saveParticipantPrivate,
} from '../../lib/firestore-service.ts';
import {
  canEditModule,
  COMPETITION_CATEGORIES,
  WEIGHT_CLASSES,
} from '../../lib/constants.ts';
import { exportParticipantsPDF, exportRowsToExcel, parseExcelFile } from '../../lib/exports.ts';
import type {
  ParticipantRecord,
  RegistrationStatus,
  VerificationStatus,
  MedicalStatus,
} from '../../types/index.ts';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  inputCls,
  Modal,
  PageHeader,
  StatusLabel,
} from '../ui/Primitives.tsx';

const blankForm = {
  fullName: '',
  gender: 'Male' as 'Male' | 'Female',
  clubName: '',
  coachName: '',
  category: COMPETITION_CATEGORIES[2],
  weightClass: WEIGHT_CLASSES[3],
  experience: 'Amateur (0-5 bouts)',
  registrationDate: new Date().toISOString().slice(0, 10),
  registrationStatus: 'Pending' as RegistrationStatus,
  verificationStatus: 'Under Review' as VerificationStatus,
  medicalStatus: 'Pending' as MedicalStatus,
  // Sensitive PII fields (stored in restricted subcollection)
  dateOfBirth: '',
  identityNumber: '',
  coachContact: '',
  emergencyContact: '',
  medicalNotes: '',
};

export const ParticipantsView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, globalSearch, notify } = useApp();
  const role = profile?.role || 'committee_member';
  const canEdit = canEditModule(role, 'participants');
  const canReadPrivate = ['super_admin', 'event_director', 'secretary', 'competition_admin', 'medical_personnel'].includes(role);

  const [search, setSearch] = useState('');
  const [filterClub, setFilterClub] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ParticipantRecord | null>(null);
  const [viewProfile, setViewProfile] = useState<ParticipantRecord | null>(null);
  const [privateDetail, setPrivateDetail] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const clubs = useMemo(() => {
    const s = new Set(bundle.participants.map((p) => p.clubName).filter(Boolean));
    return ['All', ...Array.from(s).sort()];
  }, [bundle.participants]);

  const duplicateNames = useMemo(() => {
    const counts = new Map<string, number>();
    bundle.participants.forEach((p) => {
      const k = p.fullName.trim().toLowerCase();
      counts.set(k, (counts.get(k) || 0) + 1);
    });
    return new Set([...counts.entries()].filter(([, c]) => c > 1).map(([k]) => k));
  }, [bundle.participants]);

  const filtered = useMemo(() => {
    const q = (search || globalSearch).trim().toLowerCase();
    return bundle.participants.filter((p) => {
      if (filterClub !== 'All' && p.clubName !== filterClub) return false;
      if (filterCategory !== 'All' && p.category !== filterCategory) return false;
      if (filterStatus !== 'All' && p.registrationStatus !== filterStatus) return false;
      if (q && !`${p.fullName} ${p.clubName} ${p.weightClass || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [bundle.participants, search, globalSearch, filterClub, filterCategory, filterStatus]);

  const openCreate = () => {
    setEditingId(undefined);
    setForm(blankForm);
    setModalOpen(true);
  };

  const openEdit = async (p: ParticipantRecord) => {
    setEditingId(p.id);
    setForm({
      ...blankForm,
      fullName: p.fullName,
      gender: p.gender,
      clubName: p.clubName,
      coachName: p.coachName || '',
      category: p.category || COMPETITION_CATEGORIES[2],
      weightClass: p.weightClass || WEIGHT_CLASSES[3],
      experience: p.experience || '',
      registrationDate: p.registrationDate || new Date().toISOString().slice(0, 10),
      registrationStatus: p.registrationStatus,
      verificationStatus: p.verificationStatus,
      medicalStatus: p.medicalStatus,
    });
    if (canReadPrivate && activeEvent) {
      try {
        const priv = await getParticipantPrivate(activeEvent.id, p.id);
        if (priv) {
          setForm((prev) => ({
            ...prev,
            dateOfBirth: priv.dateOfBirth || '',
            identityNumber: priv.identityNumber || '',
            coachContact: priv.coachContact || '',
            emergencyContact: priv.emergencyContact || '',
            medicalNotes: priv.medicalNotes || '',
          }));
        }
      } catch {
        // Ignore private fetch errors
      }
    }
    setModalOpen(true);
  };

  const openView = async (p: ParticipantRecord) => {
    setViewProfile(p);
    setPrivateDetail({});
    if (canReadPrivate && activeEvent) {
      try {
        const priv = await getParticipantPrivate(activeEvent.id, p.id);
        if (priv) {
          setPrivateDetail({
            dateOfBirth: priv.dateOfBirth || '-',
            identityNumber: priv.identityNumber || '-',
            coachContact: priv.coachContact || '-',
            emergencyContact: priv.emergencyContact || '-',
            medicalNotes: priv.medicalNotes || '-',
          });
        }
      } catch {
        // restricted
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !activeEvent || !form.fullName.trim()) return;
    setSaving(true);
    try {
      const publicPayload = {
        fullName: form.fullName.trim().slice(0, 120),
        gender: form.gender,
        clubName: form.clubName.trim().slice(0, 120),
        coachName: form.coachName.trim().slice(0, 120),
        category: form.category,
        weightClass: form.weightClass,
        experience: form.experience.trim().slice(0, 80),
        registrationDate: form.registrationDate,
        registrationStatus: form.registrationStatus,
        verificationStatus: form.verificationStatus,
        medicalStatus: form.medicalStatus,
      };
      const pid = await upsertSubItem(
        activeEvent.id,
        'participants',
        'ath',
        publicPayload,
        profile.uid,
        editingId,
        profile.displayName,
        'Participants',
        `${form.fullName.trim()} (${form.clubName.trim()})`
      );
      if (canReadPrivate && (form.dateOfBirth || form.identityNumber || form.coachContact || form.emergencyContact || form.medicalNotes)) {
        await saveParticipantPrivate(
          activeEvent.id,
          pid,
          {
            dateOfBirth: form.dateOfBirth,
            identityNumber: form.identityNumber,
            coachContact: form.coachContact,
            emergencyContact: form.emergencyContact,
            medicalNotes: form.medicalNotes,
          },
          profile.uid
        );
      }
      setModalOpen(false);
      await refreshBundle();
      notify(editingId ? 'Participant updated.' : 'Participant registered.');
    } catch {
      notify('Unable to save participant record.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !activeEvent || !profile) return;
    try {
      await deleteSubItem(
        activeEvent.id,
        'participants',
        deleteTarget.id,
        profile.uid,
        profile.displayName,
        'Participants',
        `Removed ${deleteTarget.fullName}`
      );
      setDeleteTarget(null);
      await refreshBundle();
      notify('Participant deleted.');
    } catch {
      notify('Unable to delete participant.', 'error');
    }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeEvent || !profile) return;
    try {
      const rows = await parseExcelFile(file);
      let imported = 0;
      for (const r of rows.slice(0, 100)) {
        const fullName = String(r['Full Name'] || r['Name'] || r['fullName'] || '').trim();
        const clubName = String(r['Club'] || r['Club / Boxing Camp'] || r['clubName'] || 'Independent').trim();
        if (!fullName) continue;
        await upsertSubItem(
          activeEvent.id,
          'participants',
          'ath',
          {
            fullName: fullName.slice(0, 120),
            gender: String(r['Gender'] || 'Male').toLowerCase().startsWith('f') ? 'Female' : 'Male',
            clubName: clubName.slice(0, 120),
            coachName: String(r['Coach'] || r['Coach Name'] || '').slice(0, 120),
            category: String(r['Category'] || COMPETITION_CATEGORIES[2]).slice(0, 80),
            weightClass: String(r['Weight Class'] || WEIGHT_CLASSES[3]).slice(0, 60),
            experience: String(r['Experience'] || 'Amateur').slice(0, 80),
            registrationDate: new Date().toISOString().slice(0, 10),
            registrationStatus: 'Pending',
            verificationStatus: 'Under Review',
            medicalStatus: 'Pending',
          },
          profile.uid
        );
        imported++;
      }
      await refreshBundle();
      notify(`Imported ${imported} athlete records from Excel.`);
    } catch {
      notify('Failed to parse Excel file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportExcel = () => {
    if (!activeEvent) return;
    exportRowsToExcel(
      `${activeEvent.name}_Participants.xlsx`,
      'Participants',
      filtered.map((p, i) => ({
        No: i + 1,
        'Full Name': p.fullName,
        Gender: p.gender,
        Club: p.clubName,
        Coach: p.coachName || '',
        Category: p.category || '',
        'Weight Class': p.weightClass || '',
        Experience: p.experience || '',
        'Registration Date': p.registrationDate || '',
        'Registration Status': p.registrationStatus,
        Verification: p.verificationStatus,
        Medical: p.medicalStatus,
      }))
    );
  };

  if (!activeEvent) {
    return (
      <EmptyState
        icon={<Users className="w-6 h-6" />}
        title="No Active Event Selected"
        description="Select or create an event before managing athlete registrations."
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Participants"
        subtitle={`Target: ${activeEvent.targetParticipants} athletes · Sensitive identity & medical notes are access-restricted.`}
        actions={
          <>
            {canEdit && (
              <>
                <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleImportExcel} />
                <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                  <Upload className="w-4 h-4" />
                  <span>Import Excel</span>
                </Button>
              </>
            )}
            <Button variant="secondary" size="sm" onClick={handleExportExcel} disabled={filtered.length === 0}>
              <Download className="w-4 h-4" />
              <span>Export Excel</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => exportParticipantsPDF(activeEvent, filtered)} disabled={filtered.length === 0}>
              <FileText className="w-4 h-4" />
              <span>Export PDF</span>
            </Button>
            {canEdit && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-4 h-4" />
                <span>Add Athlete</span>
              </Button>
            )}
          </>
        }
      />

      {/* Registration Statistics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Registered', val: bundle.participants.length },
          { label: 'Confirmed', val: bundle.participants.filter((p) => p.registrationStatus === 'Confirmed').length },
          { label: 'Verified ID', val: bundle.participants.filter((p) => p.verificationStatus === 'Verified').length },
          { label: 'Medical Cleared', val: bundle.participants.filter((p) => p.medicalStatus === 'Cleared').length },
          { label: 'Duplicate Alerts', val: duplicateNames.size },
        ].map((s) => (
          <div key={s.label} className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl px-4 py-3">
            <div className="text-[11px] font-medium text-[var(--text-muted)]">{s.label}</div>
            <div className="font-display font-extrabold text-2xl text-[var(--text-primary)] tabular-nums mt-0.5">{s.val}</div>
          </div>
        ))}
      </div>

      {duplicateNames.size > 0 && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Potential duplicate athlete name(s) detected: <strong>{Array.from(duplicateNames).join(', ')}</strong>. Please verify before confirming fight pairings.</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search athlete, club, weight class..."
            className={`${inputCls} pl-9`}
          />
        </div>
        <select className={`${inputCls} w-auto`} value={filterClub} onChange={(e) => setFilterClub(e.target.value)}>
          {clubs.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Clubs' : c}</option>)}
        </select>
        <select className={`${inputCls} w-auto`} value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
          <option value="All">All Categories</option>
          {COMPETITION_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className={`${inputCls} w-auto`} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="All">All Statuses</option>
          {(['Pending', 'Confirmed', 'Waitlisted', 'Withdrawn'] as RegistrationStatus[]).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Athlete</th>
                <th className="px-4 py-3">Club / Camp</th>
                <th className="px-4 py-3">Category & Class</th>
                <th className="px-4 py-3">Registration</th>
                <th className="px-4 py-3">Verification</th>
                <th className="px-4 py-3">Medical</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">
                    No athletes match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const isDup = duplicateNames.has(p.fullName.trim().toLowerCase());
                  return (
                    <tr key={p.id} className="hover:bg-[var(--surface-subtle)]/40 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                          <span>{p.fullName}</span>
                          {isDup && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" aria-label="Duplicate name" />}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">{p.gender} · {p.coachName || 'No coach listed'}</div>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">{p.clubName}</td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-medium text-[var(--text-primary)]">{p.category || '-'}</div>
                        <div className="text-xs text-[var(--text-muted)] tabular-nums">{p.weightClass || '-'}</div>
                      </td>
                      <td className="px-4 py-3"><StatusLabel value={p.registrationStatus} /></td>
                      <td className="px-4 py-3"><StatusLabel value={p.verificationStatus} /></td>
                      <td className="px-4 py-3"><StatusLabel value={p.medicalStatus} /></td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Button variant="ghost" size="sm" onClick={() => openView(p)} title="View profile">
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        {canEdit && (
                          <>
                            <Button variant="ghost" size="sm" onClick={() => openEdit(p)} title="Edit">
                              <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(p)} title="Delete">
                              <Trash2 className="w-3.5 h-3.5 text-red-600" />
                            </Button>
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

      {/* Add / Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Athlete Record' : 'Register Athlete'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <input className={inputCls} required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </Field>
            <Field label="Gender">
              <select className={inputCls} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'Male' | 'Female' })}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </Field>
            <Field label="Club / Boxing Camp" required>
              <input className={inputCls} required value={form.clubName} onChange={(e) => setForm({ ...form, clubName: e.target.value })} />
            </Field>
            <Field label="Coach Name">
              <input className={inputCls} value={form.coachName} onChange={(e) => setForm({ ...form, coachName: e.target.value })} />
            </Field>
            <Field label="Competition Category">
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {COMPETITION_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Weight Class">
              <select className={inputCls} value={form.weightClass} onChange={(e) => setForm({ ...form, weightClass: e.target.value })}>
                {WEIGHT_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Experience">
              <input className={inputCls} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} />
            </Field>
            <Field label="Registration Date">
              <input className={inputCls} type="date" value={form.registrationDate} onChange={(e) => setForm({ ...form, registrationDate: e.target.value })} />
            </Field>
            <Field label="Registration Status">
              <select className={inputCls} value={form.registrationStatus} onChange={(e) => setForm({ ...form, registrationStatus: e.target.value as RegistrationStatus })}>
                {(['Pending', 'Confirmed', 'Waitlisted', 'Withdrawn'] as RegistrationStatus[]).map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Verification Status">
              <select className={inputCls} value={form.verificationStatus} onChange={(e) => setForm({ ...form, verificationStatus: e.target.value as VerificationStatus })}>
                {(['Unverified', 'Under Review', 'Verified', 'Rejected'] as VerificationStatus[]).map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Medical Clearance Status (Official Review)">
              <select className={inputCls} value={form.medicalStatus} onChange={(e) => setForm({ ...form, medicalStatus: e.target.value as MedicalStatus })}>
                {(['Pending', 'Cleared', 'Conditional', 'Not Cleared'] as MedicalStatus[]).map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>

          {canReadPrivate && (
            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
                <Lock className="w-3.5 h-3.5" />
                <span>Restricted Identity & Contact Details (Stored Separately)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Date of Birth">
                  <input className={inputCls} type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
                </Field>
                <Field label="Identity Number (KTP / Passport)">
                  <input className={inputCls} value={form.identityNumber} onChange={(e) => setForm({ ...form, identityNumber: e.target.value })} />
                </Field>
                <Field label="Coach Contact">
                  <input className={inputCls} value={form.coachContact} onChange={(e) => setForm({ ...form, coachContact: e.target.value })} />
                </Field>
                <Field label="Emergency Contact">
                  <input className={inputCls} value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} />
                </Field>
              </div>
              <Field label="Confidential Medical Notes">
                <textarea className={inputCls} rows={2} value={form.medicalNotes} onChange={(e) => setForm({ ...form, medicalNotes: e.target.value })} />
              </Field>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Athlete'}</Button>
          </div>
        </form>
      </Modal>

      {/* Profile Viewer Modal */}
      <Modal open={Boolean(viewProfile)} onClose={() => setViewProfile(null)} title={viewProfile?.fullName || 'Athlete Profile'} subtitle={`${viewProfile?.clubName || ''} · ${viewProfile?.category || ''}`}>
        {viewProfile && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><span className="text-[var(--text-muted)] block">Gender</span><strong>{viewProfile.gender}</strong></div>
              <div><span className="text-[var(--text-muted)] block">Weight Class</span><strong>{viewProfile.weightClass || '-'}</strong></div>
              <div><span className="text-[var(--text-muted)] block">Coach</span><strong>{viewProfile.coachName || '-'}</strong></div>
              <div><span className="text-[var(--text-muted)] block">Experience</span><strong>{viewProfile.experience || '-'}</strong></div>
              <div><span className="text-[var(--text-muted)] block mb-0.5">Registration</span><StatusLabel value={viewProfile.registrationStatus} /></div>
              <div><span className="text-[var(--text-muted)] block mb-0.5">Verification</span><StatusLabel value={viewProfile.verificationStatus} /></div>
              <div><span className="text-[var(--text-muted)] block mb-0.5">Medical Clearance</span><StatusLabel value={viewProfile.medicalStatus} /></div>
              <div><span className="text-[var(--text-muted)] block">Registered</span><strong>{viewProfile.registrationDate || '-'}</strong></div>
            </div>
            {canReadPrivate ? (
              <div className="pt-4 border-t border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)] mb-2">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Restricted Identity Records</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><span className="text-[var(--text-muted)] block">Date of Birth</span><strong>{privateDetail.dateOfBirth || '-'}</strong></div>
                  <div><span className="text-[var(--text-muted)] block">Identity Number</span><strong>{privateDetail.identityNumber || '-'}</strong></div>
                  <div><span className="text-[var(--text-muted)] block">Coach Contact</span><strong>{privateDetail.coachContact || '-'}</strong></div>
                  <div><span className="text-[var(--text-muted)] block">Emergency Contact</span><strong>{privateDetail.emergencyContact || '-'}</strong></div>
                </div>
              </div>
            ) : (
              <div className="pt-4 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)] flex items-center gap-2">
                <Lock className="w-3.5 h-3.5" />
                <span>Identity and medical details are restricted to authorized personnel.</span>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Participant"
        message={`Remove "${deleteTarget?.fullName}" from ${activeEvent.name}? This action cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
