import React, { useState, useMemo } from 'react';
import {
  Home,
  Calendar,
  Users,
  Swords,
  Clock,
  UsersRound,
  FolderOpen,
  ShieldCheck,
  ClipboardList,
  Package,
  HeartPulse,
  Trophy,
  Handshake,
  Wallet,
  Camera,
  FileBarChart2,
  UserCog,
  Settings,
  LogOut,
  Bell,
  Search,
  Menu,
  X,
  Sun,
  Moon,
  ChevronDown,
  Lock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { signOutUser } from '../../lib/firebase.ts';
import { ROLE_LABELS, canAccessModule } from '../../lib/constants.ts';
import type { NavModuleId } from '../../types/index.ts';
import { BrawlLogo } from '../ui/Primitives.tsx';

interface NavItem {
  id: NavModuleId;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'events', label: 'Event Management', icon: Calendar },
  { id: 'participants', label: 'Participants', icon: Users },
  { id: 'fight-card', label: 'Fight Card', icon: Swords },
  { id: 'rundown', label: 'Event Rundown', icon: Clock },
  { id: 'committee', label: 'Committee', icon: UsersRound },
  { id: 'documents', label: 'Documents', icon: FolderOpen },
  { id: 'legal', label: 'Legal & Permissions', icon: ShieldCheck },
  { id: 'meetings', label: 'Technical Meeting', icon: ClipboardList },
  { id: 'equipment', label: 'Venue & Equipment', icon: Package },
  { id: 'medical', label: 'Medical & Safety', icon: HeartPulse },
  { id: 'results', label: 'Match Results', icon: Trophy },
  { id: 'sponsorship', label: 'Sponsorship', icon: Handshake },
  { id: 'finance', label: 'Financial Management', icon: Wallet },
  { id: 'documentation', label: 'Documentation', icon: Camera },
  { id: 'final-report', label: 'Final Report', icon: FileBarChart2 },
  { id: 'users', label: 'User Management', icon: UserCog },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    profile,
    activeModule,
    setActiveModule,
    events,
    activeEvent,
    selectEvent,
    bundle,
    theme,
    toggleTheme,
    globalSearch,
    setGlobalSearch,
    toasts,
    dismissToast,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const alerts = useMemo(() => {
    const items: { title: string; detail: string; target: NavModuleId }[] = [];
    bundle.legalDocs.forEach((doc) => {
      if (['Expired', 'Expiring Soon', 'Not Submitted', 'Rejected'].includes(doc.status)) {
        items.push({ title: doc.documentName, detail: `Legal status: ${doc.status}`, target: 'legal' });
      }
    });
    const pendingMatches = bundle.matches.filter((m) => m.status === 'Pending Verification').length;
    if (pendingMatches > 0) {
      items.push({
        title: `${pendingMatches} match${pendingMatches > 1 ? 'es' : ''} awaiting verification`,
        detail: 'Review pairing in Fight Card',
        target: 'fight-card',
      });
    }
    const pendingAthletes = bundle.participants.filter((p) => p.registrationStatus === 'Pending').length;
    if (pendingAthletes > 0) {
      items.push({
        title: `${pendingAthletes} athlete registration${pendingAthletes > 1 ? 's' : ''} pending`,
        detail: 'Review verification status',
        target: 'participants',
      });
    }
    return items.slice(0, 6);
  }, [bundle.legalDocs, bundle.matches, bundle.participants]);

  const role = profile?.role || 'committee_member';

  const handleNav = (id: NavModuleId) => {
    setActiveModule(id);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="h-full flex flex-col bg-[var(--surface-sidebar)] border-r border-[var(--border-subtle)]">
      <div className="px-5 py-5 flex items-center justify-between border-b border-[var(--border-subtle)]/70">
        <button type="button" onClick={() => handleNav('dashboard')} className="cursor-pointer text-left">
          <BrawlLogo />
        </button>
        <button
          type="button"
          className="lg:hidden p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.id;
          const allowed = canAccessModule(role, item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate flex-1 text-left">{item.label}</span>
              {!allowed && <Lock className="w-3 h-3 opacity-60 shrink-0" aria-label="Restricted" />}
            </button>
          );
        })}
      </nav>

      <div className="px-3 py-3 border-t border-[var(--border-subtle)] space-y-0.5">
        <button
          type="button"
          onClick={() => handleNav('settings')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
            activeModule === 'settings'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)] font-semibold'
              : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span>Settings</span>
        </button>
        <button
          type="button"
          onClick={() => signOutUser()}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-medium text-[var(--text-secondary)] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
        <div className="pt-3 pb-1 px-2 text-center text-[10px] font-semibold tracking-[0.14em] text-[var(--text-muted)]">
          DISCIPLINE · STRONGER · TOGETHER
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[252px] shrink-0 fixed inset-y-0 left-0 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="w-[264px] max-w-[82vw] h-full">{renderSidebarContent()}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:ml-[252px] min-w-0 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 bg-[var(--surface-canvas)]/92 backdrop-blur-md border-b border-[var(--border-subtle)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block text-[11px] font-semibold tracking-[0.14em] text-[var(--text-muted)] whitespace-nowrap">
              BRAWL EVENT MANAGEMENT SYSTEM
            </div>
            {events.length > 0 && (
              <div className="relative flex items-center min-w-0">
                <select
                  aria-label="Active event"
                  value={activeEvent?.id || ''}
                  onChange={(e) => selectEvent(e.target.value)}
                  className="appearance-none pl-3 pr-8 py-1.5 text-xs font-semibold bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-lg max-w-[210px] truncate focus:outline-none focus:ring-2 focus:ring-[var(--ring-focus)] cursor-pointer"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 pointer-events-none" />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="relative hidden md:block">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search records..."
                className="pl-8 pr-3 py-1.5 w-48 lg:w-56 text-xs bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--ring-focus)]"
              />
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to Dark Obsidian & Gold' : 'Switch to Arena Light Crimson'}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {alerts.length > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent-primary)] text-[var(--accent-contrast)] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {alerts.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl z-20 overflow-hidden">
                    <div className="px-4 py-3 border-b border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)]">
                      Operational Alerts ({alerts.length})
                    </div>
                    {alerts.length === 0 ? (
                      <div className="px-4 py-6 text-xs text-[var(--text-muted)] text-center">
                        No urgent compliance or review alerts.
                      </div>
                    ) : (
                      <div className="divide-y divide-[var(--border-subtle)] max-h-72 overflow-y-auto">
                        {alerts.map((al, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              setActiveModule(al.target);
                              setNotifOpen(false);
                            }}
                            className="w-full px-4 py-3 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                          >
                            <div className="text-xs font-semibold text-[var(--text-primary)]">{al.title}</div>
                            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{al.detail}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleNav('settings')}
              className="flex items-center gap-2.5 pl-2 border-l border-[var(--border-subtle)] cursor-pointer text-left"
            >
              {profile?.photoUrl ? (
                <img
                  src={profile.photoUrl}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-[var(--border-subtle)]"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[var(--accent-primary)] text-[var(--accent-contrast)] text-xs font-bold flex items-center justify-center shrink-0">
                  {(profile?.displayName || 'U').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="hidden sm:block leading-tight">
                <div className="text-xs font-bold text-[var(--text-primary)] max-w-[130px] truncate">
                  {profile?.displayName || 'Staff'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">{ROLE_LABELS[role]}</div>
              </div>
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-lg text-xs font-semibold flex items-center justify-between gap-4 border ${
              t.tone === 'error'
                ? 'bg-red-700 text-white border-red-800'
                : t.tone === 'info'
                ? 'bg-[var(--surface-card)] text-[var(--text-primary)] border-[var(--border-subtle)]'
                : 'bg-[#13161b] text-white border-neutral-800'
            }`}
          >
            <span>{t.text}</span>
            <button type="button" onClick={() => dismissToast(t.id)} className="opacity-70 hover:opacity-100 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
