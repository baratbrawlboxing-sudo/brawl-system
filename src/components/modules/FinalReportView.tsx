import React, { useEffect, useState } from 'react';
import { FileBarChart2, Save, FileText, Printer } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { getFinalReportDraft, saveFinalReportDraft } from '../../lib/firestore-service.ts';
import { canEditModule, formatIDR } from '../../lib/constants.ts';
import { exportFinalReportPDF } from '../../lib/exports.ts';
import { Button, EmptyState, Field, inputCls, PageHeader } from '../ui/Primitives.tsx';

export const FinalReportView: React.FC = () => {
  const { profile, activeEvent, bundle, notify } = useApp();
  const canEdit = canEditModule(profile?.role || 'committee_member', 'final-report');
  const [saving, setSaving] = useState(false);

  const [draft, setDraft] = useState({
    background: '',
    objectives: '',
    realization: '',
    evaluation: '',
    challengesSolutions: '',
    conclusions: '',
    recommendations: '',
    eventDirectorName: '',
    committeeChairmanName: '',
    secretaryName: '',
    treasurerName: '',
  });

  useEffect(() => {
    if (!activeEvent) return;
    let active = true;
    getFinalReportDraft(activeEvent.id)
      .then((res) => {
        if (!active) return;
        if (res) {
          setDraft({
            background: res.background || '',
            objectives: res.objectives || '',
            realization: res.realization || '',
            evaluation: res.evaluation || '',
            challengesSolutions: res.challengesSolutions || '',
            conclusions: res.conclusions || '',
            recommendations: res.recommendations || '',
            eventDirectorName: res.eventDirectorName || activeEvent.director || '',
            committeeChairmanName: res.committeeChairmanName || '',
            secretaryName: res.secretaryName || '',
            treasurerName: res.treasurerName || '',
          });
        } else {
          setDraft((d) => ({
            ...d,
            background: activeEvent.description || '',
            eventDirectorName: activeEvent.director || '',
          }));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeEvent]);

  if (!activeEvent) {
    return <EmptyState icon={<FileBarChart2 className="w-6 h-6" />} title="No Active Event" description="Select an event to compile its LPJ final report." />;
  }

  const clubs = new Set(bundle.participants.map((p) => p.clubName).filter(Boolean)).size;
  const totalBudget = bundle.budgets.reduce((s, b) => s + Number(b.totalBudget || 0), 0);
  const totalIncome = bundle.transactions.filter((t) => t.type === 'Income').reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalExpense = bundle.transactions.filter((t) => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await saveFinalReportDraft(activeEvent.id, draft, profile.uid);
      notify('Final report draft saved.');
    } catch {
      notify('Unable to save draft.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportPDF = () => {
    exportFinalReportPDF({
      event: activeEvent,
      draft,
      participants: bundle.participants,
      matches: bundle.matches,
      sponsors: bundle.sponsors,
      budgets: bundle.budgets,
      transactions: bundle.transactions,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Final Report (LPJ)"
        subtitle="Automated report aggregating event metrics, match outcomes, clubs, sponsors, and finances."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </Button>
            {canEdit && (
              <Button variant="secondary" size="sm" onClick={handleSave} disabled={saving}>
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Draft'}</span>
              </Button>
            )}
            <Button size="sm" onClick={handleExportPDF}>
              <FileText className="w-4 h-4" />
              <span>Download PDF</span>
            </Button>
          </>
        }
      />

      {/* Auto-aggregated snapshot */}
      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-6">
        <h2 className="font-display font-bold text-xl text-[var(--accent-primary)] mb-4">Auto-Compiled Metrics Snapshot</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
          <div><div className="text-[var(--text-muted)]">Athletes</div><div className="font-display font-extrabold text-2xl tabular-nums">{bundle.participants.length}</div></div>
          <div><div className="text-[var(--text-muted)]">Clubs</div><div className="font-display font-extrabold text-2xl tabular-nums">{clubs}</div></div>
          <div><div className="text-[var(--text-muted)]">Total Bouts</div><div className="font-display font-extrabold text-2xl tabular-nums">{bundle.matches.length}</div></div>
          <div><div className="text-[var(--text-muted)]">Completed</div><div className="font-display font-extrabold text-2xl tabular-nums">{bundle.matches.filter((m) => m.status === 'Completed').length}</div></div>
          <div><div className="text-[var(--text-muted)]">Sponsors</div><div className="font-display font-extrabold text-2xl tabular-nums">{bundle.sponsors.length}</div></div>
          <div><div className="text-[var(--text-muted)]">Planned Budget</div><div className="font-bold text-sm tabular-nums mt-1.5">{formatIDR(totalBudget)}</div></div>
        </div>
        <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-wrap gap-6 text-xs text-[var(--text-secondary)]">
          <span>Income: <strong className="text-emerald-700 dark:text-emerald-400 tabular-nums">{formatIDR(totalIncome)}</strong></span>
          <span>Expenses: <strong className="text-red-700 dark:text-red-400 tabular-nums">{formatIDR(totalExpense)}</strong></span>
          <span>Balance: <strong className="text-[var(--text-primary)] tabular-nums">{formatIDR(totalIncome - totalExpense)}</strong></span>
          <span>Documentation Entries: <strong className="text-[var(--text-primary)] tabular-nums">{bundle.documentation.length}</strong></span>
        </div>
      </div>

      {/* Editable Report Sections */}
      <div className="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl p-6 space-y-4">
        <h2 className="font-display font-bold text-xl text-[var(--text-primary)]">Editable Report Sections</h2>
        <Field label="Event Background">
          <textarea className={inputCls} rows={3} readOnly={!canEdit} value={draft.background} onChange={(e) => setDraft({ ...draft, background: e.target.value })} />
        </Field>
        <Field label="Event Objectives">
          <textarea className={inputCls} rows={3} readOnly={!canEdit} value={draft.objectives} onChange={(e) => setDraft({ ...draft, objectives: e.target.value })} />
        </Field>
        <Field label="Event Realization Summary">
          <textarea className={inputCls} rows={3} readOnly={!canEdit} value={draft.realization} onChange={(e) => setDraft({ ...draft, realization: e.target.value })} />
        </Field>
        <Field label="Event Evaluation">
          <textarea className={inputCls} rows={3} readOnly={!canEdit} value={draft.evaluation} onChange={(e) => setDraft({ ...draft, evaluation: e.target.value })} />
        </Field>
        <Field label="Challenges and Solutions">
          <textarea className={inputCls} rows={3} readOnly={!canEdit} value={draft.challengesSolutions} onChange={(e) => setDraft({ ...draft, challengesSolutions: e.target.value })} />
        </Field>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Conclusions">
            <textarea className={inputCls} rows={3} readOnly={!canEdit} value={draft.conclusions} onChange={(e) => setDraft({ ...draft, conclusions: e.target.value })} />
          </Field>
          <Field label="Recommendations">
            <textarea className={inputCls} rows={3} readOnly={!canEdit} value={draft.recommendations} onChange={(e) => setDraft({ ...draft, recommendations: e.target.value })} />
          </Field>
        </div>

        <div className="pt-4 border-t border-[var(--border-subtle)]">
          <h3 className="font-display font-bold text-lg text-[var(--text-primary)] mb-3">Official Signature Block</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Field label="Event Director"><input className={inputCls} readOnly={!canEdit} value={draft.eventDirectorName} onChange={(e) => setDraft({ ...draft, eventDirectorName: e.target.value })} /></Field>
            <Field label="Committee Chairman"><input className={inputCls} readOnly={!canEdit} value={draft.committeeChairmanName} onChange={(e) => setDraft({ ...draft, committeeChairmanName: e.target.value })} /></Field>
            <Field label="Secretary"><input className={inputCls} readOnly={!canEdit} value={draft.secretaryName} onChange={(e) => setDraft({ ...draft, secretaryName: e.target.value })} /></Field>
            <Field label="Treasurer"><input className={inputCls} readOnly={!canEdit} value={draft.treasurerName} onChange={(e) => setDraft({ ...draft, treasurerName: e.target.value })} /></Field>
          </div>
        </div>
      </div>
    </div>
  );
};
