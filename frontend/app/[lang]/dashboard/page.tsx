'use client';

import { useCallback, useEffect, useState, useRef, Suspense } from 'react';
import { api, type Channel, type Feed, type SubscriptionStatus, type FilterConfig, type ReferralInfo, type Folder, type Topic } from '@/lib/api';
import { useRouter, useSearchParams } from 'next/navigation';
import Navigation from '@/components/Navigation';
import LoginRequired from '@/components/LoginRequired';
import Footer from '@/components/Footer';
import { useLocale } from '@/contexts/LocaleContext';
import toast from 'react-hot-toast';

export default function DashboardPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-surface-0">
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
    const [sessionPaused, setSessionPaused] = useState(false);
    const [showPremiumTooltip, setShowPremiumTooltip] = useState(false);

    const isPremium = ['premium', 'premium_basic', 'premium_advanced'].includes(subscription?.tier || '') || (subscription?.tier === 'trial' && !subscription.is_expired);
    const canCreateFeed = isPremium || feeds.length < 1;

    useEffect(() => {
        if (searchParams.get('success') === 'true') {
            setShowSuccessPopup(true);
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
        if (err.message === 'Unauthorized' || err.message === 'SessionRevoked') {
            setSessionPaused(err.message === 'SessionRevoked');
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
            <div className="min-h-screen flex items-center justify-center bg-surface-0">
                <div className="spinner" style={{ width: '2rem', height: '2rem' }} />
            </div>
        );
    }

    if (isUnauthorized) {
        return <LoginRequired paused={sessionPaused} />;
    }

    return (
        <div className="min-h-screen bg-surface-0 text-text-primary selection:bg-accent/30">
            <Navigation subscription={subscription} />

            <main className="container mx-auto pb-8 pt-32 md:pt-8">
                {/* Global Error Banner */}
                {feeds.some(f => f.error) && (
                    <div className="mb-8 mt-4 p-4 bg-danger/10 border border-danger/20 rounded-md flex items-center gap-3 animate-fade-in">
                        <svg className="w-5 h-5 text-danger shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <div className="text-danger font-500">
                            {t('dashboard.errors.someErrors')}
                        </div>
                    </div>
                )}

                {/* Trial Expiration Banner */}
                {subscription?.is_expired && (
                    <div className="mb-8 p-5 bg-danger/10 border border-danger/20 rounded-md">
                        <div className="flex items-start gap-3">
                            <svg className="w-5 h-5 text-danger shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <div className="flex-1">
                                <h3 className="text-danger font-600 mb-1">{t('dashboard.errors.subscriptionExpired')}</h3>
                                <p className="text-text-secondary text-sm">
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
                    <div className="mt-4 mb-8 p-5 bg-accent/10 border border-accent/20 rounded-md">
                        <div className="flex items-start gap-3">
                            <svg className="w-5 h-5 text-accent shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                            <div className="flex-1">
                                <h3 className="text-accent font-600 mb-1">{t('dashboard.trial.active')}</h3>
                                <p className="text-text-secondary text-sm">
                                    {t('dashboard.trial.message')} {new Date(subscription.expiry_date!).toLocaleDateString()}.
                                    <button onClick={() => router.push('/subscription')} className="ms-2 text-accent hover:text-accent-hover underline">
                                        {t('dashboard.trial.upgradeNow')}
                                    </button>
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Trial Offer */}
                {subscription?.tier === 'free' && subscription.trial_available && feeds.length > 0 && (
                    <div className="bg-accent rounded-md p-6 mb-8 text-surface-0 animate-fade-in">
                        <h2 className="font-[family-name:var(--font-display)] text-xl font-700 mb-3">{t('subscription.trial.title')}</h2>
                        <p className="mb-5 text-sm opacity-90">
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
                            className="bg-surface-0 text-accent px-6 py-2.5 rounded-md font-600 hover:bg-surface-1 transition-colors disabled:opacity-50"
                        >
                            {loading ? t('common.loading') : t('subscription.trial.start')}
                        </button>
                    </div>
                )}
                {/* Stats */}
                {feeds.length > 0 && (
                <div className="grid grid-cols-3 gap-4 mb-10">
                    <div className="p-5 bg-surface-1 border border-surface-3 rounded-md">
                        <div className="text-xs text-text-tertiary mb-1 font-500 uppercase tracking-wider">{t('dashboard.stats.totalFeeds')}</div>
                        <div className="font-[family-name:var(--font-display)] text-3xl font-700 text-text-primary">{feeds.length}</div>
                    </div>
                    <div className="p-5 bg-surface-1 border border-surface-3 rounded-md">
                        <div className="text-xs text-text-tertiary mb-1 font-500 uppercase tracking-wider">{t('dashboard.stats.activeFeeds')}</div>
                        <div className="font-[family-name:var(--font-display)] text-3xl font-700 text-success">
                            {feeds.filter(f => f.active).length}
                        </div>
                    </div>
                    <div className="p-5 bg-surface-1 border border-surface-3 rounded-md">
                        <div className="text-xs text-text-tertiary mb-1 font-500 uppercase tracking-wider">{t('dashboard.stats.availableChannels')}</div>
                        <div className="font-[family-name:var(--font-display)] text-3xl font-700 text-text-primary">{channels.length}</div>
                    </div>
                </div>
                )}

                {/* Referral Card */}
                {referralInfo && (
                    <ReferralCard referralInfo={referralInfo} />
                )}

                {/* Create Feed Button */}
                <div className="mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
                    <h2 className="font-[family-name:var(--font-display)] text-xl font-700 text-text-primary w-full md:w-auto">{t('dashboard.title')}</h2>
                    <div className="flex flex-wrap gap-3 w-full md:w-auto">
                        <button
                            onClick={handleExport}
                            className="btn bg-surface-2 hover:bg-surface-3 text-text-secondary border border-surface-3 flex-1 md:flex-none whitespace-nowrap"
                        >
                            <svg className="w-4 h-4 me-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                            className="btn bg-surface-2 hover:bg-surface-3 text-text-secondary border border-surface-3 flex-1 md:flex-none whitespace-nowrap"
                        >
                            <svg className="w-4 h-4 me-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                                className={`btn w-full md:w-auto whitespace-nowrap ${!canCreateFeed ? 'bg-surface-2 text-text-tertiary cursor-not-allowed border-surface-3' : 'btn-primary'}`}
                            >
                                <svg className="w-4 h-4 me-2 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                {t('dashboard.buttons.createNewFeed')}
                                {!canCreateFeed && (
                                    <svg className="w-4 h-4 ms-2 inline-block text-warning" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                    </svg>
                                )}
                            </button>
                            {showPremiumTooltip && (
                                <div className="absolute top-full end-0 w-72 p-4 bg-surface-1 border border-surface-3 rounded-md z-50 animate-fade-in">
                                    <h4 className="text-text-primary font-600 mb-1">{t('dashboard.premium.feature')}</h4>
                                    <p className="text-text-secondary text-sm mb-3 leading-relaxed">
                                        {t('dashboard.premium.limitMessage')}
                                    </p>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            router.push('/subscription');
                                        }}
                                        className="w-full text-accent text-xs font-600 uppercase tracking-wider bg-accent/10 hover:bg-accent/15 py-2 rounded-md transition-colors cursor-pointer"
                                    >
                                        {t('dashboard.premium.clickToUpgrade')}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Feeds List */}
                <div className="grid grid-cols-1 gap-4">
                    {feeds.length === 0 ? (
                        <div className="text-center py-16 border border-dashed border-surface-3 rounded-md bg-transparent">
                            <svg className="w-8 h-8 text-text-tertiary mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                            </svg>
                            <h3 className="font-[family-name:var(--font-display)] text-lg font-600 mb-4 text-text-primary">{t('dashboard.empty.title')}</h3>
                            <ol className="text-text-secondary text-sm mb-6 max-w-sm mx-auto text-start list-decimal ps-5 space-y-1.5">
                                <li>{t('dashboard.empty.step1')}</li>
                                <li>{t('dashboard.empty.step2')}</li>
                                <li>{t('dashboard.empty.step3')}</li>
                            </ol>
                            <button onClick={() => {
                                setEditingFeed(undefined);
                                setShowCreateModal(true);
                            }} className="btn btn-primary">
                                {t('dashboard.empty.button')}
                            </button>
                            {subscription?.tier === 'free' && subscription.trial_available && (
                                <p className="text-text-tertiary text-xs mt-4">{t('dashboard.empty.trialNote')}</p>
                            )}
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
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
                    <div className="bg-surface-1 border border-success/20 rounded-md p-8 max-w-md w-full">
                        <div className="text-center">
                            <div className="w-12 h-12 bg-success/15 rounded-md flex items-center justify-center mx-auto mb-5">
                                <svg className="w-6 h-6 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>

                            <h3 className="font-[family-name:var(--font-display)] text-xl font-700 text-text-primary mb-2">{t('dashboard.success.paymentSuccessful')}</h3>
                            <p className="text-text-secondary text-sm mb-6">
                                {t('dashboard.success.thankYou')} {' '}
                                <span className="text-success font-600">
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
        <div className="bg-surface-1 border border-surface-3 rounded-md p-5 group hover:border-accent/20 transition-colors">
            <div className="flex flex-col md:flex-row md:items-start justify-between mb-4">
                <div>
                    <h3 className="font-[family-name:var(--font-display)] text-lg font-600 mb-2 text-text-primary flex items-center gap-3">
                        {feed.name}
                        {feed.error ? (
                            <div className="flex items-center gap-2">
                                <span className="badge badge-error">{t('dashboard.feed.error')}</span>
                                <span className="text-sm font-normal text-danger">
                                    {feed.error.startsWith('ERR_') ? t(`dashboard.errors.${feed.error}`) : feed.error}
                                </span>
                            </div>
                        ) : isPremiumError ? (
                            <div className="flex items-center gap-2">
                                <span className="badge badge-error">{t('dashboard.feed.inactive')}</span>
                                <span className="text-sm font-normal text-warning flex items-center gap-1">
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
                    <div className="text-sm text-text-secondary flex items-center gap-2">
                        <span>{t('dashboard.feed.destination')}</span>
                        <div className="flex items-center gap-2 px-2 py-1 bg-surface-2 rounded-md">
                            {destChannel && <ChannelIcon channelId={destChannel.id} title={destChannel.title} hasPhoto={destChannel.has_photo} className="w-4 h-4" />}
                            <span className="text-accent font-500">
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
                <div className="text-sm text-text-secondary mb-3 font-500">{t('dashboard.feed.sourceChannels')} ({sourceChannels.length})</div>
                <div className="flex flex-wrap gap-2">
                    {sourceChannels.map(ch => (
                        <div key={ch.id} className="flex items-center gap-2 px-3 py-1.5 bg-surface-2/50 border border-surface-3 rounded-md text-sm hover:bg-surface-2 transition-colors">
                            <ChannelIcon channelId={ch.id} title={ch.title} hasPhoto={ch.has_photo} className="w-5 h-5" />
                            <span className="text-text-secondary">{ch.title}</span>
                        </div>
                    ))}
                    {sourceChannels.length === 0 && (
                        <span className="text-text-tertiary italic text-sm">{t('dashboard.feed.noSourceChannels')}</span>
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
            <div className={`${className} rounded-full bg-surface-2 flex items-center justify-center text-text-secondary font-600 text-xs`}>
                {title.substring(0, 2).toUpperCase()}
            </div>
        );
    }

    return (
        <img
            src={`/api/channels/${channelId}/photo`}
            alt={title}
            className={`${className} rounded-full object-cover bg-surface-2`}
            onError={() => setError(true)}
        />
    );
}

function ReferralCard({ referralInfo }: { referralInfo: ReferralInfo }) {
    const { t } = useLocale();
    const [copied, setCopied] = useState(false);

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const referralLink = `${origin}/?ref=${referralInfo.referral_code}#login`;

    const handleCopy = () => {
        navigator.clipboard.writeText(referralLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="bg-surface-1 border border-surface-3 rounded-md p-5 mb-10">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex-1">
                    <h3 className="font-[family-name:var(--font-display)] text-lg font-600 text-text-primary mb-2">
                        {t('dashboard.referral.title')}
                    </h3>
                    <p className="text-text-secondary text-sm mb-4">
                        {t('dashboard.referral.description')}
                    </p>
                    <div className="flex items-center gap-3 text-sm">
                        <div className="px-3 py-1 rounded-md bg-surface-2 border border-surface-3 text-text-secondary">
                            {t('dashboard.referral.referrals')} <span className="text-text-primary font-600">{referralInfo.referral_count}</span>
                        </div>
                        {referralInfo.referred_by && (
                            <div className="px-3 py-1 rounded-md bg-surface-2 border border-surface-3 text-text-secondary">
                                {t('dashboard.referral.referredBy')} <span className="text-accent">{referralInfo.referred_by}</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="w-full md:w-auto flex flex-col gap-2">
                    <div className="text-xs text-text-tertiary uppercase font-600 tracking-wider mb-1">{t('dashboard.referral.yourLink')}</div>
                    <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
                        <div className="bg-surface-0 border border-surface-3 rounded-md px-4 py-3 text-accent font-mono text-sm min-w-0 w-full md:min-w-[280px] truncate">
                            {referralLink}
                        </div>
                        <button
                            onClick={handleCopy}
                            className={`btn ${copied ? 'btn-success' : 'btn-primary'} py-3 px-4 transition-colors`}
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

    /**
     * Forum-topic state (subchats).
     *
     * topicsByChannel:
     *   undefined   = not fetched yet
     *   'loading'   = fetch in-flight
     *   []          = fetched, channel is not a forum (no subchats)
     *   [Topic, ..] = fetched, channel is a forum
     *
     * selectedTopics:
     *   Per-source whitelist of topic IDs. An empty array (or missing key)
     *   means "no whitelist — forward all topics." We pre-populate this
     *   from initialFeed so editing preserves the user's choice.
     *
     * expandedSource: which source's topic list is currently expanded in
     *   the source-picker step. Only one at a time to keep the list tidy.
     */
    const [topicsByChannel, setTopicsByChannel] = useState<Record<number, Topic[] | 'loading'>>({});
    const [selectedTopics, setSelectedTopics] = useState<Record<number, number[]>>(initialFeed?.source_topics || {});
    const [expandedSource, setExpandedSource] = useState<number | null>(null);

    /**
     * Lazy-fetch topics for a channel. No-op if already fetched or in flight.
     * On error or non-forum channel, stores [] so we don't refetch.
     */
    const ensureTopicsLoaded = useCallback(async (channelId: number) => {
        if (topicsByChannel[channelId] !== undefined) return;
        setTopicsByChannel(prev => ({ ...prev, [channelId]: 'loading' }));
        try {
            const result = await api.listChannelTopics(channelId);
            setTopicsByChannel(prev => ({ ...prev, [channelId]: result.topics }));
        } catch {
            // Non-fatal: treat as non-forum so the UI doesn't block on it.
            setTopicsByChannel(prev => ({ ...prev, [channelId]: [] }));
        }
    }, [topicsByChannel]);

    const toggleTopic = (channelId: number, topicId: number) => {
        setSelectedTopics(prev => {
            const current = prev[channelId] || [];
            const next = current.includes(topicId)
                ? current.filter(t => t !== topicId)
                : [...current, topicId];
            // Empty list = "no whitelist" (forward all). Drop the key entirely
            // so the saved feed reflects the default cleanly.
            if (next.length === 0) {
                const { [channelId]: _, ...rest } = prev;
                return rest;
            }
            return { ...prev, [channelId]: next };
        });
    };

    const selectAllTopics = (channelId: number) => {
        // "Select all" means "forward all," which on the wire is an empty
        // whitelist. Just clear the entry instead of writing every id.
        setSelectedTopics(prev => {
            const { [channelId]: _, ...rest } = prev;
            return rest;
        });
    };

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

    const sourceScrollRef = useRef<HTMLDivElement>(null);
    const destScrollRef = useRef<HTMLDivElement>(null);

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
    const uniqueDestChannels = Array.from(new Map(allDestChannels.map(item => [item.id, item])).values());

    const filteredDestChannels = uniqueDestChannels.filter(ch =>
        ch.title.toLowerCase().includes(searchDest.toLowerCase()) ||
        ch.username?.toLowerCase().includes(searchDest.toLowerCase())
    ).sort((a, b) => {
        const aSelected = selectedDest === a.id;
        const bSelected = selectedDest === b.id;
        if (aSelected && !bSelected) return -1;
        if (!aSelected && bSelected) return 1;

        const aCreated = createdChannels.some(c => c.id === a.id);
        const bCreated = createdChannels.some(c => c.id === b.id);
        if (aCreated && !bCreated) return -1;
        if (!aCreated && bCreated) return 1;

        return 0;
    });

    const toggleSource = (id: number) => {
        const scrollTop = sourceScrollRef.current?.scrollTop || 0;

        setSelectedSources(prev => {
            const wasSelected = prev.includes(id);
            if (wasSelected) {
                // Drop topic state too: an unselected source has no business
                // contributing to source_topics on save.
                setSelectedTopics(t => {
                    const { [id]: _, ...rest } = t;
                    return rest;
                });
                if (expandedSource === id) setExpandedSource(null);
                return prev.filter(x => x !== id);
            }
            // Topics are fetched on-demand when the user clicks the chevron.
            // Auto-fetching here would fire one Telegram API call per added
            // source, which adds noticeable latency for users with many
            // sources and can hit FloodWait at scale.
            return [...prev, id];
        });

        requestAnimationFrame(() => {
            if (sourceScrollRef.current) {
                sourceScrollRef.current.scrollTop = scrollTop;
            }
        });
    };

    /**
     * Open or close the topic panel for a source. Lazy-fetches topics the
     * first time the panel opens for that channel; subsequent opens reuse
     * the cached result. If editing an existing feed that already has a
     * topic whitelist for this source, we still need to fetch the labels
     * to render meaningful checkboxes — the cache miss is acceptable
     * because it only fires when the user actually opens the panel.
     */
    const handleToggleExpand = (channelId: number) => {
        if (expandedSource === channelId) {
            setExpandedSource(null);
            return;
        }
        setExpandedSource(channelId);
        void ensureTopicsLoaded(channelId);
    };

    const handleTargetChange = (newTarget: 'global' | number) => {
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
            let finalGlobalFilters = globalFilters;
            let finalSourceFilters = { ...sourceFilters };

            if (isPremium) {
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

            // Build source_topics from selectedTopics, dropping entries for
            // sources that aren't actually selected (defensive — the toggle
            // already cleans these up). Sources with empty whitelists were
            // already pruned by toggleTopic/selectAllTopics.
            const finalSourceTopics: Record<number, number[]> = {};
            for (const sourceId of selectedSources) {
                const topicIds = selectedTopics[sourceId];
                if (topicIds && topicIds.length > 0) {
                    finalSourceTopics[sourceId] = topicIds;
                }
            }

            if (initialFeed) {
                await api.updateFeed(initialFeed.id, {
                    name: feedName,
                    source_channel_ids: selectedSources,
                    destination_channel_id: selectedDest,
                    delay_enabled: delayEnabled,
                    filters: finalGlobalFilters,
                    source_filters: finalSourceFilters,
                    source_topics: finalSourceTopics,
                });
            } else {
                const created = await api.createFeed(
                    feedName,
                    selectedSources,
                    selectedDest!,
                    delayEnabled,
                    finalGlobalFilters,
                    finalSourceFilters,
                    finalSourceTopics,
                );
                if (created?.trial_started) toast.success(t('dashboard.trial.started'), { duration: 6000 });
            }
            onSuccess();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-surface-1 border border-surface-3 rounded-md max-w-6xl w-full max-h-[90vh] overflow-y-auto p-6">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="font-[family-name:var(--font-display)] text-xl font-700 text-text-primary">{initialFeed ? t('modal.editFeed') : t('modal.createFeed')}</h2>
                    <button onClick={onClose} className="text-text-tertiary hover:text-text-primary transition-colors">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Step Indicators */}
                <div className="flex items-center gap-2 mb-8">
                    <div className={`flex-1 h-1 rounded-sm transition-colors ${['sources', 'destination', 'filters', 'name'].includes(step) ? 'bg-accent' : 'bg-surface-3'}`} />
                    <div className={`flex-1 h-1 rounded-sm transition-colors ${['destination', 'filters', 'name'].includes(step) ? 'bg-accent' : 'bg-surface-3'}`} />
                    <div className={`flex-1 h-1 rounded-sm transition-colors ${['filters', 'name'].includes(step) ? 'bg-accent' : 'bg-surface-3'}`} />
                    <div className={`flex-1 h-1 rounded-sm transition-colors ${step === 'name' ? 'bg-accent' : 'bg-surface-3'}`} />
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-danger/10 border border-danger/20 rounded-md text-danger text-sm flex items-center gap-2">
                        <span className="font-600 text-xs">ERR</span>
                        {error}
                    </div>
                )}

                {step === 'sources' && (
                    <div className="animate-fade-in flex flex-col" style={{ maxHeight: 'calc(90vh - 200px)' }}>
                        <h3 className="text-base font-500 mb-4 text-text-secondary">{t('modal.steps.selectSources')}</h3>

                        <div className="mb-4 flex gap-2">
                            <input
                                type="text"
                                className="input flex-1"
                                placeholder={t('modal.search')}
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

                        <div ref={sourceScrollRef} className="flex-1 overflow-y-auto pe-2 custom-scrollbar mb-6" style={{ maxHeight: 'calc(90vh - 350px)' }}>
                            <div className="space-y-1">
                                {filteredSourceChannels
                                    .map(ch => {
                                        const isSelected = selectedSources.includes(ch.id);
                                        const topics = topicsByChannel[ch.id];
                                        const hasTopics = Array.isArray(topics) && topics.length > 0;
                                        const isLoading = topics === 'loading';
                                        const isFetched = Array.isArray(topics);
                                        const isExpanded = expandedSource === ch.id;
                                        const whitelist = selectedTopics[ch.id] || [];
                                        const allowAllTopics = whitelist.length === 0;
                                        // Only groups/supergroups can have forum topics. Broadcast
                                        // channels are filtered out so we don't tease a chevron the
                                        // server can never populate.
                                        const canHaveTopics = ch.type === 'group';

                                        return (
                                            <div key={ch.id}>
                                                <div
                                                    onClick={() => toggleSource(ch.id)}
                                                    className={`flex items-center gap-4 p-3 rounded-md cursor-pointer transition-colors border ${isSelected
                                                        ? 'bg-accent/10 border-accent/30'
                                                        : 'bg-surface-2/50 border-transparent hover:bg-surface-2'
                                                        }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => { }}
                                                        onClick={(e) => e.stopPropagation()}
                                                        className="w-4 h-4 rounded-sm border-surface-3 text-accent focus:ring-accent focus:ring-offset-surface-1 bg-surface-2 pointer-events-none"
                                                    />
                                                    <ChannelIcon channelId={ch.id} title={ch.title} hasPhoto={ch.has_photo} />
                                                    <div className="flex-1 min-w-0">
                                                        <div className="font-500 text-text-primary truncate">{ch.title}</div>
                                                        <div className="text-sm text-text-tertiary flex items-center gap-2">
                                                            <span>{ch.type}</span>
                                                            {isSelected && hasTopics && (
                                                                <span className="text-accent">
                                                                    · {allowAllTopics
                                                                        ? `${topics.length} ${t('modal.topics.allTopics')}`
                                                                        : `${whitelist.length}/${topics.length} ${t('modal.topics.topicsLabel')}`}
                                                                </span>
                                                            )}
                                                            {/* Hint for fetched-but-empty groups so users understand why
                                                                the panel is empty after they checked. */}
                                                            {isSelected && canHaveTopics && isFetched && !hasTopics && (
                                                                <span className="text-text-tertiary">· {t('modal.topics.noSubchatsShort')}</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {canHaveTopics && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                // Stop both the click and the synthetic event so the
                                                                // parent row's onClick (which toggles selection and
                                                                // re-sorts the list) never fires when the user is
                                                                // aiming for the chevron. Mouse-down stop is the one
                                                                // that matters in some browsers — the row's onClick
                                                                // is on the same div, so without it a glancing miss
                                                                // can still bubble.
                                                                e.stopPropagation();
                                                                e.preventDefault();
                                                                handleToggleExpand(ch.id);
                                                            }}
                                                            onMouseDown={(e) => e.stopPropagation()}
                                                            className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-500 border transition-colors ${
                                                                isExpanded
                                                                    ? 'bg-accent/15 border-accent/40 text-accent'
                                                                    : 'bg-surface-2 border-surface-3 text-text-secondary hover:bg-surface-3 hover:text-text-primary'
                                                            }`}
                                                            aria-label={t('modal.topics.toggle')}
                                                            title={t('modal.topics.toggle')}
                                                        >
                                                            <span className="hidden sm:inline">{t('modal.topics.button')}</span>
                                                            <svg
                                                                className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                                                fill="none" stroke="currentColor" viewBox="0 0 24 24"
                                                            >
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                            </svg>
                                                        </button>
                                                    )}
                                                </div>

                                                {isExpanded && (
                                                    <div className="ms-9 mt-1 mb-2 p-3 bg-surface-2/30 border border-surface-3 rounded-md">
                                                        {isLoading && (
                                                            <div className="text-sm text-text-tertiary py-2">{t('modal.topics.loading')}</div>
                                                        )}
                                                        {!isLoading && !hasTopics && (
                                                            <div className="text-sm text-text-tertiary py-1">{t('modal.topics.noSubchats')}</div>
                                                        )}
                                                        {!isLoading && hasTopics && (
                                                            <>
                                                                <div className="flex items-center justify-between mb-2 pb-2 border-b border-surface-3">
                                                                    <div className="text-xs font-600 text-text-tertiary uppercase tracking-wider">
                                                                        {t('modal.topics.heading')}
                                                                    </div>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => selectAllTopics(ch.id)}
                                                                        className="text-xs text-accent hover:underline"
                                                                    >
                                                                        {t('modal.topics.selectAll')}
                                                                    </button>
                                                                </div>
                                                                <div className="space-y-1 max-h-60 overflow-y-auto custom-scrollbar">
                                                                    {topics.map(topic => {
                                                                        // allowAllTopics renders every topic visually checked
                                                                        // (default = forward all). Once user unchecks one,
                                                                        // we switch to a true whitelist.
                                                                        const checked = allowAllTopics
                                                                            ? true
                                                                            : whitelist.includes(topic.id);
                                                                        return (
                                                                            <label
                                                                                key={topic.id}
                                                                                className="flex items-center gap-3 p-2 rounded-sm cursor-pointer hover:bg-surface-2 transition-colors"
                                                                            >
                                                                                <input
                                                                                    type="checkbox"
                                                                                    checked={checked}
                                                                                    onChange={() => {
                                                                                        // First interaction transitions from
                                                                                        // "all topics" to a real whitelist
                                                                                        // containing every topic except the
                                                                                        // one being unchecked.
                                                                                        if (allowAllTopics) {
                                                                                            setSelectedTopics(prev => ({
                                                                                                ...prev,
                                                                                                [ch.id]: topics
                                                                                                    .filter(t => t.id !== topic.id)
                                                                                                    .map(t => t.id),
                                                                                            }));
                                                                                        } else {
                                                                                            toggleTopic(ch.id, topic.id);
                                                                                        }
                                                                                    }}
                                                                                    className="w-4 h-4 rounded-sm border-surface-3 text-accent focus:ring-accent focus:ring-offset-surface-1 bg-surface-2"
                                                                                />
                                                                                <div className="flex-1 min-w-0">
                                                                                    <div className="text-sm text-text-primary truncate">
                                                                                        {topic.title}
                                                                                        {topic.id === 1 && (
                                                                                            <span className="ms-2 text-xs text-text-tertiary">{t('modal.topics.general')}</span>
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                                {topic.closed && (
                                                                                    <span className="text-xs text-text-tertiary">{t('modal.topics.closed')}</span>
                                                                                )}
                                                                            </label>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                {filteredSourceChannels.length === 0 && (
                                    <div className="text-center py-8 text-text-tertiary">
                                        {t('modal.noChannelsFound')}
                                    </div>
                                )}
                            </div>
                        </div>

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
                        <h3 className="text-base font-500 mb-4 text-text-secondary">{t('modal.steps.selectDestination')}</h3>

                        <div className="mb-6 p-4 bg-accent/10 border border-accent/20 rounded-md">
                            <h4 className="font-500 mb-3 text-accent text-sm">{t('modal.createNewChannel')}</h4>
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

                        <div className="text-sm text-text-secondary mb-3 font-500">{t('modal.filters.orSelectExisting')}</div>

                        <div className="mb-4">
                            <input
                                type="text"
                                className="input"
                                placeholder={t('modal.search')}
                                value={searchDest}
                                onChange={(e) => setSearchDest(e.target.value)}
                            />
                        </div>

                        <div ref={destScrollRef} className="flex-1 overflow-y-auto pe-2 custom-scrollbar mb-6" style={{ maxHeight: 'calc(90vh - 480px)' }}>
                            <div className="space-y-1">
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
                                            className={`flex items-center gap-4 p-3 rounded-md cursor-pointer transition-colors border ${selectedDest === ch.id
                                                ? 'bg-accent/10 border-accent/30'
                                                : 'bg-surface-2/50 border-transparent hover:bg-surface-2'
                                                }`}
                                        >
                                            <input
                                                type="radio"
                                                name="destination"
                                                checked={selectedDest === ch.id}
                                                onChange={() => { }}
                                                onClick={(e) => e.stopPropagation()}
                                                className="w-4 h-4 border-surface-3 text-accent focus:ring-accent focus:ring-offset-surface-1 bg-surface-2 pointer-events-none"
                                            />
                                            <ChannelIcon channelId={ch.id} title={ch.title} hasPhoto={ch.has_photo} />
                                            <div className="flex-1 min-w-0">
                                                <div className="font-500 text-text-primary truncate">{ch.title}</div>
                                                <div className="text-sm text-text-tertiary">{ch.type}</div>
                                            </div>
                                        </div>
                                    ))}
                                {filteredDestChannels.length === 0 && (
                                    <div className="text-center py-8 text-text-tertiary">
                                        {t('modal.noChannelsFound')}
                                    </div>
                                )}
                            </div>
                        </div>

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
                            <div className="w-full md:w-1/3 border-b md:border-b-0 md:border-e border-surface-3 pb-4 md:pb-0 md:pe-4 overflow-x-auto md:overflow-y-auto custom-scrollbar flex md:block gap-2 shrink-0">
                                <div
                                    className={`p-3 rounded-md cursor-pointer transition-colors min-w-[160px] md:min-w-0 flex-shrink-0 ${activeTarget === 'global' ? 'bg-accent/10 border border-accent/30' : 'hover:bg-surface-2 border border-transparent'}`}
                                    onClick={() => handleTargetChange('global')}
                                >
                                    <div className="font-600 text-text-primary">{t('modal.filters.globalSettings')}</div>
                                    <div className="text-xs text-text-tertiary">{t('modal.filters.applyToAll')}</div>
                                </div>

                                <div className="text-xs font-600 text-text-tertiary uppercase tracking-wider mt-0 md:mt-6 mb-0 md:mb-3 px-2 md:px-0 flex items-center md:block whitespace-nowrap hidden md:block">{t('dashboard.feed.sourceChannels')}</div>

                                {selectedSources.map(id => {
                                    const ch = channels.find(c => c.id === id);
                                    if (!ch) return null;
                                    return (
                                        <div
                                            key={id}
                                            className={`p-3 rounded-md cursor-pointer flex items-center gap-3 transition-colors min-w-[200px] md:min-w-0 flex-shrink-0 ${activeTarget === id ? 'bg-accent/10 border border-accent/30' : 'hover:bg-surface-2 border border-transparent'}`}
                                            onClick={() => handleTargetChange(id)}
                                        >
                                            <ChannelIcon channelId={id} title={ch.title} hasPhoto={ch.has_photo} className="w-8 h-8 shrink-0" />
                                            <div className="min-w-0 overflow-hidden">
                                                <div className="font-500 text-sm text-text-primary truncate">{ch.title}</div>
                                                {sourceFilters[id] && <div className="text-xs text-accent truncate">{t('modal.filters.filterActive')}</div>}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Form */}
                            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                                <h3 className="text-base font-600 mb-4 text-text-primary">
                                    {activeTarget === 'global' ? t('modal.filters.globalSettings') : `${t('modal.filters.filtersFor')} ${channels.find(c => c.id === activeTarget)?.title}`}
                                </h3>

                                <div className="space-y-6">
                                    <div>
                                        <label className="label">{t('modal.filters.keywordsInclude')}</label>
                                        <div className="text-xs text-text-tertiary mb-2">{t('modal.filters.includeHint')}</div>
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
                                        <div className="text-xs text-text-tertiary mb-2">{t('modal.filters.excludeHint')}</div>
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
                                            <div className="p-4 bg-surface-2/50 rounded-md border border-surface-3">
                                                <div className="font-500 text-sm mb-2">{t('modal.filters.images')}</div>
                                                <div className="flex flex-col md:flex-row gap-2">
                                                    <button
                                                        className={`flex-1 py-1.5 rounded-md text-sm transition-colors ${filterForm.hasImage === null ? 'bg-surface-3 text-text-primary' : 'bg-surface-2 text-text-tertiary hover:bg-surface-3'}`}
                                                        onClick={() => setFilterForm({ ...filterForm, hasImage: null })}
                                                    >
                                                        {t('modal.filters.any')}
                                                    </button>
                                                    <button
                                                        className={`flex-1 py-1.5 rounded-md text-sm transition-colors ${filterForm.hasImage === true ? 'bg-accent text-surface-0' : 'bg-surface-2 text-text-tertiary hover:bg-surface-3'}`}
                                                        onClick={() => setFilterForm({ ...filterForm, hasImage: true })}
                                                    >
                                                        {t('modal.filters.mustHave')}
                                                    </button>
                                                    <button
                                                        className={`flex-1 py-1.5 rounded-md text-sm transition-colors ${filterForm.hasImage === false ? 'bg-danger text-text-primary' : 'bg-surface-2 text-text-tertiary hover:bg-surface-3'}`}
                                                        onClick={() => setFilterForm({ ...filterForm, hasImage: false })}
                                                    >
                                                        {t('modal.filters.noImages')}
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="p-4 bg-surface-2/50 rounded-md border border-surface-3">
                                                <div className="font-500 text-sm mb-2">{t('modal.filters.videos')}</div>
                                                <div className="flex flex-col md:flex-row gap-2">
                                                    <button
                                                        className={`flex-1 py-1.5 rounded-md text-sm transition-colors ${filterForm.hasVideo === null ? 'bg-surface-3 text-text-primary' : 'bg-surface-2 text-text-tertiary hover:bg-surface-3'}`}
                                                        onClick={() => setFilterForm({ ...filterForm, hasVideo: null })}
                                                    >
                                                        {t('modal.filters.any')}
                                                    </button>
                                                    <button
                                                        className={`flex-1 py-1.5 rounded-md text-sm transition-colors ${filterForm.hasVideo === true ? 'bg-accent text-surface-0' : 'bg-surface-2 text-text-tertiary hover:bg-surface-3'}`}
                                                        onClick={() => setFilterForm({ ...filterForm, hasVideo: true })}
                                                    >
                                                        {t('modal.filters.mustHave')}
                                                    </button>
                                                    <button
                                                        className={`flex-1 py-1.5 rounded-md text-sm transition-colors ${filterForm.hasVideo === false ? 'bg-danger text-text-primary' : 'bg-surface-2 text-text-tertiary hover:bg-surface-3'}`}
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
                                                <div className="text-xs text-text-tertiary mb-1">{t('modal.filters.maxPerHour')}</div>
                                                <input
                                                    type="number"
                                                    className="input mt-auto"
                                                    placeholder="Unlimited"
                                                    value={filterForm.maxPerHour}
                                                    onChange={e => setFilterForm({ ...filterForm, maxPerHour: e.target.value })}
                                                />
                                            </div>
                                            <div className="flex flex-col h-full">
                                                <div className="text-xs text-text-tertiary mb-1">{t('modal.filters.maxPerDay')}</div>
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

                        <div className="flex gap-3 mt-6 pt-4 border-t border-surface-3">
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
                            <h3 className="text-base font-500 mb-4 text-text-secondary">{t('modal.steps.nameFeed')}</h3>
                            <input
                                type="text"
                                className="input mb-8 text-lg py-3"
                                placeholder="My News Feed"
                                value={feedName}
                                onChange={(e) => setFeedName(e.target.value)}
                                autoFocus
                            />

                            <div className="mb-8 p-4 bg-surface-2/50 rounded-md border border-surface-3">
                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={delayEnabled}
                                        onChange={(e) => setDelayEnabled(e.target.checked)}
                                        className="mt-1 w-4 h-4 rounded-sm border-surface-3 text-accent focus:ring-accent focus:ring-offset-surface-1 bg-surface-2"
                                    />
                                    <div>
                                        <div className="font-500 text-text-primary">{t('modal.smartDelay.title')}</div>
                                        <div className="text-sm text-text-secondary mt-1">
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
            </div>


            {
                showFolderModal && (
                    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[60] animate-fade-in">
                        <div className="bg-surface-1 border border-surface-3 rounded-md p-6 max-w-md w-full">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-[family-name:var(--font-display)] text-lg font-600 text-text-primary">{t('modal.folderImport.title')}</h3>
                                <button onClick={() => setShowFolderModal(false)} className="text-text-tertiary hover:text-text-primary transition-colors">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            <div className="space-y-1 max-h-[60vh] overflow-y-auto custom-scrollbar mb-4">
                                {folders.map(folder => (
                                    <div
                                        key={folder.id}
                                        onClick={() => handleFolderSelect(folder)}
                                        className="p-4 bg-surface-2/50 hover:bg-surface-2 rounded-md cursor-pointer transition-colors border border-surface-3 hover:border-accent/20 group"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-md bg-accent/15 flex items-center justify-center text-accent">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                                </svg>
                                            </div>
                                            <div>
                                                <div className="font-600 text-text-primary">{folder.title}</div>
                                                <div className="text-sm text-text-secondary">{t('modal.folderImport.channelsCount').replace('{{count}}', folder.included_peers.length.toString())}</div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {folders.length === 0 && (
                                    <div className="text-center py-8 text-text-tertiary">
                                        {t('modal.folderImport.noFolders')}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )
            }
        </div>
    );
}
