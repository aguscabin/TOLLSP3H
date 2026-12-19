import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import {
  fetchPublicIntakeLink,
  submitPublicProspect,
} from '../lib/workbookService';
import {
  FIELD_LIMITS,
  type PublicIntakeLink,
  type PublicProspectSubmission,
} from '../types/workbook';

interface PublicProspectFormProps {
  token: string;
  isPreview?: boolean;
  onExitPreview?: () => void;
}

interface PublicFormState {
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
}

const INITIAL_STATE: PublicFormState = {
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
};

export function PublicProspectForm({
  token,
  isPreview = false,
  onExitPreview,
}: PublicProspectFormProps) {
  const [link, setLink] = useState<PublicIntakeLink | null>(null);
  const [loadingLink, setLoadingLink] = useState(true);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [form, setForm] = useState<PublicFormState>(INITIAL_STATE);
  const [produkList, setProdukList] = useState<string[]>(['', '', '']);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    namaUsaha: string;
    namaKtp: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingLink(true);
      setLinkError(null);
      try {
        const result = await fetchPublicIntakeLink(token);
        if (cancelled) return;
        if (!result) {
          setLinkError('Tautan formulir tidak ditemukan atau sudah tidak berlaku.');
        } else if (!result.active) {
          setLinkError(
            'Formulir pendaftaran untuk tautan ini sedang dinonaktifkan oleh Pendamping P3H.',
          );
        } else {
          setLink(result);
        }
      } catch {
        if (!cancelled) {
          setLinkError('Gagal memuat formulir. Periksa koneksi internet Anda lalu coba lagi.');
        }
      } finally {
        if (!cancelled) setLoadingLink(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  function updateField<K extends keyof PublicFormState>(key: K, value: PublicFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (submitError) setSubmitError(null);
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!link) return;
    const namaKtp = form.namaKtp.trim();
    const namaUsaha = form.namaUsaha.trim();
    if (!namaKtp) {
      setSubmitError('Nama sesuai KTP wajib diisi.');
      return;
    }
    if (!namaUsaha) {
      setSubmitError('Nama Usaha / Merek wajib diisi.');
      return;
    }

    const joinedProduk = produkList
      .map((p) => p.trim())
      .filter(Boolean)
      .join('; ');

    const payload: PublicProspectSubmission = {
      nik: form.nik.trim(),
      namaKtp,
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
      namaUsaha,
      daftarProduk: joinedProduk,
    };

    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitPublicProspect(link, payload);
      setSubmittedInfo({ namaUsaha, namaKtp });
      setForm(INITIAL_STATE);
      setProdukList(['', '', '']);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSubmitError(
        'Gagal mengirim data. Pastikan koneksi stabil dan tautan formulir masih aktif.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    'w-full px-3.5 py-2.5 text-base sm:text-sm text-slate-900 bg-white border border-slate-200 rounded-lg hover:border-slate-300 focus:border-[#1D5FA7] focus:ring-2 focus:ring-[#1D5FA7]/15 focus:outline-none transition-all placeholder:text-slate-400';

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {isPreview && onExitPreview ? (
        <div className="bg-[#0F2D5E] text-white px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
          <span>
            Mode Pratinjau — Ini adalah tampilan formulir publik (Poin 1 & 2) yang dilihat Calon PU.
          </span>
          <button
            type="button"
            onClick={onExitPreview}
            className="inline-flex items-center gap-1.5 px-3 py-1 font-semibold bg-white/15 hover:bg-white/25 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Dashboard
          </button>
        </div>
      ) : null}

      {/* Minimal Top Bar */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 h-14 flex items-center justify-between">
        <span className="font-display text-lg font-bold text-[#0F2D5E] tracking-tight">
          TOOLS P3H
        </span>
        {link?.p3hDisplayName ? (
          <span className="text-xs text-slate-500 truncate max-w-[240px]">
            Pendamping: <strong className="text-slate-800">{link.p3hDisplayName}</strong>
          </span>
        ) : null}
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {loadingLink ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            Memuat formulir pendataan Calon Pelaku Usaha...
          </div>
        ) : linkError || !link ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
            <h1 className="font-display text-xl font-bold text-slate-900">
              Formulir Tidak Tersedia
            </h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              {linkError || 'Tautan formulir tidak valid.'}
            </p>
            <p className="text-xs text-slate-500">
              Silakan hubungi Pendamping P3H Anda untuk mendapatkan tautan formulir yang aktif.
            </p>
          </div>
        ) : submittedInfo ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold text-slate-900">
                Data Berhasil Dikirim
              </h1>
              <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                Terima kasih, <strong className="text-slate-900">{submittedInfo.namaKtp}</strong>. Data usaha{' '}
                <strong className="text-slate-900">{submittedInfo.namaUsaha}</strong> telah otomatis tercatat di Database & Prospek Pendamping P3H
                {link.p3hDisplayName ? ` (${link.p3hDisplayName})` : ''}.
              </p>
            </div>
            <p className="text-xs text-slate-500">
              Pendamping P3H akan meninjau data Anda dan menghubungi Anda melalui WhatsApp untuk langkah sertifikasi halal berikutnya.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setSubmittedInfo(null)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Isi Data Usaha Lainnya
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Clean Header */}
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-500">
                Formulir Pendataan Sertifikasi Halal
                {link.defaultArea ? ` · Wilayah ${link.defaultArea}` : ''}
              </p>
              <h1
                className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Formulir Data Calon Pelaku Usaha
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Silakan lengkapi data identitas, kontak, legalitas usaha, dan daftar seluruh produk Anda. Data yang dikirim langsung diterima oleh Pendamping P3H.
              </p>
            </div>

            {submitError ? (
              <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm font-medium">
                {submitError}
              </div>
            ) : null}

            <form
              onSubmit={handleSubmit}
              className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden"
            >
              {/* Point 01: Identitas & Kontak Calon Pelaku Usaha */}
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
                      Isi sesuai KTP dan nomor WhatsApp aktif untuk kemudahan komunikasi.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      placeholder="email.anda@domain.com"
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      placeholder="Lokasi produksi atau tempat usaha saat ini"
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>

              {/* Point 02: Profil Usaha, Legalitas & Daftar Produk */}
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
                      Cantumkan nama merek usaha, data NIB/KBLI (jika sudah ada), modal usaha, dan daftar seluruh produk.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1.5 sm:col-span-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Nama Usaha / Merek <span className="text-red-600">*</span>
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.namaUsaha}
                      value={form.namaUsaha}
                      onChange={(e) => updateField('namaUsaha', e.target.value)}
                      placeholder="Nama usaha atau merek dagang produk Anda"
                      className={inputClass}
                    />
                  </label>

                  <label className="space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700">No. NIB</span>
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.noNib}
                      value={form.noNib}
                      onChange={(e) => updateField('noNib', e.target.value)}
                      placeholder="Kosongkan jika belum memiliki NIB"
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
                      placeholder="Contoh: 25000000"
                      className={`${inputClass} font-mono-tabular`}
                    />
                  </label>
                </div>

                {/* Daftar Nama Produk */}
                <div className="pt-2 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-700">Daftar Nama Produk</p>
                      <p className="text-xs text-slate-500">
                        Tulis setiap varian produk yang ingin didaftarkan sertifikasi halal.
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

                  <div className="space-y-2.5">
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

              {/* Submit Footer */}
              <div className="bg-slate-50 px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Data yang dikirim dijaga kerahasiaannya untuk proses pendampingan sertifikasi halal.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] sm:min-h-[42px] px-5 text-sm font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Mengirim Data...' : 'Kirim Data Calon PU'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      <footer className="py-6 text-center text-xs text-slate-400">
        TOOLS P3H · Formulir Pendataan Calon Pelaku Usaha
      </footer>
    </div>
  );
}
