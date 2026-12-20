import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  ClipboardPlus,
  Copy,
  Download,
  Eye,
  LayoutList,
  MessageCircle,
  Pencil,
  Plus,
  Printer,
  Search,
  Share2,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { SheetBanner } from './SheetBanner';
import {
  formatProspectCopyText,
  parseProductList,
  ProspectDetailModal,
  ProspectPreviewCard,
} from './ProspectDetailModal';
import { downloadCsv } from '../lib/workbookService';
import {
  FIELD_LIMITS,
  formatRupiah,
  PRIORITAS_OPTIONS,
  SUDAH_DIHUBUNGI_OPTIONS,
  type Prioritas,
  type Prospect,
  type ProspectInput,
  type SheetId,
  type SudahDihubungi,
} from '../types/workbook';

interface DatabasePuSheetProps {
  prospects: Prospect[];
  loading: boolean;
  externalSearch?: string;
  externalOpenProspectId?: string | null;
  onClearExternalSearch?: () => void;
  onUpdateProspect: (id: string, input: ProspectInput) => Promise<void>;
  onQuickUpdateStatus: (
    id: string,
    patch: Partial<Pick<Prospect, 'sudahDihubungi' | 'prioritas' | 'tindakLanjut'>>,
  ) => Promise<void>;
  onDeleteProspect: (id: string) => Promise<void>;
  onNavigate: (sheet: SheetId) => void;
  onCreateLogForProspect: (prospect: Prospect) => void;
  onOpenShareModal: () => void;
}

type SortKey = 'namaUsaha' | 'namaKtp' | 'areaWilayah' | 'prioritas' | 'modalUsaha';

function buildWhatsAppHref(rawNoWa: string): string | null {
  const digits = rawNoWa.replace(/[^\d]/g, '');
  if (digits.length < 8) return null;
  if (digits.startsWith('0')) return `https://wa.me/62${digits.slice(1)}`;
  if (digits.startsWith('62')) return `https://wa.me/${digits}`;
  return `https://wa.me/${digits}`;
}

