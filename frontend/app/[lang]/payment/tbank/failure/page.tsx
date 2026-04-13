'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

export default function TBankFailurePage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-surface-0 flex items-center justify-center p-4">
                <div className="spinner" style={{ width: '2rem', height: '2rem' }} />
            </div>
        }>
            <TBankFailureContent />
        </Suspense>
    );
}

function TBankFailureContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const errorCode = searchParams.get('ErrorCode');
    const message = searchParams.get('Message');

    return (
        <div className="min-h-screen bg-surface-0 flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                <div className="bg-surface-1 border border-surface-3 rounded-md p-8 text-center">
                    <div className="w-12 h-12 mx-auto mb-5 rounded-md bg-danger/10 flex items-center justify-center">
                        <svg className="w-6 h-6 text-danger" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </div>

                    <h1 className="font-[family-name:var(--font-display)] text-xl font-700 text-text-primary mb-3">Payment Failed</h1>

                    <p className="text-text-secondary text-sm mb-6">
                        {message || 'Your payment could not be processed. Please try again or use a different payment method.'}
                    </p>

                    {errorCode && (
                        <div className="mb-6 p-3 bg-danger/10 border border-danger/20 rounded-md">
                            <p className="text-sm text-danger">Error Code: {errorCode}</p>
                        </div>
                    )}

                    <div className="space-y-3">
                        <button
                            onClick={() => router.push('/subscription')}
                            className="btn btn-primary w-full"
                        >
                            Try Again
                        </button>
                        <button
                            onClick={() => router.push('/dashboard')}
                            className="btn btn-secondary w-full"
                        >
                            Back to Dashboard
                        </button>
                    </div>
                </div>

                <div className="mt-8 p-4 bg-surface-1 rounded-md border border-surface-3">
                    <h3 className="text-sm font-500 text-text-primary mb-3">Common Issues:</h3>
                    <ul className="text-sm text-text-secondary space-y-2">
                        <li className="flex items-start gap-2">
                            <span className="text-accent mt-0.5">&mdash;</span>
                            <span>Insufficient funds on your card</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-accent mt-0.5">&mdash;</span>
                            <span>Card restrictions or limits</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-accent mt-0.5">&mdash;</span>
                            <span>Incorrect card information</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-accent mt-0.5">&mdash;</span>
                            <span>Bank declined the transaction</span>
                        </li>
                    </ul>
                </div>

                <p className="text-center text-sm text-text-tertiary mt-6">
                    Need help? Try using Telegram Stars or Stripe instead.
                </p>
            </div>
        </div>
    );
}
