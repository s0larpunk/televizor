import type { Metadata } from 'next';
import GuideArticle from '@/components/GuideArticle';
import { newsGuide, NEWS_LOCALES, NEWS_UPDATED, type NewsLocale } from '@/content/guide-telegram-news';

const PATH = '/guides/telegram-news-feed';

// English and Russian only for now; other locales 404 instead of serving English under their URL.
export const dynamicParams = false;
export function generateStaticParams() {
    return NEWS_LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    const { lang } = await params;
    const c = newsGuide[lang as NewsLocale];
    return {
        title: { absolute: c.metaTitle },
        description: c.description,
        alternates: {
            canonical: `/${lang}${PATH}`,
            languages: { en: `/en${PATH}`, ru: `/ru${PATH}`, 'x-default': `/en${PATH}` },
        },
        openGraph: { type: 'article', title: c.metaTitle, description: c.description, url: `/${lang}${PATH}` },
    };
}

export default async function TelegramNewsGuide({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    return <GuideArticle c={newsGuide[lang as NewsLocale]} lang={lang} path={PATH} updated={NEWS_UPDATED} />;
}
