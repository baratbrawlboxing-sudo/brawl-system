import React, { useMemo, useState } from 'react';
import { Plus, Wallet, FileText, Download, Edit2, Trash2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useApp } from '../../context/AppContext.tsx';
import { upsertSubItem, deleteSubItem } from '../../lib/firestore-service.ts';
import { canAccessModule, canEditModule, FINANCE_CATEGORIES, formatIDR } from '../../lib/constants.ts';
import { exportFinancePDF, exportRowsToExcel } from '../../lib/exports.ts';
import type { BudgetItemRecord, FinancialTransactionRecord } from '../../types/index.ts';
import { Button, ConfirmDialog, EmptyState, Field, inputCls, Modal, PageHeader, RestrictedBanner } from '../ui/Primitives.tsx';

export const FinanceView: React.FC = () => {
  const { profile, activeEvent, bundle, refreshBundle, notify } = useApp();
  const role = profile?.role || 'committee_member';
  const allowed = canAccessModule(role, 'finance');
  const canEdit = canEditModule(role, 'finance');

  const [tab, setTab] = useState<'transactions' | 'budgets'>('transactions');
  const [txOpen, setTxOpen] = useState(false);
  const [budOpen, setBudOpen] = useState(false);
  const [editTx, setEditTx] = useState<FinancialTransactionRecord | null>(null);
  const [editBud, setEditBud] = useState<BudgetItemRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'tx' | 'bud'; id: string; label: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const [txForm, setTxForm] = useState({
    transactionDate: new Date().toISOString().slice(0, 10),
    type: 'Expense' as 'Income' | 'Expense',
    category: FINANCE_CATEGORIES[0],
    description: '',
    amount: 0,
    paymentMethod: 'Bank Transfer',
    recipient: '',
    receiptRef: '',
  });

  const [budForm, setBudForm] = useState({
    category: FINANCE_CATEGORIES[0],
    description: '',
    quantity: 1,
    unitPrice: 0,
    notes: '',
  });

  const summary = useMemo(() => {
    const totalBudget = bundle.budgets.reduce((s, b) => s + Number(b.totalBudget || 0), 0);
    const totalIncome = bundle.transactions.filter((t) => t.type === 'Income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const totalExpense = bundle.transactions.filter((t) => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    const balance = totalIncome - totalExpense;
    const utilization = totalBudget > 0 ? Math.round((totalExpense / totalBudget) * 100) : 0;

    const byCat = new Map<string, number>();
    bundle.transactions.filter((t) => t.type === 'Expense').forEach((t) => {
      byCat.set(t.category, (byCat.get(t.category) || 0) + Number(t.amount || 0));
    });
    const chartData = Array.from(byCat.entries()).map(([category, amount]) => ({ category: category.slice(0, 14), amount }));

    return { totalBudget, totalIncome, totalExpense, balance, utilization, chartData };
  }, [bundle.budgets, bundle.transactions]);

  if (!allowed) {
    return <RestrictedBanner moduleName="Financial Management" allowedRoles="Treasurer, Event Director, Super Admin" />;
  }

  if (!activeEvent) {
    return <EmptyState icon={<Wallet className="w-6 h-6" />} title="No Active Event" description="Select an event to manage budgets and transactions." />;
  }

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await upsertSubItem(
        activeEvent.id,
        'transactions',
        'tx',
        { ...txForm, amount: Number(txForm.amount) || 0, recordedBy: profile.displayName },
        profile.uid,
        editTx?.id,
        profile.displayName,
        'Finance',
        `${txForm.type}: ${formatIDR(Number(txForm.amount) || 0)}`
      );
      setTxOpen(false);
      await refreshBundle();
      notify(editTx ? 'Transaction updated.' : 'Transaction recorded.');
    } catch {
      notify('Unable to save transaction.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBud = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const totalBudget = (Number(budForm.quantity) || 0) * (Number(budForm.unitPrice) || 0);
    setSaving(true);
    try {
      await upsertSubItem(
        activeEvent.id,
        'budgets',
        'bud',
        {
          category: budForm.category,
          description: budForm.description,
          quantity: Number(budForm.quantity) || 0,
          unitPrice: Number(budForm.unitPrice) || 0,
          totalBudget,
          notes: budForm.notes,
        },
        profile.uid,
        editBud?.id,
        profile.displayName,
        'Finance',
        `Budget: ${budForm.description}`
      );
      setBudOpen(false);
      await refreshBundle();
      notify(editBud ? 'Budget updated.' : 'Budget item added.');
    } catch {
      notify('Unable to save budget line.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !profile) return;
    try {
      await deleteSubItem(activeEvent.id, deleteTarget.type === 'tx' ? 'transactions' : 'budgets', deleteTarget.id, profile.uid, profile.displayName, 'Finance', deleteTarget.label);
      setDeleteTarget(null);
      await refreshBundle();
      notify('Financial record deleted.');
    } catch {
      notify('Unable to delete record.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Financial Management"
        subtitle="Restricted budget planning, income/expense ledger, and realization reporting."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => exportRowsToExcel(`${activeEvent.name}_Finance.xlsx`, 'Transactions', bundle.transactions.map((t) => ({ Date: t.transactionDate, Type: t.type, Category: t.category, Description: t.description, Amount: t.amount, Method: t.paymentMethod })))}>
              <Download className="w-4 h-4" />
              <span>Excel</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => exportFinancePDF(activeEvent, bundle.budgets, bundle.transactions)}>
              <FileText className="w-4 h-4" />
              <span>Report PDF</span>
            </Button>
            {canEdit && (
              <Button
                size="sm"
                onClick={() => {
                  if (tab === 'transactions') {
                    setEditTx(null);
                    setTxForm({ transactionDate: new Date().toISOString().slice(0, 10), type: 'Expense', category: FINANCE_CATEGORIES[0], description: '', amount: 0, paymentMethod: 'Bank Transfer', recipient: '', receiptRef: '' });
                    setTxOpen(true);
                  } else {
                    setEditBud(null);
                    setBudForm({ category: FINANCE_CATEGORIES[0], description: '', quantity: 1, unitPrice: 0, notes: '' });
                    setBudOpen(true);
                  }
                }}
              >
                <Plus className="w-4 h-4" />
                <span>{tab === 'transactions' ? 'Add Transaction' : 'Add Budget Line'}</span>
              </Button>
            )}
          </>
        }
      />

      {/* Financial Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Budget', value: formatIDR(summary.totalBudget), tone: 'text-[var(--text-primary)]' },
          { label: 'Total Income', value: formatIDR(summary.totalIncome), tone: 'text-emerald-700 dark:text-emerald-400' },
          { label: 'Total Expenses', value: formatIDR(summary.totalExpense), tone: 'text-[var(--accent-primary)]' },
          { label: 'Remaining Balance', value: formatIDR(summary.balance), tone: 'text-[var(--text-primary)]' },
          { label: 'Budget Utilization', value: `${summary.utilization}%`, tone: 'text-[var(--text-primary)]' },
        ].map((k) => (
          <div key={k.label} className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl px-4 py-3.5">
            <div className="text-[11px] text-[var(--text-muted)]">{k.label}</div>
            <div className={`font-display font-extrabold text-xl tabular-nums mt-0.5 truncate ${k.tone}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Expense Breakdown Chart */}
      {summary.chartData.length > 0 && (
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-5">
          <h3 className="font-display font-bold text-lg text-[var(--text-primary)] mb-4">Expense Breakdown by Category</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.chartData}>
                <XAxis dataKey="category" tick={{ fontSize: 11 }} stroke="#848C9C" />
                <YAxis tick={{ fontSize: 11 }} stroke="#848C9C" tickFormatter={(v) => `${Math.round(v / 1000000)}M`} />
                <Tooltip formatter={(val: unknown) => formatIDR(Number(val))} />
                <Bar dataKey="amount" fill="#7A1116" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 w-fit bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-lg">
        <button type="button" onClick={() => setTab('transactions')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${tab === 'transactions' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'}`}>
          Transactions ({bundle.transactions.length})
        </button>
        <button type="button" onClick={() => setTab('budgets')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${tab === 'budgets' ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'}`}>
          Budget Plan ({bundle.budgets.length})
        </button>
      </div>

      {tab === 'transactions' ? (
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Category & Description</th>
                  <th className="px-4 py-3">Method / Recipient</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  {canEdit && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {bundle.transactions.length === 0 ? (
                  <tr><td colSpan={canEdit ? 6 : 5} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">No transactions recorded yet.</td></tr>
                ) : (
                  bundle.transactions.map((t) => (
                    <tr key={t.id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="px-4 py-3 text-xs tabular-nums whitespace-nowrap">{t.transactionDate}</td>
                      <td className={`px-4 py-3 text-xs font-bold ${t.type === 'Income' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>{t.type}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-xs text-[var(--text-primary)]">{t.description}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{t.category}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{t.paymentMethod || '-'} · {t.recipient || '-'}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-bold tabular-nums whitespace-nowrap">{formatIDR(t.amount)}</td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Button variant="ghost" size="sm" onClick={() => { setEditTx(t); setTxForm({ transactionDate: t.transactionDate, type: t.type, category: t.category, description: t.description, amount: t.amount, paymentMethod: t.paymentMethod || 'Bank Transfer', recipient: t.recipient || '', receiptRef: t.receiptRef || '' }); setTxOpen(true); }}><Edit2 className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget({ type: 'tx', id: t.id, label: t.description })}><Trash2 className="w-3.5 h-3.5 text-red-600" /></Button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Unit Price</th>
                  <th className="px-4 py-3 text-right">Total Budget</th>
                  {canEdit && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {bundle.budgets.length === 0 ? (
                  <tr><td colSpan={canEdit ? 6 : 5} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">No budget lines planned yet.</td></tr>
                ) : (
                  bundle.budgets.map((b) => (
                    <tr key={b.id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="px-4 py-3 text-xs font-semibold">{b.category}</td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{b.description}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{b.quantity}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{formatIDR(b.unitPrice)}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-bold tabular-nums">{formatIDR(b.totalBudget)}</td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Button variant="ghost" size="sm" onClick={() => { setEditBud(b); setBudForm({ category: b.category, description: b.description, quantity: b.quantity, unitPrice: b.unitPrice, notes: b.notes || '' }); setBudOpen(true); }}><Edit2 className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget({ type: 'bud', id: b.id, label: b.description })}><Trash2 className="w-3.5 h-3.5 text-red-600" /></Button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={txOpen} onClose={() => setTxOpen(false)} title={editTx ? 'Edit Transaction' : 'Record Transaction'} wide>
        <form onSubmit={handleSaveTx} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Transaction Date" required><input className={inputCls} type="date" required value={txForm.transactionDate} onChange={(e) => setTxForm({ ...txForm, transactionDate: e.target.value })} /></Field>
            <Field label="Type">
              <select className={inputCls} value={txForm.type} onChange={(e) => setTxForm({ ...txForm, type: e.target.value as 'Income' | 'Expense' })}>
                <option value="Income">Income</option>
                <option value="Expense">Expense</option>
              </select>
            </Field>
            <Field label="Category">
              <select className={inputCls} value={txForm.category} onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}>
                {FINANCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Amount (IDR)" required><input className={inputCls} type="number" min={0} required value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: Number(e.target.value) })} /></Field>
            <Field label="Payment Method"><input className={inputCls} value={txForm.paymentMethod} onChange={(e) => setTxForm({ ...txForm, paymentMethod: e.target.value })} /></Field>
            <Field label="Recipient / Source"><input className={inputCls} value={txForm.recipient} onChange={(e) => setTxForm({ ...txForm, recipient: e.target.value })} /></Field>
          </div>
          <Field label="Description" required><input className={inputCls} required value={txForm.description} onChange={(e) => setTxForm({ ...txForm, description: e.target.value })} /></Field>
          <Field label="Receipt Ref / Link"><input className={inputCls} placeholder="e.g. Receipt #INV-042" value={txForm.receiptRef} onChange={(e) => setTxForm({ ...txForm, receiptRef: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setTxOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Transaction'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={budOpen} onClose={() => setBudOpen(false)} title={editBud ? 'Edit Budget Line' : 'Add Budget Line'}>
        <form onSubmit={handleSaveBud} className="space-y-4">
          <Field label="Category">
            <select className={inputCls} value={budForm.category} onChange={(e) => setBudForm({ ...budForm, category: e.target.value })}>
              {FINANCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Description" required><input className={inputCls} required value={budForm.description} onChange={(e) => setBudForm({ ...budForm, description: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Quantity"><input className={inputCls} type="number" min={0} value={budForm.quantity} onChange={(e) => setBudForm({ ...budForm, quantity: Number(e.target.value) })} /></Field>
            <Field label="Unit Price (IDR)"><input className={inputCls} type="number" min={0} value={budForm.unitPrice} onChange={(e) => setBudForm({ ...budForm, unitPrice: Number(e.target.value) })} /></Field>
          </div>
          <div className="text-xs font-semibold text-[var(--text-secondary)]">
            Calculated Total: <span className="font-mono text-[var(--accent-primary)]">{formatIDR((Number(budForm.quantity) || 0) * (Number(budForm.unitPrice) || 0))}</span>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="secondary" type="button" onClick={() => setBudOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Budget Line'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Record" message={`Delete "${deleteTarget?.label}"?`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
