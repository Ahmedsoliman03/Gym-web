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

    // 2. Check for token in cookies (checking both 'access_token', 'refresh_token', and legacy 'token')
    const accessToken = request.cookies.get('access_token')?.value || request.cookies.get('token')?.value;
    const refreshToken = request.cookies.get('refresh_token')?.value;
    const token = accessToken || refreshToken;
    const hasSession = Boolean(token);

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

    const publicPaths = ['/', '/gyms', '/coaches', '/about' /* , '/plans' */];
    const publicShareDetailPattern = /^\/(coaches|gyms|community|jobs)\/[^/]+$/;
    const isPublicPath =
        publicPaths.includes(pathnameWithoutLocale) ||
        publicShareDetailPattern.test(pathnameWithoutLocale);

    // Get current locale or default to 'en'
    const localeMatch = pathWithoutBase.match(/^\/(en|ar)/);
    const locale = localeMatch ? localeMatch[1] : 'en';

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
            return JSON.parse(jsonPayload);
        } catch {
            return null;
        }
    }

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
                    hostname === 'gymspot.fit' || hostname.endsWith('.gymspot.fit');
                const isLocalDev =
                    process.env.NODE_ENV !== 'production' &&
                    (hostname === 'localhost' || hostname.endsWith('.localhost'));
                if (isGymspotSubdomain || isLocalDev) {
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

    // 6. If there IS a session and user tries to access auth pages, redirect to the home page
    if (hasSession && isAuthPath) {
        const nextPath = normalizeNextPath(request.nextUrl.searchParams.get('next'));
        if (nextPath && /^https?:\/\//i.test(nextPath)) {
            return NextResponse.redirect(nextPath);
        }
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = nextPath ?? `/${locale}`;
        return NextResponse.redirect(redirectUrl);
    }

    // 7. Enforce role-based access control if user is logged in
    if (hasSession && !isAuthPath) {

        const jwtPayload = token ? decodeJwt(token) : null;
        const userType =
            jwtPayload?.userType ||
            jwtPayload?.user_type ||
            jwtPayload?.role ||
            request.cookies.get('user_type')?.value;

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

    return intlMiddleware(request);
}

export const config = {
    // Matcher including the locales and all paths
    matcher: ['/', '/(ar|en)/:path*', '/((?!_next/static|_next/image|favicon.ico|api).*)']
};
