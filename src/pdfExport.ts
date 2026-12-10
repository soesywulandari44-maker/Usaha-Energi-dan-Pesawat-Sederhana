import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { APP_CONFIG } from './config';
import { fmtNum, getMechanicLevel, getTodayIndo, type AppState } from './utils';

function cleanPdfText(str: string): string {
  return String(str || '-')
    .replace(/[^\x20-\x7E\u00C0-\u024F\n]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function exportLkpdPdf(state: AppState, chartCanvas: HTMLCanvasElement | null): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentW = pageW - margin * 2;
  let y = 16;

  function ensureSpace(needed: number) {
    if (y + needed > pageH - 16) {
      doc.addPage();
      y = 16;
    }
  }

  function addHeading(text: string) {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(2, 132, 199);
    doc.text(cleanPdfText(text), margin, y);
    y += 2;
    doc.setDrawColor(216, 225, 238);
    doc.line(margin, y, pageW - margin, y);
    y += 6;
  }

  function addQA(label: string, answer: string) {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(cleanPdfText(label), margin, y);
    y += 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(cleanPdfText(answer || '-'), contentW) as string[];
    lines.forEach((line) => {
      ensureSpace(5);
      doc.text(line, margin, y);
      y += 4.5;
    });
    y += 2.5;
  }

  // Header Banner
  doc.setFillColor(2, 132, 199);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('LEMBAR KERJA PESERTA DIDIK (LKPD) DIGITAL', margin, 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${cleanPdfText(APP_CONFIG.sekolah)} - ${cleanPdfText(APP_CONFIG.topik)}`, margin, 18);
  doc.setFontSize(8.5);
  doc.text(`Dicetak pada: ${cleanPdfText(getTodayIndo())}`, margin, 24);
  y = 36;

  addHeading('Identitas Siswa & Tujuan Pembelajaran');
  addQA(
    'Identitas',
    `Nama: ${state.identitas.nama} | Kelas: ${state.identitas.kelas} | Absen: ${state.identitas.absen} | Tanggal: ${state.identitas.tanggal}`,
  );
  addQA('Tujuan Pembelajaran', APP_CONFIG.tujuanPembelajaran.join(' '));

  addHeading('Misi 1 - Temukan Masalah');
  addQA('Pertanyaan Penyelidikan Siswa', state.misi1.pertanyaanSiswa);
  addQA('Prediksi Awal Perubahan Energi', state.misi1.prediksiArah);
  addQA('Hipotesis Awal', state.misi1.hipotesis);

  addHeading('Misi 2 - Pelajari Konsep');
  const matchSummary = APP_CONFIG.misi2Matching
    .map((m, i) => `${i + 1}. ${state.misi2.matching[m.id] || '-'}`)
    .join('; ');
  addQA('Hasil Pasangkan Konsep', matchSummary);
  const q2Right = APP_CONFIG.misi2Quiz.filter(
    (q) => state.misi2.quizAnswers[q.id] === q.correctIndex,
  ).length;
  addQA('Mini-Kuis Konsep', `Benar ${q2Right} dari ${APP_CONFIG.misi2Quiz.length} soal.`);

  addHeading('Misi 3 - Lab Maya (Data Simulasi)');
  addQA(
    'Variabel Percobaan',
    `Bebas: ${state.misi3.varBebas} | Terikat: ${state.misi3.varTerikat} | Kontrol: ${state.misi3.varKontrol}`,
  );
  addQA('Catatan Pengamatan', state.misi3.catatanLab);

  ensureSpace(26);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['No', 'Aktivitas (v)', 'Massa', 'Tinggi', 'Waktu', 'Ep (J)', 'Ek (J)', 'Em/W (J)', 'Daya (W)']],
    body: state.misi3.records.map((r, i) => [
      String(i + 1),
      `${fmtNum(r.aktivitas, 1)} m/s`,
      `${r.massa} kg`,
      `${r.ketinggian} m`,
      `${r.waktu} s`,
      `${fmtNum(r.ep, 0)}`,
      `${fmtNum(r.ek, 0)}`,
      `${fmtNum(r.em, 0)}`,
      `${fmtNum(r.daya, 1)}`,
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [2, 132, 199] },
  });
  const docWithAutoTable = doc as jsPDF & { lastAutoTable?: { finalY: number } };
  y = (docWithAutoTable.lastAutoTable?.finalY ?? y + 20) + 6;

  addHeading('Misi 4 - Olah Data & Grafik (Data Simulasi)');
  if (chartCanvas) {
    const imgData = chartCanvas.toDataURL('image/png');
    const imgW = contentW;
    const imgH = (320 / 760) * imgW;
    ensureSpace(imgH + 6);
    doc.addImage(imgData, 'PNG', margin, y, imgW, imgH);
    y += imgH + 6;
  }
  addQA('Interpretasi Pola Data', state.misi4.interpretasi);

  addHeading('Misi 5 - Rancang Solusi Rekayasa');
  const alatMap: Record<string, string> = {
    bidang_miring: `Bidang Miring (panjang ${state.misi5.panjangPapan} m)`,
    katrol_majemuk: `Katrol Majemuk (${state.misi5.jumlahKatrol} tali)`,
    tuas: `Pengungkit/Tuas (lengan kuasa ${state.misi5.lenganKuasa} m)`,
    katrol_tetap: 'Katrol Tetap Tunggal',
  };
  addQA(
    'Rancangan Alat & Energi Terbarukan',
    `Pesawat Sederhana: ${alatMap[state.misi5.alatDipilih]} | Energi Terbarukan: ${state.misi5.energiTerbarukan}`,
  );
  addQA('Alasan Ilmiah Rancangan', state.misi5.alasanDesain);
  addQA('Prediksi Hasil Penerapan', state.misi5.prediksiHasil);

  addHeading('Misi 6 - Simpulan & Refleksi');
  addQA('Kesimpulan Terhadap Hipotesis', state.misi6.kesimpulanHipotesis);
  addQA('Penerapan Kehidupan Sehari-hari', state.misi6.kaitanHarian);
  addQA('Refleksi Diri', state.misi6.refleksi);

  addHeading('Misi 7 & Pencapaian Akhir');
  const unlockedNames = APP_CONFIG.badges
    .filter((b) => state.completedStages.includes(b.id))
    .map((b) => b.name)
    .join(', ');
  addQA(
    'Skor Evaluasi & Level',
    `Skor Evaluasi: ${state.misi7.score}/100 | Total Poin: ${state.points} | Level: ${getMechanicLevel(state)}`,
  );
  addQA('Lencana Terbuka', unlockedNames || '-');

  const safeNama = (state.identitas.nama || 'Siswa').trim().replace(/[^a-zA-Z0-9]+/g, '_');
  doc.save(`LKPD_Usaha_Energi_Pesawat_Sederhana_${safeNama}.pdf`);
}
