'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale } from '@/contexts/LocaleContext';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';

export default function LoginForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { t } = useLocale();
    const [step, setStep] = useState<'phone' | 'code' | '2fa'>('phone');
    const [phone, setPhone] = useState('');
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [sessionData, setSessionData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Persist referral code
    const [referralCode] = useState(searchParams.get('ref'));

    const handleSendCode = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const cleanPhone = phone.replace(/\s+/g, '');
            const result = await api.sendCode(cleanPhone);
            setSessionData(result);

            if (result.is_authenticated) {
                router.push('/dashboard');
                return;
            }

            setStep('code');
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyCode = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const result = await api.verifyCode(phone, code, sessionData.phone_code_hash, referralCode || undefined);

            if (result.requires_2fa) {
                setStep('2fa');
            } else {
                // Show referral notifications if applicable
                if (referralCode) {
                    if (result.referral_applied) {
                        toast.success(t('referral.successMessage'), {
                            duration: 5000,
                            style: {
                                background: '#10B981',
                                color: '#fff',
                            },
                        });
                    } else if (result.is_new_user === false) {
                        toast(t('referral.existingUserNotice'), {
                            duration: 6000,
                            icon: 'ℹ️',
                            style: {
                                background: '#3B82F6',
                                color: '#fff',
                            },
                        });
                    }
                }

                router.push('/dashboard');
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            await api.verifyPassword(password);
            router.push('/dashboard');
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full max-w-md mx-auto">
            <div className="card animate-fade-in backdrop-blur-xl border-white/10 bg-slate-900/50 shadow-2xl">
                <div className="text-center mb-8">
                    <h2 className="text-2xl font-bold text-white mb-2">{t('auth.welcomeBack')}</h2>
                    <p className="text-gray-400">{t('auth.signInToManage')}</p>
                </div>

                {referralCode && (
                    <div className="mb-6 p-4 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 rounded-xl flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center flex-shrink-0">
                            <span className="text-xl">🎁</span>
                        </div>
                        <div>
                            <p className="text-indigo-300 font-medium text-sm">{t('auth.referralApplied') || 'Referral code applied!'}</p>
                            <p className="text-gray-400 text-xs">{t('auth.referralBonus') || 'You will get 7 days of Premium Advanced.'}</p>
                        </div>
                    </div>
                )}

                {step === 'phone' && (
                    <form onSubmit={handleSendCode} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium mb-2 text-gray-300">{t('auth.phoneNumber')}</label>
                            <input
                                type="tel"
                                className="input bg-slate-800/50 border-slate-700 focus:border-indigo-500"
                                placeholder="+1234567890"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                required
                            />
                            <p className="text-xs text-gray-500 mt-2 ml-1">
                                {t('auth.includeCountryCode')}
                            </p>
                        </div>

                        {error && (
                            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-center gap-2">
                                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                {error}
                            </div>
                        )}

                        <button type="submit" className="btn btn-primary w-full py-3" disabled={loading}>
                            {loading ? <div className="spinner" /> : t('auth.sendCode')}
                        </button>
                    </form>
                )}

                {step === 'code' && (
                    <form onSubmit={handleVerifyCode} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium mb-2 text-gray-300">{t('auth.verificationCode')}</label>
                            <input
                                type="text"
                                className="input text-center text-2xl tracking-widest font-mono bg-slate-800/50 border-slate-700 focus:border-indigo-500"
                                placeholder="•••••"
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                required
                                autoFocus
                                maxLength={5}
                            />
                            <p className="text-xs text-center text-gray-500 mt-2">
                                {t('auth.checkTelegram')}
                            </p>
                        </div>

                        {error && (
                            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-center gap-2">
                                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                {error}
                            </div>
                        )}

                        <div className="space-y-3">
                            <button type="submit" className="btn btn-primary w-full py-3" disabled={loading}>
                                {loading ? <div className="spinner" /> : t('auth.verifyCode')}
                            </button>

                            <button
                                type="button"
                                className="btn btn-secondary w-full py-3"
                                onClick={() => setStep('phone')}
                            >
                                {t('auth.changePhoneNumber')}
                            </button>
                        </div>
                    </form>
                )}

                {step === '2fa' && (
                    <form onSubmit={handleVerifyPassword} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium mb-2 text-gray-300">{t('auth.twoStepVerification')}</label>
                            <input
                                type="password"
                                className="input bg-slate-800/50 border-slate-700 focus:border-indigo-500"
                                placeholder={t('auth.enterCloudPassword')}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                autoFocus
                            />
                        </div>

                        {error && (
                            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-center gap-2">
                                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                {error}
                            </div>
                        )}

                        <button type="submit" className="btn btn-primary w-full py-3" disabled={loading}>
                            {loading ? <div className="spinner" /> : t('auth.unlockAccount')}
                        </button>
                    </form>
                )}
            </div>
            <p className="text-center text-sm text-gray-500 mt-6">
                {t('auth.secureConnection')}
            </p>
        </div>
    );
}
