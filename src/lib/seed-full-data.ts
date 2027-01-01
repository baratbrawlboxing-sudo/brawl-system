import { doc, setDoc, updateDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.ts';
import {
  DOCUMENT_CATEGORIES,
  EQUIPMENT_CATEGORIES,
  canAccessModule,
  canEditModule,
} from './constants.ts';
import type { UserRole } from '../types/index.ts';

export interface SeedOptions {
  eventName: string;
  edition: string;
  venue: string;
  dateLabel: string;
  startDate: string;
  endDate: string;
  directorName: string;
  organizer: string;
  athleteCount: number; // default 50
  matchCount: number; // default 25
  mode: 'new_event' | 'active_event';
  activeEventId?: string;
  sections: {
    participants: boolean;
    matches: boolean;
    rundown: boolean;
    committee: boolean;
    documents: boolean;
    legal: boolean;
    meetings: boolean;
    equipment: boolean;
    medical: boolean;
    sponsors: boolean;
    finance: boolean;
    documentation: boolean;
    lpj: boolean;
  };
}

export const DEFAULT_SEED_OPTIONS: SeedOptions = {
  eventName: 'Brawl Boxing Championship 2027',
  edition: '2027 Annual Edition',
  venue: 'Omera Land, Rancabungur',
  dateLabel: '12 – 13 September 2027',
  startDate: '2027-09-12',
  endDate: '2027-09-13',
  directorName: 'Ahmad Pratama',
  organizer: 'Brawl Boxing Camp',
  athleteCount: 50,
  matchCount: 25,
  mode: 'new_event',
  sections: {
    participants: true,
    matches: true,
    rundown: true,
    committee: true,
    documents: true,
    legal: true,
    meetings: true,
    equipment: true,
    medical: true,
    sponsors: true,
    finance: true,
    documentation: true,
    lpj: true,
  },
};

const CLUBS = [
  { name: 'Brawl Boxing Camp', city: 'Bogor', headCoach: 'Coach Hendra Gunawan', contactPhone: '0812-8801-1001' },
  { name: 'Garuda Fighter BC', city: 'Jakarta Selatan', headCoach: 'Coach Bambang Setiawan', contactPhone: '0812-8801-1002' },
  { name: 'Padjadjaran Boxing', city: 'Bandung', headCoach: 'Coach Dedi Supriadi', contactPhone: '0812-8801-1003' },
  { name: 'Siliwangi Gym', city: 'Depok', headCoach: 'Coach Rudi Hartono', contactPhone: '0812-8801-1004' },
  { name: 'Patriot Boxing Club', city: 'Bekasi', headCoach: 'Coach Wahyu Nugroho', contactPhone: '0812-8801-1005' },
  { name: 'Rajawali Fight Camp', city: 'Tangerang', headCoach: 'Coach Eko Prasetyo', contactPhone: '0812-8801-1006' },
  { name: 'Ksatria Ring BC', city: 'Sukabumi', headCoach: 'Coach Asep Saepudin', contactPhone: '0812-8801-1007' },
  { name: 'Bintang Timur Gym', city: 'Cibinong', headCoach: 'Coach Yudi Firmansyah', contactPhone: '0812-8801-1008' },
  { name: 'Elang Ring Boxing', city: 'Karawang', headCoach: 'Coach Agus Salim', contactPhone: '0812-8801-1009' },
  { name: 'Singa Putih BC', city: 'Cianjur', headCoach: 'Coach Taufik Hidayat', contactPhone: '0812-8801-1010' },
];

const MALE_FIRST = [
  'Rizky', 'Fajar', 'Bagus', 'Dimas', 'Arif', 'Rendra', 'Ilham', 'Taufik', 'Hadi', 'Galang',
  'Reza', 'Farhan', 'Dani', 'Wahyu', 'Eko', 'Agus', 'Joko', 'Bayu', 'Surya', 'Putra',
  'Budi', 'Andi', 'Hendra', 'Yoga', 'Aldi', 'Yusuf', 'Rama', 'Iqbal', 'Naufal', 'Tegar',
  'Zaki', 'Dika', 'Lutfi', 'Riko', 'Guntur', 'Arman', 'Fikri', 'Sandi', 'Rangga', 'Pandu',
];

const FEMALE_FIRST = [
  'Aulia', 'Nisa', 'Siti', 'Putri', 'Dewi', 'Fitri', 'Dina', 'Rani', 'Wulan', 'Tari',
  'Intan', 'Maya', 'Laras', 'Nadia', 'Salsa', 'Karin', 'Sari', 'Bella',
];

const LAST_NAMES = [
  'Pratama', 'Saputra', 'Wijaya', 'Santoso', 'Hidayat', 'Nugroho', 'Setiawan', 'Ramadhan',
  'Kurniawan', 'Gunawan', 'Wibowo', 'Mahendra', 'Firmansyah', 'Permana', 'Susanto', 'Hakim',
  'Kusuma', 'Utomo', 'Prasetyo', 'Syahputra', 'Maulana', 'Fauzan', 'Akbar', 'Siregar',
  'Nasution', 'Lubis', 'Haryanto', 'Lesmana', 'Suryadi', 'Pangestu', 'Putranto', 'Sulaeman',
  'Raharjo', 'Handoko', 'Mulyadi', 'Kustiawan', 'Firdaus', 'Supriadi', 'Hartono', 'Zulkarnain',
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildRandomNameGenerator() {
  const used = new Set<string>();
  const malePool = shuffleArray(MALE_FIRST);
  const femalePool = shuffleArray(FEMALE_FIRST);
  const lastPool = shuffleArray(LAST_NAMES);
  let mIdx = 0;
  let fIdx = 0;
  let lIdx = 0;

  return (gender: 'Male' | 'Female'): string => {
    for (let attempt = 0; attempt < 200; attempt++) {
      const first =
        gender === 'Female'
          ? femalePool[(fIdx++ + Math.floor(attempt / 3)) % femalePool.length]
          : malePool[(mIdx++ + Math.floor(attempt / 3)) % malePool.length];
      const last = lastPool[(lIdx++ + attempt * 7) % lastPool.length];
      const full = `${first} ${last}`;
      if (!used.has(full)) {
        used.add(full);
        return full;
      }
    }
    return gender === 'Female' ? `Atlet Putri ${used.size + 1}` : `Atlet Putra ${used.size + 1}`;
  };
}

const WEIGHT_SCHEDULE = [
  { cat: 'Elite Men', wc: '48 kg (Minimum)', gender: 'Male' as const },
  { cat: 'Elite Men', wc: '51 kg (Flyweight)', gender: 'Male' as const },
  { cat: 'Elite Men', wc: '54 kg (Bantamweight)', gender: 'Male' as const },
  { cat: 'Elite Men', wc: '57 kg (Featherweight)', gender: 'Male' as const },
  { cat: 'Elite Men', wc: '60 kg (Lightweight)', gender: 'Male' as const },
  { cat: 'Elite Men', wc: '63.5 kg (Light Welter)', gender: 'Male' as const },
  { cat: 'Elite Men', wc: '67 kg (Welterweight)', gender: 'Male' as const },
  { cat: 'Elite Men', wc: '71 kg (Light Middle)', gender: 'Male' as const },
  { cat: 'Elite Men', wc: '75 kg (Middleweight)', gender: 'Male' as const },
  { cat: 'Elite Men', wc: '80 kg (Light Heavy)', gender: 'Male' as const },
  { cat: 'Youth', wc: '51 kg (Flyweight)', gender: 'Male' as const },
  { cat: 'Youth', wc: '54 kg (Bantamweight)', gender: 'Male' as const },
  { cat: 'Youth', wc: '57 kg (Featherweight)', gender: 'Male' as const },
  { cat: 'Youth', wc: '60 kg (Lightweight)', gender: 'Male' as const },
  { cat: 'Amateur Open', wc: '63.5 kg (Light Welter)', gender: 'Male' as const },
  { cat: 'Amateur Open', wc: '67 kg (Welterweight)', gender: 'Male' as const },
  { cat: 'Amateur Open', wc: '71 kg (Light Middle)', gender: 'Male' as const },
  { cat: 'Amateur Open', wc: '75 kg (Middleweight)', gender: 'Male' as const },
  { cat: 'Schoolboys / Junior', wc: '46 kg (Pinweight)', gender: 'Male' as const },
  { cat: 'Schoolboys / Junior', wc: '48 kg (Minimum)', gender: 'Male' as const },
  { cat: 'Schoolboys / Junior', wc: '51 kg (Flyweight)', gender: 'Male' as const },
  { cat: 'Elite Women', wc: '48 kg (Minimum)', gender: 'Female' as const },
  { cat: 'Elite Women', wc: '51 kg (Flyweight)', gender: 'Female' as const },
  { cat: 'Elite Women', wc: '54 kg (Bantamweight)', gender: 'Female' as const },
  { cat: 'Elite Women', wc: '57 kg (Featherweight)', gender: 'Female' as const },
];

const OFFICIALS = [
  'Wasit Andi Kurniawan (Nasional)',
  'Wasit Budi Hartoyo (Pengprov)',
  'Wasit Slamet Riyadi (Nasional)',
  'Wasit Teguh Santoso (Pengprov)',
  'Wasit Hendro Kusumo (AIBA Star 1)',
];

const DECISIONS = [
  'UD (Unanimous Decision)',
  'SD (Split Decision)',
  'MD (Majority Decision)',
  'RSC (Referee Stops Contest)',
  'TKO (Technical Knockout)',
];

interface WriteOp {
  path: string[];
  data: Record<string, unknown>;
}

async function commitInChunks(ops: WriteOp[]) {
  const CHUNK_SIZE = 380;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + CHUNK_SIZE);
    for (const op of slice) {
      const ref = doc(db, op.path[0], ...op.path.slice(1));
      batch.set(ref, op.data);
    }
    await batch.commit();
  }
}

