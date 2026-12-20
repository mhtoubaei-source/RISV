import {PaymentTransaction, ResearchRecord, StatusOption} from '../types/research';
import {isValidIsoDateOnly, normalizeDateOnlyInput, toAsciiDigits} from './dateAndFormat';

export const MAX_PAYMENT_TOMAN = 100_000_000_000; // 100 billion Toman safety cap

export interface ParsedAmountResult {
  ok: boolean;
  amountToman: number;
  roundedFromRial: boolean;
  error?: string;
}

/**
 * Strictly parses a monetary input (Persian, Arabic, or English digits) and converts Rial -> Toman.
 * Rejects empty strings, negative numbers, zero, scientific notation, invalid symbols, or absurd values.
 */
export function parsePositiveAmount(
  raw: string | number,
  unit: 'toman' | 'rial' = 'toman',
): ParsedAmountResult {
  const rawStr = toAsciiDigits(String(raw ?? '')).trim();
  if (!rawStr) {
    return {
      ok: false,
      amountToman: 0,
      roundedFromRial: false,
      error: 'مبلغ پرداختی نمی‌تواند خالی باشد.',
    };
  }

  // Explicitly reject negative amounts before stripping separators
  if (/^[-−–]/.test(rawStr)) {
    return {
      ok: false,
      amountToman: 0,
      roundedFromRial: false,
      error: 'مبلغ پرداختی نمی‌تواند منفی باشد.',
    };
  }

  // Remove common thousands separators only (comma, Arabic comma, spaces, underscore)
  const cleaned = rawStr
    .replace(/[,،\s_]/g, '')
    .replace(/(تومان|ریال)$/g, '')
    .trim();

  if (!/^\d+(\.\d+)?$/.test(cleaned)) {
    return {
      ok: false,
      amountToman: 0,
      roundedFromRial: false,
      error: 'فرمت مبلغ نامعتبر است؛ فقط عدد مثبت وارد کنید.',
    };
  }

  const numeric = Number(cleaned);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return {
      ok: false,
      amountToman: 0,
      roundedFromRial: false,
      error: 'مبلغ پرداختی باید بزرگ‌تر از صفر باشد.',
    };
  }

  if (unit === 'rial') {
    const rawToman = numeric / 10;
    const rounded = Math.round(rawToman);
    if (rounded <= 0) {
      return {
        ok: false,
        amountToman: 0,
        roundedFromRial: false,
        error: 'مبلغ واردشده به ریال پس از تبدیل به تومان صفر می‌شود.',
      };
    }
    if (rounded > MAX_PAYMENT_TOMAN) {
      return {
        ok: false,
        amountToman: 0,
        roundedFromRial: false,
        error: 'مبلغ واردشده بیش از سقف مجاز سامانه است.',
      };
    }
    return {
      ok: true,
      amountToman: rounded,
      roundedFromRial: Math.abs(rawToman - rounded) > 0.0001,
    };
  }

  const rounded = Math.round(numeric);
  if (rounded > MAX_PAYMENT_TOMAN) {
    return {
      ok: false,
      amountToman: 0,
      roundedFromRial: false,
      error: 'مبلغ واردشده بیش از سقف مجاز سامانه است.',
    };
  }

  return {
    ok: true,
    amountToman: rounded,
    roundedFromRial: false,
  };
}

export function parseOptionalBudget(raw: string | number): {
  ok: boolean;
  value?: number;
  error?: string;
} {
  const str = toAsciiDigits(String(raw ?? '')).trim();
  if (!str) {
    return {ok: true, value: undefined};
  }
  const parsed = parsePositiveAmount(str, 'toman');
  if (!parsed.ok) {
    return {ok: false, error: parsed.error?.replace('مبلغ پرداختی', 'مبلغ مصوب')};
  }
  return {ok: true, value: parsed.amountToman};
}

export interface PaymentValidationResult {
  ok: boolean;
  error?: string;
  amountToman?: number;
  date?: string;
  paidTo?: string;
  description?: string;
  roundedFromRial?: boolean;
}

