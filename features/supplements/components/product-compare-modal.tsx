'use client';

import { useEffect } from 'react';
import { ExternalLink, Package, CheckCircle2, XCircle, X, Award } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { trackAndOpenStore, useSupplementProductDetail } from '../services/supplements.service';
import type { SupplementProduct } from '../types';

interface ProductCompareModalProps {
  product: SupplementProduct | null;
  onClose: () => void;
}

export function ProductCompareModal({ product, onClose }: ProductCompareModalProps) {
  const t = useTranslations('Supplements');
  const { data: detail, isLoading } = useSupplementProductDetail(product?.id ?? null);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const offers = detail?.offers ?? product.topOffers ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#12161f] p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/5 flex items-center justify-center">
              {product.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.imageUrl}
                  alt={product.title}
                  className="h-full w-full object-contain p-1"
                />
              ) : (
                <Package className="h-7 w-7 text-primary/70" />
              )}
            </div>
            <div>
              {product.brand && (
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  {product.brand}
                </span>
              )}
              <h2 className="text-lg font-bold text-white leading-snug">{product.title}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-foreground/60">
                {product.sizeLabel && (
                  <span className="rounded-md bg-white/5 px-2 py-0.5">{product.sizeLabel}</span>
                )}
                <span>{t('availableInStores', { count: product.storesCount })}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-foreground/60 hover:bg-white/10 hover:text-white transition"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <h3 className="text-sm font-semibold text-foreground/80">{t('storeOffers')}</h3>

          {isLoading && offers.length === 0 ? (
            <div className="py-8 text-center text-sm text-foreground/50">{t('loadingOffers')}</div>
          ) : offers.length === 0 ? (
            <div className="py-8 text-center text-sm text-foreground/50">{t('emptySubtitle')}</div>
          ) : (
            offers.map((offer, idx) => {
              const isBest = idx === 0 && offer.inStock;
              return (
                <div
                  key={offer.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                    isBest
                      ? 'border-primary/50 bg-primary/10'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/20'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white">{offer.storeName}</span>
                      {isBest && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/20 px-2 py-0.5 text-[11px] font-bold text-primary">
                          <Award size={12} />
                          {t('bestPrice')}
                        </span>
                      )}
                      {offer.inStock ? (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                          <CheckCircle2 size={13} />
                          {t('inStock')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-rose-400">
                          <XCircle size={13} />
                          {t('outOfStock')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-foreground/60 line-clamp-1">{offer.title}</p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="text-right">
                      <div className="text-lg font-extrabold text-white">
                        {Number(offer.price).toLocaleString()} <span className="text-xs font-semibold text-foreground/70">{offer.currency}</span>
                      </div>
                      {offer.originalCurrency &&
                        offer.originalCurrency !== offer.currency &&
                        offer.originalPrice && (
                          <div className="text-[11px] font-semibold text-amber-300/90">
                            {offer.originalCurrency === 'USD'
                              ? `($${Number(offer.originalPrice).toLocaleString()} USD)`
                              : `(${Number(offer.originalPrice).toLocaleString()} ${offer.originalCurrency})`}
                          </div>
                        )}
                      {offer.regularPrice && Number(offer.regularPrice) > Number(offer.price) && (
                        <div className="text-xs text-foreground/40 line-through">
                          {Number(offer.regularPrice).toLocaleString()} {offer.currency}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => trackAndOpenStore(offer.id, offer.productUrl)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-black hover:opacity-90 transition cursor-pointer"
                    >
                      {t('goToStore')}
                      <ExternalLink size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
