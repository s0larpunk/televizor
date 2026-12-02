const API_BASE = '';

export interface Channel {
    id: number;
    title: string;
    username?: string;
    type: 'channel' | 'group';
    member_count?: number;
    has_photo?: boolean;
}

export interface Topic {
    id: number;
    title: string;
    icon_color?: number | null;
    icon_emoji_id?: string | null;
    closed: boolean;
    hidden: boolean;
    pinned: boolean;
}

export interface Folder {
    id: number;
    title: string;
    included_peers: number[];
}

export interface FilterConfig {
    keywords_include: string[];
    keywords_exclude: string[];
    has_image?: boolean | null;
    has_video?: boolean | null;
    max_messages_per_hour?: number;
    max_messages_per_day?: number;
}

export interface Feed {
    id: string;
    name: string;
    source_channel_ids: number[];
    destination_channel_id: number;
    active: boolean;
    delay_enabled?: boolean;
    filters?: FilterConfig;
    source_filters?: Record<number, FilterConfig>;
    /**
     * Per-source forum-topic whitelist. Keys are source channel IDs, values
     * are the topic IDs to forward. Missing key or empty array = forward all
     * topics (the default for non-forum channels and unrestricted forums).
     */
    source_topics?: Record<number, number[]>;
    error?: string;
    requires_premium?: boolean;
}

export interface SubscriptionStatus {
    tier: 'free' | 'trial' | 'premium';
    trial_start_date?: string;
    expiry_date?: string;
    is_expired: boolean;
    trial_available: boolean;
}

export interface ReferralInfo {
    referral_code: string;
    referral_count: number;
    referred_by?: string;
}

export class ApiClient {
    private async request(endpoint: string, options: RequestInit = {}) {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
        });

        if (response.status === 401) {
            const body = await response.json().catch(() => ({}));
            // Telegram ended the session: feeds are paused, not just the browser logged out.
            const revoked = typeof body.detail === 'string' && body.detail.toLowerCase().includes('revoked');
            throw new Error(revoked ? 'SessionRevoked' : 'Unauthorized');
        }

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Request failed' }));
            const errorMessage = typeof error.detail === 'string'
                ? error.detail
                : JSON.stringify(error.detail || 'Request failed');
            throw new Error(errorMessage);
        }

        return response.json();
    }

    // Auth
    async sendCode(phone: string) {
        return this.request('/api/auth/send-code', {
            method: 'POST',
            body: JSON.stringify({ phone }),
        });
    }

    async verifyCode(phone: string, code: string, phone_code_hash: string, referralCode?: string) {
        return this.request('/api/auth/verify-code', {
            method: 'POST',
            body: JSON.stringify({ phone, code, phone_code_hash, referral_code: referralCode }),
        });
    }

    async verifyPassword(password: string) {
        return this.request('/api/auth/verify-password', {
            method: 'POST',
            body: JSON.stringify({ password }),
        });
    }

    async checkAuthStatus() {
        return this.request('/api/auth/status');
    }

    async logout(disconnect = false) {
        return this.request('/api/auth/logout', {
            method: 'POST',
            body: JSON.stringify({ disconnect }),
        });
    }

    // Channels
    async listChannels(): Promise<{ channels: Channel[] }> {
        return this.request('/api/channels/list');
    }

    async createChannel(title: string, about: string = '') {
        return this.request('/api/channels/create', {
            method: 'POST',
            body: JSON.stringify({ title, about }),
        });
    }

    async listFolders(): Promise<{ folders: Folder[] }> {
        return this.request('/api/folders/list');
    }

    /**
     * List forum topics (subchats) for a supergroup. Returns an empty array
     * for non-forum channels — the caller should treat that as "this source
     * has no subchats; all messages forward."
     */
    async listChannelTopics(channelId: number): Promise<{ topics: Topic[] }> {
        return this.request(`/api/channels/${channelId}/topics`);
    }

    // Feeds
    async listFeeds(): Promise<{ feeds: Feed[] }> {
        return this.request('/api/feeds/list');
    }

    async exportFeeds() {
        return this.request('/api/feeds/export');
    }

    async importFeeds(fileContent: string) {
        return this.request('/api/feeds/import', {
            method: 'POST',
            body: fileContent,
        });
    }

    async createFeed(
        name: string,
        source_channel_ids: number[],
        destination_channel_id: number,
        delay_enabled: boolean = true,
        filters?: FilterConfig,
        source_filters?: Record<number, FilterConfig>,
        source_topics?: Record<number, number[]>,
    ) {
        return this.request('/api/feeds/create', {
            method: 'POST',
            body: JSON.stringify({
                name,
                source_channel_ids,
                destination_channel_id,
                delay_enabled,
                filters,
                source_filters,
                source_topics,
            }),
        });
    }

    async updateFeed(feedId: string, updates: Partial<Feed>) {
        return this.request(`/api/feeds/${feedId}`, {
            method: 'PUT',
            body: JSON.stringify(updates),
        });
    }

    async deleteFeed(feedId: string) {
        return this.request(`/api/feeds/${feedId}`, {
            method: 'DELETE',
        });
    }

    async toggleFeed(feedId: string) {
        return this.request(`/api/feeds/${feedId}/toggle`, {
            method: 'POST',
        });
    }

    // Subscription
    async getSubscription(): Promise<SubscriptionStatus> {
        return this.request('/api/subscription');
    }

    async getUpgradePreview(targetTier: string) {
        return this.request(`/api/subscription/upgrade-preview?target_tier=${targetTier}`);
    }

    async downgradeSubscription() {
        return this.request('/api/subscription/downgrade', {
            method: 'POST',
        });
    }

    async createUpgradeCheckout() {
        return this.request('/api/payment/stripe-upgrade-checkout', {
            method: 'POST',
        });
    }

    async createStripeCheckout(payload: string = 'premium_advanced', duration_months: number = 1) {
        return this.request('/api/payment/stripe-checkout', {
            method: 'POST',
            body: JSON.stringify({ payload, duration_months }),
        });
    }

    async verifyStripePayment(sessionId: string) {
        return this.request('/api/payment/stripe-verify', {
            method: 'POST',
            body: JSON.stringify({ session_id: sessionId }),
        });
    }

    async createTBankPayment(payload: string = 'premium_advanced', duration_months: number = 1) {
        return this.request('/api/payment/tbank-init', {
            method: 'POST',
            body: JSON.stringify({ payload, duration_months }),
        });
    }

    async createPaymentInvoice(payload: string = 'premium_advanced', duration_months: number = 1) {
        return this.request('/api/payment/create-invoice', {
            method: 'POST',
            body: JSON.stringify({ payload, duration_months }),
        });
    }

    async createCoinbaseCharge(payload: string = 'premium_advanced', duration_months: number = 1) {
        return this.request('/api/payment/coinbase-charge', {
            method: 'POST',
            body: JSON.stringify({ payload, duration_months }),
        });
    }

    async activateTrial(): Promise<SubscriptionStatus> {
        return this.request('/api/subscription/activate-trial', {
            method: 'POST',
        });
    }

    async getReferralInfo(): Promise<ReferralInfo> {
        return this.request('/api/referral');
    }
}

export const api = new ApiClient();
