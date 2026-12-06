import * as XLSX from 'xlsx';
import {
  AppDatabase,
  ResearchRecord,
  StatusOption,
  TableColumn,
} from '../types/research';
import {generateId} from './dateAndFormat';
import {getOptionById, getTotalPaid} from './storageAndFilters';

export function exportResearchToExcel(
  db: AppDatabase,
  recordsToExport: ResearchRecord[] = db.records,
): void {
  const orderedCols = db.columns.filter((c) => c.visible);

  const rows = recordsToExport.map((rec) => {
    const rowObj: Record<string, string | number> = {};
    for (const col of orderedCols) {
      if (col.key === 'fullName') {
        rowObj[col.label] = rec.fullName;
      } else if (col.key === 'phone') {
        rowObj[col.label] = rec.phone;
      } else if (col.key === 'title') {
        rowObj[col.label] = rec.title;
      } else if (col.key === 'institutionStatus') {
        const label = getOptionById(db.institutionOptions, rec.institutionStatusId)?.label ?? '';
        const tags = rec.institutionAssignees.length > 0 ? ` | ${rec.institutionAssignees.join('، ')}` : '';
        rowObj[col.label] = `${label}${tags}`;
      } else if (col.key === 'researcherStatus') {
        const label = getOptionById(db.researcherOptions, rec.researcherStatusId)?.label ?? '';
        const tags = rec.researcherAssignees.length > 0 ? ` | ${rec.researcherAssignees.join('، ')}` : '';
        rowObj[col.label] = `${label}${tags}`;
      } else if (col.key === 'finance') {
        const finLabel = getOptionById(db.financeOptions, rec.financialStatusId)?.label ?? '';
        const paid = getTotalPaid(rec);
        rowObj[col.label] = paid > 0 ? `${finLabel} (${paid.toLocaleString('fa-IR')} تومان)` : finLabel;
      } else if (col.key === 'notes') {
        rowObj[col.label] = rec.notes;
      } else if (col.isCustom) {
        rowObj[col.label] = rec.customFields[col.key] ?? '';
      }
    }
    return rowObj;
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = orderedCols.map((col) => ({
    wch: col.key === 'title' || col.key === 'notes' ? 38 : 22,
  }));

  const workbook = XLSX.utils.book_new();
  if (!workbook.Workbook) workbook.Workbook = {};
  workbook.Workbook.Views = [{RTL: true}];
  XLSX.utils.book_append_sheet(workbook, worksheet, 'پژوهش‌ها');

  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `research-tracking-${today}.xlsx`);
}

function splitStatusAndAssignees(raw: string): {statusText: string; assignees: string[]} {
  const parts = raw.split('|');
  const statusText = (parts[0] ?? '').trim();
  const assigneesRaw = (parts[1] ?? '').trim();
  const assignees = assigneesRaw
    ? assigneesRaw
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  return {statusText, assignees};
}

function findOrCreateOption(
  label: string,
  options: StatusOption[],
  defaultFallbackId: string,
): {optionId: string; newOption?: StatusOption} {
  const cleaned = label.trim();
  if (!cleaned) return {optionId: defaultFallbackId};
  const exact = options.find((o) => o.label.trim() === cleaned);
  if (exact) return {optionId: exact.id};
  const partial = options.find((o) => cleaned.includes(o.label) || o.label.includes(cleaned));
  if (partial) return {optionId: partial.id};

  const newOpt: StatusOption = {
    id: generateId('opt'),
    label: cleaned,
    bgColor: '#E2E8F0',
    textColor: '#1E293B',
  };
  return {optionId: newOpt.id, newOption: newOpt};
}

export async function importResearchFromExcel(
  file: File,
  currentDb: AppDatabase,
): Promise<{
  importedRecords: ResearchRecord[];
  addedInstitutionOptions: StatusOption[];
  addedResearcherOptions: StatusOption[];
  addedColumns: TableColumn[];
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, {type: 'array'});
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('فایل اکسل/CSV خالی است.');
  }
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {defval: ''});

  if (rawRows.length === 0) {
    throw new Error('هیچ ردیف داده‌ای در فایل یافت نشد.');
  }

  const instPool = [...currentDb.institutionOptions];
  const resPool = [...currentDb.researcherOptions];
  const addedInstitutionOptions: StatusOption[] = [];
  const addedResearcherOptions: StatusOption[] = [];
  const addedColumns: TableColumn[] = [];

  const knownColMap = new Map<string, TableColumn>();
  for (const col of currentDb.columns) {
    knownColMap.set(col.label.trim(), col);
  }

  // Inspect headers to detect any new custom columns
  const firstRowKeys = Object.keys(rawRows[0]);
  for (const header of firstRowKeys) {
    const trimmed = header.trim();
    if (!trimmed) continue;
    if (!knownColMap.has(trimmed)) {
      const normalized = trimmed.replace(/\s+/g, '');
      const isCoreMatch =
        normalized.includes('نام') ||
        normalized.includes('تلفن') ||
        normalized.includes('تماس') ||
        normalized.includes('عنوان') ||
        normalized.includes('مؤسسه') ||
        normalized.includes('موسسه') ||
        normalized.includes('پژوهشگر') ||
        normalized.includes('مالی') ||
        normalized.includes('توضیحات');

      if (!isCoreMatch) {
        const newCol: TableColumn = {
          id: generateId('col'),
          key: `custom_${generateId('k')}`,
          label: trimmed,
          isCore: false,
          isCustom: true,
          visible: true,
        };
        knownColMap.set(trimmed, newCol);
        addedColumns.push(newCol);
      }
    }
  }

  const now = new Date().toISOString();
  const importedRecords: ResearchRecord[] = rawRows.map((row) => {
    let fullName = '';
    let phone = '';
    let title = '';
    let instRaw = '';
    let resRaw = '';
    let finRaw = '';
    let notes = '';
    const customFields: Record<string, string> = {};

    for (const [rawKey, rawVal] of Object.entries(row)) {
      const key = rawKey.trim();
      const val = String(rawVal ?? '').trim();
      const col = knownColMap.get(key);

      if (col) {
        switch (col.key) {
          case 'fullName':
            fullName = val;
            break;
          case 'phone':
            phone = val;
            break;
          case 'title':
            title = val;
            break;
          case 'institutionStatus':
            instRaw = val;
            break;
          case 'researcherStatus':
            resRaw = val;
            break;
          case 'finance':
            finRaw = val;
            break;
          case 'notes':
            notes = val;
            break;
          default:
            if (col.isCustom) {
              customFields[col.key] = val;
            }
        }
      } else {
        const norm = key.replace(/\s+/g, '');
        if (norm.includes('نام')) fullName = val;
        else if (norm.includes('تماس') || norm.includes('تلفن') || norm.includes('موبایل')) phone = val;
        else if (norm.includes('عنوان')) title = val;
        else if (norm.includes('مؤسسه') || norm.includes('موسسه')) instRaw = val;
        else if (norm.includes('پژوهشگر')) resRaw = val;
        else if (norm.includes('مالی')) finRaw = val;
        else if (norm.includes('توضیحات')) notes = val;
      }
    }

    const instParsed = splitStatusAndAssignees(instRaw);
    const instMatch = findOrCreateOption(
      instParsed.statusText,
      instPool,
      currentDb.institutionOptions[0]?.id ?? 'inst_awaiting_paper',
    );
    if (instMatch.newOption) {
      instPool.push(instMatch.newOption);
      addedInstitutionOptions.push(instMatch.newOption);
    }

    const resParsed = splitStatusAndAssignees(resRaw);
    const resMatch = findOrCreateOption(
      resParsed.statusText,
      resPool,
      currentDb.researcherOptions[0]?.id ?? 'res_delivered',
    );
    if (resMatch.newOption) {
      resPool.push(resMatch.newOption);
      addedResearcherOptions.push(resMatch.newOption);
    }

    let financialStatusId = 'fin_unpaid';
    if (finRaw.includes('تسویه')) financialStatusId = 'fin_settled';
    else if (finRaw.includes('جزئی')) financialStatusId = 'fin_partial';

    return {
      id: generateId('rec'),
      fullName: fullName || 'پژوهشگر جدید',
      phone,
      title: title || 'بدون عنوان',
      institutionStatusId: instMatch.optionId,
      institutionAssignees: instParsed.assignees,
      institutionStatusChangedAt: now,
      researcherStatusId: resMatch.optionId,
      researcherAssignees: resParsed.assignees,
      researcherStatusChangedAt: now,
      financialStatusId,
      payments: [],
      notes,
      customFields,
      createdAt: now,
      history: [
        {
          id: generateId('h'),
          timestamp: now,
          fieldLabel: 'ورود از فایل اکسل/CSV',
          previousValue: '—',
          newValue: `${instParsed.statusText || 'ثبت اولیه'}`,
        },
      ],
    };
  });

  return {
    importedRecords,
    addedInstitutionOptions,
    addedResearcherOptions,
    addedColumns,
  };
}
