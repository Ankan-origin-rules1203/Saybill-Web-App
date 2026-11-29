export function calculateRestockedStock(existingStock: number, addedQuantity: number): number {
  return Number((existingStock + addedQuantity).toFixed(2));
}
