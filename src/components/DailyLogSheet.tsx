import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { SheetBanner } from './SheetBanner';
import { downloadCsv } from '../lib/workbookService';
import {
  deriveWeekNumberFromDate,
  FIELD_LIMITS,
  getTodayIsoDate,
  HASIL_STATUS_OPTIONS,
  JENIS_AKTIVITAS_OPTIONS,
  type DailyLog,
  type DailyLogInput,
  type HasilStatus,
  type JenisAktivitas,
  type Prospect,
} from '../types/workbook';

interface DailyLogSheetProps {
  logs: DailyLog[];
  prospects: Prospect[];
  defaultP3hName: string;
  loading: boolean;
  prefillProspect: Prospect | null;
  onClearPrefill: () => void;
  onCreateLog: (input: DailyLogInput) => Promise<string>;
  onUpdateLog: (id: string, input: DailyLogInput) => Promise<void>;
  onDeleteLog: (id: string) => Promise<void>;
}

function createEmptyLogForm(defaultP3hName: string): DailyLogInput {
  const today = getTodayIsoDate();
  return {
    tanggal: today,
    namaP3h: defaultP3hName,
    prospectId: '',
    namaUsahaPu: '',
    namaKontakPu: '',
    area: '',
    aktivitas: '',
    jenisAktivitas: 'Menghubungi PU',
    hasilStatus: 'Perlu Follow Up',
    kendalaCatatan: '',
    shTerbit: 0,
    rencanaTindakLanjut: '',
    mingguKe: deriveWeekNumberFromDate(today),
  };
}

