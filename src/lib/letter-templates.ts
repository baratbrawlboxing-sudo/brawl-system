import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  CommitteeMemberRecord,
  DocumentationItemRecord,
  DocumentItemRecord,
  EquipmentItemRecord,
  EventRecord,
  FinancialTransactionRecord,
  BudgetItemRecord,
  LegalDocumentRecord,
  MatchRecord,
  ParticipantRecord,
  RundownItemRecord,
  SponsorRecord,
  TechnicalMeetingRecord,
} from '../types/index.ts';
import { drawLetterheadOnPdf } from './letterhead.ts';
import {
  exportCommitteePDF,
  exportFightCardPDF,
  exportFinancePDF,
  exportMeetingMinutesPDF,
  exportParticipantsPDF,
  exportRundownPDF,
} from './exports.ts';

export interface DocumentExportBundle {
  participants: ParticipantRecord[];
  matches: MatchRecord[];
  rundown: RundownItemRecord[];
  committee: CommitteeMemberRecord[];
  meetings: TechnicalMeetingRecord[];
  equipment: EquipmentItemRecord[];
  sponsors: SponsorRecord[];
  budgets: BudgetItemRecord[];
  transactions: FinancialTransactionRecord[];
  documentation: DocumentationItemRecord[];
  legalDocs: LegalDocumentRecord[];
}

export interface LetterTemplate {
  id: string;
  code: string;
  title: string;
  recipientLabel: string;
  defaultRecipient: string;
  defaultSubject: string;
  buildBody: (ev: EventRecord, recipient: string, letterNo: string, cityDate: string) => string;
}

