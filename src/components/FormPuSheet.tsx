import React, { useState } from 'react';
import {
  Check,
  Copy,
  Plus,
  RotateCcw,
  Save,
  Share2,
  Trash2,
} from 'lucide-react';
import { SheetBanner } from './SheetBanner';
import {
  FIELD_LIMITS,
  PRIORITAS_OPTIONS,
  SUDAH_DIHUBUNGI_OPTIONS,
  type Prioritas,
  type ProspectInput,
  type SheetId,
  type SudahDihubungi,
} from '../types/workbook';

interface FormPuSheetProps {
  onCreateProspect: (input: ProspectInput) => Promise<string>;
  onNavigate: (sheet: SheetId) => void;
  onOpenShareModal: () => void;
}

interface FormState {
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
  modalUsaha: string;
  namaUsaha: string;
  namaKontak: string;
  areaWilayah: string;
  sudahDihubungi: SudahDihubungi;
  prioritas: Prioritas;
  potensiCatatan: string;
  tindakLanjut: string;
}

const INITIAL_FORM: FormState = {
  nik: '',
  namaKtp: '',
  tanggalLahir: '',
  alamatKtp: '',
  kodePos: '',
  email: '',
  noWa: '',
  alamatUsaha: '',
  noNib: '',
  noKbli: '',
  mulaiUsaha: '',
  modalUsaha: '',
  namaUsaha: '',
  namaKontak: '',
  areaWilayah: '',
  sudahDihubungi: 'Belum',
  prioritas: 'Sedang',
  potensiCatatan: '',
  tindakLanjut: '',
};

