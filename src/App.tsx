import React, {useEffect, useMemo, useState} from 'react';
import {CheckCircle2, Info, X} from 'lucide-react';
import {ColumnManagerModal} from './components/ColumnManagerModal';
import {FinanceModal} from './components/FinanceModal';
import {HeaderBar} from './components/HeaderBar';
import {HistoryModal} from './components/HistoryModal';
import {NewResearchModal} from './components/NewResearchModal';
import {NucleusProfileModal} from './components/NucleusProfileModal';
import {NucleusTimelineModal} from './components/NucleusTimelineModal';
import {OfflineIndicator} from './components/PWAInstallControls';
import {ResearchTable} from './components/ResearchTable';
import {SettingsModal} from './components/SettingsModal';
import {StatusOptionsModal} from './components/StatusOptionsModal';
import {TopDashboardBar} from './components/TopDashboardBar';
import {
  DEFAULT_SETTINGS,
  THEME_SKINS,
  createInitialDatabase,
} from './data/defaults';
import {
  AppDatabase,
  AppSettings,
  NucleusProfile,
  PaymentTransaction,
  QuickFilterType,
  ResearchRecord,
  SortConfig,
  StatusKind,
  StatusOption,
  TableColumn,
} from './types/research';
import {
  formatCurrencyToman,
  generateId,
  setActiveNumeralSystem,
  toPersianDigits,
} from './utils/dateAndFormat';
import {exportResearchToExcel, importResearchFromExcel} from './utils/excelHelper';
import {
  exportFullBackupJSON,
  filterRecords,
  getOptionById,
  isAwaitingReviewers,
  isDelayedRecord,
  isMyActionRequired,
  isOpenFinanceRecord,
  isReadyForChair,
  loadDatabase,
  normalizeSettings,
  saveDatabase,
  sortRecords,
  validateBackupJSON,
} from './utils/storageAndFilters';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