export interface SeedResult {
  eventId: string;
  counts: Record<string, number>;
  skippedRestricted: string[];
}

export async function generateFullEventData(
  options: SeedOptions,
  uid: string,
  actorName: string,
  role: UserRole,
  onProgress?: (label: string) => void
): Promise<SeedResult> {
  const suffix = Date.now().toString(36).slice(-5);
  const eventId =
    options.mode === 'active_event' && options.activeEventId
      ? options.activeEventId
      : `brawl_evt_${suffix}`;

  const athleteCount = Math.max(2, Math.min(60, Math.floor(options.athleteCount / 2) * 2));
  const matchCount = Math.max(1, Math.min(30, options.matchCount));
  const skippedRestricted: string[] = [];
  const counts: Record<string, number> = {};

  // Step 1: Ensure parent event doc exists first (required by exists() in Firestore rules)
  onProgress?.('Menyiapkan data utama event...');
  const eventRef = doc(db, 'events', eventId);
  const canUpdateEventMeta = role === 'super_admin' || role === 'event_director';

  if (options.mode === 'active_event' && options.activeEventId) {
    if (canUpdateEventMeta) {
      await updateDoc(eventRef, {
        targetParticipants: athleteCount,
        targetMatches: matchCount,
        updatedAt: serverTimestamp(),
      });
    }
  } else {
    await setDoc(eventRef, {
      name: options.eventName.trim().slice(0, 160),
      edition: options.edition.trim().slice(0, 60),
      organizer: options.organizer.trim().slice(0, 120),
      director: options.directorName.trim().slice(0, 120),
      coordinator: 'Divisi Operasional & Kompetisi',
      dateLabel: options.dateLabel.trim().slice(0, 80),
      startDate: options.startDate.slice(0, 40),
      endDate: options.endDate.slice(0, 40),
      venue: options.venue.trim().slice(0, 200),
      description: `Kejuaraan tinju amatir & elite resmi oleh ${options.organizer} di ${options.venue} dengan target ${athleteCount} atlet dari 10 sasana dan ${matchCount} partai resmi.`,
      status: 'Preparation',
      targetParticipants: athleteCount,
      targetMatches: matchCount,
      archived: false,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const ops: WriteOp[] = [];
  const canPrivate = ['super_admin', 'event_director', 'secretary', 'competition_admin', 'medical_personnel'].includes(role);
  const canFinance = canAccessModule(role, 'finance') && canEditModule(role, 'finance');
  const canMedical = canAccessModule(role, 'medical');

  // Track generated athletes for clean pairing in matches
  const generatedAthletes: {
    id: string;
    fullName: string;
    gender: 'Male' | 'Female';
    clubName: string;
    category: string;
    weightClass: string;
  }[] = [];

  // Step 2: Clubs + Participants (default 50) + Private Info
  if (options.sections.participants && canEditModule(role, 'participants')) {
    onProgress?.(`Menyiapkan 10 sasana & ${athleteCount} peserta...`);
    CLUBS.forEach((club, idx) => {
      ops.push({
        path: ['events', eventId, 'clubs', `club_${suffix}_${idx + 1}`],
        data: {
          name: club.name,
          city: club.city,
          headCoach: club.headCoach,
          contactPhone: club.contactPhone,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    });
    counts.clubs = CLUBS.length;

    const nextRandomName = buildRandomNameGenerator();
    const shuffledClubs = shuffleArray(CLUBS);
    const pairSlots = Math.ceil(athleteCount / 2);

    for (let slot = 0; slot < pairSlots; slot++) {
      const ws = WEIGHT_SCHEDULE[slot % WEIGHT_SCHEDULE.length];
      for (let corner = 0; corner < 2; corner++) {
        if (generatedAthletes.length >= athleteCount) break;
        const globalIdx = generatedAthletes.length;
        const clubA = shuffledClubs[slot % shuffledClubs.length];
        const clubB = shuffledClubs[(slot + 3 + (slot % 4)) % shuffledClubs.length];
        const club = corner === 0 ? clubA : clubB;
        const fullName = nextRandomName(ws.gender);

        const pid = `ath_${suffix}_${String(globalIdx + 1).padStart(2, '0')}`;
        const regStatus = 'Confirmed';
        const verStatus = globalIdx < athleteCount - 3 ? 'Verified' : 'Under Review';
        const medStatus = globalIdx < athleteCount - 4 ? 'Cleared' : 'Pending';

        generatedAthletes.push({
          id: pid,
          fullName,
          gender: ws.gender,
          clubName: club.name,
          category: ws.cat,
          weightClass: ws.wc,
        });

        ops.push({
          path: ['events', eventId, 'participants', pid],
          data: {
            fullName,
            gender: ws.gender,
            clubName: club.name,
            coachName: club.headCoach,
            category: ws.cat,
            weightClass: ws.wc,
            experience: ws.cat === 'Schoolboys / Junior' ? 'Junior (0–3 bouts)' : ws.cat === 'Youth' ? 'Youth (2–6 bouts)' : 'Amateur (4–12 bouts)',
            registrationDate: `2027-07-${String((globalIdx % 25) + 1).padStart(2, '0')}`,
            registrationStatus: regStatus,
            verificationStatus: verStatus,
            medicalStatus: medStatus,
            createdBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });

        if (canPrivate) {
          const birthYear = ws.cat === 'Schoolboys / Junior' ? 2010 : ws.cat === 'Youth' ? 2008 : 2001 - (globalIdx % 5);
          ops.push({
            path: ['events', eventId, 'participants', pid, 'private', 'info'],
            data: {
              dateOfBirth: `${birthYear}-${String((globalIdx % 12) + 1).padStart(2, '0')}-${String((globalIdx % 27) + 1).padStart(2, '0')}`,
              identityNumber: `3201${String(1000000000 + globalIdx * 137)}`,
              coachContact: club.contactPhone,
              emergencyContact: `Keluarga ${fullName.split(' ')[0]} — 0813-${String(7000 + globalIdx)}-${String(2100 + globalIdx)}`,
              medicalNotes: medStatus === 'Cleared' ? 'Hasil cek tekanan darah, mata, dan surat sehat dokter dinyatakan layak bertanding (contoh data).' : 'Menunggu pemeriksaan ulang pra-tanding oleh tim medis resmi.',
              updatedBy: uid,
              updatedAt: serverTimestamp(),
            },
          });
        }
      }
    }
    counts.participants = generatedAthletes.length;
  }

  // Step 3: Matches (default 25 bouts pairing the 50 athletes cleanly — half already completed!)
  if (options.sections.matches && canEditModule(role, 'fight-card')) {
    const completedCount = Math.ceil(matchCount / 2); // e.g., 13 completed out of 25
    onProgress?.(`Menyusun ${matchCount} partai (${completedCount} selesai)...`);
    for (let i = 0; i < matchCount; i++) {
      const red = generatedAthletes[i * 2];
      const blue = generatedAthletes[i * 2 + 1];
      const ws = WEIGHT_SCHEDULE[i % WEIGHT_SCHEDULE.length];
      const isDay2 = i >= completedCount;
      const session = i < 8 ? 'Day 1 · Session 1' : i < completedCount ? 'Day 1 · Session 2' : i < matchCount - 5 ? 'Day 2 · Session 1' : 'Day 2 · Main Card';
      const hour = 10 + Math.floor((i % 10) * 0.7);
      const min = (i % 2) * 30;
      const scheduleTime = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;

      let status: 'Draft' | 'Pending Verification' | 'Confirmed' | 'Ready' | 'Completed' = 'Confirmed';
      let winner = '';
      let decisionType = '';
      let officialResult = '';
      let resultApprovalStatus: 'Pending' | 'Under Review' | 'Approved' = 'Pending';

      if (i < completedCount) {
        status = 'Completed';
        const redWins = Math.random() < 0.5;
        winner = redWins ? red?.fullName || `Sudut Merah #${i + 1}` : blue?.fullName || `Sudut Biru #${i + 1}`;
        decisionType = DECISIONS[Math.floor(Math.random() * DECISIONS.length)];
        officialResult = `${winner} menang melalui ${decisionType}`;
        resultApprovalStatus = 'Under Review'; // Tetap bisa diedit atau dihapus langsung
      } else if (i < completedCount + Math.ceil((matchCount - completedCount) * 0.65)) {
        status = 'Ready';
      } else {
        status = 'Confirmed';
      }

      ops.push({
        path: ['events', eventId, 'matches', `mch_${suffix}_${String(i + 1).padStart(2, '0')}`],
        data: {
          matchNumber: i + 1,
          redAthleteId: red?.id || '',
          blueAthleteId: blue?.id || '',
          redAthleteName: red?.fullName || `Sudut Merah #${i + 1}`,
          blueAthleteName: blue?.fullName || `Sudut Biru #${i + 1}`,
          redClub: red?.clubName || CLUBS[i % CLUBS.length].name,
          blueClub: blue?.clubName || CLUBS[(i + 3) % CLUBS.length].name,
          category: red?.category || ws.cat,
          weightClass: red?.weightClass || ws.wc,
          session,
          scheduleTime: `${isDay2 ? 'Day 2' : 'Day 1'} ${scheduleTime}`,
          status,
          assignedOfficial: OFFICIALS[i % OFFICIALS.length],
          officialResult,
          winner,
          decisionType,
          resultApprovalStatus,
          approvedBy: '',
          notes: i >= 20 ? 'Main Event / Partai unggulan — wajib verifikasi akhir tim medis & wasit.' : 'Format 3 ronde x 2 menit (amatir). Contoh data dapat diedit.',
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }
    counts.matches = matchCount;
  }

  // Step 4: Rundown (10 activities)
  if (options.sections.rundown && canEditModule(role, 'rundown')) {
    onProgress?.('Menyusun rundown acara 2 hari...');
    const rundownData = [
      { dayLabel: 'Day 1', startTime: '08:00', endTime: '09:30', duration: '1j 30m', activityName: 'Registrasi Ulang & Timbang Badan', division: 'Competition Division', picName: 'Koordinator Registrasi', location: 'Lobby Registration Desk', status: 'Completed', description: 'Verifikasi identitas, surat kesehatan, dan penimbangan berat badan seluruh atlet.' },
      { dayLabel: 'Day 1', startTime: '09:30', endTime: '11:00', duration: '1j 30m', activityName: 'Technical Meeting & Drawing Resmi', division: 'Competition Division', picName: options.directorName, location: 'Main Hall – ' + options.venue, status: 'Completed', description: 'Pembahasan peraturan pertandingan, pengecekan perlengkapan, dan pengundian partai.' },
      { dayLabel: 'Day 1', startTime: '11:00', endTime: '12:30', duration: '1j 30m', activityName: 'Inspeksi Ring, Audio & Kesiapan Medis', division: 'Equipment Division', picName: 'Kepala Perlengkapan', location: 'Ring Utama', status: 'Completed', description: 'Uji kelayakan kanvas ring, lampu sorot, sound system, LED screen, dan kesiapan ambulans.' },
      { dayLabel: 'Day 1', startTime: '13:00', endTime: '13:45', duration: '45m', activityName: 'Upacara Pembukaan (Opening Ceremony)', division: 'Event Director', picName: options.directorName, location: 'Main Stage', status: 'Completed', description: 'Sambutan panitia, menyanyikan Indonesia Raya, dan pemukulan bel pembukaan kejuaraan.' },
      { dayLabel: 'Day 1', startTime: '14:00', endTime: '17:30', duration: '3j 30m', activityName: 'Pertandingan Sesi 1 (Partai #1 – #8)', division: 'Competition Division', picName: 'Wasit Utama', location: 'Ring Utama', status: 'Completed', description: 'Babak penyisihan kelas Schoolboys, Junior, Youth, dan Elite.' },
      { dayLabel: 'Day 1', startTime: '19:00', endTime: '21:30', duration: '2j 30m', activityName: 'Pertandingan Sesi 2 (Partai #9 – #13)', division: 'Competition Division', picName: 'Wasit Utama', location: 'Ring Utama', status: 'Completed', description: 'Pertandingan lanjutan kategori Amateur Open dan Elite Men.' },
      { dayLabel: 'Day 2', startTime: '08:30', endTime: '09:30', duration: '1j', activityName: 'Pemeriksaan Medis & Timbang Ulang Hari 2', division: 'Medical Division', picName: 'dr. Rina Marlina', location: 'Pos Medis & Registrasi', status: 'In Progress', description: 'Cek kesiapan fisik bagi atlet yang bertanding pada hari kedua.' },
      { dayLabel: 'Day 2', startTime: '10:00', endTime: '13:30', duration: '3j 30m', activityName: 'Pertandingan Sesi 3 (Partai #14 – #20)', division: 'Competition Division', picName: 'Wasit Utama', location: 'Ring Utama', status: 'Not Started', description: 'Partai semifinal & kategori Elite Women.' },
      { dayLabel: 'Day 2', startTime: '14:30', endTime: '17:30', duration: '3j', activityName: 'Main Card & Partai Final (#21 – #25)', division: 'Competition Division', picName: options.directorName, location: 'Ring Utama', status: 'Not Started', description: 'Lima partai unggulan penentuan juara umum Brawl Boxing Championship 2027.' },
      { dayLabel: 'Day 2', startTime: '17:30', endTime: '18:30', duration: '1j', activityName: 'Awarding Ceremony & Penutupan', division: 'Hospitality Division', picName: 'MC & Sekretaris', location: 'Main Stage', status: 'Not Started', description: 'Penyerahan medali, trofi juara umum, sertifikat, dan sesi foto bersama sponsor.' },
    ];
    rundownData.forEach((item, idx) => {
      ops.push({
        path: ['events', eventId, 'rundown', `rnd_${suffix}_${idx + 1}`],
        data: { ...item, orderIndex: idx + 1, notes: '', createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      });
    });
    counts.rundown = rundownData.length;
  }

  // Step 5: Committee (15 positions)
  if (options.sections.committee && canEditModule(role, 'committee')) {
    onProgress?.('Menyusun struktur panitia 15 divisi...');
    const commData = [
      { fullName: 'H. Darmawan Putra', position: 'Person in Charge', division: 'Executive', phone: '0811-2200-01', email: 'pic@brawlboxing.example', taskProgress: 90, workStatus: 'Active', responsibilities: 'Penanggung jawab utama seluruh rangkaian kejuaraan.' },
      { fullName: options.directorName, position: 'Event Director', division: 'Executive', phone: '0811-2200-02', email: 'director@brawlboxing.example', taskProgress: 85, workStatus: 'Active', responsibilities: 'Memimpin eksekusi, persetujuan dokumen, dan koordinasi antar divisi.' },
      { fullName: 'Reza Pahlevi', position: 'Event Coordinator', division: 'Executive', phone: '0811-2200-03', email: 'coord@brawlboxing.example', taskProgress: 80, workStatus: 'Active', responsibilities: 'Koordinasi lapangan harian dan pemantauan jadwal acara.' },
      { fullName: 'Siti Aminah', position: 'Secretary', division: 'Secretariat', phone: '0811-2200-04', email: 'secretary@brawlboxing.example', taskProgress: 95, workStatus: 'Active', responsibilities: 'Persuratan, administrasi peserta, notulen TM, dan penyusunan LPJ.' },
      { fullName: 'Dewi Lestari', position: 'Treasurer', division: 'Finance', phone: '0811-2200-05', email: 'finance@brawlboxing.example', taskProgress: 75, workStatus: 'Active', responsibilities: 'Pengelolaan RAB, transaksi masuk/keluar, bukti bayar, dan laporan keuangan.' },
      { fullName: 'Hendra Gunawan', position: 'Competition Division', division: 'Competition', phone: '0811-2200-06', email: 'comp@brawlboxing.example', taskProgress: 82, workStatus: 'Active', responsibilities: 'Penjadwalan partai, verifikasi kelas berat, dan rekap hasil resmi.' },
      { fullName: 'Agung Laksono', position: 'Technical Division', division: 'Technical', phone: '0811-2200-07', email: 'tech@brawlboxing.example', taskProgress: 70, workStatus: 'Active', responsibilities: 'Koordinasi wasit/juri, bel, stopwatch, dan perlengkapan teknis ring.' },
      { fullName: 'Asep Sunandar', position: 'Equipment Division', division: 'Logistics', phone: '0811-2200-08', email: 'equip@brawlboxing.example', taskProgress: 88, workStatus: 'Active', responsibilities: 'Pengadaan dan inspeksi ring, lighting, audio, kursi, dan tenda.' },
      { fullName: 'dr. Rina Marlina', position: 'Medical Division', division: 'Medical & Safety', phone: '0811-2200-09', email: 'medical@brawlboxing.example', taskProgress: 90, workStatus: 'Active', responsibilities: 'Pemeriksaan medis pra-tanding, ambulans standby, dan rujukan RS.' },
      { fullName: 'Mayor (Purn.) Sutrisno', position: 'Security Division', division: 'Security', phone: '0811-2200-10', email: 'security@brawlboxing.example', taskProgress: 65, workStatus: 'Assigned', responsibilities: 'Keamanan arena, kontrol akses, dan koordinasi Polsek setempat.' },
      { fullName: 'Nadia Kusuma', position: 'Public Relations', division: 'PR & Media', phone: '0811-2200-11', email: 'pr@brawlboxing.example', taskProgress: 72, workStatus: 'Active', responsibilities: 'Publikasi media sosial, press release, dan komunikasi sasana.' },
      { fullName: 'Ferry Salim', position: 'Sponsorship Division', division: 'Partnership', phone: '0811-2200-12', email: 'sponsor@brawlboxing.example', taskProgress: 78, workStatus: 'Active', responsibilities: 'Negosiasi sponsor, MoU kerjasama, dan pemenuhan deliverables.' },
      { fullName: 'Ratna Sari', position: 'Hospitality Division', division: 'Hospitality', phone: '0811-2200-13', email: 'hosp@brawlboxing.example', taskProgress: 60, workStatus: 'Assigned', responsibilities: 'Penyambutan tamu VIP, ofisial, dan pengaturan akomodasi.' },
      { fullName: 'Bima Pratama', position: 'Documentation Division', division: 'Media & Docs', phone: '0811-2200-14', email: 'docs@brawlboxing.example', taskProgress: 75, workStatus: 'Active', responsibilities: 'Fotografi, videografi highlight pertandingan, dan arsip dokumentasi.' },
      { fullName: 'Yuni Astuti', position: 'Consumption Division', division: 'Operations', phone: '0811-2200-15', email: 'food@brawlboxing.example', taskProgress: 70, workStatus: 'Active', responsibilities: 'Penyediaan konsumsi panitia, wasit/juri, medis, dan tamu undangan.' },
    ];
    commData.forEach((m, idx) => {
      ops.push({
        path: ['events', eventId, 'committee', `com_${suffix}_${idx + 1}`],
        data: { ...m, assignedTasks: `Tugas utama ${m.position} untuk ${options.eventName}.`, createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      });
    });
    counts.committee = commData.length;
  }

  // Step 6: 15 Documents across ALL 15 Categories (including contoh surat!)
  if (options.sections.documents && canEditModule(role, 'documents')) {
    onProgress?.('Menyusun 15 kategori dokumen & contoh surat...');
    const docTitles = [
      { title: 'Proposal Kegiatan Brawl Boxing Championship 2027', file: '01_Proposal_Brawl_2027.pdf', status: 'Approved' },
      { title: 'Surat Permohonan Izin Keramaian & Rekomendasi', file: '02_Surat_Izin_Keramaian.pdf', status: 'Approved' },
      { title: 'Surat Undangan Resmi Sasana & Klub Tinju', file: '03_Surat_Undangan_Klub.docx', status: 'Approved' },
      { title: 'Rekapitulasi Formulir Pendaftaran 50 Atlet', file: '04_Registrasi_50_Atlet.xlsx', status: 'Under Review' },
      { title: 'Daftar Resmi Fight Card 25 Partai', file: '05_Fight_Card_25_Partai.pdf', status: 'Under Review' },
      { title: 'Undangan & Notulen Technical Meeting', file: '06_Notulen_TM_2027.pdf', status: 'Draft' },
      { title: 'SK Susunan Panitia Pelaksana Resmi', file: '07_SK_Panitia_Brawl_2027.pdf', status: 'Approved' },
      { title: 'Rundown Acara Lengkap Hari 1 & Hari 2', file: '08_Rundown_Acara_2027.xlsx', status: 'Approved' },
      { title: 'Checklist Kesiapan Ring & Peralatan Venue', file: '09_Checklist_Venue_Alat.xlsx', status: 'Draft' },
      { title: 'SOP Medis, Ambulans & Alur Rujukan RS', file: '10_SOP_Medis_Darurat.pdf', status: 'Approved' },
      { title: 'Berita Acara Wasit & Juri Pertandingan', file: '11_Berita_Acara_Wasit.docx', status: 'Draft' },
      { title: 'Surat Penawaran Kerjasama & Proposal Sponsor', file: '12_Surat_Penawaran_Sponsor.pdf', status: 'Approved' },
      { title: 'Rencana Anggaran Biaya (RAB) & Rekap Transaksi', file: '13_RAB_Keuangan_2027.xlsx', status: 'Under Review' },
      { title: 'Brief & Shotlist Tim Dokumentasi Acara', file: '14_Brief_Dokumentasi.pdf', status: 'Draft' },
      { title: 'Template Laporan Pertanggungjawaban (LPJ) Akhir', file: '15_Kerangka_LPJ_2027.docx', status: 'Draft' },
    ];
    DOCUMENT_CATEGORIES.forEach((cat, idx) => {
      const d = docTitles[idx];
      ops.push({
        path: ['events', eventId, 'documents', `doc_${suffix}_${cat.code}`],
        data: {
          title: d.title,
          categoryCode: cat.code,
          categoryName: cat.name,
          folder: cat.name.split(' ')[0],
          fileName: d.file,
          fileType: d.file.endsWith('.xlsx') ? 'XLSX' : d.file.endsWith('.docx') ? 'DOCX' : 'PDF',
          fileSize: 450000 + idx * 82000,
          fileUrl: '',
          status: d.status,
          uploadedBy: actorName || options.directorName,
          uploadedDate: '2027-07-28',
          notes: 'Contoh arsip dokumen awal. Gunakan tombol Template Surat di atas untuk mencetak/mengunduh PDF surat resmi siap pakai.',
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    });
    counts.documents = DOCUMENT_CATEGORIES.length;
  }

  // Step 7: Legal & Permissions (7 permits)
  if (options.sections.legal && canEditModule(role, 'legal')) {
    onProgress?.('Menyusun daftar izin & legalitas...');
    const legalData = [
      { documentName: 'Izin Penyelenggaraan Kejuaraan', issuingInstitution: 'Dispora Kabupaten Bogor', documentNumber: '001/BRAWL-IZN/VII/2027', submissionDate: '2027-07-01', approvalDate: '2027-07-18', expirationDate: '2027-09-30', responsiblePerson: 'Siti Aminah', attachmentName: 'Izin_Dispora.pdf', status: 'Approved', notes: 'Dokumen izin kegiatan resmi disetujui.' },
      { documentName: 'Rekomendasi Teknis Olahraga Tinju', issuingInstitution: 'Pengcab Pertina Bogor', documentNumber: '014/PRT-BGR/VII/2027', submissionDate: '2027-07-03', approvalDate: '2027-07-22', expirationDate: '2027-09-30', responsiblePerson: 'Hendra Gunawan', attachmentName: 'Rekom_Pertina.pdf', status: 'Approved', notes: 'Termasuk penunjukan wasit & juri berlisensi.' },
      { documentName: 'Surat Izin Penggunaan Venue', issuingInstitution: 'Manajemen Omera Land Rancabungur', documentNumber: 'OMR/LND/089/2027', submissionDate: '2027-06-25', approvalDate: '2027-07-10', expirationDate: '2027-09-15', responsiblePerson: 'Reza Pahlevi', attachmentName: 'Izin_Venue_Omera.pdf', status: 'Approved', notes: 'Akses loading ring dimulai H-1 pukul 10:00.' },
      { documentName: 'Surat Koordinasi Keamanan & Keramaian', issuingInstitution: 'Polsek Rancabungur', documentNumber: 'B/204/VII/2027/Sektor', submissionDate: '2027-07-20', approvalDate: '', expirationDate: '2027-09-15', responsiblePerson: 'Mayor (Purn.) Sutrisno', attachmentName: 'Koordinasi_Polsek.pdf', status: 'Under Review', notes: 'Menunggu jadwal apel pengamanan bersama.' },
      { documentName: 'MoU Tim Medis & Standby Ambulans', issuingInstitution: 'RSUD Cibinong / PMI Bogor', documentNumber: 'MOU-MED/2027/07', submissionDate: '2027-07-12', approvalDate: '2027-07-25', expirationDate: '2027-09-14', responsiblePerson: 'dr. Rina Marlina', attachmentName: 'MoU_Medis_PMI.pdf', status: 'Approved', notes: '1 unit ambulans gawat darurat + 2 dokter jaga.' },
      { documentName: 'Surat Pemberitahuan Kegiatan Lingkungan', issuingInstitution: 'Kecamatan Rancabungur & RT/RW', documentNumber: '005/BRAWL-PMB/VII/2027', submissionDate: '2027-07-26', approvalDate: '', expirationDate: '2027-09-14', responsiblePerson: 'Siti Aminah', attachmentName: 'Pemberitahuan_Warga.pdf', status: 'Submitted', notes: 'Menunggu tanda tangan tembusan desa.' },
      { documentName: 'Surat Izin Pemasangan Spanduk & Baliho', issuingInstitution: 'Dinas Perizinan Terpadu (DPMPTSP)', documentNumber: 'SPN-2027-442', submissionDate: '2027-07-15', approvalDate: '2027-07-29', expirationDate: '2027-08-30', responsiblePerson: 'Nadia Kusuma', attachmentName: 'Izin_Reklame.pdf', status: 'Expiring Soon', notes: 'Perlu perpanjangan untuk periode H-14 sampai Hari H.' },
    ];
    legalData.forEach((l, idx) => {
      ops.push({ path: ['events', eventId, 'legal_documents', `leg_${suffix}_${idx + 1}`], data: { ...l, createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } });
    });
    counts.legal = legalData.length;
  }

  // Step 8: Technical Meetings (2 records)
  if (options.sections.meetings && canEditModule(role, 'meetings')) {
    const meetingsData = [
      {
        title: 'Rapat Koordinasi Panitia Inti (Pra-TM)',
        meetingDate: '2027-08-20',
        location: 'Basecamp Brawl Boxing Camp',
        chairperson: options.directorName,
        participantsList: 'Event Director, Secretary, Treasurer, Competition Div, Equipment Div, Medical Div, Security Div',
        attendanceCount: 15,
        agenda: '1. Finalisasi jumlah 50 peserta\n2. Kesiapan vendor ring & audio\n3. Konfirmasi pembayaran sponsor\n4. Alur izin keamanan',
        minutes: 'Seluruh divisi melaporkan kesiapan di atas 70%. Ring dan perlengkapan akan masuk ke venue pada H-1 pagi. Tim medis telah mengunci jadwal ambulans PMI.',
        decisions: '1. Batas akhir verifikasi berkas atlet ditetapkan H-5.\n2. Format seluruh kelas amatir 3 ronde x 2 menit.\n3. Jadwal loading ring H-1 pukul 10:00 WIB.',
        followUpTasks: '- Sekretaris kirim ulang undangan final klub\n- Bendahara proses DP venue tahap 2\n- Perlengkapan lakukan pengecekan tali ring',
        attachmentName: 'Notulen_PraTM_2027.pdf',
      },
      {
        title: 'Official Technical Meeting & Drawing Partai',
        meetingDate: options.startDate,
        location: 'Main Hall – ' + options.venue,
        chairperson: 'Hendra Gunawan (Competition Div)',
        participantsList: 'Perwakilan 10 Sasana/Pelatih, Wasit & Juri Resmi, Tim Medis, Panitia Inti',
        attendanceCount: 38,
        agenda: '1. Pembacaan tata tertib kejuaraan\n2. Penjelasan standar keselamatan medis & glove\n3. Pengesahan 25 partai resmi\n4. Sesi tanya jawab pelatih',
        minutes: 'Seluruh 10 sasana hadir tepat waktu. Pembagian sudut merah dan biru disepakati tanpa keberatan. Pelatih wajib melapor ke meja verifikasi 3 partai sebelum bertanding.',
        decisions: '1. Glove resmi disediakan panitia (10oz & 12oz sesuai kelas).\n2. Setiap atlet wajib menggunakan mouthguard & handwrap standar.\n3. Keputusan wasit dan dewan juri bersifat mutlak setelah disahkan.',
        followUpTasks: '- Publikasi jadwal final 25 partai di papan pengumuman\n- Distribusi ID Card pelatih & atlet',
        attachmentName: 'Absensi_TM_Resmi_2027.pdf',
      },
    ];
    meetingsData.forEach((m, idx) => {
      ops.push({ path: ['events', eventId, 'meetings', `mtg_${suffix}_${idx + 1}`], data: { ...m, createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } });
    });
    counts.meetings = meetingsData.length;
  }

  // Step 9: Equipment (13 items covering all categories)
  if (options.sections.equipment && canEditModule(role, 'equipment')) {
    const eqNames = [
      'Ring Tinju Standar Kompetisi (6.1m x 6.1m)',
      'Sarung Tinju 10oz/12oz, Headgear & Pad Sudut',
      'Sound System Line Array 10.000 Watt & Mic',
      'Rigging Trussing & Moving Head Lighting Ring',
      'LED Screen P3.9 (4m x 2.5m) Panggung Utama',
      'Backdrop Utama & Branding Ring Apron',
      'Kursi Penonton, VIP & Meja Wasit',
      'Meja Registrasi, Timbang & Konsumsi',
      'Timbangan Digital Akurat, Printer & ID Badge',
      'Tandu, Oksigen, P3K Trauma & Kursi Roda',
      'Barikade Antrian, HT Walkie-Talkie & Rompi',
      'Genset Backup 60 kVA & Panel Distribusi Listrik',
      'Bel Pertandingan, Stopwatch, Ember & Pel Lantai',
    ];
    EQUIPMENT_CATEGORIES.forEach((cat, idx) => {
      ops.push({
        path: ['events', eventId, 'equipment', `eq_${suffix}_${idx + 1}`],
        data: {
          equipmentName: eqNames[idx],
          category: cat,
          quantityRequired: idx === 6 ? 150 : idx === 7 ? 12 : idx === 1 ? 20 : 1,
          quantityAvailable: idx === 6 ? 150 : idx === 7 ? 12 : idx === 1 ? 20 : 1,
          source: idx % 2 === 0 ? 'Vendor Resmi Bogor' : 'Inventaris Brawl Boxing Camp',
          responsiblePerson: 'Asep Sunandar',
          condition: idx < 10 ? 'Excellent' : 'Good',
          inspectionStatus: idx < 9 ? 'Passed' : 'Not Inspected',
          notes: 'Data inventaris awal siap disesuaikan jumlah & vendornya.',
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    });
    counts.equipment = EQUIPMENT_CATEGORIES.length;
  }

  // Step 10: Medical & Safety (only if authorized)
  if (options.sections.medical) {
    if (canMedical) {
      const medItems = [
        { recordType: 'Ambulance', title: 'Unit Ambulans Gawat Darurat #1', subjectName: 'PMI Kabupaten Bogor', status: 'Ready', examDate: options.startDate, examinerName: 'Tim Medis PMI', contact: '0251-832-1199', notes: 'Standby penuh 2 hari di pintu keluar belakang ring.' },
        { recordType: 'Hospital Referral', title: 'RS Rujukan Utama Pertandingan', subjectName: 'RSUD Cibinong (IGD 24 Jam)', status: 'Ready', examDate: options.startDate, examinerName: 'Koordinator IGD', contact: '021-875-3487', notes: 'Jarak tempuh estimasi 18 menit dari Omera Land.' },
        { recordType: 'Medical Team', title: 'Dokter Ringside Utama', subjectName: 'dr. Rina Marlina', status: 'Cleared', examDate: options.startDate, examinerName: 'dr. Rina Marlina', contact: '0811-2200-09', notes: 'Berpengalaman menangani kejuaraan amatir tingkat provinsi.' },
        { recordType: 'Medical Team', title: 'Dokter Jaga Pendamping & Paramedis', subjectName: 'dr. Fajar Siddiq + 2 Perawat', status: 'Standby', examDate: options.startDate, examinerName: 'dr. Fajar Siddiq', contact: '0812-3399-4401', notes: 'Bertanggung jawab pada pemeriksaan pra-tanding dan sudut.' },
        { recordType: 'Safety Checklist', title: 'Checklist Keselamatan Ring & Area Atlet', subjectName: 'Arena Utama Omera Land', status: 'Cleared', examDate: options.startDate, examinerName: 'dr. Rina Marlina', contact: '0811-2200-09', notes: 'Bantalan sudut, ketegangan tali ring, oksigen portabel, dan tandu terverifikasi.' },
        { recordType: 'Athlete Clearance', title: 'Pemeriksaan Pra-Tanding Sesi 1 (Batch A)', subjectName: '20 Atlet Terkonfirmasi', status: 'Cleared', examDate: options.startDate, examinerName: 'dr. Rina Marlina', contact: '', notes: 'Tekanan darah dan kesadaran normal.' },
        { recordType: 'Athlete Clearance', title: 'Pemeriksaan Pra-Tanding Sesi 2 (Batch B)', subjectName: '20 Atlet Terkonfirmasi', status: 'Pending', examDate: options.startDate, examinerName: 'dr. Fajar Siddiq', contact: '', notes: 'Jadwal pemeriksaan H-1 pukul 08:30 WIB.' },
        { recordType: 'Athlete Clearance', title: 'Pemeriksaan Ulang Atlet Cadangan', subjectName: '10 Atlet Cadangan / Junior', status: 'Conditional', examDate: options.startDate, examinerName: 'dr. Fajar Siddiq', contact: '', notes: 'Menunggu tanda tangan izin orang tua untuk kategori Junior.' },
      ];
      medItems.forEach((m, idx) => {
        ops.push({ path: ['events', eventId, 'medical_records', `med_${suffix}_${idx + 1}`], data: { ...m, createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } });
      });
      ops.push({
        path: ['events', eventId, 'incidents', `inc_${suffix}_1`],
        data: { title: 'Mimisan Ringan pada Ronde 2 (Contoh)', incidentDate: options.startDate, severity: 'Low', involvedParty: 'Sudut Merah (Simulasi)', actionTaken: 'Pertolongan pertama oleh dokter sudut, pendarahan terhenti dalam 40 detik.', reportedBy: 'dr. Rina Marlina', status: 'Resolved', createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      });
      ops.push({
        path: ['events', eventId, 'incidents', `inc_${suffix}_2`],
        data: { title: 'Keseleo Engkel Saat Pemanasan (Contoh)', incidentDate: options.startDate, severity: 'Moderate', involvedParty: 'Atlet Sesi 2 (Simulasi)', actionTaken: 'Kompres es & balut elastis; atlet disarankan istirahat oleh dokter.', reportedBy: 'dr. Fajar Siddiq', status: 'Monitoring', createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      });
      counts.medical = medItems.length + 2;
    } else {
      skippedRestricted.push('Medical & Safety (khusus Medical Personnel / Super Admin)');
    }
  }

  // Step 11: Sponsors (6 sponsors)
  if (options.sections.sponsors && canEditModule(role, 'sponsorship')) {
    const spData = [
      { sponsorName: 'Bank Nusantara Regional', companyName: 'PT Bank Nusantara Tbk', contactPerson: 'Rendra Saputra', phone: '0811-9001-01', email: 'csr@nusantara.example', category: 'Title Sponsor', value: 150000000, form: 'Cash', agreementStatus: 'Signed', deliverables: 'Logo utama backdrop, ring apron, LED screen, dan pembukaan acara.', paymentStatus: 'Paid' },
      { sponsorName: 'PowerFight Gear ID', companyName: 'CV PowerFight Sport', contactPerson: 'Anton Wijaya', phone: '0812-9001-02', email: 'brand@powerfight.example', category: 'Equipment Partner', value: 75000000, form: 'In-Kind + Cash', agreementStatus: 'Signed', deliverables: 'Supply sarung tinju resmi, headgear, handwrap, & booth pameran.', paymentStatus: 'In-Kind Fulfilled' },
      { sponsorName: 'HydroVolt Isotonic', companyName: 'PT Energi Segar Nusantara', contactPerson: 'Lisa Marlina', phone: '0813-9001-03', email: 'marketing@hydrovolt.example', category: 'Gold Sponsor', value: 60000000, form: 'Cash', agreementStatus: 'Signed', deliverables: 'Minuman resmi sudut merah/biru, banner pinggir ring, ad-libs MC.', paymentStatus: 'Partial' },
      { sponsorName: 'Kopi Arena Roastery', companyName: 'Kopi Arena Bogor', contactPerson: 'Danu Prakoso', phone: '0815-9001-04', email: 'halo@kopiarena.example', category: 'Silver Sponsor', value: 25000000, form: 'Cash', agreementStatus: 'Signed', deliverables: 'Logo poster, area F&B sponsor, dan kupon peserta.', paymentStatus: 'Paid' },
      { sponsorName: 'Bogor Sport Media', companyName: 'PT Media Olahraga Jabar', contactPerson: 'Kevin Tan', phone: '0817-9001-05', email: 'redaksi@bogorsport.example', category: 'Media Partner', value: 30000000, form: 'Media Value', agreementStatus: 'Signed', deliverables: 'Liputan live reels, press release, dan artikel pra/pasca acara.', paymentStatus: 'In-Kind Fulfilled' },
      { sponsorName: 'Klinik Fisioterapi Prima', companyName: 'Prima Rehab Center', contactPerson: 'dr. Hendra Wijaya', phone: '0818-9001-06', email: 'info@primarehab.example', category: 'Official Partner', value: 40000000, form: 'Cash', agreementStatus: 'Negotiation', deliverables: 'Booth pemulihan atlet & penempatan logo jersey panitia.', paymentStatus: 'Unpaid' },
    ];
    spData.forEach((s, idx) => {
      ops.push({ path: ['events', eventId, 'sponsors', `spn_${suffix}_${idx + 1}`], data: { ...s, notes: 'Contoh data sponsorship.', createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } });
    });
    counts.sponsors = spData.length;
  }

  // Step 12: Financial Budgets (Rp 500M total) & Transactions (only if authorized)
  if (options.sections.finance) {
    if (canFinance) {
      const budgetData = [
        { category: 'Venue', description: 'Sewa Hall & Area Utama Omera Land (2 Hari)', quantity: 2, unitPrice: 60000000, totalBudget: 120000000 },
        { category: 'Ring and Equipment', description: 'Rental & Pemasangan Ring Kompetisi + Aksesoris', quantity: 1, unitPrice: 65000000, totalBudget: 65000000 },
        { category: 'Officials', description: 'Honorarium Wasit, Juri, Timekeeper & Pengawas', quantity: 14, unitPrice: 3500000, totalBudget: 49000000 },
        { category: 'Medical and Ambulance', description: 'Tim Dokter, Paramedis & Standby Ambulans', quantity: 2, unitPrice: 18000000, totalBudget: 36000000 },
        { category: 'Sound and Lighting', description: 'Audio Line Array, LED Screen & Lighting Ring', quantity: 1, unitPrice: 75000000, totalBudget: 75000000 },
        { category: 'Consumption', description: 'Konsumsi Panitia, Ofisial, Medis & Tamu VIP', quantity: 200, unitPrice: 175000, totalBudget: 35000000 },
        { category: 'Documentation', description: 'Tim Foto, Video Multi-Cam & Highlight Editing', quantity: 1, unitPrice: 30000000, totalBudget: 30000000 },
        { category: 'Publication', description: 'Spanduk, Backdrop, Medali, Trofi & Media Ads', quantity: 1, unitPrice: 40000000, totalBudget: 40000000 },
        { category: 'Security', description: 'Pengamanan Internal & Koordinasi Keamanan', quantity: 15, unitPrice: 1400000, totalBudget: 21000000 },
        { category: 'Operational Expenses', description: 'ATK, Percetakan, Transportasi & Dana Cadangan', quantity: 1, unitPrice: 29000000, totalBudget: 29000000 },
      ];
      budgetData.forEach((b, idx) => {
        ops.push({ path: ['events', eventId, 'budgets', `bud_${suffix}_${idx + 1}`], data: { ...b, notes: 'Rencana anggaran awal (total Rp 500.000.000).', createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } });
      });

      const txData = [
        { transactionDate: '2027-07-10', type: 'Income', category: 'Sponsorship Income', description: 'Pembayaran Title Sponsor — Bank Nusantara', amount: 150000000, paymentMethod: 'Bank Transfer', recipient: 'Rekening Panitia', receiptRef: 'INV-SPN-001' },
        { transactionDate: '2027-07-18', type: 'Income', category: 'Sponsorship Income', description: 'DP 50% Gold Sponsor — HydroVolt Isotonic', amount: 30000000, paymentMethod: 'Bank Transfer', recipient: 'Rekening Panitia', receiptRef: 'INV-SPN-002' },
        { transactionDate: '2027-07-22', type: 'Income', category: 'Sponsorship Income', description: 'Pelunasan Silver Sponsor — Kopi Arena', amount: 25000000, paymentMethod: 'Bank Transfer', recipient: 'Rekening Panitia', receiptRef: 'INV-SPN-003' },
        { transactionDate: '2027-07-25', type: 'Income', category: 'Registration Fee', description: 'Biaya Pendaftaran 50 Atlet (@ Rp 350.000)', amount: 17500000, paymentMethod: 'Bank Transfer', recipient: 'Rekening Panitia', receiptRef: 'REG-BATCH-50' },
        { transactionDate: '2027-07-28', type: 'Income', category: 'Ticket Sales', description: 'Presale Tiket Penonton Tahap 1', amount: 45000000, paymentMethod: 'QRIS / Transfer', recipient: 'Rekening Panitia', receiptRef: 'TKT-PRE-01' },
        { transactionDate: '2027-07-15', type: 'Expense', category: 'Venue', description: 'DP Sewa Hall Omera Land Rancabungur', amount: 70000000, paymentMethod: 'Bank Transfer', recipient: 'Omera Land', receiptRef: 'KW-VNU-01' },
        { transactionDate: '2027-07-20', type: 'Expense', category: 'Ring and Equipment', description: 'DP Rental Ring & Perlengkapan Sudut', amount: 40000000, paymentMethod: 'Bank Transfer', recipient: 'Vendor Ring Jabar', receiptRef: 'KW-EQP-01' },
        { transactionDate: '2027-07-24', type: 'Expense', category: 'Sound and Lighting', description: 'Booking Fee Audio, LED Screen & Lighting', amount: 45000000, paymentMethod: 'Bank Transfer', recipient: 'CV Sinar Arena', receiptRef: 'KW-SND-01' },
        { transactionDate: '2027-07-27', type: 'Expense', category: 'Publication', description: 'Produksi Medali, Trofi & Cetak Backdrop', amount: 25000000, paymentMethod: 'Bank Transfer', recipient: 'Percetakan Juara', receiptRef: 'KW-PUB-01' },
        { transactionDate: '2027-07-29', type: 'Expense', category: 'Medical and Ambulance', description: 'DP MoU Ambulans & Tim Medis PMI', amount: 18000000, paymentMethod: 'Bank Transfer', recipient: 'PMI Kab. Bogor', receiptRef: 'KW-MED-01' },
      ];
      txData.forEach((t, idx) => {
        ops.push({ path: ['events', eventId, 'transactions', `tx_${suffix}_${idx + 1}`], data: { ...t, recordedBy: actorName || 'Treasurer', createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } });
      });
      counts.finance = budgetData.length + txData.length;
    } else {
      skippedRestricted.push('Financial Management (khusus Treasurer / Super Admin)');
    }
  }

  // Step 13: Documentation (6 entries)
  if (options.sections.documentation && canEditModule(role, 'documentation')) {
    const docsData = [
      { title: 'Survei & Pengukuran Arena Omera Land', category: 'Venue Preparation', mediaType: 'Photo', caption: 'Penentuan posisi ring utama, area penonton, dan ruang medis.', captureDate: '2027-07-14', mediaUrl: '', fileName: 'survei_venue_01.jpg' },
      { title: 'Sesi Pendaftaran & Verifikasi Berkas Sasana', category: 'Registration', mediaType: 'Photo', caption: 'Pemeriksaan dokumen KTP dan riwayat bertanding atlet.', captureDate: '2027-07-26', mediaUrl: '', fileName: 'registrasi_atlet.jpg' },
      { title: 'Video Teaser Resmi Brawl Boxing Championship', category: 'Opening Ceremony', mediaType: 'Video', caption: 'Trailer promosi 60 detik untuk publikasi media sosial.', captureDate: '2027-07-28', mediaUrl: '', fileName: 'teaser_brawl_2027.mp4' },
      { title: 'Rapat Technical Meeting & Drawing', category: 'Technical Meeting', mediaType: 'Photo', caption: 'Pertemuan pelatih dari 10 sasana peserta.', captureDate: options.startDate, mediaUrl: '', fileName: 'technical_meeting.jpg' },
      { title: 'Foto Bersama Penyerahan Sponsor', category: 'Sponsor Documentation', mediaType: 'Photo', caption: 'Penandatanganan MoU bersama Title Sponsor.', captureDate: '2027-07-12', mediaUrl: '', fileName: 'mou_sponsor.jpg' },
      { title: 'Highlight Pertandingan Partai Utama', category: 'Boxing Matches', mediaType: 'Video', caption: 'Dokumentasi multi-kamera ronde puncak kejuaraan.', captureDate: options.endDate, mediaUrl: '', fileName: 'highlight_maincard.mp4' },
    ];
    docsData.forEach((d, idx) => {
      ops.push({ path: ['events', eventId, 'documentation', `meddoc_${suffix}_${idx + 1}`], data: { ...d, uploadedBy: actorName || 'Documentation Team', createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } });
    });
    counts.documentation = docsData.length;
  }

  // Step 14: Final Report Draft (LPJ)
  if (options.sections.lpj && canEditModule(role, 'final-report')) {
    ops.push({
      path: ['events', eventId, 'final_reports', 'main'],
      data: {
        background: `${options.eventName} diselenggarakan oleh ${options.organizer} sebagai wadah pembinaan prestasi olahraga tinju amatir dan elite yang sportif, aman, dan profesional.`,
        objectives: `1. Menjaring bibit petinju potensial dari 10 sasana.\n2. Menyelenggarakan ${matchCount} partai pertandingan resmi yang aman dan transparan.\n3. Memperkuat jejaring komunitas tinju dan mitra sponsor.`,
        realization: `Total ${athleteCount} atlet terdaftar dari 10 klub/sasana dengan ${matchCount} partai terjadwal dalam 2 hari pelaksanaan di ${options.venue}.`,
        evaluation: 'Secara umum koordinasi lintas divisi berjalan solid. Sistem pencatatan digital membantu mempercepat verifikasi berkas dan rekapitulasi hasil resmi.',
        challengesSolutions: 'Tantangan: Penyesuaian jadwal beberapa atlet junior.\nSolusi: Dilakukan verifikasi ulang dan penempatan partai pada sesi yang lebih proporsional setelah persetujuan tim medis dan wasit.',
        conclusions: 'Kejuaraan berjalan tertib, aman, dan memenuhi standar keselamatan medis serta tata kelola administrasi organisasi.',
        recommendations: 'Tingkatkan kapasitas ruang pemanasan atlet serta percepat penandatanganan MoU sponsor minimal H-45 pada edisi berikutnya.',
        eventDirectorName: options.directorName,
        committeeChairmanName: 'H. Darmawan Putra',
        secretaryName: 'Siti Aminah',
        treasurerName: 'Dewi Lestari',
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      },
    });
  }

  // Audit logs for Recent Activity panel
  ops.push({
    path: ['events', eventId, 'audit_logs', `log_${suffix}_1`],
    data: { action: 'Data awal lengkap dibuat', module: 'Events', detail: `${counts.participants || 0} peserta & ${counts.matches || 0} partai dimuat`, actorName: actorName || 'Admin', actorUid: uid, createdAt: serverTimestamp() },
  });
  ops.push({
    path: ['events', eventId, 'audit_logs', `log_${suffix}_2`],
    data: { action: 'Dokumen & contoh surat siap', module: 'Documents', detail: '15 kategori arsip dokumen terisi', actorName: actorName || 'Admin', actorUid: uid, createdAt: serverTimestamp() },
  });
  ops.push({
    path: ['events', eventId, 'audit_logs', `log_${suffix}_3`],
    data: { action: 'Struktur panitia & rundown siap', module: 'Committee', detail: '15 divisi & 10 jadwal acara aktif', actorName: actorName || 'Admin', actorUid: uid, createdAt: serverTimestamp() },
  });

  onProgress?.(`Menyimpan ${ops.length} data ke database...`);
  await commitInChunks(ops);

  return { eventId, counts, skippedRestricted };
}
