import { hashToken } from "@utils/crypto/hashToken";
import type { Request } from "express";

import { FailureRateLimiter } from "./FailureRateLimiter";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_IP_ATTEMPTS = 20;

export interface RateGuard {
    limiter: FailureRateLimiter;
    key: string;
}

export function assertRateAllowed(guards: RateGuard[]): void {
    for (const { limiter, key } of guards) limiter.assertAllowed(key);
}

export function registerRateFailure(guards: RateGuard[]): void {
    for (const { limiter, key } of guards) limiter.registerFailure(key);
}

export function resetRate(guards: RateGuard[]): void {
    for (const { limiter, key } of guards) limiter.reset(key);
}

export const loginRateLimiter = new FailureRateLimiter({
    maxAttempts: MAX_ATTEMPTS,
    windowMs: WINDOW_MS,
});

export const loginIpRateLimiter = new FailureRateLimiter({
    maxAttempts: MAX_IP_ATTEMPTS,
    windowMs: WINDOW_MS,
});

export const mfaSetupRateLimiter = new FailureRateLimiter({
    maxAttempts: MAX_ATTEMPTS,
    windowMs: WINDOW_MS,
});

export const mfaSetupIpRateLimiter = new FailureRateLimiter({
    maxAttempts: MAX_IP_ATTEMPTS,
    windowMs: WINDOW_MS,
});

export const forgotPasswordRateLimiter = new FailureRateLimiter({
    maxAttempts: MAX_ATTEMPTS,
    windowMs: WINDOW_MS,
});

export const forgotPasswordIpRateLimiter = new FailureRateLimiter({
    maxAttempts: MAX_IP_ATTEMPTS,
    windowMs: WINDOW_MS,
});

export function clientIp(req: Request): string {
    return req.ip ?? req.socket?.remoteAddress ?? "unknown";
}

export function ipKey(req: Request, scope: string): string {
    return `${scope}:ip:${clientIp(req)}`;
}

export function loginKey(req: Request, identifier: string): string {
    return `login:${clientIp(req)}:${identifier.trim().toLowerCase()}`;
}

export function mfaSetupKey(req: Request, setupToken: string): string {
    return `mfa-setup:${clientIp(req)}:${hashToken(setupToken)}`;
}

export function forgotPasswordKey(req: Request, email: string): string {
    return `forgot-password:${clientIp(req)}:${email.trim().toLowerCase()}`;
}

export function resetAuthRateLimiters(): void {
    loginRateLimiter.clear();
    loginIpRateLimiter.clear();
    mfaSetupRateLimiter.clear();
    mfaSetupIpRateLimiter.clear();
    forgotPasswordRateLimiter.clear();
    forgotPasswordIpRateLimiter.clear();
}
