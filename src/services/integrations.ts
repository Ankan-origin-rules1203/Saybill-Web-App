/**
 * Dedicated mock & browser-native service integration layer (services/integrations.ts).
 *
 * Strictly separated from React UI state and NLP parsing:
 * - Browser SpeechSynthesis audio feedback (English / Hinglish)
 * - Browser Web Speech API microphone wrapper
 * - Wispr Flow note: Wispr Flow operates strictly at the OS/system dictation layer
 *   inserting text into the focused command input bar; no backend API or custom SDK is assumed.
 * - Demo-only WhatsApp formatted share preview (wa.me link)
 * - Demo-only UPI QR / deep-link intent modal payload
 * - LocalStorage persistence adapter
 */

import {
  AppLang,
  Customer,
  Product,
  RestockItem,
  SpeechLanguageMode,
  SpeechRecognitionLocale,
  Transaction,
} from '../types/saybill';
import {
  INITIAL_CUSTOMERS,
  INITIAL_PRODUCTS,
  INITIAL_RESTOCK_LIST,
  INITIAL_TRANSACTIONS,
} from '../data/sampleData';

const STORAGE_KEY = 'saybill_kirana_store_v5';
const GEMINI_KEY_STORAGE = 'saybill_gemini_api_key';
const LANG_STORAGE_KEY = 'saybill_lang';
const SHOP_UPI_STORAGE_KEY = 'saybill_shop_upi_id';

export interface PersistedStoreData {
  products: Product[];
  customers: Customer[];
  transactions: Transaction[];
  restockList: RestockItem[];
  languageMode: SpeechLanguageMode;
  recognitionLocale: SpeechRecognitionLocale;
  audioEnabled: boolean;
}

export const storageService = {
  load(): PersistedStoreData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return this.reset();
      }
      const parsed = JSON.parse(raw) as Partial<PersistedStoreData>;
      if (!Array.isArray(parsed.products) || !Array.isArray(parsed.customers)) {
        return this.reset();
      }
      const mergedProducts = parsed.products.map((existing) => {
        const def = INITIAL_PRODUCTS.find((p) => p.id === existing.id);
        if (!def) return existing;
        const mergedAliases = Array.from(new Set([...(existing.aliases ?? []), ...def.aliases]));
        return { ...existing, aliases: mergedAliases, displayName: existing.displayName ?? def.displayName };
      });
      for (const def of INITIAL_PRODUCTS) {
        if (!mergedProducts.some((p) => p.id === def.id)) {
          mergedProducts.push(def);
        }
      }
      return {
        products: mergedProducts,
        customers: parsed.customers,
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : INITIAL_TRANSACTIONS,
        restockList: Array.isArray(parsed.restockList) ? parsed.restockList : INITIAL_RESTOCK_LIST,
        languageMode: parsed.languageMode === 'hinglish' ? 'hinglish' : 'english',
        recognitionLocale:
          parsed.recognitionLocale === 'hi-IN' || parsed.recognitionLocale === 'bn-IN'
            ? parsed.recognitionLocale
            : 'en-IN',
        audioEnabled: parsed.audioEnabled !== false,
      };
    } catch {
      return this.reset();
    }
  },

  save(data: PersistedStoreData): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  },

  reset(): PersistedStoreData {
    const initial: PersistedStoreData = {
      products: INITIAL_PRODUCTS,
      customers: INITIAL_CUSTOMERS,
      transactions: INITIAL_TRANSACTIONS,
      restockList: INITIAL_RESTOCK_LIST,
      languageMode: 'english',
      recognitionLocale: 'en-IN',
      audioEnabled: true,
    };
    this.save(initial);
    return initial;
  },

  getGeminiApiKey(): string {
    const envKey = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_GEMINI_API_KEY;
    if (envKey && envKey.trim()) return envKey.trim();
    try {
      return window.localStorage.getItem(GEMINI_KEY_STORAGE)?.trim() || '';
    } catch {
      return '';
    }
  },

  setGeminiApiKey(key: string): void {
    try {
      const trimmed = key.trim();
      if (!trimmed) {
        window.localStorage.removeItem(GEMINI_KEY_STORAGE);
      } else {
        window.localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
      }
    } catch {
      // ignore
    }
  },

  getSavedAppLang(): AppLang | null {
    try {
      const val = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (val === 'en' || val === 'hi' || val === 'bn') return val;
      return null;
    } catch {
      return null;
    }
  },

  setSavedAppLang(lang: AppLang): void {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  },

  clearSavedAppLang(): void {
    try {
      window.localStorage.removeItem(LANG_STORAGE_KEY);
    } catch {
      // ignore
    }
  },

  getShopUpiId(): string {
    try {
      const saved = window.localStorage.getItem(SHOP_UPI_STORAGE_KEY)?.trim();
      return saved || demoUpiService.merchantVpa;
    } catch {
      return demoUpiService.merchantVpa;
    }
  },

  setShopUpiId(upiId: string): void {
    try {
      const trimmed = upiId.trim();
      if (!trimmed) {
        window.localStorage.removeItem(SHOP_UPI_STORAGE_KEY);
      } else {
        window.localStorage.setItem(SHOP_UPI_STORAGE_KEY, trimmed);
      }
    } catch {
      // ignore
    }
  },
};

