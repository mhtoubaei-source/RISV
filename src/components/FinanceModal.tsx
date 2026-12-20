import React, {useState} from 'react';
import {
  AlertTriangle,
  Check,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {useEscapeKey} from '../hooks/useEscapeKey';
import {PaymentTransaction, ResearchRecord, StatusOption} from '../types/research';
import {
  formatCurrencyToman,
  formatPersianDate,
  generateId,
  toPersianDigits,
} from '../utils/dateAndFormat';
import {
  getFinancialSummary,
  parseOptionalBudget,
  validatePaymentInput,
} from '../utils/finance';

interface FinanceModalProps {
  record: ResearchRecord;
  financeOptions: StatusOption[];
  onClose: () => void;
  onChangeFinancialStatus: (recordId: string, statusId: string) => void;
  onUpdateApprovedBudget: (recordId: string, budget?: number) => void;
  onAddPayment: (recordId: string, payment: PaymentTransaction) => void;
  onUpdatePayment: (recordId: string, payment: PaymentTransaction) => void;
  onDeletePayment: (recordId: string, paymentId: string) => void;
  onOpenFinanceOptions: () => void;
}

const RECIPIENT_PRESETS = ['پژوهشگر', 'ارزیاب ۱', 'ارزیاب ۲', 'ارزیاب ۳', 'استاد ناظر'];
const REASON_PRESETS = ['پیش‌پرداخت', 'حق‌الزحمه ارزیابی', 'حق‌الزحمه نظارت', 'تسویه نهایی'];

export const FinanceModal: React.FC<FinanceModalProps> = ({
  record,
  financeOptions,
  onClose,
  onChangeFinancialStatus,
  onUpdateApprovedBudget,
  onAddPayment,
  onUpdatePayment,
  onDeletePayment,
  onOpenFinanceOptions,
}) => {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paidTo, setPaidTo] = useState('پژوهشگر');
  const [description, setDescription] = useState('');
  const [currencyUnit, setCurrencyUnit] = useState<'toman' | 'rial'>('toman');
  const [formError, setFormError] = useState('');
  const [formNotice, setFormNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit payment state
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Optional agreed budget state
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(
    record.approvedBudget ? String(record.approvedBudget) : '',
  );
  const [budgetError, setBudgetError] = useState('');

  useEscapeKey(onClose);

  const summary = getFinancialSummary(record, financeOptions);

  const resetForm = () => {
    setAmount('');
    setDate(new Date().toISOString().slice(0, 10));
    setPaidTo('پژوهشگر');
    setDescription('');
    setCurrencyUnit('toman');
    setEditingPaymentId(null);
    setFormError('');
  };

  const startEditPayment = (pay: PaymentTransaction) => {
    setEditingPaymentId(pay.id);
    setAmount(String(pay.amount));
    setDate(pay.date);
    setPaidTo(pay.paidTo);
    setDescription(pay.description);
    setCurrencyUnit('toman');
    setFormError('');
    setFormNotice('');
  };

  const handleSaveBudget = () => {
    const parsed = parseOptionalBudget(budgetDraft);
    if (!parsed.ok) {
      setBudgetError(parsed.error || 'مبلغ مصوب نامعتبر است.');
      return;
    }
    setBudgetError('');
    onUpdateApprovedBudget(record.id, parsed.value);
    setEditingBudget(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    setFormNotice('');

    const validated = validatePaymentInput({
      amount,
      unit: currencyUnit,
      date,
      paidTo,
      description,
    });

    if (!validated.ok || !validated.amountToman || !validated.date || !validated.paidTo) {
      setFormError(validated.error || 'اطلاعات پرداخت نامعتبر است.');
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      if (editingPaymentId) {
        const existing = record.payments.find((p) => p.id === editingPaymentId);
        if (!existing) {
          setFormError('تراکنش انتخاب‌شده یافت نشد.');
          return;
        }
        onUpdatePayment(record.id, {
          ...existing,
          amount: validated.amountToman,
          date: validated.date,
          paidTo: validated.paidTo,
          description: validated.description || existing.description,
          updatedAt: now,
        });
        resetForm();
        setFormNotice(
          validated.roundedFromRial
            ? 'تراکنش ویرایش شد (مبلغ ریال با گردکردن به نزدیک‌ترین تومان تبدیل گردید).'
            : 'تراکنش مالی با موفقیت ویرایش شد.',
        );
      } else {
        const newPayment: PaymentTransaction = {
          id: generateId('pay'),
          amount: validated.amountToman,
          date: validated.date,
          paidTo: validated.paidTo,
          description: validated.description || 'پرداخت پژوهشی',
          createdAt: now,
        };
        onAddPayment(record.id, newPayment);
        resetForm();
        if (validated.roundedFromRial) {
          setFormNotice('مبلغ ریال پس از تقسیم بر ۱۰ به نزدیک‌ترین تومان گرد و ثبت شد.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`مدیریت مالی ${record.fullName}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                مدیریت مالی و تراکنش‌ها — {record.fullName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                {record.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره مالی"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Consistency Warning */}
          {summary.statusMismatchWarning && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{summary.statusMismatchWarning}</span>
            </div>
          )}

          {/* Summary + Financial Status Selector */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  وضعیت کلی مالی (تعیین آگاهانه)
                </span>
                <button
                  type="button"
                  onClick={onOpenFinanceOptions}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
                >
                  <Settings2 className="h-3 w-3" />
                  <span>مدیریت گزینه‌ها</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {financeOptions.map((opt) => {
                  const active = record.financialStatusId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeFinancialStatus(record.id, opt.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                        active
                          ? 'ring-2 ring-slate-900 ring-offset-1 dark:ring-slate-200 dark:ring-offset-slate-900'
                          : 'opacity-75 hover:opacity-100 border border-black/10'
                      }`}
                      style={{backgroundColor: opt.bgColor, color: opt.textColor}}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  مجموع پرداخت‌شده
                </span>
                <span className="text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {formatCurrencyToman(summary.totalPaid)}
                </span>
              </div>

              <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
                {editingBudget ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={budgetDraft}
                        onChange={(e) => setBudgetDraft(e.target.value)}
                        placeholder="مبلغ مصوب به تومان (خالی = نامشخص)"
                        className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs text-slate-900 tabular-nums focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={handleSaveBudget}
                        aria-label="ذخیره مبلغ مصوب"
                        className="rounded-lg bg-accent p-1.5 text-white cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBudget(false);
                          setBudgetError('');
                          setBudgetDraft(record.approvedBudget ? String(record.approvedBudget) : '');
                        }}
                        aria-label="لغو ویرایش مبلغ مصوب"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 dark:border-slate-700 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {budgetError && (
                      <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        {budgetError}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      <span>مبلغ مصوب:</span>
                      <strong className="tabular-nums">
                        {summary.approvedBudget !== undefined
                          ? formatCurrencyToman(summary.approvedBudget)
                          : 'تعیین نشده'}
                      </strong>
                      <button
                        type="button"
                        onClick={() => {
                          setBudgetDraft(
                            record.approvedBudget ? String(record.approvedBudget) : '',
                          );
                          setEditingBudget(true);
                        }}
                        aria-label="ویرایش مبلغ مصوب"
                        className="rounded p-0.5 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50 cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    </div>
                    {summary.remainingAmount !== undefined && (
                      <span
                        className={`font-semibold tabular-nums ${
                          summary.overpaidAmount > 0
                            ? 'text-indigo-700 dark:text-indigo-400'
                            : summary.remainingAmount === 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {summary.overpaidAmount > 0
                          ? `مازاد: ${formatCurrencyToman(summary.overpaidAmount)}`
                          : `مانده: ${formatCurrencyToman(summary.remainingAmount)}`}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <span className="text-[11px] text-slate-400 tabular-nums">
                تعداد تراکنش‌ها: {toPersianDigits(summary.transactionCount)} مورد
              </span>
            </div>
          </div>

          {/* Add / Edit Payment Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {editingPaymentId ? 'ویرایش تراکنش پرداخت' : 'ثبت ردیف پرداخت جدید'}
              </h3>
              {editingPaymentId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 cursor-pointer"
                >
                  انصراف از ویرایش
                </button>
              )}
            </div>

            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {formError}
              </div>
            )}
            {formNotice && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                {formNotice}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  مبلغ پرداختی (اعداد فارسی یا انگلیسی)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="مثلاً 2500000"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <select
                    value={currencyUnit}
                    onChange={(e) => setCurrencyUnit(e.target.value as 'toman' | 'rial')}
                    aria-label="واحد پول"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs text-slate-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="toman">تومان</option>
                    <option value="rial">ریال</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  تاریخ پرداخت
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  پرداخت شده به چه کسی
                </label>
                <input
                  type="text"
                  value={paidTo}
                  onChange={(e) => setPaidTo(e.target.value)}
                  placeholder="مثلاً: ارزیاب ۱"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-400">انتخاب سریع گیرنده:</span>
              {RECIPIENT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPaidTo(preset)}
                  className={`rounded-md border px-2 py-0.5 transition cursor-pointer ${
                    paidTo === preset
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-200 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                بابت / شرح پرداخت
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="مثلاً: پیش‌پرداخت، حق‌الزحمه ارزیابی، تسویه نهایی..."
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {editingPaymentId ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>ذخیره ویرایش</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      <span>ثبت پرداخت</span>
                    </>
                  )}
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-slate-400">شرح پرتکرار:</span>
                {REASON_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDescription(preset)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </form>

          {/* Transactions Table */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200">
              فهرست ردیف‌های پرداخت
            </h3>
            {record.payments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400 dark:border-slate-700">
                هنوز هیچ پرداختی برای این پژوهش ثبت نشده است.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">مبلغ</th>
                      <th className="px-3 py-2.5 font-semibold">تاریخ</th>
                      <th className="px-3 py-2.5 font-semibold">پرداخت به</th>
                      <th className="px-3 py-2.5 font-semibold">بابت / شرح</th>
                      <th className="px-3 py-2.5 text-center font-semibold">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {record.payments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                          {formatCurrencyToman(pay.amount)}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {formatPersianDate(pay.date)}
                        </td>
                        <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {pay.paidTo}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                          {pay.description}
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                          {confirmDeleteId === pay.id ? (
                            <div className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 dark:border-rose-900 dark:bg-rose-950/60">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeletePayment(record.id, pay.id);
                                  setConfirmDeleteId(null);
                                  if (editingPaymentId === pay.id) resetForm();
                                }}
                                className="text-[11px] font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                              >
                                تایید حذف
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer"
                              >
                                لغو
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEditPayment(pay)}
                                aria-label="ویرایش تراکنش"
                                className="rounded p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-400 cursor-pointer"
                                title="ویرایش تراکنش"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(pay.id)}
                                aria-label="حذف تراکنش"
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                                title="حذف تراکنش"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
