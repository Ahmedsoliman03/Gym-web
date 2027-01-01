export interface StoreOffer {
  id: number;
  storeName: string;
  storeSlug: string;
  storeUrl: string;
  title: string;
  price: string;
  regularPrice: string | null;
  currency: string;
  originalPrice?: string | null;
  originalCurrency?: string;
  inStock: boolean;
  productUrl: string;
  imageUrl: string;
  sizeLabel: string;
  scrapedAt: string;
}

export interface SupplementProduct {
  id: number;
  canonical_key: string;
  title: string;
  brand: string;
  category: string;
  sizeLabel: string;
  imageUrl: string;
  lowestPrice: string;
  currency: string;
  storesCount: number;
  inStockCount: number;
  topOffers: StoreOffer[];
  offers?: StoreOffer[];
}

export interface SupplementListResponse {
  count: number;
  page: number;
  pageSize: number;
  hasNext: boolean;
  results: SupplementProduct[];
}

export interface SupplementFiltersResponse {
  categories: Array<{ category: string; count: number }>;
  brands: Array<{ brand: string; count: number }>;
  stores: Array<{
    id: number;
    slug: string;
    name: string;
    base_url: string;
    platform: string;
    currency: string;
    last_synced_at: string | null;
  }>;
}

export interface SupplementQueryParams {
  q?: string;
  category?: string;
  brand?: string;
  maxPrice?: string;
  inStock?: boolean;
  ordering?: 'stores_desc' | 'price_asc' | 'price_desc';
  page?: number;
  pageSize?: number;
}
