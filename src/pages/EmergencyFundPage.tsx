import React, { useMemo, useState } from 'react';
import {
  BellRing,
  BriefcaseMedical,
  Car,
  Home,
  MinusCircle,
  PiggyBank,
  PlusCircle,
  ShieldCheck,
  ShoppingBasket,
  Trash2,
  Utensils,
} from 'lucide-react';
import type { EmergencyFundState, FundContribution } from '../types/suraksha';

interface EmergencyFundPageProps {
  fund: EmergencyFundState;
  onChangeFund: (next: EmergencyFundState) => void;
  onNotify: (message: string) => void;
}

const EXPENSE_EXAMPLES = [
  {
    icon: Home,
    title: 'Temporary hotel stay',
    detail: 'Short-term shelter during flooding, power outages, or building evacuations.',
  },
  {
    icon: Car,
    title: 'Emergency travel',
    detail: 'Fuel, taxi, or transit fares to reach safer relatives or designated shelters.',
  },
  {
    icon: ShoppingBasket,
    title: 'Food & drinking water',
    detail: 'Essential groceries, baby supplies, drinking water, and flashlights.',
  },
  {
    icon: BriefcaseMedical,
    title: 'Urgent medical expenses',
    detail: 'First-aid items, prescription refills, or unplanned clinic visits.',
  },
  {
    icon: Utensils,
    title: 'Temporary relocation costs',
    detail: 'Immediate household essentials while returning home safely.',
  },
];

