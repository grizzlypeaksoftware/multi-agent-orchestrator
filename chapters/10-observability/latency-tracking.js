/**
 * Chapter 10: Latency Tracking
 *
 * Measure where time is spent in the orchestrator pipeline.
 * Identifies bottlenecks: routing, LLM calls, tool execution.
 *
 * Run: node latency-tracking.js
 */

/**
 * Tracks latency across pipeline stages.
 */
export class LatencyTracker {
  constructor() {
    this.measurements = [];
  }

  /**
   * Time an async operation and record the result.
   */
  async time(label, fn) {
    const start = performance.now();
    try {
      const result = await fn();
      const duration = performance.now() - start;
      this.measurements.push({ label, duration: Math.round(duration * 100) / 100, status: 'ok' });
      return result;
    } catch (err) {
      const duration = performance.now() - start;
      this.measurements.push({ label, duration: Math.round(duration * 100) / 100, status: 'error', error: err.message });
      throw err;
    }
  }

  /**
   * Get a waterfall breakdown showing where time was spent.
   */
  waterfall() {
    const total = this.measurements.reduce((sum, m) => sum + m.duration, 0);
    return this.measurements.map((m) => ({
      ...m,
      percent: Math.round((m.duration / total) * 100),
    }));
  }

  /**
   * Print a visual waterfall chart.
   */
  printWaterfall() {
    const entries = this.waterfall();
    const total = this.measurements.reduce((sum, m) => sum + m.duration, 0);
    const maxLabel = Math.max(...entries.map((e) => e.label.length));
    const barWidth = 40;

    console.log(`\n${'Stage'.padEnd(maxLabel)}  ${'Time'.padStart(8)}  ${'%'.padStart(4)}  Bar`);
    console.log('─'.repeat(maxLabel + 8 + 4 + barWidth + 10));

    for (const entry of entries) {
      const filled = Math.round((entry.percent / 100) * barWidth);
      const bar = '█'.repeat(filled) + '░'.repeat(barWidth - filled);
      const status = entry.status === 'error' ? ' ✗' : '';
      console.log(
        `${entry.label.padEnd(maxLabel)}  ${(entry.duration.toFixed(1) + 'ms').padStart(8)}  ${(entry.percent + '%').padStart(4)}  ${bar}${status}`
      );
    }

    console.log('─'.repeat(maxLabel + 8 + 4 + barWidth + 10));
    console.log(`${'Total'.padEnd(maxLabel)}  ${(total.toFixed(1) + 'ms').padStart(8)}`);
  }

  /**
   * Get percentile stats across measurements.
   */
  percentiles(label) {
    const durations = this.measurements
      .filter((m) => !label || m.label === label)
      .map((m) => m.duration)
      .sort((a, b) => a - b);

    if (durations.length === 0) return null;

    return {
      count: durations.length,
      min: durations[0],
      max: durations[durations.length - 1],
      avg: Math.round(durations.reduce((a, b) => a + b, 0) / durations.length),
      p50: durations[Math.floor(durations.length * 0.5)],
      p95: durations[Math.floor(durations.length * 0.95)],
      p99: durations[Math.floor(durations.length * 0.99)],
    };
  }

  reset() {
    this.measurements = [];
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('LATENCY TRACKING');
  console.log('Measure where time is spent in the pipeline');
  console.log('='.repeat(60));

  const tracker = new LatencyTracker();

  // Simulate a full orchestrator pipeline
  console.log('\n--- Single Request Waterfall ---');

  await tracker.time('parse_request', async () => {
    await new Promise((r) => setTimeout(r, 5));
  });

  await tracker.time('load_history', async () => {
    await new Promise((r) => setTimeout(r, 15));
  });

  await tracker.time('route', async () => {
    await new Promise((r) => setTimeout(r, 120));
  });

  await tracker.time('agent.code.llm_call_1', async () => {
    await new Promise((r) => setTimeout(r, 250));
  });

  await tracker.time('agent.code.tool_exec', async () => {
    await new Promise((r) => setTimeout(r, 35));
  });

  await tracker.time('agent.code.llm_call_2', async () => {
    await new Promise((r) => setTimeout(r, 180));
  });

  await tracker.time('save_history', async () => {
    await new Promise((r) => setTimeout(r, 10));
  });

  await tracker.time('format_response', async () => {
    await new Promise((r) => setTimeout(r, 3));
  });

  tracker.printWaterfall();

  // Percentile stats from multiple runs
  console.log('\n--- Percentile Stats (simulated 20 LLM calls) ---');
  const perfTracker = new LatencyTracker();

  for (let i = 0; i < 20; i++) {
    const baseLatency = 100 + Math.random() * 300;
    // Occasional slow call
    const latency = Math.random() > 0.9 ? baseLatency * 3 : baseLatency;
    await perfTracker.time('llm_call', async () => {
      await new Promise((r) => setTimeout(r, latency));
    });
  }

  const stats = perfTracker.percentiles('llm_call');
  console.log(JSON.stringify(stats, null, 2));
}

demo().catch(console.error);
