import { NextRequest, NextResponse } from 'next/server';

interface NormalizedLocation {
  governorate: string;
  city: string;
  area: string;
  road: string;
  building: string;
  postcode: string;
  country: string;
  country_code: string;
  display_name: string;
}

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const CACHE_MAX_ENTRIES = 1000;
const locationCache = new Map<string, { data: NormalizedLocation; expiresAt: number }>();

function getCachedLocation(key: string): NormalizedLocation | null {
  const entry = locationCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    locationCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCachedLocation(key: string, data: NormalizedLocation): void {
  if (locationCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = locationCache.keys().next().value;
    if (oldestKey) locationCache.delete(oldestKey);
  }
  locationCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

async function fetchNominatim(
  lat: string,
  lon: string,
  lang: string,
): Promise<NormalizedLocation | null> {
  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.searchParams.set('lat', lat);
  url.searchParams.set('lon', lon);
  url.searchParams.set('format', 'json');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('zoom', '18');
  url.searchParams.set('accept-language', lang);

  const res = await fetch(url.toString(), {
    headers: {
      'User-Agent': 'GymSpot/1.0 (https://gymspot.fit)',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(2_500),
  });
  if (!res.ok) return null;

  const data = await res.json();
  const addr = data?.address ?? {};
  return {
    governorate: addr.county ?? addr.state_district ?? addr.state ?? '',
    city: addr.city ?? addr.town ?? addr.village ?? '',
    area: addr.suburb ?? addr.neighbourhood ?? addr.quarter ?? '',
    road:
      addr.road ??
      addr.pedestrian ??
      addr.residential ??
      addr.street ??
      addr.path ??
      addr.footway ??
      addr.amenity ??
      '',
    building: addr.house_number ?? '',
    postcode: addr.postcode ?? '',
    country: addr.country ?? '',
    country_code: addr.country_code ?? '',
    display_name: data.display_name ?? '',
  };
}

async function fetchBigDataCloud(
  lat: string,
  lon: string,
  lang: string,
): Promise<NormalizedLocation | null> {
  const url = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client');
  url.searchParams.set('latitude', lat);
  url.searchParams.set('longitude', lon);
  url.searchParams.set('localityLanguage', lang);

  const res = await fetch(url.toString(), {
    redirect: 'follow',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(2_500),
  });
  if (!res.ok) return null;

  const data = await res.json();
  const rawSubdivision = String(data?.principalSubdivision ?? '').replace(/\s*Governorate$/i, '').trim();
  const city = String(data?.city ?? '').trim();
  const area = String(data?.locality ?? '').trim();

  if (!city && !rawSubdivision && !area) return null;

  return {
    governorate: rawSubdivision || city,
    city,
    area: area !== city ? area : '',
    road: '',
    building: '',
    postcode: String(data?.postcode ?? ''),
    country: String(data?.countryName ?? ''),
    country_code: String(data?.countryCode ?? '').toLowerCase(),
    display_name: [area, city, rawSubdivision, data?.countryName].filter(Boolean).join(', '),
  };
}

async function fetchPhoton(
  lat: string,
  lon: string,
  lang: string,
): Promise<NormalizedLocation | null> {
  const url = new URL('https://photon.komoot.io/reverse');
  url.searchParams.set('lat', lat);
  url.searchParams.set('lon', lon);
  url.searchParams.set('lang', lang);

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(5_000),
  });
  if (!res.ok) return null;

  const data = await res.json();
  const props = data?.features?.[0]?.properties;
  if (!props) return null;

  const governorate = String(props.county ?? props.state ?? '').trim();
  const city = String(props.city ?? props.town ?? props.village ?? '').trim();
  const area = String(props.district ?? props.suburb ?? props.locality ?? '').trim();

  return {
    governorate,
    city,
    area,
    road: String(props.street ?? ''),
    building: String(props.housenumber ?? ''),
    postcode: String(props.postcode ?? ''),
    country: String(props.country ?? ''),
    country_code: String(props.countrycode ?? '').toLowerCase(),
    display_name: [props.name, area, city, governorate, props.country].filter(Boolean).join(', '),
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const latRaw = searchParams.get('lat');
  const lonRaw = searchParams.get('lon');
  const langParam = searchParams.get('lang');
  const lang = langParam === 'ar' ? 'ar' : 'en';

  const latNum = latRaw !== null ? Number(latRaw) : NaN;
  const lonNum = lonRaw !== null ? Number(lonRaw) : NaN;
  if (
    !latRaw ||
    !lonRaw ||
    !Number.isFinite(latNum) ||
    !Number.isFinite(lonNum) ||
    latNum < -90 ||
    latNum > 90 ||
    lonNum < -180 ||
    lonNum > 180
  ) {
    return NextResponse.json(
      { error: 'Valid lat and lon are required' },
      { status: 400 },
    );
  }

  const lat = String(latNum);
  const lon = String(lonNum);
  const cacheKey = `${latNum.toFixed(4)}:${lonNum.toFixed(4)}:${lang}`;

  const cached = getCachedLocation(cacheKey);
  if (cached) {
    return NextResponse.json(cached, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        'X-Location-Cache': 'HIT',
      },
    });
  }

  const [nomSettled, bdcSettled] = await Promise.allSettled([
    fetchNominatim(lat, lon, lang),
    fetchBigDataCloud(lat, lon, lang),
  ]);

  const nomResult = nomSettled.status === 'fulfilled' ? nomSettled.value : null;
  const bdcResult = bdcSettled.status === 'fulfilled' ? bdcSettled.value : null;

  let result: NormalizedLocation | null = null;
  if (nomResult) {
    result = {
      ...nomResult,
      governorate: nomResult.governorate || bdcResult?.governorate || '',
      city: nomResult.city || bdcResult?.city || '',
      area: nomResult.area || bdcResult?.area || '',
    };
  } else if (bdcResult) {
    result = bdcResult;
  } else {
    try {
      result = await fetchPhoton(lat, lon, lang);
    } catch {
      result = null;
    }
  }

  if (result) {
    setCachedLocation(cacheKey, result);
    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        'X-Location-Cache': 'MISS',
      },
    });
  }

  return NextResponse.json(
    { error: 'Reverse geocoding temporarily unavailable' },
    { status: 503 },
  );
}
