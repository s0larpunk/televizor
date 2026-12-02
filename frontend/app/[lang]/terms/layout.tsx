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
    const title = t.terms?.title || "Terms of Service";
    const description = t.terms?.meta?.description;

    return {
        title,
        description,
        alternates: {
            canonical: `/${lang}/terms`,
            languages: {
                'en': '/en/terms',
                'ru': '/ru/terms',
                'fa': '/fa/terms',
                'pt': '/pt/terms',
                'x-default': '/en/terms',
            },
        },
        openGraph: { title, description, url: `/${lang}/terms` },
    };
}

export default function TermsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
