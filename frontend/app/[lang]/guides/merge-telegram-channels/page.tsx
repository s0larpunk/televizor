import type { Metadata } from 'next';
import GuideArticle from '@/components/GuideArticle';
import { guide, GUIDE_LOCALES, GUIDE_UPDATED, type GuideLocale } from '@/content/guide-merge-channels';

const PATH = '/guides/merge-telegram-channels';

// English and Russian only for now; other locales 404 instead of serving English under their URL.
export const dynamicParams = false;
export function generateStaticParams() {
    return GUIDE_LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    const { lang } = await params;
    const c = guide[lang as GuideLocale];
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

export default async function MergeChannelsGuide({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    return <GuideArticle c={guide[lang as GuideLocale]} lang={lang} path={PATH} updated={GUIDE_UPDATED} />;
}
