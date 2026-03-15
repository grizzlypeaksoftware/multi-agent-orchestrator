/**
 * Chapter 8: Rate Limiter
 *
 * Token bucket rate limiter for controlling API call frequency.
 * Prevents hitting provider rate limits by queuing requests.
 *
 * Run: node rate-limiter.js
 */

export class RateLimiter {
  constructor({
    maxRequests = 10,   // Requests allowed per window
    windowMs = 60000,   // Window size in ms (default: 1 minute)
  } = {}) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.timestamps = [];
  }

  /**
   * Wait until a request can be made within the rate limit.
   */
  async acquire() {
    this._cleanup();

    if (this.timestamps.length >= this.maxRequests) {
      // Calculate how long to wait
      const oldest = this.timestamps[0];
      const waitMs = oldest + this.windowMs - Date.now();

      if (waitMs > 0) {
        await new Promise((r) => setTimeout(r, waitMs));
        this._cleanup();
      }
    }

    this.timestamps.push(Date.now());
  }

  /**
   * Check if a request can be made right now (non-blocking).
   */
  canProceed() {
    this._cleanup();
    return this.timestamps.length < this.maxRequests;
  }

  /**
   * Get current usage info.
   */
  getStatus() {
    this._cleanup();
    return {
      used: this.timestamps.length,
      remaining: this.maxRequests - this.timestamps.length,
      limit: this.maxRequests,
      windowMs: this.windowMs,
    };
  }

  _cleanup() {
    const cutoff = Date.now() - this.windowMs;
    this.timestamps = this.timestamps.filter((t) => t > cutoff);
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('RATE LIMITER');
  console.log('Token bucket — controls request frequency');
  console.log('='.repeat(60));
  console.log();

  // 5 requests per 2-second window (fast for demo)
  const limiter = new RateLimiter({ maxRequests: 5, windowMs: 2000 });

  console.log('Sending 8 requests with limit of 5/2sec...');
  console.log();

  for (let i = 1; i <= 8; i++) {
    const start = Date.now();
    await limiter.acquire();
    const waited = Date.now() - start;

    const status = limiter.getStatus();
    console.log(
      `  Request ${i}: ${waited > 10 ? `waited ${waited}ms` : 'immediate'} ` +
      `[${status.used}/${status.limit} used, ${status.remaining} remaining]`
    );
  }
}

demo().catch(console.error);
