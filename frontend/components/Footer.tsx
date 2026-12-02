'use client';

import Link from 'next/link';
import { useLocale } from '@/contexts/LocaleContext';

export default function Footer() {
    const { t, locale } = useLocale();
    // The guide and FAQ exist in English and Russian only.
    const guideLang = locale === 'ru' ? 'ru' : 'en';

    return (
        <footer className="py-12 mt-4 border-t border-surface-3 bg-surface-0 text-text-secondary text-sm">
            <div className="container mx-auto px-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                    {/* Company Info */}
                    <div>
                        <h3 className="font-[family-name:var(--font-display)] text-text-primary font-700 mb-4">Televizor</h3>
                        <p className="mb-4">
                            {t('footer.description')}
                        </p>
                        <p>&copy; {new Date().getFullYear()} Televizor. {t('footer.rights')}</p>
                        <div className="mt-4 flex items-center gap-2 text-xs">
                            <div className="w-1.5 h-1.5 rounded-full bg-success"></div>
                            <a
                                href="https://github.com/s0larpunk/televizor"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-text-secondary hover:text-text-primary transition-colors border-b border-surface-3 hover:border-text-secondary pb-0.5"
                            >
                                {t('footer.openSource')}
                            </a>
                        </div>
                        <ul className="mt-4 space-y-2">
                            <li>
                                <Link href={`/${guideLang}/guides/merge-telegram-channels`} className="hover:text-text-primary transition-colors">
                                    {t('footer.guide')}
                                </Link>
                            </li>
                            <li>
                                <Link href={`/${guideLang}/faq`} className="hover:text-text-primary transition-colors">
                                    {t('footer.faq')}
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Legal Links */}
                    <div>
                        <h3 className="font-[family-name:var(--font-display)] text-text-primary font-700 mb-4">{t('footer.legal')}</h3>
                        <ul className="space-y-2">
                            <li>
                                <Link href="/privacy" className="hover:text-text-primary transition-colors">
                                    {t('common.privacy')}
                                </Link>
                            </li>
                            <li>
                                <Link href="/terms" className="hover:text-text-primary transition-colors">
                                    {t('common.terms')}
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Business Details */}
                    <div>
                        <h3 className="font-[family-name:var(--font-display)] text-text-primary font-700 mb-4">{t('footer.businessDetails')}</h3>
                        <div className="space-y-2">
                            <p className="font-600 text-text-primary">{t('footer.russia')}</p>
                            <p>ИП Велли Константин Валерьевич</p>
                            <p>ИНН: 782572509649</p>

                            <div className="my-4 border-t border-surface-3" />

                            <p className="font-600 text-text-primary">{t('footer.france')}</p>
                            <p>Maxim VELLI</p>
                            <p>Siren: 994549400</p>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}
