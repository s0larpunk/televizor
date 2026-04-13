'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';

export default function TBankSuccessPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-surface-0 flex items-center justify-center p-4">
                <div className="spinner" style={{ width: '2rem', height: '2rem' }} />
            </div>
        }>
            <TBankSuccessContent />
        </Suspense>
    );
}

function TBankSuccessContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [verifying, setVerifying] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        verifyPayment();
    }, []);

    const verifyPayment = async () => {
        try {
            const orderId = searchParams.get('OrderId');

            await new Promise(resolve => setTimeout(resolve, 2000));

            const subscription = await api.getSubscription();

            if (['premium', 'premium_basic', 'premium_advanced'].includes(subscription.tier)) {
                setVerifying(false);
            } else {
                setError('Payment is being processed. Please refresh the page in a moment.');
                setVerifying(false);
            }
        } catch (err: any) {
            console.error('Error verifying payment:', err);
            setError('Unable to verify payment status. Please check your subscription page.');
            setVerifying(false);
        }
    };

    return (
        <div className="min-h-screen bg-surface-0 flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                <div className="bg-surface-1 border border-surface-3 rounded-md p-8 text-center">
                    {verifying ? (
                        <>
                            <div className="w-12 h-12 mx-auto mb-5 rounded-md bg-accent/10 flex items-center justify-center">
                                <div className="spinner" style={{ width: '1.5rem', height: '1.5rem' }} />
                            </div>
                            <h1 className="font-[family-name:var(--font-display)] text-xl font-700 text-text-primary mb-3">Verifying Payment...</h1>
                            <p className="text-text-secondary text-sm">
                                Please wait while we confirm your payment.
                            </p>
                        </>
                    ) : error ? (
                        <>
                            <div className="w-12 h-12 mx-auto mb-5 rounded-md bg-warning/10 flex items-center justify-center">
                                <svg className="w-6 h-6 text-warning" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <h1 className="font-[family-name:var(--font-display)] text-xl font-700 text-text-primary mb-3">Processing...</h1>
                            <p className="text-text-secondary text-sm mb-6">{error}</p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => router.push('/subscription')}
                                    className="btn btn-primary flex-1"
                                >
                                    Check Subscription
                                </button>
                                <button
                                    onClick={() => window.location.reload()}
                                    className="btn btn-secondary flex-1"
                                >
                                    Refresh
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="w-12 h-12 mx-auto mb-5 rounded-md bg-success/15 flex items-center justify-center">
                                <svg className="w-6 h-6 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <h1 className="font-[family-name:var(--font-display)] text-xl font-700 text-text-primary mb-3">Payment Successful!</h1>
                            <p className="text-text-secondary text-sm mb-6">
                                Your T-Bank payment has been processed successfully. You now have access to Premium features.
                            </p>
                            <button
                                onClick={() => router.push('/dashboard')}
                                className="btn btn-primary w-full"
                            >
                                Go to Dashboard
                            </button>
                        </>
                    )}
                </div>

                <p className="text-center text-sm text-text-tertiary mt-6">
                    Questions? Contact support or check your{' '}
                    <button
                        onClick={() => router.push('/subscription')}
                        className="text-accent hover:text-accent-hover underline"
                    >
                        subscription page
                    </button>
                </p>
            </div>
        </div>
    );
}
