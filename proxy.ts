import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';

const intlMiddleware = createMiddleware({
    locales: ['en', 'ar'],
    defaultLocale: 'en'
});

export default function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Strip optional basePath (/platform or /system)
    const pathWithoutBase = pathname.replace(/^\/(platform|system)(?=\/|$)/, '') || '/';

    // 1. Exclude public static files and API routes
    if (
        pathWithoutBase.startsWith('/_next') ||
        pathWithoutBase.startsWith('/api') ||
        pathWithoutBase.includes('.')
    ) {
        return NextResponse.next();
    }

    // Helper to decode JWT payload safely in Next.js Edge runtime
    function decodeJwt(jwtToken: string) {
        try {
            const parts = jwtToken.split('.');
            if (parts.length !== 3) return null;
            const base64Url = parts[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            // Decode base64 using atob and escape unicode characters
            const jsonPayload = decodeURIComponent(
                atob(base64)
                    .split('')
                    .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                    .join('')
            );
            const parsed = JSON.parse(jsonPayload);
            if (typeof parsed?.exp === 'number' && parsed.exp * 1000 <= Date.now()) {
                return null;
            }
            return parsed;
        } catch {
            return null;
        }
    }

    // 2. Check for valid (unexpired) token in cookies (configured names; legacy 'token' only in default prod mode)
    const authCookieName = process.env.JWT_AUTH_COOKIE || 'access_token';
    const refreshCookieName = process.env.JWT_REFRESH_COOKIE || 'refresh_token';
    const userTypeCookieName = process.env.USER_TYPE_COOKIE || 'user_type';
    const accessToken =
        request.cookies.get(authCookieName)?.value ||
        (authCookieName === 'access_token' ? request.cookies.get('token')?.value : undefined);
    const refreshToken = request.cookies.get(refreshCookieName)?.value;
    const validAccessPayload = accessToken ? decodeJwt(accessToken) : null;
    const validRefreshPayload = refreshToken ? decodeJwt(refreshToken) : null;
    const hasStaleCookies = Boolean(accessToken || refreshToken) && !validAccessPayload && !validRefreshPayload;
    const hasSession = Boolean(validAccessPayload || validRefreshPayload);

    // 3. Extract path without locale prefix (e.g. /en/login -> /login)
    const pathnameWithoutLocale = pathWithoutBase.replace(/^\/(en|ar)(?=\/|$)/, '') || '/';

    // 4. Define paths that are part of the auth flow (accessible without login)
    const authPaths = [
        '/login',
        '/register',
        '/verify-otp',
        '/forgot-password',
        '/request-access',
        '/activate',
        '/complete-google-signup',
    ];

    const isAuthPath = authPaths.some(path =>
        pathnameWithoutLocale === path || pathnameWithoutLocale.startsWith(`${path}/`)
    );

    const publicPaths = ['/', '/gyms', '/coaches', '/supplements', '/about', '/contact' /* , '/plans' */];
    const publicShareDetailPattern = /^\/(coaches|gyms|community|jobs)\/[^/]+$/;
    const isPublicPath =
        publicPaths.includes(pathnameWithoutLocale) ||
        publicShareDetailPattern.test(pathnameWithoutLocale);

    // Get current locale or fall back to cross-app shared locale cookie
    const localeMatch = pathWithoutBase.match(/^\/(en|ar)(?=\/|$)/);
    const sharedLocaleRaw = request.cookies.get('GYMSPOT_LOCALE')?.value;
    const sharedLocale = sharedLocaleRaw === 'ar' || sharedLocaleRaw === 'en' ? sharedLocaleRaw : null;
    const locale = localeMatch ? localeMatch[1] : sharedLocale || 'en';

    const stripLocale = (path: string) =>
        path
            .replace(/^\/(platform|system)(?=\/|$)/, '')
            .replace(/^\/(en|ar)(?=\/|$)/, '') || '/';

    const isAuthFlowPath = (path: string) =>
        authPaths.some((authPath) => path === authPath || path.startsWith(`${authPath}/`));

    const normalizeNextPath = (rawNext: string | null) => {
        if (!rawNext) return null;

        // Allow safe cross-subdomain redirects (e.g. https://coach.gymspot.fit/... or https://iron.gym.gymspot.fit/...)
        if (/^https?:\/\//i.test(rawNext)) {
            try {
                const parsed = new URL(rawNext);
                const hostname = parsed.hostname.toLowerCase();
                const isGymspotSubdomain =
                    parsed.protocol === 'https:' &&
                    (hostname === 'gymspot.fit' || hostname.endsWith('.gymspot.fit'));
                const isLocalDev =
                    process.env.NODE_ENV !== 'production' &&
                    (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
                    (hostname === 'localhost' || hostname.endsWith('.localhost'));
                if (isGymspotSubdomain || isLocalDev) {
                    const nextPathWithoutLocale = stripLocale(parsed.pathname);
                    if (isAuthFlowPath(nextPathWithoutLocale)) return null;
                    return parsed.toString();
                }
            } catch {
                return null;
            }
            return null;
        }

        if (!rawNext.startsWith('/') || rawNext.startsWith('//')) return null;

        try {
            const parsed = new URL(rawNext, request.url);
            if (parsed.origin !== request.nextUrl.origin) return null;

            const nextPathWithoutLocale = stripLocale(parsed.pathname);
            if (isAuthFlowPath(nextPathWithoutLocale)) return null;

            return `${parsed.pathname}${parsed.search}${parsed.hash}`;
        } catch {
            return null;
        }
    };

    if (!hasSession && !isAuthPath && !isPublicPath) {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = `/${locale}/login`;
        const currentNext = request.nextUrl.searchParams.get('next');
        if (!currentNext && !isAuthFlowPath(pathnameWithoutLocale)) {
            loginUrl.searchParams.set('next', `${pathname}${request.nextUrl.search}`);
        }
        return NextResponse.redirect(loginUrl);
    }

    const isReauthLogin =
        pathnameWithoutLocale === '/login' &&
        request.nextUrl.searchParams.get('reauth') === '1';

    // 6. If there IS a session and user tries to access auth pages, redirect to the home page
    if (hasSession && isAuthPath && !isReauthLogin) {
        const nextPath = normalizeNextPath(request.nextUrl.searchParams.get('next'));
        if (nextPath) {
            return NextResponse.redirect(
                /^https?:\/\//i.test(nextPath)
                    ? nextPath
                    : new URL(nextPath, request.nextUrl.origin)
            );
        }
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = `/${locale}`;
        return NextResponse.redirect(redirectUrl);
    }

    // 7. Enforce role-based access control if user is logged in
    if (hasSession && !isAuthPath) {

        const jwtPayload = accessToken ? decodeJwt(accessToken) : null;
        const userType =
            jwtPayload?.userType ||
            jwtPayload?.user_type ||
            jwtPayload?.role;

        const isJobsPath =
            pathnameWithoutLocale === '/jobs' ||
            pathnameWithoutLocale.startsWith('/jobs/');
        if (isJobsPath && userType !== 'gym' && userType !== 'coach') {
            const homeUrl = request.nextUrl.clone();
            homeUrl.pathname = `/${locale}`;
            return NextResponse.redirect(homeUrl);
        }

        // Coach: all access except /applications
        if (userType === 'coach') {
            const isBlocked = pathnameWithoutLocale === '/applications' || pathnameWithoutLocale.startsWith('/applications/');
            if (isBlocked) {
                const homeUrl = request.nextUrl.clone();
                homeUrl.pathname = `/${locale}`;
                return NextResponse.redirect(homeUrl);
            }
        }
        else if (userType === 'client') {
            const isBlocked =
                pathnameWithoutLocale === '/applications' ||
                pathnameWithoutLocale.startsWith('/applications/');
            if (isBlocked) {
                const homeUrl = request.nextUrl.clone();
                homeUrl.pathname = `/${locale}`;
                return NextResponse.redirect(homeUrl);
            }
        }
    }

    // 8. Otherwise, let next-intl middleware handle localization
    const userAgent = request.headers.get('user-agent') || '';
    const isSocialBot = /TelegramBot|Twitterbot|facebookexternalhit|WhatsApp|LinkedInBot|Discordbot|Slackbot/i.test(userAgent);
    if (pathWithoutBase === '/' && isSocialBot) {
        const acceptLang = request.headers.get('accept-language') || '';
        const botLocale = acceptLang.toLowerCase().includes('en') && !acceptLang.toLowerCase().startsWith('ar') ? 'en' : 'ar';
        return NextResponse.rewrite(new URL(`/platform/${botLocale}`, request.url));
    }

    if (!localeMatch && sharedLocale && !(pathWithoutBase === '/' && isSocialBot)) {
        const target = request.nextUrl.clone();
        target.pathname = `/${sharedLocale}${pathWithoutBase === '/' ? '' : pathWithoutBase}`;
        return NextResponse.redirect(target);
    }

    const response = intlMiddleware(request);
    if (localeMatch) {
        response.cookies.set('GYMSPOT_LOCALE', locale, {
            domain: process.env.COOKIE_DOMAIN || undefined,
            path: '/',
            maxAge: 60 * 60 * 24 * 365,
            sameSite: 'lax',
        });
    }
    if (hasStaleCookies || isReauthLogin) {
        const cookieDomain = process.env.COOKIE_DOMAIN;
        const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : '';
        const staleNames =
            authCookieName === 'access_token'
                ? [authCookieName, refreshCookieName, 'token', userTypeCookieName]
                : [authCookieName, refreshCookieName, userTypeCookieName];
        for (const name of staleNames) {
            response.cookies.delete(name);
            if (cookieDomain) {
                response.headers.append(
                    'Set-Cookie',
                    `${name}=; Max-Age=0; path=/; SameSite=Lax; Domain=${cookieDomain}${secureFlag}`
                );
            }
        }
    }
    return response;
}

export const config = {
    // Matcher including the locales and all paths
    matcher: ['/', '/(ar|en)/:path*', '/((?!_next/static|_next/image|favicon.ico|api).*)']
};