export function DailyLogSheet({
  logs,
  prospects,
  defaultP3hName,
  loading,
  prefillProspect,
  onClearPrefill,
  onCreateLog,
  onUpdateLog,
  onDeleteLog,
}: DailyLogSheetProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DailyLogInput>(() => createEmptyLogForm(defaultP3hName));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [filterJenis, setFilterJenis] = useState<'Semua' | JenisAktivitas>('Semua');
  const [filterStatus, setFilterStatus] = useState<'Semua' | HasilStatus>('Semua');
  const [deleteTarget, setDeleteTarget] = useState<DailyLog | null>(null);

  useEffect(() => {
    if (prefillProspect) {
      const today = getTodayIsoDate();
      setEditingId(null);
      setForm({
        tanggal: today,
        namaP3h: defaultP3hName,
        prospectId: prefillProspect.id,
        namaUsahaPu: prefillProspect.namaUsaha,
        namaKontakPu: [
          prefillProspect.namaKontak || prefillProspect.namaKtp,
          prefillProspect.noWa ? `(${prefillProspect.noWa})` : '',
        ]
          .filter(Boolean)
          .join(' '),
        area: prefillProspect.areaWilayah,
        aktivitas: '',
        jenisAktivitas: 'Menghubungi PU',
        hasilStatus: 'Perlu Follow Up',
        kendalaCatatan: '',
        shTerbit: 0,
        rencanaTindakLanjut: prefillProspect.tindakLanjut || '',
        mingguKe: deriveWeekNumberFromDate(today),
      });
      setShowForm(true);
      onClearPrefill();
    }
  }, [prefillProspect, defaultP3hName, onClearPrefill]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((item) => {
      if (filterJenis !== 'Semua' && item.jenisAktivitas !== filterJenis) return false;
      if (filterStatus !== 'Semua' && item.hasilStatus !== filterStatus) return false;
      if (!q) return true;
      return (
        item.namaUsahaPu.toLowerCase().includes(q) ||
        item.namaP3h.toLowerCase().includes(q) ||
        item.namaKontakPu.toLowerCase().includes(q) ||
        item.area.toLowerCase().includes(q) ||
        item.aktivitas.toLowerCase().includes(q) ||
        item.kendalaCatatan.toLowerCase().includes(q)
      );
    });
  }, [logs, search, filterJenis, filterStatus]);

  const totalShFiltered = useMemo(
    () => filtered.reduce((acc, item) => acc + (item.shTerbit || 0), 0),
    [filtered],
  );

  function handleSelectProspect(prospectId: string) {
    if (!prospectId) {
      setForm((prev) => ({ ...prev, prospectId: '' }));
      return;
    }
    const found = prospects.find((p) => p.id === prospectId);
    if (!found) return;
    setForm((prev) => ({
      ...prev,
      prospectId: found.id,
      namaUsahaPu: found.namaUsaha,
      namaKontakPu: [
        found.namaKontak || found.namaKtp,
        found.noWa ? `(${found.noWa})` : '',
      ]
        .filter(Boolean)
        .join(' '),
      area: found.areaWilayah,
    }));
  }

  function openNewForm() {
    setEditingId(null);
    setForm(createEmptyLogForm(defaultP3hName));
    setError(null);
    setShowForm(true);
  }

  function openEditForm(item: DailyLog) {
    setEditingId(item.id);
    setForm({
      tanggal: item.tanggal,
      namaP3h: item.namaP3h,
      prospectId: item.prospectId,
      namaUsahaPu: item.namaUsahaPu,
      namaKontakPu: item.namaKontakPu,
      area: item.area,
      aktivitas: item.aktivitas,
      jenisAktivitas: item.jenisAktivitas,
      hasilStatus: item.hasilStatus,
      kendalaCatatan: item.kendalaCatatan,
      shTerbit: item.shTerbit,
      rencanaTindakLanjut: item.rencanaTindakLanjut,
      mingguKe: item.mingguKe,
    });
    setError(null);
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.tanggal.trim()) {
      setError('Tanggal aktivitas wajib diisi.');
      return;
    }
    if (!form.namaUsahaPu.trim()) {
      setError('Nama Usaha / PU wajib diisi.');
      return;
    }
    if (!form.aktivitas.trim()) {
      setError('Deskripsi aktivitas wajib diisi.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const validProspectId =
        form.prospectId && prospects.some((p) => p.id === form.prospectId)
          ? form.prospectId
          : '';
      const payload: DailyLogInput = {
        ...form,
        prospectId: validProspectId,
        shTerbit: Math.max(0, Math.round(Number(form.shTerbit) || 0)),
        mingguKe: Math.max(1, Math.min(5, Math.round(Number(form.mingguKe) || 1))),
      };
      if (editingId) {
        await onUpdateLog(editingId, payload);
      } else {
        await onCreateLog(payload);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(createEmptyLogForm(defaultP3hName));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan log aktivitas.');
    } finally {
      setSaving(false);
    }
  }

  function handleExportCsv() {
    const headers = [
      'Tanggal',
      'Nama P3H',
      'Nama Usaha / PU',
      'Nama / Kontak PU',
      'Area',
      'Aktivitas',
      'Jenis Aktivitas',
      'Hasil / Status',
      'Kendala / Catatan',
      'SH Terbit',
      'Rencana Tindak Lanjut',
      'Minggu Ke',
    ];
    const rows = filtered.map((l) => [
      l.tanggal,
      l.namaP3h,
      l.namaUsahaPu,
      l.namaKontakPu,
      l.area,
      l.aktivitas,
      l.jenisAktivitas,
      l.hasilStatus,
      l.kendalaCatatan,
      l.shTerbit,
      l.rencanaTindakLanjut,
      `Minggu ${l.mingguKe}`,
    ]);
    downloadCsv('log_aktivitas_harian_p3h.csv', headers, rows);
  }

  const inputClass =
    'w-full px-3.5 py-2.5 text-base sm:text-sm text-slate-900 bg-white border border-slate-200 rounded-lg hover:border-slate-300 focus:border-[#1D5FA7] focus:ring-2 focus:ring-[#1D5FA7]/15 focus:outline-none transition-all';

  return (
    <div className="space-y-5">
      <SheetBanner
        meta={`TOOLS P3H · ${logs.length} Aktivitas · ${totalShFiltered} SH Terbit`}
        title="Log Aktivitas Harian"
        subtitle="Catat aktivitas nyata setiap hari: mencari prospek, menghubungi PU, kunjungan, verifikasi, edukasi, dan follow up."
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
              onClick={openNewForm}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Catat Aktivitas
            </button>
          </>
        }
      />

      {/* Entry / Edit Panel */}
      {showForm ? (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl overflow-hidden no-print"
        >
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display font-bold text-sm text-slate-900">
              {editingId ? 'Edit Log Aktivitas Harian' : 'Tambah Aktivitas Harian'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            {error ? (
              <div className="px-3.5 py-2.5 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {error}
              </div>
            ) : null}

            {prospects.length > 0 ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pb-3 border-b border-slate-100">
                <label
                  htmlFor="log-pick-pu"
                  className="text-xs font-semibold text-slate-700 whitespace-nowrap"
                >
                  Pilih dari Database PU (opsional):
                </label>
                <select
                  id="log-pick-pu"
                  value={form.prospectId}
                  onChange={(e) => handleSelectProspect(e.target.value)}
                  className="flex-1 max-w-md px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#1D5FA7] focus:outline-none"
                >
                  <option value="">— Input manual atau pilih PU —</option>
                  {prospects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.namaUsaha} · {p.namaKtp} ({p.areaWilayah || 'Area belum diisi'})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">Tanggal *</span>
                <input
                  type="date"
                  required
                  value={form.tanggal}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      tanggal: e.target.value,
                      mingguKe: deriveWeekNumberFromDate(e.target.value),
                    }))
                  }
                  className={`${inputClass} font-mono-tabular`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">Nama P3H</span>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.namaP3h}
                  value={form.namaP3h}
                  onChange={(e) => setForm({ ...form, namaP3h: e.target.value })}
                  placeholder="Nama petugas P3H"
                  className={inputClass}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">Nama Usaha / PU *</span>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.namaUsaha}
                  value={form.namaUsahaPu}
                  onChange={(e) => setForm({ ...form, namaUsahaPu: e.target.value })}
                  placeholder="Nama usaha atau merek"
                  className={inputClass}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">Nama / Kontak PU</span>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.namaKontak}
                  value={form.namaKontakPu}
                  onChange={(e) => setForm({ ...form, namaKontakPu: e.target.value })}
                  placeholder="Nama & No. WA PU"
                  className={inputClass}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">Area</span>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.areaWilayah}
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="Kecamatan / wilayah"
                  className={inputClass}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">Jenis Aktivitas</span>
                <select
                  value={form.jenisAktivitas}
                  onChange={(e) =>
                    setForm({ ...form, jenisAktivitas: e.target.value as JenisAktivitas })
                  }
                  className={inputClass}
                >
                  {JENIS_AKTIVITAS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">Hasil / Status</span>
                <select
                  value={form.hasilStatus}
                  onChange={(e) => {
                    const nextStatus = e.target.value as HasilStatus;
                    setForm((prev) => ({
                      ...prev,
                      hasilStatus: nextStatus,
                      shTerbit:
                        nextStatus === 'SH Terbit' && prev.shTerbit === 0
                          ? 1
                          : prev.shTerbit,
                    }));
                  }}
                  className={inputClass}
                >
                  {HASIL_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">SH Terbit</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={1000}
                    value={form.shTerbit}
                    onChange={(e) =>
                      setForm({ ...form, shTerbit: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className={`${inputClass} font-mono-tabular text-right`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Minggu Ke</span>
                  <select
                    value={form.mingguKe}
                    onChange={(e) => setForm({ ...form, mingguKe: Number(e.target.value) })}
                    className={inputClass}
                  >
                    {[1, 2, 3, 4].map((w) => (
                      <option key={w} value={w}>
                        Minggu {w}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">Aktivitas *</span>
                <textarea
                  rows={2}
                  required
                  maxLength={FIELD_LIMITS.aktivitas}
                  value={form.aktivitas}
                  onChange={(e) => setForm({ ...form, aktivitas: e.target.value })}
                  placeholder="Uraikan aktivitas nyata yang dilakukan"
                  className={inputClass}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">Kendala / Catatan</span>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.kendalaCatatan}
                  value={form.kendalaCatatan}
                  onChange={(e) => setForm({ ...form, kendalaCatatan: e.target.value })}
                  placeholder="Kendala lapangan atau catatan penting"
                  className={inputClass}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  Rencana Tindak Lanjut
                </span>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.rencanaTindakLanjut}
                  value={form.rencanaTindakLanjut}
                  onChange={(e) =>
                    setForm({ ...form, rencanaTindakLanjut: e.target.value })
                  }
                  placeholder="Langkah tindak lanjut berikutnya"
                  className={inputClass}
                />
              </label>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <p className="text-xs text-slate-500">
                Isi kolom SH Terbit hanya ketika sertifikat benar-benar sudah terbit.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                  }}
                  className="flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {saving
                    ? 'Menyimpan...'
                    : editingId
                      ? 'Simpan Perubahan'
                      : 'Simpan Aktivitas'}
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : null}

      {/* Unified Table / Mobile Cards Container */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Filter Toolbar */}
        <div className="p-3.5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
          <div className="relative flex-1 md:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari usaha, aktivitas, area, nama P3H..."
              className="w-full min-h-[44px] sm:min-h-[38px] pl-9 pr-3 py-2 text-base sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#1D5FA7] focus:outline-none transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterJenis}
              onChange={(e) => setFilterJenis(e.target.value as 'Semua' | JenisAktivitas)}
              aria-label="Filter Jenis Aktivitas"
              className="px-2.5 min-h-[40px] sm:min-h-[34px] text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:border-[#1D5FA7] focus:outline-none"
            >
              <option value="Semua">Jenis Aktivitas: Semua</option>
              {JENIS_AKTIVITAS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'Semua' | HasilStatus)}
              aria-label="Filter Hasil / Status"
              className="px-2.5 min-h-[40px] sm:min-h-[34px] text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:border-[#1D5FA7] focus:outline-none"
            >
              <option value="Semua">Status: Semua</option>
              {HASIL_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            <span className="text-xs text-slate-500 font-mono-tabular whitespace-nowrap pl-1">
              {filtered.length} baris · SH: <strong className="text-slate-900">{totalShFiltered}</strong>
            </span>
          </div>
        </div>

        {/* Mobile Ergonomic Card List (< md) */}
        <div className="md:hidden divide-y divide-slate-200">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="p-4 space-y-2.5 animate-pulse">
                <div className="h-4 bg-slate-100 rounded w-1/2" />
                <div className="h-3 bg-slate-100 rounded w-3/4" />
                <div className="h-10 bg-slate-100 rounded w-full" />
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div className="px-5 py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                {logs.length === 0
                  ? 'Belum ada catatan Log Aktivitas Harian.'
                  : 'Tidak ada log yang cocok dengan filter.'}
              </p>
              <p className="text-xs text-slate-500">
                Catat satu baris untuk satu aktivitas nyata setiap hari.
              </p>
              {logs.length === 0 ? (
                <button
                  type="button"
                  onClick={openNewForm}
                  className="mt-3 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Catat Aktivitas Pertama
                </button>
              ) : null}
            </div>
          ) : (
            filtered.map((item) => (
              <article key={item.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-mono-tabular text-slate-500">
                      {item.tanggal} · Minggu {item.mingguKe}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                      {item.namaUsahaPu}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {item.jenisAktivitas}
                      {item.area ? ` · ${item.area}` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-semibold ${
                        item.hasilStatus === 'SH Terbit'
                          ? 'text-emerald-700'
                          : item.hasilStatus === 'Tidak Berminat'
                            ? 'text-red-700'
                            : item.hasilStatus === 'Perlu Follow Up'
                              ? 'text-amber-700'
                              : 'text-[#1D5FA7]'
                      }`}
                    >
                      {item.hasilStatus}
                    </p>
                    {item.shTerbit > 0 ? (
                      <p className="text-xs font-mono-tabular font-bold text-emerald-700 mt-0.5">
                        +{item.shTerbit} SH
                      </p>
                    ) : null}
                  </div>
                </div>

                <p className="text-xs text-slate-800 leading-relaxed bg-slate-50/80 rounded-lg px-3 py-2">
                  {item.aktivitas}
                </p>

                {item.kendalaCatatan || item.rencanaTindakLanjut ? (
                  <div className="text-xs text-slate-600 space-y-1">
                    {item.kendalaCatatan ? (
                      <p>
                        <span className="font-semibold text-slate-700">Kendala: </span>
                        {item.kendalaCatatan}
                      </p>
                    ) : null}
                    {item.rencanaTindakLanjut ? (
                      <p>
                        <span className="font-semibold text-slate-700">Tindak lanjut: </span>
                        {item.rencanaTindakLanjut}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 text-xs font-semibold text-red-700 bg-white border border-slate-200 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                </div>
              </article>
            ))
          )}
        </div>

        {/* High-Density Desktop Log Table (>= md) */}
        <div className="hidden md:block overflow-x-auto sheet-scroll">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Tanggal</th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Nama P3H</th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Nama Usaha / PU</th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Nama / Kontak PU</th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Area</th>
                <th className="px-3.5 py-3 font-semibold min-w-[220px]">Aktivitas</th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Jenis Aktivitas</th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Hasil / Status</th>
                <th className="px-3.5 py-3 font-semibold min-w-[180px]">Kendala / Catatan</th>
                <th className="px-3.5 py-3 font-semibold text-right whitespace-nowrap">
                  SH Terbit
                </th>
                <th className="px-3.5 py-3 font-semibold min-w-[180px]">
                  Rencana Tindak Lanjut
                </th>
                <th className="px-3.5 py-3 font-semibold text-center whitespace-nowrap sticky right-0 bg-slate-50 border-l border-slate-200 no-print">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={12} className="px-4 py-3.5">
                      <div className="h-4 bg-slate-100 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-6 py-14 text-center">
                    <p className="text-sm font-semibold text-slate-800">
                      {logs.length === 0
                        ? 'Belum ada catatan pada Log Aktivitas Harian.'
                        : 'Tidak ada log aktivitas yang sesuai dengan filter.'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Catat satu baris untuk satu aktivitas nyata: prospek, komunikasi, kunjungan, verifikasi, edukasi, atau follow up.
                    </p>
                    {logs.length === 0 ? (
                      <button
                        type="button"
                        onClick={openNewForm}
                        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Catat Aktivitas Pertama
                      </button>
                    ) : null}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/90 transition-colors align-top group"
                  >
                    <td className="px-3.5 py-3 font-mono-tabular whitespace-nowrap text-slate-800">
                      <div>{item.tanggal}</div>
                      <div className="text-[11px] text-slate-400">Minggu {item.mingguKe}</div>
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-slate-600">
                      {item.namaP3h || '—'}
                    </td>
                    <td className="px-3.5 py-3 font-semibold text-slate-900 whitespace-nowrap">
                      {item.namaUsahaPu}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-slate-600">
                      {item.namaKontakPu || '—'}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-slate-600">
                      {item.area || '—'}
                    </td>
                    <td className="px-3.5 py-3 text-slate-800 max-w-[260px]">
                      {item.aktivitas}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 font-medium">
                      {item.jenisAktivitas}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap font-semibold">
                      <span
                        className={
                          item.hasilStatus === 'SH Terbit'
                            ? 'text-emerald-700'
                            : item.hasilStatus === 'Tidak Berminat'
                              ? 'text-red-700'
                              : item.hasilStatus === 'Perlu Follow Up'
                                ? 'text-amber-700'
                                : 'text-[#1D5FA7]'
                        }
                      >
                        {item.hasilStatus}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-slate-600 max-w-[220px]">
                      {item.kendalaCatatan || '—'}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono-tabular font-semibold whitespace-nowrap">
                      <span
                        className={
                          item.shTerbit > 0 ? 'text-emerald-700' : 'text-slate-400'
                        }
                      >
                        {item.shTerbit}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-slate-700 max-w-[220px]">
                      {item.rencanaTindakLanjut || '—'}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap sticky right-0 bg-white group-hover:bg-slate-50 border-l border-slate-100 no-print">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          title="Edit log"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          title="Hapus log"
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete confirmation modal */}
      {deleteTarget ? (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4 shadow-lg">
            <h3 className="font-display font-bold text-base text-slate-900">
              Hapus Catatan Log Harian?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Hapus aktivitas tanggal{' '}
              <span className="font-mono-tabular font-semibold text-slate-900">
                {deleteTarget.tanggal}
              </span>{' '}
              untuk{' '}
              <span className="font-semibold text-slate-900">{deleteTarget.namaUsahaPu}</span>?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = deleteTarget.id;
                  setDeleteTarget(null);
                  void onDeleteLog(id);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
