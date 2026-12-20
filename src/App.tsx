import React, { lazy, Suspense, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  CalendarRange,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import { auth, signOutUser } from './lib/firebase';
import {
  createDailyLog,
  createProspect,
  createWeeklyEvaluation,
  DEFAULT_SETTINGS,
  deleteDailyLog,
  deleteProspect,
  deleteWeeklyEvaluation,
  distributeTargetAcrossWeeks,
  quickUpdateProspectStatus,
  saveWorkbookSettings,
  seedSampleWorkbookData,
  subscribeDailyLogs,
  subscribeProspects,
  subscribeSettings,
  subscribeWeeklyEvaluations,
  subscribeWeeklyPlans,
  updateDailyLog,
  updateProspect,
  updateWeeklyEvaluation,
  upsertWeeklyPlan,
} from './lib/workbookService';
import type {
  DailyLog,
  Prospect,
  SheetId,
  WeeklyEvaluation,
  WeeklyPlan,
  WorkbookSettings,
} from './types/workbook';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { DashboardSheet } from './components/DashboardSheet';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { IntakeToast, NotificationBell } from './components/NotificationBell';
import {
  useIntakeNotifications,
  type IntakeNotificationItem,
} from './hooks/useIntakeNotifications';

const FormPuSheet = lazy(() =>
  import('./components/FormPuSheet').then((m) => ({ default: m.FormPuSheet })),
);
const DatabasePuSheet = lazy(() =>
  import('./components/DatabasePuSheet').then((m) => ({ default: m.DatabasePuSheet })),
);
const DailyLogSheet = lazy(() =>
  import('./components/DailyLogSheet').then((m) => ({ default: m.DailyLogSheet })),
);
const WeeklyPlanSheet = lazy(() =>
  import('./components/WeeklyPlanSheet').then((m) => ({ default: m.WeeklyPlanSheet })),
);
const WeeklyEvalSheet = lazy(() =>
  import('./components/WeeklyEvalSheet').then((m) => ({ default: m.WeeklyEvalSheet })),
);
const PublicProspectForm = lazy(() =>
  import('./components/PublicProspectForm').then((m) => ({ default: m.PublicProspectForm })),
);
const ShareIntakeModal = lazy(() =>
  import('./components/ShareIntakeModal').then((m) => ({ default: m.ShareIntakeModal })),
);

interface SheetMeta {
  id: SheetId;
  shortLabel: string;
  title: string;
  group: 'Ikhtisar' | 'Operasional PU' | 'Target & Review';
  icon: React.ComponentType<{ className?: string }>;
}

const SHEETS: SheetMeta[] = [
  {
    id: 'dashboard',
    shortLabel: 'Ringkasan',
    title: 'Ringkasan & Panduan',
    group: 'Ikhtisar',
    icon: LayoutDashboard,
  },
  {
    id: 'form-pu',
    shortLabel: 'Form PU',
    title: 'Form Data Calon PU',
    group: 'Operasional PU',
    icon: FileSpreadsheet,
  },
  {
    id: 'database-pu',
    shortLabel: 'Database',
    title: 'Database & Prospek PU',
    group: 'Operasional PU',
    icon: Database,
  },
  {
    id: 'log-harian',
    shortLabel: 'Log',
    title: 'Log Aktivitas Harian',
    group: 'Operasional PU',
    icon: ListChecks,
  },
  {
    id: 'rencana-mingguan',
    shortLabel: 'Rencana',
    title: 'Rencana Mingguan',
    group: 'Target & Review',
    icon: CalendarRange,
  },
  {
    id: 'evaluasi-mingguan',
    shortLabel: 'Evaluasi',
    title: 'Evaluasi Mingguan',
    group: 'Target & Review',
    icon: ClipboardCheck,
  },
];

const NAV_GROUPS: SheetMeta['group'][] = [
  'Ikhtisar',
  'Operasional PU',
  'Target & Review',
];

const MOBILE_PRIMARY_TABS: SheetId[] = [
  'dashboard',
  'form-pu',
  'database-pu',
  'log-harian',
];

function WorkbookWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeSheet, setActiveSheet] = useState<SheetId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [settings, setSettings] = useState<WorkbookSettings>({
    id: 'default',
    ownerId: '',
    ...DEFAULT_SETTINGS,
  });
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [prospectsLoaded, setProspectsLoaded] = useState(false);
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([]);
  const [weeklyPlans, setWeeklyPlans] = useState<WeeklyPlan[]>([]);
  const [weeklyEvaluations, setWeeklyEvaluations] = useState<WeeklyEvaluation[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [prefillProspect, setPrefillProspect] = useState<Prospect | null>(null);
  const [databaseQuickSearch, setDatabaseQuickSearch] = useState('');
  const [databaseOpenProspectId, setDatabaseOpenProspectId] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [previewToken, setPreviewToken] = useState<string | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProspects([]);
        setProspectsLoaded(false);
        setDailyLogs([]);
        setWeeklyPlans([]);
        setWeeklyEvaluations([]);
        setDataLoading(false);
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid) return;
    setDataLoading(true);
    setProspectsLoaded(false);
    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 4) setDataLoading(false);
    };

    const handleErr = (err: unknown) => {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    };

    const unsubSettings = subscribeSettings(
      uid,
      (s) => {
        setSettings(s);
        markLoaded();
      },
      handleErr,
    );
    const unsubProspects = subscribeProspects(
      uid,
      (rows) => {
        setProspects(rows);
        setProspectsLoaded(true);
        markLoaded();
      },
      handleErr,
    );
    const unsubLogs = subscribeDailyLogs(
      uid,
      (rows) => {
        setDailyLogs(rows);
        markLoaded();
      },
      handleErr,
    );
    const unsubPlans = subscribeWeeklyPlans(
      uid,
      (rows) => {
        setWeeklyPlans(rows);
        markLoaded();
      },
      handleErr,
    );
    const unsubEvals = subscribeWeeklyEvaluations(
      uid,
      (rows) => {
        setWeeklyEvaluations(rows);
      },
      handleErr,
    );

    return () => {
      unsubSettings();
      unsubProspects();
      unsubLogs();
      unsubPlans();
      unsubEvals();
    };
  }, [authReady, uid]);

  const notifications = useIntakeNotifications(uid, prospects, prospectsLoaded);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="text-sm font-medium text-slate-500">Memuat TOOLS P3H...</div>
      </div>
    );
  }

  if (!user || !uid) {
    return <AuthGate />;
  }

  if (previewToken) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm font-medium text-slate-500">
            Memuat formulir...
          </div>
        }
      >
        <PublicProspectForm
          token={previewToken}
          isPreview
          onExitPreview={() => setPreviewToken(null)}
        />
      </Suspense>
    );
  }

  const activeSheetMeta = SHEETS.find((s) => s.id === activeSheet) ?? SHEETS[0];
  const totalShTerbit = dailyLogs.reduce((acc, log) => acc + (log.shTerbit || 0), 0);
  const progressPct =
    settings.targetShBulanan > 0
      ? Math.min(100, Math.round((totalShTerbit / settings.targetShBulanan) * 100))
      : 0;
  const isSecondarySheetActive =
    activeSheet === 'rencana-mingguan' || activeSheet === 'evaluasi-mingguan';

  function handleNavigate(sheet: SheetId) {
    setActiveSheet(sheet);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenNotificationProspect(item: IntakeNotificationItem) {
    notifications.markAsRead(item.id);
    notifications.dismissToast();
    setDatabaseQuickSearch(item.namaUsaha);
    setDatabaseOpenProspectId(item.id);
    setActiveSheet('database-pu');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleCreateLogForProspect(prospect: Prospect) {
    setPrefillProspect(prospect);
    setActiveSheet('log-harian');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSeedSampleData() {
    if (!uid || seeding) return;
    setSeeding(true);
    try {
      await seedSampleWorkbookData(uid, settings.namaP3hDefault || user?.displayName || '');
    } finally {
      setSeeding(false);
    }
  }

  function getSheetCount(id: SheetId): number | null {
    if (id === 'database-pu') return prospects.length;
    if (id === 'log-harian') return dailyLogs.length;
    if (id === 'evaluasi-mingguan') return weeklyEvaluations.length;
    return null;
  }

  function renderNavGroups(touchSized = false) {
    return (
      <nav className="flex-1 py-4 px-3 space-y-5 overflow-y-auto" aria-label="Navigasi Menu">
        {NAV_GROUPS.map((group) => {
          const items = SHEETS.filter((s) => s.group === group);
          return (
            <div key={group} className="space-y-1">
              <p className="px-3 pb-1 text-[11px] font-medium text-slate-400">
                {group}
              </p>
              {items.map((sheet) => {
                const Icon = sheet.icon;
                const isActive = activeSheet === sheet.id;
                const count = getSheetCount(sheet.id);
                return (
                  <button
                    key={sheet.id}
                    type="button"
                    onClick={() => handleNavigate(sheet.id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 ${
                      touchSized ? 'min-h-[44px] py-2.5 text-sm' : 'py-2 text-[13px]'
                    } rounded-lg transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-slate-100 text-[#0F2D5E] font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#0F2D5E]' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate whitespace-nowrap">{sheet.title}</span>
                    </span>
                    {count !== null ? (
                      <span
                        className={`font-mono-tabular text-[11px] shrink-0 ${
                          isActive ? 'text-[#0F2D5E] font-semibold' : 'text-slate-400'
                        }`}
                      >
                        {count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <OfflineIndicator />

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Desktop Light-Surface Architectural Sidebar (256px) */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen no-print">
          <div className="h-14 px-5 border-b border-slate-200 flex items-center">
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="font-display text-lg font-bold text-[#0F2D5E] tracking-tight whitespace-nowrap cursor-pointer"
            >
              TOOLS P3H
            </button>
          </div>

          {renderNavGroups(false)}

          {/* Clean Progress, Install & User Profile Footer */}
          <div className="p-4 border-t border-slate-200 space-y-3.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Target SH</span>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {totalShTerbit}/{settings.targetShBulanan}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F2D5E] rounded-full transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <PWAInstallButton variant="full" />

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {user.displayName || 'Petugas P3H'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void signOutUser()}
                title="Keluar akun"
                className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Bottom Sheet / Slide Drawer for All Menus & App Controls */}
        {mobileMenuOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden flex items-end no-print">
            <div
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-full bg-white rounded-t-2xl border-t border-slate-200 flex flex-col max-h-[86vh] shadow-2xl pb-safe">
              <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mt-2.5 shrink-0" />
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-display text-base font-bold text-[#0F2D5E]">
                    TOOLS P3H
                  </span>
                  <p className="text-[11px] text-slate-500 font-mono-tabular">
                    {settings.periode} · {prospects.length} PU · {totalShTerbit}/{settings.targetShBulanan} SH
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                  aria-label="Tutup menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto flex-1">
                {renderNavGroups(true)}

                <div className="px-4 pb-4 space-y-2.5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setShareModalOpen(true);
                    }}
                    className="w-full min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-semibold text-[#0F2D5E] bg-slate-100 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Share2 className="w-4 h-4 shrink-0" />
                      Bagikan Link Form Calon PU
                    </span>
                  </button>

                  <PWAInstallButton
                    variant="full"
                    onDone={() => setMobileMenuOpen(false)}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      window.setTimeout(() => window.print(), 150);
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-slate-500 shrink-0" />
                    Cetak Halaman Ini
                  </button>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between gap-3 text-xs bg-slate-50/70">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">
                    {user.displayName || 'Petugas P3H'}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Keluar
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Main Content Viewport */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Compact Top Header Bar (48px mobile / 56px desktop — obeys <=15% sticky height cap) */}
          <header className="h-12 sm:h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3.5 sm:px-8 flex items-center justify-between gap-2.5 sticky top-0 z-20 no-print">
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <button
                type="button"
                onClick={() => handleNavigate('dashboard')}
                className="font-display font-bold text-[#0F2D5E] whitespace-nowrap lg:hidden cursor-pointer"
              >
                TOOLS P3H
              </button>
              <span className="text-slate-300 lg:hidden">/</span>
              <span className="text-slate-400 hidden lg:inline whitespace-nowrap">
                TOOLS P3H
              </span>
              <span className="text-slate-300 hidden lg:inline">/</span>
              <span className="font-medium text-slate-800 truncate">
                {activeSheetMeta.shortLabel}
                <span className="hidden sm:inline">
                  {activeSheetMeta.title.startsWith(activeSheetMeta.shortLabel)
                    ? activeSheetMeta.title.slice(activeSheetMeta.shortLabel.length)
                    : ''}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span className="hidden xl:inline text-xs text-slate-500 whitespace-nowrap font-mono-tabular pr-1">
                {settings.periode} · {prospects.length} PU · {totalShTerbit}/{settings.targetShBulanan} SH
              </span>

              <NotificationBell
                items={notifications.items}
                unreadCount={notifications.unreadCount}
                permission={notifications.permission}
                onRequestPermission={notifications.requestPermission}
                onSelectNotification={handleOpenNotificationProspect}
                onMarkAllRead={notifications.markAllAsRead}
              />

              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                title="Bagikan Link Form Calon PU"
                className="inline-flex items-center justify-center gap-1.5 min-w-[42px] min-h-[42px] sm:min-w-0 sm:min-h-[38px] sm:px-3 text-xs font-semibold text-[#0F2D5E] bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Share2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                <span className="hidden sm:inline">Link Form PU</span>
              </button>

              <div className="hidden sm:block">
                <PWAInstallButton variant="compact" />
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-slate-500" />
                Cetak
              </button>
            </div>
          </header>

          {/* Workspace Canvas (extra bottom padding on mobile for fixed thumb nav) */}
          <main className="flex-1 px-3.5 pt-4 pb-24 sm:p-8 lg:pb-8 max-w-[1440px] w-full mx-auto">
            {activeSheet === 'dashboard' ? (
              <DashboardSheet
                settings={settings}
                prospects={prospects}
                dailyLogs={dailyLogs}
                onSaveSettings={(input) => saveWorkbookSettings(uid, input)}
                onNavigate={handleNavigate}
                onSeedSampleData={handleSeedSampleData}
                seeding={seeding}
              />
            ) : null}

            <Suspense
              fallback={
                <div className="py-12 text-center text-sm font-medium text-slate-500">
                  Memuat halaman...
                </div>
              }
            >
              {activeSheet === 'form-pu' ? (
                <FormPuSheet
                  onCreateProspect={(input) => createProspect(uid, input)}
                  onNavigate={handleNavigate}
                  onOpenShareModal={() => setShareModalOpen(true)}
                />
              ) : null}

              {activeSheet === 'database-pu' ? (
                <DatabasePuSheet
                  prospects={prospects}
                  loading={dataLoading}
                  externalSearch={databaseQuickSearch}
                  externalOpenProspectId={databaseOpenProspectId}
                  onClearExternalSearch={() => {
                    setDatabaseQuickSearch('');
                    setDatabaseOpenProspectId(null);
                  }}
                  onUpdateProspect={updateProspect}
                  onQuickUpdateStatus={quickUpdateProspectStatus}
                  onDeleteProspect={deleteProspect}
                  onNavigate={handleNavigate}
                  onCreateLogForProspect={handleCreateLogForProspect}
                  onOpenShareModal={() => setShareModalOpen(true)}
                />
              ) : null}

              {activeSheet === 'log-harian' ? (
                <DailyLogSheet
                  logs={dailyLogs}
                  prospects={prospects}
                  defaultP3hName={settings.namaP3hDefault || user.displayName || ''}
                  loading={dataLoading}
                  prefillProspect={prefillProspect}
                  onClearPrefill={() => setPrefillProspect(null)}
                  onCreateLog={(input) => createDailyLog(uid, input)}
                  onUpdateLog={updateDailyLog}
                  onDeleteLog={deleteDailyLog}
                />
              ) : null}

              {activeSheet === 'rencana-mingguan' ? (
                <WeeklyPlanSheet
                  uid={uid}
                  plans={weeklyPlans}
                  dailyLogs={dailyLogs}
                  targetShBulanan={settings.targetShBulanan}
                  onSavePlan={(planId, input) => upsertWeeklyPlan(uid, planId, input)}
                  onDistributeTarget={(plansToUpdate, monthlyTarget) =>
                    distributeTargetAcrossWeeks(uid, plansToUpdate, monthlyTarget)
                  }
                />
              ) : null}

              {activeSheet === 'evaluasi-mingguan' ? (
                <WeeklyEvalSheet
                  evaluations={weeklyEvaluations}
                  loading={dataLoading}
                  onCreateEvaluation={(input) => createWeeklyEvaluation(uid, input)}
                  onUpdateEvaluation={updateWeeklyEvaluation}
                  onDeleteEvaluation={deleteWeeklyEvaluation}
                />
              ) : null}
            </Suspense>
          </main>
        </div>
      </div>

      {/* Fixed Thumb-Zone Bottom Navigation Bar (Mobile & Tablet < lg) */}
      <nav
        aria-label="Navigasi Cepat HP"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe no-print"
      >
        <div className="grid grid-cols-5 h-14">
          {MOBILE_PRIMARY_TABS.map((sheetId) => {
            const sheet = SHEETS.find((s) => s.id === sheetId)!;
            const Icon = sheet.icon;
            const isActive = activeSheet === sheet.id;
            return (
              <button
                key={sheet.id}
                type="button"
                onClick={() => handleNavigate(sheet.id)}
                className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  isActive ? 'text-[#0F2D5E]' : 'text-slate-500 active:text-slate-900'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                <span
                  className={`text-[10px] leading-tight whitespace-nowrap ${
                    isActive ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {sheet.shortLabel}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              isSecondarySheetActive || mobileMenuOpen
                ? 'text-[#0F2D5E]'
                : 'text-slate-500 active:text-slate-900'
            }`}
          >
            <Menu
              className={`w-5 h-5 ${
                isSecondarySheetActive || mobileMenuOpen ? 'stroke-[2.25]' : 'stroke-[1.75]'
              }`}
            />
            <span
              className={`text-[10px] leading-tight whitespace-nowrap ${
                isSecondarySheetActive || mobileMenuOpen ? 'font-bold' : 'font-medium'
              }`}
            >
              Menu
            </span>
          </button>
        </div>
      </nav>

      {/* Live Toast Notification when Calon PU submits via Shared Link */}
      <IntakeToast
        item={notifications.activeToast}
        onView={handleOpenNotificationProspect}
        onDismiss={notifications.dismissToast}
      />

      {shareModalOpen ? (
        <Suspense fallback={null}>
          <ShareIntakeModal
            uid={uid}
            defaultP3hName={settings.namaP3hDefault || user.displayName || ''}
            onClose={() => setShareModalOpen(false)}
            onPreviewForm={(token) => {
              setShareModalOpen(false);
              setPreviewToken(token);
            }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}

export default function App() {
  const publicFormToken =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('form')?.trim() || null
      : null;

  useEffect(() => {
    document.title = publicFormToken ? 'Form Data Calon Pelaku Usaha' : 'TOOLS P3H';
  }, [publicFormToken]);

  return (
    <ErrorBoundary>
      {publicFormToken ? (
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm font-medium text-slate-500">
              Memuat formulir...
            </div>
          }
        >
          <PublicProspectForm token={publicFormToken} />
        </Suspense>
      ) : (
        <WorkbookWorkspace />
      )}
    </ErrorBoundary>
  );
}
