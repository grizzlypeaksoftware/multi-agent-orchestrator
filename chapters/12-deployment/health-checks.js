/**
 * Chapter 12: Health Checks and Readiness Probes
 *
 * Kubernetes-style health endpoints for the orchestrator service.
 * - /healthz — liveness: is the process running?
 * - /readyz  — readiness: can it serve traffic?
 *
 * Run: node health-checks.js
 */

/**
 * HealthChecker runs checks and reports status.
 */
export class HealthChecker {
  constructor() {
    this.checks = new Map();
    this.startTime = Date.now();
  }

  /**
   * Register a health check.
   */
  register(name, checkFn) {
    this.checks.set(name, checkFn);
  }

  /**
   * Run all checks and return aggregate status.
   */
  async check() {
    const results = {};
    let healthy = true;

    for (const [name, fn] of this.checks) {
      try {
        const result = await fn();
        results[name] = { status: 'ok', ...result };
      } catch (err) {
        results[name] = { status: 'error', message: err.message };
        healthy = false;
      }
    }

    return {
      status: healthy ? 'ok' : 'degraded',
      uptime: Math.round((Date.now() - this.startTime) / 1000),
      timestamp: new Date().toISOString(),
      checks: results,
    };
  }

  /**
   * Quick liveness check — just verifies the process is responsive.
   */
  liveness() {
    return {
      status: 'ok',
      uptime: Math.round((Date.now() - this.startTime) / 1000),
      timestamp: new Date().toISOString(),
    };
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('HEALTH CHECKS');
  console.log('Liveness and readiness probes');
  console.log('='.repeat(60));
  console.log();

  const health = new HealthChecker();

  // Register checks
  health.register('memory_store', async () => {
    // Simulate checking memory store
    return { sessions: 5, messages: 42 };
  });

  health.register('llm_connectivity', async () => {
    // Simulate checking LLM API
    await new Promise((r) => setTimeout(r, 50));
    return { provider: 'openai', latencyMs: 50 };
  });

  health.register('rate_limiter', async () => {
    return { remaining: 45, limit: 60 };
  });

  health.register('disk_space', async () => {
    // Simulate a failing check
    const freeGb = 0.5;
    if (freeGb < 1) throw new Error('Low disk space: 0.5GB remaining');
    return { freeGb };
  });

  // Liveness
  console.log('--- Liveness (GET /healthz) ---');
  console.log(JSON.stringify(health.liveness(), null, 2));

  // Readiness
  console.log('\n--- Readiness (GET /readyz) ---');
  const readiness = await health.check();
  console.log(JSON.stringify(readiness, null, 2));

  // Show HTTP status code mapping
  console.log('\n--- HTTP Status Mapping ---');
  console.log(`  /healthz → ${readiness.status === 'ok' ? '200' : '503'}`);
  console.log(`  /readyz  → ${readiness.status === 'ok' ? '200' : '503'} (${readiness.status})`);
}

demo().catch(console.error);
