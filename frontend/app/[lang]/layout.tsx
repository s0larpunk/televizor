import type { Metadata } from "next";
import Script from "next/script";
import { Bricolage_Grotesque, Figtree, Vazirmatn } from "next/font/google";
import "../globals.css";
import { LocaleProvider } from "@/contexts/LocaleContext";

import CookieConsent from "@/components/CookieConsent";

import en from '@/locales/en.json';
import ru from '@/locales/ru.json';
import fa from '@/locales/fa.json';
import pt from '@/locales/pt.json';

const translations = { en, ru, fa, pt };

const bricolage = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-display',
  display: 'swap',
  weight: ['200', '300', '400', '500', '600', '700', '800'],
});

const figtree = Figtree({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-body',
  display: 'swap',
  weight: ['300', '400', '500', '600', '700'],
});

const vazirmatn = Vazirmatn({
  subsets: ['arabic'],
  variable: '--font-farsi',
  display: 'swap',
  weight: ['300', '400', '500', '600', '700'],
});

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const t = translations[lang as Locale] || translations.en;

  return {
    title: {
      default: t.landing?.meta?.title || 'Televizor — Merge Telegram Channels into One Feed',
      template: '%s | Televizor',
    },
    description: t.landing?.meta?.description || t.landing?.hero?.subtitle || "Aggregate your favorite Telegram channels into custom feeds. Open source, privacy-first.",
    metadataBase: new URL('https://televizor.click'),
    alternates: {
      canonical: `/${lang}`,
      languages: {
        'en': '/en',
        'ru': '/ru',
        'fa': '/fa',
        'pt': '/pt',
        'x-default': '/en',
      },
    },
    openGraph: {
      type: 'website',
      locale: lang === 'fa' ? 'fa_IR' : lang === 'pt' ? 'pt_BR' : lang === 'ru' ? 'ru_RU' : 'en_US',
      url: `https://televizor.click/${lang}`,
      siteName: 'Televizor',
      title: t.landing?.hero?.title || 'Tame Your Telegram Chaos',
      description: t.landing?.hero?.subtitle || "Aggregate your favorite Telegram channels into custom feeds.",
      images: [{
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Televizor — Telegram Feed Aggregator',
      }],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@televizor_app',
      creator: '@televizor_app',
      title: t.landing?.hero?.title || 'Tame Your Telegram Chaos',
      description: t.landing?.hero?.subtitle || "Aggregate your favorite Telegram channels into custom feeds.",
      images: ['/og-image.png'],
    },
    robots: {
      index: true,
      follow: true,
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

  const isFarsi = validLang === 'fa';
  const fontClasses = `${bricolage.variable} ${figtree.variable} ${vazirmatn.variable}`;

  return (
    <html lang={validLang} dir={isFarsi ? 'rtl' : 'ltr'} className={fontClasses}>
      <head>
        <meta name="yandex-verification" content="d79d9c87f84648c6" />
      </head>
      <body className={isFarsi ? 'font-[var(--font-farsi)]' : ''}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'SoftwareApplication',
              name: 'Televizor',
              applicationCategory: 'UtilitiesApplication',
              operatingSystem: 'Web',
              description: 'Open source Telegram channel aggregator. Merges the Telegram channels you follow into one chronological feed by forwarding new posts into a channel you own. Logs in with your own Telegram account, needs no bot admin rights, and stores no messages.',
              url: 'https://televizor.click',
              inLanguage: ['en', 'ru', 'fa', 'pt'],
              featureList: 'Merge Telegram channels into one feed; keyword and media filters; per-channel rate limits; forum topic selection; self-hostable',
              offers: [
                { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'EUR' },
                { '@type': 'Offer', name: 'Premium Basic', price: '2', priceCurrency: 'EUR' },
                { '@type': 'Offer', name: 'Premium Advanced', price: '3', priceCurrency: 'EUR' },
              ],
              author: {
                '@type': 'Organization',
                name: 'Televizor',
                url: 'https://televizor.click',
              },
              sameAs: ['https://github.com/s0larpunk/televizor'],
              isAccessibleForFree: true,
              license: 'https://github.com/s0larpunk/televizor/blob/main/LICENSE',
            }),
          }}
        />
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
