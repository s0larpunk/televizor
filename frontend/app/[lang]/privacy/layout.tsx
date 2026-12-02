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
    const title = t.privacy?.title || "Privacy Policy";
    const description = t.privacy?.meta?.description;

    return {
        title,
        description,
        alternates: {
            canonical: `/${lang}/privacy`,
            languages: {
                'en': '/en/privacy',
                'ru': '/ru/privacy',
                'fa': '/fa/privacy',
                'pt': '/pt/privacy',
                'x-default': '/en/privacy',
            },
        },
        openGraph: { title, description, url: `/${lang}/privacy` },
    };
}

export default function PrivacyLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
