import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, testConnection } from '../lib/firebase.ts';
import {
  ensureUserProfile,
  listEvents,
  loadEventBundle,
  listCampRegistrations,
} from '../lib/firestore-service.ts';
import { canAccessModule } from '../lib/constants.ts';
import type {
  UserProfile,
  EventRecord,
  ParticipantRecord,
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
  AuditLogRecord,
  CampRegistrationRecord,
  NavModuleId,
} from '../types/index.ts';

interface EventBundle {
  participants: ParticipantRecord[];
  clubs: ClubRecord[];
  matches: MatchRecord[];
  rundown: RundownItemRecord[];
  committee: CommitteeMemberRecord[];
  documents: DocumentItemRecord[];
  legalDocs: LegalDocumentRecord[];
  meetings: TechnicalMeetingRecord[];
  equipment: EquipmentItemRecord[];
  sponsors: SponsorRecord[];
  documentation: DocumentationItemRecord[];
  auditLogs: AuditLogRecord[];
  budgets: BudgetItemRecord[];
  transactions: FinancialTransactionRecord[];
  medicalRecords: MedicalRecordItem[];
  incidents: IncidentReportRecord[];
}

const emptyBundle: EventBundle = {
  participants: [],
  clubs: [],
  matches: [],
  rundown: [],
  committee: [],
  documents: [],
  legalDocs: [],
  meetings: [],
  equipment: [],
  sponsors: [],
  documentation: [],
  auditLogs: [],
  budgets: [],
  transactions: [],
  medicalRecords: [],
  incidents: [],
};

interface ToastMsg {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  authReady: boolean;
  fbUser: User | null;
  profile: UserProfile | null;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  activeModule: NavModuleId;
  setActiveModule: (m: NavModuleId) => void;
  events: EventRecord[];
  activeEvent: EventRecord | null;
  selectEvent: (id: string) => void;
  bundle: EventBundle;
  campRegistrations: CampRegistrationRecord[];
  refreshRegistrations: () => Promise<void>;
  loadingData: boolean;
  refreshEvents: (preferredId?: string) => Promise<void>;
  refreshBundle: () => Promise<void>;
  globalSearch: string;
  setGlobalSearch: (s: string) => void;
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
  toasts: ToastMsg[];
  dismissToast: (id: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return (localStorage.getItem('brawl_theme') as 'light' | 'dark') || 'light';
    } catch {
      return 'light';
    }
  });
  const [activeModule, setActiveModuleState] = useState<NavModuleId>('dashboard');
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [activeEventId, setActiveEventId] = useState<string>('');
  const [bundle, setBundle] = useState<EventBundle>(emptyBundle);
  const [campRegistrations, setCampRegistrations] = useState<CampRegistrationRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('brawl_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (user) {
        try {
          const p = await ensureUserProfile(
            user.uid,
            user.email || '',
            user.displayName || 'Committee Member',
            user.photoURL || undefined,
            user.emailVerified
          );
          setProfile(p);
        } catch (err) {
          console.error('Profile sync failed:', err);
        }
      } else {
        setProfile(null);
        setEvents([]);
        setActiveEventId('');
        setBundle(emptyBundle);
        setCampRegistrations([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshEvents = useCallback(
    async (preferredId?: string) => {
      if (!profile) return;
      setLoadingData(true);
      try {
        const list = await listEvents();
        setEvents(list);
        if (preferredId && list.some((e) => e.id === preferredId)) {
          setActiveEventId(preferredId);
        } else if (list.length > 0) {
          setActiveEventId((prev) => (list.some((e) => e.id === prev) ? prev : list[0].id));
        } else {
          setActiveEventId('');
          setBundle(emptyBundle);
        }
      } catch (err) {
        console.error(err);
        notify('Unable to load events. Check permissions.', 'error');
      } finally {
        setLoadingData(false);
      }
    },
    [profile, notify]
  );

  const refreshBundle = useCallback(async () => {
    if (!profile || !activeEventId) {
      setBundle(emptyBundle);
      return;
    }
    setLoadingData(true);
    try {
      const canFinance = canAccessModule(profile.role, 'finance');
      const canMedical = canAccessModule(profile.role, 'medical');
      const data = await loadEventBundle(activeEventId, canFinance, canMedical);
      setBundle(data);
    } catch (err) {
      console.error(err);
      notify('Unable to refresh event records.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [profile, activeEventId, notify]);

  const refreshRegistrations = useCallback(async () => {
    if (!profile) {
      setCampRegistrations([]);
      return;
    }
    try {
      const rows = await listCampRegistrations();
      setCampRegistrations(rows);
    } catch (err) {
      console.error('Unable to load registration requests:', err);
    }
  }, [profile]);

  useEffect(() => {
    if (profile) {
      refreshEvents();
      refreshRegistrations();
    }
  }, [profile, refreshEvents, refreshRegistrations]);

  useEffect(() => {
    if (profile && activeEventId) {
      refreshBundle();
    }
  }, [profile, activeEventId, refreshBundle]);

  const setActiveModule = useCallback(
    (m: NavModuleId) => {
      setActiveModuleState(m);
    },
    []
  );

  const activeEvent = events.find((e) => e.id === activeEventId) || null;

  return (
    <AppContext.Provider
      value={{
        authReady,
        fbUser,
        profile,
        theme,
        toggleTheme,
        activeModule,
        setActiveModule,
        events,
        activeEvent,
        selectEvent: setActiveEventId,
        bundle,
        campRegistrations,
        refreshRegistrations,
        loadingData,
        refreshEvents,
        refreshBundle,
        globalSearch,
        setGlobalSearch,
        notify,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
