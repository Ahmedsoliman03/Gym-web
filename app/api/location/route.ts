import { NextRequest, NextResponse } from 'next/server';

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
      { status: 400 }
    );
  }
  const lat = String(latNum);
  const lon = String(lonNum);

  try {
    const nominatimUrl = new URL(
      'https://nominatim.openstreetmap.org/reverse'
    );
    nominatimUrl.searchParams.set('lat', lat);
    nominatimUrl.searchParams.set('lon', lon);
    nominatimUrl.searchParams.set('format', 'json');
    nominatimUrl.searchParams.set('addressdetails', '1');
    nominatimUrl.searchParams.set('accept-language', lang);

    const nominatimRes = await fetch(nominatimUrl.toString(), {
      headers: {
        'User-Agent': 'GymSpot/1.0 (https://gymspot.app)',
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!nominatimRes.ok) {
      return NextResponse.json(
        { error: 'Nominatim request failed', status: nominatimRes.status },
        { status: 502 }
      );
    }

    const data = await nominatimRes.json();
    const addr = data?.address ?? {};

    const result = {
      governorate:
        addr.county ??
        addr.state_district ??
        addr.state ??
        '',
      city:
        addr.city ??
        addr.town ??
        addr.village ??
        '',
      area:
        addr.suburb ??
        addr.neighbourhood ??
        addr.quarter ??
        '',
      road: addr.road ?? addr.pedestrian ?? '',
      building: addr.house_number ?? '',
      postcode: addr.postcode ?? '',
      country: addr.country ?? '',
      country_code: addr.country_code ?? '',
      display_name: data.display_name ?? '',
      raw: data,
    };

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch location' }, { status: 500 });
  }
}
