'use client';

import Link from 'next/link';
import { useLocale } from '@/contexts/LocaleContext';

export default function Footer() {
    const { t } = useLocale();

    return (
        <footer className="py-12 mt-4 border-t border-white/5 bg-slate-950 text-gray-400 text-sm">
            <div className="container mx-auto px-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                    {/* Company Info */}
                    <div>
                        <h3 className="text-white font-bold mb-4">Televizor</h3>
                        <p className="mb-4">
                            {t('footer.description')}
                        </p>
                        <p>&copy; {new Date().getFullYear()} Televizor. {t('footer.rights')}</p>
                        <div className="mt-4 flex items-center gap-2 text-xs">
                            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                            <a
                                href="https://github.com/s0larpunk/televizor"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-gray-400 hover:text-white transition-colors border-b border-gray-700 hover:border-white pb-0.5"
                            >
                                {t('footer.openSource')}
                            </a>
                        </div>
                    </div>

                    {/* Legal Links */}
                    <div>
                        <h3 className="text-white font-bold mb-4">{t('footer.legal')}</h3>
                        <ul className="space-y-2">
                            <li>
                                <Link href="/privacy" className="hover:text-white transition-colors">
                                    {t('common.privacy')}
                                </Link>
                            </li>
                            <li>
                                <Link href="/terms" className="hover:text-white transition-colors">
                                    {t('common.terms')}
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Business Details */}
                    <div>
                        <h3 className="text-white font-bold mb-4">{t('footer.businessDetails')}</h3>
                        <div className="space-y-2">
                            <p className="font-semibold text-white">{t('footer.russia')}</p>
                            <p>ИП Велли Константин Валерьевич</p>
                            <p>ИНН: 782572509649</p>

                            <div className="my-4 border-t border-white/5" />

                            <p className="font-semibold text-white">{t('footer.france')}</p>
                            <p>Maxim VELLI</p>
                            <p>Siren: 994549400</p>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}