export const LETTER_TEMPLATES: LetterTemplate[] = [
  {
    id: 'izin_keramaian',
    code: '02',
    title: 'Surat Permohonan Izin Keramaian',
    recipientLabel: 'Tujuan Instansi / Kepolisian',
    defaultRecipient: 'Yth. Kepala Kepolisian Sektor Rancabungur\ndi Tempat',
    defaultSubject: 'Permohonan Izin Keramaian Kegiatan Kejuaraan Tinju',
    buildBody: (ev, _recipient, letterNo, _cityDate) =>
      `Dengan hormat,\n\nSehubungan dengan akan diselenggarakannya kegiatan olahraga resmi "${ev.name}" (${ev.edition || '2027'}) oleh ${ev.organizer || 'Brawl Boxing Camp'}, bersama ini kami mengajukan permohonan izin keramaian serta dukungan pengamanan untuk kelancaran acara tersebut.\n\nAdapun rincian pelaksanaan kegiatan adalah sebagai berikut:\n• Nama Kegiatan : ${ev.name}\n• Hari / Tanggal : ${ev.dateLabel || '12 – 13 September 2027'}\n• Waktu : 08.00 WIB s/d selesai\n• Lokasi Venue : ${ev.venue || 'Omera Land, Rancabungur'}\n• Target Peserta : ${ev.targetParticipants} Atlet & ${ev.targetMatches} Partai Resmi\n\nSebagai bahan pertimbangan, bersama surat ini kami lampirkan Proposal Kegiatan, Susunan Panitia, dan Surat Rekomendasi Pengcab Pertina.\n\nDemikian surat permohonan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.\n\nNomor Referensi: ${letterNo}`,
  },
  {
    id: 'undangan_klub',
    code: '03',
    title: 'Surat Undangan Klub / Sasana Tinju',
    recipientLabel: 'Nama Sasana / Pelatih Tujuan',
    defaultRecipient: 'Yth. Pimpinan / Pelatih Sasana Tinju\ndi Tempat',
    defaultSubject: 'Undangan Partisipasi Kejuaraan Tinju Resmi',
    buildBody: (ev, _recipient, letterNo, _cityDate) =>
      `Salam Olahraga!\n\nDalam rangka mempererat tali silaturahmi antar komunitas tinju serta menjaring bibit atlet berprestasi, kami dari ${ev.organizer || 'Brawl Boxing Camp'} mengundang sasana/klub yang Bapak/Ibu pimpin untuk berpartisipasi pada:\n\n• Nama Event : ${ev.name}\n• Tanggal : ${ev.dateLabel || '12 – 13 September 2027'}\n• Tempat : ${ev.venue || 'Omera Land, Rancabungur'}\n• Kategori : Schoolboys/Junior, Youth, Elite Men, Elite Women, Amateur Open\n• Target Partai : ${ev.targetMatches} Partai Resmi\n\nMohon setiap sasana mengirimkan daftar nama atlet, kategori kelas berat badan, serta surat keterangan sehat paling lambat H-5 sebelum pelaksanaan Technical Meeting.\n\nAtas partisipasi dan dukungan Bapak/Ibu dalam memajukan olahraga tinju, kami sampaikan terima kasih.\n\nNomor Referensi: ${letterNo}`,
  },
  {
    id: 'penawaran_sponsor',
    code: '12',
    title: 'Surat Penawaran Kerjasama & Sponsorship',
    recipientLabel: 'Nama Perusahaan / Brand',
    defaultRecipient: 'Yth. Pimpinan / Manajer Marketing\nPT / CV Mitra Sponsor\ndi Tempat',
    defaultSubject: 'Penawaran Kerjasama Sponsorship Event',
    buildBody: (ev, _recipient, letterNo, _cityDate) =>
      `Dengan hormat,\n\nOlahraga tinju saat ini berkembang pesat sebagai ajang pembinaan generasi muda dan hiburan olahraga yang memiliki daya tarik tinggi. Melalui "${ev.name}" yang diselenggarakan di ${ev.venue || 'Omera Land, Rancabungur'} pada ${ev.dateLabel || '12 – 13 September 2027'}, kami membuka peluang kerjasama strategis bagi brand Bapak/Ibu.\n\nKeuntungan Kemitraan Sponsorship:\n1. Penempatan logo pada backdrop panggung utama, ring apron, & LED screen.\n2. Eksposur digital melalui publikasi media sosial, reels, dan media partner.\n3. Hak pembukaan booth promosi serta ad-libs langsung oleh MC selama 2 hari.\n4. Dokumentasi foto & video resmi pasca-acara sebagai laporan pertanggungjawaban.\n\nBesar harapan kami dapat menjadwalkan pertemuan singkat untuk mempresentasikan paket Sponsorship (Title Sponsor, Gold, Silver, atau Equipment Partner) sesuai kebutuhan perusahaan.\n\nNomor Referensi: ${letterNo}`,
  },
  {
    id: 'rekomendasi_pertina',
    code: '02',
    title: 'Surat Permohonan Rekomendasi Pertina',
    recipientLabel: 'Pengurus Pertina Tujuan',
    defaultRecipient: 'Yth. Ketua Pengcab Pertina Kabupaten Bogor\ndi Tempat',
    defaultSubject: 'Permohonan Rekomendasi Teknis & Penugasan Wasit/Juri',
    buildBody: (ev, _recipient, letterNo, _cityDate) =>
      `Dengan hormat,\n\nDalam rangka menjaga standar sportivitas, keselamatan atlet, dan kualitas penjurian pada "${ev.name}" (${ev.dateLabel || '12 – 13 September 2027'} di ${ev.venue || 'Omera Land, Rancabungur'}), kami mohon kiranya Pengcab Pertina dapat menerbitkan Surat Rekomendasi Teknis serta menugaskan Wasit/Juri berlisensi resmi untuk memimpin jalannya ${ev.targetMatches} partai pertandingan.\n\nPanitia menjamin seluruh persyaratan keselamatan seperti ring standar, perlengkapan medis, ambulans standby, serta pemeriksaan kesehatan pra-tanding telah dipersiapkan sesuai regulasi yang berlaku.\n\nDemikian permohonan ini kami ajukan. Atas bimbingan dan dukungan Pengcab Pertina, kami ucapkan terima kasih.\n\nNomor Referensi: ${letterNo}`,
  },
  {
    id: 'sk_panitia',
    code: '07',
    title: 'Surat Keputusan (SK) Panitia Pelaksana',
    recipientLabel: 'Dasar / Keterangan SK',
    defaultRecipient: 'Menimbang: Kelancaran pelaksanaan kegiatan resmi\nMengingat: Program kerja tahunan Brawl Boxing Camp',
    defaultSubject: 'SURAT KEPUTUSAN SUSUNAN PANITIA PELAKSANA',
    buildBody: (ev, _recipient, letterNo, _cityDate) =>
      `MEMUTUSKAN:\n\nMenetapkan Susunan Panitia Pelaksana kegiatan "${ev.name}" yang diselenggarakan pada ${ev.dateLabel || '12 – 13 September 2027'} bertempat di ${ev.venue || 'Omera Land, Rancabungur'} dengan struktur inti:\n\n• Penanggung Jawab : H. Darmawan Putra\n• Event Director : ${ev.director || 'Ahmad Pratama'}\n• Event Coordinator : Reza Pahlevi\n• Sekretaris : Siti Aminah\n• Bendahara : Dewi Lestari\n• Divisi Kompetisi, Teknis, Perlengkapan, Medis, Keamanan, Humas, Sponsorship, Hospitality, Dokumentasi, dan Konsumsi sesuai daftar resmi Committee pada sistem.\n\nSurat keputusan ini berlaku sejak tanggal ditetapkan hingga selesainya pelaporan pertanggungjawaban (LPJ).\n\nNomor SK: ${letterNo}`,
  },
];

