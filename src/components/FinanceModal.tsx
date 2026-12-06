import React, {useState} from 'react';
import {Plus, Settings2, Trash2, Wallet, X} from 'lucide-react';
import {PaymentTransaction, ResearchRecord, StatusOption} from '../types/research';
import {
  formatCurrencyToman,
  formatPersianDate,
  generateId,
  toPersianDigits,
} from '../utils/dateAndFormat';

interface FinanceModalProps {
  record: ResearchRecord;
  financeOptions: StatusOption[];
  onClose: () => void;
  onChangeFinancialStatus: (recordId: string, statusId: string) => void;
  onAddPayment: (recordId: string, payment: PaymentTransaction) => void;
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
  onAddPayment,
  onDeletePayment,
  onOpenFinanceOptions,
}) => {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paidTo, setPaidTo] = useState('پژوهشگر');
  const [description, setDescription] = useState('');
  const [currencyUnit, setCurrencyUnit] = useState<'toman' | 'rial'>('toman');

  const totalPaid = record.payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount.replace(/[^\d]/g, ''));
    if (!numeric || numeric <= 0) return;

    const normalizedAmount = currencyUnit === 'rial' ? Math.round(numeric / 10) : numeric;

    const newPayment: PaymentTransaction = {
      id: generateId('pay'),
      amount: normalizedAmount,
      date: date || new Date().toISOString().slice(0, 10),
      paidTo: paidTo.trim() || 'پژوهشگر',
      description:
        description.trim() ||
        (currencyUnit === 'rial' ? 'پرداخت ثبت‌شده (تبدیل از ریال)' : 'پرداخت پژوهشی'),
      createdAt: new Date().toISOString(),
    };

    onAddPayment(record.id, newPayment);
    setAmount('');
    setDescription('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                مدیریت مالی و تراکنش‌ها — {record.fullName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{record.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Summary + Financial Status Selector */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">وضعیت کلی مالی</span>
                <button
                  type="button"
                  onClick={onOpenFinanceOptions}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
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
                          ? 'ring-2 ring-slate-900 ring-offset-1'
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

            <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-white px-4 py-3">
              <span className="text-[11px] text-slate-500">مجموع مبالغ پرداخت‌شده تاکنون</span>
              <span className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                {formatCurrencyToman(totalPaid)}
              </span>
              <span className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                تعداد تراکنش‌ها: {toPersianDigits(record.payments.length)} مورد
              </span>
            </div>
          </div>

          {/* Add New Payment Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
          >
            <h3 className="text-xs font-bold text-slate-800">ثبت ردیف پرداخت جدید</h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  مبلغ پرداختی
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="مثلاً 2500000"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-slate-400 focus:bg-white focus:outline-none"
                  />
                  <select
                    value={currencyUnit}
                    onChange={(e) => setCurrencyUnit(e.target.value as 'toman' | 'rial')}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs text-slate-700 focus:outline-none"
                  >
                    <option value="toman">تومان</option>
                    <option value="rial">ریال</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  تاریخ پرداخت
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-slate-400 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  پرداخت شده به چه کسی
                </label>
                <input
                  type="text"
                  required
                  value={paidTo}
                  onChange={(e) => setPaidTo(e.target.value)}
                  placeholder="مثلاً: ارزیاب ۱"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Quick Recipient Pills (functional presets) */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-400">انتخاب سریع گیرنده:</span>
              {RECIPIENT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPaidTo(preset)}
                  className={`rounded-md border px-2 py-0.5 transition cursor-pointer ${
                    paidTo === preset
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                بابت / شرح پرداخت
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="مثلاً: پیش‌پرداخت، حق‌الزحمه ارزیابی، تسویه نهایی..."
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>ثبت پرداخت</span>
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-slate-400">شرح پرتکرار:</span>
                {REASON_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDescription(preset)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </form>

          {/* Transactions Table */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-700">فهرست ردیف‌های پرداخت</h3>
            {record.payments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                هنوز هیچ پرداختی برای این پژوهش ثبت نشده است.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">مبلغ</th>
                      <th className="px-3 py-2.5 font-semibold">تاریخ</th>
                      <th className="px-3 py-2.5 font-semibold">پرداخت به</th>
                      <th className="px-3 py-2.5 font-semibold">بابت / شرح</th>
                      <th className="px-3 py-2.5 text-center font-semibold">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {record.payments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatCurrencyToman(pay.amount)}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 tabular-nums whitespace-nowrap">
                          {formatPersianDate(pay.date)}
                        </td>
                        <td className="px-3 py-2.5 font-medium text-slate-800 whitespace-nowrap">
                          {pay.paidTo}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{pay.description}</td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => onDeletePayment(record.id, pay.id)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            title="حذف تراکنش"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
