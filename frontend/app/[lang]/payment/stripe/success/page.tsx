'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';

export default function StripeSuccessPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
                <div className="spinner" style={{ width: '2rem', height: '2rem' }} />
            </div>
        }>
            <StripeSuccessContent />
        </Suspense>
    );
}

function StripeSuccessContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [verifying, setVerifying] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        verifyPayment();
    }, []);

    const verifyPayment = async () => {
        try {
            // Get session ID from URL params
            const sessionId = searchParams.get('session_id');

            if (sessionId) {
                // Verify with backend
                try {
                    await api.verifyStripePayment(sessionId);
                } catch (e) {
                    console.error('Verification failed, but checking subscription anyway', e);
                }
            }

            // Wait a moment for the webhook/verification to process
            await new Promise(resolve => setTimeout(resolve, 2000));

            // Check subscription status
            const subscription = await api.getSubscription();

            if (['premium', 'premium_basic', 'premium_advanced'].includes(subscription.tier)) {
                setVerifying(false);
            } else {
                // Payment might still be processing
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
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                <div className="card p-8 text-center">
                    {verifying ? (
                        <>
                            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-indigo-500/10 flex items-center justify-center">
                                <div className="spinner" style={{ width: '2rem', height: '2rem' }} />
                            </div>
                            <h1 className="text-2xl font-bold text-white mb-4">Verifying Payment...</h1>
                            <p className="text-gray-400">
                                Please wait while we confirm your payment.
                            </p>
                        </>
                    ) : error ? (
                        <>
                            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-yellow-500/10 flex items-center justify-center">
                                <svg className="w-8 h-8 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <h1 className="text-2xl font-bold text-white mb-4">Processing...</h1>
                            <p className="text-gray-400 mb-6">{error}</p>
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
                            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-green-500/10 flex items-center justify-center">
                                <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <h1 className="text-2xl font-bold text-white mb-4">Payment Successful!</h1>
                            <p className="text-gray-400 mb-6">
                                Your Stripe payment has been processed successfully. You now have access to Premium features.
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

                <p className="text-center text-sm text-gray-500 mt-6">
                    Questions? Contact support or check your{' '}
                    <button
                        onClick={() => router.push('/subscription')}
                        className="text-indigo-400 hover:text-indigo-300 underline"
                    >
                        subscription page
                    </button>
                </p>
            </div>
        </div>
    );
}
