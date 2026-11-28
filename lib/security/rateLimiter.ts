/**
 * Memory-efficient sliding-window rate limiter.
 * Protects against request flooding, token guessing, and brute-force without
 * blocking genuine emergency patients.
 */
interface RateLimitBucket {
  count: number;
  resetTime: number;
}

const buckets = new Map<string, RateLimitBucket>();

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
}

// Default presets
export const RATE_LIMITS = {
  // Creating an emergency pre-arrival request: 10 per 5 minutes per IP
  REQUEST_CREATION: { windowMs: 5 * 60 * 1000, maxRequests: 10 },
  // Checking status: 120 per minute per IP / token
  STATUS_POLLING: { windowMs: 60 * 1000, maxRequests: 120 },
  // Hospital offer actions: 60 per minute per staff
  HOSPITAL_ACTIONS: { windowMs: 60 * 1000, maxRequests: 60 },
};

/**
 * Checks if a key has exceeded its rate limit.
 * Returns true if allowed, false if limit exceeded.
 */
export function checkRateLimit(key: string, options: RateLimitOptions): {
  allowed: boolean;
  remaining: number;
  resetTime: number;
} {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetTime) {
    // New or expired window
    const newBucket: RateLimitBucket = {
      count: 1,
      resetTime: now + options.windowMs,
    };
    buckets.set(key, newBucket);
    return {
      allowed: true,
      remaining: options.maxRequests - 1,
      resetTime: newBucket.resetTime,
    };
  }

  // Active window
  if (bucket.count >= options.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: bucket.resetTime,
    };
  }

  bucket.count += 1;
  return {
    allowed: true,
    remaining: options.maxRequests - bucket.count,
    resetTime: bucket.resetTime,
  };
}

// Periodic cleanup of expired buckets every 5 minutes to prevent memory leak
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets.entries()) {
      if (now > bucket.resetTime) {
        buckets.delete(key);
      }
    }
  }, 5 * 60 * 1000).unref?.();
}
