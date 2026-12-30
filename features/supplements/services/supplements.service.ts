import { useQuery } from '@tanstack/react-query';
import { api } from '@/utils/axios';
import type {
  SupplementFiltersResponse,
  SupplementListResponse,
  SupplementProduct,
  SupplementQueryParams,
} from '../types';

export const getSupplementProducts = async (
  params: SupplementQueryParams,
): Promise<SupplementListResponse> => {
  const { data } = await api.get<SupplementListResponse>('/platform/api/supplements/products/', {
    params: {
      q: params.q || undefined,
      category: params.category && params.category !== 'all' ? params.category : undefined,
      brand: params.brand || undefined,
      max_price: params.maxPrice || undefined,
      in_stock: params.inStock ? 'true' : undefined,
      ordering: params.ordering || 'stores_desc',
      page: params.page || 1,
      page_size: params.pageSize || 24,
    },
  });
  return data;
};

export const useSupplementProducts = (params: SupplementQueryParams) =>
  useQuery<SupplementListResponse>({
    queryKey: ['supplements', 'products', params],
    queryFn: () => getSupplementProducts(params),
    placeholderData: (prev) => prev,
  });

export const getSupplementProductDetail = async (id: number): Promise<SupplementProduct> => {
  const { data } = await api.get<SupplementProduct>(`/platform/api/supplements/products/${id}/`);
  return data;
};

export const useSupplementProductDetail = (id: number | null) =>
  useQuery<SupplementProduct>({
    queryKey: ['supplements', 'detail', id],
    queryFn: () => getSupplementProductDetail(id as number),
    enabled: id !== null,
  });

export const getSupplementFilters = async (): Promise<SupplementFiltersResponse> => {
  const { data } = await api.get<SupplementFiltersResponse>('/platform/api/supplements/filters/');
  return data;
};

export const useSupplementFilters = () =>
  useQuery<SupplementFiltersResponse>({
    queryKey: ['supplements', 'filters'],
    queryFn: getSupplementFilters,
    staleTime: 5 * 60 * 1000,
  });

export const trackAndOpenStore = async (listingId: number, fallbackUrl: string) => {
  try {
    const { data } = await api.post<{ productUrl: string }>(`/platform/api/supplements/listings/${listingId}/click/`);
    window.open(data.productUrl || fallbackUrl, '_blank', 'noopener,noreferrer');
  } catch {
    window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
  }
};
