import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  MapPin,
  Mail,
  Phone,
  Menu,
  X,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { JoinCampModal } from '../modals/JoinCampModal.tsx';
import type { CampRegistrationProgram } from '../../types/index.ts';

interface PublicHomePageProps {
  onOpenLogin: () => void;
}

type DayFilter = 'all' | 'day1' | 'day2';
type ProgramId = 'boxing' | 'kickboxing' | 'muaythai' | 'kickstriking' | 'silat';

interface ProgramItem {
  id: ProgramId;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  focus: string[];
  level: string;
  gear: string;
}

const NAV_LINKS = [
  { href: '#beranda', label: 'Beranda' },
  { href: '#tentang', label: 'Tentang' },
  { href: '#program', label: 'Program' },
  { href: '#event', label: 'Event' },
  { href: '#komunitas', label: 'Komunitas' },
  { href: '#kontak', label: 'Kontak' },
] as const;

const PROGRAMS: ProgramItem[] = [
  {
    id: 'boxing',
    code: '01',
    name: 'Boxing',
    subtitle: 'Tinju Amatir & Teknik Fundamental',
    description:
      'Latihan terstruktur dari kuda-kuda, footwork, kombinasi pukulan jab–cross–hook–uppercut, pertahanan, pad work, hingga sparring terkontrol bagi atlet maupun pemula.',
    focus: ['Footwork & keseimbangan tubuh', 'Kombinasi pukulan & counter', 'Kondisioning ronde & stamina ring'],
    level: 'Pemula · Reguler · Atlet',
    gear: 'Hand wrap & sarung tinju',
  },
  {
    id: 'kickboxing',
    code: '02',
    name: 'Kick Boxing',
    subtitle: 'Kombinasi Pukulan & Tendangan',
    description:
      'Menggabungkan kecepatan tinju dengan tenaga tendangan rendah, tengah, dan tinggi untuk melatih kelincahan, koordinasi, serta daya tahan kardio intensitas tinggi.',
    focus: ['Transisi tangan ke tendangan', 'Low kick, middle kick & guard', 'Heavy bag & partner drill'],
    level: 'Pemula · Reguler · Atlet',
    gear: 'Hand wrap, glove & shin guard',
  },
  {
    id: 'muaythai',
    code: '03',
    name: 'Muaythai',
    subtitle: 'The Art of Eight Limbs',
    description:
      'Program striking tradisional yang melatih delapan senjata tubuh—tinju, siku, lutut, dan tendangan—lengkap dengan teknik clinch dan ketahanan fisik menyeluruh.',
    focus: ['Tendangan teep & roundhouse', 'Teknik lutut, siku & clinch', 'Pembentukan mental bertanding'],
    level: 'Pemula · Reguler · Atlet',
    gear: 'Hand wrap, glove & shin guard',
  },
  {
    id: 'kickstriking',
    code: '04',
    name: 'Kick Striking',
    subtitle: 'Striking Dinamis & Kondisioning',
    description:
      'Sesi bertempo tinggi yang memadukan variasi serangan kaki-tangan, timing jarak serang, dan refleks gerak untuk meningkatkan kebugaran sekaligus ketajaman teknik.',
    focus: ['Timing jarak & sudut serangan', 'Refleks menghindar & blokir', 'HIIT conditioning berbasis striking'],
    level: 'Pemula · Reguler',
    gear: 'Hand wrap & sarung tinju',
  },
  {
    id: 'silat',
    code: '05',
    name: 'Silat',
    subtitle: 'Pencak Silat Tradisional & Tanding',
    description:
      'Pembinaan bela diri khas Nusantara yang menanamkan sikap hormat, keluwesan kuda-kuda, tangkisan, bantingan dasar, serta kesiapan fisik untuk kategori tanding.',
    focus: ['Pola langkah & kuda-kuda kokoh', 'Tangkisan, elakan & serangan balik', 'Nilai budaya, etika & disiplin'],
    level: 'Pelajar · Pemula · Atlet',
    gear: 'Seragam latihan & pelindung tubuh',
  },
];

const SCHEDULE_ROWS = [
  { day: 'day1', date: '12 Sep 2027', time: '08:00 – 09:30', title: 'Registrasi Ulang & Timbang Badan', place: 'Meja Registrasi' },
  { day: 'day1', date: '12 Sep 2027', time: '09:30 – 11:00', title: 'Technical Meeting & Pengundian Partai', place: 'Main Hall' },
  { day: 'day1', date: '12 Sep 2027', time: '13:00 – 13:45', title: 'Upacara Pembukaan Kejuaraan', place: 'Main Stage' },
  { day: 'day1', date: '12 Sep 2027', time: '14:00 – 21:30', title: 'Sesi Penyisihan (Partai #1 – #13)', place: 'Ring Utama' },
  { day: 'day2', date: '13 Sep 2027', time: '08:30 – 09:30', title: 'Cek Medis & Timbang Ulang', place: 'Pos Medis' },
  { day: 'day2', date: '13 Sep 2027', time: '10:00 – 13:30', title: 'Semifinal & Kelas Putri (#14 – #20)', place: 'Ring Utama' },
  { day: 'day2', date: '13 Sep 2027', time: '14:30 – 17:30', title: 'Main Card & Partai Final (#21 – #25)', place: 'Ring Utama' },
  { day: 'day2', date: '13 Sep 2027', time: '17:30 – 18:30', title: 'Penyerahan Medali & Penutupan', place: 'Main Stage' },
] as const;