function formatINR(value: number): string {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

export const EmergencyFundPage: React.FC<EmergencyFundPageProps> = ({
  fund,
  onChangeFund,
  onNotify,
}) => {
  const [amountInput, setAmountInput] = useState(String(fund.monthlyReminderAmount || 500));
  const [dateInput, setDateInput] = useState(new Date().toISOString().slice(0, 10));
  const [noteInput, setNoteInput] = useState('');
  const [kindInput, setKindInput] = useState<'deposit' | 'withdrawal'>('deposit');

  const totals = useMemo(() => {
    let deposits = 0;
    let withdrawals = 0;
    for (const c of fund.contributions) {
      if (c.kind === 'deposit') deposits += c.amount;
      else withdrawals += c.amount;
    }
    const balance = Math.max(0, deposits - withdrawals);
    const remaining = Math.max(0, fund.targetAmount - balance);
    const progressPct = fund.targetAmount > 0 ? Math.min(100, Math.round((balance / fund.targetAmount) * 100)) : 0;
    return { deposits, withdrawals, balance, remaining, progressPct };
  }, [fund.contributions, fund.targetAmount]);

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountInput);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      onNotify('Please enter a valid positive amount.');
      return;
    }
    const entry: FundContribution = {
      id: `fc-${Date.now()}`,
      amount: Math.round(numericAmount),
      date: dateInput || new Date().toISOString().slice(0, 10),
      note:
        noteInput.trim() ||
        (kindInput === 'deposit' ? 'Manual emergency savings entry' : 'Emergency expense withdrawal'),
      kind: kindInput,
    };
    onChangeFund({
      ...fund,
      contributions: [entry, ...fund.contributions],
    });
    setNoteInput('');
    onNotify(
      kindInput === 'deposit'
        ? `Added ${formatINR(entry.amount)} to your self-tracked emergency fund.`
        : `Recorded ${formatINR(entry.amount)} withdrawal from your self-tracked emergency fund.`
    );
  };

  const handleRemoveEntry = (id: string) => {
    onChangeFund({
      ...fund,
      contributions: fund.contributions.filter((c) => c.id !== id),
    });
    onNotify('Removed entry from your emergency fund log.');
  };

  const handleTestReminder = async () => {
    const reminderText = `Your monthly emergency savings reminder is here! Consider adding ${formatINR(
      fund.monthlyReminderAmount
    )} to your emergency savings this month to help you prepare for unexpected situations.`;
    onNotify(reminderText);

    if (
      fund.reminderChannel === 'Browser Push' &&
      typeof window !== 'undefined' &&
      'Notification' in window
    ) {
      try {
        const perm =
          Notification.permission === 'granted'
            ? 'granted'
            : await Notification.requestPermission();
        if (perm === 'granted') {
          new Notification('SurakshaSetu · My Emergency Fund', { body: reminderText });
        }
      } catch {
        // Fallback already displayed via in-app toast
      }
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#7F416F]">
            Personal Financial Preparedness
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#3A2859] mt-1.5">
            My Emergency Fund
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
            Set aside small, comfortable amounts over time in your own personal savings account and
            track your preparedness goal privately on this device.
          </p>
        </div>

        <span className="text-xs font-semibold text-[#7F416F] bg-[#FDF0F7] border border-[#ECC7DC] px-3 py-1.5 rounded-lg self-start lg:self-auto">
          User-entered tracker · Stored locally
        </span>
      </div>

      {/* Calm Monthly Savings Reminder Banner */}
      {fund.remindersEnabled && (
        <section
          aria-label="Monthly emergency savings reminder"
          className="mb-8 rounded-2xl bg-[#F3EEFC] border border-[#DED1F6] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#7652BA] text-white flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#7652BA]">
                {fund.reminderFrequency} Savings Reminder · Day {fund.reminderDayOfMonth}
              </p>
              <p className="mt-1 text-[15px] font-medium text-[#3A2859] leading-relaxed">
                Your monthly emergency savings reminder is here! Consider adding{' '}
                <strong className="tabular-nums">{formatINR(fund.monthlyReminderAmount)}</strong> to
                your emergency savings this month to help you prepare for unexpected situations.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              void handleTestReminder();
            }}
            className="px-4 py-2.5 rounded-xl bg-white border border-[#C9B6F0] text-[#7652BA] text-xs font-semibold hover:bg-[#EBE2FA]/40 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
          >
            Preview Reminder
          </button>
        </section>
      )}

      {/* Savings Progress Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        <div className="lg:col-span-8 rounded-2xl bg-[#3A2859] text-white shadow-elevated p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F4CBE0]">
                <PiggyBank className="w-4 h-4" />
                Self-Tracked Emergency Balance
              </span>
              <span className="text-xs text-slate-300 tabular-nums">
                {totals.progressPct}% of target
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <span className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] tabular-nums">
                {formatINR(totals.balance)}
              </span>
              <span className="text-sm text-slate-300 tabular-nums">
                of {formatINR(fund.targetAmount)} goal
              </span>
            </div>

            <div className="mt-5 h-3 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F4CBE0] transition-all duration-300"
                style={{ width: `${totals.progressPct}%` }}
              />
            </div>
          </div>

          <div className="mt-7 pt-5 border-t border-white/10 grid grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-slate-400">Total Added</p>
              <p className="font-display text-lg font-semibold text-white mt-0.5 tabular-nums">
                {formatINR(totals.deposits)}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Used / Withdrawn</p>
              <p className="font-display text-lg font-semibold text-white mt-0.5 tabular-nums">
                {formatINR(totals.withdrawals)}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Remaining Goal</p>
              <p className="font-display text-lg font-semibold text-[#F4CBE0] mt-0.5 tabular-nums">
                {formatINR(totals.remaining)}
              </p>
            </div>
          </div>
        </div>

        {/* Privacy & Non-Custodial Guarantee */}
        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-6 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-[#FDF0F7] text-[#7F416F] flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-semibold text-[#3A2859]">
              Private &amp; User-Controlled
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              SurakshaSetu never asks for bank passwords, UPI PINs, card numbers, or account
              logins, and never executes real bank transfers.
            </p>
          </div>
          <p className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
            The balance shown here is strictly user-entered on your device to help build a steady
            preparedness habit. Keep your actual savings in your preferred regulated bank account.
          </p>
        </div>
      </div>

      {/* Main Forms & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mb-10">
        {/* Manual Contribution Entry */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleAddEntry}
            className="rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-[#3A2859]">
              Record a Contribution or Withdrawal
            </h2>

            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setKindInput('deposit')}
                className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  kindInput === 'deposit'
                    ? 'bg-white text-[#6F3560] shadow-sm'
                    : 'text-slate-600 hover:text-[#3A2859]'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Add Savings
              </button>
              <button
                type="button"
                onClick={() => setKindInput('withdrawal')}
                className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  kindInput === 'withdrawal'
                    ? 'bg-white text-[#B45309] shadow-sm'
                    : 'text-slate-600 hover:text-[#3A2859]'
                }`}
              >
                <MinusCircle className="w-3.5 h-3.5" />
                Withdrawal
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  min={1}
                  step="1"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] tabular-nums focus:outline-none focus:border-[#7652BA]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Note (optional)</label>
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder={
                  kindInput === 'deposit'
                    ? 'e.g., Transferred to separate savings account'
                    : 'e.g., Medical prescription or travel cost'
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#7652BA] text-white text-sm font-semibold hover:bg-[#6340A3] transition-colors cursor-pointer"
            >
              {kindInput === 'deposit' ? 'Save Deposit Entry' : 'Save Withdrawal Entry'}
            </button>
          </form>

          {/* Reminder & Goal Customization */}
          <div className="rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-[#3A2859]">
                Reminder &amp; Goal Settings
              </h2>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fund.remindersEnabled}
                  onChange={(e) =>
                    onChangeFund({ ...fund, remindersEnabled: e.target.checked })
                  }
                  className="accent-[#7652BA] w-4 h-4"
                />
                Enabled
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Target fund (₹)
                </label>
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={fund.targetAmount}
                  onChange={(e) =>
                    onChangeFund({
                      ...fund,
                      targetAmount: Math.max(500, Number(e.target.value) || 500),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Suggested amount (₹)
                </label>
                <input
                  type="number"
                  min={50}
                  step={50}
                  value={fund.monthlyReminderAmount}
                  onChange={(e) =>
                    onChangeFund({
                      ...fund,
                      monthlyReminderAmount: Math.max(50, Number(e.target.value) || 50),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reminder day (1–28)
                </label>
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={fund.reminderDayOfMonth}
                  onChange={(e) =>
                    onChangeFund({
                      ...fund,
                      reminderDayOfMonth: Math.min(28, Math.max(1, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Frequency</label>
                <select
                  value={fund.reminderFrequency}
                  onChange={(e) =>
                    onChangeFund({
                      ...fund,
                      reminderFrequency: e.target.value as EmergencyFundState['reminderFrequency'],
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#3A2859] bg-white focus:outline-none focus:border-[#7652BA]"
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Bi-weekly">Bi-weekly</option>
                  <option value="Quarterly">Quarterly</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reminder channel
                </label>
                <select
                  value={fund.reminderChannel}
                  onChange={(e) =>
                    onChangeFund({
                      ...fund,
                      reminderChannel: e.target.value as EmergencyFundState['reminderChannel'],
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#3A2859] bg-white focus:outline-none focus:border-[#7652BA]"
                >
                  <option value="In-app">In-app banner &amp; toast</option>
                  <option value="Browser Push">Browser Push notification (when permitted)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Contribution History */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/90 shadow-elevated overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#3A2859]">
                Contribution History
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                All amounts are user-entered and editable locally.
              </p>
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              {fund.contributions.length} entries
            </span>
          </div>

          {fund.contributions.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No entries recorded yet. Start by recording a comfortable amount you have set aside.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {fund.contributions.map((entry) => (
                <div
                  key={entry.id}
                  className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#FEF8FB] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#3A2859] truncate">{entry.note}</p>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {entry.date} · {entry.kind === 'deposit' ? 'Savings added' : 'Emergency use'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-display text-base font-semibold tabular-nums ${
                        entry.kind === 'deposit' ? 'text-[#6F3560]' : 'text-[#B45309]'
                      }`}
                    >
                      {entry.kind === 'deposit' ? '+' : '−'}
                      {formatINR(entry.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveEntry(entry.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                      aria-label="Remove entry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Emergency Expense Guide */}
      <section>
        <div className="mb-5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#3A2859]">
            What an Emergency Fund Can Help Cover
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Practical examples of unexpected costs households often face during disruptions.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {EXPENSE_EXAMPLES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl bg-white border border-slate-200/90 p-5 flex flex-col gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-[#F3EEFC] text-[#7652BA] flex items-center justify-center">
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#3A2859]">{item.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
