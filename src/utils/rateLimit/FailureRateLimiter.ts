import { USER_TOO_MANY_ATTEMPTS } from "@config/constatns";

export interface FailureRateLimiterOptions {
    maxAttempts: number;
    windowMs: number;
}

interface RateLimitEntry {
    count: number;
    windowStart: number;
}

export class FailureRateLimiter {
    private readonly entries = new Map<string, RateLimitEntry>();

    constructor(private readonly options: FailureRateLimiterOptions) {}

    assertAllowed(key: string): void {
        const now = Date.now();
        const entry = this.entries.get(key);

        if (!entry) return;

        if (now - entry.windowStart >= this.options.windowMs) {
            this.entries.delete(key);

            return;
        }

        if (entry.count >= this.options.maxAttempts) {
            throw new Error(USER_TOO_MANY_ATTEMPTS);
        }
    }

    registerFailure(key: string): void {
        const now = Date.now();
        const entry = this.entries.get(key);

        if (!entry || now - entry.windowStart >= this.options.windowMs) {
            this.entries.set(key, { count: 1, windowStart: now });

            return;
        }

        entry.count += 1;
    }

    reset(key: string): void {
        this.entries.delete(key);
    }

    clear(): void {
        this.entries.clear();
    }
}
