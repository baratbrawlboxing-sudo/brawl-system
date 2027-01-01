export type UserRole =
  | 'super_admin'
  | 'event_director'
  | 'secretary'
  | 'treasurer'
  | 'competition_admin'
  | 'division_head'
  | 'medical_personnel'
  | 'documentation_team'
  | 'committee_member';

export type NavModuleId =
  | 'dashboard'
  | 'events'
  | 'participants'
  | 'fight-card'
  | 'rundown'
  | 'committee'
  | 'documents'
  | 'legal'
  | 'meetings'
  | 'equipment'
  | 'medical'
  | 'results'
  | 'sponsorship'
  | 'finance'
  | 'documentation'
  | 'final-report'
  | 'users'
  | 'settings';

export type EventStatus = 'Planning' | 'Preparation' | 'Ready' | 'Ongoing' | 'Completed' | 'Archived';
export type RegistrationStatus = 'Pending' | 'Confirmed' | 'Waitlisted' | 'Withdrawn';
export type VerificationStatus = 'Unverified' | 'Under Review' | 'Verified' | 'Rejected';
export type MedicalStatus = 'Pending' | 'Cleared' | 'Conditional' | 'Not Cleared';
export type MatchStatus = 'Draft' | 'Pending Verification' | 'Confirmed' | 'Ready' | 'Completed' | 'Cancelled';
export type RundownStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Delayed';
export type CommitteeWorkStatus = 'Assigned' | 'Active' | 'Completed' | 'On Hold';
export type DocumentStatus = 'Not Available' | 'Draft' | 'Under Review' | 'Approved' | 'Rejected' | 'Completed';
export type LegalStatus = 'Not Submitted' | 'Submitted' | 'Under Review' | 'Approved' | 'Expiring Soon' | 'Expired' | 'Rejected';
export type EquipmentCondition = 'Excellent' | 'Good' | 'Needs Repair' | 'Damaged' | 'Pending';
export type InspectionStatus = 'Not Inspected' | 'Passed' | 'Conditional' | 'Failed';
export type SponsorAgreementStatus = 'Prospect' | 'Negotiation' | 'Signed' | 'Declined';
export type SponsorPaymentStatus = 'Unpaid' | 'Partial' | 'Paid' | 'In-Kind Fulfilled';

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  role: UserRole;
  division?: string;
  phone?: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EventRecord {
  id: string;
  name: string;
  edition?: string;
  organizer?: string;
  director?: string;
  coordinator?: string;
  dateLabel?: string;
  startDate?: string;
  endDate?: string;
  venue?: string;
  description?: string;
  status: EventStatus;
  targetParticipants: number;
  targetMatches: number;
  archived?: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ParticipantRecord {
  id: string;
  fullName: string;
  gender: 'Male' | 'Female';
  clubName: string;
  coachName?: string;
  category?: string;
  weightClass?: string;
  experience?: string;
  registrationDate?: string;
  registrationStatus: RegistrationStatus;
  verificationStatus: VerificationStatus;
  medicalStatus: MedicalStatus;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ParticipantPrivateInfo {
  dateOfBirth?: string;
  identityNumber?: string;
  coachContact?: string;
  emergencyContact?: string;
  medicalNotes?: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface ClubRecord {
  id: string;
  name: string;
  city?: string;
  headCoach?: string;
  contactPhone?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MatchRecord {
  id: string;
  matchNumber: number;
  redAthleteId?: string;
  blueAthleteId?: string;
  redAthleteName?: string;
  blueAthleteName?: string;
  redClub?: string;
  blueClub?: string;
  category: string;
  weightClass: string;
  scheduleTime?: string;
  session?: string;
  status: MatchStatus;
  assignedOfficial?: string;
  officialResult?: string;
  winner?: string;
  decisionType?: string;
  resultApprovalStatus?: 'Pending' | 'Under Review' | 'Approved';
  approvedBy?: string;
  notes?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RundownItemRecord {
  id: string;
  orderIndex: number;
  activityName: string;
  dayLabel?: string;
  startTime: string;
  endTime: string;
  duration?: string;
  division?: string;
  picName?: string;
  location?: string;
  description?: string;
  status: RundownStatus;
  notes?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CommitteeMemberRecord {
  id: string;
  fullName: string;
  position: string;
  division: string;
  phone?: string;
  email?: string;
  responsibilities?: string;
  assignedTasks?: string;
  taskProgress?: number;
  workStatus: CommitteeWorkStatus;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DocumentItemRecord {
  id: string;
  title: string;
  categoryCode: string;
  categoryName: string;
  folder?: string;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  fileUrl?: string;
  status: DocumentStatus;
  uploadedBy?: string;
  uploadedDate?: string;
  notes?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LegalDocumentRecord {
  id: string;
  documentName: string;
  issuingInstitution: string;
  documentNumber?: string;
  submissionDate?: string;
  approvalDate?: string;
  expirationDate?: string;
  responsiblePerson?: string;
  attachmentName?: string;
  status: LegalStatus;
  notes?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TechnicalMeetingRecord {
  id: string;
  title: string;
  meetingDate: string;
  location?: string;
  chairperson?: string;
  participantsList?: string;
  attendanceCount?: number;
  agenda?: string;
  minutes?: string;
  decisions?: string;
  followUpTasks?: string;
  attachmentName?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EquipmentItemRecord {
  id: string;
  equipmentName: string;
  category: string;
  quantityRequired: number;
  quantityAvailable: number;
  source?: string;
  responsiblePerson?: string;
  condition: EquipmentCondition;
  inspectionStatus: InspectionStatus;
  notes?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MedicalRecordItem {
  id: string;
  recordType: 'Athlete Clearance' | 'Medical Team' | 'Ambulance' | 'Hospital Referral' | 'Safety Checklist';
  title: string;
  subjectName?: string;
  status: 'Cleared' | 'Pending' | 'Conditional' | 'Not Cleared' | 'Ready' | 'Standby';
  examDate?: string;
  examinerName?: string;
  contact?: string;
  notes?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface IncidentReportRecord {
  id: string;
  title: string;
  incidentDate?: string;
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  involvedParty?: string;
  actionTaken?: string;
  reportedBy?: string;
  status: 'Open' | 'Monitoring' | 'Resolved';
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SponsorRecord {
  id: string;
  sponsorName: string;
  companyName?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  category?: string;
  value: number;
  form?: string;
  agreementStatus: SponsorAgreementStatus;
  deliverables?: string;
  paymentStatus: SponsorPaymentStatus;
  notes?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BudgetItemRecord {
  id: string;
  category: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalBudget: number;
  notes?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinancialTransactionRecord {
  id: string;
  transactionDate: string;
  type: 'Income' | 'Expense';
  category: string;
  description: string;
  amount: number;
  paymentMethod?: string;
  recipient?: string;
  receiptRef?: string;
  recordedBy?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DocumentationItemRecord {
  id: string;
  title: string;
  category: string;
  mediaType: 'Photo' | 'Video';
  caption?: string;
  captureDate?: string;
  mediaUrl?: string;
  fileName?: string;
  uploadedBy?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinalReportDraftRecord {
  id: string;
  background?: string;
  objectives?: string;
  realization?: string;
  evaluation?: string;
  challengesSolutions?: string;
  conclusions?: string;
  recommendations?: string;
  eventDirectorName?: string;
  committeeChairmanName?: string;
  secretaryName?: string;
  treasurerName?: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface AuditLogRecord {
  id: string;
  action: string;
  module: string;
  detail: string;
  actorName?: string;
  actorUid: string;
  createdAt?: unknown;
}

export type CampRegistrationProgram =
  | 'Boxing'
  | 'Kick Boxing'
  | 'Muaythai'
  | 'Kick Striking'
  | 'Silat'
  | 'Championship 2027';

export type CampRegistrationExperience = 'Pemula' | 'Menengah' | 'Atlet / Berpengalaman';
export type CampRegistrationStatus = 'Pending' | 'Approved' | 'Rejected';

export interface CampRegistrationRecord {
  id: string;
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
  status: CampRegistrationStatus;
  reviewedBy?: string;
  reviewedAt?: unknown;
  adminNotes?: string;
  linkedParticipantId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
