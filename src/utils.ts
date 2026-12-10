import { APP_CONFIG, type LabRecord } from './config';

export interface AppState {
  currentStage: number;
  unlockedStage: number;
  completedStages: number[];
  points: number;
  stars: number;
  fontScale: number;
  audioEnabled: boolean;
  identitas: {
    nama: string;
    kelas: string;
    absen: string;
    tanggal: string;
  };
  misi1: {
    pertanyaanSiswa: string;
    prediksiArah: string;
    hipotesis: string;
  };
  misi2: {
    activeTab: number;
    matching: Record<string, string>;
    matchingChecked: boolean;
    quizAnswers: Record<string, number>;
    quizHintsUsed: Record<string, number>;
    quizChecked: boolean;
  };
  misi3: {
    aktivitas: number;
    massa: number;
    ketinggian: number;
    waktu: number;
    records: LabRecord[];
    varBebas: string;
    varTerikat: string;
    varKontrol: string;
    catatanLab: string;
  };
  misi4: {
    cekHitungEm: string;
    cekHitungChecked: boolean;
    interpretasi: string;
  };
  misi5: {
    alatDipilih: 'bidang_miring' | 'katrol_majemuk' | 'tuas' | 'katrol_tetap';
    panjangPapan: number;
    jumlahKatrol: number;
    lenganKuasa: number;
    energiTerbarukan: 'mikrohidro' | 'surya' | 'biomassa';
    alasanDesain: string;
    prediksiHasil: string;
  };
  misi6: {
    kesimpulanHipotesis: string;
    kaitanHarian: string;
    pemahamanDiri: string;
    refleksi: string;
  };
  misi7: {
    answers: Record<string, number>;
    hintsUsed: Record<string, number>;
    submitted: boolean;
    score: number;
  };
}

export function fmtNum(n: number, dec = 1): string {
  return Number(n).toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: dec,
  });
}

export function getTodayIndo(): string {
  try {
    return new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function getMechanicLevel(state: AppState): string {
  const count = state.completedStages.length;
  if (count >= 8 && state.misi7.score >= 80) return 'Ahli Mekanik Utama Jember';
  if (count >= 6) return 'Ahli Mekanik Terampil';
  if (count >= 3) return 'Mekanik Muda Bengkel';
  return 'Magang Bengkel Sains';
}
