import {
  AppLang,
  LocalizedName,
  PaymentMode,
  SpeechRecognitionLocale,
  UnitType,
} from '../types/saybill';

export function localeToLang(locale: SpeechRecognitionLocale): AppLang {
  if (locale === 'hi-IN') return 'hi';
  if (locale === 'bn-IN') return 'bn';
  return 'en';
}

export function langToLocale(lang: AppLang): SpeechRecognitionLocale {
  if (lang === 'hi') return 'hi-IN';
  if (lang === 'bn') return 'bn-IN';
  return 'en-IN';
}

export function getLocalizedName(
  item: { name?: string; productName?: string; displayName?: LocalizedName } | undefined,
  lang: AppLang
): string {
  if (!item) return '';
  if (item.displayName?.[lang]) return item.displayName[lang];
  return item.name ?? item.productName ?? '';
}

export function getLocalizedUnit(unit: UnitType, lang: AppLang): string {
  if (lang === 'hi') {
    return unit === 'kg' ? 'किलो' : unit === 'litre' ? 'लीटर' : 'पैकेट';
  }
  if (lang === 'bn') {
    return unit === 'kg' ? 'কেজি' : unit === 'litre' ? 'লিটার' : 'প্যাকেট';
  }
  return unit;
}

export function getLocalizedPaymentMode(mode: PaymentMode, lang: AppLang): string {
  if (mode === 'udhaar') {
    return lang === 'hi' ? 'उधार' : lang === 'bn' ? 'ধার' : 'UDHAAR';
  }
  if (mode === 'cash') {
    return lang === 'hi' ? 'कैश' : lang === 'bn' ? 'নগদ' : 'CASH';
  }
  return 'UPI';
}

export interface TranslationBundle {
  header: {
    storeTagline: string;
    reset: string;
    aiConnected: string;
    localMode: string;
    undo: string;
  };
  tabs: {
    dashboard: string;
    udhaar: string;
    inventory: string;
    receipts: string;
  };
  onboarding: {
    subtitle: string;
    englishTitle: string;
    englishDesc: string;
    hindiTitle: string;
    hindiDesc: string;
    bengaliTitle: string;
    bengaliDesc: string;
  };
  dashboard: {
    heroBadge: string;
    heroTitle: string;
    heroSubtitle: string;
    tryDemoLabel: string;
    tryDemoText: string;
    tryDemoCommand: string;
    todaysSales: string;
    billsToday: string;
    totalUdhaar: string;
    activeAccounts: string;
    transactions: string;
    todayTotal: string;
    lowStock: string;
    onRestockList: string;
    salesSummary: string;
    todaysSummaryBtn: string;
    daily: string;
    weekly: string;
    todayLabel: string;
    cashSalesToday: string;
    upiSalesToday: string;
    udhaarSalesToday: string;
    lowStockAlerts: string;
    manageRestock: string;
    alertThreshold: string;
    left: string;
    recentTransactions: string;
    viewAllReceipts: string;
    udhaarRepayment: string;
    repaid: string;
    itemsLabel: string;
    itemLabel: string;
  };
  voiceBar: {
    voiceReady: string;
    voiceTooltip: string;
    placeholder: string;
    clarifyPlaceholder: string;
    listening: string;
    hearing: string;
    parsing: string;
    pressEnter: string;
    allSamples: string;
    hide: string;
    samplesHeading: string;
    noNativeBn: string;
    noNativeHi: string;
    micBlocked: string;
    micUnavailable: string;
    confirmHint: string;
    sayOptionPrompt: string;
    howManyPrompt: string;
    sayPriceUnitPrompt: string;
    chips: Array<{ label: string; text: string }>;
  };
  voiceCard: {
    heard: string;
    noiseBody: string;
    repeatClearly: string;
    useAnyway: string;
    customer: string;
    newProfile: string;
    unknownItem: string;
    remove: string;
    unknownItemHint: string;
    pricePlaceholder: string;
    addToStore: string;
    quickTap: string;
    willAddRestock: string;
    totalBill: string;
    updatedUdhaar: string;
    confirm: string;
    edit: string;
    doneEditing: string;
    shareWhatsApp: string;
    upiPay: string;
    savedBadge: string;
    totalAmount: string;
    customerAccount: string;
    baakiUdhaar: string;
    logRepaymentNow: string;
    noCustomerFound: string;
    currentUdhaar: string;
    amountPaid: string;
    balanceAfterPayment: string;
    confirmRepayment: string;
    customerKhata: string;
    previousUdhaar: string;
    addToUdhaar: string;
    updatedUdhaarBalance: string;
    changeAdvance: string;
    confirmUdhaarEntry: string;
    directUdhaarEntry: string;
    alertBelow: string;
    lowStockBadge: string;
    tapWhichItem: string;
    couldNotFindStock: string;
    lowStockTitle: string;
    allStocked: string;
    addWholesaleRestock: string;
    whichRestockItem: string;
    tomorrowsRestock: string;
    confirmRestockEntry: string;
    previousStock: string;
    addedQuantity: string;
    newTotalStock: string;
    restockQuantityPrompt: string;
    confirmInventoryRestock: string;
    whichDeleteItem: string;
    deleteProductTitle: string;
    deleteProductPrompt: string;
    currentStock: string;
    confirmDeleteProduct: string;
    didYouMean: string;
    sayOrTap: string;
    noStockAvailable: string;
    stockShortageBreakdown: string;
    stockShortageSpoken: string;
    billAvailable: string;
    removeItem: string;
    cancel: string;
  };
  udhaar: {
    totalCustomerUdhaar: string;
    subtitleHint: string;
    newBtn: string;
    addCustomerTitle: string;
    namePlaceholder: string;
    phonePlaceholder: string;
    saveCustomer: string;
    cancel: string;
    searchPlaceholder: string;
    baakiBalance: string;
    logRepayment: string;
    whatsapp: string;
    history: string;
    logPayment: string;
    full: string;
    save: string;
    noTransactions: string;
    repaymentLabel: string;
    walkIn: string;
    addedViaVoice: string;
    changeAdvance: string;
  };
  inventory: {
    allItems: string;
    looseStaples: string;
    restock: string;
    searchPlaceholder: string;
    addItem: string;
    addNewProductTitle: string;
    productNamePlaceholder: string;
    localNamePlaceholder: string;
    pricePlaceholder: string;
    openingStockPlaceholder: string;
    lowStockThresholdPlaceholder: string;
    looseCheckbox: string;
    saveProduct: string;
    cancel: string;
    looseBadge: string;
    lowStockBadge: string;
    priceLabel: string;
    stockLabel: string;
    save: string;
    addToRestockList: string;
    tomorrowsWholesaleTitle: string;
    tomorrowsWholesaleDesc: string;
    allStockedEmpty: string;
    sendRestockWhatsApp: string;
    orderLabel: string;
    autoLowStock: string;
    addedByVoice: string;
    manual: string;
    restockedBtn: string;
  };
  receipts: {
    searchPlaceholder: string;
    all: string;
    udhaar: string;
    cash: string;
    upi: string;
    repayments: string;
    noReceipts: string;
    repaidPrefix: string;
    balPrefix: string;
    shareWhatsApp: string;
    upiPayDemo: string;
  };
  modals: {
    waTitle: string;
    waSubtitle: string;
    waDemoBanner: string;
    waLinkLabel: string;
    copyText: string;
    copied: string;
    openWa: string;
    upiTitle: string;
    upiSubtitle: string;
    upiDemoBanner: string;
    payingTo: string;
    upiIdLabel: string;
    upiUriLabel: string;
    simulateUpiPaid: string;
    openUpiApp: string;
    aiTitle: string;
    aiSubtitle: string;
    parserStatus: string;
    connectedStatus: string;
    offlineStatus: string;
    lastApiError: string;
    aiDescription: string;
    envActive: string;
    apiKeyLabel: string;
    clearKey: string;
    saveAndClose: string;
    languageSectionTitle: string;
    resetDemoButton: string;
    resetDemoHint: string;
    confirmResetPrompt: string;
    confirmResetBtn: string;
    cancelResetBtn: string;
    shopUpiLabel: string;
    shopUpiPlaceholder: string;
    dukaanBandTitle: string;
    dukaanBandSubtitle: string;
    cashCollected: string;
    upiCollected: string;
    newUdhaarGiven: string;
    udhaarRecovered: string;
    topSellingItem: string;
    noSalesYet: string;
    exportWhatsApp: string;
  };
}

