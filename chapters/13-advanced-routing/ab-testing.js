/**
 * Chapter 13: A/B Testing Agent Versions
 *
 * Route a percentage of traffic to a new agent version.
 * Collect metrics and compare performance.
 *
 * Run: node ab-testing.js
 */

/**
 * A/B test configuration and traffic splitting.
 */
export class ABTest {
  constructor({ name, variants }) {
    this.name = name;
    this.variants = variants; // [{ name, weight, handler }]
    this.results = {};

    for (const v of variants) {
      this.results[v.name] = {
        requests: 0,
        successes: 0,
        totalLatency: 0,
        scores: [],
      };
    }
  }

  /**
   * Pick a variant based on configured weights.
   */
  pickVariant() {
    const totalWeight = this.variants.reduce((sum, v) => sum + v.weight, 0);
    let random = Math.random() * totalWeight;

    for (const variant of this.variants) {
      random -= variant.weight;
      if (random <= 0) return variant;
    }

    return this.variants[0];
  }

  /**
   * Run the test: pick a variant, execute, record results.
   */
  async run(input) {
    const variant = this.pickVariant();
    const start = Date.now();

    const result = await variant.handler(input);
    const latency = Date.now() - start;

    this.results[variant.name].requests++;
    this.results[variant.name].totalLatency += latency;

    return { variant: variant.name, result, latency };
  }

  /**
   * Record feedback for a test run.
   */
  recordFeedback(variantName, { success, score }) {
    const r = this.results[variantName];
    if (!r) return;

    if (success) r.successes++;
    if (score !== undefined) r.scores.push(score);
  }

  /**
   * Get comparison report.
   */
  report() {
    return Object.entries(this.results).map(([name, r]) => {
      const avgLatency = r.requests > 0 ? Math.round(r.totalLatency / r.requests) : 0;
      const successRate = r.requests > 0 ? Math.round((r.successes / r.requests) * 100) : 0;
      const avgScore = r.scores.length > 0
        ? Math.round(r.scores.reduce((a, b) => a + b, 0) / r.scores.length * 100) / 100
        : null;

      return {
        variant: name,
        requests: r.requests,
        successRate: `${successRate}%`,
        avgLatency: `${avgLatency}ms`,
        avgScore,
      };
    });
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('A/B TESTING AGENT VERSIONS');
  console.log('Compare agent performance with traffic splitting');
  console.log('='.repeat(60));
  console.log();

  const test = new ABTest({
    name: 'code-agent-v2-test',
    variants: [
      {
        name: 'v1-stable',
        weight: 70, // 70% of traffic
        handler: async (input) => {
          await new Promise((r) => setTimeout(r, 80 + Math.random() * 40));
          return { code: `// v1: ${input}`, quality: 0.7 + Math.random() * 0.2 };
        },
      },
      {
        name: 'v2-candidate',
        weight: 30, // 30% of traffic
        handler: async (input) => {
          await new Promise((r) => setTimeout(r, 60 + Math.random() * 30));
          return { code: `// v2: ${input}`, quality: 0.8 + Math.random() * 0.15 };
        },
      },
    ],
  });

  // Simulate 50 requests
  console.log('--- Running 50 Requests (70/30 split) ---');
  for (let i = 0; i < 50; i++) {
    const { variant, result, latency } = await test.run(`task_${i}`);

    // Simulate user feedback
    const success = result.quality > 0.75;
    test.recordFeedback(variant, { success, score: result.quality });
  }

  // Report
  console.log('\n--- Results ---');
  const report = test.report();
  console.log(`${'Variant'.padEnd(15)} ${'Requests'.padStart(10)} ${'Success'.padStart(10)} ${'Latency'.padStart(10)} ${'Avg Score'.padStart(10)}`);
  console.log('─'.repeat(57));

  for (const r of report) {
    console.log(
      `${r.variant.padEnd(15)} ${String(r.requests).padStart(10)} ${r.successRate.padStart(10)} ${r.avgLatency.padStart(10)} ${(r.avgScore?.toFixed(2) || 'N/A').padStart(10)}`
    );
  }

  // Decision
  console.log();
  const v1 = report.find((r) => r.variant === 'v1-stable');
  const v2 = report.find((r) => r.variant === 'v2-candidate');
  if (v2.avgScore > v1.avgScore) {
    console.log('  Decision: v2-candidate outperforms → promote to 100%');
  } else {
    console.log('  Decision: v1-stable still better → keep current');
  }
}

demo().catch(console.error);
