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
    const title = t.howto?.meta?.title;
    const description = t.howto?.meta?.description;

    return {
        title: title || "How to Use - Televizor",
        description: description || "Learn how to aggregate your Telegram channels into custom feeds.",
        alternates: {
            canonical: `/${lang}/how-to`,
            languages: {
                'en': '/en/how-to',
                'ru': '/ru/how-to',
                'fa': '/fa/how-to',
                'pt': '/pt/how-to',
                'x-default': '/en/how-to',
            },
        },
        openGraph: { title, description, url: `/${lang}/how-to` },
    };
}

export default function HowToLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
