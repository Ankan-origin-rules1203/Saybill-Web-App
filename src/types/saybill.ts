export type UnitType = 'kg' | 'litre' | 'packet';

export type PaymentMode = 'cash' | 'upi' | 'udhaar';

export type AppLang = 'en' | 'hi' | 'bn';

export interface LocalizedName {
  en: string;
  hi: string;
  bn: string;
}

export type SpeechLanguageMode = 'english' | 'hinglish';

export type SpeechRecognitionLocale = 'en-IN' | 'hi-IN' | 'bn-IN';

export type AppTab = 'dashboard' | 'udhaar' | 'inventory' | 'receipts';

export interface Product {
  id: string;
  name: string;
  hindiName: string;
  displayName?: LocalizedName;
  category:
    | 'Loose Staples'
    | 'Oils & Ghee'
    | 'Biscuits & Snacks'
    | 'Beverages'
    | 'Dairy & Fresh'
    | 'Home & Personal';
  unit: UnitType;
  packLabel?: string;
  price: number;
  stock: number;
  lowStockThreshold: number;
  isLoose: boolean;
  aliases: string[];
}

export interface Customer {
  id: string;
  name: string;
  displayName?: LocalizedName;
  phone: string;
  udhaarBalance: number;
  lastActivityAt: string;
  notes?: string;
  localizedNotes?: LocalizedName;
  aliases?: string[];
}

export interface BillItem {
  productId: string;
  productName: string;
  hindiName: string;
  displayName?: LocalizedName;
  quantity: number;
  displayQuantity?: string;
  unit: UnitType;
  unitPrice: number;
  lineTotal: number;
}

export interface Transaction {
  id: string;
  receiptNumber: string;
  type: 'sale' | 'repayment';
  customerId?: string;
  customerName: string;
  paymentMode: PaymentMode;
  items: BillItem[];
  totalAmount: number;
  cashPaid?: number;
  udhaarAdded?: number;
  previousUdhaar?: number;
  updatedUdhaar?: number;
  overpayment?: number;
  restockNotes?: string[];
  createdAt: string;
  inputSource: 'mic' | 'wispr_or_text' | 'quick_sample' | 'manual';
  rawUtterance?: string;
}

export interface RestockItem {
  id: string;
  productId?: string;
  productName: string;
  displayName?: LocalizedName;
  quantityToOrder: number;
  unit: UnitType;
  reason: 'low_stock' | 'voice_note' | 'manual';
  addedAt: string;
  ordered: boolean;
}

export interface DraftBillItem {
  tempId: string;
  rawText: string;
  product?: Product;
  quantity: number | null;
  unit: UnitType | null;
  spokenUnit?: UnitType;
  unitMismatchWarning?: string;
  displayQuantity?: string;
  missingField?: 'quantity' | 'product';
  ambiguousMatches?: Product[];
  unrecognizedName?: string;
}

export type ParsedCommandResult =
  | {
      kind: 'low_confidence_noise';
      rawText: string;
      confidence: number;
    }
  | {
      kind: 'bill';
      rawText: string;
      customerName: string;
      matchedCustomerId?: string;
      isNewCustomer: boolean;
      paymentMode: PaymentMode;
      cashPaid?: number;
      items: DraftBillItem[];
      restockMentions: string[];
    }
  | {
      kind: 'udhaar_query';
      rawText: string;
      customerName: string;
      matchedCustomer?: Customer;
    }
  | {
      kind: 'repayment';
      rawText: string;
      customerName: string;
      matchedCustomer?: Customer;
      amount: number | null;
      paymentMode: 'cash' | 'upi';
    }
  | {
      kind: 'direct_udhaar';
      rawText: string;
      customerName: string;
      matchedCustomer?: Customer;
      isNewCustomer: boolean;
      amount: number;
      paymentMode: 'udhaar';
      note: string;
    }
  | {
      kind: 'stock_query';
      rawText: string;
      queryTerm: string;
      matchedProduct?: Product;
      ambiguousMatches?: Product[];
    }
  | {
      kind: 'low_stock_query';
      rawText: string;
    }
  | {
      kind: 'restock_add';
      rawText: string;
      productName: string;
      matchedProduct?: Product;
      quantity: number | null;
      unit: UnitType;
      ambiguousMatches?: Product[];
    }
  | {
      kind: 'inventory_restock';
      rawText: string;
      productName: string;
      matchedProduct?: Product;
      quantity: number | null;
      unit: UnitType;
      ambiguousMatches?: Product[];
    }
  | {
      kind: 'inventory_delete';
      rawText: string;
      productName: string;
      matchedProduct?: Product;
      ambiguousMatches?: Product[];
    }
  | {
      kind: 'undo';
      rawText: string;
    }
  | {
      kind: 'unknown';
      rawText: string;
      hint: string;
    };
