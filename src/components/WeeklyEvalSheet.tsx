import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { SheetBanner } from './SheetBanner';
import { downloadCsv } from '../lib/workbookService';
import {
  FIELD_LIMITS,
  type WeeklyEvaluation,
  type WeeklyEvaluationInput,
} from '../types/workbook';

interface WeeklyEvalSheetProps {
  evaluations: WeeklyEvaluation[];
  loading: boolean;
  onCreateEvaluation: (input: WeeklyEvaluationInput) => Promise<string>;
  onUpdateEvaluation: (id: string, input: WeeklyEvaluationInput) => Promise<void>;
  onDeleteEvaluation: (id: string) => Promise<void>;
}

const EMPTY_EVAL: WeeklyEvaluationInput = {
  mingguTanggal: '',
  apaYangBerhasil: '',
  apaYangBelumBerhasil: '',
  hambatanUtama: '',
  perbaikanSolusi: '',
  komitmenMingguDepan: '',
};

export function WeeklyEvalSheet({
  evaluations,
  loading,
  onCreateEvaluation,
  onUpdateEvaluation,
  onDeleteEvaluation,
}: WeeklyEvalSheetProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<WeeklyEvaluationInput>(EMPTY_EVAL);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<WeeklyEvaluation | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return evaluations;
    return evaluations.filter(
      (ev) =>
        ev.mingguTanggal.toLowerCase().includes(q) ||
        ev.apaYangBerhasil.toLowerCase().includes(q) ||
        ev.apaYangBelumBerhasil.toLowerCase().includes(q) ||
        ev.hambatanUtama.toLowerCase().includes(q) ||
        ev.perbaikanSolusi.toLowerCase().includes(q) ||
        ev.komitmenMingguDepan.toLowerCase().includes(q),
    );
  }, [evaluations, search]);

  function openNew() {
    setEditingId(null);
    setForm({
      ...EMPTY_EVAL,
      mingguTanggal: `Minggu ${evaluations.length + 1}`,
    });
    setError(null);
    setShowForm(true);
  }

  function openEdit(item: WeeklyEvaluation) {
    setEditingId(item.id);
    setForm({
      mingguTanggal: item.mingguTanggal,
      apaYangBerhasil: item.apaYangBerhasil,
      apaYangBelumBerhasil: item.apaYangBelumBerhasil,
      hambatanUtama: item.hambatanUtama,
      perbaikanSolusi: item.perbaikanSolusi,
      komitmenMingguDepan: item.komitmenMingguDepan,
    });
    setError(null);
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.mingguTanggal.trim()) {
      setError('Kolom Minggu / Tanggal wajib diisi.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editingId) {
        await onUpdateEvaluation(editingId, form);
      } else {
        await onCreateEvaluation(form);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_EVAL);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan evaluasi.');
    } finally {
      setSaving(false);
    }
  }

  function handleExportCsv() {
    const headers = [
      'Minggu / Tanggal',
      'Apa yang berhasil?',
      'Apa yang belum berhasil?',
      'Hambatan utama',
      'Perbaikan / solusi',
      'Komitmen minggu depan',
    ];
    const rows = filtered.map((ev) => [
      ev.mingguTanggal,
      ev.apaYangBerhasil,
      ev.apaYangBelumBerhasil,
      ev.hambatanUtama,
      ev.perbaikanSolusi,
      ev.komitmenMingguDepan,
    ]);
    downloadCsv('evaluasi_mingguan_p3h.csv', headers, rows);
  }

  const inputClass =
    'w-full px-3.5 py-2.5 text-base sm:text-sm text-slate-900 bg-white border border-slate-200 rounded-lg hover:border-slate-300 focus:border-[#1D5FA7] focus:ring-2 focus:ring-[#1D5FA7]/15 focus:outline-none transition-all';

  return (
    <div className="space-y-5">
      <SheetBanner
        meta={`TOOLS P3H · ${evaluations.length} Catatan Evaluasi`}
        title="Evaluasi Mingguan"
        subtitle="Evaluasi aktivitas rutin untuk mengetahui hal yang berhasil, hambatan utama, solusi, dan komitmen minggu berikutnya."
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
              onClick={openNew}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Evaluasi
            </button>
          </>
        }
      />

      {/* Add / Edit Evaluation Panel */}
      {showForm ? (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl overflow-hidden no-print"
        >
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display font-bold text-sm text-slate-900">
              {editingId ? 'Edit Evaluasi Mingguan' : 'Tambah Evaluasi Mingguan'}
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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  Minggu / Tanggal *
                </span>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.mingguTanggal}
                  value={form.mingguTanggal}
                  onChange={(e) => setForm({ ...form, mingguTanggal: e.target.value })}
                  placeholder="Contoh: Minggu 1 (01 - 07 Des 2026)"
                  className={inputClass}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  Apa yang berhasil?
                </span>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.evalField}
                  value={form.apaYangBerhasil}
                  onChange={(e) => setForm({ ...form, apaYangBerhasil: e.target.value })}
                  placeholder="Pencapaian prospek, kunjungan, verval, atau SH terbit..."
                  className={inputClass}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  Apa yang belum berhasil?
                </span>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.evalField}
                  value={form.apaYangBelumBerhasil}
                  onChange={(e) =>
                    setForm({ ...form, apaYangBelumBerhasil: e.target.value })
                  }
                  placeholder="Target atau rencana yang belum tercapai..."
                  className={inputClass}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">Hambatan utama</span>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.evalField}
                  value={form.hambatanUtama}
                  onChange={(e) => setForm({ ...form, hambatanUtama: e.target.value })}
                  placeholder="Kendala terbesar di lapangan / dokumen..."
                  className={inputClass}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  Perbaikan / solusi
                </span>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.evalField}
                  value={form.perbaikanSolusi}
                  onChange={(e) => setForm({ ...form, perbaikanSolusi: e.target.value })}
                  placeholder="Cara konkret mengatasi hambatan..."
                  className={inputClass}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  Komitmen minggu depan
                </span>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.evalField}
                  value={form.komitmenMingguDepan}
                  onChange={(e) =>
                    setForm({ ...form, komitmenMingguDepan: e.target.value })
                  }
                  placeholder="Target aksi nyata untuk minggu berikutnya..."
                  className={inputClass}
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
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
                    : 'Simpan Evaluasi'}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {/* Unified Evaluation Table / Mobile Cards */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari minggu, hambatan, solusi, komitmen..."
              className="w-full min-h-[44px] sm:min-h-[38px] pl-9 pr-3 py-2 text-base sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#1D5FA7] focus:outline-none transition-colors"
            />
          </div>
          <span className="text-xs text-slate-500 font-mono-tabular whitespace-nowrap">
            {filtered.length} catatan
          </span>
        </div>

        {/* Mobile Card View (< md) */}
        <div className="md:hidden divide-y divide-slate-200">
          {loading ? (
            Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="p-4 space-y-2.5 animate-pulse">
                <div className="h-4 bg-slate-100 rounded w-1/2" />
                <div className="h-12 bg-slate-100 rounded w-full" />
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div className="px-5 py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                {evaluations.length === 0
                  ? 'Belum ada catatan Evaluasi Mingguan.'
                  : 'Tidak ada evaluasi yang cocok.'}
              </p>
              {evaluations.length === 0 ? (
                <button
                  type="button"
                  onClick={openNew}
                  className="mt-3 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Tulis Evaluasi Pertama
                </button>
              ) : null}
            </div>
          ) : (
            filtered.map((ev) => (
              <article key={ev.id} className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    {ev.mingguTanggal}
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(ev)}
                      aria-label={`Edit ${ev.mingguTanggal}`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-600 bg-white border border-slate-200 rounded-lg cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ev)}
                      aria-label={`Hapus ${ev.mingguTanggal}`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center text-red-600 bg-white border border-slate-200 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  {ev.apaYangBerhasil ? (
                    <div className="bg-slate-50 rounded-lg p-2.5">
                      <p className="font-semibold text-emerald-800">Yang berhasil</p>
                      <p className="text-slate-700 mt-0.5 whitespace-pre-line leading-relaxed">
                        {ev.apaYangBerhasil}
                      </p>
                    </div>
                  ) : null}
                  {ev.apaYangBelumBerhasil ? (
                    <div className="bg-slate-50 rounded-lg p-2.5">
                      <p className="font-semibold text-slate-700">Belum berhasil</p>
                      <p className="text-slate-600 mt-0.5 whitespace-pre-line leading-relaxed">
                        {ev.apaYangBelumBerhasil}
                      </p>
                    </div>
                  ) : null}
                  {ev.hambatanUtama ? (
                    <div className="bg-slate-50 rounded-lg p-2.5">
                      <p className="font-semibold text-amber-800">Hambatan utama</p>
                      <p className="text-slate-600 mt-0.5 whitespace-pre-line leading-relaxed">
                        {ev.hambatanUtama}
                      </p>
                    </div>
                  ) : null}
                  {ev.perbaikanSolusi ? (
                    <div className="bg-slate-50 rounded-lg p-2.5">
                      <p className="font-semibold text-[#1D5FA7]">Perbaikan / solusi</p>
                      <p className="text-slate-700 mt-0.5 whitespace-pre-line leading-relaxed">
                        {ev.perbaikanSolusi}
                      </p>
                    </div>
                  ) : null}
                  {ev.komitmenMingguDepan ? (
                    <div className="bg-slate-50 rounded-lg p-2.5">
                      <p className="font-semibold text-[#0F2D5E]">Komitmen minggu depan</p>
                      <p className="text-slate-900 font-medium mt-0.5 whitespace-pre-line leading-relaxed">
                        {ev.komitmenMingguDepan}
                      </p>
                    </div>
                  ) : null}
                </div>
              </article>
            ))
          )}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto sheet-scroll">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
                <th className="px-4 py-3 font-semibold whitespace-nowrap w-44">
                  Minggu / Tanggal
                </th>
                <th className="px-4 py-3 font-semibold min-w-[200px]">
                  Apa yang berhasil?
                </th>
                <th className="px-4 py-3 font-semibold min-w-[200px]">
                  Apa yang belum berhasil?
                </th>
                <th className="px-4 py-3 font-semibold min-w-[200px]">Hambatan utama</th>
                <th className="px-4 py-3 font-semibold min-w-[200px]">
                  Perbaikan / solusi
                </th>
                <th className="px-4 py-3 font-semibold min-w-[200px]">
                  Komitmen minggu depan
                </th>
                <th className="px-3 py-3 font-semibold text-center whitespace-nowrap w-20 no-print">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={7} className="px-4 py-3.5">
                      <div className="h-4 bg-slate-100 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center">
                    <p className="text-sm font-semibold text-slate-800">
                      {evaluations.length === 0
                        ? 'Belum ada catatan Evaluasi Mingguan.'
                        : 'Tidak ada evaluasi yang cocok dengan pencarian.'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Evaluasi rutin setiap akhir minggu membantu memperbaiki strategi pendampingan P3H.
                    </p>
                    {evaluations.length === 0 ? (
                      <button
                        type="button"
                        onClick={openNew}
                        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Tulis Evaluasi Pertama
                      </button>
                    ) : null}
                  </td>
                </tr>
              ) : (
                filtered.map((ev) => (
                  <tr
                    key={ev.id}
                    className="align-top hover:bg-slate-50/90 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-semibold text-slate-900">
                      {ev.mingguTanggal}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 whitespace-pre-line leading-relaxed">
                      {ev.apaYangBerhasil || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-pre-line leading-relaxed">
                      {ev.apaYangBelumBerhasil || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-pre-line leading-relaxed">
                      {ev.hambatanUtama || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 whitespace-pre-line leading-relaxed">
                      {ev.perbaikanSolusi || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-slate-900 font-medium whitespace-pre-line leading-relaxed">
                      {ev.komitmenMingguDepan || '—'}
                    </td>
                    <td className="px-2.5 py-3 text-center whitespace-nowrap no-print">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(ev)}
                          title="Edit evaluasi"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ev)}
                          title="Hapus evaluasi"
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

      {/* Delete Modal */}
      {deleteTarget ? (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4 shadow-lg">
            <h3 className="font-display font-bold text-base text-slate-900">
              Hapus Evaluasi Mingguan?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Hapus catatan evaluasi{' '}
              <span className="font-semibold text-slate-900">
                {deleteTarget.mingguTanggal}
              </span>
              ?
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
                  void onDeleteEvaluation(id);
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
