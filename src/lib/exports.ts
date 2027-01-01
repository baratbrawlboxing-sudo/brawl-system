import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  EventRecord,
  ParticipantRecord,
  MatchRecord,
  RundownItemRecord,
  CommitteeMemberRecord,
  FinancialTransactionRecord,
  BudgetItemRecord,
  SponsorRecord,
  TechnicalMeetingRecord,
  FinalReportDraftRecord,
} from '../types/index.ts';
import { formatIDR } from './constants.ts';
import { drawLetterheadOnPdf } from './letterhead.ts';

async function addPdfHeader(doc: jsPDF, title: string, subtitle: string): Promise<number> {
  const afterHeaderY = await drawLetterheadOnPdf(doc, 10, 8);

  doc.setTextColor(17, 19, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(title, 14, afterHeaderY + 2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(80, 88, 100);
  doc.text(subtitle, 14, afterHeaderY + 7);
  return afterHeaderY + 13;
}

export function exportRowsToExcel(filename: string, sheetName: string, rows: Record<string, unknown>[]) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export async function parseExcelFile(file: File): Promise<Record<string, unknown>[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) return [];
  const ws = wb.Sheets[firstSheet];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
}

export async function exportParticipantsPDF(event: EventRecord, participants: ParticipantRecord[]) {
  const doc = new jsPDF({ orientation: 'landscape' });
  const startY = await addPdfHeader(doc, 'Official Participant Database', `${event.name} · ${event.dateLabel || ''} · ${event.venue || ''}`);
  autoTable(doc, {
    startY,
    head: [['#', 'Full Name', 'Gender', 'Club / Camp', 'Category', 'Weight Class', 'Registration', 'Verification', 'Medical']],
    body: participants.map((p, i) => [
      i + 1,
      p.fullName,
      p.gender,
      p.clubName,
      p.category || '-',
      p.weightClass || '-',
      p.registrationStatus,
      p.verificationStatus,
      p.medicalStatus,
    ]),
    headStyles: { fillColor: [122, 17, 22] },
    styles: { fontSize: 8 },
  });
  doc.save(`${event.name.replace(/\s+/g, '_')}_Participants.pdf`);
}

export async function exportFightCardPDF(event: EventRecord, matches: MatchRecord[], resultsMode = false) {
  const doc = new jsPDF({ orientation: 'landscape' });
  const startY = await addPdfHeader(
    doc,
    resultsMode ? 'Official Match Results Sheet' : 'Official Fight Card',
    `${event.name} · ${event.dateLabel || ''} · ${event.venue || ''}`
  );
  autoTable(doc, {
    startY,
    head: resultsMode
      ? [['Bout', 'Category / Class', 'Red Corner', 'Blue Corner', 'Official', 'Winner', 'Decision', 'Approval']]
      : [['Bout', 'Session / Time', 'Category / Class', 'Red Corner (Club)', 'Blue Corner (Club)', 'Winner / Result', 'Official', 'Status']],
    body: matches.map((m) =>
      resultsMode
        ? [
            `#${m.matchNumber}`,
            `${m.category} · ${m.weightClass}`,
            `${m.redAthleteName || 'TBD'} (${m.redClub || '-'})`,
            `${m.blueAthleteName || 'TBD'} (${m.blueClub || '-'})`,
            m.assignedOfficial || '-',
            m.winner || '-',
            m.decisionType || m.officialResult || '-',
            m.resultApprovalStatus || 'Pending',
          ]
        : [
            `#${m.matchNumber}`,
            `${m.session || '-'} ${m.scheduleTime || ''}`.trim(),
            `${m.category}\n${m.weightClass}`,
            `${m.redAthleteName || 'TBD'} (${m.redClub || '-'})`,
            `${m.blueAthleteName || 'TBD'} (${m.blueClub || '-'})`,
            m.winner ? `${m.winner}${m.decisionType ? ` (${m.decisionType.split(' ')[0]})` : ''}` : '-',
            m.assignedOfficial || '-',
            m.status,
          ]
    ),
    headStyles: { fillColor: [122, 17, 22] },
    styles: { fontSize: 8 },
  });
  doc.save(`${event.name.replace(/\s+/g, '_')}_${resultsMode ? 'Results' : 'FightCard'}.pdf`);
}

export async function exportRundownPDF(event: EventRecord, items: RundownItemRecord[]) {
  const doc = new jsPDF({ orientation: 'portrait' });
  const startY = await addPdfHeader(doc, 'Official Event Rundown', `${event.name} · ${event.dateLabel || ''}`);
  autoTable(doc, {
    startY,
    head: [['Time', 'Activity', 'Location', 'Division', 'PIC', 'Status']],
    body: items.map((r) => [
      `${r.startTime} - ${r.endTime}`,
      r.activityName,
      r.location || '-',
      r.division || '-',
      r.picName || '-',
      r.status,
    ]),
    headStyles: { fillColor: [122, 17, 22] },
    styles: { fontSize: 8 },
  });
  doc.save(`${event.name.replace(/\s+/g, '_')}_Rundown.pdf`);
}

export async function exportCommitteePDF(event: EventRecord, members: CommitteeMemberRecord[]) {
  const doc = new jsPDF({ orientation: 'portrait' });
  const startY = await addPdfHeader(doc, 'Organizing Committee Structure', `${event.name} · ${event.organizer || 'Brawl Boxing Camp'}`);
  autoTable(doc, {
    startY,
    head: [['Full Name', 'Position', 'Division', 'Contact', 'Progress', 'Status']],
    body: members.map((m) => [
      m.fullName,
      m.position,
      m.division,
      m.phone || m.email || '-',
      `${m.taskProgress ?? 0}%`,
      m.workStatus,
    ]),
    headStyles: { fillColor: [122, 17, 22] },
    styles: { fontSize: 8 },
  });
  doc.save(`${event.name.replace(/\s+/g, '_')}_Committee.pdf`);
}

export async function exportMeetingMinutesPDF(event: EventRecord, meeting: TechnicalMeetingRecord) {
  const doc = new jsPDF({ orientation: 'portrait' });
  let y = (await addPdfHeader(doc, 'Technical Meeting Minutes', `${event.name} · ${meeting.meetingDate}`)) + 4;
  const sections = [
    ['Meeting Title', meeting.title],
    ['Date & Location', `${meeting.meetingDate} · ${meeting.location || 'TBA'}`],
    ['Chairperson', meeting.chairperson || '-'],
    ['Attendance', `${meeting.attendanceCount ?? 0} attendees\n${meeting.participantsList || ''}`],
    ['Agenda', meeting.agenda || '-'],
    ['Minutes', meeting.minutes || '-'],
    ['Official Decisions', meeting.decisions || '-'],
    ['Follow-up Tasks', meeting.followUpTasks || '-'],
  ];
  for (const [heading, content] of sections) {
    if (y > 265) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(122, 17, 22);
    doc.text(heading, 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(30, 35, 42);
    const lines = doc.splitTextToSize(content, 182);
    doc.text(lines, 14, y);
    y += lines.length * 4.5 + 6;
  }
  doc.save(`${meeting.title.replace(/\s+/g, '_')}_Minutes.pdf`);
}

export async function exportFinancePDF(
  event: EventRecord,
  budgets: BudgetItemRecord[],
  transactions: FinancialTransactionRecord[]
) {
  const doc = new jsPDF({ orientation: 'portrait' });
  const totalBudget = budgets.reduce((s, b) => s + Number(b.totalBudget || 0), 0);
  const totalIncome = transactions.filter((t) => t.type === 'Income').reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalExpense = transactions.filter((t) => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0);

  const startY = await addPdfHeader(
    doc,
    'Financial Realization Report',
    `${event.name} · Budget ${formatIDR(totalBudget)} · Income ${formatIDR(totalIncome)} · Expense ${formatIDR(totalExpense)}`
  );
  autoTable(doc, {
    startY,
    head: [['Date', 'Type', 'Category', 'Description', 'Method', 'Amount']],
    body: transactions.map((t) => [
      t.transactionDate,
      t.type,
      t.category,
      t.description,
      t.paymentMethod || '-',
      formatIDR(t.amount),
    ]),
    headStyles: { fillColor: [122, 17, 22] },
    styles: { fontSize: 8 },
  });
  doc.save(`${event.name.replace(/\s+/g, '_')}_Financial_Report.pdf`);
}

export async function exportFinalReportPDF(params: {
  event: EventRecord;
  draft: Partial<FinalReportDraftRecord>;
  participants: ParticipantRecord[];
  matches: MatchRecord[];
  sponsors: SponsorRecord[];
  budgets: BudgetItemRecord[];
  transactions: FinancialTransactionRecord[];
}) {
  const { event, draft, participants, matches, sponsors, budgets, transactions } = params;
  const doc = new jsPDF({ orientation: 'portrait' });
  const lpjStartY = await addPdfHeader(doc, 'Final Event Report (LPJ)', `${event.name} · ${event.edition || ''} · ${event.dateLabel || ''}`);

  const totalBudget = budgets.reduce((s, b) => s + Number(b.totalBudget || 0), 0);
  const totalIncome = transactions.filter((t) => t.type === 'Income').reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalExpense = transactions.filter((t) => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0);
  const clubs = new Set(participants.map((p) => p.clubName).filter(Boolean)).size;

  const blocks: [string, string][] = [
    [
      '1. Event Identity',
      `Event: ${event.name}\nDate: ${event.dateLabel || '-'}\nVenue: ${event.venue || '-'}\nOrganizer: ${event.organizer || 'Brawl Boxing Camp'}\nEvent Director: ${event.director || '-'}\nStatus: ${event.status}`,
    ],
    ['2. Event Background', draft.background || event.description || 'Not provided.'],
    ['3. Event Objectives', draft.objectives || 'Deliver a safe, well-organized, and transparent boxing championship.'],
    [
      '4. Participation & Match Realization',
      `Registered Athletes: ${participants.length} (Target: ${event.targetParticipants})\nConfirmed Athletes: ${participants.filter((p) => p.registrationStatus === 'Confirmed').length}\nParticipating Clubs: ${clubs}\nTotal Matches: ${matches.length} (Target: ${event.targetMatches})\nCompleted Matches: ${matches.filter((m) => m.status === 'Completed').length}\nTotal Sponsors: ${sponsors.length}`,
    ],
    ['5. Event Realization Notes', draft.realization || '-'],
    [
      '6. Financial Summary',
      `Total Planned Budget: ${formatIDR(totalBudget)}\nTotal Income: ${formatIDR(totalIncome)}\nTotal Expenses: ${formatIDR(totalExpense)}\nRemaining Balance: ${formatIDR(totalIncome - totalExpense)}`,
    ],
    ['7. Event Evaluation', draft.evaluation || '-'],
    ['8. Challenges & Solutions', draft.challengesSolutions || '-'],
    ['9. Conclusions', draft.conclusions || '-'],
    ['10. Recommendations', draft.recommendations || '-'],
  ];

  let y = lpjStartY + 2;
  for (const [heading, text] of blocks) {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(122, 17, 22);
    doc.text(heading, 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(25, 28, 34);
    const lines = doc.splitTextToSize(text, 182);
    doc.text(lines, 14, y);
    y += lines.length * 4.5 + 6;
  }

  if (y > 225) {
    doc.addPage();
    y = 30;
  } else {
    y += 10;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(122, 17, 22);
  doc.text('Official Sign-Off', 14, y);
  y += 12;

  const sigs = [
    ['Event Director', draft.eventDirectorName || event.director || '____________________'],
    ['Committee Chairman', draft.committeeChairmanName || '____________________'],
    ['Secretary', draft.secretaryName || '____________________'],
    ['Treasurer', draft.treasurerName || '____________________'],
  ];

  sigs.forEach(([role, name], idx) => {
    const x = idx % 2 === 0 ? 20 : 120;
    const rowY = y + Math.floor(idx / 2) * 32;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(80, 88, 100);
    doc.text(role, x, rowY);
    doc.line(x, rowY + 16, x + 65, rowY + 16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(17, 19, 23);
    doc.text(name, x, rowY + 21);
  });

  doc.save(`${event.name.replace(/\s+/g, '_')}_Final_Report_LPJ.pdf`);
}