/**
 * Browser SpeechSynthesis wrapper with English & Hinglish phrasing support.
 */
let speakGeneration = 0;
let cachedVoices: SpeechSynthesisVoice[] = [];
const voiceListeners = new Set<() => void>();
let activeAudio: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;

function stopActiveAudio(): void {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.src = '';
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (activeAudioUrl) {
    try {
      URL.revokeObjectURL(activeAudioUrl);
    } catch {
      // ignore
    }
    activeAudioUrl = null;
  }
}

function pcmBase64ToWavBlob(base64Pcm: string, mimeType = ''): Blob {
  const binary = atob(base64Pcm);
  const pcmBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    pcmBytes[i] = binary.charCodeAt(i);
  }

  const rateMatch = mimeType.match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);

  const header = new ArrayBuffer(44);
  const view = new DataView(header);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcmBytes.length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, pcmBytes.length, true);

  return new Blob([header, pcmBytes], { type: 'audio/wav' });
}

async function speakViaGeminiTts(
  text: string,
  apiKey: string,
  gen: number,
  onComplete?: () => void
): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
            },
          },
        }),
      }
    );
    clearTimeout(timer);

    if (!res.ok || gen !== speakGeneration) return false;

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            inlineData?: { data?: string; mimeType?: string };
          }>;
        };
      }>;
    };

    const inline = payload.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)
      ?.inlineData;
    if (!inline?.data || gen !== speakGeneration) return false;

    const wavBlob = pcmBase64ToWavBlob(inline.data, inline.mimeType || '');
    const url = URL.createObjectURL(wavBlob);
    stopActiveAudio();
    activeAudioUrl = url;
    const audio = new Audio(url);
    activeAudio = audio;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      stopActiveAudio();
      if (gen === speakGeneration) onComplete?.();
    };
    audio.onended = finish;
    audio.onerror = finish;

    await audio.play();
    return true;
  } catch {
    return false;
  }
}

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const v = window.speechSynthesis.getVoices();
  if (v.length > 0) {
    cachedVoices = v;
  }
  return cachedVoices.length > 0 ? cachedVoices : v;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      refreshVoices();
      voiceListeners.forEach((cb) => cb());
    });
  } else {
    window.speechSynthesis.onvoiceschanged = () => {
      refreshVoices();
      voiceListeners.forEach((cb) => cb());
    };
  }
}

