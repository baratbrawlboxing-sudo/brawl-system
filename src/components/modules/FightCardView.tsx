import React, { useMemo, useState } from 'react';
import { Plus, FileText, Printer, Search, Edit2, Trash2, Swords, ShieldAlert, Trophy } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { upsertSubItem, deleteSubItem } from '../../lib/firestore-service.ts';
import { canEditModule, COMPETITION_CATEGORIES, DECISION_TYPES, WEIGHT_CLASSES } from '../../lib/constants.ts';
import { exportFightCardPDF } from '../../lib/exports.ts';
import type { MatchRecord, MatchStatus } from '../../types/index.ts';
import { Button, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader, StatusLabel } from '../ui/Primitives.tsx';

const MATCH_STATUSES: MatchStatus[] = ['Draft', 'Pending Verification', 'Confirmed', 'Ready', 'Completed', 'Cancelled'];

function getWinnerSide(m: MatchRecord): 'red' | 'blue' | 'draw' | null {
  if (!m.winner) return null;
  const w = m.winner.trim().toLowerCase();
  if (!w) return null;
  if (w.includes('draw') || w.includes('no contest')) return 'draw';
  if (m.redAthleteName && w === m.redAthleteName.trim().toLowerCase()) return 'red';
  if (m.blueAthleteName && w === m.blueAthleteName.trim().toLowerCase()) return 'blue';
  return null;
}

