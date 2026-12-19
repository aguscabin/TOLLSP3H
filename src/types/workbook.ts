import type { Timestamp } from 'firebase/firestore';

export type SheetId =
  | 'dashboard'
  | 'form-pu'
  | 'database-pu'
  | 'log-harian'
  | 'rencana-mingguan'
  | 'evaluasi-mingguan';

export type SudahDihubungi = 'Belum' | 'Sudah';
export type Prioritas = 'Tinggi' | 'Sedang' | 'Rendah';

export type JenisAktivitas =
  | 'Mencari Prospek'
  | 'Menghubungi PU'
  | 'Kunjungan'
  | 'Verifikasi'
  | 'Edukasi'
  | 'Follow Up'
  | 'Pendampingan Dokumen';

export type HasilStatus =
  | 'Berminat'
  | 'Proses Dokumen'
  | 'Verval Selesai'
  | 'Menunggu Sidang Fatwa'
  | 'SH Terbit'
  | 'Perlu Follow Up'
  | 'Tidak Berminat';

export const JENIS_AKTIVITAS_OPTIONS: JenisAktivitas[] = [
  'Mencari Prospek',
  'Menghubungi PU',
  'Kunjungan',
  'Verifikasi',
  'Edukasi',
  'Follow Up',
  'Pendampingan Dokumen',
];

export const HASIL_STATUS_OPTIONS: HasilStatus[] = [
  'Berminat',
  'Proses Dokumen',
  'Verval Selesai',
  'Menunggu Sidang Fatwa',
  'SH Terbit',
  'Perlu Follow Up',
  'Tidak Berminat',
];

export const PRIORITAS_OPTIONS: Prioritas[] = ['Tinggi', 'Sedang', 'Rendah'];
export const SUDAH_DIHUBUNGI_OPTIONS: SudahDihubungi[] = ['Belum', 'Sudah'];

// Blueprint length limits synchronized verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  periode: 60,
  prinsipKerja: 300,
  namaP3hDefault: 120,
  nik: 32,
  namaKtp: 150,
  tanggalLahir: 30,
  alamatKtp: 400,
  kodePos: 20,
  email: 150,
  noWa: 40,
  alamatUsaha: 400,
  noNib: 50,
  noKbli: 50,
  mulaiUsaha: 50,
  namaUsaha: 180,
  daftarProduk: 2000,
  namaKontak: 150,
  areaWilayah: 150,
  potensiCatatan: 1000,
  tindakLanjut: 500,
  tanggal: 20,
  namaP3h: 120,
  aktivitas: 500,
  kendalaCatatan: 1000,
  rencanaTindakLanjut: 500,
  mingguLabel: 40,
  planPeriode: 80,
  targetAktivitasUtama: 500,
  fokusWilayahPu: 400,
  catatanEvaluasi: 1000,
  mingguTanggal: 100,
  evalField: 1500,
} as const;

export interface WorkbookSettings {
  id: string;
  ownerId: string;
  periode: string;
  targetShBulanan: number;
  prinsipKerja: string;
  namaP3hDefault: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PublicIntakeLink {
  id: string;
  ownerId: string;
  p3hDisplayName: string;
  defaultArea: string;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Prospect {
  id: string;
  ownerId: string;
  intakeToken?: string;
  nik: string;
  namaKtp: string;
  tanggalLahir: string;
  alamatKtp: string;
  kodePos: string;
  email: string;
  noWa: string;
  alamatUsaha: string;
  noNib: string;
  noKbli: string;
  mulaiUsaha: string;
  modalUsaha: number;
  namaUsaha: string;
  daftarProduk: string;
  namaKontak: string;
  areaWilayah: string;
  sudahDihubungi: SudahDihubungi;
  prioritas: Prioritas;
  potensiCatatan: string;
  tindakLanjut: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type ProspectInput = Omit<
  Prospect,
  'id' | 'ownerId' | 'intakeToken' | 'createdAt' | 'updatedAt'
>;

export interface PublicProspectSubmission {
  nik: string;
  namaKtp: string;
  tanggalLahir: string;
  alamatKtp: string;
  kodePos: string;
  email: string;
  noWa: string;
  alamatUsaha: string;
  noNib: string;
  noKbli: string;
  mulaiUsaha: string;
  modalUsaha: number;
  namaUsaha: string;
  daftarProduk: string;
}

export interface DailyLog {
  id: string;
  ownerId: string;
  tanggal: string;
  namaP3h: string;
  prospectId: string;
  namaUsahaPu: string;
  namaKontakPu: string;
  area: string;
  aktivitas: string;
  jenisAktivitas: JenisAktivitas;
  hasilStatus: HasilStatus;
  kendalaCatatan: string;
  shTerbit: number;
  rencanaTindakLanjut: string;
  mingguKe: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type DailyLogInput = Omit<DailyLog, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

export interface WeeklyPlan {
  id: string;
  ownerId: string;
  mingguKe: number;
  mingguLabel: string;
  periode: string;
  targetSh: number;
  realisasiShManual: number;
  targetAktivitasUtama: string;
  fokusWilayahPu: string;
  catatanEvaluasi: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type WeeklyPlanInput = Omit<WeeklyPlan, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

export interface WeeklyEvaluation {
  id: string;
  ownerId: string;
  mingguTanggal: string;
  apaYangBerhasil: string;
  apaYangBelumBerhasil: string;
  hambatanUtama: string;
  perbaikanSolusi: string;
  komitmenMingguDepan: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type WeeklyEvaluationInput = Omit<WeeklyEvaluation, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

export function clipString(value: string | undefined | null, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export function clampInt(value: number | string, min: number, max: number): number {
  const num = typeof value === 'number' ? value : Number(String(value).replace(/[^\d-]/g, ''));
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function clampNumber(value: number | string, min: number, max: number): number {
  const num = typeof value === 'number' ? value : Number(String(value).replace(/[^\d.-]/g, ''));
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, num));
}

export function deriveWeekNumberFromDate(dateStr: string): number {
  if (!dateStr) return 1;
  const parts = dateStr.split('-');
  const day = Number(parts[2]);
  if (!Number.isFinite(day) || day <= 0) return 1;
  if (day <= 7) return 1;
  if (day <= 14) return 2;
  if (day <= 21) return 3;
  return 4;
}

export function formatRupiah(amount: number): string {
  if (!Number.isFinite(amount) || amount === 0) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
