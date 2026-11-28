import React, { useMemo, useState } from 'react';
import { QrCode, Receipt, Search, Share2 } from 'lucide-react';
import { AppLang, Customer, Product, Transaction } from '../types/saybill';
import {
  TRANSLATIONS,
  getLocalizedName,
  getLocalizedPaymentMode,
  getLocalizedUnit,
} from '../i18n/translations';

interface ReceiptsScreenProps {
  lang: AppLang;
  transactions: Transaction[];
  customers: Customer[];
  products: Product[];
  onOpenWhatsApp: (tx: Transaction, customer?: Customer) => void;
  onOpenUpi: (tx: Transaction) => void;
}

export const ReceiptsScreen: React.FC<ReceiptsScreenProps> = ({
  lang,
  transactions,
  customers,
  products,
  onOpenWhatsApp,
  onOpenUpi,
}) => {
  const t = TRANSLATIONS[lang].receipts;
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'udhaar' | 'cash' | 'upi' | 'repayment'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filterMode === 'repayment' && tx.type !== 'repayment') return false;
      if (
        filterMode !== 'all' &&
        filterMode !== 'repayment' &&
        (tx.type !== 'sale' || tx.paymentMode !== filterMode)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tx.receiptNumber.toLowerCase().includes(q) ||
        tx.customerName.toLowerCase().includes(q) ||
        tx.items.some((i) => i.productName.toLowerCase().includes(q))
      );
    });
  }, [transactions, search, filterMode]);

  return (
    <div className="space-y-4">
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

      {/* Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: t.all },
            { id: 'udhaar', label: t.udhaar },
            { id: 'cash', label: t.cash },
            { id: 'upi', label: t.upi },
            { id: 'repayment', label: t.repayments },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilterMode(f.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold uppercase transition ${
              filterMode === f.id
                ? 'bg-[#14532D] text-white'
                : 'bg-white border border-[#E6DFD1] text-stone-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Digital Receipts List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-[#E6DFD1] bg-white p-8 text-center text-stone-500">
            {t.noReceipts}
          </div>
        ) : (
          filtered.map((tx) => {
            const matchedCust = customers.find(
              (c) =>
                c.id === tx.customerId ||
                c.name.toLowerCase() === tx.customerName.toLowerCase()
            );
            const custDisplay = matchedCust
              ? getLocalizedName(matchedCust, lang)
              : tx.customerName === 'Walk-in Customer'
              ? TRANSLATIONS[lang].udhaar.walkIn
              : tx.customerName;

            return (
              <div
                key={tx.id}
                className="rounded-3xl border border-[#E6DFD1] bg-white p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#15803D]">
                        <Receipt className="w-3.5 h-3.5" />
                        {tx.receiptNumber}
                      </span>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          tx.type === 'repayment'
                            ? 'bg-emerald-100 text-[#14532D]'
                            : tx.paymentMode === 'udhaar'
                            ? 'bg-amber-100 text-amber-900'
                            : tx.paymentMode === 'upi'
                            ? 'bg-indigo-100 text-indigo-900'
                            : 'bg-stone-100 text-stone-800'
                        }`}
                      >
                        {tx.type === 'repayment'
                          ? `${t.repaidPrefix} ${getLocalizedPaymentMode(tx.paymentMode, lang)}`
                          : getLocalizedPaymentMode(tx.paymentMode, lang)}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-[#1A241E] mt-0.5">
                      {custDisplay}
                    </h3>
                    <p className="text-xs text-stone-500">
                      {new Date(tx.createdAt).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-2xl font-extrabold text-[#14532D] tabular-nums">
                      ₹{tx.totalAmount}
                    </p>
                    {tx.updatedUdhaar !== undefined && (
                      <p className="text-xs font-bold text-amber-800">
                        {t.balPrefix}: ₹{tx.updatedUdhaar}
                      </p>
                    )}
                  </div>
                </div>

                {tx.type === 'sale' && tx.items.length > 0 && (
                  <div className="space-y-1 text-sm">
                    {tx.items.map((item, i) => {
                      const prod = products.find((p) => p.id === item.productId);
                      const itemLabel =
                        item.productId === 'direct-udhaar'
                          ? TRANSLATIONS[lang].voiceCard.directUdhaarEntry
                          : prod
                          ? getLocalizedName(prod, lang)
                          : getLocalizedName(item, lang);
                      return (
                        <div key={i} className="flex justify-between text-stone-700">
                          <span>
                            {itemLabel}
                            {item.productId !== 'direct-udhaar' && (
                              <>
                                {' '}
                                <span className="text-stone-400">
                                  ({item.displayQuantity ?? `${item.quantity} ${getLocalizedUnit(item.unit, lang)}`} × ₹{item.unitPrice})
                                </span>
                              </>
                            )}
                          </span>
                          <span className="font-bold tabular-nums">₹{item.lineTotal}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenWhatsApp(tx, matchedCust)}
                    className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#15803D] py-2.5 text-xs font-bold text-[#15803D] hover:bg-emerald-50 active:scale-[0.98]"
                  >
                    <Share2 className="w-4 h-4" />
                    {t.shareWhatsApp}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenUpi(tx)}
                    className="flex items-center justify-center gap-1.5 rounded-2xl border border-indigo-600 bg-indigo-50/70 py-2.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100 active:scale-[0.98]"
                  >
                    <QrCode className="w-4 h-4" />
                    {t.upiPayDemo}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
