'use client';

import { useState, useCallback } from 'react';
import { useLocale } from 'next-intl';

export interface LocationResult {
  governorate: string;
  city: string;
  area: string;
  road: string;
  building: string;
  postcode: string;
  display_name: string;
}

export type LocationStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseLocationDetectReturn {
  status: LocationStatus;
  error: string | null;
  detect: () => void;
}

async function reverseGeocodeDirectFallback(
  latitude: number,
  longitude: number,
  locale: string,
): Promise<LocationResult> {
  const lang = locale === 'ar' ? 'ar' : 'en';
  const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&localityLanguage=${lang}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(6_000) });
  if (!res.ok) {
    throw new Error(`Fallback geocoder error: ${res.status}`);
  }
  const data = await res.json();
  const governorate = String(data?.principalSubdivision ?? '')
    .replace(/\s*Governorate$/i, '')
    .trim();
  const city = String(data?.city ?? '').trim();
  const area = String(data?.locality ?? '').trim();
  return {
    governorate: governorate || city,
    city,
    area: area !== city ? area : '',
    road: '',
    building: '',
    postcode: String(data?.postcode ?? ''),
    display_name: [area, city, governorate, data?.countryName].filter(Boolean).join(', '),
  };
}

export function useLocationDetect(
  onSuccess: (result: LocationResult) => void,
): UseLocationDetectReturn {
  const locale = useLocale();
  const [status, setStatus] = useState<LocationStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const detect = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      setStatus('error');
      return;
    }

    setStatus('loading');
    setError(null);

    const handlePosition = async (position: GeolocationPosition) => {
      const { latitude, longitude } = position.coords;

      try {
        const params = new URLSearchParams({
          lat: String(latitude),
          lon: String(longitude),
          lang: locale,
        });

        let data: LocationResult | null = null;
        try {
          const res = await fetch(`/api/location?${params}`, {
            signal: AbortSignal.timeout(8_000),
          });
          if (res.ok) {
            data = await res.json();
          }
        } catch {
          // Will fall back to direct client-side geocoding below
        }

        if (!data) {
          data = await reverseGeocodeDirectFallback(latitude, longitude, locale);
        }

        setStatus('success');
        onSuccess(data);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Failed to fetch location.';
        setError(message);
        setStatus('error');
      }
    };

    const handleGeoError = (geoError: GeolocationPositionError, allowRetry: boolean) => {
      if (geoError.code === 3 && allowRetry) {
        navigator.geolocation.getCurrentPosition(
          handlePosition,
          (retryError) => handleGeoError(retryError, false),
          { enableHighAccuracy: false, timeout: 10_000, maximumAge: Infinity },
        );
        return;
      }

      const messages: Record<number, string> = {
        1: 'Location permission denied. Please allow access and try again.',
        2: 'Location unavailable. Please try again.',
        3: 'Location request timed out. Please try again.',
      };
      setError(messages[geoError.code] ?? 'Unknown geolocation error.');
      setStatus('error');
    };

    navigator.geolocation.getCurrentPosition(
      handlePosition,
      (geoError) => handleGeoError(geoError, true),
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 120_000 },
    );
  }, [locale, onSuccess]);

  return { status, error, detect };
}
