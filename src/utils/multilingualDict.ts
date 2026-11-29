import { UnitType } from '../types/saybill';

/**
 * Shared multilingual synonym & phonetic normalization dictionary
 * covering English, Hindi (Latin + Devanagari), Hinglish, and Bengali (Latin + Bengali script).
 */

export const INDIC_DIGIT_MAP: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export const INDIC_WORD_MAP: Record<string, string> = {
  // Hindi (Devanagari)
  एक: '1',
  दो: '2',
  तीन: '3',
  चार: '4',
  पांच: '5',
  पाँच: '5',
  छह: '6',
  छै: '6',
  सात: '7',
  आठ: '8',
  नौ: '9',
  दस: '10',
  दशमलव: 'point',
  आधा: 'half',
  डेढ़: '1.5',
  ढाई: '2.5',
  पाव: 'pao',
  पोया: 'pao',
  किलो: 'kg',
  केजी: 'kg',
  स्टॉक: 'stock',
  जोड़ो: 'add',
  जोड़ें: 'add',
  करो: 'do',
  लीटर: 'litre',
  पैकेट: 'packet',
  बोतल: 'bottle',
  यूपीआई: 'upi',
  'यू पी आई': 'upi',
  ऑनलाइन: 'online',
  नकद: 'cash',
  'कोल्ड ड्रिंक': 'cold drink',
  चीनी: 'chini',
  शक्कर: 'sugar',
  सरसों: 'sarson',
  तेल: 'tel',
  नमक: 'namak',
  चाय: 'chai',
  पत्ती: 'patti',
  दाल: 'dal',
  चावल: 'chawal',
  आटा: 'atta',
  दूध: 'doodh',
  आलू: 'aloo',
  प्याज: 'pyaz',
  प्याज़: 'pyaz',
  हल्दी: 'haldi',
  साबुन: 'sabun',
  बिस्किट: 'biscuit',
  बिस्कुट: 'biscuit',
  मैगी: 'maggi',
  ब्रेड: 'bread',
  सर्फ: 'surf',
  सर्फ़: 'surf',
  उधर: 'udhaar',
  उधार: 'udhaar',
  बाकी: 'baaki',
  बकी: 'baaki',
  बकाया: 'baaki',
  खाता: 'khata',
  खाते: 'khate',
  का: 'ka',
  के: 'ke',
  की: 'ki',
  को: 'ko',
  में: 'mein',
  पर: 'par',
  से: 'se',
  कितना: 'kitna',
  बचा: 'bacha',
  है: 'hai',
  रुपये: 'rupees',
  रुपए: 'rupees',
  कैश: 'cash',
  दिया: 'diya',
  लिखो: 'likho',
  दोनों: 'both',
  और: 'and',
  अंकल: 'uncle',
  आंटी: 'aunty',
  चाचा: 'chacha',
  भैया: 'bhaiya',
  दीदी: 'didi',
  मामा: 'mama',
  मासी: 'mashi',
  जी: 'ji',

  // Bengali script
  এক: '1',
  দুই: '2',
  দু: '2',
  তিন: '3',
  চার: '4',
  পাঁচ: '5',
  ছয়: '6',
  সাত: '7',
  আট: '8',
  নয়: '9',
  দশ: '10',
  দশমিক: 'point',
  আধা: 'half',
  অর্ধেক: 'half',
  দেড়: '1.5',
  আড়াই: '2.5',
  পাও: 'pao',
  পোয়া: 'pao',
  কেজি: 'kg',
  কিলো: 'kg',
  স্টক: 'stock',
  যোগ: 'add',
  করো: 'do',
  লিটার: 'litre',
  প্যাকেট: 'packet',
  বোতল: 'bottle',
  ইউপিআই: 'upi',
  ক্যাশ: 'cash',
  নগদ: 'cash',
  'কোল্ড ড্রিংক': 'cold drink',
  চিনি: 'chini',
  সরষের: 'shorsher',
  সরিষার: 'shorsher',
  তেল: 'tel',
  নুন: 'noon',
  লবণ: 'salt',
  চা: 'cha',
  পাতা: 'pata',
  ডাল: 'dal',
  চাল: 'chal',
  আটা: 'atta',
  দুধ: 'dudh',
  আলু: 'aloo',
  পেঁয়াজ: 'peyaj',
  পিয়াজ: 'peyaj',
  হলুদ: 'holud',
  সাবান: 'saban',
  বিস্কুট: 'biscuit',
  ম্যাগি: 'maggi',
  পাউরুটি: 'bread',
  সার্ফ: 'surf',
  ধার: 'udhaar',
  দার: 'udhaar',
  বাকী: 'baaki',
  বাকি: 'baaki',
  বাকিতে: 'baki te',
  খাতায়: 'khata',
  খাতাতে: 'khata te',
  খাতা: 'khata',
  উধার: 'udhaar',
  এর: 'er',
  কে: 'ke',
  তে: 'te',
  টা: 'ta',
  টাকা: 'rupees',
  দাও: 'dao',
  লিখো: 'lekho',
  লেখো: 'lekho',
  কত: 'koto',
  আছে: 'ache',
  আঙ্কেল: 'uncle',
  অঙ্কেল: 'uncle',
  আন্টি: 'aunty',
  কাকু: 'kaku',
  কাকা: 'kaka',
  দাদা: 'dada',
  দিদি: 'didi',
  মাসি: 'mashi',
  মামা: 'mama',
  চাচা: 'chacha',
  ভাইয়া: 'bhaiya',
  দিয়েছে: 'diya',
  আর: 'and',
  এবং: 'and',
  টাটা: 'tata',
  পারলে: 'parle',
};

