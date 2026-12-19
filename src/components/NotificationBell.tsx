import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellRing,
  CheckCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  BrowserNotificationPermission,
  IntakeNotificationItem,
} from '../hooks/useIntakeNotifications';

function formatRelativeTime(ms: number): string {
  if (!ms) return 'Baru saja';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return new Date(ms).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

interface NotificationBellProps {
  items: IntakeNotificationItem[];
  unreadCount: number;
  permission: BrowserNotificationPermission;
  onRequestPermission: () => Promise<BrowserNotificationPermission>;
  onSelectNotification: (item: IntakeNotificationItem) => void;
  onMarkAllRead: () => void;
}

export function NotificationBell({
  items,
  unreadCount,
  permission,
  onRequestPermission,
  onSelectNotification,
  onMarkAllRead,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifikasi Form Calon PU"
        aria-expanded={open}
        className="relative min-w-[42px] min-h-[42px] sm:min-w-[38px] sm:min-h-[38px] flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
      >
        {unreadCount > 0 ? (
          <BellRing className="w-[18px] h-[18px] text-[#0F2D5E]" />
        ) : (
          <Bell className="w-[18px] h-[18px]" />
        )}
        {unreadCount > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-mono-tabular font-bold text-white bg-red-600 rounded-full ring-2 ring-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <>
          {/* Mobile backdrop */}
          <div
            className="fixed inset-0 z-40 bg-slate-900/35 sm:hidden"
            onClick={() => setOpen(false)}
          />

          <div className="fixed inset-x-0 bottom-0 sm:inset-auto sm:right-0 sm:top-full sm:mt-2 z-50 w-full sm:w-96 bg-white border-t sm:border border-slate-200 rounded-t-2xl sm:rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[80vh] sm:max-h-[480px]">
            {/* Header */}
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Notifikasi Calon PU
                </h3>
                <p className="text-[11px] text-slate-500">
                  Otomatis masuk saat PU mengisi link formulir
                </p>
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 px-2.5 min-h-[36px] text-xs font-semibold text-[#1D5FA7] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Tandai dibaca
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="sm:hidden min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                  aria-label="Tutup notifikasi"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* OS / Browser Notification Permission Strip */}
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
              {permission === 'granted' ? (
                <p className="text-xs text-emerald-800 font-medium">
                  Notifikasi HP/Browser aktif untuk kiriman form baru.
                </p>
              ) : permission === 'denied' ? (
                <p className="text-xs text-slate-500">
                  Notifikasi browser diblokir. Aktifkan di pengaturan izin situs browser Anda.
                </p>
              ) : permission === 'unsupported' ? (
                <p className="text-xs text-slate-500">
                  Notifikasi langsung tampil di dalam aplikasi saat PU mengisi formulir.
                </p>
              ) : (
                <>
                  <p className="text-xs text-slate-600">
                    Aktifkan notifikasi HP agar langsung tahu saat PU mengisi form.
                  </p>
                  <button
                    type="button"
                    onClick={() => void onRequestPermission()}
                    className="px-3 min-h-[36px] text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Aktifkan
                  </button>
                </>
              )}
            </div>

            {/* Notification List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {items.length === 0 ? (
                <div className="px-5 py-10 text-center space-y-1.5">
                  <UserPlus className="w-6 h-6 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">
                    Belum ada kiriman dari Link Form PU
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Bagikan Link Form PU ke calon Pelaku Usaha. Setiap data yang mereka kirim akan langsung muncul di sini.
                  </p>
                </div>
              ) : (
                items.slice(0, 25).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectNotification(item);
                      setOpen(false);
                    }}
                    className={`w-full px-4 py-3.5 text-left flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                      item.unread
                        ? 'bg-slate-50/90 hover:bg-slate-100/80'
                        : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        {item.unread ? (
                          <span className="w-2 h-2 rounded-full bg-[#1D5FA7] shrink-0" />
                        ) : null}
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {item.namaUsaha}
                        </p>
                      </div>
                      <p className="text-xs text-slate-600 truncate">
                        {item.namaKtp}
                        {item.noWa ? ` · ${item.noWa}` : ''}
                      </p>
                      {item.daftarProduk ? (
                        <p className="text-[11px] text-slate-500 truncate">
                          Produk: {item.daftarProduk}
                        </p>
                      ) : null}
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono-tabular whitespace-nowrap shrink-0 pt-0.5">
                      {formatRelativeTime(item.createdAtMs)}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

interface IntakeToastProps {
  item: IntakeNotificationItem | null;
  onView: (item: IntakeNotificationItem) => void;
  onDismiss: () => void;
}

export function IntakeToast({ item, onView, onDismiss }: IntakeToastProps) {
  if (!item) return null;

  return (
    <div
      role="alert"
      className="fixed top-14 sm:top-16 right-3 left-3 sm:left-auto sm:right-5 sm:w-[360px] z-50 bg-white border border-slate-200 rounded-xl shadow-lg p-4 flex items-start gap-3 no-print"
    >
      <div className="w-9 h-9 rounded-lg bg-[#0F2D5E] text-white flex items-center justify-center shrink-0">
        <BellRing className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-semibold text-[#1D5FA7]">
            Calon PU Baru via Link Form
          </p>
          <button
            type="button"
            onClick={onDismiss}
            className="p-1 -m-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm font-bold text-slate-900 truncate">{item.namaUsaha}</p>
        <p className="text-xs text-slate-600 truncate">
          {item.namaKtp}
          {item.noWa ? ` · ${item.noWa}` : ''}
        </p>
        <div className="pt-1.5">
          <button
            type="button"
            onClick={() => onView(item)}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 text-xs font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] rounded-lg transition-colors cursor-pointer"
          >
            Lihat di Database PU
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