export const FightCardView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, globalSearch, notify, setActiveModule } = useApp();
  const canEdit = canEditModule(profile?.role || 'committee_member', 'fight-card');

  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MatchRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MatchRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    matchNumber: 1,
    redAthleteId: '',
    blueAthleteId: '',
    redAthleteName: '',
    blueAthleteName: '',
    redClub: '',
    blueClub: '',
    category: COMPETITION_CATEGORIES[2],
    weightClass: WEIGHT_CLASSES[3],
    session: 'Session 1',
    scheduleTime: '14:00',
    status: 'Draft' as MatchStatus,
    assignedOfficial: '',
    winner: '',
    decisionType: DECISION_TYPES[0],
    notes: '',
  });

  const stats = useMemo(() => {
    const completed = bundle.matches.filter((m) => m.status === 'Completed').length;
    const withWinner = bundle.matches.filter((m) => Boolean(m.winner?.trim())).length;
    const remaining = bundle.matches.length - completed;
    return { total: bundle.matches.length, completed, withWinner, remaining };
  }, [bundle.matches]);

  const filtered = useMemo(() => {
    const q = (search || globalSearch).trim().toLowerCase();
    return bundle.matches.filter((m) => {
      if (filterCat !== 'All' && m.category !== filterCat) return false;
      if (filterStatus !== 'All' && m.status !== filterStatus) return false;
      if (q && !`#${m.matchNumber} ${m.redAthleteName || ''} ${m.blueAthleteName || ''} ${m.redClub || ''} ${m.blueClub || ''} ${m.weightClass} ${m.winner || ''} ${m.decisionType || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [bundle.matches, search, globalSearch, filterCat, filterStatus]);

  const openCreate = () => {
    const nextNum = bundle.matches.length > 0 ? Math.max(...bundle.matches.map((m) => m.matchNumber)) + 1 : 1;
    setEditing(null);
    setForm({
      matchNumber: nextNum,
      redAthleteId: '',
      blueAthleteId: '',
      redAthleteName: '',
      blueAthleteName: '',
      redClub: '',
      blueClub: '',
      category: COMPETITION_CATEGORIES[2],
      weightClass: WEIGHT_CLASSES[3],
      session: 'Session 1',
      scheduleTime: '14:00',
      status: 'Pending Verification',
      assignedOfficial: '',
      winner: '',
      decisionType: DECISION_TYPES[0],
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (m: MatchRecord) => {
    setEditing(m);
    setForm({
      matchNumber: m.matchNumber,
      redAthleteId: m.redAthleteId || '',
      blueAthleteId: m.blueAthleteId || '',
      redAthleteName: m.redAthleteName || '',
      blueAthleteName: m.blueAthleteName || '',
      redClub: m.redClub || '',
      blueClub: m.blueClub || '',
      category: m.category,
      weightClass: m.weightClass,
      session: m.session || 'Session 1',
      scheduleTime: m.scheduleTime || '',
      status: m.status,
      assignedOfficial: m.assignedOfficial || '',
      winner: m.winner || '',
      decisionType: m.decisionType || DECISION_TYPES[0],
      notes: m.notes || '',
    });
    setModalOpen(true);
  };

  const selectCorner = (side: 'red' | 'blue', athleteId: string) => {
    const found = bundle.participants.find((p) => p.id === athleteId);
    if (!found) {
      if (side === 'red') setForm((f) => ({ ...f, redAthleteId: '' }));
      else setForm((f) => ({ ...f, blueAthleteId: '' }));
      return;
    }
    if (side === 'red') {
      setForm((f) => ({
        ...f,
        redAthleteId: found.id,
        redAthleteName: found.fullName,
        redClub: found.clubName,
        category: found.category || f.category,
        weightClass: found.weightClass || f.weightClass,
      }));
    } else {
      setForm((f) => ({
        ...f,
        blueAthleteId: found.id,
        blueAthleteName: found.fullName,
        blueClub: found.clubName,
      }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !activeEvent) return;
    if (form.redAthleteId && form.redAthleteId === form.blueAthleteId) {
      notify('Red and Blue corners cannot be assigned the same athlete.', 'error');
      return;
    }
    setSaving(true);
    const hasWinner = Boolean(form.winner.trim());
    try {
      await upsertSubItem(
        activeEvent.id,
        'matches',
        'mch',
        {
          matchNumber: Number(form.matchNumber) || 1,
          redAthleteId: form.redAthleteId,
          blueAthleteId: form.blueAthleteId,
          redAthleteName: form.redAthleteName.slice(0, 120),
          blueAthleteName: form.blueAthleteName.slice(0, 120),
          redClub: form.redClub.slice(0, 120),
          blueClub: form.blueClub.slice(0, 120),
          category: form.category,
          weightClass: form.weightClass,
          session: form.session.slice(0, 60),
          scheduleTime: form.scheduleTime.slice(0, 60),
          status: hasWinner && form.status !== 'Cancelled' ? 'Completed' : form.status,
          assignedOfficial: form.assignedOfficial.slice(0, 120),
          winner: form.winner.slice(0, 120),
          decisionType: hasWinner ? form.decisionType : '',
          officialResult: hasWinner ? `${form.winner} menang melalui ${form.decisionType}`.slice(0, 120) : '',
          notes: form.notes.slice(0, 1000),
          ...(editing ? {} : { resultApprovalStatus: hasWinner ? 'Under Review' : 'Pending' }),
        },
        profile.uid,
        editing?.id,
        profile.displayName,
        'Fight Card',
        `Bout #${form.matchNumber}: ${form.redAthleteName || 'TBD'} vs ${form.blueAthleteName || 'TBD'}${hasWinner ? ` (Winner: ${form.winner})` : ''}`
      );
      setModalOpen(false);
      await refreshBundle();
      notify(editing ? 'Bout updated.' : 'Bout added to fight card.');
    } catch {
      notify('Failed to save match.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !activeEvent || !profile) return;
    try {
      await deleteSubItem(activeEvent.id, 'matches', deleteTarget.id, profile.uid, profile.displayName, 'Fight Card', `Deleted Bout #${deleteTarget.matchNumber}`);
      setDeleteTarget(null);
      await refreshBundle();
      notify('Match removed.');
    } catch {
      notify('Failed to remove match.', 'error');
    }
  };

  if (!activeEvent) {
    return (
      <EmptyState icon={<Swords className="w-6 h-6" />} title="No Active Event Selected" description="Select an event to configure its fight card." />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Fight Card"
        subtitle={`Target: ${activeEvent.targetMatches} bouts · ${stats.total} scheduled · ${stats.completed} selesai (${stats.withWinner} ada pemenang).`}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setActiveModule('results')}>
              <Trophy className="w-4 h-4" />
              <span>Match Results</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              <span>Print List</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => exportFightCardPDF(activeEvent, filtered, false)} disabled={filtered.length === 0}>
              <FileText className="w-4 h-4" />
              <span>Export PDF</span>
            </Button>
            {canEdit && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-4 h-4" />
                <span>Create Match</span>
              </Button>
            )}
          </>
        }
      />

      {/* Quick Progress Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl px-4 py-3">
          <div className="text-[11px] font-medium text-[var(--text-muted)]">Total Partai</div>
          <div className="font-display font-bold text-2xl text-[var(--text-primary)] tabular-nums mt-0.5">{stats.total}</div>
        </div>
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl px-4 py-3">
          <div className="text-[11px] font-medium text-[var(--text-muted)]">Sudah Selesai</div>
          <div className="font-display font-bold text-2xl text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">{stats.completed}</div>
        </div>
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl px-4 py-3">
          <div className="text-[11px] font-medium text-[var(--text-muted)]">Sisa Pertandingan</div>
          <div className="font-display font-bold text-2xl text-[var(--text-primary)] tabular-nums mt-0.5">{stats.remaining}</div>
        </div>
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl px-4 py-3">
          <div className="text-[11px] font-medium text-[var(--text-muted)]">Hasil Tercatat</div>
          <div className="font-display font-bold text-2xl text-[var(--accent-primary)] tabular-nums mt-0.5">{stats.withWinner}</div>
        </div>
      </div>

      <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
        <ShieldAlert className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
        <span>
          <strong>Official Review Notice:</strong> All match pairings, weight classes, and medical eligibility clearances must be manually reviewed and approved by authorized competition and medical officials.
        </span>
      </div>

      {/* Filters */}
      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-wrap items-center gap-3 no-print">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input className={`${inputCls} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search bout, athlete, club, winner..." />
        </div>
        <select className={`${inputCls} w-auto`} value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
          <option value="All">All Categories</option>
          {COMPETITION_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className={`${inputCls} w-auto`} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="All">All Statuses</option>
          {MATCH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Fight Card Table */}
      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Bout</th>
                <th className="px-4 py-3">Schedule</th>
                <th className="px-4 py-3">Category / Class</th>
                <th className="px-4 py-3 text-red-700 dark:text-red-400">Red Corner</th>
                <th className="px-4 py-3 text-blue-700 dark:text-blue-400">Blue Corner</th>
                <th className="px-4 py-3">Pemenang / Hasil</th>
                <th className="px-4 py-3">Status</th>
                {canEdit && <th className="px-4 py-3 text-right no-print">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 8 : 7} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">
                    No matches scheduled on this fight card yet.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const winnerSide = getWinnerSide(m);
                  const shortDecision = m.decisionType ? m.decisionType.split(' ')[0] : '';
                  return (
                    <tr key={m.id} className="hover:bg-[var(--surface-subtle)]/40 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-[var(--text-primary)] tabular-nums">#{m.matchNumber}</td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-semibold text-[var(--text-primary)]">{m.session || '-'}</div>
                        <div className="text-[var(--text-muted)] font-mono tabular-nums">{m.scheduleTime || '-'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-[var(--text-primary)]">{m.category}</div>
                        <div className="text-[var(--text-muted)] tabular-nums">{m.weightClass}</div>
                      </td>
                      <td className={`px-4 py-3 ${winnerSide === 'red' ? 'bg-red-50/70 dark:bg-red-950/25' : ''}`}>
                        <div className="flex items-center gap-1.5">
                          <span className={`font-semibold ${winnerSide === 'blue' ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>
                            {m.redAthleteName || 'TBD'}
                          </span>
                          {winnerSide === 'red' && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold uppercase text-red-700 dark:text-red-400">
                              <Trophy className="w-3 h-3" />
                              WIN
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">{m.redClub || '-'}</div>
                      </td>
                      <td className={`px-4 py-3 ${winnerSide === 'blue' ? 'bg-blue-50/70 dark:bg-blue-950/25' : ''}`}>
                        <div className="flex items-center gap-1.5">
                          <span className={`font-semibold ${winnerSide === 'red' ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>
                            {m.blueAthleteName || 'TBD'}
                          </span>
                          {winnerSide === 'blue' && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold uppercase text-blue-700 dark:text-blue-400">
                              <Trophy className="w-3 h-3" />
                              WIN
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">{m.blueClub || '-'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {m.winner ? (
                          <div>
                            <div className="flex items-center gap-1 font-bold text-[var(--text-primary)]">
                              <Trophy className={`w-3.5 h-3.5 shrink-0 ${winnerSide === 'red' ? 'text-red-600 dark:text-red-400' : winnerSide === 'blue' ? 'text-blue-600 dark:text-blue-400' : 'text-amber-600 dark:text-amber-400'}`} />
                              <span>{m.winner}</span>
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                              {winnerSide === 'red' ? 'Sudut Merah' : winnerSide === 'blue' ? 'Sudut Biru' : winnerSide === 'draw' ? 'Imbang' : 'Pemenang'}
                              {shortDecision ? ` · ${shortDecision}` : ''}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[var(--text-muted)]">Belum ada hasil</span>
                        )}
                      </td>
                      <td className="px-4 py-3"><StatusLabel value={m.status} /></td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(m)} title="Edit / Catat Pemenang"><Edit2 className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(m)} title="Hapus"><Trash2 className="w-3.5 h-3.5 text-red-600" /></Button>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Bout #${editing.matchNumber}` : 'Create Match Bout'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Match Number" required>
              <input className={inputCls} type="number" min={1} max={500} required value={form.matchNumber} onChange={(e) => setForm({ ...form, matchNumber: Number(e.target.value) })} />
            </Field>
            <Field label="Session">
              <input className={inputCls} value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })} />
            </Field>
            <Field label="Schedule Time">
              <input className={inputCls} placeholder="e.g. 14:30" value={form.scheduleTime} onChange={(e) => setForm({ ...form, scheduleTime: e.target.value })} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
            <div className="space-y-3">
              <div className="text-xs font-bold text-red-700 dark:text-red-400">Red Corner</div>
              <Field label="Select Registered Athlete">
                <select className={inputCls} value={form.redAthleteId} onChange={(e) => selectCorner('red', e.target.value)}>
                  <option value="">-- Manual / Select Athlete --</option>
                  {bundle.participants.map((p) => (
                    <option key={p.id} value={p.id}>{p.fullName} ({p.clubName} · {p.weightClass})</option>
                  ))}
                </select>
              </Field>
              <Field label="Red Corner Name">
                <input className={inputCls} value={form.redAthleteName} onChange={(e) => setForm({ ...form, redAthleteName: e.target.value })} />
              </Field>
              <Field label="Red Corner Club">
                <input className={inputCls} value={form.redClub} onChange={(e) => setForm({ ...form, redClub: e.target.value })} />
              </Field>
            </div>
            <div className="space-y-3">
              <div className="text-xs font-bold text-blue-700 dark:text-blue-400">Blue Corner</div>
              <Field label="Select Registered Athlete">
                <select className={inputCls} value={form.blueAthleteId} onChange={(e) => selectCorner('blue', e.target.value)}>
                  <option value="">-- Manual / Select Athlete --</option>
                  {bundle.participants.map((p) => (
                    <option key={p.id} value={p.id}>{p.fullName} ({p.clubName} · {p.weightClass})</option>
                  ))}
                </select>
              </Field>
              <Field label="Blue Corner Name">
                <input className={inputCls} value={form.blueAthleteName} onChange={(e) => setForm({ ...form, blueAthleteName: e.target.value })} />
              </Field>
              <Field label="Blue Corner Club">
                <input className={inputCls} value={form.blueClub} onChange={(e) => setForm({ ...form, blueClub: e.target.value })} />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
            <Field label="Category">
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {COMPETITION_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Weight Class">
              <select className={inputCls} value={form.weightClass} onChange={(e) => setForm({ ...form, weightClass: e.target.value })}>
                {WEIGHT_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Assigned Official">
              <input className={inputCls} value={form.assignedOfficial} onChange={(e) => setForm({ ...form, assignedOfficial: e.target.value })} />
            </Field>
            <Field label="Match Status">
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as MatchStatus })}>
                {MATCH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>

          {/* Official Winner / Result Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
            <Field label="Pemenang Pertandingan (Opsional)">
              <select className={inputCls} value={form.winner} onChange={(e) => setForm({ ...form, winner: e.target.value })}>
                <option value="">-- Belum Ada Hasil --</option>
                {form.redAthleteName && <option value={form.redAthleteName}>{form.redAthleteName} (Sudut Merah)</option>}
                {form.blueAthleteName && <option value={form.blueAthleteName}>{form.blueAthleteName} (Sudut Biru)</option>}
                <option value="Draw / No Contest">Draw / No Contest</option>
              </select>
            </Field>
            <Field label="Jenis Keputusan (Decision)">
              <select className={inputCls} value={form.decisionType} disabled={!form.winner} onChange={(e) => setForm({ ...form, decisionType: e.target.value })}>
                {DECISION_TYPES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Match Notes">
            <textarea className={inputCls} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Match'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Match"
        message={`Remove Bout #${deleteTarget?.matchNumber} from the fight card?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
