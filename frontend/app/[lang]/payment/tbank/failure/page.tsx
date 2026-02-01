'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

export default function TBankFailurePage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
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
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                <div className="card p-8 text-center">
                    <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-red-500/10 flex items-center justify-center">
                        <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </div>

                    <h1 className="text-2xl font-bold text-white mb-4">Payment Failed</h1>

                    <p className="text-gray-400 mb-6">
                        {message || 'Your payment could not be processed. Please try again or use a different payment method.'}
                    </p>

                    {errorCode && (
                        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                            <p className="text-sm text-red-400">Error Code: {errorCode}</p>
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

                <div className="mt-8 p-4 bg-slate-900 rounded-xl border border-white/5">
                    <h3 className="text-sm font-medium text-white mb-3">Common Issues:</h3>
                    <ul className="text-sm text-gray-400 space-y-2">
                        <li className="flex items-start gap-2">
                            <span className="text-indigo-400 mt-0.5">•</span>
                            <span>Insufficient funds on your card</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-indigo-400 mt-0.5">•</span>
                            <span>Card restrictions or limits</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-indigo-400 mt-0.5">•</span>
                            <span>Incorrect card information</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-indigo-400 mt-0.5">•</span>
                            <span>Bank declined the transaction</span>
                        </li>
                    </ul>
                </div>

                <p className="text-center text-sm text-gray-500 mt-6">
                    Need help? Try using Telegram Stars or Stripe instead.
                </p>
            </div>
        </div>
    );
}
