'use client';

import { useEffect, useState } from 'react';
import { Package, Search, SlidersHorizontal, Store, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { CustomSelect } from '@/components/ui/custom-select';
import { useSupplementFilters, useSupplementProducts } from '../services/supplements.service';
import type { SupplementProduct, SupplementQueryParams } from '../types';
import { ProductCompareModal } from './product-compare-modal';

const CATEGORY_KEYS = [
  'all',
  'creatine',
  'whey_protein',
  'mass_gainer',
  'pre_workout',
  'amino_acids',
  'fat_burner',
  'vitamins_health',
] as const;

export function SupplementsView() {
  const t = useTranslations('Supplements');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [debouncedMaxPrice, setDebouncedMaxPrice] = useState('');
  const [category, setCategory] = useState('all');
  const [brand, setBrand] = useState('');
  const [inStockOnly, setInStockOnly] = useState(true);
  const [ordering, setOrdering] = useState<SupplementQueryParams['ordering']>('stores_desc');
  const [page, setPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState<SupplementProduct | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedMaxPrice(maxPriceInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [maxPriceInput]);

  const { data: filters } = useSupplementFilters();
  const { data, isLoading, isError } = useSupplementProducts({
    q: debouncedQ,
    category,
    brand,
    maxPrice: debouncedMaxPrice,
    inStock: inStockOnly,
    ordering,
    page,
    pageSize: 24,
  });

  const products = data?.results ?? [];
  const totalCount = data?.count ?? 0;

  return (
    <div className="pt-20 sm:pt-24 pb-14 px-3 sm:px-6 md:px-12">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold text-primary mb-3">
              <Store size={14} />
              {t('badge', { storesCount: filters?.stores?.length ?? 17 })}
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              {t('title')}
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-foreground/65 max-w-2xl">
              {t('subtitle')}
            </p>
          </div>
          {totalCount > 0 && (
            <div className="text-xs sm:text-sm font-semibold text-foreground/60">
              {t('resultsCount', { count: totalCount })}
            </div>
          )}
        </div>

        {/* Search & Controls */}
        <div className="space-y-3">
          <div className="flex flex-col lg:flex-row gap-2.5 sm:gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/45" size={18} />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0D121F] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-foreground/40 focus:border-primary/60 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5">
              <div className="w-full sm:w-44">
                <CustomSelect
                  value={brand}
                  onChange={(val) => {
                    setBrand(val);
                    setPage(1);
                  }}
                  placeholder={t('allBrands')}
                  aria-label={t('allBrands')}
                  options={[
                    { label: t('allBrands'), value: '' },
                    ...(filters?.brands ?? []).map((b) => ({
                      label: `${b.brand} (${b.count})`,
                      value: b.brand,
                    })),
                  ]}
                />
              </div>

              <div className="w-full sm:w-44">
                <CustomSelect
                  value={ordering ?? 'stores_desc'}
                  onChange={(val) => {
                    setOrdering(val as SupplementQueryParams['ordering']);
                    setPage(1);
                  }}
                  placeholder={t('sortStores')}
                  aria-label={t('sortStores')}
                  options={[
                    { label: t('sortStores'), value: 'stores_desc' },
                    { label: t('sortPriceAsc'), value: 'price_asc' },
                    { label: t('sortPriceDesc'), value: 'price_desc' },
                  ]}
                />
              </div>

              <input
                type="number"
                min={1}
                inputMode="numeric"
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                placeholder={t('maxPricePlaceholder')}
                aria-label={t('maxPricePlaceholder')}
                className="w-full sm:w-32 min-h-[44px] rounded-xl border-2 border-transparent bg-[#0D121F] px-3 py-2 text-sm font-bold text-white placeholder:text-foreground/40 placeholder:font-medium focus:border-primary/40 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />

              <button
                type="button"
                onClick={() => {
                  setInStockOnly((v) => !v);
                  setPage(1);
                }}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl border px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                  inStockOnly
                    ? 'border-primary/50 bg-primary/15 text-primary'
                    : 'border-white/10 bg-white/[0.04] text-foreground/60'
                }`}
              >
                <SlidersHorizontal size={14} />
                {t('inStockOnly')}
              </button>
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto sm:flex-wrap py-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {CATEGORY_KEYS.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setPage(1);
                  }}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-primary text-black'
                      : 'border border-white/10 bg-white/[0.04] text-foreground/70 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {t(`cat_${cat}`)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid */}
        {isLoading && products.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
              />
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8 text-center text-sm text-rose-300">
            {t('loadFailed')}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-12 text-center">
            <Package className="mx-auto h-10 w-10 text-foreground/30 mb-3" />
            <p className="text-base font-bold text-white">{t('emptyTitle')}</p>
            <p className="mt-1 text-sm text-foreground/55">{t('emptySubtitle')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {products.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedProduct(item)}
                className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4 hover:border-primary/50 hover:bg-white/[0.05] transition-all cursor-pointer"
              >
                <div>
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-black/30 border border-white/5 mb-3.5 flex items-center justify-center">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-contain p-3 group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Package className="h-12 w-12 text-foreground/25" />
                    )}

                    <span className="absolute top-2.5 left-2.5 rounded-full bg-black/75 border border-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
                      {t('storesBadge', { count: item.storesCount })}
                    </span>

                    {item.sizeLabel && (
                      <span className="absolute top-2.5 right-2.5 rounded-full bg-primary/90 px-2 py-0.5 text-[11px] font-black text-black">
                        {item.sizeLabel}
                      </span>
                    )}
                  </div>

                  {item.brand && (
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-primary mb-1">
                      {item.brand}
                    </div>
                  )}
                  <h2 className="text-sm sm:text-base font-bold text-white line-clamp-2 leading-snug">
                    {item.title}
                  </h2>

                  {/* Top store previews */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.topOffers.slice(0, 3).map((offer) => (
                      <span
                        key={offer.id}
                        className="rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px] text-foreground/75"
                      >
                        {offer.storeName}:{' '}
                        <strong className="text-white">
                          {Number(offer.price).toLocaleString()} {offer.currency}
                        </strong>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-foreground/50">{t('startingFrom')}</div>
                    <div className="text-lg font-black text-primary">
                      {Number(item.lowestPrice).toLocaleString()}{' '}
                      <span className="text-xs font-bold text-white/80">{item.currency}</span>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-white/10 group-hover:bg-primary group-hover:text-black px-3 py-2 text-xs font-bold text-white transition">
                    {t('compare')}
                    <ArrowUpRight size={14} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalCount > 24 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-bold text-white disabled:opacity-35 hover:bg-white/5 cursor-pointer"
            >
              <ChevronLeft size={15} />
              {t('prev')}
            </button>
            <span className="text-xs font-semibold text-foreground/65">
              {t('pageLabel', { page })}
            </span>
            <button
              type="button"
              disabled={!data?.hasNext}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-bold text-white disabled:opacity-35 hover:bg-white/5 cursor-pointer"
            >
              {t('next')}
              <ChevronRight size={15} />
            </button>
          </div>
        )}
      </div>

      <ProductCompareModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
