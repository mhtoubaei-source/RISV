import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AlertTriangle, CheckCircle2, Info, X} from 'lucide-react';
import {ColumnManagerModal} from './components/ColumnManagerModal';
import {DeliveryModal} from './components/DeliveryModal';
import {FinanceModal} from './components/FinanceModal';
import {HeaderBar} from './components/HeaderBar';
import {HistoryModal} from './components/HistoryModal';
import {ImportPreviewModal} from './components/ImportPreviewModal';
import {NewResearchModal} from './components/NewResearchModal';
import {NucleusProfileModal} from './components/NucleusProfileModal';
import {NucleusTimelineModal} from './components/NucleusTimelineModal';
import {OfflineIndicator, PWAUpdateBanner} from './components/PWAInstallControls';
import {ReminderModal} from './components/ReminderModal';
import {ResearchTable} from './components/ResearchTable';
import {SettingsModal} from './components/SettingsModal';
import {StatusOptionsModal} from './components/StatusOptionsModal';
import {TopDashboardBar} from './components/TopDashboardBar';
import {
  DEFAULT_SETTINGS,
  THEME_SKINS,
  createInitialDatabase,
} from './data/defaults';
import {useEscapeKey} from './hooks/useEscapeKey';
import {
  AppDatabase,
  AppSettings,
  EvaluationDeliveryEvent,
  ImportPreviewResult,
  NucleusProfile,
  PaymentTransaction,
  QuickFilterType,
  RecordReminder,
  ResearchRecord,
  SaveStatus,
  SortConfig,
  StatusKind,
  StatusOption,
  TableColumn,
} from './types/research';
import {
  formatCurrencyToman,
  formatPersianDate,
  generateId,
  setActiveNumeralSystem,
  toPersianDigits,
} from './utils/dateAndFormat';
import {
  buildDeliveryCorrectionEvent,
  buildDeliveryEvent,
} from './utils/delivery';
import {
  buildImportCommitResult,
  exportResearchToExcel,
  exportSectionToCsv,
  parseExcelFileForPreview,
} from './utils/excelHelper';
import {
  SaveDatabaseResult,
  appendAuditLog,
  exportFullBackupJSON,
  filterRecords,
  getOptionById,
  isAwaitingReviewers,
  isDelayedRecord,
  isMyActionRequired,
  isOpenFinanceRecord,
  isReadyForChair,
  loadDatabaseWithStatus,
  loadRecoverySnapshot,
  normalizeSettings,
  saveDatabase,
  saveRecoverySnapshot,
  sortRecords,
  validateBackupJSON,
} from './utils/storageAndFilters';
import {compareDatabaseSnapshots} from './utils/validation';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

