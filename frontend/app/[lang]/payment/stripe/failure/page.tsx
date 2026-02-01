'use client';

import { useRouter } from 'next/navigation';

export default function StripeFailurePage() {
    const router = useRouter();

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                <div className="card p-8 text-center">
                    <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-red-500/10 flex items-center justify-center">
                        <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </div>

                    <h1 className="text-2xl font-bold text-white mb-4">Payment Cancelled</h1>
                    <p className="text-gray-400 mb-6">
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
