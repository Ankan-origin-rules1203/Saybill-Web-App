import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ClipboardList,
  Edit2,
  ExternalLink,
  Minus,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { demoWhatsAppService } from '../services/integrations';
import { AppLang, Product, RestockItem, UnitType } from '../types/saybill';
import { TRANSLATIONS, getLocalizedName, getLocalizedUnit } from '../i18n/translations';

interface InventoryScreenProps {
  lang: AppLang;
  products: Product[];
  restockList: RestockItem[];
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onAdjustStock: (productId: string, delta: number) => void;
  onAddToRestock: (productName: string, qty: number, unit: UnitType, productId?: string) => void;
  onMarkRestocked: (restockId: string) => void;
  onRemoveRestock: (restockId: string) => void;
}

export const InventoryScreen: React.FC<InventoryScreenProps> = ({
  lang,
  products,
  restockList,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAdjustStock,
  onAddToRestock,
  onMarkRestocked,
  onRemoveRestock,
}) => {
  const t = TRANSLATIONS[lang].inventory;
  const [subTab, setSubTab] = useState<'all' | 'loose' | 'restock'>('all');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Add Product form state
  const [name, setName] = useState('');
  const [hindiName, setHindiName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [unit, setUnit] = useState<UnitType>('kg');
  const [isLoose, setIsLoose] = useState(true);
  const [threshold, setThreshold] = useState('5');

  // Edit product price/stock state
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');

  const pendingRestock = useMemo(() => restockList.filter((r) => !r.ordered), [restockList]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (subTab === 'loose' && !p.isLoose) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.hindiName.toLowerCase().includes(q) ||
        p.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [products, subTab, search]);

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price) return;
    onAddProduct({
      name: name.trim(),
      hindiName: hindiName.trim() || name.trim(),
      category: isLoose ? 'Loose Staples' : 'Biscuits & Snacks',
      unit,
      price: Number(price),
      stock: Number(stock) || 10,
      lowStockThreshold: Number(threshold) || 5,
      isLoose,
      aliases: [name.trim().toLowerCase(), (hindiName.trim() || name.trim()).toLowerCase()],
    });
    setName('');
    setHindiName('');
    setPrice('');
    setStock('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#EAE3D5] p-1">
        <button
          type="button"
          onClick={() => setSubTab('all')}
          className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
            subTab === 'all' ? 'bg-[#14532D] text-white shadow-sm' : 'text-stone-700'
          }`}
        >
          {t.allItems} ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('loose')}
          className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
            subTab === 'loose' ? 'bg-[#14532D] text-white shadow-sm' : 'text-stone-700'
          }`}
        >
          {t.looseStaples} ({products.filter((p) => p.isLoose).length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('restock')}
          className={`rounded-xl py-2.5 text-xs font-extrabold transition flex items-center justify-center gap-1 ${
            subTab === 'restock' ? 'bg-amber-600 text-white shadow-sm' : 'text-amber-900'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          {t.restock} ({pendingRestock.length})
        </button>
      </div>

      {subTab !== 'restock' ? (
        <>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-2xl border border-[#E6DFD1] bg-white pl-11 pr-3 py-3 text-base focus:border-[#15803D] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="shrink-0 flex items-center gap-1.5 rounded-2xl bg-[#14532D] px-4 py-3 text-sm font-bold text-white shadow-sm active:scale-95"
            >
              <Plus className="w-4 h-4" />
              {t.addItem}
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreateProduct}
              className="rounded-3xl border-2 border-[#15803D] bg-white p-4 space-y-3 shadow-sm"
            >
              <h3 className="text-base font-extrabold text-[#1A241E]">{t.addNewProductTitle}</h3>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder={t.productNamePlaceholder}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="col-span-2 rounded-xl border border-stone-300 px-3 py-2.5 text-base"
                />
                <input
                  type="text"
                  placeholder={t.localNamePlaceholder}
                  value={hindiName}
                  onChange={(e) => setHindiName(e.target.value)}
                  className="col-span-2 rounded-xl border border-stone-300 px-3 py-2.5 text-base"
                />
                <input
                  type="number"
                  placeholder={t.pricePlaceholder}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  min="1"
                  className="rounded-xl border border-stone-300 px-3 py-2.5 text-base"
                />
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as UnitType)}
                  className="rounded-xl border border-stone-300 px-3 py-2.5 text-base font-semibold bg-white"
                >
                  <option value="kg">/ {getLocalizedUnit('kg', lang)}</option>
                  <option value="litre">/ {getLocalizedUnit('litre', lang)}</option>
                  <option value="packet">/ {getLocalizedUnit('packet', lang)}</option>
                </select>
                <input
                  type="number"
                  placeholder={t.openingStockPlaceholder}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="rounded-xl border border-stone-300 px-3 py-2.5 text-base"
                />
                <input
                  type="number"
                  placeholder={t.lowStockThresholdPlaceholder}
                  value={threshold}
                  onChange={(e) => setThreshold(e.target.value)}
                  className="rounded-xl border border-stone-300 px-3 py-2.5 text-base"
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
                <input
                  type="checkbox"
                  checked={isLoose}
                  onChange={(e) => setIsLoose(e.target.checked)}
                  className="w-4 h-4 accent-[#14532D]"
                />
                {t.looseCheckbox}
              </label>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-[#14532D] py-2.5 text-base font-bold text-white"
                >
                  {t.saveProduct}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-xl bg-stone-100 px-4 py-2.5 text-base font-bold text-stone-700"
                >
                  {t.cancel}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2.5">
            {filteredProducts.map((p) => {
              const isLow = p.stock <= p.lowStockThreshold;
              const isEditing = editingId === p.id;
              return (
                <div
                  key={p.id}
                  className={`rounded-3xl border bg-white p-4 shadow-sm space-y-2.5 ${
                    isLow ? 'border-amber-300' : 'border-[#E6DFD1]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-extrabold text-[#1A241E]">
                          {getLocalizedName(p, lang)}
                        </h3>
                        {p.isLoose && (
                          <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-[#14532D] uppercase">
                            {t.looseBadge}
                          </span>
                        )}
                        {isLow && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 uppercase">
                            <AlertTriangle className="w-3 h-3" />
                            {t.lowStockBadge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">
                        ₹{p.price} / {getLocalizedUnit(p.unit, lang)}
                        {p.packLabel ? ` (${p.packLabel})` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditing) {
                            setEditingId(null);
                          } else {
                            setEditingId(p.id);
                            setEditPrice(String(p.price));
                            setEditStock(String(p.stock));
                          }
                        }}
                        className="rounded-xl p-2 text-stone-500 hover:bg-stone-100"
                        aria-label="Edit product"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProduct(p)}
                        className="rounded-xl p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Delete product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="flex items-center gap-2 bg-stone-50 p-2.5 rounded-2xl">
                      <div className="flex-1">
                        <label className="text-[11px] font-bold text-stone-500">{t.priceLabel}</label>
                        <input
                          type="number"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-sm font-bold"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="text-[11px] font-bold text-stone-500">
                          {t.stockLabel} ({getLocalizedUnit(p.unit, lang)})
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={editStock}
                          onChange={(e) => setEditStock(e.target.value)}
                          className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-sm font-bold"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateProduct({
                            ...p,
                            price: Math.max(1, Number(editPrice) || p.price),
                            stock: Math.max(0, Number(editStock) || 0),
                          });
                          setEditingId(null);
                        }}
                        className="mt-4 rounded-xl bg-[#14532D] px-3 py-2 text-xs font-bold text-white"
                      >
                        {t.save}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAdjustStock(p.id, -1)}
                          aria-label="Decrease stock"
                          className="rounded-xl border border-stone-200 bg-stone-50 p-2 hover:bg-stone-100 active:scale-95"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span
                          className={`px-3 py-1.5 rounded-xl text-sm font-extrabold tabular-nums ${
                            isLow ? 'bg-amber-100 text-amber-950' : 'bg-[#F3EFE6] text-[#1A241E]'
                          }`}
                        >
                          {p.stock} {getLocalizedUnit(p.unit, lang)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAdjustStock(p.id, 1)}
                          aria-label="Increase stock"
                          className="rounded-xl border border-stone-200 bg-stone-50 p-2 hover:bg-stone-100 active:scale-95"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onAddToRestock(p.name, Math.max(5, p.lowStockThreshold * 2), p.unit, p.id)
                        }
                        className="rounded-xl border border-[#15803D] px-3 py-1.5 text-xs font-bold text-[#15803D] hover:bg-emerald-50"
                      >
                        {t.addToRestockList}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* RESTOCK LIST VIEW */
        <div className="space-y-3">
          <div className="rounded-3xl bg-amber-50 border border-amber-200 p-4 space-y-3">
            <div>
              <h3 className="text-base font-extrabold text-amber-950 flex items-center gap-2">
                <Package className="w-5 h-5 text-amber-700" />
                {t.tomorrowsWholesaleTitle}
              </h3>
              <p className="text-xs text-amber-900 mt-1">{t.tomorrowsWholesaleDesc}</p>
            </div>
            {(pendingRestock.length > 0 || products.some((p) => p.stock <= p.lowStockThreshold)) && (
              <a
                href={demoWhatsAppService.buildWaMeUrl(
                  demoWhatsAppService.buildLowStockMessage(
                    products.filter((p) => p.stock <= p.lowStockThreshold),
                    restockList,
                    lang
                  )
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm active:scale-[0.98]"
              >
                <ExternalLink className="w-4 h-4" />
                {t.sendRestockWhatsApp}
              </a>
            )}
          </div>

          {pendingRestock.length === 0 ? (
            <div className="rounded-3xl border border-[#E6DFD1] bg-white p-8 text-center text-stone-500">
              {t.allStockedEmpty}
            </div>
          ) : (
            pendingRestock.map((item) => {
              const matchedProd = products.find((p) => p.id === item.productId);
              const itemTitle = matchedProd
                ? getLocalizedName(matchedProd, lang)
                : getLocalizedName(item, lang);
              return (
                <div
                  key={item.id}
                  className="rounded-3xl border border-[#E6DFD1] bg-white p-4 shadow-sm flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-base font-extrabold text-[#1A241E] truncate">{itemTitle}</p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {t.orderLabel}:{' '}
                      <span className="font-bold text-[#14532D]">
                        {item.quantityToOrder} {getLocalizedUnit(item.unit, lang)}
                      </span>{' '}
                      •{' '}
                      {item.reason === 'low_stock'
                        ? t.autoLowStock
                        : item.reason === 'voice_note'
                        ? t.addedByVoice
                        : t.manual}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMarkRestocked(item.id)}
                      className="flex items-center gap-1 rounded-xl bg-[#14532D] px-3 py-2 text-xs font-bold text-white active:scale-95"
                    >
                      <Check className="w-4 h-4" />
                      {t.restockedBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveRestock(item.id)}
                      aria-label="Remove restock item"
                      className="rounded-xl p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