const DIVISIONS = [
  { name: 'Schoolboys / Junior', detail: '46 kg · 48 kg · 51 kg' },
  { name: 'Youth', detail: '51 kg · 54 kg · 57 kg · 60 kg' },
  { name: 'Elite Men', detail: '48 kg hingga 80 kg' },
  { name: 'Elite Women', detail: '48 kg · 51 kg · 54 kg · 57 kg' },
  { name: 'Amateur Open', detail: '63.5 kg · 67 kg · 71 kg · 75 kg' },
];

const CAMP_VALUES = [
  {
    num: '01',
    title: 'Disiplin & Konsistensi',
    desc: 'Setiap sesi dibangun dari dasar yang benar—pemanasan, teknik inti, repetisi terarah, hingga evaluasi bersama pelatih.',
  },
  {
    num: '02',
    title: 'Sportivitas & Respek',
    desc: 'Menang dengan rendah hati, kalah dengan kepala tegak. Kami membentuk karakter petarung di dalam maupun luar ring.',
  },
  {
    num: '03',
    title: 'Aman untuk Semua Level',
    desc: 'Kelas dan sparring disesuaikan dengan usia, berat badan, serta pengalaman agar pemula dan atlet sama-sama berkembang.',
  },
];

export const PublicHomePage: React.FC<PublicHomePageProps> = ({ onOpenLogin }) => {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeProgram, setActiveProgram] = useState<ProgramId>('boxing');
  const [dayFilter, setDayFilter] = useState<DayFilter>('all');
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinProgram, setJoinProgram] = useState<CampRegistrationProgram>('Boxing');
  const [senderName, setSenderName] = useState('');
  const [interest, setInterest] = useState('Boxing');
  const [senderMsg, setSenderMsg] = useState('');
  const [formError, setFormError] = useState('');
  const [formSent, setFormSent] = useState(false);

  const openJoinModal = (prog: CampRegistrationProgram = 'Boxing') => {
    setJoinProgram(prog);
    setJoinOpen(true);
  };

  const selectedProgram = PROGRAMS.find((p) => p.id === activeProgram) ?? PROGRAMS[0];
  const visibleSchedule = SCHEDULE_ROWS.filter((r) => dayFilter === 'all' || r.day === dayFilter);

  const handleInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !senderMsg.trim()) {
      setFormError('Mohon isi nama dan pesan Anda terlebih dahulu.');
      return;
    }
    setFormError('');
    setFormSent(true);
  };

  const whatsappUrl = `https://wa.me/6285111046053?text=${encodeURIComponent(
    `Halo Brawl Boxing Camp,\nNama: ${senderName || '-'}\nTopik/Program: ${interest}\nPesan: ${senderMsg || 'Saya ingin informasi jadwal latihan dan pendaftaran.'}`
  )}`;

  const programWhatsappUrl = `https://wa.me/6285111046053?text=${encodeURIComponent(
    `Halo Brawl Boxing Camp, saya tertarik dengan program latihan ${selectedProgram.name}. Boleh minta info jadwal dan biaya?`
  )}`;

  return (
    <div className="min-h-screen bg-[#f4f4f2] text-[#0d0e11] flex flex-col selection:bg-[#7a1116] selection:text-white">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-[72px] bg-[#f4f4f2]/95 backdrop-blur-md border-b border-[#dadad7]">
        <div className="max-w-[1280px] mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Lockup */}
          <a href="#beranda" className="flex items-center gap-2.5 shrink-0 whitespace-nowrap">
            <img
              src="/brawl-logo.png"
              alt="BRAWL Boxing Camp"
              className="w-10 h-10 rounded-full object-contain bg-white p-0.5 ring-1 ring-black/15 shrink-0"
            />
            <div className="flex flex-col leading-none">
              <span className="font-display italic font-extrabold text-[26px] tracking-tight text-[#0d0e11] leading-[0.88]">
                BRAWL
              </span>
              <span className="font-display font-bold text-[10px] tracking-[0.22em] text-[#7a1116] uppercase mt-0.5">
                Boxing Camp
              </span>
            </div>
          </a>

          {/* Zone 2: Clean Editorial Nav Links */}
          <nav className="hidden lg:flex items-center gap-7 text-[13px] font-semibold text-[#2d3138]" aria-label="Navigasi utama">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative py-1 whitespace-nowrap shrink-0 hover:text-[#7a1116] transition-colors after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-[2px] after:bg-[#7a1116] after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-left"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Discreet Committee Portal + Primary Camp CTA */}
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={onOpenLogin}
              className="hidden sm:inline-flex items-center text-xs font-semibold text-[#4e5562] hover:text-[#0d0e11] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Portal Panitia
            </button>
            <button
              type="button"
              onClick={() => openJoinModal('Boxing')}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold tracking-wide uppercase rounded-[5px] brawl-gradient-btn text-white whitespace-nowrap shrink-0 shadow-[0_8px_18px_-6px_rgba(160,0,0,0.58)] cursor-pointer"
            >
              <span>Gabung Camp</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenu((o) => !o)}
              aria-label={mobileMenu ? 'Tutup menu' : 'Buka menu'}
              className="lg:hidden p-2 rounded-[5px] text-[#0d0e11] hover:bg-black/5 cursor-pointer"
            >
              {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenu && (
          <div className="lg:hidden bg-[#f8f8f6] border-b border-[#d7d7d4] px-5 py-4 space-y-2 shadow-lg">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenu(false)}
                className="block py-2 text-sm font-semibold text-[#111317] border-b border-[#e7e7e4] last:border-b-0"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-3 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenu(false);
                  openJoinModal('Boxing');
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wide rounded-[5px] brawl-gradient-btn text-white cursor-pointer"
              >
                <span>Gabung Camp</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenu(false);
                  onOpenLogin();
                }}
                className="w-full py-2 text-xs font-semibold text-[#4e5562] hover:text-[#0d0e11] cursor-pointer"
              >
                Portal Panitia
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* HERO SECTION — Balanced 50/50 Editorial Split */}
        <section id="beranda" className="relative overflow-hidden brawl-concrete border-b border-[#dadad7]">
          {/* Subtle noise grain overlay */}
          <div className="absolute inset-0 brawl-grain pointer-events-none" aria-hidden="true" />

          {/* Clean right-half architectural backdrop using signature maroon-to-crimson gradient */}
          <div
            className="hidden lg:block absolute inset-y-0 right-0 w-[49%] pointer-events-none"
            aria-hidden="true"
          >
            <div className="absolute inset-0 bg-[#2d0000] [clip-path:polygon(13%_0,100%_0,100%_100%,0_100%)]" />
            <div className="absolute inset-0 brawl-gradient [clip-path:polygon(17.5%_0,100%_0,100%_100%,4.5%_100%)]" />
            {/* Thin bright crimson edge highlight */}
            <div className="absolute inset-y-0 left-[12.5%] w-[3px] bg-gradient-to-b from-[#ff1a1a] via-[#a80000] to-[#4a0000] origin-bottom-left skew-x-[-11deg] opacity-90" />
            {/* Subtle studio spotlight behind the boxer */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_56%_60%_at_56%_42%,rgba(255,255,255,0.16)_0%,rgba(240,0,0,0.08)_44%,transparent_72%)]" />
          </div>

          <div className="relative z-10 max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 lg:min-h-[560px] xl:min-h-[600px] items-stretch">
              {/* Left Column — Vertically Centered Hierarchy */}
              <div className="flex flex-col justify-center py-12 sm:py-16 lg:py-14 lg:pr-10">
                <p className="font-display italic font-bold text-xs sm:text-[13px] tracking-[0.26em] text-[#3a3e46] uppercase">
                  Train <span className="text-[#b40000] mx-1.5">•</span> Fight{' '}
                  <span className="text-[#b40000] mx-1.5">•</span> Grow
                </p>

                <h1
                  className="font-display italic font-extrabold uppercase tracking-[-0.02em] leading-[0.88] mt-3"
                  style={{ fontSize: 'clamp(3.6rem, 6.4vw, 6rem)' }}
                >
                  <span className="block text-[#0d0e11]">Brawl</span>
                  <span className="inline-block brawl-gradient-text pr-2">Boxing Camp</span>
                </h1>

                <div className="w-16 h-[3px] brawl-gradient mt-6 mb-5" aria-hidden="true" />

                <p className="font-display italic font-bold uppercase text-lg sm:text-xl tracking-[0.03em] text-[#17191e] leading-snug">
                  More Than A Sport. A Stronger Community.
                </p>

                <p className="text-sm sm:text-[15px] text-[#4a4f59] mt-2.5 max-w-[44ch] leading-relaxed">
                  Sasana tinju dan bela diri di Ranca Bungur, Bogor—ruang latihan disiplin untuk membangun fisik, teknik,
                  dan sportivitas bersama.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-5">
                  <button
                    type="button"
                    onClick={() => openJoinModal('Boxing')}
                    className="brawl-gradient-btn inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-bold tracking-wide rounded-[5px] text-white shadow-[0_12px_26px_-8px_rgba(160,0,0,0.62)] cursor-pointer"
                  >
                    <span>Gabung Sekarang</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="#program"
                    className="text-sm font-bold text-[#14161a] hover:text-[#a80000] underline underline-offset-4 decoration-[#a80000]/60 transition-colors"
                  >
                    Lihat 5 Program
                  </a>
                </div>
              </div>

              {/* Right Column — Centered Monochrome Boxer Cutout Anchored Flush Bottom */}
              <div className="relative flex items-end justify-center lg:pl-8 pt-6 lg:pt-8">
                {/* Mobile / Tablet angled gradient backdrop */}
                <div
                  className="lg:hidden absolute inset-x-[-20px] sm:inset-x-[-32px] bottom-0 top-4 brawl-gradient [clip-path:polygon(0_14%,100%_0,100%_100%,0_100%)]"
                  aria-hidden="true"
                />
                <img
                  src="/brawl-site/boxer-cutout.png"
                  alt="Atlet Brawl Boxing Camp"
                  className="relative z-10 w-auto max-w-[360px] sm:max-w-[430px] lg:max-w-[92%] max-h-[430px] sm:max-h-[480px] lg:max-h-[545px] xl:max-h-[575px] object-contain object-bottom block select-none drop-shadow-[0_18px_34px_rgba(0,0,0,0.48)]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* UPCOMING EVENT TICKER STRIP */}
        <section className="relative bg-white border-b border-[#d8d8d4] overflow-hidden">
          {/* Bold left angled gradient ribbon */}
          <div
            className="hidden sm:block absolute left-0 top-0 bottom-0 w-10 brawl-gradient [clip-path:polygon(0_0,100%_0,38%_100%,0_100%)]"
            aria-hidden="true"
          />
          <div className="max-w-[1280px] mx-auto px-5 sm:pl-14 sm:pr-8 py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-5">
              <div>
                <div className="font-display italic font-bold text-xs tracking-[0.14em] text-[#8a1117] uppercase leading-none">
                  Upcoming Event
                </div>
                <div className="font-display italic font-extrabold text-[26px] sm:text-[30px] uppercase tracking-[-0.01em] text-[#0d0e11] leading-none mt-1">
                  Brawl Boxing Championship <span className="text-[#8a1117]">2027</span>
                </div>
              </div>
            </div>

            <div className="hidden xl:block w-px h-9 bg-[#d9d9d5]" aria-hidden="true" />

            <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm font-semibold text-[#1f2228]">
              <div className="inline-flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#7a1116] shrink-0" />
                <span className="tabular-nums">12 – 13 September 2027</span>
              </div>
              <div className="inline-flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#7a1116] shrink-0" />
                <span>Omera Land, Rancabungur</span>
              </div>
            </div>

            <a
              href="#event"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wide rounded-full border-[1.5px] border-[#7a1116] text-[#7a1116] hover:bg-[#7a1116] hover:text-white transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
            >
              <span>Event Info</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </section>

        {/* SIGNATURE 3-COLUMN SHOWCASE STRIP (OUR PROGRAMS / ABOUT BRAWL / OUR COMMUNITY) */}
        <section className="brawl-concrete-subtle border-b border-[#d8d8d4] py-8 sm:py-10">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Card 1: Our Programs */}
              <article className="relative overflow-hidden bg-[#f2f2f0] border border-[#dcdcd8] rounded-[4px] min-h-[250px] flex shadow-[0_8px_22px_-16px_rgba(0,0,0,0.28)] group">
                <div className="relative z-10 w-[62%] p-6 flex flex-col justify-between">
                  <div>
                    <h2 className="font-display italic font-extrabold text-[26px] uppercase tracking-tight text-[#0d0e11] leading-none">
                      Our Programs
                    </h2>
                    <p className="text-[12.5px] text-[#3f444e] mt-2 leading-snug max-w-[22ch]">
                      Kembangkan teknik &amp; fisik lewat program latihan terarah.
                    </p>
                    <div className="w-9 h-[2px] bg-[#7a1116] my-3" />
                    <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11.5px] font-semibold text-[#1a1d22]">
                      {PROGRAMS.map((p) => (
                        <li key={p.id} className="inline-flex items-center gap-1 whitespace-nowrap">
                          <span className="text-[#7a1116] font-bold">→</span>
                          <span>{p.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <a
                    href="#program"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7a1116] hover:text-[#4e080c] mt-4"
                  >
                    <span>Lihat Program</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </div>
                <img
                  src="/brawl-site/programs-gloves.png"
                  alt="Sarung tinju Brawl Boxing Camp"
                  className="absolute right-0 bottom-0 h-full w-[52%] object-cover object-right pointer-events-none select-none"
                />
              </article>

              {/* Card 2: About Brawl */}
              <article className="relative overflow-hidden bg-[#f2f2f0] border border-[#dcdcd8] rounded-[4px] min-h-[245px] flex shadow-[0_8px_22px_-16px_rgba(0,0,0,0.28)] group">
                <div className="relative z-10 w-[58%] sm:w-[54%] p-6 flex flex-col justify-between">
                  <div>
                    <h2 className="font-display italic font-extrabold text-[26px] uppercase tracking-tight text-[#0d0e11] leading-none">
                      About Brawl
                    </h2>
                    <p className="text-[12.5px] text-[#3f444e] mt-2 leading-relaxed">
                      Sasana tinju dan bela diri yang berfokus pada pembinaan atlet, sportivitas, dan komunitas di Bogor.
                    </p>
                    <div className="w-9 h-[2px] bg-[#7a1116] mt-4" />
                  </div>
                  <a
                    href="#tentang"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7a1116] hover:text-[#4e080c] mt-4"
                  >
                    <span>Cerita Kami</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </div>
                <img
                  src="/brawl-site/about-ring.png"
                  alt="Ring tinju Brawl Boxing Camp"
                  className="absolute right-0 bottom-0 h-full w-[56%] object-cover object-right pointer-events-none select-none"
                />
              </article>

              {/* Card 3: Our Community */}
              <article className="relative overflow-hidden bg-[#f2f2f0] border border-[#dcdcd8] rounded-[4px] min-h-[245px] flex shadow-[0_8px_22px_-16px_rgba(0,0,0,0.28)] group">
                <div className="relative z-10 w-[56%] sm:w-[52%] p-6 flex flex-col justify-between">
                  <div>
                    <h2 className="font-display italic font-extrabold text-[26px] uppercase tracking-tight text-[#0d0e11] leading-none">
                      Our Community
                    </h2>
                    <p className="text-[12.5px] text-[#3f444e] mt-2 leading-relaxed">
                      Menjadi bagian dari keluarga besar petarung yang saling mendukung di atas maupun luar ring.
                    </p>
                    <div className="w-9 h-[2px] bg-[#7a1116] mt-4" />
                  </div>
                  <a
                    href="#komunitas"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7a1116] hover:text-[#4e080c] mt-4"
                  >
                    <span>Gabung Bersama</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </div>
                <img
                  src="/brawl-site/community-huddle.png"
                  alt="Kebersamaan atlet Brawl Boxing Camp"
                  className="absolute right-0 bottom-0 h-full w-[60%] object-cover object-right pointer-events-none select-none"
                />
              </article>
            </div>
          </div>
        </section>

        {/* OUR PROGRAMS — Interactive 5 Disciplines Editorial Section */}
        <section id="program" className="bg-white border-b border-[#dededa] py-16 sm:py-24">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
              <div>
                <p className="font-display italic font-bold text-xs tracking-[0.2em] uppercase text-[#7a1116]">
                  Our Programs
                </p>
                <h2 className="font-display italic font-extrabold text-4xl sm:text-5xl uppercase tracking-[-0.015em] text-[#0d0e11] leading-[0.94] mt-1">
                  Lima Disiplin Bela Diri
                </h2>
              </div>
              <p className="text-sm text-[#4a4f59] max-w-[44ch] leading-relaxed">
                Pilih program yang sesuai dengan tujuan Anda—mulai dari kebugaran harian, penguasaan teknik, hingga
                persiapan turun ke atas ring.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              {/* Left Program List */}
              <div className="lg:col-span-5 border-y border-[#dcdcd8] divide-y divide-[#dcdcd8]">
                {PROGRAMS.map((item) => {
                  const isActive = item.id === activeProgram;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveProgram(item.id)}
                      className={`w-full text-left py-5 px-4 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                        isActive ? 'bg-[#f6f1f1]' : 'hover:bg-[#f7f7f5]'
                      }`}
                    >
                      <div className="flex items-baseline gap-4">
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            isActive ? 'text-[#7a1116]' : 'text-[#8b909a]'
                          }`}
                        >
                          {item.code}
                        </span>
                        <div>
                          <div
                            className={`font-display italic font-extrabold text-2xl sm:text-[28px] uppercase leading-none ${
                              isActive ? 'text-[#7a1116]' : 'text-[#0d0e11]'
                            }`}
                          >
                            {item.name}
                          </div>
                          <div className="text-xs text-[#5b606a] mt-1">{item.subtitle}</div>
                        </div>
                      </div>
                      <ArrowRight
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isActive ? 'text-[#7a1116] translate-x-1' : 'text-[#9aa0aa]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Right Active Program Feature Panel */}
              <div className="lg:col-span-7 bg-[#0d0e11] text-white rounded-[4px] overflow-hidden flex flex-col justify-between relative">
                <div className="relative h-44 sm:h-52 overflow-hidden border-b border-white/10">
                  <img
                    src="/brawl-site/red-gloves.png"
                    alt="Peralatan latihan Brawl Boxing Camp"
                    className="w-full h-full object-cover object-center opacity-85"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-r from-[#0d0e11] via-[#0d0e11]/75 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-end">
                    <span className="font-mono text-xs text-[#e09c9f] tracking-wider tabular-nums">
                      PROGRAM {selectedProgram.code} / 05
                    </span>
                    <h3 className="font-display italic font-extrabold text-4xl sm:text-5xl uppercase tracking-tight leading-none mt-1">
                      {selectedProgram.name}
                    </h3>
                  </div>
                </div>

                <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6">
                  <div>
                    <p className="text-sm sm:text-[15px] text-neutral-200 leading-relaxed max-w-[60ch]">
                      {selectedProgram.description}
                    </p>

                    <div className="mt-6 pt-5 border-t border-white/10">
                      <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#df9699] mb-3">
                        Fokus Latihan
                      </div>
                      <ul className="space-y-2 text-sm text-neutral-100">
                        {selectedProgram.focus.map((f) => (
                          <li key={f} className="flex items-start gap-2.5">
                            <span className="text-[#c53036] font-bold mt-0.5">→</span>
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                    <div className="flex flex-wrap gap-x-8 gap-y-2 text-xs">
                      <div>
                        <div className="text-neutral-400">Tingkat Kelas</div>
                        <div className="text-white font-semibold mt-0.5">{selectedProgram.level}</div>
                      </div>
                      <div>
                        <div className="text-neutral-400">Perlengkapan</div>
                        <div className="text-white font-semibold mt-0.5">{selectedProgram.gear}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => openJoinModal(selectedProgram.name as CampRegistrationProgram)}
                        className="brawl-gradient-btn inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wide rounded-[4px] text-white whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Daftar {selectedProgram.name}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <a
                        href={programWhatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-[4px] border border-white/25 text-neutral-100 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Tanya WA</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ABOUT BRAWL */}
        <section id="tentang" className="brawl-concrete border-b border-[#dadad7] py-16 sm:py-24">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <div className="relative rounded-[4px] overflow-hidden bg-[#111317] border border-[#cfcfcb] shadow-[0_18px_36px_-22px_rgba(0,0,0,0.45)]">
                <img
                  src="/brawl-site/boxer-action.png"
                  alt="Latihan tinju di Brawl Boxing Camp"
                  className="w-full h-[300px] sm:h-[360px] object-cover object-center"
                />
                <div className="absolute inset-x-0 bottom-0 h-1.5 bg-[#7a1116]" aria-hidden="true" />
              </div>
              <p className="text-xs font-medium text-[#525761] mt-3">
                Brawl Boxing Camp · Cimulang, Ranca Bungur, Kabupaten Bogor
              </p>
            </div>

            <div className="lg:col-span-6">
              <p className="font-display italic font-bold text-xs tracking-[0.2em] uppercase text-[#7a1116]">
                About Brawl
              </p>
              <h2 className="font-display italic font-extrabold text-4xl sm:text-5xl uppercase tracking-[-0.015em] text-[#0d0e11] leading-[0.94] mt-1">
                Lebih dari Sekadar Sasana Tinju
              </h2>
              <p className="text-sm sm:text-[15px] text-[#3a3f49] mt-4 leading-relaxed max-w-[58ch]">
                Berdiri di Ranca Bungur, Kabupaten Bogor, Brawl Boxing Camp menjadi rumah bagi siapa pun yang ingin
                berlatih bela diri secara serius namun tetap hangat. Dari kelas dasar untuk menjaga kebugaran hingga
                pembinaan atlet untuk naik ke ring resmi, semuanya berjalan dengan standar keselamatan dan sportivitas.
              </p>

              <div className="mt-7 divide-y divide-[#d0d0cc] border-y border-[#d0d0cc]">
                {CAMP_VALUES.map((v) => (
                  <div key={v.num} className="py-4 flex gap-5 items-baseline">
                    <span className="font-mono text-xs font-bold text-[#7a1116] tabular-nums shrink-0">{v.num}</span>
                    <div>
                      <h3 className="font-display italic font-bold text-xl uppercase tracking-tight text-[#0d0e11]">
                        {v.title}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#4c515c] mt-1 leading-relaxed">{v.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* UPCOMING EVENT DETAILS */}
        <section id="event" className="bg-white border-b border-[#dededa] py-16 sm:py-24">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            {/* Event Venue Showcase Banner featuring real twilight Omera Land boxing ring */}
            <div className="bg-[#0d0e11] text-white rounded-[4px] overflow-hidden mb-12 border border-[#22252d] grid grid-cols-1 lg:grid-cols-12 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.55)]">
              <div className="lg:col-span-5 p-7 sm:p-9 flex flex-col justify-between relative">
                <div className="hidden lg:block absolute inset-y-0 left-0 w-1 bg-[#7a1116]" aria-hidden="true" />
                <div>
                  <p className="font-display italic font-bold text-xs tracking-[0.2em] uppercase text-[#e4a6a8]">
                    Upcoming Event
                  </p>
                  <h2 className="font-display italic font-extrabold text-3xl sm:text-[42px] uppercase tracking-tight leading-[0.94] mt-1.5">
                    Brawl Boxing Championship <span className="text-[#e4a6a8]">2027</span>
                  </h2>
                  <div className="mt-5 space-y-2 text-xs sm:text-sm text-neutral-200">
                    <div className="flex items-center gap-2.5">
                      <Calendar className="w-4 h-4 text-[#e4a6a8] shrink-0" />
                      <span className="tabular-nums">12 – 13 September 2027</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-[#e4a6a8] shrink-0" />
                      <span>Omera Land, Rancabungur, Bogor</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-white/12 flex gap-8 tabular-nums">
                  <div>
                    <div className="font-display italic font-extrabold text-3xl sm:text-4xl leading-none">50</div>
                    <div className="text-[11px] uppercase tracking-wider text-neutral-300 mt-1">Atlet</div>
                  </div>
                  <div>
                    <div className="font-display italic font-extrabold text-3xl sm:text-4xl leading-none">25</div>
                    <div className="text-[11px] uppercase tracking-wider text-neutral-300 mt-1">Partai</div>
                  </div>
                  <div>
                    <div className="font-display italic font-extrabold text-3xl sm:text-4xl leading-none">10</div>
                    <div className="text-[11px] uppercase tracking-wider text-neutral-300 mt-1">Sasana</div>
                  </div>
                </div>
              </div>

              <figure className="lg:col-span-7 relative bg-[#0a0c10] min-h-[240px] sm:min-h-[300px] lg:min-h-full">
                <img
                  src="/brawl-site/omera-ring.jpg"
                  alt="Ring tinju Brawl Boxing di Omera Land saat senja hari"
                  className="w-full h-full object-cover object-center block"
                />
                <figcaption className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-5 pb-4 pt-10 text-xs text-neutral-200 flex items-center justify-between">
                  <span className="font-semibold tracking-wide">Ring Utama · Omera Land</span>
                  <span className="text-neutral-300 hidden sm:inline">Venue Resmi 2027</span>
                </figcaption>
              </figure>
            </div>

            {/* Schedule & Divisions */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                  <h3 className="font-display italic font-extrabold text-2xl uppercase tracking-tight text-[#0d0e11]">
                    Rangkaian Acara
                  </h3>
                  <div className="inline-flex items-center p-1 bg-[#efefec] border border-[#ddddda] rounded-[4px]">
                    {(
                      [
                        { id: 'all', label: 'Semua' },
                        { id: 'day1', label: 'Hari 1 · 12 Sep' },
                        { id: 'day2', label: 'Hari 2 · 13 Sep' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setDayFilter(tab.id)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-[3px] transition-colors whitespace-nowrap cursor-pointer ${
                          dayFilter === tab.id
                            ? 'bg-[#7a1116] text-white'
                            : 'text-[#494e57] hover:text-[#0d0e11]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-y border-[#dadad6] divide-y divide-[#dadad6]">
                  {visibleSchedule.map((row, idx) => (
                    <div key={idx} className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline">
                      <div className="sm:col-span-4 text-xs font-mono tabular-nums text-[#555b66]">
                        <span className="font-bold text-[#0d0e11]">{row.date}</span>
                        <span className="mx-1.5">·</span>
                        <span>{row.time}</span>
                      </div>
                      <div className="sm:col-span-5 text-sm font-bold text-[#14171c]">{row.title}</div>
                      <div className="sm:col-span-3 text-xs text-[#646974] sm:text-right">{row.place}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4">
                <h3 className="font-display italic font-extrabold text-2xl uppercase tracking-tight text-[#0d0e11] mb-5">
                  Kategori Tanding
                </h3>
                <div className="border-y border-[#dadad6] divide-y divide-[#dadad6]">
                  {DIVISIONS.map((d) => (
                    <div key={d.name} className="py-3.5">
                      <div className="text-sm font-bold text-[#0d0e11]">{d.name}</div>
                      <div className="text-xs text-[#626772] mt-0.5 tabular-nums">{d.detail}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center gap-2 text-xs text-[#4f545e]">
                  <ShieldCheck className="w-4 h-4 text-[#7a1116] shrink-0" />
                  <span>Pengawasan wasit berlisensi &amp; tim medis ringside siaga penuh.</span>
                </div>
                <button
                  type="button"
                  onClick={() => openJoinModal('Championship 2027')}
                  className="brawl-gradient-btn inline-flex items-center gap-2 mt-4 px-4 py-2.5 text-xs font-bold uppercase tracking-wide rounded-[4px] text-white cursor-pointer"
                >
                  <span>Daftar Peserta / Sasana</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* OUR COMMUNITY */}
        <section id="komunitas" className="brawl-concrete-subtle border-b border-[#d8d8d4] py-16 sm:py-24">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end mb-10">
              <div className="lg:col-span-6">
                <p className="font-display italic font-bold text-xs tracking-[0.2em] uppercase text-[#7a1116]">
                  Our Community
                </p>
                <h2 className="font-display italic font-extrabold text-4xl sm:text-5xl uppercase tracking-[-0.015em] text-[#0d0e11] leading-[0.94] mt-1">
                  Berlatih Keras, Tumbuh Bersama
                </h2>
              </div>
              <div className="lg:col-span-6">
                <p className="text-sm sm:text-[15px] text-[#3d424c] leading-relaxed max-w-[54ch]">
                  Di Brawl, tidak ada yang berjuang sendirian. Atlet, pelatih, dan anggota baru saling menguatkan dalam
                  setiap sesi pad work, sparring persahabatan, hingga turun bersama mendukung rekan di arena kejuaraan.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Large Community Huddle */}
              <figure className="md:col-span-7 bg-[#e7e7e4] rounded-[4px] overflow-hidden relative min-h-[290px] flex items-end border border-[#cfcfcb]">
                <img
                  src="/brawl-site/community-huddle.png"
                  alt="Keluarga besar atlet Brawl Boxing Camp"
                  className="absolute inset-0 w-full h-full object-cover object-[70%_bottom] scale-[1.08]"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent"
                  aria-hidden="true"
                />
                <figcaption className="relative z-10 p-6 text-white">
                  <div className="font-display italic font-extrabold text-2xl uppercase leading-none">
                    Satu Tim, Satu Semangat
                  </div>
                  <p className="text-xs text-neutral-300 mt-1.5">
                    Sesi kebersamaan dan dukungan antar anggota setelah latihan sore.
                  </p>
                </figcaption>
              </figure>

              {/* Ring & Gear Stack */}
              <div className="md:col-span-5 grid grid-rows-2 gap-5">
                <figure className="bg-[#e7e7e4] rounded-[4px] overflow-hidden relative min-h-[155px] flex items-end border border-[#cfcfcb]">
                  <img
                    src="/brawl-site/about-ring.png"
                    alt="Ring latihan Brawl Boxing Camp"
                    className="absolute inset-0 w-full h-full object-cover object-[75%_center] scale-[1.12]"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"
                    aria-hidden="true"
                  />
                  <figcaption className="relative z-10 p-4 text-white text-xs font-bold uppercase tracking-wide">
                    Ring Utama · Ranca Bungur
                  </figcaption>
                </figure>
                <figure className="bg-[#e7e7e4] rounded-[4px] overflow-hidden relative min-h-[155px] flex items-end border border-[#cfcfcb]">
                  <img
                    src="/brawl-site/programs-gloves.png"
                    alt="Sarung tinju setelah sesi sparring"
                    className="absolute inset-0 w-full h-full object-cover object-[80%_center] scale-[1.14]"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"
                    aria-hidden="true"
                  />
                  <figcaption className="relative z-10 p-4 text-white text-xs font-bold uppercase tracking-wide">
                    Disiplin · Sportivitas · Persaudaraan
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        {/* CONTACT SECTION */}
        <section id="kontak" className="bg-white py-16 sm:py-24">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5">
              <p className="font-display italic font-bold text-xs tracking-[0.2em] uppercase text-[#7a1116]">
                Contact
              </p>
              <h2 className="font-display italic font-extrabold text-4xl sm:text-5xl uppercase tracking-[-0.015em] text-[#0d0e11] leading-[0.94] mt-1">
                Mulai Latihan Hari Ini
              </h2>
              <p className="text-sm text-[#4a4f59] mt-3 leading-relaxed">
                Kunjungi langsung camp kami atau kirim pesan untuk menanyakan jadwal kelas, kelas percobaan, maupun
                pendaftaran kejuaraan 2027.
              </p>

              <div className="mt-7 space-y-4 text-sm border-t border-[#dededa] pt-6">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#7a1116] shrink-0 mt-1" />
                  <div>
                    <div className="font-bold text-[#0d0e11]">Alamat Camp</div>
                    <div className="text-[#4e535d] mt-0.5 leading-relaxed">
                      FPG5+M86, Cimulang, Kec. Ranca Bungur, Kabupaten Bogor, Jawa Barat 16310
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#7a1116] shrink-0 mt-1" />
                  <div>
                    <div className="font-bold text-[#0d0e11]">WhatsApp Resmi</div>
                    <a
                      href="https://wa.me/6285111046053"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#4e535d] hover:text-[#7a1116] tabular-nums underline-offset-4 hover:underline"
                    >
                      0851-1104-6053
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#7a1116] shrink-0 mt-1" />
                  <div>
                    <div className="font-bold text-[#0d0e11]">Email</div>
                    <a
                      href="mailto:hello@brawlboxingcamp.com"
                      className="text-[#4e535d] hover:text-[#7a1116] underline-offset-4 hover:underline"
                    >
                      hello@brawlboxingcamp.com
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#f3f3f1] border border-[#dcdcd8] rounded-[4px] p-6 sm:p-8">
              <h3 className="font-display italic font-extrabold text-2xl uppercase tracking-tight text-[#0d0e11]">
                Kirim Pesan via WhatsApp
              </h3>
              <p className="text-xs sm:text-sm text-[#565b65] mt-1">
                Pilih program atau keperluan Anda, lalu lanjutkan pesan langsung ke WhatsApp Brawl Boxing Camp.
              </p>

              {formSent ? (
                <div className="mt-6 space-y-4">
                  <div className="flex items-start gap-3 text-sm text-[#14532d] bg-[#eefaf1] border border-[#b9e6c7] rounded-[4px] p-4">
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">Pesan siap dikirim.</div>
                      <p className="text-xs mt-1">Klik tombol di bawah untuk membuka chat WhatsApp dengan admin camp.</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wide rounded-[4px] bg-[#7a1116] text-white hover:bg-[#5e0b10] transition-colors"
                    >
                      <span>Buka WhatsApp</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setFormSent(false);
                        setSenderMsg('');
                      }}
                      className="px-4 py-2.5 text-xs font-semibold rounded-[4px] border border-[#cbcbc7] text-[#3a3f48] hover:text-[#0d0e11] cursor-pointer"
                    >
                      Tulis Ulang
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleInquiry} className="mt-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="block text-xs font-bold text-[#2b2f37] mb-1.5">
                        Nama Lengkap <span className="text-[#7a1116]">*</span>
                      </span>
                      <input
                        type="text"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="Nama Anda"
                        className="w-full px-3.5 py-2.5 text-sm bg-white text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#7a1116]"
                      />
                    </label>
                    <label className="block">
                      <span className="block text-xs font-bold text-[#2b2f37] mb-1.5">Program / Topik</span>
                      <select
                        value={interest}
                        onChange={(e) => setInterest(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#7a1116]"
                      >
                        <option value="Boxing">Boxing</option>
                        <option value="Kick Boxing">Kick Boxing</option>
                        <option value="Muaythai">Muaythai</option>
                        <option value="Kick Striking">Kick Striking</option>
                        <option value="Silat">Silat</option>
                        <option value="Kejuaraan 2027">Brawl Boxing Championship 2027</option>
                        <option value="Kerja Sama / Sponsor">Kerja Sama &amp; Sponsor</option>
                      </select>
                    </label>
                  </div>

                  <label className="block">
                    <span className="block text-xs font-bold text-[#2b2f37] mb-1.5">
                      Pesan <span className="text-[#7a1116]">*</span>
                    </span>
                    <textarea
                      rows={4}
                      value={senderMsg}
                      onChange={(e) => setSenderMsg(e.target.value)}
                      placeholder="Tuliskan pertanyaan mengenai jadwal kelas, trial latihan, atau informasi event..."
                      className="w-full px-3.5 py-2.5 text-sm bg-white text-[#0d0e11] border border-[#d4d4d0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#7a1116]"
                    />
                  </label>

                  {formError && <p className="text-xs font-semibold text-[#8a1117]">{formError}</p>}

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#646974]">Respon cepat di jam operasional camp.</span>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wide rounded-[4px] bg-[#7a1116] text-white hover:bg-[#5e0b10] transition-colors cursor-pointer"
                    >
                      <span>Siapkan Pesan</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* BOLD BLACK + MAROON SLASH FOOTER */}
      <footer className="relative overflow-hidden bg-[#0d0e11] text-white border-t border-white/10">
        <svg
          className="hidden sm:block absolute right-0 top-0 h-full w-[48%] pointer-events-none"
          viewBox="0 0 600 110"
          preserveAspectRatio="xMaxYMid slice"
          aria-hidden="true"
        >
          <polygon points="120,0 240,0 140,110 20,110" fill="#7a1116" opacity="0.55" />
          <polygon points="290,0 430,0 330,110 190,110" fill="#7a1116" opacity="0.88" />
          <polygon points="480,0 600,0 600,110 390,110" fill="#52090d" opacity="0.85" />
        </svg>

        <div className="relative z-10 max-w-[1280px] mx-auto px-5 sm:px-8 py-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex flex-wrap items-center gap-4">
            <a href="#beranda" className="flex items-center gap-2.5 whitespace-nowrap">
              <img
                src="/brawl-logo.png"
                alt="BRAWL Pro Team"
                className="w-8 h-8 rounded-full object-contain bg-white p-0.5 shrink-0"
              />
              <div className="flex flex-col leading-none">
                <span className="font-display italic font-extrabold text-xl tracking-tight text-white leading-[0.88]">
                  BRAWL
                </span>
                <span className="font-display font-bold text-[9px] tracking-[0.2em] text-neutral-300 uppercase mt-0.5">
                  Boxing Camp
                </span>
              </div>
            </a>
            <span className="hidden sm:inline-block w-px h-6 bg-white/25" aria-hidden="true" />
            <span className="font-display italic font-bold text-xs tracking-[0.26em] uppercase text-neutral-200">
              Discipline · Stronger · Together
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-neutral-200">
            <a href="#program" className="hover:text-white transition-colors">
              Program
            </a>
            <a href="#event" className="hover:text-white transition-colors">
              Event
            </a>
            <a href="#kontak" className="hover:text-white transition-colors">
              Kontak
            </a>
            <button
              type="button"
              onClick={onOpenLogin}
              className="text-neutral-300 hover:text-white underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              Portal Panitia
            </button>
            <div className="flex items-center gap-3 pl-2 border-l border-white/20">
              <a
                href="https://wa.me/6285111046053"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp Brawl Boxing Camp"
                className="hover:text-[#f0a5a8] transition-colors"
              >
                <Phone className="w-4 h-4" />
              </a>
              <a
                href="mailto:hello@brawlboxingcamp.com"
                aria-label="Email Brawl Boxing Camp"
                className="hover:text-[#f0a5a8] transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
              <a
                href="#kontak"
                aria-label="Lokasi Brawl Boxing Camp"
                className="hover:text-[#f0a5a8] transition-colors"
              >
                <MapPin className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </footer>
      {/* Join Camp Registration Modal */}
      <JoinCampModal open={joinOpen} onClose={() => setJoinOpen(false)} defaultProgram={joinProgram} />
    </div>
  );
};
