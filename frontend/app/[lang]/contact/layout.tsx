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
    const title = t.contact?.meta?.title;
    const description = t.contact?.meta?.description;

    return {
        title: title || "Contact Us - Televizor",
        description: description || "Get in touch with the Televizor team.",
        alternates: {
            canonical: `/${lang}/contact`,
            languages: {
                'en': '/en/contact',
                'ru': '/ru/contact',
                'fa': '/fa/contact',
                'pt': '/pt/contact',
                'x-default': '/en/contact',
            },
        },
        openGraph: { title, description, url: `/${lang}/contact` },
    };
}

export default function ContactLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
