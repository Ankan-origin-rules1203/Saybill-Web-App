import { useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  Store,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AppLang,
  AppTab,
  BillItem,
  Customer,
  Product,
  RestockItem,
  SpeechLanguageMode,
  SpeechRecognitionLocale,
  Transaction,
  UnitType,
} from './types/saybill';
import {
  speechOutputService,
  storageService,
} from './services/integrations';
import { parseVoiceCommand } from './services/voiceParser';
import { SpokenReply, speechReplies } from './utils/speechReplies';
import { NUMBER_WORDS, UNIT_SYNONYMS, normalizeMultilingualText } from './utils/multilingualDict';
import { calculateRestockedStock } from './utils/inventory';
import {
  deductBillStock,
  getBillStockIssues,
  roundStockQuantity,
} from './utils/stockValidation';
import { extractQuantityAndUnit, findMatchingProducts } from './utils/voiceParser';
import {
  TRANSLATIONS,
  getLocalizedName,
  getLocalizedUnit,
  langToLocale,
  localeToLang,
} from './i18n/translations';
import { VoiceCommandBar } from './components/VoiceCommandBar';
import { ActiveVoiceCard, VoiceResponseCard } from './components/VoiceResponseCard';
import { DashboardScreen } from './components/DashboardScreen';
import { UdhaarScreen } from './components/UdhaarScreen';
import { InventoryScreen } from './components/InventoryScreen';
import { ReceiptsScreen } from './components/ReceiptsScreen';
import {
  DukaanBandModal,
  GeminiSettingsModal,
  UpiDemoModal,
  WhatsAppDemoModal,
} from './components/DemoModals';
import { LanguageOnboardingModal } from './components/LanguageOnboardingModal';

