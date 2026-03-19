import { RateLimiter } from './types.js';

const MAX_SLEEP_MS = 250;

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

class TokenBucketRateLimiter {
  private tokens: number;
  private lastRefill: number;
  private readonly refillRatePerMs: number;

  constructor(
    private readonly maxTokens: number,
    windowMs: number
  ) {
    this.tokens = maxTokens;
    this.lastRefill = Date.now();
    this.refillRatePerMs = maxTokens / windowMs;
  }

  private refillTokens(now = Date.now()): void {
    const elapsedMs = now - this.lastRefill;

    if (elapsedMs <= 0) {
      return;
    }

    this.tokens = Math.min(this.maxTokens, this.tokens + elapsedMs * this.refillRatePerMs);
    this.lastRefill = now;
  }

  private getWaitTimeMs(): number {
    this.refillTokens();

    if (this.tokens >= 1) {
      return 0;
    }

    return Math.max(1, Math.ceil((1 - this.tokens) / this.refillRatePerMs));
  }

  async waitForAvailableToken(): Promise<void> {
    for (;;) {
      this.refillTokens();

      if (this.tokens >= 1) {
        this.tokens -= 1;
        return;
      }

      await sleep(Math.min(this.getWaitTimeMs(), MAX_SLEEP_MS));
    }
  }
}

class CompositeRateLimiter implements RateLimiter {
  constructor(private readonly limiters: TokenBucketRateLimiter[]) {}

  async waitForAvailableToken(): Promise<void> {
    for (const limiter of this.limiters) {
      await limiter.waitForAvailableToken();
    }
  }
}

export function createTrelloRateLimiter(): RateLimiter {
  return new CompositeRateLimiter([
    // Consume the tighter per-token quota first to avoid reserving a wider API-key slot too early.
    new TokenBucketRateLimiter(100, 10_000),
    new TokenBucketRateLimiter(300, 10_000),
  ]);
}
