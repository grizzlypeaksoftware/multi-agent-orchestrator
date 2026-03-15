/**
 * Chapter 11: Load Testing
 *
 * Measure orchestrator performance under concurrent load.
 * Uses simulated agents (no API needed) to benchmark throughput.
 *
 * Run: node load-test.js
 */

/**
 * Simulate an orchestrator call with variable latency.
 */
async function simulateRequest(id) {
  const start = performance.now();

  // Simulate routing (20-50ms)
  await new Promise((r) => setTimeout(r, 20 + Math.random() * 30));

  // Simulate agent processing (50-200ms)
  await new Promise((r) => setTimeout(r, 50 + Math.random() * 150));

  const duration = performance.now() - start;

  return { id, duration: Math.round(duration), status: 'ok' };
}

/**
 * Run a load test with configurable concurrency.
 */
async function loadTest({ totalRequests, concurrency, label }) {
  console.log(`\n--- ${label} ---`);
  console.log(`  Total: ${totalRequests} requests, Concurrency: ${concurrency}`);

  const results = [];
  const startTime = performance.now();
  let completed = 0;
  let inFlight = 0;

  // Process in batches
  const queue = Array.from({ length: totalRequests }, (_, i) => i);

  await new Promise((resolve) => {
    function next() {
      if (queue.length === 0 && inFlight === 0) {
        resolve();
        return;
      }

      while (inFlight < concurrency && queue.length > 0) {
        const id = queue.shift();
        inFlight++;

        simulateRequest(id).then((result) => {
          results.push(result);
          completed++;
          inFlight--;
          next();
        });
      }
    }
    next();
  });

  const totalTime = performance.now() - startTime;
  const durations = results.map((r) => r.duration).sort((a, b) => a - b);

  const stats = {
    totalTime: Math.round(totalTime),
    throughput: Math.round((totalRequests / totalTime) * 1000 * 100) / 100,
    avg: Math.round(durations.reduce((a, b) => a + b, 0) / durations.length),
    min: durations[0],
    max: durations[durations.length - 1],
    p50: durations[Math.floor(durations.length * 0.5)],
    p95: durations[Math.floor(durations.length * 0.95)],
    p99: durations[Math.floor(durations.length * 0.99)],
  };

  console.log(`  Time:       ${stats.totalTime}ms`);
  console.log(`  Throughput: ${stats.throughput} req/s`);
  console.log(`  Latency:    avg=${stats.avg}ms min=${stats.min}ms max=${stats.max}ms`);
  console.log(`  Percentiles: p50=${stats.p50}ms p95=${stats.p95}ms p99=${stats.p99}ms`);

  return stats;
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('LOAD TESTING');
  console.log('Measure throughput and latency under load');
  console.log('='.repeat(60));

  const results = [];

  // Test with increasing concurrency
  results.push(await loadTest({ totalRequests: 20, concurrency: 1, label: 'Sequential (concurrency=1)' }));
  results.push(await loadTest({ totalRequests: 20, concurrency: 5, label: 'Moderate (concurrency=5)' }));
  results.push(await loadTest({ totalRequests: 20, concurrency: 10, label: 'High (concurrency=10)' }));
  results.push(await loadTest({ totalRequests: 20, concurrency: 20, label: 'Maximum (concurrency=20)' }));

  // Summary comparison
  console.log('\n--- Comparison ---');
  console.log(`${'Concurrency'.padEnd(15)} ${'Throughput'.padStart(12)} ${'Avg'.padStart(8)} ${'p95'.padStart(8)}`);
  console.log('─'.repeat(45));

  const concurrencies = [1, 5, 10, 20];
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    console.log(
      `${String(concurrencies[i]).padEnd(15)} ${(r.throughput + ' req/s').padStart(12)} ${(r.avg + 'ms').padStart(8)} ${(r.p95 + 'ms').padStart(8)}`
    );
  }
}

demo().catch(console.error);
