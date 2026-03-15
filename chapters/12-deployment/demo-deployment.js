/**
 * Chapter 12: Deployment Demo
 *
 * Combines config, health checks, scaling, and monitoring
 * without starting a server. No API or network needed.
 *
 * Run: node demo-deployment.js
 */

import { Config } from './env-config.js';
import { HealthChecker } from './health-checks.js';
import { AgentPool, RequestQueue } from './scaling-strategies.js';
import { Metrics, SLOTracker } from './monitoring.js';

async function demo() {
  console.log('='.repeat(60));
  console.log('DEPLOYMENT DEMO');
  console.log('Config + Health + Scaling + Monitoring — all together');
  console.log('='.repeat(60));
  console.log();

  // 1. Configuration
  console.log('--- 1. Configuration ---');
  const config = new Config({
    NODE_ENV: 'production',
    PORT: '8080',
    OPENAI_API_KEY: 'sk-test-1234567890abcdef',
    MAX_CONCURRENT_REQUESTS: '5',
    LOG_LEVEL: 'warn',
  });
  console.log(`  Environment: ${config.get('nodeEnv')}`);
  console.log(`  Port: ${config.get('port')}`);
  console.log(`  Max concurrent: ${config.get('maxConcurrentRequests')}`);
  console.log();

  // 2. Health checks
  console.log('--- 2. Health Checks ---');
  const health = new HealthChecker();
  health.register('llm', async () => ({ status: 'connected', latencyMs: 45 }));
  health.register('store', async () => ({ sessions: 12, messages: 340 }));

  const readiness = await health.check();
  console.log(`  Status: ${readiness.status} (${Object.keys(readiness.checks).length} checks)`);
  console.log();

  // 3. Scaling
  console.log('--- 3. Agent Pool ---');
  const pool = new AgentPool({ maxConcurrent: 3 });
  const metrics = new Metrics();

  const tasks = Array.from({ length: 10 }, (_, i) =>
    pool.submit(async () => {
      const latency = 50 + Math.random() * 150;
      await new Promise((r) => setTimeout(r, latency));
      metrics.increment('requests_total');
      metrics.observe('latency_ms', Math.round(latency));
      return i + 1;
    })
  );

  await Promise.all(tasks);
  console.log(`  Processed: ${pool.getStatus().stats.processed} tasks`);
  console.log(`  Max queue depth: ${pool.getStatus().stats.maxQueueDepth}`);
  console.log();

  // 4. Priority queue
  console.log('--- 4. Request Queue ---');
  const queue = new RequestQueue();
  queue.enqueue({ id: 1 }, 'low');
  queue.enqueue({ id: 2 }, 'normal');
  queue.enqueue({ id: 3 }, 'high');
  queue.enqueue({ id: 4 }, 'normal');

  const order = [];
  let item;
  while ((item = queue.dequeue())) {
    order.push(`${item.priority}:${item.id}`);
  }
  console.log(`  Processing order: ${order.join(' → ')}`);
  console.log();

  // 5. Monitoring
  console.log('--- 5. Metrics ---');
  const latencyStats = metrics.getHistogramStats('latency_ms');
  console.log(`  Requests: ${metrics.export().counters.requests_total}`);
  console.log(`  Latency: avg=${latencyStats.avg}ms p95=${latencyStats.p95}ms`);
  console.log();

  // 6. SLOs
  console.log('--- 6. SLO Check ---');
  const slos = new SLOTracker([
    { name: 'latency_p95', target: 0.95, metric: 'latency_p95', threshold: 200 },
  ]);
  for (let i = 0; i < 50; i++) {
    slos.record('latency_p95', 50 + Math.random() * 100);
  }
  const sloResults = slos.check();
  for (const slo of sloResults) {
    console.log(`  ${slo.status === 'ok' ? '✓' : '✗'} ${slo.name}: p95=${Math.round(slo.current)}ms (threshold: ${slo.threshold}ms)`);
  }
}

demo().catch(console.error);
