import { Metadata } from 'next';
import { Locale } from '@/contexts/LocaleContext';
import en from '@/locales/en.json';
import ru from '@/locales/ru.json';
import fa from '@/locales/fa.json';
import pt from '@/locales/pt.json';

const translations = { en, ru, fa, pt };

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    const { lang } = await params;
    const t = translations[lang as Locale] || translations.en;

    return {
        title: t.subscription?.meta?.title || "Subscription Plans - Televizor",
        description: t.subscription?.meta?.description || "Choose the perfect plan for your Telegram feed aggregation needs.",
        alternates: {
            canonical: `/${lang}/subscription`,
            languages: {
                'en': '/en/subscription',
                'ru': '/ru/subscription',
                'fa': '/fa/subscription',
                'pt': '/pt/subscription',
            },
        },
    };
}

export default function SubscriptionLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