export const TRANSLATIONS: Record<AppLang, TranslationBundle> = {
  en: {
    header: {
      storeTagline: 'Maa Annapurna Kirana',
      reset: 'Reset',
      aiConnected: 'AI',
      localMode: 'Local',
      undo: 'Undo',
    },
    tabs: {
      dashboard: 'Dashboard',
      udhaar: 'Udhaar',
      inventory: 'Inventory',
      receipts: 'Receipts',
    },
    onboarding: {
      subtitle: 'Choose your shop language / अपनी भाषा चुनें / আপনার ভাষা বেছে নিন',
      englishTitle: 'English / Hinglish',
      englishDesc: 'Speak in English or Hinglish',
      hindiTitle: 'हिन्दी (Hindi)',
      hindiDesc: 'हिन्दी में बोलें और बिल बनाएं',
      bengaliTitle: 'বাংলা (Bengali)',
      bengaliDesc: 'বাংলায় বলুন ও বিল তৈরি করুন',
    },
    dashboard: {
      heroBadge: 'Voice-First Kirana Billing',
      heroTitle: 'Speak naturally in Hindi, Hinglish, Bengali or English',
      heroSubtitle:
        'Try billing, udhaar check, cash repayment, or restock updates using the mic or command bar below.',
      tryDemoLabel: 'Try Flagship Demo Command',
      tryDemoText: '"Ramesh uncle, 2 kg sugar, 1L mustard oil & 2 Parle-G → Udhaar"',
      tryDemoCommand:
        'Ramesh uncle, 2 kg sugar, 1 litre mustard oil and 2 packets Parle-G. Add it to udhaar, and note mustard oil is running low.',
      todaysSales: "Today's Sales",
      billsToday: 'bills today',
      totalUdhaar: 'Total Udhaar',
      activeAccounts: 'active accounts',
      transactions: 'Transactions',
      todayTotal: 'Today / Total logged',
      lowStock: 'Low Stock',
      onRestockList: 'on restock list',
      salesSummary: 'Sales Summary',
      todaysSummaryBtn: "Today's Summary",
      daily: 'Daily',
      weekly: 'Weekly',
      todayLabel: 'Today',
      cashSalesToday: 'Cash Sales Today',
      upiSalesToday: 'UPI Sales Today',
      udhaarSalesToday: 'Udhaar Sales Today',
      lowStockAlerts: 'Low-Stock Alerts',
      manageRestock: 'Manage Restock',
      alertThreshold: 'Alert threshold',
      left: 'left',
      recentTransactions: 'Recent Transactions',
      viewAllReceipts: 'View All Receipts',
      udhaarRepayment: 'Udhaar Repayment',
      repaid: 'Repaid',
      itemsLabel: 'items',
      itemLabel: 'item',
    },
    voiceBar: {
      voiceReady: 'Voice',
      voiceTooltip: 'Tap the mic to speak, or type a command and press Enter.',
      placeholder: 'Speak or type a command...',
      clarifyPlaceholder: 'Speak or type your answer (e.g. Confirm, 1, 2 kg)...',
      listening: 'Listening',
      hearing: 'Hearing',
      parsing: 'Parsing...',
      pressEnter: 'Press Enter to parse',
      allSamples: 'Samples',
      hide: 'Hide',
      samplesHeading: 'Tap any sample voice command to test',
      noNativeBn:
        'No Bengali voice on this browser — add a Gemini API key or test on mobile Chrome/Edge for native Bengali audio',
      noNativeHi:
        'No Hindi voice on this browser — add a Gemini API key or test on mobile Chrome/Edge for native Hindi audio',
      micBlocked: 'Microphone access denied — type or tap a sample command below',
      micUnavailable:
        'Voice requires Chrome/Edge — type or tap a sample command below',
      confirmHint: 'Listening — say "Confirm" / "Haan" to save, or "Cancel"',
      sayOptionPrompt: 'Say "1" for {a} or "2" for {b}',
      howManyPrompt: 'How many {unit} of {name}?',
      sayPriceUnitPrompt: 'Say price & unit for {name} (e.g. "20 rupees per packet")',
      chips: [
        {
          label: 'Hinglish Bill',
          text: 'Ramesh uncle, 2 kg sugar, 1 litre mustard oil and 2 packets Parle-G. Add it to udhaar, and note mustard oil is running low.',
        },
        {
          label: 'Direct Udhaar',
          text: 'Ankan ka khata mein 140 rupaye udhaar',
        },
        {
          label: 'Check Baaki',
          text: 'Ramesh uncle ka baaki kitna hai?',
        },
        {
          label: 'Cash Paid',
          text: 'Ramesh uncle paid 300 rupees cash',
        },
      ],
    },
    voiceCard: {
      heard: 'Heard',
      noiseBody:
        'Background noise detected (low speech confidence). SayBill paused so no wrong bill is created.',
      repeatClearly: 'Repeat Clearly',
      useAnyway: 'Use Anyway',
      customer: 'Customer',
      newProfile: 'New Profile',
      unknownItem: 'Unknown item',
      remove: 'Remove',
      unknownItemHint: 'Say or enter price per kg, litre, or packet to add it to your store:',
      pricePlaceholder: 'Price',
      addToStore: 'Add to Store',
      quickTap: 'Quick tap:',
      willAddRestock: 'Will add to Restock List:',
      totalBill: 'Total Bill',
      updatedUdhaar: 'Updated Udhaar',
      confirm: 'Confirm',
      edit: 'Edit',
      doneEditing: 'Done Editing',
      shareWhatsApp: 'Share on WhatsApp',
      upiPay: 'UPI Pay',
      savedBadge: 'Saved',
      totalAmount: 'Total Amount',
      customerAccount: 'Customer Account',
      baakiUdhaar: 'Baaki Udhaar',
      logRepaymentNow: 'Log Repayment Now',
      noCustomerFound: 'No customer found in Udhaar ledger:',
      currentUdhaar: 'Current Udhaar',
      amountPaid: 'Amount Paid',
      balanceAfterPayment: 'Balance After Payment',
      confirmRepayment: 'Confirm Repayment',
      customerKhata: 'Customer Khata',
      previousUdhaar: 'Previous Udhaar',
      addToUdhaar: 'Add to Udhaar',
      updatedUdhaarBalance: 'Updated Udhaar Balance',
      changeAdvance: 'Change / Advance',
      confirmUdhaarEntry: 'Confirm Udhaar Entry',
      directUdhaarEntry: 'Direct Udhaar Entry',
      alertBelow: 'Alert below',
      lowStockBadge: 'Low Stock',
      tapWhichItem: 'Tap which item you meant:',
      couldNotFindStock: 'Could not find item in inventory:',
      lowStockTitle: 'Low-Stock Items',
      allStocked: 'All items are well stocked!',
      addWholesaleRestock: 'Add to Wholesale Restock List',
      whichRestockItem: 'Which item should be added to restock?',
      tomorrowsRestock: "Tomorrow's Wholesale Restock",
      confirmRestockEntry: 'Confirm Restock Entry',
      previousStock: 'Previous stock',
      addedQuantity: 'Added quantity',
      newTotalStock: 'New total stock',
      restockQuantityPrompt: 'How much stock should be added?',
      confirmInventoryRestock: 'Confirm stock addition',
      whichDeleteItem: 'Which product should be removed?',
      deleteProductTitle: 'Confirm product removal',
      deleteProductPrompt: 'This will remove the product from inventory and the restock list.',
      currentStock: 'Current stock',
      confirmDeleteProduct: 'Confirm removal',
      didYouMean: 'Did you mean',
      sayOrTap: 'Say or tap 1 or 2:',
      noStockAvailable: 'No stock available for {name} (0 remaining).',
      stockShortageBreakdown: 'Only {remaining} {unit} remain in stock; {unavailable} {unit} are not available.',
      stockShortageSpoken: 'Only {remaining} {unit} of {name} available in stock; {unavailable} {unit} are not available. Tap Bill Available to bill {remaining} {unit}.',
      billAvailable: 'Bill Available ({remaining} {unit})',
      removeItem: 'Remove Item',
      cancel: 'Cancel',
    },
    udhaar: {
      totalCustomerUdhaar: 'Total Customer Udhaar',
      subtitleHint: 'Say "Ramesh uncle paid 300 rupees cash" or tap Log Payment',
      newBtn: 'New',
      addCustomerTitle: 'Add Udhaar Customer',
      namePlaceholder: 'Customer Name (e.g. Mohan Ji)',
      phonePlaceholder: 'Phone Number (optional)',
      saveCustomer: 'Save Customer',
      cancel: 'Cancel',
      searchPlaceholder: 'Search customer name or phone...',
      baakiBalance: 'Baaki Balance',
      logRepayment: 'Log Repayment',
      whatsapp: 'WhatsApp',
      history: 'History',
      logPayment: 'Log Payment',
      full: 'Full',
      save: 'Save',
      noTransactions: 'No transactions yet.',
      repaymentLabel: 'Repayment',
      walkIn: 'Walk-in Customer',
      addedViaVoice: 'Added via Voice',
      changeAdvance: 'Change / Advance',
    },
    inventory: {
      allItems: 'All Items',
      looseStaples: 'Loose Staples',
      restock: 'Restock',
      searchPlaceholder: 'Search chini, sarson tel, salt...',
      addItem: 'Add Item',
      addNewProductTitle: 'Add New Store Product',
      productNamePlaceholder: 'Product Name (e.g. Besan)',
      localNamePlaceholder: 'Local / Hindi Name',
      pricePlaceholder: 'Price (₹)',
      openingStockPlaceholder: 'Opening Stock',
      lowStockThresholdPlaceholder: 'Low-Stock Alert',
      looseCheckbox: 'Loose unbranded staple (sold by weight/measure)',
      saveProduct: 'Save Product',
      cancel: 'Cancel',
      looseBadge: 'Loose',
      lowStockBadge: 'Low Stock',
      priceLabel: 'Price (₹)',
      stockLabel: 'Stock',
      save: 'Save',
      addToRestockList: '+ Restock List',
      tomorrowsWholesaleTitle: "Tomorrow's Wholesale Restock List",
      tomorrowsWholesaleDesc:
        'Auto-populated from low-stock items & voice notes like "note mustard oil is running low" or "Add 5 kg loose dal to restock".',
      allStockedEmpty: 'All items stocked! No pending wholesale restock entries.',
      sendRestockWhatsApp: 'Send Restock List on WhatsApp',
      orderLabel: 'Order',
      autoLowStock: 'Auto low-stock alert',
      addedByVoice: 'Added by voice',
      manual: 'Manual',
      restockedBtn: 'Restocked',
    },
    receipts: {
      searchPlaceholder: 'Search receipt #, customer, or item...',
      all: 'All',
      udhaar: 'Udhaar',
      cash: 'Cash',
      upi: 'UPI',
      repayments: 'Repayments',
      noReceipts: 'No matching receipts found.',
      repaidPrefix: 'Repaid',
      balPrefix: 'Bal',
      shareWhatsApp: 'Share on WhatsApp',
      upiPayDemo: 'UPI Pay (Demo)',
    },
    modals: {
      waTitle: 'WhatsApp Share Preview',
      waSubtitle: 'Demo Only — No live WhatsApp Business API',
      waDemoBanner: 'Demo Preview Only (wa.me intent — no live WhatsApp Business API)',
      waLinkLabel: 'Generated wa.me link:',
      copyText: 'Copy Text',
      copied: 'Copied!',
      openWa: 'Open wa.me',
      upiTitle: 'UPI Pay (Simulated Demo)',
      upiSubtitle: 'Demo QR / Intent — No live bank connected',
      upiDemoBanner: 'Simulated Demo QR / UPI Intent (No live bank settlement)',
      payingTo: 'Paying',
      upiIdLabel: 'UPI ID:',
      upiUriLabel: 'UPI Intent URI:',
      simulateUpiPaid: 'Simulate UPI Paid',
      openUpiApp: 'Open UPI App',
      aiTitle: 'Hybrid AI Voice Parser',
      aiSubtitle: 'Optional Gemini 2.5 Flash + Local Fallback',
      parserStatus: 'Parser Status',
      connectedStatus: 'Connected (Gemini 2.5 Flash)',
      offlineStatus: 'Offline (Local Fallback)',
      lastApiError: 'Last API Error:',
      aiDescription:
        'SayBill works offline using its multilingual Hinglish/Bengali/Hindi fuzzy parser. Add a Gemini API Key below to enable gemini-2.5-flash JSON extraction and native Bengali/Hindi TTS.',
      envActive: 'Active via environment variable (VITE_GEMINI_API_KEY).',
      apiKeyLabel: 'Gemini API Key (saved locally in browser)',
      clearKey: 'Clear Key',
      saveAndClose: 'Save & Close',
      languageSectionTitle: 'App & Voice Language',
      resetDemoButton: 'Reset Demo Data',
      resetDemoHint: 'Clears saved data & shows language picker',
      confirmResetPrompt: 'Reset all demo data?',
      confirmResetBtn: 'Confirm',
      cancelResetBtn: 'Cancel',
      shopUpiLabel: 'Shop UPI ID (for scannable QR)',
      shopUpiPlaceholder: 'e.g. myshop@okicici',
      dukaanBandTitle: "Dukaan Band — Today's Summary",
      dukaanBandSubtitle: 'End-of-day cash, UPI & udhaar closing',
      cashCollected: 'Cash Collected',
      upiCollected: 'UPI Collected',
      newUdhaarGiven: 'New Udhaar Given',
      udhaarRecovered: 'Udhaar Recovered',
      topSellingItem: 'Top-Selling Item Today',
      noSalesYet: 'No items sold today yet',
      exportWhatsApp: 'Send Daily Summary on WhatsApp',
    },
  },

  hi: {
    header: {
      storeTagline: 'माँ अन्नपूर्णा किराना',
      reset: 'रीसेट',
      aiConnected: 'AI',
      localMode: 'लोकल',
      undo: 'वापस लें',
    },
    tabs: {
      dashboard: 'डैशबोर्ड',
      udhaar: 'उधार',
      inventory: 'स्टॉक',
      receipts: 'रसीदें',
    },
    onboarding: {
      subtitle: 'Choose your shop language / अपनी भाषा चुनें / আপনার ভাষা বেছে নিন',
      englishTitle: 'English / Hinglish',
      englishDesc: 'Speak in English or Hinglish',
      hindiTitle: 'हिन्दी (Hindi)',
      hindiDesc: 'हिन्दी में बोलें और बिल बनाएं',
      bengaliTitle: 'বাংলা (Bengali)',
      bengaliDesc: 'বাংলায় বলুন ও বিল তৈরি করুন',
    },
    dashboard: {
      heroBadge: 'वॉइस-फर्स्ट किराना बिलिंग',
      heroTitle: 'हिन्दी, हिंग्लिश, बांग्ला या अंग्रेज़ी में आराम से बोलें',
      heroSubtitle:
        'नीचे माइक या कमांड बार से बिल बनाना, उधार देखना, पेमेंट या स्टॉक अपडेट करना आज़माएं।',
      tryDemoLabel: 'सैंपल कमांड चलाएं',
      tryDemoText: '"रमेश अंकल, 2 किलो चीनी, 1 लीटर सरसों तेल और 2 पैकेट पारले-जी उधार में"',
      tryDemoCommand: 'रमेश अंकल, 2 किलो चीनी, 1 लीटर सरसों तेल और 2 पैकेट पारले-जी उधार में लिखो',
      todaysSales: 'आज की बिक्री',
      billsToday: 'बिल आज',
      totalUdhaar: 'कुल उधार',
      activeAccounts: 'बाकी खाते',
      transactions: 'लेन-देन',
      todayTotal: 'आज / कुल दर्ज',
      lowStock: 'कम स्टॉक',
      onRestockList: 'रीस्टॉक लिस्ट में',
      salesSummary: 'बिक्री सारांश',
      todaysSummaryBtn: 'आज का हिसाब',
      daily: 'दैनिक',
      weekly: 'साप्ताहिक',
      todayLabel: 'आज',
      cashSalesToday: 'आज कैश बिक्री',
      upiSalesToday: 'आज UPI बिक्री',
      udhaarSalesToday: 'आज उधार बिक्री',
      lowStockAlerts: 'कम स्टॉक अलर्ट',
      manageRestock: 'रीस्टॉक देखें',
      alertThreshold: 'न्यूनतम सीमा',
      left: 'बचा',
      recentTransactions: 'हाल के लेन-देन',
      viewAllReceipts: 'सभी रसीदें देखें',
      udhaarRepayment: 'उधार वापसी',
      repaid: 'जमा',
      itemsLabel: 'सामान',
      itemLabel: 'सामान',
    },
    voiceBar: {
      voiceReady: 'वॉइस',
      voiceTooltip: 'माइक दबाकर बोलें, या नीचे टाइप करके Enter दबाएं।',
      placeholder: 'बोलें या टाइप करें...',
      clarifyPlaceholder: 'बोलें या लिखें (जैसे हाँ, 1, 2 किलो)...',
      listening: 'सुन रहा हूँ',
      hearing: 'सुना',
      parsing: 'समझ रहा हूँ...',
      pressEnter: 'Enter दबाएं',
      allSamples: 'सैंपल',
      hide: 'छुपाएं',
      samplesHeading: 'टेस्ट करने के लिए किसी भी कमांड पर टैप करें',
      noNativeBn: 'इस ब्राउज़र में बांग्ला आवाज़ नहीं है — Gemini API कुंजी जोड़ें या मोबाइल Chrome/Edge पर सुनें',
      noNativeHi: 'इस ब्राउज़र में हिन्दी आवाज़ नहीं है — Gemini API कुंजी जोड़ें या मोबाइल Chrome/Edge पर सुनें',
      micBlocked: 'माइक की अनुमति नहीं है — नीचे टाइप करें या सैंपल कमांड दबाएं',
      micUnavailable: 'वॉइस के लिए Chrome/Edge ज़रूरी है — नीचे टाइप करें या सैंपल कमांड दबाएं',
      confirmHint: 'सुन रहा हूँ — सेव करने के लिए "हाँ" / "कन्फर्म" बोलें या "नहीं"',
      sayOptionPrompt: '{a} के लिए "1" या {b} के लिए "2" बोलें',
      howManyPrompt: '{name} के कितने {unit}?',
      sayPriceUnitPrompt: '{name} की कीमत और इकाई बोलें (जैसे "20 रुपये पैकेट")',
      chips: [
        {
          label: 'हिन्दी बिल',
          text: 'रमेश अंकल, 2 किलो चीनी, 1 लीटर सरसों तेल और 2 पैकेट पारले-जी उधार में लिखो',
        },
        {
          label: 'सीधा उधार',
          text: 'रमेश अंकल का 220 उधर',
        },
        {
          label: 'बाकी पूछें',
          text: 'रमेश अंकल का बाकी कितना है?',
        },
        {
          label: 'कैश जमा',
          text: 'Ramesh uncle paid 300 rupees cash',
        },
      ],
    },
    voiceCard: {
      heard: 'सुना गया',
      noiseBody: 'दुकान में शोर ज़्यादा है। गलत बिल से बचने के लिए SayBill ने रोक दिया है।',
      repeatClearly: 'फिर से बोलें',
      useAnyway: 'यही चलाएं',
      customer: 'ग्राहक',
      newProfile: 'नया खाता',
      unknownItem: 'अनजान सामान',
      remove: 'हटाएं',
      unknownItemHint: 'स्टोर में जोड़ने के लिए किलो, लीटर या पैकेट का भाव बोलें या लिखें:',
      pricePlaceholder: 'दाम',
      addToStore: 'स्टोर में जोड़ें',
      quickTap: 'जल्दी चुनें:',
      willAddRestock: 'रीस्टॉक लिस्ट में जुड़ेगा:',
      totalBill: 'कुल बिल',
      updatedUdhaar: 'नया उधार बाकी',
      confirm: 'कन्फर्म',
      edit: 'बदलें',
      doneEditing: 'हो गया',
      shareWhatsApp: 'WhatsApp पर भेजें',
      upiPay: 'UPI पे',
      savedBadge: 'सेव हो गया',
      totalAmount: 'कुल रकम',
      customerAccount: 'ग्राहक खाता',
      baakiUdhaar: 'बाकी उधार',
      logRepaymentNow: 'पेमेंट दर्ज करें',
      noCustomerFound: 'उधार खाते में ग्राहक नहीं मिला:',
      currentUdhaar: 'मौजूदा उधार',
      amountPaid: 'जमा रकम',
      balanceAfterPayment: 'पेमेंट के बाद बाकी',
      confirmRepayment: 'पेमेंट कन्फर्म करें',
      customerKhata: 'ग्राहक खाता',
      previousUdhaar: 'पिछला उधार',
      addToUdhaar: 'उधार जोड़ें',
      updatedUdhaarBalance: 'कुल नया उधार',
      changeAdvance: 'वापसी / एडवांस',
      confirmUdhaarEntry: 'उधार कन्फर्म करें',
      directUdhaarEntry: 'सीधा उधार एंट्री',
      alertBelow: 'अलर्ट सीमा',
      lowStockBadge: 'कम स्टॉक',
      tapWhichItem: 'कौन-सा सामान चाहिए? टैप करें:',
      couldNotFindStock: 'स्टॉक में यह सामान नहीं मिला:',
      lowStockTitle: 'कम स्टॉक वाले सामान',
      allStocked: 'सभी सामान पर्याप्त स्टॉक में हैं!',
      addWholesaleRestock: 'रीस्टॉक लिस्ट में जोड़ें',
      whichRestockItem: 'कौन-सा सामान रीस्टॉक में जोड़ना है?',
      tomorrowsRestock: 'कल की थोक रीस्टॉक लिस्ट',
      confirmRestockEntry: 'रीस्टॉक कन्फर्म करें',
      previousStock: 'पहले का स्टॉक',
      addedQuantity: 'जोड़ी गई मात्रा',
      newTotalStock: 'कुल नया स्टॉक',
      restockQuantityPrompt: 'कितना स्टॉक जोड़ना है?',
      confirmInventoryRestock: 'स्टॉक जोड़ने की पुष्टि करें',
      whichDeleteItem: 'कौन-सा सामान हटाना है?',
      deleteProductTitle: 'सामान हटाने की पुष्टि करें',
      deleteProductPrompt: 'इससे सामान स्टॉक और रीस्टॉक सूची से हट जाएगा।',
      currentStock: 'मौजूदा स्टॉक',
      confirmDeleteProduct: 'हटाने की पुष्टि करें',
      didYouMean: 'क्या आपका मतलब',
      sayOrTap: '1 या 2 बोलें या टैप करें:',
      noStockAvailable: '{name} का स्टॉक उपलब्ध नहीं है (0 बचा है)',
      stockShortageBreakdown: 'केवल {remaining} {unit} स्टॉक में बचे हैं; {unavailable} {unit} उपलब्ध नहीं हैं।',
      stockShortageSpoken: 'स्टॉक में {name} के केवल {remaining} {unit} उपलब्ध हैं; {unavailable} {unit} उपलब्ध नहीं हैं। {remaining} {unit} का बिल बनाने के लिए उपलब्ध मात्रा का बिल करें।',
      billAvailable: 'उपलब्ध मात्रा का बिल करें ({remaining} {unit})',
      removeItem: 'सामान हटाएं',
      cancel: 'रद्द करें',
    },
    udhaar: {
      totalCustomerUdhaar: 'कुल ग्राहक उधार',
      subtitleHint: '"Ramesh uncle paid 300 rupees cash" बोलें या पेमेंट दर्ज करें',
      newBtn: 'नया',
      addCustomerTitle: 'नया उधार ग्राहक जोड़ें',
      namePlaceholder: 'ग्राहक का नाम (जैसे मोहन जी)',
      phonePlaceholder: 'फ़ोन नंबर (वैकल्पिक)',
      saveCustomer: 'ग्राहक सेव करें',
      cancel: 'रद्द करें',
      searchPlaceholder: 'ग्राहक नाम या फ़ोन खोजें...',
      baakiBalance: 'बाकी उधार',
      logRepayment: 'पेमेंट लें',
      whatsapp: 'WhatsApp',
      history: 'इतिहास',
      logPayment: 'पेमेंट दर्ज करें',
      full: 'पूरा',
      save: 'सेव',
      noTransactions: 'अभी कोई लेन-देन नहीं।',
      repaymentLabel: 'उधार वापसी',
      walkIn: 'नकद ग्राहक',
      addedViaVoice: 'आवाज़ से जोड़ा गया',
      changeAdvance: 'वापसी / एडवांस',
    },
    inventory: {
      allItems: 'सभी सामान',
      looseStaples: 'खुला राशन',
      restock: 'रीस्टॉक',
      searchPlaceholder: 'चीनी, सरसों तेल, नमक खोजें...',
      addItem: 'नया सामान',
      addNewProductTitle: 'दुकान में नया सामान जोड़ें',
      productNamePlaceholder: 'सामान का नाम (जैसे बेसन)',
      localNamePlaceholder: 'स्थानीय / हिन्दी नाम',
      pricePlaceholder: 'दाम (₹)',
      openingStockPlaceholder: 'शुरुआती स्टॉक',
      lowStockThresholdPlaceholder: 'कम स्टॉक अलर्ट',
      looseCheckbox: 'खुला सामान (वज़न या नाप से बिकता है)',
      saveProduct: 'सामान सेव करें',
      cancel: 'रद्द करें',
      looseBadge: 'खुला',
      lowStockBadge: 'कम स्टॉक',
      priceLabel: 'दाम (₹)',
      stockLabel: 'स्टॉक',
      save: 'सेव',
      addToRestockList: '+ रीस्टॉक लिस्ट',
      tomorrowsWholesaleTitle: 'कल की थोक रीस्टॉक लिस्ट',
      tomorrowsWholesaleDesc: 'कम स्टॉक वाले सामान और आवाज़ से दिए गए रीस्टॉक नोट यहाँ अपने-आप दिखते हैं।',
      allStockedEmpty: 'सब सामान पूरा है! कोई रीस्टॉक बाकी नहीं।',
      sendRestockWhatsApp: 'WhatsApp पर रीस्टॉक लिस्ट भेजें',
      orderLabel: 'ऑर्डर',
      autoLowStock: 'कम स्टॉक अलर्ट',
      addedByVoice: 'आवाज़ से जोड़ा',
      manual: 'मैन्युअल',
      restockedBtn: 'स्टॉक आ गया',
    },
    receipts: {
      searchPlaceholder: 'रसीद #, ग्राहक या सामान खोजें...',
      all: 'सभी',
      udhaar: 'उधार',
      cash: 'कैश',
      upi: 'UPI',
      repayments: 'जमा',
      noReceipts: 'कोई रसीद नहीं मिली।',
      repaidPrefix: 'जमा',
      balPrefix: 'बाकी',
      shareWhatsApp: 'WhatsApp पर भेजें',
      upiPayDemo: 'UPI पे (डेमो)',
    },
    modals: {
      waTitle: 'WhatsApp शेयर प्रीव्यू',
      waSubtitle: 'केवल डेमो — लाइव WhatsApp API नहीं',
      waDemoBanner: 'केवल डेमो प्रीव्यू (wa.me लिंक — लाइव WhatsApp API नहीं जुड़ा)',
      waLinkLabel: 'तैयार wa.me लिंक:',
      copyText: 'कॉपी करें',
      copied: 'कॉपी हो गया!',
      openWa: 'wa.me खोलें',
      upiTitle: 'UPI पे (सिमुलेटेड डेमो)',
      upiSubtitle: 'डेमो QR — कोई लाइव बैंक नहीं जुड़ा',
      upiDemoBanner: 'सिमुलेटेड डेमो QR / UPI (कोई लाइव बैंक लेन-देन नहीं)',
      payingTo: 'भुगतान:',
      upiIdLabel: 'UPI ID:',
      upiUriLabel: 'UPI लिंक:',
      simulateUpiPaid: 'UPI पेमेंट टेस्ट करें',
      openUpiApp: 'UPI ऐप खोलें',
      aiTitle: 'हाइब्रिड AI वॉइस पार्सर',
      aiSubtitle: 'वैकल्पिक Gemini 2.5 Flash + लोकल पार्सर',
      parserStatus: 'पार्सर स्थिति',
      connectedStatus: 'कनेक्टेड (Gemini 2.5 Flash)',
      offlineStatus: 'ऑफलाइन (लोकल पार्सर)',
      lastApiError: 'पिछली API त्रुटि:',
      aiDescription:
        'SayBill बिना इंटरनेट के भी हिन्दी/बांग्ला/हिंग्लिश समझता है। नीचे Gemini API कुंजी जोड़ने पर कठिन वाक्य और नेटिव आवाज़ भी चलती है।',
      envActive: 'एनवायरनमेंट वेरिएबल (VITE_GEMINI_API_KEY) से सक्रिय।',
      apiKeyLabel: 'Gemini API कुंजी (ब्राउज़र में सुरक्षित)',
      clearKey: 'कुंजी हटाएं',
      saveAndClose: 'सेव और बंद करें',
      languageSectionTitle: 'ऐप और वॉइस भाषा',
      resetDemoButton: 'डेमो डेटा रीसेट करें',
      resetDemoHint: 'सहेजा गया डेटा साफ़ करें और भाषा चुनें',
      confirmResetPrompt: 'सारा डेमो डेटा रीसेट करें?',
      confirmResetBtn: 'हाँ, रीसेट',
      cancelResetBtn: 'नहीं',
      shopUpiLabel: 'दुकान का UPI ID (स्कैन QR के लिए)',
      shopUpiPlaceholder: 'जैसे: myshop@okicici',
      dukaanBandTitle: 'दुकान बंद — आज का हिसाब',
      dukaanBandSubtitle: 'दिन भर का कैश, UPI और उधार हिसाब',
      cashCollected: 'कुल कैश आया',
      upiCollected: 'कुल UPI आया',
      newUdhaarGiven: 'नया उधार दिया',
      udhaarRecovered: 'उधार वापस आया',
      topSellingItem: 'आज सबसे ज़्यादा बिका',
      noSalesYet: 'आज अभी तक कोई बिक्री नहीं हुई',
      exportWhatsApp: 'WhatsApp पर आज का हिसाब भेजें',
    },
  },

  bn: {
    header: {
      storeTagline: 'মা অন্নপূর্ণা মুদিখানা',
      reset: 'রিসেট',
      aiConnected: 'AI',
      localMode: 'লোকাল',
      undo: 'ফিরিয়ে নিন',
    },
    tabs: {
      dashboard: 'ড্যাশবোর্ড',
      udhaar: 'ধার / খাতা',
      inventory: 'স্টক',
      receipts: 'রসিদ',
    },
    onboarding: {
      subtitle: 'Choose your shop language / अपनी भाषा चुनें / আপনার ভাষা বেছে নিন',
      englishTitle: 'English / Hinglish',
      englishDesc: 'Speak in English or Hinglish',
      hindiTitle: 'हिन्दी (Hindi)',
      hindiDesc: 'हिन्दी में बोलें और बिल बनाएं',
      bengaliTitle: 'বাংলা (Bengali)',
      bengaliDesc: 'বাংলায় বলুন ও বিল তৈরি করুন',
    },
    dashboard: {
      heroBadge: 'ভয়েস-ফার্স্ট মুদিখানা বিলিং',
      heroTitle: 'বাংলা, হিন্দি, হিংলিশ বা ইংরেজিতে সহজে কথা বলুন',
      heroSubtitle:
        'নিচের মাইক বা কমান্ড বার দিয়ে বিল তৈরি, বাকি খাতা দেখা, জমা বা স্টক আপডেট করুন।',
      tryDemoLabel: 'নমুনা কমান্ড চালিয়ে দেখুন',
      tryDemoText: '"রমেশ কাকু, দুই কেজি চিনি আর এক লিটার সরষের তেল, বাকিতে লেখো"',
      tryDemoCommand: 'রমেশ কাকু, ২ কেজি চিনি আর ১ লিটার সরষের তেল, বাকিতে লেখো',
      todaysSales: 'আজকের বিক্রি',
      billsToday: 'বিল আজ',
      totalUdhaar: 'মোট বাকি',
      activeAccounts: 'বাকি খাতা',
      transactions: 'লেনদেন',
      todayTotal: 'আজ / মোট হিসাব',
      lowStock: 'কম স্টক',
      onRestockList: 'রিস্টক লিস্টে',
      salesSummary: 'বিক্রির হিসাব',
      todaysSummaryBtn: 'আজকের হিসাব',
      daily: 'দৈনিক',
      weekly: 'সাপ্তাহিক',
      todayLabel: 'আজ',
      cashSalesToday: 'আজ নগদ বিক্রি',
      upiSalesToday: 'আজ UPI বিক্রি',
      udhaarSalesToday: 'আজ বাকি বিক্রি',
      lowStockAlerts: 'কম স্টক সতর্কতা',
      manageRestock: 'রিস্টক দেখুন',
      alertThreshold: 'সতর্কতা সীমা',
      left: 'বাকি',
      recentTransactions: 'সাম্প্রতিক লেনদেন',
      viewAllReceipts: 'সব রসিদ দেখুন',
      udhaarRepayment: 'বাকি শোধ',
      repaid: 'জমা',
      itemsLabel: 'জিনিস',
      itemLabel: 'জিনিস',
    },
    voiceBar: {
      voiceReady: 'ভয়েস',
      voiceTooltip: 'মাইকে ট্যাপ করে বলুন, অথবা টাইপ করে Enter চাপুন।',
      placeholder: 'বলুন বা টাইপ করুন...',
      clarifyPlaceholder: 'বলুন বা লিখুন (যেমন হ্যাঁ, ১, ২ কেজি)...',
      listening: 'শুনছি',
      hearing: 'শুনেছি',
      parsing: 'বোঝা হচ্ছে...',
      pressEnter: 'Enter চাপুন',
      allSamples: 'উদাহরণ',
      hide: 'লুকান',
      samplesHeading: 'টেস্ট করতে যেকোনো কমান্ডে ট্যাপ করুন',
      noNativeBn:
        'এই ব্রাউজারে বাংলা ভয়েস নেই — Gemini API কী দিন বা মোবাইল Chrome/Edge-এ শুনুন',
      noNativeHi:
        'এই ব্রাউজারে হিন্দি ভয়েস নেই — Gemini API কী দিন বা মোবাইল Chrome/Edge-এ শুনুন',
      micBlocked: 'মাইকের অনুমতি নেই — নিচে লিখুন বা নমুনা কমান্ড ট্যাপ করুন',
      micUnavailable: 'ভয়েসের জন্য Chrome/Edge প্রয়োজন — নিচে লিখুন বা নমুনা কমান্ড ট্যাপ করুন',
      confirmHint: 'শুনছি — সেভ করতে "হ্যাঁ" / "ঠিক আছে" বলুন, অথবা "না"',
      sayOptionPrompt: '{a}-এর জন্য "১" অথবা {b}-এর জন্য "২" বলুন',
      howManyPrompt: '{name} কত {unit} লাগবে?',
      sayPriceUnitPrompt: '{name}-এর দাম ও একক বলুন (যেমন "২০ টাকা প্যাকেট")',
      chips: [
        {
          label: 'বাংলা বিল',
          text: 'রমেশ কাকু, ২ কেজি চিনি আর ১ লিটার সরষের তেল, বাকিতে লেখো',
        },
        {
          label: 'সরাসরি ধার',
          text: 'রমেশ আঙ্কেল 220 টাকা ধার',
        },
        {
          label: 'বাকি দেখুন',
          text: 'Ramesh kaku r baki koto?',
        },
        {
          label: 'নগদ জমা',
          text: 'Ramesh uncle paid 300 rupees cash',
        },
      ],
    },
    voiceCard: {
      heard: 'শুনেছি',
      noiseBody: 'দোকানে অনেক আওয়াজ। ভুল বিল এড়াতে SayBill থামিয়ে দিয়েছে।',
      repeatClearly: 'আবার বলুন',
      useAnyway: 'এটাই নিন',
      customer: 'ক্রেতা',
      newProfile: 'নতুন খাতা',
      unknownItem: 'অচেনা জিনিস',
      remove: 'বাদ দিন',
      unknownItemHint: 'দোকানে যোগ করতে কেজি, লিটার বা প্যাকেটের দাম বলুন বা লিখুন:',
      pricePlaceholder: 'দাম',
      addToStore: 'দোকানে যোগ করুন',
      quickTap: 'দ্রুত ট্যাপ:',
      willAddRestock: 'রিস্টক লিস্টে যোগ হবে:',
      totalBill: 'মোট বিল',
      updatedUdhaar: 'নতুন বাকি',
      confirm: 'কনফার্ম',
      edit: 'বদলান',
      doneEditing: 'হয়ে গেছে',
      shareWhatsApp: 'WhatsApp-এ পাঠান',
      upiPay: 'UPI পে',
      savedBadge: 'সেভ হয়েছে',
      totalAmount: 'মোট টাকা',
      customerAccount: 'ক্রেতার খাতা',
      baakiUdhaar: 'বাকি ধার',
      logRepaymentNow: 'জমা লিখুন',
      noCustomerFound: 'বাকি খাতায় এই নাম পাওয়া যায়নি:',
      currentUdhaar: 'বর্তমান বাকি',
      amountPaid: 'জমা টাকা',
      balanceAfterPayment: 'জমার পর বাকি',
      confirmRepayment: 'জমা কনফার্ম করুন',
      customerKhata: 'ক্রেতার খাতা',
      previousUdhaar: 'আগের বাকি',
      addToUdhaar: 'ধার যোগ',
      updatedUdhaarBalance: 'মোট নতুন বাকি',
      changeAdvance: 'ফেরত / অগ্রিম',
      confirmUdhaarEntry: 'ধার কনফার্ম করুন',
      directUdhaarEntry: 'সরাসরি ধার এন্ট্রি',
      alertBelow: 'সতর্কতা',
      lowStockBadge: 'কম স্টক',
      tapWhichItem: 'কোন জিনিসটি নিতে চান? ট্যাপ করুন:',
      couldNotFindStock: 'স্টকে এই জিনিসটি পাওয়া যায়নি:',
      lowStockTitle: 'কম স্টকের জিনিস',
      allStocked: 'সব জিনিস পর্যাপ্ত স্টকে আছে!',
      addWholesaleRestock: 'পাইকারি রিস্টক লিস্টে যোগ করুন',
      whichRestockItem: 'কোন জিনিসটি রিস্টকে যোগ করবেন?',
      tomorrowsRestock: 'কালকের পাইকারি রিস্টক লিস্ট',
      confirmRestockEntry: 'রিস্টক কনফার্ম করুন',
      previousStock: 'আগের স্টক',
      addedQuantity: 'যোগ করা পরিমাণ',
      newTotalStock: 'নতুন মোট স্টক',
      restockQuantityPrompt: 'কত স্টক যোগ করতে হবে?',
      confirmInventoryRestock: 'স্টক যোগ নিশ্চিত করুন',
      whichDeleteItem: 'কোন পণ্যটি সরাতে চান?',
      deleteProductTitle: 'পণ্য সরানোর নিশ্চিতকরণ',
      deleteProductPrompt: 'এতে পণ্যটি ইনভেন্টরি ও রিস্টক তালিকা থেকে সরানো হবে।',
      currentStock: 'বর্তমান স্টক',
      confirmDeleteProduct: 'সরানো নিশ্চিত করুন',
      didYouMean: 'আপনি কি বলেছেন',
      sayOrTap: '১ বা ২ বলুন বা ট্যাপ করুন:',
      noStockAvailable: '{name} স্টকে নেই (০টি বাকি আছে)',
      stockShortageBreakdown: 'স্টকে মাত্র {remaining} {unit} বাকি আছে; বাকি {unavailable} {unit} স্টকে নেই।',
      stockShortageSpoken: 'স্টকে {name}-এর মাত্র {remaining} {unit} আছে; {unavailable} {unit} স্টকে নেই। {remaining} {unit} বিল করতে উপলব্ধ পরিমাণের বিল করুন।',
      billAvailable: 'উপলব্ধ পরিমাণের বিল করুন ({remaining} {unit})',
      removeItem: 'পণ্য সরান',
      cancel: 'বাতিল',
    },
    udhaar: {
      totalCustomerUdhaar: 'মোট ক্রেতা বাকি',
      subtitleHint: '"Ramesh uncle paid 300 rupees cash" বলুন বা জমা লিখুন',
      newBtn: 'নতুন',
      addCustomerTitle: 'নতুন বাকি খাতা যোগ করুন',
      namePlaceholder: 'ক্রেতার নাম (যেমন মোহন বাবু)',
      phonePlaceholder: 'ফোন নম্বর (ঐচ্ছিক)',
      saveCustomer: 'খাতা সেভ করুন',
      cancel: 'বাতিল',
      searchPlaceholder: 'নাম বা ফোন খুঁজুন...',
      baakiBalance: 'মোট বাকি',
      logRepayment: 'জমা লিখুন',
      whatsapp: 'WhatsApp',
      history: 'হিসাব',
      logPayment: 'জমা লিখুন',
      full: 'পুরো',
      save: 'সেভ',
      noTransactions: 'এখনো কোনো লেনদেন নেই।',
      repaymentLabel: 'বাকি শোধ',
      walkIn: 'নগদ ক্রেতা',
      addedViaVoice: 'ভয়েসে যোগ হয়েছে',
      changeAdvance: 'ফেরত / অগ্রিম',
    },
    inventory: {
      allItems: 'সব জিনিস',
      looseStaples: 'খোলা মাল',
      restock: 'রিস্টক',
      searchPlaceholder: 'চিনি, সরষের তেল, নুন খুঁজুন...',
      addItem: 'নতুন মাল',
      addNewProductTitle: 'দোকানে নতুন জিনিস যোগ করুন',
      productNamePlaceholder: 'জিনিসের নাম (যেমন বেসন)',
      localNamePlaceholder: 'স্থানীয় নাম',
      pricePlaceholder: 'দাম (₹)',
      openingStockPlaceholder: 'শুরুর স্টক',
      lowStockThresholdPlaceholder: 'কম স্টক সীমা',
      looseCheckbox: 'খোলা মাল (ওজন বা মাপ অনুযায়ী বিক্রি)',
      saveProduct: 'সেভ করুন',
      cancel: 'বাতিল',
      looseBadge: 'খোলা',
      lowStockBadge: 'কম স্টক',
      priceLabel: 'দাম (₹)',
      stockLabel: 'স্টক',
      save: 'সেভ',
      addToRestockList: '+ রিস্টক লিস্ট',
      tomorrowsWholesaleTitle: 'কালকের পাইকারি রিস্টক লিস্ট',
      tomorrowsWholesaleDesc: 'কম স্টক থাকা মাল ও ভয়েসে বলা রিস্টক নোট এখানে স্বয়ংক্রিয়ভাবে যোগ হয়।',
      allStockedEmpty: 'সব মাল মজুত আছে! কোনো রিস্টক বাকি নেই।',
      sendRestockWhatsApp: 'WhatsApp-এ রিস্টক তালিকা পাঠান',
      orderLabel: 'অর্ডার',
      autoLowStock: 'কম স্টক সতর্কতা',
      addedByVoice: 'ভয়েসে যোগ',
      manual: 'ম্যানুয়াল',
      restockedBtn: 'মাল এসেছে',
    },
    receipts: {
      searchPlaceholder: 'রসিদ #, ক্রেতা বা জিনিস খুঁজুন...',
      all: 'সব',
      udhaar: 'ধার',
      cash: 'নগদ',
      upi: 'UPI',
      repayments: 'জমা',
      noReceipts: 'কোনো রসিদ পাওয়া যায়নি।',
      repaidPrefix: 'জমা',
      balPrefix: 'বাকি',
      shareWhatsApp: 'WhatsApp-এ পাঠান',
      upiPayDemo: 'UPI পে (ডেমো)',
    },
    modals: {
      waTitle: 'WhatsApp শেয়ার প্রিভিউ',
      waSubtitle: 'শুধুমাত্র ডেমো — লাইভ WhatsApp API নয়',
      waDemoBanner: 'শুধুমাত্র ডেমো প্রিভিউ (wa.me লিঙ্ক — লাইভ WhatsApp API যুক্ত নয়)',
      waLinkLabel: 'তৈরি হওয়া wa.me লিঙ্ক:',
      copyText: 'কপি করুন',
      copied: 'কপি হয়েছে!',
      openWa: 'wa.me খুলুন',
      upiTitle: 'UPI পে (সিমুলেটেড ডেমো)',
      upiSubtitle: 'ডেমো QR — কোনো লাইভ ব্যাংক যুক্ত নয়',
      upiDemoBanner: 'সিমুলেটেড ডেমো QR / UPI (কোনো লাইভ ব্যাংক লেনদেন নয়)',
      payingTo: 'প্রাপক:',
      upiIdLabel: 'UPI ID:',
      upiUriLabel: 'UPI লিঙ্ক:',
      simulateUpiPaid: 'UPI পেমেন্ট টেস্ট করুন',
      openUpiApp: 'UPI অ্যাপ খুলুন',
      aiTitle: 'হাইব্রিড AI ভয়েস পার্সার',
      aiSubtitle: 'ঐচ্ছিক Gemini 2.5 Flash + লোকাল পার্সার',
      parserStatus: 'পার্সার অবস্থা',
      connectedStatus: 'যুক্ত (Gemini 2.5 Flash)',
      offlineStatus: 'অফলাইন (লোকাল পার্সার)',
      lastApiError: 'শেষ API ত্রুটি:',
      aiDescription:
        'SayBill ইন্টারনেট ছাড়াই বাংলা/হিন্দি/হিংলিশ বুঝতে পারে। নিচে Gemini API কী দিলে জটিল বাক্য ও স্বাভাবিক বাংলা ভয়েসও কাজ করবে।',
      envActive: 'এনভায়রনমেন্ট ভেরিয়েবল (VITE_GEMINI_API_KEY) থেকে সক্রিয়।',
      apiKeyLabel: 'Gemini API কী (ব্রাউজারে সংরক্ষিত)',
      clearKey: 'কী মুছুন',
      saveAndClose: 'সেভ ও বন্ধ',
      languageSectionTitle: 'অ্যাপ ও ভয়েস ভাষা',
      resetDemoButton: 'ডেমো ডেটা রিসেট করুন',
      resetDemoHint: 'সেভ করা ডেটা মুছে ভাষা পিকার দেখান',
      confirmResetPrompt: 'সব ডেমো ডেটা রিসেট করবেন?',
      confirmResetBtn: 'হ্যাঁ, রিসেট',
      cancelResetBtn: 'না',
      shopUpiLabel: 'দোকানের UPI ID (QR কোডের জন্য)',
      shopUpiPlaceholder: 'যেমন: myshop@okicici',
      dukaanBandTitle: 'দোকান বন্ধ — আজকের হিসাব',
      dukaanBandSubtitle: 'সারাদিনের নগদ, UPI ও বাকি হিসাব',
      cashCollected: 'মোট নগদ এসেছে',
      upiCollected: 'মোট UPI এসেছে',
      newUdhaarGiven: 'নতুন ধার দেওয়া',
      udhaarRecovered: 'বাকি আদায়',
      topSellingItem: 'আজ সবচেয়ে বেশি বিক্রি',
      noSalesYet: 'আজ এখনও কোনো বিক্রি হয়নি',
      exportWhatsApp: 'WhatsApp-এ আজকের হিসাব পাঠান',
    },
  },
};
