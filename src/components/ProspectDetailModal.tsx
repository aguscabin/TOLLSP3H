import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardPlus,
  Copy,
  MessageCircle,
  Pencil,
  Printer,
  X,
} from 'lucide-react';
import { formatRupiah, type Prospect } from '../types/workbook';

export function parseProductList(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function countFilledCoreFields(p: Prospect): { filled: number; total: number } {
  const checks = [
    Boolean(p.namaKtp.trim()),
    Boolean(p.nik.trim()),
    Boolean(p.tanggalLahir.trim()),
    Boolean(p.alamatKtp.trim()),
    Boolean(p.kodePos.trim()),
    Boolean(p.email.trim()),
    Boolean(p.noWa.trim()),
    Boolean(p.namaUsaha.trim()),
    Boolean(p.alamatUsaha.trim()),
    Boolean(p.noNib.trim()),
    Boolean(p.noKbli.trim()),
    Boolean(p.mulaiUsaha.trim()),
    Number(p.modalUsaha) > 0,
    Boolean(p.daftarProduk.trim()),
  ];
  return {
    filled: checks.filter(Boolean).length,
    total: checks.length,
  };
}

export function formatProspectCopyText(p: Prospect, index?: number): string {
  const products = parseProductList(p.daftarProduk);
  const productLines =
    products.length > 0
      ? products.map((item, idx) => `  ${idx + 1}. ${item}`).join('\n')
      : '  -';

  const heading =
    typeof index === 'number'
      ? `DATA CALON PELAKU USAHA #${index + 1}`
      : `DATA CALON PELAKU USAHA`;

  return [
    heading,
    `================================`,
    `01. IDENTITAS & KONTAK CALON PELAKU USAHA`,
    `- Nama sesuai KTP : ${p.namaKtp || '-'}`,
    `- NIK             : ${p.nik || '-'}`,
    `- Tanggal Lahir   : ${p.tanggalLahir || '-'}`,
    `- No. WhatsApp    : ${p.noWa || '-'}`,
    `- Email           : ${p.email || '-'}`,
    `- Alamat KTP      : ${p.alamatKtp || '-'}`,
    `- Kode Pos        : ${p.kodePos || '-'}`,
    ``,
    `02. PROFIL USAHA, LEGALITAS & DAFTAR PRODUK`,
    `- Nama Usaha/Merek: ${p.namaUsaha || '-'}`,
    `- Alamat Usaha    : ${p.alamatUsaha || '-'}`,
    `- No. NIB         : ${p.noNib || 'Belum ada'}`,
    `- No. KBLI        : ${p.noKbli || '-'}`,
    `- Mulai Usaha     : ${p.mulaiUsaha || '-'}`,
    `- Modal Usaha     : ${formatRupiah(p.modalUsaha)}`,
    `- Daftar Produk   :`,
    productLines,
    ``,
    `03. STATUS PROSPEK & TINDAK LANJUT`,
    `- Area / Wilayah  : ${p.areaWilayah || '-'}`,
    `- Nama Kontak     : ${p.namaKontak || '-'}`,
    `- Sudah Dihubungi : ${p.sudahDihubungi}`,
    `- Prioritas       : ${p.prioritas}`,
    `- Potensi/Catatan : ${p.potensiCatatan || '-'}`,
    `- Tindak Lanjut   : ${p.tindakLanjut || '-'}`,
  ].join('\n');
}

interface ProspectPreviewBodyProps {
  prospect: Prospect;
}

function ProspectPreviewBody({ prospect }: ProspectPreviewBodyProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const products = parseProductList(prospect.daftarProduk);

  async function handleCopy(key: string, text: string) {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  function renderField(
    label: string,
    value: string,
    options?: {
      mono?: boolean;
      copyKey?: string;
      fullWidth?: boolean;
      emptyLabel?: string;
      emphasis?: 'default' | 'emerald' | 'amber' | 'red';
    },
  ) {
    const trimmed = value.trim();
    const display = trimmed || options?.emptyLabel || '—';
    const canCopy = Boolean(options?.copyKey && trimmed);
    const isCopied = copiedKey === options?.copyKey;

    const valueColor = !trimmed
      ? 'text-slate-400 font-normal'
      : options?.emphasis === 'emerald'
        ? 'text-emerald-700 font-semibold'
        : options?.emphasis === 'amber'
          ? 'text-amber-700 font-semibold'
          : options?.emphasis === 'red'
            ? 'text-red-700 font-semibold'
            : 'text-slate-900 font-medium';

    return (
      <div
        className={`py-3 border-b border-slate-100 flex items-start justify-between gap-3 ${
          options?.fullWidth ? 'sm:col-span-2 lg:col-span-3' : ''
        }`}
      >
        <div className="min-w-0 flex-1">
          <dt className="text-[11px] font-medium text-slate-500">{label}</dt>
          <dd
            className={`mt-1 text-sm leading-relaxed break-words whitespace-pre-line ${
              options?.mono ? 'font-mono-tabular' : ''
            } ${valueColor}`}
          >
            {display}
          </dd>
        </div>
        {canCopy && options?.copyKey ? (
          <button
            type="button"
            onClick={() => void handleCopy(options.copyKey!, trimmed)}
            title={`Salin ${label}`}
            aria-label={`Salin ${label}`}
            className="min-w-[34px] min-h-[34px] flex items-center justify-center text-slate-400 hover:text-[#0F2D5E] hover:bg-slate-100 rounded-lg transition-colors shrink-0 cursor-pointer no-print"
          >
            {isCopied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        ) : null}
      </div>
    );
  }

  const priorityTone =
    prospect.prioritas === 'Tinggi'
      ? 'red'
      : prospect.prioritas === 'Sedang'
        ? 'amber'
        : 'default';

  return (
    <div className="space-y-7">
      {/* 01. Identitas & Kontak */}
      <section className="space-y-2">
        <div className="flex items-baseline gap-2.5 pb-2 border-b border-slate-200">
          <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E]">01.</span>
          <h4 className="font-display text-sm font-bold text-slate-900">
            Identitas & Kontak Calon Pelaku Usaha
          </h4>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8">
          {renderField('Nama sesuai KTP', prospect.namaKtp, { copyKey: 'namaKtp' })}
          {renderField('NIK (16 Digit)', prospect.nik, { mono: true, copyKey: 'nik' })}
          {renderField('Tanggal Lahir', prospect.tanggalLahir, { mono: true })}
          {renderField('No. WhatsApp', prospect.noWa, { mono: true, copyKey: 'noWa' })}
          {renderField('Email', prospect.email, { copyKey: 'email' })}
          {renderField('Kode Pos', prospect.kodePos, { mono: true, copyKey: 'kodePos' })}
          {renderField('Alamat sesuai KTP', prospect.alamatKtp, {
            fullWidth: true,
            copyKey: 'alamatKtp',
          })}
        </dl>
      </section>

      {/* 02. Profil Usaha, Legalitas & Daftar Produk */}
      <section className="space-y-2">
        <div className="flex items-baseline gap-2.5 pb-2 border-b border-slate-200">
          <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E]">02.</span>
          <h4 className="font-display text-sm font-bold text-slate-900">
            Profil Usaha, Legalitas & Daftar Produk
          </h4>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8">
          {renderField('Nama Usaha / Merek', prospect.namaUsaha, { copyKey: 'namaUsaha' })}
          {renderField('No. NIB', prospect.noNib, {
            mono: true,
            copyKey: 'noNib',
            emptyLabel: 'Belum ada',
          })}
          {renderField('No. KBLI', prospect.noKbli, { mono: true, copyKey: 'noKbli' })}
          {renderField('Bulan & Tahun Mulai Usaha', prospect.mulaiUsaha)}
          {renderField('Modal Usaha', formatRupiah(prospect.modalUsaha), { mono: true })}
          {renderField('Area / Wilayah Kerja', prospect.areaWilayah)}
          {renderField('Alamat Domisili Usaha', prospect.alamatUsaha, {
            fullWidth: true,
            copyKey: 'alamatUsaha',
          })}
        </dl>

        {/* Daftar Produk */}
        <div className="pt-3">
          <div className="flex items-center justify-between gap-2 pb-2">
            <span className="text-[11px] font-medium text-slate-500">
              Daftar Nama Produk ({products.length} item)
            </span>
            {prospect.daftarProduk.trim() ? (
              <button
                type="button"
                onClick={() => void handleCopy('produk', prospect.daftarProduk)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D5FA7] hover:underline cursor-pointer no-print"
              >
                {copiedKey === 'produk' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Daftar Produk Disalin
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Salin Daftar Produk
                  </>
                )}
              </button>
            ) : null}
          </div>
          {products.length > 0 ? (
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 py-2 border-y border-slate-100 text-sm text-slate-900">
              {products.map((item, idx) => (
                <li key={`${item}-${idx}`} className="flex items-baseline gap-2.5">
                  <span className="font-mono-tabular text-xs font-semibold text-slate-400 w-6 shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span className="font-medium leading-snug">{item}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-slate-400 py-2 border-y border-slate-100">—</p>
          )}
        </div>
      </section>

      {/* 03. Status Prospek & Tindak Lanjut */}
      <section className="space-y-2">
        <div className="flex items-baseline gap-2.5 pb-2 border-b border-slate-200">
          <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E]">03.</span>
          <h4 className="font-display text-sm font-bold text-slate-900">
            Status Prospek & Tindak Lanjut P3H
          </h4>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8">
          {renderField('Sudah Dihubungi', prospect.sudahDihubungi, {
            emphasis: prospect.sudahDihubungi === 'Sudah' ? 'emerald' : 'default',
          })}
          {renderField('Prioritas Prospek', prospect.prioritas, {
            emphasis: priorityTone,
          })}
          {renderField('Nama Kontak (jika berbeda)', prospect.namaKontak)}
          {renderField('Potensi / Catatan', prospect.potensiCatatan, { fullWidth: true })}
          {renderField('Tindak Lanjut Berikutnya', prospect.tindakLanjut, { fullWidth: true })}
        </dl>
      </section>
    </div>
  );
}

interface ProspectPreviewCardProps {
  prospect: Prospect;
  index: number;
  waHref: string | null;
  onOpenFocusPreview: (prospect: Prospect) => void;
  onEdit: (prospect: Prospect) => void;
  onCreateLog: (prospect: Prospect) => void;
}

export function ProspectPreviewCard({
  prospect,
  index,
  waHref,
  onOpenFocusPreview,
  onEdit,
  onCreateLog,
}: ProspectPreviewCardProps) {
  const [copied, setCopied] = useState(false);
  const { filled, total } = countFilledCoreFields(prospect);
  const completenessPct = Math.round((filled / total) * 100);

  async function handleCopyAll() {
    try {
      await navigator.clipboard.writeText(formatProspectCopyText(prospect, index));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <article className="bg-white border border-slate-200 rounded-xl overflow-hidden break-inside-avoid">
      {/* Dossier Header */}
      <div className="px-5 sm:px-7 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
            <span className="font-mono-tabular font-semibold text-[#0F2D5E]">
              PU #{String(index + 1).padStart(2, '0')}
            </span>
            <span aria-hidden="true">·</span>
            <span>{prospect.areaWilayah || 'Area belum diisi'}</span>
            {prospect.intakeToken ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#1D5FA7]">Masuk via Link Form PU</span>
              </>
            ) : null}
          </div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
            {prospect.namaUsaha}
          </h3>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
            <span>{prospect.namaKtp}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono-tabular">
              Kelengkapan Data: <strong className="text-slate-900">{filled}/{total}</strong> ({completenessPct}%)
            </span>
          </div>
        </div>

        {/* Clean Action Strip */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => void handleCopyAll()}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 text-xs font-semibold text-[#0F2D5E] bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Salin Data
              </>
            )}
          </button>

          {waHref ? (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Chat WA
            </a>
          ) : null}

          <button
            type="button"
            onClick={() => onCreateLog(prospect)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <ClipboardPlus className="w-3.5 h-3.5 text-[#1D5FA7]" />
            Catat Log
          </button>

          <button
            type="button"
            onClick={() => onEdit(prospect)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-slate-500" />
            Edit
          </button>

          <button
            type="button"
            onClick={() => onOpenFocusPreview(prospect)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Mode Fokus
          </button>
        </div>
      </div>

      {/* Subtle Completeness Hairline */}
      <div className="h-0.5 w-full bg-slate-100">
        <div
          className="h-full bg-[#0F2D5E] transition-all duration-300"
          style={{ width: `${completenessPct}%` }}
        />
      </div>

      {/* Full Structured Fields */}
      <div className="px-5 sm:px-7 py-6">
        <ProspectPreviewBody prospect={prospect} />
      </div>
    </article>
  );
}

interface ProspectDetailModalProps {
  prospect: Prospect;
  currentIndex?: number;
  totalCount?: number;
  onPrev?: () => void;
  onNext?: () => void;
  waHref: string | null;
  onClose: () => void;
  onEdit: (prospect: Prospect) => void;
  onCreateLog: (prospect: Prospect) => void;
}

export function ProspectDetailModal({
  prospect,
  currentIndex,
  totalCount,
  onPrev,
  onNext,
  waHref,
  onClose,
  onEdit,
  onCreateLog,
}: ProspectDetailModalProps) {
  const [copiedAll, setCopiedAll] = useState(false);
  const { filled, total } = countFilledCoreFields(prospect);
  const completenessPct = Math.round((filled / total) * 100);

  const hasNavigation =
    typeof currentIndex === 'number' && typeof totalCount === 'number' && totalCount > 1;
  const canPrev = hasNavigation && currentIndex > 0 && Boolean(onPrev);
  const canNext = hasNavigation && currentIndex < totalCount - 1 && Boolean(onNext);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && canPrev && onPrev) {
        onPrev();
      } else if (e.key === 'ArrowRight' && canNext && onNext) {
        onNext();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, canPrev, canNext, onPrev, onNext]);

  async function handleCopyAll() {
    try {
      await navigator.clipboard.writeText(formatProspectCopyText(prospect, currentIndex));
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border-t sm:border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl pb-safe">
        {/* Header */}
        <div className="px-5 sm:px-7 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
              <span className="font-medium text-slate-600">Preview Data Pelaku Usaha</span>
              {hasNavigation ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular font-semibold text-[#0F2D5E]">
                    {currentIndex + 1} / {totalCount}
                  </span>
                </>
              ) : null}
              {prospect.intakeToken ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#1D5FA7]">via Link Form PU</span>
                </>
              ) : null}
            </div>
            <h3 className="font-display font-bold text-lg sm:text-xl text-slate-900 truncate">
              {prospect.namaUsaha}
            </h3>
            <p className="text-xs text-slate-500 font-mono-tabular">
              {prospect.namaKtp} · Kelengkapan {filled}/{total} ({completenessPct}%)
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 no-print">
            <button
              type="button"
              onClick={() => void handleCopyAll()}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 text-xs font-semibold text-[#0F2D5E] bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {copiedAll ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Salin Semua</span>
                  <span className="sm:hidden">Salin</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              title="Cetak preview data ini"
              className="hidden sm:inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              Cetak
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              aria-label="Tutup preview Pelaku Usaha"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Hairline Completeness Indicator */}
        <div className="h-0.5 w-full bg-slate-100 shrink-0">
          <div
            className="h-full bg-[#0F2D5E] transition-all duration-300"
            style={{ width: `${completenessPct}%` }}
          />
        </div>

        {/* Scrollable Full Preview Body */}
        <div className="overflow-y-auto px-5 sm:px-7 py-6 flex-1">
          <ProspectPreviewBody prospect={prospect} />
        </div>

        {/* Sticky Footer: Prev/Next Navigation + Quick Actions */}
        <div className="px-5 sm:px-7 py-3.5 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0 no-print">
          {hasNavigation ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrev}
                disabled={!canPrev}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 min-h-[42px] sm:min-h-[36px] px-3 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={!canNext}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 min-h-[42px] sm:min-h-[36px] px-3 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Berikutnya
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                Chat WA
              </a>
            ) : null}

            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateLog(prospect);
              }}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-[#0F2D5E] bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <ClipboardPlus className="w-4 h-4 shrink-0" />
              Catat Log
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(prospect);
              }}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" />
              Edit Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