export function validatePaymentInput(input: {
  amount: string | number;
  unit: 'toman' | 'rial';
  date: string;
  paidTo: string;
  description: string;
}): PaymentValidationResult {
  const parsedAmount = parsePositiveAmount(input.amount, input.unit);
  if (!parsedAmount.ok) {
    return {ok: false, error: parsedAmount.error};
  }

  const paidTo = input.paidTo.trim();
  if (!paidTo) {
    return {ok: false, error: 'نام دریافت‌کننده وجه الزامی است.'};
  }
  if (paidTo.length > 120) {
    return {ok: false, error: 'نام دریافت‌کننده نباید بیش از ۱۲۰ کاراکتر باشد.'};
  }

  const normalizedDate = normalizeDateOnlyInput(input.date);
  if (!normalizedDate || !isValidIsoDateOnly(normalizedDate)) {
    return {ok: false, error: 'تاریخ پرداخت نامعتبر است.'};
  }

  const description = input.description.trim();
  if (description.length > 400) {
    return {ok: false, error: 'شرح تراکنش نباید بیش از ۴۰۰ کاراکتر باشد.'};
  }

  return {
    ok: true,
    amountToman: parsedAmount.amountToman,
    date: normalizedDate,
    paidTo,
    description:
      description ||
      (input.unit === 'rial' ? 'پرداخت ثبت‌شده (تبدیل از ریال)' : 'پرداخت پژوهشی'),
    roundedFromRial: parsedAmount.roundedFromRial,
  };
}

export function getTotalPaidFromPayments(payments: PaymentTransaction[] | undefined): number {
  if (!Array.isArray(payments)) return 0;
  return payments.reduce((sum, p) => {
    const val = Number(p?.amount);
    return Number.isFinite(val) && val > 0 ? sum + Math.round(val) : sum;
  }, 0);
}

export function getTotalPaid(record: Pick<ResearchRecord, 'payments'>): number {
  return getTotalPaidFromPayments(record.payments);
}

export interface FinancialSummary {
  totalPaid: number;
  approvedBudget?: number;
  remainingAmount?: number; // positive when unpaid balance remains; 0 when fully paid
  overpaidAmount: number;
  transactionCount: number;
  statusMismatchWarning?: string;
}

/**
 * Computes consistent financial summary WITHOUT blindly flipping status to "settled"
 * merely because a positive payment exists.
 */
export function getFinancialSummary(
  record: Pick<ResearchRecord, 'payments' | 'approvedBudget' | 'financialStatusId'>,
  financeOptions: StatusOption[],
): FinancialSummary {
  const totalPaid = getTotalPaid(record);
  const approvedBudget =
    typeof record.approvedBudget === 'number' &&
    Number.isFinite(record.approvedBudget) &&
    record.approvedBudget > 0
      ? Math.round(record.approvedBudget)
      : undefined;

  const remainingAmount =
    approvedBudget !== undefined ? Math.max(0, approvedBudget - totalPaid) : undefined;
  const overpaidAmount =
    approvedBudget !== undefined ? Math.max(0, totalPaid - approvedBudget) : 0;

  const statusOpt = financeOptions.find((o) => o.id === record.financialStatusId);
  const statusId = record.financialStatusId;
  const statusLabel = statusOpt?.label ?? '';

  const isSettled = statusId === 'fin_settled' || statusLabel.includes('تسویه کامل');
  const isUnpaid = statusId === 'fin_unpaid' || statusLabel.includes('بدون پرداخت');
  const isPartial = statusId === 'fin_partial' || statusLabel.includes('پرداخت جزئی');

  let statusMismatchWarning: string | undefined;

  if (totalPaid > 0 && isUnpaid) {
    statusMismatchWarning =
      'با وجود ثبت پرداخت مثبت، وضعیت مالی همچنان روی «بدون پرداخت» است. لطفاً وضعیت مالی را بازبینی کنید.';
  } else if (totalPaid === 0 && (isPartial || isSettled)) {
    statusMismatchWarning =
      'هیچ تراکنش پرداختی ثبت نشده است، اما وضعیت مالی پرداخت‌شده/تسویه انتخاب شده است.';
  } else if (approvedBudget !== undefined) {
    if (isSettled && totalPaid < approvedBudget) {
      statusMismatchWarning =
        'مجموع پرداخت‌ها کمتر از مبلغ مصوب است؛ بنابراین وضعیت «تسویه کامل» با مانده حساب هم‌خوانی ندارد.';
    } else if (!isSettled && totalPaid >= approvedBudget) {
      statusMismatchWarning =
        'مجموع پرداخت‌ها به مبلغ مصوب رسیده یا از آن بیشتر است؛ می‌توانید وضعیت را به «تسویه کامل» تغییر دهید.';
    }
  } else if (isSettled && totalPaid > 0) {
    // Budget is unset, so settled is a manual confirmation — no hard error
    statusMismatchWarning = undefined;
  }

  return {
    totalPaid,
    approvedBudget,
    remainingAmount,
    overpaidAmount,
    transactionCount: Array.isArray(record.payments) ? record.payments.length : 0,
    statusMismatchWarning,
  };
}
