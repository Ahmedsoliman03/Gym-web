import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { QueryProvider } from '@/components/providers/query-provider';
import { GeistSans } from 'geist/font/sans';
import localFont from 'next/font/local';
import '../globals.css';
import { Metadata } from 'next';

const almarai = localFont({
    src: [
        {
            path: '../fonts/Almarai-Light.ttf',
            weight: '300',
            style: 'normal',
        },
        {
            path: '../fonts/Almarai-Regular.ttf',
            weight: '400',
            style: 'normal',
        },
        {
            path: '../fonts/Almarai-Bold.ttf',
            weight: '700',
            style: 'normal',
        },
        {
            path: '../fonts/Almarai-ExtraBold.ttf',
            weight: '800',
            style: 'normal',
        },
    ],
    variable: '--font-almarai',
    display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
const OG_IMAGE = '/images/Gymspot-logo.png';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const isAr = locale === 'ar';

    const title = 'GymSpot';
    
    const description = isAr
        ? 'منصة GymSpot — تواصل مع نخبة المدربين والصالات الرياضية واكتشف الفرص الوظيفية.'
        : 'GymSpot — connect with elite coaches and gyms, and discover fitness career opportunities.';

    return {
        metadataBase: new URL(SITE_URL),
        title: { default: title, template: `%s | ${title}` },
        description,
        applicationName: title,
        icons: {
            icon: [{ url: OG_IMAGE, type: 'image/png' }],
            shortcut: OG_IMAGE,
            apple: OG_IMAGE,
        },
        openGraph: {
            type: 'website',
            siteName: title,
            title,
            description,
            url: `/${locale}`,
            locale: isAr ? 'ar_AR' : 'en_US',
            images: [
                {
                    url: OG_IMAGE,
                    width: 2000,
                    height: 2000,
                    alt: title,
                },
            ],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [OG_IMAGE],
        },
    };
}

import dynamic from 'next/dynamic';
import { Navbar } from '@/components/navbar';
import { ChatSocketProvider } from '@/features/chat/socket/chat-socket-provider';
import { Toaster } from 'react-hot-toast';
import { ChatWrapper } from '@/features/chat/components/chat-wrapper';
import { ApiErrorMessagesProvider } from '@/components/providers/api-error-messages-provider';

const OfflineIndicator = dynamic(() =>
    import('@/components/shared/offline-indicator').then((m) => m.OfflineIndicator)
);
const CompleteProfileBanner = dynamic(() =>
    import('@/features/profile/components/complete-profile-banner').then((m) => m.CompleteProfileBanner)
);
const ProfileChecklist = dynamic(() =>
    import('@/features/profile/components/profile-checklist').then((m) => m.ProfileChecklist)
);
const ScrollToTopButton = dynamic(() =>
    import('@/components/shared/scroll-to-top-button').then((m) => m.ScrollToTopButton)
);


export default async function LocaleLayout({
    children,
    params
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;

    if (!routing.locales.includes(locale as any)) {
        notFound();
    }

    const messages = await getMessages();


    return (
        <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} suppressHydrationWarning className={`${GeistSans.variable} ${almarai.variable}`}>
            <body className="font-sans antialiased selection:bg-primary/30">
                <NextIntlClientProvider messages={messages}>
                    <ApiErrorMessagesProvider />
                    <QueryProvider>
                        <ChatSocketProvider>
                            <ThemeProvider
                                attribute="class"
                                defaultTheme="dark"
                                forcedTheme="dark"
                                disableTransitionOnChange
                            >
                                <Toaster
                                    position="top-center"
                                    reverseOrder={false}
                                    gutter={10}
                                    toastOptions={{
                                        duration: 3500,
                                        style: {
                                            background: '#161B2B',
                                            color: '#F9FAFB',
                                            border: '1px solid rgba(255,255,255,0.08)',
                                            borderRadius: '14px',
                                            padding: '12px 16px',
                                            fontWeight: 700,
                                            fontSize: '14px',
                                            boxShadow: '0 20px 50px rgba(0,0,0,0.5), 0 0 0 1px rgba(34,197,94,0.06)',
                                            backdropFilter: 'blur(12px)',
                                            maxWidth: '92vw',
                                        },
                                        success: {
                                            iconTheme: {
                                                primary: '#22C55E',
                                                secondary: '#000',
                                            },
                                            style: {
                                                border: '1px solid rgba(34,197,94,0.35)',
                                                boxShadow: '0 20px 50px rgba(0,0,0,0.5), 0 0 18px rgba(34,197,94,0.18)',
                                            },
                                        },
                                        error: {
                                            iconTheme: {
                                                primary: '#EF4444',
                                                secondary: '#fff',
                                            },
                                            style: {
                                                border: '1px solid rgba(239,68,68,0.35)',
                                                boxShadow: '0 20px 50px rgba(0,0,0,0.5), 0 0 18px rgba(239,68,68,0.18)',
                                            },
                                        },
                                        loading: {
                                            iconTheme: {
                                                primary: '#22C55E',
                                                secondary: '#161B2B',
                                            },
                                        },
                                    }}
                                />
                                <Navbar />
                                <OfflineIndicator />
                                {children}
                                <ChatWrapper />
                                <CompleteProfileBanner />
                                <ProfileChecklist />
                                <ScrollToTopButton />

                            </ThemeProvider>
                        </ChatSocketProvider>
                    </QueryProvider>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
