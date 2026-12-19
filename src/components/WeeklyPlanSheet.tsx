import { useEffect, useMemo, useState } from 'react';
import { Calculator, Check, Download, Save } from 'lucide-react';
import { SheetBanner } from './SheetBanner';
import {
  buildDefaultWeeklyPlans,
  downloadCsv,
} from '../lib/workbookService';
import {
  FIELD_LIMITS,
  type DailyLog,
  type WeeklyPlan,
  type WeeklyPlanInput,
} from '../types/workbook';

interface WeeklyPlanSheetProps {
  uid: string;
  plans: WeeklyPlan[];
  dailyLogs: DailyLog[];
  targetShBulanan: number;
  onSavePlan: (planId: string, input: WeeklyPlanInput) => Promise<void>;
  onDistributeTarget: (plans: WeeklyPlan[], targetShBulanan: number) => Promise<void>;
}

export function WeeklyPlanSheet({
  uid,
  plans,
  dailyLogs,
  targetShBulanan,
  onSavePlan,
  onDistributeTarget,
}: WeeklyPlanSheetProps) {
  const mergedPlans = useMemo(() => {
    const defaults = buildDefaultWeeklyPlans(uid, targetShBulanan);
    const byWeek = new Map<number, WeeklyPlan>();
    for (const def of defaults) byWeek.set(def.mingguKe, def);
    for (const saved of plans) byWeek.set(saved.mingguKe, saved);
    return Array.from(byWeek.values()).sort((a, b) => a.mingguKe - b.mingguKe);
  }, [uid, plans, targetShBulanan]);

  const [drafts, setDrafts] = useState<WeeklyPlan[]>(mergedPlans);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [distributing, setDistributing] = useState(false);

  useEffect(() => {
    setDrafts(mergedPlans);
  }, [mergedPlans]);

  const logShByWeek = useMemo(() => {
    const map = new Map<number, number>();
    for (const log of dailyLogs) {
      const w = log.mingguKe || 1;
      map.set(w, (map.get(w) ?? 0) + (log.shTerbit || 0));
    }
    return map;
  }, [dailyLogs]);

  function updateDraft(planId: string, patch: Partial<WeeklyPlan>) {
    setDrafts((prev) =>
      prev.map((item) => (item.id === planId ? { ...item, ...patch } : item)),
    );
  }

  function isRowDirty(row: WeeklyPlan): boolean {
    const saved = mergedPlans.find((p) => p.id === row.id);
    if (!saved) return true;
    return (
      row.periode !== saved.periode ||
      Number(row.targetSh || 0) !== Number(saved.targetSh || 0) ||
      Number(row.realisasiShManual || 0) !== Number(saved.realisasiShManual || 0) ||
      row.targetAktivitasUtama !== saved.targetAktivitasUtama ||
      row.fokusWilayahPu !== saved.fokusWilayahPu ||
      row.catatanEvaluasi !== saved.catatanEvaluasi
    );
  }

  async function persistRow(row: WeeklyPlan, force = false) {
    if (!force && !isRowDirty(row)) return;
    setSavingId(row.id);
    try {
      await onSavePlan(row.id, {
        mingguKe: row.mingguKe,
        mingguLabel: row.mingguLabel,
        periode: row.periode,
        targetSh: Math.max(0, Math.round(Number(row.targetSh) || 0)),
        realisasiShManual: Math.max(0, Math.round(Number(row.realisasiShManual) || 0)),
        targetAktivitasUtama: row.targetAktivitasUtama,
        fokusWilayahPu: row.fokusWilayahPu,
        catatanEvaluasi: row.catatanEvaluasi,
      });
      setSavedId(row.id);
      window.setTimeout(() => {
        setSavedId((curr) => (curr === row.id ? null : curr));
      }, 1500);
    } finally {
      setSavingId(null);
    }
  }

  async function handleDistribute() {
    setDistributing(true);
    try {
      await onDistributeTarget(drafts, targetShBulanan);
    } finally {
      setDistributing(false);
    }
  }

  const totals = useMemo(() => {
    let target = 0;
    let realisasi = 0;
    for (const row of drafts) {
      target += Number(row.targetSh) || 0;
      realisasi += (logShByWeek.get(row.mingguKe) ?? 0) + (Number(row.realisasiShManual) || 0);
    }
    return { target, realisasi, selisih: realisasi - target };
  }, [drafts, logShByWeek]);

  function handleExportCsv() {
    const headers = [
      'Minggu',
      'Periode',
      'Target SH',
      'Realisasi SH',
      'Selisih',
      'Target aktivitas utama',
      'Fokus wilayah / PU',
      'Catatan evaluasi',
    ];
    const rows = drafts.map((row) => {
      const realisasi =
        (logShByWeek.get(row.mingguKe) ?? 0) + (Number(row.realisasiShManual) || 0);
      const selisih = realisasi - (Number(row.targetSh) || 0);
      return [
        row.mingguLabel,
        row.periode,
        row.targetSh,
        realisasi,
        selisih,
        row.targetAktivitasUtama,
        row.fokusWilayahPu,
        row.catatanEvaluasi,
      ];
    });
    downloadCsv('rencana_mingguan_p3h.csv', headers, rows);
  }

  const perWeekGuide = Math.round(targetShBulanan / 4);

  return (
    <div className="space-y-5">
      <SheetBanner
        meta={`TOOLS P3H · Panduan ${perWeekGuide} SH/minggu`}
        title="Rencana Mingguan"
        subtitle={`Pecah target bulanan (${targetShBulanan} SH) menjadi target mingguan sesuai kapasitas waktu dan wilayah kerja.`}
        actions={
          <>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => void handleDistribute()}
              disabled={distributing}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5" />
              {distributing ? 'Membagi...' : `Bagi Rata (${targetShBulanan} SH)`}
            </button>
          </>
        }
      />

      {/* Compact Metric Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-3 divide-x divide-slate-200">
        <div className="px-3.5 sm:px-5 py-3.5 sm:py-4">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500">Target</p>
          <p className="font-display text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-0.5 sm:mt-1">
            {totals.target} <span className="text-xs font-normal text-slate-500">SH</span>
          </p>
        </div>
        <div className="px-3.5 sm:px-5 py-3.5 sm:py-4">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500">Realisasi</p>
          <p className="font-display text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-0.5 sm:mt-1">
            {totals.realisasi} <span className="text-xs font-normal text-slate-500">SH</span>
          </p>
        </div>
        <div className="px-3.5 sm:px-5 py-3.5 sm:py-4">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500">Selisih</p>
          <p
            className={`font-display text-xl sm:text-2xl font-bold tabular-nums mt-0.5 sm:mt-1 ${
              totals.selisih < 0
                ? 'text-red-700'
                : totals.selisih > 0
                  ? 'text-emerald-700'
                  : 'text-slate-900'
            }`}
          >
            {totals.selisih > 0 ? `+${totals.selisih}` : totals.selisih}{' '}
            <span className="text-xs font-normal text-slate-500">SH</span>
          </p>
        </div>
      </div>

      {/* Mobile Stacked Weekly Cards (< md) */}
      <div className="md:hidden space-y-3">
        {drafts.map((row) => {
          const fromLog = logShByWeek.get(row.mingguKe) ?? 0;
          const realisasi = fromLog + (Number(row.realisasiShManual) || 0);
          const selisih = realisasi - (Number(row.targetSh) || 0);

          return (
            <div
              key={row.id}
              className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    {row.mingguLabel}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono-tabular">
                    Realisasi: <strong className="text-slate-900">{realisasi} SH</strong> · Selisih:{' '}
                    <strong
                      className={
                        selisih < 0
                          ? 'text-red-700'
                          : selisih > 0
                            ? 'text-emerald-700'
                            : 'text-slate-700'
                      }
                    >
                      {selisih > 0 ? `+${selisih}` : selisih}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void persistRow(row, true)}
                  disabled={savingId === row.id}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 text-xs font-semibold text-[#0F2D5E] bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savedId === row.id ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      Tersimpan
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Simpan
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Periode</span>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.planPeriode}
                    value={row.periode}
                    onChange={(e) => updateDraft(row.id, { periode: e.target.value })}
                    onBlur={() => void persistRow(row)}
                    placeholder={`Tgl Minggu ${row.mingguKe}`}
                    className="w-full px-3 py-2 text-base bg-white border border-slate-200 rounded-lg focus:border-[#1D5FA7] focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Target SH</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={10000}
                    value={row.targetSh}
                    onChange={(e) =>
                      updateDraft(row.id, {
                        targetSh: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    onBlur={() => void persistRow(row)}
                    className="w-full px-3 py-2 text-base font-mono-tabular font-semibold text-right bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#1D5FA7] rounded-lg focus:outline-none"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  Target aktivitas utama
                </span>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.targetAktivitasUtama}
                  value={row.targetAktivitasUtama}
                  onChange={(e) =>
                    updateDraft(row.id, { targetAktivitasUtama: e.target.value })
                  }
                  onBlur={() => void persistRow(row)}
                  className="w-full px-3 py-2 text-base bg-white border border-slate-200 rounded-lg focus:border-[#1D5FA7] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Fokus wilayah / PU</span>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.fokusWilayahPu}
                  value={row.fokusWilayahPu}
                  onChange={(e) => updateDraft(row.id, { fokusWilayahPu: e.target.value })}
                  onBlur={() => void persistRow(row)}
                  placeholder="Wilayah atau klaster PU..."
                  className="w-full px-3 py-2 text-base bg-white border border-slate-200 rounded-lg focus:border-[#1D5FA7] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Catatan evaluasi</span>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.catatanEvaluasi}
                  value={row.catatanEvaluasi}
                  onChange={(e) => updateDraft(row.id, { catatanEvaluasi: e.target.value })}
                  onBlur={() => void persistRow(row)}
                  placeholder="Catatan pencapaian / kendala..."
                  className="w-full px-3 py-2 text-base bg-white border border-slate-200 rounded-lg focus:border-[#1D5FA7] focus:outline-none"
                />
              </label>
            </div>
          );
        })}
      </div>

      {/* Desktop Weekly Planning Ledger (>= md) */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto sheet-scroll">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
                <th className="px-4 py-3 font-semibold whitespace-nowrap w-28">Minggu</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap min-w-[155px]">
                  Periode
                </th>
                <th className="px-4 py-3 font-semibold text-right whitespace-nowrap w-28">
                  Target SH
                </th>
                <th className="px-4 py-3 font-semibold text-right whitespace-nowrap w-32">
                  Realisasi SH
                </th>
                <th className="px-4 py-3 font-semibold text-right whitespace-nowrap w-24">
                  Selisih
                </th>
                <th className="px-4 py-3 font-semibold min-w-[240px]">
                  Target aktivitas utama
                </th>
                <th className="px-4 py-3 font-semibold min-w-[190px]">
                  Fokus wilayah / PU
                </th>
                <th className="px-4 py-3 font-semibold min-w-[200px]">
                  Catatan evaluasi
                </th>
                <th className="px-3 py-3 font-semibold text-center whitespace-nowrap w-16 no-print">
                  Simpan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {drafts.map((row) => {
                const fromLog = logShByWeek.get(row.mingguKe) ?? 0;
                const realisasi = fromLog + (Number(row.realisasiShManual) || 0);
                const selisih = realisasi - (Number(row.targetSh) || 0);

                return (
                  <tr
                    key={row.id}
                    className="align-top hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {row.mingguLabel}
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.planPeriode}
                        value={row.periode}
                        onChange={(e) => updateDraft(row.id, { periode: e.target.value })}
                        onBlur={() => void persistRow(row)}
                        placeholder={`Tgl Minggu ${row.mingguKe}`}
                        className="w-full px-2.5 py-1.5 text-xs sm:text-sm bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent hover:border-slate-200 focus:border-[#1D5FA7] rounded-md focus:outline-none transition-colors"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min={0}
                        max={10000}
                        value={row.targetSh}
                        onChange={(e) =>
                          updateDraft(row.id, {
                            targetSh: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        onBlur={() => void persistRow(row)}
                        aria-label={`Target SH ${row.mingguLabel}`}
                        className="w-full px-2.5 py-1.5 text-xs sm:text-sm font-mono-tabular font-semibold text-right bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#1D5FA7] rounded-md focus:outline-none transition-colors"
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular font-semibold text-slate-900">
                      <div>{realisasi}</div>
                      <div className="text-[11px] font-normal text-slate-400">
                        otomatis
                      </div>
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono-tabular font-semibold whitespace-nowrap ${
                        selisih < 0
                          ? 'text-red-700'
                          : selisih > 0
                            ? 'text-emerald-700'
                            : 'text-slate-700'
                      }`}
                    >
                      {selisih > 0 ? `+${selisih}` : selisih}
                    </td>
                    <td className="px-2 py-2">
                      <textarea
                        rows={2}
                        maxLength={FIELD_LIMITS.targetAktivitasUtama}
                        value={row.targetAktivitasUtama}
                        onChange={(e) =>
                          updateDraft(row.id, { targetAktivitasUtama: e.target.value })
                        }
                        onBlur={() => void persistRow(row)}
                        className="w-full px-2.5 py-1.5 text-xs sm:text-sm bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent hover:border-slate-200 focus:border-[#1D5FA7] rounded-md focus:outline-none resize-none transition-colors"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <textarea
                        rows={2}
                        maxLength={FIELD_LIMITS.fokusWilayahPu}
                        value={row.fokusWilayahPu}
                        onChange={(e) =>
                          updateDraft(row.id, { fokusWilayahPu: e.target.value })
                        }
                        onBlur={() => void persistRow(row)}
                        placeholder="Wilayah atau klaster PU..."
                        className="w-full px-2.5 py-1.5 text-xs sm:text-sm bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent hover:border-slate-200 focus:border-[#1D5FA7] rounded-md focus:outline-none resize-none transition-colors"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <textarea
                        rows={2}
                        maxLength={FIELD_LIMITS.catatanEvaluasi}
                        value={row.catatanEvaluasi}
                        onChange={(e) =>
                          updateDraft(row.id, { catatanEvaluasi: e.target.value })
                        }
                        onBlur={() => void persistRow(row)}
                        placeholder="Catatan pencapaian / kendala..."
                        className="w-full px-2.5 py-1.5 text-xs sm:text-sm bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent hover:border-slate-200 focus:border-[#1D5FA7] rounded-md focus:outline-none resize-none transition-colors"
                      />
                    </td>
                    <td className="px-2 py-3 text-center no-print">
                      <button
                        type="button"
                        onClick={() => void persistRow(row, true)}
                        disabled={savingId === row.id}
                        title="Simpan baris ini"
                        className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-[#1D5FA7] hover:bg-slate-100 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {savedId === row.id ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900 text-xs sm:text-sm">
                <td colSpan={2} className="px-4 py-3">
                  Total Bulanan (Minggu 1 – 4)
                </td>
                <td className="px-4 py-3 text-right font-mono-tabular">
                  {totals.target}
                </td>
                <td className="px-4 py-3 text-right font-mono-tabular">
                  {totals.realisasi}
                </td>
                <td
                  className={`px-4 py-3 text-right font-mono-tabular ${
                    totals.selisih < 0
                      ? 'text-red-700'
                      : totals.selisih > 0
                        ? 'text-emerald-700'
                        : 'text-slate-900'
                  }`}
                >
                  {totals.selisih > 0 ? `+${totals.selisih}` : totals.selisih}
                </td>
                <td colSpan={4} className="px-4 py-3 text-xs font-normal text-slate-500">
                  Realisasi SH otomatis terhitung dari kolom SH Terbit pada Log Aktivitas Harian.
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
