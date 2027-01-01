import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  limit,
  orderBy,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, PRIMARY_ADMIN_EMAIL } from './firebase.ts';
import type {
  UserProfile,
  EventRecord,
  ParticipantRecord,
  ParticipantPrivateInfo,
  ClubRecord,
  MatchRecord,
  RundownItemRecord,
  CommitteeMemberRecord,
  DocumentItemRecord,
  LegalDocumentRecord,
  TechnicalMeetingRecord,
  EquipmentItemRecord,
  MedicalRecordItem,
  IncidentReportRecord,
  SponsorRecord,
  BudgetItemRecord,
  FinancialTransactionRecord,
  DocumentationItemRecord,
  FinalReportDraftRecord,
  AuditLogRecord,
  CampRegistrationRecord,
  CampRegistrationProgram,
  CampRegistrationExperience,
  CampRegistrationStatus,
} from '../types/index.ts';

function genId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName: string,
  photoUrl: string | undefined,
  emailVerified: boolean
): Promise<UserProfile> {
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as Omit<UserProfile, 'id'>;
      return { id: snap.id, ...data };
    }
    const isPrimaryAdmin = emailVerified && email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
    const profilePayload = {
      uid,
      email,
      displayName: (displayName || email.split('@')[0] || 'Committee Member').slice(0, 120),
      photoUrl: (photoUrl || '').slice(0, 500),
      role: isPrimaryAdmin ? 'super_admin' : 'committee_member',
      division: isPrimaryAdmin ? 'Executive' : 'General Committee',
      phone: '',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profilePayload);
    return { id: uid, ...(profilePayload as Omit<UserProfile, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export async function listUsers(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserProfile, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function updateUserRole(
  uid: string,
  updates: Partial<Pick<UserProfile, 'role' | 'division' | 'active' | 'displayName' | 'phone'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function logAudit(
  eventId: string,
  actorUid: string,
  actorName: string,
  module: string,
  action: string,
  detail: string
): Promise<void> {
  if (!eventId) return;
  const id = genId('log');
  try {
    await setDoc(doc(db, 'events', eventId, 'audit_logs', id), {
      action: action.slice(0, 120),
      module: module.slice(0, 60),
      detail: detail.slice(0, 400),
      actorName: actorName.slice(0, 120),
      actorUid,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit log write
  }
}

export async function listEvents(): Promise<EventRecord[]> {
  try {
    const q = query(collection(db, 'events'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'events');
  }
}

export async function saveEvent(
  event: Partial<EventRecord> & { name: string },
  uid: string,
  id?: string
): Promise<string> {
  const eventId = id || genId('evt');
  const ref = doc(db, 'events', eventId);
  try {
    if (id) {
      await updateDoc(ref, {
        name: event.name.slice(0, 160),
        edition: (event.edition || '').slice(0, 60),
        organizer: (event.organizer || '').slice(0, 120),
        director: (event.director || '').slice(0, 120),
        coordinator: (event.coordinator || '').slice(0, 120),
        dateLabel: (event.dateLabel || '').slice(0, 80),
        startDate: (event.startDate || '').slice(0, 40),
        endDate: (event.endDate || '').slice(0, 40),
        venue: (event.venue || '').slice(0, 200),
        description: (event.description || '').slice(0, 2000),
        status: event.status || 'Preparation',
        targetParticipants: Number(event.targetParticipants ?? 50),
        targetMatches: Number(event.targetMatches ?? 25),
        archived: Boolean(event.archived),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        name: event.name.slice(0, 160),
        edition: (event.edition || '1st Edition').slice(0, 60),
        organizer: (event.organizer || 'Brawl Boxing Camp').slice(0, 120),
        director: (event.director || '').slice(0, 120),
        coordinator: (event.coordinator || '').slice(0, 120),
        dateLabel: (event.dateLabel || '').slice(0, 80),
        startDate: (event.startDate || '').slice(0, 40),
        endDate: (event.endDate || '').slice(0, 40),
        venue: (event.venue || '').slice(0, 200),
        description: (event.description || '').slice(0, 2000),
        status: event.status || 'Planning',
        targetParticipants: Number(event.targetParticipants ?? 50),
        targetMatches: Number(event.targetMatches ?? 25),
        archived: Boolean(event.archived),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return eventId;
  } catch (err) {
    handleFirestoreError(err, id ? OperationType.UPDATE : OperationType.CREATE, `events/${eventId}`);
  }
}

export async function removeEvent(eventId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'events', eventId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `events/${eventId}`);
  }
}

export async function listSubCollection<T>(
  eventId: string,
  sub: string,
  maxItems = 200
): Promise<(T & { id: string })[]> {
  try {
    const q = query(collection(db, 'events', eventId, sub), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `events/${eventId}/${sub}`);
  }
}

export async function upsertSubItem(
  eventId: string,
  sub: string,
  prefix: string,
  payload: Record<string, unknown>,
  uid: string,
  existingId?: string,
  actorName?: string,
  auditModule?: string,
  auditSummary?: string
): Promise<string> {
  const id = existingId || genId(prefix);
  const ref = doc(db, 'events', eventId, sub, id);
  try {
    if (existingId) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (auditModule && auditSummary) {
      await logAudit(
        eventId,
        uid,
        actorName || 'Staff',
        auditModule,
        existingId ? `Updated ${auditModule}` : `Added ${auditModule}`,
        auditSummary
      );
    }
    return id;
  } catch (err) {
    handleFirestoreError(
      err,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `events/${eventId}/${sub}/${id}`
    );
  }
}

export async function deleteSubItem(
  eventId: string,
  sub: string,
  id: string,
  uid?: string,
  actorName?: string,
  auditModule?: string,
  auditSummary?: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'events', eventId, sub, id));
    if (uid && auditModule && auditSummary) {
      await logAudit(eventId, uid, actorName || 'Staff', auditModule, `Deleted ${auditModule}`, auditSummary);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `events/${eventId}/${sub}/${id}`);
  }
}

export async function getParticipantPrivate(
  eventId: string,
  participantId: string
): Promise<ParticipantPrivateInfo | null> {
  try {
    const snap = await getDoc(doc(db, 'events', eventId, 'participants', participantId, 'private', 'info'));
    return snap.exists() ? (snap.data() as ParticipantPrivateInfo) : null;
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.GET,
      `events/${eventId}/participants/${participantId}/private/info`
    );
  }
}

export async function saveParticipantPrivate(
  eventId: string,
  participantId: string,
  data: Partial<ParticipantPrivateInfo>,
  uid: string
): Promise<void> {
  try {
    await setDoc(doc(db, 'events', eventId, 'participants', participantId, 'private', 'info'), {
      dateOfBirth: (data.dateOfBirth || '').slice(0, 40),
      identityNumber: (data.identityNumber || '').slice(0, 80),
      coachContact: (data.coachContact || '').slice(0, 60),
      emergencyContact: (data.emergencyContact || '').slice(0, 160),
      medicalNotes: (data.medicalNotes || '').slice(0, 1000),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `events/${eventId}/participants/${participantId}/private/info`
    );
  }
}

export async function saveFinalReportDraft(
  eventId: string,
  data: Omit<FinalReportDraftRecord, 'id' | 'updatedBy' | 'updatedAt'>,
  uid: string
): Promise<void> {
  try {
    await setDoc(doc(db, 'events', eventId, 'final_reports', 'main'), {
      background: (data.background || '').slice(0, 3000),
      objectives: (data.objectives || '').slice(0, 3000),
      realization: (data.realization || '').slice(0, 3000),
      evaluation: (data.evaluation || '').slice(0, 3000),
      challengesSolutions: (data.challengesSolutions || '').slice(0, 3000),
      conclusions: (data.conclusions || '').slice(0, 2000),
      recommendations: (data.recommendations || '').slice(0, 2000),
      eventDirectorName: (data.eventDirectorName || '').slice(0, 120),
      committeeChairmanName: (data.committeeChairmanName || '').slice(0, 120),
      secretaryName: (data.secretaryName || '').slice(0, 120),
      treasurerName: (data.treasurerName || '').slice(0, 120),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `events/${eventId}/final_reports/main`);
  }
}

export async function getFinalReportDraft(eventId: string): Promise<FinalReportDraftRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'events', eventId, 'final_reports', 'main'));
    return snap.exists() ? { id: snap.id, ...(snap.data() as Omit<FinalReportDraftRecord, 'id'>) } : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `events/${eventId}/final_reports/main`);
  }
}

export async function loadEventBundle(eventId: string, canFinance: boolean, canMedical: boolean) {
  const [
    participants,
    clubs,
    matches,
    rundown,
    committee,
    documents,
    legalDocs,
    meetings,
    equipment,
    sponsors,
    documentation,
    auditLogs,
    budgets,
    transactions,
    medicalRecords,
    incidents,
  ] = await Promise.all([
    listSubCollection<Omit<ParticipantRecord, 'id'>>(eventId, 'participants'),
    listSubCollection<Omit<ClubRecord, 'id'>>(eventId, 'clubs'),
    listSubCollection<Omit<MatchRecord, 'id'>>(eventId, 'matches'),
    listSubCollection<Omit<RundownItemRecord, 'id'>>(eventId, 'rundown'),
    listSubCollection<Omit<CommitteeMemberRecord, 'id'>>(eventId, 'committee'),
    listSubCollection<Omit<DocumentItemRecord, 'id'>>(eventId, 'documents'),
    listSubCollection<Omit<LegalDocumentRecord, 'id'>>(eventId, 'legal_documents'),
    listSubCollection<Omit<TechnicalMeetingRecord, 'id'>>(eventId, 'meetings'),
    listSubCollection<Omit<EquipmentItemRecord, 'id'>>(eventId, 'equipment'),
    listSubCollection<Omit<SponsorRecord, 'id'>>(eventId, 'sponsors'),
    listSubCollection<Omit<DocumentationItemRecord, 'id'>>(eventId, 'documentation'),
    listSubCollection<Omit<AuditLogRecord, 'id'>>(eventId, 'audit_logs', 40),
    canFinance ? listSubCollection<Omit<BudgetItemRecord, 'id'>>(eventId, 'budgets') : Promise.resolve([]),
    canFinance ? listSubCollection<Omit<FinancialTransactionRecord, 'id'>>(eventId, 'transactions') : Promise.resolve([]),
    canMedical ? listSubCollection<Omit<MedicalRecordItem, 'id'>>(eventId, 'medical_records') : Promise.resolve([]),
    canMedical ? listSubCollection<Omit<IncidentReportRecord, 'id'>>(eventId, 'incidents') : Promise.resolve([]),
  ]);

  return {
    participants,
    clubs,
    matches: matches.sort((a, b) => a.matchNumber - b.matchNumber),
    rundown: rundown.sort((a, b) => a.orderIndex - b.orderIndex || a.startTime.localeCompare(b.startTime)),
    committee,
    documents,
    legalDocs,
    meetings,
    equipment,
    sponsors,
    documentation,
    auditLogs: auditLogs.sort((a, b) => {
      const ta = a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt ? (a.createdAt as { toMillis: () => number }).toMillis() : 0;
      const tb = b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt ? (b.createdAt as { toMillis: () => number }).toMillis() : 0;
      return tb - ta;
    }),
    budgets,
    transactions,
    medicalRecords,
    incidents,
  };
}

/**
 * Explicit user-triggered starter event setup (never auto-runs on mount).
 */
export async function initializeStarterChampionship(uid: string, actorName: string): Promise<string> {
  const eventId = 'brawl_championship_2027';
  const eventRef = doc(db, 'events', eventId);

  // Create parent event document first so exists() checks in security rules succeed for child writes
  await setDoc(eventRef, {
    name: 'Brawl Boxing Championship 2027',
    edition: '2027 Annual Edition',
    organizer: 'Brawl Boxing Camp',
    director: actorName || 'Event Director',
    coordinator: 'Competition Operations',
    dateLabel: '12 – 13 September 2027',
    startDate: '2027-09-12',
    endDate: '2027-09-13',
    venue: 'Omera Land, Rancabungur',
    description: 'Annual sanctioned amateur & elite boxing championship hosted by Brawl Boxing Camp targeting 50 athletes and 25 official bouts.',
    status: 'Preparation',
    targetParticipants: 50,
    targetMatches: 25,
    archived: false,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const batch = writeBatch(db);

  // Compact starter records (<= 9 child records alongside the event doc)
  const rundownSeeds = [
    { id: 'rnd_1', orderIndex: 1, activityName: 'Technical Meeting', dayLabel: 'Day 1', startTime: '08:00', endTime: '10:00', duration: '2h', division: 'Competition Division', picName: actorName, location: 'Main Hall – Omera Land', description: 'Rules briefing, official draw, and weigh-in confirmation.', status: 'Not Started' },
    { id: 'rnd_2', orderIndex: 2, activityName: 'Venue & Ring Setup', dayLabel: 'Day 1', startTime: '14:00', endTime: '17:00', duration: '3h', division: 'Equipment Division', picName: 'Logistics Lead', location: 'Ring & Equipment Arena', description: 'Boxing ring inspection, lighting check, and audio test.', status: 'In Progress' },
    { id: 'rnd_3', orderIndex: 3, activityName: 'Participant Check & Weigh-in', dayLabel: 'Day 2', startTime: '09:00', endTime: '10:00', duration: '1h', division: 'Medical Division', picName: 'Medical Lead', location: 'Registration Desk', description: 'Identity verification and pre-bout medical clearance.', status: 'Not Started' },
    { id: 'rnd_4', orderIndex: 4, activityName: 'Opening Ceremony', dayLabel: 'Day 2', startTime: '10:00', endTime: '11:00', duration: '1h', division: 'Event Director', picName: actorName, location: 'Main Stage', description: 'Welcome address, national anthem, and official bell ring.', status: 'Not Started' },
  ];
  for (const r of rundownSeeds) {
    batch.set(doc(db, 'events', eventId, 'rundown', r.id), {
      ...r,
      notes: '',
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'events', eventId, 'legal_documents', 'leg_1'), {
    documentName: 'Official Event Permit',
    issuingInstitution: 'Local Sports Authority',
    documentNumber: 'BRAWL-2027-001',
    submissionDate: '2027-07-01',
    approvalDate: '2027-07-28',
    expirationDate: '2027-09-30',
    responsiblePerson: actorName,
    attachmentName: 'Event_Permit_2027.pdf',
    status: 'Approved',
    notes: 'Approved for two-day championship schedule.',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'events', eventId, 'documents', 'doc_1'), {
    title: 'Championship Master Proposal 2027',
    categoryCode: '01',
    categoryName: 'Proposal & Planning',
    folder: 'Planning',
    fileName: 'BRAWL_Proposal_2027.pdf',
    fileType: 'PDF',
    fileSize: 1240000,
    fileUrl: '',
    status: 'Approved',
    uploadedBy: actorName,
    uploadedDate: '2027-07-15',
    notes: 'Approved event scope and budget framework.',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'events', eventId, 'budgets', 'bud_1'), {
    category: 'Venue',
    description: 'Omera Land Hall & Ring Staging Package',
    quantity: 2,
    unitPrice: 75000000,
    totalBudget: 150000000,
    notes: 'Includes two-day venue access and electrical rig.',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'events', eventId, 'equipment', 'eq_1'), {
    equipmentName: 'Competition Boxing Ring (6.1m x 6.1m)',
    category: 'Boxing Ring',
    quantityRequired: 1,
    quantityAvailable: 1,
    source: 'Brawl Boxing Camp',
    responsiblePerson: 'Equipment Division',
    condition: 'Excellent',
    inspectionStatus: 'Passed',
    notes: 'Canvas, corner pads, and ropes verified.',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'events', eventId, 'audit_logs', 'log_init'), {
    action: 'Event workspace initialized',
    module: 'Events',
    detail: 'Brawl Boxing Championship 2027 starter structure created.',
    actorName,
    actorUid: uid,
    createdAt: serverTimestamp(),
  });

  await batch.commit();
  return eventId;
}

export interface SubmitCampRegistrationInput {
  fullName: string;
  phone: string;
  email?: string;
  age?: number;
  gender?: 'Male' | 'Female';
  program: CampRegistrationProgram;
  experience: CampRegistrationExperience;
  clubOrigin?: string;
  weightClass?: string;
  notes?: string;
}

export async function submitCampRegistration(input: SubmitCampRegistrationInput): Promise<string> {
  const id = genId('req');
  const ref = doc(db, 'camp_registrations', id);
  const payload: Record<string, unknown> = {
    fullName: input.fullName.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 40),
    program: input.program,
    experience: input.experience,
    status: 'Pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.email?.trim()) payload.email = input.email.trim().slice(0, 160);
  if (typeof input.age === 'number' && Number.isFinite(input.age) && input.age >= 5 && input.age <= 95) {
    payload.age = Math.round(input.age);
  }
  if (input.gender === 'Male' || input.gender === 'Female') payload.gender = input.gender;
  if (input.clubOrigin?.trim()) payload.clubOrigin = input.clubOrigin.trim().slice(0, 120);
  if (input.weightClass?.trim()) payload.weightClass = input.weightClass.trim().slice(0, 60);
  if (input.notes?.trim()) payload.notes = input.notes.trim().slice(0, 800);

  try {
    await setDoc(ref, payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `camp_registrations/${id}`);
  }
}

export async function listCampRegistrations(): Promise<CampRegistrationRecord[]> {
  try {
    const q = query(collection(db, 'camp_registrations'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CampRegistrationRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'camp_registrations');
  }
}

export async function reviewCampRegistration(
  id: string,
  status: CampRegistrationStatus,
  reviewerName: string,
  adminNotes?: string,
  linkedParticipantId?: string
): Promise<void> {
  const payload: Record<string, unknown> = {
    status,
    reviewedBy: (reviewerName || 'Admin').slice(0, 120),
    reviewedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof adminNotes === 'string') payload.adminNotes = adminNotes.slice(0, 500);
  if (linkedParticipantId) payload.linkedParticipantId = linkedParticipantId.slice(0, 128);
  try {
    await updateDoc(doc(db, 'camp_registrations', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `camp_registrations/${id}`);
  }
}

export async function deleteCampRegistration(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'camp_registrations', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `camp_registrations/${id}`);
  }
}
