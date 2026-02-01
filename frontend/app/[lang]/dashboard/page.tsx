'use client';

import { useEffect, useState, useRef, Suspense } from 'react';
import { api, type Channel, type Feed, type SubscriptionStatus, type FilterConfig, type ReferralInfo, type Folder } from '@/lib/api';
import { useRouter, useSearchParams } from 'next/navigation';
import Navigation from '@/components/Navigation';
import LoginRequired from '@/components/LoginRequired';
import Footer from '@/components/Footer';
import { useLocale } from '@/contexts/LocaleContext';

export default function DashboardPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-slate-900">
                <div className="spinner" style={{ width: '2rem', height: '2rem' }} />
            </div>
        }>
            <DashboardContent />
        </Suspense>
    );
}

function DashboardContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { t } = useLocale();
    const [feeds, setFeeds] = useState<Feed[]>([]);
    const [channels, setChannels] = useState<Channel[]>([]);
    const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
    const [referralInfo, setReferralInfo] = useState<ReferralInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [editingFeed, setEditingFeed] = useState<Feed | undefined>(undefined);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showSuccessPopup, setShowSuccessPopup] = useState(false);
    const [isUnauthorized, setIsUnauthorized] = useState(false);
    const [showPremiumTooltip, setShowPremiumTooltip] = useState(false);

    const isPremium = ['premium', 'premium_basic', 'premium_advanced'].includes(subscription?.tier || '') || (subscription?.tier === 'trial' && !subscription.is_expired);
    const canCreateFeed = isPremium || feeds.length < 1;

    useEffect(() => {
        if (searchParams.get('success') === 'true') {
            setShowSuccessPopup(true);
            // Clean up URL
            router.replace('/dashboard');
        }
    }, [searchParams, router]);

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        try {
            const { authenticated } = await api.checkAuthStatus();
            if (!authenticated) {
                setIsUnauthorized(true);
                setLoading(false);
                return;
            }
            await loadData();
        } catch {
            setIsUnauthorized(true);
            setLoading(false);
        }
    };

    const handleApiError = (err: any) => {
        console.error('API Error:', err);
        if (err.message === 'Unauthorized') {
            setIsUnauthorized(true);
        }
    };

    const loadData = async () => {
        setLoading(true);
        try {
            const [feedsData, channelsData, subData] = await Promise.all([
                api.listFeeds(),
                api.listChannels(),
                api.getSubscription(),
            ]);
            setFeeds(feedsData.feeds);
            setChannels(channelsData.channels);
            setSubscription(subData);

            // Fetch referral info separately as it might fail for old users without code (though backend handles it)
            try {
                const refData = await api.getReferralInfo();
                setReferralInfo(refData);
            } catch (e) {
                console.error("Failed to load referral info", e);
            }
        } catch (err: any) {
            handleApiError(err);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        await api.logout();
        router.push('/');
    };

    const handleExport = async () => {
        try {
            const data = await api.exportFeeds();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `feeds-export-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (err: any) {
            handleApiError(err);
            if (err.message !== 'Unauthorized') {
                alert('Failed to export feeds: ' + err.message);
            }
        }
    };

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => setToast(null), 5000);
            return () => clearTimeout(timer);
        }
    }, [toast]);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setLoading(true);
        try {
            const text = await file.text();
            const result = await api.importFeeds(text);

            if (result.errors && result.errors.length > 0) {
                alert(`Imported ${result.imported_count} feeds with some errors:\n${result.errors.join('\n')}`);
            } else {
                setToast({ message: t('dashboard.success.import'), type: 'success' });
            }

            await loadData();
        } catch (err: any) {
            handleApiError(err);
            if (err.message !== 'Unauthorized') {
                setToast({ message: 'Failed to import feeds: ' + err.message, type: 'error' });
            }
        } finally {
            setLoading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleToggleFeed = async (feedId: string) => {
        console.log('Toggling feed:', feedId);
        try {
            await api.toggleFeed(feedId);
            await loadData();
        } catch (err: any) {
            if (err.message !== 'Unauthorized') {
                setToast({ message: err.message, type: 'error' });
            }
            handleApiError(err);
        }
    };

    const handleDeleteFeed = async (feedId: string) => {
        if (!confirm(t('dashboard.feed.confirmDelete'))) return;

        try {
            await api.deleteFeed(feedId);
            setFeeds(feeds.filter(f => f.id !== feedId));
        } catch (err: any) {
            handleApiError(err);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-900">
                <div className="spinner" style={{ width: '2rem', height: '2rem' }} />
            </div>
        );
    }

    if (isUnauthorized) {
        return <LoginRequired />;
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white selection:bg-indigo-500/30">
            <Navigation subscription={subscription} />

            <main className="container mx-auto pb-8 pt-32 md:pt-8">
                {/* Global Error Banner */}
                {feeds.some(f => f.error) && (
                    <div className="mb-8 mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 animate-fade-in">
                        <svg className="w-6 h-6 text-red-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <div className="text-red-200 font-medium">
                            {t('dashboard.errors.someErrors')}
                        </div>
                    </div>
                )}

                {/* Trial Expiration Banner */}
                {subscription?.is_expired && (
                    <div className="mb-8 p-6 bg-red-500/10 border border-red-500/20 rounded-xl">
                        <div className="flex items-start gap-4">
                            <svg className="w-6 h-6 text-red-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <div className="flex-1">
                                <h3 className="text-red-400 font-bold mb-2">{t('dashboard.errors.subscriptionExpired')}</h3>
                                <p className="text-gray-300">
                                    {t('dashboard.errors.expiredMessage')}
                                </p>
                                <button onClick={() => router.push('/subscription')} className="btn btn-primary mt-4">
                                    {t('dashboard.errors.upgradeToPremium')}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                {subscription?.tier === 'trial' && !subscription.is_expired && (
                    <div className="mt-4 mb-8 p-6 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                        <div className="flex items-start gap-4">
                            <svg className="w-6 h-6 text-indigo-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                            <div className="flex-1">
                                <h3 className="text-indigo-400 font-bold mb-2">{t('dashboard.trial.active')}</h3>
                                <p className="text-gray-300">
                                    {t('dashboard.trial.message')} {new Date(subscription.expiry_date!).toLocaleDateString()}.
                                    <button onClick={() => router.push('/subscription')} className="ml-2 text-indigo-400 hover:text-indigo-300 underline">
                                        {t('dashboard.trial.upgradeNow')}
                                    </button>
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Trial Offer */}
                {subscription?.tier === 'free' && subscription.trial_available && (
                    <div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-lg shadow-lg p-8 mb-8 text-white animate-fade-in">
                        <h2 className="text-2xl font-bold mb-4">{t('subscription.trial.title')}</h2>
                        <p className="mb-6 text-lg opacity-90">
                            {t('subscription.trial.description')}
                        </p>
                        <button
                            onClick={async () => {
                                try {
                                    setLoading(true);
                                    await api.activateTrial();
                                    await loadData();
                                    alert(t('subscription.alerts.trialActivated'));
                                } catch (err: any) {
                                    console.error('Trial activation error:', err);
                                    alert(err.message || t('subscription.alerts.trialFailed'));
                                } finally {
                                    setLoading(false);
                                }
                            }}
                            disabled={loading}
                            className="bg-white text-purple-600 px-8 py-3 rounded-full font-bold hover:bg-opacity-90 transition disabled:opacity-50"
                        >
                            {loading ? t('common.loading') : t('subscription.trial.start')}
                        </button>
                    </div>
                )}
                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                    <div className="card p-6 relative overflow-hidden group text-center">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -mr-16 -mt-16 transition-opacity group-hover:opacity-70" />
                        <div className="text-sm text-gray-400 mb-2 font-medium">{t('dashboard.stats.totalFeeds')}</div>
                        <div className="text-4xl font-bold text-white">{feeds.length}</div>
                    </div>
                    <div className="card p-6 relative overflow-hidden group text-center">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -mr-16 -mt-16 transition-opacity group-hover:opacity-70" />
                        <div className="text-sm text-gray-400 mb-2 font-medium">{t('dashboard.stats.activeFeeds')}</div>
                        <div className="text-4xl font-bold text-emerald-400">
                            {feeds.filter(f => f.active).length}
                        </div>
                    </div>
                    <div className="card p-6 relative overflow-hidden group text-center">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl -mr-16 -mt-16 transition-opacity group-hover:opacity-70" />
                        <div className="text-sm text-gray-400 mb-2 font-medium">{t('dashboard.stats.availableChannels')}</div>
                        <div className="text-4xl font-bold text-white">{channels.length}</div>
                    </div>
                </div>

                {/* Referral Card */}
                {referralInfo && (
                    <ReferralCard referralInfo={referralInfo} />
                )}

                {/* Create Feed Button */}
                <div className="mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
                    <h2 className="text-2xl font-bold text-white w-full md:w-auto">{t('dashboard.title')}</h2>
                    <div className="flex flex-wrap gap-3 w-full md:w-auto">
                        <button
                            onClick={handleExport}
                            className="btn bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 flex-1 md:flex-none whitespace-nowrap"
                        >
                            <svg className="w-5 h-5 mr-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            {t('dashboard.buttons.exportFeeds')}
                        </button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            className="hidden"
                            accept=".json"
                        />
                        <button
                            onClick={handleImportClick}
                            className="btn bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 flex-1 md:flex-none whitespace-nowrap"
                        >
                            <svg className="w-5 h-5 mr-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                            </svg>
                            {t('dashboard.buttons.importFeeds')}
                        </button>

                        <div
                            className="relative inline-block flex-1 md:flex-none"
                            onMouseEnter={() => !canCreateFeed && setShowPremiumTooltip(true)}
                            onMouseLeave={() => setShowPremiumTooltip(false)}
                        >
                            <button
                                onClick={() => {
                                    if (!canCreateFeed) {
                                        router.push('/subscription');
                                        return;
                                    }
                                    setEditingFeed(undefined);
                                    setShowCreateModal(true);
                                }}
                                className={`btn w-full md:w-auto whitespace-nowrap ${!canCreateFeed ? 'bg-slate-800 text-gray-400 cursor-not-allowed border-slate-700' : 'btn-primary'}`}
                            >
                                <svg className="w-5 h-5 mr-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                {t('dashboard.buttons.createNewFeed')}
                                {!canCreateFeed && (
                                    <svg className="w-5 h-5 ml-2 inline-block text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                    </svg>
                                )}
                            </button>
                            {showPremiumTooltip && (
                                <div className="absolute top-full right-0 w-72 p-4 bg-slate-800 border border-indigo-500/30 rounded-xl shadow-2xl z-50 animate-fade-in">
                                    <div className="text-center">
                                        <div className="w-12 h-12 bg-indigo-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                                            <svg className="w-6 h-6 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                            </svg>
                                        </div>
                                        <h4 className="text-white font-bold mb-1 text-lg">{t('dashboard.premium.feature')}</h4>
                                        <p className="text-gray-300 text-sm mb-4 leading-relaxed">
                                            {t('dashboard.premium.limitMessage')}
                                        </p>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                router.push('/subscription');
                                            }}
                                            className="w-full text-indigo-400 text-xs font-bold uppercase tracking-wider bg-indigo-500/10 hover:bg-indigo-500/20 py-2 rounded-lg transition-colors cursor-pointer"
                                        >
                                            {t('dashboard.premium.clickToUpgrade')}
                                        </button>
                                    </div>
                                    {/* Arrow */}
                                    <div className="absolute bottom-full right-8 -mb-2 border-8 border-transparent border-b-slate-800" />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Feeds List */}
                <div className="grid grid-cols-1 gap-6">
                    {feeds.length === 0 ? (
                        <div className="card text-center py-16 border-dashed border-2 border-white/10 bg-transparent">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-slate-800/50 flex items-center justify-center">
                                <svg className="w-10 h-10 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold mb-2 text-white">{t('dashboard.empty.title')}</h3>
                            <p className="text-gray-400 mb-6 max-w-sm mx-auto">{t('dashboard.empty.message')}</p>
                            <button onClick={() => {
                                setEditingFeed(undefined);
                                setShowCreateModal(true);
                            }} className="btn btn-primary">
                                {t('dashboard.buttons.createFeed')}
                            </button>
                        </div>
                    ) : (
                        feeds.map(feed => (
                            <FeedCard
                                key={feed.id}
                                feed={feed}
                                channels={channels}
                                subscription={subscription}
                                onToggle={() => handleToggleFeed(feed.id!)}
                                onDelete={() => handleDeleteFeed(feed.id!)}
                                onEdit={() => {
                                    setEditingFeed(feed);
                                    setShowCreateModal(true);
                                }}
                            />
                        ))
                    )}
                </div>
            </main>

            {/* Create/Edit Feed Modal */}
            {showCreateModal && subscription && (
                <CreateFeedModal
                    channels={channels}
                    subscription={subscription}
                    initialFeed={editingFeed}
                    onClose={() => {
                        setShowCreateModal(false);
                        setEditingFeed(undefined);
                    }}
                    onSuccess={() => {
                        setShowCreateModal(false);
                        setEditingFeed(undefined);
                        loadData();
                    }}
                />
            )}

            {/* Success Popup */}
            {showSuccessPopup && subscription && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-8 max-w-md w-full shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -mr-16 -mt-16" />

                        <div className="text-center relative z-10">
                            <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                                <svg className="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>

                            <h3 className="text-2xl font-bold text-white mb-2">{t('dashboard.success.paymentSuccessful')}</h3>
                            <p className="text-gray-300 mb-6">
                                {t('dashboard.success.thankYou')} {' '}
                                <span className="text-emerald-400 font-bold">
                                    {subscription.expiry_date ? new Date(subscription.expiry_date).toLocaleDateString() : t('dashboard.success.forever')}
                                </span>
                            </p>

                            <button
                                onClick={() => setShowSuccessPopup(false)}
                                className="btn btn-primary w-full"
                            >
                                {t('dashboard.success.awesome')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer />
        </div>
    );
}

function FeedCard({
    feed,
    channels,
    subscription,
    onToggle,
    onDelete,
    onEdit,
}: {
    feed: Feed;
    channels: Channel[];
    subscription: SubscriptionStatus | null;
    onToggle: () => void;
    onDelete: () => void;
    onEdit: () => void;
}) {
    const { t } = useLocale();
    const sourceChannels = channels.filter(c => feed.source_channel_ids.includes(c.id));
    const destChannel = channels.find(c => c.id === feed.destination_channel_id);

    const isPremiumError = !feed.active &&
        subscription?.tier === 'free' &&
        feed.requires_premium;

    return (
        <div className="card group hover:border-indigo-500/30 transition-all duration-300">
            <div className="flex flex-col md:flex-row md:items-start justify-between mb-6">
                <div>
                    <h3 className="text-xl font-bold mb-2 text-white flex items-center gap-3">
                        {feed.name}
                        {feed.error ? (
                            <div className="flex items-center gap-2">
                                <span className="badge badge-error">{t('dashboard.feed.error')}</span>
                                <span className="text-sm font-normal text-red-400">
                                    {feed.error.startsWith('ERR_') ? t(`dashboard.errors.${feed.error}`) : feed.error}
                                </span>
                            </div>
                        ) : isPremiumError ? (
                            <div className="flex items-center gap-2">
                                <span className="badge badge-error">{t('dashboard.feed.inactive')}</span>
                                <span className="text-sm font-normal text-amber-400 flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                    Error - Premium Feature
                                </span>
                            </div>
                        ) : (
                            <span className={`badge ${feed.active ? 'badge-success' : 'badge-error'}`}>
                                {feed.active ? t('dashboard.feed.active') : t('dashboard.feed.inactive')}
                            </span>
                        )}
                    </h3>
                    <div className="text-sm text-gray-400 flex items-center gap-2">
                        <span>{t('dashboard.feed.destination')}</span>
                        <div className="flex items-center gap-2 px-2 py-1 bg-slate-800 rounded-lg">
                            {destChannel && <ChannelIcon channelId={destChannel.id} title={destChannel.title} hasPhoto={destChannel.has_photo} className="w-4 h-4" />}
                            <span className="text-indigo-300 font-medium">
                                {destChannel?.title || 'Unknown'}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="flex gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity mt-4 md:mt-0 w-full md:w-auto justify-end">
                    <button onClick={onEdit} className="btn btn-secondary text-sm py-1.5 px-3 flex-1 md:flex-none">
                        {t('dashboard.feed.edit')}
                    </button>
                    <button onClick={onToggle} className="btn btn-secondary text-sm py-1.5 px-3 flex-1 md:flex-none">
                        {feed.active ? t('dashboard.feed.pause') : t('dashboard.feed.start')}
                    </button>
                    <button onClick={onDelete} className="btn btn-danger text-sm py-1.5 px-3 flex-1 md:flex-none">
                        {t('dashboard.feed.delete')}
                    </button>
                </div>
            </div>

            <div>
                <div className="text-sm text-gray-400 mb-3 font-medium">{t('dashboard.feed.sourceChannels')} ({sourceChannels.length})</div>
                <div className="flex flex-wrap gap-2">
                    {sourceChannels.map(ch => (
                        <div key={ch.id} className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/50 border border-white/5 rounded-full text-sm hover:bg-slate-800 transition-colors">
                            <ChannelIcon channelId={ch.id} title={ch.title} hasPhoto={ch.has_photo} className="w-5 h-5" />
                            <span className="text-gray-300">{ch.title}</span>
                        </div>
                    ))}
                    {sourceChannels.length === 0 && (
                        <span className="text-gray-500 italic text-sm">{t('dashboard.feed.noSourceChannels')}</span>
                    )}
                </div>
            </div>

        </div>
    );
}

function ChannelIcon({ channelId, title, hasPhoto, className = "w-10 h-10" }: { channelId: number, title: string, hasPhoto?: boolean, className?: string }) {
    const [error, setError] = useState(false);

    if (error || !hasPhoto) {
        return (
            <div className={`${className} rounded-full bg-gradient-to-br from-gray-700 to-gray-600 flex items-center justify-center text-white font-bold text-xs`}>
                {title.substring(0, 2).toUpperCase()}
            </div>
        );
    }

    return (
        <img
            src={`/api/channels/${channelId}/photo`}
            alt={title}
            className={`${className} rounded-full object-cover bg-gray-800`}
            onError={() => setError(true)}
        />
    );
}

function ReferralCard({ referralInfo }: { referralInfo: ReferralInfo }) {
    const { t } = useLocale();
    const [copied, setCopied] = useState(false);

    // Construct referral link
    // Assuming the app is hosted at the current origin
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const referralLink = `${origin}/?ref=${referralInfo.referral_code}#login`;

    const handleCopy = () => {
        navigator.clipboard.writeText(referralLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="card p-6 mb-10 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-pink-500/10 to-purple-500/10 rounded-full blur-3xl -mr-20 -mt-20" />

            <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
                <div className="flex-1">
                    <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                        <span className="text-2xl">🎁</span>
                        {t('dashboard.referral.title')}
                    </h3>
                    <p className="text-gray-400 mb-4">
                        {t('dashboard.referral.description')}
                    </p>
                    <div className="flex items-center gap-4 text-sm">
                        <div className="px-3 py-1 rounded-full bg-slate-800 border border-white/10 text-gray-300">
                            {t('dashboard.referral.referrals')} <span className="text-white font-bold">{referralInfo.referral_count}</span>
                        </div>
                        {referralInfo.referred_by && (
                            <div className="px-3 py-1 rounded-full bg-slate-800 border border-white/10 text-gray-300">
                                {t('dashboard.referral.referredBy')} <span className="text-indigo-400">{referralInfo.referred_by}</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="w-full md:w-auto flex flex-col gap-2">
                    <div className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-1">{t('dashboard.referral.yourLink')}</div>
                    <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
                        <div className="bg-slate-950/50 border border-white/10 rounded-lg px-4 py-3 text-indigo-300 font-mono text-sm min-w-0 w-full md:min-w-[280px] truncate">
                            {referralLink}
                        </div>
                        <button
                            onClick={handleCopy}
                            className={`btn ${copied ? 'btn-success' : 'btn-primary'} py-3 px-4 transition-all duration-200`}
                        >
                            {copied ? (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function CreateFeedModal({
    channels,
    subscription,
    initialFeed,
    onClose,
    onSuccess,
}: {
    channels: Channel[];
    subscription: SubscriptionStatus;
    initialFeed?: Feed;
    onClose: () => void;
    onSuccess: () => void;
}) {
    const { t } = useLocale();
    const [step, setStep] = useState<'sources' | 'destination' | 'filters' | 'name'>('sources');
    const [selectedSources, setSelectedSources] = useState<number[]>(initialFeed?.source_channel_ids || []);
    const [selectedDest, setSelectedDest] = useState<number | null>(initialFeed?.destination_channel_id || null);
    const [feedName, setFeedName] = useState(initialFeed?.name || '');
    const [delayEnabled, setDelayEnabled] = useState(initialFeed?.delay_enabled ?? true);
    const [newChannelName, setNewChannelName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showFolderModal, setShowFolderModal] = useState(false);
    const [folders, setFolders] = useState<Folder[]>([]);
    const [createdChannels, setCreatedChannels] = useState<Channel[]>([]);

    const handleImportFromFolder = async () => {
        setLoading(true);
        try {
            const result = await api.listFolders();
            setFolders(result.folders);
            setShowFolderModal(true);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleFolderSelect = (folder: Folder) => {
        const folderChannelIds = folder.included_peers;
        const validChannelIds = folderChannelIds.filter(id => channels.some(c => c.id === id));

        setSelectedSources(prev => {
            const newSet = new Set([...prev, ...validChannelIds]);
            return Array.from(newSet);
        });

        setShowFolderModal(false);
    };

    // Filter state
    const [activeTarget, setActiveTarget] = useState<'global' | number>('global');
    const [globalFilters, setGlobalFilters] = useState<FilterConfig | undefined>(initialFeed?.filters);
    const [sourceFilters, setSourceFilters] = useState<Record<number, FilterConfig>>(initialFeed?.source_filters || {});

    const [filterForm, setFilterForm] = useState({
        keywordsInclude: initialFeed?.filters?.keywords_include.join(', ') || '',
        keywordsExclude: initialFeed?.filters?.keywords_exclude.join(', ') || '',
        hasImage: initialFeed?.filters?.has_image ?? null,
        hasVideo: initialFeed?.filters?.has_video ?? null,
        maxPerHour: initialFeed?.filters?.max_messages_per_hour?.toString() || '',
        maxPerDay: initialFeed?.filters?.max_messages_per_day?.toString() || '',
    });

    const [searchSource, setSearchSource] = useState('');
    const [searchDest, setSearchDest] = useState('');

    // Refs to preserve scroll position
    const sourceScrollRef = useRef<HTMLDivElement>(null);
    const destScrollRef = useRef<HTMLDivElement>(null);

    // Filter channels based on search
    const filteredSourceChannels = channels.filter(ch =>
        ch.title.toLowerCase().includes(searchSource.toLowerCase()) ||
        ch.username?.toLowerCase().includes(searchSource.toLowerCase())
    ).sort((a, b) => {
        const aSelected = selectedSources.includes(a.id);
        const bSelected = selectedSources.includes(b.id);
        if (aSelected && !bSelected) return -1;
        if (!aSelected && bSelected) return 1;
        return 0;
    });

    const allDestChannels = [...channels, ...createdChannels];
    // Deduplicate by ID just in case
    const uniqueDestChannels = Array.from(new Map(allDestChannels.map(item => [item.id, item])).values());

    const filteredDestChannels = uniqueDestChannels.filter(ch =>
        ch.title.toLowerCase().includes(searchDest.toLowerCase()) ||
        ch.username?.toLowerCase().includes(searchDest.toLowerCase())
    ).sort((a, b) => {
        const aSelected = selectedDest === a.id;
        const bSelected = selectedDest === b.id;
        if (aSelected && !bSelected) return -1;
        if (!aSelected && bSelected) return 1;

        // Also prioritize created channels
        const aCreated = createdChannels.some(c => c.id === a.id);
        const bCreated = createdChannels.some(c => c.id === b.id);
        if (aCreated && !bCreated) return -1;
        if (!aCreated && bCreated) return 1;

        return 0;
    });

    const toggleSource = (id: number) => {
        // Save scroll position before state update
        const scrollTop = sourceScrollRef.current?.scrollTop || 0;

        setSelectedSources(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );

        // Restore scroll position after render
        requestAnimationFrame(() => {
            if (sourceScrollRef.current) {
                sourceScrollRef.current.scrollTop = scrollTop;
            }
        });
    };

    const handleTargetChange = (newTarget: 'global' | number) => {
        // Save current
        const config: FilterConfig = {
            keywords_include: filterForm.keywordsInclude.split(',').map(k => k.trim()).filter(Boolean),
            keywords_exclude: filterForm.keywordsExclude.split(',').map(k => k.trim()).filter(Boolean),
            has_image: filterForm.hasImage,
            has_video: filterForm.hasVideo,
            max_messages_per_hour: filterForm.maxPerHour ? parseInt(filterForm.maxPerHour) : undefined,
            max_messages_per_day: filterForm.maxPerDay ? parseInt(filterForm.maxPerDay) : undefined,
        };

        const hasAnyFilter = config.keywords_include.length > 0 ||
            config.keywords_exclude.length > 0 ||
            config.has_image !== undefined ||
            config.has_video !== undefined ||
            config.max_messages_per_hour !== undefined ||
            config.max_messages_per_day !== undefined;

        if (activeTarget === 'global') {
            setGlobalFilters(hasAnyFilter ? config : undefined);
        } else {
            setSourceFilters(prev => {
                const next = { ...prev };
                if (hasAnyFilter) {
                    next[activeTarget as number] = config;
                } else {
                    delete next[activeTarget as number];
                }
                return next;
            });
        }

        // Load new
        let nextConfig: FilterConfig | undefined;
        if (newTarget === 'global') {
            nextConfig = globalFilters;
        } else {
            nextConfig = sourceFilters[newTarget];
        }

        setFilterForm({
            keywordsInclude: nextConfig?.keywords_include.join(', ') || '',
            keywordsExclude: nextConfig?.keywords_exclude.join(', ') || '',
            hasImage: nextConfig?.has_image ?? null,
            hasVideo: nextConfig?.has_video ?? null,
            maxPerHour: nextConfig?.max_messages_per_hour?.toString() || '',
            maxPerDay: nextConfig?.max_messages_per_day?.toString() || '',
        });

        setActiveTarget(newTarget);
    };

    const isPremium = ['premium', 'premium_basic', 'premium_advanced'].includes(subscription.tier) || (subscription.tier === 'trial' && !subscription.is_expired);

    const handleCreateChannel = async () => {
        if (!newChannelName.trim()) return;

        setLoading(true);
        setError('');
        try {
            const result = await api.createChannel(newChannelName, 'Aggregated feed channel');
            setCreatedChannels(prev => [result.channel, ...prev]);
            setSelectedDest(result.channel.id);
            setNewChannelName('');
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!feedName.trim() || selectedSources.length === 0 || !selectedDest) return;

        setLoading(true);
        setError('');
        try {
            // Build filters only if Premium/Trial
            // Build filters only if Premium/Trial
            let finalGlobalFilters = globalFilters;
            let finalSourceFilters = { ...sourceFilters };

            if (isPremium) {
                // Save current form state to the appropriate place before submitting
                const currentConfig: FilterConfig = {
                    keywords_include: filterForm.keywordsInclude.split(',').map(k => k.trim()).filter(Boolean),
                    keywords_exclude: filterForm.keywordsExclude.split(',').map(k => k.trim()).filter(Boolean),
                    has_image: filterForm.hasImage,
                    has_video: filterForm.hasVideo,
                    max_messages_per_hour: filterForm.maxPerHour ? parseInt(filterForm.maxPerHour) : undefined,
                    max_messages_per_day: filterForm.maxPerDay ? parseInt(filterForm.maxPerDay) : undefined,
                };

                const hasAnyFilter = currentConfig.keywords_include.length > 0 ||
                    currentConfig.keywords_exclude.length > 0 ||
                    currentConfig.has_image !== undefined ||
                    currentConfig.has_video !== undefined ||
                    currentConfig.max_messages_per_hour !== undefined ||
                    currentConfig.max_messages_per_day !== undefined;

                if (activeTarget === 'global') {
                    finalGlobalFilters = hasAnyFilter ? currentConfig : undefined;
                } else {
                    if (hasAnyFilter) {
                        finalSourceFilters[activeTarget as number] = currentConfig;
                    } else {
                        delete finalSourceFilters[activeTarget as number];
                    }
                }
            }

            if (initialFeed) {
                await api.updateFeed(initialFeed.id, {
                    name: feedName,
                    source_channel_ids: selectedSources,
                    destination_channel_id: selectedDest,
                    delay_enabled: delayEnabled,
                    filters: finalGlobalFilters,
                    source_filters: finalSourceFilters
                });
            } else {
                await api.createFeed(feedName, selectedSources, selectedDest!, delayEnabled, finalGlobalFilters, finalSourceFilters);
            }
            onSuccess();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="card max-w-6xl w-full max-h-[90vh] overflow-y-auto border-white/10 shadow-2xl bg-slate-900/90">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-white">{initialFeed ? t('modal.editFeed') : t('modal.createFeed')}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Step Indicators */}
                <div className="flex items-center gap-2 mb-8">
                    <div className={`flex-1 h-1.5 rounded-full transition-colors ${['sources', 'destination', 'filters', 'name'].includes(step) ? 'bg-indigo-500' : 'bg-slate-700'}`} />
                    <div className={`flex-1 h-1.5 rounded-full transition-colors ${['destination', 'filters', 'name'].includes(step) ? 'bg-indigo-500' : 'bg-slate-700'}`} />
                    <div className={`flex-1 h-1.5 rounded-full transition-colors ${['filters', 'name'].includes(step) ? 'bg-indigo-500' : 'bg-slate-700'}`} />
                    <div className={`flex-1 h-1.5 rounded-full transition-colors ${step === 'name' ? 'bg-indigo-500' : 'bg-slate-700'}`} />
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-center gap-2">
                        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {error}
                    </div>
                )}

                {step === 'sources' && (
                    <div className="animate-fade-in flex flex-col" style={{ maxHeight: 'calc(90vh - 200px)' }}>
                        <h3 className="text-lg font-medium mb-4 text-gray-200">{t('modal.steps.selectSources')}</h3>

                        {/* Search Input */}
                        <div className="mb-4 flex gap-2">
                            <input
                                type="text"
                                className="input flex-1"
                                placeholder={`🔍 ${t('modal.search')}`}
                                value={searchSource}
                                onChange={(e) => setSearchSource(e.target.value)}
                            />
                            <button
                                onClick={handleImportFromFolder}
                                className="btn btn-secondary whitespace-nowrap px-4"
                                title="Import from Telegram Folder"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                </svg>
                            </button>
                        </div>

                        {/* Scrollable Channel List */}
                        <div ref={sourceScrollRef} className="flex-1 overflow-y-auto pr-2 custom-scrollbar mb-6" style={{ maxHeight: 'calc(90vh - 350px)' }}>
                            <div className="space-y-2">
                                {filteredSourceChannels
                                    .map(ch => (
                                        <div
                                            key={ch.id}
                                            onClick={() => toggleSource(ch.id)}
                                            className={`flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all border ${selectedSources.includes(ch.id)
                                                ? 'bg-indigo-500/20 border-indigo-500/50'
                                                : 'bg-slate-800/50 border-transparent hover:bg-slate-800'
                                                }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={selectedSources.includes(ch.id)}
                                                onChange={() => { }} // Controlled by parent div onClick
                                                onClick={(e) => e.stopPropagation()} // Prevent double-toggle
                                                className="w-5 h-5 rounded border-gray-600 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-slate-900 bg-slate-700 pointer-events-none"
                                            />
                                            <ChannelIcon channelId={ch.id} title={ch.title} hasPhoto={ch.has_photo} />
                                            <div className="flex-1 min-w-0">
                                                <div className="font-medium text-white truncate">{ch.title}</div>
                                                <div className="text-sm text-gray-400">{ch.type}</div>
                                            </div>
                                        </div>
                                    ))}
                                {filteredSourceChannels.length === 0 && (
                                    <div className="text-center py-8 text-gray-500">
                                        {t('modal.noChannelsFound')}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Fixed Button */}
                        <button
                            onClick={() => setStep('destination')}
                            className="btn btn-primary w-full py-3"
                            disabled={selectedSources.length === 0}
                        >
                            {t('modal.buttons.next')} ({selectedSources.length} selected)
                        </button>
                    </div>
                )}

                {step === 'destination' && (
                    <div className="animate-fade-in flex flex-col" style={{ maxHeight: 'calc(90vh - 200px)' }}>
                        <h3 className="text-lg font-medium mb-4 text-gray-200">{t('modal.steps.selectDestination')}</h3>

                        <div className="mb-6 p-5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                            <h4 className="font-medium mb-3 text-indigo-300">{t('modal.createNewChannel')}</h4>
                            <div className="flex gap-3">
                                <input
                                    type="text"
                                    className="input flex-1"
                                    placeholder="My Aggregated Feed"
                                    value={newChannelName}
                                    onChange={(e) => setNewChannelName(e.target.value)}
                                />
                                <button
                                    onClick={handleCreateChannel}
                                    className="btn btn-primary whitespace-nowrap px-6"
                                    disabled={loading || !newChannelName.trim()}
                                >
                                    {loading ? <div className="spinner" /> : t('modal.create')}
                                </button>
                            </div>
                        </div>

                        <div className="text-sm text-gray-400 mb-3 font-medium">{t('modal.filters.orSelectExisting')}</div>

                        {/* Search Input */}
                        <div className="mb-4">
                            <input
                                type="text"
                                className="input"
                                placeholder={`🔍 ${t('modal.search')}`}
                                value={searchDest}
                                onChange={(e) => setSearchDest(e.target.value)}
                            />
                        </div>

                        {/* Scrollable Channel List */}
                        <div ref={destScrollRef} className="flex-1 overflow-y-auto pr-2 custom-scrollbar mb-6" style={{ maxHeight: 'calc(90vh - 480px)' }}>
                            <div className="space-y-2">
                                {filteredDestChannels
                                    .map(ch => (
                                        <div
                                            key={ch.id}
                                            onClick={() => {
                                                const scrollTop = destScrollRef.current?.scrollTop || 0;
                                                setSelectedDest(ch.id);
                                                requestAnimationFrame(() => {
                                                    if (destScrollRef.current) {
                                                        destScrollRef.current.scrollTop = scrollTop;
                                                    }
                                                });
                                            }}
                                            className={`flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all border ${selectedDest === ch.id
                                                ? 'bg-indigo-500/20 border-indigo-500/50'
                                                : 'bg-slate-800/50 border-transparent hover:bg-slate-800'
                                                }`}
                                        >
                                            <input
                                                type="radio"
                                                name="destination"
                                                checked={selectedDest === ch.id}
                                                onChange={() => { }} // Controlled by parent div onClick
                                                onClick={(e) => e.stopPropagation()} // Prevent double-toggle
                                                className="w-5 h-5 border-gray-600 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-slate-900 bg-slate-700 pointer-events-none"
                                            />
                                            <ChannelIcon channelId={ch.id} title={ch.title} hasPhoto={ch.has_photo} />
                                            <div className="flex-1 min-w-0">
                                                <div className="font-medium text-white truncate">{ch.title}</div>
                                                <div className="text-sm text-gray-400">{ch.type}</div>
                                            </div>
                                        </div>
                                    ))}
                                {filteredDestChannels.length === 0 && (
                                    <div className="text-center py-8 text-gray-500">
                                        {t('modal.noChannelsFound')}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Fixed Buttons */}
                        <div className="flex gap-3">
                            <button onClick={() => setStep('sources')} className="btn btn-secondary flex-1 py-3">
                                {t('modal.buttons.back')}
                            </button>
                            <button
                                onClick={() => setStep(isPremium ? 'filters' : 'name')}
                                className="btn btn-primary flex-1 py-3"
                                disabled={!selectedDest}
                            >
                                {t('modal.buttons.next')}
                            </button>
                        </div>
                    </div>
                )}

                {step === 'filters' && (
                    <div className="animate-fade-in flex flex-col h-full" style={{ maxHeight: 'calc(90vh - 200px)' }}>
                        <div className="flex flex-col md:flex-row gap-4 md:gap-6 flex-1 min-h-0">
                            {/* Sidebar */}
                            <div className="w-full md:w-1/3 border-b md:border-b-0 md:border-r border-white/10 pb-4 md:pb-0 md:pr-4 overflow-x-auto md:overflow-y-auto custom-scrollbar flex md:block gap-2 shrink-0">
                                <div
                                    className={`p-3 rounded-lg cursor-pointer transition-colors min-w-[160px] md:min-w-0 flex-shrink-0 ${activeTarget === 'global' ? 'bg-indigo-500/20 border border-indigo-500/50' : 'hover:bg-slate-800 border border-transparent'}`}
                                    onClick={() => handleTargetChange('global')}
                                >
                                    <div className="font-bold text-white">{t('modal.filters.globalSettings')}</div>
                                    <div className="text-xs text-gray-400">{t('modal.filters.applyToAll')}</div>
                                </div>

                                <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mt-0 md:mt-6 mb-0 md:mb-3 px-2 md:px-0 flex items-center md:block whitespace-nowrap hidden md:block">{t('dashboard.feed.sourceChannels')}</div>

                                {selectedSources.map(id => {
                                    const ch = channels.find(c => c.id === id);
                                    if (!ch) return null;
                                    return (
                                        <div
                                            key={id}
                                            className={`p-3 rounded-lg cursor-pointer flex items-center gap-3 transition-colors min-w-[200px] md:min-w-0 flex-shrink-0 ${activeTarget === id ? 'bg-indigo-500/20 border border-indigo-500/50' : 'hover:bg-slate-800 border border-transparent'}`}
                                            onClick={() => handleTargetChange(id)}
                                        >
                                            <ChannelIcon channelId={id} title={ch.title} hasPhoto={ch.has_photo} className="w-8 h-8 shrink-0" />
                                            <div className="min-w-0 overflow-hidden">
                                                <div className="font-medium text-sm text-white truncate">{ch.title}</div>
                                                {sourceFilters[id] && <div className="text-xs text-indigo-400 truncate">{t('modal.filters.filterActive')}</div>}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Form */}
                            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                                <h3 className="text-lg font-bold mb-4 text-white">
                                    {activeTarget === 'global' ? t('modal.filters.globalSettings') : `${t('modal.filters.filtersFor')} ${channels.find(c => c.id === activeTarget)?.title}`}
                                </h3>

                                <div className="space-y-6">
                                    {/* Keywords */}
                                    <div>
                                        <label className="label">{t('modal.filters.keywordsInclude')}</label>
                                        <div className="text-xs text-gray-400 mb-2">{t('modal.filters.includeHint')}</div>
                                        <input
                                            type="text"
                                            className="input"
                                            placeholder="e.g. bitcoin, ethereum, urgent"
                                            value={filterForm.keywordsInclude}
                                            onChange={e => setFilterForm({ ...filterForm, keywordsInclude: e.target.value })}
                                        />
                                    </div>

                                    <div>
                                        <label className="label">{t('modal.filters.keywordsExclude')}</label>
                                        <div className="text-xs text-gray-400 mb-2">{t('modal.filters.excludeHint')}</div>
                                        <input
                                            type="text"
                                            className="input"
                                            placeholder="e.g. scam, ad, promo"
                                            value={filterForm.keywordsExclude}
                                            onChange={e => setFilterForm({ ...filterForm, keywordsExclude: e.target.value })}
                                        />
                                    </div>

                                    {/* Media */}
                                    <div>
                                        <label className="label mb-2">{t('modal.filters.mediaRequirements')}</label>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="p-4 bg-slate-800/50 rounded-xl border border-white/5">
                                                <div className="font-medium mb-2">{t('modal.filters.images')}</div>
                                                <div className="flex flex-col md:flex-row gap-2">
                                                    <button
                                                        className={`flex-1 py-1.5 rounded-lg text-sm transition-colors ${filterForm.hasImage === null ? 'bg-slate-600 text-white' : 'bg-slate-700 text-gray-400 hover:bg-slate-600'}`}
                                                        onClick={() => setFilterForm({ ...filterForm, hasImage: null })}
                                                    >
                                                        {t('modal.filters.any')}
                                                    </button>
                                                    <button
                                                        className={`flex-1 py-1.5 rounded-lg text-sm transition-colors ${filterForm.hasImage === true ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-gray-400 hover:bg-slate-600'}`}
                                                        onClick={() => setFilterForm({ ...filterForm, hasImage: true })}
                                                    >
                                                        {t('modal.filters.mustHave')}
                                                    </button>
                                                    <button
                                                        className={`flex-1 py-1.5 rounded-lg text-sm transition-colors ${filterForm.hasImage === false ? 'bg-red-500 text-white' : 'bg-slate-700 text-gray-400 hover:bg-slate-600'}`}
                                                        onClick={() => setFilterForm({ ...filterForm, hasImage: false })}
                                                    >
                                                        {t('modal.filters.noImages')}
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="p-4 bg-slate-800/50 rounded-xl border border-white/5">
                                                <div className="font-medium mb-2">{t('modal.filters.videos')}</div>
                                                <div className="flex flex-col md:flex-row gap-2">
                                                    <button
                                                        className={`flex-1 py-1.5 rounded-lg text-sm transition-colors ${filterForm.hasVideo === null ? 'bg-slate-600 text-white' : 'bg-slate-700 text-gray-400 hover:bg-slate-600'}`}
                                                        onClick={() => setFilterForm({ ...filterForm, hasVideo: null })}
                                                    >
                                                        {t('modal.filters.any')}
                                                    </button>
                                                    <button
                                                        className={`flex-1 py-1.5 rounded-lg text-sm transition-colors ${filterForm.hasVideo === true ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-gray-400 hover:bg-slate-600'}`}
                                                        onClick={() => setFilterForm({ ...filterForm, hasVideo: true })}
                                                    >
                                                        {t('modal.filters.mustHave')}
                                                    </button>
                                                    <button
                                                        className={`flex-1 py-1.5 rounded-lg text-sm transition-colors ${filterForm.hasVideo === false ? 'bg-red-500 text-white' : 'bg-slate-700 text-gray-400 hover:bg-slate-600'}`}
                                                        onClick={() => setFilterForm({ ...filterForm, hasVideo: false })}
                                                    >
                                                        {t('modal.filters.noVideos')}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Rate Limits */}
                                    <div>
                                        <label className="label mb-2">{t('modal.filters.rateLimits')}</label>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="flex flex-col h-full">
                                                <div className="text-xs text-gray-400 mb-1">{t('modal.filters.maxPerHour')}</div>
                                                <input
                                                    type="number"
                                                    className="input mt-auto"
                                                    placeholder="Unlimited"
                                                    value={filterForm.maxPerHour}
                                                    onChange={e => setFilterForm({ ...filterForm, maxPerHour: e.target.value })}
                                                />
                                            </div>
                                            <div className="flex flex-col h-full">
                                                <div className="text-xs text-gray-400 mb-1">{t('modal.filters.maxPerDay')}</div>
                                                <input
                                                    type="number"
                                                    className="input mt-auto"
                                                    placeholder="Unlimited"
                                                    value={filterForm.maxPerDay}
                                                    onChange={e => setFilterForm({ ...filterForm, maxPerDay: e.target.value })}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Fixed Buttons */}
                        <div className="flex gap-3 mt-6 pt-4 border-t border-white/10">
                            <button onClick={() => setStep('destination')} className="btn btn-secondary flex-1 py-3">
                                {t('modal.buttons.back')}
                            </button>
                            <button
                                onClick={() => setStep('name')}
                                className="btn btn-primary flex-1 py-3"
                            >
                                {t('modal.buttons.next')}
                            </button>
                        </div>
                    </div>
                )}


                {
                    step === 'name' && (
                        <div className="animate-fade-in">
                            <h3 className="text-lg font-medium mb-4 text-gray-200">{t('modal.steps.nameFeed')}</h3>
                            <input
                                type="text"
                                className="input mb-8 text-lg py-3"
                                placeholder="My News Feed"
                                value={feedName}
                                onChange={(e) => setFeedName(e.target.value)}
                                autoFocus
                            />

                            <div className="mb-8 p-4 bg-slate-800/50 rounded-xl border border-white/5">
                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={delayEnabled}
                                        onChange={(e) => setDelayEnabled(e.target.checked)}
                                        className="mt-1 w-5 h-5 rounded border-gray-600 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-slate-900 bg-slate-700"
                                    />
                                    <div>
                                        <div className="font-medium text-white">{t('modal.smartDelay.title')}</div>
                                        <div className="text-sm text-gray-400 mt-1">
                                            {t('modal.smartDelay.description')}
                                        </div>
                                    </div>
                                </label>
                            </div>

                            <div className="flex gap-3">
                                <button onClick={() => setStep(isPremium ? 'filters' : 'destination')} className="btn btn-secondary flex-1">
                                    {t('modal.buttons.back')}
                                </button>
                                <button
                                    onClick={handleSave}
                                    className="btn btn-primary flex-1"
                                    disabled={loading || !feedName.trim()}
                                >
                                    {loading ? <div className="spinner" /> : (initialFeed ? t('modal.buttons.saveChanges') : t('dashboard.buttons.createFeed'))}
                                </button>
                            </div>
                        </div>
                    )
                }
            </div >


            {
                showFolderModal && (
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-[60] animate-fade-in">
                        <div className="card max-w-md w-full bg-slate-900 border-white/10 shadow-2xl">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-xl font-bold text-white">{t('modal.folderImport.title')}</h3>
                                <button onClick={() => setShowFolderModal(false)} className="text-gray-400 hover:text-white">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            <div className="space-y-2 max-h-[60vh] overflow-y-auto custom-scrollbar mb-4">
                                {folders.map(folder => (
                                    <div
                                        key={folder.id}
                                        onClick={() => handleFolderSelect(folder)}
                                        className="p-4 bg-slate-800/50 hover:bg-slate-800 rounded-xl cursor-pointer transition-colors border border-white/5 hover:border-indigo-500/50 group"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:text-white group-hover:bg-indigo-500 transition-colors">
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                                </svg>
                                            </div>
                                            <div>
                                                <div className="font-bold text-white">{folder.title}</div>
                                                <div className="text-sm text-gray-400">{t('modal.folderImport.channelsCount').replace('{{count}}', folder.included_peers.length.toString())}</div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {folders.length === 0 && (
                                    <div className="text-center py-8 text-gray-500">
                                        {t('modal.folderImport.noFolders')}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
}
