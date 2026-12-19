import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  clampInt,
  clampNumber,
  clipString,
  FIELD_LIMITS,
  type DailyLog,
  type DailyLogInput,
  type Prospect,
  type ProspectInput,
  type PublicIntakeLink,
  type PublicProspectSubmission,
  type WeeklyEvaluation,
  type WeeklyEvaluationInput,
  type WeeklyPlan,
  type WeeklyPlanInput,
  type WorkbookSettings,
} from '../types/workbook';

export const DEFAULT_SETTINGS: Omit<WorkbookSettings, 'id' | 'ownerId'> = {
  periode: 'December 2026',
  targetShBulanan: 60,
  prinsipKerja: 'Ukur aktivitas rutin; evaluasi dan perbaiki.',
  namaP3hDefault: '',
};

export const DEFAULT_WEEKLY_ACTIVITY =
  'Prospek, komunikasi, kunjungan, verifikasi, follow up';

export function buildDefaultWeeklyPlans(ownerId: string, targetShBulanan = 60): WeeklyPlan[] {
  const perWeek = Math.max(0, Math.round(targetShBulanan / 4));
  return [1, 2, 3, 4].map((num) => ({
    id: `${ownerId}_minggu_${num}`,
    ownerId,
    mingguKe: num,
    mingguLabel: `Minggu ${num}`,
    periode: '',
    targetSh: perWeek,
    realisasiShManual: 0,
    targetAktivitasUtama: DEFAULT_WEEKLY_ACTIVITY,
    fokusWilayahPu: '',
    catatanEvaluasi: '',
  }));
}

function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

// ============================================================================
// Workbook Settings
// ============================================================================

function reportSubscriptionError(
  err: unknown,
  operationType: OperationType,
  path: string,
  onError?: (err: unknown) => void,
) {
  try {
    handleFirestoreError(err, operationType, path);
  } catch (formatted) {
    if (onError) {
      onError(formatted);
    } else {
      throw formatted;
    }
  }
}

export function subscribeSettings(
  uid: string,
  onData: (settings: WorkbookSettings) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = `workbookSettings/${uid}`;
  const ref = doc(db, 'workbookSettings', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onData({ id: snap.id, ...(snap.data() as Omit<WorkbookSettings, 'id'>) });
      } else {
        onData({ id: uid, ownerId: uid, ...DEFAULT_SETTINGS });
      }
    },
    (err) => {
      reportSubscriptionError(err, OperationType.GET, path, onError);
    },
  );
}

export async function saveWorkbookSettings(
  uid: string,
  input: {
    periode: string;
    targetShBulanan: number;
    prinsipKerja: string;
    namaP3hDefault: string;
  },
): Promise<void> {
  const path = `workbookSettings/${uid}`;
  const ref = doc(db, 'workbookSettings', uid);
  const sanitized = {
    periode: clipString(input.periode, FIELD_LIMITS.periode) || 'December 2026',
    targetShBulanan: clampInt(input.targetShBulanan, 0, 100000),
    prinsipKerja: clipString(input.prinsipKerja, FIELD_LIMITS.prinsipKerja),
    namaP3hDefault: clipString(input.namaP3hDefault, FIELD_LIMITS.namaP3hDefault),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ============================================================================
// Prospects (Database & Prospek Pelaku Usaha)
// ============================================================================

export function subscribeProspects(
  uid: string,
  onData: (items: Prospect[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'prospects';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(250),
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: Prospect[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Prospect, 'id'>) }))
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return tb - ta;
        });
      onData(rows);
    },
    (err) => {
      reportSubscriptionError(err, OperationType.LIST, path, onError);
    },
  );
}