function scoreVoice(voice: SpeechSynthesisVoice, targetLocale: string): number {
  const vLang = voice.lang.toLowerCase();
  const tLang = targetLocale.toLowerCase();
  const prefix = tLang.split('-')[0];
  let score = 0;
  if (vLang === tLang) score += 100;
  else if (vLang.startsWith(`${prefix}-`) || vLang === prefix) score += 60;
  else return -1;

  const name = voice.name.toLowerCase();
  if (name.includes('google') || name.includes('microsoft') || name.includes('natural')) {
    score += 30;
  }
  if (!voice.localService) score += 5;
  return score;
}

function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  targetLocale: string
): SpeechSynthesisVoice | undefined {
  let best: SpeechSynthesisVoice | undefined;
  let bestScore = -1;
  for (const v of voices) {
    const s = scoreVoice(v, targetLocale);
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }
  return best;
}

export const speechOutputService = {
  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  },

  hasNativeVoice(locale: SpeechRecognitionLocale): boolean {
    if (!this.isSupported()) return false;
    const voices = refreshVoices();
    return Boolean(pickBestVoice(voices, locale));
  },

  onVoicesChanged(cb: () => void): () => void {
    voiceListeners.add(cb);
    return () => {
      voiceListeners.delete(cb);
    };
  },

  stop(): void {
    speakGeneration += 1;
    stopActiveAudio();
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }
  },

  speak(
    text: string,
    locale: SpeechRecognitionLocale,
    enabled = true,
    onComplete?: () => void,
    fallbackText?: string
  ): void {
    speakGeneration += 1;
    const currentGen = speakGeneration;
    stopActiveAudio();

    if (!enabled || !text.trim()) {
      if (onComplete) {
        setTimeout(() => {
          if (currentGen === speakGeneration) onComplete();
        }, 250);
      }
      return;
    }

    const voices = this.isSupported() ? refreshVoices() : [];
    const exactVoice = pickBestVoice(voices, locale);
    const geminiKey = storageService.getGeminiApiKey();

    // If browser has no bn/hi voice AND Gemini API key is configured, speak natively via Gemini TTS
    if (!exactVoice && (locale === 'bn-IN' || locale === 'hi-IN') && geminiKey) {
      if (this.isSupported()) window.speechSynthesis.cancel();
      void speakViaGeminiTts(text, geminiKey, currentGen, onComplete).then((ok) => {
        if (!ok && currentGen === speakGeneration) {
          // Fall back to English speechSynthesis if Gemini TTS fails
          this.speakWithBrowser(fallbackText || text, 'en-IN', currentGen, onComplete);
        }
      });
      return;
    }

    if (!this.isSupported()) {
      if (onComplete) {
        setTimeout(() => {
          if (currentGen === speakGeneration) onComplete();
        }, 250);
      }
      return;
    }

    // Safe offline fallback: if browser lacks bn-IN (or hi-IN) voice, speak fallbackText using en-IN
    let spokenString = text;
    let chosenVoice = exactVoice;
    let utteranceLang: string = locale;

    if (!exactVoice && (locale === 'bn-IN' || locale === 'hi-IN')) {
      const safeVoice =
        pickBestVoice(voices, 'en-IN') ??
        pickBestVoice(voices, 'en') ??
        pickBestVoice(voices, 'hi-IN');
      chosenVoice = safeVoice;
      utteranceLang = safeVoice?.lang || 'en-IN';
      if (fallbackText && fallbackText.trim()) {
        spokenString = fallbackText;
      }
    } else if (exactVoice) {
      utteranceLang = exactVoice.lang;
    }

    this.speakWithBrowser(spokenString, utteranceLang, currentGen, onComplete, chosenVoice, locale);
  },

  speakWithBrowser(
    spokenString: string,
    utteranceLang: string,
    currentGen: number,
    onComplete?: () => void,
    chosenVoice?: SpeechSynthesisVoice,
    locale: SpeechRecognitionLocale = 'en-IN'
  ): void {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(spokenString);
      utterance.lang = utteranceLang;
      utterance.rate = locale === 'en-IN' ? 0.98 : 0.95;
      utterance.pitch = 1.0;
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      } else {
        const fallbackVoice = pickBestVoice(refreshVoices(), utteranceLang);
        if (fallbackVoice) utterance.voice = fallbackVoice;
      }

      if (onComplete) {
        let finished = false;
        const finish = () => {
          if (finished || currentGen !== speakGeneration) return;
          finished = true;
          clearTimeout(fallbackTimer);
          onComplete();
        };
        const fallbackTimer = setTimeout(
          finish,
          Math.min(12000, Math.max(2500, spokenString.length * 90))
        );
        utterance.onend = finish;
        utterance.onerror = finish;
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      if (onComplete && currentGen === speakGeneration) {
        setTimeout(onComplete, 250);
      }
    }
  },
};

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export interface SpeechRecognitionResultEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>>;
}