export function App() {
  const initialData = useMemo(() => storageService.load(), []);
  const savedAppLang = useMemo(() => storageService.getSavedAppLang(), []);

  const [products, setProducts] = useState<Product[]>(initialData.products);
  const [customers, setCustomers] = useState<Customer[]>(initialData.customers);
  const [transactions, setTransactions] = useState<Transaction[]>(initialData.transactions);
  const [restockList, setRestockList] = useState<RestockItem[]>(initialData.restockList);
  const [languageMode, setLanguageMode] = useState<SpeechLanguageMode>(initialData.languageMode);
  const [recognitionLocale, setRecognitionLocale] = useState<SpeechRecognitionLocale>(
    savedAppLang ? langToLocale(savedAppLang) : initialData.recognitionLocale
  );
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => !savedAppLang);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(initialData.audioEnabled);

  const activeLang: AppLang = localeToLang(recognitionLocale);
  const t = TRANSLATIONS[activeLang];

  const handleSelectAppLang = (lang: AppLang) => {
    storageService.setSavedAppLang(lang);
    setRecognitionLocale(langToLocale(lang));
    setShowOnboarding(false);
  };

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [activeCard, setActiveCard] = useState<ActiveVoiceCard | null>(null);
  const [lastTranscript, setLastTranscript] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showDukaanBand, setShowDukaanBand] = useState<boolean>(false);
  const [hasGeminiKey, setHasGeminiKey] = useState<boolean>(() =>
    Boolean(storageService.getGeminiApiKey())
  );
  const [lastAiError, setLastAiError] = useState<string | null>(null);
  const [autoListenTrigger, setAutoListenTrigger] = useState<number>(0);
  const [undoSnapshot, setUndoSnapshot] = useState<{
    products: Product[];
    customers: Customer[];
    transactions: Transaction[];
    restockList: RestockItem[];
  } | null>(null);
  const [toastCanUndo, setToastCanUndo] = useState<boolean>(false);
  const toastTimerRef = useMemo(() => ({ current: 0 as ReturnType<typeof setTimeout> | number }), []);

  // Demo Modals state
  const [waModalData, setWaModalData] = useState<{ tx: Transaction; customer?: Customer } | null>(
    null
  );
  const [upiModalData, setUpiModalData] = useState<{
    amount: number;
    customerName: string;
    receiptNumber: string;
    tx?: Transaction;
  } | null>(null);

  // Persist state to localStorage on change
  useEffect(() => {
    storageService.save({
      products,
      customers,
      transactions,
      restockList,
      languageMode,
      recognitionLocale,
      audioEnabled,
    });
  }, [products, customers, transactions, restockList, languageMode, recognitionLocale, audioEnabled]);

  const showToast = (msg: string, withUndo = false) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current as ReturnType<typeof setTimeout>);
    setToast(msg);
    setToastCanUndo(withUndo);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      setToastCanUndo(false);
    }, withUndo ? 5000 : 2800);
  };

  const captureUndoSnapshot = () => {
    setUndoSnapshot({
      products: products.map((p) => ({ ...p })),
      customers: customers.map((c) => ({ ...c })),
      transactions: transactions.map((t) => ({ ...t })),
      restockList: restockList.map((r) => ({ ...r })),
    });
  };

  const handleUndoLastAction = () => {
    if (!undoSnapshot) {
      showToast(
        activeLang === 'hi'
          ? 'वापस लेने के लिए कुछ नहीं है'
          : activeLang === 'bn'
          ? 'ফিরিয়ে নেওয়ার মতো কিছু নেই'
          : 'Nothing to undo'
      );
      return;
    }
    setProducts(undoSnapshot.products);
    setCustomers(undoSnapshot.customers);
    setTransactions(undoSnapshot.transactions);
    setRestockList(undoSnapshot.restockList);
    setUndoSnapshot(null);
    setActiveCard(null);
    const undoneMsg =
      activeLang === 'hi'
        ? 'पिछला बदलाव वापस ले लिया गया'
        : activeLang === 'bn'
        ? 'শেষ কাজটি ফিরিয়ে নেওয়া হয়েছে'
        : 'Undid last action';
    showToast(undoneMsg, false);
    speak(undoneMsg, false, recognitionLocale);
  };

  const speak = (
    reply: SpokenReply | string,
    autoListenAfter = false,
    overrideLocale?: SpeechRecognitionLocale
  ) => {
    const text = typeof reply === 'string' ? reply : reply.text;
    const fallbackText = typeof reply === 'string' ? undefined : reply.fallbackText;
    speechOutputService.speak(
      text,
      overrideLocale ?? recognitionLocale,
      audioEnabled,
      autoListenAfter ? () => setAutoListenTrigger((n) => n + 1) : undefined,
      fallbackText
    );
  };

  const nextReceiptNumber = () => {
    const maxNum = transactions.reduce((max, t) => {
      const m = t.receiptNumber.match(/SB-(\d+)/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 1008);
    return `SB-${maxNum + 1}`;
  };

  // Compute conversational clarification hint for the sticky command bar
  const clarificationHint = useMemo(() => {
    if (!activeCard) return null;
    if (
      activeCard.kind === 'direct_udhaar_draft' ||
      activeCard.kind === 'repayment_draft' ||
      activeCard.kind === 'restock_draft' ||
      activeCard.kind === 'inventory_restock_draft' ||
      activeCard.kind === 'inventory_delete_draft'
    ) {
      if (activeCard.kind === 'inventory_restock_draft') {
        if (activeCard.ambiguousMatches?.length) return t.voiceCard.whichRestockItem;
        if (!activeCard.matchedProduct) return `${t.voiceCard.couldNotFindStock} ${activeCard.productName}`;
        if (activeCard.quantity === null) {
          return t.voiceBar.howManyPrompt
            .replace('{unit}', getLocalizedUnit(activeCard.matchedProduct.unit, activeLang))
            .replace('{name}', getLocalizedName(activeCard.matchedProduct, activeLang));
        }
      }
      if (activeCard.kind === 'inventory_delete_draft') {
        if (activeCard.ambiguousMatches?.length) return t.voiceCard.whichDeleteItem;
        if (!activeCard.matchedProduct) {
          return `${t.voiceCard.couldNotFindStock} ${activeCard.productName}`;
        }
      }
      return t.voiceBar.confirmHint;
    }
    if (activeCard.kind !== 'bill_draft') return null;
    const ambig = activeCard.items.find((i) => i.ambiguousMatches && i.ambiguousMatches.length > 1);
    if (ambig && ambig.ambiguousMatches) {
      return t.voiceBar.sayOptionPrompt
        .replace('{a}', getLocalizedName(ambig.ambiguousMatches[0], activeLang))
        .replace('{b}', getLocalizedName(ambig.ambiguousMatches[1], activeLang));
    }
    const missingQty = activeCard.items.find((i) => i.missingField === 'quantity' && i.product);
    if (missingQty && missingQty.product) {
      return t.voiceBar.howManyPrompt
        .replace('{unit}', getLocalizedUnit(missingQty.product.unit, activeLang))
        .replace('{name}', getLocalizedName(missingQty.product, activeLang));
    }
    const unknownItem = activeCard.items.find((i) => i.missingField === 'product');
    if (unknownItem) {
      return t.voiceBar.sayPriceUnitPrompt.replace(
        '{name}',
        unknownItem.unrecognizedName || ''
      );
    }
    return t.voiceBar.confirmHint;
  }, [activeCard, t, activeLang]);

  // Helper: speak & compute draft reply for a bill_draft card
  const buildSpokenForBillDraft = (
    draft: Extract<ActiveVoiceCard, { kind: 'bill_draft' }>,
    locale: SpeechRecognitionLocale
  ): SpokenReply => {
    const ambig = draft.items.find((i) => i.ambiguousMatches && i.ambiguousMatches.length > 1);
    if (ambig && ambig.ambiguousMatches) {
      return speechReplies.ambiguousProducts(ambig.ambiguousMatches, locale);
    }
    const stockRequests = draft.items.flatMap((item) =>
      item.product && item.quantity !== null
        ? [{ productId: item.product.id, productName: item.product.name, quantity: item.quantity }]
        : []
    );
    const stockIssue = getBillStockIssues(stockRequests, products)[0];
    if (stockIssue) {
      const lang = localeToLang(locale);
      const product =
        products.find((candidate) => candidate.id === stockIssue.productId) ??
        draft.items.find((item) => item.product?.id === stockIssue.productId)?.product;
      const localizedName = getLocalizedName(product, lang) || stockIssue.productName;
      const englishName = product?.name ?? stockIssue.productName;
      const remaining = String(stockIssue.availableStock);
      const unavailable = String(
        roundStockQuantity(stockIssue.requestedQty - stockIssue.availableStock)
      );
      const localizedUnit = product ? getLocalizedUnit(product.unit, lang) : '';
      const englishUnit = product?.unit ?? '';
      const renderStockMessage = (
        template: string,
        name: string,
        unit: string
      ) =>
        template
          .replace(/\{name\}/g, name)
          .replace(/\{remaining\}/g, remaining)
          .replace(/\{unit\}/g, unit)
          .replace(/\{unavailable\}/g, unavailable);

      if (stockIssue.availableStock === 0) {
        return {
          text: TRANSLATIONS[lang].voiceCard.noStockAvailable.replace('{name}', localizedName),
          fallbackText: TRANSLATIONS.en.voiceCard.noStockAvailable.replace('{name}', englishName),
        };
      }

      return {
        text: renderStockMessage(
          TRANSLATIONS[lang].voiceCard.stockShortageSpoken,
          localizedName,
          localizedUnit
        ),
        fallbackText: renderStockMessage(
          TRANSLATIONS.en.voiceCard.stockShortageSpoken,
          englishName,
          englishUnit
        ),
      };
    }
    const unknown = draft.items.find((i) => i.missingField === 'product');
    if (unknown) {
      return speechReplies.unrecognizedProduct(unknown.unrecognizedName || 'this item', locale);
    }
    const missingQty = draft.items.find((i) => i.missingField === 'quantity' && i.product);
    if (missingQty && missingQty.product) {
      return speechReplies.missingQuantity(missingQty.product, locale);
    }
    const total = draft.items.reduce(
      (s, i) => s + (i.product && i.quantity ? Math.round(i.quantity * i.product.price) : 0),
      0
    );
    const matchedCust = customers.find(
      (c) =>
        c.id === draft.matchedCustomerId ||
        c.name.toLowerCase() === draft.customerName.toLowerCase()
    );
    const displayCust = matchedCust
      ? getLocalizedName(matchedCust, localeToLang(locale))
      : draft.customerName;
    return speechReplies.billDraft(displayCust, total, draft.paymentMode, locale);
  };

  // Try resolving an open confirmation ("confirm"/"haan"/"হ্যাঁ"/"cancel") or amount correction ("no 400")
  const tryResolvePendingClarification = (
    rawText: string,
    activeLocale: SpeechRecognitionLocale
  ): boolean => {
    if (!activeCard) return false;

    const trimmedLower = rawText.trim().toLowerCase().replace(/[?!.,।]/g, '');
    const normalizedForReply = normalizeMultilingualText(rawText);

    const isConfirmVoice =
      /^(confirm|confirmed|yes|yeah|yep|ok|okay|save|done|haan|ha|han|ji|theek hai|thik hai|thik ache|sahi hai|karo|kar do|save kar do|karein|ho gaya|likh do|হ্যাঁ|হ্যা|হাঁ|ঠিক আছে|কনফার্ম|করে দাও|লিখে দাও|সেভ করো|সেভ|করো|ওকে|कन्फर्म|हाँ|हां|ठीक है|सही है|कर दो|लिख दो|ओके|सेव|करो)$/i.test(
        trimmedLower
      );
    const hasNegationOrCancel =
      /(?:^|\s)(?:no|not|nope|cancel|nahi|na|naa|mat karo|band karo|বাদ দাও|বাতিল|না|করো না|ক্যানসেল|ভুল|नहीं|मत करो|कैंसल|रद्द)(?=$|\s|[?!.,।])/i.test(
        rawText.trim()
      );
    const isCancelVoice =
      /^(cancel|no|not|nope|nahi|na|naa|mat karo|band karo|বাদ দাও|বাতিল|না|করো না|ক্যানসেল|ভুল|नहीं|मत करो|कैंसल|रद्द)$/i.test(
        trimmedLower
      );

    if (
      activeCard.kind === 'bill_draft' ||
      activeCard.kind === 'direct_udhaar_draft' ||
      activeCard.kind === 'repayment_draft' ||
      activeCard.kind === 'restock_draft' ||
      activeCard.kind === 'inventory_restock_draft' ||
      activeCard.kind === 'inventory_delete_draft'
    ) {
      // Check for amount correction like "no Rs 400", "नहीं 400", "না ৪০০" on repayment / direct_udhaar cards
      if (
        hasNegationOrCancel &&
        (activeCard.kind === 'repayment_draft' || activeCard.kind === 'direct_udhaar_draft')
      ) {
        const numMatch = normalizedForReply.match(/\b(\d+(?:\.\d+)?)\b/);
        if (numMatch) {
          const newAmount = parseFloat(numMatch[1]);
          if (newAmount > 0) {
            const displayCust = activeCard.customer
              ? getLocalizedName(activeCard.customer, localeToLang(activeLocale))
              : activeCard.customerName;
            if (activeCard.kind === 'repayment_draft') {
              const reply = speechReplies.repaymentDraft(
                displayCust,
                newAmount,
                activeCard.paymentMode,
                activeLocale
              );
              setActiveCard({
                ...activeCard,
                amount: newAmount,
                spokenReply: reply.text,
              });
              speak(reply, true, activeLocale);
              return true;
            }
            const reply = speechReplies.directUdhaarDraft(
              displayCust,
              newAmount,
              activeLocale
            );
            setActiveCard({
              ...activeCard,
              amount: newAmount,
              spokenReply: reply.text,
            });
            speak(reply, true, activeLocale);
            return true;
          }
        }
      }

      if (isCancelVoice) {
        speechOutputService.stop();
        setActiveCard(null);
        showToast('Cancelled');
        return true;
      }

      if (activeCard.kind === 'inventory_delete_draft') {
        if (isConfirmVoice) {
          if (activeCard.matchedProduct) {
            handleConfirmInventoryDelete(activeCard.matchedProduct);
          }
          return true;
        }

        if (activeCard.ambiguousMatches?.length) {
          const optionMatch = normalizedForReply.match(/^(?:option\s*)?([12])$/);
          const productMatches = findMatchingProducts(rawText, activeCard.ambiguousMatches);
          const selected =
            optionMatch && activeCard.ambiguousMatches[Number(optionMatch[1]) - 1]
              ? activeCard.ambiguousMatches[Number(optionMatch[1]) - 1]
              : productMatches.length === 1
              ? productMatches[0]
              : undefined;
          if (selected) {
            setActiveCard({
              ...activeCard,
              matchedProduct: selected,
              productName: selected.name,
              ambiguousMatches: undefined,
            });
          }
          return true;
        }

        const matches = findMatchingProducts(rawText, products);
        if (matches.length === 1) {
          setActiveCard({
            ...activeCard,
            matchedProduct: matches[0],
            productName: matches[0].name,
            ambiguousMatches: undefined,
          });
        } else if (matches.length > 1) {
          setActiveCard({ ...activeCard, ambiguousMatches: matches });
        }
        return true;
      }

      if (activeCard.kind === 'inventory_restock_draft') {
        if (isConfirmVoice) {
          if (activeCard.matchedProduct && activeCard.quantity !== null) {
            handleConfirmInventoryRestock(activeCard.matchedProduct, activeCard.quantity);
          }
          return true;
        }

        if (activeCard.ambiguousMatches?.length) {
          const optionMatch = normalizedForReply.match(/^(?:option\s*)?([12])$/);
          const selected =
            optionMatch && activeCard.ambiguousMatches[Number(optionMatch[1]) - 1]
              ? activeCard.ambiguousMatches[Number(optionMatch[1]) - 1]
              : activeCard.ambiguousMatches.find((product) =>
                  normalizeMultilingualText(product.name).includes(normalizedForReply)
                );
          if (selected) {
            setActiveCard({
              ...activeCard,
              matchedProduct: selected,
              productName: selected.name,
              ambiguousMatches: undefined,
              unit: selected.unit,
            });
          }
          return true;
        }

        if (!activeCard.matchedProduct) {
          const matches = findMatchingProducts(rawText, products);
          if (matches.length === 1) {
            setActiveCard({
              ...activeCard,
              matchedProduct: matches[0],
              productName: matches[0].name,
              unit: matches[0].unit,
              ambiguousMatches: undefined,
            });
          } else if (matches.length > 1) {
            setActiveCard({ ...activeCard, ambiguousMatches: matches });
          }
          return true;
        }

        if (activeCard.quantity === null) {
          const parsedQuantity = extractQuantityAndUnit(rawText);
          if (parsedQuantity.quantity !== null && parsedQuantity.quantity > 0) {
            setActiveCard({
              ...activeCard,
              quantity: parsedQuantity.quantity,
              unit: activeCard.matchedProduct.unit,
            });
          }
          return true;
        }
      }

      if (isConfirmVoice) {
        if (activeCard.kind === 'direct_udhaar_draft' && activeCard.amount > 0) {
          handleConfirmDirectUdhaar(
            activeCard.customerName,
            activeCard.amount,
            activeCard.note,
            activeCard.customer?.id,
            'mic'
          );
          return true;
        }
        if (activeCard.kind === 'repayment_draft' && activeCard.amount > 0) {
          handleLogRepayment(
            activeCard.customer?.id,
            activeCard.customerName,
            activeCard.amount,
            activeCard.paymentMode,
            'mic'
          );
          return true;
        }
        if (
          activeCard.kind === 'restock_draft' &&
          !(activeCard.ambiguousMatches && activeCard.ambiguousMatches.length > 1)
        ) {
          handleConfirmRestock(
            activeCard.productName,
            activeCard.quantity,
            activeCard.unit,
            activeCard.matchedProduct?.id
          );
          return true;
        }
        if (activeCard.kind === 'bill_draft') {
          const hasUnclear = activeCard.items.some(
            (i) =>
              i.missingField === 'quantity' ||
              i.missingField === 'product' ||
              (i.ambiguousMatches && i.ambiguousMatches.length > 1) ||
              !i.product
          );
          const stockRequests = activeCard.items.flatMap((item) =>
            item.product && item.quantity !== null
              ? [{ productId: item.product.id, productName: item.product.name, quantity: item.quantity }]
              : []
          );
          if (getBillStockIssues(stockRequests, products).length > 0) return true;
          if (
            !hasUnclear &&
            stockRequests.some((item) => item.quantity !== null && item.quantity > 0)
          ) {
            handleConfirmBill(activeCard);
            return true;
          }
        }
      }
    }

    if (activeCard.kind !== 'bill_draft') return false;

    const norm = normalizeMultilingualText(rawText);

    // 1. Resolve ambiguous item ("1", "2", "first", "second", or product name)
    const ambigIdx = activeCard.items.findIndex(
      (i) => i.ambiguousMatches && i.ambiguousMatches.length > 1
    );
    if (ambigIdx !== -1) {
      const ambigItem = activeCard.items[ambigIdx];
      const opts = ambigItem.ambiguousMatches!;
      let chosen: Product | undefined;

      if (/^(1|ek|one|first|option 1)$/i.test(norm)) chosen = opts[0];
      else if (/^(2|do|two|second|option 2)$/i.test(norm)) chosen = opts[1];
      else {
        chosen = opts.find((o) =>
          norm.split(/\s+/).some((w) => w.length >= 3 && o.name.toLowerCase().includes(w))
        );
      }

      if (chosen) {
        const nextItems = activeCard.items.map((it, idx) =>
          idx === ambigIdx
            ? {
                ...it,
                product: chosen,
                unit: chosen.unit,
                ambiguousMatches: undefined,
                missingField: it.quantity === null ? ('quantity' as const) : undefined,
              }
            : it
        );
        const updatedDraft = { ...activeCard, items: nextItems };
        const reply = buildSpokenForBillDraft(updatedDraft, activeLocale);
        updatedDraft.spokenReply = reply.text;
        setActiveCard(updatedDraft);
        speak(reply, true, activeLocale);
        return true;
      }
    }

    // 2. Resolve missing quantity ("2", "2 kg", "do kilo", "1 pao")
    const missingQtyIdx = activeCard.items.findIndex(
      (i) => i.missingField === 'quantity' && i.product
    );
    if (missingQtyIdx !== -1 && norm.split(/\s+/).length <= 4) {
      let qty: number | null = null;
      let multiplier = 1;
      for (const tok of norm.split(/\s+/)) {
        if (/^\d+(?:\.\d+)?$/.test(tok) && qty === null) qty = parseFloat(tok);
        else if (NUMBER_WORDS[tok] !== undefined && qty === null) qty = NUMBER_WORDS[tok];
        else if (UNIT_SYNONYMS[tok]) multiplier = UNIT_SYNONYMS[tok].multiplier;
      }
      if (qty !== null && qty > 0) {
        const finalQty = Number((qty * multiplier).toFixed(3));
        const nextItems = activeCard.items.map((it, idx) =>
          idx === missingQtyIdx
            ? { ...it, quantity: finalQty, missingField: undefined }
            : it
        );
        const updatedDraft = { ...activeCard, items: nextItems };
        const reply = buildSpokenForBillDraft(updatedDraft, activeLocale);
        updatedDraft.spokenReply = reply.text;
        setActiveCard(updatedDraft);
        speak(reply, true, activeLocale);
        return true;
      }
    }

    // 3. Resolve unrecognized product price ("20 rupees per packet", "50 per kg")
    const unknownIdx = activeCard.items.findIndex((i) => i.missingField === 'product');
    if (unknownIdx !== -1) {
      const priceMatch = norm.match(/\b(\d+(?:\.\d+)?)\b/);
      const unitMatch = norm.match(/\b(kg|kilo|kilogram|litre|liter|l|packet|pkt|pack)\b/);
      if (priceMatch && unitMatch) {
        const priceVal = parseFloat(priceMatch[1]);
        const unitVal: UnitType = UNIT_SYNONYMS[unitMatch[1]]?.unit ?? 'packet';
        const target = activeCard.items[unknownIdx];
        handleQuickAddProductToStore(
          target.tempId,
          target.unrecognizedName || 'New Item',
          priceVal,
          unitVal,
          unitVal === 'kg'
        );
        return true;
      }
    }

    return false;
  };

  const handleCommandSubmit = async (
    rawText: string,
    source: 'mic' | 'wispr_or_text' | 'quick_sample',
    confidence?: number,
    ignoreNoise = false
  ) => {
    if (rawText.trim()) {
      setLastTranscript(rawText.trim());
    }

    // Auto-detect Bengali or Devanagari script and sync active voice locale
    let effectiveLocale: SpeechRecognitionLocale = recognitionLocale;
    if (/[\u0980-\u09FF]/.test(rawText)) {
      effectiveLocale = 'bn-IN';
      if (recognitionLocale !== 'bn-IN') setRecognitionLocale('bn-IN');
    } else if (/[\u0900-\u097F]/.test(rawText)) {
      effectiveLocale = 'hi-IN';
      if (recognitionLocale !== 'hi-IN') setRecognitionLocale('hi-IN');
    }

    // Try resolving a pending confirmation or clarification answer first
    if (tryResolvePendingClarification(rawText, effectiveLocale)) {
      return;
    }

    setIsParsing(true);
    let parsed;
    try {
      const hybrid = await parseVoiceCommand(rawText, products, customers, {
        confidence,
        ignoreNoise,
      });
      parsed = hybrid.result;
      if (hybrid.error) {
        setLastAiError(hybrid.error);
        showToast(hybrid.error);
      } else if (hybrid.engine === 'gemini-flash') {
        setLastAiError(null);
      }
    } finally {
      setIsParsing(false);
    }

    switch (parsed.kind) {
      case 'low_confidence_noise': {
        const reply = speechReplies.shopNoise(effectiveLocale);
        setActiveCard({ kind: 'noise', rawText, spokenReply: reply.text });
        speak(reply, true, effectiveLocale);
        break;
      }

      case 'bill': {
        const draft: Extract<ActiveVoiceCard, { kind: 'bill_draft' }> = {
          kind: 'bill_draft',
          rawText: parsed.rawText,
          customerName: parsed.customerName,
          matchedCustomerId: parsed.matchedCustomerId,
          isNewCustomer: parsed.isNewCustomer,
          paymentMode: parsed.paymentMode,
          cashPaid: parsed.cashPaid,
          items: parsed.items,
          restockMentions: parsed.restockMentions,
          spokenReply: '',
          inputSource: source,
        };
        const reply = buildSpokenForBillDraft(draft, effectiveLocale);
        draft.spokenReply = reply.text;
        setActiveCard(draft);
        speak(reply, true, effectiveLocale);
        break;
      }

      case 'udhaar_query': {
        const displayCust = parsed.matchedCustomer
          ? getLocalizedName(parsed.matchedCustomer, localeToLang(effectiveLocale))
          : parsed.customerName;
        const reply = speechReplies.udhaarQuery(
          displayCust,
          parsed.matchedCustomer?.udhaarBalance ?? 0,
          Boolean(parsed.matchedCustomer),
          effectiveLocale
        );
        setActiveCard({
          kind: 'udhaar_query',
          customerName: parsed.customerName,
          customer: parsed.matchedCustomer,
          spokenReply: reply.text,
        });
        speak(reply, false, effectiveLocale);
        break;
      }

      case 'repayment': {
        const amount = parsed.amount ?? 0;
        const cName = parsed.matchedCustomer?.name ?? parsed.customerName;
        const displayCust = parsed.matchedCustomer
          ? getLocalizedName(parsed.matchedCustomer, localeToLang(effectiveLocale))
          : cName;
        const reply = speechReplies.repaymentDraft(displayCust, amount, parsed.paymentMode, effectiveLocale);
        setActiveCard({
          kind: 'repayment_draft',
          customerName: cName,
          customer: parsed.matchedCustomer,
          amount,
          paymentMode: parsed.paymentMode,
          spokenReply: reply.text,
          inputSource: source,
        });
        speak(reply, true, effectiveLocale);
        break;
      }

      case 'direct_udhaar': {
        const cName = parsed.matchedCustomer?.name ?? parsed.customerName;
        const displayCust = parsed.matchedCustomer
          ? getLocalizedName(parsed.matchedCustomer, localeToLang(effectiveLocale))
          : cName;
        const reply = speechReplies.directUdhaarDraft(displayCust, parsed.amount, effectiveLocale);
        setActiveCard({
          kind: 'direct_udhaar_draft',
          rawText: parsed.rawText,
          customerName: cName,
          customer: parsed.matchedCustomer,
          isNewCustomer: parsed.isNewCustomer,
          amount: parsed.amount,
          note: parsed.note,
          spokenReply: reply.text,
          inputSource: source,
        });
        speak(reply, true, effectiveLocale);
        break;
      }

      case 'low_stock_query': {
        const lowStockProducts = products.filter((p) => p.stock <= p.lowStockThreshold);
        const reply = speechReplies.lowStockList(lowStockProducts, effectiveLocale);
        setActiveCard({
          kind: 'low_stock_query',
          products: lowStockProducts,
          spokenReply: reply.text,
        });
        speak(reply, false, effectiveLocale);
        break;
      }

      case 'undo': {
        handleUndoLastAction();
        break;
      }

      case 'stock_query': {
        let reply: SpokenReply = {
          text: `Could not find ${parsed.queryTerm} in store inventory.`,
          fallbackText: `Could not find ${parsed.queryTerm} in store inventory.`,
        };
        if (parsed.matchedProduct) {
          reply = speechReplies.stockQuery(parsed.matchedProduct, effectiveLocale);
        } else if (parsed.ambiguousMatches && parsed.ambiguousMatches.length > 1) {
          reply = speechReplies.ambiguousProducts(parsed.ambiguousMatches, effectiveLocale);
        }
        setActiveCard({
          kind: 'stock_query',
          queryTerm: parsed.queryTerm,
          product: parsed.matchedProduct,
          ambiguousMatches: parsed.ambiguousMatches,
          spokenReply: reply.text,
        });
        speak(reply, false, effectiveLocale);
        break;
      }

      case 'restock_add': {
        const qty = parsed.quantity ?? 5;
        const reply =
          parsed.ambiguousMatches && parsed.ambiguousMatches.length > 1
            ? speechReplies.ambiguousProducts(parsed.ambiguousMatches, effectiveLocale)
            : speechReplies.restockDraft(qty, parsed.unit, parsed.productName, effectiveLocale);
        setActiveCard({
          kind: 'restock_draft',
          productName: parsed.productName,
          matchedProduct: parsed.matchedProduct,
          ambiguousMatches: parsed.ambiguousMatches,
          quantity: qty,
          unit: parsed.unit,
          spokenReply: reply.text,
        });
        speak(reply, true, effectiveLocale);
        break;
      }

      case 'inventory_restock': {
        const reply: SpokenReply = parsed.ambiguousMatches?.length
          ? speechReplies.ambiguousProducts(parsed.ambiguousMatches, effectiveLocale)
          : {
              text: parsed.matchedProduct
                ? parsed.quantity === null
                  ? `How much ${parsed.matchedProduct.unit} stock should I add for ${parsed.matchedProduct.name}?`
                  : `Current stock of ${parsed.matchedProduct.name} is ${parsed.matchedProduct.stock} ${parsed.matchedProduct.unit}. Add ${parsed.quantity} ${parsed.matchedProduct.unit}?`
                : `Which inventory product did you mean by ${parsed.productName}?`,
              fallbackText: `Please confirm the product and quantity for ${parsed.productName}.`,
            };
        setActiveCard({
          kind: 'inventory_restock_draft',
          productName: parsed.productName,
          matchedProduct: parsed.matchedProduct,
          ambiguousMatches: parsed.ambiguousMatches,
          quantity: parsed.quantity,
          unit: parsed.unit,
          spokenReply: reply.text,
        });
        speak(reply, true, effectiveLocale);
        break;
      }
      case 'inventory_delete': {
        const reply: SpokenReply = parsed.ambiguousMatches?.length
          ? speechReplies.ambiguousProducts(parsed.ambiguousMatches, effectiveLocale)
          : parsed.matchedProduct
          ? {
              text: `${getLocalizedName(parsed.matchedProduct, localeToLang(effectiveLocale))}. ${
                t.voiceCard.currentStock
              }: ${parsed.matchedProduct.stock} ${getLocalizedUnit(
                parsed.matchedProduct.unit,
                localeToLang(effectiveLocale)
              )}. ${t.voiceCard.deleteProductPrompt}`,
              fallbackText: t.voiceCard.deleteProductPrompt,
            }
          : {
              text: `${t.voiceCard.couldNotFindStock} ${parsed.productName}`,
              fallbackText: `${t.voiceCard.couldNotFindStock} ${parsed.productName}`,
            };
        setActiveCard({
          kind: 'inventory_delete_draft',
          productName: parsed.productName,
          matchedProduct: parsed.matchedProduct,
          ambiguousMatches: parsed.ambiguousMatches,
          spokenReply: reply.text,
        });
        speak(reply, true, effectiveLocale);
        break;
      }
      case 'unknown': {
        const reply = `Sorry, I didn't catch that. ${parsed.hint}`;
        setActiveCard({
          kind: 'unknown',
          rawText: parsed.rawText,
          hint: parsed.hint,
          spokenReply: reply,
        });
        speak(reply, false, effectiveLocale);
        break;
      }
    }
  };

  const handleUpdateDraftBill = (
    updated: Extract<ActiveVoiceCard, { kind: 'bill_draft' }>,
    announce = false
  ) => {
    const reply = buildSpokenForBillDraft(updated, recognitionLocale);
    setActiveCard({ ...updated, spokenReply: reply.text });
    if (announce) speak(reply, true);
  };

  const handleQuickAddProductToStore = (
    tempItemId: string,
    name: string,
    price: number,
    unit: UnitType,
    isLoose: boolean
  ) => {
    const newProduct: Product = {
      id: `p-${Date.now()}`,
      name,
      hindiName: name,
      category: isLoose ? 'Loose Staples' : 'Biscuits & Snacks',
      unit,
      price,
      stock: 20,
      lowStockThreshold: 5,
      isLoose,
      aliases: [name.toLowerCase()],
    };
    setProducts((prev) => [...prev, newProduct]);
    showToast(`Added ${name} (₹${price}/${unit}) to store`);

    if (activeCard && activeCard.kind === 'bill_draft') {
      const nextItems = activeCard.items.map((it) =>
        it.tempId === tempItemId
          ? {
              ...it,
              product: newProduct,
              unit: newProduct.unit,
              missingField: it.quantity === null ? ('quantity' as const) : undefined,
              unrecognizedName: undefined,
            }
          : it
      );
      const updatedDraft = { ...activeCard, items: nextItems };
      const reply = buildSpokenForBillDraft(updatedDraft, recognitionLocale);
      updatedDraft.spokenReply = reply.text;
      setActiveCard(updatedDraft);
      speak(reply, true);
    }
  };

  const upsertRestockItem = (
    productName: string,
    quantityToOrder: number,
    unit: UnitType,
    reason: RestockItem['reason'],
    productId?: string
  ) => {
    setRestockList((prev) => {
      const existing = prev.find(
        (r) =>
          !r.ordered &&
          ((productId && r.productId === productId) ||
            r.productName.toLowerCase() === productName.toLowerCase())
      );
      if (existing) {
        return prev.map((r) =>
          r.id === existing.id
            ? { ...r, quantityToOrder: r.quantityToOrder + quantityToOrder, reason }
            : r
        );
      }
      return [
        {
          id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          productId,
          productName,
          quantityToOrder,
          unit,
          reason,
          addedAt: new Date().toISOString(),
          ordered: false,
        },
        ...prev,
      ];
    });
  };

  const handleConfirmBill = (draft: Extract<ActiveVoiceCard, { kind: 'bill_draft' }>) => {
    const stockRequests = draft.items.flatMap((item) =>
      item.product && item.quantity !== null
        ? [{ productId: item.product.id, productName: item.product.name, quantity: item.quantity }]
        : []
    );
    const stockIssues = getBillStockIssues(stockRequests, products);
    if (stockIssues.length > 0) {
      const issue = stockIssues[0];
      const product = products.find((candidate) => candidate.id === issue.productId);
      const productName = getLocalizedName(product, activeLang) || issue.productName;
      showToast(
        issue.isOutOfStock
          ? t.voiceCard.noStockAvailable.replace('{name}', productName)
          : t.voiceCard.stockShortageBreakdown
              .replace('{remaining}', String(issue.availableStock))
              .replace(/\{unit\}/g, product ? getLocalizedUnit(product.unit, activeLang) : '')
              .replace(
                '{unavailable}',
                String(roundStockQuantity(issue.requestedQty - issue.availableStock))
              )
      );
      return;
    }
    if (!stockRequests.some((item) => item.quantity !== null && item.quantity > 0)) return;

    captureUndoSnapshot();
    const billItems: BillItem[] = draft.items
      .filter((i) => i.product && i.quantity !== null && i.quantity > 0)
      .map((i) => ({
        productId: i.product!.id,
        productName: i.product!.name,
        hindiName: i.product!.hindiName,
        quantity: i.quantity!,
        displayQuantity: i.displayQuantity,
        unit: i.product!.unit,
        unitPrice: i.product!.price,
        lineTotal: Math.round(i.quantity! * i.product!.price),
      }));

    const totalAmount = billItems.reduce((sum, i) => sum + i.lineTotal, 0);
    const cashPaid =
      draft.cashPaid && draft.cashPaid > 0 && draft.paymentMode === 'udhaar'
        ? Math.min(draft.cashPaid, totalAmount)
        : 0;
    const udhaarDelta =
      draft.paymentMode === 'udhaar' ? Math.max(0, totalAmount - cashPaid) : 0;

    // 1. Update or auto-create customer profile
    let targetCustomer = customers.find(
      (c) =>
        c.id === draft.matchedCustomerId ||
        c.name.toLowerCase() === draft.customerName.toLowerCase()
    );
    let previousUdhaar: number | undefined;
    let updatedUdhaar: number | undefined;

    if (draft.customerName !== 'Walk-in Customer') {
      if (!targetCustomer) {
        const created: Customer = {
          id: `c-${Date.now()}`,
          name: draft.customerName,
          phone: 'Added via Voice',
          udhaarBalance: udhaarDelta,
          lastActivityAt: new Date().toISOString(),
        };
        previousUdhaar = 0;
        updatedUdhaar = created.udhaarBalance;
        targetCustomer = created;
        setCustomers((prev) => [created, ...prev]);
      } else {
        previousUdhaar = targetCustomer.udhaarBalance;
        updatedUdhaar =
          draft.paymentMode === 'udhaar'
            ? targetCustomer.udhaarBalance + udhaarDelta
            : targetCustomer.udhaarBalance;
        const targetId = targetCustomer.id;
        setCustomers((prev) =>
          prev.map((c) =>
            c.id === targetId
              ? {
                  ...c,
                  udhaarBalance: updatedUdhaar!,
                  lastActivityAt: new Date().toISOString(),
                }
              : c
          )
        );
      }
    }

    // 2. Deduct stock & auto-add low-stock alerts
    const updatedProducts = deductBillStock(products, billItems);
    setProducts(updatedProducts);

    // Auto restock check for newly low-stock products
    updatedProducts.forEach((p) => {
      if (p.stock <= p.lowStockThreshold) {
        const alreadyListed = restockList.some((r) => !r.ordered && r.productId === p.id);
        if (!alreadyListed) {
          upsertRestockItem(
            p.name,
            Math.max(5, p.lowStockThreshold * 2),
            p.unit,
            'low_stock',
            p.id
          );
        }
      }
    });

    // 3. Add explicit voice restock mentions (e.g., "note mustard oil is running low")
    draft.restockMentions.forEach((mention) => {
      const matched = updatedProducts.find(
        (p) => p.name.toLowerCase() === mention.toLowerCase()
      );
      upsertRestockItem(
        matched ? matched.name : mention,
        matched ? Math.max(5, matched.lowStockThreshold * 2) : 5,
        matched ? matched.unit : 'litre',
        'voice_note',
        matched?.id
      );
    });

    // 4. Create saved transaction receipt
    const tx: Transaction = {
      id: `t-${Date.now()}`,
      receiptNumber: nextReceiptNumber(),
      type: 'sale',
      customerId: targetCustomer?.id,
      customerName: targetCustomer?.name ?? draft.customerName,
      paymentMode: draft.paymentMode,
      items: billItems,
      totalAmount,
      cashPaid: cashPaid > 0 ? cashPaid : undefined,
      udhaarAdded: draft.paymentMode === 'udhaar' ? udhaarDelta : undefined,
      previousUdhaar,
      updatedUdhaar: draft.paymentMode === 'udhaar' ? updatedUdhaar : undefined,
      restockNotes: draft.restockMentions,
      createdAt: new Date().toISOString(),
      inputSource: draft.inputSource,
      rawUtterance: draft.rawText,
    };

    setTransactions((prev) => [tx, ...prev]);
    const displayCust = targetCustomer
      ? getLocalizedName(targetCustomer, activeLang)
      : tx.customerName;
    const confirmedReply = speechReplies.billConfirmed(
      displayCust,
      tx.totalAmount,
      tx.paymentMode,
      recognitionLocale
    );
    setActiveCard({
      kind: 'bill_saved',
      transaction: tx,
      spokenReply: confirmedReply.text,
    });
    speak(confirmedReply);
    showToast(`Saved ${tx.receiptNumber} (₹${tx.totalAmount})`, true);
  };

  const handleLogRepayment = (
    customerId: string | undefined,
    customerName: string,
    amount: number,
    mode: 'cash' | 'upi',
    inputSource: Transaction['inputSource'] = 'manual'
  ) => {
    let target = customers.find(
      (c) =>
        (customerId && c.id === customerId) ||
        c.name.toLowerCase() === customerName.toLowerCase()
    );

    if (!target) {
      showToast(`No customer "${customerName}" found`);
      return;
    }

    const prevBal = target.udhaarBalance;
    const nextBal = Math.max(0, prevBal - amount);
    const overpayment = Math.max(0, amount - prevBal);

    setCustomers((prev) =>
      prev.map((c) =>
        c.id === target!.id
          ? { ...c, udhaarBalance: nextBal, lastActivityAt: new Date().toISOString() }
          : c
      )
    );

    const tx: Transaction = {
      id: `t-${Date.now()}`,
      receiptNumber: nextReceiptNumber(),
      type: 'repayment',
      customerId: target.id,
      customerName: target.name,
      paymentMode: mode,
      items: [],
      totalAmount: amount,
      previousUdhaar: prevBal,
      updatedUdhaar: nextBal,
      overpayment: overpayment > 0 ? overpayment : undefined,
      createdAt: new Date().toISOString(),
      inputSource,
    };

    setTransactions((prev) => [tx, ...prev]);
    const reply = speechReplies.repaymentConfirmed(
      getLocalizedName(target, activeLang),
      amount,
      nextBal,
      recognitionLocale,
      overpayment
    );
    speak(reply);
    setActiveCard({
      kind: 'bill_saved',
      transaction: tx,
      spokenReply: reply.text,
    });
    const overpayToast =
      overpayment > 0
        ? ` • ${t.udhaar.changeAdvance}: ₹${overpayment}`
        : '';
    showToast(`Logged ₹${amount} repayment for ${getLocalizedName(target, activeLang)}${overpayToast}`, true);
  };

  const handleConfirmDirectUdhaar = (
    customerName: string,
    amount: number,
    note: string,
    customerId?: string,
    inputSource: Transaction['inputSource'] = 'mic'
  ) => {
    captureUndoSnapshot();
    let target = customers.find(
      (c) =>
        (customerId && c.id === customerId) ||
        c.name.toLowerCase() === customerName.toLowerCase()
    );

    let prevBal = 0;
    let nextBal = amount;

    if (!target) {
      target = {
        id: `c-${Date.now()}`,
        name: customerName,
        phone: 'Added via Voice',
        udhaarBalance: amount,
        lastActivityAt: new Date().toISOString(),
      };
      setCustomers((prev) => [target!, ...prev]);
    } else {
      prevBal = target.udhaarBalance;
      nextBal = prevBal + amount;
      const tId = target.id;
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === tId
            ? { ...c, udhaarBalance: nextBal, lastActivityAt: new Date().toISOString() }
            : c
        )
      );
    }

    const tx: Transaction = {
      id: `t-${Date.now()}`,
      receiptNumber: nextReceiptNumber(),
      type: 'sale',
      customerId: target.id,
      customerName: target.name,
      paymentMode: 'udhaar',
      items: [
        {
          productId: 'direct-udhaar',
          productName: note || 'Direct Udhaar Entry',
          hindiName: 'Sidha Udhaar Khata',
          quantity: 1,
          unit: 'packet',
          unitPrice: amount,
          lineTotal: amount,
        },
      ],
      totalAmount: amount,
      previousUdhaar: prevBal,
      updatedUdhaar: nextBal,
      createdAt: new Date().toISOString(),
      inputSource,
    };

    setTransactions((prev) => [tx, ...prev]);
    const reply = speechReplies.directUdhaarConfirmed(
      getLocalizedName(target, activeLang),
      amount,
      nextBal,
      recognitionLocale
    );
    speak(reply);
    setActiveCard({
      kind: 'bill_saved',
      transaction: tx,
      spokenReply: reply.text,
    });
    showToast(`Added ₹${amount} udhaar to ${target.name}`, true);
  };

  const handleConfirmRestock = (
    productName: string,
    quantity: number,
    unit: UnitType,
    productId?: string
  ) => {
    upsertRestockItem(productName, quantity, unit, 'voice_note', productId);
    const reply = speechReplies.restockAdded(quantity, unit, productName, recognitionLocale);
    speak(reply);
    setActiveCard(null);
    showToast(`Added ${quantity} ${unit} ${productName} to Restock List`);
  };

  const persistInventoryChanges = (nextProducts: Product[], nextRestockList = restockList) => {
    setProducts(nextProducts);
    storageService.save({
      products: nextProducts,
      customers,
      transactions,
      restockList: nextRestockList,
      languageMode,
      recognitionLocale,
      audioEnabled,
    });
  };

  const handleConfirmInventoryDelete = (product: Product) => {
    const currentProduct = products.find((item) => item.id === product.id);
    if (!currentProduct) {
      setActiveCard(null);
      showToast('Could not remove product: it is no longer in inventory');
      return;
    }

    captureUndoSnapshot();
    const productNames = new Set(
      [
        currentProduct.name,
        currentProduct.hindiName,
        ...Object.values(currentProduct.displayName ?? {}),
        ...currentProduct.aliases,
      ].map(normalizeMultilingualText)
    );
    const nextProducts = products.filter((item) => item.id !== currentProduct.id);
    const nextRestockList = restockList.filter(
      (item) =>
        item.productId !== currentProduct.id &&
        !productNames.has(normalizeMultilingualText(item.productName))
    );

    setRestockList(nextRestockList);
    persistInventoryChanges(nextProducts, nextRestockList);
    setActiveCard(null);
    showToast(`Removed ${currentProduct.name} from inventory and restock list`, true);
  };

  const handleConfirmInventoryRestock = (product: Product, quantity: number) => {
    const currentProduct = products.find((item) => item.id === product.id);
    if (!currentProduct || !Number.isFinite(quantity) || quantity <= 0) {
      showToast('Could not apply restock: product or quantity is invalid');
      return;
    }

    const previousStock = currentProduct.stock;
    const newTotalStock = calculateRestockedStock(previousStock, quantity);
    const updatedProduct = { ...currentProduct, stock: newTotalStock };
    const nextProducts = products.map((item) =>
      item.id === currentProduct.id ? updatedProduct : item
    );
    const spokenReply = `${currentProduct.name}: ${previousStock} + ${quantity} = ${newTotalStock} ${currentProduct.unit}.`;

    persistInventoryChanges(nextProducts);
    setActiveCard({
      kind: 'inventory_restock_applied',
      product: updatedProduct,
      previousStock,
      addedQuantity: quantity,
      newTotalStock,
      spokenReply,
    });
    speak(spokenReply);
    showToast(`${currentProduct.name}: ${previousStock} + ${quantity} = ${newTotalStock} ${currentProduct.unit}`);
  };

  const handleResetDemo = () => {
    const fresh = storageService.reset();
    storageService.clearSavedAppLang();
    setProducts(fresh.products);
    setCustomers(fresh.customers);
    setTransactions(fresh.transactions);
    setRestockList(fresh.restockList);
    setLanguageMode(fresh.languageMode);
    setRecognitionLocale(fresh.recognitionLocale);
    setActiveCard(null);
    setLastTranscript('');
    setShowOnboarding(true);
    showToast('Reset to initial Kirana demo data');
  };

  const pendingRestockCount = restockList.filter((r) => !r.ordered).length;

  return (
    <div className="min-h-[100dvh] bg-[#ECE6DA] flex items-center justify-center md:py-4">
      {/* Mobile-first Kirana App Shell locked to viewport height */}
      <div className="relative flex flex-col w-full max-w-[480px] h-[100dvh] md:h-[92vh] bg-[#F6F2EA] shadow-2xl border-x md:border border-[#DFD7C8] md:rounded-3xl overflow-hidden">
        {/* Top App Bar */}
        <header className="shrink-0 z-30 bg-[#F6F2EA]/95 backdrop-blur-md border-b border-[#E6DFD1] px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#14532D] text-white shadow-sm">
              <Store className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold tracking-tight text-[#14532D] leading-none">
                SayBill
              </h1>
              <p className="text-xs font-semibold text-stone-500 truncate mt-0.5">
                {t.header.storeTagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Mute/Unmute Audio Feedback */}
            <button
              type="button"
              onClick={() => {
                if (audioEnabled) speechOutputService.stop();
                setAudioEnabled((a) => !a);
              }}
              aria-label={audioEnabled ? 'Mute voice replies' : 'Enable voice replies'}
              className={`rounded-xl border p-2 ${
                audioEnabled
                  ? 'border-[#CFE0D2] bg-white text-[#14532D]'
                  : 'border-stone-300 bg-stone-100 text-stone-400'
              }`}
            >
              {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Compact AI Status Dot */}
            <span
              title={
                hasGeminiKey
                  ? 'AI Parser: Connected (Gemini 2.5 Flash)'
                  : 'AI Parser: Offline (Local Fallback)'
              }
              className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-extrabold ${
                hasGeminiKey
                  ? 'border-[#15803D] bg-emerald-50 text-[#14532D]'
                  : 'border-stone-200 bg-white text-stone-600'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  hasGeminiKey ? 'bg-emerald-600' : 'bg-stone-400'
                }`}
              />
              <span>{hasGeminiKey ? t.header.aiConnected : t.header.localMode}</span>
            </span>

            {/* Single Settings Button showing active language */}
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              aria-label="Settings & Language"
              className="inline-flex items-center gap-1 rounded-xl border border-[#CFE0D2] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#14532D] hover:bg-emerald-50 active:scale-95"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>
                {activeLang === 'hi' ? 'हिन्दी' : activeLang === 'bn' ? 'বাংলা' : 'EN'}
              </span>
            </button>
          </div>
        </header>

        {/* Toast Notification with 1-Tap Undo */}
        {toast && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 max-w-[92%] rounded-2xl bg-[#14532D] px-4 py-2 text-xs font-bold text-white shadow-lg flex items-center gap-2.5">
            <span>{toast}</span>
            {toastCanUndo && undoSnapshot && (
              <button
                type="button"
                onClick={handleUndoLastAction}
                className="rounded-xl bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#14532D] active:scale-95 shrink-0"
              >
                {t.header.undo}
              </button>
            )}
          </div>
        )}

        {/* Middle Scrollable Screen Area + Overlay Bottom Sheet */}
        <div className="relative flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto px-3.5 py-3.5">
          {activeTab === 'dashboard' && (
            <DashboardScreen
              lang={activeLang}
              products={products}
              customers={customers}
              transactions={transactions}
              restockList={restockList}
              onNavigateTab={setActiveTab}
              onRunSampleCommand={(text) => handleCommandSubmit(text, 'quick_sample', 0.95)}
              onOpenDukaanBand={() => setShowDukaanBand(true)}
              onInspectTransaction={(tx) =>
                setActiveCard({
                  kind: 'bill_saved',
                  transaction: tx,
                  spokenReply: `Receipt ${tx.receiptNumber} for ${tx.customerName} — ₹${tx.totalAmount}`,
                })
              }
            />
          )}

          {activeTab === 'udhaar' && (
            <UdhaarScreen
              lang={activeLang}
              customers={customers}
              transactions={transactions}
              onLogRepayment={(custId, amt, mode) => {
                const c = customers.find((x) => x.id === custId);
                handleLogRepayment(custId, c?.name ?? 'Customer', amt, mode, 'manual');
              }}
              onAddCustomer={(name, phone) => {
                const newC: Customer = {
                  id: `c-${Date.now()}`,
                  name,
                  phone,
                  udhaarBalance: 0,
                  lastActivityAt: new Date().toISOString(),
                };
                setCustomers((prev) => [newC, ...prev]);
                showToast(`Created Udhaar account for ${name}`);
              }}
              onOpenWhatsApp={(tx, customer) => setWaModalData({ tx, customer })}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryScreen
              lang={activeLang}
              products={products}
              restockList={restockList}
              onAddProduct={(prod) => {
                setProducts((prev) => [{ ...prod, id: `p-${Date.now()}` }, ...prev]);
                showToast(`Added ${prod.name} to store`);
              }}
              onUpdateProduct={(updated) => {
                setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
                showToast(`Updated ${updated.name}`);
              }}
              onDeleteProduct={(product) => {
                setActiveCard({
                  kind: 'inventory_delete_draft',
                  productName: product.name,
                  matchedProduct: product,
                  spokenReply: t.voiceCard.deleteProductPrompt,
                });
              }}
              onAdjustStock={(productId, delta) => {
                setProducts((prev) =>
                  prev.map((p) =>
                    p.id === productId
                      ? { ...p, stock: Math.max(0, Number((p.stock + delta).toFixed(2))) }
                      : p
                  )
                );
              }}
              onAddToRestock={(name, qty, unit, prodId) => {
                upsertRestockItem(name, qty, unit, 'manual', prodId);
                showToast(`Added ${name} to Restock List`);
              }}
              onMarkRestocked={(restockId) => {
                const target = restockList.find((r) => r.id === restockId);
                const currentProduct = target?.productId
                  ? products.find((p) => p.id === target.productId)
                  : undefined;
                let nextProducts = products;
                if (target && currentProduct) {
                  const previousStock = currentProduct.stock;
                  const newTotalStock = calculateRestockedStock(
                    previousStock,
                    target.quantityToOrder
                  );
                  const updatedProduct = { ...currentProduct, stock: newTotalStock };
                  nextProducts = products.map((p) =>
                    p.id === updatedProduct.id ? updatedProduct : p
                  );
                  setActiveCard({
                    kind: 'inventory_restock_applied',
                    product: updatedProduct,
                    previousStock,
                    addedQuantity: target.quantityToOrder,
                    newTotalStock,
                    spokenReply: `${currentProduct.name}: ${previousStock} + ${target.quantityToOrder} = ${newTotalStock} ${currentProduct.unit}.`,
                  });
                }
                const nextRestockList = restockList.map((r) =>
                  r.id === restockId ? { ...r, ordered: true } : r
                );
                setRestockList(nextRestockList);
                persistInventoryChanges(nextProducts, nextRestockList);
                showToast('Stock replenished & restock entry cleared');
              }}
              onRemoveRestock={(restockId) => {
                setRestockList((prev) => prev.filter((r) => r.id !== restockId));
              }}
            />
          )}

          {activeTab === 'receipts' && (
            <ReceiptsScreen
              lang={activeLang}
              products={products}
              transactions={transactions}
              customers={customers}
              onOpenWhatsApp={(tx, customer) => setWaModalData({ tx, customer })}
              onOpenUpi={(tx) =>
                setUpiModalData({
                  amount: tx.totalAmount,
                  customerName: tx.customerName,
                  receiptNumber: tx.receiptNumber,
                  tx,
                })
              }
            />
          )}
          </main>

          {/* Overlay Bottom Sheet for Voice Confirmation / Clarification Cards */}
          {activeCard && (
            <div
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  speechOutputService.stop();
                  setActiveCard(null);
                }
              }}
              className="absolute inset-0 z-30 bg-black/35 backdrop-blur-[1px] flex flex-col justify-end p-2.5"
            >
              <VoiceResponseCard
                key={
                  activeCard.kind === 'direct_udhaar_draft'
                    ? `du-${activeCard.rawText}`
                    : activeCard.kind
                }
                lang={activeLang}
                card={activeCard}
                customers={customers}
                products={products}
                onClose={() => {
                  speechOutputService.stop();
                  setActiveCard(null);
                }}
                onReplayAudio={(text) => speak(text)}
                onUpdateDraftBill={handleUpdateDraftBill}
                onConfirmBill={handleConfirmBill}
                onQuickAddProduct={handleQuickAddProductToStore}
                onConfirmRepayment={(cName, amt, mode, cId) =>
                  handleLogRepayment(cId, cName, amt, mode, 'mic')
                }
                onConfirmDirectUdhaar={(cName, amt, note, cId) =>
                  handleConfirmDirectUdhaar(cName, amt, note, cId, 'mic')
                }
                onForceUseTranscript={(raw) => handleCommandSubmit(raw, 'mic', 1, true)}
                onConfirmRestock={handleConfirmRestock}
                onConfirmInventoryRestock={handleConfirmInventoryRestock}
                onConfirmInventoryDelete={handleConfirmInventoryDelete}
                onSelectInventoryDeleteProduct={(product) => {
                  if (activeCard?.kind !== 'inventory_delete_draft') return;
                  setActiveCard({
                    ...activeCard,
                    matchedProduct: product,
                    productName: product.name,
                    ambiguousMatches: undefined,
                  });
                }}
                onSelectInventoryRestockProduct={(product) => {
                  if (activeCard?.kind !== 'inventory_restock_draft') return;
                  setActiveCard({
                    ...activeCard,
                    matchedProduct: product,
                    productName: product.name,
                    ambiguousMatches: undefined,
                    unit: product.unit,
                  });
                }}
                onSelectStockProduct={(prod) => {
                  const reply = speechReplies.stockQuery(prod, recognitionLocale);
                  setActiveCard({
                    kind: 'stock_query',
                    queryTerm: prod.name,
                    product: prod,
                    spokenReply: reply.text,
                  });
                  speak(reply);
                }}
                onOpenWhatsApp={(tx) => {
                  const cust = customers.find(
                    (c) =>
                      c.id === tx.customerId ||
                      c.name.toLowerCase() === tx.customerName.toLowerCase()
                  );
                  setWaModalData({ tx, customer: cust });
                }}
                onOpenUpi={(amount, customerName, receiptNumber, tx) =>
                  setUpiModalData({ amount, customerName, receiptNumber, tx })
                }
                onTriggerRepaymentFromQuery={(customer) => {
                  const suggested = Math.min(customer.udhaarBalance, 300);
                  const reply = `Enter repayment amount for ${customer.name}. Current udhaar is ₹${customer.udhaarBalance}.`;
                  setActiveCard({
                    kind: 'repayment_draft',
                    customerName: customer.name,
                    customer,
                    amount: suggested,
                    paymentMode: 'cash',
                    spokenReply: reply,
                    inputSource: 'manual' as unknown as 'mic',
                  });
                }}
              />
            </div>
          )}
        </div>

        {/* Locked Sticky Bottom Dock: Mic Command Bar + 4 Bottom Tabs */}
        <div className="shrink-0 z-40">
          <VoiceCommandBar
            lang={activeLang}
            onSelectLanguage={handleSelectAppLang}
            onSubmitCommand={handleCommandSubmit}
            clarificationHint={clarificationHint}
            lastSpokenTranscript={lastTranscript}
            recognitionLocale={recognitionLocale}
            isParsing={isParsing}
            autoListenTrigger={autoListenTrigger}
          />

          {/* 4 Working Bottom Tabs */}
          <nav
            aria-label="Primary navigation"
            className="grid grid-cols-4 bg-white border-t border-[#E6DFD1] px-1 py-1.5"
          >
            {(
              [
                { id: 'dashboard', label: t.tabs.dashboard, icon: LayoutDashboard },
                { id: 'udhaar', label: t.tabs.udhaar, icon: BookOpenCheck },
                {
                  id: 'inventory',
                  label: t.tabs.inventory,
                  icon: Package,
                  badge: pendingRestockCount,
                },
                { id: 'receipts', label: t.tabs.receipts, icon: Receipt },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 transition ${
                    isActive
                      ? 'text-[#14532D] bg-[#E8F3EB]'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-5 h-5" />
                    {'badge' in tab && tab.badge > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 rounded-full bg-amber-500 px-1.5 text-[10px] font-extrabold text-white leading-4">
                        {tab.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-extrabold">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Demo-only WhatsApp & UPI Modals */}
        {waModalData && (
          <WhatsAppDemoModal
            lang={activeLang}
            transaction={waModalData.tx}
            customer={waModalData.customer}
            onClose={() => setWaModalData(null)}
          />
        )}

        {upiModalData && (
          <UpiDemoModal
            lang={activeLang}
            amount={upiModalData.amount}
            customerName={upiModalData.customerName}
            receiptNumber={upiModalData.receiptNumber}
            onClose={() => setUpiModalData(null)}
            onMarkPaidDemo={
              activeCard?.kind === 'bill_draft'
                ? () => {
                    handleConfirmBill({ ...activeCard, paymentMode: 'upi' });
                  }
                : undefined
            }
          />
        )}

        {showSettingsModal && (
          <GeminiSettingsModal
            lang={activeLang}
            onSelectLanguage={handleSelectAppLang}
            onResetDemo={handleResetDemo}
            onClose={() => setShowSettingsModal(false)}
            lastError={lastAiError}
            onSaved={(hasKey) => {
              setHasGeminiKey(hasKey);
              setLastAiError(null);
              showToast(
                hasKey
                  ? 'Gemini 2.5 Flash AI parser connected'
                  : 'Offline (Local Fallback) parser active'
              );
            }}
          />
        )}

        {showOnboarding && (
          <LanguageOnboardingModal onSelectLanguage={handleSelectAppLang} />
        )}

        {showDukaanBand && (
          <DukaanBandModal
            lang={activeLang}
            transactions={transactions}
            products={products}
            onClose={() => setShowDukaanBand(false)}
          />
        )}
      </div>
    </div>
  );
}

export default App;