export function FormPuSheet({
  onCreateProspect,
  onNavigate,
  onOpenShareModal,
}: FormPuSheetProps) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [produkList, setProdukList] = useState<string[]>(['', '', '']);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedTsv, setCopiedTsv] = useState(false);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError(null);
  }

  function updateProduct(index: number, value: string) {
    setProdukList((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  }

  function addProductRow() {
    if (produkList.length >= 25) return;
    setProdukList((prev) => [...prev, '']);
  }

  function removeProductRow(index: number) {
    if (produkList.length <= 1) {
      setProdukList(['']);
      return;
    }
    setProdukList((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleReset() {
    setForm(INITIAL_FORM);
    setProdukList(['', '', '']);
    setError(null);
    setSuccessMsg(null);
  }

  function buildPayload(): ProspectInput {
    const joinedProduk = produkList
      .map((p) => p.trim())
      .filter(Boolean)
      .join('; ');
    return {
      nik: form.nik.trim(),
      namaKtp: form.namaKtp.trim(),
      tanggalLahir: form.tanggalLahir.trim(),
      alamatKtp: form.alamatKtp.trim(),
      kodePos: form.kodePos.trim(),
      email: form.email.trim(),
      noWa: form.noWa.trim(),
      alamatUsaha: form.alamatUsaha.trim(),
      noNib: form.noNib.trim(),
      noKbli: form.noKbli.trim(),
      mulaiUsaha: form.mulaiUsaha.trim(),
      modalUsaha: Math.max(0, Number(form.modalUsaha.replace(/[^\d]/g, '')) || 0),
      namaUsaha: form.namaUsaha.trim(),
      daftarProduk: joinedProduk,
      namaKontak: form.namaKontak.trim(),
      areaWilayah: form.areaWilayah.trim(),
      sudahDihubungi: form.sudahDihubungi,
      prioritas: form.prioritas,
      potensiCatatan: form.potensiCatatan.trim(),
      tindakLanjut: form.tindakLanjut.trim(),
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = buildPayload();
    if (!payload.namaKtp) {
      setError('Nama sesuai KTP wajib diisi.');
      return;
    }
    if (!payload.namaUsaha) {
      setError('Nama Usaha / Merek wajib diisi.');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await onCreateProspect(payload);
      setSuccessMsg(
        `Data "${payload.namaUsaha}" (${payload.namaKtp}) berhasil disimpan ke Database PU.`,
      );
      setForm(INITIAL_FORM);
      setProdukList(['', '', '']);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data PU.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyTsv() {
    const p = buildPayload();
    const row = [
      p.nik,
      p.namaKtp,
      p.tanggalLahir,
      p.alamatKtp,
      p.kodePos,
      p.email,
      p.noWa,
      p.alamatUsaha,
      p.noNib,
      p.noKbli,
      p.mulaiUsaha,
      String(p.modalUsaha),
      p.namaUsaha,
      p.daftarProduk,
      p.namaKontak,
      p.areaWilayah,
      p.sudahDihubungi,
      p.prioritas,
      p.potensiCatatan,
      p.tindakLanjut,
    ].join('\t');
    try {
      await navigator.clipboard.writeText(row);
      setCopiedTsv(true);
      window.setTimeout(() => setCopiedTsv(false), 2000);
    } catch {
      setError('Gagal menyalin ke clipboard.');
    }
  }

  const inputClass =
    'w-full px-3.5 py-2.5 text-base sm:text-sm text-slate-900 bg-white border border-slate-200 rounded-lg hover:border-slate-300 focus:border-[#1D5FA7] focus:ring-2 focus:ring-[#1D5FA7]/15 focus:outline-none transition-all placeholder:text-slate-400';

  return (
    <div className="space-y-5 sm:space-y-6">
      <SheetBanner
        meta="TOOLS P3H · Pendataan Awal"
        title="Form Input Data Calon Pelaku Usaha"
        subtitle="Lengkapi identitas, legalitas, alamat, modal, dan daftar produk calon PU. Data langsung tersimpan ke satu baris baru di Database PU."
        actions={
          <>
            <button
              type="button"
              onClick={onOpenShareModal}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              Bagikan Link Form PU
            </button>
            <button
              type="button"
              onClick={handleCopyTsv}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedTsv ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-500" />
              )}
              {copiedTsv ? 'Baris Disalin' : 'Salin Baris Excel'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              Reset
            </button>
          </>
        }
      />

      {successMsg ? (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-sm">
          <span className="font-medium">{successMsg}</span>
          <button
            type="button"
            onClick={() => onNavigate('database-pu')}
            className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 underline whitespace-nowrap cursor-pointer"
          >
            Buka Database PU →
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm font-medium">
          {error}
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden"
      >
        {/* Section 01: Identitas & Kontak */}
        <div className="p-6 space-y-5">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E]">
              01.
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Identitas & Kontak Calon Pelaku Usaha
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Sesuaikan penulisan NIK, nama lengkap, dan alamat dengan dokumen KTP.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Nama sesuai KTP <span className="text-red-600">*</span>
              </span>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.namaKtp}
                value={form.namaKtp}
                onChange={(e) => updateField('namaKtp', e.target.value)}
                placeholder="Nama lengkap pemilik usaha"
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">NIK (16 Digit)</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={FIELD_LIMITS.nik}
                value={form.nik}
                onChange={(e) => updateField('nik', e.target.value)}
                placeholder="3273011205880004"
                className={`${inputClass} font-mono-tabular`}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Tanggal Lahir</span>
              <input
                type="date"
                value={form.tanggalLahir}
                onChange={(e) => updateField('tanggalLahir', e.target.value)}
                className={`${inputClass} font-mono-tabular`}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">No. WhatsApp</span>
              <input
                type="tel"
                inputMode="tel"
                maxLength={FIELD_LIMITS.noWa}
                value={form.noWa}
                onChange={(e) => updateField('noWa', e.target.value)}
                placeholder="0812xxxxxxxx"
                className={`${inputClass} font-mono-tabular`}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Email</span>
              <input
                type="email"
                inputMode="email"
                maxLength={FIELD_LIMITS.email}
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="email.usaha@domain.com"
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Kode Pos</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={FIELD_LIMITS.kodePos}
                value={form.kodePos}
                onChange={(e) => updateField('kodePos', e.target.value)}
                placeholder="40131"
                className={`${inputClass} font-mono-tabular`}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Alamat KTP</span>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.alamatKtp}
                value={form.alamatKtp}
                onChange={(e) => updateField('alamatKtp', e.target.value)}
                placeholder="Jalan, RT/RW, Kelurahan, Kecamatan, Kota/Kabupaten"
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Alamat Domisili Usaha
              </span>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.alamatUsaha}
                value={form.alamatUsaha}
                onChange={(e) => updateField('alamatUsaha', e.target.value)}
                placeholder="Lokasi dapur produksi atau gerai usaha saat ini"
                className={inputClass}
              />
            </label>
          </div>
        </div>

        {/* Section 02: Profil Usaha, Legalitas & Daftar Produk */}
        <div className="p-6 space-y-5">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E]">
              02.
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Profil Usaha, Legalitas & Daftar Produk
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Catat NIB, KBLI, modal usaha, dan seluruh nama produk yang akan didaftarkan sertifikasi halal.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1.5 lg:col-span-2">
              <span className="text-xs font-semibold text-slate-700">
                Nama Usaha / Merek <span className="text-red-600">*</span>
              </span>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.namaUsaha}
                value={form.namaUsaha}
                onChange={(e) => updateField('namaUsaha', e.target.value)}
                placeholder="Nama merek dagang atau usaha"
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Modal Usaha (Rp)
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={1000000000000}
                value={form.modalUsaha}
                onChange={(e) => updateField('modalUsaha', e.target.value)}
                placeholder="25000000"
                className={`${inputClass} font-mono-tabular`}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">No. NIB</span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.noNib}
                value={form.noNib}
                onChange={(e) => updateField('noNib', e.target.value)}
                placeholder="Kosongkan jika belum ada"
                className={`${inputClass} font-mono-tabular`}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">No. KBLI</span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.noKbli}
                value={form.noKbli}
                onChange={(e) => updateField('noKbli', e.target.value)}
                placeholder="Contoh: 10710"
                className={`${inputClass} font-mono-tabular`}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Bulan & Tahun Mulai Usaha
              </span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.mulaiUsaha}
                value={form.mulaiUsaha}
                onChange={(e) => updateField('mulaiUsaha', e.target.value)}
                placeholder="Contoh: Maret 2022"
                className={inputClass}
              />
            </label>
          </div>

          {/* Multi-row Daftar Nama Produk */}
          <div className="pt-2 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-700">Daftar Nama Produk</p>
                <p className="text-xs text-slate-500">
                  Tambahkan satu baris per varian produk yang diajukan.
                </p>
              </div>
              <button
                type="button"
                onClick={addProductRow}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] sm:min-h-[34px] px-3 text-xs font-semibold text-[#1D5FA7] bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Produk
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {produkList.map((prod, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-6 text-right text-xs font-mono-tabular text-slate-400 shrink-0">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={prod}
                    onChange={(e) => updateProduct(idx, e.target.value)}
                    placeholder={`Nama produk ke-${idx + 1}`}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => removeProductRow(idx)}
                    title="Hapus baris produk"
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Section 03: Prioritas Prospek & Tindak Lanjut */}
        <div className="p-6 space-y-5">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E]">
              03.
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Prioritas Prospek & Tindak Lanjut P3H
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tentukan wilayah kerja, status komunikasi, prioritas, dan rencana aksi berikutnya.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Nama Kontak (jika berbeda)
              </span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.namaKontak}
                value={form.namaKontak}
                onChange={(e) => updateField('namaKontak', e.target.value)}
                placeholder="Penanggung jawab harian"
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Area / Wilayah Kerja
              </span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.areaWilayah}
                value={form.areaWilayah}
                onChange={(e) => updateField('areaWilayah', e.target.value)}
                placeholder="Kec. Coblong - Bandung"
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Sudah Dihubungi
              </span>
              <select
                value={form.sudahDihubungi}
                onChange={(e) =>
                  updateField('sudahDihubungi', e.target.value as SudahDihubungi)
                }
                className={inputClass}
              >
                {SUDAH_DIHUBUNGI_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Prioritas</span>
              <select
                value={form.prioritas}
                onChange={(e) => updateField('prioritas', e.target.value as Prioritas)}
                className={inputClass}
              >
                {PRIORITAS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Potensi / Catatan Lapangan
              </span>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.potensiCatatan}
                value={form.potensiCatatan}
                onChange={(e) => updateField('potensiCatatan', e.target.value)}
                placeholder="Kesiapan bahan baku, kelengkapan NIB, atau potensi sertifikasi"
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Tindak Lanjut Berikutnya
              </span>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.tindakLanjut}
                value={form.tindakLanjut}
                onChange={(e) => updateField('tindakLanjut', e.target.value)}
                placeholder="Contoh: Jadwalkan kunjungan verifikasi hari Kamis"
                className={inputClass}
              />
            </label>
          </div>
        </div>

        {/* Footer Submit Bar */}
        <div className="bg-slate-50 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Alur kerja: lengkapi form ini → simpan ke Database PU → catat aktivitas pada Log Harian.
          </p>
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] sm:min-h-[42px] px-5 text-sm font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan ke Database PU'}
          </button>
        </div>
      </form>
    </div>
  );
}