function sanitizeProspectInput(input: ProspectInput) {
  return {
    nik: clipString(input.nik, FIELD_LIMITS.nik),
    namaKtp: clipString(input.namaKtp, FIELD_LIMITS.namaKtp),
    tanggalLahir: clipString(input.tanggalLahir, FIELD_LIMITS.tanggalLahir),
    alamatKtp: clipString(input.alamatKtp, FIELD_LIMITS.alamatKtp),
    kodePos: clipString(input.kodePos, FIELD_LIMITS.kodePos),
    email: clipString(input.email, FIELD_LIMITS.email),
    noWa: clipString(input.noWa, FIELD_LIMITS.noWa),
    alamatUsaha: clipString(input.alamatUsaha, FIELD_LIMITS.alamatUsaha),
    noNib: clipString(input.noNib, FIELD_LIMITS.noNib),
    noKbli: clipString(input.noKbli, FIELD_LIMITS.noKbli),
    mulaiUsaha: clipString(input.mulaiUsaha, FIELD_LIMITS.mulaiUsaha),
    modalUsaha: clampNumber(input.modalUsaha, 0, 1000000000000),
    namaUsaha: clipString(input.namaUsaha, FIELD_LIMITS.namaUsaha),
    daftarProduk: clipString(input.daftarProduk, FIELD_LIMITS.daftarProduk),
    namaKontak: clipString(input.namaKontak, FIELD_LIMITS.namaKontak),
    areaWilayah: clipString(input.areaWilayah, FIELD_LIMITS.areaWilayah),
    sudahDihubungi: input.sudahDihubungi === 'Sudah' ? 'Sudah' : 'Belum',
    prioritas:
      input.prioritas === 'Tinggi' || input.prioritas === 'Rendah'
        ? input.prioritas
        : 'Sedang',
    potensiCatatan: clipString(input.potensiCatatan, FIELD_LIMITS.potensiCatatan),
    tindakLanjut: clipString(input.tindakLanjut, FIELD_LIMITS.tindakLanjut),
  } as const;
}