export function DatabasePuSheet({
  prospects,
  loading,
  externalSearch,
  externalOpenProspectId,
  onClearExternalSearch,
  onUpdateProspect,
  onQuickUpdateStatus,
  onDeleteProspect,
  onNavigate,
  onCreateLogForProspect,
  onOpenShareModal,
}: DatabasePuSheetProps) {
  const [search, setSearch] = useState('');
  const [filterHubungi, setFilterHubungi] = useState<'Semua' | SudahDihubungi>('Semua');
  const [filterPrioritas, setFilterPrioritas] = useState<'Semua' | Prioritas>('Semua');
  const [filterArea, setFilterArea] = useState('Semua');
  const [sortKey, setSortKey] = useState<SortKey>('namaUsaha');
  const [sortAsc, setSortAsc] = useState(true);

  const [viewMode, setViewMode] = useState<'table' | 'preview'>('table');
  const [copiedAllPreview, setCopiedAllPreview] = useState(false);

  const [viewing, setViewing] = useState<Prospect | null>(null);
  const [editing, setEditing] = useState<Prospect | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Prospect | null>(null);

  useEffect(() => {
    if (externalSearch && externalSearch.trim()) {
      setSearch(externalSearch.trim());
      setFilterHubungi('Semua');
      setFilterPrioritas('Semua');
      setFilterArea('Semua');
      if (externalOpenProspectId) {
        const matched = prospects.find((item) => item.id === externalOpenProspectId);
        if (matched) {
          setViewing(matched);
        }
      }
      onClearExternalSearch?.();
    }
  }, [externalSearch, externalOpenProspectId, prospects, onClearExternalSearch]);

  const uniqueAreas = useMemo(() => {
    const set = new Set<string>();
    for (const p of prospects) {
      if (p.areaWilayah.trim()) set.add(p.areaWilayah.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [prospects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = prospects.filter((p) => {
      if (filterHubungi !== 'Semua' && p.sudahDihubungi !== filterHubungi) return false;
      if (filterPrioritas !== 'Semua' && p.prioritas !== filterPrioritas) return false;
      if (filterArea !== 'Semua' && p.areaWilayah.trim() !== filterArea) return false;
      if (!q) return true;
      return (
        p.namaUsaha.toLowerCase().includes(q) ||
        p.namaKtp.toLowerCase().includes(q) ||
        p.nik.toLowerCase().includes(q) ||
        p.noWa.toLowerCase().includes(q) ||
        p.areaWilayah.toLowerCase().includes(q) ||
        p.daftarProduk.toLowerCase().includes(q) ||
        p.noNib.toLowerCase().includes(q)
      );
    });

    const priorityRank: Record<Prioritas, number> = { Tinggi: 1, Sedang: 2, Rendah: 3 };
    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'modalUsaha') {
        cmp = (a.modalUsaha || 0) - (b.modalUsaha || 0);
      } else if (sortKey === 'prioritas') {
        cmp = priorityRank[a.prioritas] - priorityRank[b.prioritas];
      } else {
        cmp = (a[sortKey] || '').localeCompare(b[sortKey] || '');
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [prospects, search, filterHubungi, filterPrioritas, filterArea, sortKey, sortAsc]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  }

  function handleExportCsv() {
    const headers = [
      'No',
      'NIK',
      'Nama sesuai KTP',
      'Tanggal Lahir',
      'Alamat KTP',
      'Kode Pos',
      'Email',
      'No. WA',
      'Alamat Domisili Usaha',
      'No. NIB',
      'No. KBLI',
      'Bulan & Tahun Mulai Usaha',
      'Modal Usaha (Rp)',
      'Nama Usaha / Merek',
      'Daftar Nama Produk',
      'Nama Kontak (jika berbeda)',
      'Area / Wilayah Kerja',
      'Sudah Dihubungi',
      'Prioritas',
      'Potensi / Catatan',
      'Tindak Lanjut Berikutnya',
    ];
    const rows = filtered.map((p, idx) => [
      idx + 1,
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
      p.modalUsaha,
      p.namaUsaha,
      p.daftarProduk,
      p.namaKontak,
      p.areaWilayah,
      p.sudahDihubungi,
      p.prioritas,
      p.potensiCatatan,
      p.tindakLanjut,
    ]);
    downloadCsv('database_prospek_pu_p3h.csv', headers, rows);
  }

  async function handleCopyAllFilteredPreview() {
    if (filtered.length === 0) return;
    const text = filtered
      .map((item, idx) => formatProspectCopyText(item, idx))
      .join('\n\n----------------------------------------\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAllPreview(true);
      window.setTimeout(() => setCopiedAllPreview(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  }

  const totalPreviewProducts = useMemo(
    () => filtered.reduce((sum, p) => sum + parseProductList(p.daftarProduk).length, 0),
    [filtered],
  );
  const totalPreviewModal = useMemo(
    () => filtered.reduce((sum, p) => sum + (Number(p.modalUsaha) || 0), 0),
    [filtered],
  );
  const viewingIndex = useMemo(
    () => (viewing ? filtered.findIndex((item) => item.id === viewing.id) : -1),
    [viewing, filtered],
  );

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (!editing.namaUsaha.trim()) {
      setEditError('Nama Usaha / Merek wajib diisi.');
      return;
    }
    if (!editing.namaKtp.trim()) {
      setEditError('Nama sesuai KTP wajib diisi.');
      return;
    }
    setEditSaving(true);
    setEditError(null);
    try {
      await onUpdateProspect(editing.id, {
        nik: editing.nik,
        namaKtp: editing.namaKtp,
        tanggalLahir: editing.tanggalLahir,
        alamatKtp: editing.alamatKtp,
        kodePos: editing.kodePos,
        email: editing.email,
        noWa: editing.noWa,
        alamatUsaha: editing.alamatUsaha,
        noNib: editing.noNib,
        noKbli: editing.noKbli,
        mulaiUsaha: editing.mulaiUsaha,
        modalUsaha: Number(editing.modalUsaha) || 0,
        namaUsaha: editing.namaUsaha,
        daftarProduk: editing.daftarProduk,
        namaKontak: editing.namaKontak,
        areaWilayah: editing.areaWilayah,
        sudahDihubungi: editing.sudahDihubungi,
        prioritas: editing.prioritas,
        potensiCatatan: editing.potensiCatatan,
        tindakLanjut: editing.tindakLanjut,
      });
      setEditing(null);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Gagal menyimpan perubahan data PU.',
      );
    } finally {
      setEditSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    await onDeleteProspect(id);
  }

  const modalInputClass =
    'w-full px-3.5 py-2.5 text-base sm:text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:border-[#1D5FA7] focus:ring-2 focus:ring-[#1D5FA7]/15 focus:outline-none';

  return (
    <div className="space-y-5">
      <SheetBanner
        meta={`TOOLS P3H · ${prospects.length} Pelaku Usaha`}
        title="Database & Prospek Pelaku Usaha"
        subtitle="Satu baris untuk satu PU. Memuat identitas, legalitas, daftar produk, prioritas prospek, dan rencana tindak lanjut."
        actions={
          <>
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'preview' ? 'table' : 'preview'))}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'preview'
                  ? 'text-white bg-[#0F2D5E] border-[#0F2D5E] hover:bg-[#173F80]'
                  : 'text-[#0F2D5E] bg-slate-100 border-slate-200 hover:bg-slate-200/80'
              }`}
            >
              {viewMode === 'preview' ? (
                <>
                  <Table2 className="w-3.5 h-3.5" />
                  Kembali ke Tabel
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  Preview Data
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenShareModal}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 text-xs font-semibold text-[#1D5FA7] bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              Bagikan Link Form
            </button>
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
              onClick={() => onNavigate('form-pu')}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah PU
            </button>
          </>
        }
      />

      {/* Unified Surface Container: Toolbar + Mobile Cards / Desktop Data Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Toolbar */}
        <div className="p-3.5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
          <div className="relative flex-1 md:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama usaha, KTP, WA, produk, NIB..."
              className="w-full min-h-[44px] sm:min-h-[38px] pl-9 pr-9 py-2 text-base sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#1D5FA7] focus:outline-none transition-colors"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switcher: Tabel vs Preview Lengkap */}
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] sm:min-h-[30px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                Tabel
              </button>
              <button
                type="button"
                onClick={() => setViewMode('preview')}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] sm:min-h-[30px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'preview'
                    ? 'bg-white text-[#0F2D5E] font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" />
                Preview
              </button>
            </div>

            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
              {(['Semua', 'Belum', 'Sudah'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilterHubungi(status)}
                  className={`px-3 min-h-[36px] sm:min-h-[30px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filterHubungi === status
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status === 'Semua' ? 'Semua' : status}
                </button>
              ))}
            </div>

            <select
              value={filterPrioritas}
              onChange={(e) => setFilterPrioritas(e.target.value as 'Semua' | Prioritas)}
              aria-label="Filter Prioritas"
              className="px-2.5 min-h-[40px] sm:min-h-[34px] text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:border-[#1D5FA7] focus:outline-none"
            >
              <option value="Semua">Prioritas: Semua</option>
              {PRIORITAS_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  Prioritas: {p}
                </option>
              ))}
            </select>

            {uniqueAreas.length > 0 ? (
              <select
                value={filterArea}
                onChange={(e) => setFilterArea(e.target.value)}
                aria-label="Filter Area"
                className="px-2.5 min-h-[40px] sm:min-h-[34px] text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:border-[#1D5FA7] focus:outline-none max-w-[180px]"
              >
                <option value="Semua">Area: Semua</option>
                {uniqueAreas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            ) : null}

            <span className="text-xs text-slate-500 font-mono-tabular pl-1 whitespace-nowrap">
              {filtered.length} / {prospects.length}
            </span>
          </div>
        </div>

        {viewMode === 'preview' ? (
          <div className="p-4 sm:p-6 bg-[#F8FAFC] space-y-5">
            {/* Clean Summary & Utility Bar for Full Preview Mode */}
            <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span>
                  Menampilkan{' '}
                  <strong className="font-mono-tabular text-slate-900">{filtered.length}</strong>{' '}
                  Pelaku Usaha
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>
                  <strong className="font-mono-tabular text-slate-900">
                    {totalPreviewProducts}
                  </strong>{' '}
                  Total Produk
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>
                  Total Modal{' '}
                  <strong className="font-mono-tabular text-slate-900">
                    {formatRupiah(totalPreviewModal)}
                  </strong>
                </span>
              </div>

              {filtered.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                  <button
                    type="button"
                    onClick={() => void handleCopyAllFilteredPreview()}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[34px] px-3 text-xs font-semibold text-[#0F2D5E] bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copiedAllPreview ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Semua Data Disalin
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Salin Semua ({filtered.length})
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[34px] px-3 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    Cetak / PDF
                  </button>
                </div>
              ) : null}
            </div>

            {loading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 animate-pulse"
                >
                  <div className="h-5 bg-slate-100 rounded w-1/3" />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="h-10 bg-slate-100 rounded" />
                    <div className="h-10 bg-slate-100 rounded" />
                    <div className="h-10 bg-slate-100 rounded" />
                  </div>
                </div>
              ))
            ) : filtered.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl px-6 py-14 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-800">
                  {prospects.length === 0
                    ? 'Belum ada data Pelaku Usaha untuk ditampilkan.'
                    : 'Tidak ada data PU yang cocok dengan filter.'}
                </p>
                <p className="text-xs text-slate-500">
                  {prospects.length === 0
                    ? 'Isi Form Data Calon PU atau bagikan link formulir ke calon PU.'
                    : 'Ubah kata kunci pencarian atau reset filter di atas.'}
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {filtered.map((p, idx) => (
                  <ProspectPreviewCard
                    key={p.id}
                    prospect={p}
                    index={idx}
                    waHref={buildWhatsAppHref(p.noWa)}
                    onOpenFocusPreview={(target) => setViewing(target)}
                    onEdit={(target) => {
                      setEditError(null);
                      setEditing({ ...target });
                    }}
                    onCreateLog={(target) => onCreateLogForProspect(target)}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <>

        {/* Mobile Ergonomic Card View (< md) */}
        <div className="md:hidden divide-y divide-slate-200">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="p-4 space-y-2.5 animate-pulse">
                <div className="h-4 bg-slate-100 rounded w-2/3" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
                <div className="h-10 bg-slate-100 rounded w-full" />
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div className="px-5 py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                {prospects.length === 0
                  ? 'Belum ada data Pelaku Usaha.'
                  : 'Tidak ada data PU yang cocok dengan filter.'}
              </p>
              <p className="text-xs text-slate-500">
                {prospects.length === 0
                  ? 'Isi Form Data Calon PU atau bagikan link ke calon PU.'
                  : 'Coba ubah kata kunci pencarian atau reset filter.'}
              </p>
              {prospects.length === 0 ? (
                <button
                  type="button"
                  onClick={() => onNavigate('form-pu')}
                  className="mt-3 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Isi Form Data PU
                </button>
              ) : null}
            </div>
          ) : (
            filtered.map((p, idx) => {
              const waHref = buildWhatsAppHref(p.noWa);
              return (
                <article key={p.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setViewing(p)}
                      className="min-w-0 text-left group cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-[11px] text-slate-400">
                          #{idx + 1}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#1D5FA7] truncate">
                          {p.namaUsaha}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {p.namaKtp}
                        {p.areaWilayah ? ` · ${p.areaWilayah}` : ''}
                      </p>
                      {p.intakeToken ? (
                        <p className="text-[11px] font-medium text-[#1D5FA7] mt-0.5">
                          Masuk via Link Form PU · Ketuk untuk detail lengkap
                        </p>
                      ) : null}
                    </button>
                    <span className="text-xs font-mono-tabular font-semibold text-slate-700 shrink-0">
                      {formatRupiah(p.modalUsaha)}
                    </span>
                  </div>

                  {/* Key Metadata */}
                  <div className="text-xs text-slate-600 space-y-1 bg-slate-50/80 rounded-lg px-3 py-2.5">
                    {p.daftarProduk ? (
                      <p className="leading-relaxed">
                        <span className="font-semibold text-slate-700">Produk: </span>
                        {p.daftarProduk}
                      </p>
                    ) : null}
                    <p className="font-mono-tabular text-[11px] text-slate-500">
                      WA: {p.noWa || '—'} · NIB: {p.noNib || 'Belum ada'}
                    </p>
                    {p.tindakLanjut ? (
                      <p className="text-slate-700">
                        <span className="font-semibold">Tindak lanjut: </span>
                        {p.tindakLanjut}
                      </p>
                    ) : null}
                  </div>

                  {/* Quick Inline Status & Priority Selectors */}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-500">
                        Sudah Dihubungi
                      </span>
                      <select
                        value={p.sudahDihubungi}
                        onChange={(e) =>
                          void onQuickUpdateStatus(p.id, {
                            sudahDihubungi: e.target.value as SudahDihubungi,
                          })
                        }
                        className={`w-full min-h-[42px] px-2.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:border-[#1D5FA7] focus:outline-none ${
                          p.sudahDihubungi === 'Sudah' ? 'text-emerald-700' : 'text-slate-700'
                        }`}
                      >
                        {SUDAH_DIHUBUNGI_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-500">Prioritas</span>
                      <select
                        value={p.prioritas}
                        onChange={(e) =>
                          void onQuickUpdateStatus(p.id, {
                            prioritas: e.target.value as Prioritas,
                          })
                        }
                        className={`w-full min-h-[42px] px-2.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:border-[#1D5FA7] focus:outline-none ${
                          p.prioritas === 'Tinggi'
                            ? 'text-red-700'
                            : p.prioritas === 'Sedang'
                              ? 'text-amber-700'
                              : 'text-slate-700'
                        }`}
                      >
                        {PRIORITAS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Mobile 44px Quick Action Row */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setViewing(p)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4 shrink-0" />
                      Preview
                    </button>

                    {waHref ? (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        WA
                      </a>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => onCreateLogForProspect(p)}
                      aria-label={`Catat log ${p.namaUsaha}`}
                      title="Catat Log"
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#0F2D5E] bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      <ClipboardPlus className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditing({ ...p })}
                      aria-label={`Edit ${p.namaUsaha}`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer shrink-0"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      aria-label={`Hapus ${p.namaUsaha}`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 hover:text-red-600 bg-white border border-slate-200 hover:bg-red-50 rounded-lg cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* High-Density Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto sheet-scroll">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="px-3.5 py-3 font-semibold text-center w-10 whitespace-nowrap">
                  No
                </th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('namaUsaha')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Nama Usaha / Merek
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </button>
                </th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('namaKtp')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Nama sesuai KTP
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </button>
                </th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">NIK</th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Tanggal Lahir</th>
                <th className="px-3.5 py-3 font-semibold min-w-[180px]">Alamat KTP</th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Kode Pos</th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Email</th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">No. WA</th>
                <th className="px-3.5 py-3 font-semibold min-w-[180px]">
                  Alamat Domisili Usaha
                </th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">No. NIB</th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">No. KBLI</th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Mulai Usaha</th>
                <th className="px-3.5 py-3 font-semibold text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('modalUsaha')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Modal Usaha
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </button>
                </th>
                <th className="px-3.5 py-3 font-semibold min-w-[200px]">
                  Daftar Nama Produk
                </th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                  Nama Kontak
                </th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('areaWilayah')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Area / Wilayah
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </button>
                </th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                  Sudah Dihubungi
                </th>
                <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('prioritas')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Prioritas
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </button>
                </th>
                <th className="px-3.5 py-3 font-semibold min-w-[180px]">
                  Potensi / Catatan
                </th>
                <th className="px-3.5 py-3 font-semibold min-w-[180px]">
                  Tindak Lanjut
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
                    <td colSpan={22} className="px-4 py-3.5">
                      <div className="h-4 bg-slate-100 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={22} className="px-6 py-14 text-center">
                    <p className="text-sm font-semibold text-slate-800">
                      {prospects.length === 0
                        ? 'Belum ada data Pelaku Usaha di Database PU.'
                        : 'Tidak ada data PU yang cocok dengan filter pencarian.'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {prospects.length === 0
                        ? 'Isi Form Data Calon PU untuk menambahkan baris pertama ke Database PU.'
                        : 'Ubah kata kunci pencarian atau reset filter untuk melihat data lainnya.'}
                    </p>
                    {prospects.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('form-pu')}
                        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Isi Form Data PU
                      </button>
                    ) : null}
                  </td>
                </tr>
              ) : (
                filtered.map((p, idx) => (
                  <tr
                    key={p.id}
                    className="hover:bg-slate-50/90 transition-colors align-top group"
                  >
                    <td className="px-3.5 py-3 text-center font-mono-tabular text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="px-3.5 py-3 font-semibold text-slate-900 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setViewing(p)}
                        className="text-left hover:text-[#1D5FA7] transition-colors cursor-pointer"
                      >
                        <div>{p.namaUsaha}</div>
                        {p.intakeToken ? (
                          <div className="text-[11px] font-normal text-[#1D5FA7]">
                            via Link Form PU
                          </div>
                        ) : null}
                      </button>
                    </td>
                    <td className="px-3.5 py-3 text-slate-800 whitespace-nowrap">
                      {p.namaKtp}
                    </td>
                    <td className="px-3.5 py-3 font-mono-tabular whitespace-nowrap text-slate-600">
                      {p.nik || '—'}
                    </td>
                    <td className="px-3.5 py-3 font-mono-tabular whitespace-nowrap text-slate-600">
                      {p.tanggalLahir || '—'}
                    </td>
                    <td className="px-3.5 py-3 text-slate-600 max-w-[220px]">
                      {p.alamatKtp || '—'}
                    </td>
                    <td className="px-3.5 py-3 font-mono-tabular whitespace-nowrap text-slate-600">
                      {p.kodePos || '—'}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-slate-600">
                      {p.email || '—'}
                    </td>
                    <td className="px-3.5 py-3 font-mono-tabular whitespace-nowrap text-slate-800">
                      {p.noWa || '—'}
                    </td>
                    <td className="px-3.5 py-3 text-slate-600 max-w-[220px]">
                      {p.alamatUsaha || '—'}
                    </td>
                    <td className="px-3.5 py-3 font-mono-tabular whitespace-nowrap text-slate-700">
                      {p.noNib || 'Belum ada'}
                    </td>
                    <td className="px-3.5 py-3 font-mono-tabular whitespace-nowrap text-slate-600">
                      {p.noKbli || '—'}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-slate-600">
                      {p.mulaiUsaha || '—'}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono-tabular whitespace-nowrap text-slate-800">
                      {formatRupiah(p.modalUsaha)}
                    </td>
                    <td className="px-3.5 py-3 text-slate-700 max-w-[260px]">
                      {p.daftarProduk || '—'}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-slate-600">
                      {p.namaKontak || '—'}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-slate-700">
                      {p.areaWilayah || '—'}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <select
                        value={p.sudahDihubungi}
                        onChange={(e) =>
                          void onQuickUpdateStatus(p.id, {
                            sudahDihubungi: e.target.value as SudahDihubungi,
                          })
                        }
                        aria-label={`Status dihubungi ${p.namaUsaha}`}
                        className={`px-2 py-1 text-xs font-medium bg-white border border-slate-200 rounded-md cursor-pointer focus:border-[#1D5FA7] focus:outline-none ${
                          p.sudahDihubungi === 'Sudah'
                            ? 'text-emerald-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {SUDAH_DIHUBUNGI_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <select
                        value={p.prioritas}
                        onChange={(e) =>
                          void onQuickUpdateStatus(p.id, {
                            prioritas: e.target.value as Prioritas,
                          })
                        }
                        aria-label={`Prioritas ${p.namaUsaha}`}
                        className={`px-2 py-1 text-xs font-medium bg-white border border-slate-200 rounded-md cursor-pointer focus:border-[#1D5FA7] focus:outline-none ${
                          p.prioritas === 'Tinggi'
                            ? 'text-red-700'
                            : p.prioritas === 'Sedang'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                        }`}
                      >
                        {PRIORITAS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3.5 py-3 text-slate-600 max-w-[220px]">
                      {p.potensiCatatan || '—'}
                    </td>
                    <td className="px-3.5 py-3 text-slate-800 max-w-[220px]">
                      {p.tindakLanjut || '—'}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap sticky right-0 bg-white group-hover:bg-slate-50 border-l border-slate-100 no-print">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewing(p)}
                          title="Lihat detail lengkap data PU"
                          className="p-1.5 text-[#0F2D5E] hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onCreateLogForProspect(p)}
                          title="Catat aktivitas harian untuk PU ini"
                          className="p-1.5 text-[#1D5FA7] hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        >
                          <ClipboardPlus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing({ ...p })}
                          title="Edit data PU"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          title="Hapus data PU"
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
          </>
        )}
      </div>

      {/* Full Detail Modal (Matches Form Sections 01, 02 & 03 with Prev/Next navigation) */}
      {viewing ? (
        <ProspectDetailModal
          prospect={viewing}
          currentIndex={viewingIndex >= 0 ? viewingIndex : undefined}
          totalCount={viewingIndex >= 0 ? filtered.length : undefined}
          onPrev={
            viewingIndex > 0 ? () => setViewing(filtered[viewingIndex - 1]) : undefined
          }
          onNext={
            viewingIndex >= 0 && viewingIndex < filtered.length - 1
              ? () => setViewing(filtered[viewingIndex + 1])
              : undefined
          }
          waHref={buildWhatsAppHref(viewing.noWa)}
          onClose={() => setViewing(null)}
          onEdit={(target) => {
            setEditError(null);
            setEditing({ ...target });
          }}
          onCreateLog={(target) => onCreateLogForProspect(target)}
        />
      ) : null}

      {/* Edit Modal (Bottom sheet on mobile, centered dialog on desktop) */}
      {editing ? (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white border-t sm:border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl pb-safe">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  Edit Data Pelaku Usaha
                </h3>
                <p className="text-xs text-slate-500">{editing.namaUsaha}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                aria-label="Tutup form edit"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="overflow-y-auto p-5 sm:p-6 space-y-4 text-xs">
              {editError ? (
                <div className="px-3.5 py-2.5 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg">
                  {editError}
                </div>
              ) : null}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Nama Usaha / Merek *</span>
                  <input
                    required
                    maxLength={FIELD_LIMITS.namaUsaha}
                    value={editing.namaUsaha}
                    onChange={(e) => setEditing({ ...editing, namaUsaha: e.target.value })}
                    className={modalInputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Nama sesuai KTP *</span>
                  <input
                    required
                    maxLength={FIELD_LIMITS.namaKtp}
                    value={editing.namaKtp}
                    onChange={(e) => setEditing({ ...editing, namaKtp: e.target.value })}
                    className={modalInputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">NIK</span>
                  <input
                    inputMode="numeric"
                    maxLength={FIELD_LIMITS.nik}
                    value={editing.nik}
                    onChange={(e) => setEditing({ ...editing, nik: e.target.value })}
                    className={`${modalInputClass} font-mono-tabular`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Tanggal Lahir</span>
                  <input
                    type="date"
                    value={editing.tanggalLahir}
                    onChange={(e) => setEditing({ ...editing, tanggalLahir: e.target.value })}
                    className={`${modalInputClass} font-mono-tabular`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">No. WA</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    maxLength={FIELD_LIMITS.noWa}
                    value={editing.noWa}
                    onChange={(e) => setEditing({ ...editing, noWa: e.target.value })}
                    className={`${modalInputClass} font-mono-tabular`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Email</span>
                  <input
                    maxLength={FIELD_LIMITS.email}
                    value={editing.email}
                    onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                    className={modalInputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">No. NIB</span>
                  <input
                    maxLength={FIELD_LIMITS.noNib}
                    value={editing.noNib}
                    onChange={(e) => setEditing({ ...editing, noNib: e.target.value })}
                    className={`${modalInputClass} font-mono-tabular`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">No. KBLI</span>
                  <input
                    maxLength={FIELD_LIMITS.noKbli}
                    value={editing.noKbli}
                    onChange={(e) => setEditing({ ...editing, noKbli: e.target.value })}
                    className={`${modalInputClass} font-mono-tabular`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Bulan & Tahun Mulai Usaha</span>
                  <input
                    maxLength={FIELD_LIMITS.mulaiUsaha}
                    value={editing.mulaiUsaha}
                    onChange={(e) => setEditing({ ...editing, mulaiUsaha: e.target.value })}
                    className={modalInputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Modal Usaha (Rp)</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={editing.modalUsaha}
                    onChange={(e) =>
                      setEditing({ ...editing, modalUsaha: Number(e.target.value) || 0 })
                    }
                    className={`${modalInputClass} font-mono-tabular`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Area / Wilayah Kerja</span>
                  <input
                    maxLength={FIELD_LIMITS.areaWilayah}
                    value={editing.areaWilayah}
                    onChange={(e) => setEditing({ ...editing, areaWilayah: e.target.value })}
                    className={modalInputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Kode Pos</span>
                  <input
                    inputMode="numeric"
                    maxLength={FIELD_LIMITS.kodePos}
                    value={editing.kodePos}
                    onChange={(e) => setEditing({ ...editing, kodePos: e.target.value })}
                    className={`${modalInputClass} font-mono-tabular`}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Alamat KTP</span>
                  <textarea
                    rows={2}
                    maxLength={FIELD_LIMITS.alamatKtp}
                    value={editing.alamatKtp}
                    onChange={(e) => setEditing({ ...editing, alamatKtp: e.target.value })}
                    className={modalInputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Alamat Domisili Usaha</span>
                  <textarea
                    rows={2}
                    maxLength={FIELD_LIMITS.alamatUsaha}
                    value={editing.alamatUsaha}
                    onChange={(e) => setEditing({ ...editing, alamatUsaha: e.target.value })}
                    className={modalInputClass}
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Daftar Nama Produk</span>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.daftarProduk}
                  value={editing.daftarProduk}
                  onChange={(e) => setEditing({ ...editing, daftarProduk: e.target.value })}
                  className={modalInputClass}
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Nama Kontak</span>
                  <input
                    maxLength={FIELD_LIMITS.namaKontak}
                    value={editing.namaKontak}
                    onChange={(e) => setEditing({ ...editing, namaKontak: e.target.value })}
                    className={modalInputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Sudah Dihubungi</span>
                  <select
                    value={editing.sudahDihubungi}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        sudahDihubungi: e.target.value as SudahDihubungi,
                      })
                    }
                    className={modalInputClass}
                  >
                    {SUDAH_DIHUBUNGI_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Prioritas</span>
                  <select
                    value={editing.prioritas}
                    onChange={(e) =>
                      setEditing({ ...editing, prioritas: e.target.value as Prioritas })
                    }
                    className={modalInputClass}
                  >
                    {PRIORITAS_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Potensi / Catatan</span>
                  <textarea
                    rows={2}
                    maxLength={FIELD_LIMITS.potensiCatatan}
                    value={editing.potensiCatatan}
                    onChange={(e) =>
                      setEditing({ ...editing, potensiCatatan: e.target.value })
                    }
                    className={modalInputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Tindak Lanjut Berikutnya</span>
                  <textarea
                    rows={2}
                    maxLength={FIELD_LIMITS.tindakLanjut}
                    value={editing.tindakLanjut}
                    onChange={(e) => setEditing({ ...editing, tindakLanjut: e.target.value })}
                    className={modalInputClass}
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setEditError(null);
                  }}
                  className="flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {editSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Delete Confirmation Modal */}
      {deleteTarget ? (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4 shadow-xl">
            <h3 className="font-display font-bold text-base text-slate-900">
              Hapus Data Pelaku Usaha?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Anda akan menghapus baris{' '}
              <span className="font-semibold text-slate-900">{deleteTarget.namaUsaha}</span> (
              {deleteTarget.namaKtp}) dari Database PU. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                className="flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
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
