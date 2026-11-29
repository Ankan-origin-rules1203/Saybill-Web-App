import { afterAll, describe, expect, it } from 'vitest';
import { INITIAL_CUSTOMERS, INITIAL_PRODUCTS } from '../data/sampleData';
import { ParsedCommandResult } from '../types/saybill';
import { parseVoiceCommand } from './voiceParser';

interface ParserCase {
  id: number;
  category:
    | 'single_item'
    | 'multi_item_no_comma'
    | 'fractional_units'
    | 'split_payment'
    | 'udhaar_repayment'
    | 'stock_restock'
    | 'undo_noise_guard';
  lang: 'EN' | 'Hinglish' | 'HI' | 'BN';
  utterance: string;
  confidence?: number;
  ignoreNoise?: boolean;
  assertResult: (res: ParsedCommandResult) => void;
}

const TEST_CASES: ParserCase[] = [
  // === 1. SINGLE-ITEM BILLS (1..12) ===
  {
    id: 1,
    category: 'single_item',
    lang: 'EN',
    utterance: '2 kg sugar',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Walk-in Customer');
        expect(res.items[0].product?.id).toBe('p1');
        expect(res.items[0].quantity).toBe(2);
      }
    },
  },
  {
    id: 2,
    category: 'single_item',
    lang: 'EN',
    utterance: '1 litre mustard oil UPI',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.paymentMode).toBe('upi');
        expect(res.items[0].product?.id).toBe('p2');
        expect(res.items[0].quantity).toBe(1);
      }
    },
  },
  {
    id: 3,
    category: 'single_item',
    lang: 'Hinglish',
    utterance: 'Sunita didi 2 packet Parle-G cash',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Sunita Didi');
        expect(res.paymentMode).toBe('cash');
        expect(res.items[0].product?.id).toBe('p3');
        expect(res.items[0].quantity).toBe(2);
      }
    },
  },
  {
    id: 4,
    category: 'single_item',
    lang: 'Hinglish',
    utterance: '2 kg sugaar de do',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p1');
        expect(res.items[0].quantity).toBe(2);
      }
    },
  },
  {
    id: 5,
    category: 'single_item',
    lang: 'HI',
    utterance: '२ पैकेट बिस्किट',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p3');
        expect(res.items[0].quantity).toBe(2);
      }
    },
  },
  {
    id: 6,
    category: 'single_item',
    lang: 'HI',
    utterance: 'तीन पैकेट मैगी ऑनलाइन',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.paymentMode).toBe('upi');
        expect(res.items[0].product?.id).toBe('p16');
        expect(res.items[0].quantity).toBe(3);
      }
    },
  },
  {
    id: 7,
    category: 'single_item',
    lang: 'HI',
    utterance: 'राजू भाई 2 बोतल कोल्ड ड्रिंक ऑनलाइन',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('राजू भाई');
        expect(res.paymentMode).toBe('upi');
        expect(res.items[0].product?.id).toBe('p18');
        expect(res.items[0].quantity).toBe(2);
      }
    },
  },
  {
    id: 8,
    category: 'single_item',
    lang: 'BN',
    utterance: '৩ প্যাকেট পাউরুটি',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p17');
        expect(res.items[0].quantity).toBe(3);
      }
    },
  },
  {
    id: 9,
    category: 'single_item',
    lang: 'BN',
    utterance: 'এক বোতল কোল্ড ড্রিংক ক্যাশ',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.paymentMode).toBe('cash');
        expect(res.items[0].product?.id).toBe('p18');
        expect(res.items[0].quantity).toBe(1);
      }
    },
  },
  {
    id: 10,
    category: 'single_item',
    lang: 'Hinglish',
    utterance: 'Tata Tea 1kg',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p5');
        expect(res.items[0].spokenUnit).toBe('kg');
      }
    },
  },
  {
    id: 11,
    category: 'single_item',
    lang: 'EN',
    utterance: '2 packet kurkure',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].missingField).toBe('product');
        expect(res.items[0].unrecognizedName).toBe('Kurkure');
      }
    },
  },
  {
    id: 12,
    category: 'single_item',
    lang: 'Hinglish',
    utterance: 'Ramesh uncle, sugar',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.items[0].product?.id).toBe('p1');
        expect(res.items[0].missingField).toBe('quantity');
      }
    },
  },

  // === 2. MULTI-ITEM BILLS WITH & WITHOUT COMMAS (13..24) ===
  {
    id: 13,
    category: 'multi_item_no_comma',
    lang: 'EN',
    utterance: '2 kg sugar 1 litre mustard oil 2 packet bread',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items).toHaveLength(3);
        expect(res.items.map((i) => i.product?.id)).toEqual(['p1', 'p2', 'p17']);
      }
    },
  },
  {
    id: 14,
    category: 'multi_item_no_comma',
    lang: 'Hinglish',
    utterance: 'Ramesh uncle 2 kg sugar 1 litre sarson tel 1 packet namak',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.items).toHaveLength(3);
        expect(res.items.map((i) => i.product?.id)).toEqual(['p1', 'p2', 'p4']);
      }
    },
  },
  {
    id: 15,
    category: 'multi_item_no_comma',
    lang: 'HI',
    utterance: 'अमित पांच किलो आटा एक किलो दाल एक पैकेट नमक कैसे',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('अमित');
        expect(res.paymentMode).toBe('cash');
        expect(res.items).toHaveLength(3);
        expect(res.items[0].product?.id).toBe('p8');
        expect(res.items[0].quantity).toBe(5);
        expect(res.items[1].product?.id).toBe('p6');
        expect(res.items[1].quantity).toBe(1);
        expect(res.items[2].product?.id).toBe('p4');
        expect(res.items[2].quantity).toBe(1);
      }
    },
  },
  {
    id: 16,
    category: 'multi_item_no_comma',
    lang: 'BN',
    utterance: 'দু কেজি চিনি তিন প্যাকেট বিস্কুট ইউপিআই',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.paymentMode).toBe('upi');
        expect(res.items).toHaveLength(2);
        expect(res.items[0].product?.id).toBe('p1');
        expect(res.items[0].quantity).toBe(2);
        expect(res.items[1].product?.id).toBe('p3');
        expect(res.items[1].quantity).toBe(3);
      }
    },
  },
  {
    id: 17,
    category: 'multi_item_no_comma',
    lang: 'Hinglish',
    utterance: 'Pappu bhaiya 3 packet milk 2 packet tata tea udhaar',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Pappu Bhaiya');
        expect(res.paymentMode).toBe('udhaar');
        expect(res.items).toHaveLength(2);
        expect(res.items.map((i) => i.product?.id)).toEqual(['p10', 'p5']);
      }
    },
  },
  {
    id: 18,
    category: 'multi_item_no_comma',
    lang: 'HI',
    utterance: 'दो किलो चावल एक पैकेट साबुन यूपीआई',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.paymentMode).toBe('upi');
        expect(res.items).toHaveLength(2);
        expect(res.items.map((i) => i.product?.id)).toEqual(['p9', 'p12']);
      }
    },
  },
  {
    id: 19,
    category: 'multi_item_no_comma',
    lang: 'BN',
    utterance: 'রমেশ কাকু ২ কেজি চিনি ১ লিটার সরষের তেল বাকিতে লেখো',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.paymentMode).toBe('udhaar');
        expect(res.items).toHaveLength(2);
        expect(res.items.map((i) => i.product?.id)).toEqual(['p1', 'p2']);
      }
    },
  },
  {
    id: 20,
    category: 'multi_item_no_comma',
    lang: 'EN',
    utterance: 'Anita Aunty 1 kg potato 1 kg onion gpay',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Anita Aunty');
        expect(res.paymentMode).toBe('upi');
        expect(res.items).toHaveLength(2);
        expect(res.items.map((i) => i.product?.id)).toEqual(['p14', 'p15']);
      }
    },
  },
  {
    id: 21,
    category: 'multi_item_no_comma',
    lang: 'Hinglish',
    utterance: 'Karim Chacha 5 kg atta 2 kg chawal 1 kg masoor dal udhaar',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Karim Chacha');
        expect(res.paymentMode).toBe('udhaar');
        expect(res.items).toHaveLength(3);
        expect(res.items.map((i) => i.product?.id)).toEqual(['p8', 'p9', 'p7']);
      }
    },
  },
  {
    id: 22,
    category: 'multi_item_no_comma',
    lang: 'HI',
    utterance: 'दो पैकेट हल्दी एक पैकेट सर्फ नकद',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.paymentMode).toBe('cash');
        expect(res.items).toHaveLength(2);
        expect(res.items.map((i) => i.product?.id)).toEqual(['p13', 'p11']);
      }
    },
  },
  {
    id: 23,
    category: 'multi_item_no_comma',
    lang: 'BN',
    utterance: 'এক কেজি আলু এক কেজি পেঁয়াজ নগদ',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.paymentMode).toBe('cash');
        expect(res.items).toHaveLength(2);
        expect(res.items.map((i) => i.product?.id)).toEqual(['p14', 'p15']);
      }
    },
  },
  {
    id: 24,
    category: 'multi_item_no_comma',
    lang: 'Hinglish',
    utterance: 'Ramesh uncle, 2 kg sugar, 1 litre mustard oil and 2 packets Parle-G. Add it to udhaar, and note mustard oil is running low.',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.paymentMode).toBe('udhaar');
        expect(res.items).toHaveLength(3);
        expect(res.restockMentions).toContain('Mustard Oil (Sarson Tel)');
      }
    },
  },

  // === 3. INDIAN FRACTIONAL UNITS (25..34) ===
  {
    id: 25,
    category: 'fractional_units',
    lang: 'Hinglish',
    utterance: 'aadha kg sugar',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p1');
        expect(res.items[0].quantity).toBe(0.5);
      }
    },
  },
  {
    id: 26,
    category: 'fractional_units',
    lang: 'HI',
    utterance: 'आधा किलो चीनी',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p1');
        expect(res.items[0].quantity).toBe(0.5);
      }
    },
  },
  {
    id: 27,
    category: 'fractional_units',
    lang: 'BN',
    utterance: 'আধা কেজি আলু',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p14');
        expect(res.items[0].quantity).toBe(0.5);
      }
    },
  },
  {
    id: 28,
    category: 'fractional_units',
    lang: 'Hinglish',
    utterance: '1 pao chini',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p1');
        expect(res.items[0].quantity).toBe(0.25);
      }
    },
  },
  {
    id: 29,
    category: 'fractional_units',
    lang: 'HI',
    utterance: 'पाव किलो दाल',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p6');
        expect(res.items[0].quantity).toBe(0.25);
      }
    },
  },
  {
    id: 30,
    category: 'fractional_units',
    lang: 'BN',
    utterance: 'পোয়া কেজি ডাল',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p6');
        expect(res.items[0].quantity).toBe(0.25);
      }
    },
  },
  {
    id: 31,
    category: 'fractional_units',
    lang: 'Hinglish',
    utterance: 'dedh litre mustard oil',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p2');
        expect(res.items[0].quantity).toBe(1.5);
      }
    },
  },
  {
    id: 32,
    category: 'fractional_units',
    lang: 'HI',
    utterance: 'डेढ़ किलो चावल',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p9');
        expect(res.items[0].quantity).toBe(1.5);
      }
    },
  },
  {
    id: 33,
    category: 'fractional_units',
    lang: 'BN',
    utterance: 'দেড় লিটার সরষের তেল',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p2');
        expect(res.items[0].quantity).toBe(1.5);
      }
    },
  },
  {
    id: 34,
    category: 'fractional_units',
    lang: 'HI',
    utterance: 'ढाई किलो आटा',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].product?.id).toBe('p8');
        expect(res.items[0].quantity).toBe(2.5);
      }
    },
  },

  // === 4. SPLIT / MIXED PAYMENTS (35..38) ===
  {
    id: 35,
    category: 'split_payment',
    lang: 'Hinglish',
    utterance: 'Ramesh uncle 2 kg sugar, 50 cash diya, baaki udhaar',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.paymentMode).toBe('udhaar');
        expect(res.cashPaid).toBe(50);
        expect(res.items[0].product?.id).toBe('p1');
      }
    },
  },
  {
    id: 36,
    category: 'split_payment',
    lang: 'Hinglish',
    utterance: 'Sunita didi 2 kg atta, 40 cash paid, baaki khata',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Sunita Didi');
        expect(res.paymentMode).toBe('udhaar');
        expect(res.cashPaid).toBe(40);
        expect(res.items[0].product?.id).toBe('p8');
      }
    },
  },
  {
    id: 37,
    category: 'split_payment',
    lang: 'HI',
    utterance: 'रमेश अंकल 2 किलो चीनी, 50 नकद दिया, बाकी उधार',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.paymentMode).toBe('udhaar');
        expect(res.cashPaid).toBe(50);
      }
    },
  },
  {
    id: 38,
    category: 'split_payment',
    lang: 'BN',
    utterance: 'রমেশ কাকু ২ কেজি চিনি, ৩০ নগদ দিল, বাকি ধার',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.paymentMode).toBe('udhaar');
        expect(res.cashPaid).toBe(30);
      }
    },
  },
  {
    id: 61,
    category: 'split_payment',
    lang: 'Hinglish',
    utterance: 'Ramesh uncle 2 kg sugar, 50 cash diya, baki udhaar',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.paymentMode).toBe('udhaar');
        expect(res.cashPaid).toBe(50);
        expect(res.items[0].product?.id).toBe('p1');
      }
    },
  },

  // === 5. UDHAAR, DIRECT UDHAAR, BALANCE QUERIES & REPAYMENTS (39..50) ===
  {
    id: 39,
    category: 'udhaar_repayment',
    lang: 'Hinglish',
    utterance: 'Ankan ka khata mein 140 udhar',
    assertResult: (res) => {
      expect(res.kind).toBe('direct_udhaar');
      if (res.kind === 'direct_udhaar') {
        expect(res.customerName).toBe('Ankan');
        expect(res.amount).toBe(140);
      }
    },
  },
  {
    id: 40,
    category: 'udhaar_repayment',
    lang: 'Hinglish',
    utterance: 'Ankan ke khate mein 140 udhaar',
    assertResult: (res) => {
      expect(res.kind).toBe('direct_udhaar');
      if (res.kind === 'direct_udhaar') {
        expect(res.customerName).toBe('Ankan');
        expect(res.amount).toBe(140);
      }
    },
  },
  {
    id: 41,
    category: 'udhaar_repayment',
    lang: 'HI',
    utterance: 'रमेश अंकल का 220 उधर',
    assertResult: (res) => {
      expect(res.kind).toBe('direct_udhaar');
      if (res.kind === 'direct_udhaar') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.amount).toBe(220);
      }
    },
  },
  {
    id: 42,
    category: 'udhaar_repayment',
    lang: 'BN',
    utterance: 'রমেশ আঙ্কেল ২২০ টাকা ধার',
    assertResult: (res) => {
      expect(res.kind).toBe('direct_udhaar');
      if (res.kind === 'direct_udhaar') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.amount).toBe(220);
      }
    },
  },
  {
    id: 43,
    category: 'udhaar_repayment',
    lang: 'BN',
    utterance: 'বিকাশ আঙ্কেল 150 টাকা ধার',
    assertResult: (res) => {
      expect(res.kind).toBe('direct_udhaar');
      if (res.kind === 'direct_udhaar') {
        expect(res.amount).toBe(150);
      }
    },
  },
  {
    id: 44,
    category: 'udhaar_repayment',
    lang: 'Hinglish',
    utterance: 'Ramesh uncle ka baaki kitna hai?',
    assertResult: (res) => {
      expect(res.kind).toBe('udhaar_query');
      if (res.kind === 'udhaar_query') {
        expect(res.matchedCustomer?.id).toBe('c1');
      }
    },
  },
  {
    id: 45,
    category: 'udhaar_repayment',
    lang: 'BN',
    utterance: 'Ramesh kaku r baki koto?',
    assertResult: (res) => {
      expect(res.kind).toBe('udhaar_query');
      if (res.kind === 'udhaar_query') {
        expect(res.matchedCustomer?.id).toBe('c1');
      }
    },
  },
  {
    id: 46,
    category: 'udhaar_repayment',
    lang: 'EN',
    utterance: 'Ramesh uncle paid 300 rupees cash',
    assertResult: (res) => {
      expect(res.kind).toBe('repayment');
      if (res.kind === 'repayment') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.amount).toBe(300);
        expect(res.paymentMode).toBe('cash');
      }
    },
  },
  {
    id: 47,
    category: 'udhaar_repayment',
    lang: 'HI',
    utterance: 'रमेश काका ने 200 रुपए दिए',
    assertResult: (res) => {
      expect(res.kind).toBe('repayment');
      if (res.kind === 'repayment') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.amount).toBe(200);
      }
    },
  },
  {
    id: 48,
    category: 'udhaar_repayment',
    lang: 'BN',
    utterance: 'রমেশ কাকু ৩০০ টাকা দিয়েছেন',
    assertResult: (res) => {
      expect(res.kind).toBe('repayment');
      if (res.kind === 'repayment') {
        expect(res.customerName).toBe('Ramesh Uncle');
        expect(res.amount).toBe(300);
      }
    },
  },
  {
    id: 49,
    category: 'udhaar_repayment',
    lang: 'Hinglish',
    utterance: 'Sunita didi paid 150 upi',
    assertResult: (res) => {
      expect(res.kind).toBe('repayment');
      if (res.kind === 'repayment') {
        expect(res.customerName).toBe('Sunita Didi');
        expect(res.amount).toBe(150);
        expect(res.paymentMode).toBe('upi');
      }
    },
  },
  {
    id: 50,
    category: 'udhaar_repayment',
    lang: 'Hinglish',
    utterance: 'Ankan Khate Mein Tata Ti Rupayee',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.customerName).toBe('Ankan');
        expect(res.paymentMode).toBe('udhaar');
        expect(res.items[0].product?.id).toBe('p5');
      }
    },
  },

  // === 6. STOCK & LOW-STOCK QUERIES + RESTOCK (51..54) ===
  {
    id: 51,
    category: 'stock_restock',
    lang: 'Hinglish',
    utterance: 'Chini kitna bacha hai?',
    assertResult: (res) => {
      expect(res.kind).toBe('stock_query');
      if (res.kind === 'stock_query') {
        expect(res.matchedProduct?.id).toBe('p1');
      }
    },
  },
  {
    id: 52,
    category: 'stock_restock',
    lang: 'EN',
    utterance: 'Add 5 kg loose dal to restock',
    assertResult: (res) => {
      expect(res.kind).toBe('restock_add');
      if (res.kind === 'restock_add') {
        expect(res.matchedProduct?.id).toBe('p6');
        expect(res.quantity).toBe(5);
      }
    },
  },
  {
    id: 53,
    category: 'stock_restock',
    lang: 'HI',
    utterance: 'कौन-कौन से कम स्टॉक हैं?',
    assertResult: (res) => {
      expect(res.kind).toBe('low_stock_query');
    },
  },
  {
    id: 54,
    category: 'stock_restock',
    lang: 'BN',
    utterance: 'কম স্টক কি কি আছে?',
    assertResult: (res) => {
      expect(res.kind).toBe('low_stock_query');
    },
  },

  // === 7. VOICE UNDO & SHOP NOISE GUARDRAILS (55..60) ===
  {
    id: 55,
    category: 'undo_noise_guard',
    lang: 'EN',
    utterance: 'undo',
    assertResult: (res) => {
      expect(res.kind).toBe('undo');
    },
  },
  {
    id: 56,
    category: 'undo_noise_guard',
    lang: 'HI',
    utterance: 'गलती वापस',
    assertResult: (res) => {
      expect(res.kind).toBe('undo');
    },
  },
  {
    id: 57,
    category: 'undo_noise_guard',
    lang: 'BN',
    utterance: 'ভুল হয়েছে',
    assertResult: (res) => {
      expect(res.kind).toBe('undo');
    },
  },
  {
    id: 58,
    category: 'undo_noise_guard',
    lang: 'EN',
    utterance: 'uhh mumble',
    confidence: 0.42,
    assertResult: (res) => {
      expect(res.kind).toBe('low_confidence_noise');
    },
  },
  {
    id: 59,
    category: 'undo_noise_guard',
    lang: 'Hinglish',
    utterance: 'Ramesh uncle paid rupees 200',
    confidence: 0.08,
    assertResult: (res) => {
      expect(res.kind).toBe('repayment');
    },
  },
  {
    id: 60,
    category: 'undo_noise_guard',
    lang: 'Hinglish',
    utterance: 'Ramesh uncle, 1 tata',
    assertResult: (res) => {
      expect(res.kind).toBe('bill');
      if (res.kind === 'bill') {
        expect(res.items[0].ambiguousMatches?.length).toBe(2);
      }
    },
  },
];

describe('SayBill Offline Multilingual Voice Parser (60 Utterance Benchmark)', () => {
  const durationsMs: number[] = [];
  let passedCount = 0;

  for (const tc of TEST_CASES) {
    it(`[#${tc.id} ${tc.lang}] ${tc.utterance}`, () => {
      const start = performance.now();
      const result = parseVoiceCommand(tc.utterance, INITIAL_PRODUCTS, INITIAL_CUSTOMERS, {
        confidence: tc.confidence,
        ignoreNoise: tc.ignoreNoise,
      });
      const elapsed = performance.now() - start;
      durationsMs.push(elapsed);

      tc.assertResult(result);
      passedCount += 1;
    });
  }

  afterAll(() => {
    const total = TEST_CASES.length;
    const pct = ((passedCount / total) * 100).toFixed(1);
    const avgMs =
      durationsMs.length > 0
        ? (durationsMs.reduce((a, b) => a + b, 0) / durationsMs.length).toFixed(3)
        : '0.000';
    console.log(
      `\n[SayBill Benchmark] ${passedCount}/${total} test cases passed (${pct}%) • Avg offline parse time: ${avgMs} ms`
    );
  });
});
