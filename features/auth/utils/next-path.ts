const AUTH_FLOW_PATHS = [
    '/login',
    '/register',
    '/verify-otp',
    '/forgot-password',
    '/request-access',
    '/activate',
    '/complete-google-signup',
];

const stripBaseAndLocale = (path: string) =>
    path
        .replace(/^\/(platform|system)(?=\/|$)/, '')
        .replace(/^\/(en|ar)(?=\/|$)/, '') || '/';

const isAuthFlowPath = (path: string) =>
    AUTH_FLOW_PATHS.some((authPath) => path === authPath || path.startsWith(`${authPath}/`));

const isAllowedExternalHost = (url: URL) => {
    const hostname = url.hostname.toLowerCase();
    if (
        url.protocol === 'https:' &&
        (hostname === 'gymspot.fit' || hostname.endsWith('.gymspot.fit'))
    ) {
        return true;
    }

    if (
        process.env.NODE_ENV !== 'production' &&
        (url.protocol === 'http:' || url.protocol === 'https:') &&
        (hostname === 'localhost' || hostname.endsWith('.localhost'))
    ) {
        return true;
    }

    return false;
};

export const isExternalAuthNextUrl = (path: string) => /^https?:\/\//i.test(path);

export const normalizeAuthNextPath = (rawNext: string | null): string => {
    if (!rawNext) return '/';

    if (isExternalAuthNextUrl(rawNext)) {
        try {
            const url = new URL(rawNext);
            if (!isAllowedExternalHost(url)) return '/';

            const nextPath = stripBaseAndLocale(url.pathname);
            if (isAuthFlowPath(nextPath)) return '/';

            return url.toString();
        } catch {
            return '/';
        }
    }

    if (!rawNext.startsWith('/') || rawNext.startsWith('//')) return '/';

    try {
        const url = new URL(rawNext, 'http://gymspot.local');
        const nextPath = stripBaseAndLocale(url.pathname);
        if (isAuthFlowPath(nextPath)) return '/';

        return `${nextPath}${url.search}${url.hash}`;
    } catch {
        return '/';
    }
};
