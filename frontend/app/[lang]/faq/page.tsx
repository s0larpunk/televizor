import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { faq, FAQ_LOCALES, type FaqLocale } from '@/content/faq';

const UPDATED = '2026-12-02';

// English and Russian only for now; other locales 404 instead of serving English under their URL.
export const dynamicParams = false;
export function generateStaticParams() {
    return FAQ_LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    const { lang } = await params;
    const c = faq[lang as FaqLocale];
    return {
        title: { absolute: c.title },
        description: c.description,
        alternates: {
            canonical: `/${lang}/faq`,
            languages: { en: '/en/faq', ru: '/ru/faq', 'x-default': '/en/faq' },
        },
        openGraph: { title: c.title, description: c.description, url: `/${lang}/faq` },
    };
}

export default async function FaqPage({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    const c = faq[lang as FaqLocale];
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        inLanguage: lang,
        dateModified: UPDATED,
        mainEntity: c.items.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: { '@type': 'Answer', text: item.a.join(' ') },
        })),
    };

    return (
        <div className="min-h-screen flex flex-col bg-surface-0 text-text-primary">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <Navbar />

            <main className="container mx-auto px-4 pt-32 pb-20 flex-grow">
                <article className="max-w-3xl mx-auto">
                    <h1 className="font-[family-name:var(--font-display)] text-3xl font-700 text-text-primary mb-4">{c.title}</h1>
                    <p className="text-text-secondary leading-relaxed mb-3">{c.intro}</p>
                    <p className="text-xs text-text-tertiary mb-6">
                        {c.updated}: <time dateTime={UPDATED}>{new Date(UPDATED).toLocaleDateString(lang, { year: 'numeric', month: 'long', day: 'numeric' })}</time>
                    </p>
                    <p className="mb-10">
                        <Link href={`/${lang}/guides/merge-telegram-channels`} className="text-accent hover:text-accent-hover text-sm font-500">
                            {c.guideLink} &rarr;
                        </Link>
                    </p>

                    <div className="divide-y divide-surface-3 border-t border-surface-3">
                        {c.items.map((item) => (
                            <section key={item.q} className="py-6">
                                <h2 className="font-[family-name:var(--font-display)] text-lg font-600 text-text-primary mb-3">{item.q}</h2>
                                <div className="space-y-3 text-text-secondary text-sm leading-relaxed">
                                    {item.a.map((p) => <p key={p}>{p}</p>)}
                                </div>
                            </section>
                        ))}
                    </div>
                </article>
            </main>

            <Footer />
        </div>
    );
}
