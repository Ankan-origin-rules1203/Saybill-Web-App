import { Product, SpeechRecognitionLocale, UnitType } from '../types/saybill';

export interface SpokenReply {
  /** Primary localized text shown on screen & spoken when a native voice is available */
  text: string;
  /** Romanized/English fallback spoken if the browser lacks a bn-IN or hi-IN TTS voice */
  fallbackText: string;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const HI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

function toLocaleDigits(val: number | string, locale: SpeechRecognitionLocale): string {
  const s = String(val);
  if (locale === 'bn-IN') {
    return s.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
  }
  if (locale === 'hi-IN') {
    return s.replace(/\d/g, (d) => HI_DIGITS[Number(d)]);
  }
  return s;
}

function unitPlural(unit: UnitType): string {
  if (unit === 'kg') return 'kilos';
  if (unit === 'litre') return 'litres';
  return 'packets';
}

function bnUnit(unit: UnitType): string {
  if (unit === 'kg') return 'কেজি';
  if (unit === 'litre') return 'লিটার';
  return 'প্যাকেট';
}

function hiUnit(unit: UnitType): string {
  if (unit === 'kg') return 'किलो';
  if (unit === 'litre') return 'लीटर';
  return 'पैकेट';
}

function localizeCustomer(customerName: string, locale: SpeechRecognitionLocale): string {
  if (customerName === 'Walk-in Customer') {
    if (locale === 'bn-IN') return 'সাধারণ ক্রেতা';
    if (locale === 'hi-IN') return 'वॉक-इन ग्राहक';
  }
  return customerName;
}

function localizeMode(
  mode: 'cash' | 'upi' | 'udhaar',
  locale: SpeechRecognitionLocale
): string {
  if (mode === 'cash') {
    if (locale === 'bn-IN') return 'নগদ';
    if (locale === 'hi-IN') return 'कैश';
    return 'CASH';
  }
  if (mode === 'udhaar') {
    if (locale === 'bn-IN') return 'ধার';
    if (locale === 'hi-IN') return 'उधार';
    return 'UDHAAR';
  }
  return 'UPI';
}

export const speechReplies = {
  shopNoise(locale: SpeechRecognitionLocale): SpokenReply {
    const en = 'Too much shop noise. Please repeat the items clearly.';
    if (locale === 'bn-IN') {
      return {
        text: 'দোকানে অনেক আওয়াজ। দয়া করে আবার পরিষ্কার করে বলুন।',
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      return {
        text: 'दुकान में शोर ज़्यादा है। कृपया सामान फिर से साफ़ बोलें।',
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },

  lowStockList(products: Product[], locale: SpeechRecognitionLocale): SpokenReply {
    const lang = locale === 'bn-IN' ? 'bn' : locale === 'hi-IN' ? 'hi' : 'en';
    if (products.length === 0) {
      const en = 'All items are well stocked!';
      if (locale === 'bn-IN') {
        return { text: 'সব জিনিস পর্যাপ্ত স্টকে আছে।', fallbackText: en };
      }
      if (locale === 'hi-IN') {
        return { text: 'सभी सामान पर्याप्त स्टॉक में हैं।', fallbackText: en };
      }
      return { text: en, fallbackText: en };
    }
    const names = products
      .slice(0, 5)
      .map((p) => p.displayName?.[lang] ?? p.name)
      .join(', ');
    const count = products.length;
    const en = `${count} items are low in stock: ${names}.`;
    if (locale === 'bn-IN') {
      return {
        text: `${toLocaleDigits(count, 'bn-IN')}টি জিনিস কম স্টকে আছে: ${names}।`,
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      return {
        text: `${toLocaleDigits(count, 'hi-IN')} सामान कम स्टॉक में हैं: ${names}।`,
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },


  billDraft(
    customerName: string,
    total: number,
    paymentMode: 'cash' | 'upi' | 'udhaar',
    locale: SpeechRecognitionLocale
  ): SpokenReply {
    const cust = localizeCustomer(customerName, locale);
    const modeLabel = localizeMode(paymentMode, locale);
    const en =
      paymentMode === 'udhaar'
        ? `${customerName}'s bill is ₹${total}. Add to udhaar? Say Yes or Confirm.`
        : `${customerName}'s bill is ₹${total} via ${paymentMode.toUpperCase()}. Say Yes or Confirm.`;

    if (locale === 'bn-IN') {
      const amt = toLocaleDigits(total, 'bn-IN');
      return {
        text:
          paymentMode === 'udhaar'
            ? `${cust}-এর বিল ${amt} টাকা। ধারে যোগ করতে চান? হ্যাঁ বা ঠিক আছে বলুন।`
            : `${cust}-এর বিল ${amt} টাকা (${modeLabel})। কনফার্ম করতে হ্যাঁ বলুন।`,
        fallbackText: en,
      };
    }

    if (locale === 'hi-IN') {
      const amt = toLocaleDigits(total, 'hi-IN');
      return {
        text:
          paymentMode === 'udhaar'
            ? `${cust} का बिल ${amt} रुपये है। उधार खाते में जोड़ें? हाँ या ठीक है बोलें।`
            : `${cust} का बिल ${amt} रुपये (${modeLabel}) है। कन्फर्म करने के लिए हाँ बोलें।`,
        fallbackText: en,
      };
    }

    return { text: en, fallbackText: en };
  },

  billConfirmed(
    customerName: string,
    total: number,
    paymentMode: 'cash' | 'upi' | 'udhaar',
    locale: SpeechRecognitionLocale
  ): SpokenReply {
    const cust = localizeCustomer(customerName, locale);
    const modeLabel = localizeMode(paymentMode, locale);
    const en =
      paymentMode === 'udhaar'
        ? `${customerName}'s bill is ₹${total}. Added to udhaar account.`
        : `${customerName}'s bill is ₹${total}. Payment recorded via ${paymentMode.toUpperCase()}.`;

    if (locale === 'bn-IN') {
      const amt = toLocaleDigits(total, 'bn-IN');
      return {
        text:
          paymentMode === 'udhaar'
            ? `${cust}-এর ${amt} টাকার বিল সেভ হয়েছে। ধারে যোগ করা হয়েছে।`
            : `${cust}-এর ${amt} টাকার ${modeLabel} বিল সেভ হয়েছে।`,
        fallbackText: en,
      };
    }

    if (locale === 'hi-IN') {
      const amt = toLocaleDigits(total, 'hi-IN');
      return {
        text:
          paymentMode === 'udhaar'
            ? `${cust} का ${amt} रुपये का बिल सेव हो गया। उधार खाते में जोड़ दिया गया है।`
            : `${cust} का ${amt} रुपये का ${modeLabel} बिल सेव हो गया।`,
        fallbackText: en,
      };
    }

    return { text: en, fallbackText: en };
  },



  unrecognizedProduct(itemName: string, locale: SpeechRecognitionLocale): SpokenReply {
    const en = `I don't recognize ${itemName}. Say its price per kg, litre, or packet to add it to your store.`;
    if (locale === 'bn-IN') {
      return {
        text: `${itemName} চিনতে পারিনি। দোকানে যোগ করতে কেজি, লিটার বা প্যাকেটের দাম বলুন।`,
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      return {
        text: `मुझे ${itemName} समझ नहीं आया। स्टोर में जोड़ने के लिए किलो, लीटर या पैकेट का भाव बोलें।`,
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },



  missingQuantity(product: Product, locale: SpeechRecognitionLocale): SpokenReply {
    const u = unitPlural(product.unit);
    const en = `How many ${u} of ${product.name}?`;
    if (locale === 'bn-IN') {
      return {
        text: `${product.name} কত ${bnUnit(product.unit)} লাগবে?`,
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      return {
        text: `${product.hindiName} कितना ${hiUnit(product.unit)} चाहिए?`,
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },



  ambiguousProducts(matches: Product[], locale: SpeechRecognitionLocale): SpokenReply {
    const first = matches[0];
    const second = matches[1];
    const fLabel = `${first.name}${first.packLabel ? ` ${first.packLabel}` : ''} (₹${first.price})`;
    const sLabel = `${second.name}${second.packLabel ? ` ${second.packLabel}` : ''} (₹${second.price})`;
    const en = `Did you mean ${fLabel} or ${sLabel}? Say 1 or 2.`;

    if (locale === 'bn-IN') {
      return {
        text: `আপনি কি ${fLabel} নাকি ${sLabel} বলেছেন? ১ বা ২ বলুন।`,
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      return {
        text: `क्या आपका मतलब ${fLabel} या ${sLabel} है? १ या २ बोलें।`,
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },



  udhaarQuery(
    customerName: string,
    balance: number,
    found: boolean,
    locale: SpeechRecognitionLocale
  ): SpokenReply {
    if (!found) {
      const en = `No udhaar account found for ${customerName}.`;
      if (locale === 'bn-IN') {
        return { text: `${customerName}-এর কোনো বাকি খাতা পাওয়া যায়নি।`, fallbackText: en };
      }
      if (locale === 'hi-IN') {
        return { text: `${customerName} का कोई उधार खाता नहीं मिला।`, fallbackText: en };
      }
      return { text: en, fallbackText: en };
    }

    const en = `${customerName}'s outstanding udhaar balance is ₹${balance}.`;
    if (locale === 'bn-IN') {
      const amt = toLocaleDigits(balance, 'bn-IN');
      return {
        text: `${customerName}-এর মোট বাকি ${amt} টাকা।`,
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      const amt = toLocaleDigits(balance, 'hi-IN');
      return {
        text: `${customerName} का बाकी उधार ${amt} रुपये है।`,
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },



  repaymentDraft(
    customerName: string,
    amount: number,
    mode: 'cash' | 'upi',
    locale: SpeechRecognitionLocale
  ): SpokenReply {
    const modeLabel = localizeMode(mode, locale);
    const en = `${customerName} paid ₹${amount} ${mode}. Say Yes or Confirm to update balance.`;
    if (locale === 'bn-IN') {
      const amt = toLocaleDigits(amount, 'bn-IN');
      return {
        text: `${customerName} ${amt} টাকা (${modeLabel}) দিয়েছেন। কনফার্ম করতে হ্যাঁ বলুন।`,
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      const amt = toLocaleDigits(amount, 'hi-IN');
      return {
        text: `${customerName} ने ${amt} रुपये ${modeLabel} दिए। कन्फर्म करने के लिए हाँ बोलें।`,
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },



  repaymentConfirmed(
    customerName: string,
    amount: number,
    remaining: number,
    locale: SpeechRecognitionLocale,
    overpayment = 0
  ): SpokenReply {
    const extraEn = overpayment > 0 ? ` Change / Advance: ₹${overpayment}.` : '';
    const en = `Recorded ₹${amount} payment from ${customerName}. Updated udhaar balance is ₹${remaining}.${extraEn}`;
    if (locale === 'bn-IN') {
      const extraBn =
        overpayment > 0 ? ` ফেরত বা অগ্রিম ${toLocaleDigits(overpayment, 'bn-IN')} টাকা।` : '';
      return {
        text: `${customerName}-এর ${toLocaleDigits(amount, 'bn-IN')} টাকা জমা হয়েছে। এখন বাকি ${toLocaleDigits(remaining, 'bn-IN')} টাকা।${extraBn}`,
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      const extraHi =
        overpayment > 0 ? ` वापसी या एडवांस ${toLocaleDigits(overpayment, 'hi-IN')} रुपये।` : '';
      return {
        text: `${customerName} के ${toLocaleDigits(amount, 'hi-IN')} रुपये जमा हो गए। अब बाकी उधार ${toLocaleDigits(remaining, 'hi-IN')} रुपये है।${extraHi}`,
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },



  directUdhaarDraft(
    customerName: string,
    amount: number,
    locale: SpeechRecognitionLocale
  ): SpokenReply {
    const en = `Ready to add ₹${amount} to ${customerName}'s udhaar khata. Say Yes or Confirm.`;
    if (locale === 'bn-IN') {
      const amt = toLocaleDigits(amount, 'bn-IN');
      return {
        text: `${customerName}-এর খাতায় ${amt} টাকা ধার। কনফার্ম করতে হ্যাঁ বলুন।`,
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      const amt = toLocaleDigits(amount, 'hi-IN');
      return {
        text: `${customerName} के खाते में ${amt} रुपये उधार। कन्फर्म करने के लिए हाँ बोलें।`,
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },



  directUdhaarConfirmed(
    customerName: string,
    amount: number,
    updatedBalance: number,
    locale: SpeechRecognitionLocale
  ): SpokenReply {
    const en = `Added ₹${amount} to ${customerName}'s udhaar account. Updated balance is ₹${updatedBalance}.`;
    if (locale === 'bn-IN') {
      return {
        text: `${customerName}-এর খাতায় ${toLocaleDigits(amount, 'bn-IN')} টাকা ধার লেখা হয়েছে। মোট বাকি ${toLocaleDigits(updatedBalance, 'bn-IN')} টাকা।`,
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      return {
        text: `${customerName} के खाते में ${toLocaleDigits(amount, 'hi-IN')} रुपये उधार जुड़ गया। अब कुल बाकी ${toLocaleDigits(updatedBalance, 'hi-IN')} रुपये है।`,
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },



  stockQuery(product: Product, locale: SpeechRecognitionLocale): SpokenReply {
    const en = `${product.name} has ${product.stock} ${product.unit} remaining in stock.`;
    if (locale === 'bn-IN') {
      return {
        text: `${product.name} এখন ${toLocaleDigits(product.stock, 'bn-IN')} ${bnUnit(product.unit)} বাকি আছে।`,
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      return {
        text: `${product.hindiName} अभी ${toLocaleDigits(product.stock, 'hi-IN')} ${hiUnit(product.unit)} बचा है।`,
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },



  restockDraft(
    qty: number,
    unit: UnitType,
    name: string,
    locale: SpeechRecognitionLocale
  ): SpokenReply {
    const en = `Ready to add ${qty} ${unit} of ${name} to restock list. Say Yes or Confirm.`;
    if (locale === 'bn-IN') {
      return {
        text: `${toLocaleDigits(qty, 'bn-IN')} ${bnUnit(unit)} ${name} রিস্টক লিস্টে যোগ করতে চান? হ্যাঁ বলুন।`,
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      return {
        text: `${toLocaleDigits(qty, 'hi-IN')} ${hiUnit(unit)} ${name} रीस्टॉक लिस्ट में जोड़ें? हाँ बोलें।`,
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },



  restockAdded(
    qty: number,
    unit: UnitType,
    name: string,
    locale: SpeechRecognitionLocale
  ): SpokenReply {
    const en = `Added ${qty} ${unit} of ${name} to tomorrow's restock list.`;
    if (locale === 'bn-IN') {
      return {
        text: `${toLocaleDigits(qty, 'bn-IN')} ${bnUnit(unit)} ${name} কালকের রিস্টক লিস্টে যোগ করা হয়েছে।`,
        fallbackText: en,
      };
    }
    if (locale === 'hi-IN') {
      return {
        text: `${toLocaleDigits(qty, 'hi-IN')} ${hiUnit(unit)} ${name} कल की रीस्टॉक लिस्ट में जोड़ दिया गया है।`,
        fallbackText: en,
      };
    }
    return { text: en, fallbackText: en };
  },


};
