/**
 * Chapter 8: Resilient Orchestrator Demo
 *
 * Combines all resilience patterns: retry, circuit breaker, rate limiting,
 * cost controls, timeouts, and fallbacks.
 *
 * Run: node demo-resilient.js
 */

import { withRetry } from './retry-strategies.js';
import { CircuitBreaker } from './circuit-breaker.js';
import { withFallback, withTimeout, collectPartial } from './graceful-degradation.js';
import { CostTracker } from './cost-controls.js';
import { RateLimiter } from './rate-limiter.js';

async function demo() {
  console.log('='.repeat(60));
  console.log('RESILIENT ORCHESTRATOR');
  console.log('All patterns composed together');
  console.log('='.repeat(60));
  console.log();

  // Set up resilience infrastructure
  const breaker = new CircuitBreaker({ failureThreshold: 2, resetTimeout: 3000, name: 'api' });
  const limiter = new RateLimiter({ maxRequests: 10, windowMs: 5000 });
  const costs = new CostTracker({ maxTokensPerSession: 20000 });
  const sessionId = 'demo';

  // Simulate an API call with all resilience layers
  let apiCallCount = 0;
  async function simulateAgentCall(agentName, shouldFail = false) {
    apiCallCount++;

    // Layer 1: Rate limiting
    await limiter.acquire();

    // Layer 2: Cost check
    costs.checkBudget(sessionId);

    // Layer 3: Circuit breaker
    return breaker.execute(async () => {
      // Layer 4: Retry with backoff
      return withRetry(
        async () => {
          // Layer 5: Timeout
          return withTimeout(
            async () => {
              if (shouldFail) throw new Error(`${agentName} failed`);
              // Simulate work
              await new Promise((r) => setTimeout(r, 50));
              return `${agentName} completed successfully (call #${apiCallCount})`;
            },
            2000
          );
        },
        { maxRetries: 1, baseDelay: 100 }
      );
    });
  }

  // Run a series of requests through the resilient pipeline
  const scenarios = [
    { name: 'research', fail: false, label: 'Normal request' },
    { name: 'code', fail: false, label: 'Normal request' },
    { name: 'writing', fail: true, label: 'Failing agent' },
    { name: 'data', fail: true, label: 'Failing agent (trips breaker)' },
    { name: 'research', fail: false, label: 'After breaker trips' },
  ];

  for (const { name, fail, label } of scenarios) {
    console.log(`--- ${label}: [${name}] ---`);
    try {
      const result = await withFallback(
        () => simulateAgentCall(name, fail),
        (err) => `Fallback: ${err.message}. Using cached/default response.`,
        { onFallback: (err) => console.log(`  ⚠ ${err.message}`) }
      );
      console.log(`  Result: ${result}`);
    } catch (err) {
      console.log(`  ✗ Unrecoverable: ${err.message}`);
    }

    // Record simulated usage
    costs.recordUsage(sessionId, {
      agent: name,
      promptTokens: 300 + Math.floor(Math.random() * 200),
      completionTokens: 400 + Math.floor(Math.random() * 300),
    });

    console.log(`  Circuit: ${breaker.state} | Rate: ${limiter.getStatus().remaining} remaining`);
    console.log();
  }

  // Final report
  console.log('--- Final Cost Report ---');
  console.log(JSON.stringify(costs.getReport(sessionId), null, 2));

  console.log('\n--- Circuit Breaker Status ---');
  console.log(JSON.stringify(breaker.getStatus(), null, 2));
}

demo().catch(console.error);
