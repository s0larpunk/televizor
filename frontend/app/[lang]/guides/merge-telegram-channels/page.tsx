import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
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
    const c = guide[lang as GuideLocale];
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: c.title,
        description: c.description,
        inLanguage: lang,
        dateModified: GUIDE_UPDATED,
        author: { '@type': 'Organization', name: 'Televizor', url: 'https://televizor.click' },
        mainEntityOfPage: `https://televizor.click/${lang}${PATH}`,
    };

    return (
        <div className="min-h-screen flex flex-col bg-surface-0 text-text-primary">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <Navbar />

            <main className="container mx-auto px-4 pt-32 pb-20 flex-grow">
                <article className="max-w-3xl mx-auto">
                    <h1 className="font-[family-name:var(--font-display)] text-3xl font-700 text-text-primary mb-4 leading-tight">{c.title}</h1>
                    <p className="text-xs text-text-tertiary mb-6">
                        {c.updatedLabel}: <time dateTime={GUIDE_UPDATED}>{new Date(GUIDE_UPDATED).toLocaleDateString(lang, { year: 'numeric', month: 'long', day: 'numeric' })}</time> · {c.disclosure}
                    </p>

                    <div className="space-y-3 text-text-secondary leading-relaxed mb-10">
                        {c.lead.map((p) => <p key={p}>{p}</p>)}
                    </div>

                    <h2 className="font-[family-name:var(--font-display)] text-xl font-600 text-text-primary mb-4">{c.table.title}</h2>
                    <div className="overflow-x-auto mb-3 border border-surface-3 rounded-md">
                        <table className="w-full text-sm text-start">
                            <thead className="bg-surface-1">
                                <tr>
                                    {c.table.headers.map((h) => (
                                        <th key={h} scope="col" className="text-start font-600 text-text-primary px-3 py-2 align-bottom whitespace-nowrap">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-3">
                                {c.table.rows.map((row) => (
                                    <tr key={row[0]}>
                                        {row.map((cell, i) => i === 0
                                            ? <th key={i} scope="row" className="text-start font-500 text-text-primary px-3 py-2 align-top">{cell}</th>
                                            : <td key={i} className="text-text-secondary px-3 py-2 align-top">{cell}</td>)}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="text-xs text-text-tertiary mb-12">{c.table.note}</p>

                    <div className="space-y-10">
                        {c.sections.map((s, i) => (
                            <section key={s.title} className="border-t border-surface-3 pt-8">
                                <div className="flex items-baseline gap-3 mb-4">
                                    <span aria-hidden="true" className="font-[family-name:var(--font-display)] text-2xl font-800 text-accent/40">{String(i + 1).padStart(2, '0')}</span>
                                    <h2 className="font-[family-name:var(--font-display)] text-xl font-600 text-text-primary">{s.title}</h2>
                                </div>
                                <div className="space-y-3 text-text-secondary text-sm leading-relaxed">
                                    {s.body.map((p) => <p key={p}>{p}</p>)}
                                </div>
                                {(s.pros.length > 0 || s.cons.length > 0) && (
                                    <div className="grid sm:grid-cols-2 gap-4 mt-4 text-sm">
                                        <div>
                                            <h3 className="text-text-primary font-600 mb-2">{c.prosLabel}</h3>
                                            <ul className="list-disc ps-5 space-y-1 text-text-secondary">{s.pros.map((x) => <li key={x}>{x}</li>)}</ul>
                                        </div>
                                        <div>
                                            <h3 className="text-text-primary font-600 mb-2">{c.consLabel}</h3>
                                            <ul className="list-disc ps-5 space-y-1 text-text-secondary">{s.cons.map((x) => <li key={x}>{x}</li>)}</ul>
                                        </div>
                                    </div>
                                )}
                            </section>
                        ))}

                        <section className="border-t border-surface-3 pt-8">
                            <h2 className="font-[family-name:var(--font-display)] text-xl font-600 text-text-primary mb-4">{c.pick.title}</h2>
                            <ul className="list-disc ps-5 space-y-2 text-text-secondary text-sm leading-relaxed">
                                {c.pick.items.map((x) => <li key={x}>{x}</li>)}
                            </ul>
                            <div className="mt-6 flex flex-wrap gap-4 text-sm">
                                <Link href={`/${lang}#login`} className="btn btn-primary px-5 py-2.5">{c.cta}</Link>
                                <Link href={`/${lang}/faq`} className="text-accent hover:text-accent-hover py-2.5 font-500">{c.faqLink} &rarr;</Link>
                            </div>
                        </section>

                        <section className="border-t border-surface-3 pt-8">
                            <h2 className="font-[family-name:var(--font-display)] text-lg font-600 text-text-primary mb-3">{c.sourcesTitle}</h2>
                            <ul className="space-y-1 text-xs text-text-tertiary break-words">
                                {c.sources.map((s) => (
                                    <li key={s.url}><a href={s.url} rel="noopener nofollow" target="_blank" className="hover:text-text-secondary underline">{s.label}</a></li>
                                ))}
                            </ul>
                        </section>
                    </div>
                </article>
            </main>

            <Footer />
        </div>
    );
}
