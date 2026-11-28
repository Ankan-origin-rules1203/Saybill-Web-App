import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  IndianRupee,
  Phone,
  Search,
  Share2,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { AppLang, Customer, Transaction } from '../types/saybill';
import { TRANSLATIONS, getLocalizedName, getLocalizedPaymentMode } from '../i18n/translations';

interface UdhaarScreenProps {
  lang: AppLang;
  customers: Customer[];
  transactions: Transaction[];
  onLogRepayment: (customerId: string, amount: number, mode: 'cash' | 'upi') => void;
  onAddCustomer: (name: string, phone: string) => void;
  onOpenWhatsApp: (tx: Transaction, customer: Customer) => void;
}

export const UdhaarScreen: React.FC<UdhaarScreenProps> = ({
  lang,
  customers,
  transactions,
  onLogRepayment,
  onAddCustomer,
  onOpenWhatsApp,
}) => {
  const t = TRANSLATIONS[lang].udhaar;
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [repayCustomerId, setRepayCustomerId] = useState<string | null>(null);
  const [repayAmount, setRepayAmount] = useState('');
  const [repayMode, setRepayMode] = useState<'cash' | 'upi'>('cash');
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const totalUdhaar = useMemo(
    () => customers.reduce((sum, c) => sum + c.udhaarBalance, 0),
    [customers]
  );

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...customers]
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
      )
      .sort((a, b) => b.udhaarBalance - a.udhaarBalance);
  }, [customers, search]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddCustomer(newName.trim(), newPhone.trim() || 'Not added');
    setNewName('');
    setNewPhone('');
    setShowAddCustomer(false);
  };

  return (
    <div className="space-y-4">
      {/* Header Summary */}
      <div className="rounded-3xl bg-[#14532D] p-4 text-white shadow-sm flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">
            {t.totalCustomerUdhaar}
          </p>
          <p className="text-3xl font-extrabold tabular-nums mt-0.5">₹{totalUdhaar}</p>
          <p className="text-xs text-emerald-100 mt-0.5">{t.subtitleHint}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddCustomer((v) => !v)}
          className="shrink-0 flex items-center gap-1.5 rounded-2xl bg-white px-3.5 py-2.5 text-sm font-bold text-[#14532D] shadow-sm active:scale-95"
        >
          <UserPlus className="w-4 h-4" />
          {t.newBtn}
        </button>
      </div>

      {/* Add Customer Inline Form */}
      {showAddCustomer && (
        <form
          onSubmit={handleAddSubmit}
          className="rounded-3xl border-2 border-[#15803D] bg-white p-4 space-y-3 shadow-sm"
        >
          <h3 className="text-base font-extrabold text-[#1A241E]">{t.addCustomerTitle}</h3>
          <input
            type="text"
            placeholder={t.namePlaceholder}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-base"
          />
          <input
            type="tel"
            placeholder={t.phonePlaceholder}
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-base"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-[#14532D] py-2.5 text-base font-bold text-white"
            >
              {t.saveCustomer}
            </button>
            <button
              type="button"
              onClick={() => setShowAddCustomer(false)}
              className="rounded-xl bg-stone-100 px-4 py-2.5 text-base font-bold text-stone-700"
            >
              {t.cancel}
            </button>
          </div>
        </form>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full rounded-2xl border border-[#E6DFD1] bg-white pl-11 pr-4 py-3 text-base focus:border-[#15803D] focus:outline-none"
        />
      </div>

      {/* Customer Ledger Cards */}
      <div className="space-y-3">
        {filteredCustomers.map((customer) => {
          const isExpanded = expandedId === customer.id;
          const isRepaying = repayCustomerId === customer.id;
          const custHistory = transactions.filter(
            (t) =>
              t.customerId === customer.id ||
              t.customerName.toLowerCase() === customer.name.toLowerCase()
          );

          return (
            <div
              key={customer.id}
              className="rounded-3xl border border-[#E6DFD1] bg-white p-4 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-lg font-extrabold text-[#1A241E] truncate">
                    {getLocalizedName(customer, lang)}
                  </h3>
                  <p className="text-xs text-stone-500 flex items-center gap-1 mt-0.5">
                    <Phone className="w-3.5 h-3.5" />
                    {customer.phone === 'Added via Voice' ? t.addedViaVoice : customer.phone}
                  </p>
                  {(customer.localizedNotes?.[lang] ?? customer.notes) && (
                    <p className="text-xs text-stone-500 mt-1">
                      {customer.localizedNotes?.[lang] ?? customer.notes}
                    </p>
                  )}
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] font-bold uppercase text-stone-500">
                    {t.baakiBalance}
                  </span>
                  <p
                    className={`text-2xl font-extrabold tabular-nums ${
                      customer.udhaarBalance > 0 ? 'text-amber-700' : 'text-[#15803D]'
                    }`}
                  >
                    ₹{customer.udhaarBalance}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2">
                {customer.udhaarBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setRepayCustomerId(isRepaying ? null : customer.id);
                      setRepayAmount(String(Math.min(customer.udhaarBalance, 300)));
                    }}
                    className="flex-1 min-w-[140px] flex items-center justify-center gap-1.5 rounded-2xl bg-[#14532D] px-3 py-2.5 text-sm font-bold text-white active:scale-[0.98]"
                  >
                    <Wallet className="w-4 h-4" />
                    {t.logRepayment}
                  </button>
                )}

                {custHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenWhatsApp(custHistory[0], customer)}
                    className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#15803D] px-3 py-2.5 text-sm font-bold text-[#15803D] active:scale-[0.98]"
                  >
                    <Share2 className="w-4 h-4" />
                    {t.whatsapp}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : customer.id)}
                  className="flex items-center justify-center gap-1 rounded-2xl bg-stone-100 px-3 py-2.5 text-sm font-bold text-stone-700"
                >
                  {t.history} ({custHistory.length})
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>

              {/* One-tap Repayment Drawer */}
              {isRepaying && (
                <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#14532D]">{t.logPayment}</span>
                    <div className="flex gap-1.5">
                      {(['cash', 'upi'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setRepayMode(m)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase ${
                            repayMode === m
                              ? 'bg-[#14532D] text-white'
                              : 'bg-white text-stone-600 border border-stone-200'
                          }`}
                        >
                          {getLocalizedPaymentMode(m, lang)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-1.5 flex-wrap">
                    {[100, 200, 300, customer.udhaarBalance]
                      .filter((v, i, arr) => v > 0 && arr.indexOf(v) === i)
                      .map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setRepayAmount(String(preset))}
                          className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-bold text-[#14532D]"
                        >
                          {preset === customer.udhaarBalance ? `${t.full} ₹${preset}` : `₹${preset}`}
                        </button>
                      ))}
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <IndianRupee className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-500" />
                      <input
                        type="number"
                        min="1"
                        value={repayAmount}
                        onChange={(e) => setRepayAmount(e.target.value)}
                        className="w-full rounded-xl border border-emerald-300 bg-white pl-7 pr-3 py-2 text-base font-extrabold"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!repayAmount || Number(repayAmount) <= 0}
                      onClick={() => {
                        onLogRepayment(customer.id, Number(repayAmount), repayMode);
                        setRepayCustomerId(null);
                      }}
                      className="rounded-xl bg-[#14532D] px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
                    >
                      {t.save}
                    </button>
                  </div>
                  {(Number(repayAmount) || 0) > customer.udhaarBalance && (
                    <div className="flex items-center justify-between rounded-xl bg-white border border-emerald-300 px-3 py-1.5 text-xs font-bold text-[#14532D]">
                      <span>{t.changeAdvance}:</span>
                      <span>₹{(Number(repayAmount) || 0) - customer.udhaarBalance}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Purchase & Repayment History */}
              {isExpanded && (
                <div className="border-t border-stone-100 pt-3 space-y-2">
                  {custHistory.length === 0 ? (
                    <p className="text-sm text-stone-500">{t.noTransactions}</p>
                  ) : (
                    custHistory.map((tx) => (
                      <div
                        key={tx.id}
                        className="rounded-xl bg-[#FAF8F4] px-3 py-2 text-sm flex items-center justify-between"
                      >
                        <div>
                          <p className="font-bold text-[#1A241E]">
                            {tx.type === 'repayment'
                              ? `${t.repaymentLabel} (${getLocalizedPaymentMode(tx.paymentMode, lang)})`
                              : tx.items
                                  .map((i) =>
                                    i.productId === 'direct-udhaar'
                                      ? TRANSLATIONS[lang].voiceCard.directUdhaarEntry
                                      : `${getLocalizedName(i, lang)} × ${i.quantity}`
                                  )
                                  .join(', ')}
                          </p>
                          <p className="text-xs text-stone-500">
                            {tx.receiptNumber} •{' '}
                            {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })}
                          </p>
                        </div>
                        <span
                          className={`font-extrabold tabular-nums ${
                            tx.type === 'repayment' ? 'text-[#15803D]' : 'text-amber-800'
                          }`}
                        >
                          {tx.type === 'repayment' ? '-' : '+'}₹{tx.totalAmount}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
