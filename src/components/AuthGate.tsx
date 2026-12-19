import { useEffect, useState } from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { completeRedirectSignIn, signInWithGoogle } from '../lib/firebase';

const WORKBOOK_MODULES = [
  {
    num: '01',
    title: 'Form Data Calon PU',
    desc: 'Pendataan identitas KTP, legalitas NIB/KBLI, modal usaha, dan seluruh nama produk.',
  },
  {
    num: '02',
    title: 'Database & Prospek PU',
    desc: 'Kelola prioritas prospek, status komunikasi, filter wilayah, dan rencana tindak lanjut.',
  },
  {
    num: '03',
    title: 'Log Aktivitas Harian',
    desc: 'Catat prospek, kunjungan, verifikasi, edukasi, follow up, dan sertifikat halal terbit.',
  },
  {
    num: '04',
    title: 'Rencana & Evaluasi Mingguan',
    desc: 'Pecah target bulanan menjadi target mingguan, pantau selisih, dan susun komitmen.',
  },
];

function formatAuthError(err: unknown): string | null {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const msg = err instanceof Error ? err.message : String(err || '');

  if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
    return null;
  }
  if (code === 'auth/cancelled-popup-request') {
    return null;
  }
  if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'domain Anda';
    return `Domain "${host}" belum didaftarkan di Firebase Authentication. Tambahkan "${host}" di Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/network-request-failed') {
    return 'Koneksi internet bermasalah. Periksa jaringan Anda lalu coba masuk kembali.';
  }
  return msg || 'Gagal masuk dengan Google. Silakan coba lagi.';
}

export function AuthGate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void completeRedirectSignIn().catch((err) => {
      const formatted = formatAuthError(err);
      if (formatted) setError(formatted);
    });
  }, []);

  async function handleSignIn() {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const formatted = formatAuthError(err);
      if (formatted) {
        setError(formatted);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between px-4 py-8 sm:px-8">
      <div className="max-w-5xl w-full mx-auto">
        <span className="font-display text-lg font-bold text-[#0F2D5E] tracking-tight">
          TOOLS P3H
        </span>
      </div>

      <main className="max-w-5xl w-full mx-auto py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-slate-500">
              Pendamping Proses Produk Halal · Workbook Kerja Terintegrasi
            </p>
            <h1
              className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-[1.15]"
              style={{ textWrap: 'balance' }}
            >
              Target Menjadi Aktivitas dalam Satu Ruang Kerja.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              Kelola pendataan calon Pelaku Usaha, prospek, log aktivitas harian, target mingguan, hingga evaluasi rutin secara terstruktur dan tersimpan otomatis.
            </p>
          </div>

          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#0F2D5E] hover:bg-[#173F80] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {loading ? 'Menghubungkan akun...' : 'Masuk dengan Google'}
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                Data Pelaku Usaha (NIK, kontak, legalitas) tersimpan privat untuk akun P3H Anda.
              </span>
            </div>

            {error ? (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {error}
              </p>
            ) : null}
          </div>
        </div>

        {/* Right Structured Module List */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {WORKBOOK_MODULES.map((mod) => (
            <div key={mod.num} className="p-5 flex items-start gap-4">
              <span className="font-mono-tabular text-xs font-semibold text-[#A67C1E] pt-0.5 shrink-0">
                {mod.num}.
              </span>
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-slate-900">{mod.title}</h2>
                <p className="text-xs text-slate-600 leading-relaxed">{mod.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </main>

      <div className="max-w-5xl w-full mx-auto text-xs text-slate-400">
        TOOLS P3H · Ukur aktivitas rutin; evaluasi dan perbaiki.
      </div>
    </div>
  );
}
