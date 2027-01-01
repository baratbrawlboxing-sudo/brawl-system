import React, { useState } from 'react';
import { Database, CheckSquare, Square, Loader2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { DEFAULT_SEED_OPTIONS, generateFullEventData, type SeedOptions } from '../../lib/seed-full-data.ts';
import { Button, Field, inputCls, Modal } from '../ui/Primitives.tsx';

interface SeedDataModalProps {
  open: boolean;
  onClose: () => void;
  defaultMode?: 'new_event' | 'active_event';
}

const SECTION_LABELS: { key: keyof SeedOptions['sections']; label: string }[] = [
  { key: 'participants', label: '10 Klub & Peserta + Data Pribadi' },
  { key: 'matches', label: 'Fight Card / Jadwal Partai Resmi' },
  { key: 'rundown', label: '10 Item Rundown Acara (2 Hari)' },
  { key: 'committee', label: '15 Anggota Panitia Lengkap' },
  { key: 'documents', label: '15 Kategori Dokumen & Contoh Surat' },
  { key: 'legal', label: '7 Izin & Legalitas Acara' },
  { key: 'meetings', label: '2 Notulen Technical Meeting' },
  { key: 'equipment', label: '13 Inventaris Venue & Ring' },
  { key: 'medical', label: '8 Data Medis & 2 Laporan Insiden' },
  { key: 'sponsors', label: '6 Data Sponsor & Kemitraan' },
  { key: 'finance', label: '10 RAB (Rp 500jt) & 10 Transaksi' },
  { key: 'documentation', label: '6 Katalog Dokumentasi Media' },
  { key: 'lpj', label: 'Draft Lengkap Laporan Akhir (LPJ)' },
];

export const SeedDataModal: React.FC<SeedDataModalProps> = ({ open, onClose, defaultMode = 'new_event' }) => {
  const { profile, activeEvent, refreshEvents, refreshBundle, notify } = useApp();
  const [opts, setOpts] = useState<SeedOptions>(() => ({
    ...DEFAULT_SEED_OPTIONS,
    directorName: profile?.displayName || DEFAULT_SEED_OPTIONS.directorName,
    mode: activeEvent && defaultMode === 'active_event' ? 'active_event' : 'new_event',
  }));
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState('');

  const toggleSection = (key: keyof SeedOptions['sections']) => {
    setOpts((prev) => ({
      ...prev,
      sections: { ...prev.sections, [key]: !prev.sections[key] },
    }));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setRunning(true);
    setProgress('Memulai pembuatan data...');
    try {
      const result = await generateFullEventData(
        { ...opts, activeEventId: activeEvent?.id },
        profile.uid,
        profile.displayName,
        profile.role,
        setProgress
      );
      await refreshEvents(result.eventId);
      await refreshBundle();
      const summary = [
        result.counts.participants ? `${result.counts.participants} peserta` : '',
        result.counts.matches ? `${result.counts.matches} partai` : '',
        result.counts.documents ? `${result.counts.documents} dokumen` : '',
      ]
        .filter(Boolean)
        .join(', ');
      notify(`Data awal berhasil dibuat (${summary || 'lengkap'}). Semua dapat diedit atau dihapus.`);
      if (result.skippedRestricted.length > 0) {
        notify(`Modul dilewati karena akses role: ${result.skippedRestricted.join('; ')}`, 'info');
      }
      onClose();
    } catch (err) {
      console.error(err);
      notify('Gagal membuat data awal. Pastikan akun Anda memiliki izin Super Admin / Event Director.', 'error');
    } finally {
      setRunning(false);
      setProgress('');
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !running && onClose()}
      title="Generate Data Awal Lengkap (Custom)"
      subtitle="Semua data disimpan langsung ke database dan bebas diedit atau dihapus kapan saja."
      wide
    >
      <form onSubmit={handleGenerate} className="space-y-5">
        {/* Mode Picker */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setOpts({ ...opts, mode: 'new_event' })}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
              opts.mode === 'new_event'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)] border-[var(--accent-primary)]'
                : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
            }`}
          >
            Buat Event Baru
          </button>
          {activeEvent && (
            <button
              type="button"
              onClick={() => setOpts({ ...opts, mode: 'active_event', eventName: activeEvent.name, venue: activeEvent.venue || opts.venue, dateLabel: activeEvent.dateLabel || opts.dateLabel })}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                opts.mode === 'active_event'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)] border-[var(--accent-primary)]'
                  : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              Isi ke Event Aktif ({activeEvent.name})
            </button>
          )}
        </div>

        {/* Custom Event Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nama Event" required>
            <input className={inputCls} required value={opts.eventName} onChange={(e) => setOpts({ ...opts, eventName: e.target.value })} />
          </Field>
          <Field label="Edisi">
            <input className={inputCls} value={opts.edition} onChange={(e) => setOpts({ ...opts, edition: e.target.value })} />
          </Field>
          <Field label="Lokasi / Venue">
            <input className={inputCls} value={opts.venue} onChange={(e) => setOpts({ ...opts, venue: e.target.value })} />
          </Field>
          <Field label="Tanggal Event (Tampilan)">
            <input className={inputCls} value={opts.dateLabel} onChange={(e) => setOpts({ ...opts, dateLabel: e.target.value })} />
          </Field>
          <Field label="Event Director">
            <input className={inputCls} value={opts.directorName} onChange={(e) => setOpts({ ...opts, directorName: e.target.value })} />
          </Field>
          <Field label="Organizer">
            <input className={inputCls} value={opts.organizer} onChange={(e) => setOpts({ ...opts, organizer: e.target.value })} />
          </Field>
          <Field label="Jumlah Peserta (genap, 2–60)">
            <input
              className={inputCls}
              type="number"
              min={2}
              max={60}
              step={2}
              value={opts.athleteCount}
              onChange={(e) => {
                const n = Number(e.target.value);
                setOpts({ ...opts, athleteCount: n, matchCount: Math.max(1, Math.min(30, Math.floor(n / 2))) });
              }}
            />
          </Field>
          <Field label="Jumlah Pertandingan (1–30)">
            <input
              className={inputCls}
              type="number"
              min={1}
              max={30}
              value={opts.matchCount}
              onChange={(e) => setOpts({ ...opts, matchCount: Number(e.target.value) })}
            />
          </Field>
        </div>

        {/* Section Checkboxes */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[var(--text-primary)]">Pilih Modul Data yang Dibuat</span>
            <button
              type="button"
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
              onClick={() => {
                const allOn = Object.values(opts.sections).every(Boolean);
                const next = { ...opts.sections };
                (Object.keys(next) as (keyof SeedOptions['sections'])[]).forEach((k) => {
                  next[k] = !allOn;
                });
                setOpts({ ...opts, sections: next });
              }}
            >
              Toggle Semua
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SECTION_LABELS.map((s) => {
              const checked = opts.sections[s.key];
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => toggleSection(s.key)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                    checked
                      ? 'border-[var(--accent-primary)]/50 bg-[var(--accent-soft)]/50 text-[var(--text-primary)] font-medium'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {checked ? <CheckSquare className="w-4 h-4 text-[var(--accent-primary)] shrink-0" /> : <Square className="w-4 h-4 shrink-0" />}
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {running && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text-primary)]">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)]" />
            <span>{progress}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
          <Button variant="secondary" type="button" onClick={onClose} disabled={running}>
            Batal
          </Button>
          <Button type="submit" disabled={running}>
            <Database className="w-4 h-4" />
            <span>{running ? 'Membuat Data...' : `Generate ${opts.athleteCount} Peserta & ${opts.matchCount} Partai`}</span>
          </Button>
        </div>
      </form>
    </Modal>
  );
};
