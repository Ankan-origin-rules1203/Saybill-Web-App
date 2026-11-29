import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  IndianRupee,
  Mic,
  PackagePlus,
  Plus,
  QrCode,
  Receipt,
  Share2,
  Trash2,
  UserPlus,
  Volume2,
  X,
} from 'lucide-react';
import {
  AppLang,
  Customer,
  DraftBillItem,
  PaymentMode,
  Product,
  Transaction,
  UnitType,
} from '../types/saybill';
import { getBillStockIssues, roundStockQuantity } from '../utils/stockValidation';
import {
  TRANSLATIONS,
  getLocalizedName,
  getLocalizedPaymentMode,
  getLocalizedUnit,
} from '../i18n/translations';

export type ActiveVoiceCard =
  | { kind: 'noise'; rawText: string; spokenReply: string }
  | {
      kind: 'bill_draft';
      rawText: string;
      customerName: string;
      matchedCustomerId?: string;
      isNewCustomer: boolean;
      paymentMode: PaymentMode;
      cashPaid?: number;
      items: DraftBillItem[];
      restockMentions: string[];
      spokenReply: string;
      inputSource: 'mic' | 'wispr_or_text' | 'quick_sample';
    }
  | {
      kind: 'bill_saved';
      transaction: Transaction;
      spokenReply: string;
    }
  | {
      kind: 'udhaar_query';
      customerName: string;
      customer?: Customer;
      spokenReply: string;
    }
  | {
      kind: 'repayment_draft';
      customerName: string;
      customer?: Customer;
      amount: number;
      paymentMode: 'cash' | 'upi';
      spokenReply: string;
      inputSource: 'mic' | 'wispr_or_text' | 'quick_sample';
    }
  | {
      kind: 'direct_udhaar_draft';
      rawText: string;
      customerName: string;
      customer?: Customer;
      isNewCustomer: boolean;
      amount: number;
      note: string;
      spokenReply: string;
      inputSource: 'mic' | 'wispr_or_text' | 'quick_sample';
    }
  | {
      kind: 'stock_query';
      queryTerm: string;
      product?: Product;
      ambiguousMatches?: Product[];
      spokenReply: string;
    }
  | {
      kind: 'low_stock_query';
      products: Product[];
      spokenReply: string;
    }
  | {
      kind: 'restock_draft';
      productName: string;
      matchedProduct?: Product;
      ambiguousMatches?: Product[];
      quantity: number;
      unit: UnitType;
      spokenReply: string;
    }
  | {
      kind: 'inventory_restock_draft';
      productName: string;
      matchedProduct?: Product;
      ambiguousMatches?: Product[];
      quantity: number | null;
      unit: UnitType;
      spokenReply: string;
    }
  | {
      kind: 'inventory_delete_draft';
      productName: string;
      matchedProduct?: Product;
      ambiguousMatches?: Product[];
      spokenReply: string;
    }
  | {
      kind: 'inventory_restock_applied';
      product: Product;
      previousStock: number;
      addedQuantity: number;
      newTotalStock: number;
      spokenReply: string;
    }
  | {
      kind: 'unknown';
      rawText: string;
      hint: string;
      spokenReply: string;
    };

interface VoiceResponseCardProps {
  lang: AppLang;
  card: ActiveVoiceCard;
  customers: Customer[];
  products: Product[];
  onClose: () => void;
  onReplayAudio: (text: string) => void;
  onUpdateDraftBill: (
    updated: Extract<ActiveVoiceCard, { kind: 'bill_draft' }>,
    announce?: boolean
  ) => void;
  onConfirmBill: (draft: Extract<ActiveVoiceCard, { kind: 'bill_draft' }>) => void;
  onQuickAddProduct: (
    tempItemId: string,
    name: string,
    price: number,
    unit: UnitType,
    isLoose: boolean
  ) => void;
  onConfirmRepayment: (customerName: string, amount: number, mode: 'cash' | 'upi', customerId?: string) => void;
  onConfirmDirectUdhaar: (customerName: string, amount: number, note: string, customerId?: string) => void;
  onForceUseTranscript: (rawText: string) => void;
  onConfirmRestock: (productName: string, quantity: number, unit: UnitType, productId?: string) => void;
  onConfirmInventoryRestock: (product: Product, quantity: number) => void;
  onSelectInventoryRestockProduct: (product: Product) => void;
  onConfirmInventoryDelete: (product: Product) => void;
  onSelectInventoryDeleteProduct: (product: Product) => void;
  onSelectStockProduct: (product: Product) => void;
  onOpenWhatsApp: (tx: Transaction) => void;
  onOpenUpi: (amount: number, customerName: string, receiptNumber: string, tx?: Transaction) => void;
  onTriggerRepaymentFromQuery: (customer: Customer) => void;
}

