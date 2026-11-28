import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  KeyRound,
  MoonStar,
  QrCode,
  RotateCcw,
  ShieldAlert,
  Share2,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { AppLang, Customer, Product, Transaction } from '../types/saybill';
import { demoUpiService, demoWhatsAppService, storageService } from '../services/integrations';
import { TRANSLATIONS, getLocalizedName } from '../i18n/translations';

interface WhatsAppModalProps {
  transaction: Transaction;
  customer?: Customer;
  lang: AppLang;
  onClose: () => void;
}

export const WhatsAppDemoModal: React.FC<WhatsAppModalProps> = ({
  transaction,
  customer,
  lang,
  onClose,
}) => {
  const t = TRANSLATIONS[lang].modals;
  const [copied, setCopied] = useState(false);
  const message = demoWhatsAppService.buildReceiptMessage(transaction, undefined, lang);
  const waUrl = demoWhatsAppService.buildWaMeUrl(message, customer?.phone);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked fallback
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-[#E6DFD1] overflow-hidden">
        <div className="flex items-center justify-between bg-[#14532D] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Share2 className="w-5 h-5" />
            <div>
              <h3 className="text-lg font-bold leading-tight">{t.waTitle}</h3>
              <p className="text-xs text-emerald-100">{t.waSubtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close WhatsApp preview"
            className="rounded-full p-2 hover:bg-white/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <ShieldAlert className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
            <span>{t.waDemoBanner}</span>
          </div>

          <div className="rounded-2xl bg-[#ECE5DD] p-4">
            <div className="rounded-xl bg-[#DCF8C6] p-3.5 text-sm text-[#1A241E] whitespace-pre-wrap font-mono shadow-sm">
              {message}
            </div>
          </div>

          <div className="text-xs text-stone-500 break-all bg-stone-50 rounded-xl p-2.5 border border-stone-200">
            <span className="font-semibold text-stone-700">{t.waLinkLabel} </span>
            {waUrl}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleCopy}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-[#14532D] px-4 py-3.5 text-base font-bold text-[#14532D] active:scale-[0.98]"
            >
              {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
              {copied ? t.copied : t.copyText}
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-4 py-3.5 text-base font-bold text-white shadow-sm active:scale-[0.98]"
            >
              <ExternalLink className="w-5 h-5" />
              {t.openWa}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};



interface UpiModalProps {
  amount: number;
  customerName: string;
  receiptNumber: string;
  lang: AppLang;
  onClose: () => void;
  onMarkPaidDemo?: () => void;
}

export const UpiDemoModal: React.FC<UpiModalProps> = ({
  amount,
  customerName,
  receiptNumber,
  lang,
  onClose,
  onMarkPaidDemo,
}) => {
  const t = TRANSLATIONS[lang].modals;
  const shopVpa = storageService.getShopUpiId();
  const upiUri = demoUpiService.buildUpiIntentUri(
    amount,
    `SayBill ${receiptNumber} - ${customerName}`,
    shopVpa
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-[#E6DFD1] overflow-hidden">
        <div className="flex items-center justify-between bg-[#14532D] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5" />
            <div>
              <h3 className="text-lg font-bold leading-tight">{t.upiTitle}</h3>
              <p className="text-xs text-emerald-100">{t.upiSubtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close UPI modal"
            className="rounded-full p-2 hover:bg-white/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-center">
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-left text-sm text-amber-900">
            <ShieldAlert className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
            <span>{t.upiDemoBanner}</span>
          </div>

          <div>
            <p className="text-sm text-stone-600">
              {t.payingTo} {demoUpiService.merchantName}
            </p>
            <p className="text-3xl font-extrabold text-[#14532D] tabular-nums mt-1">
              ₹{amount}
            </p>
            <p className="text-xs text-stone-500 mt-0.5">
              {t.upiIdLabel} <span className="font-semibold">{shopVpa}</span> •{' '}
              {receiptNumber}
            </p>
          </div>

          <div className="mx-auto inline-flex items-center justify-center rounded-2xl border-4 border-[#14532D]/20 bg-white p-3 shadow-inner">
            <QRCodeSVG
              value={upiUri}
              size={176}
              level="M"
              bgColor="#ffffff"
              fgColor="#14532D"
            />
          </div>

          <div className="text-xs text-stone-500 break-all bg-stone-50 rounded-xl p-2.5 border border-stone-200 text-left">
            <span className="font-semibold text-stone-700">{t.upiUriLabel} </span>
            {upiUri}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {onMarkPaidDemo && (
              <button
                onClick={() => {
                  onMarkPaidDemo();
                  onClose();
                }}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-4 py-3.5 text-base font-bold text-white shadow-sm active:scale-[0.98]"
              >
                <Check className="w-5 h-5" />
                {t.simulateUpiPaid}
              </button>
            )}
            <a
              href={upiUri}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-[#14532D] px-4 py-3.5 text-base font-bold text-[#14532D] active:scale-[0.98]"
            >
              <ExternalLink className="w-5 h-5" />
              {t.openUpiApp}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};



interface GeminiSettingsModalProps {
  lang: AppLang;
  onSelectLanguage: (lang: AppLang) => void;
  onResetDemo: () => void;
  onClose: () => void;
  onSaved: (hasKey: boolean) => void;
  lastError?: string | null;
}

export const GeminiSettingsModal: React.FC<GeminiSettingsModalProps> = ({
  lang,
  onSelectLanguage,
  onResetDemo,
  onClose,
  onSaved,
  lastError,
}) => {
  const t = TRANSLATIONS[lang].modals;
  const envKey = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_GEMINI_API_KEY;
  const [apiKey, setApiKey] = useState(() => storageService.getGeminiApiKey());
  const [shopUpiId, setShopUpiId] = useState(() => storageService.getShopUpiId());
  const [confirmReset, setConfirmReset] = useState(false);
  const isConnected = Boolean(apiKey.trim() || envKey?.trim());

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    storageService.setGeminiApiKey(apiKey);
    storageService.setShopUpiId(shopUpiId);
    onSaved(Boolean(apiKey.trim() || envKey?.trim()));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3">
      <div className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-[#E6DFD1]">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-[#14532D] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5" />
            <div>
              <h3 className="text-lg font-bold leading-tight">{t.aiTitle}</h3>
              <p className="text-xs text-emerald-100">{t.aiSubtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-full p-2 hover:bg-white/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          {/* App & Voice Language Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase text-stone-500 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#14532D]" />
              {t.languageSectionTitle}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'en' as AppLang, label: 'English', sub: 'Hinglish' },
                  { id: 'hi' as AppLang, label: 'हिन्दी', sub: 'Hindi' },
                  { id: 'bn' as AppLang, label: 'বাংলা', sub: 'Bengali' },
                ] as const
              ).map((opt) => {
                const active = lang === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectLanguage(opt.id)}
                    className={`rounded-2xl border-2 px-2.5 py-2 text-center transition active:scale-95 ${
                      active
                        ? 'border-[#14532D] bg-[#E8F3EB] text-[#14532D]'
                        : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    <div className="text-sm font-extrabold leading-tight">{opt.label}</div>
                    <div className="text-[10px] font-semibold opacity-75">{opt.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shop UPI ID for Real Dynamic QR */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase text-stone-500 flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-[#14532D]" />
              {t.shopUpiLabel}
            </label>
            <input
              type="text"
              value={shopUpiId}
              onChange={(e) => setShopUpiId(e.target.value)}
              placeholder={t.shopUpiPlaceholder}
              className="w-full rounded-2xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <div
            className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs font-extrabold ${
              isConnected
                ? 'border-emerald-300 bg-emerald-50 text-[#14532D]'
                : 'border-stone-200 bg-stone-50 text-stone-700'
            }`}
          >
            <span>{t.parserStatus}</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  isConnected ? 'bg-emerald-600' : 'bg-stone-400'
                }`}
              />
              {isConnected ? t.connectedStatus : t.offlineStatus}
            </span>
          </div>

          {lastError && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950">
              {t.lastApiError} {lastError}
            </div>
          )}

          <p className="text-sm text-stone-700">{t.aiDescription}</p>

          {envKey ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-[#14532D]">
              {t.envActive}
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-stone-500 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" />
                {t.apiKeyLabel}
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIza..."
                className="w-full rounded-2xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>
          )}

          <div className="flex gap-2.5">
            {!envKey && apiKey && (
              <button
                type="button"
                onClick={() => {
                  setApiKey('');
                  storageService.setGeminiApiKey('');
                  onSaved(false);
                  onClose();
                }}
                className="rounded-2xl border border-stone-300 px-4 py-3 text-sm font-bold text-stone-700"
              >
                {t.clearKey}
              </button>
            )}
            <button
              type="submit"
              className="flex-1 rounded-2xl bg-[#14532D] py-3 text-base font-bold text-white"
            >
              {t.saveAndClose}
            </button>
          </div>

          {/* Reset Demo Data with Confirmation */}
          <div className="pt-2 border-t border-stone-200 space-y-2">
            {!confirmReset ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-stone-500">{t.resetDemoHint}</span>
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.resetDemoButton}
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-950">{t.confirmResetPrompt}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold text-stone-700"
                  >
                    {t.cancelResetBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemo();
                      onClose();
                    }}
                    className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white active:scale-95"
                  >
                    {t.confirmResetBtn}
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

interface DukaanBandModalProps {
  lang: AppLang;
  transactions: Transaction[];
  products: Product[];
  onClose: () => void;
}

export const DukaanBandModal: React.FC<DukaanBandModalProps> = ({
  lang,
  transactions,
  products,
  onClose,
}) => {
  const t = TRANSLATIONS[lang].modals;

  const summary = useMemo(() => {
    const now = new Date();
    const todaysTx = transactions.filter((tx) => {
      const d = new Date(tx.createdAt);
      return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      );
    });

    let cashCollected = 0;
    let upiCollected = 0;
    let newUdhaarGiven = 0;
    let udhaarRecovered = 0;
    const itemMap = new Map<string, { name: string; productId: string; qty: number; revenue: number }>();

    for (const tx of todaysTx) {
      if (tx.type === 'repayment') {
        udhaarRecovered += tx.totalAmount;
        if (tx.paymentMode === 'upi') upiCollected += tx.totalAmount;
        else cashCollected += tx.totalAmount;
      } else {
        if (tx.paymentMode === 'cash') {
          cashCollected += tx.totalAmount;
        } else if (tx.paymentMode === 'upi') {
          upiCollected += tx.totalAmount;
        } else {
          if (tx.cashPaid && tx.cashPaid > 0) cashCollected += tx.cashPaid;
          newUdhaarGiven += tx.udhaarAdded ?? Math.max(0, tx.totalAmount - (tx.cashPaid ?? 0));
        }
        for (const item of tx.items) {
          if (item.productId === 'direct-udhaar') continue;
          const prev = itemMap.get(item.productId) ?? {
            name: item.productName,
            productId: item.productId,
            qty: 0,
            revenue: 0,
          };
          prev.qty += item.quantity;
          prev.revenue += item.lineTotal;
          itemMap.set(item.productId, prev);
        }
      }
    }

    let topItem: { name: string; productId: string; qty: number; revenue: number } | null = null;
    for (const entry of itemMap.values()) {
      if (!topItem || entry.revenue > topItem.revenue) {
        topItem = entry;
      }
    }

    const matchedProd = topItem ? products.find((p) => p.id === topItem!.productId) : undefined;
    const topItemLabel = topItem
      ? `${getLocalizedName(matchedProd ?? { productName: topItem.name }, lang)} (₹${topItem.revenue})`
      : t.noSalesYet;

    return {
      cashCollected,
      upiCollected,
      newUdhaarGiven,
      udhaarRecovered,
      topItemLabel,
    };
  }, [transactions, products, lang, t.noSalesYet]);

  const waMessage = demoWhatsAppService.buildDukaanBandSummary(summary, lang);
  const waUrl = demoWhatsAppService.buildWaMeUrl(waMessage);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-[#E6DFD1] overflow-hidden">
        <div className="flex items-center justify-between bg-[#14532D] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <MoonStar className="w-5 h-5" />
            <div>
              <h3 className="text-lg font-bold leading-tight">{t.dukaanBandTitle}</h3>
              <p className="text-xs text-emerald-100">{t.dukaanBandSubtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close daily summary"
            className="rounded-full p-2 hover:bg-white/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
              <p className="text-xs font-bold text-emerald-900">{t.cashCollected}</p>
              <p className="mt-1 text-2xl font-extrabold text-[#14532D] tabular-nums">
                ₹{summary.cashCollected}
              </p>
            </div>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5">
              <p className="text-xs font-bold text-indigo-900">{t.upiCollected}</p>
              <p className="mt-1 text-2xl font-extrabold text-indigo-700 tabular-nums">
                ₹{summary.upiCollected}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
              <p className="text-xs font-bold text-amber-900">{t.newUdhaarGiven}</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-800 tabular-nums">
                ₹{summary.newUdhaarGiven}
              </p>
            </div>
            <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5">
              <p className="text-xs font-bold text-teal-900">{t.udhaarRecovered}</p>
              <p className="mt-1 text-2xl font-extrabold text-teal-800 tabular-nums">
                ₹{summary.udhaarRecovered}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F4] p-3.5 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F3EB] text-[#14532D]">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
                {t.topSellingItem}
              </p>
              <p className="text-base font-extrabold text-[#1A241E] truncate">
                {summary.topItemLabel}
              </p>
            </div>
          </div>

          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-4 py-3.5 text-base font-bold text-white shadow-sm active:scale-[0.98]"
          >
            <ExternalLink className="w-5 h-5" />
            {t.exportWhatsApp}
          </a>
        </div>
      </div>
    </div>
  );
};
