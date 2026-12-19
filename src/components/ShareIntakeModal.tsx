import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  MessageSquare,
  RefreshCw,
  Save,
  X,
} from 'lucide-react';
import {
  buildShareableFormUrl,
  getOrCreateIntakeLink,
  regenerateIntakeLink,
  updateIntakeLink,
} from '../lib/workbookService';
import { FIELD_LIMITS, type PublicIntakeLink } from '../types/workbook';

interface ShareIntakeModalProps {
  uid: string;
  defaultP3hName: string;
  onClose: () => void;
  onPreviewForm: (token: string) => void;
}

export function ShareIntakeModal({
  uid,
  defaultP3hName,
  onClose,
  onPreviewForm,
}: ShareIntakeModalProps) {
  const [link, setLink] = useState<PublicIntakeLink | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [p3hDisplayName, setP3hDisplayName] = useState(defaultP3hName);
  const [defaultArea, setDefaultArea] = useState('');
  const [active, setActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      setLoading(true);
      setError(null);
      try {
        const fetched = await getOrCreateIntakeLink(uid, defaultP3hName);
        if (cancelled) return;
        setLink(fetched);
        setP3hDisplayName(fetched.p3hDisplayName);
        setDefaultArea(fetched.defaultArea);
        setActive(fetched.active);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Gagal menyiapkan tautan formulir.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [uid, defaultP3hName]);

  const shareUrl = link ? buildShareableFormUrl(link.id) : '';

  async function handleSaveSettings() {
    if (!link || saving) return;
    setSaving(true);
    setError(null);
    try {
      await updateIntakeLink(link.id, {
        p3hDisplayName: p3hDisplayName.trim(),
        defaultArea: defaultArea.trim(),
        active,
      });
      setLink({
        ...link,
        p3hDisplayName: p3hDisplayName.trim(),
        defaultArea: defaultArea.trim(),
        active,
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan tautan.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(nextActive: boolean) {
    setActive(nextActive);
    if (!link) return;
    try {
      await updateIntakeLink(link.id, {
        p3hDisplayName: p3hDisplayName.trim(),
        defaultArea: defaultArea.trim(),
        active: nextActive,
      });
      setLink({ ...link, active: nextActive });
    } catch (err) {
      setActive(!nextActive);
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status tautan.');
    }
  }

  async function handleRegenerate() {
    if (!link || regenerating) return;
    setRegenerating(true);
    setError(null);
    try {
      const fresh = await regenerateIntakeLink(uid, link.id, {
        p3hDisplayName: p3hDisplayName.trim(),
        defaultArea: defaultArea.trim(),
      });
      setLink(fresh);
      setActive(fresh.active);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat tautan baru.');
    } finally {
      setRegenerating(false);
    }
  }

  async function handleCopyUrl() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setError('Gagal menyalin tautan ke clipboard.');
    }
  }

  function buildWaInviteText() {
    const sender = p3hDisplayName.trim() || 'Pendamping P3H';
    return [
      `Assalamu'alaikum Bapak/Ibu Pelaku Usaha,`,
      '',
      `Untuk mempercepat proses pendampingan Sertifikasi Halal, mohon kesediaannya mengisi formulir data usaha (Identitas & Kontak serta Profil Usaha, Legalitas & Daftar Produk) melalui tautan berikut:`,
      shareUrl,
      '',
      `Terima kasih.`,
      `Salam hangat,`,
      sender,
    ].join('\n');
  }

  async function handleCopyWaMessage() {
    if (!shareUrl) return;
    const message = buildWaInviteText();

    try {
      await navigator.clipboard.writeText(message);
      setCopiedWa(true);
      window.setTimeout(() => setCopiedWa(false), 2000);
    } catch {
      setError('Gagal menyalin pesan WhatsApp.');
    }
  }

  async function handleNativeShare() {
    if (!shareUrl || typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({
        title: 'Formulir Data Calon Pelaku Usaha — TOOLS P3H',
        text: buildWaInviteText(),
        url: shareUrl,
      });
    } catch {
      // User cancelled native share sheet
    }
  }

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const inputClass =
    'w-full px-3.5 py-2.5 text-base sm:text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:border-[#1D5FA7] focus:ring-2 focus:ring-[#1D5FA7]/15 focus:outline-none';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4 no-print">
      <div className="bg-white border-t sm:border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl pb-safe">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Bagikan Link Form Calon PU
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Calon PU mengisi Poin 1 & 2, data otomatis masuk ke Database & Prospek PU dengan notifikasi.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0"
            aria-label="Tutup modal bagikan link"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {error ? (
            <div className="px-3.5 py-2.5 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          ) : null}

          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Menyiapkan tautan formulir...
            </div>
          ) : link ? (
            <>
              {/* Link URL Box */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Tautan Formulir Publik
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <span className={active ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                      {active ? 'Aktif' : 'Nonaktif'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(!active)}
                      className={`px-3 min-h-[34px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'text-slate-700 bg-white border-slate-200 hover:bg-slate-50'
                          : 'text-white bg-[#0F2D5E] border-[#0F2D5E] hover:bg-[#173F80]'
                      }`}
                    >
                      {active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    onFocus={(e) => e.target.select()}
                    className="flex-1 min-h-[44px] px-3 py-2 text-xs font-mono-tabular text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-4 h-4" />
                        Link Disalin
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Salin Link
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 pt-0.5">
                  {canNativeShare ? (
                    <button
                      type="button"
                      onClick={() => void handleNativeShare()}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Kirim via WhatsApp / Share HP
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => void handleCopyWaMessage()}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    {copiedWa ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        Pesan WA Disalin
                      </>
                    ) : (
                      <>
                        <MessageSquare className="w-4 h-4 text-slate-500" />
                        Salin Pesan WhatsApp
                      </>
                    )}
                  </button>

                  <div className="grid grid-cols-2 sm:flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPreviewForm(link.id)}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3 text-xs font-medium text-[#1D5FA7] bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      Pratinjau
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleRegenerate()}
                      disabled={regenerating}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3 text-xs font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
                      {regenerating ? 'Membuat...' : 'Reset Link'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Optional Form Display Settings */}
              <div className="pt-4 border-t border-slate-200 space-y-3.5">
                <p className="text-xs font-semibold text-slate-800">
                  Pengaturan Tampilan Formulir Publik
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-slate-600">
                      Nama Pendamping P3H
                    </span>
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.namaP3hDefault}
                      value={p3hDisplayName}
                      onChange={(e) => setP3hDisplayName(e.target.value)}
                      placeholder="Tampil di header form publik"
                      className={inputClass}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-slate-600">
                      Area / Wilayah Default (opsional)
                    </span>
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.areaWilayah}
                      value={defaultArea}
                      onChange={(e) => setDefaultArea(e.target.value)}
                      placeholder="Contoh: Kec. Coblong - Bandung"
                      className={inputClass}
                    />
                  </label>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-[11px] text-slate-500">
                    Bagian Prioritas & Tindak Lanjut disembunyikan dari Calon PU dan otomatis diisi default saat masuk Database PU.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleSaveSettings()}
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {savedNotice ? (
                      <>
                        <Check className="w-4 h-4" />
                        Tersimpan
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        {saving ? 'Menyimpan...' : 'Simpan'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