export async function exportLetterPDF(params: {
  title: string;
  organizer: string;
  letterNo: string;
  cityDate: string;
  subject: string;
  recipient: string;
  body: string;
  signerRole: string;
  signerName: string;
}): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  const marginX = 18;

  // Official uploaded Kop Surat (BRAWL BOXING CAMP)
  let y = await drawLetterheadOnPdf(doc, 10, 8);
  y += 2;

  doc.setTextColor(20, 22, 26);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Nomor   : ${params.letterNo}`, marginX, y);
  doc.text(params.cityDate, w - marginX, y, { align: 'right' });
  y += 6;
  doc.text(`Perihal : ${params.subject}`, marginX, y);
  y += 10;

  doc.setFont('helvetica', 'bold');
  const recLines = doc.splitTextToSize(params.recipient, 115);
  doc.text(recLines, marginX, y);
  y += recLines.length * 5 + 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const bodyLines = doc.splitTextToSize(params.body, w - marginX * 2);
  for (const line of bodyLines) {
    if (y > h - 55) {
      doc.addPage();
      y = await drawLetterheadOnPdf(doc, 10, 8);
      y += 4;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(20, 22, 26);
    }
    doc.text(line, marginX, y);
    y += 5.2;
  }

  y = Math.min(h - 46, y + 12);
  if (y > h - 46) {
    doc.addPage();
    y = 30;
  }

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Hormat kami,', w - 68, y);
  doc.text(params.signerRole, w - 68, y + 5);
  doc.setDrawColor(40, 44, 52);
  doc.setLineWidth(0.3);
  doc.line(w - 68, y + 23, w - marginX, y + 23);
  doc.setFont('helvetica', 'bold');
  doc.text(params.signerName, w - 68, y + 28);

  doc.save(`${params.title.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`);
}

function parseSavedMeta(notes?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!notes) return out;
  for (const line of notes.split('\n')) {
    const m = line.match(/^(Nomor|Perihal|Tujuan|Tanggal|Penandatangan)\s*:\s*(.+)$/i);
    if (m) out[m[1].toLowerCase()] = m[2].trim();
  }
  return out;
}

/**
 * Generates an official Kop-Surat PDF for ANY archived document in DocumentsView.
 * Uses real event data or matching letter template content when available.
 */
export async function exportDocumentRecordPDF(
  event: EventRecord,
  item: DocumentItemRecord,
  bundle: DocumentExportBundle
): Promise<void> {
  const titleLower = item.title.toLowerCase();

  // Direct rich live exports for data-backed categories
  if (item.categoryCode === '04' && bundle.participants.length > 0) {
    return exportParticipantsPDF(event, bundle.participants);
  }
  if (item.categoryCode === '05' && bundle.matches.length > 0) {
    return exportFightCardPDF(event, bundle.matches, false);
  }
  if (item.categoryCode === '06' && bundle.meetings.length > 0) {
    return exportMeetingMinutesPDF(event, bundle.meetings[0]);
  }
  if (item.categoryCode === '08' && bundle.rundown.length > 0) {
    return exportRundownPDF(event, bundle.rundown);
  }
  if (item.categoryCode === '11' && bundle.matches.length > 0) {
    return exportFightCardPDF(event, bundle.matches, true);
  }
  if (item.categoryCode === '13' && (bundle.budgets.length > 0 || bundle.transactions.length > 0)) {
    return exportFinancePDF(event, bundle.budgets, bundle.transactions);
  }

  // Match official letter templates by title or category code
  const matchedTemplate =
    LETTER_TEMPLATES.find((t) => titleLower.includes(t.title.toLowerCase())) ||
    (item.categoryCode === '02'
      ? titleLower.includes('pertina') || titleLower.includes('rekomendasi')
        ? LETTER_TEMPLATES.find((t) => t.id === 'rekomendasi_pertina')
        : LETTER_TEMPLATES.find((t) => t.id === 'izin_keramaian')
      : item.categoryCode === '03'
        ? LETTER_TEMPLATES.find((t) => t.id === 'undangan_klub')
        : item.categoryCode === '07'
          ? LETTER_TEMPLATES.find((t) => t.id === 'sk_panitia')
          : item.categoryCode === '12'
            ? LETTER_TEMPLATES.find((t) => t.id === 'penawaran_sponsor')
            : undefined);

  if (matchedTemplate) {
    const meta = parseSavedMeta(item.notes);
    const letterNo = meta.nomor || `${item.categoryCode}/BRAWL-PAN/VII/2027`;
    const cityDate = meta.tanggal || `Bogor, ${item.uploadedDate || '28 Juli 2027'}`;
    const subject = meta.perihal || matchedTemplate.defaultSubject;
    const recipient = meta.tujuan || matchedTemplate.defaultRecipient;
    const signerName = meta.penandatangan || event.director || item.uploadedBy || 'Event Director';
    return exportLetterPDF({
      title: item.title,
      organizer: event.organizer || 'Brawl Boxing Camp',
      letterNo,
      cityDate,
      subject,
      recipient,
      body: matchedTemplate.buildBody(event, recipient, letterNo, cityDate),
      signerRole: 'Event Director',
      signerName,
    });
  }

  // Official generic Kop-Surat PDF for Proposal, Checklist, SOP, Documentation Brief, LPJ, or custom documents
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const marginX = 16;
  let y = await drawLetterheadOnPdf(doc, 10, 8);
  y += 2;

  doc.setTextColor(122, 17, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`KATEGORI ${item.categoryCode} · ${item.categoryName.toUpperCase()}`, marginX, y);
  y += 7;

  doc.setTextColor(17, 19, 23);
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(item.title, w - marginX * 2);
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 6.5 + 3;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Informasi Dokumen', 'Keterangan']],
    body: [
      ['Nama Event', `${event.name} (${event.edition || '2027'})`],
      ['Tanggal & Lokasi', `${event.dateLabel || '-'} · ${event.venue || '-'}`],
      ['Folder / Jenis File', `${item.folder || 'General'} · ${item.fileType || 'PDF'}`],
      ['Nama File Arsip', item.fileName || '-'],
      ['Status Dokumen', item.status],
      ['Diunggah Oleh', `${item.uploadedBy || '-'} (${item.uploadedDate || '-'})`],
    ],
    headStyles: { fillColor: [122, 17, 22] },
    styles: { fontSize: 9 },
  });

  y = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || y + 50) + 10;

  if (item.notes?.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(122, 17, 22);
    doc.text('Isi / Catatan Dokumen', marginX, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 34, 42);
    const noteLines = doc.splitTextToSize(item.notes, w - marginX * 2);
    doc.text(noteLines, marginX, y);
    y += noteLines.length * 4.8 + 8;
  }

  // Attach live summary table when relevant to the document category
  if (item.categoryCode === '09' && bundle.equipment.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [['Perlengkapan', 'Kategori', 'Qty', 'Kondisi', 'Inspeksi']],
      body: bundle.equipment.map((eq) => [
        eq.equipmentName,
        eq.category,
        `${eq.quantityAvailable}/${eq.quantityRequired}`,
        eq.condition,
        eq.inspectionStatus,
      ]),
      headStyles: { fillColor: [122, 17, 22] },
      styles: { fontSize: 8 },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || y) + 10;
  } else if (item.categoryCode === '14' && bundle.documentation.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [['Judul Media', 'Kategori', 'Jenis', 'Tanggal']],
      body: bundle.documentation.map((m) => [m.title, m.category, m.mediaType, m.captureDate || '-']),
      headStyles: { fillColor: [122, 17, 22] },
      styles: { fontSize: 8 },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || y) + 10;
  } else if (item.categoryCode === '01') {
    if (event.description) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(122, 17, 22);
      doc.text('Ringkasan Proposal Kegiatan', marginX, y);
      y += 5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 34, 42);
      const descLines = doc.splitTextToSize(event.description, w - marginX * 2);
      doc.text(descLines, marginX, y);
      y += descLines.length * 4.8 + 8;
    }
    if (bundle.committee.length > 0 && y < 230) {
      return exportCommitteePDF(event, bundle.committee);
    }
  }

  // Official sign-off
  const signY = Math.min(252, Math.max(y + 8, 210));
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(25, 28, 34);
  doc.text(`Bogor, ${item.uploadedDate || new Date().toISOString().slice(0, 10)}`, w - 70, signY);
  doc.text('Event Director', w - 70, signY + 5);
  doc.line(w - 70, signY + 22, w - marginX, signY + 22);
  doc.setFont('helvetica', 'bold');
  doc.text(event.director || item.uploadedBy || 'Event Director', w - 70, signY + 27);

  doc.save(`${item.title.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`);
}

export async function exportLegalDocPDF(event: EventRecord, item: LegalDocumentRecord): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const marginX = 16;
  let y = await drawLetterheadOnPdf(doc, 10, 8);
  y += 2;

  doc.setTextColor(122, 17, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('DOKUMEN PERIZINAN & LEGALITAS RESMI', marginX, y);
  y += 7;

  doc.setTextColor(17, 19, 23);
  doc.setFontSize(15);
  doc.text(item.documentName, marginX, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Atribut Legalitas', 'Keterangan']],
    body: [
      ['Nama Event', event.name],
      ['Instansi Penerbit', item.issuingInstitution],
      ['Nomor Dokumen', item.documentNumber || '-'],
      ['Status Persetujuan', item.status],
      ['Tanggal Pengajuan', item.submissionDate || '-'],
      ['Tanggal Disetujui', item.approvalDate || '-'],
      ['Masa Berlaku Hingga', item.expirationDate || '-'],
      ['Penanggung Jawab', item.responsiblePerson || '-'],
      ['Lampiran File', item.attachmentName || '-'],
      ['Catatan', item.notes || '-'],
    ],
    headStyles: { fillColor: [122, 17, 22] },
    styles: { fontSize: 9.5 },
  });

  const endY = Math.min(252, ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 140) + 18);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Disiapkan oleh,', w - 68, endY);
  doc.text('Sekretariat Panitia Pelaksana', w - 68, endY + 5);
  doc.line(w - 68, endY + 22, w - marginX, endY + 22);
  doc.setFont('helvetica', 'bold');
  doc.text(item.responsiblePerson || event.director || 'Sekretaris', w - 68, endY + 27);

  doc.save(`${item.documentName.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`);
}