export const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  ek: 1,
  ak: 1,
  two: 2,
  do: 2,
  dui: 2,
  three: 3,
  teen: 3,
  tin: 3,
  four: 4,
  char: 4,
  chaar: 4,
  five: 5,
  panch: 5,
  paanch: 5,
  six: 6,
  chhe: 6,
  choy: 6,
  seven: 7,
  saat: 7,
  sat: 7,
  eight: 8,
  aath: 8,
  aat: 8,
  nine: 9,
  nau: 9,
  noy: 9,
  ten: 10,
  das: 10,
  dosh: 10,
  twelve: 12,
  barah: 12,
  half: 0.5,
  adha: 0.5,
  aadha: 0.5,
  ardhek: 0.5,
  dedh: 1.5,
  der: 1.5,
  dhai: 2.5,
  arhai: 2.5,
  sava: 1.25,
  pauna: 0.75,
};

export interface UnitMapping {
  unit: UnitType;
  multiplier: number;
  label?: string;
}

export const UNIT_SYNONYMS: Record<string, UnitMapping> = {
  kg: { unit: 'kg', multiplier: 1 },
  kgs: { unit: 'kg', multiplier: 1 },
  kilo: { unit: 'kg', multiplier: 1 },
  kilos: { unit: 'kg', multiplier: 1 },
  kilogram: { unit: 'kg', multiplier: 1 },
  kilograms: { unit: 'kg', multiplier: 1 },
  g: { unit: 'kg', multiplier: 0.001 },
  gm: { unit: 'kg', multiplier: 0.001 },
  gms: { unit: 'kg', multiplier: 0.001 },
  gram: { unit: 'kg', multiplier: 0.001 },
  grams: { unit: 'kg', multiplier: 0.001 },
  pao: { unit: 'kg', multiplier: 0.25, label: 'pao' },
  paav: { unit: 'kg', multiplier: 0.25, label: 'pao' },
  pow: { unit: 'kg', multiplier: 0.25, label: 'pao' },
  paw: { unit: 'kg', multiplier: 0.25, label: 'pao' },
  pav: { unit: 'kg', multiplier: 0.25, label: 'pao' },
  l: { unit: 'litre', multiplier: 1 },
  ltr: { unit: 'litre', multiplier: 1 },
  ltrs: { unit: 'litre', multiplier: 1 },
  liter: { unit: 'litre', multiplier: 1 },
  liters: { unit: 'litre', multiplier: 1 },
  litre: { unit: 'litre', multiplier: 1 },
  litres: { unit: 'litre', multiplier: 1 },
  ml: { unit: 'litre', multiplier: 0.001 },
  packet: { unit: 'packet', multiplier: 1 },
  packets: { unit: 'packet', multiplier: 1 },
  pkt: { unit: 'packet', multiplier: 1 },
  pkts: { unit: 'packet', multiplier: 1 },
  pack: { unit: 'packet', multiplier: 1 },
  packs: { unit: 'packet', multiplier: 1 },
  pouch: { unit: 'packet', multiplier: 1 },
  pouches: { unit: 'packet', multiplier: 1 },
  piece: { unit: 'packet', multiplier: 1 },
  pieces: { unit: 'packet', multiplier: 1 },
  pc: { unit: 'packet', multiplier: 1 },
  pcs: { unit: 'packet', multiplier: 1 },
  bottle: { unit: 'packet', multiplier: 1 },
  bottles: { unit: 'packet', multiplier: 1 },
  botal: { unit: 'packet', multiplier: 1 },
  bar: { unit: 'packet', multiplier: 1 },
  bars: { unit: 'packet', multiplier: 1 },
};

