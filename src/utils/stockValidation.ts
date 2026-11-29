import { Product } from '../types/saybill';

export interface BillStockRequest {
  productId: string;
  productName: string;
  quantity: number | null;
}

export interface BillStockIssue {
  productId: string;
  productName: string;
  requestedQty: number;
  availableStock: number;
  isOutOfStock: boolean;
}

export function roundStockQuantity(quantity: number): number {
  return Math.round(quantity * 1000) / 1000;
}

export function getBillStockIssues(
  items: readonly BillStockRequest[],
  products: readonly Product[]
): BillStockIssue[] {
  const requestedByProduct = new Map<string, { productName: string; requestedQty: number }>();

  items.forEach((item) => {
    if (item.quantity === null || item.quantity <= 0) return;
    const request = requestedByProduct.get(item.productId);
    if (request) {
      request.requestedQty = roundStockQuantity(request.requestedQty + item.quantity);
    } else {
      requestedByProduct.set(item.productId, {
        productName: item.productName,
        requestedQty: item.quantity,
      });
    }
  });

  return Array.from(requestedByProduct.entries()).flatMap(([productId, request]) => {
    const product = products.find((candidate) => candidate.id === productId);
    const availableStock = Math.max(0, roundStockQuantity(product?.stock ?? 0));
    if (product && product.stock > 0 && request.requestedQty <= product.stock) return [];
    return [{
      productId,
      productName: product?.name ?? request.productName,
      requestedQty: roundStockQuantity(request.requestedQty),
      availableStock,
      isOutOfStock: availableStock === 0,
    }];
  });
}

export function deductBillStock(
  products: readonly Product[],
  items: readonly BillStockRequest[]
): Product[] {
  if (getBillStockIssues(items, products).length > 0) return products.map((product) => ({ ...product }));

  const soldByProduct = new Map<string, number>();
  items.forEach((item) => {
    if (item.quantity === null || item.quantity <= 0) return;
    soldByProduct.set(
      item.productId,
      roundStockQuantity((soldByProduct.get(item.productId) ?? 0) + item.quantity)
    );
  });

  return products.map((product) => {
    const soldQty = soldByProduct.get(product.id) ?? 0;
    return soldQty === 0
      ? product
      : { ...product, stock: Math.max(0, Number((product.stock - soldQty).toFixed(2))) };
  });
}
