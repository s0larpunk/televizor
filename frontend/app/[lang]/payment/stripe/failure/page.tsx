'use client';

import { useRouter } from 'next/navigation';

export default function StripeFailurePage() {
    const router = useRouter();

    return (
        <div className="min-h-screen bg-surface-0 flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                <div className="bg-surface-1 border border-surface-3 rounded-md p-8 text-center">
                    <div className="w-12 h-12 mx-auto mb-5 rounded-md bg-danger/10 flex items-center justify-center">
                        <svg className="w-6 h-6 text-danger" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </div>

                    <h1 className="font-[family-name:var(--font-display)] text-xl font-700 text-text-primary mb-3">Payment Cancelled</h1>
                    <p className="text-text-secondary text-sm mb-6">
                        Your payment was cancelled or failed. No charges were made to your card.
                    </p>

                    <div className="flex gap-3">
                        <button
                            onClick={() => router.push('/subscription')}
                            className="btn btn-primary flex-1"
                        >
                            Try Again
                        </button>
                        <button
                            onClick={() => router.push('/dashboard')}
                            className="btn btn-secondary flex-1"
                        >
                            Dashboard
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
