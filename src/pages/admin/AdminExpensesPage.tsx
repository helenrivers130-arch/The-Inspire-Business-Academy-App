import React, { useMemo, useState } from 'react';
import { AdminShell } from '../../components/AdminShell';
import { ColorfulStatCard } from '../../components/ColorfulStatCard';
import { useAcademy } from '../../context/AcademyContext';
import { formatPKR } from '../../lib/domain';
import type { ExpenseRecord } from '../../types/academy';

const CATEGORIES: ExpenseRecord['category'][] = [
  'Lab Utilities',
  'Equipment & Maintenance',
  'Instructor & Staff',
  'Rent & Facility',
  'Stationery & Print',
  'Other',
];

export const AdminExpensesPage: React.FC = () => {
  const { session, expenses, recordExpense } = useAcademy();
  const isSuperAdmin = session?.role === 'super_admin';

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseRecord['category']>('Lab Utilities');
  const [amount, setAmount] = useState(2500);
  const [date, setDate] = useState('2026-12-18');
  const [method, setMethod] = useState<ExpenseRecord['method']>('cash');
  const [vendor, setVendor] = useState('');
  const [description, setDescription] = useState('');
  const [receiptAttached, setReceiptAttached] = useState(true);

  const totalThisMonth = useMemo(
    () => expenses.filter((e) => e.date.startsWith('2026-12')).reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const categoryTotals = useMemo(() => {
    return CATEGORIES.map((cat) => ({
      category: cat,
      total: expenses.filter((e) => e.category === cat).reduce((sum, e) => sum + e.amount, 0),
    })).filter((c) => c.total > 0);
  }, [expenses]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin || !title.trim() || amount <= 0) return;
    recordExpense({
      title: title.trim(),
      category,
      amount,
      date,
      method,
      vendor: vendor.trim() || 'Local Vendor',
      description: description.trim() || undefined,
      receiptAttached,
    });
    setTitle('');
    setVendor('');
    setDescription('');
  };

  return (
    <AdminShell title="Operating Expenses">
      <div className="flex flex-col gap-3.5">
        {/* 3 Colorful Expense Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <ColorfulStatCard
            label="Expenses This Month"
            value={isSuperAdmin ? formatPKR(totalThisMonth) : 'Super Only'}
            subtext="Student fees se bilkul alag khata"
            icon="payments"
            tone="rose"
          />
          <ColorfulStatCard
            label="Recorded Entries"
            value={isSuperAdmin ? expenses.length : '—'}
            subtext="Verified operating vouchers"
            icon="receipt_long"
            tone="indigo"
          />
          <ColorfulStatCard
            label="Active Categories"
            value={isSuperAdmin ? categoryTotals.length : '—'}
            subtext="Bijli, kiraya, staff aur saman"
            icon="category"
            tone="amber"
          />
        </div>

        <div className="bg-light-surface border border-light-outline-variant rounded-md p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-warm-amber text-[20px] shrink-0" aria-hidden="true">
              account_balance_wallet
            </span>
            <p className="font-body text-[12.5px] text-midnight-navy">
              Rozmarra ke akhrajat student fees se bilkul alag darj hotay hain. Mahana report mein yeh sirf <strong>Net Cash Position</strong> mein minus hotay hain.
            </p>
          </div>
          <span className="font-headline text-title-sm font-bold text-danger tabular-nums whitespace-nowrap">
            Dec Total: {formatPKR(totalThisMonth)}
          </span>
        </div>

        {!isSuperAdmin ? (
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-7 text-center flex flex-col items-center gap-2.5">
            <span className="material-symbols-outlined text-light-primary text-[30px]" aria-hidden="true">
              lock
            </span>
            <h2 className="font-headline text-title-md text-midnight-navy">
              Academy Expenses Sirf Super Admin Ke Liye Hain
            </h2>
            <p className="font-body text-[12.5px] text-light-on-surface-variant max-w-lg">
              Batch Admin sirf apnay batch ki hazri, diary aur fees dekhta hai. Academy ke bijli, kiraya aur saman ke akhrajat sirf Super Admin manage karta hai.
            </p>
          </section>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Record Expense Form */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4"
            >
              <h2 className="font-headline text-title-lg text-midnight-navy">Record Operating Expense</h2>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="exp-title" className="font-label text-label-sm text-midnight-navy">
                  Expense Title
                </label>
                <input
                  id="exp-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Lab UPS Battery Service"
                  className="min-h-[44px] rounded-lg border border-light-outline-variant px-3 text-midnight-navy"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="exp-cat" className="font-label text-label-sm text-midnight-navy">
                    Category
                  </label>
                  <select
                    id="exp-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseRecord['category'])}
                    className="min-h-[44px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-midnight-navy text-body-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="exp-amt" className="font-label text-label-sm text-midnight-navy">
                    Amount (PKR)
                  </label>
                  <input
                    id="exp-amt"
                    type="number"
                    min={50}
                    step={50}
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value) || 0)}
                    className="min-h-[44px] rounded-lg border border-light-outline-variant px-3 text-midnight-navy tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="exp-date" className="font-label text-label-sm text-midnight-navy">Date</label>
                  <input
                    id="exp-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="min-h-[44px] rounded-lg border border-light-outline-variant px-3 text-midnight-navy"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="exp-method" className="font-label text-label-sm text-midnight-navy">Method</label>
                  <select
                    id="exp-method"
                    value={method}
                    onChange={(e) => setMethod(e.target.value as ExpenseRecord['method'])}
                    className="min-h-[44px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-midnight-navy"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="jazzcash">JazzCash</option>
                    <option value="easypaisa">Easypaisa</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="exp-vendor" className="font-label text-label-sm text-midnight-navy">Vendor / Payee</label>
                <input
                  id="exp-vendor"
                  required
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  placeholder="e.g., Sadiqabad Stationers"
                  className="min-h-[44px] rounded-lg border border-light-outline-variant px-3 text-midnight-navy"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="exp-desc" className="font-label text-label-sm text-midnight-navy">Notes</label>
                <textarea
                  id="exp-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="rounded-lg border border-light-outline-variant p-3 text-body-sm text-midnight-navy"
                />
              </div>

              <label className="flex items-center gap-2 font-body text-body-sm text-midnight-navy cursor-pointer">
                <input
                  type="checkbox"
                  checked={receiptAttached}
                  onChange={(e) => setReceiptAttached(e.target.checked)}
                  className="w-4 h-4 accent-light-primary"
                />
                <span>Physical / scanned voucher receipt verified</span>
              </label>

              <button
                type="submit"
                className="min-h-[44px] rounded-lg bg-light-primary text-light-on-primary font-label text-label-md hover:bg-midnight-navy transition-colors"
              >
                Save Operating Expense
              </button>
            </form>

            {/* Category Breakdown & History */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <section className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3">
                <h2 className="font-headline text-title-lg text-midnight-navy">Expense Category Breakdown</h2>
                {categoryTotals.map((c) => {
                  const pct = Math.min(100, Math.round((c.total / Math.max(1, totalThisMonth)) * 100));
                  return (
                    <div key={c.category} className="flex flex-col gap-1">
                      <div className="flex justify-between font-body text-body-sm text-midnight-navy">
                        <span>{c.category}</span>
                        <span className="font-medium tabular-nums">{formatPKR(c.total)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-mist overflow-hidden">
                        <div className="h-full bg-warm-amber rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </section>

              <section className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
                <div className="p-5 border-b border-light-outline-variant">
                  <h2 className="font-headline text-title-lg text-midnight-navy">Expense Ledger</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-mist border-b border-light-outline-variant font-label text-label-sm text-light-on-surface-variant">
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Title & Vendor</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
                      {expenses.map((exp) => (
                        <tr key={exp.id}>
                          <td className="py-3 px-4 tabular-nums">{exp.date}</td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-midnight-navy">{exp.title}</div>
                            <div className="text-light-on-surface-variant">{exp.vendor}</div>
                          </td>
                          <td className="py-3 px-4">{exp.category}</td>
                          <td className="py-3 px-4 font-medium text-danger tabular-nums">
                            {formatPKR(exp.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
};