export const VoiceResponseCard: React.FC<VoiceResponseCardProps> = ({
  lang,
  card,
  customers,
  products,
  onClose,
  onReplayAudio,
  onUpdateDraftBill,
  onConfirmBill,
  onQuickAddProduct,
  onConfirmRepayment,
  onConfirmDirectUdhaar,
  onForceUseTranscript,
  onConfirmRestock,
  onConfirmInventoryRestock,
  onSelectInventoryRestockProduct,
  onConfirmInventoryDelete,
  onSelectInventoryDeleteProduct,
  onSelectStockProduct,
  onOpenWhatsApp,
  onOpenUpi,
  onTriggerRepaymentFromQuery,
}) => {
  const t = TRANSLATIONS[lang].voiceCard;
  const displayCustomerName = (rawName: string, customerObj?: Customer) => {
    if (customerObj) return getLocalizedName(customerObj, lang);
    const found = customers.find((c) => c.name.toLowerCase() === rawName.toLowerCase());
    if (found) return getLocalizedName(found, lang);
    if (rawName === 'Walk-in Customer') return TRANSLATIONS[lang].udhaar.walkIn;
    return rawName;
  };
  const [editMode, setEditMode] = useState(false);
  const [newProdPrice, setNewProdPrice] = useState<Record<string, string>>({});
  const [newProdUnit, setNewProdUnit] = useState<Record<string, UnitType>>({});
  const [repayAmountInput, setRepayAmountInput] = useState<string>(
    card.kind === 'repayment_draft' ? String(card.amount || '') : ''
  );
  const [directUdhaarInput, setDirectUdhaarInput] = useState<string>(
    card.kind === 'direct_udhaar_draft' ? String(card.amount || '') : ''
  );

  useEffect(() => {
    if (card.kind === 'repayment_draft') {
      setRepayAmountInput(String(card.amount || ''));
    } else if (card.kind === 'direct_udhaar_draft') {
      setDirectUdhaarInput(String(card.amount || ''));
    }
  }, [card]);

  // Compute whether draft bill has any unresolved clarifications
  const hasUnclearItem =
    card.kind === 'bill_draft' &&
    card.items.some(
      (i) =>
        i.missingField === 'quantity' ||
        i.missingField === 'product' ||
        (i.ambiguousMatches && i.ambiguousMatches.length > 1) ||
        !i.product
    );

  const billTotal =
    card.kind === 'bill_draft'
      ? card.items.reduce((sum, item) => {
          if (!item.product || item.quantity === null) return sum;
          return sum + Math.round(item.quantity * item.product.price);
        }, 0)
      : 0;

  const stockIssues =
    card.kind === 'bill_draft'
      ? getBillStockIssues(
          card.items.flatMap((item) =>
            item.product && item.quantity !== null
              ? [{ productId: item.product.id, productName: item.product.name, quantity: item.quantity }]
              : []
          ),
          products
        )
      : [];
  const hasBillableItems =
    card.kind === 'bill_draft' &&
    card.items.some((item) => item.product && item.quantity !== null && item.quantity > 0);

  const useAvailableStock = (productId: string) => {
    if (card.kind !== 'bill_draft') return;
    const issue = stockIssues.find((stockIssue) => stockIssue.productId === productId);
    if (!issue) return;
    let remaining = issue.availableStock;
    const items = card.items.map((item) => {
      if (!item.product || item.quantity === null || item.product.id !== productId) {
        return item;
      }
      const quantity = Math.min(item.quantity, remaining);
      remaining = Math.max(0, remaining - quantity);
      return { ...item, quantity, displayQuantity: undefined };
    });
    onUpdateDraftBill({ ...card, items }, true);
  };

  const hasOtherInStockItem = (productId: string) =>
    card.kind === 'bill_draft' &&
    card.items.some(
      (item) =>
        item.product &&
        item.product.id !== productId &&
        item.quantity !== null &&
        item.quantity > 0 &&
        (products.find((product) => product.id === item.product!.id)?.stock ?? 0) > 0
    );

  const matchedCustomerForDraft =
    card.kind === 'bill_draft'
      ? customers.find(
          (c) =>
            c.id === card.matchedCustomerId ||
            c.name.toLowerCase() === card.customerName.toLowerCase()
        )
      : undefined;

  const projectedUdhaar =
    card.kind === 'bill_draft' && card.paymentMode === 'udhaar'
      ? (matchedCustomerForDraft?.udhaarBalance ?? 0) + billTotal
      : matchedCustomerForDraft?.udhaarBalance ?? 0;

  return (
    <div className="w-full rounded-3xl border-2 border-[#14532D]/25 bg-white shadow-2xl overflow-hidden flex flex-col max-h-full">
      {/* Spoken Feedback Banner */}
      <div
        className={`flex items-start justify-between gap-3 px-4 py-3 ${
          card.kind === 'noise' || hasUnclearItem || stockIssues.length > 0 || card.kind === 'unknown'
            ? 'bg-amber-50 border-b border-amber-200 text-amber-950'
            : 'bg-[#E9F5EC] border-b border-[#CCE6D2] text-[#14532D]'
        }`}
      >
        <button
          type="button"
          onClick={() => onReplayAudio(card.spokenReply)}
          className="flex items-start gap-2.5 text-left flex-1"
          title="Tap to replay voice reply"
        >
          {card.kind === 'noise' || hasUnclearItem || stockIssues.length > 0 || card.kind === 'unknown' ? (
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
          ) : (
            <Volume2 className="w-5 h-5 shrink-0 text-[#15803D] mt-0.5" />
          )}
          <div>
            <p className="text-sm font-bold leading-snug">{card.spokenReply}</p>
            {'rawText' in card && card.rawText && (
              <p className="text-xs opacity-75 mt-0.5">
                {t.heard}: "{card.rawText}"
              </p>
            )}
          </div>
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close voice card"
          className="rounded-full p-1.5 hover:bg-black/5 shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Card Body */}
      <div className="p-4 space-y-3.5 flex-1 min-h-0 overflow-y-auto">
        {/* 1. SHOP NOISE */}
        {card.kind === 'noise' && (
          <div className="space-y-3">
            <p className="text-base text-stone-700">{t.noiseBody}</p>
            {card.rawText.trim() && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-sm text-amber-950">
                <span className="font-bold">{t.heard}: </span>"{card.rawText}"
              </div>
            )}
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-amber-600 px-4 py-3.5 text-base font-bold text-white active:scale-[0.98]"
              >
                <Mic className="w-5 h-5" />
                {t.repeatClearly}
              </button>
              {card.rawText.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={() => onForceUseTranscript(card.rawText)}
                  className="flex-1 flex items-center justify-center gap-2 rounded-2xl border-2 border-[#14532D] bg-white px-4 py-3.5 text-base font-bold text-[#14532D] active:scale-[0.98]"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  {t.useAnyway}
                </button>
              )}
            </div>
          </div>
        )}

        {/* 2. UNKNOWN COMMAND */}
        {card.kind === 'unknown' && (
          <div className="space-y-2">
            <p className="text-base text-stone-700">{card.hint}</p>
          </div>
        )}

        {/* 3. BILL DRAFT (Confirmation + Clarification + Edit) */}
        {card.kind === 'bill_draft' && (
          <>
            {stockIssues.length > 0 ? (
              <div className="space-y-2 rounded-2xl border border-red-300 bg-red-50 p-3 text-red-950">
                {stockIssues.map((issue) => (
                  (() => {
                    const product =
                      products.find((candidate) => candidate.id === issue.productId) ??
                      card.items.find((item) => item.product?.id === issue.productId)?.product;
                    const name = getLocalizedName(product, lang) || issue.productName;
                    const unit = product ? getLocalizedUnit(product.unit, lang) : '';
                    const unavailable = roundStockQuantity(
                      issue.requestedQty - issue.availableStock
                    );
                    return (
                      <div key={issue.productId} className="space-y-2">
                        <p role="alert" className="text-sm font-bold">
                          {issue.availableStock === 0
                            ? t.noStockAvailable.replace('{name}', name)
                            : t.stockShortageBreakdown
                                .replace('{remaining}', String(issue.availableStock))
                                .replace(/\{unit\}/g, unit)
                                .replace('{unavailable}', String(unavailable))}
                        </p>
                        {issue.availableStock > 0 ? (
                          <button
                            type="button"
                            onClick={() => useAvailableStock(issue.productId)}
                            className="w-full rounded-xl bg-red-800 px-3 py-2 text-sm font-bold text-white"
                          >
                            {t.billAvailable
                              .replace('{remaining}', String(issue.availableStock))
                              .replace('{unit}', unit)}
                          </button>
                        ) : hasOtherInStockItem(issue.productId) ? (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateDraftBill({
                                ...card,
                                items: card.items.filter(
                                  (item) => item.product?.id !== issue.productId
                                ),
                              })
                            }
                            className="w-full rounded-xl border border-red-400 bg-white px-3 py-2 text-sm font-bold text-red-900"
                          >
                            {t.removeItem}
                          </button>
                        ) : null}
                      </div>
                    );
                  })()
                ))}
                {(stockIssues.some((issue) => issue.availableStock > 0) ||
                  !stockIssues.some(
                    (issue) => issue.isOutOfStock && hasOtherInStockItem(issue.productId)
                  )) && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-xl border border-red-400 bg-white px-4 py-2 text-sm font-bold text-red-900"
                    >
                      {t.cancel}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
            {/* Customer & Payment Mode Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100">
              <div>
                <p className="text-xs uppercase tracking-wide font-semibold text-stone-500">
                  {t.customer}
                </p>
                {editMode ? (
                  <input
                    type="text"
                    value={card.customerName}
                    onChange={(e) =>
                      onUpdateDraftBill({
                        ...card,
                        customerName: e.target.value,
                        isNewCustomer:
                          e.target.value.trim() !== 'Walk-in Customer' &&
                          !customers.some(
                            (c) => c.name.toLowerCase() === e.target.value.trim().toLowerCase()
                          ),
                      })
                    }
                    className="mt-0.5 rounded-xl border border-stone-300 px-2.5 py-1 text-base font-bold text-[#1A241E] w-44"
                  />
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-extrabold text-[#1A241E]">
                      {displayCustomerName(card.customerName, matchedCustomerForDraft)}
                    </span>
                    {card.isNewCustomer && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-[#14532D]">
                        <UserPlus className="w-3 h-3" />
                        {t.newProfile}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {(['udhaar', 'cash', 'upi'] as PaymentMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateDraftBill({ ...card, paymentMode: mode })}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold uppercase transition ${
                      card.paymentMode === mode
                        ? mode === 'udhaar'
                          ? 'bg-amber-600 text-white shadow-sm'
                          : 'bg-[#14532D] text-white shadow-sm'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {getLocalizedPaymentMode(mode, lang)}
                  </button>
                ))}
              </div>
            </div>

            {/* Itemized List */}
            <div className="space-y-2.5">
              {card.items.map((item) => {
                // CASE A: Ambiguous similar-sounding products
                if (item.ambiguousMatches && item.ambiguousMatches.length > 1) {
                  return (
                    <div
                      key={item.tempId}
                      className="rounded-2xl border-2 border-amber-400 bg-amber-50/90 p-3 space-y-2"
                    >
                      <p className="text-sm font-bold text-amber-950">
                        {t.didYouMean}{' '}
                        {getLocalizedName(item.ambiguousMatches[0], lang)}{' '}
                        {item.ambiguousMatches[0].packLabel ?? ''} (₹
                        {item.ambiguousMatches[0].price}) /{' '}
                        {getLocalizedName(item.ambiguousMatches[1], lang)}{' '}
                        {item.ambiguousMatches[1].packLabel ?? ''} (₹
                        {item.ambiguousMatches[1].price})? {t.sayOrTap}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {item.ambiguousMatches.slice(0, 2).map((opt, idx) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              const nextItems = card.items.map((it) =>
                                it.tempId === item.tempId
                                  ? {
                                      ...it,
                                      product: opt,
                                      unit: opt.unit,
                                      ambiguousMatches: undefined,
                                      missingField: it.quantity === null ? ('quantity' as const) : undefined,
                                    }
                                  : it
                              );
                              onUpdateDraftBill({ ...card, items: nextItems });
                            }}
                            className="flex items-center justify-between rounded-xl border-2 border-amber-400 bg-white px-3 py-2.5 text-left font-bold text-[#1A241E] hover:bg-emerald-50 hover:border-[#15803D] active:scale-[0.98]"
                          >
                            <span className="text-sm">
                              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#14532D] text-white text-xs mr-1.5">
                                {idx + 1}
                              </span>
                              {getLocalizedName(opt, lang)} {opt.packLabel ?? ''}
                            </span>
                            <span className="text-sm font-extrabold text-[#14532D]">
                              ₹{opt.price}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                }

                // CASE B: Unrecognized product — Quick Add to Store
                if (item.missingField === 'product' || !item.product) {
                  const pPrice = newProdPrice[item.tempId] ?? '';
                  const pUnit = newProdUnit[item.tempId] ?? item.unit ?? 'packet';
                  return (
                    <div
                      key={item.tempId}
                      className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-amber-950">
                          {t.unknownItem}: <span className="underline">{item.unrecognizedName}</span>
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDraftBill({
                              ...card,
                              items: card.items.filter((i) => i.tempId !== item.tempId),
                            })
                          }
                          className="text-xs font-semibold text-stone-500 hover:text-red-600"
                        >
                          {t.remove}
                        </button>
                      </div>
                      <p className="text-xs text-amber-900">{t.unknownItemHint}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative flex-1 min-w-[100px]">
                          <IndianRupee className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-500" />
                          <input
                            type="number"
                            min="1"
                            placeholder={t.pricePlaceholder}
                            value={pPrice}
                            onChange={(e) =>
                              setNewProdPrice((prev) => ({
                                ...prev,
                                [item.tempId]: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border-2 border-amber-400 bg-white pl-7 pr-2 py-2 text-base font-bold focus:outline-none focus:border-[#15803D]"
                          />
                        </div>
                        <select
                          value={pUnit}
                          onChange={(e) =>
                            setNewProdUnit((prev) => ({
                              ...prev,
                              [item.tempId]: e.target.value as UnitType,
                            }))
                          }
                          className="rounded-xl border border-amber-300 bg-white px-2.5 py-2 text-sm font-bold"
                        >
                          <option value="packet">/ {getLocalizedUnit('packet', lang)}</option>
                          <option value="kg">/ {getLocalizedUnit('kg', lang)}</option>
                          <option value="litre">/ {getLocalizedUnit('litre', lang)}</option>
                        </select>
                        <button
                          type="button"
                          disabled={!pPrice || Number(pPrice) <= 0}
                          onClick={() =>
                            onQuickAddProduct(
                              item.tempId,
                              item.unrecognizedName || 'Custom Item',
                              Number(pPrice),
                              pUnit,
                              pUnit === 'kg'
                            )
                          }
                          className="rounded-xl bg-[#14532D] px-3.5 py-2 text-sm font-bold text-white disabled:opacity-40"
                        >
                          {t.addToStore}
                        </button>
                      </div>
                    </div>
                  );
                }

                // CASE C: Missing quantity ONLY -> highlight ONLY quantity field in amber
                const isMissingQty = item.missingField === 'quantity' || item.quantity === null;
                const lineTotal =
                  item.quantity !== null ? Math.round(item.quantity * item.product.price) : 0;

                return (
                  <div
                    key={item.tempId}
                    className={`rounded-2xl border p-3 ${
                      isMissingQty || item.unitMismatchWarning
                        ? 'border-amber-300 bg-amber-50/40'
                        : 'border-stone-200 bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-base text-[#1A241E] truncate">
                          {getLocalizedName(item.product, lang)}
                          {item.product.packLabel ? (
                            <span className="ml-1 text-xs font-semibold text-stone-500">
                              ({item.product.packLabel} {getLocalizedUnit(item.product.unit, lang)})
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-stone-500">
                          ₹{item.product.price} / {getLocalizedUnit(item.product.unit, lang)}
                          {item.displayQuantity ? ` • ${item.displayQuantity}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isMissingQty || editMode ? (
                          <div className="flex items-center gap-1">
                            {editMode && (
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() => {
                                  const step = item.product?.isLoose ? 0.5 : 1;
                                  const nextQty = Math.max(
                                    0.25,
                                    Number(((item.quantity ?? 1) - step).toFixed(2))
                                  );
                                  const nextItems = card.items.map((it) =>
                                    it.tempId === item.tempId
                                      ? { ...it, quantity: nextQty, missingField: undefined }
                                      : it
                                  );
                                  onUpdateDraftBill({ ...card, items: nextItems });
                                }}
                                className="h-8 w-7 rounded-lg border border-stone-300 bg-white font-extrabold text-stone-700 hover:bg-stone-100 active:scale-95"
                              >
                                −
                              </button>
                            )}
                            <input
                              type="number"
                              step="0.25"
                              min="0.25"
                              placeholder="Qty"
                              autoFocus={isMissingQty}
                              value={item.quantity ?? ''}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                const nextItems = card.items.map((it) =>
                                  it.tempId === item.tempId
                                    ? {
                                        ...it,
                                        quantity: Number.isFinite(val) && val > 0 ? val : null,
                                        missingField:
                                          Number.isFinite(val) && val > 0 ? undefined : ('quantity' as const),
                                      }
                                    : it
                                );
                                onUpdateDraftBill({ ...card, items: nextItems });
                              }}
                              className={`w-16 rounded-xl px-2 py-1.5 text-center text-base font-extrabold tabular-nums focus:outline-none ${
                                isMissingQty
                                  ? 'border-2 border-amber-500 bg-amber-100 text-amber-950 ring-2 ring-amber-300'
                                  : 'border border-stone-300 bg-white'
                              }`}
                            />
                            {editMode && (
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() => {
                                  const step = item.product?.isLoose ? 0.5 : 1;
                                  const nextQty = Number(((item.quantity ?? 0) + step).toFixed(2));
                                  const nextItems = card.items.map((it) =>
                                    it.tempId === item.tempId
                                      ? { ...it, quantity: nextQty, missingField: undefined }
                                      : it
                                  );
                                  onUpdateDraftBill({ ...card, items: nextItems });
                                }}
                                className="h-8 w-7 rounded-lg border border-stone-300 bg-white font-extrabold text-stone-700 hover:bg-stone-100 active:scale-95"
                              >
                                +
                              </button>
                            )}
                            <span className="text-xs font-semibold text-stone-600">
                              {getLocalizedUnit(item.product.unit, lang)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm font-semibold text-stone-700 bg-white px-2.5 py-1 rounded-lg border border-stone-200">
                            {item.quantity} {getLocalizedUnit(item.product.unit, lang)}
                          </span>
                        )}

                        <span className="text-base font-extrabold text-[#14532D] tabular-nums w-14 text-right">
                          {isMissingQty ? '—' : `₹${lineTotal}`}
                        </span>

                        {editMode && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateDraftBill({
                                ...card,
                                items: card.items.filter((i) => i.tempId !== item.tempId),
                              })
                            }
                            aria-label="Remove item"
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {item.unitMismatchWarning && (
                      <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-100/80 px-2.5 py-1.5 text-xs text-amber-950">
                        <span className="font-semibold">{item.unitMismatchWarning}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextItems = card.items.map((it) =>
                              it.tempId === item.tempId
                                ? { ...it, unitMismatchWarning: undefined }
                                : it
                            );
                            onUpdateDraftBill({ ...card, items: nextItems });
                          }}
                          className="shrink-0 rounded-lg bg-amber-700 px-2 py-1 text-[11px] font-bold text-white"
                        >
                          OK, {item.quantity ?? 1} {item.product.unit}
                        </button>
                      </div>
                    )}

                    {isMissingQty && (
                      <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-amber-800 mr-1">{t.quickTap}</span>
                        {[0.5, 1, 2, 5].map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => {
                              const nextItems = card.items.map((it) =>
                                it.tempId === item.tempId
                                  ? { ...it, quantity: q, missingField: undefined }
                                  : it
                              );
                              onUpdateDraftBill({ ...card, items: nextItems });
                            }}
                            className="rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-xs font-bold text-amber-950 hover:bg-amber-100"
                          >
                            {q} {item.product ? getLocalizedUnit(item.product.unit, lang) : ''}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Inline Restock Note Chip */}
            {card.restockMentions.length > 0 && (
              <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-[#14532D]">
                <PackagePlus className="w-4 h-4 shrink-0" />
                <span>
                  {t.willAddRestock} {card.restockMentions.join(', ')}
                </span>
              </div>
            )}

            {/* Total & Projected Udhaar Summary */}
            <div className="rounded-2xl bg-[#14532D]/5 border border-[#14532D]/15 p-3.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-stone-600 uppercase">{t.totalBill}</p>
                {card.paymentMode === 'udhaar' && (
                  <p className="text-xs font-bold text-amber-800 mt-0.5">
                    {t.updatedUdhaar}: ₹{projectedUdhaar}
                  </p>
                )}
              </div>
              <p className="text-2xl font-extrabold text-[#14532D] tabular-nums">₹{billTotal}</p>
            </div>

            {/* Large Action Buttons: Confirm, Edit, Share on WhatsApp, UPI Pay */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={hasUnclearItem || stockIssues.length > 0 || !hasBillableItems}
                onClick={() => onConfirmBill(card)}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#14532D] px-4 py-3.5 text-base font-bold text-white shadow-sm disabled:opacity-40 active:scale-[0.98]"
              >
                <CheckCircle2 className="w-5 h-5" />
                {t.confirm}
              </button>

              <button
                type="button"
                onClick={() => setEditMode((e) => !e)}
                className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3.5 text-base font-bold active:scale-[0.98] ${
                  editMode
                    ? 'border-[#14532D] bg-emerald-50 text-[#14532D]'
                    : 'border-stone-300 bg-white text-stone-800'
                }`}
              >
                <Edit3 className="w-5 h-5" />
                {editMode ? t.doneEditing : t.edit}
              </button>

              <button
                type="button"
                disabled={hasUnclearItem || stockIssues.length > 0 || !hasBillableItems}
                onClick={() => {
                  const previewTx: Transaction = {
                    id: 'preview',
                    receiptNumber: 'DRAFT',
                    type: 'sale',
                    customerName: card.customerName,
                    paymentMode: card.paymentMode,
                    items: card.items
                      .filter((i) => i.product && i.quantity !== null && i.quantity > 0)
                      .map((i) => ({
                        productId: i.product!.id,
                        productName: i.product!.name,
                        hindiName: i.product!.hindiName,
                        displayName: i.product!.displayName,
                        quantity: i.quantity!,
                        displayQuantity: i.displayQuantity,
                        unit: i.product!.unit,
                        unitPrice: i.product!.price,
                        lineTotal: Math.round(i.quantity! * i.product!.price),
                      })),
                    totalAmount: billTotal,
                    updatedUdhaar: projectedUdhaar,
                    createdAt: new Date().toISOString(),
                    inputSource: card.inputSource,
                  };
                  onOpenWhatsApp(previewTx);
                }}
                className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-[#15803D] bg-white px-3 py-3 text-sm font-bold text-[#15803D] disabled:opacity-40 active:scale-[0.98]"
              >
                <Share2 className="w-4 h-4" />
                {t.shareWhatsApp}
              </button>

              <button
                type="button"
                disabled={billTotal <= 0}
                onClick={() => onOpenUpi(billTotal, card.customerName, 'DRAFT')}
                className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-indigo-600 bg-indigo-50 px-3 py-3 text-sm font-bold text-indigo-800 disabled:opacity-40 active:scale-[0.98]"
              >
                <QrCode className="w-4 h-4" />
                {t.upiPay}
              </button>
            </div>
              </>
            )}
          </>
        )}

        {/* 4. BILL SAVED DIGITAL RECEIPT */}
        {card.kind === 'bill_saved' && (
          <>
            <div className="rounded-2xl border border-[#DCE7DD] bg-[#FAF8F4] p-3.5 space-y-2">
              <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                <div>
                  <span className="text-xs font-bold uppercase text-[#15803D] flex items-center gap-1">
                    <Receipt className="w-3.5 h-3.5" />
                    {card.transaction.receiptNumber} • {t.savedBadge}
                  </span>
                  <h4 className="text-lg font-extrabold text-[#1A241E]">
                    {displayCustomerName(card.transaction.customerName)}
                  </h4>
                </div>
                <span className="rounded-full bg-[#14532D] px-3 py-1 text-xs font-bold uppercase text-white">
                  {getLocalizedPaymentMode(card.transaction.paymentMode, lang)}
                </span>
              </div>

              <div className="space-y-1.5 text-sm">
                {card.transaction.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span className="text-stone-700">
                      {item.productId === 'direct-udhaar'
                        ? t.directUdhaarEntry
                        : getLocalizedName(item, lang)}
                      {item.productId !== 'direct-udhaar' && (
                        <>
                          {' '}
                          <span className="text-stone-500">
                            ({item.displayQuantity ?? `${item.quantity} ${getLocalizedUnit(item.unit, lang)}`} × ₹{item.unitPrice})
                          </span>
                        </>
                      )}
                    </span>
                    <span className="font-bold tabular-nums">₹{item.lineTotal}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-stone-200 pt-2 flex items-center justify-between">
                <span className="font-bold text-stone-700">{t.totalAmount}</span>
                <span className="text-xl font-extrabold text-[#14532D] tabular-nums">
                  ₹{card.transaction.totalAmount}
                </span>
              </div>

              {card.transaction.updatedUdhaar !== undefined && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 flex items-center justify-between text-sm">
                  <span className="font-semibold text-amber-900">{t.updatedUdhaarBalance}</span>
                  <span className="font-extrabold text-amber-950 tabular-nums">
                    ₹{card.transaction.updatedUdhaar}
                  </span>
                </div>
              )}

              {card.transaction.overpayment !== undefined && card.transaction.overpayment > 0 && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center justify-between text-sm">
                  <span className="font-semibold text-emerald-900">{t.changeAdvance}</span>
                  <span className="font-extrabold text-[#14532D] tabular-nums">
                    ₹{card.transaction.overpayment}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenWhatsApp(card.transaction)}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-3 py-3.5 text-sm font-bold text-white active:scale-[0.98]"
              >
                <Share2 className="w-4 h-4" />
                {t.shareWhatsApp}
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenUpi(
                    card.transaction.totalAmount,
                    card.transaction.customerName,
                    card.transaction.receiptNumber,
                    card.transaction
                  )
                }
                className="flex items-center justify-center gap-2 rounded-2xl border-2 border-indigo-600 bg-indigo-50 px-3 py-3.5 text-sm font-bold text-indigo-800 active:scale-[0.98]"
              >
                <QrCode className="w-4 h-4" />
                {t.upiPay}
              </button>
            </div>
          </>
        )}

        {/* 5. UDHAAR QUERY */}
        {card.kind === 'udhaar_query' && (
          <div className="space-y-3">
            {card.customer ? (
              <>
                <div className="rounded-2xl bg-[#FAF8F4] border border-stone-200 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-stone-500">{t.customerAccount}</p>
                    <p className="text-xl font-extrabold text-[#1A241E]">
                      {getLocalizedName(card.customer, lang)}
                    </p>
                    <p className="text-xs text-stone-500">{card.customer.phone}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold uppercase text-amber-800">{t.baakiUdhaar}</p>
                    <p className="text-3xl font-extrabold text-amber-700 tabular-nums">
                      ₹{card.customer.udhaarBalance}
                    </p>
                  </div>
                </div>
                {card.customer.udhaarBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => onTriggerRepaymentFromQuery(card.customer!)}
                    className="w-full rounded-2xl bg-[#14532D] py-3.5 text-base font-bold text-white active:scale-[0.98]"
                  >
                    {t.logRepaymentNow}
                  </button>
                )}
              </>
            ) : (
              <p className="text-base text-stone-700">
                {t.noCustomerFound} <strong>{card.customerName}</strong>
              </p>
            )}
          </div>
        )}

        {/* 6. REPAYMENT DRAFT */}
        {card.kind === 'repayment_draft' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-[#FAF8F4] border border-stone-200 p-3.5 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold text-stone-600">{t.customer}</span>
                <span className="text-lg font-extrabold text-[#1A241E]">
                  {displayCustomerName(card.customerName, card.customer)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold text-stone-600">{t.currentUdhaar}</span>
                <span className="text-base font-bold text-amber-700 tabular-nums">
                  ₹{card.customer?.udhaarBalance ?? 0}
                </span>
              </div>
              <div className="flex justify-between items-center gap-3 pt-1">
                <span className="text-sm font-semibold text-stone-600">
                  {t.amountPaid} ({getLocalizedPaymentMode(card.paymentMode, lang)})
                </span>
                <div className="relative w-32">
                  <IndianRupee className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-500" />
                  <input
                    type="number"
                    min="1"
                    value={repayAmountInput}
                    onChange={(e) => setRepayAmountInput(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#15803D] bg-white pl-7 pr-2.5 py-1.5 text-right text-lg font-extrabold text-[#14532D]"
                  />
                </div>
              </div>
              <div className="flex justify-between items-center border-t border-stone-200 pt-2">
                <span className="text-sm font-bold text-stone-700">{t.balanceAfterPayment}</span>
                <span className="text-xl font-extrabold text-[#14532D] tabular-nums">
                  ₹{Math.max(0, (card.customer?.udhaarBalance ?? 0) - (Number(repayAmountInput) || 0))}
                </span>
              </div>
              {(Number(repayAmountInput) || 0) > (card.customer?.udhaarBalance ?? 0) && (
                <div className="flex justify-between items-center rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm">
                  <span className="font-bold text-emerald-900">{t.changeAdvance}</span>
                  <span className="font-extrabold text-[#14532D] tabular-nums">
                    ₹{(Number(repayAmountInput) || 0) - (card.customer?.udhaarBalance ?? 0)}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!repayAmountInput || Number(repayAmountInput) <= 0}
              onClick={() =>
                onConfirmRepayment(
                  card.customerName,
                  Number(repayAmountInput),
                  card.paymentMode,
                  card.customer?.id
                )
              }
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#14532D] py-3.5 text-base font-bold text-white disabled:opacity-40 active:scale-[0.98]"
            >
              <CheckCircle2 className="w-5 h-5" />
              {t.confirmRepayment}
            </button>
          </div>
        )}

        {/* 6B. DIRECT UDHAAR ENTRY DRAFT */}
        {card.kind === 'direct_udhaar_draft' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-[#FAF8F4] border border-stone-200 p-3.5 space-y-2.5">
              <div className="flex justify-between items-center gap-2">
                <span className="text-sm font-semibold text-stone-600">{t.customerKhata}</span>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-extrabold text-[#1A241E]">
                    {displayCustomerName(card.customerName, card.customer)}
                  </span>
                  {card.isNewCustomer && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-[#14532D]">
                      <UserPlus className="w-3 h-3" />
                      {t.newProfile}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold text-stone-600">{t.previousUdhaar}</span>
                <span className="text-base font-bold text-stone-700 tabular-nums">
                  ₹{card.customer?.udhaarBalance ?? 0}
                </span>
              </div>

              <div className="flex justify-between items-center gap-3">
                <span className="text-sm font-semibold text-stone-600">{t.addToUdhaar}</span>
                <div className="relative w-32">
                  <IndianRupee className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-500" />
                  <input
                    type="number"
                    min="1"
                    value={directUdhaarInput}
                    onChange={(e) => setDirectUdhaarInput(e.target.value)}
                    className="w-full rounded-xl border-2 border-amber-500 bg-white pl-7 pr-2.5 py-1.5 text-right text-lg font-extrabold text-amber-900"
                  />
                </div>
              </div>

              <div className="flex justify-between items-center border-t border-stone-200 pt-2">
                <span className="text-sm font-bold text-stone-700">{t.updatedUdhaarBalance}</span>
                <span className="text-xl font-extrabold text-amber-800 tabular-nums">
                  ₹{(card.customer?.udhaarBalance ?? 0) + (Number(directUdhaarInput) || 0)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!directUdhaarInput || Number(directUdhaarInput) <= 0}
              onClick={() =>
                onConfirmDirectUdhaar(
                  card.customerName,
                  Number(directUdhaarInput),
                  card.note,
                  card.customer?.id
                )
              }
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#14532D] py-3.5 text-base font-bold text-white disabled:opacity-40 active:scale-[0.98]"
            >
              <CheckCircle2 className="w-5 h-5" />
              {t.confirmUdhaarEntry}
            </button>
          </div>
        )}

        {/* 7. STOCK QUERY */}
        {card.kind === 'stock_query' && (
          <div className="space-y-3">
            {card.product ? (
              <div className="rounded-2xl bg-[#FAF8F4] border border-stone-200 p-4 flex items-center justify-between">
                <div>
                  <p className="text-lg font-extrabold text-[#1A241E]">
                    {getLocalizedName(card.product, lang)}
                  </p>
                  <p className="text-xs text-stone-500">
                    ₹{card.product.price} / {getLocalizedUnit(card.product.unit, lang)} •{' '}
                    {t.alertBelow} {card.product.lowStockThreshold}{' '}
                    {getLocalizedUnit(card.product.unit, lang)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-extrabold text-[#14532D] tabular-nums">
                    {card.product.stock} {getLocalizedUnit(card.product.unit, lang)}
                  </p>
                  {card.product.stock <= card.product.lowStockThreshold && (
                    <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                      {t.lowStockBadge}
                    </span>
                  )}
                </div>
              </div>
            ) : card.ambiguousMatches && card.ambiguousMatches.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-bold text-amber-900">{t.tapWhichItem}</p>
                {card.ambiguousMatches.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectStockProduct(p)}
                    className="w-full flex items-center justify-between rounded-xl border border-stone-200 bg-[#FAF8F4] px-3.5 py-2.5 text-left font-bold"
                  >
                    <span>{getLocalizedName(p, lang)}</span>
                    <span className="text-[#14532D]">
                      {p.stock} {getLocalizedUnit(p.unit, lang)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-base text-stone-700">
                {t.couldNotFindStock} <strong>{card.queryTerm}</strong>
              </p>
            )}

            {card.product && (
              <button
                type="button"
                onClick={() =>
                  onConfirmRestock(
                    card.product!.name,
                    Math.max(5, card.product!.lowStockThreshold * 2),
                    card.product!.unit,
                    card.product!.id
                  )
                }
                className="w-full flex items-center justify-center gap-2 rounded-2xl border-2 border-[#14532D] py-3 text-base font-bold text-[#14532D] active:scale-[0.98]"
              >
                <Plus className="w-5 h-5" />
                {t.addWholesaleRestock}
              </button>
            )}
          </div>
        )}

        {/* 7.5 LOW STOCK QUERY */}
        {card.kind === 'low_stock_query' && (
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
              {t.lowStockTitle} ({card.products.length})
            </p>
            {card.products.length === 0 ? (
              <p className="text-sm font-semibold text-emerald-800">{t.allStocked}</p>
            ) : (
              <div className="space-y-2">
                {card.products.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-[#1A241E]">
                        {getLocalizedName(p, lang)}
                      </p>
                      <p className="text-xs text-stone-600">
                        {t.alertBelow} {p.lowStockThreshold} {getLocalizedUnit(p.unit, lang)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-extrabold text-amber-900 tabular-nums">
                        {p.stock} {getLocalizedUnit(p.unit, lang)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 8. RESTOCK DRAFT */}
        {card.kind === 'restock_draft' && (
          <div className="space-y-3">
            {card.ambiguousMatches && card.ambiguousMatches.length > 1 ? (
              <div className="space-y-2">
                <p className="text-sm font-bold text-amber-900">{t.whichRestockItem}</p>
                {card.ambiguousMatches.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onConfirmRestock(p.name, card.quantity, p.unit, p.id)}
                    className="w-full flex items-center justify-between rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-3 font-bold text-[#1A241E]"
                  >
                    <span>{getLocalizedName(p, lang)}</span>
                    <span>
                      + {card.quantity} {getLocalizedUnit(p.unit, lang)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-[#FAF8F4] border border-stone-200 p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-stone-500">
                      {t.tomorrowsRestock}
                    </p>
                    <p className="text-lg font-extrabold text-[#1A241E]">
                      {card.matchedProduct
                        ? getLocalizedName(card.matchedProduct, lang)
                        : card.productName}
                    </p>
                  </div>
                  <p className="text-xl font-extrabold text-[#14532D]">
                    + {card.quantity} {getLocalizedUnit(card.unit, lang)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onConfirmRestock(
                      card.productName,
                      card.quantity,
                      card.unit,
                      card.matchedProduct?.id
                    )
                  }
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#14532D] py-3.5 text-base font-bold text-white active:scale-[0.98]"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  {t.confirmRestockEntry}
                </button>
              </>
            )}
          </div>
        )}

        {card.kind === 'inventory_restock_draft' && (
          <div className="space-y-3">
            {card.ambiguousMatches && card.ambiguousMatches.length > 1 ? (
              <div className="space-y-2">
                <p className="text-sm font-bold text-amber-900">{t.whichRestockItem}</p>
                {card.ambiguousMatches.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => onSelectInventoryRestockProduct(product)}
                    className="w-full flex items-center justify-between rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-3 font-bold text-[#1A241E]"
                  >
                    <span>{getLocalizedName(product, lang)}</span>
                    <span>{product.stock} {getLocalizedUnit(product.unit, lang)}</span>
                  </button>
                ))}
              </div>
            ) : !card.matchedProduct ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5">
                <p className="text-sm font-bold text-amber-900">
                  {t.couldNotFindStock} {card.productName}
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-[#FAF8F4] border border-stone-200 p-3.5 space-y-2">
                  <p className="text-lg font-extrabold text-[#1A241E]">
                    {getLocalizedName(card.matchedProduct, lang)}
                  </p>
                  {card.quantity === null ? (
                    <p className="text-sm font-semibold text-amber-900">{t.restockQuantityPrompt}</p>
                  ) : (
                    <>
                      <p className="text-sm text-stone-700">
                        {t.previousStock}: {card.matchedProduct.stock} {getLocalizedUnit(card.matchedProduct.unit, lang)}
                      </p>
                      <p className="text-sm text-stone-700">
                        {t.addedQuantity}: +{card.quantity} {getLocalizedUnit(card.matchedProduct.unit, lang)}
                      </p>
                      <p className="text-base font-extrabold text-[#14532D]">
                        {t.newTotalStock}: {Number((card.matchedProduct.stock + card.quantity).toFixed(2))} {getLocalizedUnit(card.matchedProduct.unit, lang)}
                      </p>
                    </>
                  )}
                </div>
                {card.quantity !== null && (
                  <button
                    type="button"
                    onClick={() => onConfirmInventoryRestock(card.matchedProduct!, card.quantity!)}
                    className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#14532D] py-3.5 text-base font-bold text-white active:scale-[0.98]"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    {t.confirmInventoryRestock}
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {card.kind === 'inventory_delete_draft' && (
          <div className="space-y-3">
            <p className="text-sm font-extrabold uppercase tracking-wide text-amber-900">
              {t.deleteProductTitle}
            </p>
            {card.ambiguousMatches && card.ambiguousMatches.length > 1 ? (
              <div className="space-y-2">
                <p className="text-sm font-bold text-amber-900">{t.whichDeleteItem}</p>
                {card.ambiguousMatches.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => onSelectInventoryDeleteProduct(product)}
                    className="w-full flex items-center justify-between rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-3 font-bold text-[#1A241E]"
                  >
                    <span>{getLocalizedName(product, lang)}</span>
                    <span>
                      {product.stock} {getLocalizedUnit(product.unit, lang)}
                    </span>
                  </button>
                ))}
              </div>
            ) : !card.matchedProduct ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5">
                <p className="text-sm font-bold text-amber-900">
                  {t.couldNotFindStock} {card.productName}
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-[#FAF8F4] border border-stone-200 p-3.5 space-y-2">
                  <p className="text-lg font-extrabold text-[#1A241E]">
                    {getLocalizedName(card.matchedProduct, lang)}
                  </p>
                  <p className="text-sm text-stone-700">
                    {t.currentStock}: {card.matchedProduct.stock}{' '}
                    {getLocalizedUnit(card.matchedProduct.unit, lang)}
                  </p>
                  <p className="text-sm text-amber-900">{t.deleteProductPrompt}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onConfirmInventoryDelete(card.matchedProduct!)}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-red-700 py-3.5 text-base font-bold text-white active:scale-[0.98]"
                >
                  <Trash2 className="w-5 h-5" />
                  {t.confirmDeleteProduct}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full rounded-2xl bg-stone-100 py-3 text-base font-bold text-stone-700"
                >
                  {TRANSLATIONS[lang].inventory.cancel}
                </button>
              </>
            )}
          </div>
        )}

        {card.kind === 'inventory_restock_applied' && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
            <p className="text-lg font-extrabold text-[#14532D]">
              {getLocalizedName(card.product, lang)}
            </p>
            <p className="text-sm text-stone-700">
              {t.previousStock}: {card.previousStock} {getLocalizedUnit(card.product.unit, lang)}
            </p>
            <p className="text-sm text-stone-700">
              {t.addedQuantity}: +{card.addedQuantity} {getLocalizedUnit(card.product.unit, lang)}
            </p>
            <p className="text-base font-extrabold text-[#14532D]">
              {t.newTotalStock}: {card.newTotalStock} {getLocalizedUnit(card.product.unit, lang)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
