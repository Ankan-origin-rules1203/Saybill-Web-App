import assert from 'node:assert/strict';
import { INITIAL_CUSTOMERS, INITIAL_PRODUCTS, INITIAL_TRANSACTIONS } from '../data/sampleData';
import { calculateRestockedStock } from './inventory';
import { normalizeMultilingualText } from './multilingualDict';
import { deductBillStock, getBillStockIssues, roundStockQuantity } from './stockValidation';
import { parseVoiceCommand } from './voiceParser';

// 1. Flagship billing + udhaar + restock note
const r1 = parseVoiceCommand(
  'Ramesh uncle, 2 kg sugar, 1 litre mustard oil and 2 packets Parle-G. Add it to udhaar, and note mustard oil is running low.',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(r1.kind, 'bill');
if (r1.kind === 'bill') {
  assert.equal(r1.customerName, 'Ramesh Uncle');
  assert.equal(r1.paymentMode, 'udhaar');
  assert.equal(r1.items.length, 3);
  assert.equal(r1.items[0].product?.id, 'p1');
  assert.equal(r1.items[0].quantity, 2);
  assert.equal(r1.items[1].product?.id, 'p2');
  assert.equal(r1.items[1].quantity, 1);
  assert.equal(r1.items[2].product?.id, 'p3');
  assert.equal(r1.items[2].quantity, 2);
  assert.ok(r1.restockMentions.includes('Mustard Oil (Sarson Tel)'));
}

// 2. Phonetic + Bengali/Hinglish normalization + pao unit
const r2 = parseVoiceCommand(
  'Sunita didi, 1 pao chini, 1 litre shorsher tel and 2 packets parleji',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(r2.kind, 'bill');
if (r2.kind === 'bill') {
  assert.equal(r2.customerName, 'Sunita Didi');
  assert.equal(r2.items[0].product?.id, 'p1');
  assert.equal(r2.items[0].quantity, 0.25);
  assert.equal(r2.items[1].product?.id, 'p2');
  assert.equal(r2.items[2].product?.id, 'p3');
}

// 3. Udhaar query
const r3 = parseVoiceCommand('Ramesh uncle ka baaki kitna hai?', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r3.kind, 'udhaar_query');
if (r3.kind === 'udhaar_query') {
  assert.equal(r3.matchedCustomer?.id, 'c1');
}

// 4. Repayment
const r4 = parseVoiceCommand('Ramesh uncle paid 300 rupees cash', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r4.kind, 'repayment');
if (r4.kind === 'repayment') {
  assert.equal(r4.matchedCustomer?.id, 'c1');
  assert.equal(r4.amount, 300);
  assert.equal(r4.paymentMode, 'cash');
}

// 5. Stock query
const r5 = parseVoiceCommand('Chini kitna bacha hai?', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r5.kind, 'stock_query');
if (r5.kind === 'stock_query') {
  assert.equal(r5.matchedProduct?.id, 'p1');
}

// 6. Restock add
const r6 = parseVoiceCommand('Add 5 kg loose dal to restock', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r6.kind, 'restock_add');
if (r6.kind === 'restock_add') {
  assert.equal(r6.matchedProduct?.id, 'p6');
  assert.equal(r6.quantity, 5);
}

// 7. Low confidence noise
const r7 = parseVoiceCommand('uhh mumble', INITIAL_PRODUCTS, INITIAL_CUSTOMERS, { confidence: 0.42 });
assert.equal(r7.kind, 'low_confidence_noise');

// 8. Ambiguous product ("Tata")
const r8 = parseVoiceCommand('Ramesh uncle, 1 tata', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r8.kind, 'bill');
if (r8.kind === 'bill') {
  assert.equal(r8.items[0].ambiguousMatches?.length, 2);
}

// 9. Unclear quantity ("sugar")
const r9 = parseVoiceCommand('Ramesh uncle, sugar', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r9.kind, 'bill');
if (r9.kind === 'bill') {
  assert.equal(r9.items[0].missingField, 'quantity');
}

// 10. Unrecognized product ("2 packet kurkure")
const r10 = parseVoiceCommand('2 packet kurkure', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r10.kind, 'bill');
if (r10.kind === 'bill') {
  assert.equal(r10.items[0].missingField, 'product');
  assert.equal(r10.items[0].unrecognizedName, 'Kurkure');
}

// 11. Hinglish confidence 0 and 0.58 must NOT trigger shop noise
const r11a = parseVoiceCommand('Ankan ka khata mein 140 udhar', INITIAL_PRODUCTS, INITIAL_CUSTOMERS, {
  confidence: 0,
});
assert.equal(r11a.kind, 'direct_udhaar');
if (r11a.kind === 'direct_udhaar') {
  assert.equal(r11a.customerName, 'Ankan');
  assert.equal(r11a.amount, 140);
  assert.equal(r11a.isNewCustomer, true);
}

const r11b = parseVoiceCommand(
  'Ankan ka khata mein rupaye 140 udhar',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS,
  { confidence: 0.58 }
);
assert.equal(r11b.kind, 'direct_udhaar');
if (r11b.kind === 'direct_udhaar') {
  assert.equal(r11b.customerName, 'Ankan');
  assert.equal(r11b.amount, 140);
}

// 12. "Ankan ke khate mein 140 udhaar"
const r12 = parseVoiceCommand('Ankan ke khate mein 140 udhaar', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r12.kind, 'direct_udhaar');
if (r12.kind === 'direct_udhaar') {
  assert.equal(r12.customerName, 'Ankan');
  assert.equal(r12.amount, 140);
}

// 13. "Ankan Khate Mein Tata Ti Rupayee" -> Ankan + UDHAAR + Tata Tea (missing qty)
const r13 = parseVoiceCommand('Ankan Khate Mein Tata Ti Rupayee', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r13.kind, 'bill');
if (r13.kind === 'bill') {
  assert.equal(r13.customerName, 'Ankan');
  assert.equal(r13.paymentMode, 'udhaar');
  assert.equal(r13.items.length, 1);
  assert.equal(r13.items[0].product?.id, 'p5');
  assert.equal(r13.items[0].missingField, 'quantity');
}

// 14. Noise card "Use Anyway" bypasses low confidence
const r14 = parseVoiceCommand('Ankan ka khata mein 140 udhar', INITIAL_PRODUCTS, INITIAL_CUSTOMERS, {
  confidence: 0.35,
  ignoreNoise: true,
});
assert.equal(r14.kind, 'direct_udhaar');

// 15. Sample transactions include today's calendar day entries regardless of midnight hour
const today = new Date();
const todaysCount = INITIAL_TRANSACTIONS.filter((t) => {
  const d = new Date(t.createdAt);
  return (
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  );
}).length;
assert.ok(todaysCount >= 4, `Expected >=4 today transactions, got ${todaysCount}`);

// 16. Unit mismatch flagging ("Tata Tea 1kg" vs catalog "250 g packet")
const r16 = parseVoiceCommand('Tata Tea 1kg', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r16.kind, 'bill');
if (r16.kind === 'bill') {
  assert.equal(r16.items[0].product?.id, 'p5');
  assert.equal(r16.items[0].spokenUnit, 'kg');
  assert.ok(r16.items[0].unitMismatchWarning?.includes('250 g packet'));
}

// 17. Bengali billing: "Ramesh kaku, dui kilo chini ar ek litre shorsher tel, baki te lekho"
const r17 = parseVoiceCommand(
  'Ramesh kaku, dui kilo chini ar ek litre shorsher tel, baki te lekho',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(r17.kind, 'bill');
if (r17.kind === 'bill') {
  assert.equal(r17.customerName, 'Ramesh Uncle');
  assert.equal(r17.paymentMode, 'udhaar');
  assert.equal(r17.items.length, 2);
  assert.equal(r17.items[0].product?.id, 'p1');
  assert.equal(r17.items[0].quantity, 2);
  assert.equal(r17.items[1].product?.id, 'p2');
  assert.equal(r17.items[1].quantity, 1);
}

// 18. Bengali direct udhaar: "Ramesh kaku er khata te 200 taka baki"
const r18 = parseVoiceCommand(
  'Ramesh kaku er khata te 200 taka baki',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(r18.kind, 'direct_udhaar');
if (r18.kind === 'direct_udhaar') {
  assert.equal(r18.customerName, 'Ramesh Uncle');
  assert.equal(r18.amount, 200);
}

// 19. Bengali balance check: "Ramesh kaku r baki koto?"
const r19 = parseVoiceCommand('Ramesh kaku r baki koto?', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r19.kind, 'udhaar_query');
if (r19.kind === 'udhaar_query') {
  assert.equal(r19.matchedCustomer?.id, 'c1');
}

// 20. Bengali script + digits: "রমেশ কাকু, ২ কেজি চিনি আর ১ লিটার সরষের তেল, বাকিতে লেখো"
const r20 = parseVoiceCommand(
  'রমেশ কাকু, ২ কেজি চিনি আর ১ লিটার সরষের তেল, বাকিতে লেখো',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(r20.kind, 'bill');
if (r20.kind === 'bill') {
  assert.equal(r20.paymentMode, 'udhaar');
  assert.equal(r20.items.length, 2);
  assert.equal(r20.items[0].product?.id, 'p1');
  assert.equal(r20.items[0].quantity, 2);
  assert.equal(r20.items[1].product?.id, 'p2');
  assert.equal(r20.items[1].quantity, 1);
}

// 21. Fuzzy Levenshtein STT typo + filler verb stripping: "2 kg sugaar de do"
const r21 = parseVoiceCommand('2 kg sugaar de do', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r21.kind, 'bill');
if (r21.kind === 'bill') {
  assert.equal(r21.items[0].product?.id, 'p1');
  assert.equal(r21.items[0].quantity, 2);
}

// 22. Native Bengali direct udhaar: "রমেশ আঙ্কেল 220 টাকা ধার"
const r22 = parseVoiceCommand('রমেশ আঙ্কেল 220 টাকা ধার', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r22.kind, 'direct_udhaar');
if (r22.kind === 'direct_udhaar') {
  assert.equal(r22.customerName, 'Ramesh Uncle');
  assert.equal(r22.paymentMode, 'udhaar');
  assert.equal(r22.amount, 220);
}

// 23. Unseen native Bengali & Hindi honorifics + direct udhaar
const r23 = parseVoiceCommand('বিকাশ আঙ্কেল 150 টাকা ধার', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r23.kind, 'direct_udhaar');
if (r23.kind === 'direct_udhaar') {
  assert.equal(r23.customerName, 'বিকাশ Uncle');
  assert.equal(r23.paymentMode, 'udhaar');
  assert.equal(r23.amount, 150);
}

const r24 = parseVoiceCommand('सुरेश चाचा 300 रुपये उधार', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r24.kind, 'direct_udhaar');
if (r24.kind === 'direct_udhaar') {
  assert.equal(r24.customerName, 'सुरेश Chacha');
  assert.equal(r24.paymentMode, 'udhaar');
  assert.equal(r24.amount, 300);
}

// 25. Hindi STT typo + bare amount without currency: "रमेश अंकल का 220 उधर"
const r25 = parseVoiceCommand('रमेश अंकल का 220 उधर', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r25.kind, 'direct_udhaar');
if (r25.kind === 'direct_udhaar') {
  assert.equal(r25.customerName, 'Ramesh Uncle');
  assert.equal(r25.paymentMode, 'udhaar');
  assert.equal(r25.amount, 220);
}

// 26. Bengali bare amount without টাকা: "রমেশ আঙ্কেল 220 ধার"
const r26 = parseVoiceCommand('রমেশ আঙ্কেল 220 ধার', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r26.kind, 'direct_udhaar');
if (r26.kind === 'direct_udhaar') {
  assert.equal(r26.customerName, 'Ramesh Uncle');
  assert.equal(r26.paymentMode, 'udhaar');
  assert.equal(r26.amount, 220);
}

// 27. Hindi repayment parsing: "रमेश काका ने 200 रुपए दिए"
const r27 = parseVoiceCommand('रमेश काका ने 200 रुपए दिए', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r27.kind, 'repayment');
if (r27.kind === 'repayment') {
  assert.equal(r27.customerName, 'Ramesh Uncle');
  assert.equal(r27.amount, 200);
}

// 28. Bengali repayment parsing: "রমেশ কাকু ৩০০ টাকা দিয়েছেন"
const r28 = parseVoiceCommand('রমেশ কাকু ৩০০ টাকা দিয়েছেন', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r28.kind, 'repayment');
if (r28.kind === 'repayment') {
  assert.equal(r28.customerName, 'Ramesh Uncle');
  assert.equal(r28.amount, 300);
}

// 29. Low-stock query intent (Hindi & Bengali)
const r29 = parseVoiceCommand('कौन-कौन से कम स्टॉक हैं?', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r29.kind, 'low_stock_query');

const r30 = parseVoiceCommand('কম স্টক কি কি আছে?', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r30.kind, 'low_stock_query');

// 31. Indian fractional units (aadha, paav, dedh, dhai)
const r31 = parseVoiceCommand('aadha kg sugar aur dedh litre mustard oil', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r31.kind, 'bill');
if (r31.kind === 'bill') {
  assert.equal(r31.items[0].quantity, 0.5);
  assert.equal(r31.items[1].quantity, 1.5);
}

const r32 = parseVoiceCommand('পোয়া কেজি ডাল', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r32.kind, 'bill');
if (r32.kind === 'bill') {
  assert.equal(r32.items[0].quantity, 0.25);
}

// Decimal measurements are preserved in numeric and spoken-point quantities.
const decimalToorDal = parseVoiceCommand('Loose Toor Dal 2.1 kg', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(decimalToorDal.kind, 'bill');
if (decimalToorDal.kind === 'bill') {
  assert.equal(decimalToorDal.items[0].quantity, 2.1);
}

const decimalSugar = parseVoiceCommand('2.1kg sugar', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(decimalSugar.kind, 'bill');
if (decimalSugar.kind === 'bill') {
  assert.equal(decimalSugar.items[0].quantity, 2.1);
}

const decimalMustardOil = parseVoiceCommand('0.5 litre mustard oil', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(decimalMustardOil.kind, 'bill');
if (decimalMustardOil.kind === 'bill') {
  assert.equal(decimalMustardOil.items[0].quantity, 0.5);
}

const quarterLitreOil = parseVoiceCommand('1.25 litre mustard oil', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(quarterLitreOil.kind, 'bill');
if (quarterLitreOil.kind === 'bill') {
  assert.equal(quarterLitreOil.items[0].quantity, 1.25);
}

const spokenDecimal = parseVoiceCommand('2 point 1 kg toor dal', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(spokenDecimal.kind, 'bill');
if (spokenDecimal.kind === 'bill') {
  assert.equal(spokenDecimal.items[0].quantity, 2.1);
}

assert.equal(normalizeMultilingualText('two point one'), '2.1');
assert.equal(normalizeMultilingualText('2 दशमलव 1'), '2.1');
assert.equal(normalizeMultilingualText('दो दशमलव एक'), '2.1');
assert.equal(normalizeMultilingualText('2 দশমিক 1'), '2.1');
assert.equal(normalizeMultilingualText('দুই দশমিক এক'), '2.1');
assert.equal(roundStockQuantity(0.3 - 0.2), 0.1);

// 35. Inventory stock additions in English, Hinglish, Hindi, and Bengali
const stockAddEnglish = parseVoiceCommand(
  'restock 10 kg sugar',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(stockAddEnglish.kind, 'inventory_restock');
if (stockAddEnglish.kind === 'inventory_restock') {
  assert.equal(stockAddEnglish.matchedProduct?.id, 'p1');
  assert.equal(stockAddEnglish.quantity, 10);
  assert.equal(stockAddEnglish.unit, 'kg');
}

const stockAddHinglish = parseVoiceCommand(
  'sugar mein 15 kg stock add karo',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(stockAddHinglish.kind, 'inventory_restock');
if (stockAddHinglish.kind === 'inventory_restock') {
  assert.equal(stockAddHinglish.matchedProduct?.id, 'p1');
  assert.equal(stockAddHinglish.quantity, 15);
}

const stockAddHindi = parseVoiceCommand(
  'चीनी 10 किलो स्टॉक जोड़ो',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(stockAddHindi.kind, 'inventory_restock');
if (stockAddHindi.kind === 'inventory_restock') {
  assert.equal(stockAddHindi.matchedProduct?.id, 'p1');
  assert.equal(stockAddHindi.quantity, 10);
}

const stockAddBengali = parseVoiceCommand(
  'চিনি ১০ কেজি স্টক যোগ করো',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(stockAddBengali.kind, 'inventory_restock');
if (stockAddBengali.kind === 'inventory_restock') {
  assert.equal(stockAddBengali.matchedProduct?.id, 'p1');
  assert.equal(stockAddBengali.quantity, 10);
}

const stockAddPackets = parseVoiceCommand(
  'add 5 packets Tata Salt',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(stockAddPackets.kind, 'inventory_restock');
if (stockAddPackets.kind === 'inventory_restock') {
  assert.equal(stockAddPackets.matchedProduct?.id, 'p4');
  assert.equal(stockAddPackets.quantity, 5);
  assert.equal(stockAddPackets.unit, 'packet');
}

const stockAddMissingQuantity = parseVoiceCommand(
  'restock sugar',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(stockAddMissingQuantity.kind, 'inventory_restock');
if (stockAddMissingQuantity.kind === 'inventory_restock') {
  assert.equal(stockAddMissingQuantity.matchedProduct?.id, 'p1');
  assert.equal(stockAddMissingQuantity.quantity, null);
}

const ambiguousStockAdd = parseVoiceCommand(
  'restock 2 kg tata',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(ambiguousStockAdd.kind, 'inventory_restock');
if (ambiguousStockAdd.kind === 'inventory_restock') {
  assert.equal(ambiguousStockAdd.ambiguousMatches?.length, 2);
}

// Oversized bill lines are validated against aggregate, current stock and cannot deduct below zero.
const oversoldBill = parseVoiceCommand(
  '25 kg sugar on udhaar',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(oversoldBill.kind, 'bill');
if (oversoldBill.kind === 'bill') {
  const requests = oversoldBill.items.flatMap((item) =>
    item.product && item.quantity !== null
      ? [{ productId: item.product.id, productName: item.product.name, quantity: item.quantity }]
      : []
  );
  const stockIssues = getBillStockIssues(requests, INITIAL_PRODUCTS);
  assert.equal(stockIssues.length, 1);
  assert.equal(stockIssues[0].productId, 'p1');
  assert.equal(stockIssues[0].requestedQty, 25);
  assert.equal(stockIssues[0].availableStock, 24);
  assert.equal(deductBillStock(INITIAL_PRODUCTS, requests).find((product) => product.id === 'p1')?.stock, 24);
}

const duplicateProductRequests = [
  { productId: 'p1', productName: 'Sugar', quantity: 13 },
  { productId: 'p1', productName: 'Sugar', quantity: 12 },
];
const duplicateStockIssues = getBillStockIssues(duplicateProductRequests, INITIAL_PRODUCTS);
assert.equal(duplicateStockIssues.length, 1);
assert.equal(duplicateStockIssues[0].requestedQty, 25);
assert.ok(deductBillStock(INITIAL_PRODUCTS, duplicateProductRequests).every((product) => product.stock >= 0));

const noSugarStock = INITIAL_PRODUCTS.map((product) =>
  product.id === 'p1' ? { ...product, stock: 0 } : product
);
const outOfStockIssue = getBillStockIssues(
  [{ productId: 'p1', productName: 'Sugar', quantity: 1 }],
  noSugarStock
);
assert.equal(outOfStockIssue[0].isOutOfStock, true);
assert.equal(deductBillStock(noSugarStock, [{ productId: 'p1', productName: 'Sugar', quantity: 1 }])
  .find((product) => product.id === 'p1')?.stock, 0);

// 37. Inventory product removal recognizes English, Hinglish, Hindi, and Bengali commands.
const removeSugarEnglish = parseVoiceCommand(
  'remove sugar from restock',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(removeSugarEnglish.kind, 'inventory_delete');
if (removeSugarEnglish.kind === 'inventory_delete') {
  assert.equal(removeSugarEnglish.matchedProduct?.id, 'p1');
}

const removeSaltEnglish = parseVoiceCommand(
  'delete Tata Salt from inventory',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(removeSaltEnglish.kind, 'inventory_delete');
if (removeSaltEnglish.kind === 'inventory_delete') {
  assert.equal(removeSaltEnglish.matchedProduct?.id, 'p4');
}

const removeOilHinglish = parseVoiceCommand(
  'remove mustard oil',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(removeOilHinglish.kind, 'inventory_delete');
if (removeOilHinglish.kind === 'inventory_delete') {
  assert.equal(removeOilHinglish.matchedProduct?.id, 'p2');
}

const removeSugarHinglish = parseVoiceCommand(
  'sugar ko restock se hata do',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(removeSugarHinglish.kind, 'inventory_delete');
if (removeSugarHinglish.kind === 'inventory_delete') {
  assert.equal(removeSugarHinglish.matchedProduct?.id, 'p1');
}

const removeSaltHinglish = parseVoiceCommand(
  'Tata Salt delete karo',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(removeSaltHinglish.kind, 'inventory_delete');
if (removeSaltHinglish.kind === 'inventory_delete') {
  assert.equal(removeSaltHinglish.matchedProduct?.id, 'p4');
}

const removeSaltHindi = parseVoiceCommand(
  'नमक डिलीट करो',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(removeSaltHindi.kind, 'inventory_delete');
if (removeSaltHindi.kind === 'inventory_delete') {
  assert.equal(removeSaltHindi.matchedProduct?.id, 'p4');
}

const removeSugarHindi = parseVoiceCommand(
  'चीनी को स्टॉक से हटा दो',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(removeSugarHindi.kind, 'inventory_delete');
if (removeSugarHindi.kind === 'inventory_delete') {
  assert.equal(removeSugarHindi.matchedProduct?.id, 'p1');
}

const removeSugarBengali = parseVoiceCommand(
  'চিনি স্টক থেকে বাদ দাও',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(removeSugarBengali.kind, 'inventory_delete');
if (removeSugarBengali.kind === 'inventory_delete') {
  assert.equal(removeSugarBengali.matchedProduct?.id, 'p1');
}

const removeSaltBengali = parseVoiceCommand(
  'লবণ মুছে ফেলো',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(removeSaltBengali.kind, 'inventory_delete');
if (removeSaltBengali.kind === 'inventory_delete') {
  assert.equal(removeSaltBengali.matchedProduct?.id, 'p4');
}

const ambiguousProductRemoval = parseVoiceCommand(
  'delete tata from inventory',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(ambiguousProductRemoval.kind, 'inventory_delete');
if (ambiguousProductRemoval.kind === 'inventory_delete') {
  assert.equal(ambiguousProductRemoval.matchedProduct, undefined);
  assert.equal(ambiguousProductRemoval.ambiguousMatches?.length, 2);
}

const unknownProductRemoval = parseVoiceCommand(
  'remove kurkure from inventory',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(unknownProductRemoval.kind, 'inventory_delete');
if (unknownProductRemoval.kind === 'inventory_delete') {
  assert.equal(unknownProductRemoval.matchedProduct, undefined);
  assert.equal(unknownProductRemoval.ambiguousMatches, undefined);
}

// 36. Restocking adds to the prior stock rather than replacing it.
assert.equal(calculateRestockedStock(24, 10), 34);
assert.equal(calculateRestockedStock(3.5, 0.25), 3.75);

// 32. Split / mixed payment: "Ramesh uncle 2 kg sugar, 50 cash diya, baaki udhaar"
const r33 = parseVoiceCommand(
  'Ramesh uncle 2 kg sugar, 50 cash diya, baaki udhaar',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(r33.kind, 'bill');
if (r33.kind === 'bill') {
  assert.equal(r33.customerName, 'Ramesh Uncle');
  assert.equal(r33.paymentMode, 'udhaar');
  assert.equal(r33.cashPaid, 50);
  assert.equal(r33.items.length, 1);
  assert.equal(r33.items[0].product?.id, 'p1');
}

// 33. Voice undo triggers
assert.equal(parseVoiceCommand('galti ho gayi undo', INITIAL_PRODUCTS, INITIAL_CUSTOMERS).kind, 'undo');
assert.equal(parseVoiceCommand('ভুল হয়েছে', INITIAL_PRODUCTS, INITIAL_CUSTOMERS).kind, 'undo');

// 34. Biscuit, Maggi, Bread with Indic digits & Hindi/Bengali aliases
const r34 = parseVoiceCommand('२ पैकेट बिस्किट और १ मैगी', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r34.kind, 'bill');
if (r34.kind === 'bill') {
  assert.equal(r34.items.length, 2);
  assert.equal(r34.items[0].product?.id, 'p3');
  assert.equal(r34.items[0].quantity, 2);
  assert.equal(r34.items[1].product?.id, 'p16');
  assert.equal(r34.items[1].quantity, 1);
}

const r35 = parseVoiceCommand('৩ প্যাকেট পাউরুটি', INITIAL_PRODUCTS, INITIAL_CUSTOMERS);
assert.equal(r35.kind, 'bill');
if (r35.kind === 'bill') {
  assert.equal(r35.items[0].product?.id, 'p17');
  assert.equal(r35.items[0].quantity, 3);
}

// 36. Spoken number words + no-comma multi-item + leading customer + trailing "कैसे" (cash)
const r36 = parseVoiceCommand(
  'अमित पांच किलो आटा एक किलो दाल एक पैकेट नमक कैसे',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(r36.kind, 'bill');
if (r36.kind === 'bill') {
  assert.equal(r36.customerName, 'अमित');
  assert.equal(r36.paymentMode, 'cash');
  assert.equal(r36.items.length, 3);
  assert.equal(r36.items[0].product?.id, 'p8');
  assert.equal(r36.items[0].quantity, 5);
  assert.equal(r36.items[1].product?.id, 'p6');
  assert.equal(r36.items[1].quantity, 1);
  assert.equal(r36.items[2].product?.id, 'p4');
  assert.equal(r36.items[2].quantity, 1);
}

// 37. Leading customer "राजू भाई" + bottle unit + Cold Drink + online/UPI
const r37 = parseVoiceCommand(
  'राजू भाई 2 बोतल कोल्ड ड्रिंक ऑनलाइन',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(r37.kind, 'bill');
if (r37.kind === 'bill') {
  assert.equal(r37.customerName, 'राजू भाई');
  assert.equal(r37.paymentMode, 'upi');
  assert.equal(r37.items.length, 1);
  assert.equal(r37.items[0].product?.id, 'p18');
  assert.equal(r37.items[0].quantity, 2);
}

// 38. Bengali spoken numbers + no-comma multi-item + ইউপিআই
const r38 = parseVoiceCommand(
  'দু কেজি চিনি তিন প্যাকেট বিস্কুট ইউপিআই',
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS
);
assert.equal(r38.kind, 'bill');
if (r38.kind === 'bill') {
  assert.equal(r38.paymentMode, 'upi');
  assert.equal(r38.items.length, 2);
  assert.equal(r38.items[0].product?.id, 'p1');
  assert.equal(r38.items[0].quantity, 2);
  assert.equal(r38.items[1].product?.id, 'p3');
  assert.equal(r38.items[1].quantity, 3);
}

// 39. Valid recognized speech with low confidence (e.g. 0.08 or 0.35) should ALWAYS be accepted
const r39 = parseVoiceCommand('Ramesh uncle', INITIAL_PRODUCTS, INITIAL_CUSTOMERS, {
  confidence: 0.35,
});
assert.notEqual(r39.kind, 'low_confidence_noise');

const r40 = parseVoiceCommand('Ramesh uncle paid rupees 200', INITIAL_PRODUCTS, INITIAL_CUSTOMERS, {
  confidence: 0.08,
});
assert.equal(r40.kind, 'repayment');

console.log('ALL_PARSER_TESTS_PASSED');