export async function createProspect(uid: string, input: ProspectInput): Promise<string> {
  const id = generateSafeId('pu');
  const path = `prospects/${id}`;
  const sanitized = sanitizeProspectInput(input);
  try {
    await setDoc(doc(db, 'prospects', id), {
      ownerId: uid,
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateProspect(
  id: string,
  input: ProspectInput,
): Promise<void> {
  const path = `prospects/${id}`;
  const sanitized = sanitizeProspectInput(input);
  try {
    await updateDoc(doc(db, 'prospects', id), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function quickUpdateProspectStatus(
  id: string,
  patch: Partial<Pick<Prospect, 'sudahDihubungi' | 'prioritas' | 'tindakLanjut'>>,
): Promise<void> {
  const path = `prospects/${id}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.sudahDihubungi !== undefined) payload.sudahDihubungi = patch.sudahDihubungi;
  if (patch.prioritas !== undefined) payload.prioritas = patch.prioritas;
  if (patch.tindakLanjut !== undefined) {
    payload.tindakLanjut = clipString(patch.tindakLanjut, FIELD_LIMITS.tindakLanjut);
  }
  try {
    await updateDoc(doc(db, 'prospects', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteProspect(id: string): Promise<void> {
  const path = `prospects/${id}`;
  try {
    await deleteDoc(doc(db, 'prospects', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// Daily Logs (Log Aktivitas Harian P3H)
// ============================================================================

export function subscribeDailyLogs(
  uid: string,
  onData: (items: DailyLog[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'dailyLogs';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(300),
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: DailyLog[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<DailyLog, 'id'>) }))
        .sort((a, b) => {
          if (a.tanggal !== b.tanggal) return b.tanggal.localeCompare(a.tanggal);
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return tb - ta;
        });
      onData(rows);
    },
    (err) => {
      reportSubscriptionError(err, OperationType.LIST, path, onError);
    },
  );
}

function sanitizeDailyLogInput(input: DailyLogInput) {
  return {
    tanggal: clipString(input.tanggal, FIELD_LIMITS.tanggal),
    namaP3h: clipString(input.namaP3h, FIELD_LIMITS.namaP3h),
    prospectId: clipString(input.prospectId, 128),
    namaUsahaPu: clipString(input.namaUsahaPu, FIELD_LIMITS.namaUsaha),
    namaKontakPu: clipString(input.namaKontakPu, FIELD_LIMITS.namaKontak),
    area: clipString(input.area, FIELD_LIMITS.areaWilayah),
    aktivitas: clipString(input.aktivitas, FIELD_LIMITS.aktivitas),
    jenisAktivitas: input.jenisAktivitas,
    hasilStatus: input.hasilStatus,
    kendalaCatatan: clipString(input.kendalaCatatan, FIELD_LIMITS.kendalaCatatan),
    shTerbit: clampInt(input.shTerbit, 0, 1000),
    rencanaTindakLanjut: clipString(input.rencanaTindakLanjut, FIELD_LIMITS.rencanaTindakLanjut),
    mingguKe: clampInt(input.mingguKe, 1, 5),
  };
}

export async function createDailyLog(uid: string, input: DailyLogInput): Promise<string> {
  const id = generateSafeId('log');
  const path = `dailyLogs/${id}`;
  const sanitized = sanitizeDailyLogInput(input);
  try {
    await setDoc(doc(db, 'dailyLogs', id), {
      ownerId: uid,
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateDailyLog(id: string, input: DailyLogInput): Promise<void> {
  const path = `dailyLogs/${id}`;
  const sanitized = sanitizeDailyLogInput(input);
  try {
    await updateDoc(doc(db, 'dailyLogs', id), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteDailyLog(id: string): Promise<void> {
  const path = `dailyLogs/${id}`;
  try {
    await deleteDoc(doc(db, 'dailyLogs', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// Weekly Plans (Rencana Mingguan P3H)
// ============================================================================

export function subscribeWeeklyPlans(
  uid: string,
  onData: (items: WeeklyPlan[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'weeklyPlans';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(20),
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: WeeklyPlan[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<WeeklyPlan, 'id'>) }))
        .sort((a, b) => a.mingguKe - b.mingguKe);
      onData(rows);
    },
    (err) => {
      reportSubscriptionError(err, OperationType.LIST, path, onError);
    },
  );
}

export async function upsertWeeklyPlan(
  uid: string,
  planId: string,
  input: WeeklyPlanInput,
): Promise<void> {
  const path = `weeklyPlans/${planId}`;
  const ref = doc(db, 'weeklyPlans', planId);
  const sanitized = {
    mingguKe: clampInt(input.mingguKe, 1, 5),
    mingguLabel: clipString(input.mingguLabel, FIELD_LIMITS.mingguLabel) || `Minggu ${input.mingguKe}`,
    periode: clipString(input.periode, FIELD_LIMITS.planPeriode),
    targetSh: clampInt(input.targetSh, 0, 10000),
    realisasiShManual: clampInt(input.realisasiShManual, 0, 10000),
    targetAktivitasUtama: clipString(input.targetAktivitasUtama, FIELD_LIMITS.targetAktivitasUtama),
    fokusWilayahPu: clipString(input.fokusWilayahPu, FIELD_LIMITS.fokusWilayahPu),
    catatanEvaluasi: clipString(input.catatanEvaluasi, FIELD_LIMITS.catatanEvaluasi),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function distributeTargetAcrossWeeks(
  uid: string,
  currentPlans: WeeklyPlan[],
  targetShBulanan: number,
): Promise<void> {
  const count = Math.max(1, currentPlans.length);
  const base = Math.floor(targetShBulanan / count);
  const remainder = targetShBulanan % count;

  try {
    for (let i = 0; i < currentPlans.length; i++) {
      const plan = currentPlans[i];
      const newTarget = base + (i < remainder ? 1 : 0);
      await upsertWeeklyPlan(uid, plan.id, {
        mingguKe: plan.mingguKe,
        mingguLabel: plan.mingguLabel,
        periode: plan.periode,
        targetSh: newTarget,
        realisasiShManual: plan.realisasiShManual,
        targetAktivitasUtama: plan.targetAktivitasUtama,
        fokusWilayahPu: plan.fokusWilayahPu,
        catatanEvaluasi: plan.catatanEvaluasi,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'weeklyPlans');
  }
}

// ============================================================================
// Weekly Evaluations (Evaluasi Mingguan P3H)
// ============================================================================

export function subscribeWeeklyEvaluations(
  uid: string,
  onData: (items: WeeklyEvaluation[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'weeklyEvaluations';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: WeeklyEvaluation[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<WeeklyEvaluation, 'id'>) }))
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return tb - ta;
        });
      onData(rows);
    },
    (err) => {
      reportSubscriptionError(err, OperationType.LIST, path, onError);
    },
  );
}

function sanitizeEvaluationInput(input: WeeklyEvaluationInput) {
  return {
    mingguTanggal: clipString(input.mingguTanggal, FIELD_LIMITS.mingguTanggal),
    apaYangBerhasil: clipString(input.apaYangBerhasil, FIELD_LIMITS.evalField),
    apaYangBelumBerhasil: clipString(input.apaYangBelumBerhasil, FIELD_LIMITS.evalField),
    hambatanUtama: clipString(input.hambatanUtama, FIELD_LIMITS.evalField),
    perbaikanSolusi: clipString(input.perbaikanSolusi, FIELD_LIMITS.evalField),
    komitmenMingguDepan: clipString(input.komitmenMingguDepan, FIELD_LIMITS.evalField),
  };
}

export async function createWeeklyEvaluation(
  uid: string,
  input: WeeklyEvaluationInput,
): Promise<string> {
  const id = generateSafeId('eval');
  const path = `weeklyEvaluations/${id}`;
  const sanitized = sanitizeEvaluationInput(input);
  try {
    await setDoc(doc(db, 'weeklyEvaluations', id), {
      ownerId: uid,
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateWeeklyEvaluation(
  id: string,
  input: WeeklyEvaluationInput,
): Promise<void> {
  const path = `weeklyEvaluations/${id}`;
  const sanitized = sanitizeEvaluationInput(input);
  try {
    await updateDoc(doc(db, 'weeklyEvaluations', id), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteWeeklyEvaluation(id: string): Promise<void> {
  const path = `weeklyEvaluations/${id}`;
  try {
    await deleteDoc(doc(db, 'weeklyEvaluations', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// User-triggered Demo Data Seeder (<= 8 docs total, never auto-run on mount)
// ============================================================================

export async function seedSampleWorkbookData(uid: string, userName: string): Promise<void> {
  const p3hName = clipString(userName || 'Pendamping P3H', FIELD_LIMITS.namaP3h);
  const pu1Id = generateSafeId('pu_sample');
  const pu2Id = generateSafeId('pu_sample');
  const pu3Id = generateSafeId('pu_sample');

  try {
    // Batch 1: Create prospects first (so dailyLogs prospectId references satisfy exists() rule)
    const batch1 = writeBatch(db);
    batch1.set(doc(db, 'prospects', pu1Id), {
      ownerId: uid,
      nik: '3273011205880004',
      namaKtp: 'Siti Aminah',
      tanggalLahir: '1988-05-12',
      alamatKtp: 'Jl. Cihampelas No. 42, Bandung',
      kodePos: '40131',
      email: 'sitiaminah.kue@example.com',
      noWa: '081223456789',
      alamatUsaha: 'Jl. Cihampelas No. 42, Kec. Coblong, Bandung',
      noNib: '1209230045123',
      noKbli: '10710',
      mulaiUsaha: 'Maret 2021',
      modalUsaha: 25000000,
      namaUsaha: 'Dapur Kue Barokah',
      daftarProduk: 'Bolu Pisang Kukus; Brownies Panggang; Nastar Wisman; Kastengel Keju',
      namaKontak: 'Siti Aminah',
      areaWilayah: 'Kec. Coblong - Bandung',
      sudahDihubungi: 'Sudah',
      prioritas: 'Tinggi',
      potensiCatatan: 'NIB aktif, bahan baku jelas bersertifikat halal, siap verval lapangan.',
      tindakLanjut: 'Jadwalkan foto proses produksi & unggah SIHALAL.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch1.set(doc(db, 'prospects', pu2Id), {
      ownerId: uid,
      nik: '3273052108820002',
      namaKtp: 'Hendra Wijaya',
      tanggalLahir: '1982-08-21',
      alamatKtp: 'Jl. Antapani Lama No. 18, Bandung',
      kodePos: '40291',
      email: 'hendra.kopi@example.com',
      noWa: '081398765432',
      alamatUsaha: 'Ruko Antapani Blok B3, Bandung',
      noNib: '0504240088910',
      noKbli: '10761',
      mulaiUsaha: 'Januari 2023',
      modalUsaha: 45000000,
      namaUsaha: 'Kopi Sangrai Nusantara',
      daftarProduk: 'Kopi Arabika Bubuk 250g; Kopi Robusta Bubuk 250g; Kopi Susu Botol',
      namaKontak: 'Rina (Admin)',
      areaWilayah: 'Kec. Antapani - Bandung',
      sudahDihubungi: 'Sudah',
      prioritas: 'Tinggi',
      potensiCatatan: 'Sudah punya NIB, perlu pelengkapan daftar bahan pemanis cair.',
      tindakLanjut: 'Kunjungan verifikasi minggu ke-2.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch1.set(doc(db, 'prospects', pu3Id), {
      ownerId: uid,
      nik: '3273100403950007',
      namaKtp: 'Dewi Lestari',
      tanggalLahir: '1995-03-04',
      alamatKtp: 'Jl. Buah Batu No. 115, Bandung',
      kodePos: '40265',
      email: 'dewi.keripik@example.com',
      noWa: '085612349876',
      alamatUsaha: 'Jl. Buah Batu No. 115, Kec. Lengkong, Bandung',
      noNib: '',
      noKbli: '10794',
      mulaiUsaha: 'Juli 2024',
      modalUsaha: 12000000,
      namaUsaha: 'Keripik Tempe Renyah Bu Dewi',
      daftarProduk: 'Keripik Tempe Original; Keripik Tempe Daun Jeruk; Keripik Singkong Balado',
      namaKontak: 'Dewi Lestari',
      areaWilayah: 'Kec. Lengkong - Bandung',
      sudahDihubungi: 'Belum',
      prioritas: 'Sedang',
      potensiCatatan: 'Belum memiliki NIB, perlu dibantu pendaftaran OSS terlebih dahulu.',
      tindakLanjut: 'Hubungi via WhatsApp untuk edukasi alur NIB + Self-Declare.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch1.commit();

    // Batch 2: Daily Logs + 1 Weekly Evaluation (4 docs)
    const batch2 = writeBatch(db);
    batch2.set(doc(db, 'dailyLogs', generateSafeId('log_sample')), {
      ownerId: uid,
      tanggal: '2026-12-03',
      namaP3h: p3hName,
      prospectId: pu1Id,
      namaUsahaPu: 'Dapur Kue Barokah',
      namaKontakPu: 'Siti Aminah (081223456789)',
      area: 'Kec. Coblong - Bandung',
      aktivitas: 'Kunjungan lapangan verifikasi bahan baku, foto dapur produksi, dan input SIHALAL',
      jenisAktivitas: 'Kunjungan',
      hasilStatus: 'SH Terbit',
      kendalaCatatan: 'Semua dokumen lengkap, sertifikat halal telah terbit.',
      shTerbit: 1,
      rencanaTindakLanjut: 'Serahkan file SH dan minta rekomendasi sesama UMKM sekitar.',
      mingguKe: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch2.set(doc(db, 'dailyLogs', generateSafeId('log_sample')), {
      ownerId: uid,
      tanggal: '2026-12-06',
      namaP3h: p3hName,
      prospectId: pu2Id,
      namaUsahaPu: 'Kopi Sangrai Nusantara',
      namaKontakPu: 'Rina (081398765432)',
      area: 'Kec. Antapani - Bandung',
      aktivitas: 'Kunjungan edukasi alur Self-Declare & pengecekan label bahan baku',
      jenisAktivitas: 'Kunjungan',
      hasilStatus: 'Proses Dokumen',
      kendalaCatatan: 'Menunggu foto kemasan sirup gula aren berlogo halal.',
      shTerbit: 0,
      rencanaTindakLanjut: 'Follow up pengiriman foto bahan baku pada Senin.',
      mingguKe: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch2.set(doc(db, 'dailyLogs', generateSafeId('log_sample')), {
      ownerId: uid,
      tanggal: '2026-12-09',
      namaP3h: p3hName,
      prospectId: pu3Id,
      namaUsahaPu: 'Keripik Tempe Renyah Bu Dewi',
      namaKontakPu: 'Dewi Lestari (085612349876)',
      area: 'Kec. Lengkong - Bandung',
      aktivitas: 'Pendataan awal prospek UMKM sentra kuliner Buah Batu',
      jenisAktivitas: 'Mencari Prospek',
      hasilStatus: 'Berminat',
      kendalaCatatan: 'Belum memiliki akun OSS/NIB.',
      shTerbit: 0,
      rencanaTindakLanjut: 'Jadwalkan pendampingan pembuatan NIB.',
      mingguKe: 2,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch2.set(doc(db, 'weeklyEvaluations', generateSafeId('eval_sample')), {
      ownerId: uid,
      mingguTanggal: 'Minggu 1 (01 - 07 Des 2026)',
      apaYangBerhasil: 'Berhasil mendata 3 UMKM potensial, 2 kunjungan terlaksana, dan 1 SH terbit tepat waktu.',
      apaYangBelumBerhasil: 'Target mingguan 15 SH masih tertinggal karena sebagian calon PU belum memiliki NIB.',
      hambatanUtama: 'Banyak pelaku usaha mikro belum menyiapkan akun OSS dan daftar bahan kemasan.',
      perbaikanSolusi: 'Siapkan checklist foto bahan & pendampingan NIB kolektif per kelurahan/paguyuban.',
      komitmenMingguDepan: 'Kunjungi minimal 10 UMKM di sentra kuliner Coblong & Antapani dan selesaikan verval 5 PU.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch2.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'workbook_seed');
  }
}

// ============================================================================
// CSV / Excel Export Utilities
// ============================================================================

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(filename: string, headers: string[], rows: unknown[][]): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ============================================================================
// Shareable Public Intake Links & Calon PU Self-Submission (Point 1 & 2)
// ============================================================================

const PUBLIC_INTAKE_NOTE = 'Diisi mandiri oleh Calon PU melalui link formulir.';
const PUBLIC_INTAKE_FOLLOWUP = 'Verifikasi kelengkapan data & hubungi Calon PU';

function generateSecureToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(24);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let token = 'p3h_';
  for (let i = 0; i < bytes.length; i++) {
    token += chars[bytes[i] % chars.length];
  }
  return token;
}

export function buildShareableFormUrl(token: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?form=${encodeURIComponent(token)}`;
}

export async function getOrCreateIntakeLink(
  uid: string,
  defaultDisplayName: string,
): Promise<PublicIntakeLink> {
  const colPath = 'publicIntakeLinks';
  try {
    const q = query(
      collection(db, colPath),
      where('ownerId', '==', uid),
      limit(10),
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const sorted = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PublicIntakeLink, 'id'>) }))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      return sorted[0];
    }

    const token = generateSecureToken();
    const displayName = clipString(defaultDisplayName, FIELD_LIMITS.namaP3hDefault);
    await setDoc(doc(db, colPath, token), {
      ownerId: uid,
      p3hDisplayName: displayName,
      defaultArea: '',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: token,
      ownerId: uid,
      p3hDisplayName: displayName,
      defaultArea: '',
      active: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, colPath);
  }
}

export async function updateIntakeLink(
  token: string,
  input: {
    p3hDisplayName: string;
    defaultArea: string;
    active: boolean;
  },
): Promise<void> {
  const path = `publicIntakeLinks/${token}`;
  try {
    await updateDoc(doc(db, 'publicIntakeLinks', token), {
      p3hDisplayName: clipString(input.p3hDisplayName, FIELD_LIMITS.namaP3hDefault),
      defaultArea: clipString(input.defaultArea, FIELD_LIMITS.areaWilayah),
      active: Boolean(input.active),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function regenerateIntakeLink(
  uid: string,
  oldToken: string | null,
  input: {
    p3hDisplayName: string;
    defaultArea: string;
  },
): Promise<PublicIntakeLink> {
  const colPath = 'publicIntakeLinks';
  const newToken = generateSecureToken();
  const displayName = clipString(input.p3hDisplayName, FIELD_LIMITS.namaP3hDefault);
  const area = clipString(input.defaultArea, FIELD_LIMITS.areaWilayah);

  try {
    await setDoc(doc(db, colPath, newToken), {
      ownerId: uid,
      p3hDisplayName: displayName,
      defaultArea: area,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (oldToken) {
      await deleteDoc(doc(db, colPath, oldToken));
    }

    return {
      id: newToken,
      ownerId: uid,
      p3hDisplayName: displayName,
      defaultArea: area,
      active: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, colPath);
  }
}

export async function fetchPublicIntakeLink(
  token: string,
): Promise<PublicIntakeLink | null> {
  const cleanToken = token.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanToken)) {
    return null;
  }
  const path = `publicIntakeLinks/${cleanToken}`;
  try {
    const snap = await getDoc(doc(db, 'publicIntakeLinks', cleanToken));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<PublicIntakeLink, 'id'>),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function submitPublicProspect(
  link: PublicIntakeLink,
  input: PublicProspectSubmission,
): Promise<string> {
  const id = generateSafeId('pu_pub');
  const path = `prospects/${id}`;
  try {
    await setDoc(doc(db, 'prospects', id), {
      ownerId: link.ownerId,
      intakeToken: link.id,
      nik: clipString(input.nik, FIELD_LIMITS.nik),
      namaKtp: clipString(input.namaKtp, FIELD_LIMITS.namaKtp),
      tanggalLahir: clipString(input.tanggalLahir, FIELD_LIMITS.tanggalLahir),
      alamatKtp: clipString(input.alamatKtp, FIELD_LIMITS.alamatKtp),
      kodePos: clipString(input.kodePos, FIELD_LIMITS.kodePos),
      email: clipString(input.email, FIELD_LIMITS.email),
      noWa: clipString(input.noWa, FIELD_LIMITS.noWa),
      alamatUsaha: clipString(input.alamatUsaha, FIELD_LIMITS.alamatUsaha),
      noNib: clipString(input.noNib, FIELD_LIMITS.noNib),
      noKbli: clipString(input.noKbli, FIELD_LIMITS.noKbli),
      mulaiUsaha: clipString(input.mulaiUsaha, FIELD_LIMITS.mulaiUsaha),
      modalUsaha: clampNumber(input.modalUsaha, 0, 1000000000000),
      namaUsaha: clipString(input.namaUsaha, FIELD_LIMITS.namaUsaha),
      daftarProduk: clipString(input.daftarProduk, FIELD_LIMITS.daftarProduk),
      namaKontak: '',
      areaWilayah: clipString(link.defaultArea, FIELD_LIMITS.areaWilayah),
      sudahDihubungi: 'Belum',
      prioritas: 'Sedang',
      potensiCatatan: PUBLIC_INTAKE_NOTE,
      tindakLanjut: PUBLIC_INTAKE_FOLLOWUP,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

