import {
  Customer,
  DraftBillItem,
  ParsedCommandResult,
  PaymentMode,
  Product,
  UnitType,
} from '../types/saybill';
import { storageService } from './integrations';
import { findMatchingProducts, parseVoiceCommand as parseVoiceCommandLocal } from '../utils/voiceParser';

export interface GeminiParsedItem {
  productId?: string | null;
  spokenName?: string;
  quantity?: number | null;
  unit?: UnitType | null;
  ambiguousOptions?: string[] | null;
}

export interface GeminiVoiceResponse {
  intent:
    | 'bill'
    | 'direct_udhaar'
    | 'repayment'
    | 'balance_check'
    | 'stock_check'
    | 'low_stock_query'
    | 'restock'
    | 'inventory_restock';
  customerName?: string | null;
  paymentMode?: PaymentMode | null;
  directAmount?: number | null;
  items?: GeminiParsedItem[];
  restockItems?: string[];
  clarificationNeeded?: { type: string; message: string } | null;
}

export interface HybridParseOutput {
  result: ParsedCommandResult;
  engine: 'gemini-flash' | 'local-fallback';
  error?: string;
}

function titleCase(str: string): string {
  return str
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function matchCustomerFuzzy(name: string | null | undefined, customers: Customer[]): Customer | undefined {
  if (!name) return undefined;
  const cleaned = name.trim().toLowerCase();
  if (!cleaned || cleaned === 'walk-in customer') return undefined;
  const exact = customers.find((c) => c.name.toLowerCase() === cleaned);
  if (exact) return exact;
  const first = cleaned.split(/\s+/)[0];
  if (first.length >= 3) {
    return customers.find((c) => c.name.toLowerCase().split(/\s+/)[0] === first);
  }
  return undefined;
}

function mapGeminiJsonToResult(
  data: GeminiVoiceResponse,
  rawText: string,
  catalog: Product[],
  customers: Customer[]
): ParsedCommandResult | null {
  const matchedCustomer = matchCustomerFuzzy(data.customerName, customers);
  const customerName = matchedCustomer
    ? matchedCustomer.name
    : data.customerName?.trim()
    ? titleCase(data.customerName)
    : 'Walk-in Customer';

  switch (data.intent) {
    case 'balance_check':
      return {
        kind: 'udhaar_query',
        rawText,
        customerName: matchedCustomer?.name ?? (customerName === 'Walk-in Customer' ? 'Customer' : customerName),
        matchedCustomer,
      };

    case 'repayment':
      return {
        kind: 'repayment',
        rawText,
        customerName: matchedCustomer?.name ?? customerName,
        matchedCustomer,
        amount: typeof data.directAmount === 'number' && data.directAmount > 0 ? data.directAmount : null,
        paymentMode: data.paymentMode === 'upi' ? 'upi' : 'cash',
      };

    case 'direct_udhaar': {
      const amount = typeof data.directAmount === 'number' ? data.directAmount : 0;
      if (amount <= 0 || customerName === 'Walk-in Customer') return null;
      return {
        kind: 'direct_udhaar',
        rawText,
        customerName,
        matchedCustomer,
        isNewCustomer: !matchedCustomer,
        amount,
        paymentMode: 'udhaar',
        note: 'Direct Udhaar Entry',
      };
    }

    case 'low_stock_query':
      return {
        kind: 'low_stock_query',
        rawText,
      };

    case 'stock_check': {
      const first = data.items?.[0];
      const matched = first?.productId
        ? catalog.find((p) => p.id === first.productId)
        : first?.spokenName
        ? findMatchingProducts(first.spokenName, catalog)[0]
        : undefined;
      const ambig = first?.ambiguousOptions?.length
        ? catalog.filter((p) => first.ambiguousOptions!.includes(p.id))
        : undefined;
      return {
        kind: 'stock_query',
        rawText,
        queryTerm: first?.spokenName || rawText,
        matchedProduct: matched,
        ambiguousMatches: ambig && ambig.length > 1 ? ambig : undefined,
      };
    }

    case 'restock': {
      const first = data.items?.[0];
      const nameOrTerm = first?.spokenName || data.restockItems?.[0] || rawText;
      const matched = first?.productId
        ? catalog.find((p) => p.id === first.productId)
        : findMatchingProducts(nameOrTerm, catalog)[0];
      return {
        kind: 'restock_add',
        rawText,
        productName: matched ? matched.name : titleCase(nameOrTerm),
        matchedProduct: matched,
        quantity: typeof first?.quantity === 'number' && first.quantity > 0 ? first.quantity : 5,
        unit: matched ? matched.unit : first?.unit ?? 'kg',
      };
    }

    case 'inventory_restock': {
      const first = data.items?.[0];
      const nameOrTerm = first?.spokenName || rawText;
      const matched = first?.productId
        ? catalog.find((p) => p.id === first.productId)
        : findMatchingProducts(nameOrTerm, catalog)[0];
      const ambiguousMatches = first?.ambiguousOptions?.length
        ? catalog.filter((p) => first.ambiguousOptions!.includes(p.id))
        : undefined;
      return {
        kind: 'inventory_restock',
        rawText,
        productName: matched ? matched.name : titleCase(nameOrTerm),
        matchedProduct: matched,
        ambiguousMatches: ambiguousMatches && ambiguousMatches.length > 1 ? ambiguousMatches : undefined,
        quantity: typeof first?.quantity === 'number' && first.quantity > 0 ? first.quantity : null,
        unit: matched ? matched.unit : first?.unit ?? 'kg',
      };
    }

    case 'bill': {
      const items: DraftBillItem[] = (data.items || []).map((it, idx) => {
        const ambigProducts =
          it.ambiguousOptions && it.ambiguousOptions.length > 1
            ? catalog.filter((p) => it.ambiguousOptions!.includes(p.id))
            : [];
        if (ambigProducts.length > 1) {
          return {
            tempId: `gem-${idx}-${Date.now()}`,
            rawText: it.spokenName || '',
            quantity: typeof it.quantity === 'number' && it.quantity > 0 ? it.quantity : 1,
            unit: it.unit ?? null,
            ambiguousMatches: ambigProducts,
          };
        }

        const matchedProd = it.productId
          ? catalog.find((p) => p.id === it.productId)
          : it.spokenName
          ? findMatchingProducts(it.spokenName, catalog)[0]
          : undefined;

        if (!matchedProd) {
          return {
            tempId: `gem-${idx}-${Date.now()}`,
            rawText: it.spokenName || rawText,
            quantity: typeof it.quantity === 'number' && it.quantity > 0 ? it.quantity : 1,
            unit: it.unit ?? 'packet',
            missingField: 'product',
            unrecognizedName: titleCase(it.spokenName || 'Custom Item'),
          };
        }

        const qty = typeof it.quantity === 'number' && it.quantity > 0 ? it.quantity : null;
        const spokenUnit = it.unit ?? null;
        const hasUnitMismatch = spokenUnit !== null && spokenUnit !== matchedProd.unit;
        const unitMismatchWarning = hasUnitMismatch
          ? `Spoken "${qty ?? 1} ${spokenUnit}" — catalog sells ${
              matchedProd.packLabel ? `${matchedProd.packLabel} ` : ''
            }${matchedProd.unit} (₹${matchedProd.price}/${matchedProd.unit}). Please confirm pack qty.`
          : undefined;

        return {
          tempId: `gem-${idx}-${Date.now()}`,
          rawText: it.spokenName || matchedProd.name,
          product: matchedProd,
          quantity: qty,
          unit: matchedProd.unit,
          spokenUnit: hasUnitMismatch ? spokenUnit : undefined,
          unitMismatchWarning,
          missingField: qty === null ? 'quantity' : undefined,
        };
      });

      if (items.length === 0) return null;

      return {
        kind: 'bill',
        rawText,
        customerName,
        matchedCustomerId: matchedCustomer?.id,
        isNewCustomer: customerName !== 'Walk-in Customer' && !matchedCustomer,
        paymentMode: data.paymentMode === 'udhaar' || data.paymentMode === 'upi' ? data.paymentMode : 'cash',
        items,
        restockMentions: data.restockItems || [],
      };
    }

    default:
      return null;
  }
}

/**
 * Hybrid parser:
 * 1. Guards against low-confidence/empty noise first.
 * 2. If VITE_GEMINI_API_KEY or a saved Settings API key is present, calls gemini-2.5-flash for strict JSON extraction.
 * 3. Falls back seamlessly to the upgraded multilingual local regex + Levenshtein parser.
 */
export async function parseVoiceCommand(
  transcript: string,
  catalog: Product[],
  customers: Customer[],
  options?: { confidence?: number; ignoreNoise?: boolean }
): Promise<HybridParseOutput> {
  const localResult = parseVoiceCommandLocal(transcript, catalog, customers, options);
  if (localResult.kind === 'low_confidence_noise') {
    return { result: localResult, engine: 'local-fallback' };
  }
  if (localResult.kind === 'inventory_delete') {
    return { result: localResult, engine: 'local-fallback' };
  }

  const apiKey = storageService.getGeminiApiKey();
  if (!apiKey) {
    return { result: localResult, engine: 'local-fallback' };
  }

  try {
    const compactCatalog = catalog.map((p) => ({
      id: p.id,
      name: p.name,
      local: p.hindiName,
      unit: p.unit,
      pack: p.packLabel || p.unit,
      price: p.price,
      aliases: p.aliases.slice(0, 6),
    }));
    const compactCustomers = customers.map((c) => ({
      id: c.id,
      name: c.name,
      udhaarBalance: c.udhaarBalance,
    }));

    const prompt = `You are the voice command parser for SayBill, an Indian kirana store billing and udhaar app.
Parse the shopkeeper's utterance into STRICT JSON matching this exact TypeScript shape:
{
  "intent": "bill" | "direct_udhaar" | "repayment" | "balance_check" | "stock_check" | "low_stock_query" | "restock" | "inventory_restock",
  "customerName": string | null,
  "paymentMode": "cash" | "upi" | "udhaar",
  "directAmount": number | null,
  "items": [{ "productId": string | null, "spokenName": string, "quantity": number | null, "unit": "kg" | "litre" | "packet" | null, "ambiguousOptions": string[] | null }],
  "restockItems": string[],
  "clarificationNeeded": { "type": string, "message": string } | null
}

Rules:
- Understand Hinglish, Romanized Bengali, Devanagari (हिन्दी), Bengali script (বাংলা), and Indian English.
- Convert Indian quantity words: ek=1, do/dui=2, tin/teen=3, char=4, panch=5, adha/half/ardhek=0.5, pao=0.25 (kg), dedh=1.5. Convert grams/ml if product unit is kg/litre (500g = 0.5 kg).
- Fix phonetic STT errors: tata ti/t -> Tata Tea, shorsher tel/sarson tel -> Mustard Oil, parleji -> Parle-G, chini -> Loose Sugar, noon/namak -> Tata Salt.
- Handle Hinglish/Bengali customer & udhaar patterns: "<Name> ke khate mein", "<Name> ka khata", "<Name> er khata te", "<Name> kaku", "<Name> dada", "baki te lekho", "taka baki". Auto-set paymentMode="udhaar".
- If customer + amount + udhaar/khata/baki is spoken WITHOUT any grocery product, use intent="direct_udhaar" and set directAmount.
- If the user asks which items are low in stock, running low, or on the restock list (e.g., "low stock", "kam stock", "कम स्टॉक", "कौन-कौन से खत्म", "কম স্টক"), use intent="low_stock_query".
- For commands to add received quantity to current inventory (e.g. "restock 10 kg sugar", "add 5 packets Tata Salt", "sugar mein 15 kg stock add karo", "चीनी 10 किलो स्टॉक जोड़ो", "চিনি ১০ কেজি স্টক যোগ করো"), use intent="inventory_restock". Return the product, added quantity, and unit; do not assume a quantity if omitted. Use intent="restock" only for adding an item to a restock/order list.
- If multiple catalog products match equally (e.g. just "tata" or "dal"), return ambiguousOptions with their productIds.

Catalog: ${JSON.stringify(compactCatalog)}
Customers: ${JSON.stringify(compactCustomers)}
Utterance: ${JSON.stringify(transcript)}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        }),
      }
    );
    clearTimeout(timer);

    if (!res.ok) {
      let errDetail = `HTTP ${res.status}`;
      try {
        const errJson = (await res.json()) as { error?: { message?: string } };
        if (errJson?.error?.message) errDetail = errJson.error.message;
      } catch {
        // ignore JSON parse failure on error body
      }
      return {
        result: localResult,
        engine: 'local-fallback',
        error: `Gemini API failed (${errDetail}). Used local parser.`,
      };
    }

    const payload = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawJson = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJson) {
      return {
        result: localResult,
        engine: 'local-fallback',
        error: 'Gemini returned an empty response. Used local parser.',
      };
    }

    const parsedJson = JSON.parse(rawJson) as GeminiVoiceResponse;
    const mapped = mapGeminiJsonToResult(parsedJson, transcript, catalog, customers);
    if (!mapped) {
      return {
        result: localResult,
        engine: 'local-fallback',
        error: 'Gemini JSON did not match expected schema. Used local parser.',
      };
    }

    return { result: mapped, engine: 'gemini-flash' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network/CORS error';
    return {
      result: localResult,
      engine: 'local-fallback',
      error: `Gemini request error (${msg}). Used local parser.`,
    };
  }
}