export default function App() {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [activeFilter, setActiveFilter] = useState<QuickFilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);

  // Modal states
  const [showNewModal, setShowNewModal] = useState(false);
  const [showColumnManager, setShowColumnManager] = useState(false);
  const [showNucleusModal, setShowNucleusModal] = useState(false);
  const [showTimelineModal, setShowTimelineModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [optionsModalKind, setOptionsModalKind] = useState<StatusKind | null>(null);
  const [historyRecordId, setHistoryRecordId] = useState<string | null>(null);
  const [financeRecordId, setFinanceRecordId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const settings = useMemo(() => normalizeSettings(db.settings), [db.settings]);

  // Keep numeral preference synchronized synchronously before render calculations
  setActiveNumeralSystem(settings.numeralSystem);

  const showToast = (text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = generateId('toast');
    setToast({id, text, tone});
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3800);
  };

  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  // Apply theme mode, skin accent CSS variables, font family, and base font size
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.themeMode === 'dark');
    root.style.fontSize = `${settings.fontSizePx}px`;
    root.style.setProperty(
      '--app-font',
      `'${settings.fontFamily}', 'Vazirmatn', system-ui, -apple-system, sans-serif`,
    );

    if (settings.skinId === 'custom' && settings.customSkinColor) {
      root.style.setProperty('--accent-primary', settings.customSkinColor);
      root.style.setProperty('--accent-primary-hover', settings.customSkinColor);
      root.style.setProperty('--accent-soft', '#F1F5F9');
      root.style.setProperty('--accent-text', settings.customSkinColor);
    } else {
      const preset = THEME_SKINS.find((s) => s.id === settings.skinId) ?? THEME_SKINS[0];
      root.style.setProperty('--accent-primary', preset.primary);
      root.style.setProperty('--accent-primary-hover', preset.hover);
      root.style.setProperty('--accent-soft', preset.soft);
      root.style.setProperty('--accent-text', preset.text);
    }
  }, [settings]);

  const activeNucleus = useMemo(
    () => db.nuclei.find((n) => n.id === db.activeNucleusId) ?? db.nuclei[0],
    [db.nuclei, db.activeNucleusId],
  );

  const counts = useMemo(() => {
    const total = db.records.length;
    const myAction = db.records.filter((r) =>
      isMyActionRequired(r, db.institutionOptions, db.researcherOptions),
    ).length;
    const awaitingReviewers = db.records.filter((r) =>
      isAwaitingReviewers(r, db.institutionOptions, db.researcherOptions),
    ).length;
    const readyForChair = db.records.filter((r) =>
      isReadyForChair(r, db.institutionOptions, db.researcherOptions),
    ).length;
    const delayed = db.records.filter((r) =>
      isDelayedRecord(r, settings.delayThresholdDays),
    ).length;
    const openFinance = db.records.filter((r) =>
      isOpenFinanceRecord(r, db.financeOptions),
    ).length;

    return {total, myAction, awaitingReviewers, readyForChair, delayed, openFinance};
  }, [
    db.records,
    db.institutionOptions,
    db.researcherOptions,
    db.financeOptions,
    settings.delayThresholdDays,
  ]);

  const filteredRecords = useMemo(
    () =>
      filterRecords(
        db.records,
        activeFilter,
        searchQuery,
        db.institutionOptions,
        db.researcherOptions,
        db.financeOptions,
        settings.delayThresholdDays,
      ),
    [
      db.records,
      activeFilter,
      searchQuery,
      db.institutionOptions,
      db.researcherOptions,
      db.financeOptions,
      settings.delayThresholdDays,
    ],
  );

  const sortedRecords = useMemo(
    () =>
      sortRecords(
        filteredRecords,
        sortConfig,
        db.columns,
        db.institutionOptions,
        db.researcherOptions,
        db.financeOptions,
      ),
    [
      filteredRecords,
      sortConfig,
      db.columns,
      db.institutionOptions,
      db.researcherOptions,
      db.financeOptions,
    ],
  );

  const handleToggleSort = (columnKey: string) => {
    setSortConfig((prev) => {
      if (!prev || prev.columnKey !== columnKey) {
        return {columnKey, direction: 'asc', statusSortBy: 'stage'};
      }
      if (prev.direction === 'asc') {
        return {...prev, direction: 'desc'};
      }
      return null;
    });
  };

  const handleToggleStatusSortBy = () => {
    setSortConfig((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        statusSortBy: prev.statusSortBy === 'dwell' ? 'stage' : 'dwell',
      };
    });
  };

  const historyRecord = useMemo(
    () => db.records.find((r) => r.id === historyRecordId) ?? null,
    [db.records, historyRecordId],
  );

  const financeRecord = useMemo(
    () => db.records.find((r) => r.id === financeRecordId) ?? null,
    [db.records, financeRecordId],
  );

  const handleUpdateSettings = (nextSettings: AppSettings) => {
    setDb((prev) => ({
      ...prev,
      settings: nextSettings,
    }));
  };

  const handleResetSampleData = () => {
    const initial = createInitialDatabase();
    setDb({
      ...initial,
      settings: DEFAULT_SETTINGS,
    });
    setActiveFilter('all');
    setSearchQuery('');
    setShowSettingsModal(false);
    showToast('سامانه به داده‌ها و تنظیمات اولیه بازنشانی شد.', 'info');
  };

  const handleClearAllTables = () => {
    setDb((prev) => ({
      ...prev,
      records: [],
      nuclei: prev.nuclei.map((n) => ({
        ...n,
        members: [],
        reports: [],
      })),
    }));
    setActiveFilter('all');
    setSearchQuery('');
    setShowClearConfirm(false);
    setShowSettingsModal(false);
    showToast('تمام جدول‌ها پاکسازی شد و آماده ورود اطلاعات جدید است.', 'info');
  };

  // Handlers for Research Records
  const handleAddRecord = (newRecord: ResearchRecord) => {
    setDb((prev) => ({
      ...prev,
      records: [newRecord, ...prev.records],
    }));
    showToast(`پژوهش «${newRecord.fullName}» با موفقیت ثبت شد.`);
  };

  const handleUpdateField = (
    recordId: string,
    field: 'fullName' | 'phone' | 'title' | 'notes',
    value: string,
  ) => {
    const labels: Record<typeof field, string> = {
      fullName: 'نام پژوهشگر',
      phone: 'شماره تماس',
      title: 'عنوان پژوهش',
      notes: 'توضیحات',
    };
    setDb((prev) => ({
      ...prev,
      records: prev.records.map((rec) => {
        if (rec.id !== recordId) return rec;
        const oldVal = rec[field] || '—';
        if (oldVal === value) return rec;
        return {
          ...rec,
          [field]: value,
          history: [
            ...rec.history,
            {
              id: generateId('h'),
              timestamp: new Date().toISOString(),
              fieldLabel: `ویرایش ${labels[field]}`,
              previousValue: oldVal,
              newValue: value || '—',
            },
          ],
        };
      }),
    }));
  };

  const handleUpdateCustomField = (
    recordId: string,
    columnKey: string,
    value: string,
  ) => {
    setDb((prev) => ({
      ...prev,
      records: prev.records.map((rec) => {
        if (rec.id !== recordId) return rec;
        return {
          ...rec,
          customFields: {
            ...rec.customFields,
            [columnKey]: value,
          },
        };
      }),
    }));
  };

  const handleChangeStatus = (
    recordId: string,
    kind: 'institution' | 'researcher',
    newStatusId: string,
  ) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      records: prev.records.map((rec) => {
        if (rec.id !== recordId) return rec;
        const options =
          kind === 'institution' ? prev.institutionOptions : prev.researcherOptions;
        const currentId =
          kind === 'institution' ? rec.institutionStatusId : rec.researcherStatusId;
        if (currentId === newStatusId) return rec;

        const prevLabel = getOptionById(options, currentId)?.label ?? 'نامشخص';
        const nextLabel = getOptionById(options, newStatusId)?.label ?? 'نامشخص';

        return {
          ...rec,
          ...(kind === 'institution'
            ? {
                institutionStatusId: newStatusId,
                institutionStatusChangedAt: now,
              }
            : {
                researcherStatusId: newStatusId,
                researcherStatusChangedAt: now,
              }),
          history: [
            ...rec.history,
            {
              id: generateId('h'),
              timestamp: now,
              fieldLabel: kind === 'institution' ? 'وضعیت مؤسسه' : 'وضعیت پژوهشگر',
              previousValue: prevLabel,
              newValue: nextLabel,
            },
          ],
        };
      }),
    }));
  };

  const handleUpdateAssignees = (
    recordId: string,
    kind: 'institution' | 'researcher',
    assignees: string[],
  ) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      records: prev.records.map((rec) => {
        if (rec.id !== recordId) return rec;
        const oldList =
          kind === 'institution' ? rec.institutionAssignees : rec.researcherAssignees;
        const prevText = oldList.length > 0 ? oldList.join('، ') : 'بدون نام';
        const nextText = assignees.length > 0 ? assignees.join('، ') : 'بدون نام';
        if (prevText === nextText) return rec;

        return {
          ...rec,
          ...(kind === 'institution'
            ? {institutionAssignees: assignees}
            : {researcherAssignees: assignees}),
          history: [
            ...rec.history,
            {
              id: generateId('h'),
              timestamp: now,
              fieldLabel:
                kind === 'institution'
                  ? 'اساتید/افراد مرتبط (مؤسسه)'
                  : 'اساتید/افراد مرتبط (پژوهشگر)',
              previousValue: prevText,
              newValue: nextText,
            },
          ],
        };
      }),
    }));
  };

  const handleAddManualHistory = (recordId: string, note: string) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      records: prev.records.map((rec) => {
        if (rec.id !== recordId) return rec;
        return {
          ...rec,
          history: [
            ...rec.history,
            {
              id: generateId('h'),
              timestamp: now,
              fieldLabel: 'یادداشت پیگیری',
              previousValue: 'ثبت دستی',
              newValue: note,
            },
          ],
        };
      }),
    }));
  };

  // Financial Handlers
  const handleChangeFinancialStatus = (recordId: string, statusId: string) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      records: prev.records.map((rec) => {
        if (rec.id !== recordId || rec.financialStatusId === statusId) return rec;
        const prevLabel =
          getOptionById(prev.financeOptions, rec.financialStatusId)?.label ?? 'نامشخص';
        const nextLabel = getOptionById(prev.financeOptions, statusId)?.label ?? 'نامشخص';
        return {
          ...rec,
          financialStatusId: statusId,
          history: [
            ...rec.history,
            {
              id: generateId('h'),
              timestamp: now,
              fieldLabel: 'وضعیت مالی',
              previousValue: prevLabel,
              newValue: nextLabel,
            },
          ],
        };
      }),
    }));
  };

  const handleAddPayment = (recordId: string, payment: PaymentTransaction) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      records: prev.records.map((rec) => {
        if (rec.id !== recordId) return rec;
        const nextPayments = [...rec.payments, payment];
        const nextStatusId =
          rec.financialStatusId === 'fin_unpaid' ? 'fin_partial' : rec.financialStatusId;
        return {
          ...rec,
          financialStatusId: nextStatusId,
          payments: nextPayments,
          history: [
            ...rec.history,
            {
              id: generateId('h'),
              timestamp: now,
              fieldLabel: 'ثبت تراکنش مالی',
              previousValue: payment.paidTo,
              newValue: formatCurrencyToman(payment.amount),
              detail: payment.description,
            },
          ],
        };
      }),
    }));
    showToast('تراکنش مالی با موفقیت ثبت شد.');
  };

  const handleDeletePayment = (recordId: string, paymentId: string) => {
    setDb((prev) => ({
      ...prev,
      records: prev.records.map((rec) => {
        if (rec.id !== recordId) return rec;
        return {
          ...rec,
          payments: rec.payments.filter((p) => p.id !== paymentId),
        };
      }),
    }));
  };

  // Status Options Management
  const handleSaveStatusOptions = (kind: StatusKind, updated: StatusOption[]) => {
    const fallbackId = updated[0]?.id ?? '';
    const validIds = new Set(updated.map((o) => o.id));

    setDb((prev) => {
      const updatedRecords = prev.records.map((rec) => {
        if (kind === 'institution' && !validIds.has(rec.institutionStatusId)) {
          return {...rec, institutionStatusId: fallbackId};
        }
        if (kind === 'researcher' && !validIds.has(rec.researcherStatusId)) {
          return {...rec, researcherStatusId: fallbackId};
        }
        if (kind === 'finance' && !validIds.has(rec.financialStatusId)) {
          return {...rec, financialStatusId: fallbackId};
        }
        return rec;
      });

      return {
        ...prev,
        records: updatedRecords,
        ...(kind === 'institution' ? {institutionOptions: updated} : {}),
        ...(kind === 'researcher' ? {researcherOptions: updated} : {}),
        ...(kind === 'finance' ? {financeOptions: updated} : {}),
      };
    });

    showToast('گزینه‌ها و رنگ‌بندی با موفقیت در کل جدول به‌روزرسانی شد.');
  };

  // Column Management
  const handleSaveColumns = (updatedColumns: TableColumn[]) => {
    setDb((prev) => ({
      ...prev,
      columns: updatedColumns,
    }));
    if (sortConfig) {
      const stillVisible = updatedColumns.some(
        (c) => c.key === sortConfig.columnKey && c.visible,
      );
      if (!stillVisible) setSortConfig(null);
    }
    showToast('چیدمان ستون‌های جدول ذخیره شد.');
  };

  // Nucleus Management
  const handleSaveNucleus = (updated: NucleusProfile) => {
    setDb((prev) => ({
      ...prev,
      nuclei: prev.nuclei.map((n) => (n.id === updated.id ? updated : n)),
    }));
    showToast('اطلاعات هسته علمی ذخیره شد.');
  };

  const handleCreateNucleus = (created: NucleusProfile) => {
    setDb((prev) => ({
      ...prev,
      nuclei: [...prev.nuclei, created],
      activeNucleusId: created.id,
    }));
    showToast('هسته علمی جدید ایجاد شد.');
  };

  const handleSetNucleusStage = (stageId: string) => {
    setDb((prev) => ({
      ...prev,
      nuclei: prev.nuclei.map((n) =>
        n.id === activeNucleus.id ? {...n, currentStageId: stageId} : n,
      ),
    }));
    showToast('مرحله فعلی هسته در تایم‌لاین به‌روزرسانی شد.');
  };

  // Excel & JSON Import/Export
  const handleExportExcel = () => {
    exportResearchToExcel(db, sortedRecords);
    showToast('فایل اکسل با ساختار ستون‌های جدول آماده و دانلود شد.');
  };

  const handleImportExcel = async (file: File) => {
    try {
      const result = await importResearchFromExcel(file, db);
      setDb((prev) => ({
        ...prev,
        records: [...result.importedRecords, ...prev.records],
        institutionOptions: [...prev.institutionOptions, ...result.addedInstitutionOptions],
        researcherOptions: [...prev.researcherOptions, ...result.addedResearcherOptions],
        columns: [...prev.columns, ...result.addedColumns],
      }));
      showToast(
        `${toPersianDigits(result.importedRecords.length)} پژوهش با موفقیت از فایل اکسل/CSV وارد شد.`,
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'خطا در خواندن فایل اکسل.',
        'error',
      );
    }
  };

  const handleExportJSON = () => {
    exportFullBackupJSON(db);
    showToast('فایل پشتیبان کامل (JSON) با موفقیت ذخیره شد.');
  };

  const handleImportJSON = async (file: File) => {
    try {
      const text = await file.text();
      const restored = validateBackupJSON(text);
      setDb(restored);
      showToast('تمامی اطلاعات و تنظیمات از فایل پشتیبان بازیابی شد.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'فایل پشتیبان نامعتبر است.',
        'error',
      );
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteConfirmId) return;
    setDb((prev) => ({
      ...prev,
      records: prev.records.filter((r) => r.id !== deleteConfirmId),
    }));
    setDeleteConfirmId(null);
    showToast('ردیف پژوهش حذف شد.', 'info');
  };

  const recordToDelete = db.records.find((r) => r.id === deleteConfirmId);

  return (
    <div className="min-h-screen md:h-dvh md:overflow-y-auto bg-[#F8FAFC] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100 flex flex-col">
      <HeaderBar
        activeNucleusName={activeNucleus?.name ?? 'هسته علمی'}
        onOpenNucleusModal={() => setShowNucleusModal(true)}
        onOpenTimelineModal={() => setShowTimelineModal(true)}
        onOpenSettingsModal={() => setShowSettingsModal(true)}
        onAddNewRecord={() => setShowNewModal(true)}
        onExportJSON={handleExportJSON}
        onImportJSON={handleImportJSON}
      />

      <main className="flex w-full flex-1 min-h-0 flex-col gap-3 px-3 py-2.5 sm:px-5 sm:py-3">
        <TopDashboardBar
          counts={counts}
          activeFilter={activeFilter}
          delayThresholdDays={settings.delayThresholdDays}
          onSelectFilter={setActiveFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onExportExcel={handleExportExcel}
          onImportExcel={handleImportExcel}
          onOpenColumnManager={() => setShowColumnManager(true)}
          onRequestClearTables={() => setShowClearConfirm(true)}
        />

        <ResearchTable
          records={sortedRecords}
          totalRecordsCount={db.records.length}
          columns={db.columns}
          institutionOptions={db.institutionOptions}
          researcherOptions={db.researcherOptions}
          financeOptions={db.financeOptions}
          delayThresholdDays={settings.delayThresholdDays}
          tableDensity={settings.tableDensity}
          sortConfig={sortConfig}
          onToggleSort={handleToggleSort}
          onClearSort={() => setSortConfig(null)}
          onToggleStatusSortBy={handleToggleStatusSortBy}
          onUpdateField={handleUpdateField}
          onUpdateCustomField={handleUpdateCustomField}
          onChangeStatus={handleChangeStatus}
          onUpdateAssignees={handleUpdateAssignees}
          onOpenOptionsManager={(kind) => setOptionsModalKind(kind)}
          onOpenHistory={(id) => setHistoryRecordId(id)}
          onOpenFinance={(id) => setFinanceRecordId(id)}
          onDeleteRecord={(id) => setDeleteConfirmId(id)}
          onAddQuickRecord={handleAddRecord}
          onResetFilters={() => {
            setActiveFilter('all');
            setSearchQuery('');
          }}
        />
      </main>

      {/* Modals */}
      {showNewModal && (
        <NewResearchModal
          institutionOptions={db.institutionOptions}
          researcherOptions={db.researcherOptions}
          financeOptions={db.financeOptions}
          onClose={() => setShowNewModal(false)}
          onCreate={handleAddRecord}
        />
      )}

      {showColumnManager && (
        <ColumnManagerModal
          columns={db.columns}
          onClose={() => setShowColumnManager(false)}
          onSaveColumns={handleSaveColumns}
        />
      )}

      {optionsModalKind && (
        <StatusOptionsModal
          kind={optionsModalKind}
          options={
            optionsModalKind === 'institution'
              ? db.institutionOptions
              : optionsModalKind === 'researcher'
                ? db.researcherOptions
                : db.financeOptions
          }
          onClose={() => setOptionsModalKind(null)}
          onSaveOptions={(updated) => handleSaveStatusOptions(optionsModalKind, updated)}
        />
      )}

      {historyRecord && (
        <HistoryModal
          record={historyRecord}
          onClose={() => setHistoryRecordId(null)}
          onAddManualLog={handleAddManualHistory}
        />
      )}

      {financeRecord && (
        <FinanceModal
          record={financeRecord}
          financeOptions={db.financeOptions}
          onClose={() => setFinanceRecordId(null)}
          onChangeFinancialStatus={handleChangeFinancialStatus}
          onAddPayment={handleAddPayment}
          onDeletePayment={handleDeletePayment}
          onOpenFinanceOptions={() => setOptionsModalKind('finance')}
        />
      )}

      {showNucleusModal && (
        <NucleusProfileModal
          nuclei={db.nuclei}
          activeNucleusId={db.activeNucleusId}
          onClose={() => setShowNucleusModal(false)}
          onSelectActiveNucleus={(id) =>
            setDb((prev) => ({...prev, activeNucleusId: id}))
          }
          onSaveNucleus={handleSaveNucleus}
          onCreateNucleus={handleCreateNucleus}
        />
      )}

      {showTimelineModal && activeNucleus && (
        <NucleusTimelineModal
          nucleus={activeNucleus}
          onClose={() => setShowTimelineModal(false)}
          onSetCurrentStage={handleSetNucleusStage}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onResetSampleData={handleResetSampleData}
          onClearAllTables={handleClearAllTables}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {/* Clear All Tables Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              پاکسازی کامل جدول‌ها و شروع از صفر
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              با تایید این گزینه، تمام ردیف‌های فعلی جدول پژوهش، لیست اعضای هسته و گزارش‌های نمونه پاک می‌شوند تا بتوانید اطلاعات واقعی خود را از ابتدا وارد کنید (ستون‌ها، گزینه‌های وضعیت و تنظیمات ظاهری حفظ می‌شوند).
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleClearAllTables}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                پاکسازی کامل و شروع از نو
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && recordToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              تایید حذف پرونده پژوهش
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              آیا از حذف پژوهش «<strong>{recordToDelete.fullName}</strong>» مطمئن هستید؟ این
              عملیات قابل بازگشت نیست.
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                حذف قطعی
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-lg ${
            toast.tone === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200'
              : toast.tone === 'info'
                ? 'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
          }`}
        >
          {toast.tone === 'info' ? (
            <Info className="h-4 w-4 text-slate-500 shrink-0" />
          ) : (
            <CheckCircle2
              className={`h-4 w-4 shrink-0 ${
                toast.tone === 'error' ? 'text-rose-600' : 'text-emerald-600'
              }`}
            />
          )}
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="mr-1 rounded p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
