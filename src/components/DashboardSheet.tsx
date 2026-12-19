import { useEffect, useState } from 'react';
import { ArrowRight, Check, Database, Save } from 'lucide-react';
import { SheetBanner } from './SheetBanner';
import type {
  DailyLog,
  Prospect,
  SheetId,
  WorkbookSettings,
} from '../types/workbook';
import { FIELD_LIMITS } from '../types/workbook';

interface DashboardSheetProps {
  settings: WorkbookSettings;
  prospects: Prospect[];
  dailyLogs: DailyLog[];
  onSaveSettings: (input: {
    periode: string;
    targetShBulanan: number;
    prinsipKerja: string;
    namaP3hDefault: string;
  }) => Promise<void>;
  onNavigate: (sheet: SheetId) => void;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
}

export function DashboardSheet({
  settings,
  prospects,
  dailyLogs,
  onSaveSettings,
  onNavigate,
  onSeedSampleData,
  seeding,
}: DashboardSheetProps) {
  const [periode, setPeriode] = useState(settings.periode);
  const [targetShBulanan, setTargetShBulanan] = useState(String(settings.targetShBulanan));
  const [prinsipKerja, setPrinsipKerja] = useState(settings.prinsipKerja);
  const [namaP3hDefault, setNamaP3hDefault] = useState(settings.namaP3hDefault);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setPeriode(settings.periode);
    setTargetShBulanan(String(settings.targetShBulanan));
    setPrinsipKerja(settings.prinsipKerja);
    setNamaP3hDefault(settings.namaP3hDefault);
  }, [settings.periode, settings.targetShBulanan, settings.prinsipKerja, settings.namaP3hDefault]);

  const puTerdata = prospects.length;
  const puSudahDihubungi = prospects.filter((p) => p.sudahDihubungi === 'Sudah').length;
  const hubungiPct = puTerdata > 0 ? Math.round((puSudahDihubungi / puTerdata) * 100) : 0;
  const kunjunganTerlaksana = dailyLogs.filter(
    (l) =>
      l.jenisAktivitas === 'Kunjungan' ||
      l.aktivitas.toLowerCase().includes('kunjungan'),
  ).length;
  const totalShTerbit = dailyLogs.reduce((acc, log) => acc + (log.shTerbit || 0), 0);
  const targetNum = Math.max(0, Number(targetShBulanan) || 0);
  const progressPct = targetNum > 0 ? Math.min(100, Math.round((totalShTerbit / targetNum) * 100)) : 0;

  const isDirty =
    periode.trim() !== settings.periode ||
    Number(targetShBulanan || 0) !== settings.targetShBulanan ||
    prinsipKerja.trim() !== settings.prinsipKerja ||
    namaP3hDefault.trim() !== settings.namaP3hDefault;

  async function handleSave() {
    if (!isDirty || saving) return;
    setSaving(true);
    try {
      await onSaveSettings({
        periode: periode.trim() || 'December 2026',
        targetShBulanan: Math.max(0, Math.round(Number(targetShBulanan) || 0)),
        prinsipKerja: prinsipKerja.trim(),
        namaP3hDefault: namaP3hDefault.trim(),
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  const guideSteps: { num: string; text: string; target: SheetId; actionLabel: string }[] = [
    {
      num: '01',
      text: 'Isi Form Data PU untuk mengumpulkan identitas, legalitas, alamat, modal, dan seluruh nama produk.',
      target: 'form-pu',
      actionLabel: 'Buka Form',
    },
    {
      num: '02',
      text: 'Salin data calon PU ke satu baris baru pada Database PU. Tambahkan prioritas dan rencana tindak lanjut.',
      target: 'database-pu',
      actionLabel: 'Buka Database',
    },
    {
      num: '03',
      text: 'Catat setiap aktivitas pada Log Harian. Satu baris untuk satu aktivitas.',
      target: 'log-harian',
      actionLabel: 'Buka Log',
    },
    {
      num: '04',
      text: 'Isi kolom SH Terbit hanya ketika sertifikat benar-benar sudah terbit.',
      target: 'log-harian',
      actionLabel: 'Catat SH',
    },
    {
      num: '05',
      text: 'Periksa Rencana Mingguan dan isi Evaluasi Mingguan untuk memperbaiki aktivitas berikutnya.',
      target: 'rencana-mingguan',
      actionLabel: 'Buka Rencana',
    },
  ];

  const inputClass =
    'w-full px-3.5 py-2.5 text-base sm:text-sm text-slate-900 bg-white border border-slate-200 rounded-lg hover:border-slate-300 focus:border-[#1D5FA7] focus:ring-2 focus:ring-[#1D5FA7]/15 focus:outline-none transition-all';

  return (
    <div className="space-y-5 sm:space-y-6">
      <SheetBanner
        meta={`TOOLS P3H · ${settings.periode}`}
        title="Target Menjadi Aktivitas"
        subtitle="Satu workbook terintegrasi untuk pendataan PU, pengelolaan prospek, aktivitas harian, target mingguan, dan evaluasi."
        actions={
          <>
            {prospects.length === 0 && dailyLogs.length === 0 ? (
              <button
                type="button"
                onClick={onSeedSampleData}
                disabled={seeding}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <Database className="w-3.5 h-3.5 text-slate-500" />
                {seeding ? 'Memuat contoh...' : 'Muat Contoh Data'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleSave}
              disabled={!isDirty || saving}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] disabled:bg-slate-200 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {savedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Tersimpan
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
                </>
              )}
            </button>
          </>
        }
      />

      {/* Clean 2x2 Mobile / 4-column Desktop KPI Strip */}
      <section
        aria-label="Ringkasan Kinerja P3H"
        className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 xl:grid-cols-4 divide-y xl:divide-y-0 divide-x divide-slate-200 overflow-hidden"
      >
        <button
          type="button"
          onClick={() => onNavigate('database-pu')}
          className="p-4 sm:p-5 text-left hover:bg-slate-50/80 transition-colors cursor-pointer group"
        >
          <p className="text-xs font-medium text-slate-500">PU terdata</p>
          <p className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {puTerdata}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 group-hover:text-[#1D5FA7] transition-colors">
            Lihat seluruh Database PU →
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('database-pu')}
          className="p-5 text-left hover:bg-slate-50/80 transition-colors cursor-pointer group"
        >
          <p className="text-xs font-medium text-slate-500">PU sudah dihubungi</p>
          <div className="flex items-baseline gap-2 mt-2">
            <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
              {puSudahDihubungi}
            </p>
            <span className="font-mono-tabular text-xs font-medium text-slate-500">
              {hubungiPct}% dari terdata
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1.5 group-hover:text-[#1D5FA7] transition-colors">
            Kelola tindak lanjut →
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('log-harian')}
          className="p-5 text-left hover:bg-slate-50/80 transition-colors cursor-pointer group"
        >
          <p className="text-xs font-medium text-slate-500">Kunjungan terlaksana</p>
          <p className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {kunjunganTerlaksana}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 group-hover:text-[#1D5FA7] transition-colors">
            Catat aktivitas di Log Harian →
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('rencana-mingguan')}
          className="p-5 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-500">Realisasi SH Terbit</span>
            <span className="font-mono-tabular font-semibold text-[#1D5FA7]">
              {progressPct}%
            </span>
          </div>
          <div className="flex items-baseline gap-1.5 mt-2">
            <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
              {totalShTerbit}
            </p>
            <span className="font-mono-tabular text-sm text-slate-500">
              / {targetNum} SH
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-3">
            <div
              className="h-full bg-[#0F2D5E] rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </button>
      </section>

      {/* Main 2-column Asymmetric Layout: Settings (5) + Editorial Guide (7) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Pengaturan Periode & Target */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="font-display text-base font-bold text-slate-900">
              Pengaturan Workbook
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ubah periode kerja, target SH bulanan, dan prinsip kerja Anda.
            </p>
          </div>

          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Periode</span>
              <input
                id="dash-periode"
                type="text"
                maxLength={FIELD_LIMITS.periode}
                value={periode}
                onChange={(e) => setPeriode(e.target.value)}
                onBlur={handleSave}
                placeholder="December 2026"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Target SH Bulanan
              </span>
              <input
                id="dash-target"
                type="number"
                inputMode="numeric"
                min={0}
                max={100000}
                value={targetShBulanan}
                onChange={(e) => setTargetShBulanan(e.target.value)}
                onBlur={handleSave}
                className={`${inputClass} font-mono-tabular font-semibold`}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Nama P3H Default
              </span>
              <input
                id="dash-p3h"
                type="text"
                maxLength={FIELD_LIMITS.namaP3hDefault}
                value={namaP3hDefault}
                onChange={(e) => setNamaP3hDefault(e.target.value)}
                onBlur={handleSave}
                placeholder="Otomatis terisi saat mencatat Log Harian"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Prinsip kerja</span>
              <textarea
                id="dash-prinsip"
                rows={2}
                maxLength={FIELD_LIMITS.prinsipKerja}
                value={prinsipKerja}
                onChange={(e) => setPrinsipKerja(e.target.value)}
                onBlur={handleSave}
                className={inputClass}
              />
            </label>
          </div>
        </section>

        {/* Cara Menggunakan Workbook (Clean Editorial List) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-slate-900">
              Cara Menggunakan Workbook
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ikuti alur kerja 5 langkah berikut untuk menjaga konsistensi pendampingan halal.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {guideSteps.map((step) => (
              <div
                key={step.num}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E] pt-0.5 shrink-0">
                    {step.num}.
                  </span>
                  <p className="text-sm text-slate-700 leading-relaxed">{step.text}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(step.target)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] text-xs font-semibold text-[#1D5FA7] hover:text-[#0F2D5E] whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer transition-colors"
                >
                  {step.actionLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
