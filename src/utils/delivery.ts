import {EvaluationDeliveryEvent} from '../types/research';
import {
  generateId,
  isValidIsoDateOnly,
  normalizePersianText,
  toAsciiDigits,
} from './dateAndFormat';

export interface CreateDeliveryInput {
  recordId: string;
  evaluationTitle: string;
  assigneeName: string;
  actualDeliveryDate: string; // Canonical ISO YYYY-MM-DD
  notes?: string;
  sourceKind?: 'institution' | 'researcher' | 'manual';
  recordedBy?: string;
  existingEvents?: EvaluationDeliveryEvent[];
}

export interface DeliveryBuildResult {
  ok: boolean;
  event?: EvaluationDeliveryEvent;
  error?: string;
  isDuplicate?: boolean;
}

function makeSemanticKey(
  evaluationTitle: string,
  assigneeName: string,
  actualDeliveryDate: string,
  status: EvaluationDeliveryEvent['status'],
): string {
  const norm = (s: string) => toAsciiDigits(normalizePersianText(s)).toLowerCase();
  return `${norm(evaluationTitle)}||${norm(assigneeName)}||${actualDeliveryDate}||${status}`;
}

export function buildDeliveryEvent(input: CreateDeliveryInput): DeliveryBuildResult {
  const title = input.evaluationTitle.trim();
  const assignee = input.assigneeName.trim();
  const actualDate = input.actualDeliveryDate.trim();

  if (!title) {
    return {ok: false, error: 'لطفاً عنوان یا شماره ارزیابی/وظیفه را وارد کنید.'};
  }
  if (!assignee) {
    return {ok: false, error: 'لطفاً نام استاد یا شخص مسئول را وارد کنید.'};
  }
  if (!isValidIsoDateOnly(actualDate)) {
    return {ok: false, error: 'لطفاً تاریخ واقعی تحویل را به شکل معتبر (شمسی) انتخاب کنید.'};
  }

  const existing = input.existingEvents ?? [];
  const candidateKey = makeSemanticKey(title, assignee, actualDate, 'delivered');
  const duplicate = existing.some(
    (ev) =>
      ev.status === 'delivered' &&
      makeSemanticKey(ev.evaluationTitle, ev.assigneeName, ev.actualDeliveryDate, ev.status) ===
        candidateKey,
  );
  if (duplicate) {
    return {
      ok: false,
      isDuplicate: true,
      error: 'این رویداد تحویل با همین ارزیابی، نام استاد و تاریخ تحویل قبلاً ثبت شده است.',
    };
  }

  const event: EvaluationDeliveryEvent = {
    id: generateId('del'),
    recordId: input.recordId,
    evaluationTitle: title,
    assigneeName: assignee,
    status: 'delivered',
    actualDeliveryDate: actualDate,
    recordedAt: new Date().toISOString(),
    recordedBy: input.recordedBy?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    sourceKind: input.sourceKind ?? 'manual',
  };

  return {ok: true, event};
}

export function buildDeliveryCorrectionEvent(params: {
  originalEvent: EvaluationDeliveryEvent;
  newActualDeliveryDate: string;
  newEvaluationTitle?: string;
  newAssigneeName?: string;
  reasonNote: string;
  recordedBy?: string;
}): DeliveryBuildResult {
  const actualDate = params.newActualDeliveryDate.trim();
  const title = (params.newEvaluationTitle ?? params.originalEvent.evaluationTitle).trim();
  const assignee = (params.newAssigneeName ?? params.originalEvent.assigneeName).trim();
  const reason = params.reasonNote.trim();

  if (!title) {
    return {ok: false, error: 'عنوان ارزیابی نمی‌تواند خالی باشد.'};
  }
  if (!assignee) {
    return {ok: false, error: 'نام استاد/مسئول نمی‌تواند خالی باشد.'};
  }
  if (!isValidIsoDateOnly(actualDate)) {
    return {ok: false, error: 'تاریخ اصلاح‌شده واقعی تحویل نامعتبر است.'};
  }
  if (!reason) {
    return {ok: false, error: 'لطفاً علت یا توضیح اصلاح را برای حفظ اصالت تاریخچه وارد کنید.'};
  }

  const event: EvaluationDeliveryEvent = {
    id: generateId('del'),
    recordId: params.originalEvent.recordId,
    evaluationTitle: title,
    assigneeName: assignee,
    status: 'corrected',
    actualDeliveryDate: actualDate,
    recordedAt: new Date().toISOString(),
    recordedBy: params.recordedBy?.trim() || undefined,
    notes: reason,
    sourceKind: params.originalEvent.sourceKind ?? 'manual',
    relatedEventId: params.originalEvent.id,
  };

  return {ok: true, event};
}

export function normalizeDeliveryEvent(
  raw: unknown,
  fallbackRecordId: string,
): EvaluationDeliveryEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const ev = raw as Partial<EvaluationDeliveryEvent>;
  const evaluationTitle =
    typeof ev.evaluationTitle === 'string' ? ev.evaluationTitle.trim() : '';
  const assigneeName = typeof ev.assigneeName === 'string' ? ev.assigneeName.trim() : '';
  const actualDeliveryDate =
    typeof ev.actualDeliveryDate === 'string' && isValidIsoDateOnly(ev.actualDeliveryDate)
      ? ev.actualDeliveryDate
      : '';
  if (!evaluationTitle || !assigneeName || !actualDeliveryDate) return null;

  const validStatuses = new Set(['assigned', 'delivered', 'corrected']);
  const status: EvaluationDeliveryEvent['status'] =
    ev.status && validStatuses.has(ev.status) ? ev.status : 'delivered';

  return {
    id: typeof ev.id === 'string' && ev.id.trim() ? ev.id.trim() : generateId('del'),
    recordId:
      typeof ev.recordId === 'string' && ev.recordId.trim()
        ? ev.recordId.trim()
        : fallbackRecordId,
    evaluationTitle,
    assigneeName,
    status,
    actualDeliveryDate,
    recordedAt:
      typeof ev.recordedAt === 'string' && !Number.isNaN(Date.parse(ev.recordedAt))
        ? ev.recordedAt
        : new Date().toISOString(),
    ...(typeof ev.recordedBy === 'string' && ev.recordedBy.trim()
      ? {recordedBy: ev.recordedBy.trim()}
      : {}),
    ...(typeof ev.notes === 'string' && ev.notes.trim() ? {notes: ev.notes.trim()} : {}),
    ...(ev.sourceKind === 'institution' ||
    ev.sourceKind === 'researcher' ||
    ev.sourceKind === 'manual'
      ? {sourceKind: ev.sourceKind}
      : {}),
    ...(typeof ev.relatedEventId === 'string' && ev.relatedEventId.trim()
      ? {relatedEventId: ev.relatedEventId.trim()}
      : {}),
  };
}