export const voiceInputService = {
  isWebSpeechSupported(): boolean {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  },

  createRecognition(locale: SpeechRecognitionLocale = 'en-IN'): SpeechRecognitionLike | null {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as Record<string, new () => SpeechRecognitionLike>;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return null;
    const rec = new Ctor();
    rec.lang = locale;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = false;
    return rec;
  },
};

/**
 * DEMO-ONLY WhatsApp Share Preview builder.
 * Generates a formatted wa.me URL & message preview; does NOT connect to WhatsApp Business API.
 */
export const demoWhatsAppService = {
  isLiveApiConnected: false,
  modeLabel: 'Demo Preview Only (wa.me intent — no live WhatsApp Business API)',

  buildReceiptMessage(
    tx: Transaction,
    shopName = 'Maa Annapurna Kirana Store',
    lang: AppLang = 'en'
  ): string {
    const dateStr = new Date(tx.createdAt).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    if (tx.type === 'repayment') {
      const modeHi = tx.paymentMode === 'cash' ? 'कैश' : 'UPI';
      const modeBn = tx.paymentMode === 'cash' ? 'নগদ' : 'UPI';
      if (lang === 'hi') {
        return [
          `*${shopName}* — उधार भुगतान रसीद`,
          `रसीद: ${tx.receiptNumber} | ${dateStr}`,
          `ग्राहक: ${tx.customerName}`,
          `जमा (${modeHi}): ₹${tx.totalAmount}`,
          `बाकी उधार: ₹${tx.updatedUdhaar ?? 0}`,
          ...(tx.overpayment && tx.overpayment > 0 ? [`वापसी / एडवांस: ₹${tx.overpayment}`] : []),
          `धन्यवाद 🙏`,
        ].join('\n');
      }
      if (lang === 'bn') {
        return [
          `*${shopName}* — বাকি জমার রসিদ`,
          `রসিদ: ${tx.receiptNumber} | ${dateStr}`,
          `গ্রাহক: ${tx.customerName}`,
          `জমা (${modeBn}): ₹${tx.totalAmount}`,
          `অবশিষ্ট বাকি: ₹${tx.updatedUdhaar ?? 0}`,
          ...(tx.overpayment && tx.overpayment > 0 ? [`ফেরত / অগ্রিম: ₹${tx.overpayment}`] : []),
          `ধন্যবাদ 🙏`,
        ].join('\n');
      }
      return [
        `*${shopName}* — Udhaar Payment Receipt`,
        `Receipt: ${tx.receiptNumber} | ${dateStr}`,
        `Customer: ${tx.customerName}`,
        `Paid (${tx.paymentMode.toUpperCase()}): ₹${tx.totalAmount}`,
        `Remaining Udhaar Balance: ₹${tx.updatedUdhaar ?? 0}`,
        ...(tx.overpayment && tx.overpayment > 0 ? [`Change / Advance: ₹${tx.overpayment}`] : []),
        `Thank you! Dhanyavaad 🙏`,
      ].join('\n');
    }

    const lines = tx.items.map((item, idx) =>
      item.productId === 'direct-udhaar'
        ? `${idx + 1}. ${item.productName} = ₹${item.lineTotal}`
        : `${idx + 1}. ${item.productName} (${item.displayQuantity ?? `${item.quantity} ${item.unit}`}) × ₹${item.unitPrice} = ₹${item.lineTotal}`
    );

    const footer =
      tx.cashPaid && tx.cashPaid > 0 && tx.paymentMode === 'udhaar'
        ? lang === 'hi'
          ? `नकद दिया: ₹${tx.cashPaid} | उधार में जुड़ा: ₹${tx.udhaarAdded ?? tx.totalAmount - tx.cashPaid} | कुल बाकी: ₹${tx.updatedUdhaar ?? 0}`
          : lang === 'bn'
          ? `নগদ দেওয়া: ₹${tx.cashPaid} | ধারে যোগ: ₹${tx.udhaarAdded ?? tx.totalAmount - tx.cashPaid} | মোট বাকি: ₹${tx.updatedUdhaar ?? 0}`
          : `Cash Paid: ₹${tx.cashPaid} | Added to Udhaar: ₹${tx.udhaarAdded ?? tx.totalAmount - tx.cashPaid} | Updated Balance: ₹${tx.updatedUdhaar ?? 0}`
        : tx.paymentMode === 'udhaar'
        ? lang === 'hi'
          ? `उधार में जुड़ा | नया बाकी: ₹${tx.updatedUdhaar ?? tx.totalAmount}`
          : lang === 'bn'
          ? `ধারে যোগ হয়েছে | মোট বাকি: ₹${tx.updatedUdhaar ?? tx.totalAmount}`
          : `Added to Udhaar | Updated Balance: ₹${tx.updatedUdhaar ?? tx.totalAmount}`
        : lang === 'hi'
        ? `भुगतान: ${tx.paymentMode === 'cash' ? 'कैश' : 'UPI'}`
        : lang === 'bn'
        ? `পেমেন্ট: ${tx.paymentMode === 'cash' ? 'নগদ' : 'UPI'}`
        : `Paid via ${tx.paymentMode.toUpperCase()}`;

    const headerTitle =
      lang === 'hi'
        ? `*${shopName}* — डिजिटल बिल`
        : lang === 'bn'
        ? `*${shopName}* — ডিজিটাল বিল`
        : `*${shopName}* — Digital Bill`;

    return [
      headerTitle,
      `${lang === 'hi' ? 'रसीद' : lang === 'bn' ? 'রসিদ' : 'Receipt'}: ${tx.receiptNumber} | ${dateStr}`,
      `${lang === 'hi' ? 'ग्राहक' : lang === 'bn' ? 'গ্রাহক' : 'Customer'}: ${tx.customerName}`,
      `----------------`,
      ...lines,
      `----------------`,
      `*${lang === 'hi' ? 'कुल' : lang === 'bn' ? 'মোট' : 'Total'}: ₹${tx.totalAmount}*`,
      footer,
      lang === 'hi' ? `खरीदारी के लिए धन्यवाद! 🙏` : lang === 'bn' ? `কেনাকাটার জন্য ধন্যবাদ! 🙏` : `Thank you for shopping! 🙏`,
    ].join('\n');
  },

  buildLowStockMessage(
    lowStockProducts: Product[],
    restockList: RestockItem[],
    lang: AppLang = 'en',
    shopName = 'Maa Annapurna Kirana Store'
  ): string {
    const locUnit = (u: string) =>
      lang === 'hi'
        ? u === 'kg'
          ? 'किलो'
          : u === 'litre'
          ? 'लीटर'
          : 'पैकेट'
        : lang === 'bn'
        ? u === 'kg'
          ? 'কেজি'
          : u === 'litre'
          ? 'লিটার'
          : 'প্যাকেট'
        : u;
    const leftWord = lang === 'hi' ? 'बाकी' : lang === 'bn' ? 'বাকি' : 'left';
    const pending = restockList.filter((r) => !r.ordered);
    const lines: string[] = [];
    if (pending.length > 0) {
      pending.forEach((item, idx) => {
        lines.push(`${idx + 1}. ${item.displayName?.[lang] ?? item.productName} — ${item.quantityToOrder} ${locUnit(item.unit)}`);
      });
    } else {
      lowStockProducts.forEach((p, idx) => {
        lines.push(`${idx + 1}. ${p.displayName?.[lang] ?? p.name} (${p.stock} ${locUnit(p.unit)} ${leftWord})`);
      });
    }
    const title =
      lang === 'hi'
        ? `*${shopName}* — रीस्टॉक लिस्ट`
        : lang === 'bn'
        ? `*${shopName}* — রিস্টক তালিকা`
        : `*${shopName}* — Restock List`;
    return [title, '----------------', ...lines].join('\n');
  },

  buildWaMeUrl(message: string, phone?: string): string {
    const digits = (phone || '').replace(/\D/g, '');
    const target = digits.length === 10 ? `91${digits}` : digits;
    const encoded = encodeURIComponent(message);
    return target ? `https://wa.me/${target}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  },

  buildDukaanBandSummary(
    stats: {
      cashCollected: number;
      upiCollected: number;
      newUdhaarGiven: number;
      udhaarRecovered: number;
      topItemLabel: string;
    },
    lang: AppLang = 'en',
    shopName = 'Maa Annapurna Kirana Store'
  ): string {
    const dateStr = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    if (lang === 'hi') {
      return [
        `*${shopName}* — दुकान बंद हिसाब (${dateStr})`,
        `----------------`,
        `कैश आया: ₹${stats.cashCollected}`,
        `UPI आया: ₹${stats.upiCollected}`,
        `नया उधार दिया: ₹${stats.newUdhaarGiven}`,
        `उधार वापस आया: ₹${stats.udhaarRecovered}`,
        `सबसे ज़्यादा बिका: ${stats.topItemLabel}`,
        `----------------`,
        `SayBill द्वारा तैयार 🙏`,
      ].join('\n');
    }
    if (lang === 'bn') {
      return [
        `*${shopName}* — দোকান বন্ধের হিসাব (${dateStr})`,
        `----------------`,
        `নগদ এসেছে: ₹${stats.cashCollected}`,
        `UPI এসেছে: ₹${stats.upiCollected}`,
        `নতুন ধার দেওয়া: ₹${stats.newUdhaarGiven}`,
        `বাকি আদায়: ₹${stats.udhaarRecovered}`,
        `সবচেয়ে বেশি বিক্রি: ${stats.topItemLabel}`,
        `----------------`,
        `SayBill দ্বারা তৈরি 🙏`,
      ].join('\n');
    }
    return [
      `*${shopName}* — Dukaan Band Closing (${dateStr})`,
      `----------------`,
      `Cash Collected: ₹${stats.cashCollected}`,
      `UPI Collected: ₹${stats.upiCollected}`,
      `New Udhaar Given: ₹${stats.newUdhaarGiven}`,
      `Udhaar Recovered: ₹${stats.udhaarRecovered}`,
      `Top-Selling Item: ${stats.topItemLabel}`,
      `----------------`,
      `Generated with SayBill 🙏`,
    ].join('\n');
  },
};

/**
 * Dynamic UPI Payment Intent & QR generator.
 */
export const demoUpiService = {
  isLiveBankingConnected: false,
  modeLabel: 'Dynamic UPI QR & Intent (Scan with GPay / PhonePe / Paytm)',
  merchantVpa: 'kirana.saybill@okaxis',
  merchantName: 'Maa Annapurna Kirana Store',

  buildUpiIntentUri(amount: number, note: string, customVpa?: string): string {
    const vpa = customVpa?.trim() || storageService.getShopUpiId();
    const params = new URLSearchParams({
      pa: vpa,
      pn: this.merchantName,
      am: amount.toFixed(2),
      cu: 'INR',
      tn: note.slice(0, 45),
    });
    return `upi://pay?${params.toString()}`;
  },
};