/**
 * Phonetic normalization rules for Indian accents, Hinglish & Bengali pronunciations.
 */
export const PHONETIC_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bparle[\s-]*ji\b/gi, 'parle-g'],
  [/\bparley[\s-]*g\b/gi, 'parle-g'],
  [/\bparleg\b/gi, 'parle-g'],
  [/\b(shorsher?|sorsher?)\s*tel\b/gi, 'mustard oil'],
  [/\bsarson?\s*(ka\s*)?tel\b/gi, 'mustard oil'],
  [/\bkachi\s*ghani\b/gi, 'mustard oil'],
  [/\b(loose\s*)?(cheeni|chini|shini|sakkar|shakkar)\b/gi, 'sugar'],
  [/\b(cha\s*pata|chai\s*patti|tata\s*chai|tata\s*ti+|tata\s*t)\b/gi, 'tata tea'],
  [/\btata\s*(namak|noon)\b/gi, 'tata salt'],
  [/\b(namak|noon|lobon)\b/gi, 'salt'],
  [/\b(aata|atta|gehu\s*atta)\b/gi, 'atta'],
  [/\b(chawal|chaul|chal)\b/gi, 'rice'],
  [/\b(doodh|dudh)\b/gi, 'milk'],
  [/\b(aloo|alu)\b/gi, 'potato'],
  [/\b(pyaz|pyaaz|peyaj|kanda)\b/gi, 'onion'],
  [/\b(haldi|holud)\b/gi, 'turmeric'],
  [/\b(sabun|saban)\b/gi, 'soap'],
  [/\b(arhar|tuvar|toor|orhor)\s*da+l\b/gi, 'toor dal'],
  [/\b(masur|masoor|moshur|mosur)\s*da+l\b/gi, 'masoor dal'],
  [/\bloose\s*da+l\b/gi, 'toor dal'],
  [/\bdaal\b/gi, 'dal'],
  [/\bbiskut\b/gi, 'parle-g'],
  [/\bbiscuits?\b/gi, 'parle-g'],
  [/\b(dhaar|dhar|dar|udhar|udhr|udhari)\b/gi, 'udhaar'],
  [/\b(khate|khatay)\b/gi, 'khata'],
  [/\b(baki\s*te|bakite)\b/gi, 'udhaar'],
  [/\bbaki\b/gi, 'baaki'],
  [/\b(rupayee|rupaye|rupay|rupiya|rupiye|rupaiya|rupees|taka|rs\.?|₹)\b/gi, 'rupees'],
];

