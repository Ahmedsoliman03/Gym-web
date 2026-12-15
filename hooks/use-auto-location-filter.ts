'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useLocationDetect, LocationStatus } from './use-location-detect';

const STORAGE_KEYS = {
    city: 'detected_city',
    area: 'detected_area',
    detected: 'location_detected',
} as const;

const safeSessionStorage = {
    getItem(key: string): string | null {
        try {
            if (typeof window !== 'undefined' && window.sessionStorage) {
                return sessionStorage.getItem(key);
            }
        } catch (e) {
            console.warn('sessionStorage is not accessible:', e);
        }
        return null;
    },
    setItem(key: string, value: string): void {
        try {
            if (typeof window !== 'undefined' && window.sessionStorage) {
                sessionStorage.setItem(key, value);
            }
        } catch (e) {
            console.warn('sessionStorage is not accessible:', e);
        }
    },
    removeItem(key: string): void {
        try {
            if (typeof window !== 'undefined' && window.sessionStorage) {
                sessionStorage.removeItem(key);
            }
        } catch (e) {
            console.warn('sessionStorage is not accessible:', e);
        }
    },
};

export interface UseAutoLocationFilterOptions {
    successMessage?: string;
}

export interface UseAutoLocationFilterReturn {
    city: string;
    area: string;
    setCity: (val: string) => void;
    setArea: (val: string) => void;
    /** Manually trigger geolocation detection. */
    detect: () => void;
    /** Reset filter state and clear persisted values. */
    reset: () => void;
    /** Detection status; `isDetecting === true` while waiting on the browser. */
    status: LocationStatus;
    isDetecting: boolean;
}

export function useAutoLocationFilter(
    options: UseAutoLocationFilterOptions = {},
): UseAutoLocationFilterReturn {
    const { successMessage } = options;
    const [city, setCity] = useState('');
    const [area, setArea] = useState('');
    const isRestoredRef = useRef(false);

    const { detect, status, error } = useLocationDetect(
        useCallback(
            (result) => {
                // Map governorate/county (e.g. Giza, Cairo) to the City input.
                let detectedCity = '';
                if (result.governorate) {
                    detectedCity = result.governorate;
                } else if (
                    result.city &&
                    (result.city.toLowerCase() === 'cairo' ||
                        result.city.toLowerCase() === 'giza')
                ) {
                    detectedCity = result.city;
                }

                // Map town/suburb (e.g. 6th of October, Maadi) to the Area input.
                let detectedArea = '';
                if (
                    result.city &&
                    result.city.toLowerCase() !== 'cairo' &&
                    result.city.toLowerCase() !== 'giza'
                ) {
                    detectedArea = result.city;
                } else if (result.area) {
                    detectedArea = result.area;
                }

                setCity(detectedCity);
                if (detectedCity) {
                    safeSessionStorage.setItem(STORAGE_KEYS.city, detectedCity);
                } else {
                    safeSessionStorage.removeItem(STORAGE_KEYS.city);
                }

                setArea(detectedArea);
                if (detectedArea) {
                    safeSessionStorage.setItem(STORAGE_KEYS.area, detectedArea);
                } else {
                    safeSessionStorage.removeItem(STORAGE_KEYS.area);
                }

                safeSessionStorage.setItem(STORAGE_KEYS.detected, 'true');
                if (successMessage) toast.success(successMessage);
            },
            [successMessage],
        ),
    );

    useEffect(() => {
        if (status === 'error' && error) {
            toast.error(error);
        }
    }, [status, error]);

    useEffect(() => {
        if (!isRestoredRef.current) return;
        if (city) {
            safeSessionStorage.setItem(STORAGE_KEYS.city, city);
        } else {
            safeSessionStorage.removeItem(STORAGE_KEYS.city);
        }
    }, [city]);

    useEffect(() => {
        if (!isRestoredRef.current) return;
        if (area) {
            safeSessionStorage.setItem(STORAGE_KEYS.area, area);
        } else {
            safeSessionStorage.removeItem(STORAGE_KEYS.area);
        }
    }, [area]);

    useEffect(() => {
        const storedCity = safeSessionStorage.getItem(STORAGE_KEYS.city);
        const storedArea = safeSessionStorage.getItem(STORAGE_KEYS.area);
        if (storedCity) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setCity(storedCity);
        }
        if (storedArea) setArea(storedArea);
        isRestoredRef.current = true;
    }, []);

    const reset = useCallback(() => {
        setCity('');
        setArea('');
        safeSessionStorage.removeItem(STORAGE_KEYS.city);
        safeSessionStorage.removeItem(STORAGE_KEYS.area);
        safeSessionStorage.removeItem(STORAGE_KEYS.detected);
    }, []);

    return {
        city,
        area,
        setCity,
        setArea,
        detect,
        reset,
        status,
        isDetecting: status === 'loading',
    };
}
