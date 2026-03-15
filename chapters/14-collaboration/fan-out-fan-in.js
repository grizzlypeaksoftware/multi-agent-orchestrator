/**
 * Chapter 14: Fan-Out / Fan-In
 *
 * Split a task across multiple agents in parallel, then aggregate results.
 * Useful for: research from multiple angles, code + docs + tests in parallel.
 *
 * Run: node fan-out-fan-in.js
 */

import { EventEmitter } from 'events';

/**
 * Fan-out/fan-in executor.
 */
export class FanOutFanIn extends EventEmitter {
  /**
   * Fan out to multiple agents, then fan in with an aggregator.
   *
   * @param {Array} tasks - [{ name, fn }]
   * @param {Function} aggregate - (results) => combined result
   * @param {Object} options - { timeout, minRequired }
   */
  async execute(tasks, aggregate, { timeout = 5000, minRequired } = {}) {
    const startTime = Date.now();
    minRequired = minRequired || tasks.length;

    this.emit('fan_out', { tasks: tasks.map((t) => t.name), total: tasks.length });

    // Run all tasks in parallel with timeout
    const results = await Promise.allSettled(
      tasks.map(async (task) => {
        const taskStart = Date.now();
        this.emit('task_start', { name: task.name });

        const result = await Promise.race([
          task.fn(),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error(`${task.name} timed out`)), timeout)
          ),
        ]);

        const duration = Date.now() - taskStart;
        this.emit('task_complete', { name: task.name, duration });

        return { name: task.name, result, duration };
      })
    );

    // Separate successes and failures
    const successes = [];
    const failures = [];

    for (let i = 0; i < results.length; i++) {
      if (results[i].status === 'fulfilled') {
        successes.push(results[i].value);
      } else {
        failures.push({
          name: tasks[i].name,
          error: results[i].reason.message,
        });
        this.emit('task_failed', { name: tasks[i].name, error: results[i].reason.message });
      }
    }

    // Check minimum required
    if (successes.length < minRequired) {
      this.emit('insufficient_results', {
        got: successes.length,
        required: minRequired,
      });

      return {
        status: 'insufficient',
        successes,
        failures,
        aggregated: null,
      };
    }

    // Fan in: aggregate results
    this.emit('fan_in', { successCount: successes.length, failureCount: failures.length });
    const aggregated = await aggregate(successes);

    const totalDuration = Date.now() - startTime;
    this.emit('complete', { totalDuration, successCount: successes.length });

    return {
      status: 'complete',
      successes,
      failures,
      aggregated,
      totalDuration,
    };
  }
}

// --- Demo ---

async function demo() {
  console.log('='.repeat(60));
  console.log('FAN-OUT / FAN-IN');
  console.log('Parallel agents → Aggregate results');
  console.log('='.repeat(60));
  console.log();

  const executor = new FanOutFanIn();

  executor.on('fan_out', ({ tasks }) =>
    console.log(`  Fan-out: ${tasks.join(', ')}`)
  );
  executor.on('task_start', ({ name }) =>
    console.log(`    → ${name} started`)
  );
  executor.on('task_complete', ({ name, duration }) =>
    console.log(`    ✓ ${name} done (${duration}ms)`)
  );
  executor.on('task_failed', ({ name, error }) =>
    console.log(`    ✗ ${name} failed: ${error}`)
  );
  executor.on('fan_in', ({ successCount, failureCount }) =>
    console.log(`  Fan-in: ${successCount} succeeded, ${failureCount} failed`)
  );

  // --- Scenario 1: All succeed ---
  console.log('--- Scenario 1: Research from Multiple Angles ---');
  const result1 = await executor.execute(
    [
      {
        name: 'historical',
        fn: async () => {
          await new Promise((r) => setTimeout(r, 100));
          return 'Sorting algorithms date back to the 1950s. Quicksort was invented by Tony Hoare in 1959.';
        },
      },
      {
        name: 'technical',
        fn: async () => {
          await new Promise((r) => setTimeout(r, 150));
          return 'Quicksort: O(n log n) average, O(n²) worst. Mergesort: O(n log n) guaranteed. Timsort: hybrid used in Python/Java.';
        },
      },
      {
        name: 'practical',
        fn: async () => {
          await new Promise((r) => setTimeout(r, 80));
          return 'For most applications, use your language\'s built-in sort. Custom implementations only when you need specific guarantees.';
        },
      },
    ],
    async (results) => {
      // Combine all perspectives into a summary
      const combined = results.map((r) => `[${r.name}] ${r.result}`).join('\n');
      return {
        summary: `Combined ${results.length} perspectives on sorting algorithms.`,
        sections: results.map((r) => ({ perspective: r.name, content: r.result })),
      };
    }
  );

  console.log(`  Result: ${result1.aggregated.summary}`);
  console.log();

  // --- Scenario 2: Partial failure ---
  console.log('--- Scenario 2: Partial Failure (2 of 3 required) ---');
  const result2 = await executor.execute(
    [
      {
        name: 'code-gen',
        fn: async () => {
          await new Promise((r) => setTimeout(r, 80));
          return 'function sort(arr) { return [...arr].sort((a, b) => a - b); }';
        },
      },
      {
        name: 'test-gen',
        fn: async () => {
          await new Promise((r) => setTimeout(r, 120));
          throw new Error('Test generation service unavailable');
        },
      },
      {
        name: 'docs-gen',
        fn: async () => {
          await new Promise((r) => setTimeout(r, 90));
          return '## sort(arr)\nSorts an array of numbers in ascending order.';
        },
      },
    ],
    async (results) => ({
      deliverables: results.map((r) => r.name),
      note: 'Partial delivery — tests were not generated.',
    }),
    { minRequired: 2 }
  );

  console.log(`  Status: ${result2.status}`);
  console.log(`  Delivered: ${result2.aggregated.deliverables.join(', ')}`);
  console.log(`  Note: ${result2.aggregated.note}`);
  console.log(`  Total time: ${result2.totalDuration}ms`);
}

demo().catch(console.error);
