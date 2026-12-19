import { useState } from 'react';
import { Download, MoreVertical, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
  onDone?: () => void;
}

export function PWAInstallButton({ variant = 'compact', onDone }: PWAInstallButtonProps) {
  const { canPromptNative, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  async function handleClick() {
    if (canPromptNative) {
      await promptInstall();
      onDone?.();
      return;
    }
    setShowGuide(true);
  }

  return (
    <>
      {variant === 'full' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-xl transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 shrink-0" />
            Install Aplikasi di HP
          </span>
          <Download className="w-4 h-4 shrink-0 opacity-85" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          title="Install TOOLS P3H ke Layar Utama HP"
          className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#0F2D5E] bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Install App</span>
        </button>
      )}

      {showGuide ? (
        <div className="fixed inset-0 z-[60] bg-slate-900/45 backdrop-blur-[1px] flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full max-w-md p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Install TOOLS P3H di HP
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Buka langsung dari layar utama seperti aplikasi native, tanpa lewat tab browser.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                aria-label="Tutup panduan install"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E] pt-0.5">
                    01.
                  </span>
                  <span>
                    Buka aplikasi ini di <strong>Safari</strong>, lalu ketuk ikon{' '}
                    <Share className="inline w-4 h-4 text-[#1D5FA7] mx-0.5" />{' '}
                    <strong>Bagikan (Share)</strong> di bagian bawah layar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E] pt-0.5">
                    02.
                  </span>
                  <span>
                    Gulir ke bawah lalu pilih{' '}
                    <PlusSquare className="inline w-4 h-4 text-[#1D5FA7] mx-0.5" />{' '}
                    <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E] pt-0.5">
                    03.
                  </span>
                  <span>
                    Ketuk <strong>Tambah (Add)</strong>. Ikon <strong>TOOLS P3H</strong> akan langsung muncul di layar HP Anda.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E] pt-0.5">
                    01.
                  </span>
                  <span>
                    Buka alamat aplikasi ini di <strong>Chrome</strong> atau <strong>Edge</strong> (di tab penuh, bukan di dalam preview).
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E] pt-0.5">
                    02.
                  </span>
                  <span>
                    Ketuk tombol menu{' '}
                    <MoreVertical className="inline w-4 h-4 text-slate-600 mx-0.5" /> di pojok kanan atas browser.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E] pt-0.5">
                    03.
                  </span>
                  <span>
                    Pilih <strong>Install aplikasi</strong> atau{' '}
                    <strong>Tambahkan ke layar utama</strong> lalu konfirmasi <strong>Install</strong>.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => {
                setShowGuide(false);
                onDone?.();
              }}
              className="w-full min-h-[44px] text-sm font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-xl transition-colors cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-amber-600 text-white px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 no-print"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Mode offline — perubahan akan disinkronkan saat koneksi kembali aktif.</span>
    </div>
  );
}
