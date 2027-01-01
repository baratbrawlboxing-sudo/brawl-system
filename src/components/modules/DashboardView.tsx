import React, { useState, useMemo } from 'react';
import {
  Users,
  Swords,
  Shield,
  Handshake,
  Calendar,
  MapPin,
  CheckCircle2,
  Circle,
  ArrowRight,
  FileCheck,
  Wallet,
  UserPlus,
  Plus,
  Database,
  Inbox,
  Check,
  XCircle,
  Trash2,
  Phone,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useApp } from '../../context/AppContext.tsx';
import { canAccessModule, canEditModule, formatIDR, formatRelativeTime } from '../../lib/constants.ts';
import {
  reviewCampRegistration,
  deleteCampRegistration,
  upsertSubItem,
} from '../../lib/firestore-service.ts';
import type { CampRegistrationRecord } from '../../types/index.ts';
import { Button, EmptyState, KpiCard, StatusLabel } from '../ui/Primitives.tsx';
import { SeedDataModal } from '../modals/SeedDataModal.tsx';

export const DashboardView: React.FC = () => {
  const {
    profile,
    activeEvent,
    events,
    bundle,
    campRegistrations,
    refreshRegistrations,
    refreshBundle,
    notify,
    setActiveModule,
  } = useApp();
  const [seedOpen, setSeedOpen] = useState(false);
  const [reqFilter, setReqFilter] = useState<'Pending' | 'Approved' | 'All'>('Pending');
  const [busyReqId, setBusyReqId] = useState<string | null>(null);

  const role = profile?.role || 'committee_member';
  const canFinance = canAccessModule(role, 'finance');
  const canCreateEvent = canEditModule(role, 'events');
  const canManageReq = canEditModule(role, 'participants');

  const pendingReqCount = campRegistrations.filter((r) => r.status === 'Pending').length;
  const visibleRequests = campRegistrations.filter((r) =>
    reqFilter === 'All' ? true : r.status === reqFilter
  );

  const handleApproveRequest = async (req: CampRegistrationRecord) => {
    if (!profile) return;
    setBusyReqId(req.id);
    try {
      let linkedId = req.linkedParticipantId;
      if (activeEvent && !linkedId) {
        linkedId = await upsertSubItem(
          activeEvent.id,
          'participants',
          'prt',
          {
            fullName: req.fullName.slice(0, 120),
            gender: req.gender || 'Male',
            clubName: (req.clubOrigin || 'Brawl Boxing Camp').slice(0, 120),
            coachName: '',
            category: (req.program === 'Championship 2027' ? 'Amateur Open' : req.program).slice(0, 80),
            weightClass: (req.weightClass || '-').slice(0, 60),
            experience: (req.experience || 'Pemula').slice(0, 80),
            registrationDate: new Date().toISOString().slice(0, 10),
            registrationStatus: 'Confirmed',
            verificationStatus: 'Verified',
            medicalStatus: 'Pending',
          },
          profile.uid,
          undefined,
          profile.displayName,
          'Participants',
          `Approved online registration: ${req.fullName}`
        );
      }
      await reviewCampRegistration(req.id, 'Approved', profile.displayName, undefined, linkedId);
      await Promise.all([refreshRegistrations(), activeEvent ? refreshBundle() : Promise.resolve()]);
      notify(
        activeEvent
          ? `${req.fullName} disetujui & ditambahkan ke Daftar Peserta.`
          : `${req.fullName} berhasil disetujui.`,
        'success'
      );
    } catch (err) {
      console.error(err);
      notify('Gagal menyetujui request peserta.', 'error');
    } finally {
      setBusyReqId(null);
    }
  };

  const handleRejectRequest = async (req: CampRegistrationRecord) => {
    if (!profile) return;
    setBusyReqId(req.id);
    try {
      await reviewCampRegistration(req.id, 'Rejected', profile.displayName);
      await refreshRegistrations();
      notify(`Request ${req.fullName} ditolak.`, 'info');
    } catch (err) {
      console.error(err);
      notify('Gagal menolak request peserta.', 'error');
    } finally {
      setBusyReqId(null);
    }
  };

  const handleDeleteRequest = async (req: CampRegistrationRecord) => {
    setBusyReqId(req.id);
    try {
      await deleteCampRegistration(req.id);
      await refreshRegistrations();
      notify(`Request ${req.fullName} dihapus.`, 'info');
    } catch (err) {
      console.error(err);
      notify('Gagal menghapus request peserta.', 'error');
    } finally {
      setBusyReqId(null);
    }
  };

  const stats = useMemo(() => {
    const totalAthletes = bundle.participants.length;
    const confirmedAthletes = bundle.participants.filter((p) => p.registrationStatus === 'Confirmed').length;
    const totalMatches = bundle.matches.length;
    const completedMatches = bundle.matches.filter((m) => m.status === 'Completed').length;
    const cancelledMatches = bundle.matches.filter((m) => m.status === 'Cancelled').length;
    const remainingMatches = Math.max(0, totalMatches - completedMatches - cancelledMatches);
    const clubsSet = new Set([
      ...bundle.clubs.map((c) => c.name.trim().toLowerCase()),
      ...bundle.participants.map((p) => p.clubName.trim().toLowerCase()).filter(Boolean),
    ]);
    const committeeCount = bundle.committee.length;
    const sponsorsCount = bundle.sponsors.length;

    // Event progress calculations across 7 required domains
    const targetP = activeEvent?.targetParticipants || 50;
    const targetM = activeEvent?.targetMatches || 25;

    const legalApproved = bundle.legalDocs.filter((d) => d.status === 'Approved').length;
    const legalPct = bundle.legalDocs.length > 0 ? Math.round((legalApproved / bundle.legalDocs.length) * 100) : 0;

    const regPct = Math.min(100, Math.round((totalAthletes / Math.max(1, targetP)) * 100));
    const compPct = Math.min(100, Math.round((totalMatches / Math.max(1, targetM)) * 100));

    const eqReady = bundle.equipment.filter((e) => e.inspectionStatus === 'Passed').length;
    const venuePct = bundle.equipment.length > 0 ? Math.round((eqReady / bundle.equipment.length) * 100) : 0;

    const spSigned = bundle.sponsors.filter((s) => s.agreementStatus === 'Signed').length;
    const sponsorPct = bundle.sponsors.length > 0 ? Math.round((spSigned / bundle.sponsors.length) * 100) : 0;

    const docApproved = bundle.documents.filter((d) => ['Approved', 'Completed'].includes(d.status)).length;
    const docPct = bundle.documents.length > 0 ? Math.round((docApproved / 15) * 100) : 0;

    const finBudget = bundle.budgets.reduce((s, b) => s + Number(b.totalBudget || 0), 0);
    const finExpense = bundle.transactions.filter((t) => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    const finIncome = bundle.transactions.filter((t) => t.type === 'Income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const finPct = canFinance ? (finBudget > 0 ? Math.min(100, Math.round((finExpense / finBudget) * 100)) : 0) : 0;

    const progressRows = [
      { label: 'Event Preparation', pct: Math.min(100, Math.round((docPct + legalPct + venuePct) / 3)), note: `${docApproved} docs` },
      { label: 'Legal Documents', pct: legalPct, note: `${legalApproved}/${bundle.legalDocs.length}` },
      { label: 'Participant Registration', pct: regPct, note: `${totalAthletes}/${targetP}` },
      { label: 'Competition Preparation', pct: compPct, note: `${totalMatches}/${targetM}` },
      { label: 'Venue Preparation', pct: venuePct, note: `${eqReady}/${bundle.equipment.length}` },
      { label: 'Sponsorship', pct: sponsorPct, note: `${spSigned}/${sponsorsCount}` },
      { label: 'Financial Administration', pct: finPct, note: canFinance ? `${finPct}% used` : 'Restricted' },
    ];

    const overallPct = Math.round(
      progressRows.slice(0, canFinance ? 7 : 6).reduce((s, r) => s + r.pct, 0) / (canFinance ? 7 : 6)
    );

    return {
      totalAthletes,
      confirmedAthletes,
      totalMatches,
      completedMatches,
      remainingMatches,
      cancelledMatches,
      clubsCount: clubsSet.size,
      committeeCount,
      sponsorsCount,
      progressRows,
      overallPct,
      finBudget,
      finExpense,
      finIncome,
      finRemaining: Math.max(0, finBudget - finExpense),
      finUsedPct: finBudget > 0 ? Math.min(100, Math.round((finExpense / finBudget) * 100)) : 0,
    };
  }, [bundle, activeEvent, canFinance]);

  if (events.length === 0) {
    return (
      <div className="py-12">
        <EmptyState
          icon={<Calendar className="w-6 h-6" />}
          title="Belum Ada Event Dibuat"
          description={
            canCreateEvent
              ? 'Buat data awal lengkap yang bisa dikustomisasi (50 peserta, 25 pertandingan, 15 panitia, 15 dokumen & contoh surat, izin, RAB, sponsor, dan LPJ) — semua bisa diedit atau dihapus.'
              : 'Your account is active. Please wait for an Event Director or Super Admin to create an event workspace.'
          }
          action={
            canCreateEvent ? (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button onClick={() => setSeedOpen(true)}>
                  <Database className="w-4 h-4" />
                  <span>Generate Data Awal Lengkap (50 Atlet · 25 Partai)</span>
                </Button>
                <Button variant="secondary" onClick={() => setActiveModule('events')}>
                  <Plus className="w-4 h-4" />
                  <span>Buat Event Kosong</span>
                </Button>
              </div>
            ) : undefined
          }
        />
        <SeedDataModal open={seedOpen} onClose={() => setSeedOpen(false)} defaultMode="new_event" />
      </div>
    );
  }

  const matchChartData = [
    { name: 'Completed', value: stats.completedMatches, color: '#7A1116' },
    { name: 'Upcoming', value: stats.remainingMatches, color: '#C8C5C0' },
    { name: 'Cancelled', value: stats.cancelledMatches, color: '#4B5563' },
  ].filter((d) => d.value > 0);
  const safeMatchData = matchChartData.length > 0 ? matchChartData : [{ name: 'No Matches', value: 1, color: '#D1D5DB' }];

  const budgetChartData = [
    { name: 'Used', value: stats.finExpense > 0 ? stats.finExpense : 0, color: '#7A1116' },
    { name: 'Remaining', value: stats.finRemaining > 0 ? stats.finRemaining : stats.finExpense === 0 ? 1 : 0, color: '#D1D5DB' },
  ];

  const upcomingItems = bundle.rundown.slice(0, 4);
  const recentLogs = bundle.auditLogs.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Championship Hero Banner matching attached visual reference */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
        <div className="relative z-10 p-6 sm:p-8 lg:p-10 max-w-3xl">
          <h1 className="font-display italic font-extrabold text-4xl sm:text-5xl lg:text-[56px] leading-[0.92] tracking-tight text-[var(--text-primary)] uppercase [text-wrap:balance]">
            {(activeEvent?.name || 'Brawl Boxing Championship').split(' ').slice(0, 2).join(' ')}
            <br />
            <span className="text-[var(--accent-primary)]">
              {(activeEvent?.name || 'Championship 2027').split(' ').slice(2).join(' ') || activeEvent?.edition || ''}
            </span>
          </h1>
          <div className="mt-3 text-xs font-semibold tracking-[0.22em] text-[var(--text-secondary)] uppercase">
            Event Management Dashboard
          </div>
          <div className="w-16 h-[3px] bg-[var(--accent-primary)] mt-3" />

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>{activeEvent?.dateLabel || 'Date TBA'}</span>
            </span>
            <span className="text-[var(--border-subtle)]">|</span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>{activeEvent?.venue || 'Venue TBA'}</span>
            </span>
            <span className="text-[var(--border-subtle)]">|</span>
            <StatusLabel value={activeEvent?.status || 'Preparation'} />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]">
            <span>Organizer: <strong className="text-[var(--text-secondary)]">{activeEvent?.organizer || 'Brawl Boxing Camp'}</strong></span>
            <span>·</span>
            <span>Event Director: <strong className="text-[var(--text-secondary)]">{activeEvent?.director || 'Unassigned'}</strong></span>
            <span>·</span>
            <span>Coordinator: <strong className="text-[var(--text-secondary)]">{activeEvent?.coordinator || 'Operations'}</strong></span>
            {canCreateEvent && (
              <button
                type="button"
                onClick={() => setSeedOpen(true)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Generate / Isi Data Awal Lengkap</span>
              </button>
            )}
          </div>
        </div>

        {/* Crisp right-side angular crimson geometric arena emblem */}
        <svg
          className="hidden md:block absolute right-0 top-0 bottom-0 h-full w-[42%] pointer-events-none"
          viewBox="0 0 520 280"
          preserveAspectRatio="xMaxYMid slice"
          aria-hidden="true"
        >
          <polygon points="150,0 520,0 520,280 40,280" fill="#181B22" opacity="0.08" className="dark:opacity-60" />
          <polygon points="280,0 520,0 520,280 180,280" fill="#7A1116" opacity="0.92" className="dark:fill-[#C8A24B] dark:opacity-25" />
          <polygon points="370,0 520,0 520,220 290,280" fill="#540A0E" opacity="0.72" className="dark:fill-[#C8A24B] dark:opacity-15" />
          <line x1="120" y1="60" x2="520" y2="20" stroke="#C8A24B" strokeWidth="1.5" opacity="0.35" />
          <line x1="80" y1="140" x2="520" y2="100" stroke="#ffffff" strokeWidth="1" opacity="0.22" />
          <line x1="40" y1="220" x2="520" y2="180" stroke="#ffffff" strokeWidth="1" opacity="0.16" />
          {/* Stylized bold boxing emblem */}
          <path d="M315 70 L395 70 L412 96 L390 128 L418 160 L390 215 L285 215 L302 178 L362 178 L372 158 L312 158 L328 124 L365 124 L372 104 L298 104 Z" fill="#FFFFFF" opacity="0.14" />
        </svg>
      </section>

      {/* Primary 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          icon={<Users className="w-6 h-6" />}
          value={stats.totalAthletes}
          label="Total Registered Athletes"
          meta={`${stats.confirmedAthletes} conf.`}
          onClick={() => setActiveModule('participants')}
        />
        <KpiCard
          icon={<Swords className="w-6 h-6" />}
          value={stats.totalMatches}
          label="Total Matches"
          meta={`${stats.completedMatches} done`}
          onClick={() => setActiveModule('fight-card')}
        />
        <KpiCard
          icon={<Shield className="w-6 h-6" />}
          value={stats.clubsCount}
          label="Registered Clubs"
          meta={`${stats.committeeCount} staff`}
          onClick={() => setActiveModule('committee')}
        />
        <KpiCard
          icon={<Handshake className="w-6 h-6" />}
          value={stats.sponsorsCount}
          label="Total Sponsors"
          meta={`${stats.remainingMatches} left`}
          onClick={() => setActiveModule('sponsorship')}
        />
      </section>

      {/* Secondary Stats Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl px-5 py-3.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--text-muted)]">Confirmed Participants</span>
          <span className="font-bold text-[var(--text-primary)] tabular-nums">{stats.confirmedAthletes}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--text-muted)]">Completed Matches</span>
          <span className="font-bold text-[var(--text-primary)] tabular-nums">{stats.completedMatches}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--text-muted)]">Remaining Matches</span>
          <span className="font-bold text-[var(--text-primary)] tabular-nums">{stats.remainingMatches}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--text-muted)]">Committee Members</span>
          <span className="font-bold text-[var(--text-primary)] tabular-nums">{stats.committeeCount}</span>
        </div>
      </div>

      {/* Request Peserta Masuk (from public website Gabung Camp form) */}
      <section className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg brawl-gradient text-white flex items-center justify-center shrink-0">
              <Inbox className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-xl text-[var(--text-primary)] leading-none">
                  Request Peserta Masuk
                </h2>
                <span
                  className={`px-2 py-0.5 text-[10px] font-bold rounded-full tabular-nums ${
                    pendingReqCount > 0
                      ? 'bg-[#b40000] text-white'
                      : 'bg-[var(--surface-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {pendingReqCount} menunggu
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Pendaftaran dari formulir <strong>Gabung Camp</strong> di halaman utama website.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center p-0.5 bg-[var(--surface-subtle)] rounded-lg self-start sm:self-auto">
            {(
              [
                { id: 'Pending', label: `Menunggu (${pendingReqCount})` },
                { id: 'Approved', label: 'Disetujui' },
                { id: 'All', label: `Semua (${campRegistrations.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReqFilter(tab.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  reqFilter === tab.id
                    ? 'bg-[var(--surface-card)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {visibleRequests.length === 0 ? (
          <div className="py-7 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-subtle)] rounded-lg">
            {reqFilter === 'Pending'
              ? 'Belum ada request pendaftaran baru yang menunggu verifikasi.'
              : 'Belum ada data pendaftaran pada filter ini.'}
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-[var(--border-subtle)]">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead>
                <tr className="text-[11px] text-[var(--text-muted)] border-b border-[var(--border-subtle)]">
                  <th className="py-2.5 pr-3 font-semibold">Calon Peserta</th>
                  <th className="py-2.5 px-3 font-semibold">Program &amp; Level</th>
                  <th className="py-2.5 px-3 font-semibold">Kontak</th>
                  <th className="py-2.5 px-3 font-semibold">Catatan / Asal</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  {canManageReq && <th className="py-2.5 pl-3 font-semibold text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {visibleRequests.slice(0, 12).map((req) => {
                  const waDigits = req.phone.replace(/[^0-9]/g, '');
                  const waLink = waDigits
                    ? `https://wa.me/${waDigits.startsWith('0') ? '62' + waDigits.slice(1) : waDigits}`
                    : undefined;
                  const busy = busyReqId === req.id;
                  return (
                    <tr key={req.id} className="hover:bg-[var(--surface-subtle)]/45 transition-colors">
                      <td className="py-3 pr-3 align-top">
                        <div className="font-bold text-[var(--text-primary)]">{req.fullName}</div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                          {req.gender === 'Female' ? 'Perempuan' : 'Laki-laki'}
                          {req.age ? ` · ${req.age} th` : ''}
                          {req.weightClass ? ` · ${req.weightClass}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top">
                        <div className="font-semibold text-[var(--text-primary)]">{req.program}</div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{req.experience}</div>
                      </td>
                      <td className="py-3 px-3 align-top">
                        {waLink ? (
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline tabular-nums"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{req.phone}</span>
                          </a>
                        ) : (
                          <span className="tabular-nums">{req.phone}</span>
                        )}
                        {req.email && (
                          <div className="text-[11px] text-[var(--text-muted)] truncate max-w-[160px]">{req.email}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 align-top max-w-[200px]">
                        {req.clubOrigin && (
                          <div className="font-medium text-[var(--text-secondary)] truncate">{req.clubOrigin}</div>
                        )}
                        <div className="text-[11px] text-[var(--text-muted)] line-clamp-2">
                          {req.notes || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top">
                        <StatusLabel value={req.status} />
                        <div className="text-[10px] text-[var(--text-muted)] mt-1 tabular-nums">
                          {formatRelativeTime(req.createdAt)}
                        </div>
                      </td>
                      {canManageReq && (
                        <td className="py-3 pl-3 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {req.status !== 'Approved' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleApproveRequest(req)}
                                title="Setujui & tambahkan ke Daftar Peserta"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-md bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Setujui</span>
                              </button>
                            )}
                            {req.status === 'Pending' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleRejectRequest(req)}
                                title="Tolak request"
                                className="p-1.5 rounded-md border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-red-700 hover:border-red-300 disabled:opacity-50 cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteRequest(req)}
                              title="Hapus request"
                              className="p-1.5 rounded-md border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-red-700 hover:border-red-300 disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Main 3-column operational grid */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Event Progress */}
        <div className="xl:col-span-5 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-xl text-[var(--text-primary)]">Event Progress</h2>
            <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
              Overall {stats.overallPct}%
            </span>
          </div>
          <div className="space-y-4">
            {stats.progressRows.map((row) => (
              <div key={row.label} className="grid grid-cols-12 items-center gap-3">
                <div className="col-span-5 flex items-center gap-2.5 min-w-0">
                  {row.pct >= 100 ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--text-primary)] shrink-0" />
                  ) : row.pct > 0 ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-[var(--border-subtle)] shrink-0" />
                  )}
                  <span className="text-xs font-medium text-[var(--text-primary)] truncate">{row.label}</span>
                </div>
                <div className="col-span-5 h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <div className="col-span-2 text-right text-[11px] text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                  {row.note}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Activities */}
        <div className="xl:col-span-4 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-xl text-[var(--text-primary)]">Upcoming Activities</h2>
            <button
              type="button"
              onClick={() => setActiveModule('rundown')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {upcomingItems.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">No schedule activities added yet.</p>
          ) : (
            <div className="space-y-3">
              {upcomingItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-[var(--surface-subtle)]/70 transition-colors"
                >
                  <div className="px-2.5 py-1.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent-primary)] font-mono text-xs font-semibold tabular-nums shrink-0">
                    {item.startTime}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[var(--text-primary)] truncate">{item.activityName}</div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">{item.location || item.division || 'Venue TBA'}</div>
                  </div>
                  <span className="text-[11px] font-medium text-[var(--text-secondary)] whitespace-nowrap">
                    {item.dayLabel || item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="xl:col-span-3 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-xl text-[var(--text-primary)]">Recent Activity</h2>
            <span className="text-[11px] text-[var(--text-muted)]">Audit log</span>
          </div>
          {recentLogs.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">Administrative actions will appear here.</p>
          ) : (
            <div className="space-y-3.5">
              {recentLogs.map((log) => {
                const Icon =
                  log.module === 'Finance'
                    ? Wallet
                    : log.module === 'Participants'
                    ? UserPlus
                    : FileCheck;
                return (
                  <div key={log.id} className="flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[var(--text-primary)] leading-snug truncate">
                        {log.action}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate">{log.detail}</div>
                    </div>
                    <span className="text-[10px] text-[var(--text-muted)] whitespace-nowrap tabular-nums">
                      {formatRelativeTime(log.createdAt)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Bottom analytics + brand statement strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Match Overview Donut */}
        <div className="lg:col-span-4 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-5 flex items-center gap-5">
          <div className="relative w-32 h-32 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={safeMatchData}
                  innerRadius={42}
                  outerRadius={56}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {safeMatchData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-display font-extrabold text-2xl text-[var(--text-primary)] leading-none tabular-nums">
                {stats.totalMatches}
              </span>
              <span className="text-[10px] text-[var(--text-muted)] mt-0.5">Matches</span>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-display font-bold text-lg text-[var(--text-primary)] mb-3">Match Overview</h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">Completed</span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">{stats.completedMatches}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">Upcoming</span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">{stats.remainingMatches}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">Cancelled</span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">{stats.cancelledMatches}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Budget Summary Donut */}
        <div className="lg:col-span-4 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-5 flex items-center gap-5">
          {canFinance ? (
            <>
              <div className="relative w-32 h-32 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={budgetChartData}
                      innerRadius={42}
                      outerRadius={56}
                      startAngle={90}
                      endAngle={-270}
                      dataKey="value"
                      stroke="none"
                    >
                      {budgetChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="font-display font-extrabold text-2xl text-[var(--text-primary)] tabular-nums">
                    {stats.finUsedPct}%
                  </span>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-display font-bold text-lg text-[var(--text-primary)]">Budget Summary</h3>
                  <button
                    type="button"
                    onClick={() => setActiveModule('finance')}
                    className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    Detail
                  </button>
                </div>
                <div className="space-y-1.5 text-xs">
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">Total Budget</div>
                    <div className="font-bold text-[var(--text-primary)] tabular-nums truncate">{formatIDR(stats.finBudget)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">Used</div>
                    <div className="font-semibold text-[var(--text-secondary)] tabular-nums truncate">{formatIDR(stats.finExpense)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">Remaining</div>
                    <div className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums truncate">{formatIDR(stats.finRemaining)}</div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="w-full py-6 text-center">
              <Wallet className="w-6 h-6 text-[var(--text-muted)] mx-auto mb-2" />
              <h3 className="font-display font-bold text-lg text-[var(--text-primary)]">Budget Summary</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">Restricted to Treasurer, Event Director & Super Admin.</p>
            </div>
          )}
        </div>

        {/* Signature BRAWL Statement Card */}
        <div className="lg:col-span-4 relative overflow-hidden rounded-xl bg-[#4E090D] dark:bg-[#191611] border border-[#6E1218] dark:border-[#C8A24B]/30 text-white p-6 flex flex-col justify-center">
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
            viewBox="0 0 400 180"
            preserveAspectRatio="xMaxYMid slice"
            aria-hidden="true"
          >
            <polygon points="240,0 400,0 400,180 180,180" fill="#8C151B" className="dark:fill-[#C8A24B] dark:opacity-25" />
            <line x1="200" y1="0" x2="360" y2="180" stroke="#C8A24B" strokeWidth="1" opacity="0.4" />
          </svg>
          <div className="relative z-10">
            <div className="font-display italic font-extrabold text-2xl leading-[1.05] tracking-tight text-white uppercase">
              More Than A Sport.
              <br />
              A Stronger Community.
            </div>
            <div className="text-[10px] font-semibold tracking-[0.26em] text-neutral-200/80 mt-3 uppercase">
              Brawl Boxing Camp
            </div>
          </div>
        </div>
      </section>
      <SeedDataModal open={seedOpen} onClose={() => setSeedOpen(false)} defaultMode="active_event" />
    </div>
  );
};
