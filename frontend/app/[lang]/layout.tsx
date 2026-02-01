import type { Metadata } from "next";
import Script from "next/script";
import "../globals.css";
import { LocaleProvider } from "@/contexts/LocaleContext";


import CookieConsent from "@/components/CookieConsent";

import en from '@/locales/en.json';
import ru from '@/locales/ru.json';
import fa from '@/locales/fa.json';
import pt from '@/locales/pt.json';

const translations = { en, ru, fa, pt };

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const t = translations[lang as Locale] || translations.en;

  return {
    title: "Televizor",
    description: t.landing?.hero?.subtitle || "Aggregate your favorite Telegram channels into custom feeds",
    alternates: {
      canonical: `https://televizor.me/${lang}`,
      languages: {
        'en': 'https://televizor.me/en',
        'ru': 'https://televizor.me/ru',
        'fa': 'https://televizor.me/fa',
        'pt': 'https://televizor.me/pt',
      },
    },
    icons: {
      icon: '/icon.png',
    },
  };
}

import { i18n, type Locale } from "@/i18n-config";
import { Toaster } from 'react-hot-toast';

export async function generateStaticParams() {
  return i18n.locales.map((locale) => ({ lang: locale }));
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const validLang = (i18n.locales.includes(lang as Locale) ? lang : i18n.defaultLocale) as Locale;

  return (
    <html lang={validLang} dir={validLang === 'fa' ? 'rtl' : 'ltr'}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <meta name="yandex-verification" content="d79d9c87f84648c6" />
      </head>
      <body>
        <LocaleProvider initialLocale={validLang}>
          {children}
          <CookieConsent />
          <Toaster position="top-center" />
        </LocaleProvider>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-KGPR9DDMM0"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-KGPR9DDMM0');
          `}
        </Script>
      </body>
    </html>
  );
}
