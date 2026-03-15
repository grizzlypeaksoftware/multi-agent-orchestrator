/**
 * Chapter 8: Retry Strategies
 *
 * When API calls fail (rate limits, timeouts, server errors),
 * retry with exponential backoff and jitter.
 *
 * Run: node retry-strategies.js
 */

/**
 * Retry a function with exponential backoff.
 *
 * @param {function} fn - Async function to retry
 * @param {object} options
 * @param {number} options.maxRetries - Maximum retry attempts (default: 3)
 * @param {number} options.baseDelay - Base delay in ms (default: 1000)
 * @param {number} options.maxDelay - Maximum delay in ms (default: 30000)
 * @param {function} options.shouldRetry - Function to check if error is retryable
 * @param {function} options.onRetry - Callback on each retry
 */
export async function withRetry(fn, {
  maxRetries = 3,
  baseDelay = 1000,
  maxDelay = 30000,
  shouldRetry = isRetryable,
  onRetry = null,
} = {}) {
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;

      if (attempt >= maxRetries || !shouldRetry(err)) {
        throw err;
      }

      // Exponential backoff with jitter
      const delay = Math.min(
        baseDelay * Math.pow(2, attempt) + Math.random() * 1000,
        maxDelay
      );

      if (onRetry) {
        onRetry({ attempt: attempt + 1, maxRetries, delay, error: err });
      }

      await sleep(delay);
    }
  }

  throw lastError;
}

/**
 * Check if an error is retryable.
 * Rate limits (429) and server errors (500+) are retryable.
 * Auth errors (401, 403) and bad requests (400) are not.
 */
export function isRetryable(err) {
  const status = err.status || err.statusCode;
  if (status === 429) return true;  // Rate limited
  if (status >= 500) return true;   // Server error
  if (err.code === 'ECONNRESET' || err.code === 'ETIMEDOUT') return true;
  return false;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('RETRY STRATEGIES');
  console.log('Exponential backoff with jitter');
  console.log('='.repeat(60));
  console.log();

  // Simulate a flaky API that fails twice then succeeds
  let callCount = 0;
  async function flakyApi() {
    callCount++;
    if (callCount <= 2) {
      const err = new Error('Rate limited');
      err.status = 429;
      throw err;
    }
    return { data: 'success!', attempts: callCount };
  }

  console.log('--- Flaky API (fails 2x, succeeds on 3rd) ---');
  try {
    const result = await withRetry(flakyApi, {
      maxRetries: 3,
      baseDelay: 100, // Short delays for demo
      onRetry: ({ attempt, delay, error }) => {
        console.log(`  Retry ${attempt}: ${error.message} — waiting ${delay.toFixed(0)}ms`);
      },
    });
    console.log(`  Success: ${JSON.stringify(result)}`);
  } catch (err) {
    console.log(`  Failed: ${err.message}`);
  }

  console.log();

  // Non-retryable error
  console.log('--- Non-retryable error (401 auth) ---');
  callCount = 0;
  async function authError() {
    const err = new Error('Invalid API key');
    err.status = 401;
    throw err;
  }

  try {
    await withRetry(authError, {
      maxRetries: 3,
      baseDelay: 100,
      onRetry: ({ attempt }) => console.log(`  Retry ${attempt} (should not see this)`),
    });
  } catch (err) {
    console.log(`  Correctly not retried: ${err.message} (status: ${err.status})`);
  }

  console.log();

  // All retries exhausted
  console.log('--- All retries exhausted ---');
  async function alwaysFails() {
    const err = new Error('Server error');
    err.status = 500;
    throw err;
  }

  try {
    await withRetry(alwaysFails, {
      maxRetries: 2,
      baseDelay: 50,
      onRetry: ({ attempt, delay }) => {
        console.log(`  Retry ${attempt}: waiting ${delay.toFixed(0)}ms`);
      },
    });
  } catch (err) {
    console.log(`  Failed after all retries: ${err.message}`);
  }
}

demo().catch(console.error);
