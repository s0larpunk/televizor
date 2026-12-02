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
    const [codeType, setCodeType] = useState<'app' | 'sms' | 'call' | 'missed_call'>('app');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Persist referral code
    const [referralCode] = useState(searchParams.get('ref'));
    const paused = searchParams.get('paused') === '1';

    const handleSendCode = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const cleanPhone = phone.replace(/\s+/g, '');
            const result = await api.sendCode(cleanPhone);
            setSessionData(result);
            setCodeType(result.code_type || 'app');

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
                        });
                    } else if (result.is_new_user === false) {
                        toast(t('referral.existingUserNotice'), {
                            duration: 6000,
                            icon: 'i',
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

    const stepLabel = step === 'phone' ? '01' : step === 'code' ? '02' : '03';
    const stepCount = step === '2fa' ? '/ 03' : '/ 02';

    return (
        <div className="w-full max-w-md mx-auto">
            <div className="bg-surface-1 border border-surface-3 rounded-lg p-8 animate-fade-in">
                <div className="flex items-baseline justify-between mb-8">
                    <h2 className="font-[family-name:var(--font-display)] text-xl font-700 text-text-primary">{t('auth.getStarted')}</h2>
                    <span className="text-xs text-text-tertiary font-500 tracking-wider">{stepLabel} {stepCount}</span>
                </div>

                {paused && step === 'phone' && (
                    <div className="mb-6 p-4 bg-warning/10 border border-warning/30 rounded-md">
                        <p className="text-text-primary font-600 text-sm">{t('auth.paused.title')}</p>
                        <p className="text-text-secondary text-xs mt-1 leading-relaxed">{t('auth.paused.body')}</p>
                    </div>
                )}

                {referralCode && (
                    <div className="mb-6 p-4 bg-accent/10 border border-accent/20 rounded-md flex items-start gap-3">
                        <span className="text-accent text-sm font-700 mt-0.5">REF</span>
                        <div>
                            <p className="text-accent font-500 text-sm">{t('auth.referralApplied') || 'Referral code applied!'}</p>
                            <p className="text-text-secondary text-xs mt-0.5">{t('auth.referralBonus') || 'You will get 7 days of Premium Advanced.'}</p>
                        </div>
                    </div>
                )}

                {step === 'phone' && (
                    <form onSubmit={handleSendCode} className="space-y-5">
                        <div>
                            <label className="block text-sm font-500 mb-2 text-text-secondary">{t('auth.phoneNumber')}</label>
                            <input
                                type="tel"
                                className="input"
                                placeholder="+1234567890"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                required
                            />
                            <p className="text-xs text-text-tertiary mt-2">
                                {t('auth.includeCountryCode')}
                            </p>
                            <p className="text-xs text-text-tertiary mt-1">
                                {t('auth.codeInApp')}
                            </p>
                        </div>

                        <details className="mt-3 text-xs text-text-tertiary">
                            <summary className="cursor-pointer hover:text-text-secondary transition-colors font-500">
                                {t('auth.beforeLogin.title')}
                            </summary>
                            <ul className="mt-2 space-y-2 leading-relaxed list-disc ps-4">
                                <li>{t('auth.beforeLogin.session')}</li>
                                <li>{t('auth.beforeLogin.stored')}</li>
                                <li>{t('auth.beforeLogin.stop')}</li>
                                <li>
                                    {t('auth.beforeLogin.cautious')}{' '}
                                    <a href="https://github.com/s0larpunk/televizor" target="_blank" rel="noopener noreferrer" className="text-accent hover:text-accent-hover">
                                        {t('auth.beforeLogin.selfHostLink')}
                                    </a>
                                </li>
                            </ul>
                        </details>

                        {error && (
                            <div className="p-3 bg-danger/10 border border-danger-muted rounded-md text-danger text-sm flex items-center gap-2">
                                <span className="font-600 text-xs">ERR</span>
                                {error}
                            </div>
                        )}

                        <button type="submit" className="btn btn-primary w-full py-3" disabled={loading}>
                            {loading ? <div className="spinner" /> : t('auth.sendCode')}
                        </button>
                    </form>
                )}

                {step === 'code' && (
                    <form onSubmit={handleVerifyCode} className="space-y-5">
                        <div>
                            <label className="block text-sm font-500 mb-2 text-text-secondary">{t('auth.verificationCode')}</label>
                            <input
                                type="text"
                                className="input text-center text-2xl tracking-widest font-mono"
                                placeholder="- - - - -"
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                required
                                autoFocus
                                maxLength={5}
                                inputMode="numeric"
                                autoComplete="one-time-code"
                            />
                            <p className="text-xs text-text-tertiary mt-2">
                                {codeType === 'sms' && t('auth.checkSms')}
                                {codeType === 'call' && t('auth.checkCall')}
                                {codeType === 'missed_call' && t('auth.checkMissedCall')}
                                {(codeType === 'app' || !codeType) && t('auth.codeInApp')}
                            </p>
                            {(codeType === 'app' || !codeType) && (
                                <details className="mt-2 text-xs text-text-tertiary">
                                    <summary className="cursor-pointer hover:text-text-secondary transition-colors font-500">
                                        {t('auth.noCode.title')}
                                    </summary>
                                    <p className="mt-2 leading-relaxed">{t('auth.noCode.body')}</p>
                                </details>
                            )}
                        </div>

                        {error && (
                            <div className="p-3 bg-danger/10 border border-danger-muted rounded-md text-danger text-sm flex items-center gap-2">
                                <span className="font-600 text-xs">ERR</span>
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
                    <form onSubmit={handleVerifyPassword} className="space-y-5">
                        <div>
                            <label className="block text-sm font-500 mb-2 text-text-secondary">{t('auth.twoStepVerification')}</label>
                            <input
                                type="password"
                                className="input"
                                placeholder={t('auth.enterCloudPassword')}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                autoFocus
                            />
                            <p className="text-xs text-text-tertiary mt-2">{t('auth.passwordNote')}</p>
                        </div>

                        {error && (
                            <div className="p-3 bg-danger/10 border border-danger-muted rounded-md text-danger text-sm flex items-center gap-2">
                                <span className="font-600 text-xs">ERR</span>
                                {error}
                            </div>
                        )}

                        <button type="submit" className="btn btn-primary w-full py-3" disabled={loading}>
                            {loading ? <div className="spinner" /> : t('auth.unlockAccount')}
                        </button>
                    </form>
                )}
            </div>
            <p className="text-sm text-text-tertiary mt-4">
                {t('auth.secureConnection')}
            </p>
        </div>
    );
}