export const PAYMENT_KEYWORDS = {
  udhaar: ['udhaar', 'udhar', 'udhr', 'dhaar', 'dhar', 'dar', 'baaki', 'baki', 'khata', 'khate', 'credit', 'hisaab', 'hisab'],
  upi: ['upi', 'gpay', 'google pay', 'phonepe', 'phone pe', 'paytm', 'qr', 'online'],
  cash: ['cash', 'nakad', 'nagad'],
};

export const REPAYMENT_VERBS = [
  'paid',
  'pay',
  'gave',
  'diya',
  'diye',
  'de diya',
  'de diye',
  'jama',
  'shodh',
  'chukaye',
  'dilo',
  'diyeche',
  'diyechen',
  'returned',
  'settled',
  'payment',
  'दिए',
  'दिया',
  'दे दिए',
  'जमा',
  'चुकाए',
  'दिये',
  'দিল',
  'দিয়েছে',
  'দিয়েছেন',
  'জমা',
  'শোধ',
];

export const STOCK_QUERY_CUES = [
  'kitna bacha',
  'kitna hai',
  'koto ache',
  'koto baki ache',
  'how much',
  'bacha hai',
  'remaining',
  'stock',
  'available',
  'left',
];

export const RESTOCK_VERBS = [
  'restock',
  'stock add',
  'add stock',
  'jodo',
  'যোগ',
  'जोड़ो',
  'running low',
  'khatam',
  'kam hai',
  'manga',
  'mangao',
  'wholesale',
  'order',
];

export const FILLER_VERBS_PATTERN =
  /\b(de\s*do|dedo|dao|diyo|likh\s*do|likho|lekho|jodo|daal\s*do|please|give|add|rupees|taka)\b/gi;

const SORTED_INDIC_WORDS = Object.entries(INDIC_WORD_MAP).sort(
  (a, b) => b[0].length - a[0].length
);

export function normalizeMultilingualText(input: string): string {
  let text = input.trim();

  // Convert Bengali & Devanagari digits directly (preserving multi-digit numbers like ১৪০ -> 140)
  let out = '';
  for (const ch of text) {
    out += INDIC_DIGIT_MAP[ch] ?? ch;
  }
  text = out;

  // Replace Devanagari & Bengali script words on word/punctuation boundaries (never inside another word)
  for (const [indic, lat] of SORTED_INDIC_WORDS) {
    if (text.includes(indic)) {
      const esc = indic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(^|[\\s,.;:!?()"'\\-])${esc}(?=$|[\\s,.;:!?()"'\\-])`, 'g');
      text = text.replace(re, `$1${lat}`);
    }
  }

  text = text.toLowerCase();

  for (const [pattern, replacement] of PHONETIC_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }

  // Normalize spoken English/Hinglish/Bengali number words to digits before splitting
  const SPOKEN_NUMBER_REPLACEMENTS: Array<[RegExp, string]> = [
    [/\b(one|ek|ak)\b/gi, '1'],
    [/\b(two|dui)\b/gi, '2'],
    [/(?<!\bde\s)\bdo\b/gi, '2'],
    [/\b(three|teen|tin)\b/gi, '3'],
    [/\b(four|char|chaar)\b/gi, '4'],
    [/\b(five|panch|paanch)\b/gi, '5'],
    [/\b(six|chhe|choy)\b/gi, '6'],
    [/\b(seven|saat|sat)\b/gi, '7'],
    [/\b(eight|aath|aat)\b/gi, '8'],
    [/\b(nine|nau|noy)\b/gi, '9'],
    [/\b(ten|das|dosh)\b/gi, '10'],
  ];
  for (const [pattern, digit] of SPOKEN_NUMBER_REPLACEMENTS) {
    text = text.replace(pattern, digit);
  }

  text = text.replace(/\b(\d+)\s+point\s+(\d+)\b/gi, '$1.$2');

  return text.replace(/\s+/g, ' ').trim();
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}
