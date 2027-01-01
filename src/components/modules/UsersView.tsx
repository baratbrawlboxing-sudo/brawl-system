import React, { useEffect, useState } from 'react';
import { UserCog, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { listUsers, updateUserRole } from '../../lib/firestore-service.ts';
import { canAccessModule, ROLE_LABELS } from '../../lib/constants.ts';
import type { UserProfile, UserRole } from '../../types/index.ts';
import { Button, inputCls, PageHeader, RestrictedBanner } from '../ui/Primitives.tsx';

const ALL_ROLES: UserRole[] = [
  'super_admin',
  'event_director',
  'secretary',
  'treasurer',
  'competition_admin',
  'division_head',
  'medical_personnel',
  'documentation_team',
  'committee_member',
];

export const UsersView: React.FC = () => {
  const { profile, notify } = useApp();
  const role = profile?.role || 'committee_member';
  const allowed = canAccessModule(role, 'users');
  const isSuper = role === 'super_admin';

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!allowed) return;
    setLoading(true);
    try {
      const list = await listUsers();
      setUsers(list);
    } catch {
      notify('Unable to load users.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed]);

  if (!allowed) {
    return <RestrictedBanner moduleName="User Management" allowedRoles="Super Admin, Event Director" />;
  }

  const handleRoleChange = async (u: UserProfile, newRole: UserRole) => {
    try {
      await updateUserRole(u.uid, { role: newRole });
      setUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, role: newRole } : x)));
      notify(`Updated ${u.displayName} to ${ROLE_LABELS[newRole]}.`);
    } catch {
      notify('Only Super Admin can change user roles.', 'error');
    }
  };

  const handleToggleActive = async (u: UserProfile) => {
    try {
      await updateUserRole(u.uid, { active: !u.active });
      setUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, active: !u.active } : x)));
      notify(`${u.displayName} ${!u.active ? 'activated' : 'deactivated'}.`);
    } catch {
      notify('Failed to update status.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="User Management"
        subtitle="Manage committee accounts and strict role-based module permissions."
        actions={
          <Button variant="secondary" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        }
      />

      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Assigned Role</th>
                <th className="px-4 py-3">Account Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">
                    <UserCog className="w-5 h-5 mx-auto mb-2 opacity-60" />
                    No committee accounts loaded.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.uid} className="hover:bg-[var(--surface-subtle)]/40">
                    <td className="px-4 py-3 font-semibold text-[var(--text-primary)]">{u.displayName}</td>
                    <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{u.email}</td>
                    <td className="px-4 py-3">
                      {isSuper ? (
                        <select
                          className={`${inputCls} w-auto py-1 text-xs`}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                        >
                          {ALL_ROLES.map((r) => (
                            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs font-medium text-[var(--text-primary)]">{ROLE_LABELS[u.role]}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isSuper && u.uid !== profile?.uid ? (
                        <Button size="sm" variant="secondary" onClick={() => handleToggleActive(u)}>
                          {u.active ? 'Active' : 'Suspended'}
                        </Button>
                      ) : (
                        <span className={`text-xs font-semibold ${u.active ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
                          {u.active ? 'Active' : 'Suspended'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
