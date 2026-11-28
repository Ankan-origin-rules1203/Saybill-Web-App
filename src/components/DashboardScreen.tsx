import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpenCheck,
  IndianRupee,
  Mic,
  MoonStar,
  Package,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { AppLang, AppTab, Customer, Product, RestockItem, Transaction } from '../types/saybill';
import {
  TRANSLATIONS,
  getLocalizedName,
  getLocalizedPaymentMode,
  getLocalizedUnit,
} from '../i18n/translations';

interface DashboardScreenProps {
  lang: AppLang;
  products: Product[];
  customers: Customer[];
  transactions: Transaction[];
  restockList: RestockItem[];
  onNavigateTab: (tab: AppTab) => void;
  onRunSampleCommand: (text: string) => void;
  onInspectTransaction: (tx: Transaction) => void;
  onOpenDukaanBand: () => void;
}

function isSameCalendarDay(isoA: string, dateB: Date): boolean {
  const a = new Date(isoA);
  return (
    a.getFullYear() === dateB.getFullYear() &&
    a.getMonth() === dateB.getMonth() &&
    a.getDate() === dateB.getDate()
  );
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  lang,
  products,
  customers,
  transactions,
  restockList,
  onNavigateTab,
  onRunSampleCommand,
  onInspectTransaction,
  onOpenDukaanBand,
}) => {
  const t = TRANSLATIONS[lang].dashboard;
  const [chartMode, setChartMode] = useState<'daily' | 'weekly'>('weekly');

  const today = new Date();

  const todaysSalesTx = useMemo(
    () => transactions.filter((t) => t.type === 'sale' && isSameCalendarDay(t.createdAt, today)),
    [transactions]
  );

  const todaysSalesTotal = useMemo(
    () => todaysSalesTx.reduce((sum, t) => sum + t.totalAmount, 0),
    [todaysSalesTx]
  );

  const todaysTxCount = useMemo(
    () => transactions.filter((t) => isSameCalendarDay(t.createdAt, today)).length,
    [transactions]
  );

  const totalOutstandingUdhaar = useMemo(
    () => customers.reduce((sum, c) => sum + c.udhaarBalance, 0),
    [customers]
  );

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= p.lowStockThreshold),
    [products]
  );

  const pendingRestockCount = restockList.filter((r) => !r.ordered).length;

  // Weekly 7-day bars
  const weeklyBars = useMemo(() => {
    const days: Array<{ label: string; amount: number; isToday: boolean }> = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const amount = transactions
        .filter((t) => t.type === 'sale' && isSameCalendarDay(t.createdAt, d))
        .reduce((sum, t) => sum + t.totalAmount, 0);
      days.push({
        label:
          offset === 0
            ? t.todayLabel
            : d.toLocaleDateString(lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN', {
                weekday: 'short',
              }),
        amount,
        isToday: offset === 0,
      });
    }
    return days;
  }, [transactions, lang, t.todayLabel]);

  // Daily breakdown by payment mode
  const dailyBreakdown = useMemo(() => {
    const modes: Array<{ label: string; key: 'cash' | 'upi' | 'udhaar'; amount: number; color: string }> = [
      { label: t.cashSalesToday, key: 'cash', amount: 0, color: 'bg-[#15803D]' },
      { label: t.upiSalesToday, key: 'upi', amount: 0, color: 'bg-indigo-600' },
      { label: t.udhaarSalesToday, key: 'udhaar', amount: 0, color: 'bg-amber-500' },
    ];
    for (const tx of todaysSalesTx) {
      const target = modes.find((m) => m.key === tx.paymentMode);
      if (target) target.amount += tx.totalAmount;
    }
    return modes;
  }, [todaysSalesTx, t.cashSalesToday, t.upiSalesToday, t.udhaarSalesToday]);

  const maxWeekly = Math.max(200, ...weeklyBars.map((b) => b.amount));
  const maxDaily = Math.max(100, ...dailyBreakdown.map((b) => b.amount));

  return (
    <div className="space-y-4">
      {/* Voice-First Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#14532D] via-[#166534] to-[#1E7A42] p-4 text-white shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold tracking-wide uppercase">
              <Mic className="w-3.5 h-3.5" />
              {t.heroBadge}
            </span>
            <h2 className="mt-2 text-xl font-extrabold leading-snug">{t.heroTitle}</h2>
            <p className="mt-1 text-sm text-emerald-100">{t.heroSubtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRunSampleCommand(t.tryDemoCommand)}
          className="mt-3.5 w-full flex items-center justify-between gap-2 rounded-2xl bg-white px-4 py-3 text-left text-[#14532D] shadow-sm hover:bg-emerald-50 active:scale-[0.99] transition"
        >
          <div className="min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-wide text-[#15803D] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              {t.tryDemoLabel}
            </p>
            <p className="text-sm font-semibold truncate text-[#1A241E]">{t.tryDemoText}</p>
          </div>
          <ArrowUpRight className="w-5 h-5 shrink-0 text-[#14532D]" />
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('receipts')}
          className="rounded-3xl border border-[#E6DFD1] bg-white p-4 text-left shadow-sm hover:border-[#15803D] transition"
        >
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-bold uppercase tracking-wide">{t.todaysSales}</span>
            <IndianRupee className="w-4 h-4 text-[#15803D]" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#14532D] tabular-nums">
            ₹{todaysSalesTotal}
          </p>
          <p className="text-xs text-stone-500 mt-0.5">
            {todaysSalesTx.length} {t.billsToday}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('udhaar')}
          className="rounded-3xl border border-[#E6DFD1] bg-white p-4 text-left shadow-sm hover:border-amber-500 transition"
        >
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-bold uppercase tracking-wide">{t.totalUdhaar}</span>
            <BookOpenCheck className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-amber-700 tabular-nums">
            ₹{totalOutstandingUdhaar}
          </p>
          <p className="text-xs text-stone-500 mt-0.5">
            {customers.filter((c) => c.udhaarBalance > 0).length} {t.activeAccounts}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('receipts')}
          className="rounded-3xl border border-[#E6DFD1] bg-white p-4 text-left shadow-sm hover:border-[#15803D] transition"
        >
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-bold uppercase tracking-wide">{t.transactions}</span>
            <Receipt className="w-4 h-4 text-[#15803D]" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#1A241E] tabular-nums">
            {todaysTxCount}{' '}
            <span className="text-sm font-semibold text-stone-400">/ {transactions.length}</span>
          </p>
          <p className="text-xs text-stone-500 mt-0.5">{t.todayTotal}</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('inventory')}
          className={`rounded-3xl border p-4 text-left shadow-sm transition ${
            lowStockProducts.length > 0
              ? 'border-amber-300 bg-amber-50/70 hover:border-amber-500'
              : 'border-[#E6DFD1] bg-white'
          }`}
        >
          <div className="flex items-center justify-between text-stone-600">
            <span className="text-xs font-bold uppercase tracking-wide">{t.lowStock}</span>
            <AlertTriangle
              className={`w-4 h-4 ${
                lowStockProducts.length > 0 ? 'text-amber-600' : 'text-stone-400'
              }`}
            />
          </div>
          <p
            className={`mt-1.5 text-2xl font-extrabold tabular-nums ${
              lowStockProducts.length > 0 ? 'text-amber-800' : 'text-[#14532D]'
            }`}
          >
            {lowStockProducts.length}
          </p>
          <p className="text-xs text-stone-600 mt-0.5">
            {pendingRestockCount} {t.onRestockList}
          </p>
        </button>
      </div>

      {/* Dukaan Band (End-of-Day Summary) Trigger */}
      <button
        type="button"
        onClick={onOpenDukaanBand}
        className="w-full flex items-center justify-between gap-3 rounded-3xl border border-[#CFE0D2] bg-white px-4 py-3 text-left shadow-sm hover:border-[#14532D] hover:bg-[#F7FAF7] active:scale-[0.99] transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#E8F3EB] text-[#14532D]">
            <MoonStar className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-[#14532D] truncate">
              {t.todaysSummaryBtn}
            </p>
            <p className="text-xs text-stone-500 truncate">{t.salesSummary}</p>
          </div>
        </div>
        <ArrowUpRight className="w-5 h-5 shrink-0 text-[#14532D]" />
      </button>

      {/* Daily / Weekly Sales Summary Toggle Chart */}
      <div className="rounded-3xl border border-[#E6DFD1] bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#14532D]" />
            <h3 className="text-base font-extrabold text-[#1A241E]">{t.salesSummary}</h3>
          </div>
          <div className="inline-flex rounded-xl bg-[#F3EFE6] p-1">
            <button
              type="button"
              onClick={() => setChartMode('daily')}
              className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                chartMode === 'daily'
                  ? 'bg-[#14532D] text-white shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {t.daily}
            </button>
            <button
              type="button"
              onClick={() => setChartMode('weekly')}
              className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                chartMode === 'weekly'
                  ? 'bg-[#14532D] text-white shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {t.weekly}
            </button>
          </div>
        </div>

        {chartMode === 'weekly' ? (
          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
            {weeklyBars.map((bar) => {
              const pct = Math.max(8, Math.round((bar.amount / maxWeekly) * 100));
              return (
                <div key={bar.label} className="flex flex-col items-center h-full justify-end gap-1.5">
                  <span className="text-[11px] font-bold text-stone-600 tabular-nums">
                    {bar.amount > 0 ? `₹${bar.amount}` : '—'}
                  </span>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      style={{ height: `${bar.amount > 0 ? pct : 6}%` }}
                      className={`w-full rounded-t-xl transition-all ${
                        bar.isToday
                          ? 'bg-[#14532D]'
                          : bar.amount > 0
                          ? 'bg-[#86EFAC]'
                          : 'bg-stone-200'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-bold ${
                      bar.isToday ? 'text-[#14532D]' : 'text-stone-500'
                    }`}
                  >
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {dailyBreakdown.map((row) => {
              const pct = Math.round((row.amount / maxDaily) * 100);
              return (
                <div key={row.key} className="space-y-1">
                  <div className="flex justify-between text-sm font-bold">
                    <span className="text-stone-700">{row.label}</span>
                    <span className="text-[#1A241E] tabular-nums">₹{row.amount}</span>
                  </div>
                  <div className="h-3.5 w-full rounded-full bg-stone-100 overflow-hidden">
                    <div
                      style={{ width: `${row.amount > 0 ? Math.max(8, pct) : 0}%` }}
                      className={`h-full rounded-full transition-all ${row.color}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Low-Stock Alerts Preview */}
      {lowStockProducts.length > 0 && (
        <div className="rounded-3xl border border-amber-300 bg-amber-50/75 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-amber-950 flex items-center gap-2">
              <Package className="w-5 h-5 text-amber-700" />
              {t.lowStockAlerts} ({lowStockProducts.length})
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('inventory')}
              className="text-xs font-extrabold text-amber-900 underline"
            >
              {t.manageRestock}
            </button>
          </div>
          <div className="space-y-2">
            {lowStockProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-2xl bg-white px-3.5 py-2.5 border border-amber-200"
              >
                <div>
                  <p className="text-sm font-bold text-[#1A241E]">{getLocalizedName(p, lang)}</p>
                  <p className="text-xs text-stone-500">
                    {t.alertThreshold}: {p.lowStockThreshold} {getLocalizedUnit(p.unit, lang)}
                  </p>
                </div>
                <span className="rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-900 tabular-nums">
                  {p.stock} {getLocalizedUnit(p.unit, lang)} {t.left}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Transactions */}
      <div className="rounded-3xl border border-[#E6DFD1] bg-white p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#1A241E]">{t.recentTransactions}</h3>
          <button
            type="button"
            onClick={() => onNavigateTab('receipts')}
            className="text-xs font-bold text-[#15803D] hover:underline"
          >
            {t.viewAllReceipts}
          </button>
        </div>

        <div className="space-y-2">
          {transactions.slice(0, 5).map((tx) => {
            const matchedCust = customers.find(
              (c) =>
                c.id === tx.customerId ||
                c.name.toLowerCase() === tx.customerName.toLowerCase()
            );
            const cDisplay = matchedCust
              ? getLocalizedName(matchedCust, lang)
              : tx.customerName === 'Walk-in Customer'
              ? TRANSLATIONS[lang].udhaar.walkIn
              : tx.customerName;

            return (
              <button
                key={tx.id}
                type="button"
                onClick={() => onInspectTransaction(tx)}
                className="w-full flex items-center justify-between gap-3 rounded-2xl border border-stone-100 bg-[#FAF8F4] px-3.5 py-3 text-left hover:border-[#15803D] transition"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-base text-[#1A241E] truncate">{cDisplay}</p>
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        tx.type === 'repayment'
                          ? 'bg-emerald-100 text-[#14532D]'
                          : tx.paymentMode === 'udhaar'
                          ? 'bg-amber-100 text-amber-900'
                          : tx.paymentMode === 'upi'
                          ? 'bg-indigo-100 text-indigo-900'
                          : 'bg-stone-200 text-stone-800'
                      }`}
                    >
                      {tx.type === 'repayment'
                        ? `${t.repaid} ${getLocalizedPaymentMode(tx.paymentMode, lang)}`
                        : getLocalizedPaymentMode(tx.paymentMode, lang)}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {tx.receiptNumber} •{' '}
                    {tx.type === 'repayment'
                      ? t.udhaarRepayment
                      : `${tx.items.length} ${tx.items.length === 1 ? t.itemLabel : t.itemsLabel}`}{' '}
                    •{' '}
                    {new Date(tx.createdAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>

                <span
                  className={`text-lg font-extrabold tabular-nums shrink-0 ${
                    tx.type === 'repayment' ? 'text-[#15803D]' : 'text-[#1A241E]'
                  }`}
                >
                  {tx.type === 'repayment' ? '-' : ''}₹{tx.totalAmount}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