export default function App() {
  const initialLoadRef = useRef<ReturnType<typeof loadDatabaseWithStatus> | null>(null);
  if (initialLoadRef.current === null) {
    initialLoadRef.current = loadDatabaseWithStatus();
  }

  const [db, setDb] = useState<AppDatabase>(() => initialLoadRef.current!.db);
  const dbRef = useRef<AppDatabase>(db);
  dbRef.current = db;

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [startupWarnings, setStartupWarnings] = useState<string[]>(
    () => initialLoadRef.current!.warnings,
  );
  const [hasRecoverySnapshot, setHasRecoverySnapshot] = useState<boolean>(
    () => loadRecoverySnapshot() !== null,
  );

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
  const [importPreview, setImportPreview] = useState<ImportPreviewResult | null>(null);
  const [optionsModalContext, setOptionsModalContext] = useState<{
    kind: StatusKind;
    recordId?: string;
  } | null>(null);
  const [historyRecordId, setHistoryRecordId] = useState<string | null>(null);
  const [financeRecordId, setFinanceRecordId] = useState<string | null>(null);
  const [reminderRecordId, setReminderRecordId] = useState<string | null>(null);
  const [deliveryModalContext, setDeliveryModalContext] = useState<{
    recordId: string;
    sourceKind?: 'institution' | 'researcher' | 'manual';
    defaultTitle?: string;
    defaultAssignee?: string;
    editingEvent?: EvaluationDeliveryEvent;
  } | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEscapeKey(() => setShowClearConfirm(false), showClearConfirm);
  useEscapeKey(() => setDeleteConfirmId(null), Boolean(deleteConfirmId));

  const settings = useMemo(() => normalizeSettings(db.settings), [db.settings]);

  // Keep numeral preference synchronized synchronously before render calculations
  setActiveNumeralSystem(settings.numeralSystem);

  const showToast = (text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = generateId('toast');
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({id, text, tone});
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4500);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  /**
   * Single transactional persistence gateway:
   * - Writes synchronously to localStorage BEFORE reporting success
   * - Never swallows write failures or quota errors
   * - Preserves previous committed state when storage rejects a write
   */
  const commitDbUpdate = (
    updater: (prev: AppDatabase) => AppDatabase,
    opts?: {successToast?: string; toastTone?: ToastMessage['tone']},
  ): SaveDatabaseResult => {
    const prev = dbRef.current;
    const next = updater(prev);
    if (next === prev) {
      return {ok: true, savedAt: prev.lastSavedAt};
    }
    setSaveStatus('saving');
    const result = saveDatabase(next);
    if (!result.ok) {
      setSaveStatus('error');
      setSaveError(result.error || 'خطا در ذخیره‌سازی اطلاعات در مرورگر.');
      showToast(
        result.error || 'ذخیره‌سازی اطلاعات انجام نشد؛ لطفاً فضای مرورگر را بررسی کنید.',
        'error',
      );
      return result;
    }

    const committed: AppDatabase = {
      ...next,
      lastSavedAt: result.savedAt,
    };
    dbRef.current = committed;
    setDb(committed);
    setSaveStatus('saved');
    setSaveError(null);
    if (opts?.successToast) {
      showToast(opts.successToast, opts.toastTone ?? 'success');
    }
    return result;
  };

  const createSafetySnapshot = (reason: string) => {
    const saved = saveRecoverySnapshot(dbRef.current, reason);
    if (saved) {
      setHasRecoverySnapshot(true);
    }
    return saved;
  };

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

  const reminderRecord = useMemo(
    () => db.records.find((r) => r.id === reminderRecordId) ?? null,
    [db.records, reminderRecordId],
  );

  const deliveryRecord = useMemo(
    () =>
      deliveryModalContext
        ? (db.records.find((r) => r.id === deliveryModalContext.recordId) ?? null)
        : null,
    [db.records, deliveryModalContext],
  );

  const handleUpdateSettings = (nextSettings: AppSettings) => {
    const normalized = normalizeSettings(nextSettings);
    commitDbUpdate((prev) => ({
      ...prev,
      settings: normalized,
      auditLogs: appendAuditLog(
        prev.auditLogs,
        'settings_change',
        'به‌روزرسانی تنظیمات ظاهری و عمومی سامانه',
      ),
    }));
  };

  const handleResetSampleData = () => {
    createSafetySnapshot('پیش از بازنشانی به داده‌های نمونه');
    const initial = createInitialDatabase();
    const res = commitDbUpdate(
      (prev) => ({
        ...initial,
        settings: DEFAULT_SETTINGS,
        auditLogs: appendAuditLog(
          prev.auditLogs,
          'reset_sample',
          'بازنشانی سامانه به داده‌های نمونه اولیه',
        ),
      }),
      {successToast: 'سامانه به داده‌ها و تنظیمات اولیه بازنشانی شد.', toastTone: 'info'},
    );
    if (res.ok) {
      setActiveFilter('all');
      setSearchQuery('');
      setShowSettingsModal(false);
    }
  };

  const handleClearAllTables = () => {
    createSafetySnapshot('پیش از پاکسازی کامل جدول‌ها');
    const res = commitDbUpdate(
      (prev) => ({
        ...prev,
        records: [],
        nuclei: prev.nuclei.map((n) => ({
          ...n,
          members: [],
          reports: [],
        })),
        auditLogs: appendAuditLog(
          prev.auditLogs,
          'clear_tables',
          'پاکسازی کامل جدول‌ها و شروع ورود اطلاعات از نو',
          `تعداد رکوردهای قبلی: ${prev.records.length}`,
        ),
      }),
      {
        successToast:
          'تمام جدول‌ها پاکسازی شد. نسخه قبلی برای بازگشت اضطراری در پشتیبان خودکار ذخیره شد.',
        toastTone: 'info',
      },
    );
    if (res.ok) {
      setActiveFilter('all');
      setSearchQuery('');
      setShowClearConfirm(false);
      setShowSettingsModal(false);
    }
  };

  const handleRestoreRecovery = () => {
    const snapshot = loadRecoverySnapshot();
    if (!snapshot) {
      showToast('نسخه پشتیبان خودکاری برای بازگردانی یافت نشد.', 'info');
      setHasRecoverySnapshot(false);
      return;
    }
    const comparison = compareDatabaseSnapshots(dbRef.current, snapshot.db);
    createSafetySnapshot('پیش از بازگردانی پشتیبان خودکار');
    const res = commitDbUpdate((prev) => ({
      ...snapshot.db,
      auditLogs: appendAuditLog(
        prev.auditLogs,
        'recovery_restore',
        'بازگردانی از آخرین پشتیبان خودکار ایمن',
        `${snapshot.reason} | پرونده‌ها: ${comparison.after.records}`,
      ),
    }));
    if (res.ok) {
      showToast(
        `بازگردانی انجام شد (${toPersianDigits(comparison.after.records)} پرونده، ${toPersianDigits(comparison.after.payments)} تراکنش).`,
        'success',
      );
    }
  };

  // Handlers for Research Records
  const handleAddRecord = (newRecord: ResearchRecord) => {
    const now = new Date().toISOString();
    const recordToSave: ResearchRecord = {
      ...newRecord,
      updatedAt: newRecord.updatedAt ?? now,
    };
    commitDbUpdate(
      (prev) => ({
        ...prev,
        records: [recordToSave, ...prev.records],
        auditLogs: appendAuditLog(
          prev.auditLogs,
          'create_record',
          `ثبت پژوهش جدید: ${recordToSave.fullName}`,
          recordToSave.title,
        ),
      }),
      {successToast: `پژوهش «${recordToSave.fullName}» با موفقیت ثبت شد.`},
    );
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
    const now = new Date().toISOString();
    commitDbUpdate((prev) => {
      let changed = false;
      const records = prev.records.map((rec) => {
        if (rec.id !== recordId) return rec;
        const rawOld = rec[field] ?? '';
        if (rawOld === value) return rec;
        changed = true;
        return {
          ...rec,
          [field]: value,
          updatedAt: now,
          history: [
            ...rec.history,
            {
              id: generateId('h'),
              timestamp: now,
              fieldLabel: `ویرایش ${labels[field]}`,
              previousValue: rawOld || '—',
              newValue: value || '—',
            },
          ],
        };
      });
      return changed ? {...prev, records} : prev;
    });
  };

  const handleUpdateCustomField = (
    recordId: string,
    columnKey: string,
    value: string,
  ) => {
    const now = new Date().toISOString();
    commitDbUpdate((prev) => {
      let changed = false;
      const colLabel =
        prev.columns.find((c) => c.key === columnKey)?.label ?? 'ستون سفارشی';
      const records = prev.records.map((rec) => {
        if (rec.id !== recordId) return rec;
        const rawOld = rec.customFields[columnKey] ?? '';
        if (rawOld === value) return rec;
        changed = true;
        return {
          ...rec,
          updatedAt: now,
          customFields: {
            ...rec.customFields,
            [columnKey]: value,
          },
          history: [
            ...rec.history,
            {
              id: generateId('h'),
              timestamp: now,
              fieldLabel: `ویرایش ${colLabel}`,
              previousValue: rawOld || '—',
              newValue: value || '—',
            },
          ],
        };
      });
      return changed ? {...prev, records} : prev;
    });
  };

  const handleChangeStatus = (
    recordId: string,
    kind: 'institution' | 'researcher',
    newStatusId: string,
  ) => {
    const now = new Date().toISOString();
    commitDbUpdate((prev) => {
      let changed = false;
      const records = prev.records.map((rec) => {
        if (rec.id !== recordId) return rec;
        const options =
          kind === 'institution' ? prev.institutionOptions : prev.researcherOptions;
        const currentId =
          kind === 'institution' ? rec.institutionStatusId : rec.researcherStatusId;
        if (currentId === newStatusId) return rec;
        changed = true;

        const prevLabel = getOptionById(options, currentId)?.label ?? 'نامشخص';
        const nextLabel = getOptionById(options, newStatusId)?.label ?? 'نامشخص';

        return {
          ...rec,
          updatedAt: now,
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
      });
      return changed ? {...prev, records} : prev;
    });
  };

  const handleUpdateAssignees = (
    recordId: string,
    kind: 'institution' | 'researcher',
    assignees: string[],
  ) => {
    const now = new Date().toISOString();
    commitDbUpdate((prev) => {
      let changed = false;
      const records = prev.records.map((rec) => {
        if (rec.id !== recordId) return rec;
        const oldList =
          kind === 'institution' ? rec.institutionAssignees : rec.researcherAssignees;
        const prevText = oldList.length > 0 ? oldList.join('، ') : 'بدون نام';
        const nextText = assignees.length > 0 ? assignees.join('، ') : 'بدون نام';
        if (prevText === nextText) return rec;
        changed = true;

        return {
          ...rec,
          updatedAt: now,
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
      });
      return changed ? {...prev, records} : prev;
    });
  };

  const handleAddManualHistory = (recordId: string, note: string) => {
    const trimmed = note.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    commitDbUpdate((prev) => ({
      ...prev,
      records: prev.records.map((rec) => {
        if (rec.id !== recordId) return rec;
        return {
          ...rec,
          updatedAt: now,
          history: [
            ...rec.history,
            {
              id: generateId('h'),
              timestamp: now,
              fieldLabel: 'یادداشت پیگیری',
              previousValue: 'ثبت دستی',
              newValue: trimmed,
            },
          ],
        };
      }),
    }));
  };

  // Reminder Handlers
  const handleSaveReminder = (recordId: string, reminder: RecordReminder) => {
    const now = new Date().toISOString();
    const stateLabel = reminder.completed
      ? 'تکمیل‌شده'
      : !reminder.enabled
        ? 'غیرفعال'
        : `فعال (${toPersianDigits(reminder.days)} روز، موعد ${formatPersianDate(reminder.dueDate)})`;

    commitDbUpdate(
      (prev) => ({
        ...prev,
        records: prev.records.map((rec) => {
          if (rec.id !== recordId) return rec;
          const prevLabel = rec.reminder
            ? `موعد ${formatPersianDate(rec.reminder.dueDate)}`
            : 'بدون یادآور';
          return {
            ...rec,
            reminder,
            updatedAt: now,
            history: [
              ...rec.history,
              {
                id: generateId('h'),
                timestamp: now,
                fieldLabel: 'تنظیم یادآور',
                previousValue: prevLabel,
                newValue: stateLabel,
                detail: reminder.note,
              },
            ],
          };
        }),
      }),
      {
        successToast: reminder.completed
          ? 'یادآور به عنوان تکمیل‌شده علامت خورد.'
          : reminder.enabled
            ? `یادآور برای ${formatPersianDate(reminder.dueDate)} ذخیره شد.`
            : 'یادآور غیرفعال شد.',
      },
    );
  };

  const handleClearReminder = (recordId: string) => {
    const now = new Date().toISOString();
    commitDbUpdate(
      (prev) => ({
        ...prev,
        records: prev.records.map((rec) => {
          if (rec.id !== recordId || !rec.reminder) return rec;
          const prevDue = formatPersianDate(rec.reminder.dueDate);
          return {
            ...rec,
            reminder: undefined,
            updatedAt: now,
            history: [
              ...rec.history,
              {
                id: generateId('h'),
                timestamp: now,
                fieldLabel: 'حذف یادآور',
                previousValue: `موعد ${prevDue}`,
                newValue: 'بدون یادآور',
              },
            ],
          };
        }),
      }),
      {successToast: 'یادآور این ردیف حذف شد.', toastTone: 'info'},
    );
  };

  // Evaluation Delivery Audit Handlers (Immutable Append-Only)
  const handleRecordDelivery = (payload: {
    recordId: string;
    evaluationTitle: string;
    assigneeName: string;
    actualDeliveryDate: string;
    notes?: string;
    recordedBy?: string;
    sourceKind?: 'institution' | 'researcher' | 'manual';
  }): {ok: boolean; error?: string} => {
    const targetRec = dbRef.current.records.find((r) => r.id === payload.recordId);
    if (!targetRec) {
      return {ok: false, error: 'پرونده پژوهش موردنظر یافت نشد.'};
    }

    const built = buildDeliveryEvent({
      ...payload,
      existingEvents: targetRec.deliveryEvents ?? [],
    });
    if (!built.ok || !built.event) {
      return {ok: false, error: built.error || 'خطا در ثبت رویداد تحویل.'};
    }

    const event = built.event;
    const now = event.recordedAt;
    const saveRes = commitDbUpdate(
      (prev) => ({
        ...prev,
        records: prev.records.map((rec) => {
          if (rec.id !== payload.recordId) return rec;
          return {
            ...rec,
            updatedAt: now,
            deliveryEvents: [...(rec.deliveryEvents ?? []), event],
            history: [
              ...rec.history,
              {
                id: generateId('h'),
                timestamp: now,
                fieldLabel: 'ثبت تحویل ارزیابی',
                previousValue: event.assigneeName,
                newValue: `${event.evaluationTitle} (تاریخ واقعی: ${formatPersianDate(event.actualDeliveryDate)})`,
                detail: event.notes,
                actorName: event.recordedBy,
              },
            ],
          };
        }),
      }),
      {
        successToast: `تحویل «${event.evaluationTitle}» با تاریخ واقعی ${formatPersianDate(event.actualDeliveryDate)} در سوابق ثبت شد.`,
      },
    );

    if (!saveRes.ok) {
      return {ok: false, error: saveRes.error || 'خطا در ذخیره‌سازی رویداد تحویل.'};
    }
    return {ok: true};
  };

  const handleCorrectDelivery = (payload: {
    recordId: string;
    originalEvent: EvaluationDeliveryEvent;
    newActualDeliveryDate: string;
    newEvaluationTitle: string;
    newAssigneeName: string;
    reasonNote: string;
    recordedBy?: string;
  }): {ok: boolean; error?: string} => {
    const built = buildDeliveryCorrectionEvent({
      originalEvent: payload.originalEvent,
      newActualDeliveryDate: payload.newActualDeliveryDate,
      newEvaluationTitle: payload.newEvaluationTitle,
      newAssigneeName: payload.newAssigneeName,
      reasonNote: payload.reasonNote,
      recordedBy: payload.recordedBy,
    });
    if (!built.ok || !built.event) {
      return {ok: false, error: built.error || 'خطا در ثبت اصلاحیه تحویل.'};
    }

    const correction = built.event;
    const now = correction.recordedAt;
    const saveRes = commitDbUpdate(
      (prev) => ({
        ...prev,
        records: prev.records.map((rec) => {
          if (rec.id !== payload.recordId) return rec;
          return {
            ...rec,
            updatedAt: now,
            // Append new correction event; NEVER overwrite or erase originalEvent!
            deliveryEvents: [...(rec.deliveryEvents ?? []), correction],
            history: [
              ...rec.history,
              {
                id: generateId('h'),
                timestamp: now,
                fieldLabel: 'اصلاح تاریخ تحویل ارزیابی',
                previousValue: `${payload.originalEvent.evaluationTitle} (${formatPersianDate(payload.originalEvent.actualDeliveryDate)})`,
                newValue: `${correction.evaluationTitle} (${formatPersianDate(correction.actualDeliveryDate)})`,
                detail: correction.notes,
                actorName: correction.recordedBy,
              },
            ],
          };
        }),
      }),
      {
        successToast: 'اصلاحیه جدید با حفظ سابقه قبلی در تاریخچه ارزیابی‌ها ثبت شد.',
      },
    );

    if (!saveRes.ok) {
      return {ok: false, error: saveRes.error || 'خطا در ذخیره‌سازی اصلاحیه.'};
    }
    return {ok: true};
  };

  // Financial Handlers
  const handleChangeFinancialStatus = (recordId: string, statusId: string) => {
    const now = new Date().toISOString();
    commitDbUpdate((prev) => {
      let changed = false;
      const records = prev.records.map((rec) => {
        if (rec.id !== recordId || rec.financialStatusId === statusId) return rec;
        changed = true;
        const prevLabel =
          getOptionById(prev.financeOptions, rec.financialStatusId)?.label ?? 'نامشخص';
        const nextLabel = getOptionById(prev.financeOptions, statusId)?.label ?? 'نامشخص';
        return {
          ...rec,
          updatedAt: now,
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
      });
      return changed ? {...prev, records} : prev;
    });
  };

  const handleUpdateApprovedBudget = (recordId: string, budget?: number) => {
    const now = new Date().toISOString();
    commitDbUpdate(
      (prev) => {
        let changed = false;
        const records = prev.records.map((rec) => {
          if (rec.id !== recordId) return rec;
          if (rec.approvedBudget === budget) return rec;
          changed = true;
          const prevDisplay =
            rec.approvedBudget !== undefined
              ? formatCurrencyToman(rec.approvedBudget)
              : 'تعیین نشده';
          const nextDisplay =
            budget !== undefined ? formatCurrencyToman(budget) : 'تعیین نشده';
          return {
            ...rec,
            updatedAt: now,
            approvedBudget: budget,
            history: [
              ...rec.history,
              {
                id: generateId('h'),
                timestamp: now,
                fieldLabel: 'ویرایش مبلغ مصوب مالی',
                previousValue: prevDisplay,
                newValue: nextDisplay,
              },
            ],
          };
        });
        return changed ? {...prev, records} : prev;
      },
      {successToast: 'مبلغ مصوب مالی ذخیره شد.'},
    );
  };

  const handleAddPayment = (recordId: string, payment: PaymentTransaction) => {
    const now = new Date().toISOString();
    commitDbUpdate(
      (prev) => ({
        ...prev,
        records: prev.records.map((rec) => {
          if (rec.id !== recordId) return rec;
          return {
            ...rec,
            updatedAt: now,
            // Do NOT blindly force status to settled/partial — user chooses status explicitly;
            // getFinancialSummary flags any mismatch between status label and payments clearly.
            payments: [...rec.payments, payment],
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
      }),
      {successToast: 'تراکنش مالی با موفقیت ثبت شد.'},
    );
  };

  const handleUpdatePayment = (recordId: string, updatedPayment: PaymentTransaction) => {
    const now = new Date().toISOString();
    commitDbUpdate(
      (prev) => ({
        ...prev,
        records: prev.records.map((rec) => {
          if (rec.id !== recordId) return rec;
          const previous = rec.payments.find((p) => p.id === updatedPayment.id);
          if (!previous) return rec;
          return {
            ...rec,
            updatedAt: now,
            payments: rec.payments.map((p) =>
              p.id === updatedPayment.id ? {...updatedPayment, updatedAt: now} : p,
            ),
            history: [
              ...rec.history,
              {
                id: generateId('h'),
                timestamp: now,
                fieldLabel: 'ویرایش تراکنش مالی',
                previousValue: `${formatCurrencyToman(previous.amount)} (${previous.paidTo})`,
                newValue: `${formatCurrencyToman(updatedPayment.amount)} (${updatedPayment.paidTo})`,
                detail: updatedPayment.description,
              },
            ],
          };
        }),
      }),
      {successToast: 'تراکنش مالی ویرایش و در تاریخچه ثبت شد.'},
    );
  };

  const handleDeletePayment = (recordId: string, paymentId: string) => {
    const now = new Date().toISOString();
    commitDbUpdate(
      (prev) => ({
        ...prev,
        records: prev.records.map((rec) => {
          if (rec.id !== recordId) return rec;
          const target = rec.payments.find((p) => p.id === paymentId);
          if (!target) return rec;
          return {
            ...rec,
            updatedAt: now,
            payments: rec.payments.filter((p) => p.id !== paymentId),
            history: [
              ...rec.history,
              {
                id: generateId('h'),
                timestamp: now,
                fieldLabel: 'حذف تراکنش مالی',
                previousValue: `${formatCurrencyToman(target.amount)} (${target.paidTo})`,
                newValue: 'حذف‌شده',
                detail: target.description,
              },
            ],
          };
        }),
      }),
      {successToast: 'تراکنش مالی حذف و در تاریخچه پرونده ثبت شد.', toastTone: 'info'},
    );
  };

  // Status Options Management (Single Source of Truth + Immediate LocalStorage Persistence)
  const handleAddStatusOption = (
    kind: StatusKind,
    payload: {label: string; bgColor: string; textColor: string},
    targetRecordId?: string,
  ): {ok: boolean; option?: StatusOption; message?: string} => {
    const trimmed = payload.label.trim();
    if (!trimmed) {
      return {ok: false, message: 'عنوان گزینه جدید نمی‌تواند خالی باشد.'};
    }

    const currentList =
      kind === 'institution'
        ? dbRef.current.institutionOptions
        : kind === 'researcher'
          ? dbRef.current.researcherOptions
          : dbRef.current.financeOptions;

    const existingSameLabel = currentList.find((o) => o.label.trim() === trimmed);
    if (existingSameLabel) {
      if (targetRecordId && (kind === 'institution' || kind === 'researcher')) {
        handleChangeStatus(targetRecordId, kind, existingSameLabel.id);
        return {ok: true, option: existingSameLabel};
      }
      return {ok: false, message: `گزینه «${trimmed}» از قبل وجود دارد.`};
    }

    const existingIds = new Set(currentList.map((o) => o.id));
    let newId = generateId(kind.slice(0, 4));
    while (existingIds.has(newId)) {
      newId = generateId(kind.slice(0, 4));
    }

    const newOption: StatusOption = {
      id: newId,
      label: trimmed,
      bgColor: payload.bgColor || '#E2E8F0',
      textColor: payload.textColor || '#1E293B',
    };

    const now = new Date().toISOString();

    const saveRes = commitDbUpdate((prev) => {
      const baseOptions =
        kind === 'institution'
          ? prev.institutionOptions
          : kind === 'researcher'
            ? prev.researcherOptions
            : prev.financeOptions;

      if (baseOptions.some((o) => o.label.trim() === trimmed)) {
        return prev;
      }

      const nextOptions = [...baseOptions, newOption];

      const nextRecords = targetRecordId
        ? prev.records.map((rec) => {
            if (rec.id !== targetRecordId) return rec;
            if (kind === 'institution') {
              const prevLabel =
                getOptionById(prev.institutionOptions, rec.institutionStatusId)?.label ?? 'نامشخص';
              return {
                ...rec,
                updatedAt: now,
                institutionStatusId: newOption.id,
                institutionStatusChangedAt: now,
                history: [
                  ...rec.history,
                  {
                    id: generateId('h'),
                    timestamp: now,
                    fieldLabel: 'وضعیت مؤسسه',
                    previousValue: prevLabel,
                    newValue: newOption.label,
                  },
                ],
              };
            }
            if (kind === 'researcher') {
              const prevLabel =
                getOptionById(prev.researcherOptions, rec.researcherStatusId)?.label ?? 'نامشخص';
              return {
                ...rec,
                updatedAt: now,
                researcherStatusId: newOption.id,
                researcherStatusChangedAt: now,
                history: [
                  ...rec.history,
                  {
                    id: generateId('h'),
                    timestamp: now,
                    fieldLabel: 'وضعیت پژوهشگر',
                    previousValue: prevLabel,
                    newValue: newOption.label,
                  },
                ],
              };
            }
            const prevLabel =
              getOptionById(prev.financeOptions, rec.financialStatusId)?.label ?? 'نامشخص';
            return {
              ...rec,
              updatedAt: now,
              financialStatusId: newOption.id,
              history: [
                ...rec.history,
                {
                  id: generateId('h'),
                  timestamp: now,
                  fieldLabel: 'وضعیت مالی',
                  previousValue: prevLabel,
                  newValue: newOption.label,
                },
              ],
            };
          })
        : prev.records;

      return {
        ...prev,
        records: nextRecords,
        auditLogs: appendAuditLog(
          prev.auditLogs,
          'status_options_change',
          `افزودن گزینه وضعیت جدید (${kind}): ${newOption.label}`,
        ),
        ...(kind === 'institution' ? {institutionOptions: nextOptions} : {}),
        ...(kind === 'researcher' ? {researcherOptions: nextOptions} : {}),
        ...(kind === 'finance' ? {financeOptions: nextOptions} : {}),
      };
    });

    if (!saveRes.ok) {
      return {ok: false, message: saveRes.error || 'خطا در ذخیره‌سازی گزینه جدید.'};
    }

    showToast(`گزینه «${trimmed}» اضافه و در سامانه ذخیره شد.`);
    return {ok: true, option: newOption};
  };

  const handleSaveStatusOptions = (
    kind: StatusKind,
    updated: StatusOption[],
    opts?: {silent?: boolean},
  ) => {
    const seenIds = new Set<string>();
    const sanitized: StatusOption[] = [];
    for (const item of updated) {
      const label = item.label.trim();
      if (!label) continue;
      let id = item.id?.trim() || generateId(kind.slice(0, 4));
      while (seenIds.has(id)) {
        id = generateId(kind.slice(0, 4));
      }
      seenIds.add(id);
      sanitized.push({
        id,
        label,
        bgColor: item.bgColor || '#E2E8F0',
        textColor: item.textColor || '#1E293B',
      });
    }

    if (sanitized.length === 0) return;

    const fallbackId = sanitized[0].id;
    const validIds = new Set(sanitized.map((o) => o.id));

    const saveRes = commitDbUpdate((prev) => {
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
        auditLogs: appendAuditLog(
          prev.auditLogs,
          'status_options_change',
          `به‌روزرسانی فهرست گزینه‌های وضعیت (${kind})`,
        ),
        ...(kind === 'institution' ? {institutionOptions: sanitized} : {}),
        ...(kind === 'researcher' ? {researcherOptions: sanitized} : {}),
        ...(kind === 'finance' ? {financeOptions: sanitized} : {}),
      };
    });

    if (saveRes.ok && !opts?.silent) {
      showToast('گزینه‌ها و رنگ‌بندی با موفقیت در کل جدول ذخیره و به‌روزرسانی شد.');
    }
  };

  // Column Management
  const handleSaveColumns = (updatedColumns: TableColumn[]) => {
    const saveRes = commitDbUpdate(
      (prev) => ({
        ...prev,
        columns: updatedColumns,
        auditLogs: appendAuditLog(
          prev.auditLogs,
          'columns_change',
          'تغییر چیدمان یا ساختار ستون‌های جدول',
          `تعداد ستون‌ها: ${updatedColumns.length}`,
        ),
      }),
      {successToast: 'چیدمان ستون‌های جدول ذخیره شد.'},
    );
    if (saveRes.ok && sortConfig) {
      const stillVisible = updatedColumns.some(
        (c) => c.key === sortConfig.columnKey && c.visible,
      );
      if (!stillVisible) setSortConfig(null);
    }
  };

  // Nucleus Management
  const handleSaveNucleus = (updated: NucleusProfile) => {
    commitDbUpdate(
      (prev) => ({
        ...prev,
        nuclei: prev.nuclei.map((n) => (n.id === updated.id ? updated : n)),
        auditLogs: appendAuditLog(
          prev.auditLogs,
          'nucleus_change',
          `ویرایش مشخصات هسته علمی: ${updated.name}`,
        ),
      }),
      {successToast: 'اطلاعات هسته علمی ذخیره شد.'},
    );
  };

  const handleCreateNucleus = (created: NucleusProfile) => {
    commitDbUpdate(
      (prev) => ({
        ...prev,
        nuclei: [...prev.nuclei, created],
        activeNucleusId: created.id,
        auditLogs: appendAuditLog(
          prev.auditLogs,
          'nucleus_change',
          `ایجاد هسته علمی جدید: ${created.name}`,
        ),
      }),
      {successToast: 'هسته علمی جدید ایجاد شد.'},
    );
  };

  const handleSetNucleusStage = (stageId: string) => {
    commitDbUpdate(
      (prev) => ({
        ...prev,
        nuclei: prev.nuclei.map((n) =>
          n.id === activeNucleus.id ? {...n, currentStageId: stageId} : n,
        ),
        auditLogs: appendAuditLog(
          prev.auditLogs,
          'nucleus_change',
          `تغییر مرحله سیر کلی هسته ${activeNucleus.name}`,
          stageId,
        ),
      }),
      {successToast: 'مرحله فعلی هسته در تایم‌لاین به‌روزرسانی شد.'},
    );
  };

  // Excel, CSV & JSON Import/Export
  const handleExportExcel = () => {
    try {
      exportResearchToExcel(db, sortedRecords);
      showToast('فایل اکسل چندشیته (پژوهش‌ها، پرداخت‌ها و تاریخچه) دانلود شد.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'خطا در تولید فایل اکسل.',
        'error',
      );
    }
  };

  const handleExportCsv = (section: 'records' | 'payments' | 'history' | 'deliveries') => {
    try {
      exportSectionToCsv(section, db, sortedRecords);
      const labels = {
        records: 'پژوهش‌ها',
        payments: 'پرداخت‌ها',
        history: 'تاریخچه تغییرات',
        deliveries: 'تحویل ارزیابی‌ها',
      };
      showToast(`خروجی CSV بخش «${labels[section]}» با رمزگذاری استاندارد UTF-8 دانلود شد.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'داده‌ای برای خروجی CSV وجود ندارد.',
        'info',
      );
    }
  };

  const handleSelectImportExcelFile = async (file: File) => {
    try {
      const preview = await parseExcelFileForPreview(file, dbRef.current);
      setImportPreview(preview);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'خطا در خواندن فایل اکسل/CSV.',
        'error',
      );
    }
  };

  const handleConfirmImportExcel = (includeDuplicates: boolean) => {
    if (!importPreview) return;
    createSafetySnapshot(`پیش از ورود فایل اکسل ${importPreview.fileName}`);
    const delta = buildImportCommitResult(importPreview, dbRef.current, {includeDuplicates});
    if (delta.recordsToAdd.length === 0) {
      setImportPreview(null);
      showToast('هیچ ردیف جدیدی برای ثبت وجود نداشت.', 'info');
      return;
    }

    const res = commitDbUpdate((prev) => ({
      ...prev,
      records: [...delta.recordsToAdd, ...prev.records],
      institutionOptions: [...prev.institutionOptions, ...delta.addedInstitutionOptions],
      researcherOptions: [...prev.researcherOptions, ...delta.addedResearcherOptions],
      columns: [...prev.columns, ...delta.addedColumns],
      auditLogs: appendAuditLog(
        prev.auditLogs,
        'import_excel',
        `ورود ${delta.recordsToAdd.length} پژوهش از فایل ${importPreview.fileName}`,
        includeDuplicates ? 'شامل ردیف‌های تکراری' : 'بدون ردیف‌های تکراری',
      ),
    }));

    if (res.ok) {
      showToast(
        `${toPersianDigits(delta.recordsToAdd.length)} پژوهش با موفقیت از «${importPreview.fileName}» وارد شد (رکوردهای قبلی دست‌نخورده ماندند).`,
      );
      setImportPreview(null);
    }
  };

  const handleExportJSON = () => {
    try {
      exportFullBackupJSON(db);
      showToast('فایل پشتیبان کامل (JSON) با موفقیت ذخیره شد.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'خطا در دریافت فایل پشتیبان.',
        'error',
      );
    }
  };

  const handleImportJSON = async (file: File) => {
    try {
      const text = await file.text();
      const restored = validateBackupJSON(text);
      const comparison = compareDatabaseSnapshots(dbRef.current, restored);
      createSafetySnapshot(`پیش از بازیابی فایل JSON (${file.name})`);

      const res = commitDbUpdate((prev) => ({
        ...restored,
        auditLogs: appendAuditLog(
          prev.auditLogs,
          'import_backup',
          `بازیابی اطلاعات از فایل پشتیبان ${file.name}`,
          `پرونده: ${comparison.before.records} → ${comparison.after.records} | تراکنش: ${comparison.before.payments} → ${comparison.after.payments}`,
        ),
      }));

      if (res.ok) {
        const suffix = comparison.warnings.length > 0
          ? ' (توجه: نسخه قبلی در پشتیبان خودکار ذخیره شد.)'
          : '';
        showToast(
          `بازیابی انجام شد: ${toPersianDigits(comparison.after.records)} پرونده و ${toPersianDigits(comparison.after.payments)} تراکنش.${suffix}`,
          comparison.warnings.length > 0 ? 'info' : 'success',
        );
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'فایل پشتیبان نامعتبر است.',
        'error',
      );
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteConfirmId) return;
    const target = dbRef.current.records.find((r) => r.id === deleteConfirmId);
    const res = commitDbUpdate(
      (prev) => ({
        ...prev,
        records: prev.records.filter((r) => r.id !== deleteConfirmId),
        auditLogs: appendAuditLog(
          prev.auditLogs,
          'delete_record',
          `حذف پرونده پژوهش: ${target?.fullName ?? deleteConfirmId}`,
          target?.title,
        ),
      }),
      {successToast: 'ردیف پژوهش حذف شد.', toastTone: 'info'},
    );
    if (res.ok) {
      setDeleteConfirmId(null);
    }
  };

  const recordToDelete = db.records.find((r) => r.id === deleteConfirmId);

  return (
    <div className="min-h-screen md:h-dvh md:overflow-y-auto bg-[#F8FAFC] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100 flex flex-col">
      <HeaderBar
        activeNucleusName={activeNucleus?.name ?? 'هسته علمی'}
        saveStatus={saveStatus}
        saveError={saveError}
        hasRecoverySnapshot={hasRecoverySnapshot}
        onRestoreRecovery={handleRestoreRecovery}
        onOpenNucleusModal={() => setShowNucleusModal(true)}
        onOpenTimelineModal={() => setShowTimelineModal(true)}
        onOpenSettingsModal={() => setShowSettingsModal(true)}
        onAddNewRecord={() => setShowNewModal(true)}
        onExportJSON={handleExportJSON}
        onImportJSON={handleImportJSON}
      />

      <main className="flex w-full flex-1 min-h-0 flex-col gap-3 px-3 py-2.5 sm:px-5 sm:py-3">
        {/* Startup Data Integrity / Recovery Notice */}
        {startupWarnings.length > 0 && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="space-y-0.5">
                {startupWarnings.map((w, i) => (
                  <p key={i}>{w}</p>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStartupWarnings([])}
              aria-label="بستن هشدار"
              className="rounded p-0.5 text-amber-700 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/60 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <TopDashboardBar
          counts={counts}
          activeFilter={activeFilter}
          onSelectFilter={setActiveFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onExportExcel={handleExportExcel}
          onExportCsv={handleExportCsv}
          onImportExcel={handleSelectImportExcelFile}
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
          tableDensity={settings.tableDensity}
          sortConfig={sortConfig}
          onToggleSort={handleToggleSort}
          onClearSort={() => setSortConfig(null)}
          onToggleStatusSortBy={handleToggleStatusSortBy}
          onUpdateField={handleUpdateField}
          onUpdateCustomField={handleUpdateCustomField}
          onChangeStatus={handleChangeStatus}
          onUpdateAssignees={handleUpdateAssignees}
          onQuickCreateStatusOption={(recordId, kind, payload) =>
            handleAddStatusOption(kind, payload, recordId)
          }
          onOpenOptionsManager={(kind, recordId) =>
            setOptionsModalContext({kind, recordId})
          }
          onOpenHistory={(id) => setHistoryRecordId(id)}
          onOpenFinance={(id) => setFinanceRecordId(id)}
          onOpenReminder={(id) => setReminderRecordId(id)}
          onOpenDelivery={(recordId, sourceKind, defaultTitle, defaultAssignee) =>
            setDeliveryModalContext({
              recordId,
              sourceKind,
              defaultTitle,
              defaultAssignee,
            })
          }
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

      {importPreview && (
        <ImportPreviewModal
          preview={importPreview}
          onCancel={() => setImportPreview(null)}
          onConfirm={handleConfirmImportExcel}
        />
      )}

      {showColumnManager && (
        <ColumnManagerModal
          columns={db.columns}
          onClose={() => setShowColumnManager(false)}
          onSaveColumns={handleSaveColumns}
        />
      )}

      {optionsModalContext && (
        <StatusOptionsModal
          key={`${optionsModalContext.kind}_${optionsModalContext.recordId ?? 'global'}`}
          kind={optionsModalContext.kind}
          options={
            optionsModalContext.kind === 'institution'
              ? db.institutionOptions
              : optionsModalContext.kind === 'researcher'
                ? db.researcherOptions
                : db.financeOptions
          }
          targetRecordName={
            optionsModalContext.recordId
              ? db.records.find((r) => r.id === optionsModalContext.recordId)?.fullName
              : undefined
          }
          onClose={() => setOptionsModalContext(null)}
          onSaveOptions={(updated, opts) =>
            handleSaveStatusOptions(optionsModalContext.kind, updated, opts)
          }
          onAddOption={(payload, applyToTarget) =>
            handleAddStatusOption(
              optionsModalContext.kind,
              payload,
              applyToTarget ? optionsModalContext.recordId : undefined,
            )
          }
        />
      )}

      {historyRecord && (
        <HistoryModal
          record={historyRecord}
          onClose={() => setHistoryRecordId(null)}
          onAddManualLog={handleAddManualHistory}
          onOpenNewDelivery={(recordId) =>
            setDeliveryModalContext({recordId, sourceKind: 'manual'})
          }
          onCorrectDeliveryEvent={(recordId, editingEvent) =>
            setDeliveryModalContext({recordId, editingEvent})
          }
        />
      )}

      {reminderRecord && (
        <ReminderModal
          record={reminderRecord}
          defaultDays={settings.delayThresholdDays}
          onClose={() => setReminderRecordId(null)}
          onSaveReminder={handleSaveReminder}
          onClearReminder={handleClearReminder}
        />
      )}

      {deliveryRecord && deliveryModalContext && (
        <DeliveryModal
          record={deliveryRecord}
          sourceKind={deliveryModalContext.sourceKind}
          defaultTitle={deliveryModalContext.defaultTitle}
          defaultAssignee={deliveryModalContext.defaultAssignee}
          editingEvent={deliveryModalContext.editingEvent}
          onClose={() => setDeliveryModalContext(null)}
          onRecordDelivery={handleRecordDelivery}
          onCorrectDelivery={handleCorrectDelivery}
        />
      )}

      {financeRecord && (
        <FinanceModal
          record={financeRecord}
          financeOptions={db.financeOptions}
          onClose={() => setFinanceRecordId(null)}
          onChangeFinancialStatus={handleChangeFinancialStatus}
          onUpdateApprovedBudget={handleUpdateApprovedBudget}
          onAddPayment={handleAddPayment}
          onUpdatePayment={handleUpdatePayment}
          onDeletePayment={handleDeletePayment}
          onOpenFinanceOptions={() =>
            setOptionsModalContext({kind: 'finance', recordId: financeRecord.id})
          }
        />
      )}

      {showNucleusModal && (
        <NucleusProfileModal
          nuclei={db.nuclei}
          activeNucleusId={db.activeNucleusId}
          onClose={() => setShowNucleusModal(false)}
          onSelectActiveNucleus={(id) =>
            commitDbUpdate((prev) => ({...prev, activeNucleusId: id}))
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
        <div
          role="dialog"
          aria-modal="true"
          aria-label="پاکسازی کامل جدول‌ها"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              پاکسازی کامل جدول‌ها و شروع از صفر
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              با تایید این گزینه، تمام ردیف‌های فعلی جدول پژوهش، لیست اعضای هسته و گزارش‌های نمونه پاک می‌شوند تا بتوانید اطلاعات واقعی خود را از ابتدا وارد کنید (پیش از پاکسازی یک نسخه پشتیبان خودکار برای بازگردانی ذخیره می‌شود).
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
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تایید حذف پرونده پژوهش"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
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
          role={toast.tone === 'error' ? 'alert' : 'status'}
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
          ) : toast.tone === 'error' ? (
            <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          )}
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="بستن اعلان"
            className="mr-1 rounded p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <PWAUpdateBanner />
      <OfflineIndicator />
    </div>
  );
}
