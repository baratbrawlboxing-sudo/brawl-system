import type { UserRole, NavModuleId } from '../types/index.ts';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  event_director: 'Event Director',
  secretary: 'Secretary',
  treasurer: 'Treasurer',
  competition_admin: 'Competition Admin',
  division_head: 'Division Head',
  medical_personnel: 'Medical Personnel',
  documentation_team: 'Documentation Team',
  committee_member: 'Committee Member',
};

export const DOCUMENT_CATEGORIES = [
  { code: '01', name: 'Proposal & Planning' },
  { code: '02', name: 'Legalitas & Permissions' },
  { code: '03', name: 'Invitations & Correspondence' },
  { code: '04', name: 'Participant Registration' },
  { code: '05', name: 'Fight Card & Match Results' },
  { code: '06', name: 'Technical Meeting' },
  { code: '07', name: 'Committee & Organization' },
  { code: '08', name: 'Rundown & Event Schedule' },
  { code: '09', name: 'Venue & Equipment' },
  { code: '10', name: 'Medical & Safety' },
  { code: '11', name: 'Official Records' },
  { code: '12', name: 'Sponsorship & Partnership' },
  { code: '13', name: 'Financial Reports' },
  { code: '14', name: 'Event Documentation' },
  { code: '15', name: 'Final Report & LPJ' },
];

export const COMMITTEE_POSITIONS = [
  'Person in Charge',
  'Event Director',
  'Event Coordinator',
  'Secretary',
  'Treasurer',
  'Competition Division',
  'Technical Division',
  'Equipment Division',
  'Medical Division',
  'Security Division',
  'Public Relations',
  'Sponsorship Division',
  'Hospitality Division',
  'Documentation Division',
  'Consumption Division',
];

export const EQUIPMENT_CATEGORIES = [
  'Boxing Ring',
  'Ring Accessories',
  'Sound System',
  'Lighting',
  'LED Screen',
  'Backdrop',
  'Chairs',
  'Tables',
  'Registration Equipment',
  'Medical Equipment',
  'Security Equipment',
  'Electrical Equipment',
  'Other Operational Equipment',
];

export const FINANCE_CATEGORIES = [
  'Venue',
  'Ring and Equipment',
  'Officials',
  'Medical and Ambulance',
  'Sound and Lighting',
  'Consumption',
  'Documentation',
  'Publication',
  'Security',
  'Operational Expenses',
  'Sponsorship Income',
  'Registration Fee',
  'Ticket Sales',
];

export const DOCUMENTATION_CATEGORIES = [
  'Venue Preparation',
  'Registration',
  'Technical Meeting',
  'Opening Ceremony',
  'Official Activities',
  'Boxing Matches',
  'Awarding Ceremony',
  'Closing Ceremony',
  'Group Photos',
  'Sponsor Documentation',
];

export const COMPETITION_CATEGORIES = [
  'Schoolboys / Junior',
  'Youth',
  'Elite Men',
  'Elite Women',
  'Amateur Open',
  'Exhibition',
];

export const WEIGHT_CLASSES = [
  '46 kg (Pinweight)',
  '48 kg (Minimum)',
  '51 kg (Flyweight)',
  '54 kg (Bantamweight)',
  '57 kg (Featherweight)',
  '60 kg (Lightweight)',
  '63.5 kg (Light Welter)',
  '67 kg (Welterweight)',
  '71 kg (Light Middle)',
  '75 kg (Middleweight)',
  '80 kg (Light Heavy)',
  '86 kg (Cruiserweight)',
  '92 kg (Heavyweight)',
  '92+ kg (Super Heavy)',
];

export const DECISION_TYPES = [
  'UD (Unanimous Decision)',
  'SD (Split Decision)',
  'MD (Majority Decision)',
  'RSC (Referee Stops Contest)',
  'KO (Knockout)',
  'ABD (Abandonment)',
  'WO (Walkover)',
  'DQ (Disqualification)',
  'NC (No Contest)',
];

export const SPONSOR_CATEGORIES = [
  'Title Sponsor',
  'Official Partner',
  'Gold Sponsor',
  'Silver Sponsor',
  'Equipment Partner',
  'Media Partner',
  'Community Support',
];

export function canAccessModule(role: UserRole, module: NavModuleId): boolean {
  if (role === 'super_admin') return true;
  if (module === 'medical') return role === 'medical_personnel';
  if (module === 'finance') return role === 'treasurer' || role === 'event_director';
  if (module === 'users') return role === 'event_director';
  return true;
}

export function canEditModule(role: UserRole, module: NavModuleId): boolean {
  if (role === 'super_admin') return true;
  switch (module) {
    case 'events':
      return role === 'event_director';
    case 'participants':
      return ['event_director', 'secretary', 'competition_admin'].includes(role);
    case 'fight-card':
    case 'results':
      return ['event_director', 'competition_admin'].includes(role);
    case 'rundown':
    case 'committee':
    case 'documents':
    case 'equipment':
      return ['event_director', 'secretary', 'division_head'].includes(role);
    case 'legal':
    case 'meetings':
      return ['event_director', 'secretary', 'competition_admin'].includes(role);
    case 'medical':
      return role === 'medical_personnel';
    case 'sponsorship':
      return ['event_director', 'treasurer', 'secretary', 'division_head'].includes(role);
    case 'finance':
      return role === 'treasurer';
    case 'documentation':
      return ['event_director', 'secretary', 'documentation_team'].includes(role);
    case 'final-report':
      return ['event_director', 'secretary', 'treasurer'].includes(role);
    case 'users':
      return false;
    default:
      return false;
  }
}

export function formatIDR(amount: number): string {
  return 'Rp ' + Math.round(amount || 0).toLocaleString('id-ID');
}

export function formatRelativeTime(ts: unknown): string {
  if (!ts) return 'Just now';
  let date: Date;
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    date = (ts as { toDate: () => Date }).toDate();
  } else if (typeof ts === 'string' || typeof ts === 'number') {
    date = new Date(ts);
  } else {
    return 'Recently';
  }
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return `${Math.max(diffSec, 1)}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'item_' + Date.now();
}

export function safeUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  return undefined;
}
