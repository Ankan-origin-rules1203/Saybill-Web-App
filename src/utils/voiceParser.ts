import {
  Customer,
  DraftBillItem,
  ParsedCommandResult,
  PaymentMode,
  Product,
  UnitType,
} from '../types/saybill';
import {
  FILLER_VERBS_PATTERN,
  NUMBER_WORDS,
  PAYMENT_KEYWORDS,
  REPAYMENT_VERBS,
  RESTOCK_VERBS,
  STOCK_QUERY_CUES,
  UNIT_SYNONYMS,
  levenshtein,
  normalizeMultilingualText,
} from './multilingualDict';

function titleCase(str: string): string {
  return str
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

const INVENTORY_DELETE_ACTION_PATTERN =
  /(?:\b(?:remove|delete|discard|hatao|hata|hatado|hata\s+do|nikalo|nikal|nikal\s+do|mita\s+do|mitao|bad\s+dao|bad\s+karo|muche\s+felo|muche\s+dao|soriye\s+dao|sorao)\b|हटा\s*दो|हटाओ|हटाएं|निकाल\s*दो|निकालो|डिलीट(?:\s*करो)?|मिटा\s*दो|मिटाओ|বাদ\s*দাও|বাদ\s*করো|মুছে\s*ফেলো|মুছে\s*ফেলুন|মুছে\s*দাও|সরিয়ে\s*দাও|সরাও|ডিলিট\s*করো|মুছো)/i;
const INVENTORY_DELETE_ACTION_GLOBAL_PATTERN = new RegExp(
  INVENTORY_DELETE_ACTION_PATTERN.source,
  'gi'
);

function extractInventoryDeleteProductName(rawText: string): string {
  return normalizeMultilingualText(
    rawText.replace(INVENTORY_DELETE_ACTION_GLOBAL_PATTERN, ' ')
  )
    .replace(
      /\b(?:from|in|into|to)\s+(?:the\s+)?(?:inventory|restock|stock|list)\b/gi,
      ' '
    )
    .replace(
      /\b(?:inventory|restock|stock|list|the|ko|se|mein|me|ke|ka|ki|theke|karo|kar)\b/gi,
      ' '
    )
    .replace(/(?:को|से|में|का|के|की|থেকে)/g, ' ')
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const CUSTOMER_STOP_WORDS = new Set([
  'ji',
  'bhai',
  'sahab',
  'ne',
  'ka',
  'ki',
  'ke',
  'ko',
  'for',
  'er',
  'r',
  'te',
  'kaku',
  'kaka',
  'dada',
  'didi',
  'mashi',
  'masi',
  'mama',
  'uncle',
  'aunty',
  'chacha',
  'bhaiya',
  'काका',
  'अंकल',
  'चाचा',
  'भैया',
  'जी',
  'ने',
  'का',
  'के',
  'की',
  'को',
  'कাকু',
  'আঙ্কেল',
  'কাকা',
  'দাদা',
  'দিদি',
  'এর',
  'কে',
]);

const PRODUCT_STOP_WORDS = new Set([
  'mein', 'me', 'te', 'er', 'r', 'ka', 'ki', 'ke', 'ko', 'ne', 'se', 'ar', 'aur', 'and',
  'kaun', 'kon', 'kya', 'what', 'which', 'is', 'are', 'the', 'in', 'on', 'for', 'of', 'list',
  'kam', 'kom', 'stock', 'hai', 'ache', 'koto', 'kitna', 'running', 'low', 'khatam', 'shesh',
  'diye', 'diya', 'dilo', 'diyeche', 'diyechen', 'jama', 'shodh', 'chukaye', 'paid', 'gave',
  'kaka', 'kaku', 'uncle', 'chacha', 'bhaiya', 'dada', 'didi', 'aunty', 'ji',
  'rupees', 'rupaye', 'taka', 'rs', 'paise',
]);

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasUnicodePhrase(haystack: string, phrase: string): boolean {
  const esc = escapeRegExp(phrase);
  const re = new RegExp(`(?:^|[\\s,.;:!?()"'\\-।])${esc}(?=$|[\\s,.;:!?()"'\\-।])`, 'i');
  return re.test(haystack);
}

function matchCustomer(rawName: string, customers: Customer[]): Customer | undefined {
  const cleaned = rawName
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return undefined;

  // 1. Exact full match against name or aliases
  const exact = customers.find(
    (c) =>
      c.name.toLowerCase() === cleaned ||
      c.aliases?.some((a) => a.toLowerCase() === cleaned)
  );
  if (exact) return exact;

  // 2. Partial/prefix match across name + aliases (ignoring honorifics)
  const tokens = cleaned.split(/\s+/).filter((t) => !CUSTOMER_STOP_WORDS.has(t));
  if (tokens.length === 0) return undefined;

  return customers.find((c) => {
    const candidateTerms = [c.name, ...(c.aliases ?? [])]
      .join(' ')
      .toLowerCase()
      .split(/\s+/)
      .filter((ct) => !CUSTOMER_STOP_WORDS.has(ct));
    return tokens.some(
      (t) =>
        t.length >= 2 &&
        candidateTerms.some((ct) => ct === t || (t.length >= 3 && ct.startsWith(t)))
    );
  });
}

export function findMatchingProducts(phrase: string, products: Product[]): Product[] {
  const preCleaned = normalizeMultilingualText(phrase)
    .replace(FILLER_VERBS_PATTERN, ' ')
    .replace(
      /(?:^|\s)(कौन|से|कम|स्टॉक|है|ने|दिए|दिया|काका|अंकल|खत्म|কোন|কম|স্টক|আছে|দিল|কাকু|আঙ্কেল|শেষ|এর|কে)(?=$|\s)/g,
      ' '
    )
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const cleaned = preCleaned
    .split(/\s+/)
    .filter((tok) => tok && !PRODUCT_STOP_WORDS.has(tok.toLowerCase()))
    .join(' ')
    .trim();

  if (!cleaned) return [];

  // 1. Exact alias or exact name match
  const exactMatches = products.filter((p) => {
    const nameNorm = normalizeMultilingualText(p.name);
    const hindiNorm = normalizeMultilingualText(p.hindiName);
    if (nameNorm === cleaned || hindiNorm === cleaned) return true;
    return p.aliases.some((alias) => normalizeMultilingualText(alias) === cleaned);
  });
  if (exactMatches.length > 0) return exactMatches;

  // 2. Ambiguous brand/group check (e.g., "tata" -> Tata Salt & Tata Tea, "dal" -> Toor Dal & Masoor Dal)
  const phraseTokens = cleaned.split(/\s+/).filter((t) => t.length >= 2);
  if (phraseTokens.length === 0) return [];

  const tokenMatches = products.filter((p) => {
    const searchable = [p.name, p.hindiName, ...p.aliases]
      .map((s) => normalizeMultilingualText(s))
      .join(' ');

    return phraseTokens.every((tok) => searchable.includes(tok));
  });

  if (tokenMatches.length > 0) return tokenMatches;

  // 3. Soft alias containment on word boundaries (e.g. "loose sugar" or "parle-g 10rs")
  const softMatches = products.filter((p) =>
    p.aliases.some((alias) => {
      const aNorm = normalizeMultilingualText(alias);
      if (aNorm.length < 3) return false;
      const esc = aNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${esc}\\b`, 'i').test(cleaned) || aNorm === cleaned;
    })
  );
  if (softMatches.length > 0) return softMatches;

  // 4. Fuzzy Levenshtein match against product names & aliases for minor STT typos
  if (cleaned.length >= 5 && phraseTokens.length <= 2) {
    let bestDist = Infinity;
    const scored: Array<{ product: Product; dist: number }> = [];

    for (const p of products) {
      const candidates = [p.name, p.hindiName, ...p.aliases]
        .map((c) => normalizeMultilingualText(c))
        .filter((c) => c.length >= 4);

      let minProductDist = Infinity;
      let bestCandLen = cleaned.length;
      for (const cand of candidates) {
        const d = levenshtein(cleaned, cand);
        if (d < minProductDist) {
          minProductDist = d;
          bestCandLen = cand.length;
        }
      }

      const maxAllowed = cleaned.length <= 6 ? 1 : 2;
      const similarity = 1 - minProductDist / Math.max(cleaned.length, bestCandLen);
      if (minProductDist <= maxAllowed && similarity >= 0.72) {
        scored.push({ product: p, dist: minProductDist });
        if (minProductDist < bestDist) bestDist = minProductDist;
      }
    }

    if (scored.length > 0) {
      return scored.filter((s) => s.dist === bestDist).map((s) => s.product);
    }
  }

  return [];
}

export function extractQuantityAndUnit(clause: string): {
  quantity: number | null;
  unit: UnitType | null;
  displayQuantity?: string;
  remainder: string;
} {
  const normalized = normalizeMultilingualText(clause);
  const tokens = normalized.split(/\s+/).filter(Boolean);

  let quantity: number | null = null;
  let unit: UnitType | null = null;
  let displayQuantity: string | undefined;
  const remainingTokens: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]
      .replace(/[,;!?]/g, '')
      .replace(/(?<!\d)\.|\.(?!\d)/g, '');

    // Handle combined token like "2kg", "500g", "1l", "250ml"
    const combinedMatch = tok.match(/^(\d+(?:\.\d+)?)([a-z]+)$/);
    if (combinedMatch && UNIT_SYNONYMS[combinedMatch[2]]) {
      const num = parseFloat(combinedMatch[1]);
      const unitInfo = UNIT_SYNONYMS[combinedMatch[2]];
      quantity = Number((num * unitInfo.multiplier).toFixed(3));
      unit = unitInfo.unit;
      if (unitInfo.label === 'pao') {
        displayQuantity = `${num} pao (${Math.round(quantity * 1000)}g)`;
      } else if (unitInfo.multiplier < 1) {
        displayQuantity = `${num}${combinedMatch[2]}`;
      }
      continue;
    }

    // Numeric token
    if (/^\d+(?:\.\d+)?$/.test(tok) && quantity === null) {
      quantity = parseFloat(tok);
      continue;
    }

    // Number word token
    if (NUMBER_WORDS[tok] !== undefined && quantity === null) {
      quantity = NUMBER_WORDS[tok];
      continue;
    }

    // Unit token (only consume if we don't already have a unit or right after quantity)
    if (UNIT_SYNONYMS[tok] && unit === null) {
      const unitInfo = UNIT_SYNONYMS[tok];
      unit = unitInfo.unit;
      const baseQty: number = quantity ?? 1;
      if (quantity === null && unitInfo.label === 'pao') {
        quantity = 0.25;
        displayQuantity = '1 pao (250g)';
      } else if (unitInfo.multiplier !== 1) {
        quantity = Number((baseQty * unitInfo.multiplier).toFixed(3));
        if (unitInfo.label === 'pao') {
          displayQuantity = `${baseQty} pao (${Math.round(quantity * 1000)}g)`;
        } else {
          displayQuantity = `${baseQty} ${tok}`;
        }
      }
      continue;
    }

    // Skip filler & currency words inside item clause
    if (
      [
        'of',
        'ka',
        'ki',
        'ke',
        'er',
        'r',
        'te',
        'wala',
        'give',
        'add',
        'stock',
        'restock',
        'restocking',
        'karo',
        'please',
        'aur',
        'ar',
        'ebong',
        'de',
        'do',
        'dedo',
        'dao',
        'diyo',
        'likh',
        'likho',
        'lekho',
        'rupees',
        'taka',
        'mein',
        'me',
        'khata',
        'udhaar',
        'baaki',
      ].includes(tok)
    ) {
      continue;
    }

    remainingTokens.push(tok);
  }

  return {
    quantity,
    unit,
    displayQuantity,
    remainder: remainingTokens.join(' ').trim(),
  };
}

const NON_CUSTOMER_WORDS = new Set([
  'add',
  'put',
  'give',
  'check',
  'udhaar',
  'udhar',
  'baaki',
  'baki',
  'khata',
  'khate',
  'cash',
  'upi',
  'tata',
  'sugar',
  'chini',
  'loose',
  'mustard',
  'parle',
  'parle-g',
  'milk',
  'atta',
  'rice',
  'dal',
]);

function getHonorificRegexPart(): string {
  return '(?:uncle|aunty|didi|bhaiya|chacha|kaku|kaka|dada|mashi|masi|mama|ji)';
}

function extractCustomerFromClause(
  segment: string,
  customers: Customer[],
  products: Product[] = []
): { customerName: string; matchedCustomer?: Customer; remaining: string; hadKhataCue?: boolean } {
  const trimmed = segment.trim();
  const hPart = getHonorificRegexPart();

  // 1. Check Hinglish & Bengali khata/account patterns (supports Unicode names + combining marks):
  const khataMatch = trimmed.match(
    new RegExp(
      `^([\\p{L}\\p{M}]+(?:\\s+${hPart})?)\\s+(?:(?:ke|ka|ki|er|r)\\s+)?(?:khate|khata|khatay|account|hisaab|hisab)(?:\\s+(?:mein|me|main|te|pe|par|per))?\\b[\\s,:-]*(.*)$`,
      'iu'
    )
  );
  if (khataMatch && !NON_CUSTOMER_WORDS.has(khataMatch[1].toLowerCase().split(/\s+/)[0])) {
    const matched = matchCustomer(khataMatch[1], customers);
    return {
      customerName: matched ? matched.name : titleCase(khataMatch[1]),
      matchedCustomer: matched,
      remaining: khataMatch[2].trim(),
      hadKhataCue: true,
    };
  }

  // 2. Check "<Name> ko ..." / "<Name> ne ..."
  const koMatch = trimmed.match(
    new RegExp(`^([\\p{L}\\p{M}]+(?:\\s+${hPart})?)\\s+(?:ko|ne)\\b[\\s,:-]*(.*)$`, 'iu')
  );
  if (koMatch && !NON_CUSTOMER_WORDS.has(koMatch[1].toLowerCase().split(/\s+/)[0])) {
    const matched = matchCustomer(koMatch[1], customers);
    return {
      customerName: matched ? matched.name : titleCase(koMatch[1]),
      matchedCustomer: matched,
      remaining: koMatch[2].trim(),
    };
  }

  // 3. Check if the first comma-separated segment is purely a customer name (no digits or product units)
  const commaParts = trimmed.split(',').map((s) => s.trim());
  if (commaParts.length > 1) {
    const firstPart = commaParts[0];
    const hasNumber = /\d/.test(firstPart) || firstPart.toLowerCase().split(/\s+/).some((w) => NUMBER_WORDS[w] !== undefined);
    const hasUnit = firstPart.toLowerCase().split(/\s+/).some((w) => UNIT_SYNONYMS[w] !== undefined);
    if (!hasNumber && !hasUnit && firstPart.length >= 2 && firstPart.length <= 35) {
      const cleanedName = firstPart
        .replace(/^(for|to|customer|bill for)\s+/i, '')
        .replace(/\s+(ko|ka|ki|ke|ne|er|r)$/i, '')
        .trim();
      const matched = matchCustomer(cleanedName, customers);
      return {
        customerName: matched ? matched.name : titleCase(cleanedName),
        matchedCustomer: matched,
        remaining: commaParts.slice(1).join(', ').trim(),
      };
    }
  }

  // 4. Check if any known customer name or alias appears at the start
  for (const c of customers) {
    const lower = trimmed.toLowerCase();
    const candidates = [c.name, ...(c.aliases ?? [])]
      .map((s) => s.toLowerCase())
      .sort((a, b) => b.length - a.length);

    for (const cand of candidates) {
      if (lower.startsWith(cand)) {
        const after = trimmed.slice(cand.length);
        if (!after || /^[\s,:-]/.test(after)) {
          const rest = after
            .replace(new RegExp(`^\\s*${hPart}\\b`, 'iu'), '')
            .replace(/^[\s,:-]+/, '');
          return { customerName: c.name, matchedCustomer: c, remaining: rest };
        }
      }
    }
  }

  // 5. Check "<Name> <Honorific> ..." for unseen customers (supports Unicode Bengali/Devanagari names)
  const honorificMatch = trimmed.match(
    new RegExp(`^([\\p{L}\\p{M}]+\\s+${hPart})\\b[\\s,:-]*(.*)$`, 'iu')
  );
  if (honorificMatch && !NON_CUSTOMER_WORDS.has(honorificMatch[1].toLowerCase().split(/\s+/)[0])) {
    const matched = matchCustomer(honorificMatch[1], customers);
    return {
      customerName: matched ? matched.name : titleCase(honorificMatch[1]),
      matchedCustomer: matched,
      remaining: honorificMatch[2].trim(),
    };
  }

  // 6. Check "for <Name>" pattern
  const forMatch = trimmed.match(
    new RegExp(`^(?:for|to)\\s+([\\p{L}\\p{M}]+(?:\\s+${hPart})?)\\b[\\s,]*(.*)$`, 'iu')
  );
  if (forMatch) {
    const matched = matchCustomer(forMatch[1], customers);
    return {
      customerName: matched ? matched.name : titleCase(forMatch[1]),
      matchedCustomer: matched,
      remaining: forMatch[2].trim(),
    };
  }

  // 7. Leading words before the first quantity, unit, or known product (e.g. "अमित 5 किलो...", "राजू भाई 3 पैकेट...")
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  let splitIdx = 0;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i].replace(/[,.;:!?।]/g, '').toLowerCase();
    if (!tok) break;
    if (
      /^\d+(?:\.\d+)?$/.test(tok) ||
      /^\d+(?:\.\d+)?[a-z]+$/.test(tok) ||
      NUMBER_WORDS[tok] !== undefined ||
      UNIT_SYNONYMS[tok] !== undefined ||
      NON_CUSTOMER_WORDS.has(tok) ||
      findMatchingProducts(tok, products).length > 0
    ) {
      break;
    }
    splitIdx = i + 1;
  }
  if (splitIdx >= 1 && splitIdx <= 3 && splitIdx < tokens.length) {
    const rawCandidate = tokens
      .slice(0, splitIdx)
      .join(' ')
      .replace(/[,.;:!?।]+$/g, '')
      .replace(/\s+(ko|ka|ki|ke|ne|er|r)$/i, '')
      .trim();
    if (rawCandidate.length >= 2 && !NON_CUSTOMER_WORDS.has(rawCandidate.toLowerCase())) {
      const matched = matchCustomer(rawCandidate, customers);
      return {
        customerName: matched ? matched.name : titleCase(rawCandidate),
        matchedCustomer: matched,
        remaining: tokens.slice(splitIdx).join(' ').trim(),
      };
    }
  }

  return { customerName: 'Walk-in Customer', remaining: trimmed };
}

function isGarbledOrNoisy(rawText: string, confidence?: number): boolean {
  const t = rawText.trim();
  if (!t || t.length < 2) return true;
  if (/^(\[noise\]|\.{2,}|hmm+|uh+|umm+)$/i.test(t)) return true;
  if (/\b(uh+|umm+|mumble)\b/i.test(t) && confidence !== undefined && confidence > 0 && confidence < 0.45) {
    return true;
  }
  // If Web Speech API distinguished meaningful words or numbers, always accept the transcript.
  const wordCount = t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const hasDigit = /\d/.test(t);
  if (wordCount >= 2 || hasDigit) return false;
  // Only flag noise when the transcript is a single unclear token with very low confidence or no letters.
  if (wordCount === 0) return true;
  if (confidence !== undefined && confidence > 0 && confidence < 0.22) return true;
  return false;
}

export function parseVoiceCommand(
  rawText: string,
  products: Product[],
  customers: Customer[],
  options?: { confidence?: number; ignoreNoise?: boolean }
): ParsedCommandResult {
  if (!options?.ignoreNoise && isGarbledOrNoisy(rawText, options?.confidence)) {
    return {
      kind: 'low_confidence_noise',
      rawText,
      confidence: options?.confidence ?? 0.38,
    };
  }

  const normalized = normalizeMultilingualText(rawText);

  // 0. Check Voice Undo: "undo", "galti", "गलती", "wapas", "वापस", "ভুল হয়েছে"
  const hasGroceryUnitsForUndo = Object.keys(UNIT_SYNONYMS).some((u) =>
    new RegExp(`\\b${u}\\b`, 'i').test(normalized)
  );
  if (
    !hasGroceryUnitsForUndo &&
    /(?:^|\s)(?:undo|galti|wapas|revert|गलती|वापस|ভুল\s*হয়েছে|ভুল)(?=$|\s|[?!.,।])/i.test(
      `${rawText} ${normalized}`
    )
  ) {
    return {
      kind: 'undo',
      rawText,
    };
  }

  // Remove/delete inventory items before restock parsing (e.g. "remove sugar from restock").
  if (
    INVENTORY_DELETE_ACTION_PATTERN.test(rawText) ||
    INVENTORY_DELETE_ACTION_PATTERN.test(normalized)
  ) {
    const productName = extractInventoryDeleteProductName(rawText);
    const matches = findMatchingProducts(productName, products);
    const matchedProduct = matches.length === 1 ? matches[0] : undefined;
    return {
      kind: 'inventory_delete',
      rawText,
      productName: matchedProduct?.name ?? titleCase(productName),
      matchedProduct,
      ambiguousMatches: matches.length > 1 ? matches : undefined,
    };
  }

  // 1. Check Udhaar Query: "Ramesh uncle ka baaki kitna hai?" / "Ramesh kaku r baki koto?"
  const hasAnyNumber = /\b\d+(?:\.\d+)?\b/.test(normalized);
  const isUdhaarQuery =
    /(baaki|udhaar|balance|hisab|khata).*(kitna|koto|how much|check|hai|batao)|\b(kitna|koto)\s+(?:rupees\s+)?(baaki|udhaar)\b/i.test(
      normalized
    ) ||
    (normalized.includes('baaki') &&
      !hasAnyNumber &&
      !REPAYMENT_VERBS.some((v) => normalized.includes(v)));

  const hasGroceryUnits = Object.keys(UNIT_SYNONYMS).some((u) => new RegExp(`\\b${u}\\b`, 'i').test(normalized));

  if (isUdhaarQuery && !hasGroceryUnits) {
    const cleanedCust = normalized
      .replace(
        /\b(ka|ki|ke|er|r|te|baaki|udhaar|kitna|koto|hai|ache|rupees|balance|check|how|much|owes|pending|please|tell|me)\b/g,
        ' '
      )
      .replace(/[?!.,]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const matchedCustomer = matchCustomer(cleanedCust, customers);
    return {
      kind: 'udhaar_query',
      rawText,
      customerName: matchedCustomer ? matchedCustomer.name : titleCase(cleanedCust || 'Customer'),
      matchedCustomer,
    };
  }

  // 2. Check Repayment: "Ramesh uncle paid 300 rupees cash" / "रमेश काका ने 200 रुपए दिए"
  const rawLower = rawText.toLowerCase();
  const hasRepaymentVerb = REPAYMENT_VERBS.some(
    (v) => hasUnicodePhrase(normalized, v) || hasUnicodePhrase(rawLower, v)
  );
  if (hasRepaymentVerb && !hasGroceryUnits) {
    const amountMatch = normalized.match(/\b(\d+(?:\.\d+)?)\b/);
    let amount: number | null = amountMatch ? parseFloat(amountMatch[1]) : null;
    if (amount === null) {
      for (const word of normalized.split(/\s+/)) {
        if (NUMBER_WORDS[word] !== undefined) {
          amount = NUMBER_WORDS[word];
          break;
        }
      }
    }
    const paymentMode: 'cash' | 'upi' = PAYMENT_KEYWORDS.upi.some((k) => normalized.includes(k))
      ? 'upi'
      : 'cash';

    const verbAlternation = REPAYMENT_VERBS.map(escapeRegExp).join('|');
    const custPart = normalized
      .replace(/\b(\d+(?:\.\d+)?)\b/g, ' ')
      .replace(
        new RegExp(
          `(?:^|\\s)(?:${verbAlternation}|rupees|rupaye|taka|rs|cash|upi|ne|ka|ke|ki|ko|er|r|te|paid|in|by|रुपए|रुपये|টাকা|ने|का|के|की|को|এর|কে)(?=$|\\s)`,
          'gi'
        ),
        ' '
      )
      .replace(/[?!.,।]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const custWithoutHonorifics = custPart
      .split(/\s+/)
      .filter((tok) => tok && !CUSTOMER_STOP_WORDS.has(tok.toLowerCase()))
      .join(' ')
      .trim();

    const matchedCustomer =
      matchCustomer(custPart, customers) ??
      matchCustomer(custWithoutHonorifics, customers) ??
      matchCustomer(rawText, customers);

    return {
      kind: 'repayment',
      rawText,
      customerName: matchedCustomer
        ? matchedCustomer.name
        : titleCase(custWithoutHonorifics || custPart || 'Customer'),
      matchedCustomer,
      amount,
      paymentMode,
    };
  }

  // 2.5 Check Low-Stock Query: "low stock", "kam stock", "कम स्टॉक", "कौन-कौन से खत्म", "কম স্টক"
  const isLowStockQuery =
    /(low\s*stock|kam\s*stock|restock\s*list|kaun[\s-]*kaun\s*se|kaun\s*se\s+.*(?:kam|khatam|stock)|kon\s*kon\s+.*(?:kom|shesh|stock)|stock\s*kam|कम\s*स्टॉक|स्टॉक\s*कम|कौन[\s-]*कौन\s*से|कौन\s*से\s+.*(?:कम|खत्म|स्टॉक)|কম\s*স্টক|স্টক\s*কম|কোন\s*কোন\s+.*(?:কম|শেষ|স্টক))/i.test(
      `${rawText} ${normalized}`
    ) ||
    (/(khatam|खत्म|শেষ|running\s+low)/i.test(`${rawText} ${normalized}`) &&
      !hasGroceryUnits &&
      !/^(add|put|note)\b/i.test(normalized) &&
      !hasAnyNumber);

  if (isLowStockQuery) {
    return {
      kind: 'low_stock_query',
      rawText,
    };
  }

  // 3. Check pure Restock Add: "Add 5 kg loose dal to restock"
  const isPureRestock =
    /\b(to restock|in restock|restock list|wholesale list)\b/i.test(normalized) ||
    (/^(add|put|note)\b/i.test(normalized) && /\brestock\b/i.test(normalized));

  if (isPureRestock) {
    const stripped = normalized
      .replace(/\b(add|put|please|to|in|into|the|on|restock|list|wholesale|tomorrow)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const { quantity, unit, remainder } = extractQuantityAndUnit(stripped);
    const matches = findMatchingProducts(remainder, products);
    const matchedProduct = matches.length === 1 ? matches[0] : undefined;
    return {
      kind: 'restock_add',
      rawText,
      productName: matchedProduct ? matchedProduct.name : titleCase(remainder || stripped),
      matchedProduct,
      ambiguousMatches: matches.length > 1 ? matches : undefined,
      quantity,
      unit: matchedProduct ? matchedProduct.unit : unit ?? 'kg',
    };
  }

  // Explicit stock additions are distinct from adding an item to the wholesale restock list.
  const isInventoryRestock =
    /\brestock(?:ing)?\b/i.test(normalized) ||
    (/\b(?:add|jodo|jod)\b/i.test(normalized) &&
      (/\bstock\b/i.test(normalized) || /^add\b/i.test(normalized)));
  if (isInventoryRestock) {
    const { quantity, unit, remainder } = extractQuantityAndUnit(normalized);
    const matches = findMatchingProducts(remainder, products);
    const matchedProduct = matches.length === 1 ? matches[0] : undefined;
    return {
      kind: 'inventory_restock',
      rawText,
      productName: matchedProduct ? matchedProduct.name : titleCase(remainder || normalized),
      matchedProduct,
      ambiguousMatches: matches.length > 1 ? matches : undefined,
      quantity,
      unit: matchedProduct ? matchedProduct.unit : unit ?? 'kg',
    };
  }

  // 4. Check Stock Query: "Chini kitna bacha hai?"
  const isStockQuery = STOCK_QUERY_CUES.some((cue) => normalized.includes(cue));
  if (isStockQuery) {
    const stripped = normalized
      .replace(
        /\b(kitna|koto|bacha|ache|hai|how|much|is|are|left|remaining|stock|of|check|available|in|store|please)\b/gi,
        ' '
      )
      .replace(/[?!.,]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const matches = findMatchingProducts(stripped, products);
    return {
      kind: 'stock_query',
      rawText,
      queryTerm: stripped,
      matchedProduct: matches.length === 1 ? matches[0] : undefined,
      ambiguousMatches: matches.length > 1 ? matches : undefined,
    };
  }

  // 5. Voice Billing (with optional inline restock note & payment mode)
  let workingText = rawText.trim();
  const restockMentions: string[] = [];

  // Extract inline restock notes like ", and note mustard oil is running low."
  const restockPatterns = [
    /(?:,|\band\b|\baur\b|\.)*\s*(?:please\s*)?(?:note|remember|also)\s+(?:that\s+)?([a-zA-Z\s-]+?)\s+(?:is\s+)?(?:running\s+low|low\s+stock|khatam(?:\s+hone\s+wala\s+hai)?|kam\s+hai)\.?/gi,
    /(?:,|\band\b|\baur\b|\.)*\s*([a-zA-Z\s-]+?)\s+(?:is\s+running\s+low|khatam\s+hone\s+wala\s+hai|kam\s+hai)\.?/gi,
  ];

  for (const pat of restockPatterns) {
    workingText = workingText.replace(pat, (_full, itemPhrase: string) => {
      const cleanedItem = itemPhrase.trim();
      if (cleanedItem) {
        const matches = findMatchingProducts(cleanedItem, products);
        restockMentions.push(matches.length > 0 ? matches[0].name : titleCase(cleanedItem));
      }
      return '';
    });
  }

  // Detect payment mode & strip trailing "कैसे" (STT mishearing of "कैश") BEFORE customer/item extraction
  let paymentMode: PaymentMode = 'cash';
  const hasTrailingKaise = /(?:^|\s)कैसे[?!.,।]*$/i.test(workingText);
  if (hasTrailingKaise) {
    workingText = workingText.replace(/(?:^|\s)कैसे[?!.,।]*$/i, '').trim();
  }
  const normWorking = normalizeMultilingualText(workingText);
  if (PAYMENT_KEYWORDS.udhaar.some((k) => new RegExp(`\\b${k}\\b`, 'i').test(normWorking))) {
    paymentMode = 'udhaar';
  } else if (PAYMENT_KEYWORDS.upi.some((k) => new RegExp(`\\b${escapeRegExp(k)}\\b`, 'i').test(normWorking))) {
    paymentMode = 'upi';
  } else if (hasTrailingKaise || PAYMENT_KEYWORDS.cash.some((k) => new RegExp(`\\b${k}\\b`, 'i').test(normWorking))) {
    paymentMode = 'cash';
  }

  // Normalize Indic scripts & phonetic aliases before customer & item extraction
  const normForCustomerAndItems = normalizeMultilingualText(workingText);

  // Extract customer name BEFORE stripping khata/udhaar tail phrases
  const { customerName, matchedCustomer, remaining, hadKhataCue } = extractCustomerFromClause(
    normForCustomerAndItems,
    customers,
    products
  );
  if (hadKhataCue) {
    paymentMode = 'udhaar';
  }

  // Check Direct Udhaar Entry (e.g., "Ankan ka khata mein 140 udhar", "रमेश अंकल का 220 उधर", "রমেশ আঙ্কেল 220 টাকা ধার")
  if (paymentMode === 'udhaar' && !hasGroceryUnits) {
    const remNorm = remaining
      .replace(
        /\b(udhaar|udhar|udhr|dhaar|dhar|dar|khata|khate|baaki|baki|likh\s*do|likho|lekho|dao|jodo|add|to|in|into|mein|me|main|par|se|te|ta|er|r|rupees|taka|ka|ke|ki|ko|credit|account|hisab|hisaab)\b/gi,
        ' '
      )
      .replace(/[?!.,।]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (/^\d+(?:\.\d+)?$/.test(remNorm) && customerName !== 'Walk-in Customer') {
      const amount = parseFloat(remNorm);
      if (amount > 0) {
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
    }

    // Fallback when customer appears with or after amount (supports Unicode names)
    const numInRem = remNorm.match(/\b(\d+(?:\.\d+)?)\b/);
    if (numInRem) {
      const amount = parseFloat(numInRem[1]);
      const leftover = remNorm.replace(numInRem[0], ' ').replace(/\s+/g, ' ').trim();
      if (amount > 0 && leftover && findMatchingProducts(leftover, products).length === 0) {
        const mc = customerName !== 'Walk-in Customer' ? matchedCustomer : matchCustomer(leftover, customers);
        const finalName =
          customerName !== 'Walk-in Customer'
            ? customerName
            : mc
            ? mc.name
            : titleCase(leftover);
        if (!NON_CUSTOMER_WORDS.has(finalName.toLowerCase())) {
          return {
            kind: 'direct_udhaar',
            rawText,
            customerName: finalName,
            matchedCustomer: mc,
            isNewCustomer: !mc,
            amount,
            paymentMode: 'udhaar',
            note: 'Direct Udhaar Entry',
          };
        }
      }
    }
  }

  // Detect split/mixed payments: e.g. "2 kg sugar, 50 cash diya, baaki udhaar"
  let cashPaid: number | undefined;
  let workingRemaining = remaining;
  const splitNorm = normalizeMultilingualText(remaining);
  const splitMatch = splitNorm.match(
    /(?:,|\band\b|\baur\b|\bar\b|\.)*\s*\b(\d+(?:\.\d+)?)\s*(?:rupees|rupaye|rs|taka)?\s*(?:cash|nagad)\s*(?:diya|diye|paid|de\s*diya|dilo|diyeche|diyechen)?/i
  );
  if (
    splitMatch &&
    (PAYMENT_KEYWORDS.udhaar.some((k) => splitNorm.includes(k)) || /\b(baaki|baki)\b/i.test(splitNorm))
  ) {
    const amt = parseFloat(splitMatch[1]);
    if (amt > 0) {
      cashPaid = amt;
      const escAmt = escapeRegExp(splitMatch[1]);
      workingRemaining = workingRemaining
        .replace(
          new RegExp(
            `(?:,|\\band\\b|\\baur\\b|\\bar\\b|\\.)*\\s*${escAmt}\\s*(?:rupees|rupaye|rs|taka|₹|रुपए|रुपये|টাকা)?\\s*(?:cash|nagad|कैश|नकद|নগদ)\\s*(?:diya|diye|paid|de\\s*diya|दिया|दिए|দিল|দিয়েছে)?(?:\\s*,?\\s*(?:baaki|baki|remaining|बाकी|বাকি)\\s*(?:udhaar|udhar|baki|khata|khate|credit|उधार|खाता|ধার|বাকি))?`,
            'gi'
          ),
          ''
        )
        .trim();
    }
  }

  // Strip payment command clauses & Hindi/Bengali postpositions from remaining item text
  const cleanedRemaining = workingRemaining
    .replace(
      /(?:,|\band\b|\baur\b|\bar\b|\.)*\s*(?:add\s+(?:it|this|bill)\s+(?:to|in|into)|put\s+(?:it|this)\s+(?:to|in|on)|likh\s*do|likho|lekho|mein\s+likho|baki\s+te\s+lekho|in|by|via|on)?\s*\b(?:udhaar|udhar|udhr|dhaar|dhar|dar|baaki|baki|khata|khate|credit|upi|online|gpay|google\s*pay|phonepe|phone\s*pe|paytm|qr|cash|nakad|nagad)\b(?:\s+mein|\s+te|\s+account|\s+likho|\s+lekho)?\.?/gi,
      ''
    )
    .replace(FILLER_VERBS_PATTERN, ' ')
    .replace(/\b(ka|ke|ki|ko|mein|par|se|er|te|ta)\b/gi, ' ')
    .replace(/[.?।]+$/g, '')
    .trim();

  // Split remaining items by comma, "and", "aur", "ar", "ebong", "+", AND subsequent "<qty> <unit>" boundaries
  const unitBoundaryPart = Object.keys(UNIT_SYNONYMS)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join('|');
  const qtyUnitStartRegex = new RegExp(
    `(?:(?:\\d+(?:\\.\\d+)?|half|aadha|dedh|dhai|pao|paav)\\s*(?:${unitBoundaryPart})|\\d+(?:\\.\\d+)?(?:${unitBoundaryPart}))\\b`,
    'gi'
  );

  const splitByQtyUnitBoundaries = (seg: string): string[] => {
    const matches = Array.from(seg.matchAll(qtyUnitStartRegex));
    if (matches.length <= 1) return [seg];
    const parts: string[] = [];
    let start = 0;
    for (let i = 1; i < matches.length; i++) {
      const idx = matches[i].index ?? 0;
      if (idx > start) {
        parts.push(seg.slice(start, idx).trim());
        start = idx;
      }
    }
    const tail = seg.slice(start).trim();
    if (tail) parts.push(tail);
    return parts.filter(Boolean);
  };

  const rawClauses = cleanedRemaining
    .split(/\s*(?:,|\band\b|\baur\b|\bar\b|\bebong\b|&|\+)\s*/i)
    .flatMap((seg) => splitByQtyUnitBoundaries(seg.trim()))
    .map((c) => c.trim())
    .filter(Boolean);

  const items: DraftBillItem[] = [];

  rawClauses.forEach((clause, idx) => {
    // Skip trailing leftover noise like "please" or "note"
    if (/^(please|note|bill|make|give|add)$/i.test(clause)) return;

    const { quantity, unit, displayQuantity, remainder } = extractQuantityAndUnit(clause);
    if (!remainder && quantity === null) return;

    const productQuery = remainder || clause;
    const matches = findMatchingProducts(productQuery, products);

    if (matches.length === 1) {
      const product = matches[0];
      const hasUnitMismatch = unit !== null && unit !== product.unit;
      const unitMismatchWarning = hasUnitMismatch
        ? `Spoken "${quantity ?? 1} ${displayQuantity ?? unit}" — catalog sells ${
            product.packLabel ? `${product.packLabel} ` : ''
          }${product.unit} (₹${product.price}/${product.unit}). Please confirm pack qty.`
        : undefined;
      items.push({
        tempId: `item-${idx}-${Date.now()}`,
        rawText: clause,
        product,
        quantity,
        unit: product.unit,
        spokenUnit: hasUnitMismatch ? unit : undefined,
        unitMismatchWarning,
        displayQuantity,
        missingField: quantity === null ? 'quantity' : undefined,
      });
    } else if (matches.length > 1) {
      items.push({
        tempId: `item-${idx}-${Date.now()}`,
        rawText: clause,
        quantity: quantity ?? 1,
        unit,
        displayQuantity,
        ambiguousMatches: matches,
      });
    } else {
      items.push({
        tempId: `item-${idx}-${Date.now()}`,
        rawText: clause,
        quantity: quantity ?? 1,
        unit: unit ?? 'packet',
        displayQuantity,
        missingField: 'product',
        unrecognizedName: titleCase(productQuery),
      });
    }
  });

  if (items.length === 0 && restockMentions.length > 0) {
    // User only mentioned running low on an item
    const firstMention = restockMentions[0];
    const matches = findMatchingProducts(firstMention, products);
    return {
      kind: 'restock_add',
      rawText,
      productName: matches[0]?.name ?? firstMention,
      matchedProduct: matches[0],
      quantity: 5,
      unit: matches[0]?.unit ?? 'kg',
    };
  }

  if (items.length === 0) {
    return {
      kind: 'unknown',
      rawText,
      hint: RESTOCK_VERBS.some((v) => normWorking.includes(v))
        ? 'Try saying: "Add 5 kg loose dal to restock"'
        : 'Try saying: "Ramesh uncle, 2 kg sugar, 1 litre mustard oil and 2 packets Parle-G. Add it to udhaar."',
    };
  }

  const isNewCustomer =
    customerName !== 'Walk-in Customer' && !matchedCustomer;

  return {
    kind: 'bill',
    rawText,
    customerName,
    matchedCustomerId: matchedCustomer?.id,
    isNewCustomer,
    paymentMode: cashPaid ? 'udhaar' : paymentMode,
    cashPaid,
    items,
    restockMentions,
  };
}
