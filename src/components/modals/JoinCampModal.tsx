import React, { useState, useEffect } from 'react';
import { X, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { submitCampRegistration } from '../../lib/firestore-service.ts';
import type { CampRegistrationExperience, CampRegistrationProgram } from '../../types/index.ts';

interface JoinCampModalProps {
  open: boolean;
  onClose: () => void;
  defaultProgram?: CampRegistrationProgram;
}

const PROGRAM_OPTIONS: { value: CampRegistrationProgram; label: string }[] = [
  { value: 'Boxing', label: 'Boxing' },
  { value: 'Kick Boxing', label: 'Kick Boxing' },
  { value: 'Muaythai', label: 'Muaythai' },
  { value: 'Kick Striking', label: 'Kick Striking' },
  { value: 'Silat', label: 'Silat' },
  { value: 'Championship 2027', label: 'Brawl Boxing Championship 2027' },
];

const EXPERIENCE_OPTIONS: CampRegistrationExperience[] = [
  'Pemula',
  'Menengah',
  'Atlet / Berpengalaman',
];

export const JoinCampModal: React.FC<JoinCampModalProps> = ({
  open,
  onClose,
  defaultProgram = 'Boxing',
}) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [program, setProgram] = useState<CampRegistrationProgram>(defaultProgram);
  const [experience, setExperience] = useState<CampRegistrationExperience>('Pemula');
  const [clubOrigin, setClubOrigin] = useState('');
  const [weightClass, setWeightClass] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setProgram(defaultProgram);
      setError('');
    }
  }, [open, defaultProgram]);

  if (!open) return null;

  const resetForm = () => {
    setFullName('');
    setPhone('');
    setEmail('');
    setAge('');
    setGender('Male');
    setProgram(defaultProgram);
    setExperience('Pemula');
    setClubOrigin('');
    setWeightClass('');
    setNotes('');
    setError('');
    setSubmittedId(null);
  };

  const handleClose = () => {
    if (submittedId) resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2) {
      setError('Mohon isi nama lengkap minimal 2 karakter.');
      return;
    }
    if (cleanPhone.length < 6) {
      setError('Mohon isi nomor WhatsApp / HP yang aktif.');
      return;
    }
    const parsedAge = age.trim() ? Number(age) : undefined;
    if (parsedAge !== undefined && (!Number.isFinite(parsedAge) || parsedAge < 5 || parsedAge > 95)) {
      setError('Usia harus berada di rentang 5 hingga 95 tahun.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const reqId = await submitCampRegistration({
        fullName: cleanName,
        phone: cleanPhone,
        email: email.trim() || undefined,
        age: parsedAge,
        gender,
        program,
        experience,
        clubOrigin: clubOrigin.trim() || undefined,
        weightClass: weightClass.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setSubmittedId(reqId);
    } catch (err) {
      console.error('Camp registration failed:', err);
      setError('Pendaftaran belum dapat dikirim saat ini. Pastikan koneksi aktif lalu coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappConfirmUrl = `https://wa.me/6285111046053?text=${encodeURIComponent(
    `Halo Brawl Boxing Camp,\nSaya baru saja mengirim formulir pendaftaran online.\nKode: ${submittedId || '-'}\nNama: ${fullName}\nProgram: ${program}\nNo. HP: ${phone}`
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-camp-title"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[580px] bg-white rounded-[6px] overflow-hidden shadow-[0_24px_64px_-12px_rgba(0,0,0,0.45)] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Signature Maroon-to-Crimson Gradient Header */}
        <div className="brawl-gradient text-white px-6 py-5 flex items-start justify-between gap-4 relative">
          <div>
            <p className="font-display italic font-bold text-[11px] tracking-[0.22em] uppercase text-white/80">
              Pendaftaran Peserta
            </p>
            <h2
              id="join-camp-title"
              className="font-display italic font-extrabold text-3xl uppercase tracking-tight leading-none mt-1"
            >
              Gabung Brawl Boxing Camp
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup formulir"
            className="p-1.5 rounded-[4px] bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submittedId ? (
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3.5 bg-[#f2fbf5] border border-[#b9e6c7] text-[#14532d] rounded-[4px] p-4">
              <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5 text-[#15803d]" />
              <div>
                <h3 className="font-bold text-base">Pendaftaran Anda Berhasil Terkirim</h3>
                <p className="text-xs sm:text-sm mt-1 leading-relaxed">
                  Data Anda sudah masuk ke daftar <strong>Request Peserta</strong> panitia Brawl Boxing Camp. Tim kami
                  akan menghubungi melalui WhatsApp untuk konfirmasi jadwal.
                </p>
              </div>
            </div>

            <div className="bg-[#f4f4f2] border border-[#dededa] rounded-[4px] p-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[#6a6f7a]">Kode Request</div>
                <div className="font-mono font-bold text-[#0d0e11] mt-0.5 truncate">{submittedId}</div>
              </div>
              <div>
                <div className="text-[#6a6f7a]">Program Pilihan</div>
                <div className="font-bold text-[#0d0e11] mt-0.5">{program}</div>
              </div>
              <div>
                <div className="text-[#6a6f7a]">Nama Peserta</div>
                <div className="font-bold text-[#0d0e11] mt-0.5">{fullName}</div>
              </div>
              <div>
                <div className="text-[#6a6f7a]">Nomor WhatsApp</div>
                <div className="font-bold text-[#0d0e11] mt-0.5 tabular-nums">{phone}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <a
                href={whatsappConfirmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="brawl-gradient-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wide rounded-[4px] text-white"
              >
                <span>Konfirmasi via WhatsApp</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 text-xs font-semibold rounded-[4px] border border-[#d0d0cc] text-[#3a3f48] hover:text-[#0d0e11] cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
            <p className="text-xs text-[#555a64] leading-relaxed">
              Isi data diri singkat di bawah ini. Request Anda akan langsung masuk ke dashboard panitia untuk diverifikasi.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs font-bold text-[#1f232a] mb-1">
                  Nama Lengkap <span className="text-[#b40000]">*</span>
                </span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Dimas Saputra"
                  className="w-full px-3 py-2 text-sm bg-[#f8f8f6] text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#9e0000]"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-[#1f232a] mb-1">
                  No. WhatsApp / HP <span className="text-[#b40000]">*</span>
                </span>
                <input
                  type="tel"
                  required
                  maxLength={40}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xx-xxxx-xxxx"
                  className="w-full px-3 py-2 text-sm bg-[#f8f8f6] text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#9e0000] tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block sm:col-span-1">
                <span className="block text-xs font-bold text-[#1f232a] mb-1">Usia</span>
                <input
                  type="number"
                  min={5}
                  max={95}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Contoh: 21"
                  className="w-full px-3 py-2 text-sm bg-[#f8f8f6] text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#9e0000] tabular-nums"
                />
              </label>
              <label className="block sm:col-span-1">
                <span className="block text-xs font-bold text-[#1f232a] mb-1">Jenis Kelamin</span>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'Male' | 'Female')}
                  className="w-full px-3 py-2 text-sm bg-[#f8f8f6] text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#9e0000]"
                >
                  <option value="Male">Laki-laki</option>
                  <option value="Female">Perempuan</option>
                </select>
              </label>
              <label className="block sm:col-span-1">
                <span className="block text-xs font-bold text-[#1f232a] mb-1">Berat Badan</span>
                <input
                  type="text"
                  maxLength={60}
                  value={weightClass}
                  onChange={(e) => setWeightClass(e.target.value)}
                  placeholder="Contoh: 60 kg"
                  className="w-full px-3 py-2 text-sm bg-[#f8f8f6] text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#9e0000]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs font-bold text-[#1f232a] mb-1">
                  Program Pilihan <span className="text-[#b40000]">*</span>
                </span>
                <select
                  value={program}
                  onChange={(e) => setProgram(e.target.value as CampRegistrationProgram)}
                  className="w-full px-3 py-2 text-sm bg-[#f8f8f6] text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#9e0000]"
                >
                  {PROGRAM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-[#1f232a] mb-1">
                  Pengalaman <span className="text-[#b40000]">*</span>
                </span>
                <select
                  value={experience}
                  onChange={(e) => setExperience(e.target.value as CampRegistrationExperience)}
                  className="w-full px-3 py-2 text-sm bg-[#f8f8f6] text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#9e0000]"
                >
                  {EXPERIENCE_OPTIONS.map((exp) => (
                    <option key={exp} value={exp}>
                      {exp}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs font-bold text-[#1f232a] mb-1">Email (Opsional)</span>
                <input
                  type="email"
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3 py-2 text-sm bg-[#f8f8f6] text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#9e0000]"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-[#1f232a] mb-1">Asal Sasana / Instansi (Opsional)</span>
                <input
                  type="text"
                  maxLength={120}
                  value={clubOrigin}
                  onChange={(e) => setClubOrigin(e.target.value)}
                  placeholder="Kosongkan jika umum"
                  className="w-full px-3 py-2 text-sm bg-[#f8f8f6] text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#9e0000]"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-bold text-[#1f232a] mb-1">Catatan / Tujuan Latihan (Opsional)</span>
              <textarea
                rows={2}
                maxLength={800}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Ingin ikut trial kelas sore atau mendaftar kejuaraan 2027..."
                className="w-full px-3 py-2 text-sm bg-[#f8f8f6] text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#9e0000]"
              />
            </label>

            {error && (
              <p className="text-xs font-semibold text-[#9e0000] bg-[#fef2f2] border border-[#f5c2c2] rounded-[4px] px-3 py-2">
                {error}
              </p>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-[#e5e5e1]">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 text-xs font-semibold rounded-[4px] border border-[#d0d0cc] text-[#454a54] hover:text-[#0d0e11] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="brawl-gradient-btn inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold uppercase tracking-wide rounded-[4px] text-white shadow-[0_10px_22px_-8px_rgba(142,0,0,0.65)] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengirim...</span>
                  </>
                ) : (
                  <>
                    <span>Kirim Pendaftaran</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
