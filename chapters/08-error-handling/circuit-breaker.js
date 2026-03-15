/**
 * Chapter 8: Circuit Breaker
 *
 * When an agent or API fails repeatedly, stop hammering it.
 * The circuit breaker has three states:
 *   - CLOSED: Normal operation, requests go through
 *   - OPEN: Too many failures, reject immediately
 *   - HALF_OPEN: Try one request to see if it's recovered
 *
 * Run: node circuit-breaker.js
 */

export class CircuitBreaker {
  constructor({
    failureThreshold = 3,
    resetTimeout = 30000,
    name = 'default',
  } = {}) {
    this.name = name;
    this.failureThreshold = failureThreshold;
    this.resetTimeout = resetTimeout;
    this.failures = 0;
    this.state = 'CLOSED';
    this.lastFailureTime = null;
    this.successCount = 0;
  }

  async execute(fn) {
    if (this.state === 'OPEN') {
      // Check if enough time has passed to try again
      if (Date.now() - this.lastFailureTime >= this.resetTimeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw new Error(`Circuit breaker "${this.name}" is OPEN — request rejected`);
      }
    }

    try {
      const result = await fn();
      this._onSuccess();
      return result;
    } catch (err) {
      this._onFailure();
      throw err;
    }
  }

  _onSuccess() {
    this.failures = 0;
    this.successCount++;
    if (this.state === 'HALF_OPEN') {
      this.state = 'CLOSED';
    }
  }

  _onFailure() {
    this.failures++;
    this.lastFailureTime = Date.now();

    if (this.failures >= this.failureThreshold) {
      this.state = 'OPEN';
    }
  }

  getStatus() {
    return {
      name: this.name,
      state: this.state,
      failures: this.failures,
      successCount: this.successCount,
    };
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('CIRCUIT BREAKER');
  console.log('CLOSED → OPEN (after failures) → HALF_OPEN → CLOSED');
  console.log('='.repeat(60));
  console.log();

  const breaker = new CircuitBreaker({
    failureThreshold: 3,
    resetTimeout: 2000, // 2 seconds for demo
    name: 'code-agent',
  });

  let callNum = 0;
  async function unstableService() {
    callNum++;
    if (callNum <= 4) throw new Error('Service unavailable');
    return `Call ${callNum} succeeded`;
  }

  // Make calls and watch the circuit breaker react
  for (let i = 1; i <= 8; i++) {
    try {
      const result = await breaker.execute(unstableService);
      console.log(`  Call ${i}: ${result} [${breaker.state}]`);
    } catch (err) {
      console.log(`  Call ${i}: ${err.message} [${breaker.state}]`);
    }

    // After call 5, wait for reset timeout
    if (i === 5) {
      console.log('  ... waiting 2s for circuit reset ...');
      await new Promise((r) => setTimeout(r, 2100));
    }
  }

  console.log('\n  Final status:', JSON.stringify(breaker.getStatus()));
}

demo().catch(console.error);
